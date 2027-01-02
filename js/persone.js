/* Cantiere VR · Ogni gesto conta
   Persone realistiche (gradi Media e Alta della definizione).
   I corpi vengono dalla libreria Microsoft Rocketbox (MIT); DPI, colori e gesti del gioco sono fatti qui.
   Lo scheletro semplice di operai.js resta e fa da guida: i gesti e la logica del gioco sono gli stessi. */
(function () {
  'use strict';
  const CVR = window.CVR, THREE = window.THREE;
  const P = (CVR.Persone = { pronte: false, modelli: {}, mov: null });
  const B = (n) => 'Bip01 ' + n;
  const Q = () => new THREE.Quaternion(), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const GIU = V(0, -1, 0), ID = Q(), INV_MANO = -0.29;
  const TESTA = ['elmetto', 'sottogola', 'lacci'];

  /* ---------- caricamento ---------- */
  P.carica = async function (grado, avanza) {
    if (P.pronte) return true;
    const L = new THREE.GLTFLoader(), nomi = Object.keys(CVR.ASPETTI);
    let fatti = 0;
    try {
      const m = await (await fetch('modelli/movimenti.json')).json();
      const raw = atob(m.dati), u8 = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) u8[i] = raw.charCodeAt(i);
      const dati = new Int16Array(u8.buffer); Object.values(m.clip).forEach((c) => { c.q = dati.subarray(c.da / 2, c.da / 2 + c.n * m.ossa.length * 4); });
      P.mov = m;
      await Promise.all(nomi.map(async (n) => { P.modelli[n] = prepara(await L.loadAsync(`modelli/${grado}/${n}.glb`)); fatti++; if (avanza) avanza(fatti / nomi.length); }));
      P.pronte = true;
    } catch (e) { console.warn('Persone realistiche non caricate, uso quelle semplici:', e && e.message); P.pronte = false; }
    return P.pronte;
  };
  function prepara(gltf) {
    const M = { parti: {}, geo: {} };
    gltf.scene.updateMatrixWorld(true);
    let sk = null;
    gltf.scene.traverse((o) => { if (o.isMesh) { M.parti[o.name] = o; if (o.isSkinnedMesh && !sk) sk = o.skeleton; } });
    const map = M.parti.corpo.material.map; map.anisotropy = 4;
    M.mat = new THREE.MeshLambertMaterial({ map });
    M.inverse = sk.boneInverses;
    M.ossa = sk.bones.map((b, i) => {
      const m = sk.boneInverses[i].clone().invert(), p = V(), q = Q(), s = V(); m.decompose(p, q, s);
      return { nome: THREE.PropertyBinding.sanitizeNodeName ? b.name : b.name, p, q, padre: sk.bones.indexOf(b.parent) };
    });
    // i nomi perdono gli spazi nel caricamento: li riporto a quelli dei movimenti
    const chiave = (s) => s.replace(/[\s_]/g, '');
    M.ossa.forEach((o) => { o.nome = P.mov.ossa.find((x) => chiave(x) === chiave(o.nome)) || o.nome; });
    M.i = Object.fromEntries(M.ossa.map((o, i) => [o.nome, i]));
    M.ordine = []; const metti = (i) => { M.ordine.push(i); M.ossa.forEach((o, k) => { if (o.padre === i) metti(k); }); };
    M.ossa.forEach((o, i) => { if (o.padre < 0) metti(i); });
    M.ossa.forEach((o) => {
      const d = o.padre < 0 ? null : M.ossa[o.padre];
      o.pl = d ? o.p.clone().sub(d.p).applyQuaternion(d.q.clone().invert()) : o.p.clone();
      o.mi = P.mov.ossa.indexOf(o.nome);
    });
    // rotazione che porta braccia e gambe dalla posa di riposo a dritte verso il basso
    const giu = (a, b) => Q().setFromUnitVectors(M.ossa[M.i[B(b)]].p.clone().sub(M.ossa[M.i[B(a)]].p).normalize(), GIU);
    M.r0 = {};
    ['L', 'R'].forEach((s) => {
      M.r0[s] = { braccio: giu(s + ' UpperArm', s + ' Forearm'), avamb: giu(s + ' Forearm', s + ' Hand'), coscia: giu(s + ' Thigh', s + ' Calf'), stinco: giu(s + ' Calf', s + ' Foot') };
      const m = M.ossa[M.i[B(s + ' Hand')]].p, f1 = M.ossa[M.i[B(s + ' Finger1')]].p, f2 = M.ossa[M.i[B(s + ' Finger2')]].p;
      const asse = f2.clone().sub(f1).normalize(), lungo = f1.clone().sub(m).normalize(), prova = lungo.clone().applyAxisAngle(asse, 0.5).sub(lungo);
      if (prova.dot(V(s === 'L' ? -1 : 1, -0.6, 0)) < 0) asse.negate();
      M.r0[s].asse = asse;
    });
    M.hMento = M.ossa[M.i[B('Head')]].p.y + 0.035;
    M.hAnca = M.ossa[M.i[B('Pelvis')]].p.y;
    M.hPiede = M.ossa[M.i[B('L Foot')]].p.y; M.hPunta = M.ossa[M.i[B('L Toe0')]].p.y;
    return M;
  }
  /* una sola geometria per combinazione di DPI: un solo draw call a persona */
  function geometria(M, parti) {
    const k = parti.join('+');
    if (M.geo[k]) return M.geo[k];
    const testa = M.i[B('Head')];
    const gs = parti.filter((n) => M.parti[n]).map((n) => {
      const src = M.parti[n].geometry; const g = new THREE.BufferGeometry(); g.setIndex(src.index.clone());
      const nv = src.attributes.position.count;
      ['position', 'normal', 'uv'].forEach((a) => g.setAttribute(a, new THREE.BufferAttribute(new Float32Array(src.attributes[a].array), a === 'uv' ? 2 : 3)));
      const si = new Uint8Array(nv * 4), sw = new Float32Array(nv * 4);
      if (src.attributes.skinIndex) for (let i = 0; i < nv; i++) for (let j = 0; j < 4; j++) { si[i * 4 + j] = src.attributes.skinIndex.getComponent(i, j); sw[i * 4 + j] = src.attributes.skinWeight.getComponent(i, j); }
      else for (let i = 0; i < nv; i++) { si[i * 4] = testa; sw[i * 4] = 1; }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
      return g;
    });
    return (M.geo[k] = THREE.BufferGeometryUtils.mergeGeometries(gs, false));
  }

  /* quale movimento registrato usa ogni posa: tutto il corpo oppure solo bacino e gambe */
  const TUTTO = { fermo: 'fermo', cammina: 'cammina', lavoro: 'lavoro', parla: 'parla' };
  const LIBERE = { sottogola: 1, aggancia: 1, arrampica: 1, segnala: 1, parla: 1 };   // pose in cui le mani fanno altro, anche con un attrezzo addosso
  const GAMBE = { regge: 1, alzate: 1, segnala: 1, preme: 1, rastrella: 1, aggancia: 1, sottogola: 1, porta: 1, rovescia: 1 };
  const DITA = { regge: 1.1, preme: 0.45, guida: 1.15, alzate: 0.5, rastrella: 1.1, fermo: 0.25, aggancia: 0.75, porta: 0.95, arrampica: 1.15, sporto: 1.1, rovescia: 1.1, sottogola: 0.7, ginocchio: 0.8, appoggia: 1.0, curvo: 1.0, passo: 0.5 };

  class Persona extends CVR.Operaio {
    constructor(o) {
      super(o);
      const chiave = Object.keys(CVR.ASPETTI).find((k) => CVR.ASPETTI[k] === this.aspetto);
      const M = this.M = P.modelli[chiave];
      // il corpo semplice sparisce, i suoi perni restano come guida
      const tieni = new Set([this.ombra, this.secchio, this.tubo, this.rastrello]);
      this.g.traverse((m) => { if (m.isMesh && !tieni.has(m) && !(this.cartella === m)) m.visible = false; });
      this.abito = this.conGilet(chiave, o.abito) || null; this.nude = !!o.maniNude; this.haImbrac = !!o.imbracatura;
      this.ossa = M.ossa.map(() => new THREE.Bone());
      M.ossa.forEach((b, i) => { (b.padre < 0 ? this.g : this.ossa[b.padre]).add(this.ossa[i]); this.ossa[i].position.copy(b.pl); });
      this.stato = M.ossa.map((b) => (b.padre < 0 ? b.q.clone() : M.ossa[b.padre].q.clone().invert().multiply(b.q)));
      this.riposo = this.stato.map((q) => q.clone());
      this.scheletro = new THREE.Skeleton(this.ossa, M.inverse);
      this.corpo = new THREE.SkinnedMesh(geometria(M, ['corpo']), M.mat);
      this.corpo.boundingSphere = new THREE.Sphere(V(0, 1, 0), 1.5);
      this.g.add(this.corpo); this.corpo.bind(this.scheletro, new THREE.Matrix4());
      // mani: gli oggetti seguono la mano vera
      this.spalle.forEach((s) => this.g.add(s.mano));
      this.casco = o.casco || (CVR.Mezzi ? CVR.Mezzi.ruolo(chiave, o) : 'G');
      const el = M.parti[this.nomeElmetto].geometry;
      this.caschettoMano = new THREE.Mesh(el, M.mat); el.computeBoundingBox();
      const c = el.boundingBox.getCenter(V()); const per = new THREE.Group(); this.caschettoMano.position.copy(c).negate(); per.add(this.caschettoMano);
      per.position.set(0.02, -0.17, 0.05); per.rotation.set(Math.PI * 0.95, 0.3, 0.25); this.spalle[0].mano.add(per); this.elmettoMano = per;
      this.secchio.position.set(0, -0.2, 0.02);
      if (this.tubo) { this.g.add(this.tubo); this.tubo.rotation.y = Math.PI / 2; this.tubo.rotation.z = 0; this.tubo.position.set(0.20, 1.545, 0.12); this.tubo.rotation.x = 0; }
      this.mq = M.ossa.map(() => Q()); this.t0 = Math.random() * 12; this.suolo = 0; this.tcam = Math.random(); this.salta = 0;
      this.reale = true; this.primo = true;
      this.impostaElmetto(o.elmetto === undefined ? true : o.elmetto);
    }
    /* con i DPI nuovi il colore dell'elmetto dice il ruolo: vedi CVR.Mezzi.ruolo */
    /* Rosa porta già il gilet; con i DPI nuovi anche Mihai e Ionuț, che ce l'hanno disegnato addosso */
    conGilet(chiave, a) { return a === 'gilet' && (chiave === 'rosa' || (CVR.Mezzi && CVR.Mezzi.dpiNuovi && ['mihai', 'ionut'].includes(chiave))) ? null : a; }
    get nomeElmetto() { return CVR.Mezzi && CVR.Mezzi.dpiNuovi ? 'elmetto' + this.casco : 'elmetto'; }
    porta(cosa, si) {
      this.addosso = (this.addosso || []).filter((x) => x !== cosa); if (si) this.addosso.push(cosa); this.vesti();
      const nome = { occhiali: 'lente', pieno: 'lentePieno', visiera: 'lenteVisiera' }[cosa]; if (!nome) return;   // le parti trasparenti sono a sé
      const l = this.lenti = this.lenti || {};
      if (!l[nome] && si) { const i = this.M.i[B('Head')], m = l[nome] = new THREE.Mesh(this.M.parti[nome].geometry, CVR.Mezzi.lente()); m.matrixAutoUpdate = false; m.matrix.copy(this.M.inverse[i]); m.renderOrder = 4; this.ossa[i].add(m); }
      if (l[nome]) l[nome].visible = !!si;
    }
    vesti() {
      if (!this.reale) return;
      const a = this.addosso || [], nuovi = CVR.Mezzi && CVR.Mezzi.dpiNuovi, tuta = a.includes('tuta'), testa = tuta || a.includes('cappuccio') || a.includes('cappello');   // tuta con il cappuccio su, cappello: niente elmetto
      const p = [tuta ? 'corpoTuta' : 'corpo']; if (!this.nude) p.push('guanti');
      if (this.abito && !tuta) p.push(this.abito);
      const sopra = nuovi && this.abito === 'gilet' && !tuta ? 'G' : '';   // imbracatura misurata sul gilet
      if (this.haImbrac) { p.push('imbracatura' + sopra); if (!this.agganciato) p.push('cordino' + sopra); }
      if (this.elmettoStato === true && !(nuovi && testa)) p.push(this.nomeElmetto, this.sottogola ? 'sottogola' : 'lacci');
      p.push(...a); if (tuta && !a.includes('cappuccio')) p.push('cappuccio');
      this.corpo.geometry = geometria(this.M, p);
      this.elmettoMano.visible = this.elmettoStato === 'mano';
    }
    impostaSottogola(v) { this.sottogola = v; if (this.reale) this.vesti(); else super.impostaSottogola(v); }
    impostaMani(n) { this.nude = n; this.vesti(); }
    impostaAbito(a) { this.abito = a; if (this.reale) this.vesti(); else super.impostaAbito(a); }
    impostaElmetto(v) { if (!this.reale) return super.impostaElmetto(v); this.elmettoStato = v; this.vesti(); }
    aggancia(v) { super.aggancia(v); this.rotolo.visible = false; this.vesti(); }
    congela() { /* le persone vere respirano: niente posa ferma */ }
    scongela() {}
    distruggi() { super.distruggi(); this.scheletro.dispose(); }
    /* il cordino parte dall'anello dorsale; se l'ancoraggio è davanti passa sopra la spalla, senza attraversare il busto */
    dorso(v) { return v.setFromMatrixPosition(this.ossa[this.M.i[B('Spine2')]].matrixWorld).add(V(0, 0.04, -0.17).applyQuaternion(this.g.quaternion)); }
    via(da) {
      const lv = this.g.worldToLocal(this.puntoLinea(da)); if (lv.z < -0.1) return null;
      const os = (n) => V(0, 0, 0).setFromMatrixPosition(this.ossa[this.M.i[B(n)]].matrixWorld);
      const l = lv.x >= 0 ? 'L' : 'R', su = os('Neck'), asse = su.clone().sub(os('Spine2')).normalize(), avanti = V(0, 0, 1).applyQuaternion(this.g.quaternion);
      const cima = su.lerp(os(l + ' UpperArm'), 0.52).addScaledVector(asse, 0.088);
      return [cima.clone().addScaledVector(avanti, -0.08), cima.clone().addScaledVector(avanti, 0.10)];
    }

    anima(s, cammina) {
      // al posto di guida di una macchina nuova ci si siede: il sedile lo dice la macchina
      const sed = this.sedile = CVR.Mezzi && CVR.Mezzi.attive && CVR.Mezzi.siede && !this.statua ? CVR.Mezzi.siede(this, cammina) : null, ry = sed ? sed.y : 0;
      if (sed) { cammina = false; if (['fermo', 'regge', 'cammina'].includes(this.posa)) this.posa = 'guida'; if (this.ombra) this.ombra.visible = false; }
      super.anima(s, cammina); if (this.alVolante && CVR.Mezzi && CVR.Mezzi.attive) cammina = false;
      const M = this.M, mov = P.mov, mq = this.mq, posa = this.posa;
      // attrezzo nuovo in mano: le mani stanno sulle sue impugnature e lo seguono mentre lavora
      const tieni = !sed && !LIBERE[posa] && CVR.Mezzi && CVR.Mezzi.presaDi ? CVR.Mezzi.presaDi(this) : null;
      // lontano: aggiornamento un fotogramma su tre
      this.arretrato = (this.arretrato || 0) + s;
      if (!this.primo && CVR.camera) { const c = CVR.camera.object3D.matrixWorld.elements, p = this.g.position; const d2 = (c[12] - p.x) ** 2 + (c[14] - p.z) ** 2 + (c[13] - p.y) ** 2; if (d2 > 196 && (++this.salta % 3)) return; }
      s = this.arretrato; this.arretrato = 0;
      this.t0 += s;
      let nome = TUTTO[posa] || (GAMBE[posa] || (posa === 'guida' && !(CVR.Mezzi && CVR.Mezzi.attive)) ? 'fermo' : null);
      if (nome === 'parla' && this.aspetto.cartellina) nome = 'parlaF';
      if (nome === 'fermo' && Math.floor(this.t0 / 11) % 3 === 2) nome = 'fermo2';
      const clip = nome && mov.clip[nome], intero = clip && TUTTO[posa] && !(posa === 'fermo' && this.tubo) && !sed && !tieni;
      let f = 0;
      if (clip) {
        if (nome === 'cammina') { const v = this.attuale && this.attuale.vel ? this.attuale.vel : 1.05; this.tcam += s * v / 1.0; f = (this.tcam * clip.fps) % clip.n; }
        else { const giro = 2 * (clip.n - 1); f = (this.t0 * clip.fps) % giro; if (f > clip.n - 1) f = giro - f; }   // avanti e indietro: nessuno scatto
      }
      const f0 = Math.floor(f) % (clip ? clip.n : 1), f1 = clip ? (nome === 'cammina' ? (f0 + 1) % clip.n : Math.min(f0 + 1, clip.n - 1)) : 0, fr = f - Math.floor(f), no = mov.ossa.length;
      const a = this.anca.quaternion, k = this.primo ? 1 : 1 - Math.exp(-s * (cammina ? 16 : 9));
      const g = Persona.guida || (Persona.guida = {});
      // rotazioni della guida nello spazio del modello
      const parz = (t, o) => (g[o] = g[o] || Q()).copy(ID).slerp(a, t);
      parz(0.4, 'bac'); parz(0.6, 'sp0'); parz(0.8, 'sp1'); (g.sp2 = g.sp2 || Q()).copy(a);
      (g.collo = g.collo || Q()).copy(ID).slerp(a, 0.7); (g.testa = g.testa || Q()).copy(ID).slerp(a, 0.45).multiply(this.collo.quaternion);
      const arto = (o, base, x, r) => (g[o] = g[o] || Q()).copy(base).multiply(x).multiply(r);
      const tmp = Persona.tmp || (Persona.tmp = [Q(), Q(), Q(), Q()]);
      [['R', 0], ['L', 1]].forEach(([l, i]) => {
        const r = M.r0[l], sp = this.spalle[i], ga = this.gambe[i];
        const alz = Math.max(0, -sp.s.rotation.x - 1.4) * 0.28;
        arto(l + 'cl', a, tmp[0].setFromAxisAngle(V(0, 0, 1), (l === 'L' ? 1 : -1) * alz), ID);
        tmp[1].copy(a).multiply(sp.s.quaternion); (g[l + 'ub'] = g[l + 'ub'] || Q()).copy(tmp[1]).multiply(r.braccio);
        tmp[2].copy(tmp[1]).multiply(sp.gomito.quaternion); (g[l + 'fa'] = g[l + 'fa'] || Q()).copy(tmp[2]).multiply(r.avamb);
        tmp[1].copy(a).multiply(ga.s.quaternion); (g[l + 'co'] = g[l + 'co'] || Q()).copy(tmp[1]).multiply(r.coscia);
        tmp[2].copy(tmp[1]).multiply(ga.g.quaternion); (g[l + 'st'] = g[l + 'st'] || Q()).copy(tmp[2]).multiply(r.stinco);
        (g[l + 'pi'] = g[l + 'pi'] || Q()).copy(ID).slerp(tmp[2], posa === 'ginocchio' ? 0.75 : 0.35);
      });
      // in ginocchio cosce e stinchi non seguono la schiena piegata: un ginocchio tocca terra
      if (posa === 'ginocchio') [['R', -0.02, 1.62], ['L', -1.5, 0.06]].forEach(([l, c, st]) => {
        const r = M.r0[l]; g[l + 'co'].setFromAxisAngle(V(1, 0, 0), c).multiply(r.coscia); tmp[2].setFromAxisAngle(V(1, 0, 0), l === 'R' ? st : 0); g[l + 'st'].copy(tmp[2]).multiply(r.stinco);
        g[l + 'pi'].setFromAxisAngle(V(1, 0, 0), l === 'R' ? 0.95 : 0);
      });
      if ((MANI[posa] || tieni) && !this.primo) { const m = posa === 'guida' && sed && sed.mani ? { L: V(sed.mani[0], sed.mani[1], sed.mani[2]), R: V(-sed.mani[0], sed.mani[1], sed.mani[2]) } : MANI[posa] ? MANI[posa](this, this.tLavoro) : {}; if (tieni) { const o = CVR.Mezzi.mossa(this, tieni, this.tLavoro); ['L', 'R'].forEach((l) => { if (tieni[l]) m[l] = tieni[l].clone().add(o); }); } Object.keys(m).forEach((l) => braccioIK(this, l, sed ? m[l].add(V(sed.x, sed.y, sed.z)) : m[l], g)); }
      // con sinistra e destra della guida: spalle[0] è a x negativa, cioè la destra della persona
      const DEST = { Pelvis: 'bac', Spine: 'sp0', Spine1: 'sp1', Spine2: 'sp2', Neck: 'collo', Head: 'testa' };
      const ARTI = { Clavicle: 'cl', UpperArm: 'ub', Forearm: 'fa', Hand: 'fa', Thigh: 'co', Calf: 'st', Foot: 'pi', Toe0: 'pi' };
      const q = tmp[0], q2 = tmp[3];
      for (const i of M.ordine) {
        const o = M.ossa[i], n = o.nome.slice(6), lato = n[1] === ' ' ? n[0] : '', pezzo = lato ? n.slice(2) : n;
        const basso = pezzo === 'Pelvis' || pezzo === 'Thigh' || pezzo === 'Calf' || pezzo === 'Foot' || pezzo === 'Toe0';
        const dito = pezzo.startsWith('Finger');
        const padre = o.padre < 0 ? null : mq[o.padre];
        let locale = false;
        if (clip && (intero || (basso && !sed))) {
          const b0 = (f0 * no + o.mi) * 4, b1 = (f1 * no + o.mi) * 4, D = clip.q;
          q.set(D[b0], D[b0 + 1], D[b0 + 2], D[b0 + 3]).normalize(); q2.set(D[b1], D[b1 + 1], D[b1 + 2], D[b1 + 3]).normalize(); q.slerp(q2, fr);
          if (pezzo === 'Head') q.premultiply(this.collo.quaternion);
          q.multiply(o.q);
        } else if (dito) {
          const c = (tieni && tieni[lato] ? 1.15 : DITA[posa] === undefined ? 0.3 : DITA[posa]) * (pezzo.startsWith('Finger0') ? 0.35 : 1);
          q2.setFromAxisAngle(M.r0[lato].asse, c).multiply(o.q); q.copy(M.ossa[o.padre].q).invert().multiply(q2); locale = true;
        } else q.copy(g[lato ? lato + ARTI[pezzo] : DEST[pezzo]]).multiply(o.q);
        if (!locale && padre) { q2.copy(M.fut[o.padre]).invert(); q.premultiply(q2); }
        this.stato[i].slerp(q, k); this.ossa[i].quaternion.copy(this.stato[i]);
        // rotazione obiettivo nel modello (per i figli) e rotazione attuale
        if (padre) { (M.fut[i]).copy(M.fut[o.padre]).multiply(q); mq[i].copy(padre).multiply(this.stato[i]); } else { M.fut[i].copy(q); mq[i].copy(this.stato[i]); }
      }
      // bacino: altezza del movimento e piedi (o ginocchio) appoggiati
      const pel = this.ossa[M.ordine[0]];
      const y = M.hAnca + (clip && !sed ? clip.y[f0] || 0 : this.anca.position.y - 0.95) + this.suolo + ry, pl = M.ossa[M.ordine[0]].pl;
      pel.position.y += (y - pel.position.y) * k; pel.position.x += (pl.x + (sed ? sed.x : 0) - pel.position.x) * k; pel.position.z += (pl.z + (sed ? sed.z : 0) - pel.position.z) * k;
      if (posa !== 'arrampica') {
        let min = 9;
        const alt = (n) => { let i = M.i[B(n)], p = V(0, 0, 0); while (i >= 0) { const o = M.ossa[i]; if (o.padre < 0) { p.applyQuaternion(this.stato[i]).add(pel.position); break; } p.applyQuaternion(this.stato[i]).add(o.pl); i = o.padre; } return p.y; };
        ['L', 'R'].forEach((l) => { min = Math.min(min, alt(l + ' Foot') - M.hPiede, alt(l + ' Toe0') - M.hPunta, alt(l + ' Calf') - 0.075); });
        min -= ry; if (this.primo) { this.suolo -= min; pel.position.y -= min; } else this.suolo -= min * Math.min(1, s * 12);
      } else this.suolo *= 0.9;
      // mani di guida
      this.g.updateMatrixWorld(true);
      ['R', 'L'].forEach((l, i) => {
        const m = this.spalle[i].mano; m.position.setFromMatrixPosition(this.ossa[M.i[B(l + ' Finger1')]].matrixWorld); this.g.worldToLocal(m.position);
        const o = M.ossa[M.i[B(l + ' Hand')]]; q.copy(mq[M.i[B(l + ' Hand')]]).multiply(q2.copy(M.r0[l].avamb).multiply(o.q).invert()); m.quaternion.copy(q);
        if (i === 1 && this.secchio.visible) m.quaternion.setFromAxisAngle(V(1, 0, 0), posa === 'rovescia' || posa === 'sporto' ? 1.9 : 0);
      });
      this.primo = false;
    }
  }
  /* mani che arrivano davvero dove devono: punti nello spazio della persona (x a sinistra, y in alto, z avanti) */
  const MANI = {
    sottogola: (o, t) => ({ L: V(0.05, o.M.hMento - 0.10, 0.12), R: V(-0.055, o.M.hMento - 0.11, 0.12) }),
    porta: () => ({ L: V(0.21, 1.47, 0.42) }),
    regge: (o) => { const p = o.prese || [[0.2, 1.05, 0.42], [-0.2, 1.05, 0.42]]; return { L: V(...p[0]), R: V(...p[1]) }; },
    guida: (o, t) => { const p = o.prese || (CVR.Mezzi && CVR.Mezzi.attive ? [[0.15, 0.67, 0.46], [-0.15, 0.67, 0.46]] : [[0.2, 1.05, 0.42], [-0.2, 1.05, 0.42]]), d = Math.sin(t * 1.1) * 0.02; return { L: V(p[0][0], p[0][1] + d, p[0][2]), R: V(p[1][0], p[1][1] - d, p[1][2]) }; },
    alzate: (o, t) => ({ L: V(0.3, 1.96 + Math.sin(t * 2) * 0.03, 0.22), R: V(-0.3, 1.96 - Math.sin(t * 2) * 0.03, 0.22) }),
    ginocchio: (o, t) => ({ L: V(0.16, 0.34 + Math.max(0, Math.sin(t * 3)) * 0.13, 0.60 + Math.sin(t * 3) * 0.05), R: V(-0.14, 0.31, 0.58) }),
    rastrella: (o, t) => { const d = Math.sin(t * 1.7) * 0.12; return { L: V(0.06, 0.95, 0.44 + d), R: V(-0.09, 1.21, 0.10 + d) }; },
    segnala: (o, t) => ({ R: V(-0.32 + Math.sin(t * 2.6) * 0.16, 1.95, 0.25) }),
    rovescia: () => ({ L: V(0.07, 1.14, 0.40), R: V(-0.09, 1.02, 0.44) }),
    sporto: () => ({ L: V(0.12, 0.98, 0.86), R: V(-0.06, 0.93, 0.84) }),
    arrampica: (o, t) => ({ L: V(0.22, 1.72 + Math.sin(t * 2.4) * 0.09, 0.30), R: V(-0.22, 1.60 - Math.sin(t * 2.4) * 0.09, 0.30) }),
    appoggia: () => ({ L: V(0.10, 0.52, 0.36), R: V(-0.08, 0.55, 0.36) }),
    preme: (o) => ({ R: o.tasto ? o.g.worldToLocal(o.tasto.clone()) : V(-0.28, 1.15, 0.5) }),   // la mano destra sul pulsante di arresto
    curvo: () => ({ L: V(0.17, 0.40, 0.44), R: V(-0.17, 0.40, 0.44) }),
    aggancia: (o) => {
      const p = o.g.worldToLocal((o.ancoraFissa || CVR.S.ancora).clone()); const sp = V(0.18, 1.45, 0), d = p.clone().sub(sp);
      return { L: d.length() < 1.6 && p.z > -0.2 ? p : V(0.2, 1.78, 0.36) };
    }
  };
  function braccioIK(o, l, T, g) {
    const M = o.M, S = V(0, 0, 0).setFromMatrixPosition(o.ossa[M.i[B(l + ' UpperArm')]].matrixWorld); o.g.worldToLocal(S);
    const oss = (n) => M.ossa[M.i[B(l + n)]].p, a = oss(' UpperArm').distanceTo(oss(' Forearm')), b = oss(' Forearm').distanceTo(oss(' Hand')) + 0.05;
    const v = T.clone().sub(S), d = Math.min(Math.max(v.length(), 0.12), (a + b) * 0.995); v.normalize();
    const ca = (a * a + d * d - b * b) / (2 * a * d), x = a * ca, h = a * Math.sqrt(Math.max(0, 1 - ca * ca));
    const polo = V(l === 'L' ? 0.55 : -0.55, -1, -0.25); polo.addScaledVector(v, -polo.dot(v)).normalize();
    const E = S.clone().addScaledVector(v, x).addScaledVector(polo, h), F = S.clone().addScaledVector(v, d);
    g[l + 'ub'].setFromUnitVectors(GIU, E.clone().sub(S).normalize()).multiply(M.r0[l].braccio);
    g[l + 'fa'].setFromUnitVectors(GIU, F.sub(E).normalize()).multiply(M.r0[l].avamb);
  }

  const semplice = CVR.nuovoOperaio;
  CVR.nuovoOperaio = function (o) {
    if (o.abito === undefined && CVR.Cantiere.abito) o.abito = CVR.Cantiere.abito;
    if (!P.pronte) return semplice(o);
    Object.values(P.modelli).forEach((M) => { if (!M.fut) M.fut = M.ossa.map(() => Q()); });
    const op = new Persona(o); CVR.operai.add(op); op.aggiorna(0.01); op.primo = true; op.aggiorna(0.01); return op;
  };
  /* una persona ferma (per esempio chi guida una macchina parcheggiata): una mesh sola, senza scheletro */
  CVR.statua = function (o) {
    const op = CVR.nuovoOperaio(Object.assign({ abito: 'gilet' }, o, { pos: V(0, 0, 0), direzione: 0 })), g = new THREE.Group(); op.prese = o.prese || null; op.statua = true;
    for (let i = 0; i < 3; i++) { op.primo = i < 2; op.aggiorna(1000); }
    if (op.reale) {
      op.g.updateMatrixWorld(true); op.scheletro.update(); const a = op.corpo.geometry, n = a.attributes.position.count, pos = new Float32Array(n * 3), v = V(0, 0, 0), b = new THREE.BufferGeometry();
      for (let i = 0; i < n; i++) { v.fromBufferAttribute(a.attributes.position, i); op.corpo.applyBoneTransform(i, v); v.applyMatrix4(op.corpo.matrixWorld); pos.set([v.x, v.y, v.z], i * 3); }
      b.setAttribute('position', new THREE.BufferAttribute(pos, 3)); b.setAttribute('uv', a.attributes.uv); b.setIndex(a.index); b.computeVertexNormals();
      const m = new THREE.Mesh(b, op.M.mat); m.castShadow = true; m.receiveShadow = true; m.userData.intero = true; g.add(m);
    } else { op.congela(); if (op.statico) { const m = op.statico; op.g.remove(m); m.castShadow = true; m.userData.intero = true; g.add(m); } }
    CVR.togliOperaio(op); return g;
  };
  void TESTA; void INV_MANO;
})();
