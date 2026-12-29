const CACHE = 'dbt-skill-finder-v2.0.2';
const base = new URL('./', self.location.href);
const home = base.href;
const urls = [home, ...['manifest.webmanifest', 'icon-192.png', 'icon-512.png'].map(p => new URL(p, base).href)];
// Safari rejects redirected responses for some navigations. Cache and return
// a fresh response with the final body, without the fetch redirect history.
async function cleanResponse(response) {
  if (!response.ok || response.type === 'opaque' || response.type === 'opaqueredirect') throw new Error('App file unavailable');
  const headers = new Headers(response.headers);
  headers.delete('content-encoding');
  headers.delete('content-length');
  return new Response(await response.arrayBuffer(), { status: response.status, statusText: response.statusText, headers });
}
async function download(url) {
  return cleanResponse(await fetch(new Request(url, { credentials: 'omit', cache: 'reload', redirect: 'follow', referrerPolicy: 'no-referrer' })));
}
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await Promise.all(urls.map(async url => cache.put(url, await download(url))));
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith('dbt-skill-finder-') && key !== CACHE) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== base.origin) return;
  const isHome = req.mode === 'navigate' && [base.pathname, base.pathname.slice(0, -1), base.pathname + 'index.html'].includes(url.pathname);
  const key = isHome ? home : url.href;
  if (!isHome && !urls.includes(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(key);
    if (cached) return cleanResponse(cached);
    const response = await download(key);
    await cache.put(key, response.clone());
    return response;
  })());
});
