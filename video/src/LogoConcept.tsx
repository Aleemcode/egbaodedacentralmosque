import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  continueRender,
  delayRender,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

/*
 * "From a building to a symbol" — 30s logo-concept film.
 * The mark is shown being derived from the 3/4 architectural render:
 * trace guide lines on the render → push them into the mark's exaggerated
 * proportions → fill the silhouette → colour → final lockup.
 *
 * Stage coordinates: the render is square, so an SVG with viewBox 0 0 1932 1932
 * sits exactly on top of it. The logo mark (viewBox 796×727) is placed in that
 * space at translate(228,16) scale(2), which lines its minarets and ground up
 * with the building.
 */

export const LOGO_CONCEPT_DURATION = 900; // 30s @ 30fps

/* ------------------------------ palette ------------------------------ */
const INK = '#0B1622';
const IVORY = '#FAF9F5';
const SAND = '#EDB893';
const BLUE = '#3A7BB9';
const NAVY = '#0F1D2B';
const STEEL = '#4D7398';

/* ------------------------------ timing ------------------------------- */
const T = {
  intro: [0, 105],
  s1: [105, 255],
  s2: [255, 420],
  s3: [420, 555],
  s4: [555, 675],
  s5: [675, 785],
  final: [785, 900],
} as const;

/* ------------------------------ fonts -------------------------------- */
let fontsLoaded = false;
function useFonts() {
  if (fontsLoaded) return;
  const handle = delayRender('Loading logo-concept fonts');
  const faces: Array<[string, string, FontFaceDescriptors]> = [
    ['Outfit', 'fonts/outfit-latin-300-normal.woff2', { weight: '300' }],
    ['Outfit', 'fonts/outfit-latin-400-normal.woff2', { weight: '400' }],
    ['Outfit', 'fonts/outfit-latin-600-normal.woff2', { weight: '600' }],
    ['Outfit', 'fonts/outfit-latin-700-normal.woff2', { weight: '700' }],
  ];
  Promise.all(
    faces.map(async ([family, file, desc]) => {
      const face = new FontFace(family, `url(${staticFile(file)})`, desc);
      await face.load();
      document.fonts.add(face);
    })
  )
    .catch((e) => console.error('Font load failed', e))
    .finally(() => {
      fontsLoaded = true;
      continueRender(handle);
    });
}

/* ------------------------------ helpers ------------------------------ */
const ease = Easing.bezier(0.2, 0.7, 0.2, 1);
const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);
const prog = (f: number, a: number, b: number, e = ease) =>
  interpolate(f, [a, b], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: e });
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpArr = (a: number[], b: number[], t: number) => a.map((v, i) => lerp(v, b[i], t));

const display: React.CSSProperties = {
  fontFamily: 'Outfit, sans-serif',
  fontWeight: 600,
  letterSpacing: '-0.035em',
  lineHeight: 1,
};
const mono: React.CSSProperties = {
  fontFamily: 'Outfit, sans-serif',
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '0.14em',
  fontSize: 18,
};

/* ------------------------------ geometry ----------------------------- */
// [x1,y1,x2,y2] on the render  →  same line on the logo mark
const LINES: Array<{ id: string; r: number[]; m: number[] }> = [
  { id: 'ground', r: [110, 1470, 1900, 1470], m: [228, 1470, 1820, 1470] },
  { id: 'roof', r: [110, 1375, 1460, 890], m: [228, 1028, 1302, 642] },
  { id: 'leftwall', r: [110, 1375, 110, 1470], m: [228, 1028, 228, 1470] },
  { id: 'corner', r: [1460, 890, 1460, 1470], m: [1458, 580, 1458, 1470] },
  { id: 'rightroof', r: [1460, 890, 1880, 1210], m: [1438, 580, 1820, 872] },
  { id: 'tallL', r: [1330, 330, 1330, 880], m: [1324, 206, 1324, 580] },
  { id: 'tallR', r: [1446, 330, 1446, 880], m: [1458, 206, 1458, 580] },
  { id: 'smallL', r: [1680, 745, 1680, 1100], m: [1620, 456, 1620, 796] },
  { id: 'smallR', r: [1765, 745, 1765, 1100], m: [1736, 456, 1736, 796] },
];
// domes: [cx, baseY, r]
const DOMES = [
  { r: [1388, 330, 58], m: [1391, 206, 67] },
  { r: [1722, 745, 43], m: [1678, 456, 58] },
];
// arches: [x1, x2, top, bottom]
const ARCHES = [
  { r: [320, 395, 1435, 1520], m: [327, 480, 1118, 1430] },
  { r: [515, 600, 1385, 1480], m: [554, 708, 1042, 1430] },
  { r: [630, 735, 1350, 1450], m: [778, 932, 964, 1430] },
  { r: [760, 880, 1315, 1420], m: [1004, 1158, 880, 1430] },
  { r: [900, 1030, 1285, 1390], m: [1230, 1384, 798, 1430] },
];
const PORTAL = { r: [1590, 1640, 1275, 1640], m: [1524, 1744, 922, 1430] };

