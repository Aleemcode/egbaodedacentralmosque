import crypto from 'node:crypto';
import { Router } from 'express';
import campaign from '../../../campaign-data.json' with { type: 'json' };
import { canWrite } from '../auth.js';
import { one } from '../db/index.js';
import { HttpError, field, has, paging, sendCsv, wrap } from '../http.js';
import { CHANNELS, insertDonation } from './donations.js';

export const PLEDGE_STATUSES = ['new', 'contacted', 'fulfilled', 'cancelled'];
const MATERIALS = new Map(campaign.sponsorMaterials.map((m) => [m.id, m]));

/**
 * Material lines are re-priced from campaign-data.json, so a pledge never
 * carries a unit rate the browser made up.
 */
export function readItems(raw) {
  if (raw === undefined || raw === null || raw === '') return [];
  if (!Array.isArray(raw) || raw.length > MATERIALS.size) throw new HttpError(400, 'Materials list is not valid.');
  const items = [];
  for (const it of raw) {
    const m = MATERIALS.get(it?.materialId);
    const qty = Number(it?.qty);
    if (!m || !Number.isInteger(qty) || qty < 1 || qty > 1_000_000) throw new HttpError(400, 'Materials list is not valid.');
    items.push({ materialId: m.id, name: m.name, qty, unit: qty === 1 ? m.unit : m.unitPlural, unitRate: m.unitRate, subtotal: qty * m.unitRate });
  }
  return items;
}

export function pledgeOut(r) {
  return {
    id: r.id,
    name: r.name,
    phone: r.phone,
    email: r.email,
    amount: Number(r.amount),
    items: r.items ? JSON.parse(r.items) : [],
    message: r.message,
    source: r.source,
    status: r.status,
    adminNotes: r.admin_notes,
    donationId: r.donation_id,
    createdBy: r.created_by_name ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/** Validates a pledge from either the public form or the admin. */
export function readPledge(body) {
  const name = field.text(body, 'name', { required: true, max: 160, label: 'Name' });
  const phone = field.phone(body, 'phone');
  const email = field.email(body, 'email');
  if (!phone && !email) throw new HttpError(400, 'Please give a phone number or an email so the committee can reach you.');
  const items = readItems(body?.items);
  const itemsTotal = items.reduce((s, i) => s + i.subtotal, 0);
  const amount = field.amount(body, 'amount', { required: itemsTotal === 0, min: 100 }) ?? itemsTotal;
  const message = field.text(body, 'message', { max: 1000, label: 'Message' });
  return { name, phone, email, amount, items, message };
}

export async function insertPledge(db, p, { source, userId = null, status = 'new', adminNotes = null }) {
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  await db.query(
    `INSERT INTO pledges (id, name, phone, email, amount, items, message, source, status, admin_notes, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, p.name, p.phone, p.email, p.amount, p.items.length ? JSON.stringify(p.items) : null, p.message, source, status, adminNotes, userId, now, now]
  );
  return id;
}

const SELECT = 'SELECT p.*, u.name AS created_by_name FROM pledges p LEFT JOIN users u ON u.id = p.created_by';

function filters(query) {
  const where = [];
  const params = [];
  if (query.status && PLEDGE_STATUSES.includes(query.status)) {
    where.push('p.status = ?');
    params.push(query.status);
  } else if (query.status === 'open') {
    where.push("p.status IN ('new', 'contacted')");
  }
  if (query.source === 'website' || query.source === 'admin') {
    where.push('p.source = ?');
    params.push(query.source);
  }
  if (query.q) {
    const q = `%${String(query.q).toLowerCase().slice(0, 100)}%`;
    where.push("(LOWER(p.name) LIKE ? OR LOWER(COALESCE(p.phone, '')) LIKE ? OR LOWER(COALESCE(p.email, '')) LIKE ? OR LOWER(COALESCE(p.message, '')) LIKE ?)");
    params.push(q, q, q, q);
  }
  return { sql: where.length ? ` WHERE ${where.join(' AND ')}` : '', params };
}

const router = Router();

router.get(
  '/',
  wrap(async (req, res) => {
    const { limit, offset, page } = paging(req.query);
    const f = filters(req.query);
    const rows = await req.db.query(`${SELECT}${f.sql} ORDER BY p.created_at DESC LIMIT ? OFFSET ?`, [...f.params, limit, offset]);
    const totals = await one(req.db, `SELECT COUNT(*) AS n, COALESCE(SUM(p.amount), 0) AS total FROM pledges p${f.sql}`, f.params);
    const counts = await req.db.query('SELECT status, COUNT(*) AS n FROM pledges GROUP BY status');
    res.json({
      pledges: rows.map(pledgeOut),
      page,
      limit,
      count: Number(totals.n),
      total: Number(totals.total),
      statusCounts: Object.fromEntries(PLEDGE_STATUSES.map((s) => [s, Number(counts.find((c) => c.status === s)?.n ?? 0)])),
    });
  })
);

router.get(
  '/export.csv',
  wrap(async (req, res) => {
    const f = filters(req.query);
    const rows = await req.db.query(`${SELECT}${f.sql} ORDER BY p.created_at DESC`, f.params);
    sendCsv(
      res,
      `pledges-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Pledged at', 'Name', 'Amount (NGN)', 'Status', 'Source', 'Phone', 'Email', 'Materials', 'Message', 'Admin notes'],
      rows.map((r) => {
        const items = r.items ? JSON.parse(r.items) : [];
        return [r.created_at, r.name, Number(r.amount), r.status, r.source, r.phone, r.email, items.map((i) => `${i.qty} ${i.unit} ${i.name}`).join('; '), r.message, r.admin_notes];
      })
    );
  })
);

