// Letter flyers inviting people to the campaign WhatsApp group (4:5, 2160×2700).
//   node flyers/build-group-invite.mjs   -> group-invite-a-envelope, -b-note, -c-airmail
// The hadith is quoted from https://sunnah.com/muslim:1893a (Arabic and English checked there). Do not reword it.
// Reads the group link from flyers/group-invite/link.txt; that folder is git-ignored because this repository is public.
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '..');
const out = path.join(dir, 'group-invite');
const file = (p) => pathToFileURL(path.join(root, p)).href;
const QRCode = createRequire(path.join(root, 'website/package.json'))('qrcode');
const link = fs.readFileSync(path.join(out, 'link.txt'), 'utf8').trim();
const qr = await QRCode.toDataURL(link, { errorCorrectionLevel: 'M', margin: 1, scale: 20, color: { dark: '#0F1D2B', light: '#FFFFFF' } });
const fonts = [400, 500, 600, 700].map((w) => `@font-face{font-family:Outfit;font-weight:${w};src:url('${file(`assets/fonts/outfit-latin-${w}-normal.woff2`)}')}`).join('');
const inverse = fs.readFileSync(path.join(root, 'assets/logo/logo-mark-inverse.svg'), 'utf8').replace(/<svg[^>]*>|<\/svg>/g, '');

// Wax seal outline: a slightly uneven circle.
const seal = Array.from({ length: 73 }, (_, i) => {
  const a = (i / 72) * Math.PI * 2, r = 70 + 3.4 * Math.sin(a * 5 + 1) + 2.4 * Math.sin(a * 9);
  return `${(80 + r * Math.cos(a)).toFixed(1)},${(80 + r * Math.sin(a)).toFixed(1)}`;
}).join(' ');
const DATE = 'Thursday 31 December', TIME = '8:30 PM';
const hadith = `<div class="hadith"><div class="ar" lang="ar" dir="rtl">مَنْ دَلَّ عَلَى خَيْرٍ فَلَهُ مِثْلُ أَجْرِ فَاعِلِهِ</div><p>The Prophet <span class="saw" lang="ar">ﷺ</span> said that one who “guides to something good has a reward similar to that of its doer.”</p><small>Sahih Muslim 1893a</small></div>`;
const render = (n) => file(`assets/renders/${n}.webp`);
const stamp = (cls = '') => `<div class="abs stamp ${cls}"><i></i><img src="${qr}"></div>`;
const grain = '<svg class="grain" width="1080" height="1350"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2"/><feColorMatrix type="saturate" values="0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>';
const words = 'Sadaqah Jariyah   ·   '.repeat(14);

