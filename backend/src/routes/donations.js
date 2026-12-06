import crypto from 'node:crypto';
import { Router } from 'express';
import { canWrite } from '../auth.js';
import { one } from '../db/index.js';
import { HttpError, field, has, paging, sendCsv, wrap } from '../http.js';

export const CHANNELS = ['bank_ngn', 'bank_usd', 'cash', 'pos', 'online', 'other'];
/**
 * individual: one named donor (or "Anonymous") with optional contact details.
 * public: a sum raised from the public, e.g. a Jumu'ah collection or fundraising event;
 *         `donor_name` holds its source and there are no contact details.
 */
export const DONATION_KINDS = ['individual', 'public'];

export function donationOut(r) {
  return {
    id: r.id,
    kind: r.kind ?? 'individual',
    donorName: r.donor_name,
    amount: Number(r.amount),
    date: r.donation_date,
    phone: r.phone,
    email: r.email,
    channel: r.channel,
    details: r.details,
    pledgeId: r.pledge_id,
    createdBy: r.created_by_name ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/** Reads the donation fields from a request body; `partial` allows updates of a subset. */
function readDonation(body, partial = false, existingKind = 'individual') {
  const out = {};
  const want = (k) => !partial || has(body, k);
  if (want('kind')) out.kind = field.oneOf(body, 'kind', DONATION_KINDS, { label: 'Donation type', fallback: 'individual' });
  const kind = out.kind ?? existingKind;
  if (want('donorName')) {
    out.donor_name = field.text(body, 'donorName', { required: true, max: 160, label: kind === 'public' ? 'Source' : 'Donor' });
  }
  if (want('amount')) out.amount = field.amount(body, 'amount');
  if (want('date')) out.donation_date = field.date(body, 'date');
  if (want('phone')) out.phone = field.phone(body, 'phone', { label: 'Contact phone' });
  if (want('email')) out.email = field.email(body, 'email', { label: 'Contact email' });
  if (want('channel')) out.channel = field.oneOf(body, 'channel', CHANNELS, { label: 'Channel', fallback: 'bank_ngn' });
  if (want('details')) out.details = field.text(body, 'details', { max: 2000, label: 'Additional details' });
  // Public donations have no individual to contact.
  if (kind === 'public') {
    out.phone = null;
    out.email = null;
  }
  return out;
}

export async function insertDonation(db, values, userId) {
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  await db.query(
    `INSERT INTO donations (id, kind, donor_name, amount, donation_date, phone, email, channel, details, pledge_id, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      values.kind ?? 'individual',
      values.donor_name,
      values.amount,
      values.donation_date,
      values.phone ?? null,
      values.email ?? null,
      values.channel ?? 'bank_ngn',
      values.details ?? null,
      values.pledge_id ?? null,
      userId,
      now,
      now,
    ]
  );
  return id;
}

const SELECT = `SELECT d.*, u.name AS created_by_name FROM donations d LEFT JOIN users u ON u.id = d.created_by`;

function filters(query) {
  const where = [];
  const params = [];
  if (query.q) {
    const q = `%${String(query.q).toLowerCase().slice(0, 100)}%`;
    where.push('(LOWER(d.donor_name) LIKE ? OR LOWER(COALESCE(d.phone, \'\')) LIKE ? OR LOWER(COALESCE(d.email, \'\')) LIKE ? OR LOWER(COALESCE(d.details, \'\')) LIKE ?)');
    params.push(q, q, q, q);
  }
  if (query.from && /^\d{4}-\d{2}-\d{2}$/.test(query.from)) {
    where.push('d.donation_date >= ?');
    params.push(query.from);
  }
  if (query.to && /^\d{4}-\d{2}-\d{2}$/.test(query.to)) {
    where.push('d.donation_date <= ?');
    params.push(query.to);
  }
  if (query.kind && DONATION_KINDS.includes(query.kind)) {
    where.push('d.kind = ?');
    params.push(query.kind);
  }
  if (query.channel && CHANNELS.includes(query.channel)) {
    where.push('d.channel = ?');
    params.push(query.channel);
  }
  return { sql: where.length ? ` WHERE ${where.join(' AND ')}` : '', params };
}

const router = Router();

router.get(
  '/',
  wrap(async (req, res) => {
    const { limit, offset, page } = paging(req.query);
    const f = filters(req.query);
    const rows = await req.db.query(`${SELECT}${f.sql} ORDER BY d.donation_date DESC, d.created_at DESC LIMIT ? OFFSET ?`, [
      ...f.params,
      limit,
      offset,
    ]);
    const totals = await one(req.db, `SELECT COUNT(*) AS n, COALESCE(SUM(d.amount), 0) AS total FROM donations d${f.sql}`, f.params);
    res.json({
      donations: rows.map(donationOut),
      page,
      limit,
      count: Number(totals.n),
      total: Number(totals.total),
    });
  })
);

router.get(
  '/export.csv',
  wrap(async (req, res) => {
    const f = filters(req.query);
    const rows = await req.db.query(`${SELECT}${f.sql} ORDER BY d.donation_date DESC, d.created_at DESC`, f.params);
    sendCsv(
      res,
      `donations-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Date', 'Type', 'Donor / source', 'Amount (NGN)', 'Channel', 'Phone', 'Email', 'Additional details', 'Recorded by', 'Recorded at'],
      rows.map((r) => [r.donation_date, r.kind === 'public' ? 'Public' : 'Individual', r.donor_name, Number(r.amount), r.channel, r.phone, r.email, r.details, r.created_by_name, r.created_at])
    );
  })
);

