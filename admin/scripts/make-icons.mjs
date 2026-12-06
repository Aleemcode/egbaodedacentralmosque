/**
 * Renders the PWA icons from the brand's inverse logo mark using headless Chrome
 * (no image libraries needed). Re-run after a logo change: npm run icons
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const out = path.resolve(here, '..', 'public', 'icons');
const mark = fs.readFileSync(path.join(root, 'assets', 'logo', 'logo-mark-inverse.svg'), 'utf8');
const chrome =
  process.env.CHROME_PATH ||
  ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) =>
    fs.existsSync(p)
  );
if (!chrome) throw new Error('Set CHROME_PATH to a Chrome/Chromium binary.');

fs.mkdirSync(out, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'eocm-icons-'));

// [file, size, mark width as a share of the canvas]; maskable icons keep the mark inside the 80% safe zone.
const jobs = [
  ['icon-192.png', 192, 0.62],
  ['icon-512.png', 512, 0.62],
  ['icon-maskable-512.png', 512, 0.5],
  ['apple-touch-icon.png', 180, 0.6],
];

for (const [file, size, share] of jobs) {
  const html = `<!doctype html><html><body style="margin:0;width:${size}px;height:${size}px;background:#0F1D2B;display:grid;place-items:center">
    <div style="width:${Math.round(size * share)}px;transform:translateY(-3%)">${mark.replace('<svg ', '<svg style="width:100%;height:auto;display:block" ')}</div>
  </body></html>`;
  const page = path.join(tmp, `${file}.html`);
  fs.writeFileSync(page, html);
  execFileSync(chrome, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    `--window-size=${size},${size}`,
    `--screenshot=${path.join(out, file)}`,
    `file://${page}`,
  ], { stdio: 'ignore' });
  console.log('wrote', path.join('public', 'icons', file));
}
fs.rmSync(tmp, { recursive: true, force: true });
