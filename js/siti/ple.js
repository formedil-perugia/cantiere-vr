/* Cantiere VR · Piattaforma autocarrata: manutenzione della gronda su una palazzina
   A destra la PLE del corsista (i sei passi, js/ple.js), a sinistra quella della squadra, già in quota, con le anomalie. */
(function () {
  'use strict';
  const CVR = window.CVR, THREE = window.THREE, U = CVR.SitoComune, T_ = (x) => x, PLE = CVR.PLE;
  const P3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const XA = 3, XB = -5.5, ZT = 7, ZF = -2.5, RAD = Math.PI / 180, ZN = '#b0b5b8', GI = '#eeab28';
  const SB = { gambe: [1, 1, 1, 1], su: 0.12, a: 25 * RAD, l: 2.0, r: 0, cancello: 0 };        // macchina della squadra
  const TB = P3(XB, 1.95 + 0.12 + 6.6 * Math.sin(SB.a), ZT - 6.6 * Math.cos(SB.a)), PB = TB.y - 1.70 + 0.025;   // punta e piano del suo cestello
  const pezzo = (nome, x, y, z, ry) => (g) => { const p = PLE.pezzo(nome); p.position.set(x, y, z); p.rotation.y = ry || 0; g.add(p); };
  const insieme = (...f) => (g, h) => f.forEach((x) => x(g, h));
  const piedeNudo = (x, z) => (g, h) => { U.tb(g, h, '#22252a', [x, 0.0, z], [x, 0.07, z], 0.15, 18); U.geo(g, h, '#7d7468', new THREE.TorusGeometry(0.21, 0.05, 6, 18).rotateX(Math.PI / 2).translate(x, 0.0, z)); };
  const barriera = (xa, za, xb, zb) => (g, h) => {   // transenne: due fasce bianche e rosse tra montanti
    const L = Math.hypot(xb - xa, zb - za), r = -Math.atan2(zb - za, xb - xa), n = Math.max(1, Math.round(L / 1.9)), m = Math.max(2, Math.round(L / 0.36));
    for (let k = 0; k <= n; k++) { const x = xa + (xb - xa) * k / n, z = za + (zb - za) * k / n; U.tb(g, h, ZN, [x, 0, z], [x, 1.08, z], 0.022); U.geo(g, h, '#4d5358', h.posa(new THREE.BoxGeometry(0.12, 0.05, 0.6), x, 0.03, z, 0, r, 0)); }
    [0.55, 1.02].forEach((y) => { for (let k = 0; k < m; k++) U.geo(g, h, k % 2 ? '#ffffff' : '#d32f2f', h.posa(new THREE.BoxGeometry(L / m, 0.12, 0.025), xa + (xb - xa) * (k + 0.5) / m, y, za + (zb - za) * (k + 0.5) / m, 0, r, 0)); });
  };
  const niente = () => {};
  const attrezzi = (dentro) => (g, h) => {
    const x = TB.x, y = TB.y - 1.70, z = TB.z;
    if (dentro) { U.sc(g, h, '#c9a26a', 0.03, 0.26, 0.03, x + 0.58, y + 0.92, z - 0.98); U.sc(g, h, '#c62828', 0.05, 0.2, 0.03, x + 0.66, y + 0.90, z - 1.0); U.sc(g, h, '#2f6fb0', 0.28, 0.2, 0.18, x + 0.62, y + 0.73, z - 1.0); return; }
    U.sc(g, h, '#2f6fb0', 0.28, 0.2, 0.18, x + 0.62, y + 0.73, z - 1.0);
    U.sc(g, h, '#c62828', 0.34, 0.05, 0.05, x + 0.52, y + 1.165, z - 1.10); U.sc(g, h, '#d9dde0', 0.10, 0.09, 0.06, x + 0.36, y + 1.18, z - 1.10); U.sc(g, h, '#f0b400', 0.10, 0.22, 0.10, x + 0.74, y + 1.25, z - 1.10); U.sc(g, h, '#c9a26a', 0.36, 0.04, 0.04, x + 0.62, y + 0.06, z - 1.16);
  };
  const targa = (ok) => (g, h) => {
    const anno = new Date().getFullYear(), tx = h.tela(512, 320, (c) => {
      c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 320); c.lineWidth = 14; c.strokeStyle = ok ? '#1c7a3c' : '#c62020'; c.strokeRect(7, 7, 498, 306); c.fillStyle = '#1F3864'; c.textAlign = 'center';
      c.font = '800 37px Montserrat, Arial'; c.fillText('VERIFICA PERIODICA', 256, 76); c.font = '600 38px Montserrat, Arial'; c.fillText(ok ? 'valida fino a' : 'scaduta a', 256, 146); c.fillStyle = ok ? '#1c7a3c' : '#c62020'; c.font = '800 60px Montserrat, Arial'; c.fillText('MARZO ' + (ok ? anno + 1 : anno - 1), 256, 244);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.45).rotateY(Math.PI / 2).toNonIndexed(), new THREE.MeshLambertMaterial({ map: tx })); m.position.set(XB + 1.03, 1.22, ZT - 1.55); g.add(m);
    U.sc(g, h, '#4d5358', 0.03, 0.48, 0.76, XB + 1.008, 1.22, ZT - 1.55);
  };
  const nelCesto = (dx, dz, r) => ({ x: TB.x + dx, y: PB, z: TB.z + dz, r: r === undefined ? Math.PI : r });
  const ancoraB = () => P3(TB.x - 0.74, TB.y - 0.77, TB.z - 0.55);

  const sito = CVR.Siti.ple = {
    fisse: { Base: ['A51', 'A52', 'A55', 'A56', 'A57'], Intermedio: ['A51', 'A53', 'A57', 'A56', 'A52', 'A55'], Avanzato: ['A53', 'A54', 'A57', 'A58', 'A55', 'A51'] },
    scena(h, S) {
      S.livelli = { terra: 0, cestello: 0 }; S.ancora = P3(XA + 1.7, -30, ZT - 5.2); S.lineaVita = S.lineaAccesso = { a: S.ancora.clone(), b: P3(0, -30, 0) };
      U.sole(h, 0, 2, 4, 18, 14);
      U.terreno(h, [['erba', -220, 220, -220, 220, -0.012], ['ghiaia', -12, 12, -2.5, 12.6, 0], ['marciapiede', -10.6, 10.6, -2.5, -1.7, 0.012, 1]]);
      U.citta(h, S, 'Manutenzione della gronda', ['Lavorazione: staffe e canale di gronda', 'Orario: 7:30 - 12:30 · 13:30 - 16:30']);
      U.postazione(h, true);
      // palazzina: facciata, zoccolo, marcapiani, finestre, gronda e falda
      h.aggiungi('intonaco', h.scatola(20, 8.3, 9, 0, 4.15, ZF - 4.5), '#ffffff'); h.ostacolo(20, 8.6, 9, 0, 4.3, ZF - 4.5); h.aggiungi('zoccolo', h.scatola(20.1, 0.62, 9.1, 0, 0.31, ZF - 4.5), '#ffffff');
      [2.72, 5.40].forEach((y) => h.aggiungi('vari', h.scatola(20.12, 0.14, 9.12, 0, y, ZF - 4.5), '#e6dccb'));
      [-8, -4.8, -1.6, 1.6, 4.8, 8].forEach((x) => [1.45, 4.10, 6.78].forEach((y, k) => {
        if (k === 0 && x === -1.6) { h.aggiungi('legno', h.scatola(1.4, 2.3, 0.08, x, 1.15, ZF + 0.03), '#6e4a2c'); h.aggiungi('vari', h.scatola(1.65, 0.14, 0.2, x, 2.38, ZF + 0.08), '#e9e3d6'); return; }
        const v = new THREE.PlaneGeometry(1.05, 1.3); v.translate(x, y, ZF + 0.015); h.aggiungi('vetro', v);
        [[0, 0.68, 1.21, 0.08], [0, -0.68, 1.21, 0.08], [-0.58, 0, 0.08, 1.44], [0.58, 0, 0.08, 1.44], [0, 0, 0.05, 1.3]].forEach(([dx, dy, w, hh]) => h.aggiungi('vari', h.scatola(w, hh, 0.07, x + dx, y + dy, ZF + 0.02), '#f3f1ec'));
        h.aggiungi('vari', h.scatola(1.36, 0.06, 0.22, x, y - 0.74, ZF + 0.08), '#e9e3d6');
        [-0.9, 0.9].forEach((dx) => { const p = new THREE.PlaneGeometry(0.6, 1.4); p.translate(x + dx, y, ZF + 0.045); h.aggiungi('persiana', p, h.variaz('#ffffff', 0.1)); });
      }));
      h.aggiungi('legno', h.scatola(20.8, 0.10, 0.75, 0, 8.36, ZF + 0.33), '#8a6a4a'); for (let x = -10; x <= 10; x += 0.8) h.aggiungi('legno', h.scatola(0.10, 0.12, 0.6, x, 8.26, ZF + 0.3), '#6e5136');
      { const f = new THREE.PlaneGeometry(20.8, 5.6); f.rotateX(-Math.PI / 2 + 0.32); f.translate(0, 9.30, ZF - 1.9); h.aggiungi('coppi', f, '#ffffff'); }
      const canale = (x0, x1) => { const c = new THREE.CylinderGeometry(0.085, 0.085, x1 - x0, 12, 1, true, 0, Math.PI); c.rotateZ(Math.PI / 2); c.rotateX(Math.PI / 2 * 0); c.translate((x0 + x1) / 2, 8.36, ZF + 0.79); return c; };
      const mR = new THREE.MeshLambertMaterial({ color: 0xa4623c, side: THREE.DoubleSide }), rame = (geo) => { const m = new THREE.Mesh(geo, mR); m.castShadow = true; h.root.add(m); return m; };
      const xw = S.xw = PLE.Macchina ? 3 - Math.sin(PLE.LAVORO.r) * (4.6 + PLE.LAVORO.l) * Math.cos(PLE.LAVORO.a) : 1.4;
      rame(canale(-10.4, xw - 0.9)); rame(canale(xw + 0.9, 10.4)); const pezzoRotto = new THREE.Group(); const c0 = canale(-0.9, 0.9); c0.translate(0.9, -8.36, 0); const mr = new THREE.Mesh(c0, mR); mr.castShadow = true; pezzoRotto.add(mr); pezzoRotto.position.set(xw - 0.9, 8.36, 0); h.root.add(pezzoRotto);
      for (let x = -10; x <= 10; x += 1.0) if (Math.abs(x - xw) > 0.6) h.aggiungi('metallo', h.tubo([x, 8.27, ZF + 0.79], [x, 8.37, ZF + 0.68], 0.012, 5), '#5a5f64');
      const staffa = new THREE.Group(); U.sc(staffa, h, '#c3c8cd', 0.05, 0.02, 0.30, 0, 0, 0); U.sc(staffa, h, '#c3c8cd', 0.05, 0.12, 0.02, 0, -0.06, 0.14); U.tb(staffa, h, '#e8711a', [0, 0.01, -0.08], [0, 0.05, -0.08], 0.022, 6); CVR.fondi(staffa); h.root.add(staffa); S.staffa = [xw, 8.26, ZF + 0.72]; staffa.position.set(...S.staffa);
      sito.staffa = (ok) => { pezzoRotto.rotation.z = ok ? 0 : -0.10; staffa.rotation.set(ok ? 0 : 0.35, 0, ok ? 0 : 0.5); staffa.position.y = ok ? 8.27 : 8.20; };
      [-9.6, 9.6].forEach((x) => h.aggiungi('metallo', h.tubo([x, 0.2, ZF + 0.12], [x, 8.3, ZF + 0.12], 0.05, 8), '#8d5a3a'));
      // linea elettrica dall'altra parte della strada
      [-24, 0.5, 25].forEach((x) => { h.aggiungi('legno', h.tubo([x, 0, 26.6], [x, 8.6, 26.6], 0.13, 8), '#7a6248'); h.aggiungi('metallo', h.scatola(1.5, 0.09, 0.09, x, 8.2, 26.6), '#6c6f73'); });
      [[-24, 0.5], [0.5, 25]].forEach(([a, b]) => [-0.6, 0, 0.6].forEach((d) => { let p = null; for (let k = 0; k <= 10; k++) { const u = k / 10, q = [a + (b - a) * u, 8.35 - 4 * 0.55 * u * (1 - u), 26.6 + d]; if (p) h.aggiungi('scuro', h.tubo(p, q, 0.014, 4), '#1d2024'); p = q; } }));
      // macchine: quella della squadra è ferma in quota (una sola mesh per materiale), quella del corsista si muove
      PLE.modelli(h.macchine);
      const B = new PLE.Macchina(XB, ZT); B.s = Object.assign({}, SB); B.applica(); B.g.remove(B.cesto); const gB = new THREE.Group(); gB.add(B.g, B.cesto); B.cancello.visible = false; B.gambe[1].piastra.visible = B.gambe[3].piastra.visible = false; h.root.add(gB); gB.traverse((o) => { if (o.isMesh && !visibile(o)) o.visible = false; }); if (CVR.Mezzi && CVR.Mezzi.ha('ple')) CVR.Mezzi.cuoci(gB); CVR.fondi(gB);
      PLE.costruisci(h, XA, ZT);
      [XA, XB].forEach((x) => { h.ostacolo(2.0, 2.1, 1.8, x, 1.05, ZT + 1.75); h.ostacolo(1.9, 1.4, 4.1, x, 0.7, ZT - 1.15); [-2, 2].forEach((d) => [0.72, -2.72].forEach((z) => h.ostacolo(0.5, 0.9, 0.5, x + d, 0.45, ZT + z))); });
      // area della squadra e della PLE del corsista
      const f = new THREE.Group(); barriera(-7.6, -1.4, -7.6, 2.8)(f, h); barriera(-7.6, 2.8, -5.5, 2.8)(f, h); barriera(-0.2, -1.5, -0.2, 2.6)(f, h); barriera(6.6, -1.5, 6.6, 2.6)(f, h);
      [[-9.6, 2.2], [9.4, 3.4]].forEach(([x, z]) => { for (let k = 0; k < 4; k++) U.geo(f, h, '#a4623c', new THREE.CylinderGeometry(0.085, 0.085, 2.4, 12, 1, true, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(x, 0.12 + k * 0.05, z + k * 0.03)); U.legno(f, h, 0.5, 0.08, 0.1, x, 0.04, z - 0.8); U.legno(f, h, 0.5, 0.08, 0.1, x, 0.04, z + 0.8); });
      [[1.9, 1.2], [4.2, -1.0]].forEach(([x, z]) => { U.sc(f, h, '#26282c', 0.36, 0.04, 0.36, x + 6, 0.03, z + 9); U.geo(f, h, '#f0601a', new THREE.CylinderGeometry(0.03, 0.13, 0.5, 14).translate(x + 6, 0.29, z + 9)); });
      h.root.add(f); CVR.fondi(f);
      // lo schema A4 della PLE, fronte e retro, su un pannello vicino all'ingresso
      const lett = new THREE.TextureLoader(); [['ple-fronte', 7.2], ['ple-retro', 8.35]].forEach(([n, z]) => { const tx = lett.load('img/' + n + '.webp', () => S.aggiornaOmbre()); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.485), new THREE.MeshBasicMaterial({ map: tx })); m.position.set(9.95, 1.55, z); m.rotation.y = -Math.PI / 2; h.root.add(m); });
      h.aggiungi('metallo', h.scatola(0.05, 1.6, 2.4, 9.99, 1.55, 7.77), '#e9edf0'); [6.7, 8.85].forEach((z) => { h.aggiungi('metallo', h.tubo([10.0, 0, z], [10.0, 2.4, z], 0.03, 6), '#8a9097'); h.aggiungi('vari', h.scatola(0.6, 0.08, 0.5, 10.0, 0.04, z), '#6c6f73'); }); h.ostacolo(0.1, 2.3, 2.4, 10.0, 1.2, 7.77);
      h.navPiano('terra', -10.6, 10.6, -1.6, 16.5, 0, 0); h.ostacolo(400, 0.02, 400, 0, -0.03, 0);
      h.zona('R51', 0.7, 0.35, 0.7, XB + 2, 0.2, ZT + 0.72); h.zona('R51', 0.7, 0.35, 0.7, XB - 2, 0.2, ZT + 0.72); h.zona('R52', 0.3, 1.1, 4.2, -7.6, 0.55, 0.7); h.zona('R59', 0.35, 0.9, 1.0, XB + 0.95, 0.45, ZT + 1.78); h.zona('R59', 0.35, 0.9, 1.0, XB + 0.95, 0.45, ZT - 1.86);
      S.punti = { partenza: P3(0, 0, 15.6), guarda: P3(-1, 2.2, 2), dpi: P3(-1.5, 0, 12.2), guardaDpi: P3(-1.9, 1.2, 11.0), rosa: P3(-0.2, 0, 10.7), accesso: P3(XA + 1.85, 0, 1.8), puntoA: P3(8.6, 0, 9.4), puntoB: P3(6.0, 0, 4.0), secchio: P3(4.5, 0.13, 2.9) };
      const O = -Math.PI / 2;
      S.oss = {
        inizio: P3(8.4, 0, 3.0), direzione: O, decisione: P3(XA + 1.7, 0, 1.78), verso: O, vel: 1.15, operaio: { imbracatura: true, cordino: 'trattenuta' },
        passi(ev, op, passi, secchio) {
          const vai = (x, y, z, vel, altro) => passi.push(Object.assign({ tipo: 'vai', a: P3(x, y, z), vel: vel || 1 }, altro || {}));
          if (ev.reale === 'NA') { passi.push({ tipo: 'posa', posa: 'appoggia', dur: 1.2, verso: O, meta: (o) => { o.secchio.visible = false; secchio(); } }); vai(8.2, 0, 3.4, 1.3); return; }
          const y = PLE.A.dentro().y; op.ancoraFissa = PLE.A.ancora();
          passi.push({ tipo: 'posa', posa: 'passo', dur: 0.4, verso: O }); vai(XA - 0.1, y, 1.78, 1.1);
          passi.push({ tipo: 'posa', posa: 'appoggia', dur: 0.9, verso: -O, inizio: () => { PLE.chiudiDietro(); if (ev.vicino) CVR.Suoni.aggancio(); } });
          if (ev.reale === 'S') passi.push({ tipo: 'posa', posa: 'aggancia', dur: 1.3, verso: O, meta: (o) => { o.aggancia(true); if (ev.vicino) CVR.Suoni.aggancio(); } });
          else passi.push({ tipo: 'posa', posa: 'fermo', dur: 0.5, verso: Math.PI });
          passi.push({ tipo: 'posa', posa: 'lavoro', dur: 4.2, verso: Math.PI, inizio: (o) => PLE.solleva(o) });
        }
      };
    },
    segnali(add, M, S) { PLE.creaSegnali(add, S); },
    dopoPrepara() { PLE.azzera(); },
    anomalie: [
      { id: 'A51', regola: 'R51', livello: 'Base', tipo: 'Cantiere', mani: 'porta', nome: T_('Stabilizzatore senza piastra'), varianti: [XB + 2, XB - 2].map((x) => ({ si: pezzo('piastra', x > XB ? XB : XB, 0, ZT - 2.72, x > XB ? 0 : Math.PI), no: piedeNudo(x, ZT - 2.72), zona: [0.8, 0.6, 0.8, x, 0.3, ZT - 2.72], centro: [x, 0.1, ZT - 2.72], scalaMano: 0.8, sugg: T_('Guarda i quattro piedi della PLE della squadra: su che cosa appoggiano?') })) },
      { id: 'A52', regola: 'R52', livello: 'Base', tipo: 'Cantiere', mani: 'porta', nome: T_('Area sotto il cestello non delimitata'), varianti: [
        { si: barriera(-3.4, -1.4, -3.4, 2.8), no: niente, zona: [0.35, 1.1, 4.2, -3.4, 0.55, 0.7], centro: [-3.4, 0.6, 0.7], scalaMano: 0.25, sugg: T_('Guarda a terra, sotto il cestello della squadra: chi passa può finirci sotto?') },
        { si: barriera(-5.5, 2.8, -3.4, 2.8), no: niente, zona: [2.1, 1.1, 0.35, -4.45, 0.55, 2.8], centro: [-4.45, 0.6, 2.8], scalaMano: 0.35, sugg: T_('Guarda a terra, sotto il cestello della squadra: chi passa può finirci sotto?') }] },
      { id: 'A53', regola: 'R53', livello: 'Intermedio', tipo: 'Cantiere', nome: T_('Nessuno a terra per l\'emergenza'), varianti: [{ persona: { chi: 'sandro', x: XB + 1.75, y: 0, z: ZT - 0.25, r: -Math.PI / 2, posa: 'fermo' }, si: niente, no: niente, zona: [0.9, 1.9, 0.9, XB + 1.6, 0.95, ZT - 0.25], centro: [XB + 1.6, 1.3, ZT - 0.25], sugg: T_('Guarda il quadro dei comandi a terra: se i due in quota stanno male, chi li fa scendere?') }] },
      { id: 'A54', regola: 'R54', livello: 'Avanzato', tipo: 'Cantiere', nome: T_('Verifica periodica scaduta'), varianti: [{ si: targa(true), no: targa(false), zona: [0.12, 0.5, 0.78, XB + 1.06, 1.22, ZT - 1.55], centro: [XB + 1.1, 1.22, ZT - 1.55], sugg: T_('Leggi le targhe sulla fiancata della PLE della squadra.') }] },
      { id: 'A55', regola: 'R55', livello: 'Base', tipo: 'Gesto', chi: 'mihai', nome: T_('Nel cestello senza cordino agganciato'), si: { posa: 'fermo', imbracatura: true, cordino: 'trattenuta', agganciato: true, ancoraFissa: ancoraB() }, no: { posa: 'fermo', imbracatura: true, cordino: 'trattenuta' }, zonaOperaio: [0.6, 1.9, 0.6], varianti: [{ no: nelCesto(-0.38, -0.5, Math.PI - 0.5), sugg: T_('Guarda chi è nel cestello della squadra: sono tutti e due agganciati?') }],
        correggi: () => [{ tipo: 'posa', posa: 'aggancia', dur: 1.4, meta: (o) => { o.ancoraFissa = ancoraB(); o.aggancia(true); CVR.Suoni.aggancio(); } }, { tipo: 'posa', posa: 'fermo', dur: 0.1 }] },
      { id: 'A56', regola: 'R56', livello: 'Base', tipo: 'Gesto', chi: 'luca', nome: T_('In piedi sul parapetto del cestello'), si: { posa: 'lavoro', imbracatura: true, cordino: 'trattenuta', agganciato: true, ancoraFissa: ancoraB() }, no: { posa: 'lavoro', imbracatura: true, cordino: 'trattenuta', agganciato: true, ancoraFissa: ancoraB() }, zonaOperaio: [0.6, 1.9, 0.55], varianti: [{ si: nelCesto(0.36, -0.62), no: { x: TB.x + 0.36, y: PB + 0.57, z: TB.z - 1.02, r: Math.PI }, sugg: T_('Guarda i piedi di chi lavora nel cestello della squadra.') }],
        correggi: (op, p, P) => [{ tipo: 'vai', a: P(p.x, p.y, p.z), vel: 0.7, posa: 'arrampica', verso: Math.PI }, { tipo: 'posa', posa: 'lavoro', dur: 0.2, verso: p.r }] },
      { id: 'A57', regola: 'R57', livello: 'Base', tipo: 'Cantiere', nome: T_('Cancelletto del cestello aperto in quota'), varianti: [{ si: pezzo('cancello', TB.x + 0.8, TB.y, TB.z - 0.32, 0), no: pezzo('cancello', TB.x + 0.8, TB.y, TB.z - 0.32, 1.35), zona: [0.25, 1.15, 0.62, TB.x + 0.86, TB.y - 1.1, TB.z - 0.62], centro: [TB.x + 0.9, TB.y - 1.0, TB.z - 0.62], sugg: T_('Guarda il parapetto del cestello della squadra, dal lato dell\'ingresso.') }] },
      { id: 'A58', regola: 'R58', livello: 'Avanzato', tipo: 'Cantiere', nome: T_('Attrezzi sciolti sul parapetto'), varianti: [{ si: attrezzi(true), no: attrezzi(false), zona: [0.75, 0.42, 0.22, TB.x + 0.55, TB.y - 0.45, TB.z - 1.12], centro: [TB.x + 0.55, TB.y - 0.5, TB.z - 1.1], sugg: T_('Guarda il corrente davanti del cestello della squadra: che cosa può cadere?') }] }
    ],
    fissi: [{ chi: 'paolo', x: 6.1, y: 0, z: 5.7, r: -Math.PI / 2 - 0.2, posa: 'fermo', regola: 'R60' }]
  };
  function visibile(o) { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; }
})();
