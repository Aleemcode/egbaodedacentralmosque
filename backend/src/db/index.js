/**
 * A small database layer over two engines:
 *  - Postgres (`pg`) when DATABASE_URL is set: production, including Vercel.
 *  - SQLite (`node:sqlite`, built into Node) otherwise: local development and tests.
 *
 * Queries are written once with `?` placeholders in SQL both engines accept;
 * for Postgres the placeholders are rewritten to $1, $2, …
 */
import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';
import { migrate } from './migrate.js';

/** Rewrites `?` placeholders to `$n`, skipping any inside quoted strings. */
function toPg(sql) {
  let n = 0;
  let out = '';
  let quoted = false;
  for (const ch of sql) {
    if (ch === "'") quoted = !quoted;
    out += ch === '?' && !quoted ? `$${++n}` : ch;
  }
  return out;
}

/** node:sqlite returns null-prototype rows and Uint8Array blobs; normalise them. */
function plainRow(row) {
  if (!row) return row;
  const out = {};
  for (const [k, v] of Object.entries(row)) out[k] = v instanceof Uint8Array ? Buffer.from(v) : v;
  return out;
}

function sqliteParams(params) {
  return params.map((p) => (typeof p === 'boolean' ? (p ? 1 : 0) : p === undefined ? null : p));
}

function createSqlite(file) {
  // Imported lazily so Postgres deployments never load the SQLite module.
  return import('node:sqlite').then(({ DatabaseSync }) => {
    if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
    const raw = new DatabaseSync(file);
    raw.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');

    const run = (sql, params = []) => {
      const stmt = raw.prepare(sql);
      if (/^\s*(select|with)\b|\breturning\b/i.test(sql)) return stmt.all(...sqliteParams(params)).map(plainRow);
      const info = stmt.run(...sqliteParams(params));
      return { changes: Number(info.changes) };
    };

    const api = {
      engine: 'sqlite',
      async query(sql, params) {
        return run(sql, params);
      },
      async exec(sql) {
        raw.exec(sql);
      },
      async tx(fn) {
        raw.exec('BEGIN IMMEDIATE');
        try {
          const result = await fn(api);
          raw.exec('COMMIT');
          return result;
        } catch (err) {
          raw.exec('ROLLBACK');
          throw err;
        }
      },
      async close() {
        raw.close();
      },
    };
    return api;
  });
}

async function createPostgres(url) {
  const { default: pg } = await import('pg');
  // BIGINT and NUMERIC come back as strings by default; every amount here is a whole naira figure.
  pg.types.setTypeParser(20, (v) => Number(v));
  pg.types.setTypeParser(1700, (v) => Number(v));

  const local = /localhost|127\.0\.0\.1/.test(url);
  const pool = new pg.Pool({
    connectionString: url,
    max: Number(process.env.PG_POOL_MAX) || (process.env.VERCEL ? 3 : 10),
    ssl: local || /sslmode=disable/.test(url) ? false : { rejectUnauthorized: false },
  });

  const wrap = (client) => ({
    engine: 'postgres',
    async query(sql, params = []) {
      const res = await client.query(toPg(sql), params);
      return res.command === 'SELECT' || res.fields?.length ? res.rows : { changes: res.rowCount };
    },
    async exec(sql) {
      await client.query(sql);
    },
  });

  const api = {
    ...wrap(pool),
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await fn(wrap(client));
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
    async close() {
      await pool.end();
    },
  };
  return api;
}

let ready = null;

/**
 * Returns the shared, migrated database. Safe to call on every request:
 * the connection and migration happen once per process (or serverless instance).
 */
export function getDb() {
  if (!ready) {
    ready = (async () => {
      if (!config.databaseUrl && process.env.VERCEL) {
        throw new Error(
          'DATABASE_URL is not set. Vercel functions have no persistent disk, so a Postgres database is required.'
        );
      }
      const db = config.databaseUrl ? await createPostgres(config.databaseUrl) : await createSqlite(config.sqlitePath);
      await migrate(db);
      return db;
    })().catch((err) => {
      ready = null; // let the next request retry
      throw err;
    });
  }
  return ready;
}

/** For tests: a throwaway in-memory SQLite database, or the Postgres at `pgUrl`. */
export async function openMemoryDb(pgUrl) {
  const db = pgUrl ? await createPostgres(pgUrl) : await createSqlite(':memory:');
  await migrate(db);
  return db;
}

/** Convenience helpers over a db handle. */
export async function one(db, sql, params) {
  const rows = await db.query(sql, params);
  return rows[0] ?? null;
}
