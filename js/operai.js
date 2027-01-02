/* Cantiere VR · Ogni gesto conta
   Operai animati: camminata, aggancio del cordino, sottogola, lavoro in ginocchio.
   Ogni parte del corpo è una sola mesh (pochi draw call); i personaggi sono inventati. */
(function () {
  'use strict';
  const CVR = window.CVR;
  const THREE = window.THREE;

  /* aspetto dei personaggi (tutti inventati) */
  const ASPETTI = {
    franco: { nome: 'Franco', casco: '#f2c200', gilet: '#f07a1e', maglia: '#2e4a7a', pant: '#4a4f57', pelle: '#d7a07a', guanti: '#8a8f94', capelli: '#8d8a86', largo: 1.06 },
    luca: { nome: 'Luca', casco: '#f07a1e', gilet: '#d4e157', maglia: '#5f6870', pant: '#2f3f5c', pelle: '#e3b28e', guanti: '#e0b43a', capelli: '#3a2a1e', largo: 0.95 },
    mihai: { nome: 'Mihai', casco: '#f2c200', gilet: '#d4e157', maglia: '#2f5a3e', pant: '#5a5446', pelle: '#dcab84', guanti: '#8a8f94', capelli: '#5a4632', largo: 1.0 },
    sandro: { nome: 'Sandro', casco: '#f07a1e', gilet: '#f07a1e', maglia: '#6b4f3a', pant: '#43464b', pelle: '#c98e66', guanti: '#e0b43a', capelli: '#2a2420', largo: 1.02 },
    ardit: { nome: 'Ardit', casco: '#f2c200', gilet: '#f07a1e', maglia: '#26292e', pant: '#47505c', pelle: '#b77d56', guanti: '#8a8f94', capelli: '#1f1a16', largo: 0.98 },
    giorgio: { nome: 'Giorgio', casco: '#f2c200', gilet: '#d4e157', maglia: '#7a2e2e', pant: '#55504a', pelle: '#e0b090', guanti: '#e0b43a', capelli: '#6d6a66', largo: 1.04 },
    rosa: { nome: 'Rosa', casco: '#f4f4f2', gilet: '#d4e157', maglia: '#1f3864', pant: '#2f3a52', pelle: '#e6b896', guanti: '#d9d4cc', capelli: '#5b3a24', largo: 0.94, coda: true, cartellina: true },
    paolo: { nome: 'Paolo', casco: '#f07a1e', gilet: '#d4e157', maglia: '#4a5a6a', pant: '#3c4048', pelle: '#d9a67e', guanti: '#8a8f94', capelli: '#a8a6a2', largo: 1.08 },
    ionut: { nome: 'Ionuț', casco: '#f2c200', gilet: '#f07a1e', maglia: '#2b3f5c', pant: '#504a40', pelle: '#e1b08a', guanti: '#e0b43a', capelli: '#2c2016', largo: 0.96 }
  };
  const GENERICI = ['mihai', 'sandro', 'luca', 'ardit'];
  CVR.ASPETTI = ASPETTI;

  const matVC = new THREE.MeshLambertMaterial({ vertexColors: true });
  /* la macchia d'ombra ai piedi: scura al centro, sfumata al bordo */
  const sfuma = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); [[0, 1], [0.35, 0.82], [0.7, 0.3], [1, 0]].forEach(([a, b]) => g.addColorStop(a, 'rgba(0,0,0,' + b + ')')); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const matOmbra = new THREE.MeshBasicMaterial({ map: sfuma, color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false });
  const matCordino = new THREE.MeshLambertMaterial({ color: 0xf2c200, emissive: 0x3a2c00 });
  const geoOmbra = new THREE.PlaneGeometry(1.05, 1.05);

  const colBase = (g, hex) => col(g, hex);
  /* ---------- cordino vero: nastro che pende, assorbitore, gancio da ponteggio, dispositivo retrattile o guidato ----------
     Il nastro ha la lunghezza reale e pende quando è lento. Da lontano si allarga quel tanto che basta per restare leggibile
     (il corsista deve vedere se è agganciato anche da 15 metri), da vicino ha la misura vera.
     Tratti e particolari crescono con la definizione scelta. */
  const TIPI_CORDINO = {
    doppio: { lung: 1.75, largo: 0.028, assorbitore: true },     // cordino doppio con assorbitore (EN 355), ganci da ponteggio
    retrattile: { lung: 0, largo: 0.018, blocco: true },          // dispositivo retrattile: nastro sempre teso
    guidato: { lung: 0.95, largo: 0.024, assorbitore: true, cursore: true },   // dispositivo che scorre sulla linea
    trattenuta: { lung: 0.95, largo: 0.026 }   // cordino corto di trattenuta per il cestello: non lascia uscire dal parapetto
  };
  const matNastro = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const matFerro = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x555555 });
  const geoCord = {};
  function geometrieCordino() {
    if (geoCord.gancio) return geoCord;
    const col = (g, hex) => colBase(g, '#' + new THREE.Color(hex).convertLinearToSRGB().getHexString());   // colore pieno, non scurito
    const lisci = CVR.definizione() === 'alta' ? 2 : 1, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const giro = (pts, r, hex, chiusa) => col(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, !!chiusa), 12 * lisci, r, 5 + lisci, !!chiusa), hex);
    const unisci = (p) => THREE.BufferGeometryUtils.mergeGeometries(p, false);
    // gancio: origine nel punto che abbraccia il tubo, corpo verso -y (dove arriva il nastro)
    geoCord.gancio = unisci([giro([V3(-0.040, -0.075, 0), V3(-0.040, -0.03, 0), V3(-0.022, 0.012, 0), V3(0.010, 0.020, 0), V3(0.036, -0.005, 0), V3(0.042, -0.055, 0), V3(0.034, -0.10, 0), V3(0.010, -0.145, 0)], 0.0075, '#aeb3b8'),
      giro([V3(-0.040, -0.072, 0), V3(-0.026, -0.11, 0), V3(-0.002, -0.145, 0)], 0.0055, '#e2592b'), col(T(new THREE.BoxGeometry(0.032, 0.045, 0.018), 0.004, -0.165, 0), '#8f959b')]);
    geoCord.moschettone = unisci([giro([V3(-0.02, -0.02, 0), V3(-0.018, 0.03, 0), V3(0.012, 0.045, 0), V3(0.026, 0.02, 0), V3(0.022, -0.035, 0), V3(0, -0.05, 0)], 0.005, '#c3c8cd', true)]);
    geoCord.assorbitore = unisci([col(new THREE.BoxGeometry(0.05, 0.17, 0.034), '#ecb000'), col(new THREE.BoxGeometry(0.051, 0.07, 0.035), '#f2f2f0'), col(T(new THREE.BoxGeometry(0.052, 0.012, 0.036), 0, 0.08, 0), '#1e2024'), col(T(new THREE.BoxGeometry(0.052, 0.012, 0.036), 0, -0.08, 0), '#1e2024')]);
    geoCord.blocco = unisci([col(T(new THREE.CylinderGeometry(0.085, 0.085, 0.07, 14 * lisci), 0, -0.13, 0, Math.PI / 2), '#e8711a'), col(T(new THREE.CylinderGeometry(0.05, 0.05, 0.076, 12 * lisci), 0, -0.13, 0, Math.PI / 2), '#2a2d32'), col(T(new THREE.BoxGeometry(0.05, 0.05, 0.05), 0, -0.225, 0), '#2a2d32'), giro([V3(-0.02, -0.05, 0), V3(-0.022, 0.0, 0), V3(0, 0.02, 0), V3(0.022, 0.0, 0), V3(0.02, -0.05, 0)], 0.006, '#c3c8cd')]);
    geoCord.cursore = unisci([col(new THREE.BoxGeometry(0.04, 0.11, 0.05), '#c3c8cd'), col(T(new THREE.BoxGeometry(0.018, 0.09, 0.03), 0.026, -0.01, 0), '#e2592b')]);
    return geoCord;
  }
  class Cordino {
    constructor(tipo) {
      const g = geometrieCordino(), C = this.C = TIPI_CORDINO[tipo] || TIPI_CORDINO.doppio; this.tipo = tipo;
      this.n = { minima: 5, bassa: 8, media: 14, alta: 26 }[CVR.definizione()];
      const nv = (this.n + 1) * 2, geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(THREE.DynamicDrawUsage));
      geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3).fill(0).map((v, i) => (i % 3 === 1 ? 1 : 0)), 3));
      const c = new Float32Array(nv * 3), a = new THREE.Color('#ffd21a'), b = new THREE.Color('#17181b');
      for (let i = 0; i < nv; i++) { const k = (Math.floor(i / 2) % 2 && this.n > 8) ? b : a; c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; }
      geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
      const ix = []; for (let i = 0; i < this.n; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); geo.setIndex(ix);
      this.nastro = new THREE.Mesh(geo, matNastro); this.nastro.frustumCulled = false;
      this.g = new THREE.Group(); this.g.add(this.nastro); this.g.visible = false; this.g.userData.passa = true;
      this.testa = new THREE.Mesh(C.blocco ? g.blocco : C.cursore ? g.cursore : g.gancio, matFerro); this.g.add(this.testa);
      if (C.assorbitore) { this.ass = new THREE.Mesh(g.assorbitore, matNastro); this.g.add(this.ass); }
      this.v = Array.from({ length: 8 }, () => new THREE.Vector3()); this.pos = Array.from({ length: this.n + 1 }, () => new THREE.Vector3());
      CVR.scena.object3D.add(this.g);
    }
    /* da = anello dorsale; passa = punti facoltativi sopra la spalla; a = ancoraggio */
    disegna(da, passa, a) {
      const [cam, t, lato, d, inizio, p, q, o] = this.v, C = this.C, P = this.pos, n = this.n;
      const via = [da].concat(passa || []); inizio.copy(via[via.length - 1]);
      const dist = inizio.distanceTo(a); d.copy(a).sub(inizio).normalize();
      // attacco del nastro: sotto il gancio, il blocco o il cursore
      const testaL = C.blocco ? 0.25 : C.cursore ? 0.05 : 0.19, lento = C.lung ? Math.max(0, C.lung - dist - (via.length > 1 ? 0.25 : 0)) : 0;
      o.copy(d).negate(); o.y -= 1.2 * Math.min(1, lento * 1.6); o.normalize();
      p.copy(a).addScaledVector(o, Math.min(testaL, dist * 0.45));
      const freccia = Math.min(1.0, Math.sqrt(Math.max(0, lento) * Math.max(dist, 0.3)) * 0.55);
      const k0 = via.length > 1 ? Math.max(2, Math.round(n * 0.25)) : 0;
      for (let i = 0; i <= n; i++) {
        if (i < k0) { const u = i / k0 * (via.length - 1), j = Math.min(via.length - 2, Math.floor(u)); P[i].copy(via[j]).lerp(via[j + 1], u - j); }
        else { const u = (i - k0) / (n - k0); P[i].copy(inizio).lerp(p, u); P[i].y -= freccia * 4 * u * (1 - u); if (this.suolo !== undefined && P[i].y < this.suolo) P[i].y = this.suolo; }
      }
      CVR.camera.object3D.getWorldPosition(cam);
      const at = this.nastro.geometry.attributes.position, m = q.copy(inizio).distanceTo(cam), w = Math.min(0.06, Math.max(C.largo, m * 0.0032)) / 2;
      for (let i = 0; i <= n; i++) {
        t.copy(P[Math.min(n, i + 1)]).sub(P[Math.max(0, i - 1)]); lato.copy(P[i]).sub(cam).cross(t).normalize().multiplyScalar(w);
        at.setXYZ(i * 2, P[i].x + lato.x, P[i].y + lato.y, P[i].z + lato.z); at.setXYZ(i * 2 + 1, P[i].x - lato.x, P[i].y - lato.y, P[i].z - lato.z);
      }
      at.needsUpdate = true;
      const su = lato.set(0, 1, 0), s = Math.max(1, Math.min(1.6, m * 0.1));
      this.testa.position.copy(a); this.testa.quaternion.setFromUnitVectors(su, t.copy(o).negate()); this.testa.scale.setScalar(s);
      if (this.ass) { const j = Math.min(n - 1, k0 + Math.max(1, Math.round((n - k0) * 0.16))); this.ass.position.copy(P[j]); this.ass.quaternion.setFromUnitVectors(su, t.copy(P[j + 1]).sub(P[j - 1]).normalize()); this.ass.visible = dist > 0.35; }
      this.g.visible = true;
    }
    set visible(v) { this.g.visible = v; } get visible() { return this.g.visible; }
    togli() { CVR.scena.object3D.remove(this.g); this.nastro.geometry.dispose(); }
  }
  CVR.Cordino = Cordino;

  /* ---------- geometrie con colore per vertice, unite per parte del corpo ---------- */
  function col(geo, hex) {
    geo = geo.index ? geo.toNonIndexed() : geo;
    const c = new THREE.Color(hex); c.convertSRGBToLinear();
    const n = geo.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    return geo;
  }
  function T(geo, x, y, z, rx, ry, rz, sx, sy, sz) {
    geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x || 0, y || 0, z || 0),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(sx || 1, sy || 1, sz || 1)));
    return geo;
  }
  const capsula = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);
  function mesh(parti, genitore) {
    const m = new THREE.Mesh(THREE.BufferGeometryUtils.mergeGeometries(parti, false), matVC);
    genitore.add(m); return m;
  }
  const cache = {};   // geometrie già pronte per ogni aspetto e parte
  function parti(chiave, a, imbr, fn) {
    const k = chiave + '|' + a.nome + '|' + (imbr === true ? 1 : imbr || 0);
    if (!cache[k]) cache[k] = THREE.BufferGeometryUtils.mergeGeometries(fn(), false);
    return cache[k];
  }
  function m(geo, genitore) { const o = new THREE.Mesh(geo, matVC); genitore.add(o); return o; }
  function perno(x, y, z, genitore) { const g = new THREE.Group(); g.position.set(x, y, z); genitore.add(g); return g; }

  class Operaio {
    constructor(o) {
      const chiave = typeof o.aspetto === 'string' ? o.aspetto : GENERICI[(o.aspetto || 0) % GENERICI.length];
      const a = this.aspetto = ASPETTI[chiave] || ASPETTI.mihai;
      this.nome = a.nome;
      const imbr = !!o.imbracatura;
      const L = a.largo;
      // colori del vestiario: il completo ad alta visibilità copre braccia e gambe, senza alta visibilità anche le spalle sono scure
      const veste = (v) => (v === 'completo' ? (a.conCompleto = a.conCompleto || Object.assign({}, a, { nome: a.nome + '+C', maglia: '#ff9c50', pant: '#ff9c50', gilet: '#ff9c50' })) : v ? a : (a.senzaGilet = a.senzaGilet || Object.assign({}, a, { nome: a.nome + '+N', gilet: a.maglia })));
      this.g = new THREE.Group();
      this.anca = perno(0, 0.95, 0, this.g);
      // busto: maglia, gilet alta visibilità con bande riflettenti, bacino, collo (+ imbracatura)
      this.abito = o.abito === undefined ? 'gilet' : o.abito;
      this.geoBusto = (vis, a = veste(this.abito)) => parti('busto', a, (imbr ? 'i' : '') + (vis ? 'v' : 'n'), () => {
        const p = [
          col(T(capsula(0.165, 0.32), 0, 0.33, 0, 0, 0, 0, L, 1, 0.66), a.maglia),
          col(T(capsula(0.172, 0.26), 0, 0.36, 0, 0, 0, 0, L, 1, 0.70), a.gilet),
          col(T(new THREE.CylinderGeometry(0.176, 0.176, 0.045, 14, 1, true), 0, 0.27, 0, 0, 0, 0, L, 1, 0.71), '#dfe3e6'),
          col(T(new THREE.CylinderGeometry(0.176, 0.176, 0.045, 14, 1, true), 0, 0.44, 0, 0, 0, 0, L, 1, 0.71), '#dfe3e6'),
          col(T(capsula(0.15, 0.1), 0, 0.02, 0, 0, 0, Math.PI / 2, 0.95, L, 0.78), a.pant),
          col(T(new THREE.CylinderGeometry(0.05, 0.055, 0.1, 10), 0, 0.68, 0), a.pelle)
        ];
        if (imbr) {
          [-0.075, 0.075].forEach((x) => {
            p.push(col(T(new THREE.BoxGeometry(0.04, 0.52, 0.012), x * L, 0.38, 0.128, 0.04), '#1b1d21'));
            p.push(col(T(new THREE.BoxGeometry(0.04, 0.55, 0.012), x * L, 0.38, -0.128, 0, 0, x > 0 ? 0.32 : -0.32), '#1b1d21'));
          });
          p.push(col(T(new THREE.BoxGeometry(0.2 * L, 0.035, 0.012), 0, 0.43, 0.132), '#1b1d21'));
          p.push(col(T(new THREE.CylinderGeometry(0.18, 0.18, 0.055, 14, 1, true), 0, 0.06, 0, 0, 0, 0, L, 1, 0.74), '#1b1d21'));
          p.push(col(T(new THREE.TorusGeometry(0.03, 0.007, 6, 10), 0, 0.5, -0.135), '#f2c200'));
          p.push(col(T(new THREE.BoxGeometry(0.08, 0.13, 0.05), 0, 0.36, -0.15), '#26292e'));
        }
        return vis ? p : p.filter((g, i) => i < 1 || i > 3);
      });
      this.busto = m(this.geoBusto(!!this.abito), this.anca);
      this.imbrac = { visible: imbr };
      // testa ed elmetto (una mesh), sottogola chiuso o lacci liberi
      this.collo = perno(0, 0.66, 0, this.anca);
      m(parti('testa', a, false, () => {
        const p = [
          col(T(new THREE.SphereGeometry(0.1, 14, 12), 0, 0.105, 0, 0, 0, 0, 1, 1.12, 1.02), a.pelle),
          col(T(new THREE.SphereGeometry(0.024, 6, 5), 0.098, 0.1, 0), a.pelle),
          col(T(new THREE.SphereGeometry(0.024, 6, 5), -0.098, 0.1, 0), a.pelle),
          col(T(new THREE.ConeGeometry(0.018, 0.05, 6), 0, 0.09, 0.105, Math.PI / 2), a.pelle),
          col(T(new THREE.SphereGeometry(0.012, 6, 5), 0.035, 0.125, 0.09), '#2a2420'),
          col(T(new THREE.SphereGeometry(0.012, 6, 5), -0.035, 0.125, 0.09), '#2a2420'),
          col(T(new THREE.SphereGeometry(0.102, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.7), 0, 0.12, -0.012, 0, 0, 0, 1.02, 1.05, 1.04), a.capelli)
        ];
        if (a.coda) p.push(col(T(new THREE.CylinderGeometry(0.03, 0.018, 0.16, 8), 0, 0.06, -0.12, 0.5), a.capelli));
        return p;
      }), this.collo);
      // elmetto a parte: si può togliere o tenere in mano
      const geoElmetto = parti('elmetto', a, false, () => [
        col(T(new THREE.SphereGeometry(0.128, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0.15, 0.004, 0, 0, 0, 1, 0.9, 1.1), a.casco),
        col(T(new THREE.CylinderGeometry(0.15, 0.15, 0.012, 16, 1, false, -Math.PI / 2, Math.PI), 0, 0.15, 0.03, 0, 0, 0, 1, 1, 1.05), a.casco),
        col(T(new THREE.CylinderGeometry(0.131, 0.133, 0.018, 18, 1, true), 0, 0.153, 0.004, 0, 0, 0, 1, 1, 1.1), a.casco),
        col(T(new THREE.BoxGeometry(0.03, 0.03, 0.2), 0, 0.262, 0.004), a.casco)]);
      this.elmetto = m(geoElmetto, this.collo);
      this.elmettoMano = m(geoElmetto, this.spalleTmp = new THREE.Group());
      this.sottogolaChiuso = m(parti('sottogola', a, false, () => [col(T(new THREE.TorusGeometry(0.09, 0.011, 6, 16, Math.PI), 0, 0.14, 0.0, 0, Math.PI / 2, Math.PI), '#1d1f22')]), this.collo);
      this.lacci = m(parti('lacci', a, false, () => [
        col(T(new THREE.BoxGeometry(0.02, 0.17, 0.02), 0.112, 0.06, 0.02, 0, 0, 0.3), '#111111'),
        col(T(new THREE.BoxGeometry(0.02, 0.17, 0.02), -0.112, 0.06, 0.02, 0, 0, -0.3), '#111111')]), this.collo);
      // braccia: spalla, gomito, mano (con guanto oppure a mani nude)
      this.nudeMani = !!o.maniNude; this.geoAvambraccio = (nude, a = veste(this.abito)) => parti('avambraccio', a, nude ? 'nude' : false, () => [col(T(capsula(0.045, 0.18), 0, -0.13, 0), a.maglia), col(T(new THREE.SphereGeometry(0.05, 10, 8), 0, -0.29, 0.01, 0, 0, 0, 1, 1.15, 0.85), nude ? a.pelle : a.guanti)]);
      this.arti = []; const arto = (fn, genitore) => { this.arti.push({ m: m(fn(veste(this.abito)), genitore), fn: () => fn(veste(this.abito)) }); };
      const banda = (a, r, y) => (/\+C$/.test(a.nome) ? [col(T(new THREE.CylinderGeometry(r, r, 0.04, 10, 1, true), 0, y, 0), '#dfe3e6')] : []);
      this.spalle = [-1, 1].map((lato) => {
        const s = perno(lato * 0.205 * L, 0.55, 0, this.anca);
        arto((a) => parti('braccio', a, false, () => [col(T(capsula(0.05, 0.2), 0, -0.14, 0), a.maglia), col(T(new THREE.SphereGeometry(0.058, 10, 8), 0, 0, 0), a.gilet), ...banda(a, 0.053, -0.17)]), s);
        const gomito = perno(0, -0.29, 0, s);
        (this.avambracci = this.avambracci || []).push(m(this.geoAvambraccio(!!o.maniNude), gomito));
        const mano = perno(0, -0.29, 0, gomito);
        return { s, gomito, mano };
      });
      // gambe: anca, ginocchio, scarpone antinfortunistico
      this.gambe = [-1, 1].map((lato) => {
        const s = perno(lato * 0.1 * L, 0, 0, this.anca);
        arto((a) => parti('coscia', a, imbr, () => {
          const p = [col(T(capsula(0.072, 0.3), 0, -0.22, 0), a.pant)];
          if (imbr) p.push(col(T(new THREE.TorusGeometry(0.082, 0.014, 6, 14), 0, -0.08, 0, Math.PI / 2 - 0.25), '#1b1d21'));
          return p;
        }), s);
        const g = perno(0, -0.44, 0, s);
        arto((a) => parti('stinco', a, false, () => [
          col(T(capsula(0.062, 0.3), 0, -0.22, 0), a.pant),
          col(T(new THREE.BoxGeometry(0.12, 0.1, 0.24), 0, -0.46, 0.045), '#6b4a2c'),
          col(T(new THREE.SphereGeometry(0.062, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0, -0.48, 0.15, Math.PI / 2, 0, 0, 1, 0.8, 0.9), '#5a3d23'),
          col(T(new THREE.BoxGeometry(0.125, 0.025, 0.25), 0, -0.505, 0.05), '#1d1f22'), ...banda(a, 0.065, -0.14), ...banda(a, 0.065, -0.24)]), g);
        return { s, g };
      });
      // cordino: arrotolato sulla spalla oppure teso verso la linea vita (con moschettone)
      this.rotolo = new THREE.Mesh(T(new THREE.TorusGeometry(0.1, 0.024, 6, 14), 0, 0, 0, 0, Math.PI / 2, 0), matCordino);
      this.rotolo.position.set(-0.2 * L, 0.62, 0.02); this.anca.add(this.rotolo);
      this.rotolo.visible = imbr;
      this.cordino = imbr ? new Cordino(o.cordino || 'doppio') : { visible: false, togli() {}, disegna() {} };
      // cartellina in mano (capocantiere)
      if (a.cartellina) {
        const c = m(parti('cartellina', a, false, () => [col(T(new THREE.BoxGeometry(0.23, 0.31, 0.012), 0, 0, 0), '#6d4c2f'), col(T(new THREE.BoxGeometry(0.2, 0.26, 0.004), 0, -0.01, 0.008), '#fafafa')]), this.spalle[0].mano);
        c.position.set(0.04, -0.06, 0.08); c.rotation.set(-0.9, 0.2, 0);
        this.cartella = c;
      }
      this.ombra = new THREE.Mesh(geoOmbra, matOmbra); this.ombra.rotation.x = -Math.PI / 2; this.ombra.position.y = 0.025; this.g.add(this.ombra);
      this.secchio = m(parti('secchio', a, false, () => [col(new THREE.CylinderGeometry(0.13, 0.11, 0.26, 12), '#3a3d42'), col(T(new THREE.TorusGeometry(0.11, 0.008, 4, 12, Math.PI), 0, 0.13, 0), '#9aa0a6')]), this.spalle[1].mano);
      this.secchio.position.y = -0.13; this.secchio.visible = !!o.secchio;
      // elmetto in mano (sinistra) e tubo del ponteggio sulla spalla
      this.spalle[0].mano.add(this.elmettoMano); this.elmettoMano.position.set(0, -0.12, 0.06); this.elmettoMano.rotation.set(Math.PI, 0, 0.3);
      this.impostaElmetto(o.elmetto === undefined ? true : o.elmetto);
      if (o.tubo) {
        this.tubo = new THREE.Mesh(T(new THREE.CylinderGeometry(0.0245, 0.0245, 2.0, 8), 0, 0, 0, 0, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xb9bec3 }));
        this.tubo.position.set(0.2 * L, 0.6, 0.04); this.anca.add(this.tubo);
      }
      if (o.rastrello) {   // rastrello da asfalto: manico inclinato, testa a terra davanti
        this.rastrello = m(parti('rastrello', a, false, () => [T(col(new THREE.CylinderGeometry(0.016, 0.016, 1.95, 7), '#c9a26a'), -0.02, 0.68, 0.80, -0.93, 0, 0.07), col(T(new THREE.BoxGeometry(0.62, 0.09, 0.03), 0.06, 0.08, 1.55), '#9aa0a6')]), this.g);
      }
      this.alVolante = !!o.alVolante;
      this.ancoraFissa = o.ancoraFissa || null;   // punto di aggancio diverso dalla linea vita (per esempio un corrente)

      this.g.position.copy(o.pos || new THREE.Vector3());
      this.g.rotation.y = o.direzione || 0;
      CVR.scena.object3D.add(this.g);
      this.passi = []; this.fase = Math.random() * 6; this.posa = o.posa || 'fermo'; this.tPosa = 0;
      this.agganciato = false;
      this.impostaSottogola(o.sottogola !== false);
      this.tLavoro = Math.random() * 10;
    }
    impostaSottogola(chiuso) {
      this.sottogola = chiuso;
      const inTesta = this.elmetto ? this.elmetto.visible : true;
      this.sottogolaChiuso.visible = chiuso && inTesta; this.lacci.visible = !chiuso && inTesta;
    }
    /* alta visibilità: null = manca */
    impostaAbito(v) { if (this.statico) this.scongela(); this.abito = v; this.busto.geometry = this.geoBusto(!!v); this.arti.forEach((x) => { x.m.geometry = x.fn(); }); this.avambracci.forEach((x) => { x.geometry = this.geoAvambraccio(this.nudeMani); }); }
    impostaMani(nude) { if (this.statico) this.scongela(); this.nudeMani = nude; this.avambracci.forEach((m) => { m.geometry = this.geoAvambraccio(nude); }); }
    /* elmetto: true in testa, false assente, 'mano' tenuto in mano */
    impostaElmetto(v) {
      this.elmettoStato = v;
      this.elmetto.visible = v === true; this.elmettoMano.visible = v === 'mano';
      if (this.sottogola !== undefined) this.impostaSottogola(this.sottogola);
    }
    /* posa ferma cotta in una sola mesh: molti meno draw call per gli operai che non si muovono */
    congela() {
      if (this.statico) return;
      this.g.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(this.g.matrixWorld).invert(), geos = [];
      this.nascosti = [];
      this.g.traverse((o) => {
        if (!o.isMesh || o === this.ombra || !o.visible) return;
        let vis = true; for (let p = o.parent; p && p !== this.g; p = p.parent) if (!p.visible) vis = false;
        if (!vis) return;
        const g = o.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
        if (o.material !== matVC) { const c = o.material.color; const n = g.attributes.position.count, arr = new Float32Array(n * 3); for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); }
        const gg = g.index ? g.toNonIndexed() : g;
        if (!gg.attributes.uv) gg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(gg.attributes.position.count * 2), 2));
        ['position', 'normal', 'color', 'uv'].forEach((k) => { if (!gg.attributes[k]) gg.setAttribute(k, new THREE.BufferAttribute(new Float32Array(gg.attributes.position.count * (k === 'uv' ? 2 : 3)), k === 'uv' ? 2 : 3)); });
        Object.keys(gg.attributes).forEach((k) => { if (!['position', 'normal', 'color', 'uv'].includes(k)) gg.deleteAttribute(k); });
        geos.push(gg);
        o.visible = false; this.nascosti.push(o);
      });
      if (!geos.length) return;
      this.statico = new THREE.Mesh(THREE.BufferGeometryUtils.mergeGeometries(geos, false), matVC);
      this.g.add(this.statico);
    }
    scongela() {
      if (!this.statico) return;
      this.g.remove(this.statico); this.statico.geometry.dispose(); this.statico = null;
      (this.nascosti || []).forEach((o) => { o.visible = true; }); this.nascosti = [];
      this.impostaElmetto(this.elmettoStato);
      this.impostaSottogola(this.sottogola);
    }
    aggancia(v) {
      this.agganciato = v; this.cordino.visible = v; this.rotolo.visible = !v && this.imbrac.visible;
    }
    mostra(v) { this.g.visible = v; if (!v) this.cordino.visible = false; }
    distruggi() { CVR.scena.object3D.remove(this.g); this.cordino.togli(); }
    sequenza(passi) { this.passi = passi.slice(); this.attuale = null; }
    /* fa questi passi e poi riprende da dov'era: il gesto già fatto non si ripete */
    interrompi(passi) {
      const p = this.attuale; let r = null;
      if (p) { r = Object.assign({}, p, { inizio: null, giro: false }); if (p.tipo === 'posa' && p.fatto) { r.dur = Math.max(0.2, p.dur - p.t); r.meta = null; } }
      this.passi = passi.concat(r ? [r] : [], this.passi); this.attuale = null;
    }
    get libero() { return !this.attuale && !this.passi.length; }

    /* punto della linea vita più vicino al dorso dell'operaio */
    puntoLinea(p) {
      if (this.ancoraFissa) return this.ancoraFissa.clone();
      const S = CVR.S;
      const seg = p.z > 0.9 ? S.lineaAccesso : S.lineaVita;
      const ab = seg.b.clone().sub(seg.a);
      const t = Math.max(0, Math.min(1, p.clone().sub(seg.a).dot(ab) / ab.lengthSq()));
      return seg.a.clone().add(ab.multiplyScalar(t));
    }
    aggiorna(dt) {
      const s = dt / 1000;
      if (!this.attuale && this.passi.length) { this.attuale = this.passi.shift(); this.attuale.t = 0; if (this.attuale.inizio) this.attuale.inizio(this); if (CVR.Strada && this.attuale) CVR.Strada.piega(this); }
      const p = this.attuale;
      let cammina = false;
      if (p) {
        p.t += s;
        if (p.tipo === 'vai') {
          const pos = this.g.position, d = p.a.clone().sub(pos);
          const dist = d.length(), passo = (p.vel || 1.1) * s;
          if (dist <= passo) { pos.copy(p.a); this.attuale = null; if (p.fine) p.fine(this); }
          else {
            pos.add(d.multiplyScalar(passo / dist)); cammina = true;
            const dir = p.a.clone().sub(pos); dir.y = 0;
            if (p.verso !== undefined) this.ruotaVerso(p.verso, s); else if (dir.lengthSq() > 1e-4) this.ruotaVerso(Math.atan2(dir.x, dir.z), s);
          }
          this.posa = p.posa || 'cammina'; if (p.posa) cammina = false;
        } else if (p.tipo === 'posa') {
          this.posa = p.posa;
          if (p.verso !== undefined) this.ruotaVerso(p.verso, s);
          if (p.meta && !p.fatto && p.t >= p.dur / 2) { p.fatto = true; p.meta(this); }
          if (p.t >= p.dur) { this.attuale = null; if (p.fine) p.fine(this); }
        } else if (p.tipo === 'chiama') { this.attuale = null; p.fn(this); }
      } else if (this.posa === 'cammina') this.posa = 'fermo';
      // la macchia d'ombra sta solo su un piano: chi è su una scala o su uno sgabello non ce l'ha a mezz'aria
      if (this.ombra && CVR.S && CVR.S.livelli) { const y = this.g.position.y; if (y !== this.yOmbra) { this.yOmbra = y; this.ombra.visible = Object.values(CVR.S.livelli).some((v) => Math.abs((typeof v === 'number' ? v : v.y || 0) - y) < 0.12); } }
      if (this.statico) { if (!this.attuale && !this.passi.length) return; this.scongela(); }
      this.anima(s, cammina);
      if (this.agganciato && this.g.visible) {
        this.g.updateMatrixWorld();
        const dorso = this.dorso ? this.dorso(new THREE.Vector3()) : new THREE.Vector3(0, this.posa === 'ginocchio' ? 1.0 : 1.45, -0.14).applyMatrix4(this.g.matrixWorld);
        this.cordino.suolo = this.g.position.y + 0.03;
        this.cordino.disegna(dorso, this.via ? this.via(dorso) : null, this.puntoLinea(dorso));
      }
    }
    ruotaVerso(ang, s) {
      let d = ang - this.g.rotation.y;
      while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      this.g.rotation.y += d * Math.min(1, s * 7);
    }
    anima(s, cammina) {
      if (this.alVolante && CVR.Mezzi && CVR.Mezzi.attive) { this.posa = 'guida'; cammina = false; }   // nelle cabine nuove chi guida resta seduto
      this.fase += s * (cammina ? 7.5 : 0);
      this.tLavoro += s;
      const [sx, dx] = this.spalle, [gs, gd] = this.gambe;
      const sw = Math.sin(this.fase);
      // respiro e piccoli movimenti anche da fermi: sembrano più vivi
      const respiro = Math.sin(this.tLavoro * 1.7) * 0.012;
      let anca = 0.95, sxR = 0.05, dxR = 0.05, sxG = -0.18, dxG = -0.18, sxZ = 0.07, dxZ = -0.07, gsR = 0, gdR = 0, gsK = 0, gdK = 0, busto = respiro, testa = Math.sin(this.tLavoro * 0.6) * 0.08;
      if (this.posa === 'cammina') {
        gsR = sw * 0.5; gdR = -sw * 0.5; gsK = Math.max(0, -sw) * 0.75; gdK = Math.max(0, sw) * 0.75;
        sxR = -sw * 0.45; dxR = sw * 0.45; sxG = -0.35; dxG = -0.35; anca = 0.95 + Math.abs(Math.cos(this.fase)) * 0.025; busto = 0.05; testa = 0;
      } else if (this.posa === 'aggancia') {
        dxR = -2.5; dxG = -0.25; dxZ = -0.15; busto = 0.06; testa = -0.25;
      } else if (this.posa === 'sottogola') {
        sxR = -2.2; dxR = -2.2; sxG = -1.9; dxG = -1.9; sxZ = 0.45; dxZ = -0.45; testa = 0;
      } else if (this.posa === 'ginocchio') {
        anca = 0.55; gsR = -1.45; gsK = 1.5; gdR = -0.2; gdK = 1.55; busto = 0.28;
        dxR = -0.9 + Math.sin(this.tLavoro * 3) * 0.25; dxG = -0.6; sxR = -0.4; testa = 0.2;
      } else if (this.posa === 'lavoro') {
        dxR = -1.35 + Math.sin(this.tLavoro * 4) * 0.35; dxG = -0.5; sxR = -0.2; busto = 0.12; testa = 0.15;
      } else if (this.posa === 'appoggia') {
        // si china per posare o prendere: ginocchia piegate, bacino indietro, i piedi restano sotto il peso
        anca = 0.82; busto = 0.8; dxR = -0.95; sxR = -0.85; gsR = -1.45; gsK = 0.95; gdR = -1.3; gdK = 0.98;
      } else if (this.posa === 'curvo') {
        // la schiena curva e le gambe dritte: il modo sbagliato di sollevare
        anca = 0.93; busto = 1.3; dxR = -1.35; sxR = -1.3; gsR = -1.42; gsK = 0.08; gdR = -1.36; gdK = 0.05; testa = 0;
      } else if (this.posa === 'passo') {
        gsR = -0.8; gsK = 0.9; dxR = -0.6; sxR = -0.3;
      } else if (this.posa === 'arrampica') {
        // sale all'esterno lungo i montanti: braccia in alto, un ginocchio su
        const c = Math.sin(this.tLavoro * 2.4);
        sxR = -2.75 + c * 0.2; dxR = -2.55 - c * 0.2; sxG = -0.35; dxG = -0.45; sxZ = 0.15; dxZ = -0.15;
        gsR = -0.9 + c * 0.15; gsK = 1.2; gdR = -0.1; gdK = 0.2; busto = -0.05; testa = 0; anca = 0.95;
      } else if (this.posa === 'sporto') {
        // sporto oltre il parapetto con il secchio
        // il busto si piega sopra il corrente, le gambe restano dritte sull'impalcato
        busto = 0.85; anca = 0.96; sxR = -1.25; dxR = -1.4; sxG = -0.3; dxG = -0.25; testa = 0.3; gsR = -0.85; gdR = -0.8;
      } else if (this.posa === 'rovescia') {
        // rovescia il secchio restando dritto, dietro il parapetto
        busto = 0.12; sxR = -1.2; dxR = -1.35; sxG = -0.5; dxG = -0.45; testa = 0.15;
      } else if (this.posa === 'porta') {
        // tubo sulla spalla destra, tenuto con la mano
        dxR = -2.9; dxG = -1.7; dxZ = -0.35; sxR = 0.1; busto = 0.04; testa = 0.05;
      } else if (this.posa === 'segnala') {
        dxR = -2.6 + Math.sin(this.tLavoro * 2.6) * 0.3; dxG = -0.3; sxR = -0.3; busto = 0; testa = 0;
      } else if (this.posa === 'preme') { dxR = -1.2; dxG = -0.3; dxZ = 0.2; busto = 0.1; testa = 0.1;
      } else if (this.posa === 'regge') { sxR = -0.62; dxR = -0.62; sxG = -0.75; dxG = -0.75; sxZ = -0.12; dxZ = 0.12; busto = 0.06; testa = 0;
      } else if (this.posa === 'guida') {
        if (CVR.Mezzi && CVR.Mezzi.attive) { anca = 0.5; gsR = -1.42; gdR = -1.42; gsK = 1.3; gdK = 1.3; gs.s.rotation.z = 0.1; gd.s.rotation.z = -0.1; sxR = -0.95; dxR = -0.95; sxG = -0.7; dxG = -0.7; busto = -0.06 + respiro; testa = Math.sin(this.tLavoro * 0.55) * 0.3; }
        else { sxR = -0.62; dxR = -0.62; sxG = -0.75; dxG = -0.75; sxZ = -0.12; dxZ = 0.12; busto = 0.06; testa = 0; }
      } else if (this.posa === 'alzate') { sxR = -2.65; dxR = -2.65; sxG = -0.35; dxG = -0.35; busto = -0.04; testa = 0;
      } else if (this.posa === 'rastrella') {
        const c = Math.sin(this.tLavoro * 1.7) * 0.18; busto = 0.22; sxR = -0.95 + c; dxR = -1.15 + c; sxG = -0.7; dxG = -0.35; gsR = -0.25; gdR = 0.2; testa = 0;
      } else if (this.posa === 'parla') {
        sxR = this.aspetto.cartellina ? -0.5 : -0.9; sxG = this.aspetto.cartellina ? -1.05 : -1.2; dxR = -0.35 + Math.sin(this.tLavoro * 2.2) * 0.25; dxG = -0.7; testa = Math.sin(this.tLavoro * 0.9) * 0.15;
      }
      if (this.sedile && this.posa !== 'guida') { anca = 0.5; gsR = -1.42; gdR = -1.42; gsK = 1.3; gdK = 1.3; busto = Math.min(busto, 0.1); }   // seduto al posto di guida
      if (this.rastrello) this.rastrello.position.z = Math.sin(this.tLavoro * 1.7) * 0.12;
      const k = Math.min(1, s * 10);
      const lerp = (o, prop, v) => { o[prop] += (v - o[prop]) * k; };
      lerp(this.anca.position, 'y', anca); lerp(this.anca.rotation, 'x', busto);
      lerp(this.collo.rotation, 'y', testa);
      lerp(sx.s.rotation, 'x', sxR); lerp(dx.s.rotation, 'x', dxR);
      lerp(sx.gomito.rotation, 'x', sxG); lerp(dx.gomito.rotation, 'x', dxG);
      lerp(sx.s.rotation, 'z', sxZ); lerp(dx.s.rotation, 'z', dxZ);
      lerp(gs.s.rotation, 'x', gsR); lerp(gd.s.rotation, 'x', gdR);
      lerp(gs.g.rotation, 'x', gsK); lerp(gd.g.rotation, 'x', gdK);
    }
  }
  CVR.Operaio = Operaio;
  CVR.operai = new Set();
  CVR.nuovoOperaio = function (o) { const op = new Operaio(o); CVR.operai.add(op); return op; };
  CVR.togliOperaio = function (op) { op.distruggi(); CVR.operai.delete(op); };
  CVR.aggiornaOperai = function (dt) { CVR.operai.forEach((op) => { if (op.g.visible) op.aggiorna(dt); }); };
})();
