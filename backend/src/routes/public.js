import { Router } from 'express';
import { HttpError, rateLimit, wrap } from '../http.js';
import { campaignSummary } from '../stats.js';
import { imageOut } from './images.js';
import { insertPledge, readPledge } from './pledges.js';

/** Endpoints the public website calls. No auth; short CDN caching where it is safe. */
const router = Router();

const cacheShort = (res) => res.set('Cache-Control', 'public, max-age=30, s-maxage=60, stale-while-revalidate=300');

router.get(
  '/summary',
  wrap(async (req, res) => {
    const s = await campaignSummary(req.db);
    cacheShort(res);
    res.json({
      target: s.target,
      totalRaised: s.totalRaised,
      outstanding: s.outstanding,
      percent: s.percent,
      lastUpdated: s.lastUpdated,
    });
  })
);

router.get(
  '/images',
  wrap(async (req, res) => {
    const rows = await req.db.query(
      'SELECT id, title, caption, category, url, mime, size_bytes, sort_order, published, created_at, updated_at FROM images WHERE published = 1 ORDER BY sort_order ASC, created_at ASC'
    );
    cacheShort(res);
    res.json({
      images: rows.map((r) => {
        const { id, title, caption, category, src } = imageOut(r);
        return { id, title, caption, category, src };
      }),
    });
  })
);


const pledgeLimiter = rateLimit({
  windowMs: 60 * 60_000,
  max: 8,
  message: 'Thank you — we have several pledges from you already. Please reach the committee on WhatsApp for more.',
});

router.post(
  '/pledges',
  pledgeLimiter,
  wrap(async (req, res) => {
    // Honeypot: a hidden field people never see, but form-filling bots do.
    if (req.body?.website) return res.status(201).json({ ok: true });
    if (req.body?.consent !== true) {
      throw new HttpError(400, 'Please agree to be contacted about your pledge.');
    }
    const p = readPledge(req.body);
    await insertPledge(req.db, p, { source: 'website' });
    res.status(201).json({ ok: true, amount: p.amount });
  })
);

export default router;
