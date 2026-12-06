// CrisisCare 2D service worker.
// main bumps VERSION on every release so that clients pick up the new precache.
const VERSION = 'v2.2.0'; // keep in step with VERSION in index.html
const CACHE = 'cc2d-' + VERSION;

const PRECACHE_PATHS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './js/config.js',
  './js/art.js',
  './js/cases-flood.js',
  './js/stories.js',
  './js/cpr.js',
  './js/sos.js',
  './js/telemetry.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-180.png',
];

const TAILWIND_CDN = 'https://cdn.tailwindcss.com/3.4.17';
const SWR_HOSTS = ['cdn.tailwindcss.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const NETWORK_TIMEOUT_MS = 3000;

function abs(path) {
  return new URL(path, self.registration.scope).href;
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (err) => { clearTimeout(timer); reject(err); }
    );
  });
}

function isCacheable(res) {
  return res && (res.ok || res.type === 'opaque');
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Add each URL separately so one missing file never fails the whole install.
    await Promise.allSettled(PRECACHE_PATHS.map((p) => cache.add(abs(p))));
    // Third-party script: no-cors gives an opaque response, cached as-is.
    await Promise.allSettled([
      fetch(TAILWIND_CDN, { mode: 'no-cors' }).then((res) => cache.put(TAILWIND_CDN, res)),
    ]);
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter((k) => k.startsWith('cc2d-') && k !== CACHE).map((k) => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await withTimeout(fetch(req), NETWORK_TIMEOUT_MS);
    if (isCacheable(res)) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(req);
    if (hit) return hit;
    if (req.mode === 'navigate') {
      const index = await cache.match(abs('./index.html'));
      if (index) return index;
    }
    return Response.error();
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (isCacheable(res)) cache.put(req, res.clone());
  return res;
}

async function staleWhileRevalidate(event, req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  const revalidate = fetch(req)
    .then((res) => {
      if (isCacheable(res)) cache.put(req, res.clone());
      return res;
    })
    .catch(() => null);
  event.waitUntil(revalidate);
  if (hit) return hit;
  const res = await revalidate;
  return res || Response.error();
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = req.url;
  if (url.includes('script.google.com') || url.includes('/booth/')) return;

  const u = new URL(url);

  if (u.origin === self.location.origin) {
    const isHtmlOrJs =
      req.mode === 'navigate' ||
      req.destination === 'script' ||
      u.pathname.endsWith('.html') ||
      u.pathname.endsWith('.js') ||
      u.pathname.endsWith('/');
    if (isHtmlOrJs) {
      event.respondWith(networkFirst(req));
      return;
    }
    const isIconOrManifest =
      u.pathname.includes('/icons/') || u.pathname.endsWith('.webmanifest');
    if (isIconOrManifest) {
      event.respondWith(cacheFirst(req));
    }
    return;
  }

  if (SWR_HOSTS.includes(u.hostname)) {
    event.respondWith(staleWhileRevalidate(event, req));
  }
});

// Kill switch: a page can post 'cc2d-unregister' to remove the worker and its caches.
self.addEventListener('message', (event) => {
  if (event.data !== 'cc2d-unregister') return;
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('cc2d-')).map((k) => caches.delete(k)));
    await self.registration.unregister();
  })());
});