const css = `${fonts}
*{box-sizing:border-box;margin:0}body{width:1080px;height:1350px;position:relative;overflow:hidden;background:#2A6399;font-family:Outfit,sans-serif;-webkit-font-smoothing:antialiased;color:#0F1D2B}
.abs,body>svg{position:absolute}
.glow{inset:0;background:radial-gradient(900px 700px at 75% 5%,rgba(120,175,226,.5),transparent 70%)}
.logo{left:64px;top:44px;height:84px}
h1{left:64px;top:148px;font-size:88px;line-height:1.03;font-weight:600;letter-spacing:-.04em;color:#FAF9F5;white-space:nowrap}h1 em{font-style:normal;color:#F6C7A3}
.paper{left:120px;top:370px;width:840px;height:760px;background:#FDFCF9;transform:rotate(-1.1deg);padding:40px 58px;box-shadow:0 18px 50px rgba(6,20,36,.35);border-radius:4px}
.paper p{font-size:33px;line-height:1.32;color:#26333F;margin-bottom:17px;text-wrap:pretty}.paper .s{font-weight:600;font-size:38px;color:#0F1D2B;margin-bottom:16px}
.paper b{font-weight:600;color:#0F1D2B}
.hadith{border-top:2px solid #EDB893;padding-top:10px}.ar{font:400 38px/1.62 'Geeza Pro','DecoType Naskh',serif;color:#1F5789;text-align:left}.hadith p,.paper .hadith p{font-size:29px;line-height:1.3;color:#1F5789;font-weight:500;margin:2px 0 0}.hadith small{display:block;margin-top:5px;font-size:25px;color:#7A4A28}.saw{font-family:'Geeza Pro','DecoType Naskh',serif}
.join{left:112px;top:1128px;width:560px;color:#0F1D2B}.join strong{display:block;font-size:58px;line-height:1.02;font-weight:700;letter-spacing:-.03em}.join span{display:block;margin-top:14px;font-size:30px;line-height:1.3;color:#3A2415}
.stamp{right:92px;top:1066px;width:252px;height:252px;padding:21px;transform:rotate(3deg);filter:drop-shadow(0 6px 12px rgba(60,30,10,.35))}
.stamp i{position:absolute;inset:0;background:#fff;-webkit-mask:radial-gradient(circle 7px at 10.5px 10.5px,transparent 98%,#000) -10.5px -10.5px/21px 21px,linear-gradient(#000,#000) center/calc(100% - 21px) calc(100% - 21px) no-repeat}
.stamp img{position:relative;display:block;width:210px;height:210px;image-rendering:pixelated}
.grain{inset:0;opacity:.13;mix-blend-mode:multiply;pointer-events:none}

/* B: note taped over the building at night */
.b{background:#0B1622}.b .photo{left:0;top:0;width:1080px;height:1080px;object-fit:cover;object-position:60% 50%}.b .shade{inset:0;background:linear-gradient(180deg,rgba(11,22,34,.93) 0,rgba(11,22,34,.72) 34%,rgba(11,22,34,.35) 60%,#0B1622 82%)}
.b h1{top:160px;font-size:104px;line-height:1}.b .when{left:64px;top:388px;font-size:40px;color:#FAF9F5;font-weight:500}
.note{left:64px;top:510px;width:952px;height:776px;background:#FDFCF9;transform:rotate(1deg);padding:62px 58px 0;box-shadow:0 26px 70px rgba(0,0,0,.5)}
.note p{font-size:36px;line-height:1.34;color:#26333F;margin-bottom:18px;text-wrap:pretty}.note .s{font-weight:600;font-size:42px;color:#0F1D2B}.note b{font-weight:600;color:#0F1D2B}
.note .row{display:grid;grid-template-columns:1fr 250px;gap:44px;align-items:end;margin-top:26px}.note .row img{width:250px;height:250px;display:block;image-rendering:pixelated}.note .row strong{display:block;font-size:30px;line-height:1.2;font-weight:600;text-align:center;margin-top:8px;color:#0F1D2B}
.note .hadith p{font-size:30px}.tape{left:430px;top:478px;width:220px;height:66px;background:rgba(237,184,147,.92);transform:rotate(-2deg);box-shadow:0 4px 10px rgba(0,0,0,.2)}
/* C: airmail letter, the flyer is the envelope */
.c{background:repeating-linear-gradient(135deg,#3A7BB9 0 46px,#FDFCF9 46px 92px,#A44A2F 92px 138px,#FDFCF9 138px 184px)}
.sheet{inset:34px;background:#FBF8F1;padding:0 56px}.c .logo{left:90px;top:82px;height:92px}
.pic{right:86px;top:78px;width:273px;height:336px;filter:drop-shadow(0 5px 10px rgba(60,30,10,.3));transform:rotate(2deg)}.pic i{position:absolute;inset:0;background:#fff;-webkit-mask:radial-gradient(circle 7px at 10.5px 10.5px,transparent 98%,#000) -10.5px -10.5px/21px 21px,linear-gradient(#000,#000) center/calc(100% - 21px) calc(100% - 21px) no-repeat}.pic img{position:absolute;left:22px;top:22px;width:229px;height:292px;object-fit:cover;object-position:78% 50%}
.c h1{left:90px;top:244px;font-size:82px;color:#0F1D2B}.c h1 em{color:#2F70AD}
.say{left:90px;top:474px;width:900px}.say p{font-size:43px;line-height:1.32;color:#26333F;margin-bottom:22px;text-wrap:pretty}.say b{font-weight:600;color:#0F1D2B}
.c .hadith{position:absolute;left:90px;top:968px;width:560px;padding-top:14px}.c .stamp{right:92px;top:968px;transform:none}.c .scan{right:92px;top:1228px;width:252px;text-align:center;font-size:28px;line-height:1.2;font-weight:600}
`;

