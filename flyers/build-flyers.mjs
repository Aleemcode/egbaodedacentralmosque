import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const templatesDir = path.join(__dirname, 'templates');
const outputDir = path.join(__dirname, 'output');
fs.mkdirSync(templatesDir, { recursive: true });
fs.mkdirSync(outputDir, { recursive: true });

const data = JSON.parse(fs.readFileSync(path.join(rootDir, 'campaign-data.json'), 'utf8'));

if (data.campaignTarget !== 500000000) {
  throw new Error(`Public campaignTarget must be 500000000, got ${data.campaignTarget}`);
}

const target = Number(data.campaignTarget);
const received = Number(data.amountReceived);
const shortfall = Math.max(0, target - received);
const pct = Math.min(100, Math.max(0, (received / target) * 100));
const pctFormatted = pct.toFixed(1);
const barWidth = received > 0 ? Math.max(2.5, pct).toFixed(2) : '0';

const fmtNaira = (n) => '₦' + Number(n).toLocaleString('en-NG');
const targetStr = fmtNaira(target);
const receivedStr = fmtNaira(received);
const shortfallStr = fmtNaira(shortfall);

const ngnAcct = data.bankAccounts.find((b) => b.currency === 'NGN');
// The USD account was retired; diaspora donors give on LaunchGood.
const usdAcct = data.bankAccounts.find((b) => b.currency === 'USD') ?? { accountNumber: 'LaunchGood', bank: 'Card / USD' };
const contactLine = data.contacts.map((c) => c.display).join('  /  ');

const readAsset = (rel) => fs.readFileSync(path.join(rootDir, rel), 'utf8');
const logoHorizPrimary = readAsset('assets/logo/logo-horizontal-primary.svg');
const logoHorizInverse = readAsset('assets/logo/logo-horizontal-inverse.svg');
const qrSvg = readAsset('assets/qr/donate-qr.svg');

const fontBaseUrl = `file://${path.join(rootDir, 'assets', 'fonts')}`;
const rendersBaseUrl = `file://${path.join(rootDir, 'assets', 'renders')}`;

// Native Figma Logo Palette:
// Navy: #0F1D2B | Mosque Blue: #3A7BB9 | Steel Blue: #4D7398 | Warm Sand: #EDB893 | Warm Ivory: #FAF9F5
const sharedFontsCss = `
  @font-face { font-family: 'Outfit'; font-weight: 400; font-style: normal; src: url('${fontBaseUrl}/outfit-latin-400-normal.woff2') format('woff2'); }
  @font-face { font-family: 'Outfit'; font-weight: 500; font-style: normal; src: url('${fontBaseUrl}/outfit-latin-500-normal.woff2') format('woff2'); }
  @font-face { font-family: 'Outfit'; font-weight: 600; font-style: normal; src: url('${fontBaseUrl}/outfit-latin-600-normal.woff2') format('woff2'); }
  @font-face { font-family: 'Outfit'; font-weight: 700; font-style: normal; src: url('${fontBaseUrl}/outfit-latin-700-normal.woff2') format('woff2'); }
  @font-face { font-family: 'Outfit'; font-weight: 800; font-style: normal; src: url('${fontBaseUrl}/outfit-latin-800-normal.woff2') format('woff2'); }
  @font-face { font-family: 'Outfit'; font-weight: 900; font-style: normal; src: url('${fontBaseUrl}/outfit-latin-900-normal.woff2') format('woff2'); }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: 'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    color: #0F1D2B;
    background: #FAF9F5;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .tabular { font-variant-numeric: tabular-nums; }
  svg { display: block; width: 100%; height: 100%; }
`;

