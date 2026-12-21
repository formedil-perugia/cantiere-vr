/* Cantiere VR · Ogni gesto conta
   Percorso di gioco: ingresso con i DPI, Tempo 1 (giro delle anomalie), aggancio in copertura,
   Tempo 2 (osservazione con tacche e effetto Hawthorne), feedback alla squadra, seconda osservazione,
   riepilogo come la sezione 7 delle schede, epilogo. */
(function () {
  'use strict';
  const CVR = window.CVR;
  const THREE = window.THREE;
  const G = (CVR.Gioco = {});
  const v1 = new THREE.Vector3();

  const ANOMALIE = ['A1', 'A2', 'A3', 'A4'];
  const NOMI = { A1: 'Parapetto incompleto', A2: 'Lucernario scoperto', A3: 'Sottogola slacciato', A4: 'Materiale sull\'impalcato' };
  const RIGA_OSS = 'OP-024-4.4';

  /* ---------- utilità ---------- */
  const D = () => CVR.Dati;
  function codiceRiga(id) {
    const m = String(id).match(/^((?:FL|AT|OP)-\d{3})-(.+)$/);
    if (!m) return '';
    const sez = m[2].replace('NF.', 'Non fare mai ').replace('OB.', 'Obbligo ').replace('DV.', 'Divieto ').replace('AV.', 'Avvertimento ');
    return `Scheda ${m[1]} · ${/^[45]\./.test(m[2]) ? 'riga ' + m[2] : sez}`;
  }
  function perche(distr) {
    const t = D().testo(distr);
    if (D().eId(distr)) return 'È una prescrizione vera della scheda, ma qui non è quella mancata.';
    if (/^non\b/i.test(t)) return 'È un divieto: sta nel riquadro «Non fare mai». La check list descrive il gesto da fare.';
    if (/^\S+(are|ere|ire)\b/i.test(t)) return 'È scritta all\'infinito, nella lingua del sapere: non dice un gesto che si vede e si conta.';
    return 'Non descrive il gesto preciso da osservare.';
  }
  const percentuale = (s, r) => (s + r > 0 ? Math.round((s / (s + r)) * 100) : null);
  const pct = (s, r) => { const p = percentuale(s, r); return p === null ? '–' : p + '%'; };

  /* ---------- pannelli ---------- */
  function pannello() {
    if (!G.P) G.P = new CVR.Pannello({ larghezza: 0.92, altezza: 0.7, px: 1100 });
    return G.P;
  }
  function apri(spec, distanza) {
    const p = pannello();
    p.mostra(spec);
    CVR.davanti(p, distanza || 1.15, -0.05);
    G.pannelloAperto = true;
  }
  function chiudi() { if (G.P) G.P.nascondi(); G.pannelloAperto = false; }
  /* dopo uno spostamento il pannello aperto torna davanti agli occhi */
  G.ripiazza = function () { if (G.pannelloAperto && G.P && G.P.visibile) CVR.davanti(G.P, 1.15, -0.05); };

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
  function aggiornaCartellina() {
    if (!G.C) return;
    const f = G.fase, b = [];
    if (f === 'intro' || f === 'dpi') {
      b.push({ tipo: 'etichetta', t: 'Ingresso' }, { tipo: 'titolo', t: 'DPI' });
      b.push({ tipo: 'dati', coppie: [['Elmetto', G.dpi.casco ? '✓' : '·', CVR.COL.verde], ['Sottogola allacciato', G.dpi.sottogola ? '✓' : '·', CVR.COL.verde], ['Imbracatura', G.dpi.imbrac ? '✓' : '·', CVR.COL.verde]] });
    } else if (f === 'giro') {
      const tot = G.attive.length, trov = G.trovate.length;
      b.push({ tipo: 'etichetta', t: 'Tempo 1 · Giro del cantiere' }, { tipo: 'titolo', t: `Anomalie ${trov} su ${tot}` });
      b.push({ tipo: 'barra', valore: tot ? trov / tot : 0 });
      G.trovate.forEach((id) => b.push({ tipo: 'testo', t: '✓ ' + NOMI[id], peso: 700, colore: CVR.COL.verde, dim: 0.9, dopo: 0.15 }));
      b.push({ tipo: 'testo', t: G.tetto ? '✓ Copertura controllata' : '○ Sali anche in copertura', peso: 600, colore: G.tetto ? CVR.COL.verde : CVR.COL.grigio, dim: 0.88 });
      const voci = [];
      if (G.suggerimentoPronto()) voci.push({ id: 'sugg', t: 'Suggerimento' });
      voci.push({ id: 'fine', t: 'Ho finito il giro', stile: 'primario' });
      b.push({ tipo: 'bottoni', voci, dim: 0.9 });
    } else if (f === 'base' || f === 'dopo') {
      const ev = G.eventi, fatti = ev.filter((e) => e.iniziato).length;
      b.push({ tipo: 'etichetta', t: f === 'base' ? 'Tempo 2 · Linea di base' : 'Tempo 2 · Dopo il feedback' });
      b.push({ tipo: 'riga', t: D().testo(RIGA_OSS), codice: 'OP-024 · 4.4', dim: 0.86 });
      b.push({ tipo: 'testo', t: `Passaggio ${Math.max(1, fatti)} di ${ev.length}`, peso: 700, colore: CVR.COL.blu2, dim: 0.86 });
      const t = G.tacche;
      b.push({ tipo: 'bottoni', colonne: 3, alto: 1.7, dim: 0.86, voci: [
        { id: 'S', t: `I sicura\n${t.S}`, stile: 'sicura' }, { id: 'R', t: `I a rischio\n${t.R}`, stile: 'rischio' }, { id: 'NA', t: `N/A\n${t.NA}`, stile: 'na' }] });
      b.push({ tipo: 'bottoni', voci: [{ id: 'annulla', t: 'Annulla l\'ultima tacca', disattivo: !G.storicoTacche.length }], dim: 0.78, alto: 0.9 });
    } else {
      b.push({ tipo: 'etichetta', t: 'Cartellina del preposto' }, { tipo: 'titolo', t: 'Ogni gesto conta' });
      b.push({ tipo: 'testo', t: 'Segui il pannello davanti a te.', dim: 0.9 });
    }
    G.C.mostra({ corpo: 28, blocchi: b, azione: cartellinaAzione, piede: 'OP-024 · Rev. 03' });
  }
  function cartellinaAzione(id) {
    if (id === 'sugg') return G.suggerimento();
    if (id === 'fine') return G.chiediFineGiro();
    if (id === 'S' || id === 'R' || id === 'NA') return G.tacca(id);
    if (id === 'annulla') return G.annullaTacca();
  }
  G.aggiornaCartellina = aggiornaCartellina;

  /* ---------- avvio ---------- */
  G.avvia = function () {
    G.fase = 'intro';
    G.inizio = Date.now();
    G.dpi = { casco: false, sottogola: false, imbrac: false };
    G.attive = ANOMALIE.filter((id) => D().attivo(id));
    G.trovate = []; G.esiti = {}; G.falsi = []; G.suggerimenti = 0; G.tetto = false;
    G.ultimaScoperta = Date.now(); G.segnalate = new Set();
    G.tentativiBase = 0;
    CVR.giocatoreAgganciato = false; CVR.accessoAperto = false;
    preparaScena();
    if (!G.C) creaCartellina(); else aggiornaCartellina();
    CVR.Mov.vai('terra', CVR.S.punti.partenza.clone(), new THREE.Vector3(0, 1.6, 0), true);
    CVR.Mov.nascondiSegnali = true; CVR.Mov.aggiornaSegnali();
    setTimeout(introduzione, 400);
  };

  function preparaScena() {
    const S = CVR.S;
    // operai del Tempo 1
    CVR.operai.forEach((op) => CVR.togliOperaio(op));
    G.opA3 = CVR.nuovoOperaio({ aspetto: 1, pos: new THREE.Vector3(2.9, S.livelli.L2, 5.75), direzione: Math.PI, posa: 'lavoro', sottogola: !D().attivo('A3') });
    G.opR2 = CVR.nuovoOperaio({ aspetto: 2, pos: new THREE.Vector3(8.0, 0, 8.15), direzione: Math.PI * 0.9, posa: 'lavoro', sottogola: true });
    G.opR2b = CVR.nuovoOperaio({ aspetto: 3, pos: new THREE.Vector3(-3.4, S.livelli.L1, 5.75), direzione: Math.PI, posa: 'lavoro', sottogola: true });
    // zone degli operai
    ['A3', 'R2'].forEach((id) => (S.zone[id] || []).forEach((el) => el.parentNode && el.parentNode.removeChild(el)));
    S.zone.A3 = []; S.zone.R2 = [];
    S.zona(D().attivo('A3') ? 'A3' : 'R2', 0.7, 1.9, 0.7, 2.9, S.livelli.L2 + 0.95, 5.75);
    S.zona('R2', 0.7, 1.9, 0.7, 8.0, 0.95, 8.15);
    S.zona('R2', 0.7, 1.9, 0.7, -3.4, S.livelli.L1 + 0.95, 5.75);
    // stato iniziale delle anomalie (spente dal foglio = già in regola)
    S.meshFixA1.visible = !D().attivo('A1');
    S.grigliaLucernario.visible = !D().attivo('A2');
    S.pilaA4.visible = D().attivo('A4');
    (S.zone.A1 || []).forEach((el) => { el.dataset.zona = D().attivo('A1') ? 'A1' : 'R1'; });
    // postazione DPI
    if (!G.dpiObj) {
      const g = new THREE.Group();
      const casco = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xffffff }));
      const tesa = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.015, 18), casco.material);
      const cg = new THREE.Group(); cg.add(casco, tesa); cg.position.set(-2.55, 1.04, 11.0); g.add(cg);
      const imb = new THREE.Group();
      const mc = new THREE.MeshLambertMaterial({ color: 0x1d1f22 });
      [-0.09, 0.09].forEach((x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.7, 0.02), mc); m.position.set(x, -0.35, 0); imb.add(m); });
      const cint = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.03), mc); cint.position.y = -0.6; imb.add(cint);
      const cord = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 6, 14), new THREE.MeshLambertMaterial({ color: 0xf2c200 })); cord.position.set(0, -0.45, 0.04); imb.add(cord);
      imb.position.set(-1.38, 1.72, 11.0); g.add(imb);
      CVR.scena.object3D.add(g);
      G.dpiObj = { casco: cg, imbrac: imb };
      S.zona('DPI-casco', 0.45, 0.35, 0.45, -2.55, 1.12, 11.0);
      S.zona('DPI-imbrac', 0.4, 0.9, 0.35, -1.38, 1.3, 11.0);
      S.zona('ANCORA', 0.35, 0.4, 0.35, S.ancora.x, S.ancora.y, S.ancora.z);
    }
    G.dpiObj.casco.visible = true; G.dpiObj.imbrac.visible = true;
  }

  /* ---------- prologo e DPI ---------- */
  function introduzione() {
    const ap = D().frasi('Apertura').map((f) => f['Testo']);
    const comandi = CVR.Mov.desktop
      ? 'Clicca per scegliere. Clicca a terra per spostarti, trascina il mouse per guardarti intorno, Q ed E per girarti.'
      : 'Punta con il raggio e premi il grilletto per scegliere. Spingi la levetta in avanti, mira e rilasciala per spostarti. Levetta a destra o a sinistra per girarti.';
    apri({
      blocchi: [
        { tipo: 'etichetta', t: 'Prologo' },
        { tipo: 'titolo', t: ap[0] || 'È martedì. Sono le sette e quaranta.' },
        { tipo: 'testo', t: ap.slice(1).join(' ') },
        { tipo: 'spazio', h: 0.3 },
        { tipo: 'esito', ok: null, t: comandi },
        { tipo: 'bottoni', voci: [{ id: 'via', t: 'Comincia', stile: 'primario' }] }
      ],
      azione: () => { chiudi(); faseDPI(); },
      piede: CVR.VERSIONE
    });
  }
  function faseDPI() {
    G.fase = 'dpi'; aggiornaCartellina();
    CVR.Mov.vai('terra', CVR.S.punti.dpi.clone(), new THREE.Vector3(-2.0, 1.2, 11.0));
    setTimeout(() => {
      apri({
        blocchi: [
          { tipo: 'etichetta', t: 'Ingresso in cantiere' },
          { tipo: 'titolo', t: 'Prima di entrare: i tuoi DPI' },
          { tipo: 'testo', t: 'Sul tavolo c\'è l\'elmetto, sul supporto l\'imbracatura. Puntali con il raggio e premi il grilletto per indossarli.' },
          { tipo: 'bottoni', voci: [{ id: 'ok', t: 'Ho capito', stile: 'primario' }] }
        ],
        azione: () => chiudi()
      }, 1.25);
    }, 500);
  }
  function dpiCasco() {
    if (G.dpi.casco) return;
    G.dpi.casco = true; G.dpiObj.casco.visible = false; CVR.Suoni.ok(); aggiornaCartellina();
    const riga = D().testo(D().campo('TUT1', 'Riga o prescrizione giusta') || 'FL-330-4.2');
    const desk = CVR.Mov.desktop;
    G.attesaSottogola = !desk;
    apri({
      blocchi: [
        { tipo: 'etichetta', t: 'La prima riga della check list' },
        { tipo: 'riga', t: riga, codice: 'FL-330 · Rifacimento di copertura' },
        { tipo: 'testo', t: desk ? 'Premi il pulsante per allacciare il sottogola.' : 'Fallo davvero: porta la mano sotto il mento e premi il grilletto.' },
        { tipo: 'bottoni', voci: [{ id: 'allaccia', t: 'Allaccia il sottogola', stile: desk ? 'primario' : 'opzione' }] }
      ],
      azione: (id) => { if (id === 'allaccia') allacciaSottogola(); }
    }, 1.0);
  }
  function allacciaSottogola() {
    if (G.dpi.sottogola) return;
    G.dpi.sottogola = true; G.attesaSottogola = false;
    CVR.Suoni.aggancio(); CVR.vibra(CVR.manoDominante, 0.8, 90);
    chiudi(); aggiornaCartellina();
    CVR.avviso('Sottogola allacciato: il gesto si fa a terra, prima di salire.', true, 2600);
    controllaDPI();
  }
  function dpiImbrac() {
    if (G.dpi.imbrac) return;
    G.dpi.imbrac = true; G.dpiObj.imbrac.visible = false; CVR.Suoni.ok(); aggiornaCartellina();
    CVR.avviso('Imbracatura indossata, cordino pronto.', true, 2000);
    controllaDPI();
  }
  function controllaDPI() {
    if (!(G.dpi.casco && G.dpi.sottogola && G.dpi.imbrac)) return;
    setTimeout(() => {
      apri({
        blocchi: [
          { tipo: 'etichetta', t: 'Tempo 1 · Giro del cantiere' },
          { tipo: 'titolo', t: 'Trova le anomalie' },
          { tipo: 'testo', t: `Nel cantiere ci sono ${G.attive.length} anomalie, insieme a molte cose in regola. Quando ne vedi una, puntala e premi il grilletto.` },
          { tipo: 'testo', t: 'Per ognuna dirai se è un gesto a rischio di chi lavora oppure una carenza del cantiere. Sali sul ponteggio con le scale e arriva fino alla copertura.' },
          { tipo: 'bottoni', voci: [{ id: 'via', t: 'Entra in cantiere', stile: 'primario' }] }
        ],
        azione: () => { chiudi(); iniziaGiro(); }
      });
    }, 900);
  }

  /* ---------- Tempo 1 ---------- */
  function iniziaGiro() {
    G.fase = 'giro'; G.inizioGiro = Date.now(); G.ultimaScoperta = Date.now();
    CVR.accessoAperto = true; CVR.Mov.nascondiSegnali = false; CVR.Mov.aggiornaSegnali();
    CVR.S.attivaZone(true);
    aggiornaCartellina();
  }
  G.suggerimentoPronto = () => G.fase === 'giro' && Date.now() - G.ultimaScoperta > 60000 && G.trovate.length < G.attive.length;
  G.suggerimento = function () {
    const manca = G.attive.find((id) => !G.trovate.includes(id));
    if (!manca) return;
    G.suggerimenti++; G.ultimaScoperta = Date.now() - 30000;
    CVR.avviso('Suggerimento: ' + (D().campo(manca, 'Suggerimento') || 'guarda con calma ogni livello.'), null, 4200);
    aggiornaCartellina();
  };
  G.zonaCliccata = function (id, el) {
    id = (el && el.dataset.zona) || id;
    if (id === 'DPI-casco' && G.fase === 'dpi') return dpiCasco();
    if (id === 'DPI-imbrac' && G.fase === 'dpi') return dpiImbrac();
    if (id === 'ANCORA') return G.agganciaGiocatore();
    if (G.fase !== 'giro' || G.pannelloAperto) return;
    el.object3D.getWorldPosition(v1);
    const modo = CVR.impostazioni.modalita;
    if (/^A\d$/.test(id)) {
      if (!G.attive.includes(id)) return;
      if (G.trovate.includes(id)) { CVR.avviso('L\'hai già segnalata.', null, 1500); return; }
      G.ultimaScoperta = Date.now();
      if (modo !== 'conferma') { CVR.Suoni.trovato(); CVR.S.evidenzia(v1.clone()); } else CVR.Suoni.clic();
      CVR.vibra(CVR.manoDominante, 0.7, 60);
      scoperta(id);
    } else if (/^R\d$/.test(id)) {
      const chiave = id + ':' + Math.round(v1.x * 2) + ':' + Math.round(v1.y);
      if (!G.segnalate.has(chiave)) { G.segnalate.add(chiave); G.falsi.push(id); }
      if (modo === 'conferma') { CVR.Suoni.clic(); CVR.avviso('Segnalazione registrata.', null, 1500); return; }
      CVR.Suoni.no();
      const sp = (D().campo(id, 'Spiegazione breve') || '').replace(/^in regola\s*[:.,]\s*/i, '');
      CVR.avviso('Qui è in regola' + (sp ? ': ' + sp.charAt(0).toLowerCase() + sp.slice(1) : '.'), true, 3200);
    }
  };

  function scoperta(id) {
    const tipo = D().campo(id, 'Tipo');
    const modo = CVR.impostazioni.modalita;
    apri({
      blocchi: [
        { tipo: 'etichetta', t: 'Segnalazione' },
        { tipo: 'titolo', t: 'Che cosa hai visto?' },
        { tipo: 'testo', t: 'Decidi prima di sapere: è un comportamento della persona o una mancanza del cantiere?' },
        { tipo: 'bottoni', voci: [
          { id: 'Gesto', t: 'Un gesto a rischio di chi lavora' },
          { id: 'Cantiere', t: 'Una carenza del cantiere: protezioni, mezzi o DPI che mancano' }] }
      ],
      azione: (scelta) => {
        const giusto = scelta === tipo;
        G.esiti[id] = { classe: scelta, classeOk: giusto, rigaOk: null };
        if (!G.trovate.includes(id)) G.trovate.push(id);
        aggiornaCartellina();
        if (modo === 'conferma') {
          chiudi(); CVR.avviso('Segnalazione registrata.', null, 1500); verificaFineGiro(); return;
        }
        domandaRiga(id, giusto, scelta);
      }
    });
  }
  function domandaRiga(id, classeOk, scelta) {
    const tipo = D().campo(id, 'Tipo');
    const giusta = D().campo(id, 'Riga o prescrizione giusta');
    const distr = [D().campo(id, 'Distrattore 1 (ID o testo)'), D().campo(id, 'Distrattore 2 (ID o testo)')].filter(Boolean);
    const opzioni = CVR.mescola([{ id: 'giusta', t: D().testo(giusta) }].concat(distr.map((d, i) => ({ id: 'd' + i, t: D().testo(d), src: d }))));
    const esitoClasse = classeOk
      ? { tipo: 'esito', ok: true, t: tipo === 'Gesto' ? 'Giusto: è un gesto a rischio.' : 'Giusto: è una carenza del cantiere.' }
      : { tipo: 'esito', ok: false, t: tipo === 'Gesto' ? 'Non proprio: qui il cantiere ha ciò che serve, è il gesto della persona a mancare.' : 'Non proprio: qui manca una protezione del cantiere, la persona non può rimediare da sola.' };
    apri({
      blocchi: [
        esitoClasse,
        { tipo: 'titolo', t: tipo === 'Gesto' ? 'Quale riga della check list osservi?' : 'Quale prescrizione non è rispettata?' },
        { tipo: 'bottoni', voci: opzioni.map((o) => ({ id: o.id, t: o.t, sinistra: true })), dim: 0.9 }
      ],
      azione: (scelta2) => {
        const ok = scelta2 === 'giusta';
        G.esiti[id].rigaOk = ok;
        if (ok) CVR.Suoni.ok(); else CVR.Suoni.no();
        const scelto = opzioni.find((o) => o.id === scelta2);
        const r = D().riga(giusta);
        const blocchi = [
          { tipo: 'esito', ok, t: ok ? 'Esatto.' : perche(scelto.src) },
          { tipo: 'riga', t: D().testo(giusta), codice: codiceRiga(giusta) + (r && r.riferimento ? ' · ' + r.riferimento : '') },
          { tipo: 'testo', t: D().campo(id, 'Spiegazione breve'), dim: 0.95 },
          { tipo: 'bottoni', voci: [{ id: 'avanti', t: CVR.impostazioni.modalita === 'primadopo' ? 'Guarda la correzione' : 'Avanti', stile: 'primario' }] }
        ];
        apri({ blocchi, azione: () => { chiudi(); if (CVR.impostazioni.modalita === 'primadopo') correggi(id, true); verificaFineGiro(); } });
      }
    });
  }

  /* correzione dell'anomalia (prima e dopo) */
  function correggi(id, mostra) {
    const S = CVR.S;
    if (G.esiti[id]) G.esiti[id].corretta = true;
    const pos = new THREE.Vector3();
    if (id === 'A1') { S.meshFixA1.visible = true; pos.set((S.bayA1.x0 + S.bayA1.x1) / 2, S.bayA1.y + 0.5, S.P.zOut); }
    if (id === 'A2') { S.grigliaLucernario.visible = true; pos.set(S.lucernario.x, S.yTetto(S.lucernario.z) + 0.2, S.lucernario.z); }
    if (id === 'A3') {
      const op = G.opA3; pos.copy(op.g.position).add(new THREE.Vector3(0, 1.6, 0));
      op.sequenza([{ tipo: 'posa', posa: 'sottogola', dur: 1.6, meta: (o) => o.impostaSottogola(true) }, { tipo: 'posa', posa: 'lavoro', dur: 0.1 }]);
      (S.zone.A3 || []).forEach((el) => { el.dataset.zona = 'R2'; });
    }
    if (id === 'A4') { S.pilaA4.visible = false; pos.set(S.pilaA4.position.x, S.pilaA4.position.y + 0.4, S.pilaA4.position.z); }
    if (mostra) {
      S.evidenzia(pos);
      CVR.avviso('Correzione: ' + (D().campo(id, 'Correzione (prima e dopo)') || 'sistemato.'), true, 3200);
    }
  }
  function verificaFineGiro() {
    if (G.fase === 'giro' && G.trovate.length >= G.attive.length && G.tetto) setTimeout(() => { if (!G.pannelloAperto) fineGiro(); }, 1800);
  }
  G.chiediFineGiro = function () {
    if (G.pannelloAperto) return;
    const manca = G.attive.length - G.trovate.length;
    if (manca === 0 && G.tetto) return fineGiro();
    const righe = [];
    if (manca > 0) righe.push(`Hai trovato ${G.trovate.length} anomalie su ${G.attive.length}.`);
    if (!G.tetto) righe.push('Non sei ancora salito in copertura.');
    apri({
      blocchi: [
        { tipo: 'etichetta', t: 'Tempo 1' }, { tipo: 'titolo', t: 'Chiudi il giro?' },
        { tipo: 'testo', t: righe.join(' ') },
        { tipo: 'bottoni', colonne: 2, voci: [{ id: 'cerca', t: 'Continuo a cercare' }, { id: 'chiudi', t: 'Chiudo il giro', stile: 'primario' }] }
      ],
      azione: (id) => { chiudi(); if (id === 'chiudi') fineGiro(); }
    });
  };
  function fineGiro() {
    if (G.fase !== 'giro') return;
    G.fase = 'fineGiro'; G.fineGiroT = Date.now();
    CVR.S.attivaZone(false);
    // il cantiere viene sistemato per ciò che è stato segnalato
    G.trovate.forEach((id) => { if (!(G.esiti[id] && G.esiti[id].corretta)) correggi(id, false); });
    aggiornaCartellina();
    if (CVR.impostazioni.modalita === 'conferma') return rivediGiro(() => sceltaPunto());
    sceltaPunto();
  }
  function rivediGiro(poi) {
    const coppie = G.attive.map((id) => {
      const e = G.esiti[id];
      if (!e) return [NOMI[id] + ': non trovata', '✗', CVR.COL.rosso];
      return [`${NOMI[id]}: ${D().campo(id, 'Tipo').toLowerCase()}`, e.classeOk ? '✓' : '✗', e.classeOk ? CVR.COL.verde : CVR.COL.rosso];
    });
    if (G.falsi.length) coppie.push(['Elementi in regola segnalati', String(G.falsi.length), CVR.COL.arancio]);
    apri({
      blocchi: [{ tipo: 'etichetta', t: 'Tempo 1 · Le tue segnalazioni' }, { tipo: 'titolo', t: 'Come è andato il giro' }, { tipo: 'dati', coppie },
        { tipo: 'testo', t: 'Le spiegazioni complete sono nel riepilogo finale.', dim: 0.85, colore: CVR.COL.grigio },
        { tipo: 'bottoni', voci: [{ id: 'ok', t: 'Avanti', stile: 'primario' }] }],
      azione: () => { chiudi(); poi(); }
    });
  }

  /* ---------- aggancio del corsista e livelli ---------- */
  G.agganciaGiocatore = function () {
    if (CVR.giocatoreAgganciato || !CVR.accessoAperto || CVR.Mov.livello !== 'L4') return;
    CVR.Mov.piedi(v1);
    if (v1.distanceTo(CVR.S.ancora) > 4) { CVR.avviso('Avvicinati all\'accesso alla copertura.', null, 1800); return; }
    CVR.giocatoreAgganciato = true;
    CVR.Suoni.aggancio(); CVR.vibra(CVR.manoDominante, 0.9, 120);
    CVR.Mov.aggiornaSegnali();
    G.agganciato = true;
    CVR.avviso(D().campo('AGG1', 'Spiegazione breve') || 'Agganciato: ora puoi salire.', true, 3600);
  };
  G.cambioLivello = function (nuovo, prima) {
    if (nuovo === 'tetto' && G.fase === 'giro' && !G.tetto) { G.tetto = true; aggiornaCartellina(); verificaFineGiro(); }
    if (prima === 'tetto' && nuovo === 'L4') { CVR.giocatoreAgganciato = false; CVR.Mov.aggiornaSegnali(); }
  };

  /* ---------- Tempo 2: punto di osservazione ---------- */
  function sceltaPunto() {
    G.fase = 'scelta'; aggiornaCartellina();
    CVR.accessoAperto = false; CVR.Mov.nascondiSegnali = true;
    if (CVR.Mov.livello === 'tetto') { CVR.giocatoreAgganciato = false; CVR.Mov.vai('L4', CVR.S.punti.accesso.clone(), null, true); }
    CVR.Mov.aggiornaSegnali();
    apri({
      blocchi: [
        { tipo: 'etichetta', t: 'Tempo 2 · Osservazione' },
        { tipo: 'titolo', t: 'Osserva la squadra' },
        { tipo: 'testo', t: 'La squadra sale in copertura dal ponteggio. Per ogni passaggio segna una tacca sulla cartellina: sicura se si aggancia prima di salire, a rischio se non si aggancia, N/A se nessuno sale.' },
        { tipo: 'riga', t: D().testo(RIGA_OSS), codice: 'Scheda OP-024 · riga 4.4' },
        { tipo: 'testo', t: 'Da dove vuoi osservare?', peso: 700 },
        { tipo: 'bottoni', colonne: 2, voci: [{ id: 'A', t: 'Dal basso, fuori dalla recinzione' }, { id: 'B', t: 'Dal ponteggio, vicino all\'accesso' }] }
      ],
      azione: (id) => {
        chiudi();
        const S = CVR.S, guarda = S.punti.accesso.clone().add(new THREE.Vector3(0, 1.2, 0));
        if (id === 'A') CVR.Mov.vai('terra', S.punti.puntoA.clone(), guarda); else CVR.Mov.vai('L4', S.punti.puntoB.clone(), guarda);
        G.puntoScelto = id;
        setTimeout(() => iniziaOsservazione('base'), 1400);
      }
    });
  }

  /* ---------- Tempo 2: passaggi della squadra ---------- */
  function iniziaOsservazione(quale) {
    G.fase = quale; G.tacche = { S: 0, R: 0, NA: 0 }; G.storicoTacche = [];
    let tipi;
    if (quale === 'base') {
      G.tentativiBase++;
      const rischio = Math.random() < 0.5 ? 2 : 3;
      tipi = CVR.mescola(['R', 'R', 'R'].slice(0, rischio).concat(['S', 'S', 'S', 'S', 'S'].slice(0, 5 - rischio)).concat(['NA']));
    } else {
      const ef = (G.fbCorr ? 1 : 0) + (G.fbPos ? 1 : 0);
      const rischio = ef === 2 ? 0 : ef === 1 ? 1 : 2;
      tipi = CVR.mescola(['R', 'R'].slice(0, rischio).concat(['S', 'S', 'S', 'S'].slice(0, 4 - rischio)));
    }
    G.eventi = tipi.map((t, i) => ({ n: i + 1, previsto: t, reale: null, vicino: false, tacca: null, iniziato: false, finito: false, chiusura: Infinity }));
    G.prossimo = 0; G.tProssimo = CVR.tempo + 1500;
    aggiornaCartellina();
    CVR.avviso(quale === 'base' ? 'Osserva e segna una tacca per ogni passaggio.' : 'Seconda osservazione: stessa riga, stessa attenzione.', null, 2600);
  }
  function lanciaEvento(ev) {
    const S = CVR.S, y = S.livelli.L4, z = 6.0;
    ev.iniziato = true; ev.tInizio = CVR.tempo;
    const op = CVR.nuovoOperaio({ aspetto: Math.floor(Math.random() * 4), imbracatura: true, pos: new THREE.Vector3(0.4, y, z), direzione: Math.PI / 2 });
    ev.op = op;
    const decisione = new THREE.Vector3(S.ACC.x - 0.35, y, z);
    const passi = [{ tipo: 'vai', a: decisione, vel: 1.15 }, { tipo: 'chiama', fn: () => decidi(ev) }];
    op.sequenza(passi);
    aggiornaCartellina();
  }
  function decidi(ev) {
    const S = CVR.S, op = ev.op, y = S.livelli.L4;
    CVR.Mov.testa(v1);
    const acc = S.punti.accesso.clone().add(new THREE.Vector3(0, 1.4, 0));
    ev.vicino = v1.distanceTo(acc) < 5;
    ev.reale = ev.previsto === 'R' && ev.vicino ? 'S' : ev.previsto;
    ev.tDecisione = CVR.tempo;
    const verso = Math.PI; // verso la copertura
    const passi = [];
    if (ev.reale === 'NA') {
      op.secchio.visible = true;
      passi.push({ tipo: 'posa', posa: 'appoggia', dur: 1.2, verso, meta: (o) => { o.secchio.visible = false; G.secchioA = secchioAccesso(); } });
      passi.push({ tipo: 'vai', a: new THREE.Vector3(0.4, y, 6.0), vel: 1.15 });
      passi.push({ tipo: 'chiama', fn: () => fineEvento(ev) });
    } else {
      if (ev.reale === 'S') passi.push({ tipo: 'posa', posa: 'aggancia', dur: 1.3, verso, meta: (o) => { o.aggancia(true); if (ev.vicino) CVR.Suoni.aggancio(); } });
      else passi.push({ tipo: 'posa', posa: 'fermo', dur: 0.5, verso });
      const z1 = 5.2, z2 = 2.7, z3 = 0.75;
      passi.push({ tipo: 'posa', posa: 'passo', dur: 0.45, verso });
      passi.push({ tipo: 'vai', a: new THREE.Vector3(S.ACC.x, S.yTetto(z1), z1), vel: 0.9 });
      passi.push({ tipo: 'vai', a: new THREE.Vector3(S.ACC.x, S.yTetto(z2), z2), vel: 0.85 });
      passi.push({ tipo: 'posa', posa: 'ginocchio', dur: 2.6, verso });
      passi.push({ tipo: 'vai', a: new THREE.Vector3(S.ACC.x, S.yTetto(z3), z3), vel: 0.85 });
      passi.push({ tipo: 'vai', a: new THREE.Vector3(1.8, S.yTetto(0.7), 0.7), vel: 0.9 });
      passi.push({ tipo: 'vai', a: new THREE.Vector3(1.8, S.yTetto(-0.9), -0.9), vel: 0.8 });
      passi.push({ tipo: 'chiama', fn: () => fineEvento(ev) });
    }
    op.sequenza(passi);
  }
  function secchioAccesso() {
    if (G.secchioMesh) { G.secchioMesh.visible = true; return G.secchioMesh; }
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.26, 10), new THREE.MeshLambertMaterial({ color: 0x3a3d42 }));
    m.position.set(CVR.S.ACC.x + 0.3, CVR.S.livelli.L4 + 0.13, 5.75);
    CVR.scena.object3D.add(m); G.secchioMesh = m; return m;
  }
  function fineEvento(ev) {
    ev.finito = true; ev.chiusura = CVR.tempo + 4500;
    CVR.togliOperaio(ev.op); ev.op = null;
  }
  G.tacca = function (tipo) {
    if (G.fase !== 'base' && G.fase !== 'dopo') return;
    const ora = CVR.tempo;
    const ev = G.eventi.find((e) => e.iniziato && !e.tacca && ora <= e.chiusura);
    if (ev) ev.tacca = tipo;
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
  function tickOsservazione(ora) {
    if (G.fase !== 'base' && G.fase !== 'dopo') return;
    const ev = G.eventi;
    if (G.prossimo < ev.length && ora >= G.tProssimo) {
      const prec = ev[G.prossimo - 1];
      if (!prec || (prec.tDecisione && ora - prec.tDecisione > 6500) || prec.finito) {
        lanciaEvento(ev[G.prossimo]); G.prossimo++; G.tProssimo = ora + 9000;
      }
    }
    if (G.prossimo >= ev.length && ev.every((e) => e.finito && ora > e.chiusura)) {
      if (G.secchioMesh) G.secchioMesh.visible = false;
      if (G.fase === 'base') fineBase(); else fineDopo();
    }
  }
  function conteggio() {
    const ev = G.eventi;
    return {
      S: G.tacche.S, R: G.tacche.R, NA: G.tacche.NA,
      giusti: ev.filter((e) => e.tacca === e.reale).length, totali: ev.length,
      vicini: ev.filter((e) => e.vicino && e.previsto !== 'NA').length,
      reale: { S: ev.filter((e) => e.reale === 'S').length, R: ev.filter((e) => e.reale === 'R').length, NA: ev.filter((e) => e.reale === 'NA').length },
      dettaglio: ev.map((e) => ({ n: e.n, reale: e.reale, tacca: e.tacca, vicino: e.vicino }))
    };
  }
  function fineBase() {
    G.fase = 'feedback'; G.base = conteggio(); aggiornaCartellina();
    const b = G.base;
    if (b.vicini >= 2 && G.tentativiBase < 3) {
      return apri({
        blocchi: [
          { tipo: 'etichetta', t: 'Attenzione: effetto Hawthorne' },
          { tipo: 'titolo', t: 'La squadra ti vedeva' },
          { tipo: 'testo', t: `In ${b.vicini} passaggi eri a meno di 5 metri dall'accesso. Chi si sente osservato si comporta meglio del solito: la tua linea di base è più alta del vero.` },
          { tipo: 'testo', t: 'Il preposto osserva in modo discreto, senza farsi notare, e ripete l\'osservazione in giorni diversi.', dim: 0.92 },
          { tipo: 'bottoni', colonne: 2, voci: [{ id: 'ripeti', t: 'Ripeto da lontano', stile: 'primario' }, { id: 'avanti', t: 'Proseguo così' }] }
        ],
        azione: (id) => {
          chiudi();
          if (id === 'ripeti') {
            const S = CVR.S; CVR.Mov.vai('terra', S.punti.puntoA.clone(), S.punti.accesso.clone().add(new THREE.Vector3(0, 1.2, 0)));
            G.hawthorneRipetuto = true;
            setTimeout(() => iniziaOsservazione('base'), 1400);
          } else feedbackCorrettivo();
        }
      });
    }
    feedbackCorrettivo();
  }
  function feedbackCorrettivo() {
    G.fase = 'feedback'; aggiornaCartellina();
    const b = G.base;
    const opz = CVR.mescola(D().frasi('Feedback correttivo'));
    apri({
      blocchi: [
        { tipo: 'etichetta', t: 'Linea di base' },
        { tipo: 'titolo', t: `Comportamenti sicuri: ${pct(b.S, b.R)}` },
        { tipo: 'testo', t: `Dalle tue tacche: ${b.S} sicure, ${b.R} a rischio, ${b.NA} N/A. Ora il preposto interviene, come chiede l'art. 19.`, dim: 0.92 },
        { tipo: 'testo', t: 'A chi è salito senza agganciarsi dici:', peso: 700 },
        { tipo: 'bottoni', voci: opz.map((f, i) => ({ id: String(i), t: '«' + f['Testo'] + '»', sinistra: true })), dim: 0.88 }
      ],
      azione: (id) => esitoFeedback(opz[+id], 'fbCorr', feedbackPositivo)
    });
  }
  function feedbackPositivo() {
    const opz = CVR.mescola(D().frasi('Feedback positivo'));
    apri({
      blocchi: [
        { tipo: 'etichetta', t: 'Feedback' },
        { tipo: 'titolo', t: 'E a chi si è agganciato?' },
        { tipo: 'testo', t: 'Anche il gesto sicuro ha bisogno di una conseguenza.', dim: 0.92 },
        { tipo: 'bottoni', voci: opz.map((f, i) => ({ id: String(i), t: '«' + f['Testo'] + '»', sinistra: true })), dim: 0.88 }
      ],
      azione: (id) => esitoFeedback(opz[+id], 'fbPos', preDopo)
    });
  }
  function esitoFeedback(frase, chiave, poi) {
    const ok = String(frase['Efficace']).trim().toUpperCase() === 'SÌ' || String(frase['Efficace']).trim().toUpperCase() === 'SI';
    G[chiave] = ok; G[chiave + 'Testo'] = frase['Testo'];
    if (ok) CVR.Suoni.ok(); else CVR.Suoni.no();
    apri({
      blocchi: [
        { tipo: 'esito', ok, t: ok ? 'Feedback efficace.' : 'Questo feedback non cambia il gesto.' },
        { tipo: 'riga', t: frase['Testo'], codice: 'La frase che hai scelto', bordo: ok ? CVR.COL.verde : CVR.COL.rosso, sfondo: ok ? '#e6f4ea' : '#fce8e6' },
        { tipo: 'testo', t: frase['Perché'] || '' },
        { tipo: 'bottoni', voci: [{ id: 'ok', t: 'Avanti', stile: 'primario' }] }
      ],
      azione: () => poi()
    });
  }
  function preDopo() {
    apri({
      blocchi: [
        { tipo: 'etichetta', t: 'Tempo 2 · Dopo il feedback' },
        { tipo: 'titolo', t: 'Il giorno dopo, alla stessa ora' },
        { tipo: 'testo', t: 'Osserva altri quattro passaggi con la stessa riga. Vediamo se il tuo feedback ha cambiato il gesto.' },
        { tipo: 'bottoni', voci: [{ id: 'via', t: 'Inizia la seconda osservazione', stile: 'primario' }] }
      ],
      azione: () => { chiudi(); setTimeout(() => iniziaOsservazione('dopo'), 900); }
    });
  }
  function fineDopo() { G.fase = 'riepilogo'; G.dopo = conteggio(); aggiornaCartellina(); riepilogo(); }

  /* ---------- riepilogo come la sezione 7 ---------- */
  function riepilogo() {
    const b = G.base, d = G.dopo;
    G.esito = G.esito || null; G.note = G.note || new Set();
    const note = D().frasi('Note e azioni correttive').map((f) => f['Testo']);
    const pagina = () => apri({
      blocchi: [
        { tipo: 'etichetta', t: '7 · Controllo e verifica in cantiere' },
        { tipo: 'riga', t: D().testo(RIGA_OSS), codice: 'Scheda OP-024 · riga 4.4', dim: 0.85 },
        { tipo: 'dati', dim: 0.86, coppie: [
          [`Linea di base: ${b.S} sicure, ${b.R} a rischio, ${b.NA} N/A`, pct(b.S, b.R)],
          [`Dopo il feedback: ${d.S} sicure, ${d.R} a rischio, ${d.NA} N/A`, pct(d.S, d.R), CVR.COL.verde]] },
        { tipo: 'testo', t: 'Esito', peso: 800, colore: CVR.COL.blu, dim: 0.9, dopo: 0.25 },
        { tipo: 'bottoni', colonne: 2, dim: 0.82, alto: 0.95, voci: [
          { id: 'conforme', t: 'Lavorazione conforme', sel: G.esito === 'Lavorazione conforme' },
          { id: 'sospesa', t: 'Sospesa / azione correttiva', sel: G.esito === 'Sospesa / azione correttiva' }] },
        { tipo: 'testo', t: 'Note e azioni correttive (fino a due)', peso: 800, colore: CVR.COL.blu, dim: 0.9, dopo: 0.25 },
        { tipo: 'bottoni', colonne: 2, dim: 0.74, alto: 0.8, voci: note.map((t, i) => ({ id: 'n' + i, t, sel: G.note.has(t) })) },
        { tipo: 'bottoni', voci: [{ id: 'avanti', t: 'Avanti', stile: 'primario', disattivo: !G.esito }], dim: 0.9 }
      ],
      azione: (id) => {
        if (id === 'conforme' || id === 'sospesa') {
          G.esito = id === 'conforme' ? 'Lavorazione conforme' : 'Sospesa / azione correttiva';
          return pagina();
        }
        if (id[0] === 'n') {
          const t = note[+id.slice(1)];
          if (G.note.has(t)) G.note.delete(t); else if (G.note.size < 2) G.note.add(t);
          return pagina();
        }
        if (id === 'avanti') paginaPreposto();
      }
    });
    pagina();
  }
  function paginaPreposto() {
    const b = G.base, d = G.dopo;
    const classiOk = G.trovate.filter((id) => G.esiti[id] && G.esiti[id].classeOk).length;
    const righeOk = G.trovate.filter((id) => G.esiti[id] && G.esiti[id].rigaOk).length;
    const righeTot = G.trovate.filter((id) => G.esiti[id] && G.esiti[id].rigaOk !== null).length;
    const blocchi = [
      { tipo: 'etichetta', t: 'Il tuo occhio da preposto' },
      { tipo: 'dati', dim: 0.84, coppie: [
        ['Anomalie trovate', `${G.trovate.length} su ${G.attive.length}`],
        ['Gesto o cantiere: risposte giuste', `${classiOk} su ${G.trovate.length}`],
        ['Riga o prescrizione giusta', righeTot ? `${righeOk} su ${righeTot}` : '–'],
        ['Elementi in regola segnalati per errore', String(G.falsi.length), G.falsi.length ? CVR.COL.arancio : CVR.COL.verde],
        ['Passaggi segnati giusti', `${b.giusti + d.giusti} su ${b.totali + d.totali}`],
        ['Feedback efficaci', `${(G.fbCorr ? 1 : 0) + (G.fbPos ? 1 : 0)} su 2`]] }
    ];
    const msg = [];
    if (G.esito === 'Lavorazione conforme' && d.reale.R > 0) msg.push({ ok: false, t: 'Nella seconda osservazione c\'erano ancora gesti a rischio: l\'esito conforme chiede che nessuno persista.' });
    if (G.esito === 'Sospesa / azione correttiva' && d.reale.R === 0) msg.push({ ok: null, t: 'Nella seconda osservazione tutti si sono agganciati: il lavoro poteva continuare.' });
    if (b.vicini >= 2) msg.push({ ok: false, t: `Effetto Hawthorne: in ${b.vicini} passaggi la squadra ti vedeva da vicino.` });
    if (G.attive.includes('A2') && !G.trovate.includes('A2')) msg.push({ ok: false, t: 'Il lucernario è rimasto scoperto mentre la squadra lavorava in copertura.' });
    if (b.giusti < b.totali) msg.push({ ok: null, t: 'Qualche passaggio è sfuggito o è stato segnato in modo diverso da come è andato: osservare bene è il primo gesto del preposto.' });
    msg.slice(0, 3).forEach((m) => blocchi.push({ tipo: 'esito', ok: m.ok, t: m.t }));
    blocchi.push({ tipo: 'bottoni', voci: [{ id: 'salva', t: 'Salva i risultati e chiudi', stile: 'primario' }], dim: 0.9 });
    apri({ blocchi, azione: () => { salvaRisultati(); epilogo(); } });
  }

  /* ---------- risultati: foglio Google oppure memoria del visore ---------- */
  function risultati() {
    const b = G.base, d = G.dopo, imp = CVR.impostazioni;
    const classiOk = G.trovate.filter((id) => G.esiti[id] && G.esiti[id].classeOk).length;
    const righeOk = G.trovate.filter((id) => G.esiti[id] && G.esiti[id].rigaOk).length;
    const pB = percentuale(b.S, b.R), pD = percentuale(d.S, d.R);
    return {
      'Sessione': imp.sessione, 'Squadra': imp.squadra, 'Livello': imp.livello,
      'Modalità': { subito: 'Spiegazione subito', conferma: 'Solo conferma', primadopo: 'Prima e dopo' }[imp.modalita] || imp.modalita,
      'Mano': imp.mano, 'Posizione': CVR.Mov.desktop ? 'computer' : imp.posizione,
      'Anomalie trovate': G.trovate.length, 'Anomalie totali': G.attive.length,
      'Classificazioni giuste': classiOk, 'Righe giuste': righeOk, 'Falsi allarmi': G.falsi.length,
      'Suggerimenti usati': G.suggerimenti,
      'Durata giro (min)': G.fineGiroT ? Math.round((G.fineGiroT - G.inizioGiro) / 6000) / 10 : '',
      'Base sicure': b.S, 'Base a rischio': b.R, 'Base N/A': b.NA, 'Base %': pB === null ? '' : pB,
      'Dopo sicure': d.S, 'Dopo a rischio': d.R, 'Dopo N/A': d.NA, 'Dopo %': pD === null ? '' : pD,
      'Passaggi segnati giusti': b.giusti + d.giusti, 'Passaggi totali': b.totali + d.totali,
      'Passaggi osservati da vicino': b.vicini + d.vicini,
      'Feedback correttivo efficace': G.fbCorr ? 'SÌ' : 'NO', 'Feedback positivo efficace': G.fbPos ? 'SÌ' : 'NO',
      'Esito': G.esito || '', 'Note': Array.from(G.note || []).join('; '), 'Versione gioco': CVR.VERSIONE,
      '_quando': new Date().toISOString()
    };
  }
  async function salvaRisultati() {
    const r = risultati();
    G.ultimo = r;
    const storico = CVR.leggiLocale('cvr_storico', []); storico.push(r); CVR.scriviLocale('cvr_storico', storico.slice(-200));
    const url = (CVR.impostazioni.scriptUrl || '').trim();
    const ok = url ? await CVR.inviaRisultato(r) : false;
    if (!ok) { const att = CVR.leggiLocale('cvr_attesa', []); att.push(r); CVR.scriviLocale('cvr_attesa', att); }
    G.salvato = ok ? 'Risultati inviati al foglio.' : (url ? 'Rete non raggiungibile: i risultati restano sul visore e si inviano dal cruscotto.' : 'Risultati salvati sul visore: collega il foglio dal cruscotto per inviarli.');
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
    G.fase = 'epilogo'; aggiornaCartellina();
    const ep = D().frasi('Epilogo').map((f) => f['Testo']);
    const dom = CVR.mescola(D().frasi('Domande per l\'aula')).slice(0, 2).map((f) => f['Testo']);
    const blocchi = [{ tipo: 'etichetta', t: 'Epilogo' }, { tipo: 'titolo', t: 'Il gesto diventa abitudine' }];
    ep.forEach((t) => blocchi.push({ tipo: 'testo', t, dim: 0.95, dopo: 0.25 }));
    blocchi.push({ tipo: 'testo', t: 'Per la discussione in aula', peso: 800, colore: CVR.COL.arancio, dim: 0.85, dopo: 0.2 });
    dom.forEach((t) => blocchi.push({ tipo: 'testo', t: '· ' + t, dim: 0.88, dopo: 0.15 }));
    if (G.salvato) blocchi.push({ tipo: 'esito', ok: /inviati/.test(G.salvato) ? true : null, t: G.salvato });
    blocchi.push({ tipo: 'bottoni', colonne: 2, voci: [{ id: 'nuova', t: 'Nuova partita' }, { id: 'esci', t: CVR.Mov.desktop ? 'Torna al cruscotto' : 'Esci dal visore', stile: 'primario' }], dim: 0.9 });
    apri({
      blocchi,
      azione: (id) => {
        chiudi();
        if (id === 'nuova') { G.esito = null; G.note = new Set(); G.fbCorr = G.fbPos = null; G.avvia(); }
        else CVR.esci();
      }
    });
  }

  /* ---------- ciclo per fotogramma ---------- */
  G.tick = function (ora) {
    tickOsservazione(ora);
    // sottogola: mano sotto il mento e grilletto
    // aggancio con la mano vicino all'ancoraggio
    if (CVR.accessoAperto && !CVR.giocatoreAgganciato && CVR.Mov.livello === 'L4' && !CVR.Mov.desktop) {
      CVR.manoDominante.object3D.getWorldPosition(v1);
      if (v1.distanceTo(CVR.S.ancora) < 0.35) G.agganciaGiocatore();
    }
    if (G.fase === 'giro' && G.C && !G._suggVisto && G.suggerimentoPronto()) { G._suggVisto = true; aggiornaCartellina(); }
    if (G.fase === 'giro' && !G.suggerimentoPronto()) G._suggVisto = false;
  };
  G.grilletto = function () {
    if (G.fase !== 'dpi' || !G.attesaSottogola) return;
    const mano = new THREE.Vector3(), testa = new THREE.Vector3();
    CVR.manoDominante.object3D.getWorldPosition(mano); CVR.camera.object3D.getWorldPosition(testa);
    if (mano.distanceTo(testa) < 0.32 && mano.y < testa.y) allacciaSottogola();
  };
})();
