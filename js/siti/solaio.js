/* Cantiere VR · Carpenteria: solaio in cemento armato al secondo piano
   Pilastri e primo solaio già gettati; al secondo piano casserato su puntelli, pignatte in posa, bordo da chiudere. */
(function () {
  'use strict';
  const CVR = window.CVR, THREE = window.THREE, U = CVR.SitoComune, T_ = (x) => x;
  const P3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const Y1 = 3.2, Y2 = 6.4, LV = { a: P3(2.2, 8.25, 3.05), b: P3(6.8, 8.25, 3.05) };
  const VANI = [[-3.6, -0.8], [-0.4, -3.2]], ZN = '#aab0b5', RO = '#b3201c';
  /* tratto di parapetto: correnti e fermapiede tra due montanti */
  const parapetto = (xa, za, xb, zb, y) => (g, h) => {
    [0.5, 1.0].forEach((k) => U.tb(g, h, ZN, [xa, y + k, za], [xb, y + k, zb], 0.022));
    const lx = Math.abs(xb - xa), lz = Math.abs(zb - za); U.legno(g, h, lx || 0.03, 0.18, lz || 0.03, (xa + xb) / 2, y + 0.09, (za + zb) / 2);
  };
  const niente = () => {};
  const ferri = (cx, cz, tappi) => (g, h) => {
    [-0.12, 0.12].forEach((dx) => [-0.12, 0, 0.12].forEach((dz) => {
      U.tb(g, h, '#7a4a35', [cx + dx, Y2 - 0.05, cz + dz], [cx + dx, Y2 + 0.85, cz + dz], 0.010, 5);
      if (tappi) U.tb(g, h, '#e8501a', [cx + dx, Y2 + 0.81, cz + dz], [cx + dx, Y2 + 0.90, cz + dz], 0.027, 8), U.geo(g, h, '#e8501a', new THREE.SphereGeometry(0.028, 8, 5).translate(cx + dx, Y2 + 0.90, cz + dz));
    }));
  };
  const puntello = (x, z, y0, y1, g, h) => {
    const l = y1 - y0; U.sc(g, h, ZN, 0.14, 0.012, 0.14, x, y0 + 0.008, z); U.tb(g, h, RO, [x, y0, z], [x, y0 + l * 0.56, z], 0.030, 10); U.tb(g, h, ZN, [x, y0 + l * 0.5, z], [x, y1, z], 0.024, 10); U.tb(g, h, ZN, [x, y0 + l * 0.555, z], [x, y0 + l * 0.6, z], 0.044, 10); U.sc(g, h, ZN, 0.16, 0.02, 0.12, x, y1, z);
  };
  const T = Y2 - 0.44;
  const pSi = (x, z) => (g, h) => { U.legno(g, h, 0.5, 0.04, 0.24, x, Y1 + 0.02, z); puntello(x, z, Y1 + 0.04, T, g, h); };
  const pNo = (x, z) => (g, h) => {   // due puntelli corti uno sull'altro, con mattoni sotto
    [0, 1].forEach((k) => U.sc(g, h, '#a9583a', 0.25, 0.07, 0.12, x + 0.02 * k, Y1 + 0.035 + k * 0.07, z - 0.01 * k)); puntello(x, z, Y1 + 0.14, Y1 + 1.35, g, h);
    U.legno(g, h, 0.4, 0.05, 0.2, x + 0.03, Y1 + 1.385, z); puntello(x + 0.06, z + 0.02, Y1 + 1.42, T, g, h);
  };
  const vano = ([x, z]) => (g, h) => {
    for (let k = 0; k < 6; k++) U.legno(g, h, 1.5, 0.04, 0.24, x, Y2 + 0.03, z - 0.62 + k * 0.248);
    [-0.5, 0.5].forEach((d) => U.sc(g, h, '#e8b21a', 0.09, 0.03, 1.5, x + d, Y2 + 0.06, z));
  };
  const cuffia = (giu) => (g, h) => {   // sega girata di 180 gradi: la guida resta verso il muro
    const X = 5.2, Z = 9.0, y = giu ? 0.98 : 1.20, rx = giu ? 0 : -0.5;
    U.geo(g, h, '#e8711a', h.posa(new THREE.CylinderGeometry(0.17, 0.17, 0.07, 18, 1, false, 0, Math.PI), X, y - 0.06, Z, rx, 0, Math.PI / 2)); U.tb(g, h, '#5a6168', [X, 0.9, Z - 0.30], [X, 1.24, Z - 0.30], 0.014); U.tb(g, h, '#5a6168', [X, 1.24, Z - 0.30], [X, y, Z - 0.02], 0.012);
  };

  const cuffiaN = (giu) => (g, h) => { const K = CVR.Kit; (K.se ? K.se('muratore', K.posto(K.cuffiaSega(!giu), 5.2, 0, 9.0), cuffia(giu)) : cuffia(giu))(g, h); };   // con i modelli nuovi la cuffia è quella della sega vera
  CVR.Siti.solaio = {
    fisse: { Base: ['A21', 'A22', 'A25', 'A27', 'A23'], Intermedio: ['A21', 'A24', 'A25', 'A26', 'A23', 'A27'], Avanzato: ['A22', 'A24', 'A25', 'A26', 'A28', 'A23'] },
    scena(h, S) {
      S.livelli = { terra: 0, P1: Y1, P2: Y2, bordo: Y2 }; S.lineaVita = S.lineaAccesso = LV; S.ancora = P3(2.75, 8.0, 3.05);
      U.sole(h, 0, 5, 2, 17, 15);
      U.terreno(h, [['erba', -220, 220, -220, 220, -0.01], ['ghiaia', -12, 12, -9, 12.6, 0]]);
      U.citta(h, S, 'Palazzina in cemento armato', ['Lavorazione: solaio del secondo piano', 'Orario: 7:30 - 12:30 · 13:30 - 16:30']);
      U.postazione(h, true);
      h.lotto('cls', h.lambert({ map: h.TX.calcestruzzo }), 2, 2); h.lotto('casseri', h.lambert({ map: h.TX.calcestruzzo }), 2, 1);
      // piano terra e primo solaio gettati, pilastri; il secondo piano è un casserato con due vani
      h.aggiungi('cls', h.scatola(14.4, 0.12, 10.4, 0, 0.06, 0)); h.aggiungi('cls', h.scatola(14, 0.26, 10, 0, Y1 - 0.13, 0));
      [-6, -2, 2, 6].forEach((x) => [-4, 0, 4].forEach((z) => { h.aggiungi('cls', h.scatola(0.35, Y1 - 0.26, 0.35, x, (Y1 - 0.14) / 2, z)); h.aggiungi('cls', h.scatola(0.35, Y2 - Y1 - 0.1, 0.35, x, (Y1 + Y2) / 2, z)); h.ostacolo(0.35, 3, 0.35, x, 1.5, z); }));
      const ok = (x, z) => !VANI.some(([a, b]) => Math.abs(x - a) < 0.6 && Math.abs(z - b) < 0.6);
      // pannelli gialli uniti in strisce lunghe: si interrompono solo sui vani
      for (let k = 0; k < 53; k++) {
        const z = -5.3 + (k + 0.5) * 0.2; let da = null;
        for (let i = 0; i <= 73; i++) { const x = -7.3 + (i + 0.5) * 0.2, v = i < 73 && ok(x, z); if (v && da === null) da = i; if (!v && da !== null) { const a = -7.3 + da * 0.2, b = -7.3 + i * 0.2; h.aggiungi('casseri', h.scatola(b - a, 0.04, 0.2, (a + b) / 2, Y2 - 0.02, z), U.giusto(k % 5 === 0 ? '#c79a4e' : '#dcb671')); da = null; } }
      }
      VANI.forEach(([x, z]) => [[0, -0.62, 1.28, 0.04], [0, 0.62, 1.28, 0.04], [-0.62, 0, 0.04, 1.2], [0.62, 0, 0.04, 1.2]].forEach(([dx, dz, w, d]) => h.aggiungi('casseri', h.scatola(w, 0.26, d, x + dx, Y2 + 0.05, z + dz), U.giusto('#c79a4e'))));
      h.ostacolo(14.6, 0.3, 10.6, 0, Y2 - 0.16, 0); h.ostacolo(14, 0.26, 10, 0, Y1 - 0.13, 0);
      h.ostacolo(2.4, 2.5, 6.0, -8.9, 1.25, 8.6); h.aggiungi('lamiera', h.scatola(2.4, 2.5, 6.0, -8.9, 1.25, 8.6), '#ffffff'); h.ostacolo(2.2, 7.5, 4, -8.5, 3.75, 0.6); h.ostacolo(1.4, 1, 1, 5.2, 0.5, 9.0); h.ostacolo(2.2, 0.8, 2.8, 8.6, 0.4, 9.5);
      // parapetti fissi (i tratti delle anomalie li fa il motore)
      const px = 7.22, pz = 5.22, dx = 2 * px / 7, d1 = 2, seg = [];
      for (let i = 0; i < 7; i++) {
        const a = -px + i * dx, b = a + dx; if (i !== 1 && b < 1.4) seg.push([a, pz, b, pz, Y2]); seg.push([a, -pz, b, -pz, Y2]);
        const c = -7 + i * d1, d = c + d1; if (i !== 3) seg.push([c, 5, d, 5, Y1]); seg.push([c, -5, d, -5, Y1]);
      }
      const dz = 2 * pz / 5;
      for (let i = 0; i < 5; i++) { const a = -pz + i * dz; if (i !== 1) seg.push([px, a, px, a + dz, Y2]); if (i !== 2 && i !== 3) seg.push([-px, a, -px, a + dz, Y2]); const c = -5 + i * 2; seg.push([7, c, 7, c + 2, Y1]); if (i !== 2 && i !== 3) seg.push([-7, c, -7, c + 2, Y1]); }
      const lotto = new THREE.Group(); seg.forEach(([a, b, c, d, y]) => { parapetto(a, b, c, d, y)(lotto, h); }); h.root.add(lotto); CVR.fondi(lotto);
      seg.forEach(([a, b, c, d, y]) => h.zona('R21', Math.abs(c - a) || 0.22, 1.15, Math.abs(d - b) || 0.22, (a + c) / 2, y + 0.55, (b + d) / 2));
      // zona di montaggio del bordo: delimitata, ci si va solo agganciati
      U.nastro(h, [[2.0, 5.2], [2.0, 3.05]], Y2 + 1.0); U.nastro(h, [[3.4, 3.05], [6.8, 3.05]], Y2 + 1.0); [[2.0, 5.1], [2.0, 3.05], [3.4, 3.05]].forEach(([x, z]) => h.aggiungi('metallo', h.tubo([x, Y2, z], [x, Y2 + 1.05, z], 0.02, 6), '#d9a514'));
      h.zona('R30', 3.4, 1.0, 0.25, 5.1, Y2 + 0.75, 3.05);
      h.navPiano('terra', -7.2, 10.8, 5.6, 16.5, 0, 0); h.navPiano('terra', -10.8, -7.2, 11.8, 16.5, 0, 0);
      h.navPiano('P1', -6.8, 6.8, -4.8, 4.8, Y1, Y1);
      h.navPiano('P2', -7.0, 1.85, -5.0, 5.0, Y2, Y2); h.navPiano('P2', 1.85, 7.0, -0.45, 2.85, Y2, Y2); h.navPiano('P2', 3.95, 4.55, -4.9, -0.45, Y2 + 0.24, Y2 + 0.24);
      h.navPiano('bordo', 2.15, 6.95, 3.15, 5.0, Y2, Y2);
      S.punti = { partenza: P3(0, 0, 15.6), guarda: P3(0, 4.5, 0), dpi: P3(-2.3, 0, 11.9), rosa: P3(-2.35, 0, 10.2), accesso: P3(1.4, Y2, 2.5), puntoA: P3(2.6, 0, 16.3), puntoB: P3(-1.2, Y2, 1.7), secchio: P3(1.75, Y2 + 0.13, 2.75) };
      const verso = 1.05;
      S.oss = {
        inizio: P3(-6.6, Y2, 2.0), direzione: Math.PI / 2, decisione: P3(1.4, Y2, 2.5), verso, vel: 1.7, operaio: { imbracatura: true, cordino: 'doppio' },
        passi(ev, op, passi, secchio) {
          const vai = (x, z, vel) => passi.push({ tipo: 'vai', a: P3(x, Y2, z), vel: vel || 1 });
          if (ev.reale === 'NA') { passi.push({ tipo: 'posa', posa: 'appoggia', dur: 1.2, verso, meta: (o) => { o.secchio.visible = false; secchio(); } }); vai(-6.8, 1.0, 1.7); return; }
          if (ev.reale === 'S') { vai(2.35, 2.75); passi.push({ tipo: 'posa', posa: 'aggancia', dur: 1.4, verso: 0.9, meta: (o) => { o.aggancia(true); if (ev.vicino) CVR.Suoni.aggancio(); } }); } else { vai(2.35, 2.75); passi.push({ tipo: 'posa', posa: 'fermo', dur: 0.4, verso }); }
          vai(3.0, 4.4); passi.push({ tipo: 'posa', posa: 'ginocchio', dur: 2.6, verso: 0 }); vai(5.0, 4.4); passi.push({ tipo: 'posa', posa: 'ginocchio', dur: 1.8, verso: 0 }); vai(2.9, 3.3);
          passi.push({ tipo: 'chiama', fn: (o) => o.aggancia(false) }); vai(1.0, 0.9, 1.4); vai(-6.8, 0.9, 1.8);
        }
      };
    },
    segnali(add, M, S) {
      
      add('terra', '▲ Sali sul primo solaio', P3(-7.0, 1.75, 5.7), () => M.vai('P1', P3(-6.0, Y1, 2.0), P3(0, Y1 + 1, 1)));
      add("P1", '▲ Sali al secondo piano', P3(-6.75, Y1 + 1.75, 2.15), () => M.vai('P2', P3(-6.2, Y2, 1.9), P3(1, Y2 + 1, 2)));
      add('P1', '▼ Scendi', P3(-6.75, Y1 + 1.32, 2.15), () => M.vai('terra', P3(-6.4, 0, 6.6), P3(0, 1.5, 8)));
      add('P2', '▼ Scendi', P3(-6.75, Y2 + 1.32, 2.15), () => M.vai('P1', P3(-6.0, Y1, 2.0)));
      M.segnaleAggancio = add('P2', 'Aggancia il tuo cordino alla linea vita', P3(2.6, Y2 + 1.55, 2.85), () => CVR.Gioco.agganciaGiocatore(), '#E8711A');
      M.segnaleSali = add('P2', '▶ Vai al bordo', P3(2.75, Y2 + 1.12, 3.3), () => {
        if (!CVR.giocatoreAgganciato) { CVR.Suoni.no(); CVR.avviso(CVR.t(T_('Prima del bordo: aggancia il cordino alla linea vita.')), false, 2600); return; }
        M.vai('bordo', P3(3.2, Y2, 3.9), P3(5, Y2 + 0.8, 5));
      });
      add('bordo', '◀ Torna sul solaio', P3(2.5, Y2 + 1.5, 3.2), () => M.vai('P2', P3(1.4, Y2, 2.3)));
    },
    anomalie: [
      { id: 'A21', regola: 'R21', livello: 'Base', tipo: 'Cantiere', mani: 'porta', nome: T_('Bordo senza parapetto'), varianti: [
        { si: parapetto(-5.157, 5.22, -3.094, 5.22, Y2), no: niente, zona: [2.05, 1.15, 0.24, -4.126, Y2 + 0.55, 5.22], centro: [-4.126, Y2 + 0.55, 5.22], sugg: T_('Fai il giro del bordo del solaio: il parapetto c\'è dappertutto?') },
        { si: parapetto(7.22, -3.132, 7.22, -1.044, Y2), no: niente, zona: [0.24, 1.15, 2.08, 7.22, Y2 + 0.55, -2.088], centro: [7.22, Y2 + 0.55, -2.088], sugg: T_('Fai il giro del bordo del solaio: il parapetto c\'è dappertutto?') },
        { si: parapetto(-1, 5, 1, 5, Y1), no: niente, zona: [2, 1.15, 0.24, 0, Y1 + 0.55, 5], centro: [0, Y1 + 0.55, 5], sugg: T_('Fai il giro del bordo del primo solaio: il parapetto c\'è dappertutto?') }] },
      { id: 'A22', regola: 'R22', livello: 'Base', tipo: 'Cantiere', mani: 'porta', nome: T_('Ferri di ripresa scoperti'), varianti: [[-2, 0], [2, 0]].map(([x, z]) => ({ si: ferri(x, z, true), no: ferri(x, z, false), zona: [0.55, 1.0, 0.55, x, Y2 + 0.5, z], centro: [x, Y2 + 0.8, z], sugg: T_('Guarda i ferri che escono dai pilastri sul solaio.') })) },
      { id: 'A23', regola: 'R23', livello: 'Base', tipo: 'Cantiere', mani: 'porta', nome: T_('Vano aperto nel solaio'), varianti: VANI.map((v) => ({ si: vano(v), no: niente, zona: [1.5, 0.35, 1.5, v[0], Y2 + 0.05, v[1]], centro: [v[0], Y2 + 0.05, v[1]], scalaMano: 0.45, sugg: T_('Guarda dove metti i piedi sul solaio: ci sono vani aperti?') })) },
      { id: 'A24', regola: 'R24', livello: 'Intermedio', tipo: 'Cantiere', nome: T_('Puntelli uno sull\'altro'), varianti: [[-1.6, 2], [1.6, 0]].map(([x, z]) => ({ si: pSi(x, z), no: pNo(x, z), zona: [0.55, 2.5, 0.5, x, Y1 + 1.3, z], centro: [x, Y1 + 1.4, z], sugg: T_('Vai sul primo solaio e guarda i puntelli: ce n\'è uno diverso dagli altri?') })) },
      { id: 'A25', regola: 'R25', livello: 'Base', tipo: 'Gesto', chi: 'ardit', nome: T_('Cammina sulle pignatte'), si: { posa: 'rovescia' }, no: { posa: 'rovescia' },
        varianti: [{ si: { x: 4.25, y: Y2 + 0.24, z: -1.7, r: 0.4 }, no: { x: 5.75, y: Y2 + 0.2, z: -1.9, r: -0.5 }, sugg: T_('Guarda dove cammina chi posa le pignatte.') }],
        correggi: (op, p, P) => [{ tipo: 'vai', a: P(p.x, p.y, p.z), vel: 0.8 }, { tipo: 'posa', posa: 'rovescia', dur: 0.1, verso: p.r }] },
      { id: 'A26', regola: 'R26', livello: 'Intermedio', tipo: 'Gesto', chi: 'paolo', nome: T_('Taglia con la cuffia alzata'), si: { posa: 'regge' }, no: { posa: 'regge' }, zonaOperaio: [1.3, 1.9, 1.1],
        varianti: [{ no: { x: 5.2, y: 0, z: 9.72, r: Math.PI }, oggettoSi: cuffiaN(true), oggettoNo: cuffiaN(false), sugg: T_('Guarda la sega circolare: la lama è protetta durante il taglio?') }],
        correggi: () => [{ tipo: 'posa', posa: 'appoggia', dur: 1.2 }, { tipo: 'posa', posa: 'lavoro', dur: 0.1 }] },
      { id: 'A27', regola: 'R27', livello: 'Base', tipo: 'Gesto', chi: 'luca', nome: T_('Sottogola slacciato'), si: { posa: 'lavoro' }, no: { posa: 'lavoro', sottogola: false },
        varianti: [{ no: { x: -5.6, y: Y2, z: -1.8, r: Math.PI }, sugg: T_('Guarda gli elmetti di chi lavora sul solaio.') }, { no: { x: -3.2, y: Y1, z: 3.4, r: Math.PI }, sugg: T_('Guarda gli elmetti di chi lavora tra i puntelli.') }],
        correggi: () => [{ tipo: 'posa', posa: 'sottogola', dur: 1.6, meta: (o) => o.impostaSottogola(true) }, { tipo: 'posa', posa: 'lavoro', dur: 0.1 }] },
      { id: 'A28', regola: 'R28', livello: 'Avanzato', tipo: 'Gesto', chi: 'sandro', nome: T_('Agganciato ai ferri'), sempre: false,
        si: { posa: 'ginocchio', imbracatura: true, cordino: 'doppio', agganciato: true, ancoraFissa: P3(5.9, 8.25, 3.05) }, no: { posa: 'ginocchio', imbracatura: true, cordino: 'doppio', agganciato: true, ancoraFissa: P3(6.0, Y2 + 0.62, 3.9) },
        varianti: [{ no: { x: 5.2, y: Y2, z: 4.45, r: 0 }, sugg: T_('Guarda a che cosa è agganciato chi lavora al bordo.') }],
        correggi: () => [{ tipo: 'posa', posa: 'aggancia', dur: 1.4, verso: 2.6, meta: (o) => { o.ancoraFissa = P3(5.6, 8.25, 3.05); } }, { tipo: 'posa', posa: 'ginocchio', dur: 0.1, verso: 0 }] }
    ],
    fissi: [{ chi: 'giorgio', x: -5.0, y: Y2, z: 3.4, r: 0.3, posa: 'lavoro', regola: 'R29', livello: 'Avanzato' }]
  };
})();
