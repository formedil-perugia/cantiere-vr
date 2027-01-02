/* Cantiere VR · Percorsi. Chi cammina gira intorno a macchine, oggetti, buche e persone: nessuno passa dentro niente.
   La pianta si ricava da quello che c'è davvero in scena in quel momento, tra 30 centimetri e un metro e 60 da terra:
   più in basso si scavalca, più in alto ci si passa sotto. Poi si cerca la strada più corta (A*) e la si raddrizza.
   Se la linea dritta è libera non si calcola niente. */
(function () {
  'use strict';
  const CVR = window.CVR, THREE = window.THREE, S = (CVR.Strada = { spenta: false, chiusi: [] });
  const Q = 0.15, L = 15, N = Math.round(2 * L / Q), NN = N * N, DA = 0.3, A = 1.6;   // lato della casella, mezza pianta, fascia che conta
  const DURO = 3, STRETTO = 2, VICINO = 1, COSTO = [1, 2.2, 7, 60];
  const cas = (v) => Math.floor((v + L) / Q), met = (i) => (i + 0.5) * Q - L, dentro = (i, k) => i >= 0 && k >= 0 && i < N && k < N;
  const giri = (r) => { const o = [], m = Math.ceil(r / Q); for (let i = -m; i <= m; i++) for (let k = -m; k <= m; k++) if (Math.hypot(i, k) * Q <= r) o.push([i, k]); return o; }, CORPO = giri(0.27), LARGO = giri(0.5);

  /* ---------- le caselle occupate da un oggetto: si calcolano una volta sola, finché non si sposta ---------- */
  const note = new WeakMap(), segno = new Uint8Array(NN), bb = new THREE.Box3(), mi = new THREE.Matrix4(), mw = new THREE.Matrix4();
  function taglia(p, y, su) {   // parte del poligono sopra (su) o sotto una quota
    const o = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], da = su ? a[1] - y : y - a[1], db = su ? b[1] - y : y - b[1]; if (da >= 0) o.push(a); if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t]); } } return o;
  }
  function riempi(p, l, pieno) {
    const n = p.length; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, ar = 0;
    for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]); z0 = Math.min(z0, a[2]); z1 = Math.max(z1, a[2]); ar += a[0] * b[2] - b[0] * a[2]; }
    if (x1 < -L || x0 > L || z1 < -L || z0 > L) return; const metti = (i, k) => { if (dentro(i, k)) { const c = i * N + k; if (!segno[c]) { segno[c] = 1; l.push(c); } } };
    if (pieno !== 'dentro') for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], dx = b[0] - a[0], dz = b[2] - a[2], m = Math.min(600, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / (Q * 0.6))) || 1; for (let j = 0; j <= m; j++) metti(cas(a[0] + dx * j / m), cas(a[2] + dz * j / m)); }
    if (Math.abs(ar) < Q * Q * 0.5 && pieno !== 'dentro') return;
    for (let i = Math.max(0, cas(x0)), fi = Math.min(N - 1, cas(x1)); i <= fi; i++) { const x = met(i); let lo = 1e9, hi = -1e9; for (let j = 0; j < n; j++) { const a = p[j], b = p[(j + 1) % n]; if ((a[0] <= x) === (b[0] <= x)) continue; const z = a[2] + (b[2] - a[2]) * (x - a[0]) / (b[0] - a[0]); lo = Math.min(lo, z); hi = Math.max(hi, z); } for (let k = Math.max(0, cas(lo)), fk = Math.min(N - 1, cas(hi)); k <= fk; k++) metti(i, k); }
  }
  /* il cavo della linea vita attraversa i tetti da una parte all'altra: ci si passa sotto, altrimenti per spostarsi di due metri se ne farebbero venti. I paletti restano ostacoli */
  function cavo() {
    const f = [CVR.S && CVR.S.lineaVita].concat((CVR.S && CVR.S.cavi) || []).filter((v) => v && v.a && v.b).map(({ a, b }) => { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L2 = dx * dx + dy * dy + dz * dz; return L2 < 1 ? null : (x, y, z) => { const t = ((x - a.x) * dx + (y - a.y) * dy + (z - a.z) * dz) / L2; return t > -0.02 && t < 1.02 && Math.hypot(x - a.x - t * dx, y - a.y - t * dy, z - a.z - t * dz) < 0.03; }; }).filter(Boolean);
    return f.length ? (x, y, z) => f.some((q) => q(x, y, z)) : null;
  }
  /* y = quota del pavimento; piano = true: le caselle dove c'è da appoggiare i piedi */
  function caselle(o, y, piano) {
    const chiave = (piano ? 'p' : 'o') + y.toFixed(1), e = o.matrixWorld.elements; let m = note.get(o); if (!m) note.set(o, (m = {})); const gia = m[chiave]; if (gia && gia.v.every((v, i) => Math.abs(v - e[i]) < 1e-3)) return gia.l;
    const g = o.geometry, p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, l = [], y0 = piano ? y - 0.3 : y + DA, y1 = piano ? y + 0.14 : y + A, quante = o.isInstancedMesh ? o.count : 1, filo = piano ? null : cavo(); if (!g.boundingBox) g.computeBoundingBox();
    for (let q = 0; q < quante; q++) {
      const M = o.isInstancedMesh ? (o.getMatrixAt(q, mi), mw.multiplyMatrices(o.matrixWorld, mi)) : o.matrixWorld; bb.copy(g.boundingBox).applyMatrix4(M); if (bb.max.y < y0 || bb.min.y > y1 || bb.max.x < -L || bb.min.x > L || bb.max.z < -L || bb.min.z > L) continue;
      const w = M.elements, c = p.count, X = new Float32Array(c), Y = new Float32Array(c), Z = new Float32Array(c); for (let i = 0; i < c; i++) { const a = p.getX(i), b = p.getY(i), d = p.getZ(i); X[i] = w[0] * a + w[4] * b + w[8] * d + w[12]; Y[i] = w[1] * a + w[5] * b + w[9] * d + w[13]; Z[i] = w[2] * a + w[6] * b + w[10] * d + w[14]; }
      for (let i = 0; i < n; i += 3) {
        const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, d = ix ? ix.getX(i + 2) : i + 2, lo = Math.min(Y[a], Y[b], Y[d]), hi = Math.max(Y[a], Y[b], Y[d]); if (hi < y0 || lo > y1 || (filo && filo(X[a], Y[a], Z[a]) && filo(X[b], Y[b], Z[b]) && filo(X[d], Y[d], Z[d]))) continue;
        let P = [[X[a], Y[a], Z[a]], [X[b], Y[b], Z[b]], [X[d], Y[d], Z[d]]];
        if (piano) { const ux = P[1][0] - P[0][0], uy = P[1][1] - P[0][1], uz = P[1][2] - P[0][2], vx = P[2][0] - P[0][0], vy = P[2][1] - P[0][1], vz = P[2][2] - P[0][2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (Math.abs(ny) < 0.6 * Math.hypot(nx, ny, nz)) continue; }
        if (lo < y0) P = taglia(P, y0, true); if (hi > y1 && P.length) P = taglia(P, y1, false); if (P.length > 2) riempi(P, l, piano ? 'dentro' : '');
      }
    }
    for (let i = 0; i < l.length; i++) segno[l[i]] = 0; m[chiave] = { v: Array.from(e), l: Int32Array.from(l) }; return m[chiave].l;
  }

  /* ---------- la pianta di adesso ---------- */
  const fuori = (o) => !o.visible || o.isLight || o.isSprite || o.isPoints || o.isLine || (o.userData && o.userData.passa);
  const velo = (m) => m && (m.visible === false || m.colorWrite === false || m.opacity === 0 || (m.transparent && !/vetro/.test(m.name || '') && (m.opacity < 0.5 || m.blending === THREE.AdditiveBlending)));   // le zone da toccare non si vedono: ci si passa
  let inBuca = [];
  function inScena() {
    inBuca = []; const no = new Set(), l = []; CVR.operai.forEach((o) => no.add(o.g)); if (CVR.segnali) CVR.segnali.forEach((s) => no.add(s.el.object3D)); if (CVR.pannelli) CVR.pannelli.forEach((p) => p.el && no.add(p.el.object3D)); const rig = document.getElementById('rig'); if (rig) no.add(rig.object3D);
    const giro = (o) => { if (no.has(o) || fuori(o)) return; if (o.userData.buca) inBuca.push(o); if (o.isMesh && o.geometry && o.geometry.attributes.position && !velo([].concat(o.material)[0])) l.push(o); for (const c of o.children) giro(c); }; giro(CVR.scena.object3D); return l;
  }
  const piante = {};
  function pianta(y) {
    const l = inScena(), buche = inBuca; let f = l.length * 7.13 + y; buche.forEach((o) => { f += o.id * 11.3; }); l.forEach((o) => { const e = o.matrixWorld.elements; f += o.id * 1.37 + e[12] * 3.1 + e[13] * 5.7 + e[14] * 7.9 + e[0] * 2.3 + e[8] * 1.9; }); const k = y.toFixed(1), v = piante[k]; if (v && v.f === f) return v;
    const c = new Uint8Array(NN), p = new Uint8Array(NN), duri = [], t = buche.length ? new Uint8Array(NN) : null, B = t && new Uint8Array(NN), sotto = y < -0.3;
    buche.forEach((o) => { const e = o.matrixWorld.elements, [a, b] = o.userData.buca, P = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, w]) => [e[0] * u + e[8] * w + e[12], 0, e[2] * u + e[10] * w + e[14]]), q = []; riempi(P, q, 'dentro'); for (const i of q) { segno[i] = 0; if (Math.abs(y - e[13]) < 0.35 || sotto) B[i] = 1; } });
    // chi è dentro la buca ha il terreno all'altezza della testa, ma lì il terreno non c'è
    l.forEach((o) => { const suolo = o.renderOrder === 2, suo = !suolo && !o.userData.fossa; for (const i of caselle(o, y, false)) if (c[i] !== DURO && !(sotto && suolo && B && B[i])) { c[i] = DURO; duri.push(i); } for (const i of caselle(o, y, true)) { p[i] = 1; if (t && suo) t[i] = 1; } });
    // sulle buche non si cammina, tranne dove ci sono tavole o passerelle
    if (B && !sotto) for (let i = 0; i < NN; i++) if (B[i] && !t[i] && c[i] !== DURO) { c[i] = DURO; duri.push(i); }
    for (const i of duri) { const a = (i / N) | 0, b = i % N; for (const [u, w] of LARGO) if (dentro(a + u, b + w) && c[(a + u) * N + b + w] < VICINO) c[(a + u) * N + b + w] = VICINO; }
    for (const i of duri) { const a = (i / N) | 0, b = i % N; for (const [u, w] of CORPO) if (dentro(a + u, b + w) && c[(a + u) * N + b + w] < STRETTO) c[(a + u) * N + b + w] = STRETTO; }
    return (piante[k] = { f, c, p });
  }
  S.pianta = (y) => pianta(y || 0); S.casella = (x, z) => (dentro(cas(x), cas(z)) ? cas(x) * N + cas(z) : -1); S.misure = { Q, L, N };
  S.pulisci = () => { Object.keys(piante).forEach((k) => delete piante[k]); S.chiusi.length = 0; };

  /* ---------- la strada ---------- */
  const fa = new Float32Array(NN), ga = new Float32Array(NN), da = new Int32Array(NN), stato = new Uint8Array(NN), mucchio = new Int32Array(NN * 2);
  function cerca(C, i0, i1) {
    fa.fill(1e9); ga.fill(1e9); stato.fill(0); const x1 = (i1 / N) | 0, z1 = i1 % N, stima = (i) => { const a = Math.abs(((i / N) | 0) - x1), b = Math.abs(i % N - z1); return Math.max(a, b) + 0.414 * Math.min(a, b); }; let n = 0;
    const su = (i) => { let k = n++; while (k > 0) { const p = (k - 1) >> 1; if (fa[mucchio[p]] <= fa[i]) break; mucchio[k] = mucchio[p]; k = p; } mucchio[k] = i; };
    const via = () => { const r = mucchio[0], u = mucchio[--n]; let k = 0; for (;;) { let f = 2 * k + 1; if (f >= n) break; if (f + 1 < n && fa[mucchio[f + 1]] < fa[mucchio[f]]) f++; if (fa[mucchio[f]] >= fa[u]) break; mucchio[k] = mucchio[f]; k = f; } mucchio[k] = u; return r; };
    ga[i0] = 0; fa[i0] = stima(i0); da[i0] = -1; su(i0);
    while (n) {
      const i = via(); if (i === i1) { const l = []; for (let q = i1; q !== -1; q = da[q]) l.push(q); return l.reverse(); } if (stato[i]) continue; stato[i] = 1; const a = (i / N) | 0, b = i % N;
      for (let u = -1; u <= 1; u++) for (let w = -1; w <= 1; w++) { if (!u && !w || !dentro(a + u, b + w)) continue; const q = (a + u) * N + b + w; if (stato[q] || C[q] >= 1e6) continue; const g = ga[i] + (u && w ? 1.414 : 1) * (C[i] + C[q]) / 2; if (g < ga[q] && n < mucchio.length - 2) { ga[q] = g; fa[q] = g + stima(q); da[q] = i; su(q); } }
    }
    return null;
  }
  /* quanto costa una linea dritta: somma e valore peggiore */
  function linea(C, x0, z0, x1, z1) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d / (Q * 0.5))); let s = 0, m = 0; for (let j = 0; j <= n; j++) { const c = S.casella(x0 + (x1 - x0) * j / n, z0 + (z1 - z0) * j / n), v = c < 0 ? 1 : C[c]; s += v; m = Math.max(m, v); } return { s: s * d / (n + 1) / Q, m }; }
  /* chi = la persona che cammina (le altre sono ostacoli); ritorna i punti in mezzo, [] se si va dritti */
  S.strada = function (a, b, chi) {
    const y = a.y, D = Math.hypot(b.x - a.x, b.z - a.z); if (D < 0.35) return []; const M = pianta(Math.round(y * 10) / 10), i0 = S.casella(a.x, a.z), i1 = S.casella(b.x, b.z); if (i0 < 0 || i1 < 0) return [];
    const C = new Float32Array(NN), suolo = M.p[i0] && M.p[i1]; for (let i = 0; i < NN; i++) C[i] = M.c[i] === DURO || (suolo && !M.p[i]) ? 1e6 : COSTO[M.c[i]];
    const tondo = (x, z, r, v) => { const i = cas(x), k = cas(z), m = Math.ceil(r / Q); for (let u = -m; u <= m; u++) for (let w = -m; w <= m; w++) if (dentro(i + u, k + w) && Math.hypot(u, w) * Q <= r) { const q = (i + u) * N + k + w; if (C[q] < v) C[q] = v; } };
    CVR.operai.forEach((o) => { if (o === chi || !o.g.visible || Math.abs(o.g.position.y - y) > 0.6) return; tondo(o.g.position.x, o.g.position.z, 0.45, COSTO[STRETTO]); tondo(o.g.position.x, o.g.position.z, 0.28, COSTO[DURO]); });
    const io = CVR.Mov && CVR.Mov.piedi && CVR.Mov.piedi(); if (io && Math.abs(io.y - y) < 0.6) { tondo(io.x, io.z, 0.55, COSTO[STRETTO]); tondo(io.x, io.z, 0.3, COSTO[DURO]); }
    // alla partenza e all'arrivo si può stare a ridosso di quello che si tocca
    [[a, 0.45], [b, 0.45]].forEach(([p, r]) => { const i = cas(p.x), k = cas(p.z), m = Math.ceil(r / Q); for (let u = -m; u <= m; u++) for (let w = -m; w <= m; w++) { if (!dentro(i + u, k + w) || Math.hypot(u, w) * Q > r) continue; const q = (i + u) * N + k + w; if (C[q] >= 1e6) C[q] = COSTO[DURO]; else if (C[q] === COSTO[STRETTO]) C[q] = COSTO[VICINO]; } });
    const d = linea(C, a.x, a.z, b.x, b.z); if (d.m < COSTO[STRETTO]) return []; const l = cerca(C, i0, i1); if (!l) { S.chiusi.push([[+a.x.toFixed(2), +a.z.toFixed(2)], [+b.x.toFixed(2), +b.z.toFixed(2)]]); return []; }
    // si raddrizza: da ogni punto si va dritti al più lontano che non costa di più della strada trovata
    const P = l.map((i) => [met((i / N) | 0), met(i % N)]); P[0] = [a.x, a.z]; P[P.length - 1] = [b.x, b.z]; const som = [0]; for (let i = 1; i < P.length; i++) som.push(som[i - 1] + linea(C, P[i - 1][0], P[i - 1][1], P[i][0], P[i][1]).s);
    const o = []; let i = 0; while (i < P.length - 1) { let j = P.length - 1; for (; j > i + 1; j--) { const r = linea(C, P[i][0], P[i][1], P[j][0], P[j][1]); if (r.m < 1e6 && r.s <= (som[j] - som[i]) * 1.03 + 0.05) break; } o.push(P[j]); i = j; }
    o.pop(); return o.map(([x, z]) => new THREE.Vector3(x, y, z));
  };
  /* il posto libero più vicino a quello chiesto: nessuno si ferma dentro un oggetto */
  S.posto = function (p, chi) {
    const M = pianta(Math.round(p.y * 10) / 10), libero = (x, z) => { const i = S.casella(x, z); if (i < 0) return true; if (M.c[i] === DURO) return false; const a = (i / N) | 0, b = i % N; for (const [u, w] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (dentro(a + u, b + w) && M.c[(a + u) * N + b + w] === DURO) return false; let ok = true; CVR.operai.forEach((o) => { if (o !== chi && o.g.visible && Math.abs(o.g.position.y - p.y) < 0.6 && Math.hypot(o.g.position.x - x, o.g.position.z - z) < 0.5) ok = false; }); return ok; };
    if (S.spenta || libero(p.x, p.z)) return p; for (let r = 0.12; r < 1.6; r += 0.1) for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (libero(x, z) && (!M.p[S.casella(p.x, p.z)] || M.p[S.casella(x, z)])) return new THREE.Vector3(x, p.y, z); } return p;
  };
  /* un passo «vai» diventa più passi se in mezzo c'è qualcosa. Chi sale, guida o si arrampica ha una posa sua: va dritto */
  S.piega = function (op) {
    const p = op.attuale; if (S.spenta || !p || p.tipo !== 'vai' || p.giro || p.posa || p.dritto || op.passante || op.alVolante || Math.abs(p.a.y - op.g.position.y) > 0.06) return;
    let l; try { l = S.strada(op.g.position, p.a, op); } catch (e) { S.errore = String(e); return; } if (!l.length) return;
    const pezzi = l.map((a) => ({ tipo: 'vai', a, vel: p.vel, giro: true, t: 0 })); op.passi = pezzi.slice(1).concat([Object.assign({}, p, { giro: true, inizio: null })], op.passi); op.attuale = pezzi[0];
  };
})();
