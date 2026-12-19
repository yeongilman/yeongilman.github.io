// 인터넷이 없어도 열리게 하고, 새 판이 나오면 조용히 바꿉니다.
const VERSION = 'fde45a25ea';
const FILES = {"css/app.css":"ef0a0fac14101096","fonts/bonmun.woff2":"a39f38c4c7770c49","fonts/jemok.woff2":"0c0746f9398353d7","icons/apple-touch-icon.png":"195e111e06a9dd7e","icons/icon-192.png":"33c87bf987d7964e","icons/icon-512.png":"24a14f22fbd4d5df","icons/icon.svg":"4c215d545e1d092d","icons/maskable-192.png":"d238ab167aeded3d","icons/maskable-512.png":"19b6213b279b1327","img/logo-dark2.png":"64af208c7243ea0b","img/logo-light2.png":"88e1de05bfbf8706","index.html":"8cc3a47908f3b7cd","js/app.js":"e1a842220f76e903","js/art.js":"a361808d0709ec72","js/config.js":"e7dbe0372da32b71","js/early.js":"733ab0008489369e","js/family.js":"564e5f2c948b93b7","js/nanum.js":"c06643017c96cb33","js/plan.js":"ce5c9b70c39ca84b","js/store.js":"bc92e6cfe9724b5a","manifest.webmanifest":"80cff157c6391797"};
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
