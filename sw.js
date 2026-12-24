// 인터넷이 없어도 열리게 하고, 새 판이 나오면 조용히 바꿉니다.
const VERSION = '2212a6dc76';
const FILES = {"css/app.css":"2cb8dce54a5d2331","fonts/bonmun.woff2":"a39f38c4c7770c49","fonts/jemok.woff2":"0c0746f9398353d7","icons/church-192.png":"43da5d39ecafb6a3","icons/church-512.png":"560a71aa5642959d","icons/church-apple-180.png":"0231085966c6d7e4","icons/church-maskable-192.png":"24a1242ed5131b5b","icons/church-maskable-512.png":"7dc6c8f91b4f6a08","icons/church.svg":"adf8919127c3cc10","img/logo-paper.png":"84805eb5f5416b6f","index.html":"edcba05de6f3a8f1","js/app.js":"78ea1c744e9671e6","js/art.js":"4fced2ce903568bb","js/config.js":"3c589d9678d225f6","js/early.js":"a0b77db43da6cdb6","js/family.js":"564e5f2c948b93b7","js/nanum.js":"4888803ef96f05e8","js/plan.js":"ce5c9b70c39ca84b","js/store.js":"b750824f36d13529","manifest.webmanifest":"aa1439561c8abe6a"};
const CACHE = 'malsseum-' + VERSION;
const here = p => new URL(p, self.registration.scope).href;
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 16);

async function take(cache, path, hash) {
  const res = await fetch(here(path) + '?v=' + hash, { cache: 'reload' });
  if (!res.ok || res.redirected) throw new Error('못 받음 ' + path);
  const body = await res.clone().arrayBuffer();
  // 올리는 도중이라 옛 파일과 섞였으면 새 판을 쓰지 않고 다음에 다시 시도합니다.
  if (hex(await crypto.subtle.digest('SHA-256', body)) !== hash) throw new Error('판이 다름 ' + path);
  await cache.put(here(path), res);
}
self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  try { await Promise.all(Object.entries(FILES).map(([p, h]) => take(cache, p, h))); }
  catch (err) { await caches.delete(CACHE); throw err; }
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('malsseum-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const path = url.origin + url.pathname;
    const hit = await cache.match(e.request.mode === 'navigate' && (path === self.registration.scope) ? here('index.html') : path);
    if (hit) return hit;
    try { return await fetch(e.request); }
    catch (err) { if (e.request.mode === 'navigate') return (await cache.match(here('index.html'))) || Response.error(); throw err; }
  })());
});
