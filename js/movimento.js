/* Cantiere VR · Ogni gesto conta
   Movimento: teletrasporto ad arco sullo stesso livello, scale del ponteggio, rotazione a scatti,
   dissolvenza, cordino del corsista. Su computer: clic sul pavimento e trascinamento del mouse. */
(function () {
  'use strict';
  const CVR = window.CVR;
  const THREE = window.THREE;
  const M = (CVR.Mov = {});
  M.livello = 'terra';
  M.desktop = false;
  M.offsetSeduto = 0;

  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion();

  M.init = function (desktop) {
    M.desktop = desktop;
    M.offsetSeduto = CVR.impostazioni.posizione === 'seduti' && !desktop ? 0.45 : 0;
    const rig = (M.rig = document.getElementById('rig'));
    const dom = CVR.impostazioni.mano === 'sinistra' ? 'left' : 'right';
    const non = dom === 'right' ? 'left' : 'right';
    const md = document.getElementById('mano-dom'), mn = document.getElementById('mano-non');
    CVR.manoDominante = md; CVR.manoNonDominante = mn;
    // sul computer il clic a terra sposta sempre; nel visore solo nel giro della Partita facile
    document.querySelectorAll('.nav').forEach((el) => el.addEventListener('click', (e) => {
      if (!e.detail.intersection) return;
      if (CVR.Gioco.fase === 'scuola' && CVR.Gioco.pannelloAperto) return;
      if (!M.desktop && CVR.Gioco.fase !== 'scuola' && !(CVR.facileOra && CVR.Gioco.fase === 'giro' && !CVR.Cantiere.procedura && !CVR.Gioco.pannelloAperto)) return;
      M.teletrasporta(e.detail.intersection.point, el.dataset.livello);
    }));
    if (!desktop) {
      md.setAttribute('laser-controls', { hand: dom });
      md.setAttribute('raycaster', { objects: '.clic, .solido', far: 45, interval: 40, lineColor: '#E8711A', lineOpacity: 0.9 });
      mn.setAttribute('meta-touch-controls', { hand: non });
      md.addEventListener('thumbstickmoved', M.levetta);
      mn.addEventListener('thumbstickmoved', M.levettaGiro);
      // un tasto qualsiasi con la lettera, su tutte e due le mani: «Ferma!»
      [md, mn].forEach((m) => ['a', 'b', 'x', 'y'].forEach((k) => m.addEventListener(k + 'buttondown', () => CVR.Gioco.ferma())));
      CVR.raggioAttivo = () => md.components.raycaster;
    } else {
      const sc = CVR.scena;
      sc.setAttribute('raycaster', { objects: '.clic, .nav', far: 60, interval: 30, enabled: true });
      sc.setAttribute('cursor', { rayOrigin: 'mouse', fuse: false });
      CVR.raggioAttivo = () => sc.components.raycaster;
      window.addEventListener('keydown', (e) => {
        if (e.key === 'q' || e.key === 'Q') M.gira(Math.PI / 6);
        if (e.key === 'e' || e.key === 'E') M.gira(-Math.PI / 6);
        if ((e.key === 'f' || e.key === 'F') && !e.repeat && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '')) CVR.Gioco.ferma();
      });
    }
    CVR.clicAiPannelli();
    // arco e bersaglio del teletrasporto
    const N = 40;
    M.arcoG = new THREE.BufferGeometry(); M.arcoG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    M.arco = new THREE.Line(M.arcoG, new THREE.LineBasicMaterial({ color: 0xE8711A, fog: false }));
    M.arco.frustumCulled = false; M.arco.visible = false; CVR.scena.object3D.add(M.arco);
    M.bersaglio = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.3, 28), new THREE.MeshBasicMaterial({ color: 0xE8711A, fog: false, side: THREE.DoubleSide }));
    M.bersaglio.rotation.x = -Math.PI / 2; M.bersaglio.visible = false; CVR.scena.object3D.add(M.bersaglio);
    // dissolvenza
    M.velo = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 8), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, side: THREE.BackSide, depthTest: false, fog: false }));
    M.velo.renderOrder = 999; M.velo.visible = false; CVR.camera.object3D.add(M.velo);
    // cordino del corsista
    M.cordino = new CVR.Cordino(CVR.Cantiere.procedura ? 'trattenuta' : 'guidato');
    M.creaSegnali();
  };

  /* Partita facile: nel visore il raggio tocca anche il terreno */
  M.raggioFacile = function (on) { if (!M.desktop && CVR.manoDominante) CVR.manoDominante.setAttribute('raycaster', 'objects', on ? '.clic, .solido, .nav' : '.clic, .solido'); };

  /* posizione dei piedi del corsista nel mondo */
  M.piedi = function (out) {
    out = out || new THREE.Vector3();
    CVR.camera.object3D.getWorldPosition(out);
    out.y = M.rig.object3D.position.y - M.offsetSeduto;
    return out;
  };
  M.testa = function (out) { out = out || new THREE.Vector3(); return CVR.camera.object3D.getWorldPosition(out); };

  M.dissolvi = function (fn) {
    const m = M.velo.material; M.velo.visible = true;
    let t = 0, fatto = false;
    CVR.anima((dt) => {
      t += dt / 180;
      if (t < 1) { m.opacity = t; return true; }
      if (!fatto) { fatto = true; fn(); }
      m.opacity = Math.max(0, 2 - t);
      if (t >= 2) { M.velo.visible = false; m.opacity = 0; return false; }
      return true;
    });
  };

  /* porta i piedi in "pos", sul livello indicato; facoltativo: guarda verso un punto */
  let giro = 0;   // uno spostamento immediato (partita nuova, ritorno dopo una caduta) annulla quello che stava ancora sfumando
  M.vai = function (livello, pos, guarda, subito) {
    if (subito) giro++; const n = giro;
    const fai = () => {
      if (n !== giro) return;
      const rig = M.rig.object3D;
      if (guarda) {
        CVR.camera.object3D.getWorldQuaternion(q1);
        const e = new THREE.Euler().setFromQuaternion(q1, 'YXZ');
        const voluto = Math.atan2(-(guarda.x - pos.x), -(guarda.z - pos.z));
        rig.rotation.y += voluto - e.y;
        rig.updateMatrixWorld(true);
        const lc = CVR.camera.components['look-controls'];
        if (M.desktop && lc && lc.pitchObject) {
          const oriz = Math.hypot(guarda.x - pos.x, guarda.z - pos.z);
          lc.pitchObject.rotation.x = Math.max(-1.2, Math.min(1.2, Math.atan2(guarda.y - (pos.y + 1.6), oriz)));
        }
      }
      CVR.camera.object3D.getWorldPosition(v1);
      rig.position.x += pos.x - v1.x; rig.position.z += pos.z - v1.z;
      rig.position.y = pos.y + M.offsetSeduto;
      rig.updateMatrixWorld(true);
      const prima = M.livello; M.livello = livello;
      M.aggiornaSegnali();
      CVR.Suoni.impostaVento(pos.y);
      if (CVR.Gioco && prima !== livello) CVR.Gioco.cambioLivello(livello, prima);
      if (CVR.Gioco && CVR.Gioco.ripiazza) CVR.Gioco.ripiazza();
    };
    if (subito) fai(); else M.dissolvi(fai);
  };
  /* sul computer, quando si apre un pannello lo sguardo torna orizzontale con calma (il pannello è all'altezza degli occhi) */
  M.livellaSguardo = function () {
    const lc = CVR.camera.components['look-controls'];
    if (!M.desktop || !lc || !lc.pitchObject) return;
    const r = lc.pitchObject.rotation;
    if (Math.abs(r.x) < 0.06 || M._livella) return;
    M._livella = true;
    CVR.anima((dt) => {
      r.x += (0 - r.x) * Math.min(1, (dt / (CVR.velocita || 1)) / 140);
      if (Math.abs(r.x) < 0.01) { r.x = 0; M._livella = false; return false; }
      return true;
    });
  };
  M.teletrasporta = function (punto, livello) {
    if (M.livello === 'cestello') { CVR.avviso(CVR.t('Sei nel cestello: si scende solo con il braccio a riposo.'), null, 2200); return; }
    if (livello !== M.livello) { CVR.avviso(CVR.t('Per cambiare livello usa le scale.'), null, 1800); return; }
    if (livello === CVR.Cantiere.livMeta && !CVR.giocatoreAgganciato) return;
    if (CVR.Rischio.inCorso || CVR.Rischio.fermato(punto)) return;
    M.vai(livello, punto.clone());
  };
  M.gira = function (ang) {
    const rig = M.rig.object3D;
    CVR.camera.object3D.getWorldPosition(v1);
    const dx = rig.position.x - v1.x, dz = rig.position.z - v1.z;
    const c = Math.cos(ang), s = Math.sin(ang);
    rig.position.x = v1.x + dx * c + dz * s; rig.position.z = v1.z - dx * s + dz * c;
    rig.rotation.y += ang;
  };

  /* levetta della mano dominante: avanti per mirare, rilascio per saltare; destra/sinistra per girare */
  let mira = false, giroPronto = true;
  M.levetta = function (e) {
    const x = e.detail.x, y = e.detail.y;
    if (y < -0.6 && Math.abs(x) < 0.7) { mira = true; return; }
    if (mira && Math.abs(x) < 0.3 && Math.abs(y) < 0.3) {
      mira = false; M.arco.visible = false; M.bersaglio.visible = false;
      if (M.valido) M.teletrasporta(M.punto.clone(), M.livello);
      return;
    }
    if (!mira) M.levettaGiro(e);
  };
  M.levettaGiro = function (e) {
    const x = e.detail.x;
    if (Math.abs(x) < 0.3) { giroPronto = true; return; }
    if (giroPronto && Math.abs(x) > 0.75) { giroPronto = false; M.gira(x > 0 ? -Math.PI / 6 : Math.PI / 6); }
  };
  const rc = new THREE.Raycaster();
  M.punto = new THREE.Vector3(); M.valido = false;
  M.tick = function () {
    // cordino del corsista
    if (CVR.Rischio.cordinoVisibile() || (CVR.giocatoreAgganciato && CVR.Cantiere.cordino && M.livello === CVR.Cantiere.livMeta)) {
      // parte dall'attacco sternale, davanti al petto: il corsista lo vede scendere e salire alla linea
      M.testa(v1); CVR.camera.object3D.getWorldQuaternion(q1); v2.set(0, 0, -1).applyQuaternion(q1); v2.y = 0; v2.normalize();
      v1.addScaledVector(v2, 0.12); v1.y -= 0.42;
      M.cordino.suolo = M.rig.object3D.position.y - M.offsetSeduto + 0.03;
      M.cordino.disegna(v1, null, CVR.Rischio.cordinoVisibile() ? CVR.Rischio.puntoCordino() : CVR.Cantiere.procedura ? CVR.PLE.A.ancora() : CVR.Operaio.prototype.puntoLinea(v1.clone()));
    } else M.cordino.visible = false;
    if (!mira || M.desktop) return;
    const mano = CVR.manoDominante.object3D;
    mano.getWorldPosition(v1);
    mano.getWorldQuaternion(q1);
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(q1);
    const vel = dir.multiplyScalar(7.5), g = -9.8;
    const pos = M.arcoG.attributes.position;
    let prec = v1.clone(), colpito = null, nPunti = pos.count;
    const oggetti = CVR.S.nav.concat(CVR.S.ostacoli);
    for (let i = 0; i < pos.count; i++) {
      const t = i * 0.05;
      const p = new THREE.Vector3(v1.x + vel.x * t, v1.y + vel.y * t + 0.5 * g * t * t, v1.z + vel.z * t);
      if (i > 0 && !colpito) {
        const seg = p.clone().sub(prec), len = seg.length();
        rc.set(prec, seg.normalize()); rc.far = len;
        const hit = rc.intersectObjects(oggetti, false)[0];
        if (hit) { colpito = hit; nPunti = i + 1; p.copy(hit.point); }
      }
      if (colpito && i >= nPunti) p.copy(colpito.point);
      pos.setXYZ(i, p.x, p.y, p.z); prec = p;
    }
    pos.needsUpdate = true; M.arcoG.computeBoundingSphere();
    M.arco.visible = true;
    const lv = colpito && colpito.object.userData.livello;
    M.valido = !!(lv && lv === M.livello && (lv !== CVR.Cantiere.livMeta || CVR.giocatoreAgganciato));
    M.arco.material.color.set(M.valido ? 0xE8711A : 0x9aa0a6);
    if (colpito) { M.punto.copy(colpito.point); M.bersaglio.position.copy(colpito.point).add(new THREE.Vector3(0, 0.03, 0)); M.bersaglio.visible = true; M.bersaglio.material.color.set(M.valido ? 0xE8711A : 0x9aa0a6); }
    else M.bersaglio.visible = false;
  };

  /* segnali delle scale e dell'accesso alla copertura */
  M.segnali = [];
  M.creaSegnali = function () {
    const S = CVR.S, P = S.P, L = S.livelli;
    const add = (livello, testo, pos, azione, colore) => { const s = new CVR.Segnale({ testo: CVR.t(testo), pos, azione, colore }); s.it = testo; s.livelloSegnale = livello; M.segnali.push(s); return s; };
    if (CVR.Cantiere.k !== 'copertura') { CVR.Cantiere.sito.segnali(add, M, S); M.aggiornaSegnali(); return; }
    const xS = P.x0 + 0.45, zS = P.zOut + 0.05;
    add('terra', '▲ Sali sul ponteggio', new THREE.Vector3(P.x0 + 1.0, 1.75, P.zOut + 0.55), () => M.vai('L1', new THREE.Vector3(P.x0 + 1.25, L.L1, 6.0)));
    ['L1', 'L2', 'L3'].forEach((l, i) => {
      const prossimo = ['L2', 'L3', 'L4'][i];
      add(l, '▲ Sali', new THREE.Vector3(xS + 0.6, L[l] + 1.75, zS), () => M.vai(prossimo, new THREE.Vector3(P.x0 + 1.25, L[prossimo], 6.0)));
    });
    ['L1', 'L2', 'L3', 'L4'].forEach((l, i) => {
      const sotto = i === 0 ? 'terra' : ['L1', 'L2', 'L3'][i - 1];
      const dove = i === 0 ? new THREE.Vector3(P.x0 + 1.0, 0, P.zOut + 1.0) : new THREE.Vector3(P.x0 + 1.25, L[sotto], 6.0);
      add(l, '▼ Scendi', new THREE.Vector3(xS + 0.6, L[l] + 1.32, zS), () => M.vai(sotto, dove));
    });
    // accesso alla copertura
    M.segnaleAggancio = add('L4', 'Aggancia il tuo cordino alla linea vita', new THREE.Vector3(S.ancora.x + 0.1, S.ancora.y + 0.75, S.ancora.z - 0.1), () => CVR.Gioco.agganciaGiocatore(), '#E8711A');
    M.segnaleSali = add('L4', '▲ Sali in copertura', new THREE.Vector3(S.ACC.x - 0.6, S.yTetto(3.9) + 0.95, 3.9), () => {
      if (!CVR.giocatoreAgganciato) { CVR.Suoni.no(); CVR.avviso(CVR.t('Prima di salire: aggancia il cordino alla linea vita.'), false, 2600); return; }
      M.vai('tetto', S.punti.tettoBasso.clone(), new THREE.Vector3(S.ACC.x, S.yTetto(1), 1));
    });
    add('tetto', '▼ Torna sul ponteggio', new THREE.Vector3(S.ACC.x + 0.75, S.yTetto(4.9) + 1.5, 4.9), () => {
      M.vai('L4', S.punti.accesso.clone());
    });
    M.aggiornaSegnali();
  };
  /* segnali nella lingua scelta sul cruscotto */
  M.traduciSegnali = function () {
    M.segnali.forEach((s) => { const x = CVR.t(s.it); if (s.mostrato !== x) { s.mostrato = x; s.testo(x); } });
  };
  M.aggiornaSegnali = function () {
    M.segnali.forEach((s) => s.mostra(s.livelloSegnale === M.livello && !M.nascondiSegnali));
    if (CVR.facileOra && !CVR.Cantiere.procedura) { M.segnali.forEach((s) => s.mostra(false)); return; }   // Partita facile: un livello solo, niente cartelli
    if (M.segnaleAggancio) M.segnaleAggancio.mostra(M.livello === CVR.Cantiere.livGate && !CVR.giocatoreAgganciato && !M.nascondiSegnali && !!CVR.accessoAperto);
    if (M.segnaleSali) M.segnaleSali.mostra(M.livello === CVR.Cantiere.livGate && !M.nascondiSegnali && !!CVR.accessoAperto);
    CVR.Rischio.mostraSegnali(CVR.Cantiere.livMeta);
  };
})();
