const CACHE = 'dusk-mobile-8aa6ffbbd7359fe9';
const files = ["./app.js", "./assets/amber-thumb.webp", "./assets/amber.webp", "./assets/dusk.svg", "./assets/graphite-thumb.webp", "./assets/graphite.webp", "./assets/icon-128.png", "./assets/icon-16.png", "./assets/icon-32.png", "./assets/icon-48.png", "./assets/icon-96.png", "./assets/iris-thumb.webp", "./assets/iris.webp", "./assets/lunar-thumb.webp", "./assets/lunar.webp", "./assets/moss-thumb.webp", "./assets/moss.webp", "./assets/sand-thumb.webp", "./assets/sand.webp", "./boot.js", "./icon-180.png", "./icon-192.png", "./icon-512.png", "./index.html", "./site.webmanifest", "./styles.css", "./wallpapers.js"];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(files)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('dusk-mobile-') && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = event.request.mode === 'navigate' ? './index.html' : event.request;
    return (await cache.match(key)) || fetch(event.request);
  })());
});
