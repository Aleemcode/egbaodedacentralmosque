# Egba Odeda Central Mosque — ₦500M Campaign Ecosystem

Complete fundraising campaign assets for **Egba Odeda Central Mosque** (*Along Abeokuta-Ibadan Road, Orile Emere, Odeda LGA, Ogun State*), powered by one shared source of truth: [`campaign-data.json`](campaign-data.json).

---

## Folder Structure

- [`campaign-data.json`](campaign-data.json) — Single source of truth for `campaignTarget` (`₦500,000,000`), `amountReceived`, Zenith Bank accounts (NGN `1312913910` / USD `5076230045`), contacts (`08039177669` / `08035718301`), website domain (`egbaodedacentralmosque.org`), BOQ sponsor materials, and public milestones.
- `assets/` — Native Figma Outfit SVGs (`logo/`), upright extracted architectural renders + interior concepts (`renders/`), scannable QR codes (`qr/`), and bundled `Outfit` fonts (`fonts/`).
- `brand/brand-guide.md` — Native 5-color Figma palette (`#0F1D2B`, `#3A7BB9`, `#4D7398`, `#EDB893`, `#FAF9F5`) and `Outfit` typography rules.
- `strategy/` — `Egba-Odeda-Central-Mosque-Campaign-Strategy.pdf` (2-page committee ratification dossier), `campaign-master-strategy.md`, `copy-and-outreach-kit.md`, and `google-flow-virtual-tour-guide.md`.
- `letterhead/` — Official A4 print PDF (`Egba-Odeda-Central-Mosque-Letterhead.pdf`) and editable Word template (`Egba-Odeda-Central-Mosque-Letterhead.docx`).
- `flyers/` — Automated generator (`build-flyers.mjs`) outputting A4 print PDF/PNG, 1:1 Social PNG, 9:16 WhatsApp Status PNG, and Weekly Shortfall Update PNG inside `flyers/output/`.
- `video/` — Remotion studio generating 48-second branded Virtual Tour MP4s (`egba-odeda-virtual-tour-16x9.mp4` for the website and `egba-odeda-whatsapp-reel-9x16.mp4` for WhatsApp/Reels).
- `website/` — React + Vite + Tailwind CSS donation landing page. Reads live totals and the gallery from the API (falling back to `campaign-data.json`) and posts pledges to it.
- `backend/` — Express API: auth & roles, donations, pledges, gallery images, campaign figures. Postgres in production, SQLite locally. See [`backend/README.md`](backend/README.md).
- `admin/` — The committee's admin, an installable PWA at **`api.egbaodedacentralmosque.org/manage`**: dashboard, donations, pledges, mosque images, donation stats, admin users.
- `vercel.json` / `website/vercel.json` — Vercel build of the public website (`/manage` redirects to the API server).

---

## Recording Donations (Admin at `/manage`)

Day-to-day figures now live in the admin, not in `campaign-data.json`:

- **Donations** → *Record donation* → **Individual donor** for a named person's transfer, cash or POS gift (donor, amount, date, contact, details), or **Public donation** for money raised from the public, such as a Jumu'ah collection or fundraising event (a *source* instead of a donor, and no contact details). The website's *Raised so far* and *Still needed* update within a minute.
- **Pledges** → pledges from the website's *Pledge* tab arrive as **New**; you can also *Add pledge* for one taken by phone. When the money arrives, open it and *Record payment*.
- **Donation stats** → the target and the opening balance (money raised before the admin existed). Outstanding is always target − total raised.
- **Mosque images** → upload construction photos, edit captions, reorder, hide/show in the website gallery.
- **Admin users** (super admins) → add admins/viewers, reset passwords, deactivate.

The flyer and video generators below still read `campaign-data.json`; copy the current *Total raised* from the dashboard into `amountReceived` before regenerating them.

## Weekly 1-Step Update Workflow (Flyers & Video)

1. Open [`campaign-data.json`](campaign-data.json) and update `amountReceived` (e.g., from `2500000` to `12500000`) and `lastUpdated` (e.g., `"2026-12-12"`).
   - **Shortfall** (`500,000,000 − amountReceived`) and **percentage raised** recalculate automatically across flyers, videos, and website.
2. Regenerate all 4 flyers + PDF:
   ```bash
   node flyers/build-flyers.mjs
   ```
3. (Optional) Re-render the Virtual Tour videos with updated numbers:
   ```bash
   cd video && npm run render:all
   ```
4. Sync and rebuild the website (automatically copies updated `campaign-data.json`, latest flyer PDF/PNGs, and `virtual-tour.mp4` into `website/public/`):
   ```bash
   cd website && npm run build
   ```
5. Push to GitHub (`git add . && git commit -m "Update weekly campaign progress" && git push`) — Vercel will auto-deploy!

---

## Deploying to Vercel via GitHub

1. Commit and push all files to `https://github.com/Aleemcode/egbaodedacentralmosque.git`:
   ```bash
   git add .
   git commit -m "Initial Egba Odeda Central Mosque campaign site and assets"
   git push -u origin main
   ```
2. On [vercel.com](https://vercel.com), click **Add New → Project**, import `Aleemcode/egbaodedacentralmosque`, and leave the defaults (the included `vercel.json` automatically configures `cd website && npm install`, `cd website && npm run build`, and `website/dist`).
3. Click **Deploy**, then attach your custom domain `egbaodedacentralmosque.org` under **Project Settings → Domains**.

Vercel hosts only the public website. Its production build calls the API at `https://api.egbaodedacentralmosque.org` (set in `website/.env.production`), and `/manage` redirects there.

### The API and admin (Ubuntu server)

The Express API and the `/manage` admin run on an Ubuntu server at **`api.egbaodedacentralmosque.org`** (nginx → systemd service, PostgreSQL). Point that DNS record at the server, then:

- **First deploy:** edit the variables at the top of `deploy.sh` (source path, database name, super admin email, `CERTBOT_EMAIL` for HTTPS), copy it to the server and run `sudo bash deploy.sh`. It creates the database role and password, writes `backend/.env`, picks port 4500 (or the next free one), installs the systemd service, configures nginx and gets a Let's Encrypt certificate.
- **Updates:** `sudo bash update.sh` pulls `main`, installs dependencies, runs the tests, builds the admin, migrates the database and restarts the API and nginx. It stops before restarting if tests or the build fail.

The admin is then at `https://api.egbaodedacentralmosque.org/manage/`.

### Activating Your GoFundMe / LaunchGood Link
Paste the live URL into `internationalGiving.url` inside [`campaign-data.json`](campaign-data.json), rebuild, and push.
