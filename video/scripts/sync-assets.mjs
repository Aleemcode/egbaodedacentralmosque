import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const videoDir = path.resolve(__dirname, '..');
const rootDir = path.resolve(videoDir, '..');
const publicDir = path.join(videoDir, 'public');

fs.mkdirSync(path.join(publicDir, 'renders'), { recursive: true });
fs.mkdirSync(path.join(publicDir, 'logo'), { recursive: true });
fs.mkdirSync(path.join(publicDir, 'qr'), { recursive: true });
fs.mkdirSync(path.join(publicDir, 'fonts'), { recursive: true });
fs.mkdirSync(path.join(videoDir, 'src', 'data'), { recursive: true });
fs.mkdirSync(path.join(videoDir, 'output'), { recursive: true });

// 1. Sync campaign-data.json
const rawJson = fs.readFileSync(path.join(rootDir, 'campaign-data.json'), 'utf8');
const parsed = JSON.parse(rawJson);
if (parsed.campaignTarget !== 500000000) {
  throw new Error(`Expected campaignTarget 500000000, got ${parsed.campaignTarget}`);
}
fs.writeFileSync(path.join(videoDir, 'src', 'data', 'campaign-data.json'), rawJson);

// 2. Sync renders (.webp)
for (const file of fs.readdirSync(path.join(rootDir, 'assets', 'renders'))) {
  if (file.endsWith('.webp')) {
    fs.copyFileSync(
      path.join(rootDir, 'assets', 'renders', file),
      path.join(publicDir, 'renders', file)
    );
  }
}

// 3. Sync inverse SVGs & QR
for (const file of ['logo-horizontal-inverse.svg', 'logo-vertical-inverse.svg', 'logo-mark-inverse.svg', 'logo-horizontal-primary.svg', 'logo-mark-primary.svg']) {
  fs.copyFileSync(
    path.join(rootDir, 'assets', 'logo', file),
    path.join(publicDir, 'logo', file)
  );
}
fs.copyFileSync(
  path.join(rootDir, 'assets', 'qr', 'donate-qr.svg'),
  path.join(publicDir, 'qr', 'donate-qr.svg')
);

// 4. Sync Outfit latin woff2 fonts
for (const weight of ['400', '600', '700', '800']) {
  const fname = `outfit-latin-${weight}-normal.woff2`;
  fs.copyFileSync(
    path.join(rootDir, 'assets', 'fonts', fname),
    path.join(publicDir, 'fonts', fname)
  );
}

console.log('Synced Remotion video assets successfully.');

// 5. Outfit Light for the logo-concept film
const fontSrc = [
  ['website/node_modules/@fontsource/outfit/files/outfit-latin-300-normal.woff2', 'outfit-latin-300-normal.woff2'],
];
for (const [rel, name] of fontSrc) {
  const src = path.join(rootDir, rel);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(publicDir, 'fonts', name));
  else console.warn(`Missing ${rel} — run npm install in website/ first`);
}
