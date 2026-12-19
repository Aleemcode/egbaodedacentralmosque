// Two alternative directions for the donation status flyer (1080×1350 @2x).
//   node flyers/build-donation-flyer-directions.mjs
// B — "Midnight": the mosque at dusk emerging from navy, oversized shortfall figure.
// C — "Editorial": photo-led top, Mosque Blue headline block, ledger + giving details below.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'campaign-data.json'), 'utf8'));

const target = Number(data.campaignTarget);
const received = Number(data.amountReceived);
const shortfall = Math.max(0, target - received);
const pct = Math.min(100, (received / target) * 100);
const pctLabel = pct < 10 ? pct.toFixed(1) : Math.round(pct).toString();
const barW = Math.max(1.6, pct).toFixed(2);
const naira = (n) => '₦' + Number(n).toLocaleString('en-NG');
const ngn = data.bankAccounts.find((b) => b.currency === 'NGN');
const bank = ngn.bank.replace('PLC', 'Plc');
const phones = data.contacts.map((c) => c.display);
const asAt = new Date(data.lastUpdated + 'T12:00:00Z').toLocaleDateString('en-GB', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});

const file = (rel) => 'file://' + encodeURI(path.join(root, rel));
const svg = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const fonts = [300, 400, 500, 600, 700]
  .map((w) => `@font-face{font-family:'Outfit';font-weight:${w};src:url('${file(`assets/fonts/outfit-latin-${w}-normal.woff2`)}') format('woff2');}`)
  .join('\n');
const base = `${fonts}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1350px;overflow:hidden}
body{font-family:'Outfit',sans-serif;-webkit-font-smoothing:antialiased;position:relative}
.num{font-variant-numeric:tabular-nums}
.eyebrow{font-size:13px;font-weight:500;letter-spacing:.14em;text-transform:uppercase}
svg{display:block;width:100%;height:100%}
.grain{position:absolute;inset:0;pointer-events:none;opacity:.06;mix-blend-mode:overlay;
  background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}`;

