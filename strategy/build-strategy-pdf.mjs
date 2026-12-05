import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(rootDir, 'campaign-data.json'), 'utf8'));

if (data.campaignTarget !== 500000000) {
  throw new Error(`Expected public campaignTarget 500000000, got ${data.campaignTarget}`);
}

const target = Number(data.campaignTarget);
const received = Number(data.amountReceived);
const shortfall = Math.max(0, target - received);
const pct = Math.min(100, Math.max(0, (received / target) * 100)).toFixed(1);

const fmtNaira = (n) => '₦' + Number(n).toLocaleString('en-NG');
const targetStr = fmtNaira(target);
const receivedStr = fmtNaira(received);
const shortfallStr = fmtNaira(shortfall);

const ngnAcct = data.bankAccounts.find((b) => b.currency === 'NGN');
const usdAcct = data.bankAccounts.find((b) => b.currency === 'USD');
const contactLine = data.contacts.map((c) => c.display).join('  /  ');

const readAsset = (rel) => fs.readFileSync(path.join(rootDir, rel), 'utf8');
const logoHorizInverse = readAsset('assets/logo/logo-horizontal-inverse.svg');
const qrSvg = readAsset('assets/qr/donate-qr.svg');

const fontBaseUrl = `file://${path.join(rootDir, 'assets', 'fonts')}`;
const rendersBaseUrl = `file://${path.join(rootDir, 'assets', 'renders')}`;

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Egba Odeda Central Mosque — Campaign Strategy & Ratification Dossier</title>
<style>
  @font-face { font-family: 'Outfit'; font-weight: 400; font-style: normal; src: url('${fontBaseUrl}/outfit-latin-400-normal.woff2') format('woff2'); }
  @font-face { font-family: 'Outfit'; font-weight: 500; font-style: normal; src: url('${fontBaseUrl}/outfit-latin-500-normal.woff2') format('woff2'); }
  @font-face { font-family: 'Outfit'; font-weight: 600; font-style: normal; src: url('${fontBaseUrl}/outfit-latin-600-normal.woff2') format('woff2'); }
  @font-face { font-family: 'Outfit'; font-weight: 700; font-style: normal; src: url('${fontBaseUrl}/outfit-latin-700-normal.woff2') format('woff2'); }
  @font-face { font-family: 'Outfit'; font-weight: 800; font-style: normal; src: url('${fontBaseUrl}/outfit-latin-800-normal.woff2') format('woff2'); }

  @page {
    size: A4 portrait;
    margin: 10mm 13mm 11mm 13mm;
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    font-family: 'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    color: #0F1D2B;
    background: #FFFFFF;
    font-size: 9pt;
    line-height: 1.42;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  code {
    font-family: 'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    font-weight: 700;
    color: #0F1D2B;
  }

  .tabular { font-variant-numeric: tabular-nums; }
  svg { display: block; width: 100%; height: 100%; }

  /* Cover Banner on Page 1 */
  .cover-head {
    background: #0F1D2B;
    color: #FAF9F5;
    padding: 16px 20px;
    border-radius: 10px;
    border-bottom: 4px solid #EDB893;
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 14px;
  }
  .logo-box { width: 190px; height: 58px; }
  .doc-meta { text-align: right; }
  .doc-pill {
    display: inline-block;
    background: #EDB893;
    color: #0F1D2B;
    font-size: 7.5pt;
    font-weight: 800;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    padding: 3px 9px;
    border-radius: 4px;
    margin-bottom: 4px;
  }
  .doc-sub { font-size: 8.5pt; color: #E2E8F0; font-weight: 500; }

  .hero-summary {
    background: #FAF9F5;
    border: 1.5px solid #D9E4EE;
    border-radius: 10px;
    padding: 14px 16px;
    margin-bottom: 14px;
    break-inside: avoid;
  }
  .title-main {
    font-size: 18pt;
    font-weight: 800;
    color: #0F1D2B;
    line-height: 1.15;
    margin-bottom: 4px;
  }
  .title-main span { color: #3A7BB9; }
  .lead-copy { font-size: 9.5pt; color: #4D7398; margin-bottom: 10px; }

  .kpi-row {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    margin-bottom: 10px;
  }
  .kpi {
    background: #FFFFFF;
    border: 1px solid #D9E4EE;
    border-radius: 7px;
    padding: 8px 10px;
  }
  .kpi.dark { background: #0F1D2B; border-color: #0F1D2B; color: #FFFFFF; }
  .kpi.sand { background: #FDF5EF; border-color: #EDB893; }
  .kpi-l { font-size: 7pt; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: #4D7398; }
  .kpi.dark .kpi-l { color: #EDB893; }
  .kpi.sand .kpi-l { color: #8A4F28; }
  .kpi-v { font-size: 12pt; font-weight: 800; margin-top: 2px; }

  .thumb-strip {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
  }
  .thumb {
    border: 1px solid #D9E4EE;
    border-radius: 6px;
    overflow: hidden;
    background: #FFFFFF;
  }
  .thumb img { width: 100%; height: 64px; object-fit: cover; display: block; }
  .thumb div { font-size: 7.5pt; font-weight: 700; color: #0F1D2B; padding: 4px 6px; }

  h2.sec {
    font-size: 10.5pt;
    font-weight: 800;
    color: #0F1D2B;
    border-left: 4px solid #3A7BB9;
    padding-left: 9px;
    margin: 9px 0 5px 0;
    break-after: avoid;
  }
  h3.sub {
    font-size: 8.8pt;
    font-weight: 800;
    color: #3A7BB9;
    margin: 2px 0 3px 0;
    break-after: avoid;
  }

  .card {
    background: #FAF9F5;
    border: 1px solid #D9E4EE;
    border-radius: 8px;
    padding: 7px 10px;
    margin-bottom: 6px;
    break-inside: avoid;
  }

  .grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-bottom: 6px;
    break-inside: avoid;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 6px;
    font-size: 8pt;
    break-inside: avoid;
  }
  th {
    background: #0F1D2B;
    color: #FAF9F5;
    text-align: left;
    padding: 4.5px 6px;
    font-weight: 700;
    font-size: 7.2pt;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  td {
    border-bottom: 1px solid #D9E4EE;
    padding: 4px 6px;
    vertical-align: top;
  }
  tr:nth-child(even) td { background: #FAF9F5; }
  tr.total-row td {
    background: #EDF4FA;
    font-weight: 800;
    color: #0F1D2B;
    border-top: 1.5px solid #3A7BB9;
  }

  ul.clean { padding-left: 14px; font-size: 8.2pt; line-height: 1.38; }
  ul.clean li { margin-bottom: 2.5px; }

  .callout-internal {
    background: #FDF5EF;
    border: 1.5px solid #EDB893;
    border-left: 5px solid #8A4F28;
    border-radius: 8px;
    padding: 7px 10px;
    margin: 6px 0;
    break-inside: avoid;
  }
  .callout-title { font-size: 7.8pt; font-weight: 800; color: #8A4F28; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 2px; }

  .acct-strip {
    background: #0F1D2B;
    color: #FAF9F5;
    border-radius: 9px;
    padding: 9px 12px;
    display: grid;
    grid-template-columns: 1fr 110px;
    gap: 10px;
    align-items: center;
    margin: 6px 0;
    border-bottom: 3px solid #EDB893;
    break-inside: avoid;
  }
  .qr-mini {
    background: #FAF9F5;
    border-radius: 6px;
    padding: 5px;
    text-align: center;
  }
  .qr-mini-svg { width: 58px; height: 58px; margin: 0 auto; }

  .ratify-box {
    border: 1.5px solid #0F1D2B;
    border-radius: 9px;
    padding: 8px 11px;
    margin-top: 6px;
    break-inside: avoid;
    background: #FFFFFF;
  }
  .ratify-head {
    font-size: 9.5pt;
    font-weight: 800;
    color: #0F1D2B;
    margin-bottom: 2px;
  }
  .ratify-note {
    font-size: 7.8pt;
    color: #4D7398;
    margin-bottom: 5px;
  }
  .sig-table td { height: 18px; padding: 3px 6px; }
</style>
</head>
<body>
  <header class="cover-head">
    <div class="logo-box">${logoHorizInverse}</div>
    <div class="doc-meta">
      <div class="doc-pill">Committee Review &amp; Ratification Dossier</div>
      <div class="doc-sub">Updated: ${data.lastUpdated} · ${data.websiteDomain}</div>
    </div>
  </header>

  <section class="hero-summary">
    <h1 class="title-main">₦500M Fundraising, Marketing &amp; <span>Campaign Master Strategy</span></h1>
    <p class="lead-copy">${data.fullProjectTitle} — ${data.location}</p>

    <div class="kpi-row tabular">
      <div class="kpi dark">
        <div class="kpi-l">Committee Target</div>
        <div class="kpi-v">${targetStr}</div>
      </div>
      <div class="kpi">
        <div class="kpi-l">Amount Received</div>
        <div class="kpi-v" style="color:#3A7BB9;">${receivedStr}</div>
      </div>
      <div class="kpi sand">
        <div class="kpi-l">Shortfall Needed</div>
        <div class="kpi-v" style="color:#8A4F28;">${shortfallStr}</div>
      </div>
      <div class="kpi">
        <div class="kpi-l">Progress</div>
        <div class="kpi-v" style="color:#3A7BB9;">${pct}% Raised</div>
      </div>
    </div>

    <div class="thumb-strip">
      <div class="thumb">
        <img src="${rendersBaseUrl}/04-main-mosque-hero-perspective.png" alt="Main Mosque" />
        <div>1. Main Central Mosque</div>
      </div>
      <div class="thumb">
        <img src="${rendersBaseUrl}/07-interior-main-prayer-hall.png" alt="Interior Prayer Hall" />
        <div>2. Two-Storey Prayer Hall</div>
      </div>
      <div class="thumb">
        <img src="${rendersBaseUrl}/02-washing-centre-courtyard.png" alt="Spiritual Washing Centre" />
        <div>3. Washing Centre &amp; Hall</div>
      </div>
      <div class="thumb">
        <img src="${rendersBaseUrl}/03-commercial-shops-waqf.png" alt="5 Waqf Shops" />
        <div>4. 5 Waqf Retail Shops</div>
      </div>
    </div>
  </section>

  <h2 class="sec">1. Core Narrative &amp; Strategic Positioning</h2>
  <div class="card">
    <p><strong>Campaign Theme:</strong> <em>“Build a House of Allah. Leave a Legacy That Sustains Itself.”</em></p>
    <ul class="clean" style="margin-top:6px;">
      <li><strong>Sadaqah Jariyah Hook:</strong> Every Salah, Jumu'ah, Tarawih, Qur'an session, and dignified Janazah wash writes continuous reward for donors and late parents.</li>
      <li><strong>Strategic Highway Landmark:</strong> Prominently located along the Abeokuta–Ibadan Road at Orile Emere, Odeda LGA — serving residents, travellers, and Egba communities.</li>
      <li><strong>Built-In Waqf Sustainability:</strong> Five commercial lock-up shops generate recurring maintenance revenue so the complex sustains its own utilities and upkeep long-term.</li>
      <li><strong>Strict Public Financial Discipline:</strong> All public assets strictly carry the committee's <strong>${targetStr}</strong> goal alongside live <strong>Received</strong> and <strong>Shortfall</strong> tracking.</li>
    </ul>
  </div>

  <h2 class="sec">2. Hybrid Fundraising Roadmap (Construction Stages × Outreach Phases)</h2>
  <div class="grid-2">
    <div class="card" style="margin-bottom:0;">
      <h3 class="sub">A. Public Construction Milestones (${targetStr})</h3>
      <table style="margin-bottom:0;" class="tabular">
        <thead><tr><th>Stage</th><th>Scope</th><th style="text-align:right;">Allocation</th></tr></thead>
        <tbody>
          ${data.constructionMilestones
            .map(
              (m) =>
                `<tr><td><strong>${m.phase}</strong></td><td>${m.title}</td><td style="text-align:right;">${fmtNaira(m.allocation)}</td></tr>`
            )
            .join('')}
          <tr class="total-row"><td colspan="2">Public Complex Goal</td><td style="text-align:right;">${targetStr}</td></tr>
        </tbody>
      </table>
    </div>

    <div class="card" style="margin-bottom:0;">
      <h3 class="sub">B. 5-Phase Committee Rollout Sequence</h3>
      <ul class="clean">
        <li><strong>Phase 1 — Founding Pillars (First ₦100M):</strong> Private outreach to Trustees, Egba elders, HNWIs, and diaspora leaders via Official Letterhead before public push.</li>
        <li><strong>Phase 2 — Public &amp; Jumu'ah Blitz (→ ₦200M):</strong> Synchronized Jumu'ah Imam announcements across Odeda/Abeokuta/Lagos + 3D Virtual Tour launch.</li>
        <li><strong>Phase 3 — Material Sprint (→ ₦350M):</strong> Micro-drives ("10,000 Blocks Weekend", "Cement Week", "Borehole Drive") using the website BOQ calculator.</li>
        <li><strong>Phase 4 — Corporate &amp; Diaspora (→ ₦450M):</strong> UK/US/Canada/UAE Muslim unions, corporate CSR letters, and Zenith USD Domiciliary mobilization.</li>
        <li><strong>Phase 5 — Close the Shortfall (→ ₦500M):</strong> Countdown shortfall flyers focused on interior finishing, solar, carpets, and commissioning.</li>
      </ul>
    </div>
  </div>

  <h2 class="sec">3. Material-Anchored Donor Giving Tiers</h2>
  <table class="tabular">
    <thead>
      <tr><th>Tier Name</th><th>Contribution Range</th><th>Concrete Material Anchor</th><th>Acknowledgment</th></tr>
    </thead>
    <tbody>
      <tr><td><strong>Community Builder</strong></td><td>₦5,000 – ₦49,000</td><td>5–49 Blocks (₦1k/pc) or 1–3 Cement Bags (₦13.2k/bag)</td><td>WhatsApp confirmation &amp; prayer du'a</td></tr>
      <tr><td><strong>Brick &amp; Mortar Patron</strong></td><td>₦50,000 – ₦249,000</td><td>50–200 Blocks · 10 Bags Cement (₦132k) · 10 Floor Tile Cartons (₦150k)</td><td>Digital certificate + progress broadcasts</td></tr>
      <tr><td><strong>Sanctuary Pillar</strong></td><td>₦250,000 – ₦999,000</td><td>Single Foreign Door (₦250k) · Double Door (₦455k) · 20–30 m² Paving</td><td>Donor Roll + site photo pack</td></tr>
      <tr><td><strong>Legacy Builder</strong></td><td>₦1,000,000 – ₦2,499,000</td><td>1,000 Blocks (₦1M) · 1 Ton Steel (₦1.35M) · 100 Cement Bags (₦1.32M)</td><td>Official Letterhead appreciation + Roll of Honour</td></tr>
      <tr><td><strong>Water Sadaqah Patron</strong></td><td>₦2,500,000 – ₦4,999,000</td><td>120m Borehole + 2HP Pump (₦2.5M) · 30,000L Water Tower (₦3.5M)</td><td>Family / In-Memory legacy recognition</td></tr>
      <tr><td><strong>Founding Complex Patron</strong></td><td>₦5,000,000 – ₦25M+</td><td>Washing Centre wing · Waqf Shop unit · Hall / Roof Co-Sponsor</td><td>Trustees Honour + Commissioning VIP invite</td></tr>
    </tbody>
  </table>

  <h2 class="sec">4. Multi-Channel Advertising, Diaspora Governance &amp; Weekly Cadence</h2>
  <div class="grid-2">
    <div class="card" style="margin-bottom:0;">
      <h3 class="sub">Paid &amp; Community Channels</h3>
      <ul class="clean">
        <li><strong>Meta Ads (FB &amp; IG):</strong> 50% Local (Abeokuta/Ogun/Lagos/Ibadan) + 50% Diaspora (London, Houston, Atlanta, Toronto, Dubai) funneling to <code>${data.websiteDomain}</code> &amp; WhatsApp.</li>
        <li><strong>WhatsApp Friday Shortfall Engine:</strong> Every Friday at 8:00 AM, circulate the regenerated Weekly Shortfall Flyer + 1 real site photo via Donor Broadcast List.</li>
        <li><strong>Roadside Site Banner:</strong> High-contrast Midnight Navy/Blue/Sand banner at Orile Emere along Abeokuta–Ibadan Road featuring the Hero Render &amp; QR code.</li>
        <li><strong>Jumu'ah Network:</strong> Supply partner Imams with the 60-second announcement script and A4 flyers.</li>
      </ul>
    </div>
    <div class="card" style="margin-bottom:0;">
      <h3 class="sub">International &amp; Weekly Sync</h3>
      <ul class="clean">
        <li><strong>Immediate Diaspora Transfer:</strong> Zenith Bank PLC USD Domiciliary (<code>${usdAcct.accountNumber}</code>).</li>
        <li><strong>GoFundMe / LaunchGood Custody:</strong> Mandated diaspora trustees hold the online campaign, publish weekly remittance proofs to Zenith USD, and set <code>internationalGiving.url</code> in <code>campaign-data.json</code>.</li>
        <li><strong>1-Step Weekly Update:</strong> Edit <code>amountReceived</code> once in <code>campaign-data.json</code> → run <code>node flyers/build-flyers.mjs</code> &amp; <code>npm run build</code> to sync website &amp; all 4 flyers automatically.</li>
      </ul>
    </div>
  </div>

  <div class="acct-strip tabular">
    <div>
      <div style="font-size:8pt;font-weight:800;color:#EDB893;text-transform:uppercase;letter-spacing:0.08em;">Official Project Donation Channels — ${ngnAcct.bank}</div>
      <div style="font-size:10.5pt;font-weight:700;margin:2px 0 4px 0;">${ngnAcct.accountName}</div>
      <div style="font-size:9.5pt;"><strong>NGN:</strong> ${ngnAcct.accountNumber} &nbsp;|&nbsp; <strong>USD Domiciliary:</strong> ${usdAcct.accountNumber} &nbsp;|&nbsp; <strong>Contacts:</strong> ${contactLine}</div>
    </div>
    <div class="qr-mini">
      <div class="qr-mini-svg">${qrSvg}</div>
      <div style="font-size:6.5pt;font-weight:800;color:#3A7BB9;margin-top:2px;">Scan to Donate</div>
    </div>
  </div>

  <div class="callout-internal">
    <div class="callout-title">Internal Committee Governance Note — Not For Public Release</div>
    <p style="font-size:8.5pt;">On Page 1 of the internal November 2026 Consolidated Material Schedule Summary, <em>Cement (Standard)</em> totals <code>2,574 bags</code> (₦33,976,800), whereas the itemized <em>Where Used</em> breakdown sums to <code>3,570 bags</code>. The Quantity Surveyor should reconcile this internally during procurement; all public flyers and web pages strictly display the committee's ratified <strong>${targetStr}</strong> goal.</p>
  </div>

  <section class="ratify-box">
    <div class="ratify-head">5. Formal Committee Ratification &amp; Sign-Off</div>
    <p class="ratify-note">Adopted by the Building &amp; Fundraising Committee of Egba Odeda Central Mosque as the official operating strategy for the ${targetStr} campaign:</p>
    <table class="sig-table" style="margin-bottom:0;">
      <thead>
        <tr>
          <th style="width:28%;">Committee Role</th>
          <th style="width:32%;">Full Name</th>
          <th style="width:24%;">Signature</th>
          <th style="width:16%;">Date</th>
        </tr>
      </thead>
      <tbody>
        <tr><td><strong>Building Committee Chairman</strong></td><td></td><td></td><td></td></tr>
        <tr><td><strong>Chief Imam / Spiritual Lead</strong></td><td></td><td></td><td></td></tr>
        <tr><td><strong>Campaign Manager</strong></td><td></td><td></td><td></td></tr>
        <tr><td><strong>Finance &amp; Audit Lead</strong></td><td></td><td></td><td></td></tr>
        <tr><td><strong>Construction &amp; Technical Lead</strong></td><td></td><td></td><td></td></tr>
      </tbody>
    </table>
  </section>
</body>
</html>`;

const htmlPath = path.join(__dirname, 'campaign-strategy.html');
const pdfPath = path.join(__dirname, 'Egba-Odeda-Central-Mosque-Campaign-Strategy.pdf');
fs.writeFileSync(htmlPath, html, 'utf8');

const chromeBin = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const chromeProfile = '/tmp/chrome-headless';
fs.mkdirSync(chromeProfile, { recursive: true });

execFileSync(chromeBin, [
  '--headless=new',
  '--disable-gpu',
  `--user-data-dir=${chromeProfile}`,
  '--no-pdf-header-footer',
  `--print-to-pdf=${pdfPath}`,
  `file://${encodeURI(htmlPath).replace(/#/g, '%23')}`,
], { stdio: 'inherit' });

execFileSync('pdftoppm', ['-png', '-r', '130', pdfPath, '/tmp/strategy-page'], { stdio: 'inherit' });
console.log('Generated Strategy PDF:', pdfPath);
