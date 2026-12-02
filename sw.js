const CACHE = 'dusk-mobile-f38c760d5224274c';
const files = ["./app.js", "./assets/amber-thumb.webp", "./assets/amber.webp", "./assets/dusk.svg", "./assets/fonts/bitter-OFL.txt", "./assets/fonts/bitter.ttf", "./assets/fonts/comfortaa-OFL.txt", "./assets/fonts/comfortaa.ttf", "./assets/fonts/inter-OFL.txt", "./assets/fonts/inter.ttf", "./assets/fonts/jetbrainsmono-OFL.txt", "./assets/fonts/jetbrainsmono.ttf", "./assets/fonts/lora-OFL.txt", "./assets/fonts/lora.ttf", "./assets/fonts/manrope-OFL.txt", "./assets/fonts/manrope.ttf", "./assets/fonts/montserrat-OFL.txt", "./assets/fonts/montserrat.ttf", "./assets/fonts/nunito-OFL.txt", "./assets/fonts/nunito.ttf", "./assets/fonts/oswald-OFL.txt", "./assets/fonts/oswald.ttf", "./assets/fonts/playfairdisplay-OFL.txt", "./assets/fonts/playfairdisplay.ttf", "./assets/fonts/rubik-OFL.txt", "./assets/fonts/rubik.ttf", "./assets/fonts/sourcesans3-OFL.txt", "./assets/fonts/sourcesans3.ttf", "./assets/graphite-thumb.webp", "./assets/graphite.webp", "./assets/icon-128.png", "./assets/icon-16.png", "./assets/icon-32.png", "./assets/icon-48.png", "./assets/icon-96.png", "./assets/iris-thumb.webp", "./assets/iris.webp", "./assets/licenses/octicons-MIT.txt", "./assets/licenses/simple-icons-CC0.txt", "./assets/lunar-thumb.webp", "./assets/lunar.webp", "./assets/macos/mac-10-0-10-1-6k-thumb.webp", "./assets/macos/mac-10-0-10-1-6k.webp", "./assets/macos/mac-10-10-6k-thumb.webp", "./assets/macos/mac-10-10-6k.webp", "./assets/macos/mac-10-11-6k-thumb.webp", "./assets/macos/mac-10-11-6k.webp", "./assets/macos/mac-10-12-6k-thumb.webp", "./assets/macos/mac-10-12-6k.webp", "./assets/macos/mac-10-13-6k-thumb.webp", "./assets/macos/mac-10-13-6k.webp", "./assets/macos/mac-10-14-day-6k-thumb.webp", "./assets/macos/mac-10-14-day-6k.webp", "./assets/macos/mac-10-14-night-6k-thumb.webp", "./assets/macos/mac-10-14-night-6k.webp", "./assets/macos/mac-10-15-day-6k-thumb.webp", "./assets/macos/mac-10-15-day-6k.webp", "./assets/macos/mac-10-15-night-6k-thumb.webp", "./assets/macos/mac-10-15-night-6k.webp", "./assets/macos/mac-10-2-6k-thumb.webp", "./assets/macos/mac-10-2-6k.webp", "./assets/macos/mac-10-3-6k-thumb.webp", "./assets/macos/mac-10-3-6k.webp", "./assets/macos/mac-10-4-6k-thumb.webp", "./assets/macos/mac-10-4-6k.webp", "./assets/macos/mac-10-5-6k-thumb.webp", "./assets/macos/mac-10-5-6k.webp", "./assets/macos/mac-10-5-server-6k-thumb.webp", "./assets/macos/mac-10-5-server-6k.webp", "./assets/macos/mac-10-6-6k-thumb.webp", "./assets/macos/mac-10-6-6k.webp", "./assets/macos/mac-10-6-server-6k-thumb.webp", "./assets/macos/mac-10-6-server-6k.webp", "./assets/macos/mac-10-7-6k-thumb.webp", "./assets/macos/mac-10-7-6k.webp", "./assets/macos/mac-10-8-6k-thumb.webp", "./assets/macos/mac-10-8-6k.webp", "./assets/macos/mac-10-9-6k-thumb.webp", "./assets/macos/mac-10-9-6k.webp", "./assets/macos/mac-11-big-sur-color-day-6k-thumb.webp", "./assets/macos/mac-11-big-sur-color-day-6k.webp", "./assets/macos/mac-11-big-sur-color-night-6k-thumb.webp", "./assets/macos/mac-11-big-sur-color-night-6k.webp", "./assets/macos/mac-11-big-sur-day-6k-thumb.webp", "./assets/macos/mac-11-big-sur-day-6k.webp", "./assets/macos/mac-11-big-sur-night-6k-thumb.webp", "./assets/macos/mac-11-big-sur-night-6k.webp", "./assets/macos/mac-12-monterey-dark-thumb.webp", "./assets/macos/mac-12-monterey-dark.webp", "./assets/macos/mac-12-monterey-light-thumb.webp", "./assets/macos/mac-12-monterey-light.webp", "./assets/macos/mac-13-ventura-dark-thumb.webp", "./assets/macos/mac-13-ventura-dark.webp", "./assets/macos/mac-13-ventura-light-thumb.webp", "./assets/macos/mac-13-ventura-light.webp", "./assets/macos/mac-14-sonoma-dark-thumb.webp", "./assets/macos/mac-14-sonoma-dark.webp", "./assets/macos/mac-14-sonoma-horizon-thumb.webp", "./assets/macos/mac-14-sonoma-horizon.webp", "./assets/macos/mac-14-sonoma-light-thumb.webp", "./assets/macos/mac-14-sonoma-light.webp", "./assets/macos/mac-15-sequoia-dark-6k-thumb.webp", "./assets/macos/mac-15-sequoia-dark-6k.webp", "./assets/macos/mac-15-sequoia-light-6k-thumb.webp", "./assets/macos/mac-15-sequoia-light-6k.webp", "./assets/macos/mac-15-sequoia-sunrise-thumb.webp", "./assets/macos/mac-15-sequoia-sunrise.webp", "./assets/macos/mac-26-tahoe-beach-dawn-thumb.webp", "./assets/macos/mac-26-tahoe-beach-dawn.webp", "./assets/macos/mac-26-tahoe-beach-day-thumb.webp", "./assets/macos/mac-26-tahoe-beach-day.webp", "./assets/macos/mac-26-tahoe-beach-dusk-thumb.webp", "./assets/macos/mac-26-tahoe-beach-dusk.webp", "./assets/macos/mac-26-tahoe-beach-night-thumb.webp", "./assets/macos/mac-26-tahoe-beach-night.webp", "./assets/macos/mac-26-tahoe-dark-6k-thumb.webp", "./assets/macos/mac-26-tahoe-dark-6k.webp", "./assets/macos/mac-26-tahoe-light-6k-thumb.webp", "./assets/macos/mac-26-tahoe-light-6k.webp", "./assets/macos/mac-27-golden-gate-bridge-thumb.webp", "./assets/macos/mac-27-golden-gate-bridge.webp", "./assets/macos/mac-27-golden-gate-dark-thumb.webp", "./assets/macos/mac-27-golden-gate-dark.webp", "./assets/macos/mac-27-golden-gate-thumb.webp", "./assets/macos/mac-27-golden-gate.webp", "./assets/moss-thumb.webp", "./assets/moss.webp", "./assets/NOTICE.md", "./assets/sand-thumb.webp", "./assets/sand.webp", "./assets/sites/chatgpt.png", "./assets/sites/github.png", "./assets/sites/soundcloud.png", "./assets/sites/youtube.png", "./boot.js", "./fonts.css", "./fonts.js", "./icon-180.png", "./icon-192.png", "./icon-512.png", "./index.html", "./site.webmanifest", "./styles.css", "./wallpapers.js"];
const isFullWallpaper = url => url.includes('/assets/macos/') && !url.includes('-thumb.');
const shell = files.filter(url => !isFullWallpaper(url));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    await (await caches.open(CACHE)).addAll(shell.map(url => new Request(new URL(url, self.registration.scope), { cache: 'reload' })));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(key => key.startsWith('dusk-mobile-') && key !== CACHE);
    const cache = await caches.open(CACHE);
    for (const key of old) {
      const previous = await caches.open(key);
      for (const request of await previous.keys()) {
        if (isFullWallpaper(request.url) && !await cache.match(request)) await cache.put(request, await previous.match(request));
      }
      await caches.delete(key);
    }
    await self.clients.claim();
    if (old.length) {
      for (const client of await self.clients.matchAll({ type: 'window' })) {
        // Navigation waits for activation; awaiting it here would deadlock Safari.
        if (client.url.startsWith(self.registration.scope)) client.navigate(client.url).catch(() => {});
      }
    }
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const url = new URL(event.request.url);
    const key = event.request.mode === 'navigate' ? './index.html' : url.origin + url.pathname;
    const cached = await cache.match(key);
    if (cached) return cached;
    const response = await fetch(event.request);
    if (response.ok && isFullWallpaper(url.pathname)) await cache.put(key, response.clone());
    return response;
  })());
});

self.addEventListener('message', event => {
  const port = event.ports[0];
  if (!port || !['CACHE_STATUS', 'CACHE_WALLPAPERS'].includes(event.data?.type)) return;
  const wallpapers = files.filter(isFullWallpaper);
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const count = async () => (await Promise.all(wallpapers.map(url => cache.match(url)))).filter(Boolean).length;
    if (event.data.type === 'CACHE_STATUS') { port.postMessage({ done: true, count: await count(), total: wallpapers.length }); return; }
    let completed = 0, failed = 0;
    const queue = wallpapers.slice();
    await Promise.all(Array.from({ length: 3 }, async () => {
      while (queue.length) {
        const url = queue.shift();
        try { if (!await cache.match(url)) await cache.add(new Request(new URL(url, self.registration.scope), { cache: 'reload' })); }
        catch { failed++; }
        port.postMessage({ count: ++completed, total: wallpapers.length, done: false });
      }
    }));
    port.postMessage({ done: true, count: await count(), total: wallpapers.length, failed });
  })().catch(() => port.postMessage({ done: true, error: true })));
});
