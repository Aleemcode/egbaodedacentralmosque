import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { requireAppHeader, requireAuth, seedSuperadmin } from './auth.js';
import { config } from './config.js';
import { getDb } from './db/index.js';
import { HttpError } from './http.js';
import authRoutes from './routes/auth.js';
import campaignRoutes from './routes/campaign.js';
import donationRoutes from './routes/donations.js';
import imageRoutes, { serveMedia } from './routes/images.js';
import pledgeRoutes from './routes/pledges.js';
import publicRoutes from './routes/public.js';
import userRoutes from './routes/users.js';

/**
 * Builds the Express app.
 *  - `/api/public/*`, `/api/media/:id`: what the website reads and the pledge form posts to.
 *  - `/api/auth/*`, `/api/admin/*`: the /manage admin (session cookie).
 *  - With `serveStatic`, also the built website at `/` and the admin PWA at `/manage`.
 *
 * `db` is a function returning the database promise, so tests can pass their own.
 */
export function createApp({ db = getDb, serveStatic = false } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  let seeded = null;
  const dbReady = () =>
    db().then(async (handle) => {
      seeded ??= seedSuperadmin(handle).catch((err) => {
        seeded = null;
        throw err;
      });
      await seeded;
      return handle;
    });

  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.set('X-Frame-Options', 'SAMEORIGIN');
    next();
  });

  const api = express.Router();
  api.use(express.json({ limit: '100kb' }));
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    dbReady()
      .then((handle) => {
        req.db = handle;
        next();
      })
      .catch(next);
  });

  api.get('/health', (req, res) => res.json({ ok: true, engine: req.db.engine }));

  // The public site may be served from another origin (e.g. a preview deploy); allow the configured ones.
  api.use('/public', (req, res, next) => {
    const origin = req.get('origin');
    if (origin && config.corsOrigins.includes(origin)) {
      res.set('Access-Control-Allow-Origin', origin);
      res.set('Vary', 'Origin');
      res.set('Access-Control-Allow-Methods', 'GET, POST');
      res.set('Access-Control-Allow-Headers', 'Content-Type');
      if (req.method === 'OPTIONS') return res.status(204).end();
    }
    next();
  });
  api.use('/public', publicRoutes);
  api.get('/media/:id', serveMedia);

  api.use('/auth', requireAppHeader, authRoutes);

  const admin = express.Router();
  admin.use(requireAppHeader, requireAuth());
  admin.use('/', campaignRoutes);
  admin.use('/donations', donationRoutes);
  admin.use('/pledges', pledgeRoutes);
  admin.use('/images', imageRoutes);
  admin.use('/users', userRoutes);
  api.use('/admin', admin);

  api.use((req, res, next) => next(new HttpError(404, 'Not found.')));
  app.use('/api', api);

  if (serveStatic) mountStatic(app);

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    let status = err.status || err.statusCode || 500;
    let message = err.message;
    if (err.type === 'entity.too.large') message = 'That upload is too large.';
    else if (err.type === 'entity.parse.failed') message = 'The request body is not valid JSON.';
    else if (status >= 500) {
      console.error(err);
      message = 'Something went wrong on the server. Please try again.';
      status = 500;
    }
    res.status(status).json({ error: message, ...(err.details ? { details: err.details } : {}) });
  });

  return app;
}

/** Standalone hosting: the website at `/`, the admin PWA at `/manage`, each with an SPA fallback. */
function mountStatic(app) {
  const spa = (mount, dir, { noCache = [] } = {}) => {
    const index = path.join(dir, 'index.html');
    if (!fs.existsSync(index)) {
      console.warn(`[static] ${dir} has no build; ${mount} will 404. Run its build first.`);
      return;
    }
    app.use(
      mount,
      express.static(dir, {
        index: false,
        setHeaders(res, file) {
          const name = path.basename(file);
          if (file.includes(`${path.sep}assets${path.sep}`)) res.set('Cache-Control', 'public, max-age=31536000, immutable');
          else if (noCache.includes(name)) res.set('Cache-Control', 'no-cache');
        },
      })
    );
    app.get(mount === '/' ? /^(?!\/api\/|\/manage(\/|$)).*/ : new RegExp(`^${mount}(/.*)?$`), (req, res) => {
      res.set('Cache-Control', 'no-cache');
      res.sendFile(index);
    });
  };
  // The admin first, so `/manage` never falls through to the website.
  spa('/manage', config.adminDist, { noCache: ['sw.js', 'manifest.webmanifest'] });
  // The website's public/ folder too, so /renders etc. resolve even before the website is built.
  const websitePublic = path.join(path.dirname(config.websiteDist), 'public');
  if (fs.existsSync(websitePublic)) app.use(express.static(websitePublic, { index: false }));
  spa('/', config.websiteDist);
}
