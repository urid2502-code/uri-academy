/* Generated into dist/sw.js by vite.config.ts, which replaces __FILES__ with [path, content hash] pairs.
   The whole academy, including the Python and SQL runtimes, is stored on install, so it works in airplane mode. */
const FILES = __FILES__;
const CACHE = 'uri-academy';
const base = new URL('./', self.location.href);
const keyOf = ([path, hash]) => new URL(`${path}?rev=${hash}`, base).href;
const byUrl = new Map(FILES.map((file) => [new URL(file[0], base).href, keyOf(file)]));

async function broadcast(message) {
  for (const client of await self.clients.matchAll({ includeUncontrolled: true })) client.postMessage(message);
}

async function install() {
  const cache = await caches.open(CACHE);
  const stored = new Set((await cache.keys()).map((request) => request.url));
  let done = 0;
  const queue = [...FILES];
  // A few parallel downloads; files whose content did not change are kept from the previous version.
  const next = async () => {
    for (let file = queue.shift(); file; file = queue.shift()) {
      const key = keyOf(file);
      if (!stored.has(key)) {
        const response = await fetch(new URL(file[0], base), { cache: 'no-cache' });
        if (!response.ok) throw new Error(`${file[0]}: ${response.status}`);
        await cache.put(key, response);
      }
      done++;
      await broadcast({ type: 'offline-progress', done, total: FILES.length });
    }
  };
  await Promise.all([next(), next(), next(), next()]);
}

self.addEventListener('install', (event) => event.waitUntil(install()));

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const wanted = new Set(byUrl.values());
      for (const request of await cache.keys()) if (!wanted.has(request.url)) await cache.delete(request);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'activate-update') self.skipWaiting();
  if (event.data?.type === 'verify') {
    event.waitUntil(
      (async () => {
        // Restores evicted files when there is a network; the count below reports the truth either way.
        await install().catch(() => {});
        const cache = await caches.open(CACHE);
        const stored = new Set((await cache.keys()).map((request) => request.url));
        event.ports[0].postMessage({ done: [...byUrl.values()].filter((key) => stored.has(key)).length, total: FILES.length });
      })(),
    );
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== base.origin) return;
  url.search = '';
  url.hash = '';
  const key = byUrl.get(request.mode === 'navigate' && url.href.startsWith(base.href) ? new URL('index.html', base).href : url.href);
  if (!key) {
    // The model engine is stored by the page itself, only when the learner asks for it.
    if (url.href.startsWith(`${base.href}llm/`)) event.respondWith(caches.match(url.href, { cacheName: 'uri-academy-model' }).then((stored) => stored ?? fetch(request)));
    return;
  }
  event.respondWith(caches.open(CACHE).then(async (cache) => (await cache.match(key)) ?? fetch(request)));
});
