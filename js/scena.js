/* Cantiere VR · Ogni gesto conta
   Scena: palazzina in ristrutturazione, ponteggio a telai, copertura in coppi con linea vita e lucernario,
   montacarichi, deposito, quartiere e colline umbre sullo sfondo.
   Le parti fisse sono unite per materiale (pochi draw call sul Quest); le ombre del sole sono calcolate una volta. */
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
  const SOLE = new THREE.Vector3(-0.55, 0.45, 0.70).normalize();   // sole del mattino, davanti alla facciata

  /* ---------- texture: file generati + qualche disegno al volo ---------- */
  const TX = {};
  const FILE_TX = ['intonaco.jpg', 'zoccolo.jpg', 'coppi.jpg', 'impalcato.jpg', 'legno.jpg', 'ghiaia.jpg', 'asfalto.jpg',
    'marciapiede.jpg', 'erba.jpg', 'persiana.jpg', 'facciata1.jpg', 'facciata2.jpg', 'lamiera.jpg', 'cielo.jpg', 'colline.webp', 'terra.jpg', 'calcestruzzo.jpg'];
  S.caricaTexture = function () {
    const loader = new THREE.TextureLoader();
    const aniso = Math.min(8, (CVR.scena.renderer && CVR.scena.renderer.capabilities.getMaxAnisotropy()) || 4);
    return Promise.all(FILE_TX.map((f) => new Promise((ok) => {
      loader.load('img/tex/' + f, (t) => {
        t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso;
        TX[f.split('.')[0]] = t; ok();
      }, undefined, () => {   // file mancante: tinta neutra, il gioco funziona lo stesso
        const c = document.createElement('canvas'); c.width = c.height = 4;
        const x = c.getContext('2d'); x.fillStyle = '#cccccc'; x.fillRect(0, 0, 4, 4);
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; TX[f.split('.')[0]] = t; ok();
      });
    })));
  };
  function tela(w, h, fn) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    fn(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    return t;
  }
  function textureDisegnate() {
    TX.rete = tela(256, 256, (c, w, h) => {
      // rete arancione da cantiere: maglie ovali più larghe che alte, fili sottili (si ripete senza giunte)
      c.clearRect(0, 0, w, h); c.strokeStyle = '#ef7a1c'; c.lineWidth = 7;
      for (let i = -2 * w; i <= w; i += 32) {
        c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 2 * w, h); c.stroke();
        c.beginPath(); c.moveTo(i + 2 * w, 0); c.lineTo(i, h); c.stroke();
      }
    });
    TX.vetro = tela(64, 128, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9fb7c9'); g.addColorStop(0.45, '#56697a'); g.addColorStop(1, '#2b3540');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.globalAlpha = 0.25; c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(0, 40); c.lineTo(w, 10); c.lineTo(w, 30); c.lineTo(0, 60); c.fill();
    });
    let penna = null; const cartello = (c, w, h) => {
      c.textAlign = 'left'; c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#E8711A'; c.fillRect(0, 0, w, 90);
      c.fillStyle = '#ffffff'; c.font = '800 54px Montserrat, Arial'; c.fillText('CANTIERE', 34, 65);
      c.fillStyle = '#1F3864'; c.font = '800 44px Montserrat, Arial'; c.fillText('Ristrutturazione palazzina', 34, 154); c.font = '600 34px Montserrat, Arial'; c.fillText('Rifacimento della copertura', 34, 200);
      c.fillStyle = '#4a4f57'; c.font = '500 29px Montserrat, Arial'; ['Impresa esecutrice: Edilizia Esempio', 'Capocantiere: Rosa', 'Coordinatore sicurezza: in fase di esecuzione', 'Orario: 7:30 - 12:30 · 13:30 - 16:30'].forEach((t, i) => c.fillText(t, 34, 250 + i * 42));
      c.fillStyle = '#d5dbe2'; c.fillRect(34, 402, w - 68, 3); CVR.SitoComune.marchio(c, 34, 414, w - 68, 146);
    };
    TX.cartello = tela(768, 576, (c, w, h) => { penna = [c, w, h]; cartello(c, w, h); }); CVR.SitoComune.conLogo(TX.cartello, () => cartello(...penna));
    // cartelli di sicurezza all'ingresso: obbligo del casco, obbligo dell'imbracatura, divieto ai non addetti
    TX.segnali = tela(768, 256, (c, w, h) => {
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
      c.lineCap = 'round'; c.lineJoin = 'round';
      const etichetta = (cx, righe) => {
        // il testo resta dentro il cartello: la dimensione scende se la riga è lunga
        c.font = '700 22px Montserrat, Arial';
        const largo = Math.max(...righe.map((t) => c.measureText(t).width)), fs = Math.min(22, 22 * 200 / largo);
        c.fillStyle = '#1d2024'; c.font = `700 ${fs}px Montserrat, Arial`; c.textAlign = 'center';
        righe.forEach((t, i) => c.fillText(t, cx, 200 + i * 26)); c.textAlign = 'left';
      };
      const tondo = (cx, colore) => { c.fillStyle = colore; c.beginPath(); c.arc(cx, 96, 74, 0, Math.PI * 2); c.fill(); };
      const arto = (pts, spess) => { c.lineWidth = spess; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); };
      // 1. casco
      tondo(128, '#1565c0'); c.fillStyle = '#ffffff';
      c.beginPath(); c.ellipse(128, 112, 50, 46, 0, Math.PI, 0); c.fill();
      c.beginPath(); c.roundRect(64, 108, 128, 14, 7); c.fill();
      c.fillStyle = '#1565c0'; c.fillRect(124, 66, 8, 42);
      etichetta(128, ['CASCO']);
      // 2. imbracatura (persona con cinghie e cordino agganciato in alto) oppure, dove non si lavora in quota, gilet ad alta visibilità
      const x2 = 384; tondo(x2, '#1565c0'); c.strokeStyle = '#ffffff'; c.fillStyle = '#ffffff';
      if (CVR.Cantiere && CVR.Cantiere.abito) {
        c.beginPath(); c.moveTo(x2 - 38, 50); c.lineTo(x2 - 16, 42); c.lineTo(x2, 72); c.lineTo(x2 + 16, 42); c.lineTo(x2 + 38, 50); c.lineTo(x2 + 32, 82); c.lineTo(x2 + 38, 148); c.lineTo(x2 - 38, 148); c.lineTo(x2 - 32, 82); c.closePath(); c.fill();
        c.strokeStyle = '#1565c0'; arto([x2, 74, x2, 148], 4); arto([x2 - 34, 104, x2 + 34, 104], 7); arto([x2 - 36, 126, x2 + 36, 126], 7);
        etichetta(x2, ['ALTA', 'VISIBILITÀ']);
      } else {
      c.beginPath(); c.arc(x2 - 4, 52, 13, 0, Math.PI * 2); c.fill();
      arto([x2 - 4, 72, x2 - 4, 118], 26);
      arto([x2 - 14, 120, x2 - 20, 158], 12); arto([x2 + 6, 120, x2 + 12, 158], 12);
      arto([x2 - 18, 78, x2 - 30, 112], 10); arto([x2 + 10, 78, x2 + 22, 108], 10);
      c.strokeStyle = '#1565c0'; arto([x2 - 16, 74, x2 + 8, 116], 4); arto([x2 + 8, 74, x2 - 16, 116], 4); arto([x2 - 17, 120, x2 + 9, 120], 4);
      c.strokeStyle = '#ffffff'; arto([x2 + 6, 74, x2 + 30, 40, x2 + 42, 40], 4);
      c.lineWidth = 4; c.beginPath(); c.arc(x2 + 48, 40, 7, 0, Math.PI * 2); c.stroke();
      etichetta(x2, ['IMBRACATURA', 'E CORDINO']);
      }
      // 3. divieto di accesso ai non addetti: pedone barrato
      const x3 = 636; tondo(x3, '#ffffff'); c.strokeStyle = '#1d2024'; c.fillStyle = '#1d2024';
      c.beginPath(); c.arc(x3 + 4, 50, 12, 0, Math.PI * 2); c.fill();
      arto([x3 + 2, 70, x3 - 4, 112], 16);
      arto([x3 - 4, 112, x3 - 22, 134, x3 - 30, 156], 10); arto([x3 - 4, 112, x3 + 10, 134, x3 + 26, 152], 10);
      arto([x3, 76, x3 - 20, 98], 8); arto([x3 + 2, 76, x3 + 22, 96], 8);
      c.strokeStyle = '#c62828'; c.lineWidth = 15; c.beginPath(); c.arc(x3, 96, 66, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.moveTo(x3 - 47, 49); c.lineTo(x3 + 47, 143); c.stroke();
      etichetta(x3, ['VIETATO L\'ACCESSO', 'AI NON ADDETTI']);
    });
  }

  /* ---------- lotti di geometria per materiale, con UV in metri e tinta per vertice ---------- */
  const lotti = {};
  const tmpN = new THREE.Vector3();
  function uvMondo(g, su, sv) {
    const p = g.attributes.position, n = g.attributes.normal, n0 = p.count;
    const uv = new Float32Array(n0 * 2);
    for (let i = 0; i < n0; i++) {
      tmpN.set(n.getX(i), n.getY(i), n.getZ(i));
      const ax = Math.abs(tmpN.x), ay = Math.abs(tmpN.y), az = Math.abs(tmpN.z);
      let u, v;
      if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); }
      else if (ax >= az) { u = p.getZ(i); v = p.getY(i); }
      else { u = p.getX(i); v = p.getY(i); }
      uv[i * 2] = u / su; uv[i * 2 + 1] = v / sv;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return g;
  }
  function colora(geo, hex) {
    const c = new THREE.Color(hex); c.convertSRGBToLinear();
    const n = geo.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return geo;
  }
  const LOTTI = {};   // chiave → { mat, su, sv, ombra: [proietta, riceve] }
  function lotto(chiave, mat, su, sv, proietta, riceve) { LOTTI[chiave] = { mat, su, sv, ombra: [proietta !== false, riceve !== false] }; }
  function aggiungi(chiave, geo, tinta) {
    if (geo.index) geo = geo.toNonIndexed();
    const L = LOTTI[chiave];
    if (L && L.su) uvMondo(geo, L.su, L.sv);
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    if (tinta !== null) colora(geo, tinta || '#ffffff');
    (lotti[chiave] = lotti[chiave] || []).push(geo);
  }
  function posa(g, x, y, z, rx, ry, rz) {
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(1, 1, 1)));
    return g;
  }
  const scatola = (w, h, d, x, y, z, rx, ry, rz) => posa(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz);
  function tubo(a, b, r, seg) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const g = new THREE.CylinderGeometry(r, r, va.distanceTo(vb), seg || 6, 1, true);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
    g.applyMatrix4(new THREE.Matrix4().compose(va.clone().add(vb).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
    return g;
  }
  function unisci(chiave, root) {
    const geos = lotti[chiave]; if (!geos || !geos.length) return null;
    const m = THREE.BufferGeometryUtils.mergeGeometries(geos, false);
    const L = LOTTI[chiave];
    const mesh = new THREE.Mesh(m, L.mat);
    mesh.castShadow = L.ombra[0]; mesh.receiveShadow = L.ombra[1];
    mesh.matrixAutoUpdate = false; mesh.updateMatrix();
    lotti[chiave] = [];
    root.add(mesh);
    return mesh;
  }
  const lambert = (o) => new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true }, o));
  const variaz = (hex, k) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, (Math.random() - 0.5) * (k || 0.08)); return '#' + c.getHexString(); };
  /* candidati delle anomalie che cambiano posto: queste parti non entrano nei lotti uniti, le costruisce anomalie.js */
  S.CAND = {
    A1: [{ liv: 1, i: 3 }, { liv: 0, i: 5 }, { liv: 2, i: 1 }],     // campate senza corrente intermedio e fermapiede
    A5: [{ liv: 0, i: 2 }, { liv: 2, i: 6 }, { liv: 1, i: 6 }],     // impalcati con un elemento mancante
    A4: [{ liv: 2, i: 5 }, { liv: 1, i: 1 }, { liv: 2, i: 2 }],     // materiale accatastato
    A6: [[-11, -7.8], [7.8, 11]]                                     // tratti della recinzione sul marciapiede
  };
  const candidato = (lista, li, i) => lista.some((c) => c.liv === li && c.i === i);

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
  /* le ombre del sole si ricalcolano solo quando cambia qualcosa di fisso (anomalie corrette) */
  S.aggiornaOmbre = function () { const r = CVR.scena.renderer; if (r && r.shadowMap.enabled) r.shadowMap.needsUpdate = true; };

  /* ---------- macchine e oggetti rifatti in Blender: un file solo, due materiali, colori e ombre di contatto nei vertici ---------- */
  S.caricaMacchine = async function (nome) {
    try {
      const r = await fetch('modelli/' + nome + '.bin'); if (!r.ok) throw new Error(r.status);
      const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true), man = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n;
      return man.map((d) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, o + d.pos, d.nv * 3), 3));
        const quattro = (Tipo, da) => new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Tipo(b, o + da, d.nv * 4), 4), 3, 0, true);
        g.setAttribute('normal', quattro(Int8Array, d.nor));
        const c = new Float32Array(d.nv * 3), q = new Uint8Array(b, o + d.col, d.nv * 4);
        for (let i = 0; i < d.nv; i++) for (let k = 0; k < 3; k++) c[i * 3 + k] = (q[i * 4 + k] / 255) ** 2;
        g.setAttribute('color', new THREE.BufferAttribute(c, 3));
        g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, o + d.ind, d.ni), 1));
        const m = new THREE.Mesh(g, d.lucido ? new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x4a4a4a }) : new THREE.MeshLambertMaterial({ vertexColors: true }));
        m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = d.lucido ? 'macchine-lucide' : 'macchine'; m.userData.parte = d.parte;
        return m;
      });
    } catch (e) { console.warn('Macchine realistiche non caricate, uso quelle semplici:', e && e.message); return null; }
  };

  /* ---------- costruzione ---------- */
  S.costruisci = async function () {
    const grado = CVR.definizione(), leggera = grado === 'minima', ricca = grado === 'media' || grado === 'alta';
    let macchine = null; const nuove = CVR.Mezzi && CVR.Mezzi.vuole() && CVR.Mezzi.servono();
    if (CVR.Mezzi) { CVR.Mezzi.attive = false; if (nuove) await CVR.Mezzi.carica(nuove, grado === 'alta'); }
    await Promise.all([S.caricaTexture(), !(CVR.Mezzi && CVR.Mezzi.attive && CVR.Mezzi.SENZA.includes(CVR.Cantiere.k)) && (CVR.Cantiere.fase ? CVR.Cantiere.modello : ricca || CVR.Cantiere.k !== 'copertura') ? S.caricaMacchine(CVR.Cantiere.k === 'copertura' ? 'cantiere' : (CVR.Cantiere.modello || CVR.Cantiere.k) + (ricca ? '' : '-bassa')).then((m) => { macchine = m; }) : null]);
    textureDisegnate();
    const root = CVR.scena.object3D;
    const rend = CVR.scena.renderer;
    rend.shadowMap.enabled = !leggera; rend.shadowMap.type = THREE.PCFShadowMap;
    rend.shadowMap.autoUpdate = false; rend.shadowMap.needsUpdate = true;

    // materiali (lambert = leggero sul Quest; texture × tinta per vertice)
    lotto('intonaco', lambert({ map: TX.intonaco }), 2, 2);
    lotto('zoccolo', lambert({ map: TX.zoccolo }), 2, 1);
    lotto('coppi', lambert({ map: TX.coppi }), 1.6, 1.6);
    lotto('impalcato', lambert({ map: TX.impalcato }), 1.8, 0.9);
    lotto('legno', lambert({ map: TX.legno }), 2, 0.5);
    lotto('metallo', lambert({}), 0, 0, true, false);
    lotto('vari', lambert({}));
    lotto('scuro', lambert({}), 0, 0, true, true);
    lotto('persiana', lambert({ map: TX.persiana }), 0, 0, false, true);
    lotto('vetro', lambert({ map: TX.vetro }), 0, 0, false, false);
    lotto('lamiera', lambert({ map: TX.lamiera }), 1, 1);
    lotto('facciata1', lambert({ map: TX.facciata1 }), 3.5, 3.2, false, false);
    lotto('facciata2', lambert({ map: TX.facciata2 }), 3.5, 3.2, false, false);
    lotto('coppiLontani', lambert({ map: TX.coppi }), 1.6, 1.6, false, false);
    lotto('verde', lambert({}), 0, 0, false, false);

    /* cielo e colline */
    const cielo = new THREE.Mesh(new THREE.SphereGeometry(320, 40, 20), new THREE.MeshBasicMaterial({ map: TX.cielo, side: THREE.BackSide, fog: false, depthWrite: false }));
    cielo.renderOrder = -2; root.add(cielo);
    TX.colline.wrapT = THREE.ClampToEdgeWrapping;
    const colline = new THREE.Mesh(new THREE.CylinderGeometry(150, 150, 44.3, 72, 1, true), new THREE.MeshBasicMaterial({ map: TX.colline, side: THREE.BackSide, alphaTest: 0.5 }));
    colline.position.y = 18.5; colline.rotation.y = -0.47; root.add(colline);

    /* luci: cielo + sole basso del mattino con ombre calcolate una volta */
    // le luci di serie di A-Frame appiattivano le ombre: con le macchine e le persone realistiche si spengono
    if (ricca) { CVR.scena.setAttribute('light', 'defaultLightsEnabled', false); CVR.scena.querySelectorAll('[light][aframe-injected]').forEach((e) => e.parentNode.removeChild(e)); }
    root.add(ricca ? new THREE.HemisphereLight(0xe4eefa, 0xa89a84, 2.45) : new THREE.HemisphereLight(0xdde9f5, 0x8a7a62, 1.05));
    const sole = new THREE.DirectionalLight(0xffe7c7, ricca ? 3.3 : 1.75);
    sole.position.copy(SOLE).multiplyScalar(40).add(new THREE.Vector3(0, 4, 3));
    sole.target.position.set(0, 4, 3); root.add(sole.target);
    if (!leggera) {
      sole.castShadow = true;
      const sc = sole.shadow.camera; sc.left = -19; sc.right = 19; sc.top = 17; sc.bottom = -17; sc.near = 5; sc.far = 80;
      sole.shadow.mapSize.set(grado === 'alta' ? 2048 : 1024, grado === 'alta' ? 2048 : 1024); sole.shadow.bias = -0.0012; sole.shadow.normalBias = 0.04;   // ombre ferme: una mappa piccola basta
    }
    root.add(sole);
    S.sole = sole;

    /* terreno: prato, ghiaia del cantiere, marciapiede, strada */
    const piano = (mat, w, d, x, z, y, su, sv) => {
      const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); g.translate(x, y, z); uvMondo(g, su, sv);
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; root.add(m); return m;
    };
      const palazzo = (x, z, w, h, d, tipo) => {
        aggiungi(tipo, scatola(w, h, d, x, h / 2, z), '#ffffff');
        const tetto = new THREE.ConeGeometry(Math.hypot(w, d) / 2 * 1.02, 2.2, 4, 1); tetto.rotateY(Math.PI / 4);
        tetto.scale(w / Math.hypot(w, d) * 1.414, 1, d / Math.hypot(w, d) * 1.414); tetto.translate(x, h + 1.1, z);
        aggiungi('coppiLontani', tetto, '#ffffff');
        ostacolo(w, h, d, x, h / 2, z);
      };
      const albero = (x, z, h, cipresso) => {
        aggiungi('legno', scatola(0.22, h * 0.45, 0.22, x, h * 0.22, z), '#5f4a35');
        if (ricca) {   // chiome irregolari, più scure sotto e all'interno
          const palle = cipresso ? [[0, 0.52, 0, 0.85, h * 0.5]] : [[0, 0.62, 0, 1.35, 1.2], [0.85, 0.68, 0.3, 0.95, 0.85], [-0.8, 0.66, -0.25, 1.0, 0.9], [0.1, 0.82, 0.1, 0.95, 0.8], [-0.2, 0.62, 0.85, 0.85, 0.75], [0.2, 0.63, -0.85, 0.85, 0.75]];
          palle.forEach(([dx, fy, dz, r, ry]) => {
            const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position, c = new Float32Array(p.count * 3), nn = g.attributes.normal, v = new THREE.Vector3();
            for (let i = 0; i < p.count; i++) {
              v.fromBufferAttribute(p, i).normalize(); const u = v.clone(); if (cipresso) { const k = 0.62 - 0.5 * v.y; v.x *= k; v.z *= k; }
              const a = Math.sin(u.x * 9 + x) * Math.sin(u.y * 8 + z) * Math.sin(u.z * 9 + dx * 5), f = Math.sin(u.x * 23 + dz * 7) * Math.sin(u.y * 27 + x) * Math.sin(u.z * 25);
              v.multiplyScalar(1 + a * 0.16 + f * 0.13); p.setXYZ(i, v.x * r, v.y * ry, v.z * r);
              const l = Math.max(0.25, 0.62 + u.y * 0.28 + a * 0.25 + f * 0.55), t = cipresso ? [0.055, 0.115, 0.045] : [0.17, 0.29, 0.07]; c.set([t[0] * l * 1.6, t[1] * l * 1.6, t[2] * l * 1.6], i * 3);
              u.y += 0.25; u.normalize(); nn.setXYZ(i, u.x, u.y, u.z);
            }
            g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.translate(x + dx, cipresso ? h * 0.55 : h * fy + 0.3, z + dz);
            aggiungi('verde', g, null);
          });
        } else if (cipresso) aggiungi('verde', posa(new THREE.ConeGeometry(0.75, h, 8), x, h * 0.55 + 0.3, z), variaz('#3d5e36', 0.08));
        else [[0, 0, 1.6], [0.7, 0.4, 1.1], [-0.6, 0.3, 1.2], [0.1, 0.9, 1.0]].forEach(([dx, dy, r]) =>
          aggiungi('verde', posa(new THREE.IcosahedronGeometry(r, 1), x + dx, h * 0.62 + dy, z + dx * 0.4), variaz('#6b9a4c', 0.12)));
      };
    S.anello = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.03, 8, 32), new THREE.MeshBasicMaterial({ color: 0xE8711A, transparent: true, fog: false }));
    S.anello.visible = false; root.add(S.anello);
    S.h = { scatola, tubo, posa, colora, uvMondo, lambert, variaz, zona, ostacolo, TX, root, ang: 0, tela, piano, aggiungi, lotto, navPiano, palazzo, albero, ricca, leggera, sole, macchine };
    if (CVR.Mezzi && CVR.Mezzi.attive) CVR.Mezzi.arreda(S.h, macchine);
    if (CVR.Cantiere.k !== 'copertura') {   // gli altri cantieri stanno in cantieri.js e siti/
      if (macchine) macchine.forEach((m) => { if (!m.userData.parte) root.add(m); });   // le parti mobili le monta il cantiere
      CVR.Cantiere.sito.scena(S.h, S);
      Object.keys(LOTTI).forEach((k) => unisci(k, root));
      CVR.Anomalie.usa(CVR.Cantiere.sito); if (CVR.Cantiere.fase) CVR.Kit.aggancia();
      S.aggiornaOmbre();
      return;
    }
    piano(new THREE.MeshLambertMaterial({ map: TX.erba }), 440, 440, 0, 0, -0.01, 2.2, 2.2);
    piano(new THREE.MeshLambertMaterial({ map: TX.ghiaia }), 24, 22.4, 0, 2.3, 0.0, 2.2, 2.2);
    piano(new THREE.MeshLambertMaterial({ map: TX.marciapiede }), 160, 4.9, 0, 15.15, 0.03, 1, 1);
    piano(new THREE.MeshLambertMaterial({ map: TX.asfalto }), 440, 8, 0, 21.6, 0.005, 2.4, 2.4);
    aggiungi('vari', scatola(160, 0.14, 0.18, 0, 0.07, 17.62), '#a8a49b');   // cordolo
    aggiungi('vari', scatola(160, 0.12, 0.25, 0, 0.06, 12.7), '#9d9990');    // cordolo lato cantiere
    for (let x = -60; x <= 60; x += 6) aggiungi('vari', scatola(3, 0.012, 0.14, x, 0.012, 21.6), '#e9e6df');   // mezzeria

    /* palazzina */
    aggiungi('intonaco', scatola(14, 8, 10, 0, 4, 0), '#ffffff');
    ostacolo(14, 8, 10, 0, 4, 0);
    const forma = new THREE.Shape(); forma.moveTo(-5, 0); forma.lineTo(5, 0); forma.lineTo(0, 1.6); forma.lineTo(-5, 0);
    [-7, 6.75].forEach((x) => {
      const g = new THREE.ExtrudeGeometry(forma, { depth: 0.25, bevelEnabled: false });
      g.rotateY(Math.PI / 2); g.translate(x, E.h, 0);
      aggiungi('intonaco', g, '#f4efe6');
    });
    aggiungi('zoccolo', scatola(14.12, 0.62, 10.12, 0, 0.31, 0), '#ffffff');
    [2.67, 5.33].forEach((y) => aggiungi('vari', scatola(14.16, 0.16, 10.16, 0, y, 0), '#e6dccb'));
    aggiungi('vari', scatola(14.24, 0.2, 10.24, 0, E.h - 0.12, 0), '#ddd2bf');   // cornicione
    aggiungi('vari', scatola(14.34, 0.08, 10.34, 0, E.h - 0.01, 0), '#cfc3ad');
    // finestre con telaio, davanzale, vetro e persiane aperte
    const finestra = (x, y, z, ry) => {
      const s = Math.round(Math.sin(ry) * 1e3) / 1e3, c = Math.round(Math.cos(ry) * 1e3) / 1e3;
      const at = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
      const [vx, vz] = at(0, -0.02);
      const vg = new THREE.PlaneGeometry(1.05, 1.27); vg.rotateY(ry); vg.translate(vx, y, vz); aggiungi('vetro', vg);
      [[0, 0.66, 1.21, 0.08], [0, -0.66, 1.21, 0.08], [-0.58, 0, 0.08, 1.4], [0.58, 0, 0.08, 1.4], [0, 0, 0.05, 1.3]].forEach(([dx, dy, w, h]) => {
        const [px, pz] = at(dx, 0.01); aggiungi('vari', scatola(w, h, 0.07, px, y + dy, pz, 0, ry), '#f3f1ec');
      });
      const [sx, sz] = at(0, 0.07); aggiungi('vari', scatola(1.36, 0.06, 0.22, sx, y - 0.72, sz, 0, ry), '#e9e3d6');
      [-1, 1].forEach((k) => {
        const [px, pz] = at(k * 0.9, 0.045);
        const g = new THREE.PlaneGeometry(0.6, 1.36); g.rotateY(ry); g.translate(px, y, pz); aggiungi('persiana', g, variaz('#ffffff', 0.1));
      });
    };
    [[5.03, 0], [-5.03, Math.PI]].forEach(([z, ry]) => {
      [-5, -2.5, 0, 2.5, 5].forEach((x) => [1.45, 4.05, 6.65].forEach((y, fl) => {
        if (fl === 0 && x === 0) {   // portone
          aggiungi('legno', scatola(1.5, 2.35, 0.08, x, 1.18, z), '#6e4a2c');
          aggiungi('vari', scatola(1.75, 0.14, 0.18, x, 2.42, z), '#e9e3d6');
          return;
        }
        finestra(x, y, z, ry);
      }));
    });
    [[7.03, Math.PI / 2], [-7.03, -Math.PI / 2]].forEach(([x, ry]) => [-2.5, 2.5].forEach((zz) => [1.45, 4.05, 6.65].forEach((y) => finestra(x, y, zz, ry))));
    // pluviali agli angoli
    [[-7.12, 5.12], [7.12, 5.12], [-7.12, -5.12], [7.12, -5.12]].forEach(([x, z]) => aggiungi('metallo', tubo([x, 0.1, z], [x, E.h - 0.2, z], 0.045, 8), '#9a7b5c'));

    /* copertura in coppi */
    const lungF = Math.hypot(5 + SPORTO, (5 + SPORTO) * PEND), ang = Math.atan(PEND);
    [1, -1].forEach((s) => {
      const zc = s * (5 + SPORTO) / 2, yc = COLMO - PEND * (5 + SPORTO) / 2;
      aggiungi('coppi', scatola(14 + 2 * SPORTO, 0.12, lungF, 0, yc, zc, s * ang), '#ffffff');
      ostacolo(14 + 2 * SPORTO, 0.12, lungF, 0, yc, zc, s * ang);
      for (let x = -7.1; x <= 7.15; x += 0.6) aggiungi('legno', scatola(0.08, 0.1, SPORTO + 0.1, x, E.h - 0.12 + (s > 0 ? 0 : 0), s * (5 + SPORTO / 2), s * ang * 0.5), '#7a5535');   // travicelli dello sporto
      aggiungi('metallo', tubo([-7.45, E.h - SPORTO * PEND - 0.06, s * (5 + SPORTO + 0.05)], [7.45, E.h - SPORTO * PEND - 0.06, s * (5 + SPORTO + 0.05)], 0.07, 8), '#a07a52');   // canale di gronda
    });
    for (let x = -7.3; x < 7.4; x += 0.42) {   // coppi di colmo
      const g = new THREE.CylinderGeometry(0.13, 0.15, 0.44, 8, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2);
      g.translate(x + 0.21, COLMO + 0.06, 0); aggiungi('coppi', g, '#e8d2c2');
    }
    // comignolo sulla falda posteriore
    aggiungi('intonaco', scatola(0.6, 1.4, 0.6, -3.6, S.yTetto(-2.2) + 0.55, -2.2), '#efe6d6');
    aggiungi('coppi', scatola(0.8, 0.1, 0.8, -3.6, S.yTetto(-2.2) + 1.3, -2.2), '#ffffff');

    /* linea vita sul colmo e linea di accesso dalla gronda */
    const yLV = COLMO + 0.48;
    S.lineaVita = { a: new THREE.Vector3(-6, yLV, 0), b: new THREE.Vector3(6, yLV, 0) };
    for (let x = -6; x <= 6.01; x += 3) {
      aggiungi('metallo', tubo([x, COLMO, 0], [x, yLV, 0], 0.035, 8), '#c9ccd1');
      aggiungi('metallo', scatola(0.18, 0.05, 0.18, x, COLMO + 0.05, 0), '#d9a514');
    }
    aggiungi('metallo', tubo([-6, yLV, 0], [6, yLV, 0], 0.012, 5), '#e6e8eb');
    const xA = ACC.x + 0.75;
    const anc = new THREE.Vector3(xA, S.yTetto(4.95) + 0.5, 4.95);
    S.ancora = anc;
    S.lineaAccesso = { a: anc.clone(), b: new THREE.Vector3(xA, yLV, 0.05) };
    aggiungi('metallo', tubo([anc.x, S.yTetto(4.95) - 0.02, anc.z], [anc.x, anc.y, anc.z], 0.04, 8), '#c9ccd1');
    aggiungi('metallo', new THREE.TorusGeometry(0.06, 0.014, 6, 12).translate(anc.x, anc.y + 0.06, anc.z), '#f2b705');
    aggiungi('metallo', tubo([anc.x, anc.y, anc.z], [xA, yLV, 0.05], 0.013, 5), '#e6e8eb');
    aggiungi('vari', scatola(0.22, 0.15, 0.02, anc.x + 0.12, anc.y - 0.18, anc.z), '#f4f4f4');

    /* camminamenti sul tetto (tavole ripartitrici) */
    const tavola = (x0, x1, z0, z1) => {
      const len = Math.hypot(z1 - z0, (z1 - z0) * PEND), zc = (z0 + z1) / 2;
      aggiungi('legno', scatola(x1 - x0, 0.04, len, (x0 + x1) / 2, S.yTetto(zc) + 0.01, zc, ang), '#e9e2d6');
    };
    tavola(ACC.x - 0.5, ACC.x + 0.5, 0.55, 5.35);
    tavola(-4.2, ACC.x + 0.5, 0.35, 1.05);
    navPiano('tetto', ACC.x - 0.5, ACC.x + 0.5, 0.55, 5.35, S.yTetto(0.55) + 0.02, S.yTetto(5.35) + 0.02);
    navPiano('tetto', -4.2, ACC.x + 0.5, 0.35, 1.05, S.yTetto(0.35) + 0.02, S.yTetto(1.05) + 0.02);

    /* lucernario sulla falda (A2), con griglia che compare alla correzione */
    const luc = { x: -1.6, z: 2.25 };
    S.lucernario = luc;
    const yL = S.yTetto(luc.z);
    const grpL = new THREE.Group(); grpL.position.set(luc.x, yL, luc.z); grpL.rotation.x = ang; root.add(grpL);
    const cordolo = new THREE.MeshLambertMaterial({ color: 0xcfd3d6 });
    [[0, -0.6, 1.3, 0.1], [0, 0.6, 1.3, 0.1], [-0.6, 0, 0.1, 1.1], [0.6, 0, 0.1, 1.1]].forEach(([x, z, w, d]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, d), cordolo); m.position.set(x, 0.05, z); m.castShadow = true; grpL.add(m);
    });
    const vetroL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 1.1), new THREE.MeshLambertMaterial({ color: 0x9fc6de, transparent: true, opacity: 0.5 }));
    vetroL.position.y = 0.07; grpL.add(vetroL);
    const griglia = new THREE.Group();
    const matGr = new THREE.MeshLambertMaterial({ color: 0x5c6670 });
    for (let i = -5; i <= 5; i++) {
      const a = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.025, 0.025), matGr); a.position.set(0, 0.18, i * 0.115); griglia.add(a);
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 1.34), matGr); b.position.set(i * 0.12, 0.18, 0); griglia.add(b);
    }
    griglia.visible = false; grpL.add(griglia);
    S.grigliaLucernario = griglia;

    /* ponteggio a telai prefabbricati con impalcati metallici */
    const zinco = '#b9bec3';
    const xs = []; for (let i = 0; i <= P.n; i++) xs.push(P.x0 + i * P.camp);
    xs.forEach((x, k) => {
      aggiungi('metallo', tubo([x, 0.12, P.zOut], [x, 9.25, P.zOut], 0.0245, 8), variaz(zinco, 0.06));
      aggiungi('metallo', tubo([x, 0.12, P.zIn], [x, 8.15, P.zIn], 0.0245, 8), variaz(zinco, 0.06));
      [P.zIn, P.zOut].forEach((z) => {
        aggiungi('metallo', scatola(0.15, 0.012, 0.15, x, 0.07, z), '#7d858c');        // basetta
        aggiungi('metallo', tubo([x, 0.07, z], [x, 0.14, z], 0.016, 6), '#8a8f94');   // vite di regolazione
      });
      aggiungi('legno', scatola(0.24, 0.05, 1.35, x, 0.025, (P.zIn + P.zOut) / 2), '#c9b59a');   // tavola di ripartizione
      // ancoraggi alla facciata ogni due livelli
      if (k % 3 === 1) [3.6, 7.6].forEach((y) => {
        aggiungi('metallo', tubo([x, y, P.zIn], [x, y, 5.0], 0.02, 6), '#9aa1a8');
        aggiungi('metallo', scatola(0.12, 0.12, 0.02, x, y, 5.01), '#7d858c');
      });
    });
    P.liv.forEach((y, li) => {
      // traversi del telaio e correnti
      aggiungi('metallo', tubo([P.x0, y - 0.05, P.zOut], [P.x0 + P.n * P.camp, y - 0.05, P.zOut], 0.022, 6), zinco);
      aggiungi('metallo', tubo([P.x0, y - 0.05, P.zIn], [P.x0 + P.n * P.camp, y - 0.05, P.zIn], 0.022, 6), zinco);
      xs.forEach((x) => {
        aggiungi('metallo', tubo([x, y - 0.06, li < 3 ? P.zMens : P.zIn], [x, y - 0.06, P.zOut], 0.022, 6), zinco);
        aggiungi('metallo', tubo([x, y - 0.45, P.zIn], [x, y - 0.06, P.zIn + 0.32], 0.016, 6), zinco);   // rinforzo del telaio
      });
      for (let i = 0; i < P.n; i++) {
        const xa = xs[i], xb = xs[i + 1], xc = (xa + xb) / 2;
        const botola = i === 0;
        if (!candidato(S.CAND.A5, li, i)) aggiungi('impalcato', scatola(1.77, 0.05, 0.88, xc, y - 0.025, (P.zIn + P.zOut) / 2), botola ? '#c99a3c' : variaz('#ffffff', 0.06));
        if (li < 3) aggiungi('impalcato', scatola(1.77, 0.05, 0.34, xc, y - 0.025, (P.zMens + P.zIn) / 2), '#f0f0f0');
        // parapetto: corrente superiore, intermedio, fermapiede
        aggiungi('metallo', tubo([xa, y + 1.0, P.zOut], [xb, y + 1.0, P.zOut], 0.022, 6), zinco);
        if (li === 3) aggiungi('metallo', tubo([xa, y + 1.2, P.zOut], [xb, y + 1.2, P.zOut], 0.022, 6), zinco);
        if (!candidato(S.CAND.A1, li, i)) {
          aggiungi('metallo', tubo([xa, y + 0.5, P.zOut], [xb, y + 0.5, P.zOut], 0.022, 6), zinco);
          aggiungi('legno', scatola(1.78, 0.15, 0.03, xc, y + 0.075, P.zOut + 0.02), '#f2c860');
        }
        if (i === 1 || i === 6) aggiungi('metallo', tubo([xa, y - 2.0 + 0.05, P.zOut + 0.05], [xb, y - 0.05, P.zOut + 0.05], 0.02, 6), zinco);
      }
      // testate
      [P.x0, P.x0 + P.n * P.camp].forEach((x) => {
        aggiungi('metallo', tubo([x, y + 1.0, P.zIn], [x, y + 1.0, P.zOut], 0.022, 6), zinco);
        aggiungi('metallo', tubo([x, y + 0.5, P.zIn], [x, y + 0.5, P.zOut], 0.022, 6), zinco);
        aggiungi('legno', scatola(0.03, 0.15, 0.9, x + (x < 0 ? -0.02 : 0.02), y + 0.075, (P.zIn + P.zOut) / 2), '#f2c860');
      });
      // scala interna in alluminio nella prima campata
      const y0 = y - 2.0, xL = P.x0 + 0.55;
      [P.zIn + 0.2, P.zIn + 0.62].forEach((z) => aggiungi('metallo', tubo([xL + 0.55, y0, z], [xL, y + 0.95, z], 0.022, 6), '#d6d9dc'));
      for (let k = 1; k < 10; k++) {
        const t = k / 10, xx = xL + 0.55 * (1 - t), yy = y0 + (y + 0.95 - y0) * t;
        aggiungi('metallo', tubo([xx, yy, P.zIn + 0.2], [xx, yy, P.zIn + 0.62], 0.015, 6), '#c9cdd1');
      }
      navPiano('L' + (li + 1), P.x0, P.x0 + P.n * P.camp, li < 3 ? P.zMens : P.zIn, P.zOut, y, y);
      ostacolo(P.n * P.camp, 0.05, P.zOut - P.zMens, 0, y - 0.025, (P.zMens + P.zOut) / 2);
    });
    S.xs = xs;

    /* con le macchine realistiche gli oggetti semplici non si costruiscono (gli ostacoli restano) */
    if (macchine) macchine.forEach((m) => root.add(m));
    S.motoreBetoniera = !!macchine;
    const semplice = macchine ? () => {} : aggiungi;

    /* montacarichi a cremagliera con cancelli di piano chiusi */
    const xM = 8.25, zM = 6.9;
    semplice('metallo', scatola(0.42, 10.6, 0.42, xM, 5.3, zM), '#d9a514');
    for (let y = 0.5; y < 10.5; y += 0.6) semplice('metallo', scatola(0.44, 0.04, 0.44, xM, y, zM), '#6f777e');
    semplice('vari', scatola(1.3, 0.1, 1.2, xM - 0.85, 0.35, zM - 0.4), '#5a6470');
    semplice('vari', scatola(1.3, 1.1, 0.05, xM - 0.85, 0.95, zM + 0.2), '#e0aa16');
    [P.liv[1], P.liv[3]].forEach((y) => {
      aggiungi('metallo', scatola(0.05, 1.1, 0.9, P.x0 + P.n * P.camp + 0.25, y + 0.55, (P.zIn + P.zOut) / 2), '#e0aa16');
      aggiungi('impalcato', scatola(0.6, 0.05, 0.9, P.x0 + P.n * P.camp + 0.25 + 0.3, y - 0.025, (P.zIn + P.zOut) / 2), '#ffffff');
    });
    ostacolo(0.42, 10.6, 0.42, xM, 5.3, zM);

    /* canala per le macerie dal terzo impalcato al cassone */
    const xC = 0.9;
    for (let k = 0; k < 6; k++) {
      const y1 = 6.2 - k * 0.95;
      const g = new THREE.CylinderGeometry(0.33, 0.27, 1.0, 12, 1, true); g.translate(xC, y1 - 0.5, P.zOut + 0.55 + k * 0.08);
      semplice('vari', g, k % 2 ? '#e8711a' : '#f2a23a');
    }
    semplice('vari', scatola(0.9, 0.5, 0.7, xC, 6.35, P.zOut + 0.45), '#e8711a');
    semplice('vari', scatola(3.0, 1.15, 1.7, xC, 0.6, 7.75), '#2f6f9f');   // cassone
    semplice('vari', scatola(2.6, 0.5, 1.3, xC, 1.0, 7.75), '#6f6a62');    // macerie dentro
    ostacolo(3.0, 1.2, 1.7, xC, 0.6, 7.75);

    /* deposito materiali: bancali di mattoni, sabbia, betoniera, carriola */
    [[7.4, 9.0], [8.6, 9.0], [7.9, 10.4]].forEach(([x, z], i) => {
      semplice('legno', scatola(1.0, 0.14, 1.0, x, 0.07, z), '#d2b48c');
      const h = 0.55 + i * 0.15;
      for (let r = 0; r < Math.round(h / 0.075); r++) for (let c = 0; c < 3; c++)
        semplice('vari', scatola(0.88, 0.07, 0.28, x, 0.18 + r * 0.075, z - 0.3 + c * 0.3), variaz(i === 2 ? '#a54c29' : '#b8613a', 0.1));
      ostacolo(1.0, 0.8, 1.0, x, 0.4, z);
    });
    if (!(macchine && CVR.Mezzi && CVR.Mezzi.ha('arredi') && CVR.Mezzi.ha('muratore'))) aggiungi('vari', posa(new THREE.ConeGeometry(1.2, 0.9, 14), 9.8, 0.45, 11.6), '#cdb98e');   // mucchio di sabbia
    // betoniera
    semplice('vari', posa(new THREE.CylinderGeometry(0.42, 0.5, 0.75, 14), 5.6, 1.0, 11.1, 0, 0, 0.6), '#e9a21b');
    semplice('vari', posa(new THREE.ConeGeometry(0.42, 0.35, 14), 5.95, 1.48, 11.1, 0, 0, 0.6 - Math.PI / 2 + Math.PI), '#e9a21b');
    semplice('metallo', scatola(0.9, 0.08, 0.7, 5.6, 0.55, 11.1), '#4b5157');
    [[-0.35, -0.3], [0.35, -0.3], [-0.35, 0.3], [0.35, 0.3]].forEach(([dx, dz]) => semplice('metallo', tubo([5.6 + dx, 0.0, 11.1 + dz], [5.6 + dx * 0.6, 0.55, 11.1 + dz * 0.6], 0.025, 6), '#4b5157'));
    // carriola
    semplice('vari', scatola(0.6, 0.25, 0.8, 4.6, 0.55, 9.9, 0.1, 0.4), '#2e7d4f');
    semplice('scuro', posa(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 12), 4.75, 0.17, 10.3, 0, 0.4, Math.PI / 2), '#222222');
    [-0.2, 0.2].forEach((d) => semplice('metallo', tubo([4.6 + d, 0.42, 9.7], [4.6 + d * 1.2 - 0.28, 0.55, 9.2], 0.02, 6), '#4b5157'));

    /* baracca di cantiere, bagno chimico */
    aggiungi('lamiera', scatola(2.4, 2.5, 6.0, -8.9, 1.25, 8.6), '#ffffff');
    semplice('vari', scatola(2.5, 0.12, 6.1, -8.9, 2.56, 8.6), '#8d959e');
    semplice('vari', scatola(0.05, 2.0, 0.9, -7.68, 1.0, 9.6), '#5a6470');
    semplice('vetro', posa(new THREE.PlaneGeometry(1.2, 0.8), -7.67, 1.6, 7.6, 0, Math.PI / 2, 0));
    ostacolo(2.4, 2.5, 6.0, -8.9, 1.25, 8.6);
    if (macchine) ostacolo(1.3, 2.3, 3.6, 9.75, 1.15, 7.9);   // miniescavatore
    semplice('vari', scatola(1.1, 2.25, 1.1, -9.6, 1.13, 4.6), '#1f6fb2');
    semplice('vari', scatola(1.15, 0.1, 1.15, -9.6, 2.3, 4.6), '#e9eef2');

    /* postazione DPI all'ingresso */
    aggiungi('legno', scatola(1.2, 0.06, 0.55, -2.3, 1.0, 11.0), '#d2b48c');
    [[-2.85, 10.8], [-1.75, 10.8], [-2.85, 11.2], [-1.75, 11.2]].forEach(([x, z]) => aggiungi('metallo', tubo([x, 0, z], [x, 1.0, z], 0.02, 6), '#8a9097'));
    aggiungi('metallo', tubo([-1.6, 0, 11.0], [-1.6, 1.75, 11.0], 0.02, 6), '#8a9097');
    aggiungi('metallo', tubo([-1.6, 1.75, 11.0], [-1.35, 1.75, 11.0], 0.015, 6), '#8a9097');

    /* recinzione con rete arancione, cancello, cartelli */
    // rete senza trasparenza da ordinare: taglio netto con copertura alfa (più leggero nel visore)
    const matRete = new THREE.MeshLambertMaterial({ map: TX.rete, transparent: true, depthWrite: false, side: THREE.DoubleSide });   // sfumata: da lontano resta un velo arancione, senza puntini
    // i tratti candidati all'anomalia A6 (recinzione abbattuta) li costruisce anomalie.js
    const tratti = [[-7.8, 12.6, -1.4, 12.6], [1.4, 12.6, 7.8, 12.6], [11, 12.6, 11, -8], [11, -8, -11, -8], [-11, -8, -11, 12.6]];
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
        aggiungi('metallo', tubo([x, 0, z], [x, 2.0, z], 0.022, 6), '#8a9097');
        aggiungi('vari', scatola(0.6, 0.12, 0.25, x, 0.06, z), '#6c6f73');
      }
    });
    root.add(new THREE.Mesh(THREE.BufferGeometryUtils.mergeGeometries(geosRete), matRete));
    const cart = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshLambertMaterial({ map: TX.cartello }));
    cart.position.set(2.6, 1.6, 12.68); root.add(cart);
    aggiungi('metallo', tubo([1.9, 0, 12.63], [1.9, 2.2, 12.63], 0.03, 6), '#8a9097');
    aggiungi('metallo', tubo([3.3, 0, 12.63], [3.3, 2.2, 12.63], 0.03, 6), '#8a9097');
    const segn = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.6), new THREE.MeshLambertMaterial({ map: TX.segnali }));
    segn.position.set(-3.0, 1.5, 12.68); root.add(segn);
    aggiungi('metallo', tubo([-3.85, 0, 12.63], [-3.85, 1.85, 12.63], 0.025, 6), '#8a9097');
    aggiungi('metallo', tubo([-2.15, 0, 12.63], [-2.15, 1.85, 12.63], 0.025, 6), '#8a9097');

    /* quartiere: palazzi, tetti in coppi, alberi, lampioni, furgone */
    if (!leggera) {
      // solo i tre palazzi vicini al cantiere: i lontani li sostituiscono le colline sullo sfondo (più leggero)
      palazzo(0, 34, 16, 14, 10, 'facciata2');
      palazzo(-29, 0, 11, 12.8, 13, 'facciata2'); palazzo(29, -2, 12, 9.6, 12, 'facciata1');
      [[-16, 26.5], [-6, 26.5], [6, 26.5], [16, 26.5]].forEach(([x, z]) => albero(x, z, 5.2, false));
      [[-19, -6], [-19, 2], [-19, 8], [19, -6], [19, 4]].forEach(([x, z], i) => albero(x, z, i % 3 === 0 ? 5.5 : 8, i % 3 !== 0));
      for (let x = -30; x <= 30; x += 15) {
        aggiungi('metallo', tubo([x, 0.12, 16.9], [x, 5.2, 16.9], 0.06, 8), '#4a5056');
        aggiungi('metallo', tubo([x, 5.2, 16.9], [x, 5.3, 18.0], 0.04, 6), '#4a5056');
        aggiungi('vari', scatola(0.5, 0.12, 0.25, x, 5.28, 18.1), '#e8e8e0');
      }
      // furgone del cantiere parcheggiato
      const xF = -14, zF = 19.4;
      semplice('vari', scatola(4.8, 1.9, 1.95, xF, 1.35, zF), '#f2f2ef');
      semplice('vari', scatola(1.2, 1.15, 1.9, xF + 2.9, 0.95, zF), '#f2f2ef');
      semplice('vetro', posa(new THREE.PlaneGeometry(1.7, 0.6), xF + 3.52, 1.25, zF, 0, Math.PI / 2, -0.35));
      semplice('vari', scatola(4.9, 0.05, 1.97, xF, 1.1, zF), '#e8711a');
      [[-1.6, -0.98], [-1.6, 0.98], [2.6, -0.98], [2.6, 0.98]].forEach(([dx, dz]) => semplice('scuro', posa(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 14), xF + dx, 0.36, zF + dz, Math.PI / 2, 0, 0), '#1d1f22'));
      ostacolo(6, 2.2, 2.1, xF + 0.6, 1.1, zF);
    }

    /* unione per materiale */
    Object.keys(LOTTI).forEach((k) => unisci(k, root));

    /* superficie a terra per il teletrasporto (dentro e davanti alla recinzione) */
    navPiano('terra', -10.8, 10.8, 5.4, 16.5, 0, 0);
    navPiano('terra', -10.8, -7.2, -7.8, 5.4, 0, 0);
    navPiano('terra', 7.2, 10.8, -7.8, 5.4, 0, 0);
    ostacolo(400, 0.02, 400, 0, -0.01, 0);

    /* zone cliccabili del giro (anomalie e elementi in regola) */
    const zP = P.zOut + 0.02;
    S.zoneParapetto = {};
    P.liv.slice(0, 3).forEach((y, li) => {
      for (let i = 0; i < P.n; i++) {
        const xc = (xs[i] + xs[i + 1]) / 2;
        S.zoneParapetto[li + '-' + i] = zona('R1', 1.75, 1.15, 0.22, xc, y + 0.55, zP);
      }
    });
    S.zonaLucernario = zona('A2', 1.5, 0.5, 1.5, luc.x, yL + 0.15, luc.z, ang);
    [P.liv[1], P.liv[3]].forEach((y) => zona('R3', 0.25, 1.15, 0.95, P.x0 + P.n * P.camp + 0.25, y + 0.55, (P.zIn + P.zOut) / 2));

    /* effetto di evidenziazione */
    /* punti notevoli */
    S.punti = {
      partenza: new THREE.Vector3(0, 0, 15.6),
      dpi: new THREE.Vector3(-2.3, 0, 11.9),
      baseScala: new THREE.Vector3(P.x0 + 0.95, 0, P.zOut + 0.9),
      accesso: new THREE.Vector3(ACC.x - 0.35, P.liv[3], (P.zIn + P.zOut) / 2),
      puntoA: new THREE.Vector3(ACC.x - 0.9, 0, 16.2),
      puntoB: new THREE.Vector3(ACC.x - 1.9, P.liv[3], (P.zIn + P.zOut) / 2),
      tettoBasso: new THREE.Vector3(ACC.x, S.yTetto(4.7), 4.7),
      rosa: new THREE.Vector3(-2.35, 0, 10.2)   // dietro il tavolo dei DPI, di fronte a chi entra
    };
    S.h.ang = ang;
    CVR.passiCopertura(S);
    if (CVR.Anomalie) CVR.Anomalie.costruisci();
    S.aggiornaOmbre();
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
