/* Cantiere VR · Ogni gesto conta
   Scena: palazzina, ponteggio, copertura con linea vita e lucernario, montacarichi, deposito.
   Le parti fisse sono unite in poche mesh per tenere bassi i draw call sul Quest. */
(function () {
  'use strict';
  const CVR = window.CVR;
  const THREE = window.THREE;
  const S = (CVR.S = {});

  /* ---------- costanti del cantiere (metri) ---------- */
  const E = { x0: -7, x1: 7, z0: -5, z1: 5, h: 8.0 };       // palazzina
  const PEND = 0.32, COLMO = E.h + 5 * PEND, SPORTO = 0.45;  // falda al 32%, colmo a 9,6 m
  const P = { zIn: 5.55, zOut: 6.45, zMens: 5.2, x0: -7.2, camp: 1.8, n: 8, liv: [2.0, 4.0, 6.0, 8.0] };
  const ACC = { x: 4.5 };                                    // accesso alla copertura dall'ultimo impalcato
  S.E = E; S.P = P; S.ACC = ACC; S.COLMO = COLMO;
  S.yTetto = (z) => COLMO - PEND * Math.abs(z) + 0.06;      // piano di calpestio della falda
  S.livelli = { terra: 0, L1: 2.0, L2: 4.0, L3: 6.0, L4: 8.0 };

  /* ---------- texture disegnate al volo ---------- */
  function tela(w, h, fn) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    fn(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    return t;
  }
  function rumore(ctx, w, h, n, col, a) {
    ctx.fillStyle = col;
    for (let i = 0; i < n; i++) { ctx.globalAlpha = Math.random() * a; ctx.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 2 + Math.random() * 3); }
    ctx.globalAlpha = 1;
  }
  const TX = {};
  function texture() {
    TX.tegole = tela(256, 256, (c, w, h) => {
      c.fillStyle = '#ad5230'; c.fillRect(0, 0, w, h);
      for (let r = 0; r < 8; r++) {
        const y = r * 32;
        for (let k = 0; k < 8; k++) {
          const x = k * 32 + (r % 2) * 16;
          const g = c.createLinearGradient(x, y, x + 32, y);
          g.addColorStop(0, '#9b4627'); g.addColorStop(0.5, '#c4643a'); g.addColorStop(1, '#94401f');
          c.fillStyle = g; c.fillRect(x, y, 31, 30); c.fillRect(x - 256, y, 31, 30);
        }
        c.fillStyle = 'rgba(40,15,5,0.45)'; c.fillRect(0, y + 28, w, 4);
      }
      rumore(c, w, h, 900, '#3a1a0c', 0.25);
    });
    TX.terra = tela(256, 256, (c, w, h) => { c.fillStyle = '#9a8e79'; c.fillRect(0, 0, w, h); rumore(c, w, h, 2600, '#5e5546', 0.5); rumore(c, w, h, 1200, '#d8ccb4', 0.4); });
    TX.asfalto = tela(256, 256, (c, w, h) => { c.fillStyle = '#4b4e53'; c.fillRect(0, 0, w, h); rumore(c, w, h, 3000, '#22252a', 0.5); rumore(c, w, h, 900, '#8a8d92', 0.35); });
    TX.intonaco = tela(256, 256, (c, w, h) => { c.fillStyle = '#e7dcc7'; c.fillRect(0, 0, w, h); rumore(c, w, h, 1600, '#b7a98f', 0.18); });
    TX.legno = tela(128, 128, (c, w, h) => {
      c.fillStyle = '#b48a55'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(60,35,10,0.5)'; c.fillRect(0, i * 32 + 30, w, 2); }
      rumore(c, w, h, 500, '#6d4c26', 0.3);
    });
    TX.rete = tela(128, 128, (c, w, h) => {
      c.clearRect(0, 0, w, h); c.strokeStyle = '#e8711a'; c.lineWidth = 7;
      for (let i = -128; i < 256; i += 26) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 64, h); c.stroke(); c.beginPath(); c.moveTo(i + 64, 0); c.lineTo(i, h); c.stroke(); }
    });
    TX.finestre = tela(256, 256, (c, w, h) => {
      c.fillStyle = '#d9cfbd'; c.fillRect(0, 0, w, h);
      for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { c.fillStyle = '#4a5560'; c.fillRect(k * 64 + 18, r * 64 + 14, 28, 36); c.fillStyle = '#ffffff'; c.fillRect(k * 64 + 16, r * 64 + 50, 32, 4); }
    });
    TX.cartello = tela(512, 384, (c, w, h) => {
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#E8711A'; c.fillRect(0, 0, w, 64);
      c.fillStyle = '#ffffff'; c.font = '800 38px Montserrat, Arial'; c.fillText('CANTIERE', 24, 46);
      c.fillStyle = '#1F3864'; c.font = '800 34px Montserrat, Arial'; c.fillText('Ristrutturazione palazzina', 24, 120);
      c.font = '600 26px Montserrat, Arial'; c.fillText('Rifacimento della copertura', 24, 160);
      c.fillStyle = '#4a4f57'; c.font = '500 22px Montserrat, Arial';
      ['Impresa esecutrice: Edilizia Esempio', 'Direttore dei lavori: —', 'Coordinatore sicurezza: —', 'Inizio lavori: martedì, ore 7:30'].forEach((t, i) => c.fillText(t, 24, 214 + i * 36));
    });
  }

  /* ---------- accumulatori di geometria per colore ---------- */
  const lotti = {};
  function aggiungi(chiave, geo) { (lotti[chiave] = lotti[chiave] || []).push(geo); }
  function colora(geo, hex) {
    const c = new THREE.Color(hex); c.convertSRGBToLinear();
    const n = geo.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return geo;
  }
  function scatola(w, h, d, x, y, z, col, rx, ry, rz) {
    const g = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(m);
    return colora(g, col);
  }
  function tubo(a, b, r, col, seg) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const len = va.distanceTo(vb);
    const g = new THREE.CylinderGeometry(r, r, len, seg || 6, 1, true);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
    g.applyMatrix4(new THREE.Matrix4().compose(va.clone().add(vb).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
    return colora(g, col);
  }
  function unisci(chiave, mat) {
    const geos = lotti[chiave]; if (!geos || !geos.length) return null;
    geos.forEach((g) => { if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); });
    const m = THREE.BufferGeometryUtils.mergeGeometries(geos, false);
    const mesh = new THREE.Mesh(m, mat);
    mesh.matrixAutoUpdate = false; mesh.updateMatrix();
    lotti[chiave] = [];
    return mesh;
  }
  const matVC = () => new THREE.MeshLambertMaterial({ vertexColors: true });

  /* ---------- entità invisibili: superfici per il teletrasporto, ostacoli, zone cliccabili ---------- */
  S.nav = []; S.ostacoli = []; S.zone = {};
  function entita(mesh, classe, dati) {
    const el = document.createElement('a-entity');
    if (classe) classe.split(' ').forEach((c) => el.classList.add(c));
    el.setObject3D('mesh', mesh);
    if (dati) Object.assign(el.dataset, dati);
    CVR.scena.appendChild(el);
    return el;
  }
  const matInvisibile = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
  function navPiano(livello, x0, x1, z0, z1, y0, y1) {
    // piano (anche inclinato lungo z) per il teletrasporto
    const g = new THREE.BufferGeometry();
    const v = new Float32Array([x0, y0, z0, x1, y0, z0, x1, y1, z1, x0, y1, z1]);
    g.setAttribute('position', new THREE.BufferAttribute(v, 3)); g.setIndex([0, 2, 1, 0, 3, 2]); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); }
    const mesh = new THREE.Mesh(g, matInvisibile);
    mesh.userData.livello = livello;
    S.nav.push(mesh);
    entita(mesh, 'nav', { livello });
    return mesh;
  }
  function ostacolo(w, h, d, x, y, z, rx) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matInvisibile);
    mesh.position.set(x, y, z); if (rx) mesh.rotation.x = rx; mesh.updateMatrixWorld();
    S.ostacoli.push(mesh);
    entita(mesh, 'solido');
    return mesh;
  }
  function zona(id, w, h, d, x, y, z, rx, genitore) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matInvisibile);
    const el = document.createElement('a-entity');
    el.classList.add('clic'); el.dataset.zona = id;
    el.setObject3D('mesh', mesh);
    el.object3D.position.set(x, y, z); if (rx) el.object3D.rotation.x = rx;
    (genitore || CVR.scena).appendChild(el);
    el.addEventListener('click', () => CVR.Gioco && CVR.Gioco.zonaCliccata(id, el));
    (S.zone[id] = S.zone[id] || []).push(el);
    return el;
  }
  S.zona = zona;
  S.attivaZone = function (attive) {
    Object.entries(S.zone).forEach(([id, els]) => els.forEach((el) => {
      if (attive) el.classList.add('clic'); else el.classList.remove('clic');
    }));
  };

  /* ---------- costruzione ---------- */
  S.costruisci = function () {
    texture();
    const root = CVR.scena.object3D;
    const aggiungiMesh = (m) => { root.add(m); return m; };

    // cielo
    const cieloG = new THREE.SphereGeometry(190, 24, 12);
    const cc = new Float32Array(cieloG.attributes.position.count * 3);
    const alto = new THREE.Color('#7fb0dc').convertSRGBToLinear(), basso = new THREE.Color('#e9eff4').convertSRGBToLinear();
    for (let i = 0; i < cieloG.attributes.position.count; i++) {
      const t = Math.max(0, Math.min(1, cieloG.attributes.position.getY(i) / 120));
      const c = basso.clone().lerp(alto, Math.pow(t, 0.6)); cc.set([c.r, c.g, c.b], i * 3);
    }
    cieloG.setAttribute('color', new THREE.BufferAttribute(cc, 3));
    aggiungiMesh(new THREE.Mesh(cieloG, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })));

    // luci
    root.add(new THREE.HemisphereLight(0xe8f1ff, 0x86745c, 1.05));
    const sole = new THREE.DirectionalLight(0xfff1dc, 1.35); sole.position.set(-12, 22, 18); root.add(sole);

    // terreno e strada
    TX.terra.repeat.set(30, 30);
    const terra = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshLambertMaterial({ map: TX.terra }));
    terra.rotation.x = -Math.PI / 2; aggiungiMesh(terra);
    TX.asfalto.repeat.set(30, 3);
    const strada = new THREE.Mesh(new THREE.PlaneGeometry(120, 8), new THREE.MeshLambertMaterial({ map: TX.asfalto }));
    strada.rotation.x = -Math.PI / 2; strada.position.set(0, 0.01, 18.5); aggiungiMesh(strada);
    aggiungi('vari', scatola(120, 0.15, 1.6, 0, 0.075, 13.8, '#b9b4aa'));  // marciapiede

    // palazzina: muri intonacati
    TX.intonaco.repeat.set(3, 2);
    const muri = new THREE.Mesh(new THREE.BoxGeometry(14, 8, 10), new THREE.MeshLambertMaterial({ map: TX.intonaco }));
    muri.position.set(0, 4, 0); aggiungiMesh(muri);
    ostacolo(14, 8, 10, 0, 4, 0);
    // timpani
    const forma = new THREE.Shape(); forma.moveTo(-5, 0); forma.lineTo(5, 0); forma.lineTo(0, 1.6); forma.lineTo(-5, 0);
    [-7, 6.75].forEach((x) => {
      const g = new THREE.ExtrudeGeometry(forma, { depth: 0.25, bevelEnabled: false });
      g.rotateY(Math.PI / 2); g.translate(x, E.h, 0);
      aggiungi('muri', colora(g, '#e3d7c0'));
    });
    // finestre, marcapiani, zoccolo, portone
    [[5.03, 0], [-5.03, Math.PI]].forEach(([z, ry]) => {
      [-5, -2.5, 0, 2.5, 5].forEach((x) => [1.35, 4.0, 6.65].forEach((y, fl) => {
        if (fl === 0 && x === 0 && z > 0) { aggiungi('vari', scatola(1.5, 2.3, 0.08, x, 1.15, z, '#5a3b22')); return; }
        aggiungi('vari', scatola(1.15, 1.35, 0.06, x, y, z, '#3d4a57', 0, ry));
        aggiungi('vari', scatola(1.35, 0.08, 0.2, x, y - 0.72, z + Math.sign(z) * 0.05, '#f1eee8'));
      }));
    });
    [[7.03, Math.PI / 2], [-7.03, -Math.PI / 2]].forEach(([x, ry]) => [-2.5, 2.5].forEach((z) => [1.35, 4.0, 6.65].forEach((y) => aggiungi('vari', scatola(1.15, 1.35, 0.06, x, y, z, '#3d4a57', 0, ry)))));
    [2.67, 5.33].forEach((y) => aggiungi('vari', scatola(14.2, 0.14, 10.2, 0, y, 0, '#d8ccb6')));
    aggiungi('vari', scatola(14.1, 0.5, 10.1, 0, 0.25, 0, '#a99c86'));
    aggiungi('vari', scatola(14.3, 0.16, 10.3, 0, E.h - 0.08, 0, '#cfc2aa'));   // cornicione

    // copertura a falde con tegole
    const lungF = Math.hypot(5 + SPORTO, (5 + SPORTO) * PEND), ang = Math.atan(PEND);
    TX.tegole.repeat.set(14, 5);
    [1, -1].forEach((s) => {
      const g = new THREE.BoxGeometry(14 + 2 * SPORTO, 0.12, lungF);
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: TX.tegole }));
      const zc = s * (5 + SPORTO) / 2, yc = COLMO - PEND * (5 + SPORTO) / 2;
      m.position.set(0, yc, zc); m.rotation.x = s * ang; aggiungiMesh(m);
      ostacolo(14 + 2 * SPORTO, 0.12, lungF, 0, yc, zc, s * ang);
    });
    aggiungi('vari', scatola(14.9, 0.14, 0.34, 0, COLMO + 0.04, 0, '#8c3d22'));  // colmo
    aggiungi('vari', scatola(14.9, 0.14, 0.12, 0, E.h - SPORTO * PEND - 0.02, 5 + SPORTO, '#7b6a55'));  // canale di gronda

    // linea vita sul colmo e linea di accesso dalla gronda
    const yLV = COLMO + 0.48;
    S.lineaVita = { a: new THREE.Vector3(-6, yLV, 0), b: new THREE.Vector3(6, yLV, 0) };
    for (let x = -6; x <= 6.01; x += 3) {
      aggiungi('metallo', tubo([x, COLMO, 0], [x, yLV, 0], 0.035, '#c9ccd1'));
      aggiungi('giallo', scatola(0.16, 0.05, 0.16, x, COLMO + 0.05, 0, '#d9a514'));
    }
    aggiungi('metallo', tubo([-6, yLV, 0], [6, yLV, 0], 0.012, '#e6e8eb', 5));
    const xA = ACC.x + 0.75;
    const anc = new THREE.Vector3(xA, S.yTetto(4.95) + 0.5, 4.95);
    S.ancora = anc;
    S.lineaAccesso = { a: anc.clone(), b: new THREE.Vector3(xA, yLV, 0.05) };
    aggiungi('metallo', tubo([anc.x, S.yTetto(4.95) - 0.02, anc.z], [anc.x, anc.y, anc.z], 0.04, '#c9ccd1'));
    aggiungi('giallo', colora(new THREE.TorusGeometry(0.06, 0.014, 6, 12).translate(anc.x, anc.y + 0.06, anc.z), '#f2b705'));
    aggiungi('metallo', tubo([anc.x, anc.y, anc.z], [xA, yLV, 0.05], 0.013, '#e6e8eb', 5));
    // targa della linea vita
    aggiungi('vari', scatola(0.22, 0.15, 0.02, anc.x + 0.12, anc.y - 0.18, anc.z, '#f4f4f4'));

    // camminamenti sul tetto (tavole ripartitrici)
    TX.legno.repeat.set(1, 6);
    const matLegno = new THREE.MeshLambertMaterial({ map: TX.legno });
    const tavola = (x0, x1, z0, z1) => {
      const len = Math.hypot(z1 - z0, (z1 - z0) * PEND);
      const g = new THREE.BoxGeometry(x1 - x0, 0.04, len);
      const m = new THREE.Mesh(g, matLegno);
      const zc = (z0 + z1) / 2;
      m.position.set((x0 + x1) / 2, S.yTetto(zc) - 0.02 + 0.03, zc); m.rotation.x = ang; aggiungiMesh(m);
    };
    tavola(ACC.x - 0.5, ACC.x + 0.5, 0.55, 5.35);
    tavola(-4.2, ACC.x + 0.5, 0.35, 1.05);
    navPiano('tetto', ACC.x - 0.5, ACC.x + 0.5, 0.55, 5.35, S.yTetto(0.55) + 0.02, S.yTetto(5.35) + 0.02);
    navPiano('tetto', -4.2, ACC.x + 0.5, 0.35, 1.05, S.yTetto(0.35) + 0.02, S.yTetto(1.05) + 0.02);

    // lucernario sulla falda (A2), con griglia che compare alla correzione
    const luc = { x: -1.6, z: 2.25 };
    S.lucernario = luc;
    const yL = S.yTetto(luc.z);
    const grpL = new THREE.Group(); grpL.position.set(luc.x, yL, luc.z); grpL.rotation.x = ang; root.add(grpL);
    const cordolo = new THREE.MeshLambertMaterial({ color: 0xdddddd });
    [[0, -0.6, 1.3, 0.1], [0, 0.6, 1.3, 0.1], [-0.6, 0, 0.1, 1.1], [0.6, 0, 0.1, 1.1]].forEach(([x, z, w, d]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), cordolo); m.position.set(x, 0.05, z); grpL.add(m);
    });
    const vetro = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 1.1), new THREE.MeshLambertMaterial({ color: 0x9fc6de, transparent: true, opacity: 0.55 }));
    vetro.position.y = 0.06; grpL.add(vetro);
    const griglia = new THREE.Group();
    const matGr = new THREE.MeshLambertMaterial({ color: 0x5c6670 });
    for (let i = -5; i <= 5; i++) {
      const a = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.025, 0.025), matGr); a.position.set(0, 0.17, i * 0.115); griglia.add(a);
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 1.34), matGr); b.position.set(i * 0.12, 0.17, 0); griglia.add(b);
    }
    griglia.visible = false; grpL.add(griglia);
    S.grigliaLucernario = griglia;

    // ponteggio
    const tubi = '#9ea6ae', tavole = '#8b97a3', fermapiede = '#e0aa16';
    const xs = []; for (let i = 0; i <= P.n; i++) xs.push(P.x0 + i * P.camp);
    xs.forEach((x) => {
      aggiungi('ponteggio', tubo([x, 0, P.zOut], [x, 9.25, P.zOut], 0.026, tubi));
      aggiungi('ponteggio', tubo([x, 0, P.zIn], [x, 8.15, P.zIn], 0.026, tubi));
      aggiungi('legno', scatola(0.22, 0.05, 1.3, x, 0.025, (P.zIn + P.zOut) / 2, '#8a6a42'));
      aggiungi('ponteggio', scatola(0.14, 0.02, 0.14, x, 0.06, P.zOut, '#6f777e'));
      aggiungi('ponteggio', scatola(0.14, 0.02, 0.14, x, 0.06, P.zIn, '#6f777e'));
    });
    S.fixA1 = [];
    const bayA1 = { liv: 1, i: 3 }, bayA4 = { liv: 2, i: 5 };
    P.liv.forEach((y, li) => {
      // correnti di piano e traversi
      aggiungi('ponteggio', tubo([P.x0, y - 0.05, P.zOut], [P.x0 + P.n * P.camp, y - 0.05, P.zOut], 0.024, tubi));
      aggiungi('ponteggio', tubo([P.x0, y - 0.05, P.zIn], [P.x0 + P.n * P.camp, y - 0.05, P.zIn], 0.024, tubi));
      xs.forEach((x) => aggiungi('ponteggio', tubo([x, y - 0.06, li < 3 ? P.zMens : P.zIn], [x, y - 0.06, P.zOut], 0.022, tubi)));
      for (let i = 0; i < P.n; i++) {
        const xa = xs[i], xb = xs[i + 1], xc = (xa + xb) / 2;
        const botola = i === 0;
        aggiungi('ponteggio', scatola(1.77, 0.05, 0.88, xc, y - 0.025, (P.zIn + P.zOut) / 2, botola ? '#6d7883' : tavole));
        if (li < 3) aggiungi('ponteggio', scatola(1.77, 0.05, 0.34, xc, y - 0.025, (P.zMens + P.zIn) / 2, tavole));
        // parapetto esterno: corrente superiore, intermedio, fermapiede
        const mancante = li === bayA1.liv && i === bayA1.i;
        aggiungi('ponteggio', tubo([xa, y + 1.0, P.zOut], [xb, y + 1.0, P.zOut], 0.024, tubi));
        if (li === 3) aggiungi('ponteggio', tubo([xa, y + 1.2, P.zOut], [xb, y + 1.2, P.zOut], 0.024, tubi));
        const inter = tubo([xa, y + 0.5, P.zOut], [xb, y + 0.5, P.zOut], 0.024, tubi);
        const piede = scatola(1.78, 0.15, 0.03, xc, y + 0.075, P.zOut + 0.02, fermapiede);
        if (mancante) { S.fixA1.push(inter, piede); } else { aggiungi('ponteggio', inter); aggiungi('ponteggio', piede); }
        // diagonali sul fronte
        if (i === 1 || i === 6) aggiungi('ponteggio', tubo([xa, y - 2.0 + 0.05, P.zOut + 0.05], [xb, y - 0.05, P.zOut + 0.05], 0.022, tubi));
      }
      // testate
      [P.x0, P.x0 + P.n * P.camp].forEach((x) => {
        aggiungi('ponteggio', tubo([x, y + 1.0, P.zIn], [x, y + 1.0, P.zOut], 0.024, tubi));
        aggiungi('ponteggio', tubo([x, y + 0.5, P.zIn], [x, y + 0.5, P.zOut], 0.024, tubi));
        aggiungi('ponteggio', scatola(0.03, 0.15, 0.9, x + (x < 0 ? -0.02 : 0.02), y + 0.075, (P.zIn + P.zOut) / 2, fermapiede));
      });
      // scala interna nella prima campata
      const y0 = y - 2.0;
      const xL = P.x0 + 0.55;
      [P.zIn + 0.2, P.zIn + 0.62].forEach((z) => aggiungi('ponteggio', tubo([xL + 0.55, y0, z], [xL, y + 0.95, z], 0.02, '#c7a020')));
      for (let k = 1; k < 10; k++) {
        const t = k / 10; const xx = xL + 0.55 * (1 - t) - 0.0, yy = y0 + (y + 0.95 - y0) * t;
        aggiungi('ponteggio', tubo([xx, yy, P.zIn + 0.2], [xx, yy, P.zIn + 0.62], 0.014, '#c7a020'));
      }
      // superfici per il teletrasporto
      navPiano('L' + (li + 1), P.x0, P.x0 + P.n * P.camp, li < 3 ? P.zMens : P.zIn, P.zOut, y, y);
      ostacolo(P.n * P.camp, 0.05, P.zOut - P.zMens, 0, y - 0.025, (P.zMens + P.zOut) / 2);
    });
    // parti del parapetto mancante (A1), mostrate alla correzione
    const fixG = THREE.BufferGeometryUtils.mergeGeometries(S.fixA1.map((g) => { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return g; }), false);
    S.meshFixA1 = new THREE.Mesh(fixG, matVC()); S.meshFixA1.visible = false; root.add(S.meshFixA1);
    S.bayA1 = { x0: xs[bayA1.i], x1: xs[bayA1.i + 1], y: P.liv[bayA1.liv] };

    // materiale accatastato sul terzo impalcato (A4)
    const pila = new THREE.Group();
    const yP = P.liv[bayA4.liv];
    const xP = (xs[bayA4.i] + xs[bayA4.i + 1]) / 2;
    const matMat = new THREE.MeshLambertMaterial({ color: 0xb25a36 });
    const matSacco = new THREE.MeshLambertMaterial({ color: 0xd8d2c4 });
    for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.26), matMat); m.position.set(-0.5 + k * 0.46, 0.1 + r * 0.21, 0); pila.add(m);
    }
    for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.35), matSacco); s.position.set(0.55, 0.07 + k * 0.15, 0.15); s.rotation.y = 0.2 * k; pila.add(s); }
    const tegP = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.32), new THREE.MeshLambertMaterial({ color: 0xa04a28 })); tegP.position.set(-0.2, 0.22, 0.3); pila.add(tegP);
    pila.position.set(xP, yP, (P.zIn + P.zOut) / 2 - 0.05); root.add(pila);
    S.pilaA4 = pila;

    // montacarichi a cremagliera (decorativo, con cancelli di piano chiusi)
    const xM = 8.25, zM = 6.9;
    aggiungi('giallo', scatola(0.42, 10.6, 0.42, xM, 5.3, zM, '#d9a514'));
    for (let y = 0.5; y < 10.5; y += 0.6) aggiungi('ponteggio', scatola(0.44, 0.04, 0.44, xM, y, zM, '#6f777e'));
    aggiungi('vari', scatola(1.3, 0.1, 1.2, xM - 0.85, 0.35, zM - 0.4, '#5a6470'));
    aggiungi('vari', scatola(1.3, 1.1, 0.05, xM - 0.85, 0.95, zM + 0.2, '#e0aa16'));
    [P.liv[1], P.liv[3]].forEach((y) => {
      aggiungi('giallo', scatola(0.05, 1.1, 0.9, P.x0 + P.n * P.camp + 0.25, y + 0.55, (P.zIn + P.zOut) / 2, '#e0aa16'));
      aggiungi('ponteggio', scatola(0.6, 0.05, 0.9, P.x0 + P.n * P.camp + 0.25 + 0.3, y - 0.025, (P.zIn + P.zOut) / 2, tavole));
    });
    ostacolo(0.42, 10.6, 0.42, xM, 5.3, zM);

    // deposito materiali, baracca, cassone
    const palletti = [[7.4, 9.0], [8.6, 9.0], [7.9, 10.4]];
    palletti.forEach(([x, z], i) => {
      aggiungi('legno', scatola(1.0, 0.14, 1.0, x, 0.07, z, '#9b7a4f'));
      aggiungi('vari', scatola(0.9, 0.55 + i * 0.15, 0.9, x, 0.14 + (0.55 + i * 0.15) / 2, z, i === 2 ? '#a54c29' : '#b8613a'));
    });
    aggiungi('vari', scatola(2.4, 2.5, 6.0, -8.9, 1.25, 8.6, '#d7dce1'));
    aggiungi('vari', scatola(2.5, 0.12, 6.1, -8.9, 2.56, 8.6, '#8d959e'));
    aggiungi('vari', scatola(0.05, 2.0, 0.9, -7.68, 1.0, 9.6, '#5a6470'));
    aggiungi('vari', scatola(3.6, 1.1, 1.8, -6.0, 0.55, -6.6, '#2f6f9f'));
    ostacolo(2.4, 2.5, 6.0, -8.9, 1.25, 8.6);

    // postazione DPI all'ingresso
    aggiungi('legno', scatola(1.2, 0.06, 0.55, -2.3, 1.0, 11.0, '#9b7a4f'));
    [[-2.85, 10.8], [-1.75, 10.8], [-2.85, 11.2], [-1.75, 11.2]].forEach(([x, z]) => aggiungi('metallo', tubo([x, 0, z], [x, 1.0, z], 0.02, '#8a9097')));
    aggiungi('metallo', tubo([-1.6, 0, 11.0], [-1.6, 1.75, 11.0], 0.02, '#8a9097'));
    aggiungi('metallo', tubo([-1.6, 1.75, 11.0], [-1.35, 1.75, 11.0], 0.015, '#8a9097'));

    // recinzione con rete arancione
    TX.rete.repeat.set(1, 1);
    const matRete = new THREE.MeshLambertMaterial({ map: TX.rete, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide });
    const tratti = [[-11, 12.6, -1.4, 12.6], [1.4, 12.6, 11, 12.6], [11, 12.6, 11, -8], [11, -8, -11, -8], [-11, -8, -11, 12.6]];
    const geosRete = [];
    tratti.forEach(([xa, za, xb, zb]) => {
      const len = Math.hypot(xb - xa, zb - za);
      const g = new THREE.PlaneGeometry(len, 1.9);
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { uv.setX(i, uv.getX(i) * len / 0.8); uv.setY(i, uv.getY(i) * 1.9 / 0.8); }
      g.rotateY(-Math.atan2(zb - za, xb - xa)); g.translate((xa + xb) / 2, 0.95, (za + zb) / 2);
      geosRete.push(g);
      const n = Math.ceil(len / 3.5);
      for (let k = 0; k <= n; k++) {
        const x = xa + (xb - xa) * k / n, z = za + (zb - za) * k / n;
        aggiungi('metallo', tubo([x, 0, z], [x, 2.0, z], 0.022, '#8a9097'));
        aggiungi('vari', scatola(0.6, 0.12, 0.25, x, 0.06, z, '#6c6f73'));
      }
    });
    aggiungiMesh(new THREE.Mesh(THREE.BufferGeometryUtils.mergeGeometries(geosRete), matRete));
    // cartello di cantiere
    const cart = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshLambertMaterial({ map: TX.cartello }));
    cart.position.set(2.6, 1.6, 12.66); aggiungiMesh(cart);
    aggiungi('metallo', tubo([1.9, 0, 12.7], [1.9, 2.2, 12.7], 0.03, '#8a9097'));
    aggiungi('metallo', tubo([3.3, 0, 12.7], [3.3, 2.2, 12.7], 0.03, '#8a9097'));

    // palazzi vicini e alberi
    const matFin = new THREE.MeshLambertMaterial({ map: TX.finestre });
    [[-26, -12, 12, 14, 10], [24, -10, 14, 11, 12], [-30, 18, 10, 9, 14], [28, 22, 12, 12, 12], [0, -32, 22, 16, 10]].forEach(([x, z, w, h, d]) => {
      const g = new THREE.BoxGeometry(w, h, d);
      const m = new THREE.Mesh(g, matFin); m.position.set(x, h / 2, z); aggiungiMesh(m);
    });
    [[-15, 3], [-16, 10], [15, 1], [16, 9], [-14, -12], [13, -13]].forEach(([x, z]) => {
      aggiungi('legno', scatola(0.25, 2.2, 0.25, x, 1.1, z, '#6b4b2e'));
      aggiungi('verde', colora(new THREE.IcosahedronGeometry(1.6, 0).translate(x, 3.2, z), '#4f7a3a'));
    });

    // unione per materiale
    aggiungiMesh(unisci('ponteggio', matVC()));
    aggiungiMesh(unisci('vari', matVC()));
    aggiungiMesh(unisci('muri', matVC()));
    aggiungiMesh(unisci('metallo', matVC()));
    aggiungiMesh(unisci('giallo', matVC()));
    aggiungiMesh(unisci('legno', matVC()));
    aggiungiMesh(unisci('verde', matVC()));

    // superficie a terra per il teletrasporto (dentro e davanti alla recinzione)
    navPiano('terra', -10.8, 10.8, 5.4, 16.5, 0, 0);
    navPiano('terra', -10.8, -7.2, -7.8, 5.4, 0, 0);
    navPiano('terra', 7.2, 10.8, -7.8, 5.4, 0, 0);
    ostacolo(120, 0.02, 120, 0, -0.01, 0);

    // zone cliccabili del giro (anomalie e elementi in regola)
    const zP = P.zOut + 0.02;
    P.liv.slice(0, 3).forEach((y, li) => {
      for (let i = 0; i < P.n; i++) {
        const xc = (xs[i] + xs[i + 1]) / 2;
        const id = (li === bayA1.liv && i === bayA1.i) ? 'A1' : 'R1';
        zona(id, 1.75, 1.15, 0.22, xc, y + 0.55, zP);
      }
    });
    zona('A4', 1.7, 1.0, 0.95, xP, yP + 0.5, (P.zIn + P.zOut) / 2);
    zona('A2', 1.5, 0.5, 1.5, luc.x, yL + 0.15, luc.z, ang);
    [P.liv[1], P.liv[3]].forEach((y) => zona('R3', 0.25, 1.15, 0.95, P.x0 + P.n * P.camp + 0.25, y + 0.55, (P.zIn + P.zOut) / 2));

    // effetto di evidenziazione
    S.anello = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.03, 8, 32), new THREE.MeshBasicMaterial({ color: 0xE8711A, transparent: true, fog: false }));
    S.anello.visible = false; root.add(S.anello);

    // punti notevoli
    S.punti = {
      partenza: new THREE.Vector3(0, 0, 15.6),
      dpi: new THREE.Vector3(-2.3, 0, 11.9),
      baseScala: new THREE.Vector3(P.x0 + 0.95, 0, P.zOut + 0.9),
      accesso: new THREE.Vector3(ACC.x - 0.35, P.liv[3], (P.zIn + P.zOut) / 2),
      puntoA: new THREE.Vector3(ACC.x - 0.9, 0, 16.2),
      puntoB: new THREE.Vector3(ACC.x - 1.9, P.liv[3], (P.zIn + P.zOut) / 2),
      tettoBasso: new THREE.Vector3(ACC.x, S.yTetto(4.7), 4.7)
    };
  };

  /* evidenzia un punto con un anello che si allarga (animato dal ciclo della scena, anche nel visore) */
  S.evidenzia = function (pos) {
    const a = S.anello; a.position.copy(pos); a.visible = true; a.scale.setScalar(0.3); a.material.opacity = 1;
    let t = 0;
    const c = new THREE.Vector3();
    CVR.anima((dt) => {
      t += dt / 1400;
      if (t >= 1) { a.visible = false; return false; }
      a.scale.setScalar(0.3 + t * 1.6); a.material.opacity = 1 - t;
      CVR.camera.object3D.getWorldPosition(c); a.lookAt(c);
      return true;
    });
  };
})();
