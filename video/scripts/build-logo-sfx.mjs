/**
 * Synthesizes the sound design for the LogoConcept film (30s, 48kHz stereo WAV).
 * Everything is generated in code (no samples), so it is royalty-free and
 * re-buildable. Cue times are in frames @30fps and mirror the timeline in
 * src/LogoConcept.tsx: change one, change the other.
 *
 *   node scripts/build-logo-sfx.mjs  → public/audio/logo-concept-sfx.wav
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(__dirname, '..', 'public', 'audio', 'logo-concept-sfx.wav');

const SR = 48000;
const FPS = 30;
const DURATION = 30;
const N = SR * DURATION;
const L = new Float32Array(N);
const R = new Float32Array(N);
const fr = (f) => f / FPS; // frames → seconds

/* ------------------------------ utilities ------------------------------ */
let seed = 1337;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const noise = () => rand() * 2 - 1;

class Biquad {
  constructor(type, freq, q = 0.707) {
    this.type = type;
    this.x1 = this.x2 = this.y1 = this.y2 = 0;
    this.set(freq, q);
  }
  set(freq, q = this.q) {
    this.q = q;
    const w0 = (2 * Math.PI * Math.min(freq, SR * 0.45)) / SR;
    const cos = Math.cos(w0);
    const alpha = Math.sin(w0) / (2 * q);
    let b0, b1, b2;
    const a0 = 1 + alpha;
    if (this.type === 'lowpass') {
      b0 = (1 - cos) / 2; b1 = 1 - cos; b2 = (1 - cos) / 2;
    } else if (this.type === 'highpass') {
      b0 = (1 + cos) / 2; b1 = -(1 + cos); b2 = (1 + cos) / 2;
    } else {
      // bandpass, constant 0 dB peak gain
      b0 = alpha; b1 = 0; b2 = -alpha;
    }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0;
    this.a1 = (-2 * cos) / a0; this.a2 = (1 - alpha) / a0;
  }
  run(x) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y;
    return y;
  }
}

/** Add a mono signal into the stereo mix with constant-power pan (-1..1). */
function place(startSec, samples, gain = 1, pan = 0) {
  const s0 = Math.floor(startSec * SR);
  const a = ((pan + 1) * Math.PI) / 4;
  const gl = Math.cos(a) * gain;
  const gr = Math.sin(a) * gain;
  for (let i = 0; i < samples.length; i++) {
    const j = s0 + i;
    if (j < 0 || j >= N) continue;
    L[j] += samples[i] * gl;
    R[j] += samples[i] * gr;
  }
}

const env = (i, n, att, rel) => {
  const t = i / SR;
  const T = n / SR;
  if (t < att) return t / att;
  if (t > T - rel) return Math.max(0, (T - t) / rel);
  return 1;
};

/* ------------------------------ instruments ---------------------------- */

/** Graphite on paper: band-limited noise with jittery stroke pressure. */
function pencil(dur, { bright = 3800, curve = false } = {}) {
  const n = Math.floor(dur * SR);
  const out = new Float32Array(n);
  const bp1 = new Biquad('bandpass', bright, 0.9);
  const bp2 = new Biquad('bandpass', bright * 1.9, 1.4);
  const body = new Biquad('lowpass', 520, 0.7);
  const jitterLP = new Biquad('lowpass', 22, 0.7);
  const hp = new Biquad('highpass', 180, 0.7);
  for (let i = 0; i < n; i++) {
    if (curve && i % 64 === 0) {
      // the pitch of the scratch wobbles as the hand turns through an arc
      const c = bright * (1 + 0.28 * Math.sin((i / n) * Math.PI * 2.2));
      bp1.set(c, 0.9);
      bp2.set(c * 1.9, 1.4);
    }
    const w = noise();
    const pressure = 0.5 + 0.5 * Math.abs(jitterLP.run(noise()) * 9);
    const grit = rand() < 0.0009 ? noise() * 2.5 : 0; // tooth of the paper catching
    const s = bp1.run(w) * 1.0 + bp2.run(w) * 0.45 + body.run(w) * 0.25 + grit * 0.3;
    out[i] = hp.run(s) * Math.min(1.6, pressure) * env(i, n, 0.025, 0.12);
  }
  return out;
}

/** Paper slide / page swoosh: noise through a sweeping band-pass. */
function swoosh(dur, { from = 500, to = 3200, q = 1.1 } = {}) {
  const n = Math.floor(dur * SR);
  const out = new Float32Array(n);
  const bp = new Biquad('bandpass', from, q);
  const lp = new Biquad('lowpass', 6000, 0.7);
  for (let i = 0; i < n; i++) {
    const p = i / n;
    if (i % 64 === 0) bp.set(from * Math.pow(to / from, p), q);
    const shape = Math.pow(Math.sin(Math.PI * p), 1.6);
    out[i] = lp.run(bp.run(noise())) * shape;
  }
  return out;
}