const archPath = ([x1, x2, top, bot]: number[]) => {
  const r = (x2 - x1) / 2;
  return `M${x1} ${bot} L${x1} ${top + r} A${r} ${r} 0 0 1 ${x2} ${top + r} L${x2} ${bot}`;
};
const domePath = ([cx, base, r]: number[]) => `M${cx - r} ${base} A${r} ${r} 0 0 1 ${cx + r} ${base}`;

/* Logo mark paths (from assets/logo/logo-mark-primary.svg) */
const MARK_BODY =
  'M560.551 0C560.472 3.12368 561.008 6.31531 562.236 9.40234C567.103 21.6367 580.967 27.6093 593.201 22.7432C596.974 21.2424 600.15 18.8847 602.598 15.9844C602.364 25.2406 596.718 33.9085 587.57 37.5469C586.029 38.1601 584.461 38.6008 582.889 38.8789V59.0479C590.953 60.0224 598.51 63.6684 604.313 69.4717C611.157 76.3151 615.002 85.5965 615.002 95.2744H609.641L605.758 282.108L705.501 362.39V220.66H696.743C696.743 213.009 699.783 205.671 705.193 200.261C709.781 195.674 715.754 192.792 722.129 192.021V176.005C716.071 174.8 710.728 170.648 708.275 164.481C705.615 157.792 707.053 150.488 711.393 145.346C711.33 147.815 711.755 150.337 712.726 152.777C716.573 162.449 727.532 167.171 737.204 163.324C740.187 162.138 742.698 160.274 744.633 157.98C744.449 165.298 739.986 172.152 732.754 175.028C731.535 175.513 730.296 175.861 729.053 176.081V192.021C735.428 192.792 741.403 195.673 745.99 200.261C751.4 205.671 754.439 213.009 754.439 220.66H746.372V390.123L796 428.074V726.331H0V506.409L537.154 313.248L525.477 290.866L547.858 282.108V95.2744H542.019C542.019 85.5964 545.864 76.3151 552.707 69.4717C558.51 63.6686 566.066 60.0225 574.131 59.0479V38.7822C566.468 37.2581 559.709 32.0042 556.606 24.2041C553.241 15.7429 555.062 6.5043 560.551 0ZM12.6514 539.494V707.355H607.705V351.198L12.6514 539.494ZM622.302 707.355H784.323V440.237L622.302 351.198V707.355Z';
const MARK_PORTAL_OUTER =
  'M648.787 469.195C648.787 469.195 682.153 452.814 705.352 453.21C728.551 453.607 758.145 469.195 758.145 469.195V707.671H648.787V469.195Z';
const MARK_PORTAL_INNER =
  'M666.663 510.584C666.663 510.584 689.441 497.045 705.279 497.373C721.117 497.701 741.321 510.584 741.321 510.584V707.671H666.663V510.584Z';