// ───────────────────────────── B · Midnight ─────────────────────────────
const htmlB = `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
${base}
body{background:#0B1622;color:#FAF9F5}
.photo{position:absolute;left:250px;top:190px;width:1000px;height:1000px;object-fit:cover;filter:brightness(.78) saturate(.95) contrast(1.05)}
/* dusk: navy pours in from the left and the top, the building glows out of it */
.dusk{position:absolute;inset:0;background:
  linear-gradient(90deg,#0B1622 22%,rgba(11,22,34,.88) 40%,rgba(11,22,34,.2) 70%,rgba(11,22,34,0) 100%),
  linear-gradient(180deg,#0B1622 14%,rgba(11,22,34,.55) 32%,rgba(11,22,34,0) 52%,rgba(11,22,34,0) 74%,#0B1622 92%)}
.glow{position:absolute;left:560px;top:420px;width:620px;height:620px;border-radius:50%;
  background:radial-gradient(circle,rgba(237,184,147,.22),rgba(237,184,147,0) 65%)}
.mark{position:absolute;right:-90px;top:-40px;width:560px;opacity:.07}
.head{position:absolute;left:64px;right:64px;top:50px;display:flex;justify-content:space-between;align-items:center}
.logo{width:280px;height:85px}
.stamp{text-align:right;line-height:1.3}
.stamp .eyebrow{color:#EDB893;font-size:16px;font-weight:600}
.stamp b{display:block;margin-top:4px;font-size:24px;font-weight:500;color:#FAF9F5}
.kicker{position:absolute;left:64px;top:214px;color:#EDB893;display:flex;align-items:center;gap:10px}
.kicker i{width:8px;height:8px;background:#E3A06B;display:block}
.lead{position:absolute;left:64px;top:252px;font-size:46px;font-weight:300;letter-spacing:-.03em;line-height:1.05;color:rgba(250,249,245,.9)}
.lead b{font-weight:600;color:#FAF9F5}
.big{position:absolute;left:58px;top:372px;font-size:124px;font-weight:600;letter-spacing:-.055em;line-height:1;color:#EDB893}
.bigcap{position:absolute;left:64px;top:508px;font-size:20px;font-weight:300;color:rgba(250,249,245,.7)}
.bar{position:absolute;left:64px;top:568px;width:560px;height:8px;border-radius:99px;background:rgba(250,249,245,.14);overflow:hidden}
.bar span{display:block;height:100%;background:linear-gradient(90deg,#3A7BB9,#EDB893);border-radius:99px}
.barcap{position:absolute;left:64px;top:588px;width:560px;display:flex;justify-content:space-between;font-size:14px;color:rgba(250,249,245,.6)}
.barcap b{color:#FAF9F5;font-weight:600}
.chips{position:absolute;left:64px;top:650px;display:flex;gap:14px}
.chip{width:273px;padding:18px 20px;border-radius:18px;background:rgba(15,29,43,.6);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(250,249,245,.14)}
.chip .eyebrow{font-size:11px;color:rgba(250,249,245,.55)}
.chip b{display:block;margin-top:6px;font-size:29px;font-weight:600;letter-spacing:-.02em}
.chip.r b{color:#7FB0E0}
.hadith{position:absolute;left:64px;top:808px;width:560px;padding-left:22px;border-left:3px solid #EDB893;font-size:23px;font-weight:400;line-height:1.42;letter-spacing:-.005em;color:#FAF9F5;text-shadow:0 2px 16px rgba(11,22,34,.9)}
.hadith small{display:block;margin-top:12px;font-size:13px;font-weight:500;letter-spacing:.14em;text-transform:uppercase;color:#EDB893}
.give{position:absolute;left:40px;right:40px;bottom:40px;height:252px;border-radius:30px;background:#FAF9F5;color:#0F1D2B;padding:30px 32px 0 34px;display:flex;gap:28px;
  box-shadow:0 30px 60px -20px rgba(0,0,0,.6)}
.give .left{flex:1}
.give .eyebrow{color:#9A5E33;font-size:12px}
.acctname{margin-top:6px;font-size:18px;font-weight:600}
.accts{margin-top:14px;display:grid;grid-template-columns:1fr 1fr;gap:12px}
.acct{border-radius:16px;padding:12px 16px;background:#0F1D2B;color:#FAF9F5}
.acct.lg{background:#EDB893;color:#0F1D2B}
.acct.lg small{color:rgba(15,29,43,.65)}
.acct.lg b{font-size:30px}
.acct.lg em{display:block;font-style:normal;font-size:12px;color:rgba(15,29,43,.7)}
.acct small{display:block;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#EDB893}
.acct b{display:block;margin-top:2px;font-size:34px;font-weight:600;letter-spacing:.01em}
.confirm{margin-top:14px;font-size:14px;color:rgba(15,29,43,.65)}
.confirm b{color:#0F1D2B;font-weight:600}
.qr{width:170px;height:170px;margin-top:6px;padding:10px;border:1.5px solid rgba(15,29,43,.14);border-radius:18px}
.qrcap{margin-top:8px;text-align:center;font-size:11px;letter-spacing:.06em;color:rgba(15,29,43,.55)}
</style></head><body>
<img class="photo" src="${file('assets/renders/04-main-mosque-hero-perspective.png')}" alt="">
<div class="glow"></div>
<div class="dusk"></div>
<div class="head"><div class="logo">${svg('assets/logo/logo-horizontal-inverse.svg')}</div>
  <div class="stamp"><div class="eyebrow">Building fund update</div><b>As at ${asAt}</b></div></div>
<div class="kicker eyebrow"><i></i>${data.projectTitle} · Shortfall</div>
<div class="lead">Every block counts.<br><b>We still need</b></div>
<div class="big num">${naira(shortfall)}</div>
<div class="bigcap">to complete the House of Allah at Orile Emere.</div>
<div class="bar"><span style="width:${barW}%"></span></div>
<div class="barcap"><span><b>${pctLabel}%</b> raised so far</span><span>Every ₦1,000 lays a block</span></div>
<div class="chips">
  <div class="chip"><div class="eyebrow">Total target</div><b class="num">${naira(target)}</b></div>
  <div class="chip r"><div class="eyebrow">Received so far</div><b class="num">${naira(received)}</b></div>
</div>
<p class="hadith">“${data.hadithQuote}”<small>${data.hadithSource}</small></p>
<div class="give">
  <div class="left">
    <div class="eyebrow">Donate · ${bank}</div>
    <div class="acctname">${ngn.accountName}</div>
    <div class="accts">
      <div class="acct"><small>Naira · NGN</small><b class="num">${ngn.accountNumber}</b></div>
      <div class="acct lg"><small>Diaspora · card / USD</small><b>LaunchGood</b><em>Scan the code to give →</em></div>
    </div>
    <div class="confirm">Confirm your gift on WhatsApp &nbsp;<b>${phones.join('  ·  ')}</b> &nbsp;·&nbsp; ${data.websiteDomain}</div>
  </div>
  <div><div class="qr">${svg('assets/qr/launchgood-qr.svg')}</div><div class="qrcap">Diaspora · give on LaunchGood</div></div>
</div>
<div class="grain"></div>
</body></html>`;

