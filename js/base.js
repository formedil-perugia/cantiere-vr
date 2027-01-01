/* Cantiere VR · Ogni gesto conta
   Base: impostazioni, dati dal foglio, suoni, vibrazione. */
(function () {
  'use strict';
  const CVR = (window.CVR = window.CVR || {});
  const CONF = window.CVR_CONFIG || {};
  CVR.VERSIONE = CONF.versione || 'Versione 0.2';

  /* ---------- impostazioni salvate sul dispositivo ---------- */
  const CHIAVE = 'cvr_impostazioni';
  CVR.impostazioni = {
    sessione: '', squadra: '', livello: 'Base', modalita: 'subito',
    mano: 'destra', posizione: 'piedi', scriptUrl: '', definizione: '', vuoto: 'completa', percorso: null, traguardo: CONF.traguardoClasse || 85,
    lingua: 'it', nAnomalie: 0, cantiere: 'copertura', facile: 0, minutiFacile: 8, opzioni: {}
  };
  /* ---------- definizione: quattro gradi, dal più leggero al più dettagliato ---------- */
  CVR.GRADI = ['minima', 'bassa', 'media', 'alta'];
  CVR.definizione = function () {
    const i = CVR.impostazioni;
    if (!CVR.GRADI.includes(i.definizione)) i.definizione = i.grafica === 'leggera' ? 'minima' : 'media';
    return i.definizione;
  };
  /* ---------- board: ogni funzione del gioco si accende o si spegne dal cruscotto ----------
     L'ordine conta per il codice che viaggia nel link «Apri sul Meta Quest»: le voci nuove vanno in fondo. */
  CVR.OPZIONI = [
    { k: 'rosa', g: 'Partita', t: 'Rosa, la capocantiere', d: 'accoglie il corsista e affida il giro', v: true },
    { k: 'giorno', g: 'Partita', t: 'Un giorno diverso a ogni partita', v: true },
    { k: 'memoria', g: 'Partita', t: 'Tre domande a memoria', d: 'per chi ha già giocato', v: true },
    { k: 'caso', g: 'Partita', t: 'Pericoli estratti a caso', d: 'in posizioni diverse a ogni partita', v: true },
    { k: 'sicurezza', g: 'Partita', t: '«Quanto sei sicuro?»', d: 'prima di vedere la risposta', v: true },
    { k: 'calano', g: 'Partita', t: 'Spiegazioni che calano', d: 'dopo due risposte giuste si aprono solo con «Perché?»', v: true },
    { k: 'mani', g: 'Partita', t: 'Correggere con le proprie mani', d: 'griglia, parapetto, tavola, barriera, coni, cartello', v: true },
    { k: 'vento', g: 'Partita', t: 'Vento in quota', d: 'raffica e vibrazione dove ci si aggancia (Copertura e Carpenteria)', v: true },
    { k: 'caduta', g: 'Partita', t: 'Caduta trattenuta', d: 'solo nel cantiere Copertura; breve, annunciata e facoltativa: provatela prima voi', v: false },
    { k: 'previsione', g: 'Osservazione', t: '«Lo farà?»', d: 'previsione prima di ogni passaggio', v: true },
    { k: 'hawthorne', g: 'Osservazione', t: 'Effetto Hawthorne', d: 'da vicino la squadra si comporta meglio', v: true },
    { k: 'imprevisti', g: 'Osservazione', t: 'Imprevisti', d: 'una chiamata mentre qualcuno sale: dove guardi?', v: true },
    { k: 'squadra', g: 'Osservazione', t: 'La squadra che si corregge', d: 'dopo un feedback efficace un collega ferma chi sbaglia', v: true },
    { k: 'regista', g: 'Osservazione', t: 'Regista dal computer', d: 'il docente decide chi fa il gesto sicuro, tramite il Foglio', v: false },
    { k: 'piano', g: 'Fine partita', t: 'Impegno «Quando… allora…»', v: true },
    { k: 'distintivi', g: 'Fine partita', t: 'Distintivi e punteggio della squadra', v: true },
    { k: 'benessere', g: 'Fine partita', t: '«Come ti senti adesso?»', v: true },
    { k: 'domandeAula', g: 'Fine partita', t: 'Domande per l\'aula nell\'epilogo', v: true },
    { k: 'voce', g: 'Voce e lingua', t: 'Voce', d: 'italiano, inglese, francese e spagnolo', v: true },
    { k: 'chiave', g: 'Voce e lingua', t: 'Con la voce, poche parole nei pannelli', d: 'la voce legge il resto', v: true },
    { k: 'salto', g: 'Fine partita', t: 'Salto nel tempo e doppio finale', d: 'solo nelle fasi sulla salute: trenta secondi, vent\'anni dopo; il corsista può saltarlo', v: true },
    { k: 'tentazione', g: 'Partita', t: 'La scorciatoia', d: 'a metà giro un collega ha fretta: alla fine si vede quanti secondi si risparmiano', v: true },
    { k: 'ripasso', g: 'Partita', t: 'Ripasso tra una scena e l\'altra', d: 'nei percorsi, una domanda sulla scena di prima', v: true },
    // al contrario: nel link vale 1 quando è spenta, così i collegamenti e i QR già stampati la trovano accesa
    { k: 'ferma', g: 'Osservazione', t: 'Tasto «Ferma!»', d: 'nelle scene in cui un gesto saltato può costare la vita', v: true, contrario: true },
    { k: 'attrezzo', g: 'Partita', t: 'L\'attrezzo vibra in mano', d: 'nella Scuola, con i controller del visore', v: true, contrario: true },
    { k: 'duePosti', g: 'Partita', t: 'La stessa manovra da due posti', d: 'nella Scuola delle macchine: prima dalla cabina, poi da terra', v: true, contrario: true },
    { k: 'gente', g: 'Partita', t: 'Gente intorno al cantiere', d: 'passanti sul marciapiede, nelle scene di cantiere più nuove', v: true, contrario: true },
    { k: 'emergenza', g: 'Fine partita', t: 'I primi tre minuti', d: 'nelle scene di emergenza succede davvero, e si trova solo quello che la squadra ha preparato', v: true, contrario: true },
    // si sceglie accanto alla qualità dell'immagine: qui sta solo per viaggiare nel link del visore
    { k: 'nuovi', g: 'Grafica', t: 'Macchine e DPI nuovi', v: true, contrario: true, nascosta: true }
  ];
  CVR.LINGUE = [
    { c: 'it', n: 'Italiano', voce: true }, { c: 'en', n: 'English', voce: true }, { c: 'fr', n: 'Français', voce: true },
    { c: 'es', n: 'Español', voce: true }, { c: 'ro', n: 'Română', voce: false }, { c: 'sq', n: 'Shqip', voce: false }
  ];
  CVR.LIVELLI = { Base: { anomalie: 4, passaggi: 6 }, Intermedio: { anomalie: 5, passaggi: 8 }, Avanzato: { anomalie: 6, passaggi: 8 } };
  CVR.leggiLocale = function (k, def) {
    try { const v = localStorage.getItem(k); return v === null ? def : JSON.parse(v); } catch (e) { return def; }
  };
  CVR.scriviLocale = function (k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
  };
  /* indirizzo dell'app web del Foglio «VR Ogni gesto conta - collegamenti e risultati»:
     vale per ogni computer e visore; dal cruscotto se ne può mettere un altro su un singolo dispositivo */
  CVR.URL_FOGLIO = CONF.urlFoglio || 'https://script.google.com/macros/s/AKfycbzEE_gMBIo6Xgh0KBEvcD9CE-cjqEhMj3B55Bsuy-jMZQBuLmBPZC3AodruAVhmkDGxjA/exec';
  Object.assign(CVR.impostazioni, CVR.leggiLocale(CHIAVE, {}));
  if (!String(CVR.impostazioni.scriptUrl || '').trim()) CVR.impostazioni.scriptUrl = CVR.URL_FOGLIO;
  if (!CVR.LIVELLI[CVR.impostazioni.livello]) CVR.impostazioni.livello = 'Base';
  if (!CVR.LINGUE.some((l) => l.c === CVR.impostazioni.lingua)) CVR.impostazioni.lingua = 'it';
  CVR.impostazioni.opzioni = Object.assign({}, ...CVR.OPZIONI.map((o) => ({ [o.k]: o.v })), CVR.impostazioni.opzioni || {});
  CVR.salvaImpostazioni = function () { CVR.scriviLocale(CHIAVE, CVR.impostazioni); };
  /* una funzione è accesa? */
  CVR.opz = (k) => (CVR.facileOra && k in SPENTE ? SPENTE[k] : CVR.impostazioni.opzioni[k] !== false);
  /* ---------- Partita facile: 5 o 8 minuti. Non tocca il board: finché si gioca, queste voci valgono così ---------- */
  const SPENTE = { memoria: false, sicurezza: false, calano: false, mani: false, vento: false, caduta: false, previsione: false, hawthorne: false, imprevisti: false, squadra: false, tentazione: false, piano: false, distintivi: false, domandeAula: false, regista: false, rosa: true, giorno: true, caso: true, chiave: true };
  CVR.facile = () => (CVR.Cantiere && CVR.Cantiere.scuola ? 0 : [5, 8].includes(Number(CVR.impostazioni.facile)) ? Number(CVR.impostazioni.facile) : 0);
  CVR.facileOra = 0;   // si fissa all'inizio di ogni partita
  /* opzioni del board in poche lettere, per il link che manda il gioco al visore */
  CVR.codiceOpzioni = function () {
    let n = 0;
    CVR.OPZIONI.forEach((o, i) => { if (!!CVR.impostazioni.opzioni[o.k] !== !!o.contrario) n += 2 ** i; });
    return n.toString(36);
  };
  CVR.applicaCodiceOpzioni = function (cod) {
    const n = parseInt(String(cod || ''), 36);
    if (!isFinite(n)) return false;
    CVR.OPZIONI.forEach((o, i) => { CVR.impostazioni.opzioni[o.k] = (Math.floor(n / 2 ** i) % 2 === 1) !== !!o.contrario; });
    return true;
  };
  CVR.anomaliePerPartita = () => CVR.facileOra ? 3 : Math.max(3, Math.min(6, Number(CVR.impostazioni.nAnomalie) || CVR.LIVELLI[CVR.impostazioni.livello].anomalie));

  /* ---------- dati: copia interna, poi foglio Google se collegato ---------- */
  const ID_RE = /^(FL|AT|OP)-\d{3}-(4|5|NF|OB|DV|AV|R)\.\d+$/;
  CVR.Dati = {
    fonte: 'copia interna del gioco',
    aggiornato: '',
    d: null,
    async carica() {
      const r = await fetch('data/dati.json', { cache: 'no-cache' });
      this.d = await r.json();
      // cantieri nuovi: collegamenti, frasi, domande e righe in un file a parte
      let nuovi = null;
      try { nuovi = await (await fetch('data/cantieri.json', { cache: 'no-cache' })).json(); } catch (e) { nuovi = null; }
      const unisciNuovi = () => {
        if (!nuovi) return;
        const ids = new Set(this.d.collegamenti.map((c) => String(c['ID elemento']).trim())), gr = new Set(this.d.frasi.map((f) => String(f['Gruppo']).trim().toLowerCase())), dm = new Set(this.d.domande.map((q) => String(q['ID domanda']).trim()));
        this.d.collegamenti = this.d.collegamenti.concat(nuovi.collegamenti.filter((c) => !ids.has(c['ID elemento'])));
        this.d.frasi = this.d.frasi.concat(nuovi.frasi.filter((f) => !gr.has(f['Gruppo'].toLowerCase())));
        this.d.domande = this.d.domande.concat(nuovi.domande.filter((q) => !dm.has(q['ID domanda'])));
        this.d.righe = Object.assign({}, nuovi.righe, this.d.righe);
      };
      this.fonte = 'copia interna del gioco';
      this.aggiornato = this.d.versione || '';
      const url = (CVR.impostazioni.scriptUrl || '').trim();
      if (url) {
        try {
          const dal = await this.dalFoglio(url);
          // collegamenti: una riga del foglio sostituisce quella interna con lo stesso ID; le righe interne
          // che il foglio non ha ancora (anomalie nuove, foglio non aggiornato) restano
          const idFoglio = new Set(dal.collegamenti.map((c) => String(c['ID elemento']).trim()));
          this.d.collegamenti = dal.collegamenti.concat((this.d.collegamenti || []).filter((c) => !idFoglio.has(String(c['ID elemento']).trim())));
          // frasi: un gruppo presente nel foglio sostituisce quello interno; i gruppi che il foglio
          // non ha ancora (foglio della versione precedente) restano quelli della copia interna
          if (dal.frasi && dal.frasi.length) {
            const delFoglio = new Set(dal.frasi.map((f) => String(f['Gruppo']).trim().toLowerCase()));
            this.d.frasi = dal.frasi.concat((this.d.frasi || []).filter((f) => !delFoglio.has(String(f['Gruppo']).trim().toLowerCase())));
          }
          if (Array.isArray(dal.domande) && dal.domande.length) this.d.domande = dal.domande;
          Object.assign(this.d.righe, dal.righe || {});
          this.fonte = 'Foglio Google';
          this.aggiornato = (dal.aggiornato || '').slice(0, 16).replace('T', ' ');
        } catch (e) {
          this.fonte = 'copia interna (foglio non raggiungibile)';
        }
      }
      try { Object.assign(this.d.righe, await (await fetch('data/fasi-righe.json', { cache: 'no-cache' })).json()); } catch (e) { /* senza le righe delle fasi restano i cantieri di prima */ }
      if (CVR.fasiDati && nuovi) { nuovi.collegamenti = nuovi.collegamenti.concat(CVR.fasiDati.collegamenti); nuovi.frasi = nuovi.frasi.concat(CVR.fasiDati.frasi); nuovi.domande = nuovi.domande.concat(CVR.fasiDati.domande); }
      unisciNuovi();
      return this.d;
    },
    async dalFoglio(url) {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 7000);
      try {
        const r = await fetch(url + (url.includes('?') ? '&' : '?') + 'azione=dati', { signal: ctl.signal });
        const j = await r.json();
        if (!j.ok || !Array.isArray(j.collegamenti) || !j.collegamenti.length) throw new Error(j.errore || 'dati vuoti');
        return j;
      } finally { clearTimeout(t); }
    },
    colleg(id) {
      return (this.d.collegamenti || []).find((c) => String(c['ID elemento']).trim() === id) || null;
    },
    attivo(id) {
      const c = this.colleg(id);
      if (!c) return false;
      const a = String(c['Attivo'] || 'SÌ').trim().toUpperCase();
      return a !== 'NO';
    },
    campo(id, nome) { const c = this.colleg(id); return c ? String(c[nome] || '').trim() : ''; },
    riga(id) { return (this.d.righe || {})[id] || null; },
    /* un ID diventa il testo della riga; un testo libero resta com'è */
    testo(x) {
      x = String(x || '').trim();
      if (ID_RE.test(x)) { const r = this.riga(x); return r ? r.testo : x; }
      return x;
    },
    eId(x) { return ID_RE.test(String(x || '').trim()); },
    frasi(gruppo) {
      const di = (g) => (this.d.frasi || []).filter((f) => String(f['Gruppo']).trim().toLowerCase() === g.toLowerCase());
      // ogni cantiere può avere le sue frasi: gruppo «Rosa · solaio», altrimenti quelle comuni
      const k = CVR.Cantiere && CVR.Cantiere.k;
      if (k && k !== 'copertura') { const sue = di(gruppo + ' · ' + k); if (sue.length) return sue; }
      return di(gruppo);
    },
    testi(gruppo) { return this.frasi(gruppo).map((f) => String(f['Testo'] || '').trim()).filter(Boolean); },
    domande() {
      return (this.d.domande || []).filter((q) => String(q['Domanda'] || '').trim() && String(q['Attiva'] || 'SÌ').trim().toUpperCase() !== 'NO')
        .filter((q) => { const c = String(q['Cantiere'] || (['M7', 'M8'].includes(q['ID domanda']) ? '*' : 'copertura')).trim(), k = (CVR.Cantiere && CVR.Cantiere.k) || 'copertura'; return c === '*' || c === k; });
    }
  };

  /* ---------- lingue: il testo italiano è la chiave, le traduzioni stanno in data/lingue/<lingua>.json ---------- */
  const norm = (x) => String(x === undefined || x === null ? '' : x).replace(/\s+/g, ' ').trim();
  /* impronta del testo (FNV-1a a 32 bit): uguale a quella usata per preparare le voci */
  CVR.impronta = function (x) {
    const t = norm(x);
    let h = 0x811c9dc5;
    for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return ('0000000' + h.toString(16)).slice(-8);
  };
  CVR.Lingua = {
    codice: 'it', d: {},
    async carica(codice) {
      this.codice = codice || 'it'; this.d = {};
      if (this.codice === 'it') return;
      try { const r = await fetch('data/lingue/' + this.codice + '.json', { cache: 'no-cache' }); this.d = await r.json(); } catch (e) { this.d = {}; }
    },
    /* testo tradotto se c'è; i segnaposto {nome} si riempiono con i valori */
    t(it, val) {
      let s = norm(it);
      if (this.codice !== 'it') { const tr = this.d[CVR.impronta(s)]; if (tr) s = tr; }
      if (val) s = s.replace(/\{(\w+)\}/g, (m, k) => (val[k] === undefined ? m : String(val[k])));
      return s;
    },
    tradotto(it) { return this.codice === 'it' || !!this.d[CVR.impronta(it)]; },
    /* testo italiano con i segnaposto riempiti: è la chiave della voce */
    riempi(it, val) { return norm(it).replace(/\{(\w+)\}/g, (m, k) => (val && val[k] !== undefined ? String(val[k]) : m)); }
  };
  CVR.t = (it, val) => CVR.Lingua.t(it, val);

  /* ---------- voce: un file audio per lingua (italiano, inglese, francese, spagnolo) con tutte le frasi in fila;
     data/voci.json dice dove comincia e quanto dura ogni frase (chiave = impronta del testo italiano) ---------- */
  CVR.Voce = {
    elenco: null, audio: null, lingua: '', timer: null, attiva: false, dopo: null,
    async carica() {
      try { const r = await fetch('data/voci.json', { cache: 'no-cache' }); this.elenco = await r.json(); } catch (e) { this.elenco = {}; }
      // le fasi di lavoro hanno la loro voce, un file per fase: si scarica solo quella scelta
      try { const r = await fetch('data/voci-fasi.json', { cache: 'no-cache' }); this.fasi = await r.json(); } catch (e) { this.fasi = null; }
      await this.togliVecchie();
    },
    /* prima apertura dopo un aggiornamento: il visore può avere ancora la copia vecchia di una voce, e con l'elenco nuovo leggerebbe la frase sbagliata.
       L'elenco pubblicato porta l'impronta di ogni voce (costruisci.py): la copia che non corrisponde si toglie e la voce arriva dalla rete. */
    async togliVecchie() {
      const imp = this.fasi && this.fasi.impronte; if (!imp || !window.caches || !(window.crypto && crypto.subtle) || CVR.leggiLocale('cvr_voci_viste', '') === CVR.VERSIONE) return;
      try {
        for (const n of await caches.keys()) {
          if (!n.startsWith('cantiere-vr-')) continue; const c = await caches.open(n);
          for (const r of await c.keys()) {
            const m = /\/voci\/(\w+(?:\/\w+)?)\.mp3$/.exec(new URL(r.url).pathname), x = m && imp[m[1]] && (await c.match(r)); if (!x) continue;
            const h = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await x.arrayBuffer()))).map((v) => v.toString(16).padStart(2, '0')).join('');
            if (!h.startsWith(imp[m[1]])) await c.delete(r);
          }
        }
        CVR.scriviLocale('cvr_voci_viste', CVR.VERSIONE);
      } catch (e) { /* senza copie salvate non c'è niente da togliere */ }
    },
    pezzo(it) {
      const l = CVR.Lingua.codice, e = this.elenco && this.elenco[l], h = CVR.impronta(it), f = this.fasi && this.fasi[l];
      if (f) for (const k of [CVR.Cantiere.k, 'comuni']) if (f[k] && f[k][h]) return [f[k][h][0], f[k][h][1], 'voci/' + l + '/' + k + '.mp3'];
      if (e && e.frasi && e.frasi[h]) return [e.frasi[h][0], e.frasi[h][1], 'voci/' + l + '.mp3'];
      if (f) for (const k in f) if (f[k][h]) return [f[k][h][0], f[k][h][1], 'voci/' + l + '/' + k + '.mp3'];   // domanda sulla scena di prima
      return null;
    },
    disponibile(it) { return !!(CVR.opz('voce') && this.pezzo(it)); },
    lettore(file) {
      const f = file || 'voci/' + CVR.Lingua.codice + '.mp3'; this.lettori = this.lettori || {};
      if (this.audio && this.lingua !== f) { try { this.audio.pause(); } catch (e) { /* già fermo */ } }
      if (!this.lettori[f]) { this.lettori[f] = new Audio(f); this.lettori[f].preload = 'auto'; }
      this.audio = this.lettori[f]; this.lingua = f;
      return this.audio;
    },
    /* legge un testo (italiano come chiave); restituisce true se la voce c'è */
    parla(it, dopo) {
      const p = this.pezzo(it);
      if (!CVR.opz('voce') || !p) { if (dopo) dopo(); return false; }
      this.ferma();
      const a = this.lettore(p[2]), [inizio, durata] = p;
      const tok = (this.tok = (this.tok || 0) + 1);
      this.attiva = true; this.dopo = dopo || null;
      const fine = () => { if (tok !== this.tok || !this.attiva) return; this.attiva = false; try { a.pause(); } catch (e) { /* già fermo */ } const d = this.dopo; this.dopo = null; if (d) d(); };
      try {
        a.currentTime = inizio;
        // si ferma guardando la posizione del lettore (più preciso di un timer); il timer resta come riserva
        clearInterval(this.guarda);
        this.guarda = setInterval(() => { if (tok !== this.tok) { clearInterval(this.guarda); return; } if (a.currentTime >= inizio + durata - 0.03 && !a.seeking) { clearInterval(this.guarda); fine(); } }, 30);
        clearTimeout(this.timer); this.timer = setTimeout(() => { clearInterval(this.guarda); fine(); }, durata * 1000 + 4000);
        const pr = a.play(); if (pr && pr.catch) pr.catch(() => { clearInterval(this.guarda); fine(); });
        return true;
      } catch (e) { fine(); return false; }
    },
    /* più testi uno dopo l'altro */
    sequenza(testi) {
      const coda = testi.filter((x) => this.disponibile(x));
      const avanti = () => { const x = coda.shift(); if (x) this.parla(x, avanti); };
      this.ferma(); avanti();
      return coda.length > 0;
    },
    ferma() {
      this.tok = (this.tok || 0) + 1;
      clearTimeout(this.timer); this.timer = null; clearInterval(this.guarda); this.dopo = null; this.attiva = false;
      if (this.audio) { try { this.audio.pause(); } catch (e) { /* già fermo */ } }
    }
  };

  /* ---------- suoni sintetizzati (nessun file da scaricare) ---------- */
  CVR.Suoni = {
    ctx: null, vento: null,
    init() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        const n = this.ctx.sampleRate * 2, buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = buf.getChannelData(0);
        let b = 0;
        for (let i = 0; i < n; i++) { b = 0.985 * b + 0.015 * (Math.random() * 2 - 1); d[i] = b * 6; }
        const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
        const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520;
        const g = this.ctx.createGain(); g.gain.value = 0;
        src.connect(f); f.connect(g); g.connect(this.ctx.destination); src.start();
        this.vento = g;
      } catch (e) { this.ctx = null; }
    },
    tono(freq, dur, tipo, vol, ritardo) {
      if (!this.ctx) return;
      const t0 = this.ctx.currentTime + (ritardo || 0);
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = tipo || 'sine'; o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.18, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(this.ctx.destination); o.start(t0); o.stop(t0 + dur + 0.02);
    },
    clic() { this.tono(1250, 0.05, 'square', 0.05); },
    tacca() { this.tono(900, 0.07, 'triangle', 0.16); this.tono(1350, 0.06, 'triangle', 0.08, 0.05); },
    ok() { this.tono(660, 0.12, 'sine', 0.16); this.tono(990, 0.22, 'sine', 0.14, 0.1); },
    no() { this.tono(220, 0.25, 'sawtooth', 0.07); },
    trovato() { [523, 659, 784, 1047].forEach((f, i) => this.tono(f, 0.22, 'sine', 0.12, i * 0.07)); },
    /* «Ferma!»: due colpi secchi, si sentono anche senza la voce */
    alt() { this.tono(560, 0.12, 'square', 0.09); this.tono(560, 0.22, 'square', 0.1, 0.15); },
    aggancio() { this.tono(2400, 0.03, 'square', 0.08); this.tono(1800, 0.05, 'square', 0.06, 0.04); },
    /* raffica di vento sull'ultimo impalcato: il segnale del momento in cui ci si aggancia */
    raffica() {
      if (!this.ctx) return;
      try {
        const c = this.ctx, t0 = c.currentTime, n = c.sampleRate * 3;
        const buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
        let b = 0;
        for (let i = 0; i < n; i++) { b = 0.97 * b + 0.03 * (Math.random() * 2 - 1); d[i] = b * 4; }
        const src = c.createBufferSource(); src.buffer = buf;
        const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.7;
        f.frequency.setValueAtTime(260, t0); f.frequency.linearRampToValueAtTime(900, t0 + 1.1); f.frequency.linearRampToValueAtTime(380, t0 + 2.8);
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.55, t0 + 0.9);
        g.gain.exponentialRampToValueAtTime(0.25, t0 + 1.8); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.9);
        src.connect(f); f.connect(g); g.connect(c.destination); src.start(t0); src.stop(t0 + 3);
      } catch (e) { /* niente suono */ }
    },
    /* rumore di cantiere di fondo: colpi di martello e una smerigliatrice lontana (livello Avanzato) */
    rumore(on) {
      if (!this.ctx) return;
      if (!on) { if (this._rumore) { clearInterval(this._rumore); this._rumore = null; } return; }
      if (this._rumore) return;
      this._rumore = setInterval(() => {
        const c = this.ctx, t0 = c.currentTime;
        if (Math.random() < 0.55) {
          for (let k = 0; k < 2 + Math.floor(Math.random() * 3); k++) this.tono(120 + Math.random() * 60, 0.08, 'square', 0.05, k * 0.32);
        } else {
          try {
            const n = c.sampleRate * 1.6, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
            for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (0.6 + 0.4 * Math.sin(i / 90));
            const src = c.createBufferSource(); src.buffer = buf;
            const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600 + Math.random() * 900; f.Q.value = 3;
            const g = c.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.035, t0 + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.55);
            src.connect(f); f.connect(g); g.connect(c.destination); src.start(t0); src.stop(t0 + 1.6);
          } catch (e) { /* niente rumore */ }
        }
      }, 2600);
    },
    radio() {
      if (!this.ctx) return;
      this.tono(1800, 0.05, 'square', 0.05); this.tono(1400, 0.06, 'square', 0.05, 0.07);
      try {
        const c = this.ctx, t0 = c.currentTime + 0.12, n = c.sampleRate * 0.35, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        const src = c.createBufferSource(); src.buffer = buf;
        const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1500;
        const g = c.createGain(); g.gain.setValueAtTime(0.05, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.34);
        src.connect(f); f.connect(g); g.connect(c.destination); src.start(t0); src.stop(t0 + 0.35);
      } catch (e) { /* niente */ }
    },
    clacson() { this.tono(392, 0.35, 'sawtooth', 0.06); this.tono(392, 0.45, 'sawtooth', 0.06, 0.45); },
    scivolata() { this.tono(160, 0.3, 'sawtooth', 0.08); this.tono(90, 0.25, 'square', 0.1, 0.28); this.tono(2200, 0.04, 'square', 0.08, 0.3); },
    /* pompa e idraulica della PLE: 0 = parte, -1 = si ferma, altrimenti dura quei millisecondi */
    motore(ms) {
      if (!this.ctx) return;
      const c = this.ctx, t0 = c.currentTime;
      if (this._mot) { const m = this._mot; this._mot = null; m.g.gain.setTargetAtTime(0.0001, t0, 0.12); m.o.forEach((o) => o.stop(t0 + 0.7)); }
      if (ms < 0) return;
      const g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; g.gain.setValueAtTime(0.0001, t0); g.gain.setTargetAtTime(0.035, t0, 0.15); f.connect(g); g.connect(c.destination);
      const o = [58, 117, 176].map((h, i) => { const x = c.createOscillator(); x.type = i ? 'triangle' : 'sawtooth'; x.frequency.value = h; x.connect(f); x.start(t0); return x; });
      if (ms > 0) { g.gain.setTargetAtTime(0.0001, t0 + ms / 1000, 0.12); o.forEach((x) => x.stop(t0 + ms / 1000 + 0.7)); } else this._mot = { g, o };
    },
    impostaVento(altezza) {
      if (!this.vento || !this.ctx) return;
      const v = Math.max(0, Math.min(0.11, (altezza - 1.5) * 0.013));
      this.vento.gain.setTargetAtTime(v, this.ctx.currentTime, 0.6);
    }
  };

  /* ---------- vibrazione del controller ---------- */
  CVR.vibra = function (manoEl, intensita, ms) {
    try {
      const tc = manoEl && manoEl.components && manoEl.components['tracked-controls'];
      const gp = tc && tc.controller && tc.controller.gamepad;
      const h = gp && gp.hapticActuators && gp.hapticActuators[0];
      if (h && h.pulse) h.pulse(intensita || 0.5, ms || 40);
    } catch (e) { /* nessuna vibrazione disponibile */ }
  };


  /* ---------- ciclo per fotogramma (funziona anche dentro il visore) ---------- */
  const animazioni = new Set();
  CVR.tempo = 0; CVR.velocita = 1;
  CVR.anima = (fn) => animazioni.add(fn);
  /* ogni attesa vale per la partita in cui nasce: se si ricomincia a metà, quello che stava per succedere cade */
  CVR.partita = 0;
  CVR.attesa = (fn, ms) => { const n = CVR.partita; return window.setTimeout(() => { if (n === CVR.partita) fn(); }, ms); };
  AFRAME.registerComponent('cvr-motore', {
    tick(t, dt) {
      if (!CVR.pronto) return;
      if (CVR.contaFotogramma) CVR.contaFotogramma(t);
      dt = Math.min(dt || 16, 100) * (CVR.velocita || 1);
      CVR.tempo += dt;
      animazioni.forEach((fn) => { if (fn(dt, t) === false) animazioni.delete(fn); });
      CVR.aggiornaOperai(dt);
      if (CVR.Mov.rig) CVR.Mov.tick();
      CVR.aggiornaSegnali();
      CVR.aggiornaHover();
      if (CVR.Gioco.fase) CVR.Gioco.tick(CVR.tempo);
    }
  });

  CVR.mescola = function (a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  CVR.oggi = function () {
    const d = new Date(), p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  };
})();
