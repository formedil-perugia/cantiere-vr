/* Cantiere VR: copia locale dei file del gioco (le voci si salvano quando si sceglie la lingua sul cruscotto).
   Con la rete prende la versione pubblicata (così gli aggiornamenti arrivano da soli);
   senza rete, o con una rete che non risponde entro 4 secondi, usa la copia salvata sul visore.
   Le scene assegnate alla scuola (contenuti/*.bin) le salva js/accesso.js dopo l'ingresso con il codice. */
const CACHE = 'cantiere-vr-1.0';
const TEX = ['intonaco.jpg', 'zoccolo.jpg', 'coppi.jpg', 'impalcato.jpg', 'legno.jpg', 'ghiaia.jpg', 'asfalto.jpg', 'marciapiede.jpg', 'erba.jpg',
  'persiana.jpg', 'facciata1.jpg', 'facciata2.jpg', 'lamiera.jpg', 'cielo.jpg', 'colline.webp', 'terra.jpg', 'calcestruzzo.jpg'].map((f) => 'img/tex/' + f);
const FILE = ['./', 'index.html', 'osserva.html', 'stampa.html', 'richiamo.html', 'css/stile.css', 'css/telefono.css', 'css/stampa.css',
  'font/Montserrat.woff2', 'font/Montserrat-ext.woff2',
  'js/config.js', 'js/accesso.js', 'js/config-fasi.js', 'js/fase.js', 'js/kit-attrezzi.js', 'js/kit-cantieri.js', 'js/rischio.js', 'js/tentazioni.js', 'js/percorsi.js', 'js/console.js', 'contenuti/indice.json', 'contenuti/scuole.json', 'img/logo-formedil.png', 'css/console.css', 'js/fasi/comuni.js', 'data/fasi.json', 'data/fasi-righe.json', 'data/voci-fasi.json', 'js/aframe-1.8.0.min.js', 'js/base.js', 'js/ui.js', 'js/scena.js', 'js/cantieri.js', 'js/siti/comune.js', 'js/siti/solaio.js', 'js/siti/trincea.js', 'js/siti/strada.js', 'js/ple.js', 'js/guida.js', 'js/siti/ple.js', 'js/siti/scuola.js', 'js/scuola-moduli.js', 'js/scuola.js', 'js/operai.js', 'js/persone.js', 'js/anomalie.js', 'js/movimento.js', 'js/gioco.js',
  'js/qrcode.js', 'js/aula.js', 'js/avvio.js', 'js/telefono.js', 'js/stampa.js', 'js/richiamo.js', 'data/dati.json', 'data/cantieri.json', 'modelli/dpi.glb', 'modelli/movimenti.json', 'modelli/cantiere.bin', 'data/voci.json',
  'data/lingue/en.json', 'data/lingue/fr.json', 'data/lingue/es.json', 'data/lingue/ro.json', 'data/lingue/sq.json',
  'img/ple-fronte.webp', 'img/ple-retro.webp', 'img/ple-schema.pdf', 'img/icona-192.png', 'img/icona-512.png', 'manifest.webmanifest'].concat(TEX, ['rosa', 'franco', 'giorgio', 'sandro', 'luca', 'paolo', 'ardit', 'mihai', 'ionut'].map((n) => `modelli/media/${n}.glb`),
  ['mezziterra', 'autogru', 'getto', 'solaio', 'trincea', 'strada', 'ple', 'auto-a', 'auto-b', 'auto-c'].flatMap((n) => [`modelli/${n}.bin`, `modelli/${n}-bassa.bin`]));
const ATTESA = 4000;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())); });
/* voci: il lettore audio chiede il file a pezzi (Range) per saltare alla frase giusta. Dalla copia salvata si risponde con il pezzo chiesto (206):
   con il file intero il lettore non può spostarsi e legge sempre l'inizio. Se la copia non c'è ancora, risponde la rete. */
async function pezzo(req) {
  const r = await (await caches.open(CACHE)).match(req.url, { ignoreSearch: true }); if (!r) return fetch(req);
  const b = await r.blob(), m = /bytes=(\d+)-(\d*)/.exec(req.headers.get('range')) || ['', '0', ''], da = Number(m[1]), a = m[2] ? Math.min(Number(m[2]), b.size - 1) : b.size - 1, tipo = r.headers.get('content-type') || 'audio/mpeg';
  if (da >= b.size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${b.size}` } });
  return new Response(b.slice(da, a + 1, tipo), { status: 206, statusText: 'Partial Content', headers: { 'Content-Type': tipo, 'Content-Length': String(a - da + 1), 'Content-Range': `bytes ${da}-${a}/${b.size}`, 'Accept-Ranges': 'bytes' } });
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.headers.has('range')) return e.respondWith(pezzo(e.request));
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
