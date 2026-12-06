# Backend — Express API + `/manage` admin hosting

Express 5 API for the campaign website and the admin PWA in [`../admin`](../admin).

| Path | Who | What |
| :--- | :--- | :--- |
| `GET /api/public/summary` | website | Target, total raised, outstanding, % and last-updated date |
| `GET /api/public/images` | website | Published gallery images, in admin order |
| `POST /api/public/pledges` | website | Pledge form (rate-limited, honeypot, consent required) |
| `GET /api/media/:id` | website | Bytes of an uploaded image (immutable-cached) |
| `/api/auth/*` | admin | Sign in/out, me, change password (session cookie) |
| `/api/admin/*` | admin | Dashboard, campaign figures, donations, pledges, images, users |

## Money rules
- **Total raised = opening balance + every recorded donation.** The opening balance (seeded from `campaign-data.json` → `amountReceived`) covers money received before this system.
- **Outstanding = target − total raised**, always computed, never typed in.
- A pledge is a promise, not money: it only counts once an admin uses **Record payment**, which creates the donation and marks the pledge fulfilled in one transaction.
- Material pledges are re-priced from `campaign-data.json`, never from the browser.

## Roles
| Role | Can |
| :--- | :--- |
| `superadmin` | Everything, plus create/edit/deactivate/delete admins and reset their passwords. The last active super admin can't be removed or demoted. |
| `admin` | Record/edit donations, manage pledges, images and campaign figures |
| `viewer` | Read everything, change nothing |

New accounts and reset passwords are temporary: the person must choose their own at next sign-in.

## Run locally
```bash
cd backend && npm install
SUPERADMIN_EMAIL=you@example.org SUPERADMIN_PASSWORD='a-long-password' npm run dev   # http://localhost:4000
```
`npm run dev` / `npm start` read `backend/.env` (git-ignored; template in `.env.example`). Locally it points at the Postgres database `mosque_project` on `localhost:5432`; start that server with `pg_ctl -D /usr/local/var/postgresql@14 -l /usr/local/var/log/postgresql@14.log start` (or `brew services start postgresql@14`).
Without `DATABASE_URL` it uses SQLite at `backend/data/eocm.sqlite` (Node's built-in `node:sqlite`; Node ≥ 22.13).
The server also serves `website/dist` at `/` and `admin/dist` at `/manage` when they're built.

For hot reload of the UIs, run `npm run dev` in `website/` (port 5173) and/or `admin/` (port 5174, open `/manage/`); both proxy `/api` to port 4000.

Create or reset an account any time: `npm run create-admin -- --email imam@example.org --name "Chief Imam" --role superadmin`

## Tests
```bash
npm test                                                   # SQLite in memory
TEST_DATABASE_URL=postgres://…/empty_db npm test           # same suite on Postgres
```

## Configuration
See [`.env.example`](.env.example). In production `workplan/deploy.sh` writes this file for you (generated database role, port, CORS origins). Otherwise set `DATABASE_URL` (any Postgres), and `SUPERADMIN_EMAIL` / `SUPERADMIN_PASSWORD` for the first boot only (they're ignored once any user exists; remove them afterwards).

## Security notes
- Passwords: scrypt. Sessions: random token in an `HttpOnly`, `SameSite=Strict`, `Secure` (in production) cookie; only its SHA-256 is stored, and sessions are deleted on sign-out, deactivation, role change and password reset.
- CSRF: SameSite plus a required `x-eocm-admin: 1` header on every admin write.
- Login and public pledges are rate-limited per IP (per instance on serverless).
- Uploads are checked by magic bytes (WebP/JPEG/PNG/AVIF only, ≤ 4 MB; the admin resizes to ≤ 2000px WebP first). Hidden images are only served to signed-in admins.
- CSV exports neutralise spreadsheet formulas.
