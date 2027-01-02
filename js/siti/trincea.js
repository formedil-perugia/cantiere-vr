/* Cantiere VR · Trincea: posa di una fognatura, scavo profondo 2,5 m con blindaggio a pannelli */
(function () {
  'use strict';
  const CVR = window.CVR, THREE = window.THREE, U = CVR.SitoComune, T_ = (x) => x;
  const P3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const FONDO = -2.5, Z0 = 2.65, Z1 = 4.35, BLU = '#5a87ae', GI = '#eeab28', ZN = '#b0b5b8', SC = -1.6;
  /* modulo di blindaggio: due pannelli con montanti e puntoni regolabili (uguale a quelli fissi) */
  const modulo = (x0) => (g, h) => {   // i puntoni stanno in alto: sotto si cammina e passano i tubi
    [[2.70, 1], [4.30, -1]].forEach(([z, s]) => {
      U.sc(g, h, BLU, 2.92, 2.84, 0.07, x0 + 1.5, -1.05, z + s * 0.05); [0.12, 1.5, 2.88].forEach((x) => U.sc(g, h, BLU, 0.14, 2.84, 0.07, x0 + x, -1.05, z + s * 0.11));
      [0.32, -2.42].forEach((y) => U.sc(g, h, BLU, 2.92, 0.09, 0.06, x0 + 1.5, y, z + s * 0.10));
    });
    [0.12, 2.88].forEach((x) => [0.1, -0.5].forEach((y) => { U.tb(g, h, GI, [x0 + x, y, 2.86], [x0 + x, y, 4.14], 0.045, 12); U.tb(g, h, ZN, [x0 + x, y, 3.35], [x0 + x, y, 3.65], 0.062, 12); }));
  };
  const zolle = (x0) => (g, h) => {   // tratto nudo: un po' di terra franata sul fondo
    for (let k = 0; k < 9; k++) U.geo(g, h, k % 2 ? '#6d4f38' : '#7d5c42', new THREE.IcosahedronGeometry(0.13 + (k % 3) * 0.07, 0).translate(x0 + 0.4 + k * 0.27, FONDO + 0.1, (k % 2 ? 2.95 : 4.05) + (k % 3) * 0.06));
  };
  const barriera = (xa, xb, z) => (g, h) => {
    [xa + 0.05, xb - 0.05].forEach((x) => { U.tb(g, h, ZN, [x, 0, z], [x, 1.08, z], 0.022); U.sc(g, h, '#4d5358', 0.12, 0.05, 0.6, x, 0.03, z); });
    [0.55, 1.02].forEach((y) => { const n = Math.max(2, Math.round((xb - xa) / 0.36)); for (let k = 0; k < n; k++) U.sc(g, h, k % 2 ? '#ffffff' : '#d32f2f', (xb - xa) / n, 0.12, 0.025, xa + (xb - xa) * (k + 0.5) / n, y, z); });
  };
  const scala = (alto) => (g, h) => {
    const y0 = FONDO, z0 = 3.42, z1 = 3.42 + (alto - FONDO) * 0.24, n = Math.floor((alto - FONDO) / 0.28);
    [-0.21, 0.21].forEach((d) => U.tb(g, h, '#d6d9dc', [SC + d, y0, z0], [SC + d, alto, z1], 0.026, 8));
    for (let k = 1; k <= n; k++) { const t = k * 0.28 / (alto - FONDO); if (t < 0.985) U.tb(g, h, '#c4c9cd', [SC - 0.21, y0 + (alto - y0) * t, z0 + (z1 - z0) * t], [SC + 0.21, y0 + (alto - y0) * t, z0 + (z1 - z0) * t], 0.016, 6); }
    if (alto > 0.5) [-0.21, 0.21].forEach((d) => U.geo(g, h, '#e8711a', new THREE.TorusGeometry(0.045, 0.012, 5, 10).rotateX(Math.PI / 2).translate(SC + d, 0.34, 4.12)));
  };
  const passerella = (g, h) => { for (let k = 0; k < 3; k++) U.legno(g, h, 0.3, 0.05, 3.6, -7.8 + k * 0.31, 0.44, 3.5); [1.75, 5.25].forEach((z) => U.legno(g, h, 0.92, 0.38, 0.12, -7.49, 0.2, z)); };
  const parapettiPass = (g, h) => [-7.97, -7.01].forEach((x) => { [1.8, 3.5, 5.2].forEach((z) => U.tb(g, h, ZN, [x, 0.4, z], [x, 1.5, z], 0.022)); [0.95, 1.45].forEach((y) => U.tb(g, h, ZN, [x, y, 1.7], [x, y, 5.3], 0.022)); U.legno(g, h, 0.03, 0.16, 3.6, x, 0.54, 3.5); });
  const niente = () => {};

  CVR.Siti.trincea = {
    fisse: { Base: ['A31', 'A32', 'A36', 'A37', 'A34'], Intermedio: ['A31', 'A35', 'A36', 'A38', 'A32', 'A37'], Avanzato: ['A31', 'A33', 'A35', 'A36', 'A38', 'A34'] },
    scena(h, S) {
      // nel modello i puntoni dei blindaggi fissi stanno a 75 cm dal fondo: si alzano come gli altri, così nello scavo si passa sotto
      (h.macchine || []).forEach((m) => { const q = m.geometry; if (q.userData.alzati) return; q.userData.alzati = true; const v = q.attributes.position, a = v.array; for (let i = 0; i < v.count; i++) { const x = Math.abs(a[i * 3]), y = a[i * 3 + 1], z = a[i * 3 + 2]; if (z < 2.84 || z > 4.16 || ![0.12, 2.88, 6.12, 8.88].some((c) => Math.abs(x - c) < 0.08)) continue; if (Math.abs(y + 1.75) < 0.085) a[i * 3 + 1] += 1.25; else if (Math.abs(y + 0.35) < 0.085) a[i * 3 + 1] += 0.45; } v.needsUpdate = true; });
      S.livelli = { terra: 0, scavo: FONDO }; S.ancora = P3(SC, 1.25, 4.85); S.lineaVita = S.lineaAccesso = { a: S.ancora.clone(), b: P3(0, 1.25, 4.85) };
      U.sole(h, 2, 0, 5, 17, 12);
      U.terreno(h, [['erba', -220, -9, -220, 220, -0.012], ['erba', 9, 220, -220, 220, -0.012], ['erba', -9, 9, -220, Z0, -0.012], ['erba', -9, 9, Z1, 220, -0.012],
        ['ghiaia', -12, -9, -8, 12.6, 0], ['ghiaia', 9, 18, -8, 12.6, 0], ['ghiaia', -9, 9, 5.0, 12.6, 0], ['ghiaia', -9, 9, -8, 1.6, 0], ['terra', -9, 9, 1.6, Z0, 0.001], ['terra', -9, 9, Z1, 5.0, 0.001], ['terra', -9, 9, Z0, Z1, FONDO]]);
      h.lotto('scavo', h.lambert({ map: h.TX.terra }), 2.2, 2.2);
      h.aggiungi('scavo', h.scatola(18, 2.5, 0.1, 0, -1.25, Z0 - 0.05), '#d8cdc4'); h.aggiungi('scavo', h.scatola(18, 2.5, 0.1, 0, -1.25, Z1 + 0.05), '#d8cdc4'); [-9.05, 9.05].forEach((x) => h.aggiungi('scavo', h.scatola(0.1, 2.5, Z1 - Z0, x, -1.25, 3.5), '#d8cdc4'));
      U.citta(h, S, 'Nuova fognatura', ['Lavorazione: posa tubi in trincea', 'Orario: 7:30 - 12:30 · 13:30 - 16:30'], [[-11, 12.6, -1.4, 12.6], [1.4, 12.6, 17.5, 12.6], [17.5, 12.6, 17.5, -8], [17.5, -8, -11, -8], [-11, -8, -11, 12.6]]);
      U.postazione(h, true);
      h.aggiungi('lamiera', h.scatola(2.4, 2.5, 6.0, -9.1, 1.25, 9.4), '#ffffff'); h.ostacolo(2.4, 2.5, 6.0, -9.1, 1.25, 9.4); h.ostacolo(4.6, 4, 3.0, 11.9, 2, 3.5); h.ostacolo(3.2, 1.2, 2.1, 8.4, 0.6, 8.6); h.ostacolo(13, 1.2, 3.2, -2, 0.6, -2.8);
      // barriere fisse sul ciglio, davanti e dietro
      const fisse = new THREE.Group(); [[-9, -8.1], [-6.9, -4.7], [-0.7, 1.2], [1.2, 3.1], [5, 7], [7, 9]].forEach(([a, b]) => barriera(a, b, 5.5)(fisse, h)); [[-9, -8.1], [-6.9, -4], [-4, -1], [-1, 2], [2, 5], [5, 9]].forEach(([a, b]) => barriera(a, b, 1.4)(fisse, h)); passerella(fisse, h);
      // tubo sospeso al braccio dell'escavatore
      const YT = 0.02, XT = 7.65;
      U.geo(fisse, h, '#c0653a', new THREE.CylinderGeometry(0.2, 0.2, 2.6, 22, 1, true).rotateZ(Math.PI / 2).translate(XT, YT, 3.5)); U.geo(fisse, h, '#8d4526', new THREE.CylinderGeometry(0.175, 0.175, 2.58, 18).rotateZ(Math.PI / 2).translate(XT, YT, 3.5)); U.geo(fisse, h, '#c0653a', new THREE.CylinderGeometry(0.235, 0.235, 0.26, 22, 1, true).rotateZ(Math.PI / 2).translate(XT - 1.3, YT, 3.5));
      [XT - 0.7, XT + 0.7].forEach((x) => { [3.7, 3.3].forEach((z) => U.tb(fisse, h, '#2f6fb0', [x, YT, z], [XT, 0.92, 3.5], 0.016, 5)); U.geo(fisse, h, '#2f6fb0', new THREE.TorusGeometry(0.21, 0.018, 5, 18).rotateY(Math.PI / 2).translate(x, YT, 3.5)); }); U.geo(fisse, h, '#c3c8cd', new THREE.TorusGeometry(0.05, 0.012, 6, 14).translate(XT, 0.95, 3.5));
      h.root.add(fisse); CVR.fondi(fisse);
      [[-5.8, 2.2], [0.25, 1.9], [2.15, 1.9], [6, 2], [8, 2]].forEach(([x, w]) => h.zona('R34', w, 1.1, 0.25, x, 0.55, 5.5));
      [-9, -3, 0, 6].forEach((x0) => h.zona('R31', 2.9, 2.3, 0.2, x0 + 1.5, -1.3, 2.85)); h.zona('R39', 5.8, 0.4, 0.2, 0, 0.18, 4.26);
      h.navPiano('terra', -7.7, 9.2, 5.75, 16.5, 0, 0); h.navPiano('terra', -10.8, -7.7, 12.8, 16.5, 0, 0); h.navPiano('terra', 9.2, 17, 6.0, 16.5, 0, 0); h.navPiano('terra', -2.4, -0.8, 4.45, 5.75, 0, 0);
      h.navPiano('scavo', -2.75, 2.75, 2.98, 4.02, FONDO, FONDO); h.ostacolo(18, 0.05, 1.7, 0, FONDO - 0.03, 3.5); h.ostacolo(18, 2.8, 0.2, 0, -1.2, 2.7); h.ostacolo(16.4, 2.8, 0.2, 0.8, -1.2, 4.32);
      h.ostacolo(400, 0.02, 200, 0, -0.02, 104.4); h.ostacolo(400, 0.02, 200, 0, -0.02, -97.4);
      S.punti = { partenza: P3(0, 0, 15.6), guarda: P3(0, 0.6, 3.5), dpi: P3(-2.3, 0, 11.9), rosa: P3(-2.35, 0, 10.2), accesso: P3(SC, 0, 5.9), puntoA: P3(0.4, 0, 12.3), puntoB: P3(-3.4, 0, 6.6), secchio: P3(-0.95, 0.13, 5.85) };
      S.oss = {
        inizio: P3(-6.0, 0, 7.8), direzione: Math.PI / 2, decisione: P3(SC, 0, 6.3), verso: Math.PI, vel: 1.3, operaio: { abito: 'gilet' },
        passi(ev, op, passi, secchio) {
          const vai = (x, y, z, vel, altro) => passi.push(Object.assign({ tipo: 'vai', a: P3(x, y, z), vel: vel || 1 }, altro || {}));
          if (ev.reale === 'NA') { passi.push({ tipo: 'posa', posa: 'appoggia', dur: 1.2, verso: Math.PI, meta: (o) => { o.secchio.visible = false; secchio(); } }); vai(-6.0, 0, 8.0, 1.3); return; }
          if (ev.reale === 'S') { vai(SC, 0, 4.75); passi.push({ tipo: 'posa', posa: 'passo', dur: 0.7, verso: 0 }); vai(SC, 0, 3.86, 0.8, { posa: 'arrampica', verso: 0 }); vai(SC, FONDO, 3.12, 0.75, { posa: 'arrampica', verso: 0 }); } else {
            vai(-1.0, 0, 5.05); vai(0.5, 0, 4.72, 1.2); passi.push({ tipo: 'posa', posa: 'passo', dur: 0.6, verso: 0 }); vai(0.5, 0.36, 4.25, 0.8, { posa: 'appoggia', verso: 0 }); vai(0.5, FONDO, 3.75, 1.5, { posa: 'arrampica', verso: 0 });
          }
          vai(2.3, FONDO, 3.5); passi.push({ tipo: 'posa', posa: 'ginocchio', dur: 2.0, verso: Math.PI / 2 }); vai(8.5, FONDO, 3.5, 1.4);
        }
      };
    },
    segnali(add, M, S) {
      M.segnaleAggancio = add('terra', 'Controlla le pareti dello scavo', P3(SC + 0.1, 1.75, 5.0), () => CVR.Gioco.agganciaGiocatore(), '#E8711A');
      M.segnaleSali = add('terra', '▼ Scendi con la scala', P3(SC + 0.1, 1.32, 5.0), () => {
        if (!CVR.giocatoreAgganciato) { CVR.Suoni.no(); CVR.avviso(CVR.t(T_('Prima di scendere: controlla le pareti dello scavo.')), false, 2600); return; }
        M.vai('scavo', P3(-1.0, FONDO, 3.4), P3(2, FONDO + 1.3, 3.5));
      });
      add('scavo', '▲ Risali con la scala', P3(SC, FONDO + 1.75, 3.75), () => M.vai('terra', P3(SC, 0, 6.0), P3(0, 0.6, 3.5)));
    },
    anomalie: [
      { id: 'A31', regola: 'R31', livello: 'Base', tipo: 'Cantiere', nome: T_('Scavo senza armatura'), varianti: [3, -6].map((x0) => ({ si: modulo(x0), no: zolle(x0), zona: [2.9, 2.6, 1.5, x0 + 1.5, -1.15, 3.5], centro: [x0 + 1.5, 0.2, 3.5], sugg: T_('Segui tutto lo scavo: le pareti sono armate dappertutto?') })) },
      { id: 'A32', regola: 'R32', livello: 'Base', tipo: 'Cantiere', nome: T_('Materiale sul ciglio'), varianti: [
        { si: niente, no: (g, h) => { for (let k = 0; k < 14; k++) U.geo(g, h, k % 2 ? '#7a5a40' : '#86654a', new THREE.IcosahedronGeometry(0.17 + (k % 4) * 0.06, 0).rotateY(k).scale(1.2, 0.8, 0.9).translate(0.3 + k * 0.17, 0.08 + (k % 3) * 0.13, 4.58 + (k % 2) * 0.22)); }, zona: [2.7, 0.8, 0.8, 1.4, 0.35, 4.82], centro: [1.4, 0.6, 4.8], sugg: T_('Guarda il ciglio dello scavo: c\'è qualcosa troppo vicino al bordo?') },
        { si: niente, no: (g, h) => { [0, 0.42].forEach((d) => { U.geo(g, h, '#c0653a', new THREE.CylinderGeometry(0.2, 0.2, 2.8, 20, 1, true).rotateZ(Math.PI / 2).translate(-3.2, 0.2, 2.35 - d)); U.geo(g, h, '#8d4526', new THREE.CylinderGeometry(0.18, 0.18, 2.78, 16).rotateZ(Math.PI / 2).translate(-3.2, 0.2, 2.35 - d)); }); U.geo(g, h, '#c0653a', new THREE.CylinderGeometry(0.2, 0.2, 2.8, 20).rotateZ(Math.PI / 2).translate(-3.2, 0.55, 2.14)); }, zona: [3, 0.8, 0.9, -3.2, 0.4, 2.15], centro: [-3.2, 0.6, 2.2], sugg: T_('Guarda il ciglio dello scavo: c\'è qualcosa troppo vicino al bordo?') }] },
      { id: 'A33', regola: 'R33', livello: 'Avanzato', tipo: 'Cantiere', nome: T_('Scala troppo corta'), varianti: [{ si: scala(1.05), no: scala(0.05), zona: [0.6, 1.4, 0.5, SC, 0.1, 4.15], centro: [SC, 0.7, 4.2], sugg: T_('Guarda la scala dello scavo: dove ti tieni quando arrivi in cima?') }] },
      { id: 'A34', regola: 'R34', livello: 'Base', tipo: 'Cantiere', mani: 'porta', nome: T_('Ciglio senza barriera'), varianti: [[-4.7, -2.5], [3.1, 5]].map(([a, b]) => ({ si: barriera(a, b, 5.5), no: niente, zona: [b - a, 1.1, 0.3, (a + b) / 2, 0.55, 5.5], centro: [(a + b) / 2, 0.6, 5.5], scalaMano: 0.45, sugg: T_('Fai il giro dello scavo: le barriere sul ciglio sono complete?') })) },
      { id: 'A35', regola: 'R35', livello: 'Intermedio', tipo: 'Cantiere', mani: 'porta', nome: T_('Passerella senza parapetti'), varianti: [{ si: parapettiPass, no: niente, zona: [1.1, 1.2, 3.6, -7.49, 0.95, 3.5], centro: [-7.49, 0.95, 4.6], presa: [-7.49, 0.95, 3.5], scalaMano: 0.3, sugg: T_('Guarda la passerella sopra lo scavo.') }] },
      { id: 'A36', regola: 'R36', livello: 'Base', tipo: 'Gesto', chi: 'mihai', nome: T_('Nello scavo sotto il tubo sospeso'), si: { posa: 'fermo' }, no: { posa: 'aggancia' }, varianti: [{ tappe: [[SC, FONDO, 3.4, null, null, 2.2], [SC, 0, 4.75, 'arrampica', 0, 0.9]], si: { x: 5.6, y: 0, z: 6.4, r: 2.7 }, no: { x: 6.9, y: FONDO, z: 3.5, r: 1.2 }, sugg: T_('Guarda sotto il tubo sospeso all\'escavatore.') }],
        correggi: (op, p, P) => [{ tipo: 'vai', a: P(p.x, p.y, p.z), vel: 3 }, { tipo: 'posa', posa: 'fermo', dur: 0.4, verso: p.r }] },
      { id: 'A37', regola: 'R37', livello: 'Base', tipo: 'Gesto', chi: 'luca', nome: T_('Elmetto in mano nello scavo'), si: { posa: 'fermo' }, no: { posa: 'fermo', elmetto: 'mano' }, varianti: [{ no: { x: 1.6, y: FONDO, z: 3.4, r: -0.9 }, sugg: T_('Guarda le teste di chi lavora nello scavo.') }, { no: { x: -0.6, y: FONDO, z: 3.2, r: 0.5 }, sugg: T_('Guarda le teste di chi lavora nello scavo.') }],
        correggi: () => [{ tipo: 'posa', posa: 'sottogola', dur: 1.8, meta: (o) => { o.impostaElmetto(true); o.impostaSottogola(true); } }, { tipo: 'posa', posa: 'fermo', dur: 0.1 }] },
      { id: 'A38', regola: 'R38', livello: 'Intermedio', tipo: 'Gesto', chi: 'ardit', nome: T_('Senza alta visibilità vicino ai mezzi'), si: { posa: 'fermo' }, no: { posa: 'fermo', abito: null }, varianti: [{ no: { x: 11.2, y: 0, z: 7.4, r: -2.2 }, sugg: T_('Guarda chi sta vicino all\'escavatore: si vede bene?') }],
        correggi: () => [{ tipo: 'posa', posa: 'sottogola', dur: 1.4, meta: (o) => o.impostaAbito('gilet') }, { tipo: 'posa', posa: 'fermo', dur: 0.1 }] }
    ]
  };
})();
