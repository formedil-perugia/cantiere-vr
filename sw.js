/* Cantiere VR: copia locale dei file del gioco.
   Con la rete prende la versione pubblicata (così gli aggiornamenti arrivano da soli);
   senza rete, o con una rete che non risponde entro 4 secondi, usa la copia salvata sul visore. */
const CACHE = 'cantiere-vr';
const FILE = ['./', 'index.html', 'css/stile.css', 'font/Montserrat.woff2', 'js/aframe-1.8.0.min.js', 'js/base.js', 'js/ui.js',
  'js/scena.js', 'js/operai.js', 'js/movimento.js', 'js/gioco.js', 'js/avvio.js', 'data/dati.json', 'img/icona-192.png', 'img/icona-512.png', 'manifest.webmanifest'];
const ATTESA = 4000;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const req = e.request.mode === 'navigate' ? e.request : new Request(e.request.url, { cache: 'no-cache' });
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const rete = fetch(req).then((r) => { if (r.ok) cache.put(e.request, r.clone()); return r; });
    const salvata = await cache.match(e.request, { ignoreSearch: true });
    if (!salvata) return rete;
    const tempo = new Promise((ok) => setTimeout(() => ok(salvata), ATTESA));
    return Promise.race([rete.catch(() => salvata), tempo]);
  })());
});