router.get(
  '/:id',
  wrap(async (req, res) => {
    const row = await one(req.db, `${SELECT} WHERE p.id = ?`, [req.params.id]);
    if (!row) throw new HttpError(404, 'No such pledge.');
    res.json({ pledge: pledgeOut(row) });
  })
);

/** A pledge taken directly by the committee (phone call, visit, WhatsApp). */
router.post(
  '/',
  canWrite,
  wrap(async (req, res) => {
    const p = readPledge(req.body);
    const status = field.oneOf(req.body, 'status', ['new', 'contacted'], { fallback: 'contacted', label: 'Status' });
    const adminNotes = field.text(req.body, 'adminNotes', { max: 2000, label: 'Notes' });
    const id = await insertPledge(req.db, p, { source: 'admin', userId: req.user.id, status, adminNotes });
    res.status(201).json({ pledge: pledgeOut(await one(req.db, `${SELECT} WHERE p.id = ?`, [id])) });
  })
);

router.patch(
  '/:id',
  canWrite,
  wrap(async (req, res) => {
    const row = await one(req.db, 'SELECT * FROM pledges WHERE id = ?', [req.params.id]);
    if (!row) throw new HttpError(404, 'No such pledge.');
    const u = {};
    if (has(req.body, 'name')) u.name = field.text(req.body, 'name', { required: true, max: 160, label: 'Name' });
    if (has(req.body, 'phone')) u.phone = field.phone(req.body, 'phone');
    if (has(req.body, 'email')) u.email = field.email(req.body, 'email');
    if (has(req.body, 'amount')) u.amount = field.amount(req.body, 'amount', { min: 100 });
    if (has(req.body, 'message')) u.message = field.text(req.body, 'message', { max: 1000, label: 'Message' });
    if (has(req.body, 'adminNotes')) u.admin_notes = field.text(req.body, 'adminNotes', { max: 2000, label: 'Notes' });
    if (has(req.body, 'status')) {
      u.status = field.oneOf(req.body, 'status', PLEDGE_STATUSES, { label: 'Status' });
      if (u.status === 'fulfilled' && !row.donation_id && !field.bool(req.body, 'withoutDonation')) {
        throw new HttpError(400, 'Record the donation to mark a pledge fulfilled, so the total raised stays right.');
      }
    }
    const keys = Object.keys(u);
    if (keys.length) {
      await req.db.query(`UPDATE pledges SET ${keys.map((k) => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ?`, [
        ...keys.map((k) => u[k]),
        new Date().toISOString(),
        row.id,
      ]);
    }
    res.json({ pledge: pledgeOut(await one(req.db, `${SELECT} WHERE p.id = ?`, [row.id])) });
  })
);

/** Records the money as a donation and marks the pledge fulfilled, atomically. */
router.post(
  '/:id/fulfil',
  canWrite,
  wrap(async (req, res) => {
    const pledgeId = req.params.id;
    const donationId = await req.db.tx(async (db) => {
      const p = await one(db, 'SELECT * FROM pledges WHERE id = ?', [pledgeId]);
      if (!p) throw new HttpError(404, 'No such pledge.');
      if (p.donation_id) throw new HttpError(409, 'This pledge already has a donation recorded.');
      const amount = field.amount(req.body, 'amount', { required: false }) ?? Number(p.amount);
      const date = field.date(req.body, 'date', { required: false }) ?? new Date().toISOString().slice(0, 10);
      const channel = field.oneOf(req.body, 'channel', CHANNELS, { fallback: 'bank_ngn', label: 'Channel' });
      const details = field.text(req.body, 'details', { max: 2000, label: 'Additional details' }) ?? `From pledge made ${p.created_at.slice(0, 10)}`;
      const id = await insertDonation(
        db,
        { donor_name: p.name, amount, donation_date: date, phone: p.phone, email: p.email, channel, details, pledge_id: p.id },
        req.user.id
      );
      await db.query("UPDATE pledges SET status = 'fulfilled', donation_id = ?, updated_at = ? WHERE id = ?", [id, new Date().toISOString(), p.id]);
      return id;
    });
    res.status(201).json({
      pledge: pledgeOut(await one(req.db, `${SELECT} WHERE p.id = ?`, [pledgeId])),
      donationId,
    });
  })
);

router.delete(
  '/:id',
  canWrite,
  wrap(async (req, res) => {
    const row = await one(req.db, 'SELECT id, donation_id FROM pledges WHERE id = ?', [req.params.id]);
    if (!row) throw new HttpError(404, 'No such pledge.');
    // The donation (real money) stays; it just loses its link to the pledge.
    if (row.donation_id) await req.db.query('UPDATE donations SET pledge_id = NULL WHERE id = ?', [row.donation_id]);
    await req.db.query('DELETE FROM pledges WHERE id = ?', [row.id]);
    res.json({ ok: true });
  })
);

export default router;
