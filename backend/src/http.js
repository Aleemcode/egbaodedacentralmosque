/** Shared HTTP helpers: errors, input parsing and a small in-memory rate limiter. */

export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Field readers that throw a 400 with a readable message on bad input. */
export const field = {
  text(body, key, { required = false, max = 500, label = key } = {}) {
    const raw = body?.[key];
    const v = raw === undefined || raw === null ? '' : String(raw).trim();
    if (required && !v) throw new HttpError(400, `${label} is required.`);
    if (v.length > max) throw new HttpError(400, `${label} must be ${max} characters or fewer.`);
    return v || null;
  },
  email(body, key, { required = false, label = 'Email' } = {}) {
    const v = field.text(body, key, { required, max: 200, label });
    if (v && !EMAIL_RE.test(v)) throw new HttpError(400, `${label} doesn't look like an email address.`);
    return v ? v.toLowerCase() : null;
  },
  phone(body, key, { required = false, label = 'Phone' } = {}) {
    const v = field.text(body, key, { required, max: 40, label });
    if (v && !/^[+\d][\d\s()-]{5,}$/.test(v)) throw new HttpError(400, `${label} doesn't look like a phone number.`);
    return v;
  },
  amount(body, key, { required = true, label = 'Amount', min = 1, max = 100_000_000_000 } = {}) {
    const raw = body?.[key];
    if (raw === undefined || raw === null || raw === '') {
      if (required) throw new HttpError(400, `${label} is required.`);
      return null;
    }
    const n = typeof raw === 'number' ? raw : Number(String(raw).replace(/[₦,\s]/g, ''));
    if (!Number.isFinite(n) || !Number.isInteger(n)) throw new HttpError(400, `${label} must be a whole naira amount.`);
    if (n < min || n > max) throw new HttpError(400, `${label} must be between ₦${min.toLocaleString()} and ₦${max.toLocaleString()}.`);
    return n;
  },
  date(body, key, { required = true, label = 'Date' } = {}) {
    const v = field.text(body, key, { required, max: 10, label });
    if (!v) return null;
    if (!DATE_RE.test(v) || Number.isNaN(Date.parse(v))) throw new HttpError(400, `${label} must be a date (YYYY-MM-DD).`);
    return v;
  },
  oneOf(body, key, options, { required = true, label = key, fallback } = {}) {
    const v = body?.[key] ?? fallback;
    if (v === undefined || v === null || v === '') {
      if (required) throw new HttpError(400, `${label} is required.`);
      return null;
    }
    if (!options.includes(v)) throw new HttpError(400, `${label} must be one of: ${options.join(', ')}.`);
    return v;
  },
  bool(body, key, fallback = false) {
    const v = body?.[key];
    if (v === undefined) return fallback;
    return v === true || v === 1 || v === '1' || v === 'true';
  },
};

/** Only the keys present in `body` — for partial updates. */
export function has(body, key) {
  return body && Object.prototype.hasOwnProperty.call(body, key);
}

/** Wraps async route handlers so rejections reach the error middleware. */
export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/**
 * Fixed-window limiter keyed by IP. Per instance only: on serverless it slows abuse
 * rather than stopping it outright, which is the point for a login form.
 */
export function rateLimit({ windowMs, max, message = 'Too many attempts. Please wait a few minutes and try again.' }) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    let entry = hits.get(key);
    if (!entry || entry.reset < now) {
      entry = { count: 0, reset: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    if (hits.size > 5000) {
      for (const [k, e] of hits) if (e.reset < now) hits.delete(k);
    }
    if (entry.count > max) {
      res.set('Retry-After', String(Math.ceil((entry.reset - now) / 1000)));
      return next(new HttpError(429, message));
    }
    next();
  };
}

export function paging(query, { defaultLimit = 50, maxLimit = 200 } = {}) {
  const limit = Math.min(maxLimit, Math.max(1, Number(query.limit) || defaultLimit));
  const page = Math.max(1, Number(query.page) || 1);
  return { limit, offset: (page - 1) * limit, page };
}

/** Escapes a value for a CSV cell, defusing spreadsheet formula injection. */
export function csvCell(v) {
  if (v === null || v === undefined) return '';
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function sendCsv(res, filename, header, rows) {
  const body = [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', `attachment; filename="${filename}"`);
  res.send('﻿' + body);
}
