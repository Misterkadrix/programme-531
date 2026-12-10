// Service worker : l'app marche hors ligne.
// Fichiers de l'app : réponse immédiate depuis le cache, mise à jour en arrière-plan.
// Changer CACHE à chaque version publiée pour que les téléphones récupèrent tout d'un coup.
// Les appels extérieurs (Supabase, CDN) ne passent pas par ici.
const CACHE = 'programme531-v3.1.0';
const ASSETS = [
  './',
  './index.html',
  './app.js',
  './app.css',
  './config.js',
  './supabase.js',
  './manifest.webmanifest',
  './icon.svg',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './vendor/react.production.min.js',
  './vendor/react-dom.production.min.js',
  './design/bundle.js',
  './design/bundle.css',
  './design/tokens.css',
  './fonts/fonts.css',
  './fonts/Barlow-400.woff2',
  './fonts/Barlow-500.woff2',
  './fonts/Barlow-600.woff2',
  './fonts/Barlow-700.woff2',
  './fonts/BarlowCondensed-500.woff2',
  './fonts/BarlowCondensed-600.woff2',
  './fonts/BarlowCondensed-700.woff2',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS.map(a => new Request(a, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('programme531') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // Page : le réseau d'abord (pour avoir la dernière version), le cache hors ligne.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./', copy)).catch(() => {}); return res; })
        .catch(() => caches.match('./', { ignoreSearch: true }))
    );
    return;
  }

  // Autres fichiers : le cache tout de suite, puis mise à jour en arrière-plan.
  event.respondWith(
    caches.open(CACHE).then(cache =>
      cache.match(req).then(hit => {
        const net = fetch(req).then(res => {
          if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
          return res;
        }).catch(() => hit);
        if (hit) { event.waitUntil(net.catch(() => {})); return hit; }
        return net;
      })
    )
  );
});
