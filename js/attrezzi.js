/* Cantiere VR · Macchine piccole, attrezzi in mano e oggetti di cantiere nuovi. Usa il motore di mezzi.js.
   I modelli stanno in sei pacchi: attrezzi (in mano), arredi (transenne, sacchi, trabattello…), muratore, servizi, speciali, altri.
   Ogni funzione K.* prende il posto di quella di prima con le stesse misure; se i modelli non ci sono resta quella di prima. */
(function () {
  'use strict';
  const CVR = window.CVR, THREE = window.THREE, M = CVR.Mezzi, { V3, M4, giu, verso } = M.attrezzi, K = CVR.Kit, U = CVR.SitoComune, prima = Object.assign({}, K), PI = Math.PI;
  const Rx = (a) => M4().makeRotationX(a), Ry = (a) => M4().makeRotationY(a), Rz = (a) => M4().makeRotationZ(a), S3 = (x, y, z) => M4().makeScale(x, y, z), per = (...l) => l.reduce((a, b) => a.multiply(b), M4());
  const caso = (n) => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5; return v - Math.floor(v); };
  /* mette un pezzo nel gruppo con la sua matrice; i pezzi fermi dello stesso gruppo diventano poi una superficie sola (CVR.fondi) */
  const metti = (g, pacco, parte, m, hex) => { const p = M.pezzo(pacco, parte, hex), q = new THREE.Group(); p.traverse((o) => { if (o.isMesh) o.userData.piccolo = true; }); q.add(p); if (m) { q.matrixAutoUpdate = false; q.matrix.copy(m); q.matrixWorldNeedsUpdate = true; } g.add(q); return q; };
  const pezzi = (pacco, ...l) => (g) => l.forEach((n) => (Array.isArray(n) ? metti(g, pacco, n[0], n[1], n[2]) : n && metti(g, pacco, n)));
  M.metti = metti; M.pezzi = pezzi;
  /* K.se: per le scene che disegnano un pezzo loro; con i modelli nuovi usa il primo, altrimenti il secondo */
  K.se = (pacco, nuovo, vecchio) => M.scegli(pacco, nuovo, vecchio || (() => {}));
  const cambia = (nome, pacco, fa) => { K[nome] = (...a) => M.scegli(pacco, fa(...a), prima[nome](...a)); }, diretto = (nome, pacco, fa) => { const v = prima[nome]; K[nome] = (g, h) => M.scegli(pacco, fa, v || (() => {}))(g, h); };
  const A = 'attrezzi', R = 'arredi', MU = 'muratore', SE = 'servizi', SP = 'speciali', qui = (x, y, z, r, rx) => giu(x, y || 0, z).multiply(Ry(r || 0)).multiply(Rx(rx || 0));
  const asse = (a, b) => { const z = b.clone().sub(a), L = z.length(); z.normalize(); const x = Math.abs(z.y) > 0.999 ? V3(1, 0, 0) : V3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x); return M4().makeBasis(x, y, z).setPosition(a).multiply(S3(1, 1, L)); };
  const tira = (a, b) => { const A_ = V3(...a), B_ = V3(...b); return verso(A_, B_).multiply(S3(1, A_.distanceTo(B_), 1)); };   // pezzo disegnato in verticale, lungo un metro

  /* ================= dove si tiene ogni attrezzo =================
     L e R = mano sinistra e destra di chi lavora (x a sinistra, y in alto, z avanti rispetto ai piedi); moto = come si muove mentre lavora */
  const PRESE = {
    martello: { L: [0.19, 1.05, 0.42], R: [-0.19, 1.05, 0.42], moto: 'vibra' }, trapano: { R: [0.05, 1.08, 0.235], L: [0.155, 1.075, 0.5], moto: 'spinge' }, avvitatore: { R: [0.08, 1.06, 0.335], moto: 'spinge' }, sparachiodi: { R: [0.1, 1.145, 0.265], moto: 'spinge' },
    motosega: { L: [0.08, 1.2, 0.372], R: [0.08, 1.095, 0.095], moto: 'taglia' }, smeriglio: { L: [0.12, 0, 0], R: [-0.165, 0, 0.1], moto: 'spinge' }, pala: { R: [-0.14, 1.26, 0.355], L: [-0.015, 0.85, 0.565], moto: 'spala' }, lancia: { R: [0.02, 1.09, 0.42], L: [0.02, 1.165, 0.645], moto: 'getto' },
    cannello: { R: [0, 1.045, 0.32], moto: 'getto' }, rilevatore: { R: [0.06, 1.16, 0.49] }, pulsantiera: { L: [0.16, 1.08, 0.385] }, radio: { L: [0.165, 1.395, 0.215] }, secchio: { L: [0.3, 0.935, 0.12] }, ventose: { L: [0.3, 1.2, 0.29], R: [-0.3, 1.2, 0.29] }, scanalatrice: { R: [0, 0, 0.37], L: [-0.14, 0.05, 0.12], moto: 'spinge' }, vib: { R: [0.1, 1.06, 0.34], L: [0.115, 0.9, 0.55], moto: 'taglia' },
    carriola: { L: [0.273, 0.575, -0.865], R: [-0.273, 0.575, -0.865] }, piastra: { L: [0.13, 1.0, -0.55], R: [-0.13, 1.0, -0.55] }, fresa: { L: [0.19, 1.05, -1.0], R: [-0.19, 1.05, -1.0] }, levig: { L: [0.19, 1.0, -0.65], R: [-0.19, 1.0, -0.65] }, transp: { L: [0.1, 1.17, -0.815], R: [-0.1, 1.17, -0.815] }
  };
  const conPresa = (n, fn, m) => (g, h) => { fn(g, h); const p = PRESE[n], t = (v) => v && (m ? V3(...v).applyMatrix4(m).toArray() : v); g.userData.presa = { L: t(p.L), R: t(p.R), moto: p.moto }; };
  /* tenuto con una mano sola: via = la mano che non c'è */
  K.unaMano = (fn, via) => (g, h) => { fn(g, h); if (g.userData.presa) g.userData.presa = Object.assign({}, g.userData.presa, { [via || 'L']: null }); };
  M.presaDi = (op) => {
    const a = op.attrezzo; if (!a || !M.attive) return null;
    if (op.presaDa !== a) {
      op.presaDa = a; op.presa = null; let n = null; a.traverse((o) => { if (!n && o.userData.presa) n = o; });
      if (n) { const m = M4(), f = (v) => v && V3(...v).applyMatrix4(m); for (let o = n; o && o !== op.g; o = o.parent) { o.updateMatrix(); m.premultiply(o.matrix); } const p = n.userData.presa; op.presa = { L: f(p.L), R: f(p.R), moto: p.moto }; }
    }
    return a.visible ? op.presa : null;
  };
  const LAVORA = { lavoro: 1, rastrella: 1, alzate: 1, ginocchio: 1, sporto: 1, appoggia: 1 }, spo = V3(0, 0, 0);
  M.mossa = (op, p, t) => {
    spo.set(0, 0, 0); if (LAVORA[op.posa]) { const s = Math.sin; if (p.moto === 'vibra') spo.y = s(t * 34) * 0.004 + s(t * 1.1) * 0.014; else if (p.moto === 'spinge') spo.z = s(t * 1.2) * 0.016; else if (p.moto === 'taglia') spo.set(0, s(t * 1.0) * 0.03, s(t * 0.7) * 0.02); else if (p.moto === 'getto') spo.set(s(t * 0.9) * 0.05, s(t * 1.4) * 0.03, 0); else if (p.moto === 'spala' && op.posa === 'rastrella') spo.set(0, s(t * 1.7) * 0.02, s(t * 1.7) * 0.11); }
    op.attrezzo.position.copy(spo); return spo;
  };

  /* ================= attrezzi in mano ================= */
  diretto('martello', A, conPresa('martello', pezzi(A, 'martello', 'martello_c', 'scalpello')));
  K.martelloFermo = pezzi(A, 'martello', 'scalpello');
  const SDRAIATO = (x, y, z, r) => per(qui(x, y, z, r), M4().makeBasis(V3(0, 0, 1), V3(-1, 0, 0), V3(0, -1, 0)), Rx(-0.14), giu(0, -1.05, -0.42));
  cambia('martelloTerra', A, (x, z, punta) => (g) => { const m = SDRAIATO(x - 0.19, 0.09, z, 0); metti(g, A, 'martello', m); if (punta) metti(g, A, 'scalpello', m); else metti(g, A, 'scalpello', SDRAIATO(x - 0.1, 0.03, z + 0.34, 0.35)); });
  diretto('trapano', A, conPresa('trapano', pezzi(A, 'trapano', 'trapano_c')));
  { const su = per(giu(0, 1.57, 1.405), Rx(-PI / 2)); diretto('trapanoSu', A, conPresa('trapano', pezzi(A, ['trapano', su]), su)); }
  /* la levigatrice premuta contro il muro, con il tubo dell'aspiratore che scende dietro */
  { const m = M4().makeBasis(V3(0, -1, 0), V3(0, 0, -1), V3(1, 0, 0)).setPosition(-0.05, 1.5, 0.52); K.levigaMuro = (g, h) => M.scegli('altri', (q) => { metti(q, 'altri', 'orbitale', m); q.userData.presa = { R: [-0.05, 1.41, 0.45], L: [0.0, 1.62, 0.42], moto: 'spinge' }; }, (q, r) => U.sc(q, r, '#3b4046', 0.13, 0.13, 0.12, -0.05, 1.6, 0.46))(g, h); }
  diretto('avvitatore', A, conPresa('avvitatore', pezzi(A, 'avvitatore')));
  /* la pistola da sola, con il centro del corpo nell'origine: dito = il dito è sul grilletto, nastro = sicura bloccata */
  { const m = giu(-0.1, -1.17, -0.4); K.pistolaChiodi = (dito, nastro) => conPresa('sparachiodi', (g, h) => { metti(g, A, 'sparachiodi', m); U.sc(g, h, dito ? '#e5402e' : '#8a9097', 0.02, 0.036, 0.022, 0, -0.062, -0.085); if (nastro) [-0.15, -0.172].forEach((y, k) => U.sc(g, h, k ? '#f2d21a' : '#1a1c1f', 0.05, 0.02, 0.07, 0, y, 0.052)); }, m); }
  diretto('sparachiodi', A, conPresa('sparachiodi', pezzi(A, 'sparachiodi', 'sparachiodi_c')));
  { const m = giu(-0.1, 0, 0); cambia('motosega', A, (freno) => conPresa('motosega', pezzi(A, ['motosega', m], [freno ? 'frenosu' : 'freno', m]), m)); }
  cambia('motosegaTerra', A, (x, z, r, freno) => K.posto(pezzi(A, 'motosega', freno ? 'frenosu' : 'freno'), x, -0.872, z, r));
  cambia('smeriglio', A, (x, y, z, o) => { o = o || {}; const m = giu(x, y, z), d = !o.disco || /^#[5-9a]/.test(o.disco) ? 'sm_disco' : 'sm_diamante'; return conPresa('smeriglio', pezzi(A, ['smeriglio', m], [d, m], !o.nuda && ['sm_carter', m], o.manico !== false && ['sm_manico', m]), m); });
  cambia('scanalatrice', A, (x, y, z, senza) => { const m = giu(x, y, z); return conPresa('scanalatrice', pezzi(A, ['scanalatrice', m], ['scanalatrice_c', m], ['sc_dischi', m], !senza && ['sc_carter', m]), m); });
  diretto('lancia', A, conPresa('lancia', pezzi(A, 'lancia', 'lancia_c')));
  diretto('cannello', A, conPresa('cannello', pezzi(A, 'cannello', 'cannello_c')));
  diretto('pala', A, conPresa('pala', pezzi(A, 'pala')));
  diretto('rilevatore', A, conPresa('rilevatore', pezzi(A, 'rilevatore')));
  cambia('gas', A, (x, y, z) => pezzi(A, ['rilevatore', per(qui(x, y, z, PI), giu(-0.06, -1.22, -0.48))]));
  diretto('pulsantiera', A, conPresa('pulsantiera', pezzi(A, 'pulsantiera')));
  diretto('radioMano', A, conPresa('radio', pezzi(A, 'radio')));
  diretto('secchioMano', A, conPresa('secchio', pezzi(A, ['secchio', giu(0.3, 0.49, 0.12)], ['manicosu', giu(0.3, 0.49, 0.12)], ['malta', giu(0.3, 0.49, 0.12)])));
  cambia('giubbotto', A, (messo) => (g) => { metti(g, A, 'giubbotto'); if (!messo) g.visible = false; });
  diretto('ventose', A, conPresa('ventose', (g, h) => { K.lastraMano(g, h); [-0.3, 0.3].forEach((x) => metti(g, A, 'ventosa', giu(x, 1.2, 0.365))); }));
  cambia('spingitoio', A, (x, y, z, r) => pezzi(A, ['spingitoio', qui(x, y, z, r)]));
  const TINTE = { '#2b2f34': null, '#22262a': null };
  cambia('secchio', A, (x, z, hex) => { const m = qui(x, 0, z, caso(x + z) * 6); return pezzi(A, ['secchio', m, hex && hex in TINTE ? null : hex], ['manicogiu', m]); });
  K.secchioMalta = (x, z, hex) => M.scegli(A, (g, h) => { K.secchio(x, z, hex)(g, h); metti(g, A, 'malta', giu(x, 0, z)); }, prima.secchio(x, z, hex));
  cambia('estintore', A, (x, z) => pezzi(A, ['estintore', qui(x, 0, z, caso(x * 3 + z) * 1.2 - 0.6)]));

  /* carico appeso: gancio della gru, funi e brache; in cima c'è la gru (M.CIMA = quota del carrello) */
  M.CIMA = M.CIMA || {};
  Object.assign(M.CIMA, { argano: 7.9, tubi: 6.95 });
  /* fune che resta attaccata in alto: si accorcia mentre il carico sale */
  const funeViva = (g, x, y, z, una) => {
    const q = M.pezzo(A, 'fune'), S = CVR.S, v = V3(), w = V3(); q.position.set(x, y, z); q.scale.set(una ? 0.5 : 1, 1, 1); g.add(q);
    const posa = () => { if (!q.parent) return; q.getWorldPosition(v); q.parent.getWorldScale(w); const L = Math.max(0.02, ((M.CIMA[CVR.Cantiere.k] || 17.05) - v.y) / (w.y || 1)); if (Math.abs(q.scale.y - L) > 0.004) q.scale.y = L; };
    posa(); CVR.anima(() => { posa(); return CVR.S === S; });
  };
  K.funeViva = (x, y, z, una) => (g) => funeViva(g, x, y, z, una);
  cambia('appeso', A, (x, y, z, dy, corpo, largo) => (g, h) => {
    corpo(g, h, x, y, z); const Y = y + dy, a = [x, Y - 0.05, z]; metti(g, A, 'bozzello', giu(x, Y, z)); metti(g, A, 'sicura', giu(x, Y, z)); funeViva(g, x, Y + 0.63, z);
    [-1, 1].forEach((s) => { const b = [x + s * largo, y + 0.14, z], d = V3(...a).multiplyScalar(2).sub(V3(...b)); metti(g, A, 'braca', tira(b, a)); metti(g, A, 'bracaocchio', verso(V3(...a), d)); });
  });

  /* ================= oggetti di tutti i cantieri ================= */
  cambia('transenna', R, (xa, za, xb, zb) => (g) => { const L = Math.hypot(xb - xa, zb - za), n = Math.max(1, Math.round(L / 2.05)), r = -Math.atan2(zb - za, xb - xa); for (let k = 0; k < n; k++) { const u = (k + 0.5) / n; metti(g, R, 'transenna', qui(xa + (xb - xa) * u, 0, za + (zb - za) * u, r).multiply(S3(L / n / 1.985, 1, 1))); } });
  cambia('tavolo', R, (x, z, w, y) => { const q = (y || 0.8) + 0.025, c = Math.min(0.18, w * 0.14); return pezzi(R, ['tav_piano', giu(x, q, z).multiply(S3(w, 1, 1))], ...[-1, 1].map((s) => ['tav_gambe', qui(x + s * (w / 2 - c), 0, z, s < 0 ? PI : 0).multiply(S3(1, (q - 0.027) / 1.004, 1))])); });
  cambia('cavalletti', R, (x, z, largo, alto, tavole) => (g, h) => {
    const n = largo > 1.9 ? 3 : 2; for (let k = 0; k < n; k++) metti(g, R, 'cavalletto', giu(x - largo / 2 + 0.2 + (largo - 0.4) * k / (n - 1), 0, z).multiply(S3(1, (alto - 0.0225) / 0.9965, 1)));
    for (let k = 0; k < tavole; k++) { const zt = z - 0.345 + k * 0.23; U.legno(g, h, largo, 0.045, 0.21, x, alto, zt); [-1, 1].forEach((s) => metti(g, R, 'puntale', giu(x + s * (largo / 2 - 0.026), alto, zt))); }
  });
  cambia('quadro', R, (x, z, r) => pezzi(R, ['quadro', qui(x, 0, z, r)]));
  const SACCHI = ['sacco_c', 'sacco_m', 'sacco_i'];
  /* bancale di forati, blocchi di calcestruzzo, scatole di cartone, mucchio di terra */
  diretto('bancaleMattoni', R, pezzi(R, 'mattoni'));
  cambia('blocchi', R, (x, z, nx, ny, nz, y0) => (g) => { const y = y0 || 0; metti(g, R, 'bancale', giu(x, y, z).multiply(S3(nx * 0.42 + 0.06, 1.03, (nz * 0.22 + 0.06) / 0.81))); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) metti(g, R, j === ny - 1 ? 'blocco' : 'blocco_b', qui(x + (i - (nx - 1) / 2) * 0.42 + (caso(i + j * 7 + k * 3) - 0.5) * 0.01, y + 0.22 + j * 0.2, z + (k - (nz - 1) / 2) * 0.22, (caso(i * 5 + j + k * 11) - 0.5) * 0.03)); });
  const cartone = (g, w, h, d, x, y, z, r) => metti(g, R, 'cartone', qui(x, y, z, r).multiply(S3(w, h, d)));
  K.cartoneN = (w, h, d, x, y, z, r) => (g) => cartone(g, w, h, d, x, y, z, r);
  cambia('colli', R, (n, alto) => (g, h) => { K.palletta(g, h); for (let j = 0; j < Math.round((alto || 1.5) / 0.36); j++) for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) cartone(g, 0.535, 0.352, 0.475, (i - 0.5) * 0.55, 0.144 + j * 0.3535, (k - 0.5) * 0.49, (caso(i + j * 3 + k * 7) - 0.5) * 0.03 + (caso(i * 9 + j + k) > 0.5 ? PI : 0)); });
  cambia('mucchioTerra', R, (x, z, s) => (g, h) => {
    const mat = (U._terra = U._terra || new THREE.MeshLambertMaterial({ map: h.TX.terra })), nx = 26, nz = 18, X = 2.35 * s, Z = 1.75 * s, pos = [], uv = [], ix = [];
    const quota = (a, b) => { let y = 0; [[0, 0, 1], [0.9, 0.2, 0.7], [-0.9, -0.1, 0.75], [0.3, 0.6, 0.55]].forEach(([dx, dz, q]) => { const R0 = 1.08 * s * q, r = Math.hypot((a - dx * s) / (R0 * 1.3), (b - dz * s) / R0); if (r < 1) y = Math.max(y, 0.88 * s * q * Math.pow(1 - r * r, 1.25) + 0.04 * s * (1 - r)); }); return y; };
    for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) { const a = -X + 2 * X * i / nx, b = -Z * 0.85 + 2 * Z * k / nz, y = quota(a, b), n = caso(i * 57 + k * 131 + x * 3) - 0.5; pos.push(x + a + (y > 0 ? (caso(i * 91 + k * 17) - 0.5) * 0.07 * s : 0), y > 0.005 ? y + n * 0.11 * s * Math.min(1, y * 3 / s) : -0.05, z + b); uv.push((x + a) / 2.2, (z + b) / 2.2 + y * 0.35); }
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const a = i * (nz + 1) + k, b = a + nz + 1; if (Math.max(pos[a * 3 + 1], pos[b * 3 + 1], pos[a * 3 + 4], pos[b * 3 + 4]) < 0) continue; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ix); q.computeVertexNormals(); g.add(U.mesh(q, mat));
    for (let k = 0; k < 13; k++) { const t = k * 2.4 + x, r = 0.95 + caso(k + z) * 0.35, a = Math.cos(t) * r * 1.75 * s, b = Math.sin(t) * r * 1.15 * s + 0.12 * s, e = (0.035 + caso(k * 3 + 1) * 0.06) * Math.sqrt(s); g.add(U.mesh(new THREE.IcosahedronGeometry(e, 0).scale(1.2, 0.8, 1).rotateY(k).translate(x + a, Math.max(0, quota(a, b)) + e * 0.35, z + b), mat)); }
  });
  /* mucchio di sabbia, segatura o calce: cono con la pendenza naturale, la cima smussata e la superficie granulosa */
  const grana = () => { if (U._grana) return U._grana; const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), d = q.createImageData(128, 128); for (let k = 0; k < 128 * 128; k++) { const v = 205 + caso(k * 1.37) * 50; d.data.set([v, v, v, 255], k * 4); } q.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return (U._grana = t); };
  K.sabbia = (x, z, raggio, alto, hex) => (g, h) => {
    if (!M.attive) return U.geo(g, h, hex, new THREE.ConeGeometry(raggio, alto, 20).translate(x, alto / 2 - 0.02, z));
    const nr = 9, na = 28, pos = [x, alto * 0.95, z], uv = [x * 1.6, z * 1.6], ix = [], onda = (a) => 1 + 0.07 * Math.sin(a * 3 + x) + 0.05 * Math.sin(a * 5 + z * 2);
    for (let i = 1; i <= nr; i++) for (let k = 0; k < na; k++) { const a = k / na * 2 * PI, t = i / nr, r = t * raggio * 1.06 * onda(a), y = i === nr ? -0.02 : alto * (Math.sqrt(Math.pow(1 - t, 2) + 0.006) - 0.05) * (1 + (caso(i * 31 + k * 7 + x) - 0.5) * 0.1), X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; pos.push(X, y, Z); uv.push(X * 1.6, Z * 1.6 + y * 0.8); }
    for (let k = 0; k < na; k++) { const b = 1 + k, c = 1 + (k + 1) % na; ix.push(0, c, b); for (let i = 0; i < nr - 1; i++) { const o = i * na, u = o + na; ix.push(b + o, c + o, b + u, c + o, c + u, b + u); } }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ix); q.computeVertexNormals(); g.add(U.mesh(q, new THREE.MeshLambertMaterial({ map: grana(), color: hex })));
  };
  cambia('sacchi', R, (x, z, n) => (g) => { const t = SACCHI[Math.floor(caso(x * 1.7 + z * 2.3 + n) * 3)]; for (let k = 0; k < n; k++) metti(g, R, t, qui(x + (k % 2) * 0.04, 0.08 + k * 0.1495, z, (caso(k + x * 9) - 0.5) * 0.14 + (k % 2 ? PI : 0))); });
  /* un sacco solo, dove serve: in spalla, in mano, sul banco */
  K.saccoSolo = (x, y, z, r, rx, rz, tipo) => M.scegli(R, (g) => metti(g, R, SACCHI[tipo || 0], qui(x, y, z, r, rx).multiply(Rz(rz || 0))), (g, h) => U.geo(g, h, '#cdc3af', new THREE.CapsuleGeometry(0.13, 0.4, 4, 10).rotateZ(PI / 2).scale(1, 0.62, 1.35).rotateX(rx || 0).rotateY(r || 0).translate(x, y, z)));
  const MISTI = ['coccio1', 'coccio3', 'coccio2', 'coccio5', 'coccio1', 'coccio4', 'coccio3'], GRES = ['coccio4', 'coccio4', 'coccio5', 'coccio4', 'coccio4', 'coccio3', 'coccio4'], CHIARI = ['coccio5', 'coccio3', 'coccio5', 'coccio3', 'coccio5', 'coccio5', 'coccio3'];
  const DI = { clipper: GRES, pavimenti: GRES, ventilata: GRES, tracce: MISTI, controsoffitto: CHIARI, massetto: CHIARI, trapano: CHIARI, vibrare: CHIARI, getto: CHIARI, disarmo: CHIARI, intonaco: CHIARI, intonacatrice: CHIARI, tinta: CHIARI, sabbiare: CHIARI, prefabbricati: CHIARI, interni: CHIARI, soffitti: CHIARI };   // che cosa si rompe in ogni lavoro
  const coccio = (g, k, x, y, z, r) => metti(g, R, (DI[CVR.Cantiere.k] || MISTI)[k % 7], giu(x, y, z).multiply(Ry(k * 1.7)).multiply(Rx((caso(k) - 0.5) * (k % 3 ? 0.7 : 2.4))).multiply(Rz((caso(k + 31) - 0.5) * 0.6)).multiply(S3(r / 0.066, r / 0.066, r / 0.066)));
  cambia('macerie', R, (x, z, n, r) => (g) => { for (let k = 0; k < n; k++) { const q = 0.05 + (k * 7 % 5) * 0.022; coccio(g, k, x + Math.sin(k * 2.4) * r * (0.3 + (k % 4) / 4), 0.02 + q * 0.45 + (k % 3) * 0.02, z + Math.cos(k * 1.7) * r * (0.3 + (k % 5) / 5), q); } });
  const B = (a, b) => [[-a, -b], [a, -b], [-a, b], [a, b]];
  const parapetto = (x, z, y) => pezzi(R, ...[-0.95, 0.95].map((p) => ['tr_montante', giu(x + p, y, z)]), ['tr_lato', giu(x, y, z + 0.42)], ['tr_lato', qui(x, y, z - 0.42, PI)]);
  cambia('parapettoT', R, parapetto);
  cambia('trabattello', R, (x, z, y, o) => (g, h) => {
    o = o || {}; const base = 0.225, n = Math.max(1, Math.round((y - base) / 1.1)), a = (y + 0.03 - base) / n, libere = o.ruote === false;
    [-0.95, 0.95].forEach((p) => { for (let k = 0; k < n; k++) metti(g, R, 'tr_spalla', giu(x + p, base + k * a, z).multiply(S3(1, a, 1))); });
    for (let k = 0; k < n; k++) metti(g, R, 'tr_diag', qui(x, base + k * a + 0.04, z + (k % 2 ? -0.445 : 0.445), k % 2 ? PI : 0).multiply(S3(1, a * 0.86, 1))); metti(g, R, 'tr_piano', giu(x, y + 0.008, z));
    B(0.95, 0.42).forEach(([p, q]) => { const m = qui(x + p, 0, z + q, q < 0 ? PI : 0); metti(g, R, 'tr_ruota', m); metti(g, R, libere ? 'tr_frenosu' : 'tr_frenogiu', m); if (!libere) metti(g, R, 'tr_cuneo', qui(x + p + (p > 0 ? 0.14 : -0.14), 0, z + q, p > 0 ? PI : 0)); }); if (o.parapetto !== false) parapetto(x, z, y)(g, h);
  });
  cambia('scala', R, (x, z, alta, incl) => pezzi(R, ['scala2', giu(x, 0, z).multiply(S3(1, alta / 1.69, (incl || 0.6) / 0.49))]));
  cambia('carriola', R, (x, z, r, carico) => (g, h) => { const m = qui(x, 0, z, r), n = carico === true ? 1 : carico || 0; conPresa('carriola', (q) => metti(q, R, 'carriola', m), m)(g, h); if (n === 1) metti(g, R, 'car_malta', m); else if (n) { const q = new THREE.Group(); q.position.set(x, 0, z); q.rotation.y = r || 0; for (let k = 0; k < n; k++) coccio(q, k, Math.sin(k * 2.4) * (0.24 - k * 0.006), 0.5 + k * (n > 20 ? 0.0105 : 0.016), Math.cos(k * 2.4) * (0.26 - k * 0.006), 0.085 + (k % 3) * 0.016); g.add(q); } });
  cambia('cono', R, (x, z) => pezzi(R, ['cono', giu(x, 0, z)]));
  cambia('boccione', R, (x, z, vuoto) => pezzi(R, ['boccione', giu(x, 0, z)], vuoto ? ['boccione_acqua', per(giu(x + 0.5, 0.135, z + 0.42), Ry(0.7), Rz(PI / 2), giu(0, -1.12, 0))] : ['boccione_acqua', giu(x, 0, z)]));
  cambia('fustini', R, (x, z, n) => (g) => { for (let k = 0; k < n; k++) metti(g, R, 'fustino', qui(x + (k % 3) * 0.37, Math.floor(k / 6) * 0.339, z + (Math.floor(k / 3) % 2) * 0.37, caso(k + x) * 1.6 - 0.8)); });
  cambia('aspiratore', R, (x, z, r) => pezzi(R, ['aspiratore', qui(x, 0, z, r)]));
  cambia('bombola', R, (x, z, giuTerra, carrello) => pezzi(R, ['bombola', giuTerra ? qui(x, 0.152, z, 0.4, PI / 2) : qui(x, 0.016, z, 0.4 * !carrello)], carrello && ['bom_carrello', giu(x, 0, z)]));
  diretto('palletta', R, pezzi(R, ['bancale', S3(1.12, 1.15, 1.18)]));

  /* ================= macchine da muratore e carpentiere ================= */
  K.cuffiaSega = (alta) => pezzi(MU, 'sega_braccio', ['sega_cuffia', alta ? per(giu(0, 1.30, -0.34), Rx(-1.05), giu(0, -1.30, 0.34)) : null]);
  K.coltelloSega = pezzi(MU, 'sega_coltello'); K.lamaSega = pezzi(MU, 'sega_lama');
  cambia('segaBanco', MU, (x, z, r, o) => K.posto((g, h) => { o = o || {}; metti(g, MU, 'sega'); if (!o.senzaLama) metti(g, MU, 'sega_lama', giu(0, 0.86, 0)); if (o.coltello !== false) K.coltelloSega(g); if (o.cuffia !== false) K.cuffiaSega(o.alta)(g); if (o.tavola) U.legno(g, h, o.largo || 0.2, 0.03, o.tavola, o.dx || 0.12, 0.89, o.dz === undefined ? 0.2 : o.dz); }, x, 0, z, r));
  cambia('carterBeton', MU, (chiuso) => pezzi(MU, chiuso ? 'bet_carter' : 'bet_cinghie')); K.cuneiBeton = pezzi(MU, 'bet_cunei');
  cambia('telaioBeton', MU, (x, z, r, o) => K.posto((g, h) => { o = o || {}; metti(g, MU, 'bet_telaio'); metti(g, MU, 'bet_arco', per(giu(0, 0.98, 0), Rx(o.inc === undefined ? 0.9 : o.inc))); if (o.ruote !== false) metti(g, MU, 'bet_ruote'); if (o.cunei !== false) metti(g, MU, 'bet_cunei'); if (o.carter !== null) K.carterBeton(o.carter !== false)(g, h); }, x, 0, z, r));
  cambia('tazza', MU, (piena) => pezzi(MU, 'bet_tazza', piena && 'bet_impasto'));
  K.carterClipper = pezzi(MU, 'clip_carter'); K.discoClipper = pezzi(MU, 'clip_disco'); K.acquaClipper = (si) => pezzi(MU, si ? 'clip_acqua' : 'clip_secca');
  cambia('clipper', MU, (x, z, r, o) => K.posto((g, h) => { o = o || {}; metti(g, MU, 'clip'); if (!o.nuda) metti(g, MU, 'clip_disco', giu(0, 0.98, -0.02)); if (o.acqua !== null) metti(g, MU, o.acqua === false ? 'clip_secca' : 'clip_acqua'); if (o.carter !== false) metti(g, MU, 'clip_carter'); if (o.pezzo) U.sc(g, h, '#d9cfc0', o.pezzo, 0.014, 0.4, o.dx || 0, 0.823, 0.02); }, x, 0, z, r));
  cambia('taglierina', MU, (x, z, acqua) => (g, h) => { K.tavolo(x, z, 1.1, 0.72)(g, h); metti(g, MU, 'tagl', giu(x, 0.745, z)); if (acqua) metti(g, MU, 'tagl_acqua', giu(x, 0.745, z)); });
  cambia('intonacatrice', MU, (x, z, r, o) => { const m = qui(x, 0, z, r); return pezzi(MU, ['into', m], ['into_malta', m], (!o || o.griglia !== false) && ['into_griglia', m]); });
  cambia('sabbiatrice', MU, (x, z, r) => pezzi(MU, ['sabb', qui(x, 0, z, r)]));
  cambia('piega', MU, (x, z, r, o) => { o = o || {}; const m = qui(x, 0, z, r); return pezzi(MU, ['piega', m], ['piega_pedale', m], o.pedale !== false && ['piega_copri', m], o.riparo && ['piega_riparo', m]); });
  cambia('arganoAlto', MU, (x, y, z) => pezzi(MU, ['arg_alto', giu(x, y, z)]));
  cambia('argano', MU, (x, z) => (g, h) => { metti(g, MU, 'arg_basso', giu(x, 0, z)); U.tb(g, h, '#2b2f34', [x, 2.24, z - 1.25], [x, -5.5, z - 1.25], 0.008, 5); });
  cambia('bennetta', MU, () => (g, h) => { metti(g, MU, 'benna_arg'); if (M.ha(A)) funeViva(g, 0, 1.29, 0, true); else U.tb(g, h, '#2b2f34', [0, 1.29, 0], [0, 9, 0], 0.01, 5); });

  /* ================= macchine di servizio ================= */
  K.reattore = (x, z, r) => pezzi(SE, ['reattore', qui(x, 0, z, r)]);
  cambia('compressore', SE, (x, z, r) => pezzi(SE, ['compr', qui(x, 0, z, r)]));
  cambia('generatore', SE, (x, z, r, o) => K.posto((g, h) => { metti(g, SE, 'gener'); if (o && o.fumo) K.nebbia(0.3, 0.75, -0.7, 1.5, 0.9, 1.0, '#8d9196', 18)(g, h); }, x, 0, z, r));
  cambia('saldatrice', SE, (x, z, r) => pezzi(SE, ['sald', qui(x, 0, z, r)]));
  cambia('schermo', SE, (x, z, r) => pezzi(SE, ['schermo', qui(x, 0, z, r)]));
  cambia('braccioAsp', SE, (x, z, xt, yt, zt) => (g) => {
    const a = V3(x, 0.94, z), b = V3(x, Math.max(1.9, yt + 0.75), z), d = V3(xt, yt + 0.27, zt), c = b.clone().lerp(d, 0.55); c.y = Math.max(b.y, d.y) + 0.28; metti(g, SE, 'asp_base', qui(x, 0, z, Math.atan2(xt - x, zt - z)));
    const P = [a, b, c, d]; P.slice(1).forEach((q, i) => metti(g, SE, 'asp_tubo', asse(P[i], q))); [b, c].forEach((q, i) => { const e = asse(P[i], P[i + 2]); e.setPosition(q); const k = V3(0, 0, 1).transformDirection(e); metti(g, SE, 'asp_snodo', (() => { const y = k.clone(), x1 = Math.abs(y.y) > 0.99 ? V3(1, 0, 0) : V3(0, 1, 0).cross(y).normalize(); return M4().makeBasis(x1, y.clone().cross(x1), y).setPosition(q); })()); }); metti(g, SE, 'asp_cappa', giu(xt, yt + 0.02, zt));
  });
  cambia('levigatrice', SE, (x, z, r, sacco) => { const m = qui(x, 0, z, r); return conPresa('levig', pezzi(SE, ['levig', m], sacco && ['levig_sacco', m]), m); });
  cambia('transpallet', SE, (x, z, r, c) => K.insieme(conPresa('transp', pezzi(SE, ['transp', qui(x, 0, z, r)]), qui(x, 0, z, r)), c && K.posto(K.posto(c, 0, 0.12, 0.35), x, 0, z, r)));
  cambia('alzalastre', SE, (x, z, su) => { const q = typeof su === 'number' && su > 0.9 ? su : 1.12; return pezzi(SE, ['alza_base', giu(x, 0, z)], ['alza_palo', giu(x, 0.7, z).multiply(S3(1, Math.max(0.1, q - 0.8), 1))], ['alza_testa', giu(x, q, z)]); });
  cambia('estrattore', SE, (x, z, r) => pezzi(SE, ['estr', qui(x, 0, z, r)]));
  cambia('treppiede', SE, (x, z) => pezzi(SE, ['trepp', giu(x, 0, z)]));
  cambia('manometro', SE, (x, y, z, r, zero, da) => K.posto((g, h) => { if (da !== false) U.tb(g, h, '#5a6067', [0, (da || 0) - y, -0.012], [0, -0.19, -0.005], 0.013, 7); if (da === undefined) U.geo(g, h, '#3a3f45', new THREE.CylinderGeometry(0.13, 0.15, 0.03, 20).translate(0, 0.015 - y, -0.012)); metti(g, SE, 'man_cassa'); metti(g, SE, 'man_lancetta', Rz(zero ? -2.356 : -2.356 - 4.712 * 0.84)); }, x, y, z, r));
  cambia('quadroAperto', SE, (x, z, r, o) => K.posto((g, h) => {
    o = o || {}; metti(g, SE, 'qa_cassa'); if (o.aperto) metti(g, SE, 'qa_dentro'); metti(g, SE, 'qa_sportello', per(giu(0.318, 1.372, 0.118), Ry(o.aperto ? 1.9 : 0)));
    if (o.lucchetto) { metti(g, SE, 'lucchetto', giu(-0.29, 1.352, 0.166)); K.cartello('NON TOCCARE\nlavori in corso', -0.02, 1.13, 0.172, 0, '#b71c1c', 0.32)(g, h); }
  }, x, 0, z, r));

  /* ================= oggetti di una scena sola ================= */
  cambia('bobina', SP, (x, z, r) => pezzi(SP, ['bobina', qui(x, 0, z, r)]));
  cambia('tagliafilo', SP, (x, z, r) => pezzi(SP, ['filo', qui(x, 0, z, r)]));
  cambia('caldaia', SP, (x, z, r) => pezzi(SP, ['caldaia', qui(x, 0, z, r)]));
  cambia('rack', SP, (x, z, r, o) => { const m = qui(x, 0, z, r); return pezzi(SP, ['rack', m], (!o || o.cappucci !== false) && ['rack_cappucci', m]); });
  cambia('cisterna', SP, (x, y, z, r) => pezzi(SP, ['cisterna', qui(x, y, z, r)]));
  cambia('contatore', SP, (x, y, z) => pezzi(SP, ['contatore', giu(x, y, z)]));
  cambia('aste', SP, (x, z, r, n) => (g) => { const m = qui(x, 0, z, r); [-0.7, 0.7].forEach((a) => metti(g, SP, 'asta_cav', per(m, giu(a, 0, 0)))); for (let k = 0; k < (n || 4); k++) metti(g, SP, 'asta_p', per(m, giu(0, 0.55, -0.3 + k * 0.2))); });

  /* ================= attrezzature delle singole scene: le scene le chiamano con K.se, così senza modelli nuovi resta il disegno di prima ================= */
  const AL = 'altri', uno = (n, hex) => (x, z, r, y, k) => { const m = qui(x || 0, y || 0, z || 0, r || 0); if (k) m.multiply(S3(k, k, k)); const fn = pezzi(AL, [n, m, hex]); return PRESE[n] ? conPresa(n, fn, m) : fn; };
  K.tanicaN = uno('tanica'); K.tanicaP = (hex) => pezzi(AL, ['tanica_b', null, hex || '#e9ecee']); K.fustoN = (x, z, r, hex) => pezzi(AL, ['fusto', qui(x, 0, z, r || 0), hex || '#2f62a3']);
  K.stufaN = uno('stufa_e'); K.stufaGas = uno('stufa_g'); K.cannoneN = uno('cannone'); K.piastraN = uno('piastra'); K.fresaN = uno('fresa'); K.vibN = uno('vib'); K.orbitaleN = uno('orbitale'); K.ventilN = uno('ventil');
  K.vibMano = conPresa('vib', pezzi(AL, 'vib_mano')); K.carotaN = (colonna) => (x, z) => pezzi(AL, ['carota', giu(x, 0, z)], colonna && ['carota_col', giu(x, 0, z)]);
  K.monoN = pezzi(AL, 'mono'); K.monoDisco = (riparo) => pezzi(AL, riparo ? 'mono_rip' : 'mono_disco'); K.bombolaAlta = (n, x, z, r) => pezzi(AL, [n, qui(x, 0, z, r || 0)]); K.rastrelliera = uno('bom_rastr'); K.autorespN = pezzi(AL, 'autoresp'); K.parancoN = (x, y, z, r) => pezzi(AL, ['paranco', qui(x, y, z, r || 0)]);
  K.saccoAperto = (x, z, hex) => pezzi(AL, ['saccoap', qui(x, 0, z, caso(x * 5) * 6), hex || '#e8c51a']);
  /* gancio di scorta appeso a una fune: ok = con la sicura */
  K.gancioN = (x, y, z, ok, k) => (g, h) => { const m = giu(x, y, z).multiply(S3(k * 1.15, k, k * 1.15)); metti(g, A, 'bozzello', m.clone().multiply(S3(0.62, 0.62, 0.62))); if (ok) metti(g, A, 'sicura', m.clone().multiply(S3(0.62, 0.62, 0.62))); };
  /* mucchio di macerie: un cono di polvere e calcinacci sotto, i pezzi grossi sopra */
  K.mucchioN = (x, z, n) => (g, h) => {
    const q = new THREE.ConeGeometry(1.12, 0.92, 22, 5), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0.45) continue; const k = 0.9 + caso(Math.round(p.getX(i) * 40) + Math.round(p.getZ(i) * 90) + Math.round(y * 30)) * 0.22; p.setXYZ(i, p.getX(i) * k, y + (k - 1) * 0.3, p.getZ(i) * k); } q.computeVertexNormals(); U.geo(g, h, '#a3907f', q.translate(x, 0.44, z));
    for (let k = 0; k < n * 1.9; k++) { const t = caso(k + 2), a = k * 2.4, r = 1.18 * Math.sqrt(t), y = Math.max(0.04, 0.9 * (1 - r / 1.12)); coccio(g, k, x + Math.sin(a) * r, y + 0.03, z + Math.cos(a) * r, 0.075 + caso(k + 9) * 0.075); }
  };
  cambia('sacco', AL, (x, z, hex, n) => (g) => { for (let k = 0; k < (n || 1); k++) metti(g, AL, 'saccorif', qui(x + k * 0.55, 0, z, caso(k + x) * 6).multiply(S3(1.04, 0.92 + caso(k + 4) * 0.12, 1.04)), hex || '#e8c51a'); });
  K.conca = (g, h, x, y, z) => (M.ha(AL) ? metti(g, AL, 'conca', giu(x, y - 0.64, z)) : prima.conca(g, h, x, y, z));
  /* tubo a soffietto dei ventilatori: anelli larghi e stretti lungo i punti dati */
  K.soffietto = (punti, r, hex) => (g, h) => {
    const c = new THREE.CatmullRomCurve3(punti.map((p) => V3(...p))), L = c.getLength(), n = Math.max(8, Math.round(L / 0.075)), m = 14, pos = [], nor = [], uv = [], ind = [], f = c.computeFrenetFrames(n * 2, false);
    for (let i = 0; i <= n * 2; i++) { const p = c.getPointAt(i / (n * 2)), q = r * (i % 2 ? 1.06 : 0.93), N = f.normals[i], B2 = f.binormals[i]; for (let j = 0; j <= m; j++) { const a = j / m * 2 * PI, x = Math.cos(a), y = Math.sin(a), d = N.clone().multiplyScalar(x).addScaledVector(B2, y); pos.push(p.x + d.x * q, Math.max(0.01, p.y + d.y * q), p.z + d.z * q); nor.push(d.x, d.y, d.z); uv.push(j / m, i / 4); } }
    for (let i = 0; i < n * 2; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; ind.push(a, a + 1, b, b, a + 1, b + 1); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(ind); const P2 = G.toNonIndexed(); P2.computeVertexNormals(); U.geo(g, h, hex || '#e8a21a', P2);
  };
  /* scale di alluminio: due montanti scatolati, pioli ogni ventotto centimetri, piedini di gomma */
  const scalaTra = (g, a, b, o) => {   // da a (piede) a b (cima), nel piano che contiene x
    o = o || {}; const A_ = V3(...a), B_ = V3(...b), L = A_.distanceTo(B_), d = B_.clone().sub(A_).normalize(), x = o.x || V3(1, 0, 0), z = x.clone().cross(d).normalize(), R_ = M4().makeBasis(x, d, z), in2 = (p) => p.clone().addScaledVector(d, 0); void in2;
    [-1, 1].forEach((s) => { metti(g, R, 'sc_mont', R_.clone().setPosition(A_.clone().addScaledVector(x, s * 0.2)).multiply(S3(1, L, 1))); if (!o.nudi) metti(g, R, 'sc_piede', M4().makeBasis(x, V3(0, 1, 0), x.clone().cross(V3(0, 1, 0))).setPosition(A_.clone().addScaledVector(x, s * 0.2))); });
    for (let y = 0.28, k = 0; y < L - 0.05; y += 0.28, k++) { const p = A_.clone().addScaledVector(d, y); if ((o.rotti || []).includes(k)) metti(g, R, 'sc_piolo', R_.clone().setPosition(p.clone().addScaledVector(d, -0.08)).multiply(Rz(0.62))); else metti(g, R, 'sc_piolo', R_.clone().setPosition(p)); }
  };
  K.scalaTra = (a, b, o) => M.scegli(R, (g) => scalaTra(g, a, b, o), () => {});
  cambia('scalaMuro', R, (x, zm, alta, o) => (g, h) => {
    o = o || {}; if (o.hex) return prima.scalaMuro(x, zm, alta, o)(g, h);   // le scale di legno restano disegnate com'erano
    const p = o.piede || alta / 4, q = (y) => zm + p * (1 - y / alta) + 0.06, su = o.sporge ? alta + 1 : alta; scalaTra(g, [x, o.pietre ? 0.1 : 0, q(0)], [x, su, q(su)], { rotti: o.rotti, nudi: o.nudi });
    if (o.legata) { U.tb(g, h, '#e8571a', [x - 0.24, alta - 0.35, q(alta - 0.35) + 0.04], [x + 0.24, alta - 0.35, q(alta - 0.35) + 0.04], 0.012); U.tb(g, h, '#e8571a', [x + 0.2, alta - 0.35, q(alta - 0.35)], [x + 0.42, alta - 0.2, zm + 0.02], 0.01); U.geo(g, h, '#8a9097', new THREE.TorusGeometry(0.03, 0.008, 6, 14).translate(x + 0.42, alta - 0.2, zm + 0.03)); }
    if (o.pietre) [-0.2, 0.2].forEach((a) => U.sc(g, h, '#a59d90', 0.2, 0.12, 0.22, x + a, 0.06, q(0)));
  });
  /* nella buca vera la scala sta sul fondo e si appoggia al bordo più vicino a chi guarda: orlo = z del bordo */
  cambia('scalaFossa', R, (x, z, su, legata, orlo, nuda) => (g, h) => {
    const P = K.fonda(), e = orlo === undefined ? z + 0.23 : orlo, [y0, z0] = nuda ? [0.06, e - 0.03] : [0.41, e - 0.1], f = (y) => [x, y, z0 + (y - y0) * 0.27]; if (P) scalaTra(g, f(-P + 0.02), f(su), {}); else scalaTra(g, [x, -0.25, z + 0.12], [x, su, z - 0.12 - su * 0.22], { nudi: true });
    if (legata) { const q = P ? e + 0.13 : z - 0.02, y = P ? 0.2 : 0.1; U.tb(g, h, '#1a1c1f', [x - 0.34, y, q], [x + 0.34, y, q], 0.02); [-0.36, 0.36].forEach((a) => U.tb(g, h, '#8a9097', [x + a, 0, q], [x + a, y + 0.12, q], 0.02)); if (P) [-0.2, 0.2].forEach((a) => U.tb(g, h, '#e8571a', [x + a, y, q], f(0.5).map((v, k) => v + (k ? 0 : a)), 0.01)); }
  });
  cambia('scalaStesa', R, (xa, za, xb, zb, y) => (g) => { const ux = xb - xa, uz = zb - za, L = Math.hypot(ux, uz); scalaTra(g, [xa, y || 0.05, za], [xb, y || 0.05, zb], { x: V3(-uz / L, 0, ux / L), nudi: true }); });

  /* ================= buche vere =================
     Pareti e fondo stanno davvero sotto terra. Il terreno si disegna per ultimo: un coperchio invisibile gli toglie i punti dell'apertura,
     così quando la buca sparisce (tavole, coperchi) il terreno torna da solo. PROF = quanto è profonda in ogni scena; dove manca resta quella di prima. */
  M.PROF = { acciaio: 3.1, ascensore: 0.97, cassone: 1.5, frana: 1.15, gas: 0.95, guida: 1.7, miniescavatore: 1.4, percorsi: 1.9, scala: 2.2, serbatoio: 1.6, sottomurazione: 1.3, tettolegno: 2.9, tubi: 1.2, xlam: 2.9 };
  const fondaQui = () => (M.attive && M.PROF[CVR.Cantiere.k]) || 0; K.fonda = fondaQui;
  /* quello che sta dentro la buca: con le buche vere scende di dy */
  K.inFossa = (fn, dy) => (g, h) => (fondaQui() ? K.posto(fn, 0, dy, 0) : fn)(g, h);
  /* giù e su dalla scala della buca (x della scala, z del bordo): si gira di fianco alla scala e scende guardandola */
  K.scendi = (p, x, orlo) => { const P = fondaQui(), v = (a, y, z, q) => p.push(Object.assign({ tipo: 'vai', a: V3(a, y, z) }, q)); v(x + 0.52, 0, orlo + 0.34, { vel: 1.2 }); v(x, -0.04, orlo - 0.5, { vel: 0.9, posa: 'arrampica', verso: 0 }); v(x, -P, orlo - 0.82, { vel: 0.7, posa: 'arrampica', verso: 0 }); };
  K.risali = (p, x, orlo) => { const P = fondaQui(), v = (a, y, z, q) => p.push(Object.assign({ tipo: 'vai', a: V3(a, y, z) }, q)); v(x, -P, orlo - 0.82, { vel: 1.1 }); v(x, -0.04, orlo - 0.5, { vel: 0.75, posa: 'arrampica', verso: 0 }); v(x + 0.52, 0, orlo + 0.34, { vel: 0.9, posa: 'arrampica', verso: 0 }); };
  const velo = new THREE.MeshBasicMaterial({ colorWrite: false }), TERRA = ['#7a5f40', '#6b5236'], matBuca = {};
  const ultima = () => {   // tutto quello che fa da pavimento va disegnato dopo i coperchi
    const S = CVR.S; if (!S || !S.h) return false;
    const guarda = (m, dentro) => {
      if (m.isMesh && m.renderOrder !== 2 && m.renderOrder !== 1 && !m.material.transparent && !m.isSkinnedMesh && !m.userData.visto && m.geometry.attributes.position) {
        m.userData.visto = true; const p = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : p.count, V = [V3(), V3(), V3()]; let area = 0, basso = 9; if (n < 400000) { m.updateWorldMatrix(true, false);
          for (let i = 0; i < n; i += 3) { V.forEach((q, k) => q.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(m.matrixWorld)); const [a, b, c] = V, y0 = Math.min(a.y, b.y, c.y); basso = Math.min(basso, y0); if (y0 > -0.1 && Math.max(a.y, b.y, c.y) < 0.07 && area < 99) area += Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)) / 2; }
          if (area >= 5 && (!dentro || basso > -0.12)) m.renderOrder = 2; } }
      if (!dentro && m.type === 'Group') m.traverse((q) => { if (q !== m) guarda(q, true); });
    };
    S.h.root.children.forEach((m) => guarda(m, false));
    return false;
  };
  /* il corpo dell'edificio sotto il tetto piano: si apre solo sotto la buca */
  const apriSotto = (x0, x1, z0, z1) => { const S = CVR.S; S.h.root.children.forEach((m) => {
    if (!m.isMesh || m.geometry.index || m.material.transparent) return; const g = m.geometry, A = ['position', 'normal', 'uv', 'color'].filter((n) => g.attributes[n]), p = g.attributes.position, tocca = []; if (p.count > 200000) return;
    for (let i = 0; i < p.count; i += 3) { const y = [0, 1, 2].map((k) => p.getY(i + k)); if (Math.max(...y) > -0.2 || Math.min(...y) < -0.5 || g.attributes.normal.getY(i) < 0.9) continue; const X = [0, 1, 2].map((k) => p.getX(i + k)), Z = [0, 1, 2].map((k) => p.getZ(i + k)); if (Math.max(...X) > x0 && Math.min(...X) < x1 && Math.max(...Z) > z0 && Math.min(...Z) < z1) tocca.push(i); }
    if (!tocca.length) return; const fuori = new Set(tocca), nuovi = Object.fromEntries(A.map((n) => [n, []])), dim = Object.fromEntries(A.map((n) => [n, g.attributes[n].itemSize])), leggi = (n, i) => { const q = g.attributes[n], o = []; for (let k = 0; k < q.itemSize; k++) o.push(q.array[i * q.itemSize + k]); return o; };
    for (let i = 0; i < p.count; i += 3) if (!fuori.has(i)) A.forEach((n) => { for (let k = 0; k < 3; k++) nuovi[n].push(...leggi(n, i + k)); });
    const taglia = (pol, asse, lim, sotto) => { const o = [], d = (v) => (v.position[asse] - lim) * (sotto ? 1 : -1); pol.forEach((a, i) => { const b = pol[(i + 1) % pol.length], da = d(a), db = d(b); if (da <= 0) o.push(a); if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const t = da / (da - db); o.push(Object.fromEntries(A.map((n) => [n, a[n].map((q, k) => q + (b[n][k] - q) * t)]))); } }); return o; };
    tocca.forEach((i) => { const T = [0, 1, 2].map((k) => Object.fromEntries(A.map((n) => [n, leggi(n, i + k)]))), met = taglia(taglia(T, 0, x0, false), 0, x1, true); [taglia(T, 0, x0, true), taglia(T, 0, x1, false), taglia(met, 2, z0, true), taglia(met, 2, z1, false)].forEach((q) => { for (let k = 1; k < q.length - 1; k++) [q[0], q[k], q[k + 1]].forEach((v) => A.forEach((n) => nuovi[n].push(...v[n]))); }); });
    const G = new THREE.BufferGeometry(); A.forEach((n) => G.setAttribute(n, new THREE.Float32BufferAttribute(nuovi[n], dim[n]))); m.geometry.dispose(); m.geometry = G;
  }); return false; };
  const fossa = (w, d, su, giu_, hex, terra) => {
    const pos = [], uv = [], col = [], ix = [], t = new THREE.Color(terra ? '#ffffff' : hex), H = su + giu_, S_ = terra ? 1.9 : 2, mosso = terra ? 0.055 : 0, n3 = (a, b, c) => caso(a * 7.3 + b * 3.1 + c * 11.7) - 0.5;
    const punto = (x, y, z, u, v, k) => { pos.push(x, y, z); uv.push(u / S_, v / S_); col.push(t.r * k, t.g * k, t.b * k); return pos.length / 3 - 1; };
    const ombra = (q) => 1 - 0.62 * Math.pow(Math.min(1, q / Math.max(1.2, giu_)), 0.75);
    [[0, -d / 2, 1, 0, w, 0, 1], [0, d / 2, -1, 0, w, 0, -1], [-w / 2, 0, 0, -1, d, 1, 0], [w / 2, 0, 0, 1, d, -1, 0]].forEach(([cx, cz, ax, az, L, nx, nz], f) => {   // ax, az = verso lungo la parete; nx, nz = verso l'interno
      const nu = Math.max(2, Math.ceil(L / 0.45)), nv = Math.max(3, Math.ceil(H / 0.45)), b = pos.length / 3;
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const a = (i / nu - 0.5) * (L + 0.02), q = (H + 0.03) * j / nv, e = j === 0 || j === nv || i === 0 || i === nu ? 0 : n3(i + f * 31, j, f) * mosso, ang = 1 - 0.28 * Math.exp(-Math.min(i / nu, 1 - i / nu) * L / 0.3); punto(cx + ax * a + nx * e, su - q, cz + az * a + nz * e, a + f * 1.7, q, ombra(Math.max(0, q - su)) * ang); }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = b + i * (nv + 1) + j, c = a + nv + 1; ix.push(a, a + 1, c, c, a + 1, c + 1); }
    });
    const nx = Math.max(2, Math.ceil(w / 0.5)), nz = Math.max(2, Math.ceil(d / 0.5)), b = pos.length / 3; for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) { const x = (i / nx - 0.5) * (w + 0.1), z = (k / nz - 0.5) * (d + 0.1), bordo = Math.max(0, Math.min(w / 2 - Math.abs(x), d / 2 - Math.abs(z))), e = bordo < 0.01 ? 0 : n3(i, k, 5) * mosso * 0.9; punto(x, -giu_ + e, z, x, z, ombra(giu_) * (0.72 + 0.28 * Math.min(1, bordo / 0.45))); }
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const a = b + i * (nz + 1) + k, c = a + nz + 1; ix.push(a, a + 1, c, c, a + 1, c + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  };
  K.buca = (x, z, w, d, o) => (g, h) => {
    const P = fondaQui(); o = o || {}; if (!P) return prima.buca(x, z, w, d, o)(g, h);
    const y = o.y || 0.014, hex = o.parete || '#8b8880', terra = TERRA.includes(hex), tipo = (terra ? 't' : 'c') + CVR.Cantiere.k; if (!matBuca[tipo]) matBuca[tipo] = new THREE.MeshLambertMaterial({ map: terra ? h.TX.terra : K.cemento(h), vertexColors: true });
    const m = new THREE.Mesh(fossa(w, d, y, o.fonda || P, hex, terra), matBuca[tipo]); m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true; m.userData.intero = m.userData.fossa = true; g.add(m);
    const c = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), velo); c.position.set(x, y, z); c.renderOrder = 1; c.userData.intero = true; c.userData.buca = [w / 2, d / 2]; g.add(c);
    if (o.bordo !== false) { const b = o.bordo || '#c9c5bb'; [[w + 0.16, 0.08, x, z - d / 2 - 0.04], [w + 0.16, 0.08, x, z + d / 2 + 0.04]].forEach(([a, e, f, i]) => U.sc(g, h, b, a, 0.05, e, f, 0.025, i)); [-1, 1].forEach((s) => U.sc(g, h, b, 0.08, 0.05, d, x + s * (w / 2 + 0.04), 0.025, z)); }
    const tetto = CVR.Cantiere.k === 'acciaio' || CVR.Cantiere.k === 'xlam' || CVR.Cantiere.k === 'tettolegno'; CVR.anima(() => { if (tetto) apriSotto(x - w / 2, x + w / 2, z - d / 2, z + d / 2); return ultima(); });
  };
  /* bocca del pozzetto: il pozzo scende davvero, con i gradini di ferro */
  K.bocca = (x, z, aperta) => (g, h) => {
    if (!M.attive || !aperta) return prima.bocca(x, z, aperta)(g, h); const F = -2.3, N = 24, pos = [], col = [], uv = [], ix = [], R0 = 0.56;
    for (let j = 0; j <= 6; j++) for (let i = 0; i <= N; i++) { const a = i / N * PI * 2, y = 0.4 + (F - 0.4) * j / 6, k = [0.92, 0.66, 0.46, 0.32, 0.22, 0.14, 0.08][j]; pos.push(Math.cos(a) * R0, y, Math.sin(a) * R0); col.push(k, k * 0.98, k * 0.94); uv.push(i / N * 3.5, y); }
    for (let j = 0; j < 6; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    const c0 = pos.length / 3; pos.push(0, F, 0); col.push(0.05, 0.05, 0.06); uv.push(0, 0); for (let i = 0; i <= N; i++) { const a = i / N * PI * 2; pos.push(Math.cos(a) * R0, F, Math.sin(a) * R0); col.push(0.04, 0.04, 0.05); uv.push(Math.cos(a), Math.sin(a)); } for (let i = 0; i < N; i++) ix.push(c0, c0 + 2 + i, c0 + 1 + i);
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ix); q.computeVertexNormals();
    const tipo = 'p' + CVR.Cantiere.k; if (!matBuca[tipo]) matBuca[tipo] = new THREE.MeshLambertMaterial({ map: K.cemento(h), vertexColors: true }); const m = new THREE.Mesh(q, matBuca[tipo]); m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true; m.userData.intero = true; g.add(m);
    U.geo(g, h, '#a5a29a', new THREE.CylinderGeometry(0.75, 0.75, 0.4, 28, 1, true).translate(x, 0.2, z)); U.geo(g, h, '#8f8c84', new THREE.RingGeometry(0.55, 0.75, 28).rotateX(-PI / 2).translate(x, 0.4, z));
    for (let k = 0; k < 6; k++) { const y = 0.18 - k * 0.3; U.tb(g, h, k < 3 ? '#8a9097' : '#4b5056', [x - 0.15, y, z - 0.44], [x + 0.15, y, z - 0.44], 0.014); [-0.15, 0.15].forEach((d) => U.tb(g, h, k < 3 ? '#8a9097' : '#4b5056', [x + d, y, z - 0.44], [x + d, y, z - 0.54], 0.012)); }
    [-0.16, 0.16].forEach((d) => U.tb(g, h, '#c9cdd1', [x + d, 0.1, z - 0.45], [x + d, 1.2, z - 0.55], 0.018)); [0.6, 0.85, 1.1].forEach((y) => U.tb(g, h, '#c9cdd1', [x - 0.16, y, z - 0.52], [x + 0.16, y, z - 0.52], 0.014));
    const c = new THREE.Mesh(new THREE.CircleGeometry(R0, N).rotateX(-PI / 2), velo); c.position.set(x, 0.396, z); c.renderOrder = 1; c.userData.intero = true; g.add(c); CVR.anima(ultima);
  };
  /* armatura: tavole fino in fondo, correnti e puntoni */
  K.armaScavo = (x, z, w, d, dove) => (g, h) => {   // dove = x dei puntoni, lontano da chi ci lavora in mezzo
    const P = fondaQui(); if (!P) return prima.armaScavo(x, z, w, d)(g, h); const n = Math.round(w / 0.25), H = P + 0.39, yc = (0.41 - P + 0.02) / 2;
    for (let k = 0; k < n; k++) [-1, 1].forEach((s) => U.legno(g, h, w / n - 0.012, H, 0.05, x - w / 2 + (k + 0.5) * w / n, yc + (caso(k * 3 + s) - 0.5) * 0.05, z + s * (d / 2 - 0.03)));
    const Y = d > 2.2 ? [0.2] : [0.2, -P * 0.55], X = dove || [x - 0.3 * w, x + 0.3 * w]; Y.forEach((y) => { [-1, 1].forEach((s) => U.legno(g, h, w, 0.13, 0.08, x, y, z + s * (d / 2 - 0.095))); X.forEach((a) => { U.tb(g, h, '#c62828', [a, y, z - d / 2 + 0.13], [a, y, z + d / 2 - 0.13], 0.036); [-1, 1].forEach((s) => U.tb(g, h, '#8a9097', [a, y, z + s * (d / 2 - 0.17)], [a, y, z + s * (d / 2 - 0.135)], 0.07)); }); });
  };

  /* ================= getti, vapori e cose perse a terra ================= */
  /* gocce o granelli: punti piccoli al posto delle palline */
  const gocce = (g, ps, hex, lato, op) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); const m = new THREE.Points(q, new THREE.PointsMaterial({ map: K.sfumo(), color: hex, size: lato, transparent: true, opacity: op, depthWrite: false })); m.renderOrder = 3; g.add(m); };
  const getto = (a, b, n, largo, su) => { const ps = []; for (let k = 0; k < n; k++) { const t = Math.pow(caso(k + 0.5), 0.8), w = (0.03 + t) * largo, q = (i) => caso(k * 3.7 + i) - 0.5; ps.push(a[0] + (b[0] - a[0]) * t + q(1) * w, a[1] + (b[1] - a[1]) * t + Math.sin(t * PI) * (su || 0) + q(2) * w, a[2] + (b[2] - a[2]) * t + q(3) * w); } return ps; };
  K.gettoFine = (a, b, o) => (g) => { o = o || {}; gocce(g, getto(a, b, o.n || 420, o.largo || 0.5, o.su || 0), o.hex || '#e6f4f9', o.lato || 0.045, 0.85); gocce(g, getto(a, b, 46, (o.largo || 0.5) * 0.8, o.su || 0), o.nube || '#e9f2f5', 0.55, 0.22); };
  K.spruzzo = (a, b, n) => (g, h) => (M.attive ? K.gettoFine(a, b, { n: (n || 26) * 14, largo: 0.9, su: 0.8 })(g, h) : prima.spruzzo(a, b, n)(g, h));
  cambia('saccoScritto', AL, (x, y, z, r, testo, hex) => K.insieme(K.posto(pezzi(AL, ['saccorif', null, '#ddd2b8']), x, y, z, r), K.posto(K.cartello(testo, 0, 0.3, 0.27, 0, hex, 0.36), x, y, z, r)));
  /* l'elmetto perso a terra dopo un incidente: quello vero al posto della mezza sfera */
  const geo0 = U.geo; U.geo = (g, h, hex, q) => {
    const p = q.parameters; if (!(M.dpiNuovi && q.type === 'SphereGeometry' && p && p.thetaLength < 1.6 && p.radius > 0.14 && p.radius < 0.165 && (hex === '#f2c200' || hex === '#f07a1e'))) return geo0(g, h, hex, q);
    q.computeBoundingBox(); const c = q.boundingBox.getCenter(V3()); M.appoggia([hex === '#f2c200' ? 'elmettoG' : 'elmettoA'], c.x, q.boundingBox.min.y - 0.02, c.z, [0.12, c.x * 7 + c.z * 3, 0.5])(g);
  };

  /* ================= i cantieri di prima: carriola, sega, betoniera e bancali nuovi al posto di quelli disegnati nel modello di allora ================= */
  const rifai = (k, pacchi, tagli, fa) => { const v = M.ARREDO[k], t = M.TAGLI[k] || []; Object.defineProperty(M.TAGLI, k, { get: () => (pacchi.every((p) => M.ha(p)) ? t.concat(tagli) : t), configurable: true }); M.ARREDO[k] = (g, h) => { if (v) v(g, h); if (pacchi.every((p) => M.ha(p))) { const q = new THREE.Group(); fa(q, h); g.add(q); CVR.fondi(q); } }; };
  rifai('solaio', [R, MU], [[2.4, 4.14, -0.06, 0.72, 7.38, 8.86], [4.5, 6.05, -0.1, 1.35, 8.5, 9.8]], (g, h) => { K.carriola(3.44, 7.97, 2.197, 0)(g, h); K.segaBanco(5.2, 9.0, 0, { cuffia: false, tavola: 1.2, dz: -0.1 })(g, h); });
  rifai('trincea', [R], [[1.7, 3.26, -0.06, 0.72, 7.9, 9.56]], (g, h) => { K.carriola(2.63, 8.56, 2.404, 0)(g, h); });
  rifai('copertura', [R, MU], [[3.5, 4.93, -0.06, 0.72, 8.95, 10.74], [4.86, 6.3, -0.06, 1.65, 10.35, 11.8], [6.78, 9.25, -0.06, 1.3, 8.4, 11.05]], (g, h) => {
    K.carriola(4.37, 9.71, 2.602, 1)(g, h); K.posto(K.insieme(K.telaioBeton(0, 0, 0, { inc: 0.85 }), K.posto(K.tazza(true), 0, 0.98, 0, 0, 0.85)), 5.6, 0, 11.05, 0.69)(g, h);
    K.posto(K.bancaleMattoni, 7.35, 0, 9.0, 0.04)(g, h); K.posto(K.bancaleMattoni, 8.6, 0, 8.98, -0.03)(g, h); K.posto(K.blocchi(0, 0, 2, 3, 4), 7.9, 0, 10.4, 0.06)(g, h); K.sabbia(9.8, 11.55, 1.2, 0.86, '#d2be93')(g, h);
  });

  /* ================= quali pacchi servono in ogni scena (elenco fatto leggendo le scene) ================= */
  const SENZA = { arredi: 'acciaio battipalo furgone polipo xlam strada ple scuola', attrezzi: 'autogru battipalo caldo carrello clipper controsoffitto escavatore fibra folgorato fotovoltaico galleria getto lampioni pali polipo scala soffitti sottotetto telescopico solaio copertura trincea strada ple scuola' }, CON = { muratore: 'argano betoniera clipper ferro gruatorre intonacatrice pavimenti sabbiare sega ventilata solaio copertura', servizi: 'acciaio ascensore braccia castello controsoffitto elettrico folgorato frana fuoco gas generatore intonacatrice intonaco lastre martello materiali nonrisponde parquet pavimenti pozzetto resina saldatura schiuma serbatoio sparachiodi tuttifuori vibrare', speciali: 'abbattere batterie caldaia fibra gas pali ponte serbatoio', altri: 'amianto ascensore carrello cavalletti fibra folgorato fuoco generatore gru guano motosega muschi nonrisponde pozzetto resina rullo sabbiare saldatura schiuma sisma smerigliatrice tinta tuttifuori vibrare' }, sta = (l, k) => l.split(' ').includes(k);
  const grandi = M.servono; M.servono = () => { const k = CVR.Cantiere.k; return grandi().concat(Object.keys(SENZA).filter((p) => !sta(SENZA[p], k)), Object.keys(CON).filter((p) => sta(CON[p], k))); };
})();
