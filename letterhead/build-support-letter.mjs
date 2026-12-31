// Public support letter (A4, 1 page) built from campaign-data.json.
//   node letterhead/build-support-letter.mjs
// Writes letterhead/output/egba-odeda-central-mosque-support-letter.{pdf,png}
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '..');
const d = JSON.parse(fs.readFileSync(path.join(root, 'campaign-data.json'), 'utf8'));
const naira = (n) => '₦' + Number(n).toLocaleString('en-NG');
const ngn = d.bankAccounts.find((b) => b.currency === 'NGN');
const give = d.internationalGiving;
const shortfall = Math.max(0, d.campaignTarget - d.amountReceived);
const date = (o) => new Date(d.lastUpdated + 'T12:00:00Z').toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' });
const file = (rel) => 'file://' + encodeURI(path.join(root, rel));
const esc = (s) => s.replace(/&/g, '&amp;');

// Raster QR: the stroked SVG version prints with hairline gaps in some PDF viewers.
// ECC L keeps the squares large, because the LaunchGood address is long.
const QRCode = createRequire(path.join(root, 'website/package.json'))('qrcode');
const qr = await QRCode.toDataURL(give.url, { errorCorrectionLevel: 'L', margin: 2, scale: 16, color: { dark: '#0F1D2B', light: '#FAF9F5' } });

const LATIN_EXT = 'U+0100-02AF,U+1E00-1EFF,U+20A0-20AB,U+20AD-20CF';
const fonts = [300, 400, 500, 600, 700]
  .flatMap((w) => [
    `@font-face{font-family:Outfit;font-weight:${w};src:url('${file(`assets/fonts/outfit-latin-${w}-normal.woff2`)}')}`,
    `@font-face{font-family:Outfit;font-weight:${w};unicode-range:${LATIN_EXT};src:url('${file(`assets/fonts/outfit-latin-ext-${w}-normal.woff2`)}')}`,
  ])
  .join('\n');

