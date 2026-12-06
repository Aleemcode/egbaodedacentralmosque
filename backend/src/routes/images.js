import crypto from 'node:crypto';
import express, { Router } from 'express';
import { SESSION_COOKIE, canWrite, readCookie, userForToken } from '../auth.js';
import { one } from '../db/index.js';
import { HttpError, field, has, wrap } from '../http.js';

export const IMAGE_CATEGORIES = ['exterior', 'interior', 'progress', 'community'];
const MIME_TYPES = ['image/webp', 'image/jpeg', 'image/png', 'image/avif'];
/** Vercel caps a function request at 4.5 MB; the admin resizes before upload to stay well under. */
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

const COLUMNS = 'id, title, caption, category, url, mime, size_bytes, sort_order, published, created_at, updated_at';

/** Static renders keep their path; uploads are served from the database. */
export function imageSrc(r) {
  return r.url || `/api/media/${r.id}?v=${encodeURIComponent(r.updated_at)}`;
}

export function imageOut(r) {
  return {
    id: r.id,
    title: r.title,
    caption: r.caption,
    category: r.category,
    src: imageSrc(r),
    builtIn: Boolean(r.url),
    mime: r.mime,
    sizeBytes: r.size_bytes == null ? null : Number(r.size_bytes),
    sortOrder: Number(r.sort_order),
    published: Boolean(r.published),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/** Checks the file's leading bytes really are the image type it claims. */
function sniff(buf) {
  if (buf.length < 12) return null;
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'image/webp';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.subarray(4, 12).toString('ascii').startsWith('ftypavi')) return 'image/avif';
  return null;
}

const router = Router();

router.get(
  '/',
  wrap(async (req, res) => {
    const rows = await req.db.query(`SELECT ${COLUMNS} FROM images ORDER BY sort_order ASC, created_at ASC`);
    res.json({ images: rows.map(imageOut) });
  })
);

/**
 * Upload: the body is the raw image bytes; title, caption and category ride in the query string.
 * Raw bytes avoid a multipart parser and base64's 33% overhead.
 */
router.post(
  '/',
  canWrite,
  express.raw({ type: MIME_TYPES, limit: MAX_IMAGE_BYTES }),
  wrap(async (req, res) => {
    if (!Buffer.isBuffer(req.body) || !req.body.length) {
      throw new HttpError(400, 'Send the image as a WebP, JPEG, PNG or AVIF file.');
    }
    const mime = sniff(req.body);
    if (!mime) throw new HttpError(400, "That file isn't a WebP, JPEG, PNG or AVIF image.");
    const title = field.text(req.query, 'title', { required: true, max: 120, label: 'Title' });
    const caption = field.text(req.query, 'caption', { max: 300, label: 'Caption' });
    const category = field.oneOf(req.query, 'category', IMAGE_CATEGORIES, { fallback: 'progress', label: 'Category' });
    const published = field.bool(req.query, 'published', true) ? 1 : 0;

    const last = await one(req.db, 'SELECT COALESCE(MAX(sort_order), -1) AS m FROM images');
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    await req.db.query(
      `INSERT INTO images (id, title, caption, category, url, mime, data, size_bytes, sort_order, published, created_at, updated_at)
       VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?)`,
      [id, title, caption, category, mime, req.body, req.body.length, Number(last.m) + 1, published, now, now]
    );
    res.status(201).json({ image: imageOut(await one(req.db, `SELECT ${COLUMNS} FROM images WHERE id = ?`, [id])) });
  })
);

/** New order for the gallery: the full list of ids, first to last. */
router.put(
  '/order',
  canWrite,
  wrap(async (req, res) => {
    const ids = req.body?.ids;
    if (!Array.isArray(ids) || ids.some((x) => typeof x !== 'string')) throw new HttpError(400, 'Send the image ids in order.');
    const now = new Date().toISOString();
    await req.db.tx(async (db) => {
      for (const [i, id] of ids.entries()) {
        await db.query('UPDATE images SET sort_order = ?, updated_at = ? WHERE id = ?', [i, now, id]);
      }
    });
    const rows = await req.db.query(`SELECT ${COLUMNS} FROM images ORDER BY sort_order ASC, created_at ASC`);
    res.json({ images: rows.map(imageOut) });
  })
);

router.patch(
  '/:id',
  canWrite,
  wrap(async (req, res) => {
    const row = await one(req.db, 'SELECT id FROM images WHERE id = ?', [req.params.id]);
    if (!row) throw new HttpError(404, 'No such image.');
    const u = {};
    if (has(req.body, 'title')) u.title = field.text(req.body, 'title', { required: true, max: 120, label: 'Title' });
    if (has(req.body, 'caption')) u.caption = field.text(req.body, 'caption', { max: 300, label: 'Caption' });
    if (has(req.body, 'category')) u.category = field.oneOf(req.body, 'category', IMAGE_CATEGORIES, { label: 'Category' });
    if (has(req.body, 'published')) u.published = field.bool(req.body, 'published') ? 1 : 0;
    const keys = Object.keys(u);
    if (keys.length) {
      await req.db.query(`UPDATE images SET ${keys.map((k) => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ?`, [
        ...keys.map((k) => u[k]),
        new Date().toISOString(),
        row.id,
      ]);
    }
    res.json({ image: imageOut(await one(req.db, `SELECT ${COLUMNS} FROM images WHERE id = ?`, [row.id])) });
  })
);

router.delete(
  '/:id',
  canWrite,
  wrap(async (req, res) => {
    const result = await req.db.query('DELETE FROM images WHERE id = ?', [req.params.id]);
    if (!result.changes) throw new HttpError(404, 'No such image.');
    res.json({ ok: true });
  })
);

export default router;

/** Public: the bytes of an uploaded image. URLs carry ?v=, so they can be cached for good. */
export const serveMedia = wrap(async (req, res) => {
  const row = await one(req.db, 'SELECT mime, data, published, updated_at FROM images WHERE id = ? AND data IS NOT NULL', [
    req.params.id,
  ]);
  if (!row) throw new HttpError(404, 'Not found.');
  // Hidden images are only shown to signed-in admins (for previews), and never cached publicly.
  const hidden = !row.published;
  if (hidden && !(await userForToken(req.db, readCookie(req, SESSION_COOKIE)))) throw new HttpError(404, 'Not found.');
  const etag = `"${crypto.createHash('sha1').update(row.updated_at).digest('hex')}"`;
  res.set('ETag', etag);
  res.set('Cache-Control', hidden ? 'private, no-store' : req.query.v ? 'public, max-age=31536000, immutable' : 'public, max-age=300');
  res.set('X-Content-Type-Options', 'nosniff');
  if (req.get('if-none-match') === etag) return res.status(304).end();
  res.type(row.mime).send(Buffer.from(row.data));
});
