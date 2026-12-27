/* Cantiere VR · Partita facile: la guida che si ritira.
   Una frase alla volta in alto, una scia a terra fino a un cerchio, una freccia sull'oggetto da toccare.
   Aiuto 2 = subito tutto · 1 = scia e freccia dopo qualche secondo · 0 = solo la frase. Chi va bene perde aiuto, chi si blocca lo ritrova. */
(function () {
  'use strict';
  const CVR = window.CVR, THREE = window.THREE, T_ = (x) => x, V = (x) => x;
  const P3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const t = (x, v) => CVR.t(x, v), G = () => CVR.Gioco, M = () => CVR.Mov;
  const U = (CVR.Guida = { aiuto: 2, mostrati: 0 });
  const RITARDO = { 2: 0, 1: 8000, 0: 16000 }, BLOCCO = 40000;
  let bussola, freccia, anello, cerchio, zona, scia, frase, palla, zonaPalla, cur = null, orologio = 0, punto = null, acceso = false, daDire = null, ultimaFrase = '';
  const N = 18, m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), uno = P3(1, 1, 1), su = P3(0, 1, 0);

  U.crea = function () {
    if (freccia) return;
    const sc = CVR.scena.object3D, ar = (o) => new THREE.MeshBasicMaterial(Object.assign({ color: 0xFF7A1A, fog: false, transparent: true, opacity: 0.95 }, o || {}));
    // freccia che indica l'oggetto, visibile anche dietro gli ostacoli
    freccia = new THREE.Group();
    const p = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.17, 20).rotateX(Math.PI).translate(0, 0.085, 0), ar({ depthTest: false })), g = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.14, 14).translate(0, 0.235, 0), p.material);
    freccia.add(p, g); freccia.children.forEach((x) => { x.renderOrder = 15; }); sc.add(freccia);
    anello = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.014, 8, 40), ar({ depthTest: false })); anello.renderOrder = 15; sc.add(anello);
    // cerchio a terra: un clic e ci si sposta lì
    cerchio = new THREE.Group(); const terra = { depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 };
    cerchio.add(new THREE.Mesh(new THREE.RingGeometry(0.40, 0.50, 40).rotateX(-Math.PI / 2), ar(terra)), new THREE.Mesh(new THREE.CircleGeometry(0.40, 36).rotateX(-Math.PI / 2), ar(Object.assign({}, terra, { opacity: 0.28 }))));
    [-0.1, 0.1].forEach((x) => { const o = new THREE.Mesh(new THREE.CircleGeometry(0.075, 20).scale(0.75, 1.75, 1).rotateX(-Math.PI / 2).translate(x, 0.004, 0), ar(Object.assign({}, terra, { color: 0xffffff }))); cerchio.add(o); });
    sc.add(cerchio);
    zona = CVR.S.zona('VAI', 1.1, 0.24, 1.1, 0, -50, 0); zona.addEventListener('click', () => { if (punto && !G().pannelloAperto) U.vaiVicino(); });
    // scia: punte di freccia che scorrono verso il cerchio
    const v = new THREE.Shape(); v.moveTo(0, 0.13); v.lineTo(0.15, -0.03); v.lineTo(0.15, -0.12); v.lineTo(0, 0.04); v.lineTo(-0.15, -0.12); v.lineTo(-0.15, -0.03); v.closePath();
    scia = new THREE.InstancedMesh(new THREE.ShapeGeometry(v).rotateX(-Math.PI / 2), ar(terra), N); scia.frustumCulled = false; sc.add(scia);
    // palla per la prova dei comandi
    palla = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), new THREE.MeshLambertMaterial({ color: 0xFF7A1A })); sc.add(palla);
    zonaPalla = CVR.S.zona('PALLA', 0.5, 0.5, 0.5, 0, -50, 0); zonaPalla.addEventListener('click', () => { if (G().fase === 'prova') G().pallaPresa(); });
    frase = new CVR.Pannello({ larghezza: 0.86, altezza: CVR.Cantiere.scuola ? 0.29 : 0.215, px: 1180, sopra: true });
    // se l'oggetto è fuori dalla vista, una freccia sotto la frase dice da che parte girarsi
    const b = new THREE.Shape(); b.moveTo(0.075, 0); b.lineTo(-0.045, 0.062); b.lineTo(-0.018, 0); b.lineTo(-0.045, -0.062); b.closePath();
    bussola = new THREE.Mesh(new THREE.ShapeGeometry(b), ar({ depthTest: false, side: THREE.DoubleSide, opacity: 1 })); bussola.renderOrder = 21; bussola.visible = false; frase.el.object3D.add(bussola);
    spegni(); frase.nascondi(); palla.visible = false;
    CVR.anima(tick);
  };
  U.palla = function (pos) { palla.visible = !!pos; if (pos) { palla.position.copy(pos); zonaPalla.object3D.position.copy(pos); zonaPalla.classList.add('clic'); } else { zonaPalla.object3D.position.y = -50; zonaPalla.classList.remove('clic'); } };
  function spegni() { [freccia, anello, cerchio, scia].forEach((o) => { o.visible = false; }); zona.object3D.position.y = -50; zona.classList.remove('clic'); punto = null; acceso = false; }
  U.ferma = function () { cur = null; if (!freccia) return; spegni(); frase.nascondi(); U.palla(null); };
  U.riparti = function () { U.aiuto = 2; U.mostrati = 0; cur = null; ultimaFrase = ''; daDire = null; };

  /* dove mettersi per arrivare all'oggetto: un punto libero sul piano dove si cammina, il più vicino a chi gioca */
  const rc = new THREE.Raycaster(), giu = P3(0, -1, 0);
  U.vicino = function (pos, da) {
    const oggetti = CVR.S.nav.concat(CVR.S.ostacoli), y = da.y; let meglio = null, dm = 1e9;
    const base = Math.atan2(da.x - pos.x, da.z - pos.z);
    [2.0, 2.6, 3.4, 4.4, 5.6].forEach((r, j) => {
      for (let k = 0; k < 16; k++) {
        const a = base + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8, p = P3(pos.x + Math.sin(a) * r, y + 1.9, pos.z + Math.cos(a) * r);
        rc.set(p, giu); rc.far = 2.4; const h = rc.intersectObjects(oggetti, false)[0];
        if (!h || h.object.userData.livello !== M().livello || Math.abs(h.point.y - y) > 0.6) continue;
        // niente ostacoli tra il punto e l'oggetto
        const o = h.point.clone().add(P3(0, 1.5, 0)), d = pos.clone().sub(o), L = d.length(); rc.set(o, d.normalize()); rc.far = Math.max(0.1, L - 0.6);
        const muro = rc.intersectObjects(CVR.S.ostacoli, false)[0] ? 6 : 0, c = h.point.distanceTo(da) + j * 1.4 + muro;
        if (c < dm) { dm = c; meglio = h.point.clone(); }
      }
    });
    return meglio;
  };
  U.vaiVicino = function () { if (!punto) return; const p = punto.clone(), b = cur && cur.pos ? cur.pos.clone() : null; U.spostato = true; M().vai(M().livello, p, b); };

  /* che cosa c'è da fare adesso */
  function compito() {
    const g = G(), f = g.fase, S = CVR.S, pc = M().desktop;
    if (g.pannelloAperto) return null; if (f === 'scuola') return CVR.Scuola.compito(); if (!CVR.facileOra) return null;
    if (f === 'prova') return { k: 'palla', frase: pc ? V('Clicca la palla arancione.') : V('Punta la palla arancione e premi il grilletto.'), pos: palla.position };
    if (f === 'dpi') {
      const da = M().piedi(); if (da.distanceTo(S.punti.dpi) > 2.2 && !U.spostato) return { k: 'vai', frase: pc ? V('Ora clicca il cerchio a terra: ti sposti lì.') : V('Ora punta il cerchio a terra e premi il grilletto: ti sposti lì.'), dove: S.punti.dpi, pos: P3(-2, 1.2, 11), senza: true };
      if (!g.dpi.casco) return { k: 'casco', frase: V('Metti l\'elmetto.'), pos: P3(-2.55, 1.2, 11), fermo: true };
      if (!g.dpi.imbrac) return { k: 'imbrac', frase: CVR.Cantiere.abito ? V('Metti gli indumenti ad alta visibilità.') : CVR.Cantiere.dpiKit ? V('Metti gli altri DPI, qui accanto.') : V('Metti l\'imbracatura.'), pos: P3(-1.38, 1.35, 11), fermo: true };
      return null;
    }
    if (f === 'giro' && CVR.Cantiere.procedura) { const c = CVR.PLE.compito(); return c; }
    if (f === 'giro') {
      const id = g.attive.find((x) => !g.trovate.includes(x)); if (!id) return null;
      const primo = !g.trovate.length, n = g.trovate.length + 1;
      return { k: 'anomalia-' + id, frase: primo ? V('Qui c\'è un pericolo: trovalo e puntalo.') : n === g.attive.length ? V('Cerca l\'ultimo pericolo.') : V('Bene. Cerca il prossimo pericolo.'), pos: posAnomalia(id), minimo: primo ? 0 : 20000, sotto: t('Pericolo {n} di {m}', { n, m: g.attive.length }) };
    }
    if (f === 'base') {
      const e = (g.eventi || []).find((x) => x.iniziato && !x.tacca && CVR.tempo <= x.chiusura), n = e ? e.n : Math.max(1, (g.eventi || []).filter((x) => x.iniziato).length);
      const sotto = t('Passaggio {n} di {m}', { n, m: (g.eventi || []).length });
      if (e && e.tDecisione && g.conFerma() && !e.stop && !e.tPericolo && !e.finito && (e.reale === 'R' || CVR.tempo - e.tDecisione < 3000)) return { k: 'occhio-' + e.n, frase: V('Se salta il gesto, premi «Ferma!».'), sotto };
      if (e && e.tDecisione) return { k: 'segna-' + e.n, frase: V('Che cosa ha fatto? Scegli.'), sotto };
      const u = (g.eventi || []).filter((x) => x.iniziato).pop(); if (u && u.tacca) return null;   // tra un passaggio e l'altro resta il commento
      return { k: 'guarda-' + n, frase: V('Guarda bene chi arriva.'), sotto };
    }
    return null;
  }
  function posAnomalia(id) {
    let trovata = null; const p = P3();
    Object.values(CVR.S.zone).concat([CVR.Anomalie.zoneOperai() || []]).forEach((l) => l.forEach((el) => { if (!trovata && el.dataset.zona === id) { el.object3D.getWorldPosition(p); if (p.y > -20) trovata = p.clone(); } }));
    return trovata;
  }
  U.posAnomalia = posAnomalia;

  function inizia(c) {
    if (cur) {   // il compito di prima è finito: quanto è servito l'aiuto?
      const s = CVR.tempo - cur.t0;
      if (!cur.senzaMisura) {
        if (s > BLOCCO) U.aiuto = 2; else if (cur.acceso && U.aiuto === 0) U.aiuto = 1; else if ((!cur.acceso || U.aiuto === 2) && s < 20000) U.aiuto = Math.max(0, U.aiuto - 1);
      }
    }
    spegni(); U.spostato = false;
    cur = Object.assign({ t0: CVR.tempo, acceso: false, senzaMisura: /^(guarda|occhio|segna|palla|vai)/.test(c.k) }, c);
    daDire = c.muto || /^(guarda|occhio|segna)-[2-9]/.test(c.k) ? null : c.frase;
  }
  const testaP = P3(), dirP = P3();
  function tick(dt) {
    if (!CVR.facileOra && G().fase !== 'scuola') { if (cur || frase.visibile) U.ferma(); return true; }
    const ora = CVR.tempo;
    orologio += dt;
    if (orologio > 160) {
      orologio = 0;
      const c = compito();
      if (!c) { if (acceso) spegni(); if (frase.visibile) frase.nascondi(); }
      else {
        if (!cur || cur.k !== c.k) inizia(c); else { cur.pos = c.pos; cur.frase = c.frase; cur.sotto = c.sotto; cur.subito = c.subito; }
        const chiave = t(c.frase) + '|' + (c.sotto || '') + '|' + (c.testo || ''), lungo = c.testo || CVR.Cantiere.scuola;
        if (!frase.visibile || chiave !== ultimaFrase) {
          const nuova = !frase.visibile; ultimaFrase = chiave;
          frase.mostra({ corpo: lungo ? 52 : t(c.frase).length > 34 ? 56 : 72, colBarra: CVR.COL.arancio, blocchi: (c.sotto ? [{ tipo: 'etichetta', t: c.sotto, dim: t(c.frase).length > 34 ? 0.95 : 0.8 }] : []).concat([{ tipo: 'testo', t: t(c.frase), peso: 800, colore: CVR.COL.blu, dopo: 0.2 }], c.testo ? [{ tipo: 'testo', t: t(c.testo), peso: 600, dim: 0.86, dopo: 0 }] : []) });
          frase.el.classList.remove('clic'); if (nuova) metti(1);
        }
        const attesa = c.subito ? 0 : Math.max(RITARDO[U.aiuto], c.minimo || 0); if (!acceso && c.pos && ora - cur.t0 >= attesa) { acceso = true; if (!cur.acceso) { cur.acceso = true; U.mostrati++; } }
        if (acceso && c.pos) piazza(c);
      }
    }
    // la voce legge la frase quando le altre hanno finito
    if (daDire && !CVR.Voce.attiva && !G().pannelloAperto) { if (CVR.opz('voce')) CVR.Voce.parla(daDire); daDire = null; }
    if (frase.visibile) metti(Math.min(1, dt / 260));
    if (frase.visibile) orienta(ora);
    if (acceso) {
      const w = Math.sin(ora / 230); freccia.position.y = freccia.userData.y + 0.06 + w * 0.05; anello.scale.setScalar(anello.userData.s * (1 + w * 0.14)); M().testa(testaP); anello.lookAt(testaP);
      if (cerchio.visible) { cerchio.scale.setScalar(1 + w * 0.05); animaScia(ora); }
    }
    return true;
  }
  /* la frase sta in alto davanti allo sguardo; nel visore lo segue con calma */
  const qf = new THREE.Quaternion(), dove = P3();
  function metti(k) {
    CVR.camera.object3D.getWorldPosition(testaP); CVR.camera.object3D.getWorldQuaternion(qf); dirP.set(0, 0, -1).applyQuaternion(qf);
    const pc = M().desktop;
    if (pc) { dove.set(0, 0.45, -1.1).applyQuaternion(qf).add(testaP); k = 1; } else { const y = Math.max(-0.5, Math.min(0.5, dirP.y)); dirP.y = 0; dirP.normalize(); dove.copy(testaP).addScaledVector(dirP, 1.15); dove.y += y + 0.33; }
    const o = frase.el.object3D; if (o.position.distanceTo(dove) > 2.5) k = 1; o.position.lerp(dove, k); if (pc) o.quaternion.copy(qf); else o.lookAt(testaP);
  }
  const loc = P3();
  function orienta(ora) {
    const p = acceso && cur && (cerchio.visible && punto ? punto : cur.pos); if (!p) { bussola.visible = false; return; }
    CVR.camera.object3D.worldToLocal(loc.copy(p)); const dietro = loc.z > -0.05, fuori = dietro || Math.abs(loc.x / loc.z) > 0.62 || Math.abs(loc.y / loc.z) > 0.46;
    bussola.visible = fuori; if (!fuori) return;
    const a = Math.atan2(loc.y, loc.x), s = 0.012 * Math.sin(ora / 160); bussola.rotation.z = a;
    bussola.position.set(Math.cos(a) * (0.09 + s) , -0.2 + Math.sin(a) * (0.02 + s), 0.01);
  }
  function piazza(c) {
    const p = c.pos, lontana = (M().testa(testaP), testaP.distanceTo(p)), s = Math.max(c.piccolo ? 0.35 : 0.8, Math.min(2.6, lontana * 0.2)) * (c.piccolo ? 0.55 : 1);
    freccia.visible = !c.senza; anello.visible = !c.senza;
    freccia.scale.setScalar(s); freccia.position.set(p.x, 0, p.z); freccia.userData.y = p.y + 0.22 * s; anello.position.copy(p); anello.userData.s = s;
    if (c.fermo || c.piccolo || M().livello === 'cestello') { cerchio.visible = scia.visible = false; zona.object3D.position.y = -50; zona.classList.remove('clic'); punto = null; return; }
    const da = M().piedi(), piano = Math.hypot(da.x - p.x, da.z - p.z);
    if (c.dove) punto = c.dove.clone(); else if (piano < 4.2 || U.spostato) punto = null; else if (!cur.dove2 || cur.da.distanceTo(da) > 1.2) { cur.dove2 = U.vicino(p, da); cur.da = da.clone(); punto = cur.dove2; } else punto = cur.dove2;
    if (punto && punto.distanceTo(da) < 0.9) punto = null;
    cerchio.visible = scia.visible = !!punto;
    if (punto) { cerchio.position.set(punto.x, punto.y + 0.03, punto.z); zona.object3D.position.set(punto.x, punto.y + 0.1, punto.z); zona.classList.add('clic'); } else { zona.object3D.position.y = -50; zona.classList.remove('clic'); }
  }
  function animaScia(ora) {
    if (!punto) return; const da = M().piedi(), dx = punto.x - da.x, dz = punto.z - da.z, L = Math.hypot(dx, dz), a = Math.atan2(-dx, -dz), passo = Math.max(0.55, L / N), f = (ora / 900) % 1; q4.setFromAxisAngle(su, a);
    for (let i = 0; i < N; i++) { const s = 0.7 + (i + f) * passo, ok = s < L - 0.55; m4.compose(P3(da.x + dx * s / L, da.y + (punto.y - da.y) * s / L + 0.035, da.z + dz * s / L), q4, ok ? uno : P3(0.0001, 0.0001, 0.0001)); scia.setMatrixAt(i, m4); }
    scia.instanceMatrix.needsUpdate = true;
  }
  U.stato = () => ({ k: cur && cur.k, acceso, punto: punto && punto.toArray(), aiuto: U.aiuto, frase: frase && frase.visibile ? ultimaFrase : '' });
})();