const buildings = [
  ['A Two-Storey Central Mosque', 'designed to serve thousands of worshippers with comfort and dignity;'],
  ['A Multipurpose Hall', 'for Islamic lectures, community education, Nikah ceremonies, and youth mentorship;'],
  ['A Dedicated Spiritual Washing Centre', 'ensuring dignified Islamic Janazah preparation for our community; and'],
  ['Five Commercial Waqf Shops,', "thoughtfully incorporated so ongoing rental income sustains the mosque's utilities and maintenance for future generations."],
];
const sponsor = [
  ['Blocks', '₦1,000', 'per unit'],
  ['Cement', '₦13,200', 'per bag'],
  ['Reinforcement steel', '₦1,350,000', 'per ton'],
  ['Community borehole', '₦2,500,000', '120m deep'],
  ['Water tower', '₦3,500,000', '30,000L'],
];

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Appeal for Sadaqah Jariyah Support — ${d.projectTitle}</title><style>
${fonts}
@page{size:A4;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Outfit,sans-serif;color:#0F1D2B;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}
.page{width:210mm;height:297mm;overflow:hidden;display:flex;flex-direction:column;background:#fff}
.bar{height:3.5mm;flex:none;display:flex}.bar i{height:100%}
header{flex:none;display:flex;justify-content:space-between;align-items:center;padding:6mm 18mm 4.5mm;border-bottom:.3mm solid #EDB893}
header img{height:16mm;display:block}
header .r{text-align:right;font-size:8pt;line-height:1.55;color:#4D7398}
header .r b{display:block;font-size:9pt;font-weight:600;color:#3A7BB9}
main{flex:1;display:flex;flex-direction:column;justify-content:space-between;padding:5.5mm 18mm 5mm}
.date{font-size:8.6pt;color:#4D7398}
h1{margin-top:1.5mm;font-size:17pt;font-weight:600;line-height:1.16;letter-spacing:-.02em;text-wrap:balance}
h1 em{font-style:normal;color:#9A5E33}
p{font-size:9.6pt;line-height:1.5;color:#26333F}
p b{font-weight:600;color:#0F1D2B}
.salaam{font-weight:600;color:#0F1D2B;font-size:10pt}
ol{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:2.6mm 8mm;margin-top:2.4mm}
li{display:grid;grid-template-columns:5mm 1fr;font-size:9.2pt;line-height:1.42;color:#26333F}
li>b{color:#9A5E33;font-weight:600} li span b{font-weight:600;color:#0F1D2B}
.hadith{background:#F4EFE6;border-radius:2.5mm;padding:3.6mm 5mm;font-size:9.6pt;line-height:1.5}
.hadith q{display:block;margin-top:.6mm;font-size:12pt;font-weight:500;line-height:1.35;color:#0F1D2B}
.hadith small{font-size:8.4pt;color:#7A4A28}
.mats{display:grid;grid-template-columns:repeat(5,auto);justify-content:space-between;margin-top:2.6mm;border-top:.25mm solid #D9DDE0;border-bottom:.25mm solid #D9DDE0;padding:2.2mm 0}
.mats div{font-size:8pt;line-height:1.4;color:#4B5762}
.mats b{display:block;font-size:11pt;font-weight:600;color:#0F1D2B;font-variant-numeric:tabular-nums}
.give{background:#0F1D2B;color:#FAF9F5;border-radius:3.5mm;padding:3.2mm 3.2mm 3.2mm 6mm;display:grid;grid-template-columns:1fr 78mm;gap:6mm;align-items:center}
.give small{display:block;font-size:8pt;color:#B9C3CC;line-height:1.4}
.give .h{color:#EDB893;font-weight:500;font-size:8.8pt}
.give .n{font-size:25pt;font-weight:600;line-height:1.12;letter-spacing:.01em;font-variant-numeric:tabular-nums}
.give .an{font-size:9.2pt;font-weight:500}
.lg{display:grid;grid-template-columns:1fr 31mm;gap:4mm;align-items:center;border-left:.25mm solid rgba(250,249,245,.22);padding-left:6mm}
.lg strong{display:block;font-size:14pt;font-weight:600;line-height:1.25}
.lg img{width:31mm;height:31mm;display:block;border-radius:1.5mm;image-rendering:pixelated}
.close{display:grid;grid-template-columns:1fr 66mm;gap:10mm;align-items:end}
.close p+p{margin-top:2mm}
.sign i{display:block;height:12mm;border-bottom:.3mm solid #0F1D2B}
.sign{font-size:8.6pt;line-height:1.45;color:#4B5762}
.sign b{display:block;margin-top:1.4mm;font-weight:600;color:#0F1D2B;font-size:9.4pt}
footer{flex:none;background:#FAF9F5;border-top:.3mm solid #EDB893;padding:3.2mm 18mm;display:flex;justify-content:space-between;font-size:8.2pt;color:#26333F}
footer b{font-weight:600;color:#2E679E}
</style></head><body><div class="page">
<div class="bar"><i style="width:58%;background:#0F1D2B"></i><i style="width:26%;background:#3A7BB9"></i><i style="flex:1;background:#EDB893"></i></div>
<header><img src="${file('assets/logo/logo-horizontal-primary.svg')}" alt="Egba Odeda Central Mosque">
<div class="r"><b>Building &amp; Fundraising Committee</b>Central Mosque · Multipurpose Hall · Waqf Shops · Spiritual Washing Centre<br>Along Abeokuta–Ibadan Road, Orile Emere, Odeda LGA, Ogun State</div></header>
<main>
<div><div class="date">${date({ month: 'long', year: 'numeric' })}</div>
<h1>Appeal for Sadaqah Jariyah support towards the <em>₦${d.campaignTarget / 1e6} Million</em> Egba Odeda Central Mosque Complex</h1></div>
<div><p class="salaam">Assalamu Alaikum Warahmatullahi Wabarakatuh,</p>
<p style="margin-top:1.6mm">The Building and Fundraising Committee of <b>Egba Odeda Central Mosque</b> humbly writes to invite you to partner with us in a landmark Sadaqah Jariyah legacy along the Abeokuta–Ibadan Road, Orile Emere, Odeda LGA, Ogun State.</p></div>
<div><p>We are constructing an integrated four-in-one Islamic complex comprising:</p>
<ol>${buildings.map(([a, b], i) => `<li><b>${i + 1}.</b><span><b>${a}</b> ${b}</span></li>`).join('')}</ol></div>
<p>The committee's total funding target for the complete complex is <b>${naira(d.campaignTarget)} (Five Hundred Million Naira)</b>. Through the generosity of early supporters, <b>${naira(d.amountReceived)}</b> has been received so far, leaving a current shortfall of <b>${naira(shortfall)}</b>.</p>
<div class="hadith">The Prophet Muhammad (peace and blessings be upon him) assured us:<q>${d.hadithQuote}</q><small>${d.hadithSource}</small></div>
<div><p>We respectfully appeal for your generous donation — whether as a lump-sum contribution or by sponsoring specific construction elements such as:</p>
<div class="mats">${sponsor.map(([a, b, c]) => `<div>${a}<b>${b}</b>${c}</div>`).join('')}</div>
<p style="margin-top:2.6mm">You can also give on behalf of parents and loved ones who have passed away. Alongside our du'a, sadaqah given for them is among the good that can still benefit them, and in shaa Allah its reward will reach them in their graves.</p></div>
<div class="give"><div><small class="h">Zenith Bank PLC · Naira (NGN) account</small><div class="n">${ngn.accountNumber}</div><div class="an">${ngn.accountName}</div></div>
<a class="lg" href="${esc(give.url)}"><span><small class="h">Outside Nigeria</small><strong>LaunchGood</strong><small>Scan the code to give by card</small></span><img src="${qr}" alt="LaunchGood QR code"></a></div>
<div class="close"><div><p>For verification, site visits, or receipt acknowledgment, please contact <b>${d.contacts[0].display}</b> or <b>${d.contacts[1].display}</b>.</p>
<p>May Allah (SWT) accept your wealth as an unending Sadaqah Jariyah, multiply your provisions, and bless your family abundantly.</p>
<p class="salaam">Wassalamu Alaikum Warahmatullahi Wabarakatuh.</p></div>
<div class="sign"><i></i><b>Chairman / Chief Imam</b>For: Building &amp; Fundraising Committee, Egba Odeda Central Mosque</div></div>
</main>
<footer><span><b>Online portal &amp; material calculator:</b> <a href="${d.websiteUrl}">${d.websiteDomain}</a></span><span><b>Figures as at</b> ${date({ day: 'numeric', month: 'long', year: 'numeric' })}</span></footer>
<div class="bar" style="background:#0F1D2B"></div>
</div></body></html>`;

const out = path.join(dir, 'output');
fs.mkdirSync(out, { recursive: true });
const src = path.join(dir, 'support-letter.html');
fs.writeFileSync(src, html);
const base = path.join(out, 'egba-odeda-central-mosque-support-letter');
const chrome = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const url = 'file://' + encodeURI(src);
const run = (...a) => execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--virtual-time-budget=4000', ...a, url], { stdio: 'ignore' });
run('--no-pdf-header-footer', `--print-to-pdf=${base}.pdf`);
run('--force-device-scale-factor=3', '--window-size=794,1123', `--screenshot=${base}.png`);
fs.unlinkSync(src);
console.log('Built', path.relative(root, base) + '.{pdf,png}');
