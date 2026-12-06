import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { createApp } from '../src/app.js';
import { hashPassword } from '../src/auth.js';
import { openMemoryDb } from '../src/db/index.js';

let server;
let base;
let db;

/** A tiny client that keeps its own session cookie, like one browser. */
function client() {
  let cookie = '';
  return async (method, path, body, { raw, headers = {} } = {}) => {
    const res = await fetch(base + path, {
      method,
      headers: {
        'x-eocm-admin': '1',
        ...(cookie ? { cookie } : {}),
        ...(body !== undefined && !raw ? { 'content-type': 'application/json' } : {}),
        ...headers,
      },
      body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    const type = res.headers.get('content-type') || '';
    const data = type.includes('json') ? await res.json() : await res.text();
    return { status: res.status, data, headers: res.headers };
  };
}

before(async () => {
  // TEST_DATABASE_URL runs the same suite against an empty Postgres database.
  db = await openMemoryDb(process.env.TEST_DATABASE_URL);
  const now = new Date().toISOString();
  await db.query(
    `INSERT INTO users (id, email, name, password_hash, role, active, must_change_password, created_at, updated_at)
     VALUES ('root', 'root@example.org', 'Root', ?, 'superadmin', 1, 0, ?, ?)`,
    [await hashPassword('root-password-1'), now, now]
  );
  const app = createApp({ db: async () => db });
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server?.close();
  await db?.close();
});

describe('auth', () => {
  test('admin routes need a session', async () => {
    const res = await client()('GET', '/api/admin/dashboard');
    assert.equal(res.status, 401);
  });

  test('wrong password is refused, right one signs in', async () => {
    const c = client();
    assert.equal((await c('POST', '/api/auth/login', { email: 'root@example.org', password: 'nope-nope-nope' })).status, 401);
    const ok = await c('POST', '/api/auth/login', { email: 'ROOT@example.org', password: 'root-password-1' });
    assert.equal(ok.status, 200);
    assert.equal(ok.data.user.role, 'superadmin');
    assert.equal((await c('GET', '/api/auth/me')).data.user.email, 'root@example.org');
    await c('POST', '/api/auth/logout');
    assert.equal((await c('GET', '/api/auth/me')).status, 401);
  });

  test('mutations need the app header (CSRF guard)', async () => {
    const c = client();
    await c('POST', '/api/auth/login', { email: 'root@example.org', password: 'root-password-1' });
    const res = await c('POST', '/api/admin/donations', { donorName: 'X', amount: 1, date: '2026-01-01' }, { headers: { 'x-eocm-admin': '' } });
    assert.equal(res.status, 403);
  });
});

describe('roles', () => {
  const root = client();
  const viewer = client();
  const admin = client();

  before(async () => {
    await root('POST', '/api/auth/login', { email: 'root@example.org', password: 'root-password-1' });
    for (const [email, role] of [['viewer@example.org', 'viewer'], ['admin@example.org', 'admin']]) {
      const r = await root('POST', '/api/admin/users', { email, name: role, role, password: 'temp-password-1' });
      assert.equal(r.status, 201);
      assert.equal(r.data.user.mustChangePassword, true);
    }
    await viewer('POST', '/api/auth/login', { email: 'viewer@example.org', password: 'temp-password-1' });
    await admin('POST', '/api/auth/login', { email: 'admin@example.org', password: 'temp-password-1' });
  });

  test('viewer can read but not write', async () => {
    assert.equal((await viewer('GET', '/api/admin/dashboard')).status, 200);
    assert.equal((await viewer('POST', '/api/admin/donations', { donorName: 'A', amount: 5, date: '2026-01-01' })).status, 403);
  });

  test('only super admins manage users', async () => {
    assert.equal((await admin('GET', '/api/admin/users')).status, 403);
    assert.equal((await root('GET', '/api/admin/users')).data.users.length, 3);
  });

  test('the last super admin cannot be demoted', async () => {
    const res = await root('PATCH', '/api/admin/users/root', { role: 'admin' });
    assert.equal(res.status, 400);
  });

  test('deactivating a user ends their session', async () => {
    const list = (await root('GET', '/api/admin/users')).data.users;
    const v = list.find((u) => u.email === 'viewer@example.org');
    await root('PATCH', `/api/admin/users/${v.id}`, { active: false });
    assert.equal((await viewer('GET', '/api/admin/dashboard')).status, 401);
  });

  test('changing your own password clears the must-change flag', async () => {
    const r = await admin('POST', '/api/auth/change-password', { currentPassword: 'temp-password-1', newPassword: 'brand-new-pass-2' });
    assert.equal(r.status, 200);
    assert.equal(r.data.user.mustChangePassword, false);
  });
});

describe('money', () => {
  const c = client();
  before(async () => {
    await c('POST', '/api/auth/login', { email: 'root@example.org', password: 'root-password-1' });
  });

  test('total raised = opening balance + donations; outstanding is derived', async () => {
    await c('PATCH', '/api/admin/campaign', { target: 1_000_000, openingBalance: 100_000 });
    const d = await c('POST', '/api/admin/donations', {
      donorName: 'Alhaji Musa',
      amount: '₦250,000',
      date: '2026-11-02',
      phone: '08030000000',
      details: 'Transfer ref 123',
    });
    assert.equal(d.status, 201);
    assert.equal(d.data.donation.amount, 250_000);
    const pub = (await fetch(`${base}/api/public/summary`).then((r) => r.json()));
    assert.equal(pub.totalRaised, 350_000);
    assert.equal(pub.outstanding, 650_000);
    assert.equal(pub.percent, 35);
  });

  test('bad donation input is rejected with a message', async () => {
    const r = await c('POST', '/api/admin/donations', { donorName: '', amount: 10, date: '2026-11-02' });
    assert.equal(r.status, 400);
    assert.match(r.data.error, /Donor/);
    const r2 = await c('POST', '/api/admin/donations', { donorName: 'A', amount: 10.5, date: '2026-11-02' });
    assert.equal(r2.status, 400);
  });

  test('a website pledge reaches the admin, and fulfilling it records a donation', async () => {
    const pub = await fetch(`${base}/api/public/pledges`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Aisha',
        phone: '+234 803 111 2222',
        consent: true,
        items: [{ materialId: 'cement', qty: 10, unitRate: 1 }],
      }),
    });
    assert.equal(pub.status, 201);
    const body = await pub.json();
    assert.equal(body.amount, 132_000, 'unit rate comes from campaign data, not the browser');

    const list = await c('GET', '/api/admin/pledges?status=new');
    const pledge = list.data.pledges.find((p) => p.name === 'Aisha');
    assert.ok(pledge);
    assert.equal(pledge.source, 'website');

    const blocked = await c('PATCH', `/api/admin/pledges/${pledge.id}`, { status: 'fulfilled' });
    assert.equal(blocked.status, 400);

    const before = (await c('GET', '/api/admin/campaign')).data.summary.totalRaised;
    const f = await c('POST', `/api/admin/pledges/${pledge.id}/fulfil`, { amount: 130_000, date: '2026-11-20' });
    assert.equal(f.status, 201);
    assert.equal(f.data.pledge.status, 'fulfilled');
    const afterSummary = (await c('GET', '/api/admin/campaign')).data.summary;
    assert.equal(afterSummary.totalRaised, before + 130_000);

    assert.equal((await c('POST', `/api/admin/pledges/${pledge.id}/fulfil`, {})).status, 409);

    // Deleting that donation reopens the pledge.
    await c('DELETE', `/api/admin/donations/${f.data.donationId}`);
    assert.equal((await c('GET', `/api/admin/pledges/${pledge.id}`)).data.pledge.status, 'contacted');
  });

  test('public pledges need contact details and consent; the honeypot is silent', async () => {
    const post = (b) =>
      fetch(`${base}/api/public/pledges`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
    assert.equal((await post({ name: 'No contact', amount: 5000, consent: true })).status, 400);
    assert.equal((await post({ name: 'No consent', amount: 5000, phone: '08031234567' })).status, 400);
    assert.equal((await post({ name: 'Bot', amount: 5000, phone: '08031234567', consent: true, website: 'spam' })).status, 201);
    const all = await c('GET', '/api/admin/pledges?q=bot');
    assert.equal(all.data.count, 0);
  });

  test('admins can add a pledge directly', async () => {
    const r = await c('POST', '/api/admin/pledges', { name: 'Called in', phone: '08035555555', amount: 1_000_000, adminNotes: 'Rang the Imam' });
    assert.equal(r.status, 201);
    assert.equal(r.data.pledge.source, 'admin');
    assert.equal(r.data.pledge.status, 'contacted');
  });

  test('dashboard adds it all up', async () => {
    const d = (await c('GET', '/api/admin/dashboard')).data;
    assert.equal(d.summary.target, 1_000_000);
    assert.equal(d.months.length, 12);
    assert.ok(d.pledges.open.amount >= 1_000_000);
    assert.equal(d.recentDonations[0].donorName, 'Alhaji Musa');
  });

  test('public donations record a source, never contact details', async () => {
    const r = await c('POST', '/api/admin/donations', {
      kind: 'public',
      donorName: "Jumu'ah collection",
      amount: 85_000,
      date: '2026-11-28',
      phone: '08030000000',
      email: 'x@example.org',
    });
    assert.equal(r.status, 201);
    assert.equal(r.data.donation.kind, 'public');
    assert.equal(r.data.donation.phone, null);
    assert.equal(r.data.donation.email, null);

    const missing = await c('POST', '/api/admin/donations', { kind: 'public', donorName: '', amount: 5, date: '2026-11-28' });
    assert.match(missing.data.error, /Source/);

    // Editing keeps it contact-free even if a phone is sent.
    const e = await c('PATCH', `/api/admin/donations/${r.data.donation.id}`, { phone: '08031111111' });
    assert.equal(e.data.donation.phone, null);

    const list = await c('GET', '/api/admin/donations?kind=public');
    assert.ok(list.data.donations.every((d) => d.kind === 'public'));
    assert.equal(list.data.total, 85_000);

    const dash = (await c('GET', '/api/admin/dashboard')).data;
    assert.equal(dash.byKind.public.amount, 85_000);
    assert.notEqual(dash.largestDonation.donorName, "Jumu'ah collection");
  });

  test('CSV export defuses formulas', async () => {
    await c('POST', '/api/admin/donations', { donorName: '=HYPERLINK("x")', amount: 1000, date: '2026-11-03' });
    const r = await c('GET', '/api/admin/donations/export.csv');
    assert.equal(r.status, 200);
    assert.match(r.data, /'=HYPERLINK/);
  });
});

describe('images', () => {
  const c = client();
  // Smallest valid-looking WebP header plus padding.
  const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBPVP8 '), Buffer.alloc(32)]);

  before(async () => {
    await c('POST', '/api/auth/login', { email: 'root@example.org', password: 'root-password-1' });
  });

  test('built-in renders are seeded', async () => {
    const r = await c('GET', '/api/admin/images');
    assert.equal(r.data.images.length, 7);
    assert.ok(r.data.images.every((i) => i.builtIn));
  });

  test('upload, hide, reorder, serve and delete', async () => {
    const up = await c('POST', '/api/admin/images?title=Site%20progress&category=progress', undefined, {
      raw: webp,
      headers: { 'content-type': 'image/webp' },
    });
    assert.equal(up.status, 201, JSON.stringify(up.data));
    const img = up.data.image;
    assert.match(img.src, /^\/api\/media\//);

    const media = await fetch(base + img.src);
    assert.equal(media.status, 200);
    assert.equal(media.headers.get('content-type'), 'image/webp');

    await c('PATCH', `/api/admin/images/${img.id}`, { published: false });
    assert.equal((await fetch(base + img.src)).status, 404, 'hidden images are not public');
    assert.equal((await c('GET', img.src)).status, 200, 'but admins can preview them');
    const pub = await fetch(`${base}/api/public/images`).then((r) => r.json());
    assert.ok(!pub.images.some((i) => i.id === img.id));

    const ids = (await c('GET', '/api/admin/images')).data.images.map((i) => i.id).reverse();
    const ordered = await c('PUT', '/api/admin/images/order', { ids });
    assert.equal(ordered.data.images[0].id, img.id);

    assert.equal((await c('DELETE', `/api/admin/images/${img.id}`)).status, 200);
  });

  test('a file that is not an image is refused', async () => {
    const r = await c('POST', '/api/admin/images?title=x', undefined, {
      raw: Buffer.from('<svg onload=alert(1)>'.padEnd(40)),
      headers: { 'content-type': 'image/png' },
    });
    assert.equal(r.status, 400);
  });
});
