import { Router } from 'express';
import {
  SESSION_COOKIE,
  burnPasswordCheck,
  createSession,
  destroySession,
  hashPassword,
  publicUser,
  readCookie,
  requireAuth,
  sessionCookieOptions,
  sessionIdFor,
  validatePassword,
  verifyPassword,
} from '../auth.js';
import { one } from '../db/index.js';
import { HttpError, field, rateLimit, wrap } from '../http.js';

const router = Router();
const loginLimiter = rateLimit({ windowMs: 15 * 60_000, max: 10 });

router.post(
  '/login',
  loginLimiter,
  wrap(async (req, res) => {
    const email = field.email(req.body, 'email', { required: true });
    const password = field.text(req.body, 'password', { required: true, max: 200, label: 'Password' });
    const user = await one(req.db, 'SELECT * FROM users WHERE email = ?', [email]);
    if (!user) {
      await burnPasswordCheck(password);
      throw new HttpError(401, 'That email and password do not match.');
    }
    if (!(await verifyPassword(password, user.password_hash))) {
      throw new HttpError(401, 'That email and password do not match.');
    }
    if (!user.active) throw new HttpError(403, 'This account has been deactivated. Ask a super admin to restore it.');

    const { token, expires } = await createSession(req.db, user.id, req.get('user-agent'));
    const now = new Date().toISOString();
    await req.db.query('UPDATE users SET last_login_at = ? WHERE id = ?', [now, user.id]);
    // Housekeeping: drop expired sessions now and then.
    await req.db.query('DELETE FROM sessions WHERE expires_at < ?', [now]);
    res.cookie(SESSION_COOKIE, token, sessionCookieOptions(expires));
    res.json({ user: publicUser({ ...user, last_login_at: now }) });
  })
);

router.post(
  '/logout',
  wrap(async (req, res) => {
    await destroySession(req.db, readCookie(req, SESSION_COOKIE));
    res.clearCookie(SESSION_COOKIE, sessionCookieOptions());
    res.json({ ok: true });
  })
);

router.get(
  '/me',
  requireAuth(),
  wrap(async (req, res) => {
    res.json({ user: publicUser(req.user) });
  })
);

router.patch(
  '/me',
  requireAuth(),
  wrap(async (req, res) => {
    const name = field.text(req.body, 'name', { required: true, max: 120, label: 'Name' });
    await req.db.query('UPDATE users SET name = ?, updated_at = ? WHERE id = ?', [name, new Date().toISOString(), req.user.id]);
    res.json({ user: publicUser({ ...req.user, name }) });
  })
);

router.post(
  '/change-password',
  requireAuth(),
  loginLimiter,
  wrap(async (req, res) => {
    const current = field.text(req.body, 'currentPassword', { required: true, max: 200, label: 'Current password' });
    const next = req.body?.newPassword;
    validatePassword(next);
    if (!(await verifyPassword(current, req.user.password_hash))) {
      throw new HttpError(400, 'Your current password is not right.');
    }
    if (current === next) throw new HttpError(400, 'Choose a password different from the current one.');
    await req.db.query('UPDATE users SET password_hash = ?, must_change_password = 0, updated_at = ? WHERE id = ?', [
      await hashPassword(next),
      new Date().toISOString(),
      req.user.id,
    ]);
    // Sign out every other device; keep this one.
    await req.db.query('DELETE FROM sessions WHERE user_id = ? AND id <> ?', [
      req.user.id,
      sessionIdFor(readCookie(req, SESSION_COOKIE)),
    ]);
    res.json({ user: publicUser({ ...req.user, must_change_password: 0 }) });
  })
);

export default router;
