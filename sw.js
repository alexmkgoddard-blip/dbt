const CACHE = 'dbt-skill-finder-v2.1.0';
const base = new URL('./', self.location.href);
const home = base.href;
// Every flashcard image, so all cards work offline. Installation finishes only when all files are saved.
const cardIds = [6804, 6805, 6806, 6807, 6808, 6809, 6810, 6811, 6812, 6813, 6814, 6815, 6816, 6817, 6818, 6819, 6820, 6821, 6822, 6823, 6824, 6825, 6826, 6827, 6828, 6829, 6830, 6831, 6832, 6834, 6835, 6836, 6837, 6838, 6839, 6840, 6841, 6842, 6843, 6844, 6845, 6846, 6847, 6848, 6849, 6850, 6851, 6852, 6853, 6854, 6855, 6856];
const urls = [home, ...['manifest.webmanifest', 'icon-192.png', 'icon-512.png', ...cardIds.map(id => 'cards/' + id + '.webp')].map(p => new URL(p, base).href)];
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
