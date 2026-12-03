const CACHE = 'dusk-mobile-__HASH__';
const files = __FILES__;
const photoCatalog = __WALLPAPERS__;
const absolute = url => new URL(url,self.registration.scope).href;
const allowedPhotos = new Set(photoCatalog.flatMap(item=>[item.image,item.portrait,item.fallback].filter(Boolean)).map(absolute));
const isFullWallpaper = url => allowedPhotos.has(absolute(url));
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
        if (allowedPhotos.has(request.url) && !await cache.match(request)) await cache.put(request, await previous.match(request));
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
    try {
      const response = await fetch(event.request);
      if (!response.ok && isFullWallpaper(url.pathname)) throw Error('Wallpaper unavailable');
      if (response.ok && isFullWallpaper(url.pathname)) await cache.put(key, response.clone());
      return response;
    } catch (error) {
      const item=photoCatalog.find(item=>absolute(item.image)===key || (item.portrait && absolute(item.portrait)===key));
      if (item) {
        for (const fallback of [item.image,item.portrait,item.fallback].filter(Boolean)) {
          const saved=await cache.match(absolute(fallback));if(saved)return saved;
        }
      }
      throw error;
    }
  })());
});

self.addEventListener('message', event => {
  const port = event.ports[0];
  if (!port || !['CACHE_STATUS', 'CACHE_WALLPAPERS'].includes(event.data?.type)) return;
  const portrait=event.data.variant==='portrait';
  const wallpapers = photoCatalog.map(item=>portrait && item.portrait ? item.portrait : item.image);
  const bytes = photoCatalog.reduce((sum,item)=>sum+(portrait && item.portrait ? item.portraitBytes : item.bytes),0);
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const count = async () => (await Promise.all(wallpapers.map(url => cache.match(url)))).filter(Boolean).length;
    if (event.data.type === 'CACHE_STATUS') { port.postMessage({ done: true, count: await count(), total: wallpapers.length, bytes }); return; }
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
