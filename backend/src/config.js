import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const backendDir = path.resolve(here, '..');
export const repoDir = path.resolve(backendDir, '..');

const env = process.env;

export const config = {
  port: Number(env.PORT) || 4000,
  /** Interface to listen on. Production sets 127.0.0.1 so only nginx can reach it. */
  host: env.HOST || undefined,
  isProduction: env.NODE_ENV === 'production' || Boolean(env.VERCEL),
  /** Postgres connection string. Without it the API uses a local SQLite file. */
  databaseUrl: env.DATABASE_URL || env.POSTGRES_URL || '',
  sqlitePath: env.SQLITE_PATH || path.join(backendDir, 'data', 'eocm.sqlite'),
  sessionDays: Number(env.SESSION_DAYS) || 7,
  /** Seeded once, only while the users table is empty. */
  superadminEmail: env.SUPERADMIN_EMAIL || '',
  superadminPassword: env.SUPERADMIN_PASSWORD || '',
  superadminName: env.SUPERADMIN_NAME || 'Super Admin',
  /** Comma-separated extra origins allowed to call the public API (e.g. a separately hosted site). */
  corsOrigins: (env.CORS_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  /** Built frontends served by the standalone server, when present. */
  websiteDist: env.WEBSITE_DIST || path.join(repoDir, 'website', 'dist'),
  adminDist: env.ADMIN_DIST || path.join(repoDir, 'admin', 'dist'),
};
