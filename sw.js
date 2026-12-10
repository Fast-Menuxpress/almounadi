/* المنادي v2 — service worker (بنك الأصوات المشترك مع الكاشير) */
const CACHE = 'mounadi-v3';
const BANK = 'https://fast-menuxpress.github.io/cafe-cashier-demo/bank/';
const PARTS = ['seg-1','seg-2','seg-3','seg-4','num-1a','num-1b','num-2a','num-2b','num-3','num-4','num-5','num-6','num-7','num-8','name-1','name-2','name-3','name-4','name-5','name-6','name-7','name-8','line-1','line-2','line-3','line-4'];
const SHELL = ['./', './index.html', './manifest.json', './icon.svg', './announcer.js'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(SHELL.map(u => c.add(new Request(u, {cache:'reload'})).catch(() => {})));
    self.skipWaiting();
    /* مقاطع البنك بتتكاش بعد ما الصفحة تبقى جاهزة، مش في وش أول فتح */
    for (const p of PARTS) { await c.add(new Request(BANK + p + '.js', {cache:'reload'})).catch(() => {}); }
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isBank = req.url.indexOf(BANK) === 0;
  if (url.origin !== location.origin && !isBank) return;

  /* الصفحة نفسها: شبكة الأول عشان التحديثات تظهر، وكاش لو مفيش نت */
  if (req.mode === 'navigate' || /\/index\.html$/.test(url.pathname)) {
    e.respondWith((async () => {
      try {
        const r = await fetch(req);
        const c = await caches.open(CACHE);
        c.put(req, r.clone());
        return r;
      } catch (err) {
        return (await caches.match(req)) || (await caches.match('./index.html')) || Response.error();
      }
    })());
    return;
  }

  /* مقاطع البنك والأيقونات: كاش الأول */
  e.respondWith((async () => {
    const hit = await caches.match(req);
    if (hit) return hit;
    try {
      const r = await fetch(req);
      if (r.ok) {
        const c = await caches.open(CACHE);
        c.put(req, r.clone());
      }
      return r;
    } catch (err) {
      return new Response('', {status: 504, statusText: 'offline'});
    }
  })());
});
