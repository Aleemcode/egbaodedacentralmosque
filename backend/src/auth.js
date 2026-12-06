import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { config } from './config.js';
import { one } from './db/index.js';
import { HttpError } from './http.js';

const scrypt = promisify(crypto.scrypt);

export const ROLES = ['superadmin', 'admin', 'viewer'];
export const ROLE_LABELS = { superadmin: 'Super admin', admin: 'Admin', viewer: 'Viewer' };
export const SESSION_COOKIE = 'eocm_session';

/* ------------------------------ passwords ------------------------------ */

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verifyPassword(password, stored) {
  const [algo, N, r, p, salt, hash] = String(stored).split('$');
  if (algo !== 'scrypt') return false;
  const expected = Buffer.from(hash, 'base64');
  const key = await scrypt(password, Buffer.from(salt, 'base64'), expected.length, {
    N: Number(N),
    r: Number(r),
    p: Number(p),
  });
  return crypto.timingSafeEqual(key, expected);
}

export function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 10) {
    throw new HttpError(400, 'Passwords need at least 10 characters.');
  }
  if (password.length > 200) throw new HttpError(400, 'That password is too long.');
}

/** A dummy hash so a login for an unknown email costs as long as a real one. */
let dummyHash = null;
export async function burnPasswordCheck(password) {
  dummyHash ??= await hashPassword('not-a-real-password');
  await verifyPassword(password, dummyHash);
}

/* ------------------------------ sessions ------------------------------ */

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

/** The stored session id for a raw cookie token. */
export const sessionIdFor = (token) => sha256(String(token || ''));

/** Creates a session and returns the raw token for the cookie. Only its hash is stored. */
export async function createSession(db, userId, userAgent) {
  const token = crypto.randomBytes(32).toString('base64url');
  const now = new Date();
  const expires = new Date(now.getTime() + config.sessionDays * 86400_000);
  await db.query('INSERT INTO sessions (id, user_id, user_agent, created_at, expires_at) VALUES (?, ?, ?, ?, ?)', [
    sha256(token),
    userId,
    String(userAgent || '').slice(0, 300),
    now.toISOString(),
    expires.toISOString(),
  ]);
  return { token, expires };
}

export async function destroySession(db, token) {
  if (token) await db.query('DELETE FROM sessions WHERE id = ?', [sha256(token)]);
}

export async function userForToken(db, token) {
  if (!token) return null;
  const row = await one(
    db,
    `SELECT u.*, s.expires_at AS session_expires_at FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.id = ?`,
    [sha256(token)]
  );
  if (!row) return null;
  if (row.session_expires_at < new Date().toISOString() || !row.active) {
    await db.query('DELETE FROM sessions WHERE id = ?', [sha256(token)]);
    return null;
  }
  return row;
}

export function sessionCookieOptions(expires) {
  return {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: 'strict',
    path: '/',
    ...(expires ? { expires } : {}),
  };
}

export function readCookie(req, name) {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}

export function publicUser(u) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    active: Boolean(u.active),
    mustChangePassword: Boolean(u.must_change_password),
    lastLoginAt: u.last_login_at,
    createdAt: u.created_at,
  };
}

/* ------------------------------ middleware ------------------------------ */

/** Attaches req.user from the session cookie, or rejects with 401. */
export function requireAuth() {
  return async (req, res, next) => {
    const user = await userForToken(req.db, readCookie(req, SESSION_COOKIE));
    if (!user) return next(new HttpError(401, 'Please sign in.'));
    req.user = user;
    next();
  };
}

/** Viewers may read; writes need admin, and some routes need superadmin. */
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new HttpError(403, 'Your role does not allow this.'));
    }
    next();
  };
}

export const canWrite = requireRole('superadmin', 'admin');
export const superadminOnly = requireRole('superadmin');

/**
 * CSRF defence in depth on top of SameSite=Strict: state-changing admin requests
 * must carry a custom header, which a cross-site form cannot set.
 */
export function requireAppHeader(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('x-eocm-admin') !== '1') return next(new HttpError(403, 'Missing request header.'));
  next();
}

/** Creates the first superadmin from env vars when there are no users yet. */
export async function seedSuperadmin(db) {
  if (!config.superadminEmail || !config.superadminPassword) return;
  const existing = await one(db, 'SELECT COUNT(*) AS n FROM users');
  if (Number(existing.n) > 0) return;
  const now = new Date().toISOString();
  await db.query(
    `INSERT INTO users (id, email, name, password_hash, role, active, must_change_password, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'superadmin', 1, 0, ?, ?) ON CONFLICT (email) DO NOTHING`,
    [
      crypto.randomUUID(),
      config.superadminEmail.trim().toLowerCase(),
      config.superadminName,
      await hashPassword(config.superadminPassword),
      now,
      now,
    ]
  );
}
