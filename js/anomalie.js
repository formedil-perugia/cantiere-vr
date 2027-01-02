/* Cantiere VR · Ogni gesto conta
   Anomalie del giro: 13 situazioni tratte dalle schede, estratte a caso e in posizioni diverse.
   Ogni anomalia ha la sua versione «in regola» (falso allarme possibile), la correzione e, per alcune,
   la correzione con le proprie mani. Gli operai sono personaggi inventati. */
(function () {
  'use strict';
  const CVR = window.CVR;
  const THREE = window.THREE;
  const A = (CVR.Anomalie = {});
  const T_ = (x) => x;   // segna un testo da tradurre

  /* livello: livello minimo in cui può uscire; regola: zona «in regola» quando non è estratta;
     varianti: posizioni possibili; mani: si può correggere con le proprie mani */
  A.TIPI = {
    A1: { livello: 'Base', regola: 'R1', varianti: 3, mani: 'porta', nome: T_('Parapetto incompleto') },
    A2: { livello: 'Base', regola: 'R4', varianti: 1, mani: 'porta', nome: T_('Lucernario scoperto') },
    A3: { livello: 'Base', regola: 'R2', varianti: 3, nome: T_('Sottogola slacciato') },
    A4: { livello: 'Base', regola: 'R5', varianti: 3, nome: T_('Materiale sull\'impalcato') },
    A5: { livello: 'Base', regola: 'R6', varianti: 3, mani: 'porta', nome: T_('Impalcato con un vuoto') },
    A6: { livello: 'Base', regola: 'R7', varianti: 2, mani: 'alza', nome: T_('Recinzione a terra') },
    A7: { livello: 'Intermedio', regola: 'R8', varianti: 1, nome: T_('Prolunga nastrata nel passaggio') },
    A8: { livello: 'Base', regola: null, varianti: 2, nome: T_('Sale lungo i montanti') },
    A9: { livello: 'Intermedio', regola: 'R9', varianti: 1, nome: T_('Sporto sull\'imbocco del canale') },
    A10: { livello: 'Base', regola: 'R2', varianti: 2, nome: T_('Elmetto in mano') },
    A11: { livello: 'Intermedio', regola: 'R10', varianti: 1, mani: 'porta', nome: T_('Sbocco del canale non sbarrato') },
    A12: { livello: 'Intermedio', regola: 'R11', varianti: 2, nome: T_('Tubi a mani nude') },
    A13: { livello: 'Avanzato', regola: 'R12', varianti: 1, nome: T_('Agganciato al parapetto') }
  };
  A.ID = Object.keys(A.TIPI);
  A.nuovaZona = (...a) => nuovaZona(...a); A.togliZoneOperai = () => togliZoneOperai(); A.zoneOperai = () => zoneOperai;
  /* con «Anomalie estratte a caso» spento: sempre le stesse, nelle posizioni di sempre */
  A.FISSE = { Base: ['A1', 'A2', 'A3', 'A4', 'A6', 'A5'], Intermedio: ['A1', 'A2', 'A7', 'A9', 'A12', 'A4'], Avanzato: ['A1', 'A2', 'A7', 'A9', 'A12', 'A13'] };
  const ORD = { Base: 0, Intermedio: 1, Avanzato: 2 };
  const NOMI_LIV = [T_('primo'), T_('secondo'), T_('terzo'), T_('quarto')];

  /* posizioni degli operai di ogni ruolo (piedi), verso in cui guardano, campata occupata */
  const POS = {
    A3: [{ x: 2.9, liv: 1, z: 5.75, r: Math.PI }, { x: -1.2, liv: 0, z: 5.75, r: Math.PI }, { x: -0.4, liv: 2, z: 5.75, r: Math.PI }],
    A10: [{ x: -4.4, y: 0, z: 7.6, r: 0.35 }, { x: 5.8, y: 0, z: 7.8, r: -0.4 }],
    A12: [{ x: 6.4, y: 0, z: 9.3, r: -Math.PI / 2 }, { x: -5.2, liv: 0, z: 5.95, r: Math.PI / 2 }],
    A8: [{ x: -6.3, y: 2.5, z: 6.73, r: Math.PI }, { x: 6.3, y: 2.5, z: 6.73, r: Math.PI }],
    A9: [{ x: 0.9, liv: 2, z: 6.17, r: 0 }],
    A13: [{ x: 3.35, tetto: true, z: 4.85, r: 0 }],      // sul tetto vicino alla gronda, accanto al camminamento
    R13: [{ x: -3.0, liv: 1, z: 5.75, r: Math.PI }]
  };
  const baiaDi = (x, liv) => (liv === undefined ? null : liv + '-' + Math.floor((x - CVR.S.P.x0) / CVR.S.P.camp));
  function chiaveBaia(id, v) {
    const S = CVR.S;
    if (S.CAND[id] && S.CAND[id][v] && S.CAND[id][v].liv !== undefined) return S.CAND[id][v].liv + '-' + S.CAND[id][v].i;
    const p = POS[id] && POS[id][v];
    return p && p.liv !== undefined ? baiaDi(p.x, p.liv) : null;
  }
  const yDi = (p) => (p.liv !== undefined ? CVR.S.P.liv[p.liv] : p.tetto ? CVR.S.yTetto(p.z) : p.y);

  /* Partita facile: tre anomalie ben visibili, tutte raggiungibili dallo stesso livello */
  A.FACILI = { copertura: ['A6', 'A8', 'A10', 'A11'], solaio: ['A21', 'A22', 'A23', 'A25', 'A27'], trincea: ['A31', 'A32', 'A34', 'A36', 'A37'], strada: ['A42', 'A45', 'A46', 'A47'], ple: [] };
  A.scegliFacili = function (k) {
    const D = CVR.Dati, pool = (A.FACILI[k] || []).filter((id) => D.attivo(id)), g = (l) => l.filter((id) => D.campo(id, 'Tipo') === 'Gesto').length;
    if (!pool.length) return {};
    let ids = pool.slice(0, 3); for (let i = 0; i < 40; i++) { const c = CVR.mescola(pool.slice()).slice(0, 3); if (g(c) && g(c) < c.length) { ids = c; break; } }
    A._occupate = new Set(['2-4']);
    return Object.fromEntries(ids.map((id) => [id, Math.floor(Math.random() * A.TIPI[id].varianti)]));
  };

  /* ---------- scelta delle anomalie della partita ---------- */
  A.scegli = function (livello, n, caso) {
    const D = CVR.Dati;
    const tipo = (id) => D.campo(id, 'Tipo');
    // il livello di ogni anomalia si può cambiare dal Foglio (colonna «Livello»)
    const livDi = (id) => (ORD[D.campo(id, 'Livello')] !== undefined ? D.campo(id, 'Livello') : A.TIPI[id].livello);
    let ids = null;
    if (!caso) ids = A.FISSE[livello].filter((id) => D.attivo(id)).slice(0, n);
    else {
      const pool = A.ID.filter((id) => D.attivo(id) && ORD[livDi(id)] <= ORD[livello]);
      const meno = pool.filter((id) => livDi(id) === 'Intermedio');
      for (let t = 0; t < 60 && !ids; t++) {
        const c = CVR.mescola(pool).slice(0, Math.min(n, pool.length));
        const g = c.filter((id) => tipo(id) === 'Gesto').length;
        if (c.length >= 3 && (g === 0 || g === c.length)) continue;            // almeno un gesto e una carenza
        if (livello !== 'Base' && c.filter((id) => livDi(id) === 'Intermedio').length < Math.min(2, meno.length)) continue;
        if (livello === 'Avanzato' && pool.some((id) => livDi(id) === 'Avanzato') && !c.some((id) => livDi(id) === 'Avanzato')) continue;
        ids = c;
      }
      if (!ids) ids = CVR.mescola(pool).slice(0, n);
    }
    // posizioni: due anomalie non stanno mai nella stessa campata, e lasciano libera quella dell'imbocco del canale
    const occupate = new Set(['2-4']);
    const scelte = {};
    ids.forEach((id) => {
      const nv = A.TIPI[id].varianti;
      const v0 = caso ? Math.floor(Math.random() * nv) : 0;
      let v = v0;
      for (let k = 0; k < nv; k++) {
        const vv = (v0 + k) % nv, key = chiaveBaia(id, vv);
        if (!key || !occupate.has(key)) { v = vv; if (key) occupate.add(key); break; }
      }
      scelte[id] = v;
    });
    // gli operai «in regola» si mettono in campate libere
    A._occupate = occupate;
    return scelte;
  };

  /* ---------- meno draw call: le mesh di un gruppo fuse per materiale ---------- */
  const attr = (g) => {
    g = g.index ? g.toNonIndexed() : g.clone();
    const n = g.attributes.position.count;
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    Object.keys(g.attributes).forEach((k) => { if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); });
    return g;
  };
  CVR.fondi = function (gruppo) {
    gruppo.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(gruppo.matrixWorld).invert(), perMat = new Map(), via = [];
    gruppo.traverse((o) => {
      if (!o.isMesh || !o.visible || o.userData.intero) return;   // le macchine nuove hanno già una mesh sola e il loro materiale
      const g = attr(o.geometry); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      if (!perMat.has(o.material)) perMat.set(o.material, { geos: [], ombra: o.castShadow });
      perMat.get(o.material).geos.push(g); via.push(o);
    });
    via.forEach((o) => { if (o.parent) o.parent.remove(o); });
    perMat.forEach((v, mat) => {
      const colori = v.geos.some((g) => g.attributes.color);
      v.geos.forEach((g) => { if (colori && !g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); if (!colori && g.attributes.color) g.deleteAttribute('color'); });
      const m = new THREE.Mesh(THREE.BufferGeometryUtils.mergeGeometries(v.geos, false), mat);
      m.castShadow = v.ombra; m.receiveShadow = true; gruppo.add(m);
    });
    return CVR.Mezzi && CVR.Mezzi.attive ? CVR.Mezzi.compatta(gruppo) : gruppo;
  };
  /* pezzi che compaiono e scompaiono, fusi in una sola mesh che si ricostruisce quando cambiano */
  class Lotto {
    constructor(mat, ombra) { this.mat = mat; this.voci = []; this.mesh = null; this.ombra = ombra !== false; }
    add(geo) { this.voci.push({ g: attr(geo), on: true }); return this.voci.length - 1; }
    on(i, v) { this.voci[i].on = v; }
    rifai() {
      const root = CVR.S.h.root;
      if (this.mesh) { root.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh = null; }
      const gs = this.voci.filter((v) => v.on).map((v) => v.g);
      if (!gs.length) return;
      this.mesh = new THREE.Mesh(THREE.BufferGeometryUtils.mergeGeometries(gs, false), this.mat);
      this.mesh.castShadow = this.ombra; this.mesh.receiveShadow = true; root.add(this.mesh);
    }
    pezzo(i) { const m = new THREE.Mesh(this.voci[i].g.clone(), this.mat); m.castShadow = true; return m; }
  }

  /* ---------- costruzione degli oggetti (una volta, dopo la scena) ---------- */
  const obj = {};
  A.costruisci = function () {
    const S = CVR.S, h = S.h, P = S.P, xs = S.xs, root = h.root;
    const zinco = '#b9bec3';
    const mVC = h.lambert({});
    const mLegno = h.lambert({ map: h.TX.legno });
    const mImp = h.lambert({ map: h.TX.impalcato });
    const mesh = (geo, mat, ombra) => { const m = new THREE.Mesh(geo.index ? geo.toNonIndexed() : geo, mat); m.castShadow = ombra !== false; m.receiveShadow = true; return m; };
    const zc = (P.zIn + P.zOut) / 2;

    // A1: corrente intermedio e fermapiede delle campate candidate (due mesh in tutto)
    obj.A1lotti = { tubi: new Lotto(mVC), tavole: new Lotto(mLegno) };
    obj.A1 = S.CAND.A1.map((c) => {
      const y = P.liv[c.liv], xa = xs[c.i], xb = xs[c.i + 1], xm = (xa + xb) / 2;
      const it = obj.A1lotti.tubi.add(h.colora(h.tubo([xa, y + 0.5, P.zOut], [xb, y + 0.5, P.zOut], 0.022, 6), zinco));
      const iv = obj.A1lotti.tavole.add(h.colora(h.uvMondo(h.scatola(1.78, 0.15, 0.03, xm, y + 0.075, P.zOut + 0.02), 2, 0.5), '#f2c860'));
      return { it, iv, zona: S.zoneParapetto[c.liv + '-' + c.i], centro: new THREE.Vector3(xm, y + 0.3, P.zOut), y, xa, xb };
    });
    obj.A1mostra = (v, on) => { obj.A1lotti.tubi.on(obj.A1[v].it, on); obj.A1lotti.tavole.on(obj.A1[v].iv, on); };
    obj.A1rifai = () => { obj.A1lotti.tubi.rifai(); obj.A1lotti.tavole.rifai(); };
    obj.A1rifai();
    // A5: piano di calpestio in tre elementi; il centrale può mancare (una mesh in tutto)
    obj.A5lotto = new Lotto(mImp);
    obj.A5 = S.CAND.A5.map((c) => {
      const y = P.liv[c.liv], xm = (xs[c.i] + xs[c.i + 1]) / 2, w = 0.88 / 3;
      const parti = [-1, 0, 1].map((k) => obj.A5lotto.add(h.colora(h.uvMondo(h.scatola(1.77, 0.05, w - 0.006, xm, y - 0.025, zc + k * w), 1.8, 0.9), h.variaz('#ffffff', 0.05))));
      const zona = h.zona('R6', 1.6, 0.25, 0.85, xm, y + 0.08, zc);
      return { parti, zona, centro: new THREE.Vector3(xm, y - 0.02, zc), y };
    });
    obj.A5lotto.rifai(); CVR.S.zoneVuoto = obj.A5.map((b) => b.zona);
    // A4: pila di materiale (anomalia) e poco materiale che serve al lavoro (in regola)
    const pila = (grande) => {
      const gm = [];
      const file = grande ? 4 : 1, col = grande ? 3 : 2;
      for (let r = 0; r < file; r++) for (let k = 0; k < col; k++) gm.push(h.colora(h.scatola(0.42, 0.2, 0.26, -0.5 + k * 0.46, 0.1 + r * 0.21, 0), h.variaz('#b5603a', 0.12)).toNonIndexed());
      if (grande) {
        for (let k = 0; k < 3; k++) gm.push(h.colora(h.scatola(0.5, 0.14, 0.35, 0.55, 0.07 + k * 0.15, 0.15, 0, 0.2 * k), '#d8d2c4').toNonIndexed());
        gm.push(h.colora(h.scatola(0.5, 0.45, 0.32, -0.2, 0.22, 0.3), '#a04a28').toNonIndexed());
      }
      const g = new THREE.Group(); g.add(mesh(THREE.BufferGeometryUtils.mergeGeometries(gm), mVC)); root.add(g); return g;
    };
    obj.A4 = { grande: pila(true), piccola: pila(false), zona: h.zona('A4', 1.7, 1.0, 0.95, 0, -50, 0) };
    obj.A4.posizioni = S.CAND.A4.map((c) => new THREE.Vector3((xs[c.i] + xs[c.i + 1]) / 2, P.liv[c.liv], zc - 0.05));
    // A2: griglia del lucernario (già nella scena)
    obj.A2 = { griglia: S.grigliaLucernario, zona: S.zonaLucernario };
    // A6: tratti della recinzione sul marciapiede, in piedi o a terra
    const matRete = new THREE.MeshLambertMaterial({ map: h.TX.rete, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const pali = new THREE.Group(); root.add(pali);
    obj.A6 = S.CAND.A6.map(([xa, xb]) => {
      const len = xb - xa, geo = new THREE.PlaneGeometry(len, 1.9);
      const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) { uv.setX(i, uv.getX(i) * len / 0.8); uv.setY(i, uv.getY(i) * 1.9 / 0.8); }
      geo.translate(0, 0.95, 0);
      const perno = new THREE.Group(); perno.position.set((xa + xb) / 2, 0.02, 12.6); root.add(perno);
      const rete = new THREE.Mesh(geo, matRete); perno.add(rete);
      [xa, xb].forEach((x) => {
        pali.add(mesh(h.colora(h.tubo([x, 0, 12.6], [x, 2.0, 12.6], 0.022, 6), '#8a9097'), mVC));
        pali.add(mesh(h.colora(h.scatola(0.6, 0.12, 0.25, x, 0.06, 12.6), '#6c6f73'), mVC));
      });
      const zona = h.zona('R7', len - 0.2, 1.9, 0.5, (xa + xb) / 2, 0.95, 12.6);
      const zonaTerra = h.zona('R7', len - 0.2, 0.3, 1.9, (xa + xb) / 2, 0.15, 13.6);
      return { perno, zona, zonaTerra, centro: new THREE.Vector3((xa + xb) / 2, 1.0, 12.6) };
    });
    CVR.fondi(pali);
    // A7: prolunga a terra con giunta nastrata (anomalia) oppure alta, sopra il passaggio (in regola)
    const cavo = (punti, r, colore) => mesh(h.colora(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punti.map((p) => new THREE.Vector3(...p))), 64, r, 6, false), colore), mVC, false);
    const terra = [[-7.66, 0.45, 9.6], [-7.3, 0.03, 9.75], [-4.5, 0.03, 10.15], [-1.6, 0.03, 10.0], [1.5, 0.03, 10.35], [3.9, 0.03, 10.7]].concat(CVR.S.motoreBetoniera ? [[5.6, 0.03, 10.2], [6.1, 0.3, 10.35], [6.12, 0.72, 10.62]] : [[5.15, 0.4, 11.0]]);
    obj.A7 = {
      terra: new THREE.Group(), alta: new THREE.Group(),
      zone: [[-5.9, 9.95, 2.9], [-3.0, 10.05, 2.9], [0.0, 10.17, 3.1], [2.7, 10.5, 2.5]].map(([x, z, w]) => h.zona('R8', w, 0.35, 0.6, x, 0.15, z)),
      giunta: new THREE.Vector3(-1.6, 0.05, 10.0)
    };
    obj.A7.terra.add(cavo(terra, 0.012, '#e8711a'));
    obj.A7.terra.add(mesh(h.colora(h.posa(new THREE.CylinderGeometry(0.024, 0.024, 0.16, 8), -1.6, 0.035, 10.0, 0, 0, Math.PI / 2), '#16181b'), mVC, false));
    obj.A7.alta.add(cavo([[-7.66, 1.9, 9.6], [-7.66, 2.25, 12.4], [-1.4, 2.08, 12.55], [4.8, 2.08, 12.55]].concat(CVR.S.motoreBetoniera ? [[6.3, 1.9, 12.2], [6.45, 1.3, 11.1], [6.2, 0.9, 10.75]] : [[5.25, 1.6, 11.7], [5.3, 1.0, 11.2]]), 0.012, '#e8711a'));
    root.add(obj.A7.terra); root.add(obj.A7.alta);
    // A11: transenne e cartello attorno allo sbocco del canale
    const strisce = document.createElement('canvas'); strisce.width = 128; strisce.height = 16;
    const c2 = strisce.getContext('2d'); for (let k = 0; k < 8; k++) { c2.fillStyle = k % 2 ? '#ffffff' : '#d32f2f'; c2.fillRect(k * 16, 0, 16, 16); }
    const txStrisce = new THREE.CanvasTexture(strisce); txStrisce.colorSpace = THREE.SRGBColorSpace; txStrisce.wrapS = THREE.RepeatWrapping;
    const cart = document.createElement('canvas'); cart.width = 256; cart.height = 256;
    const c3 = cart.getContext('2d'); c3.fillStyle = '#fff'; c3.fillRect(0, 0, 256, 256);
    c3.beginPath(); c3.moveTo(128, 18); c3.lineTo(240, 210); c3.lineTo(16, 210); c3.closePath(); c3.fillStyle = '#f9c80e'; c3.fill(); c3.lineWidth = 12; c3.strokeStyle = '#111'; c3.stroke();
    c3.fillStyle = '#111'; c3.fillRect(120, 80, 16, 70); c3.fillRect(120, 162, 16, 16);
    c3.font = '700 22px Montserrat, Arial'; c3.textAlign = 'center'; c3.fillText('CADUTA MATERIALI', 128, 236);
    const txCart = new THREE.CanvasTexture(cart); txCart.colorSpace = THREE.SRGBColorSpace;
    const matBarre = {}, matGambe = new THREE.MeshLambertMaterial({ color: 0x9aa0a6 });
    const transenna = (lungh) => {
      const g = new THREE.Group();
      if (!matBarre[lungh]) { const m = new THREE.MeshLambertMaterial({ map: txStrisce.clone() }); m.map.repeat.set(lungh * 1.6, 1); m.map.needsUpdate = true; matBarre[lungh] = m; }
      const mBar = matBarre[lungh];
      [0.55, 0.95].forEach((y) => { const b = new THREE.Mesh(new THREE.BoxGeometry(lungh, 0.1, 0.03), mBar); b.position.y = y; b.castShadow = true; g.add(b); });
      [-lungh / 2 + 0.06, lungh / 2 - 0.06].forEach((x) => [-0.18, 0.18].forEach((dz) => {
        const l = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.05, 0.035), matGambe);
        l.position.set(x, 0.52, dz); l.rotation.x = dz > 0 ? -0.18 : 0.18; g.add(l);
      }));
      return g;
    };
    obj.A11 = { gruppo: new THREE.Group(), pezzo: () => transenna(1.9) };
    [[-0.05, 9.05, 0], [1.85, 9.05, 0], [-0.95, 7.85, Math.PI / 2], [2.75, 7.85, Math.PI / 2]].forEach(([x, z, r]) => {
      const t = transenna(1.9); t.position.set(x, 0, z); t.rotation.y = r; obj.A11.gruppo.add(t);
    });
    const cartello = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshLambertMaterial({ map: txCart }));
    cartello.position.set(0.9, 1.25, 9.07); obj.A11.gruppo.add(cartello);
    obj.A11.davanti = { x: -0.05, z: 9.05, r: 0 };
    obj.A11.bersaglio = new THREE.Vector3(-0.05, 0.6, 9.05);
    root.add(obj.A11.gruppo);
    CVR.fondi(obj.A11.gruppo);
    obj.A11.zona = h.zona('R10', 4.0, 1.2, 2.6, 0.9, 0.6, 8.2);

    A.matFantasma = new THREE.MeshBasicMaterial({ color: 0xE8711A, transparent: true, opacity: 0.35, depthWrite: false });
  };

  /* ---------- operai dei ruoli del Tempo 1 ---------- */
  let ruoli = {};          // id ruolo → operaio
  let zoneOperai = [];
  function nuovaZona(id, x, y, z, w, hh, d) {
    const el = CVR.S.zona(id, w || 0.7, hh || 1.9, d || 0.7, x, y + (hh || 1.9) / 2, z);
    zoneOperai.push(el); return el;
  }
  function togliZoneOperai() {
    zoneOperai.forEach((el) => {
      Object.values(CVR.S.zone).forEach((lista) => { const k = lista.indexOf(el); if (k >= 0) lista.splice(k, 1); });
      if (el.parentNode) el.parentNode.removeChild(el);
    });
    zoneOperai = [];
  }
  function operaio(chiave, p, opz) {
    const op = CVR.nuovoOperaio(Object.assign({ aspetto: chiave, pos: new THREE.Vector3(p.x, yDi(p), p.z), direzione: p.r, sottogola: true }, opz || {}));
    setTimeout(() => { if (op.libero && CVR.operai.has(op)) op.congela(); }, 1200);
    return op;
  }

  /* ---------- prepara la scena della partita ---------- */
  A.attive = {};
  A.prepara = function (scelte) {
    const S = CVR.S;
    A.attive = Object.assign({}, scelte);
    document.querySelectorAll('[data-corretta]').forEach((el) => { delete el.dataset.corretta; });
    const att = (id) => Object.prototype.hasOwnProperty.call(scelte, id);
    const liv = CVR.impostazioni.livello;
    // A1
    obj.A1.forEach((b, v) => { const on = att('A1') && scelte.A1 === v; obj.A1mostra(v, !on); b.zona.dataset.zona = on ? 'A1' : 'R1'; });
    obj.A1rifai();
    // A2
    obj.A2.griglia.visible = !att('A2'); obj.A2.zona.dataset.zona = att('A2') ? 'A2' : 'R4';
    // A4: pila grande dove è estratta, altrimenti poco materiale (in regola) nella prima posizione libera
    const vA4 = att('A4') ? scelte.A4 : S.CAND.A4.findIndex((c) => !A._occupate || !A._occupate.has(c.liv + '-' + c.i));
    const pA4 = obj.A4.posizioni[Math.max(0, vA4)];
    obj.A4.grande.visible = att('A4'); obj.A4.piccola.visible = !att('A4');
    (att('A4') ? obj.A4.grande : obj.A4.piccola).position.copy(pA4);
    obj.A4.zona.object3D.position.set(pA4.x, pA4.y + 0.5, pA4.z + 0.05); obj.A4.zona.dataset.zona = att('A4') ? 'A4' : 'R5';
    // A5
    obj.A5.forEach((b, v) => { const on = att('A5') && scelte.A5 === v; obj.A5lotto.on(b.parti[1], !on); b.zona.dataset.zona = on ? 'A5' : 'R6'; });
    obj.A5lotto.rifai();
    // A6
    obj.A6.forEach((f, v) => {
      const on = att('A6') && scelte.A6 === v;
      f.perno.rotation.x = on ? 1.45 : 0; f.zona.dataset.zona = on ? 'A6' : 'R7'; f.zonaTerra.dataset.zona = on ? 'A6' : 'R7';
    });
    // A7
    obj.A7.terra.visible = att('A7'); obj.A7.alta.visible = !att('A7');
    obj.A7.zone.forEach((el) => { el.dataset.zona = att('A7') ? 'A7' : 'R8'; el.object3D.position.y = att('A7') ? 0.15 : -50; });
    // A11
    obj.A11.gruppo.visible = !att('A11'); obj.A11.zona.dataset.zona = att('A11') ? 'A11' : 'R10';

    // operai dei ruoli: nuovi a ogni partita
    Object.values(ruoli).forEach((op) => { if (CVR.operai.has(op)) CVR.togliOperaio(op); });
    ruoli = {}; togliZoneOperai();
    const posto = (id) => POS[id][att(id) ? scelte[id] : 0];
    // A3 · Luca, il giovane, sul ponteggio
    let p = posto('A3');
    ruoli.A3 = operaio('luca', p, { posa: 'lavoro', sottogola: !att('A3') });
    nuovaZona(att('A3') ? 'A3' : 'R2', p.x, yDi(p), p.z);
    // A9 · Sandro all'imbocco del canale delle macerie
    p = posto('A9');
    ruoli.A9 = operaio('sandro', p, { posa: att('A9') ? 'sporto' : 'rovescia', secchio: true });
    nuovaZona(att('A9') ? 'A9' : 'R9', p.x, yDi(p), p.z + 0.15, 0.8, 1.7, 0.9);
    // A10 · Ardit a terra vicino al ponteggio
    p = posto('A10');
    ruoli.A10 = operaio('ardit', p, { posa: 'fermo', elmetto: att('A10') ? 'mano' : true });
    nuovaZona(att('A10') ? 'A10' : 'R2', p.x, yDi(p), p.z);
    // A12 · Mihai porta un tubo del ponteggio
    p = posto('A12');
    ruoli.A12 = operaio('mihai', p, { posa: 'porta', tubo: true, maniNude: att('A12') });
    nuovaZona(att('A12') ? 'A12' : 'R11', p.x, yDi(p), p.z);
    // A8 · Franco, l'esperto, sale all'esterno lungo i montanti (solo se estratta)
    if (att('A8')) {
      p = posto('A8');
      ruoli.A8 = operaio('franco', p, { posa: 'arrampica' });
      nuovaZona('A8', p.x, p.y - 0.4, p.z, 0.8, 2.2, 0.6);
    }
    // A13 · Paolo lavora sul tetto vicino alla gronda, agganciato al corrente del parapetto del ponteggio
    //       invece che al punto di ancoraggio dell'accesso (livello Avanzato)
    if (att('A13')) {
      p = posto('A13');
      const y = yDi(p);
      ruoli.A13 = operaio('paolo', p, { posa: 'ginocchio', imbracatura: true, ancoraFissa: new THREE.Vector3(p.x + 0.3, S.P.liv[3] + 1.0, S.P.zOut) });
      ruoli.A13.aggancia(true);
      nuovaZona('A13', p.x, y, p.z, 0.8, 1.3, 0.9);
    }
    // R13 · trappola del livello Avanzato: sull'impalcato con parapetto completo l'imbracatura non serve
    if (liv === 'Avanzato') {
      p = POS.R13[0];
      ruoli.R13 = operaio('giorgio', p, { posa: 'lavoro' });
      nuovaZona('R13', p.x, yDi(p), p.z);
    }
  };

  /* ---------- correzione: torna «in regola» ---------- */
  A.correggi = function (id) {
    const v = A.attive[id];
    if (v === undefined) return null;
    const S = CVR.S;
    const pos = new THREE.Vector3();
    const zonaA = (lista) => lista.forEach((el) => {
      if (el.dataset.zona !== id) return;
      el.dataset.corretta = '1';
      if (A.TIPI[id].regola) el.dataset.zona = A.TIPI[id].regola; else { el.dataset.zona = ''; el.object3D.position.y = -50; }
    });
    const segna = (el) => { if (el) el.dataset.corretta = '1'; };
    if (id === 'A1') { const b = obj.A1[v]; obj.A1mostra(v, true); obj.A1rifai(); b.zona.dataset.zona = 'R1'; segna(b.zona); pos.copy(b.centro); }
    if (id === 'A2') { obj.A2.griglia.visible = true; obj.A2.zona.dataset.zona = 'R4'; segna(obj.A2.zona); pos.set(S.lucernario.x, S.yTetto(S.lucernario.z) + 0.2, S.lucernario.z); }
    if (id === 'A4') { obj.A4.grande.visible = false; obj.A4.piccola.visible = true; obj.A4.piccola.position.copy(obj.A4.grande.position); obj.A4.zona.dataset.zona = 'R5'; segna(obj.A4.zona); pos.copy(obj.A4.grande.position).add(new THREE.Vector3(0, 0.4, 0)); }
    if (id === 'A5') { const b = obj.A5[v]; obj.A5lotto.on(b.parti[1], true); obj.A5lotto.rifai(); b.zona.dataset.zona = 'R6'; segna(b.zona); pos.copy(b.centro); }
    if (id === 'A6') { const f = obj.A6[v]; f.perno.rotation.x = 0; f.zona.dataset.zona = 'R7'; f.zonaTerra.dataset.zona = 'R7'; segna(f.zona); segna(f.zonaTerra); pos.copy(f.centro); }
    if (id === 'A7') { obj.A7.terra.visible = false; obj.A7.alta.visible = true; obj.A7.zone.forEach((el) => { el.dataset.zona = 'R8'; el.object3D.position.y = -50; }); pos.copy(obj.A7.giunta); }
    if (id === 'A11') { obj.A11.gruppo.visible = true; obj.A11.zona.dataset.zona = 'R10'; segna(obj.A11.zona); pos.copy(obj.A11.bersaglio); }
    const op = ruoli[id];
    if (op) {
      pos.copy(op.g.position).add(new THREE.Vector3(0, 1.6, 0));
      if (id === 'A3') op.sequenza([{ tipo: 'posa', posa: 'sottogola', dur: 1.6, meta: (o) => o.impostaSottogola(true) }, { tipo: 'posa', posa: 'lavoro', dur: 0.1 }]);
      if (id === 'A10') op.sequenza([{ tipo: 'posa', posa: 'sottogola', dur: 1.8, meta: (o) => { o.impostaElmetto(true); o.impostaSottogola(true); } }, { tipo: 'posa', posa: 'fermo', dur: 0.1 }]);
      if (id === 'A9') op.sequenza([{ tipo: 'posa', posa: 'rovescia', dur: 0.8 }]);
      if (id === 'A12') { op.sequenza([{ tipo: 'posa', posa: 'fermo', dur: 1.0, meta: (o) => o.impostaMani(false) }, { tipo: 'posa', posa: 'porta', dur: 0.1 }]); }
      if (id === 'A8') { op.mostra(false); }
      if (id === 'A13') {
        op.sequenza([{ tipo: 'posa', posa: 'aggancia', dur: 1.4, verso: Math.PI / 2, meta: (o) => { o.ancoraFissa = S.ancora.clone(); } }, { tipo: 'posa', posa: 'ginocchio', dur: 0.1, verso: 0 }]);
      }
      zonaA(zoneOperai);
    }
    S.aggiornaOmbre();
    return pos;
  };
  /* le anomalie non trovate si sistemano alla fine del giro, quelle trovate subito o a mano */
  A.correggiTutte = function (ids) { ids.forEach((id) => A.correggi(id)); };

  /* ---------- suggerimento che segue la posizione estratta ---------- */
  A.suggerimento = function (id, testoFoglio) {
    const v = A.attive[id];
    const S = CVR.S;
    const t = (x, val) => CVR.t(x, val);
    if (id === 'A1') return t('Guarda il bordo esterno del {n} impalcato: verso il vuoto ci sono tutti i correnti?', { n: t(NOMI_LIV[S.CAND.A1[v].liv]) });
    if (id === 'A4') return t('Percorri il {n} impalcato: si passa bene?', { n: t(NOMI_LIV[S.CAND.A4[v].liv]) });
    if (id === 'A5') return t('Guarda dove metti i piedi sul {n} impalcato.', { n: t(NOMI_LIV[S.CAND.A5[v].liv]) });
    if (id === 'A3') return t('Guarda gli elmetti di chi lavora sul {n} impalcato.', { n: t(NOMI_LIV[POS.A3[v].liv]) });
    if (id === 'A6') return t('Fai il giro della recinzione dal marciapiede: è in piedi dappertutto?');
    if (id === 'A8') return t('Guarda le facciate del ponteggio: qualcuno sale da dove non deve?');
    if (id === 'A10') return t('Guarda le teste di chi lavora a terra, vicino al ponteggio.');
    if (id === 'A12') return t('Guarda le mani di chi porta il materiale.');
    return testoFoglio ? t(testoFoglio) : '';
  };

  /* ---------- correzione con le proprie mani ---------- */
  /* restituisce { pezzo, bersaglio, fantasma, tipo } oppure null */
  A.daCorreggereAMano = function (id) {
    const v = A.attive[id], tipo = A.TIPI[id] && A.TIPI[id].mani;
    if (!tipo || v === undefined) return null;
    const S = CVR.S;
    let pezzo = null, bersaglio = null, fantasma = null;
    const fantasmaDi = (o) => { const f = o.clone(true); f.traverse((m) => { if (m.isMesh) m.material = A.matFantasma; }); return f; };
    if (id === 'A1') {
      const b = obj.A1[v];
      const parti = new THREE.Group(); parti.add(obj.A1lotti.tubi.pezzo(b.it)); parti.add(obj.A1lotti.tavole.pezzo(b.iv));
      fantasma = fantasmaDi(parti);
      parti.position.set(-(b.xa + b.xb) / 2, -b.y - 0.3, -S.P.zOut);
      pezzo = new THREE.Group(); pezzo.add(parti);
      bersaglio = b.centro.clone();
    } else if (id === 'A2') {
      const gr = obj.A2.griglia;
      const g = new THREE.Group(); const c = gr.clone(true); c.visible = true; c.position.set(0, -0.18, 0); g.add(c); pezzo = g;
      fantasma = fantasmaDi(gr); fantasma.visible = true; gr.parent.add(fantasma);
      bersaglio = new THREE.Vector3(S.lucernario.x, S.yTetto(S.lucernario.z) + 0.15, S.lucernario.z);
      return { pezzo, bersaglio, fantasma, tipo, figlio: true };
    } else if (id === 'A5') {
      const b = obj.A5[v];
      fantasma = fantasmaDi(obj.A5lotto.pezzo(b.parti[1]));
      const c = obj.A5lotto.pezzo(b.parti[1]); c.position.set(-b.centro.x, -b.y + 0.02, -b.centro.z);
      pezzo = new THREE.Group(); pezzo.add(c);
      bersaglio = b.centro.clone();
    } else if (id === 'A11') {
      pezzo = obj.A11.pezzo(); pezzo.scale.setScalar(0.6);
      fantasma = fantasmaDi(obj.A11.pezzo()); fantasma.position.set(obj.A11.davanti.x, 0, obj.A11.davanti.z); fantasma.rotation.y = obj.A11.davanti.r;
      bersaglio = obj.A11.bersaglio.clone();
    } else if (id === 'A6') {
      const f = obj.A6[v];
      return { pezzo: null, bersaglio: new THREE.Vector3(f.centro.x, 0.3, 13.5), fantasma: null, tipo, alza: f };
    }
    if (fantasma && !fantasma.parent) CVR.S.h.root.add(fantasma);
    return { pezzo, bersaglio, fantasma, tipo };
  };
  /* animazione della recinzione che si rialza */
  A.rialza = function (f, fine) {
    let t = 0; const r0 = f.perno.rotation.x;
    const n = CVR.partita;
    CVR.anima((dt) => { if (n !== CVR.partita) return false; t += dt / 900; f.perno.rotation.x = r0 * (1 - Math.min(1, t)); if (t >= 1) { if (fine) fine(); return false; } return true; });
  };

  /* ---------- per il Tempo 2: gli operai del giro escono di scena ---------- */
  /* nel Tempo 2 la squadra è quella che sale: gli operai del giro escono di scena (stessi personaggi) */
  A.liberaPerOsservazione = function () {
    Object.values(A.operai()).forEach((op) => { if (CVR.operai.has(op)) op.mostra(false); });
    zoneOperai.forEach((el) => { el.object3D.position.y = -50; });
  };
  A.operai = () => ruoli;
})();