/** Soft paper/wood tap. */
function tap(pitch = 210) {
  const n = Math.floor(0.22 * SR);
  const out = new Float32Array(n);
  const lp = new Biquad('lowpass', 1800, 0.8);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const click = t < 0.012 ? lp.run(noise()) * (1 - t / 0.012) : lp.run(0);
    const tone = Math.sin(2 * Math.PI * pitch * t * (1 - t * 0.6)) * Math.exp(-t / 0.055);
    out[i] = click * 0.8 + tone * 0.9;
  }
  return out;
}

/** Tiny tick for labels landing. */
function tick() {
  const n = Math.floor(0.05 * SR);
  const out = new Float32Array(n);
  const bp = new Biquad('bandpass', 5200, 2);
  for (let i = 0; i < n; i++) out[i] = bp.run(noise()) * Math.exp(-(i / SR) / 0.008);
  return out;
}

/** Rounded pop for colour swatches. */
function pop(freq) {
  const n = Math.floor(0.35 * SR);
  const out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f = freq * (1 + 0.6 * Math.exp(-t / 0.012));
    ph += (2 * Math.PI * f) / SR;
    out[i] = (Math.sin(ph) + 0.25 * Math.sin(2 * ph)) * Math.exp(-t / 0.09) * Math.min(1, t / 0.003);
  }
  return out;
}

/** Warm bell chord + sub swell for the final lockup. */
function chime() {
  const n = Math.floor(4.2 * SR);
  const out = new Float32Array(n);
  const notes = [261.63, 392.0, 523.25, 659.25, 783.99]; // C major, open voicing
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let s = 0;
    notes.forEach((f, k) => {
      const d = 2.8 - k * 0.3;
      s += Math.sin(2 * Math.PI * f * t) * Math.exp(-t / d) * (k === 0 ? 0.7 : 0.45);
      s += Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t / 0.35) * 0.08; // bell shimmer
    });
    s += Math.sin(2 * Math.PI * 65.4 * t) * Math.exp(-t / 1.2) * 0.9 * Math.min(1, t / 0.04);
    out[i] = s * Math.min(1, t / 0.006) * 0.4;
  }
  return out;
}

/** Rising swell under the silhouette fill. */
function swell(dur) {
  const n = Math.floor(dur * SR);
  const out = new Float32Array(n);
  const bp = new Biquad('bandpass', 250, 0.9);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const p = i / n;
    if (i % 64 === 0) bp.set(250 * Math.pow(10, p), 0.9);
    ph += (2 * Math.PI * (110 + 110 * p)) / SR;
    const shape = Math.pow(p, 1.4) * (p > 0.92 ? (1 - p) / 0.08 : 1);
    out[i] = (bp.run(noise()) * 0.8 + Math.sin(ph) * 0.25) * shape;
  }
  return out;
}

/** Quiet ambient bed: slow-breathing A-minor drone + room tone. */
function bed() {
  const out = new Float32Array(N);
  const partials = [
    [110, 0.5], [164.81, 0.32], [220, 0.28], [261.63, 0.16], [329.63, 0.14],
  ];
  const room = new Biquad('lowpass', 900, 0.7);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    let s = 0;
    partials.forEach(([f, a], k) => {
      const lfo = 0.6 + 0.4 * Math.sin(2 * Math.PI * (0.07 + k * 0.03) * t + k);
      s += Math.sin(2 * Math.PI * f * t + 0.3 * Math.sin(2 * Math.PI * 0.2 * t)) * a * lfo;
    });
    s += room.run(noise()) * 0.6;
    // fade in, slight lift into the finale, fade out
    const fade = Math.min(1, t / 2.5) * Math.min(1, (DURATION - t) / 1.6);
    const lift = 1 + 0.35 * Math.max(0, Math.min(1, (t - 26) / 1));
    out[i] = s * fade * lift;
  }
  return out;
}

/* -------------------------------- score -------------------------------- */
// Timeline (frames): intro 0, s1 105, s2 255, s3 420, s4 555, s5 675, final 785

place(0, bed(), 0.075);

// Intro: title slides in on paper
place(fr(18), swoosh(0.9, { from: 700, to: 2600 }), 0.5, -0.2);
place(fr(36), swoosh(0.8, { from: 900, to: 3000 }), 0.4, 0.2);

