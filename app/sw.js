// OTOMATİK: SURUM, BUYUK ve LISTE satırlarını araclar/surum.mjs yazar.
const SURUM = '0.3.2-671e6b16d4';
const BUYUK = 'buyuk-fe5c168181';
const LISTE = ["./","font/FiraSans-Regular.ttf","font/FiraSans-SemiBold.ttf","ikon/180.png","ikon/192.png","ikon/512.png","ikon/maskable.png","js/analiz-worker.js","js/analiz.js","js/app.js","js/db.js","js/foto.js","js/hesap.js","js/kayit.js","js/leke.js","js/lisans-anahtari.js","js/lisans-ortak.js","js/lisans.js","js/pdf.js","js/sayi.js","js/surum.js","js/ui.js","js/yedek.js","js/yonetici.js","manifest.webmanifest","stil.css","vendor/jspdf.umd.min.js","vendor/ort.wasm.bundle.min.mjs"];
const CEKIRDEK = 'cekirdek-' + SURUM;
self.addEventListener('install', e => e.waitUntil(caches.open(CEKIRDEK).then(c => c.addAll(LISTE.map(u => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (/^(cekirdek|buyuk)-/.test(k) && k !== CEKIRDEK && k !== BUYUK) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => e.data === 'gec' && self.skipWaiting());
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    if (e.request.mode === 'navigate') {
      const kok = new URL(self.registration.scope).pathname;
      if (u.pathname === kok || u.pathname === kok + 'index.html') return (await caches.match(self.registration.scope)) || fetch(e.request);
      return fetch(e.request).catch(async () => (await caches.match(self.registration.scope)) || Response.error());
    }
    return (await caches.match(e.request, { ignoreSearch: true })) || fetch(e.request);
  })());
});
