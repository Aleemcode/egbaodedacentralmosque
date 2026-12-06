/**
 * Creates (or resets) an admin account from the command line.
 *
 *   npm run create-admin -- --email imam@example.org --name "Chief Imam" [--role superadmin] [--password '…']
 *
 * Without --password a strong one is generated and printed once. Uses DATABASE_URL if set, else local SQLite.
 */
import crypto from 'node:crypto';
import { parseArgs } from 'node:util';
import { ROLES, hashPassword, validatePassword } from '../src/auth.js';
import { getDb, one } from '../src/db/index.js';

const { values } = parseArgs({
  options: {
    email: { type: 'string' },
    name: { type: 'string' },
    role: { type: 'string', default: 'superadmin' },
    password: { type: 'string' },
  },
});

if (!values.email) {
  console.error('Usage: npm run create-admin -- --email you@example.org --name "Your Name" [--role superadmin|admin|viewer] [--password …]');
  process.exit(1);
}
if (!ROLES.includes(values.role)) {
  console.error(`--role must be one of ${ROLES.join(', ')}`);
  process.exit(1);
}

const email = values.email.trim().toLowerCase();
const generated = !values.password;
const password = values.password || crypto.randomBytes(12).toString('base64url');
validatePassword(password);

const db = await getDb();
const now = new Date().toISOString();
const existing = await one(db, 'SELECT id FROM users WHERE email = ?', [email]);
const hash = await hashPassword(password);
if (existing) {
  await db.query('UPDATE users SET password_hash = ?, role = ?, active = 1, must_change_password = ?, updated_at = ? WHERE id = ?', [
    hash,
    values.role,
    generated ? 1 : 0,
    now,
    existing.id,
  ]);
  await db.query('DELETE FROM sessions WHERE user_id = ?', [existing.id]);
  console.log(`Reset ${email} (${values.role}).`);
} else {
  await db.query(
    `INSERT INTO users (id, email, name, password_hash, role, active, must_change_password, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)`,
    [crypto.randomUUID(), email, values.name || email.split('@')[0], hash, values.role, generated ? 1 : 0, now, now]
  );
  console.log(`Created ${email} (${values.role}).`);
}
if (generated) console.log(`Temporary password: ${password}\nThey will be asked to change it after signing in.`);
await db.close();
