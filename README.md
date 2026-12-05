# Egba Odeda Central Mosque — ₦500M Campaign Ecosystem

Complete fundraising campaign assets for **Egba Odeda Central Mosque** (*Along Abeokuta-Ibadan Road, Orile Emere, Odeda LGA, Ogun State*), powered by one shared source of truth: [`campaign-data.json`](campaign-data.json).

---

## Folder Structure

- [`campaign-data.json`](campaign-data.json) — Single source of truth for `campaignTarget` (`₦500,000,000`), `amountReceived`, Zenith Bank accounts (NGN `1312913910` / USD `5076230045`), contacts (`08039177669` / `08035718301`), website domain (`egbaodedacentralmosque.org`), BOQ sponsor materials, and public milestones.
- `assets/` — Native Figma Outfit SVGs (`logo/`), upright extracted architectural renders + interior concepts (`renders/`), scannable QR codes (`qr/`), and bundled `Outfit` fonts (`fonts/`).
- `brand/brand-guide.md` — Native 5-color Figma palette (`#0F1D2B`, `#3A7BB9`, `#4D7398`, `#EDB893`, `#FAF9F5`) and `Outfit` typography rules.
- `strategy/` — `campaign-master-strategy.md`, `copy-and-outreach-kit.md`, and `google-flow-virtual-tour-guide.md` (7-scene Veo prompt pack including exterior-to-interior walk-in).
- `letterhead/` — Official A4 print PDF (`Egba-Odeda-Central-Mosque-Letterhead.pdf`) and editable Word template (`Egba-Odeda-Central-Mosque-Letterhead.docx`).
- `flyers/` — Automated generator (`build-flyers.mjs`) outputting A4 print PDF/PNG, 1:1 Social PNG, 9:16 WhatsApp Status PNG, and Weekly Shortfall Update PNG inside `flyers/output/`.
- `website/` — React + Vite + Tailwind CSS donation landing page.

---

## Weekly 1-Step Update Workflow (Whenever Donations Increase)

1. Open [`campaign-data.json`](campaign-data.json) and update `amountReceived` (e.g., from `2500000` to `12500000`) and `lastUpdated` (e.g., `"2026-12-12"`).
   - **Shortfall** (`500,000,000 − amountReceived`) and **percentage raised** recalculate automatically everywhere.
2. Regenerate all 4 flyers + PDF:
   ```bash
   node flyers/build-flyers.mjs
   ```
3. Sync and rebuild the website (automatically copies updated `campaign-data.json` and latest flyer PDF/PNGs into `website/public/`):
   ```bash
   cd website && npm run build
   ```
4. Deploy `website/dist/` (e.g., to Vercel, Netlify, or Cloudflare Pages) and share the new `flyers/output/flyer-weekly-shortfall-update.png`!

### Adding Your Google Flow Virtual Tour Video
Once exported from Google Flow, place the finished MP4 at `website/public/media/virtual-tour.mp4` and rebuild `website/` — the **Virtual Tour → Walkthrough** tab will display your playable video automatically.

### Activating Your GoFundMe / LaunchGood Link
Paste the live URL into `internationalGiving.url` inside [`campaign-data.json`](campaign-data.json) and rebuild `website/`.
# egbaodedacentralmosque
