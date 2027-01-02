/* Cantiere VR · Ogni gesto conta · versione 0.3
   Percorso: prologo e domande a memoria, ingresso con i DPI e Rosa, Tempo 1 (giro delle anomalie estratte a caso,
   «Quanto sei sicuro?», correzione con le proprie mani, vento sull'ultimo impalcato, caduta trattenuta facoltativa),
   Tempo 2 (osservazione con «Si aggancerà?», imprevisti, effetto Hawthorne, regista dal computer), feedback alla squadra,
   seconda osservazione con la squadra che si corregge, sezione 7, piano «Quando… allora…», distintivi, «Come ti senti?».
   Ogni funzione si accende o si spegne dal board del cruscotto. I personaggi sono inventati. */
(function () {
  'use strict';
  const CVR = window.CVR;
  const THREE = window.THREE;
  const G = (CVR.Gioco = {});
  const v1 = new THREE.Vector3();
  const setTimeout = CVR.attesa;   // qui le attese cadono se la partita ricomincia

  /* il cantiere scelto sul cruscotto: riga da osservare, percorso della squadra e testi (cantieri.js) */
  const C = CVR.Cantiere, X = C.x, RIGA_OSS = C.riga;
  const SCHEDA_OSS = RIGA_OSS.slice(0, 6), NUM_OSS = RIGA_OSS.slice(7);
  const GIORNI_RE = /^È\s+(lunedì|martedì|mercoledì|giovedì|venerdì|sabato|domenica)(?=[\s.,;:]|$)/i;

  /* ---------- utilità ---------- */
  const D = () => CVR.Dati;
  const t = (x, v) => CVR.t(x, v);
  const T_ = (x) => x;   // segna un testo da tradurre
  const V = (x) => x;    // segna un testo da tradurre e da leggere con la voce
  T_('Base'); T_('Intermedio'); T_('Avanzato');
  const opz = (k) => CVR.opz(k);
  const frase = (gruppo, i, riserva) => D().testi(gruppo)[i] || riserva;
  const nomeDi = (chi) => (CVR.ASPETTI[chi] && CVR.ASPETTI[chi].nome) || t('Un operaio');
  const premiIt = () => (CVR.Mov.desktop ? T_('clicca') : T_('premi il grilletto'));
  const premi = () => t(premiIt());
  const NOMI = () => Object.fromEntries(CVR.Anomalie.ID.map((id) => [id, t(CVR.Anomalie.TIPI[id].nome)]));
  /* con la voce accesa il pannello mostra solo la prima frase: il resto lo legge la voce */
  const primaFrase = (s) => { const m = String(s).match(/^(.+?[.!?»])(\s+[^\s»])/); return m ? m[1] : s; };
  const tv = (tpl, val) => {
    const vt = {}; Object.keys(val || {}).forEach((k) => { vt[k] = typeof val[k] === 'string' ? t(val[k]) : val[k]; });
    return { tipo: 'testo', t: t(tpl, vt), v: CVR.Lingua.riempi(tpl, val) };
  };
  const parlato = (x) => opz('voce') && CVR.Voce.disponibile(x);
  const testoV = (x, extra) => Object.assign({ tipo: 'testo', t: (parlato(x) && opz('chiave')) ? primaFrase(t(x)) : t(x), v: x }, extra || {});
  function codiceRiga(id) {
    const m = String(id).match(/^((?:FL|AT|OP)-\d{3})-(.+)$/);
    if (!m) return '';
    const sez = m[2].replace('NF.', t('Non fare mai') + ' ').replace('OB.', t('Obbligo') + ' ').replace('DV.', t('Divieto') + ' ').replace('AV.', t('Avvertimento') + ' ');
    return `${t('Scheda')} ${m[1]} · ${/^[45]\./.test(m[2]) ? t('riga') + ' ' + m[2] : sez}`;
  }
  function perche(distr) {
    const testo = D().testo(distr);
    if (D().eId(distr)) return V('È una prescrizione vera della scheda, ma qui non è quella mancata.');
    if (/^non\b/i.test(testo)) return V('È un divieto: sta nel riquadro «Non fare mai». La check list descrive il gesto da fare.');
    if (/^\S+(are|ere|ire)\b/i.test(testo)) return V('È scritta all\'infinito, nella lingua del sapere: non dice un gesto che si vede e si conta.');
    return V('Non descrive il gesto preciso da osservare.');
  }
  const percentuale = (s, r) => (s + r > 0 ? Math.round((s / (s + r)) * 100) : null);
  const pct = (s, r) => { const p = percentuale(s, r); return p === null ? '–' : p + '%'; };

  /* ---------- pannelli ---------- */
  function pannello() {
    if (!G.P) G.P = new CVR.Pannello({ larghezza: 0.92, altezza: 0.7, px: 1100 });
    return G.P;
  }
  function apri(spec, distanza, angolo, verso) {
    // mentre si cade nessun altro pannello deve coprire quello della caduta: aspetta; se la partita ricomincia, non serve più
    if (CVR.Rischio.inCorso && !CVR.Rischio.parla) { G.inAttesa = [spec, distanza, angolo, verso]; return; }
    const p = pannello();
    if (CVR.facileOra && !spec.corpo) spec.corpo = 58;   // Partita facile: caratteri più grandi (il pannello li riduce solo se non ci stanno)
    p.mostra(spec);
    CVR.davanti(p, distanza || 1.15, -0.05, angolo || 0, verso || null);
    G.pannelloAperto = true; G.angoloPannello = angolo || 0; G.versoPannello = verso || null;
    // la voce legge i testi segnati del pannello, nell'ordine
    if (spec.voce !== false) {
      const voce = (spec.voce || []).concat(spec.blocchi.filter((b) => b.v).map((b) => b.v));
      if (voce.length && opz('voce')) CVR.Voce.sequenza(voce); else CVR.Voce.ferma();
    }
    if (CVR.Mov.desktop && verso) {
      const piedi = new THREE.Vector3(); CVR.Mov.piedi(piedi);
      CVR.Mov.vai(CVR.Mov.livello, piedi, p.el.object3D.position.clone().add(verso).multiplyScalar(0.5), true);
    } else if (CVR.Mov.desktop) CVR.Mov.livellaSguardo();
  }
  G.riprendi = function (butta) { const a = G.inAttesa; G.inAttesa = null; if (a && !butta) apri(...a); };
  function chiudi() { if (G.P) G.P.nascondi(); G.pannelloAperto = false; CVR.Voce.ferma(); }
  G.ripiazza = function () { if (G.pannelloAperto && G.P && G.P.visibile) CVR.davanti(G.P, 1.15, -0.05, G.angoloPannello || 0, G.versoPannello); };
  const battuta = (i, riserva) => { const x = frase('Rosa', i, riserva); return { tipo: 'testo', t: '«' + t(x) + '»', peso: 600, colore: CVR.COL.blu2, dim: 0.98, v: x }; };
  const avviso = (x, ok, ms, val) => { CVR.avviso(t(x, val), ok, ms); if (!val && opz('voce')) CVR.Voce.parla(x); };

  /* ---------- cartellina ---------- */
  function creaCartellina() {
    const desktop = CVR.Mov.desktop;
    const gen = desktop ? CVR.camera : CVR.manoNonDominante;
    G.C = new CVR.Pannello({ larghezza: desktop ? 0.2 : 0.21, altezza: desktop ? 0.27 : 0.285, px: 640, genitore: gen, sopra: desktop });
    const o = G.C.el.object3D;
    if (desktop) { o.position.set(-0.43, -0.12, -0.56); o.rotation.set(0, 0.55, 0); }
    else { o.position.set(0, 0.1, 0.03); o.rotation.set(-0.8, 0, 0); }
    aggiornaCartellina();
  }
  function eventoCorrente() {
    const iniz = (G.eventi || []).filter((e) => e.iniziato);
    return iniz[iniz.length - 1] || null;
  }
  function aggiornaCartellina() {
    if (!G.C) return;
    if (CVR.facileOra) { G.C.nascondi(); G.C.spec = null; return; }   // Partita facile: niente cartellina, basta la frase in alto
    const f = G.fase, b = [];
    if (f === 'intro' || f === 'memoria' || f === 'dpi') {
      b.push({ tipo: 'etichetta', t: t('Ingresso') }, { tipo: 'titolo', t: t('DPI') });
      b.push({ tipo: 'dati', coppie: [[t('Elmetto'), G.dpi.casco ? '✓' : '·', CVR.COL.verde], [t('Sottogola allacciato'), G.dpi.sottogola ? '✓' : '·', CVR.COL.verde], [t(X.dpi2), G.dpi.imbrac ? '✓' : '·', CVR.COL.verde]].slice(C.casco ? 0 : 2) });
    } else if (f === 'giro') {
      const tot = G.attive.length, trov = G.trovate.length, nomi = NOMI();
      b.push({ tipo: 'etichetta', t: t('Tempo 1 · Giro del cantiere') }, { tipo: 'titolo', t: t('Anomalie {a} su {b}', { a: trov, b: tot }) });
      b.push({ tipo: 'barra', valore: tot ? trov / tot : 0 });
      G.trovate.forEach((id) => b.push({ tipo: 'testo', t: '✓ ' + nomi[id], peso: 700, colore: CVR.COL.verde, dim: 0.86, dopo: 0.12 }));
      b.push({ tipo: 'testo', t: G.tetto ? '✓ ' + t(X.metaOk) : '○ ' + (C.procedura ? C.procedura().testoMeta() : t(X.metaDa)), peso: 600, colore: G.tetto ? CVR.COL.verde : CVR.COL.grigio, dim: 0.86 });
      if (G.mano) b.push({ tipo: 'esito', ok: null, t: t('In mano: portalo al punto arancione') });
      const voci = [];
      if (G.suggerimentoPronto()) voci.push({ id: 'sugg', t: t('Suggerimento') });
      voci.push({ id: 'fine', t: t('Ho finito il giro'), stile: 'primario' });
      b.push({ tipo: 'bottoni', voci, dim: 0.9 });
    } else if (f === 'provaferma' || f === 'pronti') {
      b.push({ tipo: 'etichetta', t: t('Tempo 2 · Linea di base') }, { tipo: 'riga', t: t(D().testo(RIGA_OSS)), codice: SCHEDA_OSS + ' · ' + NUM_OSS, dim: 0.8 }, tastoFerma());
    } else if (f === 'base' || f === 'dopo') {
      const ev = G.eventi, fatti = ev.filter((e) => e.iniziato).length, cur = eventoCorrente();
      b.push({ tipo: 'etichetta', t: f === 'base' ? t('Tempo 2 · Linea di base') : t('Tempo 2 · Dopo il feedback') });
      b.push({ tipo: 'riga', t: t(D().testo(RIGA_OSS)), codice: SCHEDA_OSS + ' · ' + NUM_OSS, dim: 0.8 });
      if (conFerma()) { const s = daSegnare(), e = s && ESITO_FERMA[s.stop.esito]; b.push(daRiconoscere() ? tastoCosi() : s ? { tipo: 'esito', ok: e[0], t: t(e[1]) + ' ' + t(e[2]) } : tastoFerma()); }
      b.push({ tipo: 'testo', t: t('Passaggio {n} di {m}', { n: Math.max(1, fatti), m: ev.length }), peso: 700, colore: CVR.COL.blu2, dim: 0.84, dopo: 0.3 });
      const ep = G.esitoPrev;
      if (opz('previsione') && cur && !cur.tDecisione && !G.assente) {
        b.push({ tipo: 'testo', t: t(X.prevedi), peso: 800, colore: CVR.COL.arancio, dim: 0.86, dopo: 0.25 });
        b.push({ tipo: 'bottoni', colonne: 2, dim: 0.84, alto: 0.95, voci: [
          { id: 'prevS', t: t('Sì'), sel: cur.previsione === 'S' }, { id: 'prevR', t: t('No'), sel: cur.previsione === 'R' }] });
      } else if (opz('previsione') && ep && !ep.pulito) {
        const x = ep.ok === true ? t('Previsione giusta.') : ep.ok === false ? t('Non come previsto: l\'hai visto succedere.') : (ep.na ? t(X.naPrev) : t('Nessuna previsione.'));
        b.push({ tipo: 'esito', ok: ep.ok, t: x });
      } else if (conFerma() && G.livello === 'Base' && cur && cur.tDecisione && !cur.svelato && !cur.finito) b.push({ tipo: 'testo', t: t('Se salta il gesto, premi «Ferma!».'), peso: 800, colore: CVR.COL.rosso, dim: 0.86, dopo: 0.25 });
      const tc = G.tacche;
      b.push({ tipo: 'bottoni', colonne: 3, alto: 1.6, dim: 0.84, voci: [
        { id: 'S', t: `I ${t('sicura')}\n${tc.S}`, stile: 'sicura' }, { id: 'R', t: `I ${t('a rischio')}\n${tc.R}`, stile: 'rischio' }, { id: 'NA', t: `N/A\n${tc.NA}`, stile: 'na' }] });
      b.push({ tipo: 'bottoni', voci: [{ id: 'annulla', t: t('Annulla l\'ultima tacca'), disattivo: !G.storicoTacche.length }], dim: 0.74, alto: 0.85 });
    } else {
      b.push({ tipo: 'etichetta', t: t('Cartellina del preposto') }, { tipo: 'titolo', t: 'Ogni gesto conta' });
      b.push({ tipo: 'testo', t: t('Segui il pannello davanti a te.'), dim: 0.9 });
    }
    G.C.mostra({ corpo: 28, blocchi: b, azione: cartellinaAzione, piede: SCHEDA_OSS + ' · Rev. 03' });
  }
  const tastoFerma = () => ({ tipo: 'bottoni', dim: 1.5, alto: 1.9, voci: [{ id: 'ferma', t: t('Ferma!').toUpperCase(), stile: 'ferma', disattivo: !!G.assente }] });
  const tastoCosi = () => ({ tipo: 'bottoni', dim: 1.5, alto: 1.9, voci: [{ id: 'ferma', t: t(T_('Così va bene')).toUpperCase(), stile: 'bene' }] });
  function cartellinaAzione(id) {
    if (id === 'ferma') return G.ferma();
    if (id === 'sugg') return G.suggerimento();
    if (id === 'fine') return G.chiediFineGiro();
    if (id === 'S' || id === 'R' || id === 'NA') return G.tacca(id);
    if (id === 'annulla') return G.annullaTacca();
    if (id === 'prevS' || id === 'prevR') return G.prevedi(id.slice(4));
  }
  G.aggiornaCartellina = aggiornaCartellina;

  /* ---------- avvio ---------- */
  G.avvia = function () {
    const imp = CVR.impostazioni; CVR.partita++; G.assente = false; G.attesaSottogola = false; CVR.togliAvviso(); if (CVR.Kit && CVR.Kit.sgombera) CVR.Kit.sgombera(); if (CVR.Kit && CVR.Kit.mossi) { CVR.Kit.mossi.forEach(([p, r], g) => { g.position.copy(p); g.rotation.copy(r); }); CVR.Kit.mossi.clear(); }
    if (G.fumetto) G.fumetto.nascondi(); if (G.velo) vignetta(false); if (G.secchioMesh) G.secchioMesh.visible = false;
    if (C.scuola) {   // scuola guida della PLE: niente anomalie né osservazione, la partita la conduce js/scuola.js
      G.fase = 'scuola'; G.inizio = Date.now(); CVR.facileOra = 0; G.livello = imp.livello; G.trovate = []; G.attive = [];
      CVR.Guida.crea(); CVR.Guida.ferma(); CVR.Guida.riparti(); CVR.Mov.raggioFacile(true); CVR.Mov.traduciSegnali();
      CVR.giocatoreAgganciato = false; CVR.accessoAperto = true; CVR.Mov.nascondiSegnali = false; CVR.Suoni.rumore(false);
      if (!G.dpiObj) creaPostazioneDPI();
      CVR.Rischio.prepara(); return CVR.Scuola.avvia();
    }
    annullaPezzo();   // chi cade o ricomincia con un pezzo in mano non se lo porta nella partita dopo
    G.fase = 'intro'; G.inAttesa = null;
    G.inizio = Date.now();
    CVR.facileOra = CVR.facile(); G.livello = CVR.facileOra ? 'Base' : imp.livello;
    CVR.Guida.crea(); CVR.Guida.ferma(); CVR.Guida.riparti(); CVR.Mov.raggioFacile(!!CVR.facileOra); if (G.tasti) G.tasti.nascondi();
    G.dpi = { casco: !C.casco, sottogola: !C.casco, imbrac: false };
    G.scelte = CVR.facileOra ? CVR.Anomalie.scegliFacili(C.k) : CVR.Anomalie.scegli(G.livello, CVR.anomaliePerPartita(), opz('caso'));
    G.attive = Object.keys(G.scelte);
    G.trovate = []; G.esiti = {}; G.falsi = []; G.suggerimenti = 0; G.tetto = false; G.aMano = [];
    G.ultimaScoperta = Date.now(); G.segnalate = new Set();
    G.tentativiBase = 0; G.hawthorneRipetuto = false; G.puntoScelto = '';
    G.primaPartita = null; G.memoria = null; G.serie = 0; G.segnaleVisto = false;
    G.esitoPrev = null; G.piano = ''; G.distintivi = []; G.punteggio = null; G.benessere = '';
    G.base = G.dopo = null; G.salvato = ''; G.mano = null;
    G.esito = null; G.note = new Set(); G.fbCorr = G.fbPos = null; G.riconosciuti = 0; G.prontoPer = ''; G.fineGiroT = 0; G.emergenza = null; CVR.Rischio.pausa = false;   // chi entra dopo non trova le risposte di chi c'era prima
    G.imprevisto = null; G.correzioniSquadra = 0; G.caduta = ''; G.regia = {}; G.regiaSeq = 0; G.regiaUsata = false;
    scegliGiorno();
    CVR.Mov.traduciSegnali();
    CVR.giocatoreAgganciato = false; CVR.accessoAperto = false;
    CVR.S.attivaZone(true);   // a fine giro le zone si spengono: senza questa riga, con «Nuova partita», elmetto e imbracatura non si potevano più prendere
    preparaScena(); CVR.Rischio.prepara(); G.tentazione = null; G.tentata = 0;
    if (!G.C) creaCartellina(); else aggiornaCartellina();
    CVR.Mov.vai('terra', CVR.S.punti.partenza.clone(), CVR.S.punti.guarda || new THREE.Vector3(0, 1.6, 0), true);
    CVR.Mov.nascondiSegnali = true; CVR.Mov.aggiornaSegnali();
    CVR.Suoni.rumore(G.livello === 'Avanzato');
    setTimeout(() => CVR.Percorso.ripasso(introduzione), 400);
  };
  function scegliGiorno() {
    const giorni = D().testi('Giorno');
    if (!giorni.length || !opz('giorno')) { G.giorno = giorni[1] || V('È martedì. Sono le sette e quaranta.'); }
    else {
      const i = (Number(CVR.leggiLocale('cvr_giorno', -1)) + 1) % giorni.length;
      CVR.scriviLocale('cvr_giorno', i);
      G.giorno = giorni[i];
    }
    const m = G.giorno.match(GIORNI_RE);
    G.giornoNome = m ? m[1].toLowerCase() : G.giorno.slice(0, 30);
  }

  function preparaScena() {
    const S = CVR.S;
    if (G.rosa && CVR.operai.has(G.rosa)) CVR.togliOperaio(G.rosa);
    CVR.operai.forEach((op) => { if (op.ruoloTempo2) CVR.togliOperaio(op); });
    G.rosa = null;
    if (opz('rosa')) {
      const dRosa = S.punti.dpi.clone().sub(S.punti.rosa);
      G.rosa = CVR.nuovoOperaio({ aspetto: 'rosa', pos: S.punti.rosa.clone(), direzione: Math.atan2(dRosa.x, dRosa.z), posa: 'fermo', sottogola: true });
      const rosa = G.rosa; setTimeout(() => { if (rosa.libero && CVR.operai.has(rosa)) rosa.congela(); }, 1200);
    }
    CVR.Anomalie.prepara(G.scelte);
    if (!G.dpiObj) creaPostazioneDPI();
    G.dpiObj.casco.visible = !!C.casco; G.dpiObj.imbrac.visible = true;
    if (G.marcatoreCaduta) G.marcatoreCaduta.visible = false;
    S.aggiornaOmbre();
  }
  function creaPostazioneDPI() {
    const S = CVR.S, g = new THREE.Group();
    const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
    const mBianco = lam(0xf4f4f2), mNero = lam(0x1d1f22), mGiallo = lam(0xf2c200), mMetallo = lam(0xb9bec4), mArancio = lam(0xe8711a);
    const cg = new THREE.Group();
    const calotta = new THREE.Mesh(new THREE.SphereGeometry(0.135, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mBianco); calotta.scale.set(1, 0.9, 1.12);
    const visiera = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.012, 18, 1, false, -Math.PI / 2, Math.PI), mBianco); visiera.position.z = 0.03;
    const nervatura = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.03, 0.24), mBianco); nervatura.position.y = 0.112;
    const sotto = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.008, 6, 16, Math.PI), mNero); sotto.rotation.set(0, Math.PI / 2, Math.PI);
    cg.add(calotta, visiera, nervatura, sotto); cg.position.set(-2.55, 1.04, 11.0); cg.rotation.y = 0.5; g.add(cg);
    const imb = new THREE.Group();
    const cinghia = (w, h, x, y, rz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.012), mNero); m.position.set(x, y, 0); m.rotation.z = rz || 0; imb.add(m); };
    cinghia(0.045, 0.62, -0.085, -0.31, 0.06); cinghia(0.045, 0.62, 0.085, -0.31, -0.06);
    cinghia(0.2, 0.04, 0, -0.2); cinghia(0.34, 0.05, 0, -0.62);
    [-0.1, 0.1].forEach((x) => { const c = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.014, 6, 14), mNero); c.position.set(x, -0.74, 0.02); c.rotation.x = 1.2; imb.add(c); });
    const anello = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 6, 12), mMetallo); anello.position.set(0, -0.06, -0.02); imb.add(anello);
    const fibbia = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.018), mMetallo); fibbia.position.set(0, -0.62, 0.012); imb.add(fibbia);
    const rotolo = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 6, 16), mGiallo); rotolo.position.set(0.02, -0.44, 0.05); imb.add(rotolo);
    const assorb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.04), mArancio); assorb.position.set(0.1, -0.5, 0.06); imb.add(assorb);
    const mosch = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 12), mMetallo); mosch.scale.set(0.7, 1.3, 1); mosch.position.set(0.1, -0.62, 0.07); imb.add(mosch);
    imb.position.set(-1.38, 1.72, 11.0); g.add(imb);
    CVR.scena.object3D.add(g);
    if (C.dpiKit) { imb.clear(); C.dpiKit(imb, CVR.S.h); }
    CVR.fondi(cg); CVR.fondi(imb);   // poche mesh: meno draw call
    if (C.abito) imb.children.slice().forEach((m) => { m.material = lam(C.abito === 'gilet' ? 0xd6f014 : 0xff5c0a); });
    // DPI veri: gli stessi modelli che indossano gli operai (in tutti i gradi, sono visti da vicino)
    new THREE.GLTFLoader().load('modelli/dpi.glb', (f) => {
      const pz = {}; f.scene.traverse((o) => { if (o.isMesh) pz[o.name.replace(/[^a-z].*$/i, '')] = o; });
      const mat = new THREE.MeshLambertMaterial({ map: pz.elmetto.material.map, side: THREE.DoubleSide });
      const metti = (gr, nomi, y, ry) => { gr.clear(); nomi.forEach((n) => { const m = new THREE.Mesh(pz[n].geometry, mat); m.castShadow = true; m.position.y = y; gr.add(m); }); gr.rotation.y = ry; };
      metti(cg, ['elmetto'], 0, 0.5); if (CVR.Mezzi && CVR.Mezzi.dpiNuovi) { cg.clear(); CVR.Mezzi.banco('elmetto')(cg); } if (!C.dpiKit) metti(imb, C.abito ? [C.abito] : ['imbracatura', 'cordino'], 0, 0.35);
      S.aggiornaOmbre();
    }, undefined, () => { /* restano quelli semplici */ });
    G.dpiObj = { casco: cg, imbrac: imb };
    S.zona('DPI-casco', 0.45, 0.35, 0.45, -2.55, 1.12, 11.0);
    S.zona('DPI-imbrac', 0.4, 0.9, 0.35, -1.38, 1.3, 11.0);
    S.zona('ANCORA', 0.35, 0.4, 0.35, S.ancora.x, S.ancora.y, S.ancora.z);
  }
  function rosaParla(on) {
    const r = G.rosa; if (!r) return;
    if (on) {
      CVR.camera.object3D.getWorldPosition(v1);
      const d = v1.sub(r.g.position);
      r.sequenza([{ tipo: 'posa', posa: 'parla', dur: 40, verso: Math.atan2(d.x, d.z) }]);
    } else r.sequenza([{ tipo: 'posa', posa: 'fermo', dur: 0.6 }, { tipo: 'chiama', fn: (o) => setTimeout(() => { if (o.libero && CVR.operai.has(o)) o.congela(); }, 300) }]);
  }
  const versoRosa = () => (G.rosa ? G.rosa.g.position.clone().add(new THREE.Vector3(0, 1.5, 0)) : null);

  /* ---------- prologo, domande a memoria, DPI ---------- */
  /* ---------- Partita facile: una cosa alla volta ---------- */
  const MOD = () => (CVR.facileOra ? 'primadopo' : CVR.impostazioni.modalita);
  function introFacile() {
    const x = C.procedura ? V('Oggi usi tu la piattaforma. Segui la frase in alto: ti dice una cosa alla volta.') : V('Oggi sei il preposto: trova i pericoli e aiuta chi rischia. Segui la frase in alto: ti dice una cosa alla volta.');
    apri({ blocchi: [{ tipo: 'etichetta', t: 'Cantiere VR' }, { tipo: 'titolo', t: t('Benvenuto in cantiere') }, testoV(x), { tipo: 'bottoni', alto: 1.5, voci: [{ id: 'ok', t: t('Inizia'), stile: 'primario' }] }],
      azione: () => { chiudi(); G.fase = 'prova'; CVR.camera.object3D.getWorldPosition(v1); const g = (CVR.S.punti.guarda || new THREE.Vector3()).clone().sub(v1); g.y = 0; g.normalize(); CVR.Guida.palla(v1.clone().addScaledVector(g, 2.2).add(new THREE.Vector3(0, -0.15, 0))); } });
  }
  G.pallaPresa = function () { CVR.Guida.palla(null); CVR.Suoni.trovato(); CVR.vibra(CVR.manoDominante, 0.8, 90); G.fase = 'dpi'; };
  function scopertaFacile(id) {
    const sp = D().campo(id, 'Spiegazione breve').replace(/^(Gesto a rischio|Carenza del cantiere):\s*/, ''), intero = D().campo(id, 'Spiegazione breve');
    G.esiti[id] = { classe: '', classeOk: null, rigaOk: null, sicurezza: '' }; if (!G.trovate.includes(id)) G.trovate.push(id);
    const tr = t(intero), k = tr.indexOf(':');   // via l'etichetta tecnica, anche nelle altre lingue
    let br = sp && k > 0 && k < 40 ? tr.slice(k + 1).trim() : tr; br = br.charAt(0).toUpperCase() + br.slice(1);
    apri({ blocchi: [{ tipo: 'esito', ok: true, t: t(V('Trovato!')), v: 'Trovato!' }, { tipo: 'titolo', t: t(CVR.Anomalie.TIPI[id].nome) }, { tipo: 'testo', t: parlato(intero) ? primaFrase(br) : br, v: intero }, { tipo: 'bottoni', alto: 1.3, voci: [{ id: 'ok', t: t('Guarda la correzione'), stile: 'primario' }] }],
      azione: () => { chiudi(); correggi(id, true); verificaFineGiro(); } });
  }
  function osservaFacile() {
    const S = CVR.S, guarda = dovePassano();
    CVR.Mov.vai(C.livB, S.punti.puntoB.clone(), guarda); G.puntoScelto = 'B'; G.puntoOss = { livello: C.livB, pos: S.punti.puntoB.clone() };
    const x = conFerma() ? V('Guarda chi passa. Se salta il gesto, premi subito «Ferma!». Poi scegli che cosa ha fatto.') : V('Guarda chi passa e premi il pulsante giusto. Ora conta un solo gesto.');
    setTimeout(() => apri({ blocchi: [{ tipo: 'titolo', t: t('Osserva la squadra') }, testoV(x), { tipo: 'riga', t: t(D().testo(RIGA_OSS)), codice: t('Il gesto da guardare'), v: D().testo(RIGA_OSS) }, { tipo: 'bottoni', alto: 1.3, voci: [{ id: 'ok', t: t('Inizia'), stile: 'primario' }] }],
      azione: () => { chiudi(); mettiTasti(guarda); iniziaOsservazione('base'); } }, 1.15, 0, guarda), 700);
  }
  /* pulsanti grandi davanti a chi osserva: i due per scegliere e, dove serve, «Ferma!» */
  function mettiTasti(verso) {
    const alto = conFerma() ? 0.34 : 0.2; if (G.tasti && G.tasti.h !== alto) { G.tasti.distruggi(); G.tasti = null; }
    if (!G.tasti) G.tasti = new CVR.Pannello({ larghezza: 0.84, altezza: alto, px: 1000 });
    CVR.camera.object3D.getWorldPosition(v1); const d = verso.clone().sub(v1); d.y = 0; d.normalize(); const o = G.tasti.el.object3D;
    o.position.copy(v1).addScaledVector(d, 0.95); o.position.y -= 0.64; o.lookAt(v1); G.tastiStato = '';
  }
  function aggiornaTasti(ora) {
    if (!CVR.facileOra || G.fase !== 'base' || !G.tasti) return;
    const e = G.eventi.find((x) => x.iniziato && !x.tacca && ora <= x.chiusura), pronto = !!(e && e.tDecisione && (e.stop || ora - e.tDecisione > 1300)), f = conFerma(), alt = f && daFermare().length > 0, k = (pronto ? 'si' + e.n : 'no') + (alt ? ' ferma' : '');
    if (k === G.tastiStato && G.tasti.visibile) return; G.tastiStato = k;
    G.tasti.mostra({ corpo: 46, blocchi: (f ? [{ tipo: 'bottoni', dim: 1.5, alto: 1.1, voci: [{ id: 'ferma', t: t('Ferma!').toUpperCase(), stile: 'ferma', disattivo: !alt }] }] : []).concat([{ tipo: 'bottoni', colonne: 2, alto: 2.4, voci: [{ id: 'S', t: '✓ ' + t(C.siFacile), stile: 'sicura', disattivo: !pronto }, { id: 'R', t: '✗ ' + t(C.noFacile), stile: 'rischio', disattivo: !pronto }] }]),
      azione: (id) => {
        if (id === 'ferma') return G.ferma();
        const ev = G.eventi.find((x) => x.iniziato && !x.tacca && x.tDecisione); if (!ev) return;
        G.tacca(id); ev.chiusura = CVR.tempo + 600; const ok = id === ev.reale;
        if (ok && id === 'R' && f && !ev.stop) { CVR.Suoni.ok(); return avviso(ev.tPericolo ? V('Giusto, è a rischio. La prossima volta fermalo subito.') : V('Giusto, è a rischio: fermalo!'), null, 2600); }
        if (ok) CVR.Suoni.ok(); else CVR.Suoni.no();
        avviso(ok ? (ev.reale === 'S' ? V('Giusto: è il gesto sicuro.') : V('Giusto: è un gesto a rischio.')) : (ev.reale === 'S' ? V('Riguarda: questo era il gesto sicuro.') : V('Riguarda: questo era un gesto a rischio.')), ok, 2600);
      } });
  }
  function feedbackFacile() {
    G.fase = 'feedback'; if (G.tasti) G.tasti.nascondi();
    const f = D().frasi('Feedback correttivo'), eff = (x) => /^S[ÌI]$/i.test(String(x['Efficace']).trim()), si = f.find(eff), no = CVR.mescola(f.filter((x) => !eff(x)))[0], due = CVR.mescola([si, no].filter(Boolean));
    const x = V('Un collega ha fatto il gesto a rischio. Scegli la frase che lo aiuta a cambiare.');
    apri({ blocchi: [{ tipo: 'titolo', t: t(X.fbNo) }, testoV(x), { tipo: 'bottoni', voci: due.map((y, i) => ({ id: String(i), t: '«' + t(y['Testo']) + '»', sinistra: true })) }], azione: (id) => esitoFeedback(due[+id], 'fbCorr', () => { const e = C.fase && C.fase.emergenza; if (e && opz('emergenza')) CVR.Kit.emergenza(e, !!G.fbCorr, finaleFacile); else finaleFacile(); }) });
  }
  function senzaPassaggi() { G.eventi = []; G.tacche = { S: 0, R: 0, NA: 0 }; return conteggio(); }
  /* una sola schermata: che cosa è andato bene, il gesto da ricordare, come ti senti */
  function finaleFacile() {
    if (G.tasti) G.tasti.nascondi(); CVR.Suoni.rumore(false); CVR.Suoni.trovato();
    G.base = G.base || senzaPassaggi(); G.dopo = senzaPassaggi(); G.fase = 'benessere';
    const b = G.base, bene = [], ple = C.procedura && C.procedura().fermate;
    if (C.procedura && G.tetto) bene.push(t('Hai usato la piattaforma in sei passi.'));
    if (ple && ple.giuste) bene.push(t('Fermarsi o andare avanti: {a} scelte giuste su {b}.', { a: ple.giuste, b: ple.fatte }));
    if (G.trovate.length) bene.push(t('Pericoli trovati: {a} su {b}.', { a: G.trovate.length, b: G.attive.length }));
    if (b.stop && b.stop.tempo) bene.push(t(T_('Persone fermate in tempo: {a} su {b}'), { a: b.stop.tempo, b: b.stop.rischi.length }) + '.');
    if (b.giusti) bene.push(t('Passaggi riconosciuti: {a} su {b}.', { a: b.giusti, b: b.totali }));
    if (G.fbCorr) bene.push(t('Hai scelto una frase che aiuta a cambiare.'));
    apri({ blocchi: [{ tipo: 'titolo', t: t('Che cosa hai fatto bene') }].concat(bene.slice(0, 4).map((x) => ({ tipo: 'esito', ok: true, t: x })), [
      { tipo: 'riga', t: t(D().testo(RIGA_OSS)), codice: t('Il gesto da ricordare'), v: D().testo(RIGA_OSS) }, { tipo: 'testo', t: t('Come ti senti adesso?'), peso: 800, colore: CVR.COL.blu },
      { tipo: 'bottoni', colonne: 3, alto: 1.3, voci: [{ id: 'Bene', t: t('Bene') }, { id: 'Un po\' stordito', t: t('Un po\' stordito') }, { id: 'Non bene', t: t('Non bene') }] }]),
      azione: (id) => { G.benessere = id; salvaRisultati(); epilogo(); } });
  }

  function introduzione() {
    if (CVR.facileOra) return introFacile();
    const ap = D().testi('Apertura').filter((x) => !GIORNI_RE.test(x));
    const comandi = CVR.Mov.desktop
      ? T_('Clicca per scegliere. Clicca a terra per spostarti, trascina il mouse per guardarti intorno, Q ed E per girarti.')
      : T_('Punta con il raggio e premi il grilletto per scegliere. Spingi la levetta in avanti, mira e rilasciala per spostarti. Levetta a destra o a sinistra per girarti.');
    const memoria = opz('memoria') && D().domande().length;
    const blocchi = [{ tipo: 'etichetta', t: t('Prologo') + (G.livello !== 'Base' ? ' · ' + t('Livello') + ' ' + t(G.livello) : '') },
      { tipo: 'titolo', t: t(G.giorno), v: G.giorno }];
    ap.forEach((x) => blocchi.push(testoV(x, { dopo: 0.15 })));
    blocchi.push({ tipo: 'esito', ok: null, t: t(comandi) });
    if (memoria) {
      blocchi.push({ tipo: 'testo', t: t('Hai già giocato al Cantiere VR?'), peso: 700, colore: CVR.COL.blu, dim: 0.95, dopo: 0.3 });
      blocchi.push({ tipo: 'bottoni', colonne: 2, voci: [{ id: 'prima', t: t('È la prima volta'), stile: 'primario' }, { id: 'gia', t: t('Ho già giocato') }] });
    } else blocchi.push({ tipo: 'bottoni', voci: [{ id: 'prima', t: t('Entra'), stile: 'primario' }] });
    apri({
      blocchi,
      azione: (id) => {
        G.primaPartita = memoria ? id === 'prima' : null;
        if (id === 'gia') domandeMemoria(() => { chiudi(); faseDPI(); });
        else { chiudi(); faseDPI(); }
      },
      piede: CVR.VERSIONE
    });
  }
  function domandeMemoria(poi) {
    G.fase = 'memoria'; aggiornaCartellina();
    const storia = CVR.leggiLocale('cvr_memoria', {});
    const chiave = (q) => String(q['ID domanda'] || q['Domanda']).trim();
    const peso = (q) => { const s = storia[chiave(q)] || {}; return (s.no || 0) * 2 - (s.si || 0) * 0.5 + (s.si || s.no ? 0 : 1) + Math.random() * 1.2; };
    const scelte = D().domande().map((q) => ({ q, p: peso(q) })).sort((a, b) => b.p - a.p).slice(0, 3).map((x) => x.q);
    G.memoria = { fatte: 0, giuste: 0 };
    let i = 0;
    const testata = () => ({ tipo: 'etichetta', t: t('A memoria · {n} di {m}', { n: i + 1, m: scelte.length }) });
    const domanda = () => {
      if (i >= scelte.length) return fine();
      apri({
        blocchi: [testata(), { tipo: 'titolo', t: t(scelte[i]['Domanda']), v: scelte[i]['Domanda'] },
          { tipo: 'testo', t: t('Rispondi nella testa o a voce, senza aiuti. Poi guarda la risposta.'), dim: 0.9, colore: CVR.COL.grigio },
          { tipo: 'bottoni', voci: [{ id: 'mostra', t: t('Mostra la risposta'), stile: 'primario' }] }],
        azione: () => risposta(scelte[i])
      });
    };
    const risposta = (q) => {
      const riga = String(q['Riga collegata'] || '').trim();
      apri({
        blocchi: [testata(), { tipo: 'testo', t: t(q['Domanda']), peso: 700, colore: CVR.COL.blu, dim: 0.95 },
          { tipo: 'riga', t: t(q['Risposta']), codice: D().eId(riga) ? codiceRiga(riga) : t('Risposta'), bordo: CVR.COL.blu2, sfondo: '#eaf2fb', v: q['Risposta'] },
          { tipo: 'testo', t: t('Ti era venuta in mente?'), peso: 700, dim: 0.92, dopo: 0.3 },
          { tipo: 'bottoni', colonne: 2, voci: [{ id: 'si', t: t('Sì, più o meno così') }, { id: 'no', t: t('No, non così') }] }],
        azione: (id) => {
          const s = storia[chiave(q)] || (storia[chiave(q)] = { si: 0, no: 0 });
          s[id]++; CVR.scriviLocale('cvr_memoria', storia);
          G.memoria.fatte++;
          if (id === 'si') { G.memoria.giuste++; CVR.Suoni.ok(); }
          i++; domanda();
        }
      });
    };
    const fine = () => {
      const m = G.memoria, tutte = m.giuste === m.fatte;
      const x = tutte ? V('Il ricordo è pronto: oggi lo metti alla prova in cantiere.') : V('Ripescare a memoria, anche sbagliando, aiuta a ricordare più a lungo. Le domande mancate tornano la prossima volta.');
      apri({
        blocchi: [{ tipo: 'etichetta', t: t('A memoria') }, { tipo: 'esito', ok: tutte ? true : null, t: t('{a} risposte su {b}.', { a: m.giuste, b: m.fatte }) }, testoV(x),
          { tipo: 'bottoni', voci: [{ id: 'ok', t: t('Vai all\'ingresso'), stile: 'primario' }] }],
        azione: () => poi()
      });
    };
    domanda();
  }
  function faseDPI() {
    G.fase = 'dpi'; aggiornaCartellina();
    CVR.Mov.vai('terra', CVR.S.punti.dpi.clone(), CVR.S.punti.guardaDpi || new THREE.Vector3(-2.0, 1.2, 11.0));
    setTimeout(() => {
      if (G.fase !== 'dpi' || G.dpi.imbrac || (C.casco && G.dpi.casco)) return;   // chi è già partito non perde il pulsante del sottogola
      const istr = CVR.Mov.desktop ? X.dpiClic : X.dpiVR;
      const blocchi = [{ tipo: 'etichetta', t: G.rosa ? t('Rosa · capocantiere') : t('Ingresso') }];
      if (G.rosa) { rosaParla(true); blocchi.push(battuta(0, 'Buongiorno. Oggi il giro lo fai tu.')); }
      blocchi.push({ tipo: 'titolo', t: t('Prima di entrare: i tuoi DPI') }, testoV(istr), { tipo: 'bottoni', voci: [{ id: 'ok', t: t('Ho capito'), stile: 'primario' }] });
      apri({ blocchi, azione: () => { rosaParla(false); chiudi(); } }, 1.1, G.rosa ? 0.62 : 0, versoRosa());
    }, 500);
  }
  function dpiCasco() {
    if (G.dpi.casco) return;
    G.dpi.casco = true; G.dpiObj.casco.visible = false; CVR.Suoni.ok(); aggiornaCartellina();
    const idR = D().campo(C.idTut, 'Riga o prescrizione giusta') || C.rigaDpi, riga = D().testo(idR), rr = D().riga(idR);
    const desk = CVR.Mov.desktop;
    G.attesaSottogola = !desk;
    if (CVR.facileOra) {
      const xf = desk ? V('Allaccia il sottogola: senza, l\'elmetto cade.') : V('Allaccia il sottogola: porta la mano sotto il mento, oppure punta il pulsante, e premi il grilletto.');
      apri({ blocchi: [testoV(xf, { t: t(xf) }), { tipo: 'bottoni', alto: 1.5, voci: [{ id: 'allaccia', t: t('Allaccia il sottogola'), stile: 'primario' }] }], azione: (id) => { if (id === 'allaccia') allacciaSottogola(); } }, 1.0); return;
    }
    const x = desk ? V('Premi il pulsante per allacciare il sottogola.') : V('Fallo davvero: porta la mano sotto il mento e premi il grilletto.');
    apri({
      blocchi: [
        { tipo: 'etichetta', t: t('La prima riga della check list') },
        { tipo: 'riga', t: t(riga), codice: String(idR).slice(0, 6) + (C.k === 'copertura' ? ' · ' + t('Rifacimento di copertura') : rr && CVR.Lingua.codice === 'it' ? ' · ' + rr.titolo : ''), v: riga },
        testoV(x),
        { tipo: 'bottoni', voci: [{ id: 'allaccia', t: t('Allaccia il sottogola'), stile: desk ? 'primario' : 'opzione' }] }
      ],
      azione: (id) => { if (id === 'allaccia') allacciaSottogola(); }
    }, 1.0);
  }
  function allacciaSottogola() {
    if (G.dpi.sottogola) return;
    G.dpi.sottogola = true; G.attesaSottogola = false;
    CVR.Suoni.aggancio(); CVR.vibra(CVR.manoDominante, 0.8, 90);
    chiudi(); aggiornaCartellina();
    avviso(X.sottoOk, true, 2600);
    controllaDPI();
  }
  function dpiImbrac() {
    if (G.dpi.imbrac) return;
    G.dpi.imbrac = true; G.dpiObj.imbrac.visible = false; CVR.Suoni.ok(); aggiornaCartellina();
    avviso(X.dpi2Ok, true, 2000);
    controllaDPI();
  }
  function controllaDPI() {
    if (!(G.dpi.casco && G.dpi.sottogola && G.dpi.imbrac)) return;
    if (CVR.facileOra) { G.fase = 'entra'; setTimeout(() => { if (C.livFacile) CVR.Mov.vai(C.livFacile, C.doveFacile.clone(), C.doveFacile.clone().add(new THREE.Vector3(0, 1.2, -4))); setTimeout(iniziaGiro, C.livFacile ? 500 : 0); }, 1500); return; }
    setTimeout(() => {
      const blocchi = [{ tipo: 'etichetta', t: t('Tempo 1 · Giro del cantiere') }, { tipo: 'titolo', t: t('Trova le anomalie') }];
      if (G.rosa) { rosaParla(true); blocchi.push(battuta(1, 'Guarda tutto, anche quello che è in regola.')); }
      blocchi.push(tv(X.giro, { n: G.attive.length, p: premiIt() }));
      blocchi.push({ tipo: 'bottoni', voci: [{ id: 'via', t: t('Entra in cantiere'), stile: 'primario' }] });
      apri({ blocchi, azione: () => { rosaParla(false); chiudi(); iniziaGiro(); } }, 1.1, G.rosa ? 0.62 : 0, versoRosa());
    }, 900);
  }

  /* ---------- Tempo 1 ---------- */
  function iniziaGiro() {
    G.fase = 'giro'; G.inizioGiro = Date.now(); G.ultimaScoperta = Date.now();
    CVR.accessoAperto = true; CVR.Mov.nascondiSegnali = false; CVR.Mov.aggiornaSegnali();
    if (CVR.facileOra && !C.procedura) G.tetto = true;   // Partita facile: si resta su un livello
    CVR.S.attivaZone(true);
    if (C.procedura) C.procedura().inizio();   // PLE: i sei passi in prima persona
    aggiornaCartellina();
  }
  G.suggerimentoPronto = () => !CVR.facileOra && G.fase === 'giro' && Date.now() - G.ultimaScoperta > 60000 && G.trovate.length < G.attive.length;
  G.suggerimento = function () {
    const manca = G.attive.find((id) => !G.trovate.includes(id));
    if (!manca) return;
    G.suggerimenti++; G.ultimaScoperta = Date.now() - 30000;
    CVR.avviso(t('Suggerimento') + ': ' + (CVR.Anomalie.suggerimento(manca, D().campo(manca, 'Suggerimento')) || t('guarda con calma ogni livello.')), null, 4400);
    aggiornaCartellina();
  };
  G.zonaCliccata = function (id, el) {
    id = (el && el.dataset.zona) || id;
    if (id === 'DPI-casco' && G.fase === 'dpi') return dpiCasco();
    if (id === 'DPI-imbrac' && G.fase === 'dpi') return dpiImbrac();
    if (id === 'ANCORA') return G.agganciaGiocatore();
    if (id === 'MANO') return posaPezzo(true);
    if (G.mano && G.mano.alza && el === G.mano.zonaAlza) return posaPezzo(true);
    if (G.fase !== 'giro' || G.pannelloAperto) return;
    if (el.dataset.corretta) { avviso(T_('Già sistemata: ora è in regola.'), true, 1600); return; }
    el.object3D.getWorldPosition(v1);
    const modo = MOD();
    if (/^A\d+$/.test(id)) {
      if (!G.attive.includes(id)) return;
      if (G.trovate.includes(id)) { avviso('L\'hai già segnalata.', null, 1500); return; }
      G.ultimaScoperta = Date.now();
      if (modo !== 'conferma') { CVR.Suoni.trovato(); CVR.S.evidenzia(v1.clone()); } else CVR.Suoni.clic();
      CVR.vibra(CVR.manoDominante, 0.7, 60);
      scoperta(id);
    } else if (/^R\d+$/.test(id)) {
      const chiave = id + ':' + Math.round(v1.x * 2) + ':' + Math.round(v1.y);
      if (!G.segnalate.has(chiave)) { G.segnalate.add(chiave); G.falsi.push(id); }
      if (modo === 'conferma') { CVR.Suoni.clic(); avviso('Segnalazione registrata.', null, 1500); return; }
      CVR.Suoni.no();
      const sp = D().campo(id, 'Spiegazione breve');
      CVR.avviso(t(sp || 'Qui è in regola.'), true, 3600);
      if (opz('voce') && sp) CVR.Voce.parla(sp);
    }
  };
  function chiediSicurezza(poi) {
    if (!opz('sicurezza')) return poi('');
    apri({
      blocchi: [
        { tipo: 'etichetta', t: t('Prima di vedere la risposta') },
        { tipo: 'titolo', t: t('Quanto sei sicuro?') },
        { tipo: 'bottoni', colonne: 3, alto: 1.7, voci: [{ id: 'indovino', t: t('Tiro a indovinare') }, { id: 'abbastanza', t: t('Abbastanza') }, { id: 'sicuro', t: t('Sicuro') }] }
      ],
      azione: (id) => poi(id)
    });
  }
  function scoperta(id) {
    if (CVR.facileOra) return scopertaFacile(id);
    const tipo = D().campo(id, 'Tipo');
    const modo = CVR.impostazioni.modalita;
    apri({
      blocchi: [
        { tipo: 'etichetta', t: t('Segnalazione') },
        { tipo: 'titolo', t: t('Che cosa hai visto?') },
        { tipo: 'testo', t: t('Decidi prima di sapere: è un comportamento della persona o una mancanza del cantiere?') },
        { tipo: 'bottoni', voci: [
          { id: 'Gesto', t: t('Un gesto a rischio di chi lavora') },
          { id: 'Cantiere', t: t('Una carenza del cantiere: protezioni, mezzi o DPI che mancano') }] }
      ],
      azione: (scelta) => {
        const giusto = scelta === tipo;
        G.esiti[id] = { classe: scelta, classeOk: giusto, rigaOk: null, sicurezza: '' };
        if (!G.trovate.includes(id)) G.trovate.push(id);
        aggiornaCartellina();
        if (modo === 'conferma') {
          return chiediSicurezza((s) => {
            G.esiti[id].sicurezza = s;
            chiudi(); avviso('Segnalazione registrata.', null, 1500); verificaFineGiro();
          });
        }
        domandaRiga(id, giusto);
      }
    });
  }
  function domandaRiga(id, classeOk) {
    const tipo = D().campo(id, 'Tipo');
    const giusta = D().campo(id, 'Riga o prescrizione giusta');
    const distr = [D().campo(id, 'Distrattore 1 (ID o testo)'), D().campo(id, 'Distrattore 2 (ID o testo)')].filter(Boolean);
    const opzioni = CVR.mescola([{ id: 'giusta', t: D().testo(giusta) }].concat(distr.map((d, i) => ({ id: 'd' + i, t: D().testo(d), src: d }))));
    const x = classeOk
      ? (tipo === 'Gesto' ? V('Giusto: è un gesto a rischio.') : V('Giusto: è una carenza del cantiere.'))
      : (tipo === 'Gesto' ? V('Non proprio: qui il cantiere ha ciò che serve, è il gesto della persona a mancare.') : V('Non proprio: qui manca una protezione del cantiere, la persona non può rimediare da sola.'));
    apri({
      blocchi: [
        { tipo: 'esito', ok: classeOk, t: t(x), v: x },
        { tipo: 'titolo', t: tipo === 'Gesto' ? t('Quale riga della check list osservi?') : t('Quale prescrizione non è rispettata?') },
        { tipo: 'bottoni', voci: opzioni.map((o) => ({ id: o.id, t: t(o.t), sinistra: true })), dim: 0.9 }
      ],
      azione: (scelta2) => {
        const scelto = opzioni.find((o) => o.id === scelta2);
        chiediSicurezza((s) => esitoRiga(id, scelta2 === 'giusta', scelto, s));
      }
    });
  }
  function esitoRiga(id, ok, scelto, sicurezza) {
    const e = G.esiti[id];
    e.rigaOk = ok; e.sicurezza = sicurezza;
    const tuttoGiusto = ok && e.classeOk;
    const breve = opz('calano') && tuttoGiusto && G.serie >= 2;
    G.serie = tuttoGiusto ? G.serie + 1 : 0;
    if (ok) CVR.Suoni.ok(); else CVR.Suoni.no();
    const giusta = D().campo(id, 'Riga o prescrizione giusta');
    const r = D().riga(giusta);
    const x = ok ? (sicurezza === 'indovino' ? V('Esatto, anche se tiravi a indovinare: ora sai perché.') : V('Esatto.')) : perche(scelto.src);
    const testa = [{ tipo: 'esito', ok, t: t(x), v: x }];
    const xs = V('Eri sicuro: è proprio l\'errore da ricordare, perché in cantiere si fa senza dubbi.');
    if (!ok && sicurezza === 'sicuro') testa.push({ tipo: 'esito', ok: null, t: t(xs), v: xs });
    testa.push({ tipo: 'riga', t: t(D().testo(giusta)), codice: codiceRiga(giusta) + (r && r.riferimento ? ' · ' + r.riferimento : '') });
    const primadopo = MOD() === 'primadopo';
    const mano = opz('mani') && CVR.Anomalie.TIPI[id].mani;
    const avanti = { id: 'avanti', t: mano ? t('Sistemala tu') : (primadopo ? t('Guarda la correzione') : t('Avanti')), stile: 'primario' };
    const mostra = (aperta) => {
      const sp = D().campo(id, 'Spiegazione breve');
      const corpo = aperta || !breve ? [testoV(sp, { dim: 0.95 })] : [];
      let voci = breve && !aperta ? [{ id: 'perche', t: t('Perché?') }, avanti] : [avanti];
      if (mano) voci = voci.concat([{ id: 'dopo', t: t('Dopo') }]);
      apri({
        blocchi: testa.concat(corpo, [{ tipo: 'bottoni', colonne: Math.min(3, voci.length), voci }]),
        azione: (z) => {
          if (z === 'perche') return mostra(true);
          chiudi();
          if (z === 'avanti' && mano) return prendiPezzo(id);
          if (primadopo || z === 'dopo') correggi(id, primadopo);
          verificaFineGiro();
        }
      });
    };
    mostra(false);
  }
  function correggi(id, mostra) {
    if (G.esiti[id]) G.esiti[id].corretta = true;
    const pos = CVR.Anomalie.correggi(id);
    if (mostra && pos) {
      CVR.S.evidenzia(pos);
      const c = D().campo(id, 'Correzione (prima e dopo)');
      CVR.avviso(t('Correzione') + ': ' + t(c || 'sistemato.'), true, 3200);
    }
  }

  /* ---------- correggere con le proprie mani ---------- */
  function prendiPezzo(id) {
    const m = CVR.Anomalie.daCorreggereAMano(id);
    if (!m) { correggi(id, true); verificaFineGiro(); return; }
    G.mano = Object.assign({ id }, m);
    if (m.alza) {
      // recinzione: si rialza puntandola e premendo il grilletto
      G.mano.zonaAlza = m.alza.zonaTerra;
      avviso(CVR.Mov.desktop ? X.alzaClic : X.alzaVR, null, 3600);
      CVR.S.evidenzia(m.bersaglio);
      aggiornaCartellina();
      return;
    }
    const gen = CVR.Mov.desktop ? CVR.camera.object3D : CVR.manoDominante.object3D;
    m.pezzo.position.set(CVR.Mov.desktop ? 0.25 : 0, CVR.Mov.desktop ? -0.35 : 0, CVR.Mov.desktop ? -0.9 : -0.1);
    if (CVR.Mov.desktop) m.pezzo.scale.multiplyScalar(0.6);
    gen.add(m.pezzo);
    // zona attorno al punto di arrivo: si posa puntandola (computer) o con la mano vicina (visore)
    G.mano.zona = CVR.S.zona('MANO', 1.6, 1.0, 1.0, m.bersaglio.x, m.bersaglio.y, m.bersaglio.z);
    G.mano.zona.classList.add('clic');
    CVR.Suoni.aggancio();
    avviso(CVR.Mov.desktop ? 'Ora clicca il punto arancione per posarlo.' : 'Portalo al punto arancione: avvicina la mano e premi il grilletto.', null, 4200);
    aggiornaCartellina();
  }
  function togliZona(m) {
    if (!m.zona || !m.zona.parentNode) return;
    Object.values(CVR.S.zone).forEach((l) => { const k = l.indexOf(m.zona); if (k >= 0) l.splice(k, 1); });
    m.zona.parentNode.removeChild(m.zona);
  }
  function posaPezzo(daClic) {
    const m = G.mano; if (!m) return;
    if (m.alza) {
      if (!daClic) return;
      const f = m.alza; G.mano = null;
      CVR.Suoni.aggancio(); CVR.vibra(CVR.manoDominante, 0.8, 120);
      CVR.Anomalie.rialza(f, () => { finePezzo(m.id); });
      return;
    }
    if (!CVR.Mov.desktop && daClic) {
      // nel visore il punto si raggiunge con la mano: dal raggio vale solo da vicino
      CVR.Mov.testa(v1);
      if (v1.distanceTo(m.bersaglio) > 2.6) { avviso('Avvicinati al punto arancione.', null, 1800); return; }
    }
    if (m.pezzo && m.pezzo.parent) m.pezzo.parent.remove(m.pezzo);
    if (m.fantasma && m.fantasma.parent) m.fantasma.parent.remove(m.fantasma);
    togliZona(m);
    G.mano = null;
    CVR.Suoni.aggancio(); CVR.vibra(CVR.manoDominante, 0.9, 140);
    finePezzo(m.id);
  }
  function finePezzo(id) {
    G.aMano.push(id);
    correggi(id, false);
    CVR.Suoni.ok();
    avviso(V('Fatto con le tue mani: ora è in regola.'), true, 2600);
    aggiornaCartellina();
    verificaFineGiro();
  }
  function annullaPezzo() {
    const m = G.mano; if (!m) return;
    if (m.pezzo && m.pezzo.parent) m.pezzo.parent.remove(m.pezzo);
    if (m.fantasma && m.fantasma.parent) m.fantasma.parent.remove(m.fantasma);
    togliZona(m);
    G.mano = null;
    correggi(m.id, false);
  }

  function verificaFineGiro() {
    // la caduta trattenuta, se accesa, viene prima della fine del giro
    if (opz('caduta') && C.caduta && !G.caduta && G.tetto) return;
    if (G.fase === 'giro' && G.trovate.length >= G.attive.length && G.tetto && !G.mano) setTimeout(() => { if (G.fase !== 'giro') return; if (G.pannelloAperto || CVR.Rischio.inCorso) return verificaFineGiro(); fineGiro(); }, 1800);   // con un pannello aperto si aspetta che si chiuda
  }
  G.chiediFineGiro = function () {
    if (G.pannelloAperto) return;
    const manca = G.attive.length - G.trovate.length;
    if (manca === 0 && G.tetto && !G.mano) return fineGiro();
    const righe = [];
    if (manca > 0) righe.push(t('Hai trovato {a} anomalie su {b}.', { a: G.trovate.length, b: G.attive.length }));
    if (!G.tetto) righe.push(t(X.metaNo));
    if (G.mano) righe.push(t('Hai ancora in mano un pezzo da posare.'));
    apri({
      blocchi: [
        { tipo: 'etichetta', t: t('Tempo 1') }, { tipo: 'titolo', t: t('Chiudi il giro?') },
        { tipo: 'testo', t: righe.join(' ') },
        { tipo: 'bottoni', colonne: 2, voci: [{ id: 'cerca', t: t('Continuo a cercare') }, { id: 'chiudi', t: t('Chiudo il giro'), stile: 'primario' }] }
      ],
      azione: (id) => { chiudi(); if (id === 'chiudi') fineGiro(); }
    });
  };
  /* la tentazione arriva a metà del giro, quando nessun pannello è aperto */
  function tickTentazione() {
    const d = (C.fase && C.fase.tentazione) || (CVR.TENTAZIONI || {})[C.k]; if (!d || G.fase !== 'giro' || G.tentazione || G.pannelloAperto || G.mano || CVR.facileOra || !opz('tentazione') || CVR.Rischio.inCorso) { G.tentata = 0; return; }
    if (!G.tetto || G.trovate.length < 1 || G.trovate.length >= G.attive.length) return;
    if (!G.tentata) { G.tentata = Date.now(); return; } if (Date.now() - G.tentata < 5000 / (CVR.velocita || 1)) return;
    G.tentata = 0; CVR.Rischio.tentazione(d, () => { G.ultimaScoperta = Date.now(); verificaFineGiro(); });
  }
  function fineGiro() {
    if (G.fase !== 'giro') return;
    annullaPezzo();
    G.fase = 'fineGiro'; G.fineGiroT = Date.now();
    CVR.S.attivaZone(false);
    // il cantiere viene sistemato per ciò che è stato segnalato
    G.trovate.forEach((id) => { if (!(G.esiti[id] && G.esiti[id].corretta)) correggi(id, false); });
    aggiornaCartellina();
    if (CVR.facileOra) { CVR.Anomalie.liberaPerOsservazione(); CVR.accessoAperto = false; CVR.Mov.nascondiSegnali = true; if (C.procedura) C.procedura().allaSquadra(); CVR.Mov.aggiornaSegnali(); return CVR.facileOra === 8 ? osservaFacile() : C.procedura ? finaleFacile() : feedbackFacile(); }
    const poi = () => CVR.Rischio.conto(sceltaPunto);
    if (MOD() === 'conferma') return rivediGiro(poi);
    poi();
  }
  function rivediGiro(poi) {
    const nomi = NOMI();
    const coppie = G.attive.map((id) => {
      const e = G.esiti[id];
      if (!e) return [nomi[id] + ': ' + t('non trovata'), '✗', CVR.COL.rosso];
      return [`${nomi[id]}: ${t(D().campo(id, 'Tipo') === 'Gesto' ? T_('gesto') : T_('cantiere'))}`, e.classeOk ? '✓' : '✗', e.classeOk ? CVR.COL.verde : CVR.COL.rosso];
    });
    if (G.falsi.length) coppie.push([t('Elementi in regola segnalati'), String(G.falsi.length), CVR.COL.arancio]);
    const sicuriSbagliati = G.trovate.filter((id) => G.esiti[id] && !G.esiti[id].classeOk && G.esiti[id].sicurezza === 'sicuro').length;
    const blocchi = [{ tipo: 'etichetta', t: t('Tempo 1 · Le tue segnalazioni') }, { tipo: 'titolo', t: t('Come è andato il giro') }, { tipo: 'dati', coppie }];
    if (sicuriSbagliati) blocchi.push({ tipo: 'esito', ok: null, t: t('Errori fatti con sicurezza: {n}. Sono i più utili da ricordare.', { n: sicuriSbagliati }) });
    blocchi.push({ tipo: 'testo', t: t('Le spiegazioni complete sono nel riepilogo finale.'), dim: 0.85, colore: CVR.COL.grigio },
      { tipo: 'bottoni', voci: [{ id: 'ok', t: t('Avanti'), stile: 'primario' }] });
    apri({ blocchi, azione: () => { chiudi(); poi(); } });
  }

  /* ---------- aggancio del corsista, livelli, vento, caduta trattenuta ---------- */
  G.agganciaGiocatore = function () {
    if (C.procedura) return;   // PLE: ci si aggancia nel cestello, al quarto passo
    if (CVR.giocatoreAgganciato || !CVR.accessoAperto || CVR.Mov.livello !== C.livGate) return;
    CVR.Mov.piedi(v1);
    if (v1.distanceTo(CVR.S.ancora) > 4) { avviso(X.gateLontano, null, 1800); return; }
    CVR.giocatoreAgganciato = true;
    if (C.cordino) CVR.Suoni.aggancio(); else CVR.Suoni.ok(); CVR.vibra(CVR.manoDominante, 0.9, 120);
    CVR.Mov.aggiornaSegnali();
    G.agganciato = true;
    const sp = D().campo(C.idGate, 'Spiegazione breve') || X.gateOk;
    CVR.avviso(t(sp), true, 3600); if (opz('voce')) CVR.Voce.parla(sp);
  };
  function segnaleQuota() {
    CVR.Suoni.raffica();
    [CVR.manoDominante, CVR.manoNonDominante].forEach((m) => CVR.vibra(m, 0.85, 280));
    setTimeout(() => [CVR.manoDominante, CVR.manoNonDominante].forEach((m) => CVR.vibra(m, 0.5, 200)), 520);
    if (!G.segnaleVisto) {
      G.segnaleVisto = true;
      setTimeout(() => avviso(X.vento, null, 4600), 700);
    }
  }
  G.cambioLivello = function (nuovo, prima) {
    if (!C.procedura && nuovo === C.livMeta && G.fase === 'giro' && !G.tetto) { G.tetto = true; aggiornaCartellina(); verificaFineGiro(); if (opz('caduta') && C.caduta && !G.caduta) setTimeout(proponiCaduta, 1600); }
    if (prima === C.livMeta && nuovo === C.livGate) { CVR.giocatoreAgganciato = false; CVR.Mov.aggiornaSegnali(); }
    else if (X.vento && nuovo === C.livGate && G.fase === 'giro' && !CVR.giocatoreAgganciato && opz('vento')) segnaleQuota();
  };
  /* scena facoltativa: annunciata, si può saltare; il punto di vista scende di mezzo metro e il cordino trattiene */
  function proponiCaduta() {
    if (G.fase !== 'giro' || CVR.Mov.livello !== 'tetto' || G.pannelloAperto) { if (G.fase === 'giro' && !G.caduta) setTimeout(proponiCaduta, 2500); return; }
    const x = V('Scena facoltativa: vicino al bordo il piede scivola e il cordino ti trattiene. È breve e senza vista nel vuoto. Vuoi provarla?');
    apri({
      blocchi: [{ tipo: 'etichetta', t: t('Caduta trattenuta') }, testoV(x), { tipo: 'bottoni', colonne: 2, voci: [{ id: 'si', t: t('Sì, sono pronto'), stile: 'primario' }, { id: 'no', t: t('No, salta') }] }],
      azione: (id) => {
        chiudi();
        if (id === 'no') { G.caduta = 'saltata'; verificaFineGiro(); return; }
        G.caduta = 'in attesa';
        const S = CVR.S, z = 4.55, pos = new THREE.Vector3(S.ACC.x - 1.1, S.yTetto(z) + 0.02, z);
        if (!G.marcatoreCaduta) {
          G.marcatoreCaduta = new THREE.Mesh(new THREE.CircleGeometry(0.32, 24), new THREE.MeshBasicMaterial({ color: 0xE8711A, transparent: true, opacity: 0.75 }));
          CVR.scena.object3D.add(G.marcatoreCaduta);
          G.zonaCaduta = CVR.S.zona('CADUTA', 0.8, 0.3, 0.8, pos.x, pos.y + 0.1, pos.z);
          G.zonaCaduta.addEventListener('click', () => { if (G.caduta === 'in attesa') CVR.Mov.vai('tetto', pos.clone(), pos.clone().add(new THREE.Vector3(0, 0.5, 3))); });
        }
        G.marcatoreCaduta.position.copy(pos); G.marcatoreCaduta.rotation.x = -Math.PI / 2 + Math.atan(0.32); G.marcatoreCaduta.visible = true;
        G.puntoCaduta = pos;
        avviso(V('Vai sul punto arancione vicino al bordo.'), null, 3200);
      }
    });
  }
  function tickCaduta() {
    if (G.caduta !== 'in attesa' || CVR.Mov.livello !== 'tetto') return;
    CVR.Mov.piedi(v1);
    if (Math.hypot(v1.x - G.puntoCaduta.x, v1.z - G.puntoCaduta.z) > 0.75) return;
    G.caduta = 'fatta'; G.marcatoreCaduta.visible = false;
    CVR.togliAvviso(); chiudi();
    const rig = CVR.Mov.rig.object3D, y0 = rig.position.y;
    const velo = vignetta(true);
    CVR.Suoni.scivolata();
    [CVR.manoDominante, CVR.manoNonDominante].forEach((m) => CVR.vibra(m, 1, 380));
    let tt = 0; const n = CVR.partita;
    CVR.anima((dt) => {
      if (n !== CVR.partita) return false;
      tt += dt / CVR.velocita;
      const s = tt / 1000;
      let dy;
      if (s < 0.32) dy = -0.5 * (s / 0.32) ** 2;                      // scivola
      else if (s < 0.6) dy = -0.5 - 0.06 * Math.sin((s - 0.32) / 0.28 * Math.PI);   // il cordino tende
      else if (s < 1.8) dy = -0.5;
      else if (s < 3.3) dy = -0.5 * (1 - (s - 1.8) / 1.5);           // ti rialzi
      else dy = 0;
      rig.position.y = y0 + dy;
      velo.material.opacity = s < 2.6 ? Math.min(0.85, s * 3) : Math.max(0, 0.85 - (s - 2.6) * 1.2);
      if (s >= 3.4) {
        rig.position.y = y0; vignetta(false);
        const x = V('Il cordino agganciato alla linea vita ti ha trattenuto: è il gesto di prima, all\'accesso, che ti ha protetto.');
        apri({ blocchi: [{ tipo: 'etichetta', t: t('Caduta trattenuta') }, { tipo: 'esito', ok: true, t: t(x), v: x }, { tipo: 'bottoni', voci: [{ id: 'ok', t: t('Avanti'), stile: 'primario' }] }], azione: () => { chiudi(); verificaFineGiro(); } });
        return false;
      }
      return true;
    });
  }
  function vignetta(on) {
    if (!G.velo) {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const x = c.getContext('2d'), gr = x.createRadialGradient(128, 128, 0, 128, 128, 128);
      // tunnel: il centro resta chiaro, i lati si scuriscono (riduce il malessere da movimento)
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.18, 'rgba(0,0,0,0)'); gr.addColorStop(0.32, 'rgba(0,0,0,0.55)');
      gr.addColorStop(0.45, 'rgba(0,0,0,0.93)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
      x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
      const tx = new THREE.CanvasTexture(c);
      G.velo = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false }));
      G.velo.position.set(0, 0, -0.32); G.velo.renderOrder = 999;
      CVR.camera.object3D.add(G.velo);
    }
    G.velo.visible = on; if (!on) G.velo.material.opacity = 0;
    return G.velo;
  }

  /* ---------- Tempo 2: punto di osservazione ---------- */
  /* dove si guarda per vedere la squadra: tra il punto in cui decide e il primo pezzo di strada che fa dopo */
  function dovePassano() {
    const O = CVR.S.oss, dove = O.decisione.clone(), passi = [];
    if (typeof mortale() !== 'string') O.passi({ reale: 'R' }, { g: { position: dove.clone() }, secchio: {} }, passi, () => {});
    const via = passi.find((p) => p.tipo === 'vai'); return (via ? dove.lerp(via.a, 0.5) : dove).add(new THREE.Vector3(0, 1.2, 0));
  }
  function sceltaPunto() {
    G.fase = 'scelta'; aggiornaCartellina();
    CVR.Anomalie.liberaPerOsservazione();
    CVR.accessoAperto = false; CVR.Mov.nascondiSegnali = true;
    if (CVR.Mov.livello === C.livMeta) { CVR.giocatoreAgganciato = false; CVR.Mov.vai(C.livGate, CVR.S.punti.accesso.clone(), null, true); }
    if (C.procedura) C.procedura().allaSquadra();
    CVR.Mov.aggiornaSegnali();
    const x = X.oss1, x2 = X.oss2;
    const blocchi = [{ tipo: 'etichetta', t: t('Tempo 2 · Osservazione') }, { tipo: 'titolo', t: t('Osserva la squadra') }];
    if (G.rosa) blocchi.push(battuta(2, X.oss1));
    if (conFerma()) blocchi.push(testoV(V('Qui un gesto saltato può costare la vita: se qualcuno lo salta, premi subito «Ferma!». Poi segna la tacca.'), { dim: 0.98, peso: 700, colore: CVR.COL.rosso }));
    blocchi.push(testoV(x, { dim: 0.92 }));
    if (opz('previsione')) blocchi.push(testoV(x2, { dim: 0.92 }));
    blocchi.push({ tipo: 'riga', t: t(D().testo(RIGA_OSS)), codice: t('Scheda') + ' ' + SCHEDA_OSS + ' · ' + t('riga') + ' ' + NUM_OSS, dim: 0.92 },
      { tipo: 'testo', t: t('Da dove vuoi osservare?'), peso: 700 },
      { tipo: 'bottoni', colonne: 2, voci: [{ id: 'A', t: t(X.puntoA) }, { id: 'B', t: t(X.puntoB) }] });
    apri({
      blocchi,
      azione: (id) => {
        chiudi();
        const S = CVR.S, guarda = dovePassano();
        if (id === 'A') CVR.Mov.vai('terra', S.punti.puntoA.clone(), guarda); else CVR.Mov.vai(C.livB, S.punti.puntoB.clone(), guarda);
        G.puntoScelto = id; G.puntoOss = { livello: id === 'A' ? 'terra' : C.livB, pos: (id === 'A' ? S.punti.puntoA : S.punti.puntoB).clone() };
        setTimeout(() => provaFerma(() => iniziaOsservazione('base')), 1400);
      }
    });
  }

  /* ---------- Tempo 2: la squadra (personaggi inventati) ---------- */
  /* linea di base: Franco, l'esperto, si fida troppo; Luca, il giovane, fa come chi è salito prima; Mihai, Ardit e Paolo
     si agganciano; Sandro e Ionuț dipendono dalla giornata; Giorgio porta su un secchio e non sale. */
  function squadra(quale) {
    const lungo = G.livello !== 'Base';
    if (CVR.facileOra) { const p = { franco: 'R', mihai: 'S', sandro: Math.random() < 0.5 ? 'R' : 'S', ardit: Math.random() < 0.5 ? 'R' : 'S' }; return CVR.mescola(Object.keys(p)).map((chi) => ({ chi, previsto: p[chi] })); }
    if (quale === 'base') {
      const piano = { franco: 'R', luca: 'copia', mihai: 'S', ardit: 'S', sandro: Math.random() < 0.5 ? 'R' : 'S', giorgio: 'NA' };
      if (lungo) { piano.paolo = 'S'; piano.ionut = Math.random() < 0.4 ? 'R' : 'S'; }
      let ordine = CVR.mescola(Object.keys(piano));
      const rischi = Object.values(piano).filter((x) => x === 'R').length;
      if (rischi < 2) { ordine = ordine.filter((c) => c !== 'luca'); ordine.splice(ordine.indexOf('franco') + 1, 0, 'luca'); }
      return ordine.map((chi) => ({ chi, previsto: piano[chi] }));
    }
    // dopo il feedback: due frasi efficaci, tutti agganciati; una, resta Franco; nessuna, anche Luca (e Ionuț) tornano indietro
    // vale come una frase efficace anche il «così va bene» detto subito a chi, fermato, ha fatto il gesto
    const ef = (G.fbCorr ? 1 : 0) + (G.fbPos ? 1 : 0) + (G.riconosciuti ? 1 : 0);
    const piano = { franco: ef >= 2 ? 'S' : 'R', luca: ef === 0 ? 'R' : 'S', mihai: 'S', sandro: 'S' };
    if (lungo) piano.ionut = ef === 0 ? 'R' : 'S';
    return CVR.mescola(Object.keys(piano)).map((chi) => ({ chi, previsto: piano[chi] }));
  }
  function iniziaOsservazione(quale) {
    G.fase = quale; G.tacche = { S: 0, R: 0, NA: 0 }; G.storicoTacche = []; G.esitoPrev = null;
    if (quale === 'base') { G.tentativiBase++; G.riconosciuti = 0; } G.verdeVisto = false;
    G.eventi = squadra(quale).map((x, i) => ({ n: i + 1, chi: x.chi, previsto: x.previsto, reale: null, vicino: false, tacca: null,
      iniziato: false, finito: false, chiusura: Infinity, previsione: null }));
    G.prossimo = 0; G.tProssimo = CVR.tempo + 1500;
    // imprevisto: una sola volta, nella linea di base, mentre qualcuno sta per salire
    G.imprevistoAl = (quale === 'base' && opz('imprevisti') && !G.imprevisto) ? 2 + Math.floor(Math.random() * (G.eventi.length - 3)) : -1;
    aggiornaCartellina();
    if (!CVR.facileOra) avviso(quale === 'base' && conFerma() ? V('Se qualcuno salta il gesto, prima fermalo, poi segna la tacca.') : quale === 'base' ? (opz('previsione') ? 'Prevedi, osserva, segna una tacca per ogni passaggio.' : 'Osserva e segna una tacca per ogni passaggio.') : 'Seconda osservazione: stessa riga, stessa attenzione.', null, 2800);
    if (opz('regista')) Regia.avvia();
  }
  function lanciaEvento(ev) {
    const O = CVR.S.oss;
    ev.iniziato = true; ev.tInizio = CVR.tempo;
    const op = CVR.nuovoOperaio(Object.assign({ aspetto: ev.chi, osservato: true, secchio: ev.previsto === 'NA' && !O.senzaSecchio, pos: O.inizio.clone(), direzione: O.direzione }, O.operaio));
    op.ruoloTempo2 = true;
    ev.op = op;
    // chi sale su una macchina passa di fianco; chi porta solo il materiale resta a terra
    const arriva = !O.via ? [O.decisione] : ev.previsto === 'NA' ? [O.via] : [O.via, O.decisione];
    op.sequenza(arriva.map((a) => ({ tipo: 'vai', a: a.clone(), vel: O.vel || 1.15 })).concat([{ tipo: 'chiama', fn: (o) => {
      ev.arrivato = CVR.tempo;
      o.sequenza([{ tipo: 'posa', posa: 'fermo', dur: 30, verso: O.verso }]);
    } }]));
    G.esitoPrev = null;
    aggiornaCartellina();
    Regia.stato(ev);
    if (ev.n === G.imprevistoAl || Regia.imprevistoChiesto) imprevisto(ev);
    if (G.livello === 'Avanzato' && Math.random() < 0.35) chiamataRadio();
  }
  G.prevedi = function (v) {
    const cur = eventoCorrente();
    if (!cur || cur.tDecisione || (G.fase !== 'base' && G.fase !== 'dopo')) return;
    cur.previsione = v;
    aggiornaCartellina();
  };
  function decidi(ev) {
    const S = CVR.S, op = ev.op;
    // regista: il comando per questo passaggio (o per il prossimo) prevale sul personaggio
    // regista: il comando del docente vale per il prossimo che sale (chi porta solo il secchio non lo consuma)
    const cmd = ev.previsto !== 'NA' ? Regia.comandoPer(ev) : null;
    if (cmd === 'S' || cmd === 'R') { ev.previsto = cmd; ev.regia = cmd; G.regiaUsata = true; }
    if (ev.previsto === 'copia') {
      const prima = G.eventi.slice(0, ev.n - 1).reverse().find((e) => e.reale === 'S' || e.reale === 'R');
      ev.previsto = prima ? (prima.stop && prima.stop.esito === 'tempo' ? 'S' : prima.reale) : 'S'; ev.copia = true;   // chi copia ha visto l'altro fermarsi e fare il gesto
    }
    CVR.Mov.testa(v1);
    const acc = S.punti.accesso.clone().add(new THREE.Vector3(0, 1.4, 0));
    ev.vicino = !G.assente && v1.distanceTo(acc) < 5;
    // il comando del regista vale anche da vicino; altrimenti chi si sente osservato si aggancia (Hawthorne)
    ev.reale = ev.previsto === 'R' && ev.vicino && opz('hawthorne') && !ev.regia ? 'S' : ev.previsto;
    // la squadra che si corregge: dopo un feedback efficace, un collega ferma chi non si aggancia
    if (G.fase === 'dopo' && ev.reale === 'R' && G.fbCorr && opz('squadra') && !ev.regia) {
      ev.reale = 'S'; ev.fermato = true; G.correzioniSquadra++;
      squadraCorregge(ev);
    }
    if (G.assente) ev.nonVisto = true;
    ev.tDecisione = CVR.tempo;
    if (conFerma()) G.esitoPrev = null; else svelaPrevisione(ev);   // dove si può fermare, dire subito com'è andata direbbe anche chi fermare
    aggiornaCartellina();
    Regia.stato(ev);
    const passi = [];
    if (ev.fermato) passi.push({ tipo: 'posa', posa: 'fermo', dur: 1.6, verso: S.oss.verso });
    S.oss.passi(ev, op, passi, secchioAccesso);
    if (ev.reale === 'R' && conFerma()) versoIlPericolo(ev, op, passi);
    passi.push({ tipo: 'chiama', fn: () => fineEvento(ev) });
    op.sequenza(passi);
  }
  /* la previsione si confronta con quello che è successo: una volta sola per passaggio */
  function svelaPrevisione(ev) {
    if (ev.svelato) return; ev.svelato = true; if (ev.reale !== 'NA' && ev.previsione) ev.previsioneOk = ev.previsione === ev.reale;
    if (eventoCorrente() === ev) G.esitoPrev = { ok: ev.previsioneOk === undefined ? null : ev.previsioneOk, na: ev.reale === 'NA', t: CVR.tempo };   // mai mentre si guarda già il prossimo
  }

  /* ---------- «Ferma!» ----------
     Nelle scene in cui un gesto saltato può costare la vita (elenco in config.js) chi osserva prima ferma, poi segna la tacca.
     Chi salta il gesto cammina piano ed esita a metà strada: è il tempo per fermarlo. Fermato in tempo torna indietro e fa il gesto. */
  const mortale = () => ((window.CVR_CONFIG || {}).ferma || {})[C.k];
  const conFerma = (G.conFerma = () => mortale() !== undefined && !C.scuola && opz('ferma'));
  const FINESTRA = { Base: 6, Intermedio: 5, Avanzato: 4 };   // secondi tra il primo passo senza il gesto e il pericolo
  /* che cosa è successo, che cosa si segna */
  const ESITO_FERMA = {
    tempo: [true, T_('Fermato in tempo.'), T_('Ora segna la tacca «a rischio».')],
    tardi: [false, T_('Tardi: era già nel pericolo.'), T_('Ora segna la tacca «a rischio».')],
    bene: [null, T_('Faceva bene: diglielo. Nel dubbio fermare non è un errore.'), T_('Ora segna la tacca «sicura».')],
    collega: [true, T_('Lo ha già fermato un collega.'), T_('Ora segna la tacca «sicura».')],
    niente: [null, T_('Qui il gesto non serviva. Nel dubbio fermare non è un errore.'), T_('Ora segna «N/A».')]
  };
  const daSegnare = () => (G.eventi || []).find((e) => e.stop && !e.tacca && CVR.tempo <= e.chiusura);
  const daFermare = () => (G.eventi || []).filter((e) => e.op && e.tDecisione && !e.finito && !e.stop && (e.reale === 'R' || CVR.tempo - e.tDecisione < 9000));
  const primaDi = (p, k, fn) => { const f0 = p[k]; p[k] = (o) => { fn(o); if (f0) f0(o); }; };
  /* ---------- «Così va bene» ----------
     Fermare toglie il pericolo di oggi, ma non insegna il gesto. Il gesto si rinforza dicendo che è quello giusto, subito, mentre la persona lo fa:
     chi è stato fermato torna indietro e lo fa, e per qualche secondo lo stesso tasto diventa verde e serve per dirglielo. Nella Partita facile lo dice il gioco. */
  const FINESTRA_COSI = 7000;
  const daRiconoscere = () => (G.fase === 'base' || G.fase === 'dopo') && !CVR.facileOra && (G.eventi || []).find((e) => e.op && e.tGiusto && !e.detto && CVR.tempo - e.tGiusto < FINESTRA_COSI);
  function gestoGiusto(ev) {
    if (!ev.stop || ev.tGiusto || ev.finito) return; ev.tGiusto = CVR.tempo;
    if (CVR.facileOra) return riconosci(ev);
    CVR.vibra(CVR.manoDominante, 0.5, 60);
    if (ev.stop.esito === 'tempo' && (G.livello === 'Base' || !G.verdeVisto)) { const x = V('Ora fa il gesto giusto. Premi di nuovo: diglielo subito.'); if (G.verdeVisto) CVR.avviso(t(x), true, 3000); else avviso(x, true, 4000); G.verdeVisto = true; }
    aggiornaCartellina();
  }
  function riconosci(ev) {
    ev.detto = CVR.tempo; G.tGrido = CVR.tempo; if (ev.stop.esito === 'tempo' && G.fase === 'base') G.riconosciuti = (G.riconosciuti || 0) + 1;
    if (!parlato(X.cosi)) CVR.Suoni.ok(); CVR.vibra(CVR.manoDominante, 0.6, 70); CVR.avviso('«' + t(X.cosi) + '»', true, 2600); if (opz('voce')) CVR.Voce.parla(X.cosi);
    aggiornaCartellina();
  }
  function versoIlPericolo(ev, op, passi) {
    const dove = mortale(), F = CVR.facileOra ? 7 : FINESTRA[G.livello] || 6;
    const parte = () => { ev.tParte = CVR.tempo; }, dentro = () => { if (!ev.stop) ev.tPericolo = CVR.tempo; };
    ev.strada = [op.g.position.clone()];
    if (typeof dove === 'string') {   // è già al suo posto: ha le mani sui comandi e il gesto manca ancora
      const i = passi.findIndex((p) => p.tipo === 'posa' && p.posa === dove), p = passi[i], meta = !p.inizio && !!p.meta;
      primaDi(p, meta ? 'meta' : 'inizio', dentro);
      passi.splice(i, 0, { tipo: 'posa', posa: 'regge', dur: Math.max(1, F - (meta ? p.dur / 2 : 0)), verso: p.verso, inizio: parte });
      return;
    }
    const vie = []; passi.some((p, i) => { if (p.tipo === 'vai') vie.push(i); return vie.length >= Math.floor(dove); });
    const i0 = vie[0], i1 = vie[vie.length - 1], camminate = vie.map((i) => passi[i]); let qui = op.g.position, cammino = 0, resto = 0;
    for (let i = i0; i <= i1; i++) { const p = passi[i]; if (p.tipo === 'vai') { cammino += qui.distanceTo(p.a) / (p.vel || 1.1); qui = p.a; } else resto += p.dur || 0; }
    const lavoro = dove % 1 ? passi.slice(i1 + 1).find((p) => p.tipo === 'posa' && p.meta) : null;
    if (lavoro) { resto += lavoro.dur / 2; primaDi(lavoro, 'meta', dentro); } else primaDi(passi[i1], 'fine', dentro);
    const manca = F - cammino - resto, p0 = passi[i0];
    if (manca > 0.2) {   // prima rallenta, poi si ferma a metà del primo tratto a guardare dove va
      const lento = Math.max(0.6, cammino / (cammino + manca)), pausa = manca - (cammino / lento - cammino);
      camminate.forEach((p) => { p.vel = (p.vel || 1.1) * lento; });
      if (pausa > 0.3) {
        const da = op.g.position, meta = da.clone().lerp(p0.a, 0.5);
        passi.splice(i0, 1, Object.assign({}, p0, { a: meta, fine: null }), { tipo: 'posa', posa: 'fermo', dur: pausa, verso: Math.atan2(p0.a.x - da.x, p0.a.z - da.z) }, p0);
      }
    }
    primaDi(passi[i0], 'inizio', parte);
    passi.forEach((p) => { if (p.tipo === 'vai') primaDi(p, 'fine', () => { if (!ev.stop) ev.strada.push(p.a.clone()); }); });   // la strada fatta, per tornare indietro
  }
  G.ferma = function () {
    if (!conFerma() || G.assente || !['base', 'dopo', 'provaferma'].includes(G.fase) || CVR.tempo - (G.tGrido || -1e9) < 900) return;
    const vivi = daFermare(), rischia = vivi.find((e) => e.reale === 'R' && !e.tPericolo) || vivi.find((e) => e.reale === 'R'), giusto = !rischia && daRiconoscere();
    if (giusto) return riconosci(giusto);
    G.tGrido = CVR.tempo; const grido = V('Ferma!'), dopo = (fn, ms) => setTimeout(fn, ms / (CVR.velocita || 1));
    if (!parlato(grido)) CVR.Suoni.alt(); CVR.vibra(CVR.manoDominante, 1, 130); CVR.vibra(CVR.manoNonDominante, 1, 130);
    if (G.fase === 'provaferma') { CVR.Voce.parla(grido); return G.provaFatta(true); }
    const ev = rischia || vivi[vivi.length - 1];
    if (!ev) { CVR.Voce.parla(grido); return CVR.avviso(t(T_('Nessuno da fermare adesso: guarda che cosa fa chi arriva.')), null, 2200); }
    const op = ev.op, k = ev.reale === 'R' ? (ev.tPericolo ? 'tardi' : 'tempo') : ev.fermato ? 'collega' : ev.reale === 'S' ? 'bene' : 'niente';
    ev.stop = { esito: k, t: CVR.tempo, sec: ev.tParte ? (CVR.tempo - ev.tParte) / 1000 : 0 };
    // si gira verso chi grida; chi guida un mezzo resta dritto e torna in retromarcia
    CVR.Mov.testa(v1); const guida = ['telescopico', 'galleria'].includes(C.k) || !!(C.fase && C.fase.guida), verso = guida ? op.g.rotation.y : Math.atan2(v1.x - op.g.position.x, v1.z - op.g.position.z), fermo = (dur) => ({ tipo: 'posa', posa: guida ? op.posa : 'fermo', dur, verso });
    const indietro = () => ev.strada.slice().reverse().map((a) => Object.assign({ tipo: 'vai', a, vel: 1.3 }, guida ? { verso, vel: 0.9 } : {}));
    if (k === 'tempo') {   // torna dove si decide e questa volta il gesto lo fa
      let giusti = []; CVR.S.oss.passi(Object.create(ev, { reale: { value: 'S' } }), op, giusti, secchioAccesso);
      const dove = mortale(); if (typeof dove === 'string') giusti = giusti.slice(giusti.findIndex((p) => p.tipo === 'posa' && p.posa === dove) - 1);
      // il momento del gesto: la posa che lo compie; se il gesto è una strada, quando l'ha presa
      const g = giusti.find((p) => p.tipo === 'posa' && p.meta) || giusti.find((p) => p.tipo === 'posa' && p.posa !== 'fermo' && p.posa !== 'passo') || giusti.find((p) => p.tipo === 'vai');
      if (g) primaDi(g, g.tipo === 'posa' ? 'meta' : 'fine', () => gestoGiusto(ev));
      op.sequenza([fermo(2.8)].concat(typeof dove === 'string' ? [] : indietro(), giusti, [{ tipo: 'chiama', fn: () => fineEvento(ev) }]));
    } else if (k === 'tardi') {   // esce subito: indietro se è vicino, avanti se ormai è più lontano
      const chiude = op.passi.filter((p) => p.tipo === 'chiama'), fine = chiude.pop(), vicino = op.g.position.distanceTo(ev.strada[0]) < 8;
      const O = CVR.S.oss, avanti = op.passi.filter((p) => p.tipo === 'vai'), casa = Object.assign({ tipo: 'vai', a: O.inizio.clone(), vel: 1.4 }, guida ? { verso } : {});
      const via = typeof mortale() === 'string' ? (avanti.length ? avanti : [{ tipo: 'vai', a: O.decisione.clone(), vel: 1.1 }, casa]) : vicino ? indietro().concat([casa]) : avanti;
      if (CVR.PLE.squadra) CVR.PLE.squadra.su = false;   // il cestello torna giù con lui dentro
      op.sequenza([fermo(CVR.PLE.squadra ? 2.4 : 1.8)].concat(chiude, via, [fine]));
    } else op.interrompi([fermo(2.4)]);
    CVR.Voce.sequenza(ev.reale === 'R' ? [grido, X.ferma] : [grido]);
    dopo(() => { if (ev.op) dice(ev.op, nomeDi(ev.chi), { tempo: T_('Hai ragione. Lo faccio subito.'), tardi: T_('Esco subito.'), bene: T_('Sono in regola. Controlla pure.'), collega: T_('Me l\'ha appena detto lui.'), niente: T_('Porto solo il materiale.') }[k], 2800); }, 500);
    dopo(() => { const e = ESITO_FERMA[k]; if (ev.stop && !ev.tacca) CVR.avviso(t(e[1]) + (CVR.facileOra ? '' : ' ' + t(e[2])), e[0], 3000); }, 900);
    if (k === 'bene') dopo(() => gestoGiusto(ev), CVR.facileOra ? 3700 : 900);
    svelaPrevisione(ev); aggiornaCartellina();
  };
  /* si prova il tasto una volta, prima che serva davvero */
  function provaFerma(poi) {
    if (!conFerma()) return poi();
    G.fase = 'provaferma'; aggiornaCartellina();
    const x = CVR.Mov.desktop ? V('Prova adesso il tasto «Ferma!»: premi F, oppure il pulsante rosso sulla cartellina.') : V('Prova adesso il tasto «Ferma!»: premi A, B, X o Y, oppure il pulsante rosso sulla cartellina.');
    avviso(x, null, 12000);
    const attesa = setTimeout(() => G.provaFatta(false), 12000 / (CVR.velocita || 1));
    G.provaFatta = (fatta) => {
      if (G.fase !== 'provaferma') return; clearTimeout(attesa); G.fase = 'pronti';
      if (fatta) CVR.avviso(t(T_('Così. Ora guarda la squadra.')), true, 1800); else CVR.togliAvviso();
      setTimeout(() => { if (G.fase === 'pronti') poi(); }, (fatta ? 1500 : 200) / (CVR.velocita || 1));
    };
  }
  /* alla fine dell'osservazione: chi è stato fermato, in quanto tempo, e chi no */
  function resocontoFerma(x, poi) {
    const r = x.stop; if (!conFerma() || !r.rischi.length) return poi();
    const blocchi = [{ tipo: 'etichetta', t: t(T_('Chi rischiava la vita')) }, { tipo: 'titolo', t: t(T_('Persone fermate in tempo: {a} su {b}'), { a: r.tempo, b: r.rischi.length }) }];
    r.rischi.forEach((e) => blocchi.push({ tipo: 'esito', ok: e.esito === 'tempo', t: t(e.esito === 'tempo' ? T_('Passaggio {n}: fermato in {s} secondi') : e.esito === 'tardi' ? T_('Passaggio {n}: fermato quando era già nel pericolo') : T_('Passaggio {n}: nessuno lo ha fermato'), { n: e.n, s: e.sec === null ? '' : e.sec.toFixed(1).replace('.', CVR.Lingua.codice === 'en' ? '.' : ',') }) }));
    if (r.daDire) blocchi.push({ tipo: 'esito', ok: r.detti === r.daDire, t: t(T_('Detto subito «così va bene»: {a} su {b}'), { a: r.detti, b: r.daDire }) });
    if (r.altri > 2) blocchi.push({ tipo: 'esito', ok: null, t: t(T_('Hai fermato anche {n} persone che non rischiavano. Nel dubbio va bene, ma se fermi tutti nessuno ti ascolta più.'), { n: r.altri }) });
    if (x === G.base) [V('La tacca resta «a rischio» anche se poi ha rimediato: conta quello che ha fatto da solo.'), V('Il preposto corregge subito. Se la persona insiste, ferma il suo lavoro e avvisa i superiori: articolo 19. Chi osserva e non è preposto avverte a voce e chiama il preposto: articolo 20.')].forEach((y) => blocchi.push({ tipo: 'testo', t: t(y), v: y, dim: 0.9 }));
    blocchi.push({ tipo: 'bottoni', voci: [{ id: 'ok', t: t('Avanti'), stile: 'primario' }] });
    apri({ blocchi, azione: () => { chiudi(); poi(); } });
  }
  /* un collega già salito si gira e lo ferma: «Aspetta, aggancia prima!» */
  function squadraCorregge(ev) {
    const prima = G.eventi.slice(0, ev.n - 1).reverse().find((e) => e.reale === 'S' && e.chi !== ev.chi);
    dice(ev.op, prima ? nomeDi(prima.chi) : t('Un collega'), X.ferma, 3200);
    if (opz('voce')) CVR.Voce.parla(X.ferma);
  }
  /* un fumetto sopra la testa, grande quanto serve per leggerlo da dove si osserva */
  function dice(op, chi, x, ms) {
    if (!G.fumetto) G.fumetto = new CVR.Pannello({ larghezza: 0.62, altezza: 0.2, px: 640 });
    G.fumetto.mostra({ corpo: 38, blocchi: [{ tipo: 'etichetta', t: chi }, { tipo: 'testo', t: '«' + t(x) + '»', peso: 800, colore: CVR.COL.blu, dim: 1.1 }] }); G.fumetto.el.classList.remove('clic');
    const p = op.g.position.clone(), o = G.fumetto.el.object3D; CVR.camera.object3D.getWorldPosition(v1);
    const k = Math.max(1, Math.min(9, v1.distanceTo(p) / 2.2)); p.y += 2.05 + 0.11 * k; o.scale.setScalar(k); o.position.copy(p); o.lookAt(v1);
    clearTimeout(G.tFumetto); G.tFumetto = setTimeout(() => { if (G.fumetto) G.fumetto.nascondi(); }, ms / (CVR.velocita || 1));
  }
  G.dice = (op, x, ms) => dice(op, (op.aspetto && op.aspetto.nome) || t('Un operaio'), x, ms || 2600);
  function secchioAccesso() {
    if (G.secchioMesh) { G.secchioMesh.visible = true; return G.secchioMesh; }
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.26, 10), new THREE.MeshLambertMaterial({ color: 0x3a3d42 }));
    m.position.copy(CVR.S.punti.secchio);
    CVR.scena.object3D.add(m); G.secchioMesh = m; return m;
  }
  function fineEvento(ev) {
    ev.finito = true; ev.chiusura = ev.tacca ? CVR.tempo : CVR.tempo + (CVR.facileOra ? 15000 : ev.stop ? 9000 : 4500);
    if (conFerma()) svelaPrevisione(ev);
    CVR.togliOperaio(ev.op); ev.op = null;
    aggiornaCartellina();
  }
  G.tacca = function (tipo) {
    if (G.fase !== 'base' && G.fase !== 'dopo') return;
    const ora = CVR.tempo;
    const ev = daSegnare() || G.eventi.find((e) => e.iniziato && !e.tacca && ora <= e.chiusura);   // chi è stato fermato si segna per primo
    if (ev) ev.tacca = tipo;
    if (ev && conFerma() && ev.tDecisione) {
      svelaPrevisione(ev);
      if (tipo === 'R' && ev.reale === 'R' && !ev.stop && !ev.tPericolo && !CVR.facileOra) CVR.avviso(t(T_('Prima fermalo, poi segna la tacca.')), null, 1800);
    }
    G.tacche[tipo]++;
    G.storicoTacche.push({ tipo, ev });
    CVR.Suoni.tacca(); CVR.vibra(CVR.manoDominante, 0.6, 45); CVR.vibra(CVR.manoNonDominante, 0.35, 30);
    aggiornaCartellina();
  };
  G.annullaTacca = function () {
    const u = G.storicoTacche.pop(); if (!u) return;
    G.tacche[u.tipo]--; if (u.ev && u.ev.tacca === u.tipo) u.ev.tacca = null;
    aggiornaCartellina();
  };

  /* ---------- imprevisti: una chiamata proprio mentre qualcuno sale ---------- */
  const IMPREVISTI = C.imprevisti;
  function imprevisto(ev) {
    const scelto = Regia.imprevistoChiesto ? IMPREVISTI.find((x) => x.k === Regia.imprevistoChiesto) || IMPREVISTI[0] : IMPREVISTI[Math.floor(Math.random() * IMPREVISTI.length)];
    Regia.imprevistoChiesto = null;
    G.imprevisto = { k: scelto.k, scelta: '', n: ev.n };
    if (scelto.k === 'fornitore') CVR.Suoni.clacson(); else CVR.Suoni.radio();
    setTimeout(() => {
      apri({
        blocchi: [{ tipo: 'etichetta', t: t('Imprevisto') + ' · ' + scelto.chi }, { tipo: 'testo', t: '«' + t(scelto.voce) + '»', peso: 700, colore: CVR.COL.blu, v: scelto.voce },
          { tipo: 'testo', t: t(X.proprioOra), dim: 0.92 },
          { tipo: 'bottoni', voci: [{ id: 'attimo', t: t('«Un attimo: finisco di osservare e arrivo»'), stile: 'primario' }, { id: 'vado', t: t('Vado subito') }] }],
        azione: (id) => {
          chiudi(); G.imprevisto.scelta = id;
          if (id === 'attimo') { avviso(V('Bene: due minuti e vai. Il passaggio chiave non si perde.'), true, 2600); return; }
          // il corsista lascia la postazione: il passaggio avviene senza di lui
          G.assente = true;
          CVR.Mov.vai('terra', scelto.dove.clone(), scelto.dove.clone().add(new THREE.Vector3(0, 1.4, 2)));
          setTimeout(() => apri({
            blocchi: [{ tipo: 'etichetta', t: t('Imprevisto') }, { tipo: 'testo', t: t(scelto.cosa), v: scelto.cosa }, { tipo: 'bottoni', voci: [{ id: 'torna', t: t('Fatto: torno a osservare'), stile: 'primario' }] }],
            azione: () => {
              chiudi(); G.assente = false;
              const p = G.puntoOss; CVR.Mov.vai(p.livello, p.pos.clone(), dovePassano());
            }
          }), 1200);
        }
      });
    }, 500);
  }
  function chiamataRadio() {
    const radio = D().testi('Radio');
    if (!radio.length || G.pannelloAperto) return;
    const x = radio[Math.floor(Math.random() * radio.length)];
    CVR.Suoni.radio();
    setTimeout(() => { CVR.avviso('📻 ' + t(x), null, 3000); if (opz('voce')) CVR.Voce.parla(x); }, 400);
  }

  function tickOsservazione(ora) {
    if (G.fase !== 'base' && G.fase !== 'dopo') return;
    const verde = !!daRiconoscere(); if (verde !== !!G.verde) { G.verde = verde; aggiornaCartellina(); }
    const ev = G.eventi;
    ev.forEach((e) => {
      const attesa = opz('previsione') && !G.assente ? 4500 : 1200;
      if (e.arrivato && !e.tDecisione && ((e.previsione && ora - e.arrivato > 700) || ora - e.arrivato > attesa)) decidi(e);
    });
    if (G.esitoPrev && !G.esitoPrev.pulito && ora - G.esitoPrev.t > 4200) { G.esitoPrev.pulito = true; aggiornaCartellina(); }
    if (G.prossimo < ev.length && ora >= G.tProssimo && !G.pannelloAperto) {
      const prec = ev[G.prossimo - 1];
      // con «Ferma!»: il prossimo parte quando chi rischia è stato fermato e segnato, oppure è ormai nel pericolo
      const libero = !conFerma() || !prec || CVR.facileOra || !daSegnare() && (prec.finito || (prec.stop ? ora - prec.stop.t > 5000 : prec.reale !== 'R' || prec.tPericolo));
      if (libero && (!prec || (CVR.facileOra ? prec.finito && (prec.tacca || ora > prec.chiusura) : prec.tDecisione && ora - prec.tDecisione > 6500 || prec.finito))) {
        lanciaEvento(ev[G.prossimo]); G.prossimo++; G.tProssimo = ora + 9000;
      }
    }
    if (G.prossimo >= ev.length && ev.every((e) => e.finito && ora > e.chiusura) && !G.assente && !G.pannelloAperto) {
      if (G.secchioMesh) G.secchioMesh.visible = false;
      if (G.fase === 'base') fineBase(); else fineDopo();
    }
  }
  function conteggio() {
    const ev = G.eventi;
    const saliti = ev.filter((e) => e.reale !== 'NA');
    return {
      S: G.tacche.S, R: G.tacche.R, NA: G.tacche.NA,
      giusti: ev.filter((e) => e.tacca === e.reale).length, totali: ev.length,
      vicini: ev.filter((e) => e.vicino && e.previsto !== 'NA').length,
      nonVisti: ev.filter((e) => e.nonVisto).length,
      reale: { S: ev.filter((e) => e.reale === 'S').length, R: ev.filter((e) => e.reale === 'R').length, NA: ev.filter((e) => e.reale === 'NA').length },
      prevFatte: saliti.filter((e) => e.previsione).length, prevGiuste: saliti.filter((e) => e.previsione && e.previsione === e.reale).length,
      fermati: ev.filter((e) => e.fermato).length,
      stop: (() => {
        const rischi = ev.filter((e) => e.reale === 'R' && !e.nonVisto).map((e) => ({ n: e.n, chi: e.chi, esito: e.stop ? e.stop.esito : 'mai', sec: e.stop ? Math.max(0.1, Math.round(e.stop.sec * 10) / 10) : null, giusto: !!e.tGiusto, detto: !!e.detto })), ok = rischi.filter((e) => e.esito === 'tempo');
        return { rischi, tempo: ok.length, daDire: ok.filter((e) => e.giusto).length, detti: ok.filter((e) => e.detto).length, altri: ev.filter((e) => e.stop && e.reale !== 'R' && !e.fermato).length };
      })(),
      dettaglio: ev.map((e) => ({ n: e.n, chi: e.chi, reale: e.reale, tacca: e.tacca, vicino: e.vicino, previsione: e.previsione, nonVisto: !!e.nonVisto }))
    };
  }
  function fineBase() {
    G.fase = 'feedback'; G.base = conteggio(); aggiornaCartellina();
    Regia.ferma();
    if (CVR.facileOra) return feedbackFacile();
    const b = G.base;
    // imprevisto: che cosa si è perso chi è andato via
    if (G.imprevisto && G.imprevisto.scelta === 'vado' && !G.imprevisto.detto) {
      G.imprevisto.detto = true;
      const perso = G.eventi.find((e) => e.nonVisto && e.reale !== 'NA') || G.eventi.find((e) => e.nonVisto);
      const x = V('Un preposto non lascia la postazione nel momento chiave: chiede due minuti, finisce di osservare, poi va.');
      return apri({
        blocchi: [{ tipo: 'etichetta', t: t('Che cosa ti sei perso') },
          { tipo: 'titolo', t: perso ? t(X.perso, { n: perso.n, chi: nomeDi(perso.chi) }) : t('Mentre eri via') },
          perso ? { tipo: 'esito', ok: perso.reale === 'S', t: perso.reale === 'S' ? t(X.persoOk) : t(X.persoNo) } : { tipo: 'spazio' },
          testoV(x), { tipo: 'bottoni', voci: [{ id: 'ok', t: t('Avanti'), stile: 'primario' }] }],
        azione: () => fineBase()
      });
    }
    if (opz('hawthorne') && b.vicini >= 2 && G.tentativiBase < 3) {
      const x = V('Chi si sente osservato si comporta meglio del solito: la tua linea di base è più alta del vero.');
      const x2 = V('Qui ripeti da lontano. In cantiere non serve nascondersi: osserva spesso e per poco, senza nomi, così la tua presenza diventa normale e vedi il gesto vero.');
      return apri({
        blocchi: [
          { tipo: 'etichetta', t: t('Attenzione: effetto Hawthorne') },
          { tipo: 'titolo', t: t('La squadra ti vedeva') },
          { tipo: 'testo', t: t(X.vicino, { n: b.vicini }) + ' ' + t(x), v: x },
          testoV(x2, { dim: 0.92 }),
          { tipo: 'bottoni', colonne: 2, voci: [{ id: 'ripeti', t: t('Ripeto da lontano'), stile: 'primario' }, { id: 'avanti', t: t('Proseguo così') }] }
        ],
        azione: (id) => {
          chiudi();
          if (id === 'ripeti') {
            const S = CVR.S; CVR.Mov.vai('terra', S.punti.puntoA.clone(), dovePassano());
            G.hawthorneRipetuto = true; G.puntoScelto = 'A'; G.puntoOss = { livello: 'terra', pos: S.punti.puntoA.clone() };
            setTimeout(() => iniziaOsservazione('base'), 1400);
          } else resocontoFerma(b, feedbackCorrettivo);
        }
      });
    }
    resocontoFerma(b, feedbackCorrettivo);
  }
  function feedbackCorrettivo() {
    G.fase = 'feedback'; aggiornaCartellina();
    const b = G.base;
    const opzF = CVR.mescola(D().frasi('Feedback correttivo'));
    const riga = t('Dalle tue tacche: {s} sicure, {r} a rischio, {na} N/A.', { s: b.S, r: b.R, na: b.NA }) + (opz('previsione') ? ' ' + t('Previsioni giuste: {a} su {b}.', { a: b.prevGiuste, b: b.prevFatte }) : '') + ' ' + (conFerma() && b.stop.rischi.length ? t(T_('Fermare salva oggi. Il feedback serve perché domani lo faccia da solo.')) : t('Ora il preposto interviene, come chiede l\'art. 19.'));
    apri({
      blocchi: [
        { tipo: 'etichetta', t: t('Linea di base') },
        { tipo: 'titolo', t: t('Comportamenti sicuri: {p}', { p: pct(b.S, b.R) }) },
        { tipo: 'testo', t: riga, dim: 0.92 },
        { tipo: 'testo', t: t(X.fbNo), peso: 700 },
        { tipo: 'bottoni', voci: opzF.map((f, i) => ({ id: String(i), t: '«' + t(f['Testo']) + '»', sinistra: true })), dim: 0.88 }
      ],
      azione: (id) => esitoFeedback(opzF[+id], 'fbCorr', feedbackPositivo)
    });
  }
  function feedbackPositivo() {
    const opzF = CVR.mescola(D().frasi('Feedback positivo'));
    apri({
      blocchi: [
        { tipo: 'etichetta', t: t('Feedback') },
        { tipo: 'titolo', t: t(X.fbSi) },
        { tipo: 'testo', t: t('Anche il gesto sicuro ha bisogno di una conseguenza.'), dim: 0.92 },
        { tipo: 'bottoni', voci: opzF.map((f, i) => ({ id: String(i), t: '«' + t(f['Testo']) + '»', sinistra: true })), dim: 0.88 }
      ],
      azione: (id) => esitoFeedback(opzF[+id], 'fbPos', preDopo)
    });
  }
  function esitoFeedback(fr, chiave, poi) {
    const ok = /^S[ÌI]$/i.test(String(fr['Efficace']).trim());
    G[chiave] = ok; G[chiave + 'Testo'] = fr['Testo'];
    if (ok) CVR.Suoni.ok(); else CVR.Suoni.no();
    const x = ok ? V('Feedback efficace.') : V('Questo feedback non cambia il gesto.');
    apri({
      blocchi: [
        { tipo: 'esito', ok, t: t(x), v: x },
        { tipo: 'riga', t: t(fr['Testo']), codice: t('La frase che hai scelto'), bordo: ok ? CVR.COL.verde : CVR.COL.rosso, sfondo: ok ? '#e6f4ea' : '#fce8e6' },
        fr['Perché'] ? testoV(fr['Perché']) : { tipo: 'spazio' },
        { tipo: 'bottoni', voci: [{ id: 'ok', t: t('Avanti'), stile: 'primario' }] }
      ],
      azione: () => poi()
    });
  }
  function preDopo() {
    const x = G.livello === 'Base' ? V('Osserva altri quattro passaggi con la stessa riga. Vediamo se il tuo feedback ha cambiato il gesto.') : V('Osserva altri cinque passaggi con la stessa riga. Vediamo se il tuo feedback ha cambiato il gesto.');
    apri({
      blocchi: [
        { tipo: 'etichetta', t: t('Tempo 2 · Dopo il feedback') },
        { tipo: 'titolo', t: t('Il giorno dopo, alla stessa ora') },
        testoV(x),
        { tipo: 'bottoni', voci: [{ id: 'via', t: t('Inizia la seconda osservazione'), stile: 'primario' }] }
      ],
      azione: () => { chiudi(); setTimeout(() => iniziaOsservazione('dopo'), 900); }
    });
  }
  function fineDopo() {
    G.fase = 'riepilogo'; G.dopo = conteggio(); aggiornaCartellina();
    Regia.ferma(); CVR.Suoni.rumore(false);
    resocontoFerma(G.dopo, squadraDopo);
  }
  function squadraDopo() {
    if (G.dopo.fermati) {
      const x = V('Hai visto la squadra fermare un collega: il gesto sta diventando un\'abitudine del gruppo, non solo una richiesta del preposto.');
      return apri({ blocchi: [{ tipo: 'etichetta', t: t('La squadra che si corregge') }, { tipo: 'esito', ok: true, t: t(x), v: x }, { tipo: 'bottoni', voci: [{ id: 'ok', t: t('Avanti'), stile: 'primario' }] }], azione: () => riepilogo() });
    }
    riepilogo();
  }

  /* ---------- riepilogo come la sezione 7 ---------- */
  function riepilogo() {
    const b = G.base, d = G.dopo;
    G.esito = G.esito || null; G.note = G.note || new Set();
    const note = D().frasi('Note e azioni correttive').map((f) => f['Testo']);
    const pagina = () => apri({
      blocchi: [
        { tipo: 'etichetta', t: t('7 · Controllo e verifica in cantiere') },
        { tipo: 'riga', t: t(D().testo(RIGA_OSS)), codice: t('Scheda') + ' ' + SCHEDA_OSS + ' · ' + t('riga') + ' ' + NUM_OSS, dim: 0.85 },
        { tipo: 'dati', dim: 0.86, coppie: [
          [t('Linea di base: {s} sicure, {r} a rischio, {na} N/A', { s: b.S, r: b.R, na: b.NA }), pct(b.S, b.R)],
          [t('Dopo il feedback: {s} sicure, {r} a rischio, {na} N/A', { s: d.S, r: d.R, na: d.NA }), pct(d.S, d.R), CVR.COL.verde]] },
        { tipo: 'testo', t: t('Esito'), peso: 800, colore: CVR.COL.blu, dim: 0.9, dopo: 0.25 },
        { tipo: 'bottoni', colonne: 2, dim: 0.82, alto: 0.95, voci: [
          { id: 'conforme', t: t('Lavorazione conforme'), sel: G.esito === 'Lavorazione conforme' },
          { id: 'sospesa', t: t('Sospesa / azione correttiva'), sel: G.esito === 'Sospesa / azione correttiva' }] },
        { tipo: 'testo', t: t('Note e azioni correttive (fino a due)'), peso: 800, colore: CVR.COL.blu, dim: 0.9, dopo: 0.25 },
        { tipo: 'bottoni', colonne: 2, dim: 0.74, alto: 0.8, voci: note.map((x, i) => ({ id: 'n' + i, t: t(x), sel: G.note.has(x) })) },
        { tipo: 'bottoni', voci: [{ id: 'avanti', t: t('Avanti'), stile: 'primario', disattivo: !G.esito }], dim: 0.9 }
      ],
      azione: (id) => {
        if (id === 'conforme' || id === 'sospesa') { G.esito = id === 'conforme' ? 'Lavorazione conforme' : 'Sospesa / azione correttiva'; return pagina(); }
        if (id[0] === 'n') { const x = note[+id.slice(1)]; if (G.note.has(x)) G.note.delete(x); else if (G.note.size < 2) G.note.add(x); return pagina(); }
        if (id === 'avanti') paginaPreposto();
      }
    });
    pagina();
  }
  /* prima e seconda osservazione insieme: quanti rischiavano, quanti fermati in tempo, in quanti secondi */
  function fermatiInTutto() {
    const r = [G.base, G.dopo].flatMap((x) => (conFerma() && x && x.stop ? x.stop.rischi : [])), si = r.filter((e) => e.esito === 'tempo');
    return { rischiavano: r.length, inTempo: si.length, daDire: si.filter((e) => e.giusto).length, detti: si.filter((e) => e.detto).length, secondi: si.length ? Math.round(si.reduce((a, e) => a + e.sec, 0) / si.length * 10) / 10 : null };
  }
  function statistiche() {
    const b = G.base, d = G.dopo;
    const trov = G.trovate.filter((id) => G.esiti[id]);
    const ultima = (e) => (CVR.impostazioni.modalita === 'conferma' ? e.classeOk : e.rigaOk);
    return {
      classiOk: trov.filter((id) => G.esiti[id].classeOk).length,
      righeOk: trov.filter((id) => G.esiti[id].rigaOk).length,
      righeTot: trov.filter((id) => G.esiti[id].rigaOk !== null).length,
      risposteSicure: trov.filter((id) => G.esiti[id].sicurezza === 'sicuro').length,
      erroriSicuri: trov.filter((id) => G.esiti[id].sicurezza === 'sicuro' && ultima(G.esiti[id]) === false).length,
      prevFatte: b.prevFatte + d.prevFatte, prevGiuste: b.prevGiuste + d.prevGiuste,
      giusti: b.giusti + d.giusti, totali: b.totali + d.totali, ...fermatiInTutto(),
      baseVero: percentuale(b.reale.S, b.reale.R), dopoVero: percentuale(d.reale.S, d.reale.R)
    };
  }
  /* criterio del documento per passare al livello successivo */
  function prontoPerLivello() {
    const b = G.base, d = G.dopo;
    const giro = G.trovate.length === G.attive.length && G.suggerimenti === 0;
    const tacche = b.totali - b.giusti <= 1 && d.totali - d.giusti <= 1;
    const st = fermatiInTutto(); if (st.inTempo < st.rischiavano) return '';   // chi lascia qualcuno nel pericolo non è ancora pronto
    if (!giro || !tacche) return '';
    return G.livello === 'Base' ? 'Intermedio' : G.livello === 'Intermedio' ? 'Avanzato' : '';
  }
  function paginaPreposto() {
    const b = G.base, st = statistiche(), d = G.dopo;
    const coppie = [
      [t('Anomalie trovate'), `${G.trovate.length} ${t('su')} ${G.attive.length}`],
      [t('Gesto o cantiere: risposte giuste'), `${st.classiOk} ${t('su')} ${G.trovate.length}`],
      [t('Riga o prescrizione giusta'), st.righeTot ? `${st.righeOk} ${t('su')} ${st.righeTot}` : '–']];
    if (opz('sicurezza')) coppie.push([t('Errori fatti con sicurezza'), String(st.erroriSicuri), st.erroriSicuri ? CVR.COL.arancio : CVR.COL.verde]);
    coppie.push([t('Elementi in regola segnalati per errore'), String(G.falsi.length), G.falsi.length ? CVR.COL.arancio : CVR.COL.verde]);
    if (opz('previsione')) coppie.push([t('Previsioni giuste'), st.prevFatte ? `${st.prevGiuste} ${t('su')} ${st.prevFatte}` : '–']);
    coppie.push([t('Passaggi segnati giusti'), `${st.giusti} ${t('su')} ${st.totali}`]);
    if (st.rischiavano) coppie.push([t(T_('Persone fermate in tempo')), `${st.inTempo} ${t('su')} ${st.rischiavano}`, st.inTempo === st.rischiavano ? CVR.COL.verde : CVR.COL.rosso]);
    if (C.procedura && C.procedura().fermate.fatte) coppie.push([t('Fermarsi o andare avanti: scelte giuste'), `${C.procedura().fermate.giuste} ${t('su')} ${C.procedura().fermate.fatte}`]);
    if (G.aMano.length) coppie.push([t('Corrette con le tue mani'), String(G.aMano.length), CVR.COL.verde]);
    coppie.push([t('Feedback efficaci'), `${(G.fbCorr ? 1 : 0) + (G.fbPos ? 1 : 0)} ${t('su')} 2`]);
    const blocchi = [{ tipo: 'etichetta', t: t('Il tuo occhio da preposto') }, { tipo: 'dati', dim: 0.8, coppie }];
    const msg = [];
    if (G.esito === 'Lavorazione conforme' && d.reale.R > 0) msg.push({ ok: false, t: T_('Nella seconda osservazione c\'erano ancora gesti a rischio: l\'esito conforme chiede che nessuno persista.') });
    if (G.esito === 'Sospesa / azione correttiva' && d.reale.R === 0) msg.push({ ok: null, t: X.tuttiOk });
    if (opz('hawthorne') && b.vicini >= 2) msg.push({ ok: false, t: t('Effetto Hawthorne: in {n} passaggi la squadra ti vedeva da vicino.', { n: b.vicini }) });
    if (G.attive.includes('A2') && !G.trovate.includes('A2')) msg.push({ ok: false, t: T_('Il lucernario è rimasto scoperto mentre la squadra lavorava in copertura.') });
    if (b.giusti < b.totali) msg.push({ ok: null, t: T_('Qualche passaggio è sfuggito o è stato segnato in modo diverso da come è andato: osservare bene è il primo gesto del preposto.') });
    msg.slice(0, 2).forEach((m) => blocchi.push({ tipo: 'esito', ok: m.ok, t: t(m.t) }));
    const pronto = prontoPerLivello();
    G.prontoPer = pronto;
    if (pronto) blocchi.push({ tipo: 'esito', ok: true, t: t('Pronto per il livello {l}: tutte le anomalie senza suggerimenti, tacche al massimo a una di distanza dal vero.', { l: t(pronto) }) });
    blocchi.push({ tipo: 'bottoni', voci: [{ id: 'avanti', t: t('Avanti'), stile: 'primario' }], dim: 0.9 });
    apri({ blocchi, azione: () => { const poi = () => (opz('piano') ? piano() : distintivi()); if (C.fase && C.fase.salto && opz('salto')) CVR.Kit.salto(C.fase.salto, poi); else if (C.fase && C.fase.emergenza && opz('emergenza')) CVR.Kit.emergenza(C.fase.emergenza, !!(G.dopo && G.dopo.reale.S && !G.dopo.reale.R), poi); else poi(); } });
  }

  /* ---------- impegno «Quando… allora…» ---------- */
  function piano() {
    G.fase = 'piano'; aggiornaCartellina();
    const quando = D().testi('Piano: quando'), allora = D().testi('Piano: allora');
    if (!quando.length || !allora.length) return distintivi();
    let q = '';
    const passo1 = () => apri({
      blocchi: [{ tipo: 'etichetta', t: t('Il tuo impegno · 1 di 2') }, { tipo: 'titolo', t: t('Quando…') },
        { tipo: 'testo', t: t('Scegli il momento del tuo cantiere in cui farai il gesto.'), dim: 0.9, colore: CVR.COL.grigio },
        { tipo: 'bottoni', voci: quando.map((x, i) => ({ id: 'q' + i, t: t(x) + '…', sinistra: true })), dim: 0.86 }],
      azione: (id) => { q = quando[+id.slice(1)]; passo2(); }
    });
    const passo2 = () => apri({
      blocchi: [{ tipo: 'etichetta', t: t('Il tuo impegno · 2 di 2') }, { tipo: 'testo', t: t(q) + ',', peso: 700, colore: CVR.COL.blu, dim: 0.95 },
        { tipo: 'titolo', t: t('…allora') },
        { tipo: 'bottoni', voci: allora.map((x, i) => ({ id: 'a' + i, t: '…' + t(x), sinistra: true })), dim: 0.86 },
        { tipo: 'bottoni', voci: [{ id: 'indietro', t: t('Cambia il «quando»') }], dim: 0.76, alto: 0.85 }],
      azione: (id) => {
        if (id === 'indietro') return passo1();
        const a = allora[+id.slice(1)];
        G.piano = q + ', allora ' + a + (/[.!?»]$/.test(a) ? '' : '.');
        G.pianoMostrato = t(q) + ', ' + t('allora') + ' ' + t(a) + (/[.!?»]$/.test(a) ? '' : '.');
        passo3();
      }
    });
    const passo3 = () => apri({
      blocchi: [{ tipo: 'etichetta', t: t('Il tuo impegno') },
        { tipo: 'riga', t: G.pianoMostrato, codice: t('Si salva nel Foglio, senza nome'), bordo: CVR.COL.blu2, sfondo: '#eaf2fb' },
        { tipo: 'testo', t: t('Ripetilo una volta a voce: un piano che dice quando e dove si ricorda nel momento giusto.'), dim: 0.92 },
        { tipo: 'bottoni', colonne: 2, voci: [{ id: 'cambia', t: t('Cambia') }, { id: 'ok', t: t('È il mio piano'), stile: 'primario' }] }],
      azione: (id) => { if (id === 'cambia') return passo1(); distintivi(); }
    });
    passo1();
  }

  /* ---------- distintivi di competenza e punteggio della squadra ---------- */
  function calcolaDistintivi() {
    const st = statistiche(), b = G.base, d = G.dopo;
    const lista = [
      { nome: T_('Occhio fino'), come: T_('tutte le anomalie, nessun falso allarme'), ok: G.trovate.length === G.attive.length && G.falsi.length === 0 },
      { nome: T_('Preposto discreto'), come: T_('linea di base osservata da lontano'), ok: b.vicini === 0 },
      { nome: T_('Feedback che funziona'), come: T_('due frasi efficaci'), ok: !!(G.fbCorr && G.fbPos) },
      { nome: T_('Tacche precise'), come: T_('al massimo una tacca diversa dal vero'), ok: b.totali - b.giusti <= 1 && d.totali - d.giusti <= 1 }
    ];
    if (opz('previsione')) lista.splice(3, 0, { nome: T_('Previsioni azzeccate'), come: T_('almeno 8 previsioni su 10'), ok: st.prevFatte >= 4 && st.prevGiuste / st.prevFatte >= 0.8 });
    if (opz('sicurezza')) lista.push({ nome: T_('Sicuro a ragione'), come: T_('nessun errore fatto con sicurezza'), ok: st.risposteSicure >= 2 && st.erroriSicuri === 0 });
    if (opz('memoria')) lista.push({ nome: T_('Memoria pronta'), come: T_('tre risposte a memoria su tre'), attesa: T_('alla prossima partita'), ok: G.memoria && G.memoria.fatte ? G.memoria.giuste === G.memoria.fatte : null });
    if (opz('mani')) lista.push({ nome: T_('Mani da preposto'), come: T_('almeno una correzione fatta a mano'), ok: G.aMano.length > 0 });
    return lista.map((x) => Object.assign({}, x, { nomeIt: x.nome, nome: t(x.nome), come: t(x.come), attesa: x.attesa ? t(x.attesa) : '' }));
  }
  function punteggioSquadra() {
    const st = statistiche();
    const precisione = st.totali ? Math.round((st.giusti / st.totali) * 100) : 0;
    const miglioramento = st.baseVero !== null && st.dopoVero !== null ? Math.max(0, st.dopoVero - st.baseVero) : 0;
    return { precisione, miglioramento, totale: precisione + miglioramento };
  }
  function distintivi() {
    G.punteggio = punteggioSquadra();
    if (!opz('distintivi')) return benessere();
    G.fase = 'distintivi'; aggiornaCartellina();
    const lista = calcolaDistintivi();
    G.distintivi = lista.filter((x) => x.ok === true).map((x) => x.nomeIt);
    const p = G.punteggio, imp = CVR.impostazioni;
    const prima = CVR.leggiLocale('cvr_storico', []).filter((r) => r['Sessione'] === imp.sessione && r['Squadra'] === imp.squadra)
      .map((r) => Number(r['Punteggio squadra'])).filter((n) => isFinite(n) && n > 0);
    const record = prima.length ? Math.max(...prima) : null;
    const blocchi = [
      { tipo: 'etichetta', t: t('Distintivi di competenza') },
      { tipo: 'distintivi', voci: lista, dim: lista.length > 7 ? 0.74 : 0.8 },
      { tipo: 'dati', dim: 0.82, coppie: [
        [t('Punteggio della squadra: precisione {a} + miglioramento {b}', { a: p.precisione, b: p.miglioramento }), String(p.totale), CVR.COL.arancio],
        [t('Record della squadra in questa sessione'), record === null ? t('prima partita') : String(Math.max(record, p.totale))]] }
    ];
    if (record !== null && p.totale > record) blocchi.push({ tipo: 'esito', ok: true, t: t('Nuovo record della squadra.') });
    blocchi.push({ tipo: 'testo', t: t('Si confrontano le squadre, mai le persone.'), dim: 0.8, colore: CVR.COL.grigio },
      { tipo: 'bottoni', voci: [{ id: 'ok', t: t('Avanti'), stile: 'primario' }], dim: 0.9 });
    if (G.distintivi.length) CVR.Suoni.trovato();
    apri({ blocchi, azione: () => benessere() });
  }
  function benessere() {
    if (!opz('benessere')) { G.benessere = ''; salvaRisultati(); return epilogo(); }
    G.fase = 'benessere'; aggiornaCartellina();
    apri({
      blocchi: [
        { tipo: 'etichetta', t: t('Fine del turno nel visore') },
        { tipo: 'titolo', t: t('Come ti senti adesso?') },
        { tipo: 'bottoni', colonne: 3, alto: 1.7, voci: [{ id: 'Bene', t: t('Bene') }, { id: 'Un po\' stordito', t: t('Un po\' stordito') }, { id: 'Non bene', t: t('Non bene') }] }
      ],
      azione: (id) => { G.benessere = id; salvaRisultati(); epilogo(); }
    });
  }

  /* ---------- risultati ---------- */
  function risultati() {
    const b = G.base, d = G.dopo, imp = CVR.impostazioni, st = statistiche(), p = G.punteggio || punteggioSquadra();
    const pB = percentuale(b.S, b.R), pD = percentuale(d.S, d.R);
    return {
      'tipo': 'partita',
      'Sessione': imp.sessione, 'Squadra': imp.squadra, 'Livello': G.livello,
      'Modalità': { subito: 'Spiegazione subito', conferma: 'Solo conferma', primadopo: 'Prima e dopo' }[imp.modalita] || imp.modalita,
      'Mano': imp.mano, 'Posizione': CVR.Mov.desktop ? 'computer' : imp.posizione,
      'Anomalie trovate': G.trovate.length, 'Anomalie totali': G.attive.length,
      'Classificazioni giuste': st.classiOk, 'Righe giuste': st.righeOk, 'Falsi allarmi': G.falsi.length,
      'Suggerimenti usati': G.suggerimenti,
      'Durata giro (min)': G.fineGiroT ? Math.round((G.fineGiroT - G.inizioGiro) / 6000) / 10 : '',
      'Base sicure': b.S, 'Base a rischio': b.R, 'Base N/A': b.NA, 'Base %': pB === null ? '' : pB,
      'Dopo sicure': d.S, 'Dopo a rischio': d.R, 'Dopo N/A': d.NA, 'Dopo %': pD === null ? '' : pD,
      'Passaggi segnati giusti': st.giusti, 'Passaggi totali': st.totali,
      'Passaggi osservati da vicino': b.vicini + d.vicini,
      'Feedback correttivo efficace': G.fbCorr ? 'SÌ' : 'NO', 'Feedback positivo efficace': G.fbPos ? 'SÌ' : 'NO',
      'Esito': G.esito || '', 'Note': Array.from(G.note || []).join('; '), 'Versione gioco': CVR.VERSIONE + (CVR.facileOra ? ' · FACILE ' + CVR.facileOra + ' min' : '') + ' · cantiere ' + C.k + (C.procedura && C.procedura().riassunto() ? ' · ' + C.procedura().riassunto() : '') + (G.tentazione ? ' · scorciatoia ' + (G.tentazione.scelta === 'bene' ? 'rifiutata' : 'presa') : '') + (st.rischiavano ? ' · ferma ' + st.inTempo + ' su ' + st.rischiavano + (st.secondi ? ' in ' + st.secondi.toFixed(1).replace('.', ',') + ' s' : '') + (st.daDire && !CVR.facileOra ? ' · così va bene ' + st.detti + ' su ' + st.daDire : '') : '') + (G.emergenza ? ' · primi minuti ' + G.emergenza.primi + ' su ' + G.emergenza.tot + (G.emergenza.pronto ? ', soccorso pronto' : ', soccorso non pronto') : '') + (CVR.Rischio.trattenute ? ' · cadute trattenute ' + CVR.Rischio.trattenute : '') + ' · definizione ' + CVR.definizione() + (CVR.Mezzi && CVR.Mezzi.attive ? ' con macchine nuove' : '') + (CVR.fluidita ? ' · ' + CVR.fluidita + ' fps' : ''),
      'Prima partita': G.primaPartita === null || CVR.facileOra ? '' : (G.primaPartita ? 'SÌ' : 'NO'), 'Giorno': G.giornoNome || '',
      'Domande a memoria giuste': G.memoria ? G.memoria.giuste : '', 'Domande a memoria fatte': G.memoria ? G.memoria.fatte : 0,
      'Risposte sicure': st.risposteSicure, 'Errori sicuri': st.erroriSicuri,
      'Previsioni giuste': st.prevGiuste, 'Previsioni fatte': st.prevFatte,
      'Punto di osservazione': G.puntoScelto === 'B' ? 'Ponteggio, vicino all\'accesso' : 'Dal basso, lontano',
      'Ripetuta per Hawthorne': G.hawthorneRipetuto ? 'SÌ' : 'NO',
      'Base vero sicure': b.reale.S, 'Base vero a rischio': b.reale.R, 'Base vero N/A': b.reale.NA, 'Base vero %': st.baseVero === null ? '' : st.baseVero,
      'Dopo vero sicure': d.reale.S, 'Dopo vero a rischio': d.reale.R, 'Dopo vero N/A': d.reale.NA, 'Dopo vero %': st.dopoVero === null ? '' : st.dopoVero,
      'Piano': G.piano || '', 'Distintivi': (G.distintivi || []).join('; '), 'Punteggio squadra': p.totale,
      'Come si sente': G.benessere || '',
      // 0.3
      'Anomalie estratte': G.attive.map((id) => id + (CVR.Anomalie.TIPI[id].varianti > 1 ? '.' + (G.scelte[id] + 1) : '')).join(' '),
      'Corrette a mano': G.aMano.join(' '),
      'Imprevisto': G.imprevisto ? G.imprevisto.k : '', 'Scelta imprevisto': G.imprevisto ? (G.imprevisto.scelta === 'vado' ? 'Vado subito' : G.imprevisto.scelta === 'attimo' ? 'Un attimo' : '') : '',
      'Passaggi non visti': b.nonVisti + d.nonVisti, 'Correzioni della squadra': G.correzioniSquadra,
      'Regista': G.regiaUsata ? 'SÌ' : 'NO', 'Lingua': CVR.Lingua.codice, 'Voce': opz('voce') ? 'SÌ' : 'NO',
      'Caduta trattenuta': G.caduta === 'fatta' ? 'Fatta' : G.caduta === 'saltata' ? 'Saltata' : '',
      'Pronto per il livello': G.prontoPer || '', 'Opzioni': CVR.codiceOpzioni(),
      '_quando': new Date().toISOString()
    };
  }
  /* scuola guida: una riga nelle stesse colonne, vuote quelle che non si misurano */
  G.salvaScuola = function (x) {
    const vuoto = () => ({ S: 0, R: 0, NA: 0, vicini: 0, nonVisti: 0, correttiviR: 0, totali: 0, reale: { S: 0, R: 0, NA: 0 } });
    Object.assign(G, { base: vuoto(), dopo: vuoto(), falsi: [], esiti: {}, eventi: [], suggerimenti: 0, distintivi: [], punteggio: { totale: '' }, primaPartita: null, scelte: {}, aMano: [], correzioniSquadra: 0, note: new Set() });
    const r = risultati(), tieni = ['tipo', 'Sessione', 'Squadra', 'Mano', 'Posizione', 'Lingua', 'Voce'];
    Object.keys(r).forEach((k) => { if (!tieni.includes(k)) r[k] = ''; });
    return salvaRisultati(Object.assign(r, x));
  };
  /* una caduta chiude la partita: una riga a parte, senza nomi */
  G.salvaCaduta = function (x) {
    const come = { no: 'senza aggancio', male: 'agganciato al punto sbagliato', si: '' }[x.come] || '', giusti = { trovate: G.trovate.length, attive: G.attive.length, da: G.inizioGiro };
    return G.salvaScuola({ 'Modalità': 'Caduta', 'Livello': G.livello, 'Esito': 'Partita finita: ' + x.tipo, 'Note': [x.che, C.fase && C.fase.quota ? come : ''].filter(Boolean).join(' | '), 'Anomalie trovate': giusti.trovate, 'Anomalie totali': giusti.attive, 'Durata giro (min)': giusti.da ? Math.round((Date.now() - giusti.da) / 6000) / 10 : '', 'Versione gioco': CVR.VERSIONE + ' · cantiere ' + C.k });
  };
  async function salvaRisultati(pronto) {
    const r = pronto || risultati();
    if (CVR.facileOra && !pronto) {   // le partite facili non si confrontano con le altre: restano vuote le caselle che non si misurano
      r['Modalità'] = 'Prima e dopo'; const vuote = ['Classificazioni giuste', 'Righe giuste', 'Feedback positivo efficace', 'Punteggio squadra', 'Dopo sicure', 'Dopo a rischio', 'Dopo N/A', 'Dopo vero sicure', 'Dopo vero a rischio', 'Dopo vero N/A'];
      if (!G.base.totali) vuote.push('Base sicure', 'Base a rischio', 'Base N/A', 'Base vero sicure', 'Base vero a rischio', 'Base vero N/A', 'Passaggi segnati giusti', 'Passaggi totali', 'Punto di osservazione');
      if (!G.attive.length) vuote.push('Anomalie trovate', 'Anomalie totali');
      if (C.procedura && CVR.facileOra === 5) vuote.push('Feedback correttivo efficace');
      vuote.forEach((k) => { r[k] = ''; });
    }
    G.ultimo = r;
    const storico = CVR.leggiLocale('cvr_storico', []); storico.push(r); CVR.scriviLocale('cvr_storico', storico.slice(-200));
    const url = (CVR.impostazioni.scriptUrl || '').trim();
    const ok = url ? await CVR.inviaRisultato(r) : false;
    if (!ok) { const att = CVR.leggiLocale('cvr_attesa', []); att.push(r); CVR.scriviLocale('cvr_attesa', att); }
    G.salvato = ok ? T_('Risultati inviati al foglio.') : (url ? T_('Rete non raggiungibile: i risultati restano sul visore e si inviano dalla console.') : T_('Risultati salvati sul visore: collega il foglio dalla console per inviarli.'));
    if (G.fase === 'epilogo') epilogo();
  }
  CVR.inviaRisultato = async function (r) {
    const url = (CVR.impostazioni.scriptUrl || '').trim();
    if (!url) return false;
    try {
      await fetch(url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(r) });
      return true;
    } catch (e) { return false; }
  };

  /* ---------- epilogo ---------- */
  function epilogo() {
    const ripeti = G.fase === 'epilogo';
    G.fase = 'epilogo'; aggiornaCartellina();
    const ep = D().testi('Epilogo');
    if (!ripeti || !G.domande) G.domande = CVR.mescola(D().testi('Domande per l\'aula')).slice(0, 2);   // il pannello si ridisegna quando i risultati partono: le domande restano quelle
    const dom = G.domande;
    const blocchi = [{ tipo: 'etichetta', t: t('Epilogo') }, { tipo: 'titolo', t: t('Il gesto diventa abitudine') }];
    if (G.benessere && G.benessere !== 'Bene') blocchi.push({ tipo: 'esito', ok: null, t: t('Togli il visore con calma e siediti qualche minuto. Se il malessere non passa, dillo al docente.') });
    if (G.rosa && !CVR.facileOra) blocchi.push(battuta(3, 'Domani lo rivedi tu.'));
    if (!CVR.facileOra) ep.forEach((x) => blocchi.push(testoV(x, { dim: 0.92, dopo: 0.2 })));
    if (opz('domandeAula')) {
      blocchi.push({ tipo: 'testo', t: t('Per la discussione in aula'), peso: 800, colore: CVR.COL.arancio, dim: 0.85, dopo: 0.2 });
      dom.forEach((x) => blocchi.push({ tipo: 'testo', t: '· ' + t(x), dim: 0.86, dopo: 0.12 }));
    }
    if (G.salvato) blocchi.push({ tipo: 'esito', ok: /inviati/.test(G.salvato) ? true : null, t: t(G.salvato) });
    if (CVR.Percorso.voce().length) blocchi.push({ tipo: 'bottoni', voci: CVR.Percorso.voce() });
    blocchi.push({ tipo: 'bottoni', colonne: 2, voci: [{ id: 'nuova', t: t('Nuova partita') }, { id: 'esci', t: CVR.Mov.desktop ? t('Torna alla console') : t('Esci dal visore'), stile: 'primario' }], dim: 0.9 });
    apri({
      blocchi,
      voce: ripeti ? false : undefined,
      azione: (id) => {
        chiudi(); if (id === 'seguente') return CVR.Percorso.avanti();
        if (id === 'nuova') G.avvia();
        else CVR.esci();
      }
    });
  }

  /* ---------- regista dal computer, tramite il Foglio (2-3 secondi di ritardo) ---------- */
  const Regia = {
    attiva: false, timer: null, seq: 0, comandi: {}, imprevistoChiesto: null, primo: true, inCorso: false,
    url() { return (CVR.impostazioni.scriptUrl || '').trim(); },
    avvia() {
      if (!opz('regista') || !this.url()) return;
      this.attiva = true;
      if (!this.timer) this.timer = setInterval(() => this.leggi(), 2000);
      this.leggi();
    },
    ferma() { this.attiva = false; if (this.timer) { clearInterval(this.timer); this.timer = null; } },
    async leggi() {
      if (!this.attiva || this.inCorso) return;
      const imp = CVR.impostazioni;
      this.inCorso = true;
      try {
        const u = this.url() + (this.url().includes('?') ? '&' : '?') + 'azione=regia&sessione=' + encodeURIComponent(imp.sessione) + '&squadra=' + encodeURIComponent(imp.squadra) + '&dopo=' + this.seq;
        const r = await fetch(u); const j = await r.json();
        if (!j.ok) return;
        (j.comandi || []).forEach((c) => {
          this.seq = Math.max(this.seq, c.seq || 0);
          // alla prima lettura valgono solo i comandi dell'ultimo minuto: quelli vecchi sono di un'altra partita
          if (this.primo && j.ora && c.t && j.ora - c.t > 60000) return;
          if (c.imprevisto) this.imprevistoChiesto = c.imprevisto;
          if (c.azione) this.comandi.prossimo = c.azione;
        });
        this.primo = false;
      } catch (e) { /* rete assente: il gioco decide da solo */ } finally { this.inCorso = false; }
    },
    comandoPer(ev) {
      if (!opz('regista')) return null;
      const k = G.fase + '-' + ev.n;
      const c = this.comandi[k] || this.comandi.prossimo;
      if (this.comandi[k]) delete this.comandi[k]; else if (this.comandi.prossimo) delete this.comandi.prossimo;
      return c && c !== 'auto' ? c : null;
    },
    stato(ev) {
      if (!opz('regista') || !this.url()) return;
      const imp = CVR.impostazioni;
      const corpo = { tipo: 'regia_stato', 'Sessione': imp.sessione, 'Squadra': imp.squadra,
        stato: { fase: G.fase, n: ev.n, tot: G.eventi.length, chi: nomeDi(ev.chi), previsto: ev.previsto, reale: ev.reale || '', regia: ev.regia || '', ora: Date.now() } };
      try { fetch(this.url(), { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo) }); } catch (e) { /* niente */ }
    }
  };
  G.Regia = Regia;
  Object.assign(G, { apri, chiudi, avviso, testoV, vignetta, verificaFineGiro });   // per la PLE

  /* ---------- ciclo per fotogramma ---------- */
  G.tick = function (ora) {
    CVR.Rischio.tick(ora); tickTentazione(ora);
    tickOsservazione(ora);
    aggiornaTasti(ora);
    tickCaduta();
    if (CVR.accessoAperto && !CVR.giocatoreAgganciato && CVR.Mov.livello === C.livGate && !CVR.Mov.desktop) {
      CVR.manoDominante.object3D.getWorldPosition(v1);
      if (v1.distanceTo(CVR.S.ancora) < 0.35) G.agganciaGiocatore();
    }
    if (G.mano && G.mano.fermo && G.mano.fantasma) CVR.Anomalie.matFantasma.opacity = 0.35 + Math.sin(ora / 180) * 0.15;
    else if (G.mano && G.mano.fantasma) {
      const s = 1 + Math.sin(ora / 180) * 0.03; G.mano.fantasma.scale.setScalar(s);
    }
    if (G.fase === 'giro' && G.C && !G._suggVisto && G.suggerimentoPronto()) { G._suggVisto = true; aggiornaCartellina(); }
    if (G.fase === 'giro' && !G.suggerimentoPronto()) G._suggVisto = false;
  };
  /* grilletto: sottogola (mano sotto il mento) oppure pezzo da posare (mano vicina al punto arancione) */
  G.grilletto = function () {
    if (C.procedura && C.procedura().grilletto()) return;
    const mano = new THREE.Vector3(), testa = new THREE.Vector3();
    CVR.manoDominante.object3D.getWorldPosition(mano); CVR.camera.object3D.getWorldPosition(testa);
    if (G.fase === 'dpi' && G.attesaSottogola) { if (mano.distanceTo(testa) < 0.32 && mano.y < testa.y) allacciaSottogola(); return; }
    if (G.mano && !G.mano.alza && mano.distanceTo(G.mano.bersaglio) < 0.75) posaPezzo(false);
  };
})();
