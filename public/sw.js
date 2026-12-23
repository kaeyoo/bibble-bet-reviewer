const CACHE_NAME = 'studybibble-v5.1.0';

const PRECACHE_URLS = [
  '/',
  '/manifest.webmanifest',
  '/bg/meadow.svg',
  '/bg/meadow-night.svg',
  '/icons/apple-touch-icon.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/sprites/bibble_welcome_flask.png',
  '/sprites/bibble_side_eye.png',
  '/sprites/bibble_opera_panic.png',
  '/sprites/bibble_celebrate_berries.png',
  '/sprites/bibble_thinking_goggles.png',
  '/sprites/bibble_sleepy_break.png',
  '/sprites/bibble_ojt_hardhat.webp',
  '/sprites/bibble_process_control.webp',
  '/sprites/bibble_capstone_grad.webp',
  '/sprites/bibble_scholar_dict.webp',
  '/sprites/bibble_tour_guide.webp',
  '/sprites/bibble_balloon_float.webp',
  '/sprites/bibble_spark_startled.webp',
  '/sprites/bibble_magnifier_detective.webp',
  '/sprites/bibble_metal_ingot.webp',
  '/sprites/bibble_crystal_gaze.webp',
  '/sprites/bibble_leaf_breath.webp',
  '/sprites/bibble_chalk_bones.webp',
  '/sprites/bibble_stardust_sparkle.webp',
  '/sprites/bibble_glow_vial.webp',
  '/sprites/bibble_atom_hug.webp',
  '/sprites/bibble_lab_coat.webp',
  '/sprites/bibble_burette_titration.webp',
  '/sprites/bibble_safety_stop.webp',
  '/sprites/bibble_lab_success.webp',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Never intercept cross-origin requests (Firebase Auth, Firestore, external links) or API calls
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // Cache-first for static Bibble sprites & icons
  if (url.pathname.startsWith('/sprites/') || url.pathname.startsWith('/icons/')) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req)
          .then((res) => {
            if (res && res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(req, copy));
            }
            return res;
          })
          .catch(() => new Response('', { status: 503, statusText: 'Offline' }));
      })
    );
    return;
  }

  // Network-first with offline cache fallback; only fall back to '/' for document navigations
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((cached) => {
          if (cached) return cached;
          if (req.mode === 'navigate') return caches.match('/');
          return new Response('', { status: 503, statusText: 'Offline' });
        })
      )
  );
});