const designs = {
  'a-envelope': `<body>
<div class="abs glow"></div>
<img class="abs logo" src="${file('assets/logo/logo-horizontal-inverse.svg')}">
<h1 class="abs">You’re invited to build<br><em>a masjid that outlives us.</em></h1>
<svg style="left:0;top:0" width="1080" height="1350" viewBox="0 0 1080 1350"><defs><path id="r" d="M-60 860C40 560 210 420 460 520S880 900 1140 430"/></defs>
<use href="#r" fill="none" stroke="#EDB893" stroke-width="58"/><text font-size="30" font-weight="600" fill="#0F1D2B" dy="10" xml:space="preserve"><textPath href="#r">${words}</textPath></text>
<path d="M56 940Q56 900 96 900H984Q1024 900 1024 940V1350H56Z" fill="#B97F56"/></svg>
<div class="abs paper"><p class="s">Assalamu alaikum,</p>
<p>We are building the central masjid of a whole town, at Orile Emere, Odeda. In shaa Allah, it will stand long after we are gone.</p>
<p><b>The campaign launches tonight at ${TIME}.</b> Join the group as a campaign champion, so that we don’t do it alone. We do it together, as a team.</p>
${hadith}</div>
<svg style="left:0;top:0" width="1080" height="1350" viewBox="0 0 1080 1350"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2C4A2"/><stop offset="1" stop-color="#E5AA80"/></linearGradient><filter id="sh" x="-10%" y="-30%" width="120%" height="150%"><feDropShadow dx="0" dy="-8" stdDeviation="12" flood-color="#3A2415" flood-opacity=".3"/></filter></defs>
<path filter="url(#sh)" d="M56 982Q56 958 84 965L500 1066Q540 1076 580 1066L996 965Q1024 958 1024 982V1350H56Z" fill="url(#g)"/></svg>
<svg style="left:812px;top:326px" width="170" height="170" viewBox="0 0 160 160"><polygon points="${seal}" fill="#0C1722" opacity=".28" transform="translate(3 6)"/><polygon points="${seal}" fill="#A44A2F"/><circle cx="80" cy="80" r="55" fill="#963F26" stroke="#C06A4C" stroke-width="2.5"/><g transform="translate(47 47) scale(.083)">${inverse}</g></svg>
<div class="abs join"><strong>Join before ${TIME}</strong><span>Tonight, ${DATE}. Scan the<br>stamp, or tap the link in the caption.</span></div>
${stamp()}
${grain}`,
  'b-note': `<body class="b"><img class="abs photo" src="${render('04-main-mosque-hero-perspective')}"><div class="abs shade"></div>
<img class="abs logo" src="${file('assets/logo/logo-horizontal-inverse.svg')}">
<h1 class="abs">We launch tonight.<br><em>Launch with us.</em></h1><div class="abs when">${DATE}, ${TIME}</div>
<div class="abs note"><p class="s">Assalamu alaikum,</p><p>A whole town is building its central masjid at Orile Emere, Odeda. We don’t want to do this alone.</p><p><b>We need campaign champions:</b> people who will share it, invite others and see it built, as one team.</p>
<div class="row">${hadith}<div><img src="${qr}"><strong>Join the group</strong></div></div></div><div class="abs tape"></div>`,
  'c-airmail': `<body class="c"><div class="abs sheet"></div><img class="abs logo" src="${file('assets/logo/logo-horizontal-primary.svg')}">
<h1 class="abs">Dear brother,<br><em>dear sister,</em></h1>
<div class="abs pic"><i></i><img src="${render('04-main-mosque-hero-perspective')}"></div>
<svg style="left:618px;top:268px" width="330" height="220" viewBox="0 0 330 220"><defs><path id="t" d="M32 110A78 78 0 0 1 188 110"/><path id="u" d="M24 110A86 86 0 0 0 196 110"/></defs><g transform="rotate(-9 110 110)" fill="none" stroke="#A44A2F" stroke-width="4" opacity=".92"><circle cx="110" cy="110" r="102"/><circle cx="110" cy="110" r="66" stroke-width="2.5"/><path d="M214 78q16-12 32 0t32 0 32 0M216 104q16-12 32 0t32 0 32 0M216 130q16-12 32 0t32 0 32 0" stroke-width="3.5"/><g fill="#A44A2F" stroke="none" font-weight="700" text-anchor="middle"><text font-size="20" letter-spacing="1.5"><textPath href="#t" startOffset="50%">LAUNCHING TONIGHT</textPath></text><text font-size="20" letter-spacing="1.5" dy="9"><textPath href="#u" startOffset="50%">31 DEC 2026</textPath></text><text x="110" y="112" font-size="42">8:30</text><text x="110" y="140" font-size="24">PM</text></g></g></svg>
<div class="abs say"><p>One day we will leave this world. In shaa Allah, a masjid we helped to build will still be standing.</p><p>Egba Odeda Central Mosque will serve a whole town. <b>Tonight at ${TIME} we launch the campaign,</b> and we don’t want to do it alone.</p><p><b>Join us as a campaign champion.</b> Let’s do it as a team.</p></div>
${hadith}${stamp()}<div class="abs scan">Join the group</div>`,
};

const chrome = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
await Promise.all(Object.entries(designs).map(([name, body]) => new Promise((ok, no) => {
  const src = path.join(out, `.${name}.html`), prof = path.join(out, `.chrome-${name}`);
  fs.writeFileSync(src, `<!doctype html><html lang="en"><meta charset="utf-8"><style>${css}</style>${body}</body></html>`);
  execFile(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${prof}`, '--force-device-scale-factor=2', '--window-size=1080,1350', '--virtual-time-budget=3000', `--screenshot=${path.join(out, `group-invite-${name}.png`)}`, pathToFileURL(src).href], (e) => {
    fs.rmSync(src); fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); e ? no(e) : ok();
  });
})));
console.log('Built', Object.keys(designs).join(', '));
