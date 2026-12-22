/* Offline support. build.js replaces the list below with every file and a hash of its contents,
   so an update downloads only what changed and a phone never mixes old and new files. */
const FILES = {/*FILES*/};
const CACHE = 'neon-requiem';
const key = p => `${p}?h=${FILES[p]}`;

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE), todo = Object.keys(FILES);
  const work = async () => {
    for (let p; (p = todo.shift());) {
      if (await c.match(key(p))) continue;
      const r = await fetch(p, { cache: 'reload' });
      if (!r.ok) throw new Error(`${p}: ${r.status}`);
      await c.put(key(p), r);
    }
  };
  await Promise.all([work(), work(), work(), work()]);
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE), keep = new Set(Object.keys(FILES).map(key));
  for (const r of await c.keys()) { const u = new URL(r.url); if (!keep.has(u.pathname + u.search)) await c.delete(r); }
  await self.clients.claim();
})()));

self.addEventListener('message', e => { if (e.data === 'update') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const p = u.pathname === '/index.html' ? '/' : u.pathname;
  if (!FILES[p]) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(key(p))).then(r => r || fetch(e.request)));
});
