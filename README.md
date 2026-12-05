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
- `website/` — React + Vite + Tailwind CSS donation landing page.
- `vercel.json` — Root Vercel build configuration (`website/` → `website/dist`).

---

## Weekly 1-Step Update Workflow (Whenever Donations Increase)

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

### Activating Your GoFundMe / LaunchGood Link
Paste the live URL into `internationalGiving.url` inside [`campaign-data.json`](campaign-data.json), rebuild, and push.
