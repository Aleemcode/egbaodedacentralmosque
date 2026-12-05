import { continueRender, delayRender, staticFile } from 'remotion';

let loaded = false;

export function ensureOutfitFontsLoaded() {
  if (loaded) return;
  const handle = delayRender('Loading local Outfit fonts');

  const weights: Array<{ weight: string; file: string }> = [
    { weight: '400', file: 'fonts/outfit-latin-400-normal.woff2' },
    { weight: '600', file: 'fonts/outfit-latin-600-normal.woff2' },
    { weight: '700', file: 'fonts/outfit-latin-700-normal.woff2' },
    { weight: '800', file: 'fonts/outfit-latin-800-normal.woff2' },
  ];

  Promise.all(
    weights.map(async ({ weight, file }) => {
      const face = new FontFace('Outfit', `url(${staticFile(file)})`, {
        weight,
        style: 'normal',
      });
      await face.load();
      document.fonts.add(face);
    })
  )
    .then(() => {
      loaded = true;
      continueRender(handle);
    })
    .catch((err) => {
      console.error('Failed loading Outfit font:', err);
      continueRender(handle);
    });
}
