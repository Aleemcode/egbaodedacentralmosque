/*
 * Service worker for the /manage admin PWA.
 * - App shell (HTML, hashed JS/CSS, icons, fonts): cached so the admin opens instantly and offline.
 * - API calls are never cached: money figures and personal details must always be live,
 *   and must not linger on a shared device.
 */
const VERSION = 'eocm-manage-v1';
const SHELL = ['/manage/', '/manage/manifest.webmanifest', '/manage/icons/icon-192.png', '/manage/icons/favicon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return; // always network

  // Navigations: network first so a deploy shows up straight away, cached shell when offline.
  if (req.mode === 'navigate' && url.pathname.startsWith('/manage')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put('/manage/', copy));
          return res;
        })
        .catch(() => caches.match('/manage/'))
    );
    return;
  }

  // Hashed build assets and icons: cache first, they never change under the same name.
  if (url.pathname.startsWith('/manage/assets/') || url.pathname.startsWith('/manage/icons/') || url.pathname.startsWith('/renders/')) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(VERSION).then((c) => c.put(req, copy));
            }
            return res;
          })
      )
    );
  }
});

self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting();
});
