// Donation status flyer (1080×1350, rendered @2x → 2160×2700).
// Reads campaign-data.json so target / received / shortfall stay current:
//   node flyers/build-donation-flyer.mjs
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
const naira = (n) => '₦' + Number(n).toLocaleString('en-NG');
const ngn = data.bankAccounts.find((b) => b.currency === 'NGN');
const asAt = new Date(data.lastUpdated + 'T12:00:00Z').toLocaleDateString('en-GB', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});

const file = (rel) => 'file://' + encodeURI(path.join(root, rel));
const logo = fs.readFileSync(path.join(root, 'assets/logo/logo-horizontal-primary.svg'), 'utf8');
const qr = fs.readFileSync(path.join(root, 'assets/qr/launchgood-qr.svg'), 'utf8');
const render = file('assets/renders/04-main-mosque-hero-perspective.png');

const fonts = [300, 400, 500, 600, 700]
  .map((w) => `@font-face{font-family:'Outfit';font-weight:${w};src:url('${file(`assets/fonts/outfit-latin-${w}-normal.woff2`)}') format('woff2');}`)
  .join('\n');

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Donation update — ${data.projectTitle}</title>
<style>
${fonts}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1350px;overflow:hidden;background:#0B1622}
body{font-family:'Outfit',sans-serif;color:#0F1D2B;-webkit-font-smoothing:antialiased}
.num{font-variant-numeric:tabular-nums}
.eyebrow{font-size:13px;font-weight:500;letter-spacing:.14em;text-transform:uppercase}

/* Outer frame: the render, blurred and sunk into midnight */
.frame{position:absolute;inset:0;overflow:hidden}
.frame img{position:absolute;inset:-60px;width:calc(100% + 120px);height:calc(100% + 120px);object-fit:cover;filter:blur(26px) saturate(.9);transform:scale(1.05)}
.frame::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(11,22,34,.35),rgba(11,22,34,.78))}
.side{position:absolute;right:13px;top:50%;transform:translateY(-50%) rotate(90deg);transform-origin:center;color:rgba(250,249,245,.55);font-size:12px;letter-spacing:.24em;text-transform:uppercase;white-space:nowrap;width:0;display:flex;justify-content:center}
.side span{display:block;white-space:nowrap}

/* Card */
.card{position:absolute;left:44px;top:44px;width:992px;height:1262px;border-radius:34px;overflow:hidden;background:#FAF9F5;
  box-shadow:0 40px 80px -20px rgba(0,0,0,.55),0 0 0 1px rgba(250,249,245,.08)}
