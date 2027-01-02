/* Cantiere VR · Macchine nuove: modelli dettagliati, una superficie sola per tutte, vetri trasparenti e riflesso del cielo.
   I file stanno in modelli/nuovi/ (si fanno con modelli/nuovi/*.py). Ogni macchina è divisa in parti che si muovono da sole.
   Si accendono dalla console con «Grafica nuova» e solo nelle definizioni Media e Alta: altrimenti restano le macchine di prima. */
(function () {
  'use strict';
  const CVR = window.CVR, THREE = window.THREE, DIR = 'modelli/nuovi/';
  const M = (CVR.Mezzi = { dati: {} }), LONTANE = ['pala'];   // ce n'è più d'una: quelle ferme sono più leggere
  let opaco = null, vetro = null, pronte = null;

  /* un cielo piccolo, solo per i riflessi di vernice, vetri e cromature */
  function riflesso() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128);
    [[0, '#3f79b8'], [0.3, '#7fb0dc'], [0.46, '#dfeaf0'], [0.5, '#f2efe6'], [0.505, '#8f8a78'], [0.62, '#6d6453'], [1, '#4a4338']].forEach(([a, b]) => g.addColorStop(a, b)); x.fillStyle = g; x.fillRect(0, 0, 256, 128);
    x.fillStyle = 'rgba(255,255,255,.55)'; [[30, 30, 44, 7], [92, 22, 60, 8], [170, 34, 52, 6], [214, 18, 40, 7]].forEach(([a, b, w, h]) => { x.beginPath(); x.ellipse(a, b, w / 2, h / 2, 0, 0, 7); x.fill(); });
    x.fillStyle = '#a88a68'; [[12, 52, 26, 12], [60, 54, 18, 10], [128, 50, 30, 14], [200, 53, 24, 11]].forEach((r) => x.fillRect(...r)); x.fillStyle = '#5d7a4b'; [[44, 57], [92, 56], [166, 57], [236, 56]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 7, 0, 7); x.fill(); });
    const s = x.createRadialGradient(150, 40, 1, 150, 40, 16); s.addColorStop(0, 'rgba(255,252,235,1)'); s.addColorStop(0.35, 'rgba(255,246,214,.85)'); s.addColorStop(1, 'rgba(255,246,214,0)'); x.fillStyle = s; x.fillRect(130, 20, 40, 40);
    const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  /* il colore dei vertici è scritto con la radice; il quarto valore dice quanto è lucida la superficie */
  function ritocca(m, trasparente) {
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n  vColor.rgb *= vColor.rgb;');
      const env = THREE.ShaderChunk.envmap_fragment.split('specularStrength * reflectivity').join('specularStrength * reflectivity * cvrF');
      s.fragmentShader = s.fragmentShader.replace('#include <specularmap_fragment>', 'float specularStrength = vColor.a;')
        .replace('#include <envmap_fragment>', 'float cvrR = pow(1.0 - min(1.0, abs(dot(normalize(vViewPosition), normal))), 3.0); float cvrF = mix(0.2 + 0.8 * cvrR, 1.0, smoothstep(0.86, 1.0, vColor.a));\n' + env + (trasparente ? '\n  diffuseColor.a = mix(0.26, 0.72, cvrR);' : ''));
    };
    m.customProgramCacheKey = () => 'mezzi-' + (trasparente ? 'v' : 'o'); return m;
  }
  M.prepara = function (alta) {
    if (pronte) return pronte;
    return (pronte = new Promise((ok, no) => new THREE.TextureLoader().load(DIR + (alta ? 'superfici2' : 'superfici2-media') + '.webp', ok, undefined, no)).then((t) => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const e = riflesso();
      const base = { map: t, vertexColors: true, envMap: e, combine: THREE.MixOperation };
      opaco = ritocca(new THREE.MeshPhongMaterial(Object.assign({ shininess: 46, specular: 0x6a6a66, reflectivity: 0.62 }, base)), false);
      vetro = ritocca(new THREE.MeshPhongMaterial(Object.assign({ shininess: 90, specular: 0xffffff, reflectivity: 0.75, transparent: true, depthWrite: false }, base)), true);
      opaco.name = 'mezzi'; vetro.name = 'mezzi-vetro'; M.mat = { opaco, vetro };
    }));
  };
  async function leggi(nome, alta) {
    const r = await fetch(DIR + nome + (alta ? '' : '-media') + '.bin'); if (!r.ok) throw new Error(nome + ' ' + r.status);
    const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true), t = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, parti = {};
    t.m.forEach((d) => {
      const pos = new Float32Array(d.nv * 3);
      if (d.pos32 !== undefined) pos.set(new Float32Array(b.slice(o + d.pos32, o + d.pos32 + d.nv * 12))); else { const q = new Int16Array(b.slice(o + d.pos, o + d.pos + d.nv * 6)); for (let i = 0; i < q.length; i++) pos[i] = q[i] / 2000; }
      const nor = new Int8Array(b.slice(o + d.nor, o + d.nor + d.nv * 4)), col = new Uint8Array(b.slice(o + d.col, o + d.col + d.nv * 4)), uv = new Uint16Array(b.slice(o + d.uv, o + d.uv + d.nv * 4)), ind = d.g ? new Uint32Array(b.slice(o + d.ind, o + d.ind + d.ni * 4)) : new Uint16Array(b.slice(o + d.ind, o + d.ind + d.ni * 2));
      (parti[d.parte] = parti[d.parte] || { piv: d.piv, rot: d.rot, pezzi: [] }).pezzi.push({ vetro: d.vetro, pos, nor, col, uv, ind, tinta: d.tinta, geo: {} });
    });
    return { parti, punti: t.punti || {} };
  }
  /* quali macchine servono alla scena: si leggono prima di costruirla; se manca un file restano le macchine di prima */
  M.carica = async function (nomi, alta) {
    try { await M.prepara(alta); await Promise.all(nomi.map(async (n) => { if (!M.dati[n]) M.dati[n] = await leggi(n, alta); if (alta && LONTANE.includes(n) && !CVR.Cantiere.scuola && !M.dati[n + ' lontana']) M.dati[n + ' lontana'] = await leggi(n, false); })); M.attive = true; } catch (e) { console.warn('Macchine nuove non caricate, uso quelle di prima:', e && e.message); M.attive = false; }
    return M.attive;
  };
  M.ha = (n) => !!(M.attive && M.dati[n]);
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  function tinta(p, k) {   // la vernice che cambia colore nel gioco è salvata bianca
    if (!k) return p.col; const c = [1, 3, 5].map((i) => lin(parseInt(k.slice(i, i + 2), 16) / 255)), col = new Uint8Array(p.col), n = p.pos.length / 3;
    for (let i = 0; i < n; i++) { const t = p.nor[i * 4 + 3] / 127; if (t > 0) for (let j = 0; j < 3; j++) col[i * 4 + j] = Math.round(p.col[i * 4 + j] * Math.sqrt(1 - t + t * c[j])); } return col;
  }
  function monta(pos, nor, col, uv, ind) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(nor, 4), 3, 0, true)); g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setIndex(new THREE.BufferAttribute(ind, 1)); g.computeBoundingSphere(); return g;
  }
  function geometria(p, hex) { const k = (hex || p.tinta || '').toLowerCase(); return p.geo[k] || (p.geo[k] = monta(p.pos, p.nor, tinta(p, k), p.uv, p.ind)); }
  const mesh = (geo, v) => { const m = new THREE.Mesh(geo, v ? vetro : opaco); m.castShadow = !v; m.receiveShadow = !v; m.userData.intero = true; if (v) m.renderOrder = 4; return m; };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4(), SU = V3(0, 1, 0);
  const metti = (x, y, z, rx, ry, rz) => M4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), V3(1, 1, 1));
  /* da a verso b: il pezzo è disegnato in verticale dall'origine in su, il suo fianco resta lungo x */
  const verso = (a, b) => { const y = b.clone().sub(a).normalize(), x = V3(1, 0, 0), z = x.clone().cross(y).normalize(); x.copy(y).cross(z); return M4().makeBasis(x, y, z).setPosition(a); };
  const riposo = (p) => M4().compose(V3(...p.piv), p.rot ? new THREE.Quaternion(...p.rot) : new THREE.Quaternion(), V3(1, 1, 1));
  /* macchina ferma in una posa: le parti diventano due mesh sole, carrozzeria e vetri; le copie uguali usano la stessa geometria */
  const cotte = {};
  function unisci(l, hex) {
    let nv = 0, ni = 0; l.forEach(([p]) => { nv += p.pos.length / 3; ni += p.ind.length; });
    const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), col = new Uint8Array(nv * 4), uv = new Uint16Array(nv * 2), ind = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v0 = 0, i0 = 0;
    const N3 = new THREE.Matrix3();
    l.forEach(([p, m]) => {
      const e = m.elements, n = p.pos.length / 3, f = N3.getNormalMatrix(m).elements;   // i pezzi allungati hanno bisogno della matrice delle normali
      for (let i = 0; i < n; i++) {
        const x = p.pos[i * 3], y = p.pos[i * 3 + 1], z = p.pos[i * 3 + 2], a = p.nor[i * 4], b = p.nor[i * 4 + 1], c = p.nor[i * 4 + 2], q = (v0 + i) * 3, w = (v0 + i) * 4, A = f[0] * a + f[3] * b + f[6] * c, B = f[1] * a + f[4] * b + f[7] * c, C = f[2] * a + f[5] * b + f[8] * c, k = 127 / (Math.sqrt(A * A + B * B + C * C) || 1);
        for (let j = 0; j < 3; j++) pos[q + j] = e[j] * x + e[4 + j] * y + e[8 + j] * z + e[12 + j];
        nor[w] = Math.round(A * k); nor[w + 1] = Math.round(B * k); nor[w + 2] = Math.round(C * k);
      }
      col.set(tinta(p, (hex || p.tinta || '').toLowerCase()), v0 * 4); uv.set(p.uv, v0 * 2); for (let i = 0; i < p.ind.length; i++) ind[i0 + i] = p.ind[i] + v0; v0 += n; i0 += p.ind.length;
    });
    return monta(pos, nor, col, uv, ind);
  }
  M.ferma = function (chiave, pezzi, hex) {
    const k = chiave + '|' + (hex || ''); if (!cotte[k]) { const l = [[], []]; pezzi().forEach(([nome, mosse, solo]) => Object.entries(M.dati[nome].parti).forEach(([n, p]) => { const m = mosse && mosse[n]; if (m === null || (solo && !solo(n))) return; const t = m || riposo(p); p.pezzi.forEach((q) => l[q.vetro ? 1 : 0].push([q, mosse && mosse._ ? mosse._.clone().multiply(t) : t])); })); cotte[k] = l.map((x) => (x.length ? unisci(x, hex) : null)); }
    const g = new THREE.Group(); cotte[k].forEach((geo, v) => geo && g.add(mesh(geo, v))); return g;
  };
  /* un gruppo montato a pezzi che non si muove più: le mesh dei mezzi visibili diventano due sole */
  M.cuoci = function (g) {
    g.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), l = [[], []], via = [], visto = (o) => { for (let p = o; p && p !== g.parent; p = p.parent) if (!p.visible) return false; return true; };
    g.traverse((o) => { if (!o.isMesh || (o.material !== opaco && o.material !== vetro)) return; via.push(o); if (!visto(o)) return; const a = o.geometry.attributes; l[o.material === vetro ? 1 : 0].push([{ pos: a.position.array, nor: a.normal.data.array, col: a.color.array, uv: a.uv.array, ind: o.geometry.index.array }, new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)]); });
    via.forEach((o) => o.parent.remove(o)); l.forEach((x, v) => x.length && g.add(mesh(unisci(x), v))); return g;
  };
  /* gli oggetti piccoli fermi dello stesso gruppo diventano due superfici sole: si chiama da CVR.fondi */
  M.compatta = function (g) {
    const l = [[], []], via = []; g.traverse((o) => { if (o.isMesh && o.visible && o.userData.piccolo) via.push(o); }); if (via.length < 2) return g;
    g.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
    via.forEach((o) => { const a = o.geometry.attributes; l[o.material === vetro ? 1 : 0].push([{ pos: a.position.array, nor: a.normal.data.array, col: a.color.array, uv: a.uv.array, ind: o.geometry.index.array }, new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)]); });
    via.forEach((o) => o.parent.remove(o)); l.forEach((x, v) => { if (x.length) { const m = mesh(unisci(x), v); m.userData.piccolo = true; g.add(m); } }); return g;
  };
  /* una parte pronta da appendere, già al suo posto nella macchina; hex cambia il colore della carrozzeria */
  M.pezzo = function (nome, parte, hex) {
    const d = M.dati[nome].parti[parte], g = new THREE.Group(); if (!d) return g;
    d.pezzi.forEach((p) => g.add(mesh(geometria(p, hex), p.vetro)));
    g.position.set(...d.piv); if (d.rot) g.quaternion.set(...d.rot); return g;
  };

  /* ---------- pala caricatrice: cinematismo a Z ---------- */
  const DEG = Math.PI / 180;
  /* su = inclinazione del braccio in gradi, be = inclinazione della benna (0 = fondo in piano, positivo = richiamata) */
  function palaMosse(su, be, carico) {
    const P = M.dati.pala.punti, al = su * DEG, psi = be * DEG, [LB, LD, LF] = P.LB, B0 = M4().makeTranslation(...P.A).multiply(M4().makeRotationX(-al)), b = V3(0, 0, LB).applyMatrix4(B0), N = M4().makeTranslation(b.x, b.y, b.z).multiply(M4().makeRotationX(-psi));
    const C = V3(...P.leva).applyMatrix4(B0), E = V3(...P.E).applyMatrix4(N), d = E.clone().sub(C), r = d.length(), L = P.biella[0], a = Math.acos(Math.max(-1, Math.min(1, (LD * LD + r * r - L * L) / (2 * LD * r)))), an = Math.atan2(d.y, d.z) - a;
    const D = C.clone().add(V3(0, Math.sin(an), Math.cos(an)).multiplyScalar(LD)), F = C.clone().add(V3(0, Math.sin(an), Math.cos(an)).multiplyScalar(-LF)), A1 = V3(...P.alza1).applyMatrix4(B0), R0 = V3(...P.rib0);
    const o = { braccio: B0, benna: N, leva: M4().makeTranslation(C.x, C.y, C.z).multiply(M4().makeRotationX(-an)), biella: verso(D, E), ribalta: verso(R0, F), steloR: verso(F, R0), carico: carico ? N : null };
    [['S', 1], ['D', -1]].forEach(([n, s]) => { const p = V3(P.alza0[0] * s, P.alza0[1], P.alza0[2]), q = V3(P.alza1[0] * s, A1.y, A1.z); o['alza' + n] = verso(p, q); o['stelo' + n] = verso(q, p); }); return o;
  }
  /* pose che servono nelle scene: trasporto = benna bassa e richiamata; alta = piena e in aria; terra = appoggiata */
  M.POSE_PALA = { trasporto: [-33.7, 40], alta: [38, 44], piana: [34, 0], terra: [-41.4, 0], mezza: [-21, 42] };
  M.pala = (posa, carico) => { const [s, b] = M.POSE_PALA[posa], n = M.dati['pala lontana'] ? 'pala lontana' : 'pala'; return M.ferma(n + ' ' + posa + (carico ? ' piena' : ''), () => [[n, palaMosse(s, b, carico)]]); };
  const RUOTE = ['ruotaAS', 'ruotaAD', 'ruotaPS', 'ruotaPD'], SENZA = Object.fromEntries(RUOTE.map((n) => [n, null])), BRACCIO = ['braccio', 'benna', 'leva', 'biella', 'alzaS', 'alzaD', 'steloS', 'steloD', 'ribalta', 'steloR', 'carico'];
  /* ombra morbida sotto una macchina che si muove: le ombre del sole sono ferme */
  let macchia = null;
  M.ombraSotto = (w, l) => {
    if (!macchia) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.filter = 'blur(6px)'; x.fillStyle = '#000'; x.fillRect(12, 12, 40, 40); macchia = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.5, depthWrite: false }); }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), macchia); m.position.y = 0.03; m.userData.intero = true; m.renderOrder = 1; return m;
  };
  /* la pala che chi guida porta in giro: le ruote girano con la strada che fa; dy, dz = dove sta la macchina rispetto ai piedi di chi guida */
  M.palaGuidata = (posa, carico) => (g) => {
    const q = new THREE.Group(), corpo = (p) => { const [s, b] = M.POSE_PALA[p], x = M.ferma('pala guidata ' + p + !!carico, () => [['pala', Object.assign(palaMosse(s, b, carico), SENZA)]]); x.children.forEach((m) => { m.castShadow = false; }); return x; };
    q.position.set(0, -1.42, 0.62); q.add(M.ombraSotto(3.6, 7.4)); let fermo = corpo(posa), prima = null, vista = false; q.add(fermo); g.add(q);
    const ruote = RUOTE.map((n) => { const w = M.pezzo('pala', n); w.children.forEach((m) => { m.castShadow = false; }); q.add(w); return w; }), p = V3(), f = V3(), viva = () => { let r = g; while (r.parent) r = r.parent; return !!r.isScene; };
    CVR.anima(() => { if (!viva()) return !vista; vista = true; g.getWorldPosition(p); if (prima) { const d = p.clone().sub(prima).dot(f.set(0, 0, 1).transformDirection(g.matrixWorld)); if (Math.abs(d) > 1e-5 && Math.abs(d) < 1) ruote.forEach((w) => w.rotateX(d / 0.7)); } prima = (prima || V3()).copy(p); return true; });
    /* alza o abbassa la benna davvero, con le leve e i cilindri */
    let corso = null;
    g.userData.muovi = (a, ms, fine) => {
      if (corso) corso(); if (a === posa) { if (fine) fine(); return; }   // un comando nuovo chiude quello di prima
      const [s0, b0] = M.POSE_PALA[posa], [s1, b1] = M.POSE_PALA[a]; let u = 0, finito = false; posa = a; q.remove(fermo); const base = M.ferma('pala guidata senza braccio', () => [['pala', Object.assign({}, SENZA, Object.fromEntries(BRACCIO.map((n) => [n, null])))]]); base.children.forEach((m) => { m.castShadow = false; }); q.add(base);
      const pz = BRACCIO.filter((n) => n !== 'carico' || carico).map((n) => { const x = M.pezzo('pala', n); x.children.forEach((m) => { m.castShadow = false; }); x.matrixAutoUpdate = false; q.add(x); return [n, x]; }), metti_ = (k) => { const m = palaMosse(s0 + (s1 - s0) * k, b0 + (b1 - b0) * k, carico); pz.forEach(([n, x]) => { x.matrix.copy(m[n]); x.matrixWorldNeedsUpdate = true; }); }; metti_(0);
      const chiudi = corso = () => { if (finito) return; finito = true; corso = null; pz.forEach(([, x]) => q.remove(x)); q.remove(base); fermo = corpo(a); q.add(fermo); if (fine) fine(); };
      CVR.anima((dt) => { if (finito) return false; u = Math.min(1, u + dt / ms); metti_(u * u * (3 - 2 * u)); if (u < 1 && viva()) return true; chiudi(); return false; });
    };
  };

  /* ---------- autocarro ribaltabile: su = angolo del cassone in radianti ---------- */
  const allunga = (a, b) => verso(a, b).multiply(M4().makeScale(1, a.distanceTo(b), 1));
  M.ribaltabile = (o) => { o = o || {}; const su = o.su || 0, P = M.dati.ribaltabile.punti;
    return M.ferma(['ribaltabile', su.toFixed(3), o.carico ? 'pieno' : '', o.cassone === false ? 'telaio' : ''].join(' '), () => {
      const q = M4().makeTranslation(...P.cerniera).multiply(M4().makeRotationX(-su)), a = V3(...P.cil), b = V3(...P.cilc).applyMatrix4(q), d = a.distanceTo(b), v = b.clone().sub(a).normalize(), L = Math.max(0.05, (d - 0.42) / 2);
      const s = q.clone().multiply(M4().makeTranslation(...P.sponda)).multiply(M4().makeRotationX(su > 0.2 ? su + 0.12 : 0)), con = o.cassone !== false;
      return [['ribaltabile', { cassone: con ? q : null, sponda: con ? s : null, carico: o.carico && con ? q : null, cilindro: con ? verso(a, b) : null, cilindro2: con && su > 0.1 ? allunga(a, a.clone().addScaledVector(v, 0.42 + L)) : null, cilindro3: con && su > 0.1 ? allunga(a, b) : null }]];
    }, o.hex); };
  /* solo la terra dentro il cassone */
  M.caricoRib = () => M.ferma('ribaltabile terra', () => [['ribaltabile', {}, (n) => n === 'carico']]);

  /* ---------- autogru: angolo del braccio in radianti, lungo = metri dal perno alla punta; piastre, salta = quali stabilizzatori ---------- */
  const SI = (n) => (x) => x === n, giu = (x, y, z) => M4().makeTranslation(x, y, z), ora = () => CVR.Kit.STAB;
  M.autogru = (o) => { o = Object.assign({ angolo: 1.0, lungo: 8.95, piastre: [], salta: [], giro: 0 }, o); const P = M.dati.autogru.punti;
    return M.ferma(['autogru', o.angolo.toFixed(3), o.lungo, o.piastre, '/', o.salta, o.giro].join(' '), () => {
      const [rx, , rz] = P.ralla, gira = (m) => m && giu(rx, 0, rz).multiply(M4().makeRotationY(o.giro)).multiply(giu(-rx, 0, -rz)).multiply(m);   // la torretta, con il braccio e tutto il resto, gira attorno alla ralla
      const b = giu(...P.perno).multiply(M4().makeRotationX(-o.angolo)), [L, s] = P.base, e = Math.max(0, (o.lungo - L - 2 * s - P.base[2]) / 2), a = V3(...P.cil), q = V3(...P.cilb).applyMatrix4(b), d = a.distanceTo(q), v = a.clone().sub(q).normalize();
      const su = { torretta: M4(), braccio: b, sfilo1: b.clone().multiply(giu(0, 0, L + s + e)), sfilo2: b.clone().multiply(giu(0, 0, L + 2 * s + 2 * e)), cilB: verso(a, q), cilS: d > 2.1 ? verso(q, q.clone().add(v)).multiply(M4().makeScale(1, (d - 1.9) / 1.95, 1)) : null, funiB: b.clone().multiply(giu(0, 0, 0.2)).multiply(M4().makeScale(1, 1, L + 2 * s + 2 * e - 0.1)) };
      Object.keys(su).forEach((n) => { su[n] = gira(su[n]); }); const l = [['autogru', Object.assign({ piede: null, ripartitore: null, bozzello: null, fune: null }, su)]];
      ora().forEach(([x, z], i) => { if (o.salta.includes(i)) return; const k = o.piastre.includes(i); l.push(['autogru', { piede: giu(x, k ? 0.1 : 0, z) }, SI('piede')]); if (k) l.push(['autogru', { ripartitore: giu(x, 0, z) }, SI('ripartitore')]); }); return l;
    }, o.hex); };
  M.piede = () => M.ferma('piede', () => [['autogru', { piede: M4() }, SI('piede')]]);
  M.ripartitore = () => M.ferma('ripartitore', () => [['autogru', { ripartitore: M4() }, SI('ripartitore')]]);
  /* gancio con il bozzello e la fune fino alla punta: y = quota del gancio */
  M.gancio = (y, cima) => M.ferma('gancio ' + y + ' ' + cima, () => [['autogru', { bozzello: giu(0, y, 0), fune: giu(0, y + 0.7, 0).multiply(M4().makeScale(1, cima - y - 0.7, 1)) }, (n) => n === 'bozzello' || n === 'fune']]);

  /* ---------- autobetoniera e autopompa ---------- */
  M.betoniera = (o) => { const g = M.ferma('betoniera', () => [['betoniera', { tamburo: null }]], o && o.hex), d = M.pezzo('betoniera', 'tamburo'), q = d.quaternion.clone(), su = V3(0, 1, 0), r = new THREE.Quaternion(); let a = 0; g.add(d); d.name = 'tamburo';
    CVR.anima((dt) => { a += dt * 0.00042; d.quaternion.copy(q).multiply(r.setFromAxisAngle(su, a)); return true; }); return g; };   // quattro giri al minuto: il carico è fresco
  M.pompa = (o) => M.ferma('pompa', () => [['pompa', { piede: null, piastra: null }]], o && o.hex);
  /* il piede davanti della pompa, quello che nella scena può stare con o senza piastra */
  M.piedePompa = (piastra, y) => M.ferma('piede pompa ' + !!piastra + (y || 0), () => [['pompa', { piede: giu(0, piastra ? 0.1 : y || 0, 0), piastra: piastra ? M4() : null }, (n) => n === 'piede' || n === 'piastra']]);

  /* ---------- chi guida, seduto: la stessa persona del gioco, ferma ---------- */
  M.seduto = (chi, x, y, z, r, o) => (g) => { const s = CVR.statua(Object.assign({ aspetto: chi, posa: 'guida', elmetto: false }, o || {})); s.position.set(x, y, z); s.rotation.y = r || 0; g.add(s); };
  /* sceglie fra la macchina nuova e quella di prima nel momento in cui si costruisce la scena */
  M.scegli = (nomi, nuova, prima) => (g, h) => ([].concat(nomi).every(M.ha) ? nuova : prima)(g, h);
  M.posto = (fn, x, y, z, r, rz) => (g, h) => { const q = new THREE.Group(); q.add(fn()); q.position.set(x, y, z); q.rotation.set(0, r || 0, rz || 0, 'YXZ'); g.add(q); return h; };

  /* ---------- DPI nuovi: un file per persona, cuciti sul suo corpo; il foglio delle superfici entra nella texture della persona ---------- */
  M.vuole = () => ['media', 'alta'].includes(CVR.definizione()) && CVR.opz('nuovi');
  M.dpiNuovi = false;
  /* il colore dell'elmetto dice il ruolo: G giallo chi lavora, B bianco preposto e tecnici, A arancione chi guida o segnala, R rosso addetto antincendio, V verde primo soccorso, L blu elettricisti e impiantisti */
  const CASCHI = { G: [0, 0], B: [0, 128 / 1536], A: [0, 256 / 1536], R: [0, 384 / 1536], V: [256 / 2048, 384 / 1536], L: [512 / 2048, 384 / 1536] };
  const RUOLI = { fuoco: 'R', tuttifuori: 'R', appeso: 'V', folgorato: 'V', nonrisponde: 'V', frana: 'V' }, IMPIANTI = ['elettrico', 'fotovoltaico', 'gas', 'fibra', 'lampioni', 'batterie', 'caldaia', 'ascensore'];
  M.ruolo = (chi, o) => {
    const k = CVR.Cantiere && CVR.Cantiere.k; if (chi === 'rosa') return 'B'; if (o.alVolante || o.posa === 'guida' || o.posa === 'segnala') return 'A';
    if (o.osservato && RUOLI[k]) return RUOLI[k]; return IMPIANTI.includes(k) && chi !== 'mihai' ? 'L' : 'G';   // dove si fanno gli impianti, solo il manovale porta il giallo
  };
  /* con la tuta addosso del corpo si vedono solo testa e mani: il resto non si disegna */
  function senzaAbiti(g, ossa) { const ok = ossa.map((b) => /Head|Hand|Finger|Neck/.test(b.nome)), si = g.attributes.skinIndex, sw = g.attributes.skinWeight, i = g.index.array, o = []; const cap = (v) => { let m = 0, k = 0; for (let j = 0; j < 4; j++) { const w = sw.getComponent(v, j); if (w > m) { m = w; k = si.getComponent(v, j); } } return ok[k]; }; for (let k = 0; k < i.length; k += 3) if (cap(i[k]) || cap(i[k + 1]) || cap(i[k + 2])) o.push(i[k], i[k + 1], i[k + 2]); const e = g.clone(); e.setIndex(new THREE.BufferAttribute(new Uint16Array(o), 1)); return e; }
  const figura = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
  async function cuci(nome, X, fogli, fine) {
    const r = await fetch(DIR + 'dpi2-' + nome + fine + '.bin'); if (!r.ok) throw new Error(nome + ' ' + r.status);
    const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true), t = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, osso = t.ossa.map((q) => X.i[q] || 0); X.parti = Object.assign({}, X.parti);
    t.m.forEach((d) => {
      const g = new THREE.BufferGeometry(), q = new Int16Array(b.slice(o + d.pos, o + d.pos + d.nv * 6)), no = new Int8Array(b.slice(o + d.nor, o + d.nor + d.nv * 4)), uv = new Uint16Array(b.slice(o + d.uv, o + d.uv + d.nv * 4)), si = new Uint8Array(b.slice(o + d.si, o + d.si + d.nv * 4)), sw = new Uint8Array(b.slice(o + d.sw, o + d.sw + d.nv * 4)), N3 = new Float32Array(d.nv * 3);
      for (let i = 0; i < d.nv; i++) for (let j = 0; j < 3; j++) N3[i * 3 + j] = no[i * 4 + j] / 127;
      g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(q, (v) => v / 10000), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N3, 3)); g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(uv, (v) => v / 65535), 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si.map((v) => osso[v]), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(Float32Array.from(sw, (v) => v / 255), 4)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.slice(o + d.ind, o + d.ind + d.ni * 2)), 1));
      if (d.parte !== 'elmetto') { X.parti[d.parte] = { geometry: g }; return; }
      // lo stesso elmetto in sei colori: cambia solo il pezzo di foglio da cui prende la calotta
      Object.entries(CASCHI).forEach(([c, [du, dv]]) => { const e = g.clone(), u = e.attributes.uv; for (let i = 0; i < u.count; i++) if (u.getX(i) < 0.1251 && u.getY(i) > 0.66 && u.getY(i) < 0.751) u.setXY(i, u.getX(i) + du, u.getY(i) + dv); X.parti['elmetto' + c] = { geometry: e }; }); X.parti.elmetto = X.parti.elmettoG;
    });
    if (X.parti.corpo) X.parti.corpoTuta = { geometry: senzaAbiti(X.parti.corpo.geometry, X.ossa) };
    const map = X.mat.map, im = map.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.drawImage(fogli[t.gilet], 0, c.height * 2 / 3, c.width / 2, c.height / 3);
    const tx = new THREE.CanvasTexture(c); tx.flipY = false; tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; X.mat = new THREE.MeshLambertMaterial({ map: tx }); X.geo = {};
  }
  let lente = null;
  M.lente = () => lente || (lente = new THREE.MeshPhongMaterial({ color: 0x9fc4d8, transparent: true, opacity: 0.3, shininess: 120, specular: 0xffffff, envMap: riflesso(), combine: THREE.MixOperation, reflectivity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
  M.vesti = async function (alta) {
    M.dpiNuovi = false; const P = CVR.Persone; if (!P.pronte || !M.vuole()) return false;
    try { const f = {}; await Promise.all(['arancio', 'giallo'].map(async (n) => { f[n] = await figura(DIR + 'dpi2-' + n + '.webp'); })); await Promise.all(Object.keys(P.modelli).map((k) => cuci(k, P.modelli[k], f, alta ? '' : '-media'))); M.dpiNuovi = true; } catch (e) { console.warn('DPI nuovi non caricati, restano quelli di prima:', e && e.message); }
    return M.dpiNuovi;
  };
  /* i DPI del banco all'ingresso e del tavolino della scuola */
  let telo = null;
  M.banco = (cosa, x, y, z, r, k) => (g) => { const X = CVR.Persone.modelli.paolo; telo = telo || Object.assign(new THREE.MeshLambertMaterial({ map: X.mat.map, side: THREE.DoubleSide })); const q = new THREE.Group(); [cosa].concat(cosa === 'occhiali' ? ['lente'] : []).forEach((n) => { const m = new THREE.Mesh(X.parti['b_' + n].geometry, n === 'lente' ? M.lente() : telo); m.castShadow = n !== 'lente'; m.userData.intero = true; if (n === 'lente') m.renderOrder = 4; q.add(m); }); q.position.set(x || 0, y || 0, z || 0); q.rotation.y = r || 0; if (k) q.scale.setScalar(k); g.add(q); };

  /* ---------- le stesse funzioni di prima, con le macchine nuove quando ci sono ---------- */
  M.attrezzi = { V3, M4, giu, verso, metti, SI };   // per macchine.js e attrezzi.js
  const K = CVR.Kit, prima = { caricatore: K.caricatore, ribaltabile: K.ribaltabile, autogru: K.autogru, piede: K.piede, ripartitore: K.ripartitore };
  K.caricatore = (x, z, r, o) => { o = o || {}; return M.scegli('pala', M.posto(() => M.pala(o.posa || (o.alta ? 'alta' : 'trasporto'), !!o.carico), x, 0, z, r), prima.caricatore(x, z, r, o)); };
  K.autogru = (x, z, r, o) => M.scegli('autogru', M.posto(() => M.autogru(o), x, 0, z, r), prima.autogru(x, z, r, o));
  K.piede = (x, z) => M.scegli('autogru', M.posto(M.piede, x, 0, z), prima.piede(x, z));
  K.ripartitore = (x, z, l) => M.scegli('autogru', M.posto(M.ripartitore, x, 0, z), prima.ripartitore(x, z, l));
  /* occhiali, cuffie, maschera, tuta e gli altri: con i DPI nuovi fanno parte della persona */
  M.ADDOSSO = ['maschera', 'cuffie', 'occhiali', 'stivali', 'tuta', 'cappuccio', 'pieno', 'visiera', 'ginocchiere', 'cappello', 'saldatore'];
  const indossa = K.indossa; K.indossa = (op, cosa, si) => { if (!(M.dpiNuovi && op.reale && M.ADDOSSO.includes(cosa))) return indossa(op, cosa, si); op.porta(cosa === 'pieno' && CVR.Cantiere.k === 'saldatura' ? 'saldatore' : cosa, si); };   // chi salda porta la maschera da saldatore
  const mensola = (g, h) => { const U = CVR.SitoComune; U.sc(g, h, '#8a9097', 0.75, 0.03, 0.26, 0, -0.62, 0); U.tb(g, h, '#8a9097', [0, -0.62, 0], [0, 0, 0], 0.012); }, banco = (nome, ripiano, ...pezzi) => { const vecchio = K[nome]; K[nome] = (g, h) => { if (!M.dpiNuovi) return vecchio(g, h); if (ripiano) mensola(g, h); pezzi.forEach((p) => M.banco(...p)(g)); }; };
  /* un pezzo addosso a Paolo (maschera, ginocchiere…) staccato e appoggiato: gira = [x, y, z] in radianti; y è la quota del piano */
  M.appoggia = (parti, x, y, z, gira, k) => (g) => {
    const X = CVR.Persone.modelli.paolo, q = new THREE.Group(), c = V3(), b = new THREE.Box3(), R = M4().makeRotationFromEuler(new THREE.Euler(...(gira || [0, 0, 0]))); parti.forEach((n) => { const e = X.parti[n].geometry; if (!e.boundingBox) e.computeBoundingBox(); b.union(e.boundingBox); }); b.getCenter(c);
    let giu_ = 1e9; parti.forEach((n) => { const p = X.parti[n].geometry.attributes.position, v = V3(); for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).sub(c).applyMatrix4(R); giu_ = Math.min(giu_, v.y); } });
    parti.forEach((n) => { const vetro = /^lente/.test(n), m = new THREE.Mesh(X.parti[n].geometry, vetro ? M.lente() : X.mat); m.position.copy(c).negate(); m.castShadow = !vetro; m.userData.intero = true; if (vetro) m.renderOrder = 4; q.add(m); });
    const f = new THREE.Group(); f.add(q); q.rotation.set(...(gira || [0, 0, 0])); q.position.y = -giu_; f.position.set(x, y, z); if (k) f.scale.setScalar(k); g.add(f);
  };
  const scatolaTuta = (g, h) => { const U = CVR.SitoComune; U.sc(g, h, '#f2f4f5', 0.3, 0.05, 0.22, -0.2, -0.58, 0); U.sc(g, h, '#e4e8ea', 0.285, 0.03, 0.21, -0.2, -0.54, 0.002); U.sc(g, h, '#2f6fb0', 0.12, 0.002, 0.08, -0.2, -0.524, 0.03); };
  [['dpiPosa', () => [M.appoggia(['ginocchiere'], -0.2, -0.605, 0.0, [-Math.PI / 2, 0, 0]), M.banco('occhiali', 0.06, -0.6, 0.02), M.banco('cuffie', 0.28, -0.6, 0)]], ['dpiAmianto', () => [scatolaTuta, M.appoggia(['pieno', 'lentePieno'], 0.16, -0.605, 0.0, [-0.5, 0.35, 0])]]].forEach(([nome, pezzi]) => { const vecchio = K[nome]; K[nome] = (g, h) => { if (!M.dpiNuovi) return vecchio(g, h); mensola(g, h); pezzi().forEach((f) => f(g, h)); }; });
  banco('dpiViso', true, ['maschera', -0.24, -0.6, 0], ['occhiali', 0, -0.6, 0.02], ['cuffie', 0.24, -0.6, 0]); banco('dpiTesta', true, ['guanti', -0.26, -0.6, 0.02], ['occhiali', 0, -0.6, 0.02], ['cuffie', 0.26, -0.6, 0]);
  const tavolino = K.mensola; K.mensola = (x, z) => (g, h) => { if (!M.dpiNuovi) return tavolino(x, z)(g, h); const U = CVR.SitoComune; U.legno(g, h, 1.0, 0.05, 0.5, x, 0.9, z); [[-0.42, -0.2], [0.42, -0.2], [-0.42, 0.2], [0.42, 0.2]].forEach(([a, b]) => U.tb(g, h, '#8a9097', [x + a, 0, z + b], [x + a, 0.88, z + b], 0.016)); M.banco('maschera', x - 0.26, 0.926, z)(g); M.banco('occhiali', x, 0.926, z + 0.04)(g); M.banco('cuffie', x + 0.26, 0.926, z)(g); };
  banco('dpiVista', false, ['gilet', 0, -0.01, 0.02, 0.2], ['guanti', -0.56, -0.69, 0.07, -0.25]); banco('dpiMani', true, ['guanti', -0.18, -0.6, 0.02], ['occhiali', 0.18, -0.6, 0.02]);
  K.ribaltabile = (x, z, r, o) => M.scegli('ribaltabile', M.posto(() => M.ribaltabile(o), x, 0, z, r), prima.ribaltabile(x, z, r, o));
})();
