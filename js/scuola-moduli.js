/* Cantiere VR · Scuola guida della PLE: i contenuti dei quattro moduli.
   Fonti: manuale CELA DT 21, manuale PLE 2020, scheda OP-005. Ogni passo ha
   t = che cosa si fa, p = perché, e = che cosa succede se si salta, eff = effetto sulla macchina, l = luogo o c = punto nel cestello.
   fa(x, fine) muove la macchina; x.chi è 'rosa' nella dimostrazione, 'io' quando tocca al corsista. */
(function () {
  'use strict';
  const CVR = window.CVR, THREE = window.THREE, T_ = (x) => x, V = (x) => x, PLE = CVR.PLE, K = CVR.ScuolaPLE, RAD = Math.PI / 180;
  const P3 = (x, y, z) => new THREE.Vector3(x, y, z), cl = (x) => Math.max(0, Math.min(1, x));
  const A = () => PLE.A, anima = (ms, fn, fine) => PLE.anima(ms, fn, fine), su = () => CVR.Suoni, attesa = (ms, fine) => anima(ms, () => {}, fine);

  /* luoghi: base = primo segnale, st = dove si mette Rosa, vista = da dove guarda il corsista, mira = che cosa guarda */
  const LUOGHI = {
    cabina: { base: [1.45, 1.55, 5.7], st: [2.1, 6.7], vista: [4.4, 7.4], mira: [0.9, 1.2, 5.6] },
    portiera: { base: [1.45, 1.1, 7.0], st: [2.1, 6.9], vista: [4.4, 7.4], mira: [0.9, 1.2, 5.6] },
    quadro: { base: [1.35, 1.74, 3.45], st: [1.7, 2.45], vista: [3.0, 3.8], mira: [1.0, 1.3, 3.2] },
    pompa: { base: [1.55, 1.75, 2.75], st: [1.75, 1.95], vista: [3.1, 3.3], mira: [1.0, 1.0, 2.6] },
    targa: { base: [1.3, 2.15, 1.9], st: [1.8, 2.9], vista: [3.1, 1.9], mira: [1.0, 1.2, 2.0] },
    sotto: { base: [1.9, 0.62, 3.3], st: [2.2, 4.1], vista: [3.9, 2.9], mira: [1.1, 0.2, 2.7] },
    ruota: { base: [1.6, 1.0, 2.0], st: [1.9, 3.0], vista: [3.2, 1.9], mira: [1.0, 0.4, 2.1] },
    piede: { base: [2.1, 1.35, 0.7], st: [2.3, -0.1], vista: [3.9, 2.0], mira: [1.8, 0.5, 1.4] },
    piedi: { base: [2.6, 1.3, 3.0], st: [3.1, 1.9], vista: [5.6, 3.4], mira: [1.4, 0.5, 3.0] },
    cesto: { base: [1.5, 1.55, -1.15], st: [1.7, -2.4], vista: [3.6, 0.1], mira: [0.4, 1.0, -1.2] },
    terreno: { base: [3.6, 1.2, 0.4], st: [3.0, -0.4], vista: [5.4, 2.4], mira: [3.6, 0.2, 0.2] },
    alto: { base: [1.9, 3.1, 0.6], st: [2.6, 0.4], vista: [4.6, 2.2], mira: [0.5, 4.2, -1.5] },
    paolo: { base: [6.6, 2.12, -1.6], st: [5.7, -1.0], vista: [5.4, 1.4], mira: [6.3, 1.4, -1.6] },
    area: { base: [4.9, 1.35, -2.6], st: [4.2, -2.0], vista: [5.6, 1.6], mira: [3.0, 0.5, -4.5] },
    dpi: { base: [-2.0, 1.95, 11.0], st: [-3.2, 11.4], vista: [-1.7, 12.3], mira: [-1.9, 1.2, 11.0] },
    ritrovo: { vista: [3.4, 11.4], mira: [-0.4, 1.4, 8.4] },
    voce: { base: [2.6, 1.75, -1.6], st: [2.9, -0.8], vista: [5.4, 0.8], mira: [-0.6, 3.4, -0.8] },
    largo: { base: [2.6, 1.75, -1.6], st: [2.9, -0.8], vista: [8.6, 1.4], mira: [0, 3.6, -1.0] }
  };

  /* ---------- movimenti ---------- */
  const muovi = (k, x, ms, fine) => { const s = A().s, da = s[k]; su().motore(ms); anima(ms, (u) => { s[k] = da + (x - da) * u; A().applica(); }, () => { CVR.S.aggiornaOmbre(); if (fine) fine(); }); };
  const chiave = (n, testo) => (x, fine) => { su().aggancio(); K.metti({ chiave: n, testo }); attesa(500, fine); };
  const colpoFungo = (dopo) => (x, fine) => { const f = PLE.fungo; su().motore(-1); su().tono(140, 0.12, 'square', 0.12); anima(1800, (u) => { f.position.x = K.fungoX - Math.sin(Math.min(1, u * 1.2) * Math.PI) * 0.02; }, () => { K.metti(Object.assign({ testo: T_('Fungo riarmato: comandi pronti') }, dopo)); fine(); }); K.metti({ testo: T_('Arresto di emergenza premuto') }); };
  const pompa = (k, x0, colpi) => (x, fine) => {   // ogni colpo di leva fa un pezzo di strada
    const s = A().s; x.colpi = (x.colpi || 0) + 1; if (x.chi === 'rosa') x.colpi = colpi; const parte = x.chi === 'rosa' ? 1 : 1 / (colpi - x.colpi + 1), da = s[k], a = da + (x0 - da) * parte, giri = x.chi === 'rosa' ? colpi : 1;
    su().tono(90, 0.18, 'sawtooth', 0.05); anima(900 * giri, (u) => { K.leva.rotation.z = -Math.abs(Math.sin(u * Math.PI * giri)) * 0.55; s[k] = da + (a - da) * u; A().applica(); }, () => { K.leva.rotation.z = 0; const ok = x.colpi >= colpi; if (ok) x.colpi = 0; fine(ok ? undefined : 'ancora'); });
  };
  const scelta = (domanda, voci, giusta, bene, male) => ({ domanda, voci, giusta, bene, male });
  const SI = T_('Sì, salite'), NO = T_('No, non salite');

  /* ---------- giro della macchina: «A posto» o «Difetto» ---------- */
  const controllo = (k, l, t, p, g) => ({ k, l, t, p, guasto: g, chiedi: (x) => { const rotto = x.guasti.includes(k); return scelta(T_('Che cosa vedi?'), [{ id: 'ok', t: T_('A posto') }, { id: 'no', t: T_('Difetto') }], rotto ? 'no' : 'ok', rotto ? g : V('Qui è tutto a posto.'), rotto ? g : V('Guarda di nuovo: qui è tutto a posto.')); }, fa(x, fine) { if (x.guasti.includes(k)) K.difetti[k](false); attesa(300, fine); } });

  const M1 = { n: 1, nome: V('Prepara e controlla'), procedure: [
    { k: 'posto', nome: V('Guarda il posto'), sfida: V('Prepara il posto di lavoro: cinque controlli, nell\'ordine che vuoi.'), libero: true, situazione: 0,
      inizio: () => K.azzera({ area: false }),
      passi: [
        { k: 'carte', l: 'cabina', t: V('Controlla abilitazione e manuale.'), p: V('Serve l\'abilitazione per questo tipo di piattaforma. Il manuale resta a bordo.') },
        { k: 'terreno', l: 'terreno', t: V('Guarda il terreno.'), p: V('Cerca tombini, buche e scavi: sopra un vuoto il piede può cedere.') },
        { k: 'alto', l: 'alto', t: V('Guarda in alto.'), p: V('Cerca linee elettriche, rami e sporgenze. Se la tensione non è nota servono almeno sette metri.') },
        { k: 'area', l: 'area', t: V('Chiudi l\'area con coni e nastro.'), p: V('Nessuno deve passare sotto il cestello mentre lavori.'), fa(x, fine) { K.area.visible = true; su().aggancio(); CVR.S.aggiornaOmbre(); attesa(500, fine); } },
        { k: 'paolo', l: 'paolo', t: V('Accordati con chi resta a terra.'), p: V('Paolo conosce i segnali e i comandi di emergenza: senza di lui non si sale.') }] },
    { k: 'giro', nome: V('Fai il giro della macchina'), sfida: V('Fai il giro e cerca i difetti: per ogni punto decidi se è a posto.'), libero: true, situazione: 1, guasti: 2,
      inizio: () => K.azzera(),
      passi: [
        controllo('perdite', 'sotto', V('Cerca perdite di olio.'), V('Una macchia fresca a terra o un tubo bagnato vuol dire che la macchina resta ferma.'), V('C\'è olio fresco sotto la macchina. Con una perdita non si parte.')),
        controllo('gomme', 'ruota', V('Guarda ruote e bulloni.'), V('Tagli, rigonfiamenti e bulloni lenti si vedono solo da vicino.'), V('La gomma ha un rigonfiamento e un taglio. La macchina va fermata.')),
        controllo('perni', 'piede', V('Guarda stabilizzatori e saldature.'), V('Una crepa nella saldatura può cedere quando il piede prende il peso.'), V('C\'è una crepa nella saldatura dello stabilizzatore. La macchina va fermata.')),
        controllo('tubi', 'pompa', V('Guarda tubi e cavi.'), V('Un tubo consumato può rompersi sotto pressione.'), V('Il cavo ha la guaina aperta e si vede il rame. La macchina va fermata.')),
        controllo('targa', 'targa', V('Leggi le targhe.'), V('Portata, persone e vento massimo si leggono qui. Se non si leggono, non si lavora.'), V('La targa non si legge più: non sai quanto peso puoi portare. Va sostituita prima di lavorare.')),
        controllo('cesto', 'cesto', V('Guarda parapetto, cancelletto e ancoraggio.'), V('Il cancelletto si chiude da solo e il punto di ancoraggio è saldo.'), V('Il cancelletto resta aperto. In quota è un varco verso il vuoto.'))] },
    { k: 'accendi', nome: V('Accendi nell\'ordine giusto'), sfida: V('Accendi la macchina e prova il fungo: conta l\'ordine.'),
      inizio: () => K.azzera(),
      passi: [
        { k: 'freno', l: 'cabina', t: V('Tira il freno di stazionamento.'), p: V('Il camion non deve muoversi di un centimetro mentre lavori.'), e: V('Il freno è libero e il camion si muove mentre sei al quadro.'), eff: 'scivola', fa(x, fine) { su().aggancio(); K.metti({ alim: true }); attesa(400, fine); } },
        { k: 'folle', l: 'cabina', t: V('Metti il cambio in folle.'), p: V('Con la marcia inserita il camion fa un balzo quando il motore parte.'), e: V('La marcia è inserita: il camion fa un balzo in avanti.'), eff: 'scivola' },
        { k: 'funghi', l: 'cabina', t: V('Controlla che i funghi rossi siano armati.'), p: V('Se un fungo è premuto la macchina segnala errore e non parte.'), e: V('Un fungo è premuto: la macchina segnala errore e non parte.'), eff: 'errore' },
        { k: 'presa', l: 'cabina', t: V('Inserisci la presa di forza.'), p: V('Frizione premuta, pulsante ON per qualche secondo: si accende la spia e il motore si spegne.'), e: V('Senza presa di forza la pompa non gira e i comandi sono fermi.'), eff: 'errore', fa(x, fine) { K.metti({ presa: true, testo: T_('Presa di forza inserita') }); su().ok(); attesa(700, fine); } },
        { k: 'motore', l: 'quadro', t: V('Avvia il motore dal quadro a terra.'), p: V('Con la presa di forza inserita il motore parte solo da qui.'), fa(x, fine) { K.metti({ motore: true, testo: T_('Motore avviato') }); su().motore(1800); attesa(1200, fine); } },
        { k: 'provaf', l: 'quadro', t: V('Prova il fungo e riarmalo.'), p: V('Il fungo ferma tutto. Poi si ruota per riarmarlo.'), fa: colpoFungo() }],
      falsi: [{ k: 'cabinam', l: 'portiera', t: T_('Avvia il motore dalla cabina.'), e: V('Con la presa di forza inserita il motore non parte dalla cabina: si avvia dal quadro a terra.'), eff: 'errore' }] }] };

  /* ---------- modulo 2 ---------- */
  const DPI = (k) => (x, fine) => { const o = CVR.Gioco.dpiObj; if (o && x.chi === 'io') o[k].visible = false; su().aggancio(); attesa(400, fine); };
  const LATI = [T_('Lato cabina, vicino al quadro'), T_('Lato cestello, vicino al quadro'), T_('Lato cabina, dall\'altra parte'), T_('Lato cestello, dall\'altra parte')];
  // guardando la macchina dal quadro la cabina è a sinistra: la pianta disegnata sul quadro è vista da lì
  const BOLLA = [[0.028, 0.028], [0.028, -0.028], [-0.028, 0.028], [-0.028, -0.028]];   // verso quale angolo è andata la bolla
  const M2 = { n: 2, nome: V('Stabilizza e sali'), procedure: [
    { k: 'livella', nome: V('Stabilizza la macchina'), sfida: V('Stabilizza la macchina dal quadro a terra, fino alla spia verde.'), situazione: 2,
      inizio: () => K.azzera({ q: { alim: true, presa: true, motore: true, testo: T_('Motore avviato') } }),
      passi: [
        { k: 'chiaves', l: 'quadro', t: V('Gira la chiave su Stabilizzatori.'), p: V('La chiave decide quali comandi funzionano.'), e: V('La chiave non è su Stabilizzatori: questi comandi non rispondono.'), eff: 'errore', fa: chiave(1, T_('Comandi: stabilizzatori')) },
        { k: 'traverse', l: 'piedi', t: V('Apri del tutto le traverse.'), p: V('Se restano a metà la base è più stretta e lo sbraccio si riduce.'), e: V('Le traverse sono chiuse: la base è stretta e la macchina si inclina.'), eff: 'inclina', fa(x, fine) { const s = A().s; su().motore(1600); anima(1600, (u) => { s.gambe = [1, 1, 1, 1].map(() => 0.55 * u); A().applica(); }, fine); } },
        { k: 'piastre', l: 'piedi', t: V('Metti le piastre sotto i quattro piedi.'), p: V('Con la piastra lo stesso peso preme su una superficie più grande.'), e: V('Senza piastra un piede affonda e la macchina si inclina.'), eff: 'inclina', fa(x, fine) { A().s.piastre = true; A().applica(); su().aggancio(); attesa(500, fine); } },
        { k: 'giu', l: 'quadro', t: V('Abbassa i piedi a coppie, poco alla volta.'), p: V('Devono premere tutti e quattro. Mai uno solo fino in fondo.'), e: V('I piedi non premono a terra: la macchina poggia ancora sulle ruote.'), eff: 'errore', fa(x, fine) {
          const s = A().s; su().motore(3200); anima(3200, (u) => { const a = cl(u * 1.25), b = cl(u * 1.25 - 0.25); s.gambe = [a, b, a, b].map((v) => 0.55 + 0.45 * v); s.su = 0.12 * cl((u - 0.5) * 2); A().applica(); K.q.piedi = s.gambe.map((v) => (v > 0.99 ? 1 : 0)); }, () => { s.gambe = [1, 1, 1, 1]; s.su = 0.12; A().applica(); CVR.S.aggiornaOmbre(); const b = BOLLA[x.angolo]; K.bolla(b[0], b[1]); K.metti({ piedi: [1, 1, 1, 1], testo: T_('Piedi a terra: controlla la bolla') }); fine(); }); } },
        { k: 'ruote', l: 'ruota', t: V('Controlla che le ruote siano sollevate.'), p: V('Su questa macchina tutte le ruote stanno staccate da terra: il peso va sui piedi.') },
        { k: 'bolla', l: 'quadro', t: V('Porta la bolla al centro.'), p: V('La bolla va verso il lato più alto: si abbassa ancora il piede opposto. Il massimo è un grado.'), e: V('La bolla non è al centro: l\'allarme suona e il braccio resta bloccato.'), eff: 'allarme',
          chiedi: (x) => scelta(V('Guarda la bolla sul quadro. Quale piede fai scendere ancora un poco?'), LATI.map((tt, i) => ({ id: String(i), t: tt })), String(3 - x.angolo), V('Giusto: la bolla torna al centro.'), V('La bolla indica il lato più alto: si abbassa ancora il piede dalla parte opposta.')),
          fa(x, fine) { const b = PLE.bolla.aria.position.clone(); su().motore(1500); anima(1500, (u) => K.bolla(b.x * (1 - u), b.z * (1 - u)), () => { K.metti({ verde: true, testo: T_('Macchina stabilizzata') }); su().ok(); fine(); }); } },
        { k: 'chiavec', l: 'quadro', t: V('Gira la chiave su Cestello e chiudi il quadro.'), p: V('La spia verde dà il consenso. La chiave del quadro resta a Paolo, a terra.'), fa: chiave(2, T_('Pronta: comandi dal cestello')) }] },
    { k: 'vuoto', nome: V('Prova a vuoto'), sfida: V('Prova i comandi e la discesa di emergenza, con il cestello vuoto.'),
      inizio: () => { K.pronta(); K.leva.visible = true; },
      passi: [
        { k: 'chiavet', l: 'quadro', t: V('Gira la chiave su Terra.'), p: V('Da terra si manovra solo per la prova a vuoto e nelle emergenze.'), e: V('La chiave è ancora su Cestello: i comandi a terra non rispondono.'), eff: 'errore', fa: chiave(3, T_('Comandi: terra')) },
        { k: 'suono', l: 'quadro', t: V('Prova l\'avvisatore acustico.'), p: V('In quota è il modo più rapido per chiamare chi è a terra.'), fa(x, fine) { [0, 0.35].forEach((d) => su().tono(740, 0.25, 'square', 0.08, d)); attesa(900, fine); } },
        { k: 'alza', l: 'quadro', t: V('Solleva il cestello vuoto.'), p: V('Il braccio risponde e la macchina resta in piano.'), e: V('Il cestello è ancora a riposo: prima va sollevato, poi si prova a farlo scendere.'), eff: 'errore', fa(x, fine) { muovi('a', 16 * RAD, 2600, fine); } },
        { k: 'ferma', l: 'quadro', t: V('Prova il fungo durante la manovra.'), p: V('Tutto si ferma subito. Poi il fungo si riarma.'), fa: colpoFungo({ chiave: 3 }) },
        { k: 'pompa', l: 'pompa', t: V('Fai scendere il cestello con la pompa a mano.'), p: V('Funziona anche a motore spento: è la discesa di emergenza.'), e: V('Il cestello è ancora in alto: prima fallo scendere.'), eff: 'errore', fa: pompa('a', 0, 3) },
        { k: 'chiavec', l: 'quadro', t: V('Riporta la chiave su Cestello.'), p: V('Adesso chi lavora in quota ha i comandi.'), fa: chiave(2, T_('Pronta: comandi dal cestello')) }],
      falsi: [{ k: 'saliora', l: 'cesto', t: T_('Sali nel cestello.'), e: V('La prova si fa con il cestello vuoto. Se un comando non risponde, nessuno è in quota.'), eff: 'niente' }] },
    { k: 'sali', nome: V('Sali e agganciati'), sfida: V('Preparati, sali nel cestello e agganciati.'),
      inizio: () => { K.pronta(); const o = CVR.Gioco.dpiObj; if (o) o.casco.visible = o.imbrac.visible = true; },
      passi: [
        { k: 'casco', l: 'dpi', t: V('Metti l\'elmetto e allaccia il sottogola.'), p: V('In quota un elmetto slacciato cade al primo movimento.'), e: V('Manca l\'elmetto: si indossa a terra, prima di salire.'), fa: DPI('casco') },
        { k: 'imbrac', l: 'dpi', t: V('Metti l\'imbracatura con il cordino corto.'), p: V('Il cordino di trattenuta ti tiene dentro il cestello.'), e: V('Manca l\'imbracatura: senza, nel cestello non puoi agganciarti.'), fa: DPI('imbrac') },
        { k: 'peso', l: 'cesto', t: V('Fai il conto del peso.'), p: V('Persone, attrezzi e materiali: tutto insieme non supera la portata della targa.'), e: V('Nessuno ha fatto il conto: il cestello è troppo carico e la macchina si blocca.'), eff: 'allarme',
          chiedi: (x) => (x.caso ? scelta(V('Siete in due: 82 e 78 chili. Gli attrezzi pesano 25 chili e la targa dice 200. Salite?'), [{ id: 'si', t: SI }, { id: 'no', t: NO }], 'si', V('In tutto sono 185 chili: siete dentro la portata.'), V('In tutto sono 185 chili: siete dentro la portata.')) : scelta(V('Siete in due: 92 e 85 chili. Gli attrezzi pesano 35 chili e la targa dice 200. Salite?'), [{ id: 'si', t: SI }, { id: 'no', t: NO }], 'no', V('In tutto sono 212 chili: siete oltre la portata. Si lascia giù qualcosa.'), V('In tutto sono 212 chili: siete oltre la portata. Si lascia giù qualcosa.'))) },
        { k: 'entra', l: 'cesto', t: V('Sali con il cestello a riposo.'), p: V('Faccia verso il cestello e tre punti di contatto.'), fa(x, fine) { const s = A().s; s.cancello = 1; A().applica(); x.sali(); attesa(900, fine); } },
        { k: 'chiudi', c: [0.98, -0.42, -0.62], t: V('Chiudi il cancelletto.'), p: V('Il parapetto protegge solo se è chiuso tutto intorno.'), e: V('Il cancelletto è aperto: dietro di te c\'è un varco.'), fa(x, fine) { su().aggancio(); const s = A().s; anima(700, (u) => { s.cancello = 1 - u; A().applica(); }, fine); } },
        { k: 'aggancia', c: [-0.98, -0.42, -0.62], t: V('Aggancia il cordino al punto segnato.'), p: V('Prima di muovere il braccio: un colpo può lanciarti fuori.'), e: V('Il cordino è libero: al primo scossone puoi essere lanciato fuori.'), fa(x, fine) { x.aggancia(true); attesa(600, fine); } },
        { k: 'attrezzi', c: [0.62, -0.62, -1.02], t: V('Lega gli attrezzi.'), p: V('Un attrezzo che cade colpisce chi sta sotto.') }],
      falsi: [{ k: 'parapetto', c: [-0.42, -0.30, -1.10], t: T_('Aggancia il cordino al parapetto.'), e: V('Il parapetto non è un punto di ancoraggio. Si usa solo quello segnato dal costruttore.'), eff: 'niente' }] }] };

  /* ---------- modulo 3: in quota, con le leve ---------- */
  const leva = (i, x) => [i, x];
  const S1 = K.SAGOME.sx, S2 = K.SAGOME.dx, ZERO = [leva(1, 0), leva(2, 0), leva(0, 0)];
  const scendi = [
    { k: 'sfilo', leve: [ZERO[0]], t: V('Rientra lo sfilo.'), p: V('Prima si riporta il peso vicino alla macchina, poi si scende.') },
    { k: 'asse', leve: [ZERO[1]], t: V('Riporta il braccio in asse.'), p: V('Il braccio va posato sul suo appoggio, dritto come il camion.') },
    { k: 'abbassa', leve: [ZERO[2]], t: V('Abbassa il braccio fino a riposo.'), p: V('Guarda in basso: sotto non deve esserci nessuno.') }];
  const M3 = { n: 3, nome: V('Manovra e scendi'), leve: true, procedure: [
    { k: 'manovra', nome: V('Alza, allunga, ruota'), sfida: V('Porta il cestello alla sagoma arancione, vicino al pannello uno.'), inCesto: true, sguardi: true, sagoma: 'sx', insieme: true,
      inizio: () => K.pronta(),
      passi: [
        { k: 'alza', leve: [leva(0, S1.a)], t: V('Alza il braccio.'), p: V('Il primo movimento è sempre in alto, almeno venti gradi: così non tocchi la cabina.'), e: V('Il braccio è troppo basso: prima va alzato di almeno venti gradi.'), eff: 'errore' },
        { k: 'allunga', leve: [leva(1, S1.l)], t: V('Allunga lo sfilo.'), p: V('Piano: più ti allontani, meno margine ha la macchina.'), e: V('Hai raggiunto il limite dello sbraccio: il limitatore ferma la macchina.'), eff: 'allarme' },
        { k: 'ruota', leve: [leva(2, S1.r)], t: V('Ruota verso la sagoma.'), p: V('Prima guarda dove passa il cestello, poi ruota con dolcezza.'), e: V('Il cestello sta per toccare il portale: fermati e guarda lo spazio.'), eff: 'niente' }] },
    { k: 'lavora', nome: V('Lavora in quota'), sfida: V('Lavora al pannello uno, poi porta il cestello al pannello due.'), inCesto: true, sguardi: true, sagoma: 'dx',
      inizio: () => K.pronta(S1),
      passi: [
        { k: 'avvisa', c: [-0.55, -0.22, -1.08], t: V('Fai il segnale a Paolo.'), p: V('Chi è a terra deve sapere che stai per lavorare o per muoverti.') },
        { k: 'vento', c: [0.62, -0.02, -1.08], t: V('Leggi l\'anemometro.'), p: V('Il limite di questa macchina è 12,5 metri al secondo. Oltre, si scende.'), e: V('Nessuno ha guardato il vento: una raffica fa oscillare il cestello.'),
          chiedi: (x) => { const s = PLE.PASSI[4][x.caso ? 'ok' : 'stop']; return scelta(s[0], [{ id: 'stop', t: T_('Mi fermo') }, { id: 'ok', t: T_('Vado avanti') }], x.caso ? 'ok' : 'stop', s[1], s[1]); } },
        { k: 'fissa', c: [0.02, -0.06, -1.25], t: V('Lavora con i piedi sul piano.'), p: V('Mani e testa dentro il parapetto. Se non ci arrivi, sposta il cestello.') },
        { k: 'sposta', leve: [leva(2, S2.r), leva(0, S2.a), leva(1, S2.l)], t: V('Porta il cestello al pannello due.'), p: V('Sopra c\'è una trave: prima ruota e abbassa, poi avvicinati. Lascia sempre spazio per la testa.'), e: V('Tra il cestello e la trave non resta spazio per la testa. Fermati e abbassa.'), eff: 'allarme' }],
      falsi: [{ k: 'sulparapetto', c: [-0.05, -0.62, -1.10], t: T_('Sali sul parapetto per arrivarci.'), e: V('In piedi sul parapetto basta un\'oscillazione per cadere. Se non ci arrivi, sposta il cestello.'), eff: 'niente' }] },
    { k: 'chiudi', nome: V('Rientra e chiudi'), sfida: V('Torna a terra e lascia la macchina chiusa e in ordine.'), inCesto: true, sguardi: true, situazione: 5,
      inizio: () => K.pronta({ a: 40 * RAD, l: 2.4, r: -16 * RAD }),
      passi: [
        Object.assign({ e: V('Lo sfilo è ancora lungo: se abbassi adesso lo sbraccio cresce e la macchina si inclina.'), eff: 'inclina' }, scendi[0]), scendi[1],
        Object.assign({ e: V('Il braccio non è ancora a riposo: resti agganciato e dentro il cestello.'), eff: 'niente' }, scendi[2]),
        { k: 'sgancia', c: [-0.98, -0.42, -0.62], t: V('Sgancia il cordino.'), p: V('Si fa solo adesso, con il braccio a riposo.'), fa(x, fine) { x.aggancia(false); attesa(500, fine); } },
        { k: 'esci', c: [0.98, -0.42, -0.62], t: V('Apri il cancelletto e scendi.'), p: V('Faccia verso il cestello, senza saltare.'), e: V('Sei ancora nel cestello: prima si scende, poi si chiude la macchina.'), fa(x, fine) { const s = A().s; s.cancello = 1; A().applica(); x.esci(); attesa(1200, () => { s.cancello = 0; A().applica(); fine(); }); } },
        { k: 'rientra', l: 'piedi', t: V('Rientra gli stabilizzatori e raccogli le piastre.'), p: V('Prima di partire nessun piede deve sporgere.'), e: V('Gli stabilizzatori sono ancora fuori: la macchina non può muoversi.'), eff: 'errore', fa(x, fine) { const s = A().s; K.metti({ chiave: 1, verde: false, testo: T_('Comandi: stabilizzatori') }); su().motore(2200); anima(2200, (u) => { s.gambe = [1, 1, 1, 1].map(() => 1 - u); s.su = 0.12 * cl(1 - u * 2.2); A().applica(); }, () => { s.piastre = false; A().applica(); K.metti({ piedi: [0, 0, 0, 0], testo: T_('Macchina chiusa') }); CVR.S.aggiornaOmbre(); fine(); }); } },
        { k: 'presaoff', l: 'cabina', t: V('Disinserisci la presa di forza.'), p: V('Se parti con la presa inserita suona l\'avvisatore.'), fa(x, fine) { K.metti({ presa: false, motore: false, testo: '' }); su().motore(-1); attesa(500, fine); } },
        { k: 'togli', l: 'cabina', t: V('Togli la chiave.'), p: V('Così nessuno usa la macchina senza permesso.'), fa(x, fine) { K.metti({ chiave: 0, alim: false }); su().aggancio(); attesa(400, fine); } },
        { k: 'registro', l: 'cabina', t: V('Scrivi le anomalie nel registro.'), p: V('Anche la più piccola si scrive e si dice al preposto.') }] }] };

  /* ---------- modulo 4: emergenze ---------- */
  const ALTO = { a: 42 * RAD, l: 2.6, r: 18 * RAD };
  const tT = { k: 'chiavet', l: 'quadro', t: V('Gira la chiave su Terra.'), p: V('Solo adesso i comandi passano dal cestello a te.'), e: V('La chiave è ancora su Cestello: i comandi a terra non rispondono.'), eff: 'errore', fa: chiave(3, T_('Comandi: terra')) };
  const E_SFILO = V('Lo sfilo è ancora lungo: se abbassi adesso lo sbraccio cresce e la macchina si inclina.');
  const M4 = { n: 4, nome: V('Emergenze'), procedure: [
    { k: 'malore', nome: V('Malore in quota'), sfida: V('Luca sta male nel cestello e non risponde. Sei tu la persona a terra.'), luca: 'ginocchio',
      inizio: () => K.pronta(ALTO),
      passi: [
        { k: 'chiama', l: 'voce', t: V('Chiama Luca e guarda se risponde.'), p: V('Se risponde può scendere da solo. Se non risponde tocca a te.') },
        { k: 'sos', l: 'paolo', t: V('Fai chiamare il 112.'), p: V('I soccorsi partono mentre tu fai scendere il cestello.'), e: V('Nessuno ha chiamato il 112: i soccorsi arrivano più tardi.') },
        { k: 'libera', l: 'area', t: V('Allontana tutti da sotto.'), p: V('Il cestello scende e sotto deve essere libero.'), e: V('Sotto il cestello c\'è ancora gente: la manovra si ferma.') },
        tT,
        { k: 'sfiloT', l: 'quadro', t: V('Rientra lo sfilo dai comandi a terra.'), p: V('Prima il peso torna vicino alla macchina, poi si scende.'), e: E_SFILO, eff: 'inclina', fa(x, fine) { muovi('l', 0, 3200, fine); } },
        { k: 'asseT', l: 'quadro', t: V('Riporta il braccio in asse.'), p: V('Il braccio va posato sul suo appoggio, dritto come il camion.'), e: V('Il braccio non è in asse: non può appoggiarsi e si ferma.'), eff: 'errore', fa(x, fine) { muovi('r', 0, 2200, fine); } },
        { k: 'giuT', l: 'quadro', t: V('Abbassa piano, guardando il cestello.'), p: V('Controlla che braccia e gambe restino dentro il parapetto.'), e: V('Il cestello è ancora in quota: Luca resta agganciato fino a terra.'), fa(x, fine) { muovi('a', 0, 3600, fine); } },
        { k: 'assisti', l: 'cesto', t: V('Assisti Luca e segui le indicazioni del 112.'), p: V('Si sgancia solo adesso, con il cestello a terra.'), fa(x, fine) { if (x.luca) x.luca.aggancia(false); attesa(700, fine); } }],
      falsi: [{ k: 'arrampica', l: 'cesto', dy: 0.5, t: T_('Arrampicati sul braccio per raggiungerlo.'), e: V('Se sali sul braccio puoi cadere anche tu. Il cestello si fa scendere dai comandi a terra.'), eff: 'niente' }] },
    { k: 'bloccata', nome: V('Macchina bloccata'), sfida: V('Il motore si è spento e Luca è fermo in quota. Fallo scendere.'), luca: 'fermo',
      inizio: () => K.pronta(Object.assign({}, ALTO, { r: 0 }), { motore: false, testo: T_('Motore spento') }),
      passi: [
        { k: 'parla', l: 'voce', t: V('Parla con chi è nel cestello.'), p: V('Resta agganciato e aspetta. In quota non si esce dal cestello.'), e: V('Luca non sa che cosa succede e prova a uscire dal cestello.') },
        { k: 'cause', l: 'quadro', t: V('Controlla funghi e carburante.'), p: V('A volte basta un fungo premuto o il gasolio finito.') },
        tT,
        { k: 'levap', l: 'cabina', t: V('Prendi la leva della pompa in cabina.'), p: V('Si sa prima dov\'è: in emergenza non si cerca.'), e: V('Manca la leva: senza, la pompa a mano non si muove.'), eff: 'errore' },
        { k: 'infila', l: 'pompa', t: V('Infila la leva nella pompa a mano.'), p: V('È accanto ai comandi degli stabilizzatori.'), e: V('La leva non è nella pompa: il braccio resta fermo.'), eff: 'errore', fa(x, fine) { K.leva.visible = true; su().aggancio(); attesa(500, fine); } },
        { k: 'pompal', l: 'pompa', t: V('Pompa e rientra lo sfilo.'), p: V('Lento e regolare. Prima lo sfilo, sempre.'), e: E_SFILO, eff: 'inclina', fa: pompa('l', 0, 3) },
        { k: 'pompaa', l: 'pompa', t: V('Pompa e abbassa il braccio.'), p: V('Con i comandi manuali le sicurezze elettroniche possono essere escluse: guarda sempre il cestello.'), e: V('Il cestello è ancora in quota: prima fai scendere Luca.'), eff: 'errore', fa: pompa('a', 0, 3) },
        { k: 'fuori', l: 'quadro', t: V('Metti la macchina fuori servizio.'), p: V('Cartello sui comandi, preposto avvisato, assistenza del costruttore.'), fa(x, fine) { K.fuori.visible = true; su().aggancio(); attesa(500, fine); } }],
      falsi: [{ k: 'lungobraccio', l: 'cesto', dy: 0.5, t: T_('Fai scendere Luca lungo il braccio.'), e: V('Uscire dal cestello in quota è il pericolo più grande. Si resta dentro, agganciati.'), eff: 'niente' }] },
    { k: 'inclina', nome: V('Allarme di inclinazione'), sfida: V('Sei in quota e l\'allarme suona: la macchina non è più in piano.'), inCesto: true, leve: true, allarme: true,
      inizio: () => { K.pronta({ a: 40 * RAD, l: 2.8, r: 0 }, { allarme: true, verde: false, testo: T_('Macchina non livellata') }); K.bolla(0.024, 0.012); A().mezzo.rotation.z = 0.7 * RAD; },
      passi: [
        { k: 'lascia', c: [-0.14, -0.30, -1.06], t: V('Fermati e lascia le leve.'), p: V('Un movimento sbagliato adesso peggiora la situazione.'), e: V('Hai mosso il braccio senza fermarti a capire: l\'inclinazione aumenta.'), eff: 'inclina' },
        { k: 'avvisaT', c: [-0.55, -0.02, -1.08], t: V('Avvisa Paolo a terra.'), p: V('Allontana tutti e guarda quale piede cede.') },
        { k: 'sfiloI', leve: [ZERO[0]], t: V('Rientra lo sfilo.'), p: V('Il peso torna verso il centro: è la manovra che aiuta di più. Non ruotare.'), e: V('Lo sfilo è ancora lungo: ruotare o abbassare adesso fa crescere l\'inclinazione.'), eff: 'inclina' },
        { k: 'giuI', leve: [ZERO[2]], t: V('Abbassa il braccio, piano.'), p: V('Movimenti lenti, uno alla volta, fino a riposo.'), e: V('Il braccio non è ancora a riposo: resti agganciato e dentro il cestello.'), eff: 'niente' },
        { k: 'esciI', c: [0.98, -0.42, -0.62], t: V('Sganciati e scendi.'), p: V('Solo con il cestello a terra.'), fa(x, fine) { x.aggancia(false); const s = A().s; s.cancello = 1; A().applica(); x.esci(); attesa(1200, () => { s.cancello = 0; A().applica(); fine(); }); } },
        { k: 'causa', l: 'piede', t: V('Non risalire: cerca la causa.'), p: V('Si cambia appoggio, si stabilizza di nuovo e si ripete la prova a vuoto.'), fa(x, fine) { K.metti({ allarme: false }); A().mezzo.rotation.z = 0; K.bolla(0, 0); attesa(500, fine); } }] }] };

  CVR.ScuolaModuli = { lista: [M1, M2, M3, M4], LUOGHI, muovi, ZERO };
})();
