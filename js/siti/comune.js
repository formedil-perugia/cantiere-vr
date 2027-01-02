/* Cantiere VR · parti in comune dei cantieri nuovi: terreno, strada, recinzione, cartelli, postazione dei DPI */
(function () {
  'use strict';
  const CVR = window.CVR, THREE = window.THREE;
  const U = (CVR.SitoComune = {});
  const lam = (o) => new THREE.MeshLambertMaterial(o);
  U.mesh = (geo, mat, ombra) => { const m = new THREE.Mesh(geo.index ? geo.toNonIndexed() : geo, mat); m.castShadow = ombra !== false; m.receiveShadow = true; return m; };
  /* la tinta passa due volte dalla correzione del colore: qui si compensa, così il codice colore è quello che si vede */
  const giusto = (hex) => '#' + new THREE.Color(hex).convertLinearToSRGB().getHexString();
  U.giusto = giusto;
  /* scatola e tubo colorati da aggiungere a un gruppo delle anomalie */
  let matVC = null; const mv = () => (matVC = matVC || lam({ vertexColors: true }));
  U.sc = (g, h, hex, ...a) => g.add(U.mesh(h.colora(h.scatola(...a), giusto(hex)), mv()));
  U.tb = (g, h, hex, a, b, r, seg) => g.add(U.mesh(h.colora(h.tubo(a, b, r, seg || 8), giusto(hex)), mv()));
  U.geo = (g, h, hex, geo) => g.add(U.mesh(h.colora(geo.index ? geo.toNonIndexed() : geo, giusto(hex)), mv()));
  U.legno = (g, h, ...a) => { U._legno = U._legno || lam({ map: h.TX.legno }); g.add(U.mesh(h.uvMondo(h.scatola(...a), 2, 0.5), U._legno)); };
  /* luce e ombre centrate sul cantiere */
  U.sole = (h, x, y, z, w, hh) => {
    h.sole.position.add(new THREE.Vector3(x, y - 4, z - 3)); h.sole.target.position.set(x, y, z); h.sole.target.updateMatrixWorld();
    const c = h.sole.shadow.camera; c.left = -w; c.right = w; c.top = hh; c.bottom = -hh; c.updateProjectionMatrix();
  };
  U.terreno = (h, pezzi) => pezzi.forEach(([tx, x0, x1, z0, z1, y, s]) => h.piano(U['_' + tx] = U['_' + tx] || lam({ map: h.TX[tx] }), x1 - x0, z1 - z0, (x0 + x1) / 2, (z0 + z1) / 2, y, s || 2.2, s || 2.2));
  U.rete = (h, tratti) => {
    const mat = lam({ map: h.TX.rete, transparent: true, depthWrite: false, side: THREE.DoubleSide }), gs = [];
    tratti.forEach(([xa, za, xb, zb]) => {
      const len = Math.hypot(xb - xa, zb - za), g = new THREE.PlaneGeometry(len, 1.9), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) { uv.setX(i, uv.getX(i) * len / 0.8); uv.setY(i, uv.getY(i) * 1.9 / 0.8); }
      g.rotateY(-Math.atan2(zb - za, xb - xa)); g.translate((xa + xb) / 2, 0.95, (za + zb) / 2); gs.push(g);
      const n = Math.ceil(len / 3.5);
      for (let k = 0; k <= n; k++) { const x = xa + (xb - xa) * k / n, z = za + (zb - za) * k / n; h.aggiungi('metallo', h.tubo([x, 0, z], [x, 2.0, z], 0.022, 6), '#8a9097'); h.aggiungi('vari', h.scatola(0.6, 0.12, 0.25, x, 0.06, z), '#6c6f73'); }
    });
    h.root.add(new THREE.Mesh(THREE.BufferGeometryUtils.mergeGeometries(gs), mat));
  };
  /* il marchio sui cartelli: logo di FORMEDIL Perugia e, sotto, chi ha realizzato il gioco (testi e file in js/config.js) */
  const MARCHIO = Object.assign({ logo: 'img/logo-formedil.png', testo: 'FORMEDIL PERUGIA', firma: 'Powered by Mbro3D' }, (window.CVR_CONFIG || {}).marchio || {});
  const logo = new Image(), attesaLogo = []; let logoOk = false;
  logo.onload = () => { logoOk = true; attesaLogo.splice(0).forEach((f) => f()); }; if (MARCHIO.logo) logo.src = MARCHIO.logo;
  U.marchio = (c, x, y, w, hh) => {
    c.save(); c.fillStyle = '#ffffff'; c.fillRect(x, y, w, hh); const alto = hh * 0.7;
    if (logoOk) { const k = Math.min(w * 0.96 / logo.width, alto / logo.height), lw = logo.width * k, lh = logo.height * k; c.drawImage(logo, x + (w - lw) / 2, y + (alto - lh) / 2, lw, lh); }
    else { let f = alto * 0.62; c.textAlign = 'center'; c.fillStyle = '#E8711A'; do c.font = `800 ${f--}px Montserrat, Arial`; while (c.measureText(MARCHIO.testo).width > w * 0.94); c.fillText(MARCHIO.testo, x + w / 2, y + alto * 0.68); }
    let f = hh * 0.2; c.textAlign = 'center'; c.fillStyle = '#4a4f57'; do c.font = `600 ${f--}px Montserrat, Arial`; while (c.measureText(MARCHIO.firma).width > w * 0.9); c.fillText(MARCHIO.firma, x + w / 2, y + hh * 0.93); c.restore();
  };
  U.conLogo = (tx, ridisegna) => { if (!logoOk) attesaLogo.push(() => { ridisegna(); tx.needsUpdate = true; }); };
  U.cartelloCantiere = (h, titolo, righe, dove, giro) => {
    const disegna = (c, w, hh) => {
      c.textAlign = 'left'; c.fillStyle = '#fff'; c.fillRect(0, 0, w, hh); c.fillStyle = '#E8711A'; c.fillRect(0, 0, w, 90); c.fillStyle = '#fff'; c.font = '800 54px Montserrat, Arial'; c.fillText(righe && righe.sole ? 'AREA DI PROVA' : 'CANTIERE', 34, 65);
      c.fillStyle = '#1F3864'; let fs = 48; do c.font = `800 ${fs--}px Montserrat, Arial`; while (c.measureText(titolo).width > w - 68 && fs > 24); c.fillText(titolo, 34, 164);
      c.fillStyle = '#4a4f57'; (righe && righe.sole ? righe : ['Impresa esecutrice: Edilizia Esempio', 'Capocantiere: Rosa'].concat(righe || [])).slice(0, 4).forEach((t, i) => { let f = 31; do c.font = `500 ${f--}px Montserrat, Arial`; while (c.measureText(t).width > w - 68); c.fillText(t, 34, 226 + i * 46); });
      c.fillStyle = '#d5dbe2'; c.fillRect(34, 402, w - 68, 3); U.marchio(c, 34, 414, w - 68, 146);
    };
    let pen = null; const tx = h.tela(768, 576, (c, w, hh) => { pen = [c, w, hh]; disegna(c, w, hh); }); U.conLogo(tx, () => disegna(...pen));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), lam({ map: tx })); const [x0, z0] = dove || [2.6, 12.68], ry = giro || 0; m.position.set(x0, 1.6, z0); m.rotation.y = ry; h.root.add(m);
    [-0.7, 0.7].forEach((d) => { const x = x0 + d * Math.cos(ry) - 0.05 * Math.sin(ry), z = z0 - d * Math.sin(ry) - 0.05 * Math.cos(ry); h.aggiungi('metallo', h.tubo([x, 0, z], [x, 2.2, z], 0.03, 6), '#8a9097'); });
  };
  /* tavolo dell'elmetto e supporto del secondo DPI, sempre nello stesso punto */
  U.postazione = (h, tavolo) => {
    if (tavolo) {
      h.aggiungi('legno', h.scatola(1.2, 0.06, 0.55, -2.3, 1.0, 11.0), '#d2b48c');
      [[-2.85, 10.8], [-1.75, 10.8], [-2.85, 11.2], [-1.75, 11.2]].forEach(([x, z]) => h.aggiungi('metallo', h.tubo([x, 0, z], [x, 1.0, z], 0.02, 6), '#8a9097'));
    }
    h.aggiungi('metallo', h.tubo([-1.6, 0, 11.0], [-1.6, 1.75, 11.0], 0.02, 6), '#8a9097'); h.aggiungi('metallo', h.tubo([-1.6, 1.75, 11.0], [-1.2, 1.75, 11.0], 0.015, 6), '#8a9097');
    h.aggiungi('vari', h.scatola(0.5, 0.03, 0.4, -1.6, 0.015, 11.0), '#6c6f73');
  };
  /* strada davanti, marciapiede, recinzione con cancello, vicinato: come nel cantiere della copertura */
  U.citta = (h, S, titolo, righe, reteDavanti) => {
    U.terreno(h, [['marciapiede', -80, 80, 12.7, 17.6, 0.03, 1], ['asfalto', -220, 220, 17.6, 25.6, 0.005, 2.4]]);
    h.aggiungi('vari', h.scatola(160, 0.14, 0.18, 0, 0.07, 17.62), '#a8a49b'); h.aggiungi('vari', h.scatola(160, 0.12, 0.25, 0, 0.06, 12.7), '#9d9990');
    for (let x = -60; x <= 60; x += 6) h.aggiungi('vari', h.scatola(3, 0.012, 0.14, x, 0.012, 21.6), '#e9e6df');
    const zf = (CVR.Mezzi && CVR.Mezzi.attive && CVR.Mezzi.FONDO[CVR.Cantiere.k]) || -8; U.rete(h, reteDavanti || [[-11, 12.6, -1.4, 12.6], [1.4, 12.6, 11, 12.6], [11, 12.6, 11, zf], [11, zf, -11, zf], [-11, zf, -11, 12.6]]);
    U.cartelloCantiere(h, titolo, righe);
    const seg = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.6), lam({ map: h.TX.segnali })); seg.position.set(-3.0, 1.5, 12.68); h.root.add(seg);
    [-3.85, -2.15].forEach((x) => h.aggiungi('metallo', h.tubo([x, 0, 12.63], [x, 1.85, 12.63], 0.025, 6), '#8a9097'));
    if (!h.leggera) {
      h.palazzo(0, 34, 16, 14, 10, 'facciata2'); h.palazzo(-29, 0, 11, 12.8, 13, 'facciata2'); h.palazzo(29, -2, 12, 9.6, 12, 'facciata1');
      [[-16, 26.5], [-6, 26.5], [6, 26.5], [16, 26.5]].forEach(([x, z]) => h.albero(x, z, 5.2, false));
      [[-19, -6], [-19, 2], [-19, 8], [19, -6], [19, 4]].forEach(([x, z], i) => h.albero(x, z, i % 3 === 0 ? 5.5 : 8, i % 3 !== 0));
      for (let x = -30; x <= 30; x += 15) { h.aggiungi('metallo', h.tubo([x, 0.12, 16.9], [x, 5.2, 16.9], 0.06, 8), '#4a5056'); h.aggiungi('metallo', h.tubo([x, 5.2, 16.9], [x, 5.3, 18.0], 0.04, 6), '#4a5056'); h.aggiungi('vari', h.scatola(0.5, 0.12, 0.25, x, 5.28, 18.1), '#e8e8e0'); }
    }
  };
  /* nastro bianco e rosso tra paletti, a due altezze */
  U.nastro = (h, punti, y) => {
    for (let i = 0; i < punti.length - 1; i++) {
      const [xa, za] = punti[i], [xb, zb] = punti[i + 1], n = Math.max(2, Math.round(Math.hypot(xb - xa, zb - za) / 0.4));
      for (let k = 0; k < n; k++) h.aggiungi('vari', h.tubo([xa + (xb - xa) * k / n, y, za + (zb - za) * k / n], [xa + (xb - xa) * (k + 1) / n, y, za + (zb - za) * (k + 1) / n], 0.018, 5), k % 2 ? '#ffffff' : '#d32f2f');
    }
  };
})();