// =========================================================================
// 1. A4 MAIN APPEAL FLYER (794px x 1123px)
// =========================================================================
const a4Html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Egba Odeda Central Mosque — A4 Main Appeal Flyer</title>
<style>
  ${sharedFontsCss}
  @page { size: A4 portrait; margin: 0; }
  html, body { width: 794px; height: 1123px; overflow: hidden; background: #FAF9F5; }
  .sheet {
    width: 794px;
    height: 1123px;
    display: flex;
    flex-direction: column;
    background: #FAF9F5;
    position: relative;
  }
  .top-band {
    background: #0F1D2B;
    padding: 18px 28px 14px 28px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 4px solid #EDB893;
  }
  .logo-box { width: 228px; height: 70px; }
  .header-badge-wrap { text-align: right; }
  .overline-pill {
    display: inline-block;
    background: #EDB893;
    color: #0F1D2B;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    padding: 4px 10px;
    border-radius: 4px;
    margin-bottom: 5px;
  }
  .loc-text {
    color: #FAF9F5;
    font-size: 11.5px;
    font-weight: 500;
    opacity: 0.94;
  }
  .hero-section {
    position: relative;
    height: 298px;
    overflow: hidden;
    background: #0F1D2B;
  }
  .hero-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center 42%;
  }
  .hero-grad {
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg, rgba(15,29,43,0.93) 0%, rgba(15,29,43,0.74) 48%, rgba(15,29,43,0.16) 100%);
  }
  .hero-copy {
    position: absolute;
    left: 28px;
    top: 24px;
    bottom: 24px;
    width: 445px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .hero-kicker {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #EDB893;
  }
  .hero-title {
    font-size: 32px;
    line-height: 1.08;
    font-weight: 800;
    color: #FAF9F5;
    letter-spacing: -0.02em;
    margin: 6px 0 8px 0;
  }
  .hero-title span { color: #EDB893; }
  .hero-sub {
    font-size: 12.5px;
    line-height: 1.45;
    color: #E2E8F0;
    font-weight: 400;
  }
  .hadith-box {
    background: rgba(15, 29, 43, 0.85);
    border-left: 3px solid #EDB893;
    padding: 8px 12px;
    border-radius: 0 6px 6px 0;
  }
  .hadith-q { font-size: 11px; font-weight: 600; color: #FAF9F5; line-height: 1.35; }
  .hadith-s { font-size: 9.5px; color: #EDB893; font-weight: 600; margin-top: 2px; }
  .strip-row {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
    padding: 12px 28px 0 28px;
  }
  .mini-card {
    background: #FFFFFF;
    border: 1px solid #D9E4EE;
    border-radius: 8px;
    overflow: hidden;
  }
  .mini-card img {
    width: 100%;
    height: 82px;
    object-fit: cover;
    display: block;
  }
  .mini-label {
    padding: 5px 8px;
    font-size: 10px;
    font-weight: 700;
    color: #0F1D2B;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .mini-label span { color: #4D7398; font-weight: 600; font-size: 9px; }
  .progress-wrap { padding: 12px 28px 0 28px; }
  .progress-card {
    background: #FFFFFF;
    border: 1.5px solid #3A7BB9;
    border-radius: 10px;
    padding: 14px 18px;
    box-shadow: 0 4px 16px rgba(15, 29, 43, 0.06);
  }
  .progress-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
  }
  .progress-head h2 {
    font-size: 13px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #0F1D2B;
  }
  .updated-pill {
    font-size: 10px;
    font-weight: 700;
    color: #3A7BB9;
    background: #EDF4FA;
    padding: 3px 9px;
    border-radius: 999px;
  }
  .metrics-3 {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
    margin-bottom: 10px;
  }
  .metric-box {
    background: #FAF9F5;
    border: 1px solid #D9E4EE;
    border-radius: 8px;
    padding: 9px 12px;
  }
  .metric-box.highlight {
    background: #0F1D2B;
    border-color: #0F1D2B;
    color: #FAF9F5;
  }
  .metric-box.shortfall {
    background: #FDF5EF;
    border-color: #EDB893;
  }
  .metric-label {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    color: #4D7398;
    margin-bottom: 3px;
  }
  .metric-box.highlight .metric-label { color: #EDB893; }
  .metric-box.shortfall .metric-label { color: #8A4F28; }
  .metric-val {
    font-size: 20px;
    font-weight: 800;
    letter-spacing: -0.01em;
    color: #0F1D2B;
  }
  .metric-box.highlight .metric-val { color: #FFFFFF; }
  .bar-track {
    height: 11px;
    background: #E2E8F0;
    border-radius: 999px;
    overflow: hidden;
  }
  .bar-fill {
    height: 100%;
    width: ${barWidth}%;
    background: linear-gradient(90deg, #3A7BB9 0%, #EDB893 100%);
    border-radius: 999px;
  }
  .bar-caption {
    display: flex;
    justify-content: space-between;
    font-size: 10px;
    font-weight: 600;
    color: #4D7398;
    margin-top: 5px;
  }
  .sponsor-wrap { padding: 12px 28px 0 28px; }
  .sec-title {
    font-size: 11.5px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #0F1D2B;
    margin-bottom: 7px;
  }
  .sponsor-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
  }
  .sp-card {
    background: #FFFFFF;
    border: 1px solid #D9E4EE;
    border-top: 3px solid #3A7BB9;
    border-radius: 7px;
    padding: 8px 10px;
  }
  .sp-price { font-size: 15px; font-weight: 800; color: #3A7BB9; }
  .sp-name { font-size: 10.5px; font-weight: 700; color: #0F1D2B; margin-top: 2px; }
  .sp-note { font-size: 9.5px; color: #4D7398; margin-top: 1px; }
  .donate-wrap {
    padding: 12px 28px 14px 28px;
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .donate-grid {
    display: grid;
    grid-template-columns: 1fr 182px;
    gap: 12px;
    background: #0F1D2B;
    border-radius: 10px;
    padding: 14px 16px;
    color: #FAF9F5;
    border-bottom: 3px solid #EDB893;
  }
  .acct-header {
    font-size: 11px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.09em;
    color: #EDB893;
    margin-bottom: 4px;
  }
  .acct-name {
    font-size: 13.5px;
    font-weight: 700;
    color: #FFFFFF;
    margin-bottom: 8px;
  }
  .acct-cards {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }
  .acct-pill {
    background: rgba(58, 123, 185, 0.2);
    border: 1px solid rgba(237, 184, 147, 0.5);
    border-radius: 8px;
    padding: 8px 11px;
  }
  .acct-cur {
    font-size: 9.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #EDB893;
  }
  .acct-num {
    font-size: 21px;
    font-weight: 800;
    color: #FFFFFF;
    letter-spacing: 0.04em;
    margin-top: 2px;
  }
  .acct-bank { font-size: 10px; color: #CBD5E1; font-weight: 600; margin-top: 1px; }
  .contact-row {
    margin-top: 9px;
    padding-top: 8px;
    border-top: 1px solid rgba(255,255,255,0.16);
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 10.5px;
  }
  .contact-row strong { color: #EDB893; }
  .qr-panel {
    background: #FAF9F5;
    border-radius: 8px;
    padding: 9px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    color: #0F1D2B;
  }
  .qr-box { width: 108px; height: 108px; }
  .qr-cta { font-size: 10px; font-weight: 800; color: #3A7BB9; margin-top: 5px; text-transform: uppercase; letter-spacing: 0.05em; }
  .qr-url { font-size: 9px; font-weight: 700; color: #0F1D2B; margin-top: 1px; }
  .bottom-footnote {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 9.5px;
    color: #4D7398;
    font-weight: 600;
    padding-top: 6px;
  }
</style>
</head>
<body>
  <div class="sheet">
    <header class="top-band">
      <div class="logo-box">${logoHorizInverse}</div>
      <div class="header-badge-wrap">
        <div class="overline-pill">Official Sadaqah Jariyah Appeal</div>
        <div class="loc-text">${data.location}</div>
      </div>
    </header>

    <section class="hero-section">
      <img class="hero-img" src="${rendersBaseUrl}/04-main-mosque-hero-perspective.png" alt="Egba Odeda Central Mosque 3D View" />
      <div class="hero-grad"></div>
      <div class="hero-copy">
        <div>
          <div class="hero-kicker">4-in-1 Self-Sustaining Islamic Complex</div>
          <h1 class="hero-title">Build a House of Allah.<br/><span>Leave an Eternal Legacy.</span></h1>
          <p class="hero-sub">Central Mosque · Multipurpose Hall · Spiritual Washing Centre · 5 Waqf Commercial Shops for permanent upkeep.</p>
        </div>
        <div class="hadith-box">
          <div class="hadith-q">“${data.hadithQuote}”</div>
          <div class="hadith-s">— ${data.hadithSource}</div>
        </div>
      </div>
    </section>

    <section class="strip-row">
      <div class="mini-card">
        <img src="${rendersBaseUrl}/07-interior-main-prayer-hall.png" alt="Interior Prayer Hall Concept" />
        <div class="mini-label">2-Storey Prayer Hall <span>Interior Concept</span></div>
      </div>
      <div class="mini-card">
        <img src="${rendersBaseUrl}/02-washing-centre-courtyard.png" alt="Spiritual Washing Centre" />
        <div class="mini-label">Spiritual Washing Centre <span>Janazah Dignity</span></div>
      </div>
      <div class="mini-card">
        <img src="${rendersBaseUrl}/03-commercial-shops-waqf.png" alt="5 Commercial Waqf Shops" />
        <div class="mini-label">5 Waqf Retail Shops <span>Self-Sustaining</span></div>
      </div>
    </section>

    <section class="progress-wrap">
      <div class="progress-card">
        <div class="progress-head">
          <h2>Campaign Progress &amp; Shortfall Tracker</h2>
          <span class="updated-pill">Updated: ${data.lastUpdated} · ${pctFormatted}% Raised</span>
        </div>
        <div class="metrics-3 tabular">
          <div class="metric-box highlight">
            <div class="metric-label">Committee Target</div>
            <div class="metric-val">${targetStr}</div>
          </div>
          <div class="metric-box">
            <div class="metric-label">Amount Received</div>
            <div class="metric-val" style="color:#3A7BB9;">${receivedStr}</div>
          </div>
          <div class="metric-box shortfall">
            <div class="metric-label">Shortfall Needed</div>
            <div class="metric-val" style="color:#8A4F28;">${shortfallStr}</div>
          </div>
        </div>
        <div class="bar-track"><div class="bar-fill"></div></div>
        <div class="bar-caption">
          <span>Every brick, bag of cement, and Naira moves us forward</span>
          <span class="tabular">Goal: ${targetStr}</span>
        </div>
      </div>
    </section>

    <section class="sponsor-wrap">
      <div class="sec-title">Sponsor a Building Unit Directly</div>
      <div class="sponsor-grid tabular">
        <div class="sp-card">
          <div class="sp-price">₦1,000</div>
          <div class="sp-name">1 Sandcrete Block</div>
          <div class="sp-note">₦10k = 10 · ₦100k = 100</div>
        </div>
        <div class="sp-card">
          <div class="sp-price">₦13,200</div>
          <div class="sp-name">1 Bag of Cement</div>
          <div class="sp-note">₦132k = 10 bags</div>
        </div>
        <div class="sp-card">
          <div class="sp-price">₦15,000</div>
          <div class="sp-name">1 Carton Floor Tiles</div>
          <div class="sp-note">₦150k = 10 cartons</div>
        </div>
        <div class="sp-card">
          <div class="sp-price">₦2,500,000</div>
          <div class="sp-name">120m Borehole + Pump</div>
          <div class="sp-note">Clean ablution water</div>
        </div>
      </div>
    </section>

    <section class="donate-wrap">
      <div class="donate-grid">
        <div>
          <div class="acct-header">Official Project Donation Accounts — ${ngnAcct.bank}</div>
          <div class="acct-name">${ngnAcct.accountName}</div>
          <div class="acct-cards tabular">
            <div class="acct-pill">
              <div class="acct-cur">Naira (NGN) Account</div>
              <div class="acct-num">${ngnAcct.accountNumber}</div>
              <div class="acct-bank">${ngnAcct.bank}</div>
            </div>
            <div class="acct-pill">
              <div class="acct-cur">US Dollar (USD) Domiciliary</div>
              <div class="acct-num">${usdAcct.accountNumber}</div>
              <div class="acct-bank">${usdAcct.bank} · Diaspora</div>
            </div>
          </div>
          <div class="contact-row">
            <div><strong>WhatsApp Confirmation &amp; Inquiries:</strong> ${contactLine}</div>
            <div><strong>${data.websiteDomain}</strong></div>
          </div>
        </div>
        <div class="qr-panel">
          <div class="qr-box">${qrSvg}</div>
          <div class="qr-cta">Scan to Donate &amp; Tour</div>
          <div class="qr-url">${data.websiteDomain}</div>
        </div>
      </div>
      <div class="bottom-footnote">
        <span>Egba Odeda Central Mosque Building &amp; Fundraising Committee</span>
        <span>Share this flyer — guiding others to good earns equal reward</span>
      </div>
    </section>
  </div>
</body>
</html>`;

// =========================================================================
// 2. SOCIAL SQUARE FLYER (1080 x 1080)
// =========================================================================
const squareHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Egba Odeda Central Mosque — Square Social Flyer</title>
<style>
  ${sharedFontsCss}
  html, body { width: 1080px; height: 1080px; overflow: hidden; background: #FAF9F5; }
  .canvas {
    width: 1080px;
    height: 1080px;
    display: flex;
    flex-direction: column;
    background: #FAF9F5;
  }
  .top-header {
    background: #0F1D2B;
    padding: 24px 38px 20px 38px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 5px solid #EDB893;
  }
  .logo-box { width: 310px; height: 94px; }
  .tag-right { text-align: right; }
  .pill {
    display: inline-block;
    background: #EDB893;
    color: #0F1D2B;
    font-size: 14px;
    font-weight: 800;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    padding: 6px 14px;
    border-radius: 6px;
  }
  .sub-loc { color: #FAF9F5; font-size: 15px; font-weight: 500; margin-top: 7px; }
  .hero {
    position: relative;
    height: 390px;
    overflow: hidden;
  }
  .hero img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center 40%;
  }
  .hero-overlay {
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, rgba(15,29,43,0.12) 0%, rgba(15,29,43,0.90) 100%);
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    padding: 28px 38px;
  }
  .hero-title {
    font-size: 46px;
    line-height: 1.06;
    font-weight: 800;
    color: #FFFFFF;
    letter-spacing: -0.02em;
  }
  .hero-title span { color: #EDB893; }
  .hero-desc {
    font-size: 18px;
    font-weight: 500;
    color: #E2E8F0;
    margin-top: 8px;
  }
  .body-pad {
    padding: 24px 38px 26px 38px;
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .stats-row {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 14px;
  }
  .stat-card {
    background: #FFFFFF;
    border: 1.5px solid #D9E4EE;
    border-radius: 12px;
    padding: 15px 18px;
  }
  .stat-card.primary {
    background: #0F1D2B;
    border-color: #0F1D2B;
    color: #FFFFFF;
  }
  .stat-card.shortfall {
    background: #FDF5EF;
    border-color: #EDB893;
  }
  .stat-lbl {
    font-size: 13px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #4D7398;
  }
  .stat-card.primary .stat-lbl { color: #EDB893; }
  .stat-card.shortfall .stat-lbl { color: #8A4F28; }
  .stat-num {
    font-size: 31px;
    font-weight: 800;
    margin-top: 4px;
    color: #0F1D2B;
  }
  .stat-card.primary .stat-num { color: #FFFFFF; }
  .track {
    height: 14px;
    background: #E2E8F0;
    border-radius: 999px;
    overflow: hidden;
    margin-top: 12px;
  }
  .fill {
    height: 100%;
    width: ${barWidth}%;
    background: linear-gradient(90deg, #3A7BB9 0%, #EDB893 100%);
    border-radius: 999px;
  }
  .unit-strip {
    display: flex;
    justify-content: space-between;
    background: #EDF4FA;
    border: 1px solid #C5DBEF;
    border-radius: 10px;
    padding: 12px 20px;
    font-size: 16px;
    font-weight: 700;
    color: #0F1D2B;
  }
  .bank-qr {
    display: grid;
    grid-template-columns: 1fr 195px;
    gap: 16px;
    background: #0F1D2B;
    border-radius: 14px;
    padding: 18px 22px;
    color: #FFFFFF;
    border-bottom: 4px solid #EDB893;
  }
  .bk-top { font-size: 14px; font-weight: 800; color: #EDB893; letter-spacing: 0.07em; text-transform: uppercase; }
  .bk-name { font-size: 18px; font-weight: 700; margin: 3px 0 10px 0; }
  .bk-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .bk-box {
    background: rgba(58, 123, 185, 0.2);
    border: 1px solid rgba(237, 184, 147, 0.5);
    border-radius: 9px;
    padding: 10px 14px;
  }
  .bk-cur { font-size: 12px; font-weight: 700; color: #EDB893; text-transform: uppercase; }
  .bk-num { font-size: 30px; font-weight: 800; letter-spacing: 0.04em; margin-top: 2px; }
  .bk-foot { margin-top: 10px; font-size: 15px; font-weight: 600; color: #FAF9F5; }
  .bk-foot span { color: #EDB893; }
  .qr-card {
    background: #FAF9F5;
    border-radius: 10px;
    padding: 10px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    color: #0F1D2B;
  }
  .qr-img { width: 132px; height: 132px; }
  .qr-t { font-size: 12.5px; font-weight: 800; color: #3A7BB9; margin-top: 5px; }
</style>
</head>
<body>
  <div class="canvas">
    <header class="top-header">
      <div class="logo-box">${logoHorizInverse}</div>
      <div class="tag-right">
        <div class="pill">Sadaqah Jariyah Appeal</div>
        <div class="sub-loc">${data.shortLocation}</div>
      </div>
    </header>

    <section class="hero">
      <img src="${rendersBaseUrl}/04-main-mosque-hero-perspective.png" alt="Mosque Render" />
      <div class="hero-overlay">
        <h1 class="hero-title">₦500M Mosque Complex:<br/><span>Build Your House in Jannah</span></h1>
        <p class="hero-desc">Central Mosque · Multipurpose Hall · Spiritual Washing Centre · 5 Self-Sustaining Waqf Shops</p>
      </div>
    </section>

    <main class="body-pad">
      <div>
        <div class="stats-row tabular">
          <div class="stat-card primary">
            <div class="stat-lbl">Target Goal</div>
            <div class="stat-num">${targetStr}</div>
          </div>
          <div class="stat-card">
            <div class="stat-lbl">Received So Far</div>
            <div class="stat-num" style="color:#3A7BB9;">${receivedStr}</div>
          </div>
          <div class="stat-card shortfall">
            <div class="stat-lbl">Shortfall Needed</div>
            <div class="stat-num" style="color:#8A4F28;">${shortfallStr}</div>
          </div>
        </div>
        <div class="track"><div class="fill"></div></div>
      </div>

      <div class="unit-strip tabular">
        <span>1 Block = ₦1,000</span>
        <span style="color:#3A7BB9;">·</span>
        <span>1 Bag Cement = ₦13,200</span>
        <span style="color:#3A7BB9;">·</span>
        <span>1 Carton Floor Tiles = ₦15,000</span>
        <span style="color:#3A7BB9;">·</span>
        <span>Borehole = ₦2.5M</span>
      </div>

      <div class="bank-qr">
        <div>
          <div class="bk-top">${ngnAcct.bank} — Official Project Accounts</div>
          <div class="bk-name">${ngnAcct.accountName}</div>
          <div class="bk-pair tabular">
            <div class="bk-box">
              <div class="bk-cur">Naira (NGN)</div>
              <div class="bk-num">${ngnAcct.accountNumber}</div>
            </div>
            <div class="bk-box">
              <div class="bk-cur">Dollar (USD)</div>
              <div class="bk-num">${usdAcct.accountNumber}</div>
            </div>
          </div>
          <div class="bk-foot"><span>Inquiries / WhatsApp:</span> ${contactLine} &nbsp;|&nbsp; <span>${data.websiteDomain}</span></div>
        </div>
        <div class="qr-card">
          <div class="qr-img">${qrSvg}</div>
          <div class="qr-t">Scan to Donate</div>
        </div>
      </div>
    </main>
  </div>
</body>
</html>`;

// =========================================================================
// 3. WHATSAPP STATUS / STORIES FLYER (1080 x 1920)
// =========================================================================
const statusHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Egba Odeda Central Mosque — WhatsApp Status Flyer</title>
<style>
  ${sharedFontsCss}
  html, body { width: 1080px; height: 1920px; overflow: hidden; background: #0F1D2B; }
  .story {
    width: 1080px;
    height: 1920px;
    display: flex;
    flex-direction: column;
    background: linear-gradient(180deg, #0F1D2B 0%, #19314A 45%, #FAF9F5 45%, #FAF9F5 100%);
    padding: 46px 46px 40px 46px;
    justify-content: space-between;
  }
  .top-center {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  .logo-box { width: 420px; height: 128px; margin-bottom: 18px; }
  .badge {
    background: #EDB893;
    color: #0F1D2B;
    font-size: 16px;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    padding: 8px 18px;
    border-radius: 999px;
    margin-bottom: 16px;
  }
  .headline {
    font-size: 56px;
    line-height: 1.06;
    font-weight: 800;
    color: #FFFFFF;
    letter-spacing: -0.02em;
  }
  .headline span { color: #EDB893; }
  .subline {
    font-size: 21px;
    color: #E2E8F0;
    font-weight: 500;
    margin-top: 12px;
    max-width: 860px;
    line-height: 1.4;
  }
  .render-card {
    border-radius: 22px;
    overflow: hidden;
    border: 4px solid #EDB893;
    box-shadow: 0 22px 48px rgba(15, 29, 43, 0.28);
    background: #FFFFFF;
  }
  .render-main {
    width: 100%;
    height: 455px;
    object-fit: cover;
    display: block;
  }
  .render-thumbs {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 4px;
    background: #FAF9F5;
    padding: 4px;
  }
  .render-thumbs img {
    width: 100%;
    height: 150px;
    object-fit: cover;
    border-radius: 10px;
    display: block;
  }
  .tracker-card {
    background: #FFFFFF;
    border: 2px solid #D9E4EE;
    border-radius: 20px;
    padding: 26px 28px;
    box-shadow: 0 10px 30px rgba(15, 29, 43, 0.08);
  }
  .tr-title {
    font-size: 18px;
    font-weight: 800;
    color: #3A7BB9;
    text-transform: uppercase;
    letter-spacing: 0.09em;
    margin-bottom: 16px;
    display: flex;
    justify-content: space-between;
  }
  .tr-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 14px;
    margin-bottom: 16px;
  }
  .tr-box {
    background: #FAF9F5;
    border-radius: 12px;
    padding: 16px;
    border: 1px solid #D9E4EE;
  }
  .tr-box.em { background: #0F1D2B; border-color: #0F1D2B; color: #FFFFFF; }
  .tr-box.sf { background: #FDF5EF; border-color: #EDB893; }
  .tr-l { font-size: 14px; font-weight: 700; text-transform: uppercase; color: #4D7398; }
  .tr-box.em .tr-l { color: #EDB893; }
  .tr-box.sf .tr-l { color: #8A4F28; }
  .tr-v { font-size: 32px; font-weight: 800; margin-top: 5px; }
  .bar-t { height: 18px; background: #E2E8F0; border-radius: 999px; overflow: hidden; }
  .bar-f { height: 100%; width: ${barWidth}%; background: linear-gradient(90deg, #3A7BB9, #EDB893); border-radius: 999px; }
  .donate-panel {
    background: #0F1D2B;
    border-radius: 22px;
    padding: 28px 30px;
    color: #FFFFFF;
    display: grid;
    grid-template-columns: 1fr 220px;
    gap: 20px;
    align-items: center;
    border-bottom: 5px solid #EDB893;
  }
  .dp-kicker { font-size: 15px; font-weight: 800; color: #EDB893; text-transform: uppercase; letter-spacing: 0.08em; }
  .dp-name { font-size: 21px; font-weight: 700; margin: 4px 0 14px 0; }
  .dp-row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .dp-box {
    background: rgba(58, 123, 185, 0.2);
    border: 1px solid rgba(237, 184, 147, 0.5);
    border-radius: 12px;
    padding: 14px 16px;
  }
  .dp-cur { font-size: 13px; font-weight: 700; color: #EDB893; text-transform: uppercase; }
  .dp-num { font-size: 34px; font-weight: 800; letter-spacing: 0.04em; margin-top: 2px; }
  .dp-contact { margin-top: 16px; font-size: 17px; font-weight: 600; color: #E2E8F0; }
  .dp-contact strong { color: #EDB893; }
  .qr-wrap {
    background: #FAF9F5;
    border-radius: 14px;
    padding: 14px;
    text-align: center;
    color: #0F1D2B;
  }
  .qr-svg { width: 170px; height: 170px; margin: 0 auto; }
  .qr-l { font-size: 14px; font-weight: 800; color: #3A7BB9; margin-top: 8px; }
  .qr-u { font-size: 12.5px; font-weight: 700; color: #0F1D2B; }
  .footer-note {
    text-align: center;
    font-size: 17px;
    font-weight: 700;
    color: #0F1D2B;
  }
</style>
</head>
<body>
  <div class="story">
    <div class="top-center">
      <div class="logo-box">${logoHorizInverse}</div>
      <div class="badge">₦500M Mosque Complex Appeal</div>
      <h1 class="headline">Build a House of Allah.<br/><span>Build Your Jannah.</span></h1>
      <p class="subline">${data.location}</p>
    </div>

    <div class="render-card">
      <img class="render-main" src="${rendersBaseUrl}/04-main-mosque-hero-perspective.png" alt="Egba Odeda Central Mosque" />
      <div class="render-thumbs">
        <img src="${rendersBaseUrl}/07-interior-main-prayer-hall.png" alt="Interior" />
        <img src="${rendersBaseUrl}/02-washing-centre-courtyard.png" alt="Washing Centre" />
        <img src="${rendersBaseUrl}/03-commercial-shops-waqf.png" alt="5 Waqf Shops" />
      </div>
    </div>

    <div class="tracker-card">
      <div class="tr-title">
        <span>Campaign Status</span>
        <span>${pctFormatted}% Raised · ${data.lastUpdated}</span>
      </div>
      <div class="tr-grid tabular">
        <div class="tr-box em">
          <div class="tr-l">Target</div>
          <div class="tr-v">${targetStr}</div>
        </div>
        <div class="tr-box">
          <div class="tr-l">Received</div>
          <div class="tr-v" style="color:#3A7BB9;">${receivedStr}</div>
        </div>
        <div class="tr-box sf">
          <div class="tr-l">Shortfall</div>
          <div class="tr-v" style="color:#8A4F28;">${shortfallStr}</div>
        </div>
      </div>
      <div class="bar-t"><div class="bar-f"></div></div>
    </div>

    <div class="donate-panel">
      <div>
        <div class="dp-kicker">${ngnAcct.bank}</div>
        <div class="dp-name">${ngnAcct.accountName}</div>
        <div class="dp-row tabular">
          <div class="dp-box">
            <div class="dp-cur">NGN Account</div>
            <div class="dp-num">${ngnAcct.accountNumber}</div>
          </div>
          <div class="dp-box">
            <div class="dp-cur">USD Domiciliary</div>
            <div class="dp-num">${usdAcct.accountNumber}</div>
          </div>
        </div>
        <div class="dp-contact"><strong>WhatsApp / Call:</strong> ${contactLine}</div>
      </div>
      <div class="qr-wrap">
        <div class="qr-svg">${qrSvg}</div>
        <div class="qr-l">Scan to Donate</div>
        <div class="qr-u">${data.websiteDomain}</div>
      </div>
    </div>

    <div class="footer-note">Donate from ₦1,000 (1 Block) · Visit ${data.websiteDomain} · Please Repost</div>
  </div>
</body>
</html>`;

// =========================================================================
// 4. WEEKLY PROGRESS & SHORTFALL UPDATE FLYER (1080 x 1350)
// =========================================================================
const weeklyHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Egba Odeda Central Mosque — Weekly Shortfall Update</title>
<style>
  ${sharedFontsCss}
  html, body { width: 1080px; height: 1350px; overflow: hidden; background: #FAF9F5; }
  .card {
    width: 1080px;
    height: 1350px;
    display: flex;
    flex-direction: column;
    background: #FAF9F5;
  }
  .head {
    background: #0F1D2B;
    padding: 30px 44px 26px 44px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 6px solid #EDB893;
  }
  .logo-box { width: 320px; height: 98px; }
  .week-pill {
    background: #FAF9F5;
    color: #0F1D2B;
    padding: 10px 18px;
    border-radius: 10px;
    text-align: right;
  }
  .wp-top { font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.1em; color: #3A7BB9; }
  .wp-date { font-size: 20px; font-weight: 800; color: #0F1D2B; }
  .banner {
    position: relative;
    height: 295px;
    overflow: hidden;
  }
  .banner img { width: 100%; height: 100%; object-fit: cover; object-position: center 45%; }
  .banner-grad {
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg, rgba(15,29,43,0.93) 0%, rgba(15,29,43,0.68) 60%, rgba(15,29,43,0.22) 100%);
    padding: 36px 44px;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .b-over { font-size: 16px; font-weight: 700; color: #EDB893; letter-spacing: 0.12em; text-transform: uppercase; }
  .b-h1 { font-size: 48px; font-weight: 800; color: #FFFFFF; line-height: 1.08; margin-top: 8px; }
  .b-sub { font-size: 18px; color: #E2E8F0; margin-top: 8px; font-weight: 500; }
  .content {
    padding: 30px 44px 32px 44px;
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .big-metrics {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 18px;
  }
  .m-full {
    grid-column: 1 / -1;
    background: #0F1D2B;
    color: #FFFFFF;
    border-radius: 16px;
    padding: 22px 28px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .m-full .lbl { font-size: 16px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #EDB893; }
  .m-full .val { font-size: 46px; font-weight: 800; color: #FFFFFF; }
  .m-card {
    background: #FFFFFF;
    border: 2px solid #D9E4EE;
    border-radius: 16px;
    padding: 22px 26px;
  }
  .m-card.shortfall { border-color: #EDB893; background: #FDF5EF; }
  .m-card .lbl { font-size: 15px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #4D7398; }
  .m-card.shortfall .lbl { color: #8A4F28; }
  .m-card .val { font-size: 40px; font-weight: 800; margin-top: 6px; }
  .progress-bar-wrap {
    background: #FFFFFF;
    border: 1.5px solid #D9E4EE;
    border-radius: 14px;
    padding: 18px 24px;
  }
  .pb-top { display: flex; justify-content: space-between; font-size: 16px; font-weight: 700; color: #0F1D2B; margin-bottom: 10px; }
  .pb-track { height: 22px; background: #E2E8F0; border-radius: 999px; overflow: hidden; }
  .pb-fill { height: 100%; width: ${barWidth}%; background: linear-gradient(90deg, #3A7BB9, #EDB893); border-radius: 999px; }
  .cta-box {
    background: #0F1D2B;
    border-radius: 16px;
    padding: 24px 28px;
    color: #FFFFFF;
    display: grid;
    grid-template-columns: 1fr 196px;
    gap: 20px;
    align-items: center;
    border-bottom: 4px solid #EDB893;
  }
  .c-head { font-size: 15px; font-weight: 800; color: #EDB893; text-transform: uppercase; letter-spacing: 0.08em; }
  .c-name { font-size: 20px; font-weight: 700; margin: 4px 0 12px 0; }
  .c-accts { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .c-pill {
    background: rgba(58, 123, 185, 0.2);
    border: 1px solid rgba(237, 184, 147, 0.5);
    border-radius: 10px;
    padding: 12px 14px;
  }
  .c-cur { font-size: 12px; font-weight: 700; color: #EDB893; text-transform: uppercase; }
  .c-num { font-size: 29px; font-weight: 800; letter-spacing: 0.04em; margin-top: 2px; }
  .c-contacts { margin-top: 12px; font-size: 16px; font-weight: 600; color: #FAF9F5; }
  .c-contacts span { color: #EDB893; }
  .qr-b { background: #FAF9F5; border-radius: 12px; padding: 12px 10px; text-align: center; color: #0F1D2B; }
  .qr-b-svg { width: 136px; height: 136px; margin: 0 auto; }
  .qr-b-t { font-size: 11px; font-weight: 800; color: #3A7BB9; margin-top: 6px; }
  .foot-line {
    text-align: center;
    font-size: 16px;
    font-weight: 600;
    color: #4D7398;
  }
</style>
</head>
<body>
  <div class="card">
    <header class="head">
      <div class="logo-box">${logoHorizInverse}</div>
      <div class="week-pill">
        <div class="wp-top">Weekly Progress Report</div>
        <div class="wp-date tabular">${data.lastUpdated}</div>
      </div>
    </header>

    <section class="banner">
      <img src="${rendersBaseUrl}/01-main-mosque-front.png" alt="Mosque Front View" />
      <div class="banner-grad">
        <div class="b-over">Transparency &amp; Shortfall Update</div>
        <h1 class="b-h1">Help Us Close the Shortfall<br/>for the House of Allah</h1>
        <p class="b-sub">${data.location}</p>
      </div>
    </section>

    <main class="content">
      <div class="big-metrics tabular">
        <div class="m-full">
          <div>
            <div class="lbl">Official Committee Target</div>
            <div style="font-size:15px;color:#CBD5E1;margin-top:3px;">Central Mosque · Hall · Washing Centre · 5 Waqf Shops</div>
          </div>
          <div class="val">${targetStr}</div>
        </div>
        <div class="m-card">
          <div class="lbl">Amount Received So Far</div>
          <div class="val" style="color:#3A7BB9;">${receivedStr}</div>
        </div>
        <div class="m-card shortfall">
          <div class="lbl">Shortfall Remaining</div>
          <div class="val" style="color:#8A4F28;">${shortfallStr}</div>
        </div>
      </div>

      <div class="progress-bar-wrap">
        <div class="pb-top tabular">
          <span>Fundraising Progress: ${pctFormatted}% Completed</span>
          <span>Target: ${targetStr}</span>
        </div>
        <div class="pb-track"><div class="pb-fill"></div></div>
      </div>

      <div class="cta-box">
        <div>
          <div class="c-head">${ngnAcct.bank} — Donate Today</div>
          <div class="c-name">${ngnAcct.accountName}</div>
          <div class="c-accts tabular">
            <div class="c-pill">
              <div class="c-cur">Naira (NGN)</div>
              <div class="c-num">${ngnAcct.accountNumber}</div>
            </div>
            <div class="c-pill">
              <div class="c-cur">Dollar (USD)</div>
              <div class="c-num">${usdAcct.accountNumber}</div>
            </div>
          </div>
          <div class="c-contacts"><span>Confirm via WhatsApp:</span> ${contactLine} &nbsp;|&nbsp; <span>${data.websiteDomain}</span></div>
        </div>
        <div class="qr-b">
          <div class="qr-b-svg">${qrSvg}</div>
          <div class="qr-b-t">${data.websiteDomain}</div>
        </div>
      </div>

      <div class="foot-line">Every ₦1,000 lays a block · May Allah reward your Sadaqah Jariyah</div>
    </main>
  </div>
</body>
</html>`;

const templates = [
  { name: 'flyer-a4-main-appeal', html: a4Html, width: 794, height: 1123, pdf: true },
  { name: 'flyer-social-square', html: squareHtml, width: 1080, height: 1080, pdf: false },
  { name: 'flyer-whatsapp-status', html: statusHtml, width: 1080, height: 1920, pdf: false },
  { name: 'flyer-weekly-shortfall-update', html: weeklyHtml, width: 1080, height: 1350, pdf: false },
];

const chromeBin = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const chromeProfile = '/tmp/chrome-headless';
fs.mkdirSync(chromeProfile, { recursive: true });

for (const tpl of templates) {
  const htmlPath = path.join(templatesDir, `${tpl.name}.html`);
  fs.writeFileSync(htmlPath, tpl.html, 'utf8');
  const fileUrl = `file://${encodeURI(htmlPath).replace(/#/g, '%23')}`;

  if (tpl.pdf) {
    const pdfOut = path.join(outputDir, `${tpl.name}.pdf`);
    execFileSync(chromeBin, [
      '--headless=new',
      '--disable-gpu',
      `--user-data-dir=${chromeProfile}`,
      '--no-pdf-header-footer',
      `--print-to-pdf=${pdfOut}`,
      fileUrl,
    ], { stdio: 'inherit' });
    const pngBase = path.join(outputDir, tpl.name);
    execFileSync('pdftoppm', ['-png', '-r', '200', '-singlefile', pdfOut, pngBase], { stdio: 'inherit' });
  } else {
    const pngOut = path.join(outputDir, `${tpl.name}.png`);
    execFileSync(chromeBin, [
      '--headless=new',
      '--disable-gpu',
      `--user-data-dir=${chromeProfile}`,
      '--force-device-scale-factor=2',
      '--hide-scrollbars',
      `--window-size=${tpl.width},${tpl.height}`,
      `--screenshot=${pngOut}`,
      fileUrl,
    ], { stdio: 'inherit' });
  }
  console.log(`Built ${tpl.name}`);
}

console.log(`Summary: Target=${targetStr} | Received=${receivedStr} | Shortfall=${shortfallStr} (${pctFormatted}%)`);
