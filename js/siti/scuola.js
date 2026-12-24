/* Cantiere VR · Scuola guida della PLE: il piazzale di prova e il quadro a terra.
   La macchina è quella di js/ple.js; qui si aggiungono i comandi che la scuola fa usare davvero:
   quadro degli stabilizzatori con chiave, spie, display e bolla, pompa a mano, targhe, difetti da trovare. */
(function () {
  'use strict';
  const CVR = window.CVR, THREE = window.THREE, U = CVR.SitoComune, T_ = (x) => x, PLE = CVR.PLE;
  const P3 = (x, y, z) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180, ZT = 4, ZN = '#b0b5b8';
  const t = (x, v) => CVR.t(x, v);
  const K = (CVR.ScuolaPLE = { ZT });

  /* punti di prova in quota: stato del braccio che porta il cestello alla sagoma */
  K.SAGOME = { sx: { a: 48 * RAD, l: 3.0, r: 28 * RAD }, dx: { a: 36 * RAD, l: 4.2, r: -30 * RAD } };

  /* ---------- quadro a terra: una tela sola, ridisegnata quando cambia qualcosa ---------- */
  const CHIAVI = [T_('SPENTO'), T_('STABILIZZATORI'), T_('CESTELLO'), T_('TERRA')];
  function disegnaQuadro() {
    const c = K.tela.getContext('2d'), q = K.q, W = 960, H = 660;
    const scritta = (x, X, Y, px, col, largo, al) => { let f = px; c.textAlign = al || 'center'; c.fillStyle = col; do { c.font = `800 ${f}px Montserrat, Arial`; f -= 1; } while (c.measureText(x).width > largo && f > 12); c.fillText(x, X, Y); };
    c.fillStyle = '#1b1e22'; c.fillRect(0, 0, W, H); c.strokeStyle = '#59616a'; c.lineWidth = 6; c.strokeRect(6, 6, W - 12, H - 12);
    c.fillStyle = '#071008'; c.fillRect(30, 30, W - 60, 100); scritta(q.testo ? t(q.testo) : '', 54, 98, 50, q.allarme ? '#ff6a55' : '#8dff7a', W - 110, 'left');
    [[T_('Corrente'), q.alim, '#ffffff'], [T_('Presa di forza'), q.presa, '#ff5a3c'], [T_('Stabilizzata'), q.verde, '#3ee06a'], [T_('Allarme'), q.allarme && q.lampo, '#ff2a1a']].forEach(([n, on, col], i) => {
      const x = 130 + i * 175; c.beginPath(); c.arc(x, 188, 26, 0, 7); c.fillStyle = on ? col : '#343a41'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#8a929b'; c.stroke(); scritta(t(n), x, 248, 25, '#e8ecef', 166);
    });
    // chiave a quattro posizioni
    const cx = 200, cy = 470; c.beginPath(); c.arc(cx, cy, 66, 0, 7); c.fillStyle = '#aab0b6'; c.fill(); c.save(); c.translate(cx, cy); const A = [Math.PI, -Math.PI / 2, 0, Math.PI / 2][q.chiave]; c.rotate(A); c.fillStyle = '#15181b'; c.fillRect(-20, -14, 82, 28); c.beginPath(); c.arc(-14, 0, 25, 0, 7); c.fill(); c.restore();
    [[cx, 382, 1], [cx + 150, 480, 2], [cx, 580, 3]].forEach(([x, y, k]) => { const on = q.chiave === k; if (on) { c.fillStyle = '#e8711a'; c.fillRect(x - 118 + (k === 2 ? 24 : 0), y - 30, 236 - (k === 2 ? 66 : 0), 42); } scritta(t(CHIAVI[k]), x + (k === 2 ? -9 : 0), y, 28, on ? '#fff' : '#c4cbd2', k === 2 ? 160 : 226); });
    // pianta della macchina vista da chi sta al quadro: cabina a sinistra, i due piedi vicini in basso
    c.strokeStyle = '#8a929b'; c.lineWidth = 5; c.strokeRect(462, 415, 240, 100); c.strokeRect(470, 425, 62, 80); scritta(t(T_('cabina')), 501, 471, 18, '#c4cbd2', 58);
    [[545, 555], [680, 555], [545, 375], [680, 375]].forEach(([x, y], i) => { c.beginPath(); c.arc(x, y, 25, 0, 7); c.fillStyle = q.piedi[i] ? '#3ee06a' : '#343a41'; c.fill(); c.stroke(); });
    scritta(t(T_('STOP')), 845, 625, 34, '#ff6a55', 150); K.tx.needsUpdate = true;
  }
  K.metti = function (x) { Object.assign(K.q, x || {}); if (K.tela) disegnaQuadro(); };
  /* bolla: scostamento dal centro; va verso il lato più alto */
  K.bolla = (x, z) => { PLE.bolla.aria.position.set(x, 0, z); };

  const targa = (righe, w, h) => {
    const cv = document.createElement('canvas'); cv.width = 640; cv.height = Math.round(640 * h / w); const c = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tx }));
    m.scrivi = (rovinata) => {
      const H = cv.height; c.fillStyle = '#fff'; c.fillRect(0, 0, 640, H); c.fillStyle = '#E8711A'; c.fillRect(0, 0, 640, 18); c.textAlign = 'left'; const p = (H - 40) / righe.length;
      righe.forEach(([a, b], i) => { let f = Math.min(p * 0.62, 58); c.font = `700 ${f}px Montserrat, Arial`; const s = t(a); while (c.measureText(s).width > 375 && f > 14) c.font = `700 ${--f}px Montserrat, Arial`; c.fillStyle = '#1F3864'; c.fillText(s, 24, 34 + p * (i + 0.66)); c.font = `800 ${Math.min(p * 0.62, 56)}px Montserrat, Arial`; const tw = c.measureText(b).width; c.fillText(b, 616 - tw, 34 + p * (i + 0.66)); });
      if (righe.length === 1) { c.fillStyle = '#c62020'; c.fillRect(0, 0, 640, H); c.fillStyle = '#fff'; c.textAlign = 'center'; let f = 90; do c.font = `800 ${f--}px Montserrat, Arial`; while (c.measureText(t(righe[0][0])).width > 590); c.fillText(t(righe[0][0]), 320, H / 2 + f * 0.36); }
      if (rovinata) { c.fillStyle = 'rgba(150,140,125,.93)'; for (let k = 0; k < 60; k++) c.fillRect((k * 97) % 600, 20 + (k * 61) % (H - 60), 90 + (k * 37) % 120, 22 + (k * 13) % 26); }
      tx.needsUpdate = true;
    };
    m.scrivi(false); return m;
  };

  CVR.Siti.scuola = {
    fisse: { Base: [], Intermedio: [], Avanzato: [] }, anomalie: [], fissi: [],
    scena(h, S) {
      S.livelli = { terra: 0, cestello: 0 }; S.ancora = P3(0, -30, 0); S.lineaVita = S.lineaAccesso = { a: S.ancora.clone(), b: P3(0, -30, 0) };
      U.sole(h, 0, 2, 2, 18, 14);
      U.terreno(h, [['erba', -220, 220, -220, 220, -0.012], ['asfalto', -11, 11, -8, 12.6, 0, 2.4]]);
      const righe = ['Scuola guida della piattaforma', 'Istruttrice: Rosa', 'Si entra solo con chi istruisce']; righe.sole = true;
      U.citta(h, S, 'Piattaforma autocarrata', righe); U.postazione(h, true);
      const tubo = (a, b, r, c) => h.aggiungi('metallo', h.tubo(a, b, r, 8), c || '#8a9097'), scat = (w, hh, d, x, y, z, c) => h.aggiungi('vari', h.scatola(w, hh, d, x, y, z), c);
      // strisce a terra attorno alla macchina
      [[-2.7, 0.9], [2.7, 0.9]].forEach(([x]) => scat(0.1, 0.012, 7.4, x, 0.006, 3.0, '#e9e6df')); [-0.7, 6.9].forEach((z) => scat(5.5, 0.012, 0.1, 0, 0.006, z, '#e9e6df'));
      // aula prefabbricata
      scat(5.6, 2.7, 2.5, -7.6, 1.5, 9.6, '#eef1f3'); scat(5.7, 0.14, 2.6, -7.6, 2.92, 9.6, '#1f3864'); scat(5.7, 0.22, 2.6, -7.6, 0.11, 9.6, '#6c6f73'); scat(0.9, 2.0, 0.06, -6.0, 1.2, 8.33, '#1f3864'); [-9.0, -7.6].forEach((x) => { const v = new THREE.PlaneGeometry(1.0, 0.9).rotateY(Math.PI).translate(x, 1.7, 8.33); h.aggiungi('vetro', v); }); h.ostacolo(5.6, 2.8, 2.5, -7.6, 1.4, 9.6);
      const ins = h.tela(1024, 160, (c, w, hh) => { c.fillStyle = '#E8711A'; c.fillRect(0, 0, w, hh); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '800 76px Montserrat, Arial'; c.fillText('SCUOLA PLE', w / 2, 108); });
      const mi = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.5), new THREE.MeshLambertMaterial({ map: ins })); mi.rotation.y = Math.PI; mi.position.set(-7.6, 2.45, 8.33); h.root.add(mi);
      // portali di prova: due pannelli da raggiungere, il secondo sotto una trave
      const pannello = (x, y, z, n) => { const tx = h.tela(256, 256, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#1f3864'; c.beginPath(); c.arc(128, 128, 104, 0, 7); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '800 150px Montserrat, Arial'; c.fillText(n, 128, 182); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshLambertMaterial({ map: tx, side: THREE.DoubleSide })); m.position.set(x, y, z); h.root.add(m); };
      [[-4.7, -3.1], [-1.35, -3.1]].forEach(([x, z]) => { tubo([x, 0, z], [x, 9.0, z], 0.09); scat(0.7, 0.3, 0.7, x, 0.15, z, '#6c6f73'); h.ostacolo(0.6, 2, 0.6, x, 1, z); }); tubo([-4.7, 8.9, -3.1], [-1.35, 8.9, -3.1], 0.07); tubo([-4.7, 6.5, -3.1], [-1.35, 6.5, -3.1], 0.05); pannello(-2.55, 7.35, -3.0, '1');
      [[1.5, -5.0], [6.4, -5.0]].forEach(([x, z]) => { tubo([x, 0, z], [x, 8.2, z], 0.09); scat(0.7, 0.3, 0.7, x, 0.15, z, '#6c6f73'); h.ostacolo(0.6, 2, 0.6, x, 1, z); }); tubo([1.5, 6.1, -5.0], [6.4, 6.1, -5.0], 0.05); pannello(3.55, 6.95, -4.9, '2');
      [1.5, 6.4].forEach((x) => tubo([x, 8.12, -5.0], [x, 8.12, -2.0], 0.06)); for (let k = 0; k < 10; k++) scat(0.49, 0.26, 0.3, 1.745 + k * 0.49, 8.22, -2.6, k % 2 ? '#f0c400' : '#22252a');
      // linea elettrica dall'altra parte della strada
      [-24, 0.5, 25].forEach((x) => { h.aggiungi('legno', h.tubo([x, 0, 26.6], [x, 8.6, 26.6], 0.13, 8), '#7a6248'); h.aggiungi('metallo', h.scatola(1.5, 0.09, 0.09, x, 8.2, 26.6), '#6c6f73'); });
      [[-24, 0.5], [0.5, 25]].forEach(([a, b]) => [-0.6, 0, 0.6].forEach((d) => { let p = null; for (let k = 0; k <= 10; k++) { const u = k / 10, q = [a + (b - a) * u, 8.35 - 2.2 * u * (1 - u), 26.6 + d]; if (p) h.aggiungi('scuro', h.tubo(p, q, 0.014, 4), '#1d2024'); p = q; } }));
      // tombino fuori dall'appoggio dei piedi
      h.aggiungi('scuro', new THREE.CylinderGeometry(0.42, 0.42, 0.02, 28).toNonIndexed().translate(3.9, 0.012, 0.3), '#4a4f55'); h.aggiungi('vari', new THREE.RingGeometry(0.46, 0.56, 32).rotateX(-Math.PI / 2).toNonIndexed().translate(3.9, 0.014, 0.3), '#f0c400');

      PLE.modelli(h.macchine); PLE.costruisci(h, 0, ZT); const A = PLE.A, m = A.mezzo;
      h.ostacolo(2.0, 2.1, 1.8, 0, 1.05, ZT + 1.75); h.ostacolo(1.9, 1.4, 4.1, 0, 0.7, ZT - 1.15); [-2, 2].forEach((x) => [0.72, -2.72].forEach((z) => h.ostacolo(0.5, 0.9, 0.5, x, 0.45, ZT + z)));

      // ---------- quadro a terra ----------
      const g = new THREE.Group(); m.add(g);
      U.sc(g, h, '#8b9198', 0.52, 0.68, 0.44, 0.84, 1.24, 0.62);                                   // armadio elettrico al posto del quadro semplice
      U.sc(g, h, '#e8a21a', 0.34, 0.60, 0.80, 0.81, 1.30, -0.55); U.sc(g, h, '#e8a21a', 0.36, 0.03, 0.84, 1.10, 1.62, -0.55); CVR.fondi(g);
      K.tela = document.createElement('canvas'); K.tela.width = 960; K.tela.height = 660; K.tx = new THREE.CanvasTexture(K.tela); K.tx.colorSpace = THREE.SRGBColorSpace; K.tx.anisotropy = 8;
      const q = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.51).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ map: K.tx })); q.position.set(0.987, 1.32, -0.55); m.add(q);
      PLE.bolla.position.set(1.03, 1.36, -0.81); PLE.bolla.rotation.set(0, 0, -1.05); PLE.fungo.position.set(1.005, 1.17, -0.81); PLE.fungo.scale.setScalar(1.35); K.fungoX = 1.005;
      // pannello delle spie in cabina, riportato accanto alla portiera
      // pompa a mano con la sua leva
      const pp = new THREE.Group(); m.add(pp); pp.position.set(1.02, 0.98, -1.35); const fisso = new THREE.Group(); pp.add(fisso);
      U.sc(fisso, h, '#2b2f34', 0.12, 0.16, 0.18, 0, 0, 0); U.tb(fisso, h, '#c3c8cd', [0.02, 0.06, 0.03], [0.02, 0.19, 0.03], 0.035, 12); CVR.fondi(fisso);
      const lv = new THREE.Group(); lv.position.set(0.05, 0.12, -0.03); pp.add(lv); const lvd = new THREE.Group(); lv.add(lvd); U.tb(lvd, h, '#c62020', [0, 0, 0], [0.42, 0.24, 0], 0.016, 8); U.tb(lvd, h, '#1d2024', [0.32, 0.183, 0], [0.45, 0.257, 0], 0.024, 8); CVR.fondi(lvd); K.leva = lv;
      // targhe: dati della macchina sulla fiancata, portata nel cestello
      const t1 = targa([[T_('Portata del cestello'), '200 kg'], [T_('Persone'), 'max 2'], [T_('Vento'), '12,5 m/s'], [T_('Inclinazione'), 'max 1°'], [T_('Sbraccio'), '9,5 m']], 0.62, 0.46); t1.rotation.y = Math.PI / 2; t1.position.set(1.0, 1.24, -2.0); m.add(t1); K.targa = t1;
      const g2 = new THREE.Group(); m.add(g2); U.sc(g2, h, '#4d5358', 0.03, 0.50, 0.66, 0.975, 1.24, -2.0); CVR.fondi(g2);
      const t2 = targa([[T_('Portata del cestello'), '200 kg'], [T_('Persone'), 'max 2'], [T_('Vento'), '12,5 m/s']], 0.36, 0.17); t2.position.set(-0.36, -1.70 + 0.86, -1.075); t2.rotation.y = 0; PLE.el.object3D.add(t2);

      // ---------- difetti da trovare nel giro della macchina: buono e guasto ----------
      const D = (K.difetti = {}), coppia = (k, padre, si, no) => { const a = new THREE.Group(), b = new THREE.Group(); if (si) si(a); if (no) no(b); CVR.fondi(a); CVR.fondi(b); padre.add(a, b); b.visible = false; D[k] = (guasto) => { a.visible = !guasto; b.visible = guasto; }; };
      const terra = new THREE.Group(); h.root.add(terra);
      coppia('perdite', terra, null, (b) => { U.geo(b, h, '#2a1c0c', new THREE.CircleGeometry(0.42, 28).scale(1, 1.5, 1).rotateX(-Math.PI / 2).translate(1.35, 0.013, ZT - 1.35)); U.geo(b, h, '#2a1c0c', new THREE.CircleGeometry(0.16, 20).rotateX(-Math.PI / 2).translate(1.75, 0.014, ZT - 0.75)); U.tb(b, h, '#3a2812', [1.0, 0.86, ZT - 1.35], [1.02, 0.1, ZT - 1.35], 0.012, 6); });
      coppia('gomme', m, null, (b) => { U.geo(b, h, '#2f3236', new THREE.SphereGeometry(0.13, 16, 10).scale(0.55, 0.8, 1).translate(1.0, 0.62, -1.72)); U.sc(b, h, '#d8c9a8', 0.03, 0.17, 0.025, 1.06, 0.62, -1.72); U.sc(b, h, '#d8c9a8', 0.03, 0.12, 0.02, 1.045, 0.60, -1.62); });
      coppia('perni', m, null, (b) => { [[0, 0, 0.5], [0.05, 0.07, -0.6], [0.0, 0.14, 0.5], [0.05, 0.21, -0.6]].forEach(([dz, dy, r]) => { const x = U.mesh(h.colora(h.scatola(0.012, 0.1, 0.016, 0, 0, 0), U.giusto('#120804')), new THREE.MeshLambertMaterial({ vertexColors: true })); x.position.set(1.126, 0.55 + dy, -2.72 + dz - 0.02); x.rotation.x = r; b.add(x); }); U.sc(b, h, '#7a3412', 0.006, 0.36, 0.12, 1.122, 0.66, -2.72); });
      coppia('tubi', m, (a) => { U.tb(a, h, '#16181b', [1.02, 1.02, -1.02], [1.02, 0.82, -1.62], 0.02, 8); U.tb(a, h, '#16181b', [1.02, 0.98, -1.02], [1.02, 0.78, -1.62], 0.02, 8); }, (b) => { U.tb(b, h, '#16181b', [1.02, 0.98, -1.02], [1.02, 0.78, -1.62], 0.02, 8); U.tb(b, h, '#16181b', [1.02, 1.02, -1.02], [1.03, 0.95, -1.22], 0.02, 8); U.tb(b, h, '#d08a3a', [1.03, 0.95, -1.22], [1.05, 0.90, -1.38], 0.03, 8); U.tb(b, h, '#d08a3a', [1.05, 0.90, -1.38], [1.12, 0.86, -1.42], 0.008, 5); U.tb(b, h, '#d08a3a', [1.05, 0.90, -1.38], [1.11, 0.94, -1.45], 0.008, 5); U.tb(b, h, '#16181b', [1.05, 0.90, -1.38], [1.02, 0.82, -1.62], 0.02, 8); });
      D.targa = (guasto) => t1.scrivi(guasto);
      D.cesto = (guasto) => { A.s.cancello = guasto ? 0.42 : 0; A.applica(); };
      K.tuttoBuono = () => Object.values(D).forEach((f) => f(false));

      // ---------- coni e nastro attorno all'area, cartello di fuori servizio ----------
      const co = (K.area = new THREE.Group()); h.root.add(co); const giro = [[-6.6, 8.2], [-6.6, -6.6], [7.6, -6.6], [7.6, 8.2]];
      giro.forEach(([xa, za], i) => { if (i === 3) return; const [xb, zb] = giro[i + 1], n = 5; for (let k = 0; k <= n; k++) { const x = xa + (xb - xa) * k / n, z = za + (zb - za) * k / n; U.sc(co, h, '#26282c', 0.36, 0.04, 0.36, x, 0.03, z); U.geo(co, h, '#f0601a', new THREE.CylinderGeometry(0.03, 0.13, 0.72, 14).translate(x, 0.40, z)); U.geo(co, h, '#ffffff', new THREE.CylinderGeometry(0.075, 0.098, 0.16, 14).translate(x, 0.44, z)); } const p = Math.round(Math.hypot(xb - xa, zb - za) / 0.5); for (let k = 0; k < p; k++) U.tb(co, h, k % 2 ? '#ffffff' : '#d32f2f', [xa + (xb - xa) * k / p, 0.72, za + (zb - za) * k / p], [xa + (xb - xa) * (k + 1) / p, 0.72, za + (zb - za) * (k + 1) / p], 0.016, 5); });
      CVR.fondi(co);
      const fs = targa([[T_('FUORI SERVIZIO'), '']], 0.5, 0.2); fs.rotation.y = Math.PI / 2; fs.position.set(1.10, 1.32, -0.55); fs.visible = false; m.add(fs); K.fuori = fs;
      K.targhe = [t1, t2, fs];
      h.navPiano('terra', -10.6, 10.6, -7.4, 16.5, 0, 0); h.ostacolo(400, 0.02, 400, 0, -0.03, 0);
      S.punti = { partenza: P3(4.6, 0, 9.6), guarda: P3(0, 1.4, 3), dpi: P3(-1.5, 0, 12.2), guardaDpi: P3(-1.9, 1.2, 11.0), rosa: P3(3.0, 0, 6.6), accesso: P3(1.9, 0, -0.5), puntoA: P3(6, 0, 6), puntoB: P3(5, 0, 2), secchio: P3(0, -30, 0) };
      K.q = {}; K.azzera();
    },
    segnali(add, M, S) { PLE.creaSegnali(add, S); }
  };
  /* tutto spento, piedi rientrati, braccio a riposo */
  K.azzera = function (x) {
    const A = PLE.A; Object.assign(A.s, { gambe: [0, 0, 0, 0], su: 0, a: 0, l: 0, r: 0, cancello: 0, piastre: false }, (x && x.s) || {});
    A.mezzo.rotation.set(0, 0, 0); A.g.position.z = ZT; A.applica(); PLE.fungo.position.x = K.fungoX; K.tuttoBuono(); K.leva.visible = false; K.leva.rotation.z = 0; K.fuori.visible = false; K.area.visible = !x || x.area !== false; PLE.meta.visible = false;
    K.bolla(0, 0); K.metti(Object.assign({ chiave: 0, alim: false, presa: false, motore: false, verde: false, allarme: false, lampo: true, testo: '', piedi: [0, 0, 0, 0] }, (x && x.q) || {})); CVR.S.aggiornaOmbre && CVR.S.h && CVR.S.aggiornaOmbre();
  };
  /* stato di partenza più usato: macchina stabilizzata, chiave su cestello */
  K.pronta = (s, q) => K.azzera({ s: Object.assign({ gambe: [1, 1, 1, 1], su: 0.12, piastre: true }, s), q: Object.assign({ chiave: 2, alim: true, presa: true, motore: true, verde: true, piedi: [1, 1, 1, 1], testo: T_('Pronta: comandi dal cestello') }, q) });
  K.sagoma = function (k) { const m = PLE.meta; if (!k) { m.visible = false; return; } m.position.copy(PLE.A.punta(Object.assign({}, PLE.A.s, K.SAGOME[k], { su: 0.12 }))); m.visible = true; };
})();
