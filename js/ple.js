/* Cantiere VR · La piattaforma autocarrata: macchina con parti mobili e i sei passi da fare in prima persona.
   Il cestello porta con sé il corsista: movimento lento, bordi scuriti, oppure a scatti. Contenuti: schema «PLE, uso in sicurezza». */
(function () {
  'use strict';
  const CVR = window.CVR, THREE = window.THREE, T_ = (x) => x, V = (x) => x;
  const P3 = (x, y, z) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180;
  const PIANO = -1.70, L0 = 4.60, PERNO = 1.95;           // piano del cestello sotto la punta, braccio chiuso, altezza del perno
  const PIEDI = [[1, 0.72], [1, -2.72], [-1, 0.72], [-1, -2.72]];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const P = (CVR.PLE = {});
  const setTimeout = CVR.attesa;   // qui le attese cadono se la partita ricomincia

  /* ---------- la macchina: gruppi e cinematica ---------- */
  let modelli = null;
  const mats = {};
  P.modelli = function (macchine) {
    modelli = CVR.Mezzi && CVR.Mezzi.ha('ple') ? null : {};   // null = parti della macchina nuova
    (macchine || []).forEach((m) => {
      const k = m.name; mats[k] = mats[k] || m.material; m.material = mats[k];
      (modelli[m.userData.parte] = modelli[m.userData.parte] || []).push(m);
    });
  };
  P.pezzo = function (nome) {   // copia di una parte, da mettere dove serve
    if (modelli === null && CVR.Mezzi && CVR.Mezzi.ha('ple')) return CVR.Mezzi.pezzo('ple', nome);
    const g = new THREE.Group();
    ((modelli && modelli[nome]) || []).forEach((m) => { const c = new THREE.Mesh(m.geometry, m.material); c.castShadow = c.receiveShadow = true; c.name = m.name; g.add(c); });
    return g;
  };
  class Macchina {
    constructor(x, z, cesto) {
      this.x = x; this.z = z; this.s = { gambe: [0, 0, 0, 0], su: 0, a: 0, l: 0, r: 0, cancello: 0 };
      const g = (this.g = new THREE.Group()); g.position.set(x, 0, z);
      this.mezzo = new THREE.Group(); g.add(this.mezzo); this.mezzo.add(P.pezzo('camion'));
      this.gambe = PIEDI.map(([s, dz]) => {
        const o = { perno: new THREE.Group(), trave: new THREE.Group(), piede: P.pezzo('piede'), piastra: P.pezzo('piastra') };
        o.perno.position.z = dz; if (s < 0) o.perno.rotation.y = Math.PI; o.trave.add(P.pezzo('trave'), o.piede); o.perno.add(o.trave); this.mezzo.add(o.perno);
        o.terra = new THREE.Group(); o.terra.position.z = dz; if (s < 0) o.terra.rotation.y = Math.PI; o.terra.add(o.piastra); g.add(o.terra);
        return o;
      });
      this.torretta = new THREE.Group(); this.torretta.add(P.pezzo('torretta')); this.mezzo.add(this.torretta);
      if (modelli === null) this.alza = ['cilB', 'cilS'].map((n) => { const q = P.pezzo(n); q.matrixAutoUpdate = false; this.torretta.add(q); return q; });
      this.braccio = new THREE.Group(); this.braccio.position.y = PERNO; this.torretta.add(this.braccio);
      this.b2 = P.pezzo('b2'); this.b3 = P.pezzo('b3'); this.braccio.add(P.pezzo('b1'), this.b2, this.b3);
      this.cesto = cesto || new THREE.Group(); this.cesto.add(P.pezzo('cestello'));
      this.cancello = P.pezzo('cancello'); this.cancello.position.set(0.80, 0, -0.32); this.cesto.add(this.cancello);
      this.applica();
    }
    /* punta del braccio nel mondo, per uno stato qualsiasi */
    punta(s) { const L = L0 + s.l, o = L * Math.cos(s.a); return P3(this.x - Math.sin(s.r) * o, PERNO + s.su + L * Math.sin(s.a), this.z - Math.cos(s.r) * o); }
    applica() {
      const s = this.s; this.mezzo.position.y = s.su;
      this.gambe.forEach((o, i) => {
        const q = s.gambe[i], f = clamp(q / 0.55, 0, 1), giu = clamp((q - 0.55) / 0.45, 0, 1);
        o.trave.position.x = -0.98 * (1 - f); o.piede.position.y = 0.40 - 0.34 * giu - s.su; o.piastra.visible = s.piastre === undefined ? q > 0.02 : s.piastre;
      });
      this.torretta.rotation.y = s.r; this.braccio.rotation.x = s.a; this.b2.position.z = -s.l / 2; this.b3.position.z = -s.l;
      if (this.alza) { const c = Math.cos(s.a), q = Math.sin(s.a), a = P3(0, 1.42, -0.27), b = P3(0, PERNO - 0.225 * c + q, -0.225 * q - c), { verso } = CVR.Mezzi.attrezzi; this.alza[0].matrix.copy(verso(a, b)); this.alza[1].matrix.copy(verso(b, a)); this.alza.forEach((g) => { g.matrixWorldNeedsUpdate = true; }); }
      this.cesto.position.copy(this.punta(s)); this.cancello.rotation.y = s.cancello * 1.45;
    }
    dentro(dx, dz) { const c = this.cesto.position; return P3(c.x + (dx || 0), c.y + PIANO + 0.025, c.z - 0.45 + (dz || 0)); }
    ancora() { const c = this.cesto.position; return P3(c.x - 0.74, c.y - 0.77, c.z - 0.55); }
  }
  P.Macchina = Macchina;

  /* ---------- testi dei sei passi ---------- */
  const PASSI = [
    { nome: T_('Prepara'), segni: [
      { k: 'alto', t: T_('Guarda in alto: linee e ostacoli'), p: [0.6, 1.75, 10.6], v: V('Sopra la macchina il cielo è libero. La linea elettrica è dall\'altra parte della strada, a più di sette metri.') },
      { k: 'terreno', t: T_('Guarda il terreno'), p: [0.3, 1.35, 5.2], v: V('Ghiaia compatta e in piano: nessun tombino, nessuno scavo vicino agli stabilizzatori.') },
      { k: 'terra', t: T_('Accordati con chi resta a terra'), p: [6.1, 2.15, 5.7], v: V('Paolo resta a terra: conosce i segnali e i comandi di emergenza.') }],
      stop: [V('La linea elettrica passa vicino alla zona di lavoro e nessuno sa a che tensione è.'), V('Se la tensione non è nota servono almeno sette metri. Se non ci sono, non si lavora.')],
      ok: [V('Il cielo è libero, il terreno tiene e la persona a terra è pronta.'), V('Spazio, terreno e persona a terra sono a posto.')] },
    { nome: T_('Controlla'), segni: [
      { k: 'perdite', t: T_('Cerca perdite e crepe'), p: [1.2, 1.5, 6.6], v: V('Nessuna perdita di olio, nessuna crepa. Ruote, cavi e piastre sono integri.') },
      { k: 'fungo', t: T_('Prova il pulsante di emergenza'), p: [4.75, 1.95, 7.9], v: V('Il fungo rosso ferma tutti i movimenti: funziona.') },
      { k: 'discesa', t: T_('Prova la discesa di emergenza'), p: [4.85, 1.6, 6.9], v: V('La discesa di emergenza funziona. Si prova da terra, con il cestello vuoto.') },
      { k: 'cesto', t: T_('Controlla parapetto, cancelletto e ancoraggio'), p: [4.7, 1.6, 1.8], v: V('Il parapetto è completo, il cancelletto si chiude e il punto di ancoraggio è saldo.') }],
      stop: [V('Sotto il braccio c\'è una goccia d\'olio fresco, ma la macchina si muove lo stesso.'), V('Una perdita è un difetto. La macchina resta a terra e si avvisa il preposto.')],
      ok: [V('I comandi rispondono, l\'allarme suona e il parapetto è completo.'), V('Il controllo prima dell\'uso è passato.')] },
    { nome: T_('Posiziona'), segni: [
      { k: 'g0', t: T_('Piastra e stabilizzatore'), p: [5.6, 1.3, 7.72], v: V('Prima la piastra, poi il piede al centro.') },
      { k: 'g1', t: T_('Piastra e stabilizzatore'), p: [5.6, 1.3, 4.28], v: '' },
      { k: 'g2', t: T_('Piastra e stabilizzatore'), p: [0.4, 1.3, 7.72], v: '' },
      { k: 'g3', t: T_('Piastra e stabilizzatore'), p: [0.4, 1.3, 4.28], v: '' },
      { k: 'bolla', t: T_('Guarda la bolla'), p: [4.85, 2.05, 7.3], dopo: 4, v: V('La bolla è al centro e tutti i piedi premono: la macchina è stabile.') }],
      stop: [V('Uno dei quattro piedi affonda di qualche centimetro nella ghiaia.'), V('Se un piede affonda la macchina può ribaltarsi. Si rientra e si cambia appoggio.')],
      ok: [V('I quattro piedi premono sulle piastre, la bolla è al centro e nessun allarme suona.'), V('La macchina è in piano e ben appoggiata.')] },
    { nome: T_('Agganciati'), segni: [
      { k: 'sali', t: T_('Sali nel cestello'), p: [4.7, 1.6, 1.8], v: '' },
      { k: 'chiudi', t: T_('Chiudi il cancelletto'), c: [0.98, -0.42, -0.62], liv: 'cestello', dopo: 1, v: V('Cancelletto chiuso.') },
      { k: 'aggancia', t: T_('Aggancia il cordino al punto del cestello'), c: [-0.98, -0.42, -0.62], liv: 'cestello', dopo: 2, v: '' }],
      stop: [V('Siete in due con gli attrezzi e pesate 215 chili. La targa del cestello dice 200.'), V('Nel conto della portata entrano le persone, gli attrezzi e i materiali.')],
      ok: [V('Sei solo e con gli attrezzi pesi 95 chili. La targa del cestello dice 200.'), V('Sei dentro la portata indicata sulla targa.')] },
    { nome: T_('Manovra e lavora'), segni: [
      { k: 'staffa', t: T_('Stringi la staffa della gronda'), m: 'lavoro', liv: 'cestello', v: V('Staffa stretta: il lavoro è fatto, con i piedi sul piano e senza sporgersi.') }],
      stop: [V('Il vento rinforza: l\'anemometro segna 14 metri al secondo e il limite di questa macchina è 12,5.'), V('Sopra il limite del costruttore si riporta il cestello a terra.')],
      ok: [V('Si alza una brezza: l\'anemometro segna 4 metri al secondo e il limite di questa macchina è 12,5.'), V('Il vento è sotto il limite del costruttore.')] },
    { nome: T_('Scendi e chiudi'), segni: [
      { k: 'sgancia', t: T_('Sgancia il cordino'), c: [-0.98, -0.42, -0.62], liv: 'cestello', v: V('Cordino sganciato: si fa solo adesso, con il braccio a riposo.') },
      { k: 'esci', t: T_('Apri il cancelletto e scendi'), c: [0.98, -0.42, -0.62], liv: 'cestello', dopo: 1, v: '' },
      { k: 'rientra', t: T_('Rientra gli stabilizzatori'), p: [5.6, 1.4, 4.4], dopo: 2, v: V('Stabilizzatori rientrati e piastre raccolte.') },
      { k: 'chiave', t: T_('Togli la chiave'), p: [4.8, 1.8, 7.7], dopo: 3, v: V('Chiave tolta: nessuno può usare la macchina senza averne il permesso.') },
      { k: 'registro', t: T_('Segna il controllo nel registro'), p: [4.7, 1.6, 9.4], dopo: 4, v: V('Registro compilato: anche la più piccola anomalia si scrive e si dice al preposto.') }],
      stop: [V('Il cestello è a un metro da terra. Un collega ti dice di saltare giù, così fate prima.'), V('Dal cestello si esce solo quando il braccio è a riposo.')],
      ok: [V('Il cestello è a un metro da terra. Sotto non c\'è nessuno e Paolo ti fa segno di scendere.'), V('Sotto è libero e la persona a terra ti guida.')] }
  ];
  const LEVE = [
    { k: 'a', nome: T_('Braccio'), piu: 'su', meno: 'giu', max: 0.45 },
    { k: 'l', nome: T_('Sfilo'), piu: 'avanti', meno: 'dietro', max: 0.42 },
    { k: 'r', nome: T_('Rotazione'), piu: 'sinistra', meno: 'destra', max: 0.36 }
  ];
  const SGUARDI = {
    su: { t: V('Prima guarda in alto, poi sali.'), ok: (d) => d.y > 0.24 },
    giu: { t: V('Prima guarda in basso, poi scendi.'), ok: (d) => d.y < -0.34 },
    avanti: { t: V('Prima guarda davanti, verso la facciata.'), ok: (d) => d.z < -0.45 },
    dietro: { t: V('Prima guarda dietro o in basso, poi rientra.'), ok: (d) => d.z > 0.2 || d.y < -0.45 },
    sinistra: { t: V('Prima guarda a sinistra, poi ruota.'), ok: (d) => d.x < -0.32 },
    destra: { t: V('Prima guarda a destra, poi ruota.'), ok: (d) => d.x > 0.32 }
  };
  const LAVORO = { a: 37.2 * RAD, l: 5.35, r: 11.5 * RAD };   // cestello alla staffa allentata
  P.LAVORO = LAVORO; P.PASSI = PASSI;
  P.scuola = null;   // la scuola guida (js/scuola.js) mette qui le sue regole: limiti, arrivi, leva guidata, testo del quadro

  /* Partita facile: gli stessi sei passi, con meno tocchi e una leva alla volta */
  const FACILI = [['alto', 'terra'], ['fungo', 'cesto'], ['g0', 'bolla'], ['sali', 'chiudi', 'aggancia'], ['staffa'], ['sgancia', 'esci', 'rientra', 'chiave']];
  const FRASI = {
    '0alto': V('Guarda in alto: linee elettriche e ostacoli.'), '0terra': V('Accordati con Paolo, che resta a terra.'), '1fungo': V('Prova il pulsante di emergenza.'), '1cesto': V('Controlla il cestello.'),
    '2g0': V('Metti le piastre e abbassa gli stabilizzatori.'), '2bolla': V('Guarda la bolla: è al centro?'), '3sali': V('Sali nel cestello.'), '3chiudi': V('Chiudi il cancelletto.'), '3aggancia': V('Aggancia il cordino.'),
    '4staffa': V('Stringi la staffa.'), '5sgancia': V('Sgancia il cordino.'), '5esci': V('Apri il cancelletto e scendi.'), '5rientra': V('Rientra gli stabilizzatori.'), '5chiave': V('Togli la chiave.')
  };
  const GUARDA = { su: [V('Prima guarda in alto.'), 0, 2.4, -2.2], giu: [V('Prima guarda in basso.'), 0.75, -1.5, -0.6], avanti: [V('Guarda la facciata.'), 0, 0.1, -2.6], dietro: [V('Prima guarda in basso.'), 0.75, -1.5, -0.4], sinistra: [V('Prima guarda a sinistra.'), -2.4, 0, -1.2], destra: [V('Prima guarda a destra.'), 2.4, 0, -1.2] };
  const MOSSE = {
    pc: { a1: V('Tieni premuta la freccia in alto del Braccio.'), 'a-1': V('Tieni premuta la freccia in basso del Braccio.'), l1: V('Tieni premuta la freccia in alto dello Sfilo.'), 'l-1': V('Tieni premuta la freccia in basso dello Sfilo.'), r1: V('Tieni premuta la freccia a sinistra della Rotazione.'), 'r-1': V('Tieni premuta la freccia a destra della Rotazione.') },
    vr: { a1: V('Afferra la leva accesa e spingila in avanti: sali.'), 'a-1': V('Afferra la leva accesa e tirala verso di te: scendi.'), l1: V('Afferra la leva accesa e spingila in avanti: ti avvicini.'), 'l-1': V('Afferra la leva accesa e tirala verso di te: rientri.'), r1: V('Afferra la leva accesa e spostala a sinistra.'), 'r-1': V('Afferra la leva accesa e spostala a destra.') }
  };
  const facile = () => !!CVR.facileOra;
  const segniDi = (i) => (facile() ? PASSI[i].segni.filter((d) => FACILI[i].includes(d.k)) : PASSI[i].segni);
  /* la leva da usare adesso, con il verso e il punto in cui si ferma da sola */
  function giusta() {
    if (!P.manovra) return null;
    const lista = P.passo === 4 ? [[0, LAVORO.a], [1, LAVORO.l], [2, LAVORO.r]] : [[1, 0], [2, 0], [0, 0]];
    for (const [i, x] of lista) { const d = x - A.s[LEVE[i].k]; if (Math.abs(d) > 1e-4) return { i, v: Math.sign(d), x }; }
    return null;
  }
  P.guidaLeva = function (g) {   // frase e punto per la leva da usare adesso (partita facile e scuola guida)
    const d = LEVE[g.i], sg = g.v > 0 ? d.piu : d.meno, visto = attiva === d.k + g.v || CVR.tempo - (P.visto[sg] || -1e9) < 11000, c = A.cesto.position;
    if (!visto) { const w = GUARDA[sg]; return { k: 'sguardo-' + d.k + g.v, frase: w[0], pos: P3(c.x + w[1], c.y - 0.1 + w[2], c.z - 0.45 + w[3]), fermo: true, subito: true }; }
    return { k: 'leva-' + d.k + g.v, frase: MOSSE[M().desktop ? 'pc' : 'vr'][d.k + g.v], pos: M().desktop ? P3(c.x + 0.05 - 0.2 + g.i * 0.2 + (g.i === 2 ? -0.045 * g.v : 0), c.y + PIANO + 0.985 + (g.i === 2 ? -0.02 : g.v * 0.02 - 0.02), c.z - 0.84) : leve[g.i].g.getWorldPosition(P3()).add(P3(0, 0.15, 0)), piccolo: true, subito: true };
  };
  /* che cosa fare adesso, per la guida */
  P.compito = function () {
    if (!P.attiva || P.passo < 0) return null;
    const sotto = t('Passo {n} di 6 · {x}', { n: P.passo + 1, x: t(PASSI[P.passo].nome) });
    if (P.manovra) {
      const g = giusta(); if (!g) return null;
      return Object.assign(P.guidaLeva(g), { sotto });
    }
    const d = segniDi(P.passo).find((x) => !fatto(P.passo, x)), s = d && segni[P.passo + d.k]; if (!s || !s.el.object3D.visible) return null;
    return { k: P.passo + d.k, frase: FRASI[P.passo + d.k], pos: s.el.object3D.getWorldPosition(P3()).add(P3(0, d.c ? 0 : 0.02, 0)), piccolo: !!d.c || d.m === 'lavoro', subito: !!d.c || d.m === 'lavoro', sotto };
  };

  /* ---------- partita ---------- */
  const G = () => CVR.Gioco, M = () => CVR.Mov, t = (x, v) => CVR.t(x, v);
  const segni = {};
  let A = null, el = null, quadro = null, leve = null, meta = null, bolla = null, fungo = null;
  P.passo = -1; P.attiva = false;

  /* chiamata dalla scena: la macchina del corsista, con leve, quadro e bolla */
  P.costruisci = function (h, x, z) {
    el = document.createElement('a-entity'); CVR.scena.appendChild(el);
    A = P.A = new Macchina(x, z, el.object3D); h.root.add(A.g);
    const nero = new THREE.MeshLambertMaterial({ color: 0x1d2024 }), rosso = new THREE.MeshLambertMaterial({ color: 0xc62020 }), arancio = new THREE.MeshLambertMaterial({ color: 0xe8711a }); P.matLeve = { arancio, acceso: new THREE.MeshBasicMaterial({ color: 0xffa02a, fog: false }), spento: new THREE.MeshLambertMaterial({ color: 0x5b6066 }) };
    const targaEl = document.createElement('a-entity'); el.appendChild(targaEl); targaEl.object3D.position.set(0.05, PIANO + 0.985, -0.855); targaEl.object3D.rotation.x = -0.75;
    P.targa = document.createElement('canvas'); P.targa.width = 768; P.targa.height = 220; P.targaTx = new THREE.CanvasTexture(P.targa); P.targaTx.colorSpace = THREE.SRGBColorSpace; P.targaTx.anisotropy = 8;
    targaEl.object3D.add(new THREE.Mesh(new THREE.PlaneGeometry(0.60, 0.172), new THREE.MeshBasicMaterial({ map: P.targaTx })));
    leve = LEVE.map((d, i) => {
      const g = new THREE.Group(); g.position.set(-0.15 + i * 0.2, PIANO + 1.13, -1.0); g.rotation.order = 'YXZ';
      const asta = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.13, 8).translate(0, 0.065, 0), nero), pomo = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 10).translate(0, 0.14, 0), arancio);
      g.add(asta, pomo); el.object3D.add(g);
      const o = { d, g, pomo, val: 0, vel: 0 };
      // frecce disegnate sul quadro: sul computer si tengono premute
      [1, -1].forEach((s) => {
        const e = CVR.S.zona('LEVA', i === 2 ? 0.08 : 0.15, i === 2 ? 0.11 : 0.052, 0.03, i === 2 ? s * -0.045 + 0.2 : -0.2 + i * 0.2, i === 2 ? -0.028 : s * 0.028 - 0.028, 0.012, 0, targaEl);
        e.addEventListener('mousedown', () => { if (M().desktop && P.manovra) { o.val = s; o.mouse = true; } });
      });
      o.zona = CVR.S.zona('LEVA', 0.13, 0.2, 0.12, g.position.x, g.position.y + 0.1, g.position.z, 0, el); o.zona.dataset.leva = i;
      return o;
    });
    window.addEventListener('mouseup', () => leve.forEach((o) => { if (o.mouse) { o.mouse = false; o.val = 0; } }));
    const TASTI = { ArrowUp: [0, 1], ArrowDown: [0, -1], w: [1, 1], s: [1, -1], a: [2, 1], d: [2, -1] };
    window.addEventListener('keydown', (e) => { const x = TASTI[e.key]; if (x && P.manovra && M().desktop) { leve[x[0]].val = x[1]; e.preventDefault(); } });
    window.addEventListener('keyup', (e) => { const x = TASTI[e.key]; if (x) leve[x[0]].val = 0; });
    // bolla di livello e fungo rosso sul quadro a terra
    bolla = new THREE.Group(); bolla.position.set(1.0, 1.66, 0.44); bolla.rotation.set(0, 0, -0.9);
    const disco = (r, y, c) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.012, 24).translate(0, y, 0), new THREE.MeshLambertMaterial({ color: c })); bolla.add(m); return m; };
    disco(0.085, 0, 0x22262b); disco(0.072, 0.004, 0x9fd84a); const an = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.003, 6, 24).rotateX(Math.PI / 2).translate(0, 0.012, 0), nero); bolla.add(an); bolla.aria = disco(0.022, 0.006, 0xf4ffd8); A.mezzo.add(bolla);
    fungo = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.03, 0.03, 16).rotateZ(-Math.PI / 2), rosso); fungo.position.set(1.035, 1.42, 0.72); A.mezzo.add(fungo);
    // punto di lavoro: sagoma trasparente del cestello
    meta = new THREE.Group(); const mm = new THREE.MeshBasicMaterial({ color: 0xE8711A, transparent: true, opacity: 0.22, depthWrite: false });
    const sc = new THREE.Mesh(new THREE.BoxGeometry(1.66, 1.14, 1.0).translate(0, PIANO + 0.57, -0.63), mm); meta.add(sc, new THREE.LineSegments(new THREE.EdgesGeometry(sc.geometry), new THREE.LineBasicMaterial({ color: 0xE8711A })));
    meta.position.copy(A.punta(Object.assign({}, A.s, LAVORO, { su: 0.12 }))); meta.visible = false; h.root.add(meta);
    Object.assign(P, { bolla, fungo, meta, el, leve, sposta, anima, mostra, ferma: fermo, quadro: () => quadro, scriviTarga: disegnaTarga, testoModo });
    CVR.anima(tick);
  };
  /* segnali: si creano con gli altri, quando il corsista entra */
  P.creaSegnali = function (add, S) {
    const sg = (k, testo, pos, azione, genitore, largo) => {
      const s = new CVR.Segnale({ testo: t(testo), pos, azione, colore: '#E8711A', genitore, larghezza: largo || 0.7 }); s.it = testo; s.livelloSegnale = '-'; s.chiave = k; M().segnali.push(s); segni[k] = s; return s;
    };
    if (!CVR.Cantiere.scuola) PASSI.forEach((p, i) => p.segni.forEach((d) => {
      const pos = d.c ? P3(...d.c) : d.m === 'lavoro' ? P3(...S.staffa).add(P3(0, -0.72, -0.45)) : P3(...d.p);
      sg(i + d.k, d.t, pos, () => tocca(i, d), d.c ? el : null, d.t.length > 30 ? 0.85 : 0.62);
    }));
    sg('modo', T_('Passa agli scatti'), P3(0.95, PIANO + 1.32, -0.62), () => { P.scatti = !P.scatti; CVR.scriviLocale('cvr_ple_scatti', P.scatti); CVR.Suoni.clic(); testoModo(); }, el, 0.36);
    P.scatti = CVR.leggiLocale('cvr_ple_scatti', false); testoModo();
    quadro = new CVR.Pannello({ larghezza: 0.46, altezza: 0.3, px: 640, genitore: el });
    quadro.el.object3D.position.set(0.42, PIANO + 1.40, -1.10); quadro.el.object3D.rotation.x = -0.32; quadro.nascondi();
  };
  function disegnaTarga() {
    const c = P.targa.getContext('2d'), W = 768; c.fillStyle = '#16181c'; c.fillRect(0, 0, W, 220); c.textAlign = 'center';
    const tri = (x, y, r, a) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 1.15, r * 0.8); c.lineTo(-r * 1.15, r * 0.8); c.closePath(); c.fill(); c.restore(); };
    LEVE.forEach((d, i) => {
      const x = 128 + i * 256; c.strokeStyle = '#4a5058'; c.lineWidth = 3; c.strokeRect(x - 118, 8, 236, 204); c.fillStyle = '#ff9a4d'; let f = 34; c.font = `800 ${f}px Montserrat, Arial`; const n = t(d.nome); while (c.measureText(n).width > 218 && f > 16) c.font = `800 ${--f}px Montserrat, Arial`; c.fillText(n, x, 50);
      c.fillStyle = '#fff'; if (i < 2) { tri(x, 106, 24, 0); tri(x, 176, 24, Math.PI); } else { tri(x - 56, 144, 28, -Math.PI / 2); tri(x + 56, 144, 28, Math.PI / 2); }
    }); P.targaTx.needsUpdate = true;
  }
  function testoModo() { const s = segni.modo; if (!s) return; s.it = P.scatti ? T_('Passa al movimento lento') : T_('Passa agli scatti'); s.mostrato = t(s.it); s.testo(s.mostrato); }

  P.azzera = function () {
    if (!A) return;
    P.passo = -1; P.attiva = P.manovra = P.ritorno = false; P.fatti = {}; P.fermate = { giuste: 0, fatte: 0 }; P.mosse = { bene: 0, senza: 0 }; P.squadra = null; P.visto = {}; P.chiesto = {};
    Object.assign(A.s, { gambe: [0, 0, 0, 0], su: 0, a: 0, l: 0, r: 0, cancello: 0 }); A.applica(); leve.forEach((o) => { o.val = o.vel = 0; o.mano = null; }); if (G().vignetta) G().vignetta(false);
    meta.visible = false; bolla.aria.position.set(0.03, 0, 0.022); if (quadro) quadro.nascondi(); mostra(); if (CVR.Cantiere.sito.staffa) CVR.Cantiere.sito.staffa(false);
  };
  P.inizio = function () { const g0 = segni['2g0']; g0.it = facile() ? T_('Piastre e stabilizzatori') : T_('Piastra e stabilizzatore'); g0.mostrato = t(g0.it); g0.testo(g0.mostrato); disegnaTarga(); testoModo(); P.attiva = true; P.passo = 0; mostra(); };
  /* dopo il giro la macchina passa alla squadra: stabilizzata, braccio a riposo */
  P.allaSquadra = function () {
    P.attiva = P.manovra = false; P.passo = -1; meta.visible = false; quadro && quadro.nascondi(); G().vignetta(false);
    Object.assign(A.s, { gambe: [1, 1, 1, 1], su: 0.12, a: 0, l: 0, r: 0, cancello: 1 }); A.applica(); bolla.aria.position.set(0, 0, 0); mostra(); CVR.S.aggiornaOmbre();
  };
  P.testoMeta = () => (P.passo < 0 ? t(CVR.Cantiere.x.metaDa) : t('PLE · passo {n} di 6: {x}', { n: P.passo + 1, x: t(PASSI[P.passo].nome) }));
  P.riassunto = () => (P.fermate && P.fermate.fatte ? `PLE: decisioni ${P.fermate.giuste}/${P.fermate.fatte}, sguardi ${P.mosse.bene}/${P.mosse.bene + P.mosse.senza}` : '');

  const fatto = (i, d) => !!P.fatti[i + d.k];
  function mostra() {
    if (!Object.keys(segni).length) return;
    Object.values(segni).forEach((s) => { s.livelloSegnale = '-'; });
    if (P.attiva && P.passo >= 0) {
      const p = PASSI[P.passo], n = p.segni.filter((d) => fatto(P.passo, d)).length;
      const pronti = P.passo === 4 ? P.alLavoro : P.passo === 5 ? P.aRiposo : true;
      if (pronti && facile()) { const d = segniDi(P.passo).find((x) => !fatto(P.passo, x)); if (d) segni[P.passo + d.k].livelloSegnale = d.liv || 'terra'; }
      else if (pronti) p.segni.forEach((d) => { if (!fatto(P.passo, d) && n >= (d.dopo || 0)) segni[P.passo + d.k].livelloSegnale = d.liv || 'terra'; });
    }
    if (segni.modo && P.manovra) segni.modo.livelloSegnale = 'cestello';
    M().aggiornaSegnali();
  }
  const anima = (ms, fn, fine) => { let u = 0; const n = CVR.partita; CVR.anima((dt) => { if (n !== CVR.partita) return false; u = Math.min(1, u + dt / ms); fn(u * u * (3 - 2 * u)); if (u >= 1) { if (fine) fine(); return false; } return true; }); };
  function tocca(i, d) {
    if (!P.attiva || P.passo !== i || fatto(i, d) || G().pannelloAperto || G().fase !== 'giro') return;
    const s = A.s, g = M();
    if (!d.liv) { const q = P3(); g.piedi(q); if (Math.hypot(q.x - d.p[0], q.z - d.p[2]) > 5.2) { if (facile()) { const v = CVR.Guida.vicino(P3(...d.p), q); if (v) { CVR.Guida.spostato = true; g.vai('terra', v, P3(...d.p)); return; } } G().avviso(T_('Avvicinati alla macchina.'), null, 1700); return; } }
    P.fatti[i + d.k] = true; CVR.Suoni.ok(); CVR.vibra(CVR.manoDominante, 0.7, 70);
    if (d.v) G().avviso(d.v, true, 3600);
    let dopo = 900;
    if (d.k === 'g0' && facile()) { CVR.Suoni.motore(2600); anima(2600, (u) => { s.gambe = [u, u, u, u]; s.su = 0.12 * clamp((u - 0.55) / 0.45, 0, 1); A.applica(); }, () => CVR.S.aggiornaOmbre()); dopo = 2700; }
    else if (/^g\d$/.test(d.k)) { const n = +d.k[1]; CVR.Suoni.motore(1500); anima(1500, (u) => { s.gambe[n] = u; if (P.passo === 2) { const m = Math.min(...s.gambe); s.su = 0.12 * clamp((m - 0.55) / 0.45, 0, 1); } A.applica(); }, () => CVR.S.aggiornaOmbre()); dopo = 1600; }
    if (d.k === 'bolla') anima(1600, (u) => { bolla.aria.position.set(0.03 * (1 - u), 0, 0.022 * (1 - u)); });
    if (d.k === 'fungo') anima(500, (u) => { fungo.position.x = 1.035 - Math.sin(u * Math.PI) * 0.018; });
    if (d.k === 'cesto') anima(1600, (u) => { s.cancello = Math.sin(u * Math.PI); A.applica(); });
    if (d.k === 'sali') { s.cancello = 1; A.applica(); const q = A.dentro(); g.vai('cestello', q, q.clone().add(P3(0, 1.4, -3))); dopo = 500; }
    if (d.k === 'chiudi') { CVR.Suoni.aggancio(); anima(700, (u) => { s.cancello = 1 - u; A.applica(); }); }
    if (d.k === 'aggancia') {
      CVR.giocatoreAgganciato = true; G().agganciato = true; CVR.Suoni.aggancio();
      const sp = CVR.Dati.campo(CVR.Cantiere.idGate, 'Spiegazione breve') || CVR.Cantiere.x.gateOk; G().avviso(sp, true, 4200); dopo = 2400;
    }
    if (d.k === 'staffa') { CVR.Cantiere.sito.staffa(true); CVR.Suoni.aggancio(); dopo = 2600; }
    if (d.k === 'sgancia') { CVR.giocatoreAgganciato = false; CVR.Suoni.aggancio(); }
    if (d.k === 'esci') { s.cancello = 1; A.applica(); CVR.giocatoreAgganciato = false; g.vai('terra', P3(A.x + 1.75, 0, A.z - 5.2), P3(A.x, 1.2, A.z - 1)); setTimeout(() => { s.cancello = 0; A.applica(); }, 1200); }
    if (d.k === 'rientra') { CVR.Suoni.motore(1900); anima(1900, (u) => { s.gambe = [1 - u, 1 - u, 1 - u, 1 - u]; s.su = 0.12 * clamp(1 - u * 2.2, 0, 1); A.applica(); }, () => CVR.S.aggiornaOmbre()); }
    mostra(); G().aggiornaCartellina();
    if (segniDi(i).every((x) => fatto(i, x))) setTimeout(() => (i === 5 ? fine() : decisione(i)), dopo + (d.v ? 1700 : 300));
  }
  const vivo = () => G().fase === 'giro' && P.attiva;
  /* «Fermati se»: una situazione, due strade. Metà delle volte è giusto fermarsi, metà andare avanti */
  function decisione(i) {
    if (!vivo()) return;
    if (G().pannelloAperto) { setTimeout(() => decisione(i), 900); return; }
    const p = PASSI[i], ferma = P.forza ? P.forza === 'stop' : Math.random() < 0.55, c = ferma ? p.stop : p.ok;
    if (i === 4) CVR.Suoni.raffica();
    G().apri({
      blocchi: [{ tipo: 'etichetta', t: t('PLE · passo {n} di 6: {x}', { n: i + 1, x: t(p.nome) }) }, { tipo: 'titolo', t: t('Che cosa fai?') }, G().testoV(c[0]),
        { tipo: 'bottoni', colonne: 2, alto: 1.4, voci: [{ id: 'stop', t: t('Mi fermo') }, { id: 'ok', t: t('Vado avanti') }] }],
      azione: (id) => {
        const bene = (id === 'stop') === ferma; P.fermate.fatte++; if (bene) P.fermate.giuste++;
        if (bene) CVR.Suoni.ok(); else CVR.Suoni.no();
        const x = ferma ? (bene ? V('Giusto fermarsi.') : V('Qui bisognava fermarsi.')) : (bene ? V('Giusto andare avanti.') : V('Qui si poteva andare avanti.'));
        G().apri({ blocchi: [{ tipo: 'esito', ok: bene, t: t(x), v: x }, G().testoV(c[1])].concat(ferma ? [{ tipo: 'testo', t: t(T_('Qui la situazione viene sistemata, poi si prosegue.')), dim: 0.9, colore: CVR.COL.grigio }] : [], [{ tipo: 'bottoni', voci: [{ id: 'ok', t: t('Avanti'), stile: 'primario' }] }]), azione: () => { G().chiudi(); prossimo(i); } });
      }
    });
  }
  function prossimo(i) {
    if (i === 4) { P.passo = 5; P.manovra = P.ritorno = true; P.aRiposo = false; meta.visible = false; spiega(true); } else if (i === 5) { P.manovra = true; } else {
      P.passo = i + 1; if (P.passo === 4) { P.manovra = true; P.ritorno = P.alLavoro = false; meta.visible = true; spiega(false); }
    }
    mostra(); G().aggiornaCartellina(); aggiornaQuadro(true);
  }
  function spiega(giu) {
    if (facile()) return;   // ci pensa la frase in alto, una leva alla volta
    const x = giu ? V('Ora si scende. Prima rientra lo sfilo, poi riporta il braccio in asse e abbassalo fino a riposo.') : V('Sulle leve la manovra è dolce. Prima alza il braccio, poi allunga lo sfilo e ruota verso la sagoma arancione.');
    const y = V('Prima di ogni movimento guarda dove vai: se non guardi, la leva non parte.');
    const z = M().desktop ? T_('Tieni premute le frecce bianche sul quadro, oppure i tasti freccia per il braccio, W e S per lo sfilo, A e D per la rotazione. Trascina il mouse per guardare.') : T_('Afferra una leva con il grilletto e sposta la mano: in avanti per salire o allungare, indietro per tornare, di lato per ruotare. Se lasci, si ferma.');
    G().apri({ blocchi: [{ tipo: 'etichetta', t: t('PLE · passo {n} di 6: {x}', { n: P.passo + 1, x: t(PASSI[P.passo].nome) }) }, G().testoV(x), G().testoV(y), { tipo: 'esito', ok: null, t: t(z) }, { tipo: 'bottoni', voci: [{ id: 'ok', t: t('Ho capito'), stile: 'primario' }] }], azione: () => { G().chiudi(); aggiornaQuadro(true); } });
  }
  function fine() {
    if (!vivo()) return;
    if (G().pannelloAperto) { setTimeout(fine, 900); return; }
    P.attiva = false; P.passo = -1; mostra(); G().tetto = true; G().aggiornaCartellina(); CVR.Suoni.trovato(); if (facile()) return G().verificaFineGiro();
    const f = P.fermate, m = P.mosse, x = f.giuste === f.fatte ? V('Sei passi completi, nell\'ordine giusto. È lo stesso schema che trovi sulla macchina, ogni giorno.') : V('Sei passi completi. Rileggi sullo schema le situazioni in cui ci si ferma: sono quelle che contano di più.');
    G().apri({ blocchi: [{ tipo: 'etichetta', t: t('La tua PLE') }, { tipo: 'titolo', t: t('Macchina chiusa e in ordine') }, { tipo: 'dati', coppie: [
      [t('Fermarsi o andare avanti: scelte giuste'), `${f.giuste} ${t('su')} ${f.fatte}`, f.giuste === f.fatte ? CVR.COL.verde : CVR.COL.arancio],
      [t('Movimenti iniziati guardando prima'), `${m.bene} ${t('su')} ${m.bene + m.senza}`, m.senza ? CVR.COL.arancio : CVR.COL.verde]] }, G().testoV(x), { tipo: 'bottoni', voci: [{ id: 'ok', t: t('Avanti'), stile: 'primario' }] }], azione: () => { G().chiudi(); G().verificaFineGiro(); } });
  }

  /* ---------- manovra ---------- */
  const dir = P3(), q = P3(), b0 = P3(), ultimo = {};
  function limite(s, k, v) {
    if (P.scuola) return P.scuola.limite(s, k, v);
    const p = A.punta(s), fronte = p.z - 1.13, sb = (L0 + s.l) * Math.cos(s.a);
    if (k !== 'a' && s.a < 19.5 * RAD && v > 0 && k === 'l') return V('Prima alza il braccio di almeno venti gradi, poi allunga.');
    if (k === 'r' && s.a < 19.5 * RAD) return Math.abs(s.r) < Math.abs(A.s.r) ? '' : V('Prima alza il braccio, poi ruota.');
    if (k === 'a' && v < 0 && s.l > 0.25) { if (P.ritorno) return V('Prima rientra lo sfilo: con lo sbraccio lungo la macchina è meno stabile.'); }
    if (k === 'a' && v < 0 && s.a < 12 * RAD && Math.abs(s.r) > 1.6 * RAD) return V('Riporta il braccio in asse con il camion prima di posarlo.');
    if (fronte < -2.36) return V('Fermo: il cestello sta per toccare la facciata.');
    if (fronte < -1.55 && p.y + PIANO + 1.95 > 8.42 && p.y >= A.cesto.position.y - 1e-4) return V('Fermo: tra il cestello e la gronda non resta spazio per la testa.');
    if (sb > 9.3 && k !== 'r') return V('Fermo: sei al limite dello sbraccio.');
    if (p.x - 0.8 < -3.0 || p.x + 0.8 > 9) return V('Fermo: esci dall\'area delimitata.');
    return '';
  }
  function dice(x) { const ora = CVR.tempo; if (ultimo.x === x && ora - ultimo.t < 3500) return; ultimo.x = x; ultimo.t = ora; CVR.Suoni.no(); CVR.vibra(CVR.manoDominante, 0.8, 120); G().avviso(x, false, 2600); }
  let motoT = 0, orologio = 0, scattoT = 0, moto = 0, attiva = null;
  function sposta() {   // il corsista si muove con il cestello
    b0.copy(A.cesto.position); A.applica(); const c = A.cesto.position;
    if (M().livello === 'cestello' && M().rig) { const r = M().rig.object3D; r.position.x += c.x - b0.x; r.position.y += c.y - b0.y; r.position.z += c.z - b0.z; r.updateMatrixWorld(true); }
  }
  function tick(dt) {
    if (!A || !M().rig) return true;
    if (P.squadra) seguiSquadra(dt);
    if (!P.manovra) return true;
    const s = dt / 1000, ora = CVR.tempo;
    CVR.camera.object3D.getWorldDirection(dir).negate();
    Object.keys(SGUARDI).forEach((k) => { if (SGUARDI[k].ok(dir)) P.visto[k] = ora; });
    // mano sulla leva: conta lo spostamento rispetto al cestello
    leve.forEach((o, i) => { if (o.mano) { CVR.manoDominante.object3D.getWorldPosition(q).sub(A.cesto.position).sub(o.mano); const v = i === 2 ? -q.x : q.y - q.z; o.val = Math.abs(v) < 0.018 ? 0 : clamp(v / 0.10, -1, 1); } });
    const gui = facile() || !!(P.scuola && P.scuola.guidato()), gi = facile() ? giusta() : gui ? P.scuola.giusta() : null, RM = P.scuola ? 62 * RAD : 25 * RAD;
    let k = -1; if (!G().pannelloAperto && gi && Math.abs(leve[gi.i].val) > 0.05) k = gi.i; else if (!G().pannelloAperto) leve.forEach((o, i) => { if (Math.abs(o.val) > 0.05 && (k < 0 || Math.abs(o.val) > Math.abs(leve[k].val))) k = i; });
    leve.forEach((o, i) => { const v = i === k ? o.val : 0; if (i === 2) o.g.rotation.z += (v * 0.45 - o.g.rotation.z) * 0.3; else o.g.rotation.x += (-v * 0.45 - o.g.rotation.x) * 0.3; });
    let mosso = false;
    if (gui !== P._leveFacili || (gi && gi.i) !== P._levaAccesa) { P._leveFacili = gui; P._levaAccesa = gi ? gi.i : undefined; leve.forEach((o, i) => { o.pomo.material = !gui ? P.matLeve.arancio : gi && gi.i === i ? P.matLeve.acceso : P.matLeve.spento; }); }
    if (gui && k >= 0 && (!gi || gi.i !== k || gi.v !== Math.sign(leve[k].val))) { if (gi && gi.i !== k) dice(V('Usa la leva accesa.')); k = -1; }
    if (k >= 0) {
      const o = leve[k], d = o.d, v = Math.sign(o.val), guarda = v > 0 ? d.piu : d.meno, chiave = d.k + v;
      if (attiva !== chiave) {   // nuovo movimento: prima lo sguardo
        if (ora - (P.visto[guarda] || -1e9) < (gui ? 12000 : P.scuola ? 8000 : 5000)) { attiva = chiave; P.mosse.bene++; o.vel = 0; CVR.Suoni.motore(0); } else {
          if (P.chiesto[chiave] === undefined || ora - P.chiesto[chiave] > 5000) { if (P.chiesto[chiave] === undefined || ora - P.chiesto[chiave] > 9000) { P.mosse.senza++; if (P.scuola) P.scuola.senzaSguardo(); } P.chiesto[chiave] = ora; dice(SGUARDI[guarda].t); }
          aggiornaQuadro(); return true;
        }
      }
      o.vel += clamp(o.val * d.max - o.vel, -s * 0.9, s * 0.9);
      const n = Object.assign({}, A.s), L = L0 + n.l;
      if (d.k === 'a') n.a = clamp(n.a + o.vel * s / L, 0, 68 * RAD); if (d.k === 'l') n.l = clamp(n.l + o.vel * s, 0, 5.8); if (d.k === 'r') { n.r = clamp(n.r + o.vel * s / (L * Math.cos(n.a)), -RM, RM); if (n.r * A.s.r < 0 && (!P.scuola || P.scuola.alCentro())) { n.r = 0; o.val = 0; } }
      const arrivata = gi && (n[d.k] - gi.x) * v >= 0; if (arrivata) n[d.k] = gi.x;   // Partita facile: la leva si ferma da sola
      const no = limite(n, d.k, v);
      if (no) { o.vel = 0; if (P.scuola && P.scuola.sbaglio(d.k, v)) { CVR.Suoni.motore(-1); attiva = null; return true; } dice(no); CVR.Suoni.motore(-1); } else { mosso = Math.abs(n[d.k] - A.s[d.k]) > 1e-6; A.s = n; A.s.gambe = [1, 1, 1, 1]; if (arrivata) { o.val = 0; o.mano = null; CVR.Suoni.ok(); CVR.vibra(CVR.manoDominante, 0.8, 90); } }
    } else { leve.forEach((o) => { o.vel = 0; }); if (attiva) { attiva = null; CVR.Suoni.motore(-1); CVR.S.aggiornaOmbre(); if (P.scatti) M().dissolvi(sposta); } }
    if (P.scatti) { scattoT += mosso ? dt : 0; if (scattoT > 1100) { scattoT = 0; M().dissolvi(sposta); } } else if (mosso) sposta();
    // bordi scuriti solo mentre ci si muove, nel visore
    moto += ((mosso && !P.scatti && !M().desktop ? 0.8 : 0) - moto) * Math.min(1, s * 5); if (G().vignetta) { if (moto > 0.02) G().vignetta(true).material.opacity = moto; else if (P._vig) G().vignetta(false); P._vig = moto > 0.02; }
    if (mosso) { motoT += dt; CVR.Suoni.impostaVento(A.cesto.position.y + PIANO); }
    orologio += dt; if (orologio > 260) { orologio = 0; aggiornaQuadro(); arrivi(); }
    return true;
  }
  function arrivi() {
    if (P.scuola) return P.scuola.arrivi(!attiva);
    if (P.passo === 4 && !P.alLavoro) {
      const c = A.punta(A.s), m = meta.position;
      if (!attiva && Math.abs(c.x - m.x) < 0.5 && Math.abs(c.y - m.y) < 0.45 && Math.abs(c.z - m.z) < 0.5) { P.alLavoro = true; P.manovra = false; attiva = null; if (P.scatti) sposta(); meta.visible = false; fermo(); CVR.Suoni.trovato(); G().avviso(V('Sei al punto di lavoro: piedi sul piano, mani dentro il parapetto.'), true, 3200); mostra(); }
    } else if (P.passo === 5 && !P.aRiposo) {
      const alta = A.punta(A.s).y + PIANO;
      if (!P.fatti['5dec'] && A.s.l < 0.3 && alta < 1.5) { P.fatti['5dec'] = true; P.manovra = false; attiva = null; fermo(); decisione(5); return; }
      if (P.fatti['5dec'] && A.s.a < 0.5 * RAD) { A.s.a = 0; A.s.l = 0; A.s.r = 0; sposta(); P.aRiposo = true; P.manovra = false; attiva = null; fermo(); CVR.Suoni.ok(); G().avviso(V('Braccio a riposo: ora puoi sganciarti e uscire.'), true, 3000); mostra(); }
    }
  }
  function fermo() { leve.forEach((o) => { o.val = o.vel = 0; o.mano = null; }); CVR.Suoni.motore(-1); moto = 0; if (G().vignetta) G().vignetta(false); CVR.S.aggiornaOmbre(); quadro.nascondi(); }
  let quadroPrima = '';
  function aggiornaQuadro(forza) {
    if (!quadro) return; if (!P.manovra || G().pannelloAperto || facile() || (P.scuola && P.scuola.guidato())) { quadro.nascondi(); return; }
    const p = A.punta(A.s), f = (x) => x.toFixed(1).replace('.', ','), h = f(Math.max(0, p.y + PIANO)), sb = f((L0 + A.s.l) * Math.cos(A.s.a)), an = Math.round(A.s.a / RAD);
    const m = meta.position, cosa = P.scuola ? P.scuola.quadro() : P.passo === 4
      ? (A.s.a < 20 * RAD ? T_('Alza il braccio') : Math.abs(p.x - m.x) > 0.45 ? T_('Ruota verso la sagoma') : p.z - m.z > 0.45 ? (p.y - m.y > 0.8 ? T_('Allunga e abbassa') : T_('Allunga lo sfilo')) : p.y < m.y - 0.4 ? T_('Alza il braccio') : p.y > m.y + 0.4 ? T_('Abbassa il braccio') : p.z - m.z < -0.45 ? T_('Rientra lo sfilo') : T_('Lascia la leva: sei arrivato'))
      : (A.s.l > 0.25 ? T_('Rientra lo sfilo') : Math.abs(A.s.r) > 1.6 * RAD ? T_('Riporta il braccio in asse') : T_('Abbassa il braccio'));
    const x = [h, sb, an, cosa].join('|'); if (x === quadroPrima && quadro.visibile && !forza) return; quadroPrima = x;
    quadro.mostra({ corpo: 40, blocchi: [{ tipo: 'dati', dim: 0.95, coppie: [[t('Altezza'), h + ' m'], [t('Sbraccio'), sb + ' m'], [t('Inclinazione'), an + '°']] }, { tipo: 'esito', ok: null, t: t(cosa) }] });
  }
  /* nel visore: grilletto vicino alla leva, o puntandola, per afferrarla; rilascio per fermarsi */
  P.grilletto = function () {
    if (!P.manovra || G().pannelloAperto) return false;
    const mano = CVR.manoDominante.object3D; mano.getWorldPosition(q); let k = -1, dm = 0.17;
    leve.forEach((o, i) => { const d = o.g.getWorldPosition(P3()).add(P3(0, 0.12, 0)).distanceTo(q); if (d < dm) { dm = d; k = i; } });
    if (k < 0 && !CVR.pulsanteAcceso()) { const rc = CVR.raggioAttivo && CVR.raggioAttivo(), e = rc && rc.intersectedEls && rc.intersectedEls[0]; if (e && e.dataset && e.dataset.leva !== undefined) k = +e.dataset.leva; }
    if (k < 0) return false;
    leve[k].mano = q.clone().sub(A.cesto.position); CVR.vibra(CVR.manoDominante, 0.6, 40); return true;
  };
  P.rilascio = function () { if (leve) leve.forEach((o) => { if (o.mano) { o.mano = null; o.val = 0; } }); };
  P.leva = function (k, v) { leve[k].val = v; };   // per le prove
  P.inMoto = () => !!leve && leve.some((o) => Math.abs(o.val) > 0.05);

  /* ---------- la squadra usa la macchina: il cestello segue chi c'è dentro ---------- */
  P.chiudiDietro = () => anima(700, (u) => { if (!P.attiva) { A.s.cancello = 1 - u; A.applica(); } });
  P.solleva = function (op) { P.squadra = { op, u: 0, su: true }; };
  function seguiSquadra(dt) {
    const k = P.squadra, op = k.op, dentro = CVR.operai.has(op), sale = dentro && k.su; k.u = clamp(k.u + (sale ? dt / 2600 : -dt / 1800), 0, 1);
    const u = k.u * k.u * (3 - 2 * k.u), y0 = A.cesto.position.y; A.s.a = u * 15 * RAD; A.applica();
    if (dentro) { op.g.position.y += A.cesto.position.y - y0; op.g.position.z = A.cesto.position.z - 0.62; if (op.ancoraFissa) op.ancoraFissa.copy(A.ancora()); }
    if (!sale && k.u <= 0) { P.squadra = null; anima(500, (v) => { if (!P.attiva) { A.s.cancello = v; A.applica(); } }); }
  }
})();
