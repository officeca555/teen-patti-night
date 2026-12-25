// On a free host the server sleeps when nobody plays and needs a little while to wake up.
// This shows our own waiting page during that time instead of the host's error page.
const C = 'tp-wake-1', PAGE = '/wake.html', KEEP = [PAGE, '/hero.webp?wake', '/marcellus.woff2?wake', '/hanken-500.woff2?wake'];
let awake = 0;
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(KEEP))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('tp-wake-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const asleep = r => [502, 503, 504].includes(r.status);
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (u.origin !== location.origin || e.request.method !== 'GET') return;
  if (u.search === '?wake') return e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
  if (u.pathname === '/healthz') return e.respondWith(fetch(e.request).then(r => { if (r.ok) awake = Date.now(); return r; }));
  if (e.request.mode !== 'navigate') return;
  const net = fetch(e.request), wait = () => caches.match(PAGE);
  net.catch(() => {});
  // Just seen awake: give the network all the time it needs, so a slow connection can't loop back to the waiting page
  const slow = Date.now() - awake < 30000 ? new Promise(() => {}) : new Promise(r => setTimeout(r, 4000));
  e.respondWith(Promise.race([net.then(async r => asleep(r) ? (await wait()) || r : r, async err => { const w = await wait(); if (w) return w; throw err; }), slow.then(wait).then(w => w || net)]));
});