const MARK_ARCHES = [
  'M49.5283 572.418C49.5283 572.418 68.1362 555.352 83.5363 551.718C98.9364 548.084 126.289 555.768 126.289 555.768V707.419H49.5283V572.418Z',
  'M163.092 538.894C163.092 538.894 181.7 517.59 197.1 513.054C212.5 508.518 239.853 518.11 239.853 518.11V707.419H163.092V538.894Z',
  'M275.604 505.371C275.604 505.371 294.212 479.828 309.612 474.39C325.013 468.952 352.365 480.452 352.365 480.452V707.418H275.604V505.371Z',
  'M387.983 468.658C387.983 468.658 406.591 438.419 421.991 431.981C437.391 425.543 464.744 439.157 464.744 439.157V707.853H387.983V468.658Z',
  'M501.574 433.14C501.574 433.14 520.182 398.434 535.582 391.045C550.982 383.656 578.335 399.281 578.335 399.281V707.671H501.574V433.14Z',
];

/* ------------------------------ steps -------------------------------- */
const STEPS = [
  {
    n: 1,
    range: T.s1,
    title: 'Start with',
    accent: 'the building.',
    body: "The architect's three-quarter render. A long arcade falling away to the left, two minarets, an arched portal on the near face.",
  },
  {
    n: 2,
    range: T.s2,
    title: 'Find the lines',
    accent: 'that carry it.',
    body: 'Trace only what survives a squint: the roofline, the corner, the minarets, the rhythm of the arches.',
  },
  {
    n: 3,
    range: T.s3,
    title: 'Exaggerate,',
    accent: 'so it reads small.',
    body: 'Steepen the roofline, stretch the minarets. The perspective still reads when the mark is 32 pixels wide.',
  },
  {
    n: 4,
    range: T.s4,
    title: 'Fill the',
    accent: 'silhouette.',
    body: 'One solid shape in mosque blue. The arches come back in sand, climbing with the roofline. The portal stays open.',
  },
  {
    n: 5,
    range: T.s5,
    title: 'Colour from',
    accent: 'the site.',
    body: '',
  },
];

const SWATCHES = [
  { name: 'Mosque Blue', hex: BLUE, note: 'the sky' },
  { name: 'Sand Gold', hex: SAND, note: 'domes & arches' },
  { name: 'Midnight', hex: NAVY, note: 'the wordmark' },
  { name: 'Steel', hex: STEEL, note: 'the sub-line' },
  { name: 'Ivory', hex: IVORY, note: 'white stone' },
];

/* =============================== film =============================== */

