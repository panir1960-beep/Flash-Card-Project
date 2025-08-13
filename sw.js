const CACHE_NAME = 'pj-cards-v1';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './words.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
  ));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(cached => {
    return cached || fetch(e.request).then(resp => {
      return resp;
    });
  }));
});
