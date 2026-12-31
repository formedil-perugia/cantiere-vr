/* Cantiere VR · Errori che uccidono: chi cammina nel vuoto cade, chi passa sotto un carico o nel raggio di un mezzo viene colpito.
   La partita finisce e ricomincia; nella Scuola riparte la procedura. Chi è agganciato al punto giusto resta appeso e chiama aiuto.
   Dopo l'errore si rivedono da fuori gli ultimi dieci secondi. Niente corpo, niente sangue, niente volo: buio, un tonfo, silenzio. */
(function () {
  'use strict';
  const CVR = window.CVR, THREE = window.THREE, T_ = (x) => x, V = (x) => x, t = (x, v) => CVR.t(x, v), P3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const G = () => CVR.Gioco, M = () => CVR.Mov, C = () => CVR.Cantiere, imp = CVR.impostazioni;
  const W = (CVR.Rischio = { zone: [], aggancio: 'no', cadute: 0, trattenute: 0, sfiorate: 0, inCorso: false, ultima: null });
  W.GRADI = ['completa', 'leggera', 'spenta'];
  W.grado = () => (W.GRADI.includes(imp.vuoto) ? imp.vuoto : 'completa');

  /* che cosa succede in ogni tipo di zona */
  const TIPI = {
    vuoto: { titolo: T_('Sei caduto'), attesa: 260 },
    carico: { titolo: T_('Il carico ti ha colpito'), attesa: 1300 },
    mezzo: { titolo: T_('Il mezzo ti ha investito'), attesa: 1300 },
    aria: { titolo: T_('Hai perso i sensi'), attesa: 1500 },
    crollo: { titolo: T_('Ti è crollato addosso'), attesa: 1300 },
    acqua: { titolo: T_('Sei finito in acqua'), attesa: 500 },
    corrente: { titolo: T_('Hai preso la scossa'), attesa: 500 }
  };

  /* ---------- zone: dalla descrizione della fase (vuoti), dalle anomalie con «cade», dai cantieri di prima ---------- */
  /* { x, z, w, d, y, tipo, che, gesto, a: numero dell'anomalia o ID, v: variante, og: oggetto della scuola, sempre, fuori } */
  const VECCHI = {
    copertura: [{ a: 'A5', che: T_('Nell\'impalcato mancava una tavola.'), gesto: T_('Guarda il piano prima di camminarci e segnala subito la tavola che manca.') }, { a: 'A2', che: T_('La lastra del lucernario ha ceduto.'), gesto: T_('Sul lucernario non si cammina: prima ci vuole la griglia.') }],
    solaio: [{ a: 'A23', che: T_('Il vano nel solaio era aperto.'), gesto: T_('Copri il vano o chiudilo con il parapetto prima di lavorare vicino.') }, { a: 'A21', fuori: true, fa: (q) => { const y = q.y - 0.55, liv = y > 4.5 ? 'P2' : 'P1'; return Object.assign({ y, yNav: y + 0.004, liv, stringi: 0 }, q.w > q.d ? { z: q.z + 0.6, d: 1.1 } : { x: q.x + 0.65, w: 1.1 }); }, che: T_('Il bordo del solaio era senza parapetto.'), gesto: T_('Aggancia il cordino prima di avvicinarti al bordo.') }],
    trincea: [{ a: 'A34', fuori: true, liv: 'terra', fa: (q) => ({ x: q.x, w: q.w, z: 3.5, d: 1.7, y: 0, stringi: 0, blocco: { x: q.x, z: 4.2, w: q.w, d: 3.1 } }), che: T_('Il ciglio dello scavo era senza barriera.'), gesto: T_('Resta lontano dal ciglio finché la barriera non c\'è.') }]
  };
  const S_COP = (id) => { const S = CVR.S, s = id === 'A2' ? [S.zonaLucernario] : S.zoneVuoto || []; return s.filter(Boolean).map((e) => { const o = e.object3D || e, g = o.children && o.children[0] && o.children[0].geometry, b = new THREE.Box3().setFromObject(o), c = b.getCenter(P3()), d = b.getSize(P3()); return g || d.x ? { zona: [d.x, d.y, d.z, c.x, c.y, c.z] } : null; }).filter(Boolean); };
  const idDi = (z) => (typeof z.a === 'number' ? 'A' + (C().fase.n * 10 + z.a) : z.a);
  const daZona = (q) => (q && q.zona && q.zona.length === 6 ? { x: q.zona[3], z: q.zona[5], w: q.zona[0], d: q.zona[2], y: q.zona[4] } : null);
  const stesi = new Set();
  W.prepara = function () {
    const f = C().fase, l = [];
    if (f) {
      (f.vuoti || []).forEach((z) => l.push(Object.assign({}, z)));
      if (!C().scuola) f.anomalie.forEach((a, i) => { if (!a.cade) return; (a.varianti || []).forEach((q, v) => { const r = a.cade.zona ? { x: a.cade.zona[v][0], z: a.cade.zona[v][1], w: a.cade.zona[v][2], d: a.cade.zona[v][3] } : daZona(q); if (r) l.push(Object.assign({ stringi: a.cade.zona ? 0 : 0.18 }, r, { y: 0, a: i + 1, v, tipo: a.cade.tipo, che: a.cade.che, gesto: a.cade.gesto, fuori: a.cade.fuori })); }); });
    } else if (!C().scuola) (VECCHI[C().k] || []).forEach((z) => {
      const T = C().sito && (C().sito.anomalie || []).find((q) => q.id === z.a), vv = T ? T.varianti : C().k === 'copertura' ? S_COP(z.a) : [];
      vv.forEach((q, v) => { const r = daZona(q); if (r) l.push(Object.assign({ stringi: 0.15 }, r, z, { v, y: undefined }, z.fa ? z.fa(r) : {})); });
    });
    W.zone = l; l.filter((z) => z.fuori).forEach((z) => { const b = z.blocco || z, k = [z.liv, b.x, b.z, b.w, b.d, z.yNav].join(); if (stesi.has(k)) return; stesi.add(k);   // un piano solo per zona, anche dopo molte partite di fila
      CVR.S.h.navPiano(z.liv || (C().scuola ? 'terra' : C().livMeta), b.x - b.w / 2, b.x + b.w / 2, b.z - b.d / 2, b.z + b.d / 2, z.yNav || 0.004, z.yNav || 0.004); });
    CVR.S.h.root && CVR.S.h.root.updateMatrixWorld(true); W.azzera(); pulisci();
  };
  const attiva = (z) => {
    if (z.sempre) return true; if (z.partita) return !C().scuola;
    if (C().scuola) return !!z.og && [].concat(z.og).some((o) => CVR.Kit.oggetti && CVR.Kit.oggetti[o] && CVR.Kit.oggetti[o].visible);
    if (z.a === undefined) return false; const id = idDi(z), v = CVR.Anomalie.attive[id];
    return v !== undefined && (z.v === undefined || Number(v) === z.v) && !(G().esiti && G().esiti[id] && G().esiti[id].corretta);
  };
  const dentro = (z, p, agg) => { const s = (z.stringi || 0) - (agg || 0); return Math.abs(p.x - z.x) < z.w / 2 - s && Math.abs(p.z - z.z) < z.d / 2 - s; };
  /* teletrasporto: oltre un bordo protetto non si va */
  W.fermato = function (p) { const l = W.zone.filter((q) => q.fuori && dentro(q.blocco || q, p)); if (!l.length || l.some(attiva)) return false; CVR.avviso(t(V('Qui c\'è il parapetto: ti ferma.')), null, 1800); return true; };
  /* mentre si cade parla solo la caduta: gli altri pannelli aspettano (G.apri). Una partita nuova trova sempre la luce accesa e nessuno di troppo in scena */
  let giro = 0, replay = null;
  function togliReplay() { if (!replay) return; if (CVR.operai.has(replay.op)) CVR.togliOperaio(replay.op); if (replay.tu) { CVR.segnali.delete(replay.tu); replay.tu.p.distruggi(); } replay = null; }
  function pulisci() { togliReplay(); if (W.riparte) return; giro++; W.inCorso = false; if (W.velo) { W.velo.material.opacity = 0; W.velo.visible = false; } cartella(true); }
  W.azzera = function () { W.aggancio = 'no'; storia = []; sopra = null; sicuro = null; };

  /* ---------- aggancio del corsista: nelle scene in quota lo deve ricordare da solo ---------- */
  W.quota = () => { const f = C().fase; return f && f.quota ? f.quota : null; };
  W.aggancia = function (come) { W.aggancio = come; if (come !== 'no') { CVR.Suoni.aggancio(); CVR.vibra(CVR.manoDominante, 0.9, 120); } else CVR.Suoni.ok(); CVR.avviso(t(come === 'no' ? V('Cordino sganciato.') : V('Cordino agganciato.')), come === 'no' ? null : true, 1800); M().aggiornaSegnali(); };
  const tenuto = () => (C().fase ? W.aggancio : C().cordino && CVR.giocatoreAgganciato && M().livello === C().livMeta ? 'si' : 'no');
  W.cordinoVisibile = () => !!W.quota() && W.aggancio !== 'no';
  W.puntoCordino = () => { const q = W.quota(); return P3(...(W.aggancio === 'male' && q.male ? q.male : q.punto)); };
  W.segnali = function (add, liv) {
    const q = W.quota(); if (!q || C().scuola) return; const p = q.punto;
    W.sSi = add(liv, T_('Aggancia il cordino'), P3(p[0], p[1] + 0.42, p[2]), () => W.aggancia('si'), '#1F3864'); W.sNo = add(liv, T_('Sgancia il cordino'), P3(p[0], p[1] + 0.42, p[2]), () => W.aggancia('no'), '#5a6067');
    if (q.male) W.sMale = add(liv, q.maleNome || T_('Aggancia il cordino al parapetto'), P3(q.male[0], q.male[1] + 0.3, q.male[2]), () => W.aggancia('male'), '#1F3864');
  };
  W.mostraSegnali = function (liv) {
    if (!W.sSi) return; const qui = M().livello === liv && !M().nascondiSegnali && !CVR.facileOra; W.sSi.mostra(qui && W.aggancio !== 'si'); W.sNo.mostra(qui && W.aggancio === 'si'); if (W.sMale) W.sMale.mostra(qui && W.aggancio === 'no' && G().livello === 'Avanzato');
  };

  /* ---------- controllo, più volte al secondo ---------- */
  let storia = [], sopra = null, sicuro = null, ultimo = 0, avviso = 0; const p = new THREE.Vector3(), q1 = new THREE.Quaternion(), e1 = new THREE.Euler();
  const inGioco = () => { const g = G(); if (W.inCorso || W.pausa || g.pannelloAperto) return false; return C().scuola ? !!CVR.Scuola && ['provo', 'solo'].includes(CVR.Scuola.fase) : ['giro', 'base', 'dopo'].includes(g.fase); };
  W.tick = function (ora) {
    if (ora - ultimo < 70 || !W.zone.length || !inGioco()) { if (ora < ultimo) ultimo = 0; return; } const dt = ora - ultimo; ultimo = ora; M().piedi(p);
    const o = G().puntoOss; if (o && G().fase !== 'giro' && !C().scuola && Math.hypot(p.x - o.pos.x, p.z - o.pos.z) < 1.1) { sopra = null; return; }   // dove il gioco ti mette a osservare non si muore
    const s = storia[storia.length - 1]; if (!s || Math.hypot(s.x - p.x, s.z - p.z) > 0.3) { CVR.camera.object3D.getWorldQuaternion(q1); e1.setFromQuaternion(q1, 'YXZ'); storia.push({ t: ora, x: p.x, y: p.y, z: p.z, r: e1.y + Math.PI, l: M().livello }); if (storia.length > 60) storia.shift(); }
    const stesso = (z) => z.y === undefined || Math.abs(z.y - p.y) < 1.2, vive = W.zone.filter((z) => stesso(z) && attiva(z)), z = vive.find((q) => dentro(q, p));
    if (z) { if (!sopra || sopra.z !== z) sopra = { z, da: 0 }; else sopra.da += dt; if (sopra.da >= TIPI[z.tipo || 'vuoto'].attesa) { sopra = null; W.succede(z); } return; }
    sopra = null; const vicino = vive.find((q) => dentro(q, p, 0.5));
    if (vicino) { if (ora - avviso > 900) { avviso = ora; [CVR.manoDominante, CVR.manoNonDominante].forEach((m) => CVR.vibra(m, 0.45, 130)); CVR.Suoni.tono(110, 0.16, 'sine', 0.05); } } else sicuro = { p: p.clone(), l: M().livello };
  };

  /* ---------- buio ---------- */
  function velo() {
    if (!W.velo) { W.velo = new THREE.Mesh(new THREE.SphereGeometry(0.72, 20, 14), new THREE.MeshBasicMaterial({ color: 0x05070a, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false })); W.velo.renderOrder = 6; CVR.camera.object3D.add(W.velo); }
    return W.velo;
  }
  function sfuma(a, ms, poi) { const v = velo(), da = v.material.opacity, n = giro; v.visible = true; let u = 0; CVR.anima((dt) => { if (n !== giro) return false; u = Math.min(1, u + dt / ms); v.material.opacity = da + (a - da) * u; if (u < 1) return true; if (a === 0) v.visible = false; if (poi) poi(); return false; }); }
  const davanti = () => { const e = G().P && G().P.el; if (e) e.object3D.traverse((m) => { if (m.isMesh) { m.renderOrder = 9; m.material.transparent = true; } }); };
  const dopo = (ms, fn) => { let u = 0; const n = giro; CVR.anima((dt) => { if (n !== giro) return false; u += dt; if (u < ms) return true; fn(); return false; }); };
  const cartella = (si) => { const c = G().C; if (c && c.el) c.el.object3D.visible = !!(si && c.spec); };   // nella Partita facile la cartellina non c'è
  function apri(x, ang) { cartella(false); W.parla = true; G().apri(x, undefined, ang); W.parla = false; if (velo().visible) setTimeout(davanti, 60); }
  const testo = (x, o) => Object.assign(G().testoV(x), { t: t(x) }, o || {});

  /* ---------- che cosa succede ---------- */
  W.succede = function (z) {
    const tipo = z.tipo || 'vuoto', come = tipo === 'vuoto' || tipo === 'acqua' ? tenuto() : 'no'; W.inCorso = true; W.ultima = { z, tipo, come }; CVR.Voce.ferma(); G().chiudi();
    if (W.grado() === 'spenta') return sfiorato(z, tipo);
    if (come === 'si') return trattenuto(z);
    if (C().scuola) CVR.Scuola.sospendi();   // la procedura riparte: quello che stava per succedere non serve più
    W.cadute++; const rig = M().rig.object3D, y0 = rig.position.y, forte = W.grado() === 'completa'; W.ultima.y0 = y0;
    [CVR.manoDominante, CVR.manoNonDominante].forEach((m) => CVR.vibra(m, 1, 420)); CVR.Suoni.impostaVento(0);
    if (tipo === 'corrente') [0, 0.1, 0.2].forEach((q) => CVR.Suoni.tono(1900, 0.05, 'square', 0.07, q));
    if (forte && tipo === 'vuoto') { let u = 0; CVR.anima((dt) => { u = Math.min(1, u + dt / 300); rig.position.y = y0 - 0.38 * u * u; if (u < 1) return true; rig.position.y = y0; return false; }); }
    sfuma(1, forte ? 260 : 520, () => { CVR.Suoni.tono(forte ? 46 : 60, 0.55, 'sine', forte ? 0.34 : 0.16); if (forte) CVR.Suoni.tono(88, 0.16, 'square', 0.16); dopo(forte ? 1900 : 1100, () => fine(z, tipo, come)); });
  };
  const perche = (z, tipo, come) => { const l = [z.che]; if (tipo === 'vuoto' && W.quota()) l.push(come === 'male' ? V('Il cordino era agganciato al punto sbagliato: non ha retto.') : V('Avevi l\'imbracatura, ma il cordino non era agganciato: da sola non ferma nessuno.')); return l; };
  function fine(z, tipo, come) {
    const l = perche(z, tipo, come), scuola = !!C().scuola;
    apri({ blocchi: [{ tipo: 'etichetta', t: t(scuola ? T_('Procedura da rifare') : T_('Partita finita')) }, { tipo: 'titolo', t: t(TIPI[tipo].titolo) }].concat(l.map((x) => ({ tipo: 'esito', ok: false, t: t(x), v: x })), [{ tipo: 'bottoni', voci: [{ id: 'rivedi', t: t(T_('Rivedi i dieci secondi prima')), stile: 'primario' }, { id: 'via', t: t(scuola ? T_('Rifaccio la procedura') : T_('Ricomincio')) }] }]),
      azione: (id) => { G().chiudi(); if (id === 'rivedi') rivedi(z, () => riparti(z, tipo, come)); else riparti(z, tipo, come); } });
  }
  function riparti(z, tipo, come) {
    const via = () => { W.inCorso = false; cartella(true); sfuma(0, 500); };
    G().riprendi(true);
    if (C().scuola) { W.azzera(); CVR.Scuola.daCapo(); return via(); }
    G().salvaCaduta({ tipo: t(TIPI[tipo].titolo), che: z.che, come }); W.azzera(); W.riparte = true; G().avvia(); W.riparte = false; via();
  }
  function torna(fn) { const s = sicuro || { p: CVR.S.punti.accesso.clone(), l: M().livello }; M().vai(s.l, s.p.clone(), undefined, true); if (fn) fn(); }
  function sfiorato(z, tipo) {
    W.sfiorate++; CVR.Suoni.no(); apri({ blocchi: [{ tipo: 'etichetta', t: t(T_('Fermo')) }, { tipo: 'titolo', t: t(T_('Qui la partita finiva')) }].concat(perche(z, tipo, tenuto()).map((x) => ({ tipo: 'esito', ok: false, t: t(x), v: x })), [testo(z.gesto, { peso: 700 }), { tipo: 'bottoni', voci: [{ id: 'ok', t: t(T_('Torno indietro')), stile: 'primario' }] }]), azione: () => { G().chiudi(); torna(); W.inCorso = false; cartella(true); G().riprendi(); } });
  }
  function trattenuto(z) {
    W.trattenute++; const rig = M().rig.object3D, y0 = rig.position.y; CVR.Suoni.scivolata(); [CVR.manoDominante, CVR.manoNonDominante].forEach((m) => CVR.vibra(m, 1, 380));
    let u = 0; CVR.anima((dt) => { u += dt / 1000; rig.position.y = y0 + (u < 0.3 ? -0.5 * (u / 0.3) ** 2 : -0.5 - 0.05 * Math.sin(Math.min(1, (u - 0.3) / 0.3) * Math.PI)); return u < 0.9; }); sfuma(0.72, 420);
    const x = V('Il cordino ti ha tenuto. Sei appeso all\'imbracatura: che cosa fai?'), giusto = V('Giusto. Appesi e fermi si sta male in poco tempo: per questo il soccorso si organizza prima di salire. L\'imbracatura che ha fermato una caduta non si usa più.'), male = V('Da soli si consumano le forze e si peggiora. Si chiama subito aiuto e si muovono le gambe finché arrivano.');
    const chiedi = () => apri({ blocchi: [{ tipo: 'etichetta', t: t(T_('Caduta trattenuta')) }, testo(x), { tipo: 'bottoni', voci: [{ id: 'si', t: t(T_('Chiamo aiuto e muovo le gambe')) }, { id: 'no', t: t(T_('Provo a risalire da solo')) }, { id: 'no2', t: t(T_('Resto fermo e aspetto che passi')) }] }], azione: (id) => { const ok = id === 'si', y = ok ? giusto : male; if (ok) CVR.Suoni.ok(); else CVR.Suoni.no();
      apri({ blocchi: [{ tipo: 'esito', ok, t: t(y), v: y }].concat(ok ? [testo(z.gesto, { peso: 700 })] : [], [{ tipo: 'bottoni', voci: [{ id: 'ok', t: t(ok ? T_('La squadra mi riporta su') : T_('Riprovo')), stile: 'primario' }] }]), azione: () => { G().chiudi(); if (!ok) return chiedi(); rig.position.y = y0; torna(); W.inCorso = false; cartella(true); sfuma(0, 600); G().riprendi(); } }); } });
    dopo(1500, chiedi);
  }

  /* ---------- i dieci secondi prima, visti da fuori ---------- */
  function rivedi(z, poi) {
    const ora = storia.length ? storia[storia.length - 1].t : 0; let l = storia.filter((s) => ora - s.t < 10000); if (l.length < 2) l = storia.slice(-3); if (!l.length) return poi();
    const liv = l[l.length - 1].l; l = l.filter((s) => s.l === liv).slice(-7); const c = P3(z.x, l[l.length - 1].y, z.z); let a = l.slice().reverse().find((s) => !dentro(z, s, 0.25)) || l[0];
    if (dentro(z, a, 0.25)) a = { x: z.x, y: a.y, z: z.z + z.d / 2 + 1.2, r: Math.PI, l: liv }; const bordo = P3(a.x, a.y, a.z), d = c.clone().sub(bordo); d.y = 0; if (d.length() < 0.2) d.set(0, 0, -1); d.normalize();
    // si guarda di lato, a tre metri e mezzo: dalla parte più vicina al centro della scena
    const lato = P3(-d.z, 0, d.x), prova = [1, -1].map((s) => bordo.clone().addScaledVector(lato, 3.3 * s).addScaledVector(d, -1.0)).sort((q, r) => Math.hypot(q.x, q.z - 1) - Math.hypot(r.x, r.z - 1)), oss = prova.find((q) => !W.zone.some((k) => attiva(k) && dentro(k, q, 0.3))) || prova[0];
    const op = CVR.nuovoOperaio({ aspetto: 'ionut', pos: P3(l[0].x, l[0].y, l[0].z), direzione: l[0].r, posa: 'fermo', sottogola: true, imbracatura: !!W.quota() }); replay = { op, tu: null };
    cartella(false); M().vai(liv, oss, P3(bordo.x + d.x * 0.3, bordo.y + 0.9, bordo.z + d.z * 0.3), true); const fv = bordo.clone().sub(oss), destra = d.x * -fv.z + d.z * fv.x > 0; let tu = null; sfuma(0, 500);
    const passi = [{ tipo: 'posa', posa: 'fermo', dur: 0.8 }]; l.slice(1).concat([a]).filter((s) => !dentro(z, s)).forEach((s) => passi.push({ tipo: 'vai', a: P3(s.x, s.y, s.z), vel: 1.7 })); passi.push({ tipo: 'posa', posa: 'passo', dur: 0.3, verso: Math.atan2(d.x, d.z) });
    let finito = false; const chiudi = () => { if (finito) return; finito = true; CVR.Suoni.tono(660, 0.12, 'sine', 0.08); CVR.S.evidenzia(P3(bordo.x, bordo.y + 0.05, bordo.z)); tu = new CVR.Segnale({ testo: t(T_('Tu')), pos: P3(op.g.position.x, bordo.y + 2.15, op.g.position.z), azione: () => {}, colore: '#1F3864', larghezza: 0.5, altezza: 0.2 }); replay.tu = tu; dopo(700, () => apri({ blocchi: [{ tipo: 'etichetta', t: t(T_('Un attimo prima')) }, { tipo: 'titolo', t: t(T_('Qui hai deciso')) }, testo(z.gesto, { peso: 700, colore: CVR.COL.blu }), { tipo: 'bottoni', voci: [{ id: 'ok', t: t(C().scuola ? T_('Rifaccio la procedura') : T_('Ricomincio')), stile: 'primario' }] }], azione: () => { G().chiudi(); sfuma(1, 300, () => { togliReplay(); poi(); }); } }, destra ? 0.62 : -0.62)); };
    passi.push({ tipo: 'chiama', fn: chiudi }); passi.push({ tipo: 'posa', posa: 'passo', dur: 999, verso: Math.atan2(d.x, d.z) }); op.sequenza(passi); dopo(14000, chiudi);
  }

  /* ---------- la tentazione: una scorciatoia credibile, una volta per partita ---------- */
  W.tentazione = function (d, poi) {
    const g = G(), fine = (scelta) => { g.tentazione = { scelta, sec: d.sec }; poi(); };
    CVR.Suoni.radio(); g.apri({ blocchi: [{ tipo: 'etichetta', t: d.chi }, testo(d.t), { tipo: 'bottoni', voci: CVR.mescola([{ id: 'male', t: t(d.no) }, { id: 'bene', t: t(d.si) }]) }], azione: (id) => {
      const ok = id === 'bene', x = ok ? d.bene : d.male; if (ok) CVR.Suoni.ok(); else CVR.Suoni.no();
      g.apri({ blocchi: [{ tipo: 'esito', ok, t: t(x), v: x }, { tipo: 'bottoni', voci: [{ id: 'ok', t: t('Avanti'), stile: 'primario' }] }], azione: () => { g.chiudi(); fine(id); } });
    } });
  };
  W.conto = function (poi) {
    const g = G(), k = g.tentazione; if (!k) return poi(); const ok = k.scelta === 'bene', x = ok ? V('È il tempo che costa fare bene quel gesto. In un anno di lavoro sono pochi minuti.') : V('Ecco quanto valeva la scorciatoia. Dall\'altra parte della bilancia c\'era la tua salute.');
    g.apri({ blocchi: [{ tipo: 'etichetta', t: t(T_('Il conto della scorciatoia')) }, { tipo: 'titolo', t: t(ok ? T_('Hai speso {n} secondi in più') : T_('Hai risparmiato {n} secondi'), { n: k.sec }) }, testo(x), { tipo: 'bottoni', voci: [{ id: 'ok', t: t('Avanti'), stile: 'primario' }] }], azione: () => { g.chiudi(); poi(); } });
  };
})();
