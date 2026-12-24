// Bilskoç service worker: önce ağ, ağ yoksa önbellek (çevrimdışı çalışma, güncellemeler hemen gelir)
const ONBELLEK = 'bilskoc-app-v5';
const DOSYALAR = ['./', 'index.html', 'stil.css', 'surum.js', 'manifest.webmanifest', 'ikon.svg', 'ikon-192.png', 'yazi/nunito-latin.woff2', 'yazi/nunito-latin-ext.woff2',
  'js/ana.js', 'js/arayuz.js', 'js/depo.js', 'js/koc.js', 'js/maskot.js', 'js/plan.js', 'js/resim.js', 'js/resim-veri.js',
  'js/ses.js', 'js/sorular.js', 'js/sozel.js', 'js/tarih.js', 'js/yardimci.js', 'js/yz.js',
  'js/kitap-turleri.js', 'js/etkinlik.js', 'js/etkinlik-liste.js', 'js/hesap.js', 'js/hesap-ekran.js',
  'js/tekrar.js', 'js/sure.js', 'js/rapor.js', 'js/sozlu.js', 'js/video.js', 'js/video-oynatici.js', 'js/video-metinleri.js', 'js/klasik-cumleler.js', 'js/sinav-sabahi.js', 'js/sabah-metinleri.js', 'js/ses-hazir.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(ONBELLEK).then((c) => c.addAll(DOSYALAR)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((a) => a.startsWith('bilskoc-app') && a !== ONBELLEK).map((a) => caches.delete(a)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/') || u.pathname.includes('/medya/')) return; // sesler ve videolar ayrı önbellekte / akış hâlinde
  e.respondWith(
    fetch(e.request).then((yanit) => {
      if (yanit.ok) { const kopya = yanit.clone(); caches.open(ONBELLEK).then((c) => c.put(e.request, kopya)); }
      return yanit;
    }).catch(() => caches.match(e.request).then((r) => r || caches.match('index.html')))
  );
});