router.get(
  '/:id',
  wrap(async (req, res) => {
    const row = await one(req.db, `${SELECT} WHERE d.id = ?`, [req.params.id]);
    if (!row) throw new HttpError(404, 'No such donation.');
    res.json({ donation: donationOut(row) });
  })
);

router.post(
  '/',
  canWrite,
  wrap(async (req, res) => {
    const id = await insertDonation(req.db, readDonation(req.body), req.user.id);
    res.status(201).json({ donation: donationOut(await one(req.db, `${SELECT} WHERE d.id = ?`, [id])) });
  })
);

router.patch(
  '/:id',
  canWrite,
  wrap(async (req, res) => {
    const existing = await one(req.db, 'SELECT id, kind, pledge_id FROM donations WHERE id = ?', [req.params.id]);
    if (!existing) throw new HttpError(404, 'No such donation.');
    const values = readDonation(req.body, true, existing.kind);
    if (values.kind === 'public' && existing.pledge_id) {
      throw new HttpError(400, "This donation came from a person's pledge, so it can't become a public donation.");
    }
    const keys = Object.keys(values);
    if (keys.length) {
      await req.db.query(`UPDATE donations SET ${keys.map((k) => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ?`, [
        ...keys.map((k) => values[k]),
        new Date().toISOString(),
        req.params.id,
      ]);
    }
    res.json({ donation: donationOut(await one(req.db, `${SELECT} WHERE d.id = ?`, [req.params.id])) });
  })
);

router.delete(
  '/:id',
  canWrite,
  wrap(async (req, res) => {
    const result = await req.db.tx(async (db) => {
      const row = await one(db, 'SELECT id, pledge_id FROM donations WHERE id = ?', [req.params.id]);
      if (!row) return null;
      await db.query('DELETE FROM donations WHERE id = ?', [row.id]);
      // A pledge fulfilled by this donation goes back to "contacted".
      if (row.pledge_id) {
        await db.query("UPDATE pledges SET status = 'contacted', donation_id = NULL, updated_at = ? WHERE id = ? AND donation_id = ?", [
          new Date().toISOString(),
          row.pledge_id,
          row.id,
        ]);
      }
      return row;
    });
    if (!result) throw new HttpError(404, 'No such donation.');
    res.json({ ok: true });
  })
);

export default router;
