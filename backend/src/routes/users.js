import crypto from 'node:crypto';
import { Router } from 'express';
import { ROLES, hashPassword, publicUser, superadminOnly, validatePassword } from '../auth.js';
import { one } from '../db/index.js';
import { HttpError, field, has, wrap } from '../http.js';

/** Admin accounts. Every route here is for super admins only. */
const router = Router();
router.use(superadminOnly);

async function activeSuperadmins(db) {
  const row = await one(db, "SELECT COUNT(*) AS n FROM users WHERE role = 'superadmin' AND active = 1");
  return Number(row.n);
}

router.get(
  '/',
  wrap(async (req, res) => {
    const rows = await req.db.query('SELECT * FROM users ORDER BY created_at ASC');
    res.json({ users: rows.map(publicUser) });
  })
);

router.post(
  '/',
  wrap(async (req, res) => {
    const email = field.email(req.body, 'email', { required: true });
    const name = field.text(req.body, 'name', { required: true, max: 120, label: 'Name' });
    const role = field.oneOf(req.body, 'role', ROLES, { label: 'Role' });
    const password = req.body?.password;
    validatePassword(password);
    if (await one(req.db, 'SELECT id FROM users WHERE email = ?', [email])) {
      throw new HttpError(409, 'An account with that email already exists.');
    }
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    await req.db.query(
      `INSERT INTO users (id, email, name, password_hash, role, active, must_change_password, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 1, 1, ?, ?)`,
      [id, email, name, await hashPassword(password), role, now, now]
    );
    res.status(201).json({ user: publicUser(await one(req.db, 'SELECT * FROM users WHERE id = ?', [id])) });
  })
);

router.patch(
  '/:id',
  wrap(async (req, res) => {
    const db = req.db;
    const user = await one(db, 'SELECT * FROM users WHERE id = ?', [req.params.id]);
    if (!user) throw new HttpError(404, 'No such user.');
    const isSelf = user.id === req.user.id;

    const updates = {};
    if (has(req.body, 'name')) updates.name = field.text(req.body, 'name', { required: true, max: 120, label: 'Name' });
    if (has(req.body, 'email')) {
      updates.email = field.email(req.body, 'email', { required: true });
      const clash = await one(db, 'SELECT id FROM users WHERE email = ? AND id <> ?', [updates.email, user.id]);
      if (clash) throw new HttpError(409, 'Another account already uses that email.');
    }
    if (has(req.body, 'role')) updates.role = field.oneOf(req.body, 'role', ROLES, { label: 'Role' });
    if (has(req.body, 'active')) updates.active = field.bool(req.body, 'active') ? 1 : 0;

    const losesSuperadmin =
      user.role === 'superadmin' && user.active && ((updates.role && updates.role !== 'superadmin') || updates.active === 0);
    if (isSelf && losesSuperadmin) {
      throw new HttpError(400, "You can't remove your own super admin access. Ask another super admin.");
    }
    if (losesSuperadmin && (await activeSuperadmins(db)) <= 1) {
      throw new HttpError(400, 'There must always be at least one active super admin.');
    }

    if (has(req.body, 'password')) {
      validatePassword(req.body.password);
      updates.password_hash = await hashPassword(req.body.password);
      updates.must_change_password = isSelf ? 0 : 1;
    }

    const keys = Object.keys(updates);
    if (keys.length) {
      await db.query(
        `UPDATE users SET ${keys.map((k) => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ?`,
        [...keys.map((k) => updates[k]), new Date().toISOString(), user.id]
      );
    }
    // A reset password, a role change or deactivation signs the person out everywhere.
    if (!isSelf && (updates.password_hash || updates.active === 0 || updates.role)) {
      await db.query('DELETE FROM sessions WHERE user_id = ?', [user.id]);
    }
    res.json({ user: publicUser(await one(db, 'SELECT * FROM users WHERE id = ?', [user.id])) });
  })
);

router.delete(
  '/:id',
  wrap(async (req, res) => {
    const user = await one(req.db, 'SELECT * FROM users WHERE id = ?', [req.params.id]);
    if (!user) throw new HttpError(404, 'No such user.');
    if (user.id === req.user.id) throw new HttpError(400, "You can't delete your own account.");
    if (user.role === 'superadmin' && user.active && (await activeSuperadmins(req.db)) <= 1) {
      throw new HttpError(400, 'There must always be at least one active super admin.');
    }
    await req.db.query('DELETE FROM sessions WHERE user_id = ?', [user.id]);
    await req.db.query('DELETE FROM users WHERE id = ?', [user.id]);
    res.json({ ok: true });
  })
);

export default router;
