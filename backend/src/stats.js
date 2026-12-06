import { one } from './db/index.js';

export async function getSetting(db, key, fallback = null) {
  const row = await one(db, 'SELECT value FROM settings WHERE key = ?', [key]);
  return row ? JSON.parse(row.value) : fallback;
}

export async function setSetting(db, key, value, userId) {
  await db.query(
    `INSERT INTO settings (key, value, updated_at, updated_by) VALUES (?, ?, ?, ?)
     ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
    [key, JSON.stringify(value), new Date().toISOString(), userId ?? null]
  );
}

/**
 * The campaign figures everything else derives from.
 * Total raised = opening balance (raised before records were kept here) + every recorded donation.
 * Outstanding is never stored: it is always target − total raised.
 */
export async function campaignSummary(db) {
  const target = Number(await getSetting(db, 'campaign_target', 0));
  const openingBalance = Number(await getSetting(db, 'opening_balance', 0));
  const d = await one(
    db,
    'SELECT COALESCE(SUM(amount), 0) AS total, COUNT(*) AS n, MAX(donation_date) AS latest FROM donations'
  );
  const settingsRow = await one(
    db,
    "SELECT MAX(updated_at) AS at FROM settings WHERE key IN ('campaign_target', 'opening_balance')"
  );
  const recorded = Number(d.total);
  const totalRaised = openingBalance + recorded;
  const outstanding = Math.max(0, target - totalRaised);
  const percent = target > 0 ? Math.min(100, (totalRaised / target) * 100) : 0;
  const settingsDate = settingsRow?.at ? settingsRow.at.slice(0, 10) : null;
  const lastUpdated = [d.latest, settingsDate].filter(Boolean).sort().pop() ?? null;
  return {
    target,
    openingBalance,
    recordedDonations: recorded,
    donationCount: Number(d.n),
    totalRaised,
    outstanding,
    surplus: Math.max(0, totalRaised - target),
    percent: Math.round(percent * 100) / 100,
    lastUpdated,
  };
}

/** Everything the admin dashboard shows, in one round trip. */
export async function dashboard(db) {
  const summary = await campaignSummary(db);

  const pledgeRows = await db.query(
    'SELECT status, COUNT(*) AS n, COALESCE(SUM(amount), 0) AS total FROM pledges GROUP BY status'
  );
  const pledges = { new: { count: 0, amount: 0 }, contacted: { count: 0, amount: 0 }, fulfilled: { count: 0, amount: 0 }, cancelled: { count: 0, amount: 0 } };
  for (const r of pledgeRows) pledges[r.status] = { count: Number(r.n), amount: Number(r.total) };
  const openPledges = {
    count: pledges.new.count + pledges.contacted.count,
    amount: pledges.new.amount + pledges.contacted.amount,
  };

  const today = new Date();
  const monthStart = `${today.toISOString().slice(0, 7)}-01`;
  const thisMonth = await one(
    db,
    'SELECT COALESCE(SUM(amount), 0) AS total, COUNT(*) AS n FROM donations WHERE donation_date >= ?',
    [monthStart]
  );

  // Last 12 calendar months, zero-filled so the chart has a bar for every month.
  const first = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 11, 1));
  const monthly = await db.query(
    `SELECT SUBSTR(donation_date, 1, 7) AS month, COALESCE(SUM(amount), 0) AS total, COUNT(*) AS n
     FROM donations WHERE donation_date >= ? GROUP BY SUBSTR(donation_date, 1, 7)`,
    [first.toISOString().slice(0, 10)]
  );
  const byMonth = new Map(monthly.map((m) => [m.month, m]));
  const months = [];
  for (let i = 0; i < 12; i++) {
    const m = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + i, 1)).toISOString().slice(0, 7);
    const row = byMonth.get(m);
    months.push({ month: m, total: row ? Number(row.total) : 0, count: row ? Number(row.n) : 0 });
  }

  const donors = await one(
    db,
    "SELECT COUNT(DISTINCT LOWER(TRIM(donor_name))) AS n FROM donations WHERE kind = 'individual' AND LOWER(TRIM(donor_name)) <> 'anonymous'"
  );
  const largest = await one(
    db,
    "SELECT donor_name, amount, donation_date FROM donations WHERE kind = 'individual' ORDER BY amount DESC LIMIT 1"
  );
  const kindRows = await db.query('SELECT kind, COUNT(*) AS n, COALESCE(SUM(amount), 0) AS total FROM donations GROUP BY kind');
  const byKind = { individual: { count: 0, amount: 0 }, public: { count: 0, amount: 0 } };
  for (const r of kindRows) byKind[r.kind] = { count: Number(r.n), amount: Number(r.total) };
  const images = await one(db, 'SELECT COUNT(*) AS n, COALESCE(SUM(published), 0) AS published FROM images');
  const users = await one(db, 'SELECT COUNT(*) AS n FROM users WHERE active = 1');

  const recentDonations = await db.query(
    'SELECT id, kind, donor_name, amount, donation_date, channel FROM donations ORDER BY donation_date DESC, created_at DESC LIMIT 6'
  );
  const recentPledges = await db.query(
    'SELECT id, name, amount, status, source, created_at FROM pledges ORDER BY created_at DESC LIMIT 6'
  );

  return {
    summary,
    pledges: { byStatus: pledges, open: openPledges, total: pledgeRows.reduce((s, r) => s + Number(r.n), 0) },
    thisMonth: { amount: Number(thisMonth.total), count: Number(thisMonth.n) },
    // Per individual gift: public collections would skew it.
    averageDonation: byKind.individual.count ? Math.round(byKind.individual.amount / byKind.individual.count) : 0,
    largestDonation: largest
      ? { donorName: largest.donor_name, amount: Number(largest.amount), date: largest.donation_date }
      : null,
    donorCount: Number(donors.n),
    byKind,
    months,
    images: { total: Number(images.n), published: Number(images.published) },
    activeUsers: Number(users.n),
    recentDonations: recentDonations.map((r) => ({
      id: r.id,
      kind: r.kind,
      donorName: r.donor_name,
      amount: Number(r.amount),
      date: r.donation_date,
      channel: r.channel,
    })),
    recentPledges: recentPledges.map((r) => ({
      id: r.id,
      name: r.name,
      amount: Number(r.amount),
      status: r.status,
      source: r.source,
      createdAt: r.created_at,
    })),
  };
}