.photo{position:absolute;left:0;top:38px;width:992px;height:992px;object-fit:cover}
/* Wash the sky toward ivory at the top so type sits on paper, building rises out of it */
.wash{position:absolute;left:0;top:0;width:992px;height:1030px;
  background:linear-gradient(180deg,#FAF9F5 0%,rgba(250,249,245,.94) 9%,rgba(250,249,245,.55) 30%,rgba(250,249,245,0) 52%)}
.grain{position:absolute;inset:0;opacity:.05;mix-blend-mode:multiply;
  background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}

.head{position:absolute;left:56px;right:56px;top:50px;display:flex;justify-content:space-between;align-items:center}
.logo{width:290px;height:88px}
.logo svg{width:100%;height:100%;display:block}
.stamp{text-align:right;line-height:1.35}
.stamp .eyebrow{color:#9A5E33;font-size:14px;font-weight:600}
.stamp b{display:block;margin-top:2px;font-size:21px;font-weight:600;color:#0F1D2B;letter-spacing:-.01em}

h1{position:absolute;left:56px;top:172px;font-size:96px;font-weight:600;letter-spacing:-.045em;line-height:.94;color:#0F1D2B}
h1 em{font-style:normal;font-weight:300;color:#3A7BB9;letter-spacing:-.05em}
.hadith{position:absolute;left:58px;top:372px;width:520px;padding-left:18px;border-left:3px solid #E3A06B;font-size:21px;font-weight:500;line-height:1.4;color:#0F1D2B}
.hadith small{display:block;margin-top:8px;font-size:13px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:#9A5E33}

/* Frosted ledger over the sky */
.ledger{position:absolute;left:56px;top:510px;width:580px;padding:30px 32px 28px;border-radius:24px;
  background:rgba(250,249,245,.82);backdrop-filter:blur(18px) saturate(1.2);-webkit-backdrop-filter:blur(18px) saturate(1.2);
  border:1px solid rgba(255,255,255,.7);box-shadow:0 24px 48px -24px rgba(15,29,43,.45)}
.ledger .eyebrow{color:#9A5E33;font-size:15px;font-weight:600;display:flex;align-items:center;gap:8px}
.ledger .eyebrow i{width:7px;height:7px;background:#E3A06B;display:block}
.big{margin-top:10px;font-size:80px;font-weight:600;letter-spacing:-.04em;line-height:1;color:#0F1D2B}
.bar{margin-top:22px;height:12px;border-radius:99px;background:rgba(15,29,43,.1);overflow:hidden}
.bar span{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#3A7BB9,#EDB893)}
.barcap{margin-top:10px;display:flex;justify-content:space-between;font-size:15px;color:rgba(15,29,43,.6)}
.barcap b{color:#0F1D2B;font-weight:600}
.pair{margin-top:18px;padding-top:16px;border-top:1px solid rgba(15,29,43,.12);display:grid;grid-template-columns:1fr 1fr;gap:16px}
.pair .eyebrow{font-size:12px;color:rgba(15,29,43,.55)}
.pair .eyebrow i{display:none}
.pair b{display:block;margin-top:4px;font-size:31px;font-weight:600;letter-spacing:-.02em}
.pair .raised b{color:#3A7BB9}

/* Give band */
.give{position:absolute;left:0;right:0;bottom:0;height:232px;background:#0F1D2B;color:#FAF9F5;padding:30px 40px 0 56px;display:flex;gap:32px}
.give::before{content:'';position:absolute;left:0;right:0;top:0;height:4px;background:linear-gradient(90deg,#EDB893,#E3A06B 40%,#3A7BB9)}
.give .left{flex:1}
.give .eyebrow{color:#EDB893;font-size:12px}
.acctname{margin-top:6px;font-size:17px;font-weight:500;letter-spacing:.01em;color:rgba(250,249,245,.9)}
.accts{margin-top:14px;display:grid;grid-template-columns:1fr 1fr;gap:12px}
.acct{border:1px solid rgba(250,249,245,.14);border-radius:16px;padding:12px 16px 12px;background:rgba(255,255,255,.04)}
.acct small{display:block;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:rgba(250,249,245,.55)}
.acct b{display:block;margin-top:2px;font-size:34px;font-weight:600;letter-spacing:.01em}
.confirm{margin-top:14px;font-size:14px;color:rgba(250,249,245,.7)}
.confirm b{color:#FAF9F5;font-weight:500}
.qrbox{width:156px;margin-top:2px;text-align:center}
.qr{width:156px;height:156px;padding:10px;background:#FAF9F5;border-radius:16px}
.qr svg{width:100%;height:100%;display:block}
.acct.lg{border-color:rgba(237,184,147,.45);background:rgba(237,184,147,.08)}
.acct.lg b{color:#EDB893;font-size:30px;margin-top:0}
.acct.lg em{display:block;font-style:normal;font-size:12px;color:rgba(250,249,245,.6)}
.qrbox small{display:block;margin-top:8px;font-size:11px;letter-spacing:.06em;color:rgba(250,249,245,.6)}
</style></head>
<body>
<div class="frame"><img src="${render}" alt=""></div>
<div class="side"><span>${data.websiteDomain} &nbsp;·&nbsp; ${data.shortLocation}</span></div>

<div class="card">
  <img class="photo" src="${render}" alt="">
  <div class="wash"></div>
  <div class="grain"></div>

  <div class="head">
    <div class="logo">${logo}</div>
    <div class="stamp"><div class="eyebrow">Building fund update</div><b>As at ${asAt}</b></div>
  </div>

  <h1>Build a house<br><em>for Allah.</em></h1>
  <p class="hadith">“${data.hadithQuote}”<small>${data.hadithSource}</small></p>

  <div class="ledger">
    <div class="eyebrow"><i></i>Shortfall · still needed</div>
    <div class="big num">${naira(shortfall)}</div>
    <div class="bar"><span style="width:${Math.max(1.6, pct).toFixed(2)}%"></span></div>
    <div class="barcap"><span><b>${pctLabel}%</b> raised so far</span><span>Every ₦1,000 lays a block</span></div>
    <div class="pair">
      <div><div class="eyebrow">Total target</div><b class="num">${naira(target)}</b></div>
      <div class="raised"><div class="eyebrow">Received</div><b class="num">${naira(received)}</b></div>
    </div>
  </div>

  <div class="give">
    <div class="left">
      <div class="eyebrow">Donate · ${ngn.bank.replace('PLC', 'Plc')}</div>
      <div class="acctname">${ngn.accountName}</div>
      <div class="accts">
        <div class="acct"><small>Naira · NGN</small><b class="num">${ngn.accountNumber}</b></div>
        <div class="acct lg"><small>Diaspora · card / USD</small><b>LaunchGood</b><em>Scan the code to give →</em></div>
      </div>
      <div class="confirm">Confirm your gift on WhatsApp &nbsp;<b>${data.contacts.map((c) => c.display).join('  ·  ')}</b></div>
    </div>
    <div class="qrbox"><div class="qr">${qr}</div><small>Diaspora · give on LaunchGood</small></div>
  </div>
</div>
</body></html>`;

const outDir = path.join(__dirname, 'output');
const tplDir = path.join(__dirname, 'templates');
fs.mkdirSync(outDir, { recursive: true });
const htmlPath = path.join(tplDir, 'flyer-donation-status.html');
fs.writeFileSync(htmlPath, html);
const pngOut = path.join(outDir, 'flyer-donation-status.png');
const profile = '/tmp/chrome-headless-donation';
fs.mkdirSync(profile, { recursive: true });
execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', '--disable-gpu', `--user-data-dir=${profile}`, '--allow-file-access-from-files',
  '--force-device-scale-factor=2', '--hide-scrollbars', '--window-size=1080,1350',
  '--virtual-time-budget=4000', `--screenshot=${pngOut}`,
  'file://' + encodeURI(htmlPath),
], { stdio: 'ignore' });
console.log(`Built ${pngOut}\nTarget ${naira(target)} · Received ${naira(received)} · Shortfall ${naira(shortfall)} (${pctLabel}%)`);
