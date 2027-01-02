/* Cantiere VR · Macchine nuove, seconda parte: escavatori, sollevatori, rulli, autocarri e le altre. Usa il motore di mezzi.js.
   Ogni macchina prende il posto di quella di prima con le stesse misure; la posa si dà con numeri semplici (dove arriva la benna, quanto è alta la forca). */
(function () {
  'use strict';
  const CVR = window.CVR, THREE = window.THREE, M = CVR.Mezzi, { V3, M4, giu, verso, SI } = M.attrezzi, K = CVR.Kit;
  const Rx = (a) => M4().makeRotationX(a), Ry = (a) => M4().makeRotationY(a), per = (...l) => l.reduce((a, b) => a.multiply(b), M4()), in_ = (p, m) => V3(...p).applyMatrix4(m), scala = (g, s) => { if (s && s !== 1) g.scale.setScalar(s); return g; };
  const arr = (x) => Math.round(x * 1000) / 1000;

  /* ---------- braccio da escavatore: dove arriva la punta (y, z nel riferimento della torretta), inclinazione della benna ----------
     o = { giro, punta: [y, z], be: 0 = fondo in piano, positivo = denti verso il basso e in fuori, attrezzo: 'benna' | 'pinza', lama: 0…1, senza: [parti] } */
  M.escavoMosse = function (nome, o) {
    const P = M.dati[nome].punti, [LB, LS, k] = P.L, P0 = V3(...P.P0), ty = o.punta[0] - P0.y, tz = o.punta[1] - P0.z, d = Math.min(LB + LS - 0.02, Math.max(Math.abs(LB - LS) + 0.02, Math.hypot(ty, tz))), f = Math.atan2(ty, tz), al = f + Math.acos((LB * LB + d * d - LS * LS) / (2 * LB * d));
    const J1 = V3(P0.x, P0.y + LB * Math.sin(al), P0.z + LB * Math.cos(al)), J2 = V3(P0.x, P0.y + d * Math.sin(f), P0.z + d * Math.cos(f)), be = Math.atan2(J2.y - J1.y, J2.z - J1.z), B = giu(P0.x, P0.y, P0.z).multiply(Rx(-al)), A = giu(J1.x, J1.y, J1.z).multiply(Rx(-be)), N = giu(J2.x, J2.y, J2.z).multiply(Rx(-(o.be || 0)));
    const S1 = in_(P.S1, A), B1 = in_([0, 0, P.leva[2]], N), [a, b] = P.leva, r = Math.min(a + b - 0.002, Math.max(Math.abs(a - b) + 0.002, S1.distanceTo(B1))), e = Math.atan2(B1.y - S1.y, B1.z - S1.z), dl = Math.acos(Math.max(-1, Math.min(1, (a * a + r * r - b * b) / (2 * a * r)))), fuori = V3(0, 1, 0).transformDirection(A), R = [1, -1].map((s) => V3(S1.x, S1.y + a * Math.sin(e + s * dl), S1.z + a * Math.cos(e + s * dl))).sort((p, q) => q.clone().sub(S1).dot(fuori) - p.clone().sub(S1).dot(fuori))[0];
    const q = { torretta: M4(), braccio: B, avambraccio: A, benna: N, pinza: N, bilanc: verso(S1, R), tirante: verso(R, B1) }, tira = (n, p, s) => { q[n + 'c'] = verso(p, s); q[n + 's'] = verso(s, p); };
    const a1 = V3(...P.p1a), b1 = in_(P.p1b, B); b1.x = P0.x + P.p1b[0]; tira('p1', a1, V3(a1.x, b1.y, b1.z)); tira('p2', in_(P.p2a, B), in_(P.p2b, A)); tira('p3', in_(P.p3a, A), R); return q;
  };
  M.escavo = function (nome, o) {
    o = Object.assign({ giro: 0, punta: [1, 4], be: 0, attrezzo: 'benna', scala: 1, lama: 0, senza: [] }, o); const P = M.dati[nome].punti;
    return scala(M.ferma([nome, o.giro, o.punta, o.be, o.attrezzo, o.lama, o.senza].join(' '), () => {
      const q = M.escavoMosse(nome, o), G = Ry(o.giro), l = {}; Object.keys(q).forEach((n) => { l[n] = G.clone().multiply(q[n]); }); ['benna', 'pinza'].forEach((n) => { if (n !== o.attrezzo) l[n] = null; }); l.protezione = o.attrezzo === 'pinza' ? G.clone() : null; if (P.lama) l.lama = giu(...P.lama).multiply(Rx(0.02 + o.lama * 0.24)); o.senza.forEach((n) => { l[n] = null; });
      const t = [[nome, l]]; if (!P.uno) { const s = {}; ['p1c', 'p1s'].forEach((n) => { const m = q[n].clone(); m.elements[12] = 2 * P.P0[0] - m.elements[12]; s[n] = G.clone().multiply(m); }); t.push([nome, s, (n) => n === 'p1c' || n === 'p1s']); } return t;
    }, o.hex), o.scala);
  };
  /* miniescavatore come quello di prima: su = braccio alzato, lama = lama a terra, operatore = qualcuno al posto di guida */
  M.mini = (o) => { o = o || {}; const g = M.escavo('mini', { punta: o.su ? [1.95, 2.35] : [0.72, 2.2], be: o.su ? 0.1 : 0.15, lama: o.lama ? 1 : 0 }); return g; };

  /* riferimento con +z da a verso b e +x in orizzontale; lungo = quanto si allunga un pezzo disegnato lungo un metro */
  const asse = (a, b, lungo) => { const z = b.clone().sub(a).normalize(), x = Math.abs(z.y) > 0.999 ? V3(1, 0, 0) : V3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x), m = M4().makeBasis(x, y, z).setPosition(a); return lungo ? m.multiply(M4().makeScale(1, 1, lungo)) : m; };
  const chiave = (n, o) => n + ' ' + JSON.stringify(o, (k, v) => (typeof v === 'function' ? 1 : v));

  /* ---------- dumper: cassone davanti che si ribalta ---------- */
  M.dumper = (o) => { o = o || {}; return M.ferma(chiave('dumper', o), () => { const c = giu(0, 0.74, 1.2).multiply(Rx(o.su || 0)); return [['dumper', { cassone: c, carico: o.carico === false ? null : c }]]; }); };

  /* ---------- sollevatore telescopico: angolo del braccio in radianti, lungo = dal perno alla punta; la piastra delle forche resta in piano ---------- */
  M.telescopico = (o) => {
    o = Object.assign({ angolo: 0.5, lungo: 4.4 }, o); const P = M.dati.telescopico.punti;
    return M.ferma(chiave('telescopico', { a: o.angolo, l: o.lungo, s: !!o.stab }), () => {
      const B = giu(...P.perno).multiply(Rx(-o.angolo)), p1 = in_([0, 0, o.lungo], B), q = in_(P.cilb, B), a = V3(...P.cil);
      return [['telescopico', { braccio: B, sfilo: giu(p1.x, p1.y, p1.z).multiply(Rx(-o.angolo)), zattera: giu(p1.x, p1.y + 0.055, p1.z - 0.05), cilB: verso(a, q), cilS: verso(q, a), stab: o.stab ? M4() : null }]];
    });
  };

  /* ---------- autocarro con pianale; con la gru: testa = [x, y, z] della punta nel riferimento del mezzo ---------- */
  const GRU = ['fune', 'colonna', 'br1', 'br2', 'br3', 'snodo', 'punta', 'gancetto', 'pist', 'pists', 'stab'], SENZA_GRU = Object.fromEntries(GRU.map((n) => [n, null]));
  M.autocarro = (o) => { o = o || {}; return M.ferma(chiave('autocarro', { s: o.sponde === false }), () => [['autocarro', Object.assign({}, SENZA_GRU, o.sponde === false ? { sponde: null } : {})]], o.hex); };
  M.gruCamion = (o) => {
    o = o || {}; const a = o.testa || [2.6, 5.6, -0.6];
    return M.ferma(chiave('grucamion', { a, f: o.fune || 0, s: o.sponde === false }), () => {
      const T = V3(...a), C = V3(0, 1.0, 1.45), th = Math.atan2(a[0], a[2] - 1.45), P = V3(0, 3.5, 1.45), E = V3(a[0] * 0.42, Math.max(a[1] + 0.45, 4.0), 1.45 + (a[2] - 1.45) * 0.42), L1 = P.distanceTo(E), L2 = E.distanceTo(T), col = giu(C.x, C.y, C.z).multiply(Ry(th)), F = E.clone().lerp(T, 0.58), m1 = asse(P, E), m2 = asse(E, T), pa = in_([0, 1.62, 0.24], col), pb = in_([0, -0.13, L1 * 0.36], m1), pc = in_([0, 0.2, L1 * 0.72], m1), pd = in_([0, 0.16, L2 * 0.24], m2);
      const l = [['autocarro', { colonna: col, br1: asse(P, E, L1), br2: asse(E, F, E.distanceTo(F)), br3: asse(E.clone().lerp(T, 0.4), T, L2 * 0.6), snodo: m2, punta: giu(T.x, T.y, T.z).multiply(Ry(th)), gancetto: giu(T.x, T.y - 0.05 - (o.fune || 0), T.z), fune: o.fune ? giu(T.x, T.y - 0.05 - o.fune, T.z).multiply(M4().makeScale(1, o.fune, 1)) : null, pist: verso(pa, pb), pists: verso(pb, pa) }], ['autocarro', { snodo: m1 }, SI('snodo')], ['autocarro', { pist: verso(pc, pd), pists: verso(pd, pc) }, (n) => n === 'pist' || n === 'pists']]; if (o.sponde === false) l[0][1].sponde = null; return l;
    }, o.hex);
  };
  M.rullo = (o) => { o = o || {}; return M.ferma('rullo ' + (o.rops === false), () => [['rullo', o.rops === false ? { rops: null } : {}]]); };
  M.finitrice = () => M.ferma('finitrice', () => [['finitrice', {}]]);

  /* ---------- carrello elevatore: su = quota delle forche; il montante sale della metà ---------- */
  M.carrello = (o) => { o = o || {}; const su = o.su || 0.1; return M.ferma('carrello ' + su, () => [['carrello', { piastra: giu(0, su, 0), sfilo: giu(0, Math.max(0, (su - 0.25) / 2), 0) }]]); };

  /* ---------- gru a torre: ang = dove guarda il braccio; car = metri del carrello dalla torre; gancio = quota del gancio (null = gancio alto) ---------- */
  M.gruTorre = (o) => {
    o = Object.assign({ ang: 0, car: 6, gancio: 12 }, o); const H = 17.3;
    return M.ferma(chiave('grutorre', o), () => { const A = giu(0, 17, 0).multiply(Ry(o.ang)), C = Ry(o.ang).multiply(giu(o.car, 0, 0)); if (o.gancio === null) return [['grutorre', { alto: A, carrello: C.clone().multiply(giu(0, H, 0)), bozzello: null, fune: null }]]; return [['grutorre', { alto: A, carrello: C.clone().multiply(giu(0, H, 0)), bozzello: C.clone().multiply(giu(0, o.gancio, 0)), fune: C.clone().multiply(giu(0, o.gancio + 0.62, 0)).multiply(M4().makeScale(1, H - 0.25 - o.gancio - 0.62, 1)) }]]; });
  };

  /* ---------- caricatore con il polipo: la base resta ferma, il sopra gira; la punta del braccio arriva dove arrivava prima ---------- */
  const due = (P0, L1, L2, T) => { const ty = T.y - P0.y, tz = T.z - P0.z, d = Math.min(L1 + L2 - 0.02, Math.hypot(ty, tz)), f = Math.atan2(ty, tz), al = f + Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)), J = V3(P0.x, P0.y + L1 * Math.sin(al), P0.z + L1 * Math.cos(al)), E = V3(P0.x, P0.y + d * Math.sin(f), P0.z + d * Math.cos(f)), be = Math.atan2(E.y - J.y, E.z - J.z); return { B: giu(P0.x, P0.y, P0.z).multiply(Rx(-al)), A: giu(J.x, J.y, J.z).multiply(Rx(-be)), J, E }; };
  const TUTTE = (n, si) => Object.fromEntries(Object.keys(M.dati[n].parti).filter((p) => !si.includes(p)).map((p) => [p, null]));
  M.polipoSotto = () => M.ferma('polipo sotto', () => [['polipo', {}, SI('corpo')]]);
  M.polipoSopra = (o) => {
    o = o || {}; return M.ferma(chiave('polipo sopra', { a: !!o.alto, c: !!o.chiuso }), () => {
      const P = M.dati.polipo.punti, [L1, L2] = P.L, T = o.alto ? V3(0.35, 5.4, 5.4) : V3(0.35, 3.6, 5.6), q = due(V3(...P.perno), L1, L2, T), g = giu(T.x, T.y - 0.75, T.z), l = [];
      const p2a = in_([0, 0.34, 1.5], q.B), p2b = in_([0, 0.16, -0.60], q.A); l.push(['polipo', Object.assign(TUTTE('polipo', ['torretta', 'braccio', 'avambraccio', 'pend', o.chiuso ? 'chiusa' : 'aperta', 'p2c', 'p2s']), { torretta: M4(), braccio: q.B, avambraccio: q.A, pend: giu(T.x, T.y, T.z), chiusa: o.chiuso ? g : null, aperta: o.chiuso ? null : g, p2c: verso(p2a, p2b), p2s: verso(p2b, p2a) })]);
      [-0.2, 0.2].forEach((s) => { const a = V3(0.35 + s, 1.62, 0.92), b = in_([s, -0.2, 1.5], q.B); l.push(['polipo', { p1c: verso(a, b), p1s: verso(b, a) }, (n) => n === 'p1c' || n === 'p1s']); }); return l;
    });
  };
  M.ragno = (chiuso) => M.ferma('ragno ' + !!chiuso, () => [['polipo', {}, SI(chiuso ? 'chiusa' : 'aperta')]]);

  /* ---------- perforatrice: testa = quota della testa di rotazione; antenna giù = pronta a spostarsi ---------- */
  M.elica = (L) => M.ferma('elica ' + arr(L), () => { const l = []; for (let y = 0; y < L - 0.02; y += 1) l.push(['perforatrice', { elica: giu(0, y, 0).multiply(M4().makeScale(1, Math.min(1, L - y), 1)) }, SI('elica')]); return l; });
  M.perforatrice = (o) => {
    o = o || {}; const y = o.su ? 4.9 : 3.1;
    return M.ferma(chiave('perforatrice', { s: !!o.su, a: o.asta !== false, r: o.riparo !== false }), () => { const l = [['perforatrice', { ritta: M4(), testa: giu(0, y, 0), elica: null, riparo: o.riparo === false ? null : M4() }]]; if (o.asta !== false) for (let k = 0, L = y - 0.42; k < L; k++) l.push(['perforatrice', { elica: giu(0.2, 0.02 + k, 1.5).multiply(M4().makeScale(1, Math.min(1, L - k), 1)) }, SI('elica')]); return l; });
  };
  M.perforatriceGiu = () => M.ferma('perforatrice giù', () => { const A = giu(0, 1.47, 1.55).multiply(Rx(-(Math.PI / 2 - 0.25))).multiply(giu(0, -0.55, -1.15)); return [['perforatrice', { puntone: null, ritta: A, testa: A.clone().multiply(giu(0, 3.3, 0)), elica: null, riparo: null }]]; });
  M.riparoP = () => M.ferma('riparo perforatrice', () => [['perforatrice', {}, SI('riparo')]]);
  M.battipalo = (o) => { o = o || {}; const y = o.y || 5.2; return M.ferma('battipalo ' + y + !!o.senza, () => [['battipalo', { maglio: o.senza ? null : giu(0, y, 0) }]]); };

  /* ---------- furgone: aperto = fianco aperto per guardare dentro; la ruota davanti a sinistra è a parte (può essere sgonfia) ---------- */
  M.furgone = (o) => { o = o || {}; return M.ferma(chiave('furgone', { a: !!o.aperto, g: o.grata !== false, l: !!o.lampo, r: !!o.ruota }), () => { const s = { sgonfia: null, lampo: o.lampo ? M4() : null, grata: o.aperto && o.grata !== false ? M4() : null }; (o.aperto ? ['chiuso', 'ruotaAS'] : ['aperto', 'sedili']).forEach((n) => { s[n] = null; }); if (!o.aperto) s.ruotaAS = M4(); return [['furgone', s]]; }, o.hex); };
  M.gommaFurgone = (ok) => M.ferma('gomma furgone ' + !!ok, () => [['furgone', {}, SI(ok ? 'ruotaAS' : 'sgonfia')]]);

  /* ---------- carroponte: ponte fermo lungo z, paranco a zc, gancio a yg ---------- */
  M.carroponte = (zc, yg) => M.ferma('carroponte ' + zc + ' ' + yg, () => [['carroponte', { paranco: giu(0, 0, zc), fune: giu(0, yg + 0.52, zc).multiply(M4().makeScale(1, 5.4 - yg - 0.52, 1)), bozzello: giu(0, yg, zc) }]]);

  /* ---------- posti di guida: dove sta chi è seduto (x, y, z) e dove tiene le mani (x, y, z dal suo posto) ---------- */
  const LEVE = [0.285, 0.8, 0.36], ruotaV = (y, z) => [0.15, y, z];
  M.SEDILI = {
    mini: [{ p: [0, 0.62, -0.12], m: LEVE }], escavatore: [{ p: [-0.74, 1.1, 0.49], m: LEVE }], rullo: [{ p: [0, 0.94, -0.12], m: ruotaV(0.74, 0.42) }], carrello: [{ p: [0, 0.54, -0.34], m: ruotaV(0.7, 0.36) }], telescopico: [{ p: [-0.47, 0.92, 0.13], m: ruotaV(0.89, 0.43) }],
    dumper: [{ p: [0, 0.78, -0.72], m: ruotaV(0.69, 0.56) }], finitrice: [{ p: [0.62, 1.14, -0.92], m: ruotaV(0.73, 0.44) }, { p: [-0.62, 1.14, -0.92] }], pala: [{ p: [0, 1.42, -0.62] }], battipalo: [{ p: [-0.72, 1.1, 0.18], m: LEVE }], polipoSopra: [{ p: [-0.75, 2.44, 0.89], m: LEVE }], furgone: [{ p: [0.52, 0.48, 0.75], m: ruotaV(0.73, 0.48) }, { p: [0, 0.48, 0.75] }, { p: [-0.52, 0.48, 0.75] }, { p: [0.52, 0.48, -0.3] }, { p: [0, 0.48, -0.3] }]
  };
  Object.keys(M.SEDILI).forEach((n) => { const fa = n === 'escavatore' ? null : M[n]; if (fa) M[n] = (...a) => { const g = fa(...a); g.userData.sedili = M.SEDILI[n]; return g; }; });
  { const fa = M.escavo; M.escavo = (n, o) => { const g = fa(n, o); if (M.SEDILI[n]) g.userData.sedili = M.SEDILI[n]; return g; }; }
  /* il posto di guida di questa persona: quello della macchina che porta con sé, oppure uno fermo nella scena a cui è arrivata */
  const q3 = V3(0, 0, 0); let fissi = [], tFissi = 0, diChi = null;
  const visto = (o, fino) => { for (let p = o; p && p !== fino; p = p.parent) if (!p.visible) return false; return true; };
  const scegliPosto = (op, o, r, y0, y1) => { let m = null, d0 = r; o.updateWorldMatrix(true, false); o.userData.sedili.forEach((s) => { q3.set(...s.p).applyMatrix4(o.matrixWorld); op.g.worldToLocal(q3); const d = Math.hypot(q3.x, q3.z); if (d < d0 && q3.y > y0 && q3.y < y1) { d0 = d; m = { x: q3.x, y: q3.y, z: q3.z, mani: s.m || null }; } }); return m; };
  M.siede = (op, cammina) => {
    const a = op.attrezzo; if (a) { if (op.mezzoDi !== a) { op.mezzoDi = a; op.mezzo = null; a.traverse((o) => { if (!op.mezzo && o.userData.sedili) op.mezzo = o; }); } if (op.mezzo) return visto(op.mezzo, op.g) ? scegliPosto(op, op.mezzo, 1.3, -1, 2.6) : null; }
    if (cammina || op.passante) return null; const ora = performance.now();
    if (diChi !== CVR.S || ora - tFissi > 2500) { diChi = CVR.S; tFissi = ora; fissi = []; CVR.scena.object3D.traverse((o) => { if (o.userData.sedili) fissi.push(o); }); }
    for (const o of fissi) { const s = visto(o) && scegliPosto(op, o, 0.55, -0.35, 0.75); if (s) return s; } return null;
  };

  /* ---------- le stesse funzioni di prima, con le macchine nuove quando ci sono ---------- */
  const prima = Object.assign({}, K), qui = (fn, x, y, z, r, rx) => (g) => { const q = new THREE.Group(); q.add(fn()); q.position.set(x, y, z); q.rotation.set(rx || 0, r || 0, 0, 'YXZ'); g.add(q); };
  const cambia = (nome, modello, fa) => { K[nome] = (...a) => M.scegli(modello, fa(...a), prima[nome](...a)); };
  cambia('mini', 'mini', (x, z, r, o) => qui(() => M.mini(o), x, (o && o.y) || 0, z, r, (o && o.rx) || 0));
  cambia('demolitore', 'escavatore', (x, z, r, o) => qui(() => M.escavo('escavatore', { attrezzo: 'pinza', scala: 1.15, punta: o && o.alto ? [5.74, 4.52] : [1.95, 4.5], be: o && o.alto ? -0.5 : 0.9 }), x, 0, z, r));
  cambia('autocarro', 'autocarro', (x, z, r, o) => K.insieme(qui(() => M.autocarro(o), x, 0, z, r), o && o.carico && K.posto(o.carico, x, 0, z, r)));
  cambia('gruCamion', 'autocarro', (x, z, r, o) => K.insieme(qui(() => M.gruCamion(Object.assign({ hex: '#2f7d46' }, o)), x, 0, z, r), o && o.carico && K.posto(o.carico, x, 0, z, r)));
  cambia('telescopico', 'telescopico', (x, z, r, o) => { const q = Object.assign({ angolo: 0.5, lungo: 4.4 }, o), y = 1.7 + Math.sin(q.angolo) * q.lungo, d = -1.5 + Math.cos(q.angolo) * q.lungo; return K.insieme(qui(() => M.telescopico(q), x, 0, z, r), q.carico && K.posto(K.posto(q.carico, 0.35, y - 0.44, d + 0.72), x, 0, z, r)); });
  cambia('rullo', 'rullo', (x, z, r, o) => qui(() => M.rullo(o), x, 0, z, r, (o && o.rx) || 0));
  cambia('finitrice', 'finitrice', (x, z, r) => qui(M.finitrice, x, 0, z, r));
  cambia('carrello', 'carrello', (x, z, r, o) => K.insieme(qui(() => M.carrello(o), x, 0, z, r), o && o.carico && K.posto(K.posto(o.carico, 0, (o.su || 0.1) + 0.02, 1.47), x, 0, z, r)));
  K.gruTorre = (x, z, alta, braccio, ang, o) => M.scegli('grutorre', qui(() => M.gruTorre(CVR.Cantiere.k === 'gruatorre' ? { ang: -2.749, car: 6.28, gancio: null } : Object.assign({ ang: ang || 0 }, o)), x, 0, z), prima.gruTorre(x, z, alta, braccio, ang));   // nella scena della gru a torre il carrello sta sopra il carico
  cambia('polipo', 'polipo', (x, z, r, o) => K.insieme(qui(M.polipoSotto, x, 0, z, r), K.posto(K.polipoSopra(o), x, 0, z, r)));
  K.polipoSotto = (g, h) => M.scegli('polipo', qui(M.polipoSotto, 0, 0, 0), prima.polipoSotto)(g, h);
  cambia('polipoSopra', 'polipo', (o) => (g, h) => { o = o || {}; qui(() => M.polipoSopra(o), 0, 0, 0)(g); const y = o.alto ? 5.4 : 3.6, z = o.alto ? 5.4 : 5.6; if (o.carico) K.rottami(0.35, z, 0.55, y - 1.75)(g, h); if (o.autista) M.seduto('ardit', -0.75, 2.44, 0.89, 0, { elmetto: false })(g); });
  cambia('ragno', 'polipo', (x, y, z, chiuso) => qui(() => M.ragno(chiuso), x, y, z));
  cambia('elica', 'perforatrice', (L) => qui(() => M.elica(L), 0, 0, 0));
  K.riparoP = (g, h) => M.scegli('perforatrice', qui(M.riparoP, 0, 0, 0), prima.riparoP)(g, h);
  cambia('perforatrice', 'perforatrice', (x, z, r, o) => qui(() => M.perforatrice(o), x, 0, z, r));
  K.perforatriceGiu = (g, h) => M.scegli('perforatrice', qui(M.perforatriceGiu, 0, 0, 0), prima.perforatriceGiu)(g, h);
  cambia('battipalo', 'battipalo', (x, z, r, o) => K.insieme(qui(() => M.battipalo(o), x, 0, z, r), K.posto(K.ipe([0, 0, 2.05], [0, (o && o.y) || 5.2, 2.05], 0.34, '#7a4a34'), x, 0, z, r)));
  cambia('telaioRib', 'ribaltabile', (o) => qui(() => M.ribaltabile({ cassone: false, hex: (o && o.hex) || '#c9531e' }), 0, 0, 0));
  /* il cassone che si alza davvero durante il passaggio osservato: sponda che si apre e cilindro che si allunga */
  K.cassone = (o) => (q, h) => {
    if (!M.ha('ribaltabile')) return prima.cassone(o)(q, h); o = o || {};
    const P = M.dati.ribaltabile.punti, S = CVR.S, g = new THREE.Group(), pezzo = (n) => { const x = M.pezzo('ribaltabile', n, o.hex || '#c9531e'); x.matrixAutoUpdate = false; x.matrix.identity(); g.add(x); return x; }, c0 = V3(...P.cerniera), A = V3(...P.cil).sub(c0), B = V3(...P.cilc); g.position.y = P.cerniera[1] - 1.08; q.add(g);
    pezzo('cassone'); if (o.carico) pezzo('carico'); const sp = pezzo('sponda'), cil = ['cilindro', 'cilindro2', 'cilindro3'].map(pezzo); let prec = null;
    const posa = () => { const su = -q.rotation.x; if (prec !== null && Math.abs(su - prec) < 1e-4) return; prec = su; const a = A.clone().applyMatrix4(Rx(su)), d = a.distanceTo(B), v = B.clone().sub(a).normalize(), L = Math.max(0.05, (d - 0.42) / 2), dritto = verso(a, B), tira = (k) => dritto.clone().multiply(M4().makeScale(1, k, 1)); sp.matrix.copy(giu(...P.sponda).multiply(Rx(su > 0.2 ? su + 0.12 : 0))); cil[0].matrix.copy(dritto); cil[1].visible = cil[2].visible = su > 0.1; cil[1].matrix.copy(tira(0.42 + L)); cil[2].matrix.copy(tira(d)); void v; [sp, ...cil].forEach((x) => { x.matrixWorldNeedsUpdate = true; }); };
    posa(); CVR.anima(() => { posa(); return CVR.S === S; });
  };
  cambia('furgone', 'furgone', (x, z, r, o) => K.insieme(qui(() => M.furgone(o), x, 0, z, r), o && o.carico && K.posto(o.carico, x, 0, z, r)));
  cambia('carroponte', 'carroponte', (x, zc, yg, corpo) => K.insieme(qui(() => M.carroponte(zc, yg - 0.05), x, 0, 0), corpo && ((g, h) => corpo(g, h, x, yg - 0.1, zc))));
  /* chi è già seduto in una macchina ferma: una persona vera al posto del pupazzo; la posizione passa dal sedile di prima a quello nuovo */
  const GENTE = ['sandro', 'mihai', 'giorgio', 'ardit', 'franco', 'luca', 'ionut'], vere = () => M.attive && CVR.Persone && CVR.Persone.pronte;
  const DA_A = [[[0, 1.32, -0.1], [0, 0.94, -0.12]], [[0, 0.98, -0.42], [0, 0.54, -0.34]], [[0, 1.68, -0.32], [0, 1.42, -0.62]]];
  K.autista = (x, y, z, r, o) => (g, h) => {
    if (!vere()) return prima.autista(x, y, z, r, o)(g, h); o = o || {};
    const c = DA_A.find(([a]) => Math.abs(a[0] - x) + Math.abs(a[1] - y) + Math.abs(a[2] - z) < 0.02), p = c ? c[1] : y === 0.98 ? [x, 0.48, z - 0.03] : [x, y - 0.5, z], chi = GENTE[Math.abs(Math.round(x * 7 + z * 13 + y * 3)) % GENTE.length];
    M.seduto(chi, p[0], p[1], p[2], r, { elmetto: o.casco !== false && !o.testaNuda, casco: 'A', abito: o.gilet === false ? null : 'gilet' })(g);
  };
  /* chi sta in cabina dietro il vetro: dal parabrezza al sedile */
  K.alVetro = (x, y, z, r, o) => (g, h) => (vere() ? M.seduto('franco', x + (x < 0 ? -0.1 : 0), y - 1.02, z - 1.0, r, { elmetto: false })(g) : prima.alVetro(x, y, z, r, o)(g, h));
  K.paraurti = (x, xa, z) => M.scegli('autogru', () => {}, prima.paraurti(x, xa, z));

  /* ---------- quali macchine servono in ogni scena (getto, autogru e pala le hanno scritte nella scena) ---------- */
  M.DOVE = {
    abbattere: ['escavatore'], asfaltare: ['finitrice', 'rullo'], battipalo: ['battipalo'], carrello: ['carrello'], carroponte: ['carroponte'], cassone: ['ribaltabile'], escavatore: ['escavatore', 'dumper'], fibra: ['furgone'], furgone: ['furgone'],
    galleria: ['mini'], gru: ['autogru'], gruatorre: ['grutorre'], guida: ['pala', 'rullo'], lampioni: ['autocarro'], materiali: ['mini'], miniescavatore: ['mini'], pali: ['perforatrice'], percorsi: ['autocarro'], polipo: ['polipo', 'ribaltabile'], prefabbricati: ['autogru'], rullo: ['rullo'],
    sottomurazione: ['mini'], telescopico: ['telescopico'], tubi: ['autocarro'], ple: ['ple'], scuola: ['ple'], strada: ['finitrice', 'rullo', 'ribaltabile'], trincea: ['escavatore'], solaio: ['grutorre'], copertura: ['mini'],
    acciaio: ['grutorre'], castello: ['grutorre'], xlam: ['grutorre'], ventilata: ['grutorre'], scarico: ['autocarro', 'grutorre'], ponte: ['autogru'], fiume: ['mini', 'autogru'], serbatoio: ['autocarro']
  };
  M.servono = () => { const C = CVR.Cantiere; return [...new Set([].concat((C.fase && C.fase.mezzi) || [], M.DOVE[C.k] || []))]; };
  M.SENZA = ['escavatore', 'gru', 'prefabbricati', 'getto', 'ple', 'scuola'];   // qui le macchine nuove prendono il posto di tutto il file di prima
  M.FONDO = { gru: -10, prefabbricati: -10 };   // recinto più indietro: l'autogru con gli stabilizzatori aperti è larga cinque metri
  const scalata = (fn, x, z, r, k) => (g) => { const q = fn(); q.position.set(x, 0, z); q.rotation.y = r; q.scale.setScalar(k || 1); g.add(q); };
  /* ---------- le gru che tengono i carichi appesi: stanno fuori dal recinto e hanno la punta proprio sopra il carico ---------- */
  M.CIMA = M.CIMA || {};
  /* gru a torre: base [x, y, z], k = scala, sopra = [x, z] del carico */
  const torre = (k, x, y, z, sx, sz, s) => { M.CIMA[k] = y + 17.05 * s; return (g) => { const q = M.gruTorre({ ang: Math.atan2(z - sz, sx - x), car: Math.hypot(sx - x, sz - z) / s, gancio: null }); q.position.set(x, y, z); q.scale.setScalar(s); g.add(q); }; };
  /* autogru: r = dove guarda il muso, alto = quota della punta */
  const mobile = (k, x, z, r, sx, sz, alto, hex, s) => {
    s = s || 1; M.CIMA[k] = alto - 0.1; alto /= s; const dx = (sx - x) / s, dz = (sz - z) / s, lx = dx * Math.cos(r) - dz * Math.sin(r), lz = dx * Math.sin(r) + dz * Math.cos(r) + 1.7, D = Math.hypot(lx, lz), f = Math.sqrt(Math.max(0.1, D * D - 0.09)), giro = Math.atan2(lx, lz) - Math.atan2(0.3, f), h = alto - 2.6, o = f + 0.9;
    return scalata(() => M.autogru({ angolo: Math.atan2(h, o), lungo: +(Math.hypot(h, o) - 0.51).toFixed(2), giro: +giro.toFixed(4), piastre: [0, 1, 2, 3], hex }), x, z, r, s);
  };
  M.ARREDO = {
    acciaio: torre('acciaio', 3.4, -6.4, -13.6, -5.0, -5.4, 1.235), castello: torre('castello', 1.95, -6.4, -15.0, 0, -11.2, 1.235), xlam: torre('xlam', 1.6, -6.4, -13.4, -4.6, -2.4, 1.235), ventilata: torre('ventilata', 13.4, 0, -9.8, 2.2, -3.7, 1), scarico: torre('scarico', -13.6, 0, -6.43, -3.4, -4.0, 1),
    ponte: mobile('ponte', 7.6, -12.2, Math.PI / 2, 6.6, -2.6, 11.5), fiume: mobile('fiume', 14.3, 0.6, Math.PI, 4.6, -3.6, 10.5),
    serbatoio: (M.CIMA.serbatoio = 6.95, (g) => { const q = M.gruCamion({ testa: [-5.8, 7.0, 1.45] }); q.position.set(-0.85, 0, -10.7); q.rotation.y = Math.PI / 2; g.add(q); }),
    escavatore: (g) => { scalata(() => M.escavo('escavatore', { punta: [1.05, 4.7], be: 0.15 }), -3.4, -3.6, 0.5, 0.8)(g); scalata(() => M.dumper({}), 4.4, -3.2, -0.5)(g); },
    gru: mobile('gru', -6.49, -6.85, Math.PI / 2, -1.82, -3.55, 13, undefined, 0.92), prefabbricati: mobile('prefabbricati', -6.49, -6.85, Math.PI / 2, -1.82, -3.55, 13, undefined, 0.92),
    strada: (g) => { scalata(M.finitrice, 2.4, 7.6, -Math.PI / 2, 1.1)(g); scalata(() => M.ribaltabile({ hex: '#a93226', su: 0.35 }), -3.75, 7.6, -Math.PI / 2)(g); scalata(() => M.rullo(), 8.3, 7.7, -Math.PI / 2, 1.12)(g); },
    trincea: scalata(() => M.escavo('escavatore', { punta: [1.98, 5.16], be: 1.0 }), 11.75, 3.5, -Math.PI / 2, 0.8),
    solaio: scalata(() => M.gruTorre({ car: 9, gancio: 10.5 }), 9.4, -9.5, 3.64, 1.235),
    copertura: scalata(() => M.mini({ lama: true }), 9.75, 7.9, 0)
  };
  /* toglie da un modello di prima le macchine che qui si rifanno: via i triangoli dentro le scatole [x0, x1, y0, y1, z0, z1] */
  M.TAGLI = {
    strada: [[-10.5, 11, -1, 5, 5.6, 9.7]], trincea: [[6.9, 15, 0.5, 6, 1.6, 5.4], [9.6, 15, -1, 6, 1.6, 5.4]], solaio: [[-40, 40, 12, 60, -60, 60], [7.3, 11.5, -1, 30, -11.6, -7.4]], copertura: [[9.0, 10.5, -1, 3.4, 6.2, 10.9]]
  };
  const taglia = (m, scatole) => { const p = m.geometry.attributes.position, i = m.geometry.index.array, o = []; for (let k = 0; k < i.length; k += 3) { const c = [0, 1, 2].map((e) => (p.array[i[k] * 3 + e] + p.array[i[k + 1] * 3 + e] + p.array[i[k + 2] * 3 + e]) / 3); if (!scatole.some((s) => c[0] > s[0] && c[0] < s[1] && c[1] > s[2] && c[1] < s[3] && c[2] > s[4] && c[2] < s[5])) o.push(i[k], i[k + 1], i[k + 2]); } m.geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(o), 1)); };
  M.arreda = (h, macchine) => {
    const k = CVR.Cantiere.k; if (macchine && M.TAGLI[k]) macchine.forEach((m) => taglia(m, M.TAGLI[k])); if (!M.ARREDO[k]) return;
    const g = new THREE.Group(); M.ARREDO[k](g, h); h.root.add(g);
  };
})();