export const LogoConcept: React.FC = () => {
  useFonts();
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();

  // global phases
  const finalIn = prog(f, T.final[0], T.final[0] + 22, easeInOut);
  const stageIn = prog(f, T.s1[0], T.s1[0] + 30);
  const stageOut = prog(f, T.final[0] - 12, T.final[0] + 8);
  const stageOpacity = stageIn * (1 - stageOut);

  // render image
  const renderZoom = interpolate(f, [T.s1[0], T.s1[1]], [1.06, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease,
  });
  const dim = prog(f, T.s2[0], T.s2[0] + 30);
  const renderFade = 1 - prog(f, T.s3[0] + 10, T.s3[0] + 85);

  // guides
  const morph = prog(f, T.s3[0] + 15, T.s3[0] + 105, easeInOut);
  const guidesOut = prog(f, T.s4[0] + 45, T.s4[0] + 85);
  const labelsOpacity = prog(f, T.s2[0] + 75, T.s2[0] + 100) * (1 - prog(f, T.s3[0], T.s3[0] + 18));
  const gridOpacity = prog(f, T.s2[0], T.s2[0] + 30) * (1 - prog(f, T.s4[0] + 40, T.s4[0] + 90));

  // fill
  const fillRise = prog(f, T.s4[0] + 5, T.s4[0] + 55, easeInOut);
  const portalIn = prog(f, T.s4[0] + 80, T.s4[0] + 105);

  // the stage drifts left & grows slightly during the palette step so the mark sits as a hero
  const heroShift = prog(f, T.s5[0], T.s5[0] + 35, easeInOut);

  const drawAt = (i: number, count: number) =>
    prog(f, T.s2[0] + 15 + (i * 70) / count, T.s2[0] + 45 + (i * 70) / count, easeInOut);

  const guideColor = SAND;

  return (
    <AbsoluteFill style={{ backgroundColor: INK, color: IVORY, fontFamily: 'Outfit, sans-serif', overflow: 'hidden' }}>
      {/* Paper & pencil sound design — generated by scripts/build-logo-sfx.mjs */}
      <Audio src={staticFile('audio/logo-concept-sfx.wav')} />
      {/* ---------- top bar ---------- */}
      <div
        style={{
          position: 'absolute',
          top: 56,
          left: 120,
          right: 120,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          opacity: (1 - finalIn) * prog(f, 0, 20),
          ...mono,
          color: 'rgba(250,249,245,0.55)',
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ width: 9, height: 9, background: SAND, display: 'inline-block' }} />
          Logo concept · Egba Odeda Central Mosque
        </span>
        <StepCounter frame={f} />
      </div>

      {/* ---------- intro ---------- */}
      <Intro frame={f} />

      {/* ---------- left column captions ---------- */}
      {STEPS.map((s) => (
        <Caption key={s.n} frame={f} step={s} />
      ))}

      {/* ---------- stage ---------- */}
      <div
        style={{
          position: 'absolute',
          left: lerp(920, 900, heroShift),
          top: 124,
          width: 860,
          height: 860,
          opacity: stageOpacity,
          transform: `translateY(${morph * 96}px) scale(${lerp(1, 1.03, heroShift)})`,
        }}
      >
        {/* blueprint grid */}
        <div
          style={{
            position: 'absolute',
            inset: -40,
            opacity: gridOpacity * 0.5,
            backgroundImage:
              'linear-gradient(rgba(237,184,147,0.10) 1px, transparent 1px), linear-gradient(90deg, rgba(237,184,147,0.10) 1px, transparent 1px)',
            backgroundSize: '46px 46px',
          }}
        />
        {/* render */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 28,
            overflow: 'hidden',
            opacity: renderFade,
          }}
        >
          <Img
            src={staticFile('renders/04-main-mosque-hero-perspective.webp')}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${renderZoom})`,
              filter: `grayscale(${dim * 0.85}) brightness(${1 - dim * 0.62}) contrast(${1 + dim * 0.1})`,
            }}
          />
        </div>

        {/* overlay */}
        <svg
          viewBox="0 0 1932 1932"
          width={860}
          height={860}
          style={{ position: 'absolute', inset: 0, overflow: 'visible' }}
        >
          <defs>
            <clipPath id="rise">
              <rect x={-10} y={lerp(740, -10, fillRise)} width={820} height={760} />
            </clipPath>
          </defs>

          {/* filled mark */}
          <g transform="translate(228,16) scale(2)">
            <g clipPath="url(#rise)">
              <path d={MARK_BODY} fill={BLUE} transform="translate(0,0)" />
            </g>
            {MARK_ARCHES.map((d, i) => {
              const s = spring({
                frame: f - (T.s4[0] + 45 + i * 7),
                fps,
                config: { damping: 16, stiffness: 120, mass: 0.7 },
              });
              return (
                <path
                  key={i}
                  d={d}
                  fill={SAND}
                  style={{
                    transformBox: 'fill-box',
                    transformOrigin: '50% 100%',
                    transform: `scaleY(${Math.max(0, s)})`,
                  }}
                />
              );
            })}
            <g style={{ opacity: portalIn }}>
              <path d={MARK_PORTAL_OUTER} fill={SAND} />
              <path
                d={MARK_PORTAL_INNER}
                fill={IVORY}
                style={{
                  transformBox: 'fill-box',
                  transformOrigin: '50% 100%',
                  transform: `scaleY(${portalIn})`,
                }}
              />
            </g>
          </g>

          {/* guides */}
          <g
            fill="none"
            stroke={guideColor}
            strokeWidth={4}
            strokeLinecap="round"
            opacity={1 - guidesOut}
          >
            {LINES.map((l, i) => {
              const [x1, y1, x2, y2] = lerpArr(l.r, l.m, morph);
              return (
                <path
                  key={l.id}
                  d={`M${x1} ${y1} L${x2} ${y2}`}
                  pathLength={1}
                  strokeDasharray="1 1"
                  strokeDashoffset={1 - drawAt(i, LINES.length + 7)}
                />
              );
            })}
            {DOMES.map((d, i) => (
              <path
                key={`dome-${i}`}
                d={domePath(lerpArr(d.r, d.m, morph))}
                pathLength={1}
                strokeDasharray="1 1"
                strokeDashoffset={1 - drawAt(LINES.length + i, LINES.length + 7)}
              />
            ))}
            {ARCHES.map((a, i) => (
              <path
                key={`arch-${i}`}
                d={archPath(lerpArr(a.r, a.m, morph))}
                pathLength={1}
                strokeDasharray="1 1"
                strokeDashoffset={1 - drawAt(LINES.length + 2 + i * 0.8, LINES.length + 7)}
              />
            ))}
            <path
              d={archPath(lerpArr(PORTAL.r, PORTAL.m, morph))}
              pathLength={1}
              strokeDasharray="1 1"
              strokeDashoffset={1 - drawAt(LINES.length + 6, LINES.length + 7)}
            />
            {/* construction nodes on the roofline */}
            {[0, 1].map((k) => {
              const [x1, y1, x2, y2] = lerpArr(LINES[1].r, LINES[1].m, morph);
              const show = drawAt(1, LINES.length + 7);
              return (
                <circle
                  key={k}
                  cx={k ? x2 : x1}
                  cy={k ? y2 : y1}
                  r={10}
                  fill={INK}
                  strokeWidth={4}
                  opacity={show}
                />
              );
            })}
          </g>

          {/* labels */}
          <g
            opacity={labelsOpacity}
            fill={SAND}
            style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 600, fontSize: 34, letterSpacing: 5 }}
          >
            <text x={430} y={1228} transform="rotate(-19.8 430 1228)">
              PERSPECTIVE ROOFLINE
            </text>
            <text x={1492} y={460}>TWIN MINARETS</text>
            <text x={330} y={1600}>ARCADE</text>
            <text x={1480} y={1720}>LATTICE PORTAL</text>
            <text x={1500} y={850}>CORNER</text>
          </g>
        </svg>
      </div>

      {/* ---------- final lockup ---------- */}
      <Final frame={f} fps={fps} opacity={finalIn} />

      {/* ---------- progress rule ---------- */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          bottom: 0,
          height: 4,
          width: `${(f / LOGO_CONCEPT_DURATION) * 100}%`,
          background: SAND,
        }}
      />
    </AbsoluteFill>
  );
};

/* ============================ sub-scenes ============================ */

const StepCounter: React.FC<{ frame: number }> = ({ frame }) => {
  const active = STEPS.find((s) => frame >= s.range[0] && frame < s.range[1]);
  if (!active) return <span>2026</span>;
  return (
    <span>
      <span style={{ color: SAND }}>Step {String(active.n).padStart(2, '0')}</span> / 05
    </span>
  );
};

const Intro: React.FC<{ frame: number }> = ({ frame }) => {
  const a = prog(frame, 8, 38);
  const b = prog(frame, 22, 55);
  const c = prog(frame, 40, 70);
  const out = prog(frame, T.intro[1] - 18, T.intro[1] + 2, easeInOut);
  return (
    <div
      style={{
        position: 'absolute',
        left: 120,
        top: 0,
        bottom: 0,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        opacity: 1 - out,
        transform: `translateY(${-out * 30}px)`,
      }}
    >
      <div style={{ ...mono, color: SAND, opacity: a, transform: `translateY(${(1 - a) * 20}px)` }}>
        How the mark was found
      </div>
      <div style={{ ...display, fontSize: 168, marginTop: 36 }}>
        <div style={{ opacity: b, transform: `translateY(${(1 - b) * 40}px)` }}>From a building</div>
        <div
          style={{
                        fontWeight: 300,
            color: SAND,
            opacity: c,
            transform: `translateY(${(1 - c) * 40}px)`,
          }}
        >
          to a symbol.
        </div>
      </div>
    </div>
  );
};

const Caption: React.FC<{ frame: number; step: (typeof STEPS)[number] }> = ({ frame, step }) => {
  const [start, end] = step.range;
  const inA = prog(frame, start + 4, start + 26);
  const inB = prog(frame, start + 10, start + 34);
  const inC = prog(frame, start + 18, start + 42);
  const out = prog(frame, end - 14, end + 2, easeInOut);
  if (frame < start - 2 || frame > end + 4) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: 120,
        top: 0,
        bottom: 0,
        width: 660,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        opacity: 1 - out,
        transform: `translateY(${-out * 24}px)`,
      }}
    >
      <div
        style={{
          ...mono,
          color: 'rgba(250,249,245,0.55)',
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          opacity: inA,
        }}
      >
        <span style={{ color: SAND }}>{String(step.n).padStart(2, '0')}</span>
        <span style={{ width: 60, height: 1, background: 'rgba(250,249,245,0.3)' }} />
        <span>Step {step.n} of 5</span>
      </div>
      <div style={{ ...display, fontSize: 104, marginTop: 34, opacity: inB, transform: `translateY(${(1 - inB) * 30}px)` }}>
        {step.title}
        <br />
        <span style={{ fontWeight: 300, color: SAND }}>{step.accent}</span>
      </div>
      {step.body ? (
        <p
          style={{
            marginTop: 38,
            fontSize: 28,
            fontWeight: 300,
            lineHeight: 1.5,
            color: 'rgba(250,249,245,0.72)',
            maxWidth: 600,
            opacity: inC,
            transform: `translateY(${(1 - inC) * 20}px)`,
          }}
        >
          {step.body}
        </p>
      ) : (
        <div style={{ marginTop: 44, display: 'flex', flexDirection: 'column', gap: 18 }}>
          {SWATCHES.map((s, i) => {
            const p = prog(frame, start + 20 + i * 7, start + 40 + i * 7);
            return (
              <div
                key={s.hex}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 22,
                  opacity: p,
                  transform: `translateX(${(1 - p) * -30}px)`,
                }}
              >
                <span
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 999,
                    background: s.hex,
                    boxShadow: 'inset 0 0 0 1px rgba(250,249,245,0.25)',
                  }}
                />
                <span style={{ fontSize: 28, width: 200 }}>{s.name}</span>
                <span style={{ ...mono, fontSize: 16, color: 'rgba(250,249,245,0.5)', width: 120 }}>{s.hex}</span>
                <span style={{ fontSize: 20, fontWeight: 300, color: 'rgba(250,249,245,0.5)', whiteSpace: 'nowrap' }}>{s.note}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const Final: React.FC<{ frame: number; fps: number; opacity: number }> = ({ frame, fps, opacity }) => {
  const logo = spring({ frame: frame - (T.final[0] + 14), fps, config: { damping: 18, stiffness: 90 } });
  const line = prog(frame, T.final[0] + 34, T.final[0] + 60);
  const tag = prog(frame, T.final[0] + 46, T.final[0] + 72);
  return (
    <AbsoluteFill
      style={{
        backgroundColor: IVORY,
        opacity,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        color: NAVY,
      }}
    >
      <Img
        src={staticFile('logo/logo-horizontal-primary.svg')}
        style={{
          width: 1180,
          opacity: logo,
          transform: `translateY(${(1 - logo) * 40}px) scale(${0.94 + logo * 0.06})`,
        }}
      />
      <div style={{ width: `${line * 520}px`, height: 1, background: 'rgba(15,29,43,0.25)', marginTop: 70 }} />
      <div
        style={{
          ...mono,
          color: STEEL,
          marginTop: 34,
          opacity: tag,
          transform: `translateY(${(1 - tag) * 14}px)`,
        }}
      >
        Orile Emere · Odeda LGA · Ogun State
      </div>
      <div
        style={{
          ...display,
                    fontWeight: 300,
          fontSize: 44,
          marginTop: 22,
          color: NAVY,
          opacity: tag,
        }}
      >
        egbaodedacentralmosque.org
      </div>
    </AbsoluteFill>
  );
};
