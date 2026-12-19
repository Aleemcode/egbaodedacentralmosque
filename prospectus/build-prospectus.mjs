// Project prospectus (A4, 8 pages) built from campaign-data.json.
//   node prospectus/build-prospectus.mjs
// Writes prospectus/output/egba-odeda-central-mosque-prospectus.pdf, a cover preview,
// and copies both into website/public/downloads/ for the site's download links.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const d = JSON.parse(fs.readFileSync(path.join(root, 'campaign-data.json'), 'utf8'));

const target = d.campaignTarget;
const received = d.amountReceived;
const shortfall = Math.max(0, target - received);
const pct = (received / target) * 100;
const naira = (n) => '₦' + Number(n).toLocaleString('en-NG');
const short = (n) => (n >= 1e6 ? `₦${(n / 1e6).toLocaleString('en-NG')}M` : naira(n));
const ngn = d.bankAccounts.find((b) => b.currency === 'NGN');
const give = d.internationalGiving;
const asAt = new Date(d.lastUpdated + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const edition = new Date(d.lastUpdated + 'T12:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

const file = (rel) => 'file://' + encodeURI(path.join(root, rel));
const svg = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
// Each render is re-encoded at the size it prints (about 220 dpi on A4) so the PDF stays light
// without visible loss: full-bleed cover ~1600px, half-width cards ~820px.
const imgDir = path.join(__dirname, '.cache');
fs.mkdirSync(imgDir, { recursive: true });
const img = (name, px = 820, q = 70) => {
  const out = path.join(imgDir, `${name}-${px}-q${q}.jpg`);
  if (!fs.existsSync(out)) {
    execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', String(q), '-Z', String(px), path.join(root, `assets/renders/${name}.png`), '--out', out], { stdio: 'ignore' });
  }
  return 'file://' + encodeURI(out);
};
const fonts = [300, 400, 500, 600, 700]
  .map((w) => `@font-face{font-family:'Outfit';font-weight:${w};src:url('${file(`assets/fonts/outfit-latin-${w}-normal.woff2`)}') format('woff2');}`)
  .join('\n');

const TOTAL = 8;
const folio = (n, label, dark = false) =>
  `<div class="folio ${dark ? 'dark' : ''}"><span>${d.projectTitle} · Project Prospectus</span><span>${label} &nbsp;·&nbsp; ${String(n).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}</span></div>`;
const mark = (n, label) => `<div class="mark"><i></i><b>${String(n).padStart(2, '0')}</b>&nbsp;·&nbsp;${label}</div>`;

const facilityImg = { mosque: '04-main-mosque-hero-perspective', hall: '01-main-mosque-front', washing: '02-washing-centre-courtyard', shops: '03-commercial-shops-waqf' };
const maxAlloc = Math.max(...d.constructionMilestones.map((m) => m.allocation));

const tiers = [
  ['Community Builder', '₦5,000 – ₦49,000', '5–49 sandcrete blocks, or 1–3 bags of cement'],
  ['Brick & Mortar Patron', '₦50,000 – ₦249,000', '50–200 blocks · 10 bags of cement · 10 cartons of floor tiles'],
  ['Sanctuary Pillar', '₦250,000 – ₦999,000', 'A single foreign door · a double-leaf entrance door · 20–30 m² of paving'],
  ['Legacy Builder', '₦1M – ₦2.49M', '1,000 blocks · 1 ton of reinforcement steel · 100 bags of cement'],
  ['Water Patron', '₦2.5M – ₦4.99M', 'The 120m borehole and pump, or the 30,000L water tower'],
  ['Founding Patron', '₦5M and above', 'A wing of the washing centre, a Waqf shop unit, or the roof and hall'],
];

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${d.projectTitle} — Project Prospectus</title><style>
${fonts}
@page{size:A4;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#FAF9F5}
body{font-family:'Outfit',sans-serif;color:#0F1D2B;-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-font-smoothing:antialiased}
.num{font-variant-numeric:tabular-nums}
svg{display:block;width:100%;height:100%}
.page{width:210mm;height:297mm;position:relative;overflow:hidden;page-break-after:always;break-after:page;padding:20mm 18mm 22mm}
.page:last-child{page-break-after:auto;break-after:auto}
.ink{background:#0B1622;color:#FAF9F5}
.cream{background:#F4EFE6}
.eyebrow{font-size:9pt;font-weight:500;letter-spacing:.14em;text-transform:uppercase}
.mark{display:flex;align-items:center;gap:6px;font-size:8.5pt;font-weight:500;letter-spacing:.14em;text-transform:uppercase;color:rgba(15,29,43,.55)}
.mark i{width:6px;height:6px;background:#E3A06B;display:block}
.mark b{color:#9A5E33;font-weight:600}
.ink .mark{color:rgba(250,249,245,.55)} .ink .mark b{color:#EDB893}
h2{margin-top:7mm;font-size:34pt;font-weight:600;letter-spacing:-.035em;line-height:1}
h2 em{font-style:normal;font-weight:300;color:#9A5E33}
.ink h2 em{color:#EDB893}
.lede{margin-top:6mm;font-size:12pt;font-weight:300;line-height:1.55;color:rgba(15,29,43,.75);max-width:150mm}
.ink .lede{color:rgba(250,249,245,.72)}
p{font-size:10.5pt;line-height:1.6;font-weight:300;color:rgba(15,29,43,.78)}
.ink p{color:rgba(250,249,245,.72)}
.folio{position:absolute;left:18mm;right:18mm;bottom:10mm;display:flex;justify-content:space-between;font-size:7.5pt;letter-spacing:.12em;text-transform:uppercase;color:rgba(15,29,43,.45);border-top:1px solid rgba(15,29,43,.12);padding-top:3mm}
.folio.dark{color:rgba(250,249,245,.45);border-color:rgba(250,249,245,.14)}

/* cover */
.cover{padding:0}
.cover .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:62% 40%}
.cover .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(11,22,34,.82) 0%,rgba(11,22,34,.3) 28%,rgba(11,22,34,.2) 42%,rgba(11,22,34,.88) 62%,#0B1622 88%)}
.cover .top{position:absolute;left:18mm;right:18mm;top:16mm;display:flex;justify-content:space-between;align-items:center;color:#FAF9F5}
.cover .logo{width:62mm;height:19mm}
.cover .ed{text-align:right}
.cover .ed .eyebrow{color:#EDB893}
.cover .ed b{display:block;margin-top:1mm;font-size:11pt;font-weight:500}
.cover .title{position:absolute;left:18mm;right:18mm;bottom:22mm;color:#FAF9F5}
.cover .kicker{color:#EDB893}
.cover h1{margin-top:5mm;font-size:52pt;font-weight:600;letter-spacing:-.045em;line-height:.95}
.cover h1 em{font-style:normal;font-weight:300;color:#EDB893}
.cover .sub{margin-top:6mm;font-size:12.5pt;font-weight:300;line-height:1.5;color:rgba(250,249,245,.85);max-width:140mm}
.cover .meta{margin-top:9mm;padding-top:5mm;border-top:1px solid rgba(250,249,245,.2);display:flex;gap:12mm;font-size:9pt;color:rgba(250,249,245,.7)}
.cover .meta b{display:block;color:#FAF9F5;font-size:12pt;font-weight:600;margin-top:1mm}

/* glance */
.facts{margin-top:10mm;display:grid;grid-template-columns:repeat(3,1fr);border-top:1px solid rgba(15,29,43,.14)}
.fact{padding:6mm 5mm 6mm 0;border-bottom:1px solid rgba(15,29,43,.14)}
.fact .eyebrow{font-size:7.5pt;color:rgba(15,29,43,.5)}
.fact b{display:block;margin-top:2mm;font-size:20pt;font-weight:600;letter-spacing:-.03em}
.fact.sf b{color:#9A5E33}
.bar{margin-top:7mm;height:3mm;border-radius:99px;background:rgba(15,29,43,.1);overflow:hidden}
.bar span{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#3A7BB9,#EDB893)}
.barcap{margin-top:2mm;display:flex;justify-content:space-between;font-size:8.5pt;color:rgba(15,29,43,.6)}
.cols{margin-top:10mm;display:grid;grid-template-columns:1fr 1fr;gap:9mm}
.quote{margin-top:10mm;padding:7mm 8mm;border-radius:5mm;background:#0F1D2B;color:#FAF9F5}
.quote q{display:block;font-size:15pt;font-weight:400;line-height:1.4;letter-spacing:-.01em}
.quote small{display:block;margin-top:3mm;font-size:8pt;letter-spacing:.14em;text-transform:uppercase;color:#EDB893}

/* facilities */
.fac{margin-top:9mm;display:grid;grid-template-columns:1fr 1fr;gap:6mm}
.fac article{border-radius:4mm;overflow:hidden;background:#FAF9F5;border:1px solid rgba(15,29,43,.1)}
.fac img{display:block;width:100%;height:50mm;object-fit:cover}
.fac .body{padding:4.5mm 5mm 5mm}
.fac .tag{color:#9A5E33;font-size:7.5pt}
.fac h3{margin-top:1.5mm;font-size:14pt;font-weight:600;letter-spacing:-.02em}
.fac p{margin-top:2mm;font-size:9.5pt;line-height:1.5}

/* design */
.hero-img{margin-top:9mm;width:100%;height:92mm;object-fit:cover;border-radius:4mm}
.pair{margin-top:5mm;display:grid;grid-template-columns:1fr 1fr;gap:5mm}
.pair img{width:100%;height:46mm;object-fit:cover;border-radius:4mm}
.cap{margin-top:1.5mm;font-size:8pt;color:rgba(15,29,43,.55)}

/* stages */
table{width:100%;border-collapse:collapse;margin-top:9mm}
th{text-align:left;font-size:7.5pt;font-weight:500;letter-spacing:.14em;text-transform:uppercase;color:rgba(15,29,43,.5);padding:0 3mm 3mm 0;border-bottom:1px solid rgba(15,29,43,.2)}
td{padding:4mm 3mm 4mm 0;border-bottom:1px solid rgba(15,29,43,.1);vertical-align:top;font-size:9.5pt;line-height:1.45;font-weight:300;color:rgba(15,29,43,.78)}
td b{display:block;font-size:11pt;font-weight:600;color:#0F1D2B;letter-spacing:-.01em}
td.amt{text-align:right;font-weight:600;font-size:11pt;color:#0F1D2B;white-space:nowrap}
th.r{text-align:right}
.alloc{display:block;margin-top:2mm;height:1.6mm;border-radius:99px;background:rgba(15,29,43,.08)}
.alloc i{display:block;height:100%;border-radius:99px;background:#3A7BB9}
tr.now .alloc i{background:#E3A06B}
.badge{display:inline-block;margin-left:2mm;padding:.6mm 2mm;border-radius:99px;background:#0F1D2B;color:#EDB893;font-size:6.5pt;font-weight:600;letter-spacing:.12em;text-transform:uppercase;vertical-align:middle}
tfoot td{border-bottom:none;padding-top:5mm}
tfoot td b{font-size:12pt}

/* materials */
.mat td{padding:2.6mm 3mm 2.6mm 0}
.tiers{margin-top:8mm;display:grid;grid-template-columns:1fr 1fr 1fr;gap:4mm}
.tier{border-radius:4mm;padding:4mm;background:rgba(250,249,245,.06);border:1px solid rgba(250,249,245,.14)}
.tier .eyebrow{font-size:7pt;color:#EDB893}
.tier b{display:block;margin-top:1.5mm;font-size:11.5pt;font-weight:600}
.tier p{margin-top:1.5mm;font-size:8.5pt;line-height:1.45}

/* sustain */
.pillars{margin-top:9mm;display:grid;grid-template-columns:1fr 1fr;gap:6mm}
.pillar{border-top:2px solid #0F1D2B;padding-top:4mm}
.pillar .eyebrow{color:#9A5E33;font-size:7.5pt}
.pillar h3{margin-top:2mm;font-size:13pt;font-weight:600;letter-spacing:-.015em}
.pillar p{margin-top:2mm;font-size:9.5pt}
.shops{margin-top:9mm;display:grid;grid-template-columns:70mm 1fr;gap:7mm;align-items:center}
.shops img{width:100%;height:52mm;object-fit:cover;border-radius:4mm}

/* give */
.ways{margin-top:9mm;display:grid;grid-template-columns:1fr 1fr;gap:5mm}
.way{border-radius:5mm;padding:6mm;background:rgba(250,249,245,.05);border:1px solid rgba(250,249,245,.14)}
.way.lg{background:#EDB893;color:#0F1D2B;border:none}
.way .eyebrow{font-size:7.5pt;color:#EDB893}
.way.lg .eyebrow{color:rgba(15,29,43,.65)}
.way h3{margin-top:2mm;font-size:13pt;font-weight:600}
.way .big{margin-top:3mm;font-size:26pt;font-weight:600;letter-spacing:.01em}
.way p{margin-top:2mm;font-size:9pt}
.way.lg p{color:rgba(15,29,43,.75)}
.lgrow{display:flex;gap:5mm;align-items:center}
.qr{width:30mm;height:30mm;flex:none;padding:1.5mm;background:#FAF9F5;border-radius:2.5mm}
.contacts{margin-top:7mm;display:grid;grid-template-columns:1fr 1fr;gap:5mm}
.contact{border-top:1px solid rgba(250,249,245,.18);padding-top:3.5mm}
.contact .eyebrow{font-size:7pt;color:rgba(250,249,245,.5)}
.contact b{display:block;margin-top:1.5mm;font-size:15pt;font-weight:600}
.ledger{margin-top:10mm;border-radius:5mm;background:#0F1D2B;color:#FAF9F5;padding:7mm 8mm}
.ledger .row{display:grid;grid-template-columns:repeat(3,1fr);gap:5mm;margin-top:4mm}
.ledger .eyebrow{font-size:7.5pt;color:rgba(250,249,245,.55)}
.ledger b{display:block;margin-top:1.5mm;font-size:17pt;font-weight:600;letter-spacing:-.02em}
.ledger .sf b{color:#EDB893}
.ledger .bar{background:rgba(250,249,245,.14)}
.ledger .barcap{color:rgba(250,249,245,.6)}
.closing{position:absolute;left:18mm;right:18mm;bottom:22mm;display:flex;justify-content:space-between;align-items:flex-end}
.closing .logo{width:58mm;height:18mm}
.closing .site{text-align:right;font-size:9pt;color:rgba(250,249,245,.65)}
.closing .site b{display:block;font-size:13pt;font-weight:600;color:#FAF9F5}
</style></head><body>

<!-- 1 · Cover -->
<section class="page cover ink">
  <img class="bg" src="${img('04-main-mosque-hero-perspective', 1500, 60)}" alt="">
  <div class="shade"></div>
  <div class="top">
    <div class="logo">${svg('assets/logo/logo-horizontal-inverse.svg')}</div>
    <div class="ed"><div class="eyebrow">Project prospectus</div><b>${edition} edition</b></div>
  </div>
  <div class="title">
    <div class="eyebrow kicker">Sadaqah Jariyah appeal · ${short(target)}</div>
    <h1>Build a house<br><em>for Allah.</em></h1>
    <p class="sub">${d.fullProjectTitle}.</p>
    <div class="meta">
      <div>Location<b>${d.shortLocation}</b></div>
      <div>Target<b class="num">${naira(target)}</b></div>
      <div>Website<b>${d.websiteDomain}</b></div>
    </div>
  </div>
</section>

<!-- 2 · At a glance -->
<section class="page">
  ${mark(1, 'At a glance')}
  <h2>A mosque that serves, <em>and sustains itself.</em></h2>
  <p class="lede">Along the Abeokuta–Ibadan Road at Orile Emere, the Egba Odeda community is building a Central Mosque, a Multipurpose Hall, a Spiritual Washing Centre and five Waqf shops whose rent keeps the whole complex running.</p>
  <div class="facts">
    <div class="fact"><div class="eyebrow">Total target</div><b class="num">${naira(target)}</b></div>
    <div class="fact"><div class="eyebrow">Received · ${asAt}</div><b class="num">${naira(received)}</b></div>
    <div class="fact sf"><div class="eyebrow">Shortfall</div><b class="num">${naira(shortfall)}</b></div>
    <div class="fact"><div class="eyebrow">Buildings</div><b>4 in 1 complex</b></div>
    <div class="fact"><div class="eyebrow">Construction</div><b>5 stages</b></div>
    <div class="fact"><div class="eyebrow">Sponsor from</div><b class="num">₦1,000 a block</b></div>
  </div>
  <div class="bar"><span style="width:${Math.max(1.2, pct).toFixed(2)}%"></span></div>
  <div class="barcap"><span><b>${pct < 10 ? pct.toFixed(1) : Math.round(pct)}%</b> raised so far</span><span>Figures are published every week on ${d.websiteDomain}</span></div>
  <div class="cols">
    <div>
      <div class="eyebrow" style="color:#9A5E33">Why this mosque</div>
      <p style="margin-top:3mm">Every prayer, every Jumu'ah, every Tarawih, every Janazah washed with dignity and every lecture held inside the complex continues as Sadaqah Jariyah: reward that keeps flowing to those who built it, and to the parents and loved ones they give on behalf of.</p>
    </div>
    <div>
      <div class="eyebrow" style="color:#9A5E33">A landmark on the highway</div>
      <p style="margin-top:3mm">Sited on the busy Abeokuta–Ibadan Road, the complex will serve residents, travellers, students and the surrounding Egba Odeda communities, and its five shops make it self-sustaining after completion.</p>
    </div>
  </div>
  <div class="quote"><q>${d.hadithQuote}</q><small>${d.hadithSource}</small></div>
  ${folio(2, 'At a glance')}
</section>

<!-- 3 · The complex -->
<section class="page cream">
  ${mark(2, 'The complex')}
  <h2>Four buildings, <em>one purpose.</em></h2>
  <div class="fac">
    ${d.facilities.map((f) => `<article><img src="${img(facilityImg[f.id] || '04-main-mosque-hero-perspective')}" alt=""><div class="body"><div class="eyebrow tag">${f.tag}</div><h3>${f.title}</h3><p>${f.description}</p></div></article>`).join('')}
  </div>
  ${folio(3, 'The complex')}
</section>

<!-- 4 · Design -->
<section class="page">
  ${mark(3, 'Site & design')}
  <h2>Designed for worship, <em>planned for the community.</em></h2>
  <p class="lede">Twin golden-domed minarets rise over two storeys of arched colonnades. The site plan brings the mosque, hall, washing centre and shops together around an interlocked courtyard with parking for worshippers.</p>
  <img class="hero-img" src="${img('05-aerial-site-masterplan', 1250, 58)}" alt="">
  <div class="cap">Aerial masterplan of the complex · ${d.location}</div>
  <div class="pair">
    <div><img src="${img('06-interior-entrance-threshold')}" alt=""><div class="cap">Through the arched entrance doors</div></div>
    <div><img src="${img('07-interior-main-prayer-hall')}" alt=""><div class="cap">The main prayer hall and mihrab</div></div>
  </div>
  ${folio(4, 'Site & design')}
</section>

<!-- 5 · Budget -->
<section class="page">
  ${mark(4, 'Budget by stage')}
  <h2>Every naira, <em>accounted for.</em></h2>
  <p class="lede">The ${short(target)} target is split across five construction stages, from the foundation to the first prayer. Donors can follow each stage as it rises.</p>
  <table>
    <thead><tr><th style="width:24mm">Stage</th><th>Scope of work</th><th class="r" style="width:36mm">Allocation</th></tr></thead>
    <tbody>
      ${d.constructionMilestones.map((m) => `<tr class="${m.status === 'in_progress' ? 'now' : ''}"><td><b>${m.phase}</b>${Math.round((m.allocation / target) * 100)}% of target</td><td><b>${m.title}${m.status === 'in_progress' ? '<span class="badge">In progress</span>' : ''}</b>${m.summary}<span class="alloc"><i style="width:${((m.allocation / maxAlloc) * 100).toFixed(1)}%"></i></span></td><td class="amt num">${naira(m.allocation)}</td></tr>`).join('')}
    </tbody>
    <tfoot><tr><td></td><td><b>Complete 4-in-1 mosque complex</b></td><td class="amt num">${naira(target)}</td></tr></tfoot>
  </table>
  ${folio(5, 'Budget by stage')}
</section>

<!-- 6 · Sponsor -->
<section class="page ink">
  ${mark(5, 'Sponsor a material')}
  <h2>Put your name <em>in the walls.</em></h2>
  <p class="lede">Give toward the exact materials the builders need, at real unit costs.</p>
  <table class="mat" style="color:#FAF9F5">
    <thead><tr><th style="color:rgba(250,249,245,.5);border-color:rgba(250,249,245,.2)">Material</th><th style="color:rgba(250,249,245,.5);border-color:rgba(250,249,245,.2)">Used for</th><th class="r" style="color:rgba(250,249,245,.5);border-color:rgba(250,249,245,.2)">Unit cost</th></tr></thead>
    <tbody>
      ${d.sponsorMaterials.map((m) => `<tr><td style="border-color:rgba(250,249,245,.1);color:#FAF9F5;width:62mm"><b style="color:#FAF9F5;font-size:10pt">${m.name}</b></td><td style="border-color:rgba(250,249,245,.1);color:rgba(250,249,245,.65);font-size:8.5pt">${m.description}</td><td class="amt num" style="border-color:rgba(250,249,245,.1);color:#EDB893;font-size:10pt">${naira(m.unitRate)} <span style="font-weight:300;color:rgba(250,249,245,.55);font-size:8pt">/ ${m.unit}</span></td></tr>`).join('')}
    </tbody>
  </table>
  <div class="eyebrow" style="margin-top:8mm;color:rgba(250,249,245,.55)">Ways to give, by level</div>
  <div class="tiers" style="margin-top:3mm">
    ${tiers.map(([n, r, e]) => `<div class="tier"><div class="eyebrow">${n}</div><b class="num">${r}</b><p>${e}</p></div>`).join('')}
  </div>
  ${folio(6, 'Sponsor a material', true)}
</section>

<!-- 7 · Sustainability & transparency -->
<section class="page cream">
  ${mark(6, 'Sustainability & transparency')}
  <h2>Built to last, <em>open to see.</em></h2>
  <div class="shops">
    <img src="${img('03-commercial-shops-waqf')}" alt="">
    <div>
      <div class="eyebrow" style="color:#9A5E33">The Waqf model</div>
      <p style="margin-top:3mm;font-size:11pt">Five modern lock-up shops are part of the build. Held as an endowment (Waqf), their rent pays for electricity, water, cleaning and long-term maintenance, so the mosque does not depend on endless collections once it opens.</p>
    </div>
  </div>
  <div class="pillars">
    <div class="pillar"><div class="eyebrow">Dedicated account</div><h3>One project account</h3><p>All Naira gifts go to the project's dedicated Zenith Bank account in the name of ${ngn.accountName}.</p></div>
    <div class="pillar"><div class="eyebrow">Weekly figures</div><h3>Received and shortfall, every week</h3><p>The amount received and the shortfall are published on the website and the weekly update flyer, always ${short(target)} minus what has been received.</p></div>
    <div class="pillar"><div class="eyebrow">Confirmation</div><h3>Every gift acknowledged</h3><p>Message the committee on WhatsApp after you give and you receive a confirmation and building updates.</p></div>
    <div class="pillar"><div class="eyebrow">Photo proof</div><h3>See your materials laid</h3><p>Financial updates are paired with site photographs, from clearing and trenches to steelwork and blocks.</p></div>
  </div>
  <div class="ledger">
    <div class="eyebrow" style="color:#EDB893">Where we are · as at ${asAt}</div>
    <div class="row">
      <div><div class="eyebrow">Target</div><b class="num">${naira(target)}</b></div>
      <div><div class="eyebrow">Received</div><b class="num">${naira(received)}</b></div>
      <div class="sf"><div class="eyebrow">Shortfall</div><b class="num">${naira(shortfall)}</b></div>
    </div>
    <div class="bar"><span style="width:${Math.max(1.2, pct).toFixed(2)}%"></span></div>
    <div class="barcap"><span>${pct < 10 ? pct.toFixed(1) : Math.round(pct)}% raised so far</span><span>Live figures: ${d.websiteDomain}</span></div>
  </div>
  ${folio(7, 'Sustainability & transparency')}
</section>

<!-- 8 · How to give -->
<section class="page ink">
  ${mark(7, 'How to give')}
  <h2>Give your <em>Sadaqah Jariyah.</em></h2>
  <p class="lede">Choose the way that suits you. Every gift, large or small, lays part of the house.</p>
  <div class="ways">
    <div class="way">
      <div class="eyebrow">In Nigeria · bank transfer</div>
      <h3>${ngn.bank}</h3>
      <div class="big num">${ngn.accountNumber}</div>
      <p>${ngn.accountName}</p>
    </div>
    <div class="way lg">
      <div class="eyebrow">Diaspora · pay by card</div>
      <div class="lgrow">
        <div><h3>Give on ${give.platform}</h3><p>Scan the code, or visit ${d.websiteDomain} and choose “Diaspora”.</p></div>
        <div class="qr">${svg('assets/qr/launchgood-qr.svg')}</div>
      </div>
    </div>
    <div class="way">
      <div class="eyebrow">Pledge now, give later</div>
      <h3>Tell us what you intend to give</h3>
      <p>Sponsor materials or pledge an amount at ${d.websiteDomain}. The committee follows up and you transfer when ready.</p>
    </div>
    <div class="way">
      <div class="eyebrow">After you give</div>
      <h3>Confirm on WhatsApp</h3>
      <p>Send your name and amount to either number below for an acknowledgement and building updates.</p>
    </div>
  </div>
  <div class="contacts">
    ${d.contacts.map((c) => `<div class="contact"><div class="eyebrow">${c.role}</div><b class="num">${c.display}</b></div>`).join('')}
  </div>
  <div class="closing">
    <div class="logo">${svg('assets/logo/logo-horizontal-inverse.svg')}</div>
    <div class="site"><b>${d.websiteDomain}</b>${d.location}</div>
  </div>
  ${folio(8, 'How to give', true)}
</section>
</body></html>`;

const outDir = path.join(__dirname, 'output');
fs.mkdirSync(outDir, { recursive: true });
const htmlPath = path.join(__dirname, 'prospectus.html');
fs.writeFileSync(htmlPath, html);
const pdf = path.join(outDir, 'egba-odeda-central-mosque-prospectus.pdf');
const profile = '/tmp/chrome-headless-prospectus';
fs.mkdirSync(profile, { recursive: true });
execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', '--disable-gpu', `--user-data-dir=${profile}`, '--allow-file-access-from-files',
  '--no-pdf-header-footer', '--virtual-time-budget=6000', `--print-to-pdf=${pdf}`, 'file://' + encodeURI(htmlPath),
], { stdio: 'ignore' });

// Cover preview for the website card
const coverBase = path.join(outDir, 'prospectus-cover');
execFileSync('pdftoppm', ['-png', '-r', '60', '-f', '1', '-l', '1', '-singlefile', pdf, coverBase]);

const dl = path.join(root, 'website', 'public', 'downloads');
fs.mkdirSync(dl, { recursive: true });
fs.copyFileSync(pdf, path.join(dl, path.basename(pdf)));
fs.copyFileSync(coverBase + '.png', path.join(dl, 'prospectus-cover.png'));
console.log(`Built ${pdf} (${(fs.statSync(pdf).size / 1e6).toFixed(1)} MB)`);
