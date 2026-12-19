import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.resolve(__dirname, '..');
const rootDir = path.resolve(webDir, '..');
const publicDir = path.join(webDir, 'public');

fs.mkdirSync(path.join(publicDir, 'logo'), { recursive: true });
fs.mkdirSync(path.join(publicDir, 'renders'), { recursive: true });
fs.mkdirSync(path.join(publicDir, 'qr'), { recursive: true });
fs.mkdirSync(path.join(publicDir, 'flyers'), { recursive: true });
fs.mkdirSync(path.join(publicDir, 'media'), { recursive: true });

// 1. Copy campaign-data.json into src/data/campaign-data.json & public/campaign-data.json
const rawJson = fs.readFileSync(path.join(rootDir, 'campaign-data.json'), 'utf8');
const parsed = JSON.parse(rawJson);
if (parsed.campaignTarget !== 500000000) {
  throw new Error(`Expected campaignTarget 500000000, got ${parsed.campaignTarget}`);
}
fs.mkdirSync(path.join(webDir, 'src', 'data'), { recursive: true });
fs.writeFileSync(path.join(webDir, 'src', 'data', 'campaign-data.json'), rawJson);
fs.writeFileSync(path.join(publicDir, 'campaign-data.json'), rawJson);

// 2. Copy logo SVGs
for (const file of fs.readdirSync(path.join(rootDir, 'assets', 'logo'))) {
  if (file.endsWith('.svg')) {
    fs.copyFileSync(
      path.join(rootDir, 'assets', 'logo', file),
      path.join(publicDir, 'logo', file)
    );
  }
}

// 3. Copy WebP renders
for (const file of fs.readdirSync(path.join(rootDir, 'assets', 'renders'))) {
  if (file.endsWith('.webp')) {
    fs.copyFileSync(
      path.join(rootDir, 'assets', 'renders', file),
      path.join(publicDir, 'renders', file)
    );
  }
}

// 4. Copy QR codes if present
const qrDir = path.join(rootDir, 'assets', 'qr');
if (fs.existsSync(qrDir)) {
  for (const file of fs.readdirSync(qrDir)) {
    fs.copyFileSync(path.join(qrDir, file), path.join(publicDir, 'qr', file));
  }
}

// 5. Copy downloadable flyers if built
const flyerOutDir = path.join(rootDir, 'flyers', 'output');
if (fs.existsSync(flyerOutDir)) {
  for (const file of [
    'flyer-a4-main-appeal.pdf',
    'flyer-donation-status.png',
    'flyer-donation-status-b-midnight.png',
    'flyer-donation-status-c-editorial.png',
    'flyer-weekly-shortfall-update.png',
    'flyer-social-square.png',
  ]) {
    const src = path.join(flyerOutDir, file);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(publicDir, 'flyers', file));
    }
  }
}

// 6. Copy rendered Virtual Tour video (16:9) if built
const videoSrc = path.join(rootDir, 'video', 'output', 'egba-odeda-virtual-tour-16x9.mp4');
if (fs.existsSync(videoSrc)) {
  fs.copyFileSync(videoSrc, path.join(publicDir, 'media', 'virtual-tour.mp4'));
}

console.log('Synced campaign-data.json, logos, renders, QR, flyers, and virtual tour video into website/public/');
