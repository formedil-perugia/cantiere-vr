/* Cantiere VR · Le fasi di lavoro: una descrizione sola, due schemi.
   CVR.fase({...}) prepara per la stessa scena
   · «Comportamenti»: giro con otto anomalie, osservazione di una riga della scheda, feedback (come i primi cantieri);
   · «Scuola»: vedo, provo con la guida, faccio da solo (il motore è js/scuola.js, lo stesso della PLE).
   Le fasi stanno in js/fasi/*.js. Gli operai sono personaggi inventati. */
(function () {
  'use strict';
  const CVR = window.CVR, THREE = window.THREE, T_ = (x) => x, V = (x) => x, P3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const t = (x, v) => CVR.t(x, v), U = CVR.SitoComune, niente = () => {};
  CVR.FASI = {}; const link = new URLSearchParams(location.search).get('sc'), SCUOLA = link === null ? CVR.impostazioni.schema === 'scuola' : link === '1';

  /* ================= oggetti comuni: ogni funzione disegna dentro un gruppo (g, h) ================= */
  const Kit = (CVR.Kit = {}), sc = (...a) => U.sc(...a), tb = (...a) => U.tb(...a), geo = (...a) => U.geo(...a);
  const cil = (r1, r2, a, n) => new THREE.CylinderGeometry(r1, r2, a, n || 18);
  /* se tutti i punti stanno sopra il pavimento, anche la curva ci resta */
  Kit.tubo = (g, h, hex, punti, r) => { r = r || 0.02; let c = new THREE.CatmullRomCurve3(punti.map((p) => P3(...p))); if (Math.min(...punti.map((p) => p[1])) >= 0) { const l = c.getPoints(40); if (l.some((p) => p.y < r)) { l.forEach((p) => { p.y = Math.max(p.y, r); }); c = new THREE.CatmullRomCurve3(l); } } geo(g, h, hex, new THREE.TubeGeometry(c, 36, r, 8, false)); };
  /* un cavo a terra resta a terra: tra due punti bassi la curva non deve scendere sotto il pavimento */
  const piega = (p) => { const o = []; p.forEach((a, i) => { o.push(a); const b = p[i + 1]; if (b) [0.33, 0.66].forEach((u, j) => o.push([a[0] + (b[0] - a[0]) * u + (j ? 0.08 : -0.08), Math.max(0.02, a[1] < b[1] ? a[1] + (b[1] - a[1]) * u * u : b[1] + (a[1] - b[1]) * (1 - u) * (1 - u)), a[2] + (b[2] - a[2]) * u + (j ? -0.09 : 0.09)])); }); return o; };
  Kit.aspiratore = (x, z, r) => (g, h) => { geo(g, h, '#c62828', cil(0.21, 0.23, 0.42).translate(x, 0.36, z)); geo(g, h, '#26282c', cil(0.22, 0.21, 0.16).translate(x, 0.65, z)); geo(g, h, '#1d2024', cil(0.05, 0.05, 0.1, 10).rotateZ(Math.PI / 2).translate(x + 0.22, 0.42, z)); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => geo(g, h, '#111', new THREE.SphereGeometry(0.045, 8, 6).translate(x + a * 0.15, 0.05, z + b * 0.15))); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => geo(g, h, '#1d2024', cil(0.022, 0.03, 0.1, 8).translate(x + a * 0.15, 0.12, z + b * 0.15))); sc(g, h, '#fff', 0.16, 0.09, 0.012, x, 0.42, z + 0.225); };
  Kit.scanalatrice = (x, y, z, senzaCarter) => (g, h) => { sc(g, h, '#1f6fa8', 0.12, 0.13, 0.34, x, y, z + 0.17); sc(g, h, '#22262a', 0.09, 0.1, 0.16, x, y - 0.02, z + 0.4); tb(g, h, '#22262a', [x - 0.13, y + 0.05, z + 0.12], [x + 0.13, y + 0.05, z + 0.12], 0.018); if (!senzaCarter) sc(g, h, '#8b9198', 0.11, 0.27, 0.16, x, y, z - 0.02); [-0.02, 0.02].forEach((d) => geo(g, h, '#cfd4d8', cil(0.115, 0.115, 0.004, 28).rotateZ(Math.PI / 2).translate(x + d, y, z - 0.05))); };
  Kit.macerie = (x, z, n, r) => (g, h) => { for (let k = 0; k < n; k++) geo(g, h, ['#b06a48', '#c9beb0', '#9c5a3c'][k % 3], new THREE.IcosahedronGeometry(0.05 + (k * 7 % 5) * 0.022, 0).rotateY(k).translate(x + Math.sin(k * 2.4) * r * (0.3 + (k % 4) / 4), 0.05 + (k % 3) * 0.035, z + Math.cos(k * 1.7) * r * (0.3 + (k % 5) / 5))); };
  Kit.secchio = (x, z, hex) => (g, h) => { geo(g, h, hex || '#2b2f34', cil(0.16, 0.13, 0.28).translate(x, 0.14, z)); geo(g, h, '#a9b0b6', new THREE.TorusGeometry(0.15, 0.008, 6, 18, Math.PI).translate(x, 0.28, z)); };
  Kit.sacchi = (x, z, n) => (g, h) => { for (let k = 0; k < n; k++) geo(g, h, k % 2 ? '#d8cfbd' : '#cdc3af', new THREE.CapsuleGeometry(0.13, 0.4, 4, 10).rotateZ(Math.PI / 2).scale(1, 0.62, 1.35).translate(x + (k % 2) * 0.04, 0.09 + k * 0.155, z)); };
  Kit.quadro = (x, z, r) => (g, h) => { const q = new THREE.Group(); sc(q, h, '#e8a21a', 0.46, 0.62, 0.2, 0, 1.2, 0); sc(q, h, '#30353b', 0.38, 0.26, 0.02, 0, 1.34, 0.105); [-0.12, 0, 0.12].forEach((d) => geo(q, h, '#1f5fae', cil(0.035, 0.035, 0.05, 12).rotateX(Math.PI / 2).translate(d, 1.04, 0.115))); [-0.17, 0.17].forEach((d) => tb(q, h, '#8a9097', [d, 0, 0], [d, 0.9, 0], 0.016)); q.position.set(x, 0, z); q.rotation.y = r || 0; g.add(q); };
  Kit.cavo = (punti, nastro) => (g, h) => { punti = piega(punti); Kit.tubo(g, h, '#e8711a', punti, 0.012); if (nastro) { geo(g, h, '#0d0e10', cil(0.026, 0.026, 0.17, 8).rotateZ(Math.PI / 2).translate(...nastro)); geo(g, h, '#d08a3a', cil(0.017, 0.017, 0.05, 8).rotateZ(Math.PI / 2).translate(nastro[0] + 0.11, nastro[1], nastro[2])); } };
  Kit.cavalletti = (x, z, largo, alto, tavole) => (g, h) => { const n = largo > 1.9 ? 3 : 2; for (let k = 0; k < n; k++) { const c = x - largo / 2 + 0.2 + (largo - 0.4) * k / (n - 1); [-0.38, 0.38].forEach((d) => { tb(g, h, '#e8a21a', [c - 0.16, 0, z + d], [c, alto - 0.05, z + d], 0.018); tb(g, h, '#e8a21a', [c + 0.16, 0, z + d], [c, alto - 0.05, z + d], 0.018); }); tb(g, h, '#e8a21a', [c, alto - 0.05, z - 0.45], [c, alto - 0.05, z + 0.45], 0.022); } for (let k = 0; k < tavole; k++) U.legno(g, h, largo, 0.045, 0.21, x, alto, z - 0.345 + k * 0.23); };
  Kit.transenna = (xa, za, xb, zb) => (g, h) => { const n = Math.max(2, Math.round(Math.hypot(xb - xa, zb - za) / 0.34)); [[xa, za], [xb, zb]].forEach(([x, z]) => { tb(g, h, '#9aa0a6', [x, 0, z], [x, 1.05, z], 0.022); geo(g, h, '#3a3f45', cil(0.17, 0.19, 0.06).translate(x, 0.03, z)); }); [0.55, 1.0].forEach((y) => { for (let k = 0; k < n; k++) tb(g, h, k % 2 ? '#ffffff' : '#d32f2f', [xa + (xb - xa) * k / n, y, za + (zb - za) * k / n], [xa + (xb - xa) * (k + 1) / n, y, za + (zb - za) * (k + 1) / n], 0.024, 6); }); };
  const cartelli = {};
  /* il palo di un cartello, con la sua base */
  Kit.sostegno = (x, z, a, da) => (g, h) => { tb(g, h, '#8a9097', [x, da || 0, z], [x, a, z], 0.02, 7); if (!da) geo(g, h, '#3a3f45', cil(0.15, 0.17, 0.03).translate(x, 0.015, z)); };
  /* scritte a due facce: da dietro non si leggono al contrario */
  const dueFacce = (w, a) => THREE.BufferGeometryUtils.mergeGeometries([new THREE.PlaneGeometry(w, a), new THREE.PlaneGeometry(w, a).rotateY(Math.PI)], false);
  Kit.cartello = (testo, x, y, z, r, hex, w) => (g, h) => { const k = testo + (hex || ''), tx = cartelli[k] = cartelli[k] || h.tela(512, 256, (c) => { c.fillStyle = hex || '#1f3864'; c.fillRect(0, 0, 512, 256); c.strokeStyle = '#fff'; c.lineWidth = 10; c.strokeRect(12, 12, 488, 232); c.fillStyle = '#fff'; c.textAlign = 'center'; const p = testo.split('\n'); let f = 74; do c.font = `800 ${f--}px Montserrat, Arial`; while (Math.max(...p.map((s) => c.measureText(s).width)) > 440); p.forEach((s, i) => c.fillText(s, 256, 128 + f * 0.36 + (i - (p.length - 1) / 2) * f * 1.15)); }); const m = new THREE.Mesh(dueFacce(w || 0.6, (w || 0.6) / 2), new THREE.MeshLambertMaterial({ map: tx })); m.position.set(x, y, z); m.rotation.y = r || 0; g.add(m); };
  /* DPI addosso agli operai: si appendono alla testa e seguono la posa */
  Kit.indossa = function (op, cosa, si) {
    op.dpi = op.dpi || {}; let g = op.dpi[cosa];
    if (!g && si) {
      g = op.dpi[cosa] = new THREE.Group(); const h = CVR.S.h;
      if (cosa === 'maschera') { geo(g, h, '#f4f6f7', new THREE.SphereGeometry(0.062, 14, 10).scale(0.95, 0.85, 0.75).translate(0, 0.055, 0.098)); geo(g, h, '#2f6fb0', cil(0.02, 0.02, 0.02, 12).rotateX(Math.PI / 2).translate(0, 0.05, 0.148)); }
      if (cosa === 'cappuccio') geo(g, h, '#eef1f0', new THREE.SphereGeometry(0.125, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.78).scale(1, 1.15, 1.02).rotateX(-0.55).translate(0, 0.1, -0.012));
      if (cosa === 'pieno') { geo(g, h, '#1d2a35', new THREE.SphereGeometry(0.105, 18, 12, 0, Math.PI, 0.7, 1.7).translate(0, 0.095, 0.045)); geo(g, h, '#111418', cil(0.03, 0.035, 0.05, 14).rotateX(Math.PI / 2).translate(0, 0.035, 0.15)); [-1, 1].forEach((s) => geo(g, h, '#d8437a', cil(0.036, 0.036, 0.04, 16).rotateX(Math.PI / 2).rotateY(s * 0.7).translate(s * 0.07, 0.03, 0.135))); }
      if (cosa === 'cuffie') { [-1, 1].forEach((s) => geo(g, h, '#e02020', cil(0.05, 0.05, 0.055, 16).rotateZ(Math.PI / 2).translate(s * 0.118, 0.105, 0.0))); }
      if (cosa === 'occhiali') { sc(g, h, '#2f7fc0', 0.17, 0.05, 0.02, 0, 0.128, 0.112); [-1, 1].forEach((s) => sc(g, h, '#22262a', 0.012, 0.014, 0.12, s * 0.09, 0.13, 0.055)); }
      const testa = op.reale ? op.ossa.find((b, i) => op.M.ossa[i].nome === 'Bip01_Head' || /Head$/.test(op.M.ossa[i].nome)) : op.collo;
      if (op.reale) { const p = op.M.ossa.find((b) => /Head$/.test(b.nome)), q = p.q ? p.q.clone().invert() : new THREE.Quaternion(), w = new THREE.Group(); w.quaternion.copy(q); g.position.y = 0.015; w.add(g); testa.add(w); } else testa.add(g);
    }
    if (g) g.visible = si;
  };
  const visoDpi = (g, h, x, y, z) => { geo(g, h, '#f4f6f7', new THREE.SphereGeometry(0.075, 14, 10).scale(1, 0.85, 0.75).translate(x - 0.22, y + 0.05, z)); geo(g, h, '#2f6fb0', cil(0.024, 0.024, 0.02, 12).rotateX(Math.PI / 2).translate(x - 0.22, y + 0.05, z + 0.06)); sc(g, h, '#2f7fc0', 0.17, 0.055, 0.03, x, y + 0.035, z + 0.02); [-1, 1].forEach((s) => sc(g, h, '#22262a', 0.012, 0.014, 0.12, x + s * 0.085, y + 0.04, z - 0.05)); [-1, 1].forEach((s) => geo(g, h, '#e02020', cil(0.05, 0.05, 0.05, 16).rotateZ(Math.PI / 2).translate(x + 0.24 + s * 0.075, y + 0.06, z))); geo(g, h, '#22262a', new THREE.TorusGeometry(0.078, 0.009, 6, 16, Math.PI).translate(x + 0.24, y + 0.08, z)); };
  /* i DPI del viso: appesi al supporto dell'ingresso e, nella scuola, su un tavolino nella zona di lavoro */
  Kit.dpiViso = (g, h) => { sc(g, h, '#8a9097', 0.75, 0.03, 0.26, 0, -0.62, 0); tb(g, h, '#8a9097', [0, -0.62, 0], [0, 0, 0], 0.012); visoDpi(g, h, 0, -0.6, 0); };
  Kit.mensola = (x, z) => (g, h) => { U.legno(g, h, 1.0, 0.05, 0.5, x, 0.9, z); [[-0.42, -0.2], [0.42, -0.2], [-0.42, 0.2], [0.42, 0.2]].forEach(([a, b]) => tb(g, h, '#8a9097', [x + a, 0, z + b], [x + a, 0.88, z + b], 0.016)); visoDpi(g, h, x, 0.925, z); };
  let tSfumo = null; const sfumo = () => { if (!tSfumo) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); tSfumo = new THREE.CanvasTexture(c); } return tSfumo; };
  /* nuvola di polvere: punti chiari che salgono, si accende e si spegne */
  Kit.sfumo = () => sfumo();
  Kit.nuvola = function (x, y, z, hex, raggio) {
    const n = 90, a = new Float32Array(n * 3), f = Array.from({ length: n }, () => [Math.random(), Math.random() * 6.28, Math.random()]), gm = new THREE.BufferGeometry(); gm.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const m = new THREE.Points(gm, new THREE.PointsMaterial({ map: sfumo(), color: hex || '#d9cfc0', size: 0.42, transparent: true, opacity: 0, depthWrite: false })); m.position.set(x, y, z); m.frustumCulled = false; m.visible = false; CVR.S.h.root.add(m);
    const o = { m, forza: 0, meta: 0 }; o.accendi = (v) => { o.meta = v; if (v) { m.visible = true; if (!o.vivo) { o.vivo = true; CVR.anima(o.tick); } } };
    let u = 0; o.tick = (dt) => { u += dt / 2600; o.forza += (o.meta - o.forza) * Math.min(1, dt / 500); m.material.opacity = o.forza * 0.6; for (let k = 0; k < n; k++) { const q = (f[k][0] + u) % 1, r = (raggio || 0.8) * (0.15 + q) * (0.4 + f[k][2] * 0.6); a[k * 3] = Math.cos(f[k][1]) * r; a[k * 3 + 1] = q * 1.1 - 0.2; a[k * 3 + 2] = Math.sin(f[k][1]) * r * 0.7 + q * 0.3; } gm.attributes.position.needsUpdate = true; if (!o.meta && o.forza < 0.02) { m.visible = false; o.vivo = false; return false; } return true; };
    return o;
  };

  /* ---------- pannello degli indicatori: polvere, rumore, carico… di quello che sta succedendo adesso ---------- */
  Kit.pannelloIndicatori = function (h, voci, x, y, z, r) {
    const cv = document.createElement('canvas'); cv.width = 640; cv.height = 110 + voci.length * 92; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const m = new THREE.Mesh(dueFacce(1.5, 1.5 * cv.height / 640), new THREE.MeshBasicMaterial({ map: tx })); m.position.set(x, y, z); m.rotation.y = r || 0; h.root.add(m);
    if (!CVR.Cantiere.sito.chiuso) Kit.vivo(h, Kit.posto((g, h2) => [-0.62, 0.62].forEach((a) => { tb(g, h2, '#3a3f45', [a, 0, -0.03], [a, y + 0.45, -0.03], 0.02, 7); sc(g, h2, '#26282c', 0.1, 0.03, 0.5, a, 0.02, -0.03); }), x, 0, z, r || 0), true);
    const o = { m, liv: voci.map(() => 0.15), disegna() {
      const c = cv.getContext('2d'), W = 640; c.fillStyle = '#14181d'; c.fillRect(0, 0, W, cv.height); c.fillStyle = '#E8711A'; c.fillRect(0, 0, W, 12); c.textAlign = 'left'; c.fillStyle = '#cdd5dc'; c.font = '700 34px Montserrat, Arial'; c.fillText(t(T_('Che cosa arriva al corpo')), 30, 66, 580);
      voci.forEach((v, i) => { const y0 = 96 + i * 92, l = o.liv[i], col = l < 0.34 ? '#35b567' : l < 0.67 ? '#f0a020' : '#e5402e'; c.fillStyle = '#fff'; c.font = '700 32px Montserrat, Arial'; c.fillText(t(v), 30, y0 + 28, 400); c.textAlign = 'right'; c.fillStyle = col; c.fillText(t(l < 0.34 ? T_('basso') : l < 0.67 ? T_('medio') : T_('alto')), 610, y0 + 28, 170); c.textAlign = 'left'; c.fillStyle = '#39414a'; c.fillRect(30, y0 + 42, 580, 22); c.fillStyle = col; c.fillRect(30, y0 + 42, 580 * Math.max(0.04, l), 22); }); tx.needsUpdate = true; },
    metti(l) { o.liv = voci.map((v, i) => Math.max(0, Math.min(1, l[i] === undefined ? 0.15 : l[i]))); o.disegna(); } };
    o.disegna(); return o;
  };

  /* ---------- ambienti ---------- */
  const TX = {};
  const mattoni = (h) => TX.matt || (TX.matt = h.tela(512, 512, (c) => { c.fillStyle = '#b9ada0'; c.fillRect(0, 0, 512, 512); for (let r = 0; r < 16; r++) for (let k = -1; k < 5; k++) { const q = (r * 13 + k * 29) % 7; c.fillStyle = ['#b5643f', '#a95a38', '#bd6e48', '#ad6040', '#b86a47', '#a25334', '#c07450'][(q + 7) % 7]; c.fillRect(k * 128 + (r % 2) * 64 + 3, r * 32 + 3, 122, 26); } }));
  const cemento = (h) => TX.cem || (TX.cem = h.tela(256, 256, (c) => { c.fillStyle = '#b4b2ac'; c.fillRect(0, 0, 256, 256); const q = (n) => { const v = Math.sin(n * 127.1) * 43758.5; return v - Math.floor(v); }; for (let k = 0; k < 700; k++) { const s = k % 2; c.fillStyle = `rgba(${s ? 80 : 240},${s ? 78 : 238},${s ? 74 : 232},.05)`; c.beginPath(); c.ellipse(q(k) * 256, q(k + 7000) * 256, 2 + q(k + 3000) * 16, 1 + q(k + 5000) * 9, q(k + 100) * 3, 0, 7); c.fill(); } }));
  /* stanza al piano terra in ristrutturazione, aperta davanti: x −7…7, z −5…3.4 */
  Kit.cemento = cemento;
  Kit.interno = function (h, S, titolo, righe) { CVR.Cantiere.sito.chiuso = true;
    S.livelli = { terra: 0, lavoro: 0 }; U.sole(h, 0, 1, 2, 17, 13); U.terreno(h, [['erba', -220, 220, -220, 220, -0.012], ['ghiaia', -11, 11, -8, 12.6, 0]]); U.citta(h, S, titolo, righe); U.postazione(h, true);
    h.lotto('muro', h.lambert({ map: mattoni(h) }), 1.05, 1.05); h.lotto('pavimento', h.lambert({ map: cemento(h) }), 2, 2, false, true);
    h.aggiungi('pavimento', h.scatola(14.4, 0.06, 8.6, 0, -0.012, -0.8), '#ffffff'); h.aggiungi('muro', h.scatola(14.4, 3.4, 0.24, 0, 1.7, -5.1), '#fff'); [-7.1, 7.1].forEach((x) => h.aggiungi('muro', h.scatola(0.24, 3.4, 8.5, x, 1.7, -0.85), '#fff')); h.ostacolo(14.4, 3.1, 0.3, 0, 1.55, -5.1); [-7.1, 7.1].forEach((x) => h.ostacolo(0.3, 3.1, 8.5, x, 1.55, -0.85));
    [-6.9, -2.3, 2.3, 6.9].forEach((x) => h.aggiungi('pavimento', h.scatola(0.3, 3.1, 0.3, x, 1.55, 3.3), '#e2dfd8')); h.aggiungi('pavimento', h.scatola(14.4, 0.32, 0.34, 0, 3.24, 3.3), '#e2dfd8');
    const s = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.2, 8.7), new THREE.MeshLambertMaterial({ map: cemento(h), color: 0xdedcd6 })); s.position.set(0, 3.5, -0.85); h.root.add(s);
    if (h.sole.castShadow) { const luce = new THREE.HemisphereLight(0xffffff, 0xcfc8bb, 0.35); h.root.add(luce); }
    h.navPiano('terra', -10.5, 10.5, 3.7, 16.5, 0, 0); h.navPiano(SCUOLA ? 'terra' : 'lavoro', -6.6, 6.6, -4.6, 3.7, 0, 0); h.ostacolo(400, 0.02, 400, 0, -0.03, 0);
    S.ancora = P3(0, 1.4, 3.6); S.lineaVita = S.lineaAccesso = { a: S.ancora.clone(), b: P3(0, -30, 0) };
    S.punti = { partenza: P3(0.5, 0, 14.4), guarda: P3(0, 1.4, 0), dpi: P3(-1.5, 0, 12.2), guardaDpi: P3(-1.9, 1.2, 11.0), rosa: P3(-2.9, 0, 10.0), accesso: P3(0, 0, 2.6), puntoA: P3(3.4, 0, 8.2), puntoB: P3(2.4, 0, 1.6), secchio: P3(0.8, 0.13, 1.6) };
  };

  /* velo scuro davanti agli occhi: i pannelli restano sopra */
  Kit.ilVelo = () => { if (!Kit.velo) { Kit.velo = new THREE.Mesh(new THREE.SphereGeometry(0.75, 20, 14), new THREE.MeshBasicMaterial({ color: 0x10151c, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false })); Kit.velo.renderOrder = 5; CVR.camera.object3D.add(Kit.velo); } return Kit.velo; };
  Kit.davantiAlVelo = () => setTimeout(() => { const p = CVR.Gioco.P; if (p && p.el) p.el.object3D.traverse((m) => { if (m.isMesh) { m.renderOrder = 9; m.material.transparent = true; } }); }, 60);
  Kit.sfumaVelo = (a, ms, poi) => { const v = Kit.ilVelo(), da = v.material.opacity; v.visible = true; let u = 0; CVR.anima((dt) => { u = Math.min(1, u + dt / ms); v.material.opacity = da + (a - da) * u; if (u < 1) return true; if (!a) v.visible = false; if (poi) poi(); return false; }); };
  /* ================= salto nel tempo: vent'anni dopo, una scena di tutti i giorni ================= */
  Kit.salto = function (s, fine) {
    if (!s || !CVR.opz('salto')) return fine(); const G = CVR.Gioco;
    const v = Kit.ilVelo(); v.visible = true; Kit.davantiAlVelo(); const sfuma = Kit.sfumaVelo;
    const fiato = (k) => { if (s.tipo === 'corpo') CVR.Suoni.tono(70, 0.5, 'sine', 0.03 + k * 0.012); else if (s.tipo === 'udito') CVR.Suoni.tono(3900, 2.4, 'sine', 0.012 + k * 0.006); else [0, 0.55].forEach((d) => CVR.Suoni.tono(d ? 105 : 150, 0.4, 'sawtooth', 0.012 + k * 0.008, d)); };
    const passo = (k) => {
      if (k >= s.passi.length) { sfuma(0, 700); return G.apri({ blocchi: [{ tipo: 'etichetta', t: t(T_('Di nuovo oggi')) }, { tipo: 'titolo', t: t(T_('Il lavoro è ancora da fare')) }, Object.assign(G.testoV(s.oggi), { t: t(s.oggi) }), { tipo: 'bottoni', voci: [{ id: 'ok', t: t(s.gesto), stile: 'primario' }] }], azione: () => { CVR.Suoni.ok(); G.chiudi(); if (!s.bene) { v.visible = false; return fine(); } sfuma(0.35, 500, () => G.apri({ blocchi: [{ tipo: 'etichetta', t: t(T_('Vent\'anni dopo, con il gesto giusto')) }, Object.assign(G.testoV(s.bene), { t: t(s.bene), peso: 700, colore: CVR.COL.blu }), { tipo: 'bottoni', voci: [{ id: 'ok', t: t(T_('Scelgo questo finale')), stile: 'primario' }] }], azione: () => { CVR.Suoni.trovato(); G.chiudi(); sfuma(0, 400, () => { v.visible = false; fine(); }); } })); } }); }
      fiato(k); sfuma(0.5 + k * 0.12, 600); const [x, b, come] = s.passi[k], poi = () => setTimeout(() => passo(k + 1), (350 + k * 500) / (CVR.velocita || 1));   // come: 'orecchio' = la frase si sente ovattata, 'mani' = il bottone non si chiude
      G.apri({ voce: come === 'orecchio' ? false : null, blocchi: [{ tipo: 'etichetta', t: t(T_('Vent\'anni dopo')) }, Object.assign(G.testoV(x), { t: t(x) }), { tipo: 'bottoni', voci: [{ id: 'ok', t: t(b), stile: 'primario' }] }], azione: () => { G.chiudi(); if (Kit.orecchio) { try { Kit.orecchio.pause(); } catch (e) { /* già finito */ } Kit.orecchio = null; } if (come === 'mani') Kit.abbottona(poi); else poi(); } }); if (come === 'orecchio') Kit.ovattato(x, niente);
    };
    const x = V('Adesso un salto nel tempo: trenta secondi, vent\'anni più avanti. Se non ti va, puoi saltarlo.');
    G.apri({ blocchi: [{ tipo: 'etichetta', t: t(T_('Salto nel tempo')) }, Object.assign(G.testoV(x), { t: t(x) }), { tipo: 'bottoni', voci: [{ id: 'si', t: t(T_('Vai avanti di vent\'anni')), stile: 'primario' }, { id: 'no', t: t(T_('Salta')) }] }], azione: (id) => { G.chiudi(); if (id === 'no') { v.visible = false; return fine(); } passo(0); } });
  };

  /* ================= fabbrica: dalla descrizione ai due schemi ================= */
  const FRASI = {
    'Giorno': ['È lunedì. Sono le sette e mezza: la squadra riprende dopo il fine settimana.', 'È martedì. Sono le sette e quaranta.', 'È giovedì. Sono le otto meno un quarto e il lavoro va avanti da ieri.', 'È venerdì. Sono le sette e mezza: oggi si chiude questa parte.'],
    'Rosa': ['Buongiorno. Oggi il giro lo fai tu: io preparo i documenti.', 'Guarda tutto, anche quello che è in regola. Se trovi qualcosa, dimmi cosa e perché.', 'Adesso guarda solo il gesto della riga, un passaggio alla volta.', 'Domani lo rivedi tu. Il gesto si controlla spesso e per poco, come oggi.'],
    'Radio': ['Qui Rosa: il furgone dei materiali arriva tra mezz\'ora.', 'Pausa alle dieci, come sempre.', 'Chi ha finito passa dal magazzino.'],
    'Note e azioni correttive': ['Feedback subito sul gesto, a chi lo fa e a chi no', 'Nuova osservazione nei prossimi giorni, con la stessa riga', 'Ripasso in squadra del gesto prima di iniziare', 'Controllo delle attrezzature e delle protezioni']
  };
  /* che cosa si dice a chi, fermato, fa il gesto giusto: subito e con il nome del gesto (solo le fasi con «Ferma!») */
  const COSI = {
    sottomurazione: V('Così: hai guardato le pareti prima di scendere.'), abitata: V('Così: hai chiesto il verbale prima di iniziare.'), acciaio: V('Così: il secondo agganciato prima di staccare il primo.'),
    xlam: V('Così: il parapetto prima del pannello.'), galleria: V('Così: la cabina resta sotto le centine.'), roccia: V('Così: anticaduta collegato prima di calarti.'), fiume: V('Così: giubbotto allacciato prima di scendere.'),
    fotovoltaico: V('Così: agganciato prima di salire sul tetto.'), demolizione: V('Così: si parte dall\'alto.'), prefabbricati: V('Così: prima i puntelli, poi si sgancia.'), escavatore: V('Così: fuori dalla traiettoria della benna.'),
    elettrico: V('Così: lucchetto e cartello prima di toccare.'), pozzetto: V('Così: la fune agganciata prima di scendere.'), gronde: V('Così: agganciato prima di chinarti.'), ascensore: V('Così: la barriera prima di andare via.'),
    ponteggio: V('Così: la botola chiusa dietro di te.'), castello: V('Così: agganciato prima di aprire il varco.'), disarmo: V('Così: hai guardato l\'ordine prima di togliere.'), scarico: V('Così: si sgancia a carico appoggiato.'),
    telescopico: V('Così: braccio ritratto prima di muoverti.'), miniescavatore: V('Così: cintura allacciata prima di avviare.'), serbatoio: V('Così: hai letto la misura prima di iniziare.')
  };
  CVR.fase = function (d) {
    d.gate = Object.assign({ dove: [0, 1.7, 3.5], entra: [0.6, 0, 1.4], mira: [0, 1.2, -4], prima: T_('Prima di entrare: fai il controllo qui accanto.') }, d.gate); if (d.indicatori && !d.indicatori.dove) d.indicatori.dove = [-6.2, 1.75, -4.86, 0];
    CVR.FASI[d.k] = d; const n = d.n, A0 = (i) => 'A' + (n * 10 + i), R0 = (i) => 'R' + (n * 10 + i), k = d.k, ID = d.riga;
    // testi del cantiere: quasi tutti comuni, cambiano il gesto osservato e il DPI dell'ingresso
    const x = { metaOk: T_('Zona di lavoro controllata'), metaDa: T_('Entra anche nella zona di lavoro'), metaNo: T_('Non sei ancora entrato nella zona di lavoro.'), prevedi: T_('Farà il gesto della riga?'), naPrev: T_('Il gesto non serviva: previsione non contata.'),
      dpi2: d.dpi2, dpiClic: V('Sul tavolo e sul supporto ci sono i tuoi DPI. Puntali e clicca per indossarli.'), dpiVR: V('Sul tavolo e sul supporto ci sono i tuoi DPI. Puntali e premi il grilletto per indossarli.'), sottoOk: V('Elmetto indossato e allacciato: il gesto si fa prima di iniziare.'), dpi2Ok: d.dpi2Ok,
      giro: V('Ci sono {n} anomalie, insieme a molte cose in regola. Quando ne vedi una, puntala e {p}. Entra anche nella zona di lavoro.'), gateLontano: T_('Avvicinati all\'ingresso della zona di lavoro.'), gateOk: 'Ora puoi entrare nella zona di lavoro.', vento: '',
      oss1: V('Per ogni passaggio segna una tacca: sicura se fa il gesto della riga, a rischio se lo salta, N/A se in quel momento non serve.'), oss2: V('Prima di ogni passaggio prevedi sulla cartellina se farà il gesto.'), puntoA: T_('Da lontano, fuori dalla zona di lavoro'), puntoB: T_('Vicino alla zona di lavoro'),
      ferma: d.ferma, cosi: COSI[k] || d.cosi, proprioOra: T_('Proprio ora qualcuno sta per iniziare il lavoro. Che cosa fai?'), perso: T_('Passaggio {n}: {chi} ha lavorato mentre eri via'), persoOk: T_('Aveva fatto il gesto della riga.'), persoNo: T_('Non aveva fatto il gesto: nessuno l\'ha visto.'), vicino: T_('In {n} passaggi eri a meno di 5 metri da chi lavora.'),
      fbNo: T_('A chi ha saltato il gesto dici:'), fbSi: T_('E a chi ha fatto il gesto?'), tuttiOk: T_('Nella seconda osservazione tutti hanno fatto il gesto: il lavoro poteva continuare.'), alzaClic: '', alzaVR: '' };
    CVR.CANTIERI[k] = { k, fase: d, modello: d.modello, scuola: SCUOLA, gruppo: d.gruppo, siFacile: T_('Lo fa'), noFacile: T_('Non lo fa'), nome: d.nome, titolo: d.titolo, abito: null, dpiKit: d.dpiKit, riga: ID, idTut: 'TUT' + n, rigaDpi: d.rigaDpi, idGate: 'AGG' + n, livGate: 'terra', livMeta: 'lavoro', livB: 'lavoro', casco: true, cordino: false, x,
      imprevisti: [{ k: 'fornitore', chi: 'Mihai', voce: V('Preposto, è arrivato il furgone: ti aspetta al cancello con la bolla.'), dove: P3(1.4, 0, 13.6), cosa: V('Firmi la bolla al cancello.') }, { k: 'collega', chi: 'Giorgio', voce: V('Mi tieni il metro un attimo? Faccio subito.'), dove: P3(6.4, 0, 8.6), cosa: V('Tieni il metro a Giorgio.') }] };
    if (window.CVR_CONFIG) window.CVR_CONFIG.cantieri[k] = Object.assign({ nome: d.nome, riga: ID, testo: '', S: 'se fa il gesto della riga', R: 'se lo salta', NA: 'se in quel momento non serve', si: 'Lo fa', no: 'Non lo fa', chi: 'Chi fa il gesto?', arriva: 'sta arrivando alla zona di lavoro', prevedi: 'Prima di ogni passaggio prevedi se l\'operaio farà il gesto, poi segni la tacca.', esempio: 'Ti ho visto fare il gesto: è quello giusto', chiNo: 'chi salta il gesto', chiSi: 'chi fa il gesto' }, d.config || {});
    // dati: le stesse colonne del Foglio Google
    const coll = [], riga = (o) => coll.push(Object.assign({ 'Tempo': '1 Giro del cantiere', 'Attivo': 'SÌ', 'Oggetto nella scena (non cambiare)': '', 'Distrattore 1 (ID o testo)': '', 'Distrattore 2 (ID o testo)': '', 'Correzione (prima e dopo)': '', 'Suggerimento': '' }, o));
    riga({ 'ID elemento': 'TUT' + n, 'Tipo': 'Gesto da fare', 'Livello': 'Base', 'Cosa si vede': 'Ingresso', 'Righe schede collegate': d.rigaDpi, 'Riga o prescrizione giusta': d.rigaDpi, 'Spiegazione breve': 'I DPI si indossano prima di iniziare.' });
    riga({ 'ID elemento': 'AGG' + n, 'Tipo': 'Gesto da fare', 'Livello': 'Base', 'Cosa si vede': d.gate.t, 'Righe schede collegate': d.gate.riga, 'Riga o prescrizione giusta': d.gate.riga, 'Spiegazione breve': d.gate.ok });
    d.anomalie.forEach((a, i) => { riga({ 'ID elemento': A0(i + 1), 'Tipo': a.tipo, 'Livello': a.liv || 'Base', 'Cosa si vede': a.nome, 'Righe schede collegate': a.riga, 'Riga o prescrizione giusta': a.riga, 'Distrattore 1 (ID o testo)': a.d[0], 'Distrattore 2 (ID o testo)': a.d[1], 'Spiegazione breve': a.sp, 'Correzione (prima e dopo)': a.corr, 'Suggerimento': a.sugg }); riga({ 'ID elemento': R0(i + 1), 'Tipo': 'In regola', 'Livello': a.liv || 'Base', 'Cosa si vede': a.nome, 'Righe schede collegate': a.riga, 'Riga o prescrizione giusta': '', 'Spiegazione breve': 'In regola: qui è già come chiede la scheda.' }); });
    const fr = [], f = (g, l) => l.forEach((y) => { y = Array.isArray(y) ? y : [y]; fr.push({ 'Gruppo': `${g} · ${k}`, 'Testo': y[0], 'Efficace': y[1] || '', 'Perché': y[2] || '' }); });
    Object.entries(FRASI).forEach(([g, l]) => f(g, l)); f('Apertura', ['Oggi sei il preposto.', d.apertura]);
    f('Feedback correttivo', [[d.fbNo, 'SÌ', 'Dice quale gesto fare e in quale momento, come la riga della scheda.'], ['Ragazzi, mi raccomando, state attenti.', 'NO', 'È generico: non dice quale gesto fare né quando.'], ['Sei sempre il solito: la prossima volta ti faccio rapporto.', 'NO', 'Colpisce la persona, non il gesto: chi si sente accusato si difende e non cambia.']]);
    f('Feedback positivo', [[d.fbSi, 'SÌ', 'Una conseguenza positiva, subito e precisa, fa ripetere il gesto.'], ['Non dico niente: è il suo dovere.', 'NO', 'Senza riscontro il gesto sicuro rischia di spegnersi.'], ['Bravi tutti, oggi va bene.', 'NO', 'È vago: non dice quale gesto ripetere.']]);
    f('Piano: quando', d.quando.concat(['Quando un collega sta per saltare il gesto', 'Quando un collega fa il gesto giusto'])); f('Piano: allora', d.allora.concat(['dico subito il gesto, con una frase sola', 'glielo riconosco subito: «così si fa»']));
    CVR.fasiDati = CVR.fasiDati || { collegamenti: [], frasi: [], domande: [], righe: {} }; CVR.fasiDati.collegamenti.push(...coll); CVR.fasiDati.frasi.push(...fr); CVR.fasiDati.domande.push(...d.domande.map((q, i) => ({ 'ID domanda': 'F' + n + i, 'Domanda': q[0], 'Risposta': q[1], 'Riga collegata': q[2], 'Attiva': 'SÌ', 'Cantiere': k })));
    // sito: scena comune ai due schemi
    const ids = d.anomalie.map((a, i) => A0(i + 1)), liv = (l) => ids.filter((q, i) => l.includes(d.anomalie[i].liv || 'Base'));
    CVR.Siti[k] = {
      fisse: { Base: liv(['Base']), Intermedio: liv(['Base', 'Intermedio']), Avanzato: ids }, fissi: d.fissi || [],
      scena(h, S) { d.scena(h, S, Kit); if (!SCUOLA && d.anomalie.some((x) => typeof x.sempre === 'function')) { const g = new THREE.Group(); h.root.add(g); d.anomalie.forEach((x) => typeof x.sempre === 'function' && x.sempre(g, h)); CVR.fondi(g); } if (d.indicatori) Kit.ind = Kit.pannelloIndicatori(h, d.indicatori.voci, ...d.indicatori.dove); if (SCUOLA) scuola(d); else S.oss = Object.assign({ direzione: Math.PI, verso: Math.PI, vel: 1.3, operaio: {} }, d.osserva(S, Kit)); },
      segnali(add, M, S) {
        if (SCUOLA) return; const g = d.gate.dove;
        M.segnaleAggancio = add('terra', d.gate.t, P3(g[0], g[1], g[2]), () => CVR.Gioco.agganciaGiocatore(), '#E8711A');
        M.segnaleSali = add('terra', T_('▶ Entra nella zona di lavoro'), P3(g[0], g[1] - 0.26, g[2]), () => { if (!CVR.giocatoreAgganciato) { CVR.Suoni.no(); CVR.avviso(t(d.gate.prima), false, 2600); return; } M.vai('lavoro', P3(...d.gate.entra), P3(...d.gate.mira)); });
        CVR.Rischio.segnali(add, 'lavoro');
        add('lavoro', T_('◀ Esci dalla zona di lavoro'), P3(g[0], g[1], g[2]), () => M.vai('terra', S.punti.accesso.clone(), P3(...d.gate.mira)));
      },
      dopoPrepara(sc) { if (d.dopoPrepara) d.dopoPrepara(sc, Kit); this.livelli(); },
      livelli() { if (!Kit.ind) return; const l = d.indicatori.voci.map(() => 0.12); d.anomalie.forEach((a, i) => { const id = A0(i + 1); if (a.ind && CVR.Anomalie.attive[id] !== undefined && !Kit.corrette.has(id)) a.ind.forEach((q, j) => { l[j] += q; }); }); Kit.ind.metti(l); },
      anomalie: SCUOLA ? [] : d.anomalie.map((a, i) => Object.assign({ id: A0(i + 1), regola: R0(i + 1), livello: a.liv || 'Base' }, a))
    };
    Object.assign(CVR.Anomalie.FACILI, { [k]: ids.filter((q, i) => d.anomalie[i].facile) });
  };
  Kit.corrette = new Set();
  /* le correzioni abbassano gli indicatori */
  Kit.aggancia = function () { const A = CVR.Anomalie, s = CVR.Cantiere.sito, p = A.prepara, c = A.correggi; A.prepara = (x) => { Kit.corrette.clear(); p(x); }; A.correggi = (id) => { const r = c(id); if (r) { Kit.corrette.add(id); s.livelli(); } return r; }; };

  /* ================= la squadra che si osserva: stesso percorso, gesto fatto o saltato ================= */
  Kit.osserva = (o) => ({ inizio: P3(...(o.inizio || [6.0, 0, 6.4])), via: o.via ? P3(...o.via) : null, decisione: P3(...(o.decisione || [1.2, 0, 2.2])), direzione: -2.2, verso: o.verso || Math.PI, vel: 1.3, operaio: o.operaio || {},
    passi(ev, op, passi, secchio) {
      const vai = (p, vel, verso, posa) => { const q = { tipo: 'vai', a: P3(...p), vel: vel || 1.2 }; if (verso !== undefined && verso !== null) q.verso = verso; if (posa || o.posaVai) q.posa = posa || o.posaVai; passi.push(q); }, via = o.uscita || [-6.0, 0, 6.4];
      if (ev.reale === 'NA') { if (o.na) { o.na(passi, op, vai); vai(via, 1.4, o.versoVia); return; } passi.push({ tipo: 'posa', posa: 'appoggia', dur: 1.2, verso: Math.PI, meta: (q) => { if (q.secchio) q.secchio.visible = false; secchio(); } }); vai(via, 1.4); return; }
      if (ev.reale === 'S') o.gesto(passi, op, vai); else passi.push({ tipo: 'posa', posa: 'fermo', dur: 0.6, verso: o.verso || Math.PI });
      o.lavoro(passi, op, vai, ev.reale); if (o.viaU || o.via) vai(o.viaU || o.via); vai(via, 1.4, o.versoVia);   // chi è salito su una macchina scende di fianco
    } });
  /* ================= DPI e attrezzi addosso agli operai: dpi: ['maschera', …], attrezzo: fn(g, h) ================= */
  const nuovo = CVR.nuovoOperaio;
  CVR.nuovoOperaio = function (o) {
    const op = nuovo(o); if (o.tasto) op.tasto = new THREE.Vector3(...o.tasto); if (o.nascosto) op.g.children.forEach((c) => { c.visible = false; }); if (!o.dpi && !o.attrezzo && !o.prese) return op; op.congela = niente; (o.dpi || []).forEach((x) => Kit.indossa(op, x, true));
    if (o.prese) op.prese = o.prese;
    if (o.attrezzo) { const g = new THREE.Group(); o.attrezzo(g, CVR.S.h); CVR.fondi(g); op.g.add(g); op.attrezzo = g; } return op;
  };

  /* ================= la scuola: il motore di js/scuola.js con una «macchina» finta al posto della PLE ================= */
  /* Rosa sta di fianco a quello che mostra, mai tra il corsista e la cosa */
  function accanto(l, chiuso) {
    const lontano = Math.hypot(l.mira[0] - l.base[0], l.mira[2] - l.base[2]) > 2, tx = lontano ? l.base[0] : l.mira[0], tz = lontano ? l.base[2] : l.mira[2], dx = tx - l.vista[0], dz = tz - l.vista[1], D = Math.hypot(dx, dz) || 1, ux = dx / D, uz = dz / D;
    const lato = (x, z) => ux * (z - l.vista[1]) - uz * (x - l.vista[0]), k = lato(l.base[0], l.base[2]) - lato(tx, tz), fuori = (p) => (chiuso ? Math.abs(p[0]) > 6.5 || p[1] < -4.6 || p[1] > 3.0 : Math.abs(p[0]) > 10 || p[1] < -7.6);
    const posto = (s) => [tx - ux * 0.5 - uz * s * 1.15, tz - uz * 0.5 + ux * s * 1.15], s0 = Math.abs(k) > 0.12 ? -Math.sign(k) : Math.sign(lato(l.st[0], l.st[1])) || 1, a = posto(s0), b = posto(-s0); return fuori(a) && !fuori(b) ? b : a;
  }
  function scuola(d) {
    const s = d.scuola, S = CVR.S, h = S.h; Kit.stato = {};
    const stato = {}; Kit.oggetti = {}; Object.entries(s.oggetti || {}).forEach(([q, fn]) => { const g = new THREE.Group(); h.root.add(g); fn(g, h); CVR.fondi(g); g.visible = false; Kit.oggetti[q] = g; });
    Kit.mostra = (x) => { Object.entries(x).forEach(([q, v]) => { stato[q] = v; if (Kit.oggetti[q]) Kit.oggetti[q].visible = !!v; }); S.aggiornaOmbre(); };
    const anima = (ms, fn, fine) => { let u = 0; CVR.anima((dt) => { u = Math.min(1, u + dt / ms); fn(u); if (u < 1) return true; if (fine) fine(); return false; }); };
    const finto = P3(0, 0, 0);
    Object.assign(CVR.PLE, { anima, el: null, manovra: false, scuola: null, meta: { visible: false, position: P3() }, mostra: niente, ferma: niente, scriviTarga: niente, testoModo: niente, PASSI: s.situazioni || [], A: { s: { a: 0, l: 0, r: 0 }, g: { position: P3() }, mezzo: { rotation: { z: 0 } }, cesto: { position: P3() }, dentro: () => finto.clone(), ancora: () => finto.clone(), applica: niente } });
    Object.assign(CVR.ScuolaPLE, { ZT: 0, q: {}, targhe: [], difetti: {}, sagoma: niente, metti: niente, azzera: niente, effetti: {
      polvere(fine) { const v = Kit.ind && Kit.ind.liv.slice(); if (Kit.polvere) Kit.polvere.accendi(1); if (Kit.ind) Kit.ind.metti([1, 0.8, 0.5]); CVR.Suoni.motore(1700); anima(2300, niente, () => { if (Kit.polvere) Kit.polvere.accendi(0); if (Kit.ind) Kit.ind.metti(v); fine(); }); },
      scossa(fine) { CVR.Suoni.tono(60, 0.5, 'sawtooth', 0.12); [0, 0.12, 0.24].forEach((q) => CVR.Suoni.tono(1900, 0.05, 'square', 0.06, q)); anima(1200, niente, fine); },
      schiena(fine) { const v = Kit.ind && Kit.ind.liv.slice(); if (Kit.ind) Kit.ind.metti([1, 0.9, v[2]]); CVR.Suoni.tono(170, 0.7, 'sawtooth', 0.05); CVR.Suoni.tono(120, 0.5, 'sawtooth', 0.05, 0.35); anima(1600, niente, () => { if (Kit.ind) Kit.ind.metti(v); fine(); }); },
      calore(fine) { const v = Kit.ind && Kit.ind.liv.slice(); if (Kit.ind) Kit.ind.metti([1, 1, v[2]]); [0, 0.5, 0.95, 1.35].forEach((q) => { CVR.Suoni.tono(58, 0.16, 'sine', 0.2, q); CVR.Suoni.tono(48, 0.14, 'sine', 0.16, q + 0.17); }); anima(1900, niente, () => { if (Kit.ind) Kit.ind.metti(v); fine(); }); },
      rumore(fine) { const v = Kit.ind && Kit.ind.liv.slice(); if (Kit.ind) Kit.ind.metti([0.5, 1, 0.8]); CVR.Suoni.motore(1500); anima(1800, niente, () => { if (Kit.ind) Kit.ind.metti(v); fine(); }); }
    } });
    const vuoto = {}; Object.keys(Kit.oggetti).forEach((q) => { vuoto[q] = false; });
    const effetto = (e) => { if (!e || !e.startsWith('mostra:') || CVR.ScuolaPLE.effetti[e]) return; const q = e.slice(7); CVR.ScuolaPLE.effetti[e] = (fine) => { const prima = !!stato[q]; Kit.mostra({ [q]: true }); CVR.Suoni.tono(62, 0.5, 'sawtooth', 0.12); CVR.Suoni.tono(95, 0.25, 'square', 0.08, 0.08); anima(2200, niente, () => { Kit.mostra({ [q]: prima }); fine(); }); }; };
    s.procedure.forEach((p) => {
      p.inizio = () => { CVR.Rischio.azzera(); if (p.agganciato) CVR.Rischio.aggancio = 'si'; Kit.mostra(Object.assign({}, vuoto, p.stato || {})); if (Kit.polvere) Kit.polvere.accendi(0); if (Kit.ind) Kit.ind.metti(p.ind || []); };
      p.passi.concat(p.falsi || []).forEach((q) => { effetto(q.eff); if (q.scelta) { const c = q.scelta; q.chiedi = () => ({ domanda: c[0], voci: CVR.mescola(c[1].map((v, i) => ({ id: 'v' + i, t: v }))), giusta: 'v' + (c[4] || 0), bene: c[2], male: c[3] }); }
        q.fa = (x, fine) => { if (q.suono === 'motore') CVR.Suoni.motore(q.ms || 1600); else CVR.Suoni[q.suono || 'aggancio'](); if (x.chi !== 'rosa' && (q.vibra || (d.attrezzo && q.suono === 'motore'))) Kit.vibraAttrezzo(q.ms || 1600, q.vibra || d.attrezzo); if (q.ind && Kit.ind) Kit.ind.metti(q.ind); if (q.polvere && Kit.polvere) Kit.polvere.accendi(q.polvere); const r = q.tiene && x.chi === 'rosa' && x.rosa && x.rosa(); let gt = null; if (r) { gt = new THREE.Group(); q.tiene(gt, h); r.g.add(gt); } anima(r ? Math.max(1800, q.ms || 0) : q.ms || 700, niente, () => { if (gt) r.g.remove(gt); if (q.polvere && Kit.polvere) Kit.polvere.accendi(0); if (q.m) Kit.mostra(q.m); if (q.poi && Kit.ind) Kit.ind.metti(q.poi); if (d.quota && x.chi !== 'rosa' && (q.agg !== undefined || q.k === 'aggancia')) CVR.Rischio.aggancio = q.agg === false ? 'no' : 'si'; if (q.posti && x.chi !== 'rosa' && CVR.Scuola.fase === 'provo') Kit.duePosti(Object.assign({ torna: s.luoghi[q.l].mira }, q.posti), fine); else fine(); }); }; }); });
    const M = { n: 1, unico: true, nome: d.nome, salto: d.salto, procedure: s.procedure }; CVR.ScuolaModuli.lista.splice(0, 9, M);
    Object.keys(CVR.ScuolaModuli.LUOGHI).forEach((q) => delete CVR.ScuolaModuli.LUOGHI[q]); Object.assign(CVR.ScuolaModuli.LUOGHI, s.luoghi); CVR.ScuolaModuli.diretto = true; CVR.ScuolaModuli.paolo = s.paolo || [2.6, 0, 6.8]; CVR.ScuolaModuli.imbracatura = !!s.imbracatura;
    Object.values(s.luoghi).forEach((l) => { if (!l.fisso) l.st = accanto(l, !!CVR.Siti[d.k].chiuso); });
  }
})();