// Step changes: a page sliding across the desk
for (const [f, pan] of [[100, 0.3], [250, -0.3], [550, -0.2], [670, 0.2]]) {
  place(fr(f), swoosh(0.75, { from: 600, to: 3400 }), 0.55, pan);
}

// Step 2: pencil traces each guide (mirrors drawAt(i, 16) in LogoConcept.tsx)
const strokes = [];
for (let i = 0; i < 9; i++) strokes.push({ i, curve: false }); // straight lines
strokes.push({ i: 9, curve: true }, { i: 10, curve: true }); // domes
for (let k = 0; k < 5; k++) strokes.push({ i: 11 + k * 0.8, curve: true }); // arcade
strokes.push({ i: 15, curve: true }); // portal
strokes.forEach(({ i, curve }, n) => {
  const start = 255 + 15 + (i * 70) / 16;
  const dur = fr(30) + 0.05;
  const bright = 3200 + rand() * 1600;
  const pan = Math.max(-0.7, Math.min(0.7, -0.5 + (i / 15) * 1.1 + (rand() - 0.5) * 0.2));
  place(fr(start), pencil(dur, { bright, curve }), 0.2 * (0.8 + rand() * 0.35), pan);
  if (n % 3 === 0) place(fr(start) + 0.01, tick(), 0.22, pan); // pencil touching down
});

// Labels land
[330, 336, 342, 348, 354].forEach((f, k) => place(fr(f), tick(), 0.45, -0.4 + k * 0.2));

// Step 3: guides stretch into the mark, one long slow slide + eraser texture
place(fr(430), swoosh(3.0, { from: 300, to: 1600, q: 0.8 }), 0.55, 0);
place(fr(450), pencil(2.2, { bright: 2400, curve: true }), 0.1, 0.25);

// Step 4: silhouette fills, arches rise, portal opens
place(fr(558), swell(1.75), 0.55, 0);
[0, 1, 2, 3, 4].forEach((k) => place(fr(600 + k * 7 + 1), tap(170 + k * 22), 0.65, -0.5 + k * 0.2));
place(fr(636), tap(140), 0.65, 0.45);
place(fr(642), swoosh(0.45, { from: 1500, to: 4500, q: 1.5 }), 0.3, 0.45);

// Step 5: colour swatches pop in (pentatonic, rising)
[523.25, 587.33, 659.25, 783.99, 880].forEach((f, k) => place(fr(697 + k * 7), pop(f), 0.4, -0.3 + k * 0.15));

// Final: page turn to ivory, then the lockup rings
place(fr(778), swoosh(1.1, { from: 400, to: 4000, q: 0.9 }), 0.65, 0);
place(fr(800), chime(), 0.55, 0);

/* -------------------------------- master ------------------------------- */
let peak = 0;
for (let i = 0; i < N; i++) {
  L[i] = Math.tanh(L[i] * 1.2);
  R[i] = Math.tanh(R[i] * 1.2);
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
const norm = 0.89 / peak; // ≈ -1 dBFS
const pcm = Buffer.alloc(N * 4);
for (let i = 0; i < N; i++) {
  const fadeOut = Math.min(1, (N - i) / (SR * 0.8));
  pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * norm * fadeOut)) * 32767), i * 4);
  pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * norm * fadeOut)) * 32767), i * 4 + 2);
}
const header = Buffer.alloc(44);
header.write('RIFF', 0);
header.writeUInt32LE(36 + pcm.length, 4);
header.write('WAVE', 8);
header.write('fmt ', 12);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20);
header.writeUInt16LE(2, 22);
header.writeUInt32LE(SR, 24);
header.writeUInt32LE(SR * 4, 28);
header.writeUInt16LE(4, 32);
header.writeUInt16LE(16, 34);
header.write('data', 36);
header.writeUInt32LE(pcm.length, 40);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, Buffer.concat([header, pcm]));

// Loudness map, for a quick sanity check without listening
const bars = [];
for (let s = 0; s < DURATION; s += 1) {
  let sum = 0;
  for (let i = s * SR; i < (s + 1) * SR; i++) sum += (L[i] * norm) ** 2;
  const db = 10 * Math.log10(sum / SR + 1e-12);
  bars.push(`${String(s).padStart(2)}s ${db.toFixed(1).padStart(6)} dB ${'█'.repeat(Math.max(0, Math.round((db + 50) / 2)))}`);
}
console.log(bars.join('\n'));
console.log(`Wrote ${path.relative(process.cwd(), OUT)} (peak normalised from ${peak.toFixed(2)})`);
