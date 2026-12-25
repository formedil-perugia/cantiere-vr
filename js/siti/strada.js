/* Cantiere VR · Strada extraurbana a due corsie: asfaltatura di mezza carreggiata con senso unico alternato */
(function () {
  'use strict';
  const CVR = window.CVR, THREE = window.THREE, U = CVR.SitoComune, T_ = (x) => x;
  const P3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const ZC = 5.62;   // linea dei coni
  const cono = (x, z) => (g, h) => {
    U.sc(g, h, '#26282c', 0.36, 0.04, 0.36, x, 0.03, z); U.geo(g, h, '#f0601a', new THREE.CylinderGeometry(0.03, 0.13, 0.5, 14).translate(x, 0.29, z)); U.geo(g, h, '#ffffff', new THREE.CylinderGeometry(0.068, 0.092, 0.12, 14, 1, true).translate(x, 0.33, z));
  };
  const coni = (xs) => (g, h) => xs.forEach((x) => cono(x, ZC)(g, h));
  /* cartello su cavalletto, faccia verso -z, base nell'origine */
  const TIPI = {
    lavori: (c) => { tri(c); c.fillStyle = '#111'; c.beginPath(); c.arc(116, 104, 13, 0, 7); c.fill(); c.lineWidth = 15; c.lineCap = 'round'; c.strokeStyle = '#111'; tr(c, [112, 122, 104, 158, 88, 196]); tr(c, [104, 158, 126, 194]); tr(c, [112, 126, 142, 146]); c.lineWidth = 7; tr(c, [128, 118, 172, 192]); c.beginPath(); c.moveTo(146, 200); c.quadraticCurveTo(176, 152, 206, 200); c.fill(); },
    strettoia: (c) => { tri(c); c.strokeStyle = '#111'; c.lineWidth = 13; tr(c, [100, 200, 100, 164, 114, 140, 114, 104]); tr(c, [158, 200, 158, 104]); },
    limite: (c) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(128, 128, 118, 0, 7); c.fill(); c.lineWidth = 26; c.strokeStyle = '#d32020'; c.beginPath(); c.arc(128, 128, 104, 0, 7); c.stroke(); c.fillStyle = '#111'; c.font = '800 112px Montserrat, Arial'; c.textAlign = 'center'; c.fillText('30', 128, 168); },
    semaforo: (c) => { tri(c); [['#d32020', 102], ['#f0b400', 138], ['#1c9c3c', 174]].forEach(([k, y]) => { c.fillStyle = k; c.beginPath(); c.arc(128, y, 15, 0, 7); c.fill(); }); }
  };
  function tr(c, p) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); }
  function tri(c) { c.lineJoin = 'round'; c.beginPath(); c.moveTo(128, 24); c.lineTo(242, 222); c.lineTo(14, 222); c.closePath(); c.fillStyle = '#f8c600'; c.fill(); c.lineWidth = 22; c.strokeStyle = '#d32020'; c.stroke(); }
  const mats = {};
  const segnale = (tipo) => (g, h) => {
    if (!mats[tipo]) mats[tipo] = new THREE.MeshLambertMaterial({ map: h.tela(256, 256, (c) => { c.clearRect(0, 0, 256, 256); TIPI[tipo](c); }), alphaTest: 0.5 });
    if (!mats['retro' + tipo]) mats['retro' + tipo] = new THREE.MeshLambertMaterial({ map: h.tela(256, 256, (c) => { c.clearRect(0, 0, 256, 256); TIPI[tipo](c); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#9ba1a7'; c.fillRect(0, 0, 256, 256); }), alphaTest: 0.5 });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95).rotateY(Math.PI).toNonIndexed(), mats[tipo]); p.position.set(0, 1.02, -0.05); p.castShadow = true; g.add(p);
    const r = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95).toNonIndexed(), mats['retro' + tipo]); r.position.set(0, 1.02, -0.045); g.add(r);
    [-0.32, 0.32].forEach((x) => { U.tb(g, h, '#8a9097', [x, 0.02, -0.12], [x, 1.35, 0], 0.016, 6); U.tb(g, h, '#8a9097', [x, 0.02, 0.5], [x, 1.2, 0], 0.016, 6); }); U.tb(g, h, '#8a9097', [-0.32, 0.3, -0.1], [0.32, 0.3, -0.1], 0.014, 6); U.tb(g, h, '#8a9097', [-0.32, 0.12, 0.45], [0.32, 0.12, 0.45], 0.014, 6);
  };
  const sacchi = (x, z) => (g, h) => [-0.24, 0.24].forEach((d) => { U.geo(g, h, '#c9b48a', new THREE.SphereGeometry(0.2, 10, 7).scale(1.15, 0.5, 0.85).translate(x + 0.36, 0.13, z + d)); U.geo(g, h, '#b49f76', new THREE.SphereGeometry(0.05, 6, 5).translate(x + 0.36, 0.16, z + d * 1.95)); });
  const cartelli = [['lavori', -36], ['limite', -30], ['strettoia', -24.5]];
  const bombola = (g, h, x, y, z, coricata) => {
    const m = coricata ? new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(x, y + 0.15, z) : new THREE.Matrix4().makeTranslation(x, y + 0.30, z), a = (geo, hex) => U.geo(g, h, hex, geo.applyMatrix4(m));
    a(new THREE.CapsuleGeometry(0.15, 0.30, 5, 16), '#d9dde0'); a(new THREE.CylinderGeometry(0.075, 0.075, 0.12, 12, 1, true).translate(0, 0.33, 0), '#c62828'); a(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 14).translate(0, -0.29, 0), '#8f959b');
  };

  CVR.Siti.strada = {
    fisse: { Base: ['A41', 'A42', 'A45', 'A47', 'A46'], Intermedio: ['A41', 'A43', 'A44', 'A46', 'A42', 'A47'], Avanzato: ['A42', 'A43', 'A44', 'A46', 'A48', 'A45'] },
    scena(h, S) {
      S.livelli = { terra: 0, testata: 0 }; S.ancora = P3(-13.4, 1.25, 10.7); S.lineaVita = S.lineaAccesso = { a: S.ancora.clone(), b: P3(-12, 1.25, 10.7) };
      U.sole(h, -3, 1, 8, 25, 13);
      U.terreno(h, [['erba', -220, 220, -220, 220, -0.012], ['ghiaia', -110, 110, 9.4, 12.9, 0], ['ghiaia', -110, 110, 0.6, 2.1, 0], ['asfalto', -110, 110, 2.1, 9.4, 0.005, 2.4]]);
      // tratto fresato davanti alla finitrice, asfalto nuovo dietro
      const strato = (x0, x1, hex, y, mappa) => { const g = new THREE.PlaneGeometry(x1 - x0, 3.55); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, 7.6); h.uvMondo(g, 1.6, 1.6); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: h.TX[mappa], color: hex })); m.receiveShadow = true; h.root.add(m); };
      strato(-19, 3.9, 0x77706a, 0.012, 'calcestruzzo'); strato(3.9, 24, 0x4a4a4e, 0.05, 'asfalto'); h.aggiungi('vari', h.scatola(20.1, 0.05, 0.03, 13.95, 0.026, 5.83), '#17181a'); h.aggiungi('vari', h.scatola(20.1, 0.05, 0.03, 13.95, 0.026, 9.37), '#17181a');
      for (let x = -106; x < 108; x += 7.5) if (x < -21 || x > 25) h.aggiungi('vari', h.scatola(4.5, 0.012, 0.13, x, 0.012, 5.75), '#eceae4');
      h.aggiungi('vari', h.scatola(212, 0.012, 0.13, 0, 0.012, 2.28), '#eceae4'); [[-106, -19.2], [24.2, 106]].forEach(([a, b]) => h.aggiungi('vari', h.scatola(b - a, 0.012, 0.13, (a + b) / 2, 0.012, 9.22), '#eceae4'));
      // coni: linea lungo il traffico e testate oblique
      const f = new THREE.Group(); for (let x = -16; x <= 18; x += 2) if (![4, 6, 8, 10, -10, -8, -6, -4].includes(x)) cono(x, ZC)(f, h);
      [[-17.2, 6.4], [-18.2, 7.2], [-19.1, 8.1], [-19.9, 9.0], [19.4, 6.4], [20.4, 7.2], [21.3, 8.1], [22.1, 9.0]].forEach(([x, z]) => cono(x, z)(f, h));
      [['lavori', 40], ['limite', 34], ['strettoia', 28]].forEach(([t, x]) => { const g = new THREE.Group(); segnale(t)(g, h); g.rotation.y = -Math.PI / 2; g.position.set(x, 0, 1.4); f.add(g); });
      { const g = new THREE.Group(); segnale('semaforo')(g, h); g.rotation.y = Math.PI / 2; g.position.set(-42.5, 0, 10.2); f.add(g); sacchi(-42.5, 10.2)(f, h); }
      // semafori mobili
      [[-20.8, 9.9, 1], [23.0, 1.5, -1]].forEach(([x, z, s]) => { U.sc(f, h, '#f0b400', 0.7, 0.35, 0.5, x, 0.2, z); U.tb(f, h, '#8a9097', [x, 0.3, z], [x, 2.0, z], 0.03); U.sc(f, h, '#1b1d20', 0.18, 0.9, 0.32, x, 2.35, z); });
      h.root.add(f); CVR.fondi(f);
      const luce = (x, y, z, hex) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), new THREE.MeshBasicMaterial({ color: hex })); m.position.set(x, y, z); h.root.add(m); return m; };
      const semaf = [[-20.9, 9.9], [23.1, 1.5]].map(([x, z]) => ({ r: luce(x, 2.62, z, 0xff2a1a), v: luce(x, 2.08, z, 0x18c050) }));
      const accendi = (k, verde) => { semaf[k].r.material.color.set(verde ? 0x3a0d0a : 0xff2a1a); semaf[k].v.material.color.set(verde ? 0x30ff70 : 0x0a3315); };
      U.postazione(h, false);
      U.cartelloCantiere(h, 'Asfaltatura stradale', ['Traffico alternato a una corsia', 'Alta visibilità obbligatoria'], [6.6, 13.4], -0.5);
      if (!h.leggera) { [[-34, -8, 6], [-22, -14, 5.2], [-8, -9, 5.8], [6, -16, 6.4], [17, -7, 5.2], [30, -12, 6], [-30, 24, 5.4], [-9, 27, 6], [12, 24, 5.4], [28, 21, 6]].forEach(([x, z, a]) => h.albero(x, z, a, false)); [[-2, -20], [1.5, -21], [22, 27]].forEach(([x, z]) => h.albero(x, z, 8, true)); h.palazzo(-14, -32, 13, 6.4, 9, 'facciata1'); }
      for (let x = -56; x < 60; x += 8) { h.aggiungi('vari', h.scatola(0.1, 0.85, 0.1, x, 0.42, 0.45), '#8d949a'); } h.aggiungi('vari', h.scatola(116, 0.28, 0.05, 2, 0.66, 0.52), '#a9b0b5');   // guardrail dall'altra parte
      h.ostacolo(6.4, 3, 3.2, 2.2, 1.5, 7.6); h.ostacolo(7.8, 2.8, 2.5, -6, 1.4, 7.6); h.ostacolo(3.6, 2.8, 1.7, 8.3, 1.4, 7.7); h.ostacolo(5.6, 2.4, 2.1, -41, 1.2, 11.4); h.ostacolo(1.6, 1, 0.9, 12.5, 0.5, 11.4); h.ostacolo(400, 0.02, 400, 0, -0.02, 0);
      h.navPiano('terra', -15.5, 17, 9.55, 18.5, 0, 0); h.navPiano('terra', -15, 17, 5.95, 9.55, 0.03, 0.03); h.navPiano('testata', -39.5, -21.5, 9.6, 12.8, 0, 0);
      h.zona('R42', 11, 0.7, 0.5, 13, 0.3, ZC); h.zona('R42', 5, 0.7, 0.5, -14, 0.3, ZC); h.zona('R42', 6.5, 0.7, 0.5, 0, 0.3, ZC);
      S.punti = { partenza: P3(0, 0, 16.4), guarda: P3(1, 1.2, 7), dpi: P3(-1.9, 0, 12.3), guardaDpi: P3(-1.4, 1.2, 11.0), rosa: P3(-3.1, 0, 10.6), accesso: P3(-14.6, 0, 10.4), puntoA: P3(-15.2, 0, 17.8), puntoB: P3(-11.8, 0, 11.9), secchio: P3(-15.0, 0.13, 9.9) };
      const O = -Math.PI / 2;
      S.oss = {
        inizio: P3(-8.6, 0, 10.5), direzione: O, decisione: P3(-14.4, 0, 10.4), verso: O, vel: 1.4, operaio: { abito: 'completo' },
        passi(ev, op, passi, secchio) {
          const vai = (x, z, vel) => passi.push({ tipo: 'vai', a: P3(x, 0, z), vel: vel || 1.35 });
          if (ev.reale === 'NA') { passi.push({ tipo: 'posa', posa: 'appoggia', dur: 1.2, verso: O, meta: (o) => { o.secchio.visible = false; secchio(); } }); vai(-8.6, 10.9); return; }
          passi.push({ tipo: 'posa', posa: 'fermo', dur: 0.5, verso: O });
          if (ev.reale === 'S') { vai(-17, 10.9); vai(-29, 11.0); vai(-38, 12.7); } else { vai(-16.2, 9.6); vai(-19.2, 8.75); vai(-31, 8.75); vai(-37.5, 10.0); vai(-38.5, 12.7); }
        }
      };
      // traffico a senso unico alternato: un veicolo per volta, un verso alla volta
      Promise.all(['auto-a', 'auto-b', 'auto-c'].map((n) => S.caricaMacchine(n + (h.ricca ? '' : '-bassa')))).then((modelli) => {
        const auto = modelli.filter(Boolean).map((ms) => { const g = new THREE.Group(); ms.forEach((m) => { m.castShadow = false; g.add(m); }); const o = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 4.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.33, depthWrite: false })); o.position.y = 0.03; g.add(o); g.visible = false; h.root.add(g); return g; });
        if (!auto.length) return;
        let i = 0, verso = 1, x = -95, vel = 9, attesa = 1500; accendi(0, true); accendi(1, false);
        const zDi = (px) => { if (verso < 0) return 3.9; const s = (a, b) => { const u = Math.min(1, Math.max(0, (px - a) / (b - a))); return u * u * (3 - 2 * u); }; return 7.6 - 3.7 * (s(-27, -20) - s(23, 30)); };
        CVR.anima((dt) => {
          if (attesa > 0) { attesa -= dt; if (attesa <= 0) auto[i].visible = true; return true; }
          const g = auto[i], s = dt / 1000, stop = verso > 0 ? -28.5 : 26.5, manca = (stop - x) * verso;
          const rosso = manca > 0 && !g.userData.fermato; let voluta = Math.abs(x) < 30 ? 6.5 : 10;
          if (rosso) voluta = Math.min(voluta, Math.max(0, Math.sqrt(Math.max(0, 2 * 2.2 * (manca - 0.05)))));
          vel += Math.max(-4 * s, Math.min(1.8 * s, voluta - vel));
          if (rosso && manca < 0.35) { vel = 0; g.userData.t = (g.userData.t || 0) + dt; if (g.userData.t > 600) accendi(verso > 0 ? 0 : 1, true); if (g.userData.t > 1500) g.userData.fermato = true; }
          x += vel * verso * s; const z = zDi(x), dz = zDi(x + verso * 0.4) - z;
          g.position.set(x, 0, z); g.rotation.y = Math.atan2(verso * 0.4, dz);
          if (Math.abs(x) > 96 && x * verso > 0) { g.visible = false; g.userData = {}; i = (i + 1) % auto.length; verso = -verso; x = -95 * verso; vel = 9; attesa = 1200; accendi(0, false); accendi(1, false); }
          return true;
        });
      });
    },
    segnali(add, M, S) {
      M.segnaleAggancio = add('terra', 'Guarda i veicoli in arrivo', P3(-13.6, 1.75, 10.9), () => CVR.Gioco.agganciaGiocatore(), '#E8711A');
      M.segnaleSali = add('terra', '◀ Vai alla testata, sulla banchina', P3(-13.6, 1.32, 10.9), () => {
        if (!CVR.giocatoreAgganciato) { CVR.Suoni.no(); CVR.avviso(CVR.t(T_('Prima di spostarti: guarda i veicoli in arrivo.')), false, 2600); return; }
        M.vai('testata', P3(-26.5, 0, 11.4), P3(-32, 1.0, 10.2));
      });
      add('testata', '▶ Torna alla zona di lavoro', P3(-22.4, 1.6, 11.4), () => M.vai('terra', P3(-13.2, 0, 11.6), P3(0, 1.2, 8)));
    },
    anomalie: [
      { id: 'A41', regola: 'R41', livello: 'Base', tipo: 'Cantiere', mani: 'alza', nome: T_('Cartello a terra senza zavorra'), varianti: cartelli.map(([t, x]) => ({ alza: [x, 0, 10.2, Math.PI / 2], cosa: segnale(t), si: sacchi(x, 10.2), zona: [0.7, 1.5, 1.0, x, 0.75, 10.2], zonaTerra: [1.8, 0.35, 1.1, x + 0.8, 0.15, 10.2], centro: [x + 0.6, 0.4, 10.2], sugg: T_('Vai alla testata e guarda i cartelli: sono tutti in piedi e zavorrati?') })) },
      { id: 'A42', regola: 'R42', livello: 'Base', tipo: 'Cantiere', mani: 'porta', nome: T_('Coni mancanti verso il traffico'), varianti: [[4, 6, 8, 10], [-10, -8, -6, -4]].map((xs) => ({ si: coni(xs), no: () => {}, zona: [6.6, 0.8, 0.5, (xs[0] + xs[3]) / 2, 0.35, ZC], centro: [(xs[0] + xs[3]) / 2, 0.3, ZC], scalaMano: 0.35, sugg: T_('Segui la linea dei coni verso il traffico: c\'è un buco?') })) },
      { id: 'A43', regola: 'R43', livello: 'Intermedio', tipo: 'Cantiere', nome: T_('Bombola sciolta sulla finitrice'), varianti: [{
        si: (g, h) => { [8.75, 9.1].forEach((z) => bombola(g, h, 3.0, 1.28, z)); [1.42, 1.68].forEach((y) => U.sc(g, h, '#e8711a', 0.36, 0.035, 0.75, 3.0, y, 8.92)); U.sc(g, h, '#3a3f45', 0.42, 0.03, 0.85, 3.0, 1.27, 8.92); },
        no: (g, h) => { bombola(g, h, 3.0, 1.28, 8.75); bombola(g, h, 4.35, 0.52, 8.7, true); U.sc(g, h, '#3a3f45', 0.42, 0.03, 0.85, 3.0, 1.27, 8.92); U.tb(g, h, '#e8711a', [4.0, 0.68, 8.7], [3.4, 0.62, 9.0], 0.012, 5); U.tb(g, h, '#e8711a', [3.4, 0.62, 9.0], [3.1, 1.3, 9.1], 0.012, 5); },
        zona: [1.9, 1.3, 1.0, 3.6, 1.1, 8.85], centro: [3.0, 1.6, 8.9], sugg: T_('Guarda dietro, sulla finitrice: le bombole sono fissate?') }] },
      { id: 'A44', regola: 'R44', livello: 'Intermedio', tipo: 'Cantiere', nome: T_('Retromarcia senza moviere'), varianti: [{
        persona: { chi: 'sandro', x: -1.9, y: 0, z: 9.75, r: -Math.PI / 2, posa: 'segnala' }, si: () => {}, no: (g, h) => [8.15, 7.05].forEach((z) => U.sc(g, h, '#ffffff', 0.05, 0.13, 0.2, -2.24, 0.95, z)),
        zona: [2.6, 2.2, 3.9, -1.7, 1.1, 8.2], centro: [-1.8, 1.4, 9.4], sugg: T_('Guarda il camion che arretra verso la finitrice: chi guida la manovra?') }] },
      { id: 'A45', regola: 'R45', livello: 'Base', tipo: 'Gesto', chi: 'ardit', nome: T_('Senza alta visibilità'), si: { posa: 'fermo' }, no: { posa: 'fermo', abito: null }, varianti: [{ no: { x: 6.3, y: 0, z: 10.1, r: Math.PI + 0.3 }, sugg: T_('Guarda gli operai: si vedono tutti bene da lontano?') }, { no: { x: -9.8, y: 0, z: 10.3, r: 1.9 }, sugg: T_('Guarda gli operai: si vedono tutti bene da lontano?') }],
        correggi: () => [{ tipo: 'posa', posa: 'sottogola', dur: 1.4, meta: (o) => o.impostaAbito('completo') }, { tipo: 'posa', posa: 'fermo', dur: 0.1 }] },
      { id: 'A46', regola: 'R46', livello: 'Base', tipo: 'Gesto', chi: 'mihai', nome: T_('Di spalle dietro il rullo'), si: { posa: 'fermo' }, no: { posa: 'fermo' }, varianti: [{ si: { x: 9.2, y: 0, z: 10.2, r: Math.PI + 0.25 }, no: { x: 11.0, y: 0.05, z: 7.7, r: Math.PI / 2 }, sugg: T_('Guarda dietro il rullo.') }],
        correggi: (op, p, P) => [{ tipo: 'vai', a: P(p.x, p.y, p.z), vel: 1.6 }, { tipo: 'posa', posa: 'fermo', dur: 0.4, verso: p.r }] },
      { id: 'A47', regola: 'R47', livello: 'Base', tipo: 'Gesto', chi: 'luca', nome: T_('Rastrella a mani nude'), si: { posa: 'rastrella', rastrello: true }, no: { posa: 'rastrella', rastrello: true, maniNude: true }, varianti: [{ no: { x: 5.6, y: 0.05, z: 8.85, r: Math.PI + 0.35 }, sugg: T_('Guarda le mani di chi stende l\'asfalto.') }],
        correggi: () => [{ tipo: 'posa', posa: 'fermo', dur: 1.0, meta: (o) => o.impostaMani(false) }, { tipo: 'posa', posa: 'rastrella', dur: 0.1 }] },
      { id: 'A48', regola: 'R48', livello: 'Avanzato', tipo: 'Gesto', chi: 'ionut', nome: T_('Posa i segnali di spalle al traffico'), si: { posa: 'appoggia' }, no: { posa: 'appoggia' }, varianti: [{ si: { x: -32.6, y: 0, z: 10.0, r: -Math.PI / 2 }, no: { x: -33.4, y: 0, z: 10.0, r: Math.PI / 2 }, sugg: T_('Alla testata guarda chi posa i segnali: vede i veicoli in arrivo?') }],
        correggi: (op, p, P) => [{ tipo: 'posa', posa: 'fermo', dur: 0.8, verso: p.r }, { tipo: 'vai', a: P(p.x, p.y, p.z), vel: 0.8 }, { tipo: 'posa', posa: 'appoggia', dur: 0.4, verso: p.r }] }
    ],
    fissi: [{ chi: 'giorgio', x: 14.6, y: 0, z: 10.8, r: -2.4, posa: 'fermo', elmetto: false, regola: 'R49', livello: 'Avanzato' }]
  };
})();
