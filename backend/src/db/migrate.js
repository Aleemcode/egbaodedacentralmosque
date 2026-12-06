import campaign from '../../../campaign-data.json' with { type: 'json' };

/**
 * Schema, kept portable between SQLite and Postgres:
 * ids are app-generated UUID strings, timestamps ISO-8601 text, flags 0/1 integers,
 * money whole naira in BIGINT (SQLite INTEGER is already 64-bit).
 */
function schema(engine) {
  const blob = engine === 'postgres' ? 'BYTEA' : 'BLOB';
  return [
    `CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      must_change_password INTEGER NOT NULL DEFAULT 0,
      last_login_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      user_agent TEXT,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id)`,
    `CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      updated_by TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS pledges (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      amount BIGINT NOT NULL,
      items TEXT,
      message TEXT,
      source TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new',
      admin_notes TEXT,
      donation_id TEXT,
      created_by TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS pledges_status_idx ON pledges(status)`,
    `CREATE TABLE IF NOT EXISTS donations (
      id TEXT PRIMARY KEY,
      donor_name TEXT NOT NULL,
      amount BIGINT NOT NULL,
      donation_date TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      channel TEXT NOT NULL DEFAULT 'bank_ngn',
      details TEXT,
      pledge_id TEXT,
      created_by TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS donations_date_idx ON donations(donation_date)`,
    `CREATE TABLE IF NOT EXISTS images (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      caption TEXT,
      category TEXT NOT NULL DEFAULT 'exterior',
      url TEXT,
      mime TEXT,
      data ${blob},
      size_bytes INTEGER,
      sort_order INTEGER NOT NULL DEFAULT 0,
      published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
  ];
}

/** The seven renders the site shipped with, served from /renders by the website build. */
const SEED_IMAGES = [
  ['hero-34', 'The Central Mosque', 'exterior', '/renders/04-main-mosque-hero-perspective.webp', 'Twin golden-domed minarets over two storeys of arched colonnades.'],
  ['front-elev', 'The front courtyard', 'exterior', '/renders/01-main-mosque-front.webp', 'Interlocked courtyard, parking and the double-level gallery.'],
  ['interior-threshold', 'Through the entrance', 'interior', '/renders/06-interior-entrance-threshold.webp', 'Eye-level view through the arched doors into the prayer hall.'],
  ['interior-hall', 'The prayer hall & mihrab', 'interior', '/renders/07-interior-main-prayer-hall.webp', 'Sculpted ceiling, mezzanine balustrades and prayer carpets.'],
  ['washing-centre', 'Spiritual Washing Centre', 'exterior', '/renders/02-washing-centre-courtyard.webp', 'Dignified Janazah preparation, with an Ayat al-Kursi frieze.'],
  ['waqf-shops', 'Five Waqf shops', 'exterior', '/renders/03-commercial-shops-waqf.webp', 'Road-facing units whose rent maintains the mosque for good.'],
  ['aerial-master', 'The site from above', 'exterior', '/renders/05-aerial-site-masterplan.webp', 'Ribbed dome, gated parking, annex and the shop block.'],
];

async function addColumn(db, table, column, definition) {
  if (db.engine === 'postgres') {
    await db.exec(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS ${column} ${definition}`);
    return;
  }
  const cols = await db.query(`SELECT name FROM pragma_table_info('${table}')`);
  if (!cols.some((c) => c.name === column)) await db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
}

export async function migrate(db) {
  for (const stmt of schema(db.engine)) await db.exec(stmt);

  // Columns added after the first release. SQLite has no ADD COLUMN IF NOT EXISTS, so check first.
  await addColumn(db, 'donations', 'kind', "TEXT NOT NULL DEFAULT 'individual'");

  const now = new Date().toISOString();
  // ON CONFLICT DO NOTHING keeps seeding safe when two serverless instances start at once.
  const seedSetting = (key, value, at = now) =>
    db.query('INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT (key) DO NOTHING', [
      key,
      JSON.stringify(value),
      at,
    ]);
  // Dated as of the campaign file, so the site's "Updated" line doesn't jump to the first boot.
  const asOf = /^\d{4}-\d{2}-\d{2}$/.test(campaign.lastUpdated) ? `${campaign.lastUpdated}T00:00:00.000Z` : now;
  await seedSetting('campaign_target', campaign.campaignTarget, asOf);
  // Money raised before donations were recorded here; added to the recorded total.
  await seedSetting('opening_balance', campaign.amountReceived, asOf);

  const seeded = await db.query("SELECT value FROM settings WHERE key = 'images_seeded'");
  if (!seeded.length) {
    for (const [i, [id, title, category, url, caption]] of SEED_IMAGES.entries()) {
      await db.query(
        `INSERT INTO images (id, title, caption, category, url, sort_order, published, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?) ON CONFLICT (id) DO NOTHING`,
        [id, title, caption, category, url, i, now, now]
      );
    }
    await seedSetting('images_seeded', true);
  }
}
