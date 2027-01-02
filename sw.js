/* Cantiere VR: copia locale dei file del gioco (le voci si salvano quando si sceglie la lingua sul cruscotto).
   Con la rete prende la versione pubblicata (così gli aggiornamenti arrivano da soli);
   senza rete, o con una rete che non risponde entro 4 secondi, usa la copia salvata sul visore.
   Le scene assegnate alla scuola (contenuti/*.bin) le salva js/accesso.js dopo l'ingresso con il codice. */
const CACHE = 'cantiere-vr-1.6';
const TEX = ['intonaco.jpg', 'zoccolo.jpg', 'coppi.jpg', 'impalcato.jpg', 'legno.jpg', 'ghiaia.jpg', 'asfalto.jpg', 'marciapiede.jpg', 'erba.jpg',
  'persiana.jpg', 'facciata1.jpg', 'facciata2.jpg', 'lamiera.jpg', 'cielo.jpg', 'colline.webp', 'terra.jpg', 'calcestruzzo.jpg'].map((f) => 'img/tex/' + f);
const FILE = ['./', 'index.html', 'osserva.html', 'stampa.html', 'richiamo.html', 'css/stile.css', 'css/telefono.css', 'css/stampa.css',
  'font/Montserrat.woff2', 'font/Montserrat-ext.woff2',
  'js/config.js', 'js/accesso.js', 'js/config-fasi.js', 'js/fase.js', 'js/kit-attrezzi.js', 'js/kit-cantieri.js', 'js/kit-mezzi.js', 'js/mezzi.js', 'js/macchine.js', 'js/attrezzi.js', 'js/novita.js', 'js/strada.js', 'js/rischio.js', 'js/tentazioni.js', 'js/percorsi.js', 'js/palestra.js', 'js/console.js', 'contenuti/indice.json', 'contenuti/scuole.json', 'img/logo-formedil.png', 'css/console.css', 'js/fasi/comuni.js', 'data/fasi.json', 'data/fasi-righe.json', 'data/voci-fasi.json', 'data/impronte.json', 'js/aframe-1.8.0.min.js', 'js/base.js', 'js/ui.js', 'js/scena.js', 'js/cantieri.js', 'js/siti/comune.js', 'js/siti/solaio.js', 'js/siti/trincea.js', 'js/siti/strada.js', 'js/ple.js', 'js/guida.js', 'js/siti/ple.js', 'js/siti/scuola.js', 'js/scuola-moduli.js', 'js/scuola.js', 'js/operai.js', 'js/persone.js', 'js/anomalie.js', 'js/movimento.js', 'js/gioco.js',
  'js/qrcode.js', 'js/aula.js', 'js/avvio.js', 'js/telefono.js', 'js/stampa.js', 'js/richiamo.js', 'data/dati.json', 'data/cantieri.json', 'modelli/dpi.glb', 'modelli/movimenti.json', 'modelli/cantiere.bin', 'data/voci.json',
  'data/lingue/en.json', 'data/lingue/fr.json', 'data/lingue/es.json', 'data/lingue/ro.json', 'data/lingue/sq.json',
  'img/ple-fronte.webp', 'img/ple-retro.webp', 'img/ple-schema.pdf', 'img/icona-192.png', 'img/icona-512.png', 'manifest.webmanifest'].concat(TEX, ['rosa', 'franco', 'giorgio', 'sandro', 'luca', 'paolo', 'ardit', 'mihai', 'ionut'].map((n) => `modelli/media/${n}.glb`),
  ['guida.html', 'css/guida.css', 'js/guida-pagina.js', 'js/guida-scaletta.js', 'js/guida-prova.js', 'font/Aleo.woff2', 'contenuti/manuale.json', 'contenuti/manuale.bin'], ['caduta_buio', 'caduta_prima', 'cartellina', 'comportamenti', 'console_ritaglio', 'debriefing', 'feedback', 'impegno', 'intro_no', 'intro_si', 'palestra', 'ponteggio', 'scuola', 'segnalazione'].map((n) => `guida/${n}.webp`),
  ['mezziterra', 'autogru', 'getto', 'solaio', 'trincea', 'strada', 'ple', 'auto-a', 'auto-b', 'auto-c'].flatMap((n) => [`modelli/${n}.bin`, `modelli/${n}-bassa.bin`]),
  // macchine e DPI nuovi, qualità Media (quella di serie); l'Alta si salva la prima volta che si usa
  ['superfici2-media', 'dpi2-arancio', 'dpi2-giallo'].map((n) => `modelli/nuovi/${n}.webp`), ('autogru pala ribaltabile betoniera pompa mini escavatore dumper telescopico autocarro rullo finitrice carrello grutorre polipo perforatrice battipalo furgone carroponte ple ' +
    'attrezzi arredi muratore servizi speciali altri').split(' ').concat(['rosa', 'franco', 'giorgio', 'sandro', 'luca', 'paolo', 'ardit', 'mihai', 'ionut'].map((n) => 'dpi2-' + n)).map((n) => `modelli/nuovi/${n}-media.bin`));
const ATTESA = 4000;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILE)).then(() => self.skipWaiting())); });
/* dopo un aggiornamento voci e scene già scaricate passano nella copia nuova, ma solo se sono ancora uguali a quelle pubblicate (data/impronte.json):
   una voce vecchia con l'elenco nuovo leggerebbe la frase sbagliata. Si toccano solo le copie del Cantiere VR, non quelle di altri siti dello stesso indirizzo. */
const esa = (b) => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 12);
async function eredita() {
  const nuova = await caches.open(CACHE), base = new URL('./', self.location).pathname; let imp = {};
  try { imp = await (await nuova.match('data/impronte.json')).json(); } catch (e) { /* senza elenco non si eredita: si riscarica */ }
  for (const n of await caches.keys()) {
    if (n === CACHE || !n.startsWith('cantiere-vr-')) continue; const vecchia = await caches.open(n);
    for (const r of await vecchia.keys()) {
      const nome = new URL(r.url).pathname.slice(base.length); if (!imp[nome] || await nuova.match(r, { ignoreSearch: true })) continue;
      const x = await vecchia.match(r); if (x && esa(await crypto.subtle.digest('SHA-256', await x.clone().arrayBuffer())) === imp[nome]) await nuova.put(r, x);
    }
    await caches.delete(n);
  }
}
self.addEventListener('activate', (e) => { e.waitUntil(eredita().catch(() => {}).then(() => self.clients.claim())); });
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
    const rete = fetch(req).then((r) => { if (r.ok && !/\.pdf$|manuale-pdf/.test(u.pathname)) cache.put(e.request, r.clone()); return r; });   // i PDF si scaricano una volta: non occupano la copia
    const salvata = await cache.match(e.request, { ignoreSearch: true });
    if (!salvata) return rete;
    const tempo = new Promise((ok) => setTimeout(() => ok(salvata), ATTESA));
    return Promise.race([rete.catch(() => salvata), tempo]);
  })());
});