// ──────────────────────────── C · Editorial ────────────────────────────
const htmlC = `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
${base}
body{background:#FAF9F5;color:#0F1D2B}
.photo{position:absolute;left:0;top:0;width:1080px;height:640px;object-fit:cover;object-position:50% 55%}
.shade{position:absolute;left:0;top:0;width:1080px;height:300px;background:radial-gradient(ellipse 620px 230px at 100% 0%,rgba(11,22,34,.8),rgba(11,22,34,0)),linear-gradient(180deg,rgba(11,22,34,.35),rgba(11,22,34,0))}
.sweep{position:absolute;left:0;top:430px;width:1080px;height:240px}
.head{position:absolute;right:56px;top:52px;color:#FAF9F5;text-shadow:0 2px 18px rgba(11,22,34,.55)}
.logo{width:220px;height:67px}
.stamp{text-align:right;line-height:1.3}
.stamp .eyebrow{color:#F3C9A6;font-size:16px;font-weight:600}
.stamp b{display:block;margin-top:4px;font-size:24px;font-weight:500;color:#FFFFFF}
.block{position:absolute;left:56px;top:452px;width:540px;height:356px;background:linear-gradient(150deg,#3A7BB9,#2F6699 60%,#24527D);color:#FAF9F5;
  border-radius:4px 4px 28px 28px;padding:84px 40px 0;box-shadow:0 30px 50px -24px rgba(15,29,43,.55)}
.badge{position:absolute;left:50%;top:-62px;transform:translateX(-50%);width:124px;height:124px;border-radius:50%;background:#FAF9F5;
  display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 8px #3A7BB9}
.badge div{width:78px;height:72px}
.block .eyebrow{color:#EDB893;font-size:12px}
.block h1{margin-top:12px;font-size:68px;font-weight:600;letter-spacing:-.045em;line-height:.95}
.block h1 em{font-style:normal;font-weight:300;color:#F6DCC6}
.block p{margin-top:16px;font-size:15px;line-height:1.45;color:rgba(250,249,245,.78);width:430px}
.arrow{position:absolute;left:580px;top:612px;width:36px;height:36px;border-radius:50%;background:#EDB893;color:#0F1D2B;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:600}
.ledger{position:absolute;left:646px;top:560px;width:380px}
.row{padding:14px 0;border-bottom:1px solid rgba(15,29,43,.12)}
.row:first-child{padding-top:0}
.row .eyebrow{font-size:11px;color:rgba(15,29,43,.55)}
.row b{display:block;margin-top:4px;font-size:30px;font-weight:600;letter-spacing:-.025em}
.row.r b{color:#3A7BB9}
.row.s{border-bottom:none}
.row.s .eyebrow{color:#9A5E33}
.row.s b{font-size:46px;letter-spacing:-.04em;line-height:1}
.prog{position:absolute;left:56px;right:56px;top:846px}
.prog .bar{height:10px;border-radius:99px;background:rgba(15,29,43,.08);overflow:hidden}
.prog .bar span{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#3A7BB9,#EDB893)}
.prog .cap{margin-top:8px;display:flex;justify-content:space-between;font-size:14px;color:rgba(15,29,43,.6)}
.prog .cap b{color:#0F1D2B;font-weight:600}
.give{position:absolute;left:56px;right:56px;top:920px;display:flex;gap:26px;align-items:stretch}
.accts{flex:1;display:flex;flex-direction:column;gap:12px}
.accts .eyebrow{color:#9A5E33;font-size:12px}
.acctname{font-size:18px;font-weight:600;margin-top:-4px}
.acct{display:flex;align-items:center;gap:18px;border-radius:18px;padding:14px 20px;background:#0F1D2B;color:#FAF9F5}
.acct.lg{background:#EDB893;color:#0F1D2B}
.acct.lg small{color:rgba(15,29,43,.65)}
.acct.lg em{margin-left:auto;font-style:normal;font-size:13px;font-weight:500;color:rgba(15,29,43,.75)}
.acct small{width:118px;font-size:11px;line-height:1.35;letter-spacing:.12em;text-transform:uppercase;color:#EDB893}
.acct b{font-size:38px;font-weight:600;letter-spacing:.01em}
.qrwrap{width:214px;border:1.5px solid rgba(15,29,43,.16);border-radius:22px;padding:16px;position:relative}
.qrwrap .qr{width:180px;height:180px}
.tag{position:absolute;right:-12px;top:-14px;background:#3A7BB9;color:#FAF9F5;font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;padding:7px 12px;border-radius:99px}
.qrcap{margin-top:8px;font-size:13px;font-weight:300;line-height:1.25;color:rgba(15,29,43,.7)}
.pill{position:absolute;left:56px;top:1186px;display:flex;align-items:center;gap:18px}
.pill span{background:#EDB893;color:#0F1D2B;font-size:14px;font-weight:600;padding:11px 20px;border-radius:99px;display:flex;align-items:center;gap:10px}
.pill span i{width:22px;height:22px;border-radius:50%;background:#0F1D2B;color:#EDB893;font-style:normal;font-size:12px;display:flex;align-items:center;justify-content:center}
.pill b{font-size:26px;font-weight:600;letter-spacing:-.01em}
.foot{position:absolute;left:56px;right:56px;bottom:24px;padding-top:14px;border-top:1px solid rgba(15,29,43,.14);display:flex;justify-content:space-between;align-items:center}
.foot .logo{width:200px;height:61px}
.foot .meta{text-align:right;line-height:1.35;font-size:16px;color:rgba(15,29,43,.7)}
.foot .meta b{display:block;font-size:19px;font-weight:600;color:#0F1D2B;letter-spacing:-.01em}
</style></head><body>
<img class="photo" src="${file('assets/renders/01-main-mosque-front.png')}" alt="">
<div class="shade"></div>
<svg class="sweep" viewBox="0 0 1080 240" preserveAspectRatio="none"><path d="M0 240 L0 150 C 300 150, 700 120, 1080 0 L1080 240 Z" fill="#FAF9F5"/></svg>
<div class="head"><div class="stamp"><div class="eyebrow">Building fund update</div><b>As at ${asAt}</b></div></div>
<div class="block">
  <div class="badge"><div>${svg('assets/logo/logo-mark-primary.svg')}</div></div>
  <div class="eyebrow">Help us close the shortfall</div>
  <h1>Build a house<br><em>for Allah.</em></h1>
  <p>“${data.hadithQuote}” — ${data.hadithSource}</p>
</div>
<div class="arrow">→</div>
<div class="ledger">
  <div class="row"><div class="eyebrow">Total target</div><b class="num">${naira(target)}</b></div>
  <div class="row r"><div class="eyebrow">Received so far</div><b class="num">${naira(received)}</b></div>
  <div class="row s"><div class="eyebrow">Shortfall · still needed</div><b class="num">${naira(shortfall)}</b></div>
</div>
<div class="prog"><div class="bar"><span style="width:${barW}%"></span></div>
  <div class="cap"><span><b>${pctLabel}%</b> raised so far</span><span>Every ₦1,000 lays a block</span></div></div>
<div class="give">
  <div class="accts">
    <div class="eyebrow">Donate · ${bank}</div>
    <div class="acctname">${ngn.accountName}</div>
    <div class="acct"><small>Naira<br>NGN</small><b class="num">${ngn.accountNumber}</b></div>
    <div class="acct lg"><small>Diaspora<br>card / USD</small><b>LaunchGood</b><em>Scan the code →</em></div>
  </div>
  <div class="qrwrap"><div class="tag">Scan</div><div class="qr">${svg('assets/qr/launchgood-qr.svg')}</div><div class="qrcap">Diaspora: give<br>on LaunchGood</div></div>
</div>
<div class="pill"><span><i>✓</i>Confirm on WhatsApp</span><b class="num">${phones.join(', ')}</b></div>
<div class="foot"><div class="logo">${svg('assets/logo/logo-horizontal-primary.svg')}</div><div class="meta"><b>${data.websiteDomain}</b>${data.shortLocation}</div></div>
</body></html>`;

const outDir = path.join(__dirname, 'output');
const tplDir = path.join(__dirname, 'templates');
const profile = '/tmp/chrome-headless-donation';
fs.mkdirSync(profile, { recursive: true });
for (const [name, html] of [['flyer-donation-status-b-midnight', htmlB], ['flyer-donation-status-c-editorial', htmlC]]) {
  const htmlPath = path.join(tplDir, `${name}.html`);
  fs.writeFileSync(htmlPath, html);
  const pngOut = path.join(outDir, `${name}.png`);
  execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
    '--headless=new', '--disable-gpu', `--user-data-dir=${profile}`, '--allow-file-access-from-files',
    '--force-device-scale-factor=2', '--hide-scrollbars', '--window-size=1080,1350',
    '--virtual-time-budget=4000', `--screenshot=${pngOut}`, 'file://' + encodeURI(htmlPath),
  ], { stdio: 'ignore' });
  console.log('Built', pngOut);
}
