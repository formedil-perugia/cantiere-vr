/* Cantiere VR · Scuola guida della PLE: vedo, provo con la guida, faccio da solo.
   Ogni procedura passa per tre fasi. Da solo non ci sono frecce: chi salta un passo vede la conseguenza sulla macchina,
   legge il perché e riparte da prima dell'errore. Alla fine una scheda per il docente, senza nomi. */
(function () {
  'use strict';
  const CVR = window.CVR, THREE = window.THREE, T_ = (x) => x, V = (x) => x, PLE = CVR.PLE, K = CVR.ScuolaPLE, Q = CVR.ScuolaModuli, RAD = Math.PI / 180;
  const P3 = (x, y, z) => new THREE.Vector3(x, y, z), t = (x, v) => CVR.t(x, v), G = () => CVR.Gioco, M = () => CVR.Mov, A = () => PLE.A;
  const X = (CVR.Scuola = { fase: '' });
  let mod = null, ip = 0, pr = null, x = null, fatti = new Set(), segni = [], occupato = false, cur = null, rosa = null, paolo = null, luca = null, prova = null, turno = 0, ultimo = 0, inQuota = null, visto = '', inizioT = 0, inizioFase = 0;
  const AIUTO = 40000, FASI = { vedo: T_('Guarda Rosa'), provo: T_('Prova con la guida'), solo: T_('Da solo') };
  const testo = (s) => Object.assign(G().testoV(s), { t: t(s) }), pulito = (s) => String(s).replace(/\.$/, '');

  /* ---------- attese: contano il tempo del gioco, e cadono se la fase cambia ---------- */
  function dopo(ms, fn) { const n = turno; PLE.anima(Math.max(1, ms), () => {}, () => { if (n === turno) fn(); }); }
  function parla(testi, minimo, fn) {
    const n = turno, v = CVR.opz('voce') && testi.some((s) => CVR.Voce.disponibile(s)); if (v) CVR.Voce.sequenza(testi);
    let u = 0; const lungo = v ? 1800 : 1500 + testi.reduce((a, s) => a + t(s).length, 0) * 50;
    CVR.anima((dt) => { if (n !== turno) return false; u += dt; if (u < Math.max(minimo || 0, lungo) || (v && CVR.Voce.attiva && u < 25000)) return true; dopo(350, fn); return false; });
  }

  /* ---------- persone ---------- */
  function persona(chi, p, r, altro) { return CVR.nuovoOperaio(Object.assign({ aspetto: chi, pos: P3(...p), direzione: r || 0, posa: 'fermo', sottogola: true }, altro || {})); }
  const togli = (op) => { if (op && CVR.operai.has(op)) CVR.togliOperaio(op); return null; };
  const verso = (da, a) => Math.atan2(a[0] - da[0], a[2] - da[2]);
  /* Rosa gira sempre dal lato del quadro: esce sulla corsia, la percorre, rientra al posto nuovo */
  function porta(st, mira, fine) {
    const da = rosa.g.position, passi = [], v = 2.6; const a = CVR.Strada ? CVR.Strada.posto(P3(st[0], 0, st[1]), rosa) : P3(st[0], 0, st[1]);
    if (Q.diretto) { if (da.distanceTo(a) > 0.25) passi.push({ tipo: 'vai', a, vel: v }); } else if (da.distanceTo(a) > 0.25) { if (da.distanceTo(a) > 1.4) passi.push({ tipo: 'vai', a: P3(3.2, 0, da.z), vel: v }, { tipo: 'vai', a: P3(3.2, 0, Math.min(9, a.z)), vel: v }); passi.push({ tipo: 'vai', a, vel: v }); }
    const n = turno; passi.push({ tipo: 'chiama', fn: () => { if (n === turno) fine(); } }, { tipo: 'posa', posa: 'lavoro', dur: 2.4, verso: verso([a.x, 0, a.z], mira) }, { tipo: 'posa', posa: 'fermo', dur: 0.2, verso: verso([a.x, 0, a.z], mira) }); rosa.sequenza(passi);
  }
  function sulCestello(op) { inQuota = op; segui(); }
  function segui() { if (!inQuota || !CVR.operai.has(inQuota)) return; const p = A().dentro(0.1, -0.18); inQuota.g.position.copy(p); inQuota.g.rotation.y = Math.PI; inQuota.direzione = Math.PI; if (inQuota.ancoraFissa) inQuota.ancoraFissa.copy(A().ancora()); }

  /* ---------- luogo dei segnali ---------- */
  /* da solo i segnali dello stesso luogo stanno su due colonne, mescolati: l'ordine non si deve leggere dalla posizione */
  function puntoDi(s) {
    if (s.c) return P3(...s.c); const l = Q.LUOGHI[s.l], n = X.fase === 'solo' ? Math.max(0, (posti[s.l] || []).indexOf(s)) : 0, due = X.fase === 'solo' && (posti[s.l] || []).length > 1;
    const lato = due ? (n % 2 ? -0.33 : 0.33) : 0, dx = Q.diretto && !l.lato ? lato : 0;
    return P3(l.base[0] + dx, l.base[1] + (s.dy || 0) + 0.2 * Math.floor(n / 2), l.base[2] + (dx ? 0 : lato));
  }
  const mondo = (s) => { const p = puntoDi(s); return s.c ? PLE.el.object3D.localToWorld(p) : p; };
  function togliSegni() { sparsi = false; segni.forEach((s) => { const l = M().segnali, i = l.indexOf(s); if (i >= 0) l.splice(i, 1); CVR.segnali.delete(s); s.p.distruggi(); }); segni = []; }
  let posti = {};
  function creaSegni() {
    togliSegni(); posti = {}; if (X.fase === 'solo') CVR.mescola(pr.passi.concat(pr.falsi || [])).forEach((s) => { if (s.l) (posti[s.l] = posti[s.l] || []).push(s); });
    pr.passi.concat(X.fase === 'solo' ? pr.falsi || [] : []).forEach((s) => {
      if (s.leve) return; const largo = t(s.t).length > 30;
      const g = new CVR.Segnale({ testo: pulito(t(s.t)), pos: puntoDi(s), azione: () => tocca(s), colore: '#E8711A', genitore: s.c ? PLE.el : null, larghezza: s.c ? (largo ? 0.5 : 0.42) : 0.62, altezza: s.c ? 0.15 : 0.18 });
      g.it = s.t; g.mostrato = t(s.t); g.chiave = s.k; g.passo = s; g.base = g.el.object3D.position.clone(); g.livelloSegnale = '-'; M().segnali.push(g); segni.push(g);
    });
  }
  const daFare = () => pr.passi.filter((s) => !fatti.has(s.k)), adesso = () => daFare()[0];
  function mostra() {
    const s0 = adesso();
    segni.forEach((g) => { const s = g.passo; g.livelloSegnale = occupato || fatti.has(s.k) || X.fase === 'vedo' || (X.fase === 'provo' && s !== s0) ? '-' : s.c ? 'cestello' : 'terra'; });
    const lv = X.fase !== 'vedo' && !occupato && M().livello === 'cestello' && daFare().some((s) => !!s.leve) && (X.fase === "solo" || !!(s0 && s0.leve));
    if (PLE.manovra && !lv) PLE.ferma(); PLE.manovra = lv; PLE.mostra(); M().aggiornaSegnali();
    const sg = X.fase === 'solo' && pr.sagoma && daFare().some((s) => s.k === 'sposta' || pr.insieme) ? pr.sagoma : X.fase === 'provo' && s0 && s0.leve ? pr.sagoma : null; K.sagoma(sg);
  }

  /* ---------- avvio e scelta della procedura ---------- */
  X.avvia = function () {
    turno++; [rosa, paolo, luca].forEach(togli); rosa = luca = null; inizioT = Date.now();
    mod = Q.lista[Math.max(0, Math.min(3, (Number(CVR.impostazioni.modulo) || 1) - 1))] || Q.lista[0]; X.modulo = mod; X.esiti = {}; X.salvato = false;
    PLE.scuola = regole; PLE.mosse = { bene: 0, senza: 0 }; PLE.visto = {}; PLE.chiesto = {}; PLE.attiva = false; PLE.passo = -1; PLE.scatti = CVR.leggiLocale('cvr_ple_scatti', false);
    rosa = persona('rosa', Q.rosa || [3.0, 0, 7.6], 0.3); paolo = persona('paolo', Q.paolo || [6.6, 0, -1.6], -0.3);
    PLE.scriviTarga(); K.targhe.forEach((m) => m.scrivi(false)); PLE.testoModo(); if (!X.acceso) { X.acceso = true; CVR.anima(tick); }
    K.azzera(); CVR.Suoni.impostaVento(0); M().vai('terra', CVR.S.punti.partenza.clone(), Q.diretto ? P3(0, 1.4, 0) : P3(1, 1.4, 5), true); fase('intro');
    const n = turno; setTimeout(() => {
      if (n !== turno) return;
      CVR.Percorso.ripasso(() => G().apri({ blocchi: [{ tipo: 'etichetta', t: (mod.unico ? t('Scuola') + ' · ' + t(mod.nome) : t('Scuola PLE · modulo {n} di 4', { n: mod.n })) }, { tipo: 'titolo', t: t(mod.nome) }, testo(V('Impari una procedura alla volta. Prima guardi Rosa, poi provi con la guida, alla fine fai da solo.')),
        { tipo: 'dati', coppie: mod.procedure.map((p, i) => [`${i + 1}. ${t(p.nome)}`, '']) }, { tipo: 'esito', ok: null, t: t(mod.unico ? T_('È un allenamento: non sostituisce la prova pratica in laboratorio.') : T_('È un allenamento: non sostituisce la prova pratica sulla macchina vera.')) }, { tipo: 'bottoni', voci: [{ id: 'ok', t: t('Comincio'), stile: 'primario' }] }], azione: () => { G().chiudi(); apriProcedura(0); } }));
    }, 500);
  };
  function fase(f) { X.fase = f; turno++; occupato = false; cur = null; ultimo = CVR.tempo; if (CVR.Guida) CVR.Guida.ferma(); }
  function apriProcedura(i) {
    ip = i; pr = mod.procedure[i]; X.procedura = pr; fase('intro'); togliSegni(); prepara();
    G().apri({ blocchi: [{ tipo: 'etichetta', t: mod.unico ? t('Procedura {n} di {d}', { n: i + 1, d: mod.procedure.length }) : t('Modulo {m} · procedura {n} di {d}', { m: mod.n, n: i + 1, d: mod.procedure.length }) }, { tipo: 'titolo', t: t(pr.nome) }, testo(V('Rosa ti fa vedere come si fa e ti spiega il perché di ogni passo.')),
      { tipo: 'bottoni', voci: [{ id: 'vedo', t: t(T_('Guardo Rosa')), stile: 'primario' }, { id: 'provo', t: t(T_('L\'ho già vista: provo con la guida')) }, { id: 'solo', t: t(T_('Sono esperto: provo subito da solo')) }] }], azione: (id) => { G().chiudi(); pr.subito = id === 'solo'; if (id === 'vedo') vedo(); else faccio(id); } });
  }
  /* rimette macchina e persone all'inizio della procedura */
  function prepara(chi) {
    fatti = new Set(); inQuota = null; luca = togli(luca); CVR.giocatoreAgganciato = false; G().agganciato = false; PLE.manovra = false; PLE.ferma(); PLE.visto = {}; PLE.chiesto = {};
    const o = G().dpiObj; if (o) { const metti = pr.k === 'sali' || !!Q.diretto; o.casco.visible = o.imbrac.visible = metti; }
    const scegli = () => Math.floor(Math.random() * 4), solo = X.fase === 'solo', nomi = (pr.passi || []).filter((s) => s.guasto).map((s) => s.k);
    x = { chi: chi || 'io', angolo: scegli(), caso: Math.random() < 0.5 ? 1 : 0, colpi: 0, guasti: !pr.guasti || chi === 'rosa' ? [] : CVR.mescola(nomi).slice(0, solo ? pr.guasti : 1),
      sali: () => { if (x.chi === 'rosa') sulCestello(rosa); else { const p = A().dentro(); M().vai('cestello', p, p.clone().add(P3(0, 1.4, -3))); } },
      esci: () => { if (x.chi === 'rosa') { inQuota = null; rosa.g.position.set(1.75, 0, -0.5); } else M().vai('terra', P3(1.9, 0, -0.9), P3(0.8, 1.2, 1)); },
      aggancia: (si) => { CVR.Suoni.aggancio(); if (x.chi === 'rosa') { rosa.ancoraFissa = A().ancora(); if (rosa.cordino) rosa.aggancia(si); } else { CVR.giocatoreAgganciato = si; G().agganciato = si; } } };
    x.rosa = () => rosa;
    if (X.forza) Object.assign(x, X.forza); pr.inizio(); x.guasti.forEach((k) => K.difetti[k](true));
    if (pr.luca) { luca = persona('luca', [0, 0, 0], Math.PI, { posa: pr.luca, imbracatura: true, cordino: 'trattenuta' }); luca.ancoraFissa = A().ancora(); luca.aggancia(true); x.luca = luca; sulCestello(luca); }
    CVR.S.aggiornaOmbre();
  }
  function guarda(l) { if (visto === l && M().livello === 'terra') return; visto = l; const p = Q.LUOGHI[l]; M().vai('terra', P3(p.vista[0], 0, p.vista[1]), P3(...p.mira)); }

  /* ---------- 1. vedo ---------- */
  function vedo() {
    fase('vedo'); visto = ''; togliSegni(); prepara('rosa'); rosa = togli(rosa); rosa = persona('rosa', Q.diretto ? [0.6, 0, 0.6] : [2.4, 0, pr.k === 'sali' ? 9 : 4], 0.3, { dpi: pr.dpi, imbracatura: !!pr.inCesto || pr.k === 'sali' && !Q.diretto || !!Q.imbracatura, cordino: pr.inCesto || pr.k === 'sali' ? 'trattenuta' : undefined });
    if (M().livello !== 'terra') M().vai('terra', P3(4.6, 0, 2), P3(0, 1.4, 1), true);
    if (pr.inCesto) { sulCestello(rosa); rosa.ancoraFissa = A().ancora(); rosa.aggancia(true); guarda('largo'); }
    dopo(700, () => mostraPasso(0));
  }
  function mostraPasso(i) {
    const s = pr.passi[i];
    if (!s) { cur = null; return dopo(500, fineVedo); }
    // la spiegazione parte subito, l'azione quando Rosa è arrivata: si va avanti quando sono finite tutte e due
    let resta = 2; const poi = () => { if (--resta === 0) { fatti.add(s.k); mostraPasso(i + 1); } };
    const spiega = () => { cur = { s, i }; parla([s.t, s.p], 0, poi); };
    const agisce = () => dopo(500, () => { const f = (r) => { if (r === 'ancora') s.fa(x, f); else poi(); }; if (s.leve) muoviLeve(s.leve.slice(), poi); else if (s.fa) s.fa(x, f); else dopo(600, poi); });
    cur = null; if (inQuota === rosa || s.c || s.leve) { guarda(s.leve || inQuota === rosa && A().s.a > 0.1 ? 'largo' : 'cesto'); dopo(500, () => { spiega(); agisce(); }); return; }
    guarda(s.l); const l = Q.LUOGHI[s.l]; dopo(400, spiega); porta(l.st, l.mira, agisce);
  }
  function muoviLeve(l, fine) { const g = l.shift(); if (!g) return fine(); const k = 'alr'[g[0]], d = Math.abs(A().s[k] - g[1]); if (d < 1e-3) return muoviLeve(l, fine); Q.muovi(k, g[1], 1400 + d * (k === 'l' ? 800 : 3200), () => muoviLeve(l, fine)); }
  function fineVedo() {
    fase('scelta'); G().apri({ blocchi: [{ tipo: 'etichetta', t: t(pr.nome) }, { tipo: 'titolo', t: t(T_('Ora tocca a te')) }, testo(V('Rifai gli stessi passi: la guida ti dice che cosa fare, uno alla volta.')), { tipo: 'bottoni', voci: [{ id: 'provo', t: t(T_('Provo con la guida')), stile: 'primario' }, { id: 'vedo', t: t(T_('Rivedo Rosa')) }] }], azione: (id) => { G().chiudi(); if (id === 'vedo') vedo(); else faccio('provo'); } });
  }

  /* ---------- 2. provo, 3. da solo ---------- */
  function faccio(f) {
    fase(f); inizioFase = CVR.tempo; prepara('io'); rosa = togli(rosa); rosa = persona('rosa', Q.diretto ? [5.4, 0, 2.6] : [6.4, 0, 5.4], -1.9); visto = '';
    if (f === 'solo') prova = { err: {}, aiuti: new Set(), tot: pr.passi.length + (pr.falsi || []).length + (pr.sguardi ? 1 : 0) + (pr.situazione !== undefined ? 1 : 0) };
    creaSegni();
    if (pr.inCesto) { const p = A().dentro(); M().vai('cestello', p, p.clone().add(P3(0, 1.3, -3)), true); CVR.giocatoreAgganciato = G().agganciato = true; }
    else { const s = pr.passi[0], l = Q.LUOGHI[f === 'provo' ? s.l : pr.da || { sali: 'ritrovo', posto: 'largo', malore: 'largo', bloccata: 'largo', giro: 'targa' }[pr.k] || s.l]; M().vai('terra', P3(l.vista[0], 0, l.vista[1]), P3(...l.mira), true); }
    mostra(); if (f === 'solo') CVR.Voce.disponibile(pr.sfida) && CVR.Voce.parla(pr.sfida);
  }
  const mancano = (s) => (pr.libero ? [] : pr.passi.slice(0, pr.passi.indexOf(s)).filter((q) => !fatti.has(q.k)));
  function tocca(s) {
    if (occupato || G().pannelloAperto || (X.fase !== 'provo' && X.fase !== 'solo') || fatti.has(s.k)) return;
    if (!s.c) { const q = M().piedi(), p = mondo(s); if (Math.hypot(q.x - p.x, q.z - p.z) > 5) { const v = CVR.Guida.vicino(p, q); if (v) { CVR.Guida.spostato = true; M().vai('terra', v, p); return; } } }
    if ((pr.falsi || []).includes(s)) return errore(s, true);
    const m = mancano(s); if (m.length) return errore(m[0]);
    if (s.chiedi) return chiedi(s); esegui(s);
  }
  function chiedi(s) {
    const d = s.chiedi(x);
    G().apri({ blocchi: [{ tipo: 'etichetta', t: pulito(t(s.t)) }, Object.assign(testo(d.domanda), { peso: 700 }), { tipo: 'bottoni', colonne: 2, alto: 1.4, voci: d.voci.map((v) => ({ id: v.id, t: t(v.t) })) }], azione: (id) => {
      if (id === d.giusta) { CVR.Suoni.ok(); G().chiudi(); G().apri({ blocchi: [{ tipo: 'esito', ok: true, t: t(d.bene), v: d.bene }, { tipo: 'bottoni', voci: [{ id: 'ok', t: t('Avanti'), stile: 'primario' }] }], azione: () => { G().chiudi(); esegui(s); } }); return; }
      segna(s.k); CVR.Suoni.no(); G().apri({ blocchi: [{ tipo: 'esito', ok: false, t: t(d.male), v: d.male }, { tipo: 'bottoni', voci: [{ id: 'ok', t: t(T_('Riprovo')), stile: 'primario' }] }], azione: () => { G().chiudi(); ultimo = CVR.tempo; chiedi(s); } });
    } });
  }
  function esegui(s) {
    occupato = true; mostra(); CVR.Suoni.ok(); CVR.vibra(CVR.manoDominante, 0.7, 70); const n = turno;
    const fine = (r) => { if (n !== turno) return; occupato = false; ultimo = CVR.tempo; if (r === 'ancora') { mostra(); return; } compiuto(s); };
    if (s.fa) s.fa(x, fine); else dopo(500, fine);
  }
  function compiuto(...l) {
    l.forEach((s) => fatti.add(s.k)); ultimo = CVR.tempo; mostra();
    if (daFare().length) return; occupato = true; mostra(); CVR.Suoni.trovato(); dopo(900, () => (X.fase === 'provo' ? fineProvo() : pr.situazione !== undefined ? situazione() : fineSolo()));
  }
  /* una caduta: la procedura riparte dall'inizio, nella stessa fase; quando si era da soli l'errore resta sulla scheda */
  X.sospendi = () => { turno++; };
  X.daCapo = function () { const f = X.fase === 'provo' ? 'provo' : 'solo', e = f === 'solo' && prova ? prova.err : {}; e.caduta = (e.caduta || 0) + 1; faccio(f); if (f === 'solo') Object.assign(prova.err, e); };
  const segna = (k) => { if (X.fase === 'solo' && prova) prova.err[k] = (prova.err[k] || 0) + 1; };
  /* la conseguenza: prima si vede sulla macchina, poi si legge il perché, infine si riparte da prima dell'errore */
  function errore(s, falso) {
    if (occupato) return; occupato = true; segna(falso ? 'falso-' + s.k : s.k); mostra(); CVR.Voce.ferma();
    effetto(s.eff, () => {
      const e = s.e || V('Hai saltato un passo.'), b = [{ tipo: 'etichetta', t: t(T_('Che cosa succede')) }, { tipo: 'esito', ok: false, t: t(e), v: e }];
      if (!falso) b.push(Object.assign(testo(s.t), { peso: 800, colore: CVR.COL.blu, dopo: 0.15 }), testo(s.p));
      b.push({ tipo: 'bottoni', voci: [{ id: 'ok', t: t(T_('Riprovo da qui')), stile: 'primario' }] });
      G().apri({ blocchi: b, azione: () => { G().chiudi(); occupato = false; ultimo = CVR.tempo; mostra(); } });
    });
  }
  function effetto(e, fine) {
    const q = Object.assign({}, K.q), m = A().mezzo, z0 = m.rotation.z, torna = () => { K.metti(q); m.rotation.z = z0; A().g.position.z = K.ZT; fine(); };
    CVR.Suoni.no(); CVR.vibra(CVR.manoDominante, 0.9, 160);
    if (K.effetti && K.effetti[e]) { const n = turno; return K.effetti[e](() => { if (n === turno) fine(); }); }
    if (e === 'allarme' || e === 'inclina') { K.metti({ allarme: true, testo: e === 'allarme' ? T_('ALLARME: movimento bloccato') : T_('ALLARME: macchina non in piano') }); PLE.anima(2300, (u) => { if (e === 'inclina') m.rotation.z = z0 + Math.sin(u * Math.PI) * 1.5 * RAD; }, torna); }
    else if (e === 'errore') { K.metti({ testo: T_('ERRORE: comando non attivo') }); dopo(1300, torna); }
    else if (e === 'scivola') { CVR.Suoni.tono(70, 0.6, 'sawtooth', 0.09); PLE.anima(1500, (u) => { A().g.position.z = K.ZT + Math.sin(u * Math.PI) * 0.16; }, torna); }
    else dopo(700, torna);
  }
  function fineProvo() {
    fase('scelta'); G().apri({ blocchi: [{ tipo: 'etichetta', t: t(pr.nome) }, { tipo: 'titolo', t: t(T_('Adesso da solo')) }, testo(V('Niente frecce e niente ordine scritto. Se sbagli vedi che cosa succede e riprovi.')), { tipo: 'bottoni', voci: [{ id: 'solo', t: t(T_('Comincio da solo')), stile: 'primario' }, { id: 'provo', t: t(T_('Riprovo con la guida')) }] }], azione: (id) => { G().chiudi(); faccio(id === 'provo' ? 'provo' : 'solo'); } });
  }
  function situazione() {
    const p = PLE.PASSI[pr.situazione], ferma = X.forza && X.forza.stop !== undefined ? X.forza.stop : Math.random() < 0.55, c = ferma ? p.stop : p.ok;
    G().apri({ blocchi: [{ tipo: 'etichetta', t: t(pr.nome) }, { tipo: 'titolo', t: t('Che cosa fai?') }, testo(c[0]), { tipo: 'bottoni', colonne: 2, alto: 1.4, voci: [{ id: 'stop', t: t('Mi fermo') }, { id: 'ok', t: t('Vado avanti') }] }], azione: (id) => {
      const bene = (id === 'stop') === ferma; if (bene) CVR.Suoni.ok(); else { CVR.Suoni.no(); segna('situazione'); }
      const y = ferma ? (bene ? V('Giusto fermarsi.') : V('Qui bisognava fermarsi.')) : (bene ? V('Giusto andare avanti.') : V('Qui si poteva andare avanti.'));
      G().apri({ blocchi: [{ tipo: 'esito', ok: bene, t: t(y), v: y }, testo(c[1]), { tipo: 'bottoni', voci: [{ id: 'ok', t: t('Avanti'), stile: 'primario' }] }], azione: () => { G().chiudi(); fineSolo(); } });
    } });
  }
  /* nome italiano di un errore: va nella scheda per il docente */
  function nome(p, k) { if (k === 'caduta') return T_('Caduta: procedura rifatta'); if (k === 'situazione') return T_('Decidere se fermarsi'); if (k === 'sguardi') return T_('Guardare prima di muovere'); const s = p.passi.concat(p.falsi || []).find((q) => (k.startsWith('falso-') ? k.slice(6) : k) === q.k); const x1 = pulito(s ? s.t : k); return k.startsWith('falso-') ? `Scelta sbagliata «${x1}»` : x1; }
  const giuste = (v) => v.tot - new Set(Object.keys(v.err).concat(Array.from(v.aiuti))).size;
  function fineSolo() {
    const e = X.esiti[pr.k] || (X.esiti[pr.k] = { p: pr, prove: [] }); e.prove.push(prova); const n = giuste(prova), pieno = n === prova.tot, ultima = ip === mod.procedure.length - 1; fase('scelta');
    const err = Object.keys(prova.err), aiuti = Array.from(prova.aiuti).filter((k) => !prova.err[k]), r = err.concat(aiuti).slice(0, 4);
    const b = [{ tipo: 'etichetta', t: t(pr.nome) }, { tipo: 'titolo', t: t(pieno ? T_('Fatto da solo, senza errori') : T_('Fatto, con qualche passo da rivedere')) }, { tipo: 'dati', coppie: [[t(T_('Giuste al primo colpo')), `${n} ${t('su')} ${prova.tot}`, pieno ? CVR.COL.verde : CVR.COL.arancio]].concat(r.map((k) => [k.startsWith('falso-') ? '«' + pulito(t(nomeGioco(pr, k))) + '»' : t(nomeGioco(pr, k)), prova.err[k] ? '✗' : '?', CVR.COL.arancio])) }];
    if (!pieno) b.push(testo(V('Rifai la prova: la seconda volta resta in mente di più.')));
    const conRosa = pr.subito && !pieno; if (conRosa) b.push(testo(V('Hai provato prima di vedere: adesso guarda Rosa e cerca il punto in cui hai fatto diverso.')));
    b.push({ tipo: 'bottoni', voci: (pieno ? ['avanti', 'rifai'] : conRosa ? ['vedo', 'rifai', 'avanti'] : ['rifai', 'avanti']).map((id, i) => ({ id, t: t(id === 'vedo' ? T_('Guardo Rosa') : id === 'rifai' ? T_('Rifaccio da solo') : ultima ? T_('Chiudo il modulo') : T_('Procedura seguente')), stile: i ? undefined : 'primario' })) });
    G().apri({ blocchi: b, azione: (id) => { G().chiudi(); if (id === 'vedo') { pr.subito = false; return vedo(); } if (id === 'rifai') return faccio('solo'); if (!ultima) return apriProcedura(ip + 1); if (mod.salto) CVR.Kit.salto(mod.salto, fineModulo); else fineModulo(); } });
  }
  const nomeGioco = (p, k) => { const s = p.passi.concat(p.falsi || []).find((q) => (k.startsWith('falso-') ? k.slice(6) : k) === q.k); return s ? s.t : nome(p, k); };

  /* ---------- fine del modulo e scheda per il docente ---------- */
  X.scheda = function () {
    const righe = [], err = [], aiuti = [], rivedere = new Set(), tutti = {}; let n = 0, d = 0;
    mod.procedure.forEach((p) => { const e = X.esiti[p.k]; if (!e) return; const a = e.prove[0], z = e.prove[e.prove.length - 1]; n += giuste(a); d += a.tot; righe.push(`${pulito(p.nome)}: ${giuste(a)}/${a.tot}` + (e.prove.length > 1 ? `, poi ${giuste(z)}/${z.tot}` : ''));
      e.prove.forEach((v) => { Object.entries(v.err).forEach(([k, q]) => { tutti[nome(p, k)] = (tutti[nome(p, k)] || 0) + q; }); v.aiuti.forEach((k) => { if (!aiuti.includes(nome(p, k))) aiuti.push(nome(p, k)); }); });
      Object.keys(z.err).concat(Array.from(z.aiuti)).forEach((k) => rivedere.add(nome(p, k))); });
    Object.entries(tutti).forEach(([k, q]) => err.push(`${k} (${q})`));
    return { n, d, note: [mod.unico ? `Fase: ${pulito(mod.nome)}` : `Modulo ${mod.n}: ${pulito(mod.nome)}`].concat(righe, [`ERRORI: ${err.join('; ') || 'nessuno'}`, `AIUTI: ${aiuti.join('; ') || 'nessuno'}`, `DA RIVEDERE: ${Array.from(rivedere).join('; ') || 'niente'}`]).join(' | ') };
  };
  function fineModulo() {
    fase('fine'); togliSegni(); const s = X.scheda(), min = Math.round((Date.now() - inizioT) / 6000) / 10;
    G().salvaScuola({ 'Modalità': mod.unico ? 'Scuola' : 'Scuola PLE', 'Livello': mod.unico ? '' : 'Modulo ' + mod.n, 'Durata giro (min)': min, 'Esito': `Da solo: ${s.n} su ${s.d} al primo colpo`, 'Note': s.note, 'Versione gioco': CVR.VERSIONE + ' · SCUOLA modulo ' + mod.n + ' · cantiere ' + CVR.Cantiere.k }).then(() => { X.salvato = true; if (X.fase === 'fine') pannelloFine(s); });
    pannelloFine(s);
  }
  function pannelloFine(s) {
    const c = mod.procedure.filter((p) => X.esiti[p.k]).map((p) => { const e = X.esiti[p.k].prove, a = e[0], z = e[e.length - 1]; return [t(p.nome), `${giuste(a)}/${a.tot}` + (e.length > 1 ? ` → ${giuste(z)}/${z.tot}` : ''), giuste(z) === z.tot ? CVR.COL.verde : CVR.COL.arancio]; });
    const b = [{ tipo: 'etichetta', t: (mod.unico ? t('Scuola') + ' · ' + t(mod.nome) : t('Scuola PLE · modulo {n} di 4', { n: mod.n })) }, { tipo: 'titolo', t: t(T_('Modulo completato')) }, { tipo: 'dati', coppie: c }, testo(V('Togli il visore per qualche minuto e racconta al docente il passo più difficile.')), { tipo: 'testo', t: X.salvato ? t(G().salvato || '') : '…', dim: 0.8, colore: CVR.COL.grigio }];
    if (CVR.Percorso.voce().length) b.push({ tipo: 'bottoni', voci: CVR.Percorso.voce() });
    b.push({ tipo: 'bottoni', voci: (!mod.unico && mod.n < 4 ? [{ id: 'dopo', t: t(T_('Modulo seguente')), stile: 'primario' }] : []).concat([{ id: 'rifai', t: t(T_('Rifaccio questo modulo')) }, { id: 'fine', t: t(T_('Ho finito')) }]) });
    G().apri({ blocchi: b, azione: (id) => { G().chiudi(); if (id === 'seguente') return CVR.Percorso.avanti(); if (id === 'fine') { G().fase = 'epilogo'; if (CVR.Mov.desktop) CVR.esci(); else CVR.avviso(t(T_('Puoi togliere il visore.')), true, 60000); return; } if (id === 'dopo') { CVR.impostazioni.modulo = mod.n + 1; CVR.salvaImpostazioni(); } X.avvia(); } });
  }

  /* ---------- le leve ---------- */
  const E = (k) => { for (const m of Q.lista) for (const p of m.procedure) { const s = p.passi.find((q) => q.k === k); if (s) return s; } return null; };
  let tipo = '';
  const regole = {
    alCentro: () => pr.k === 'chiudi',   // al rientro la rotazione si ferma da sola quando il braccio è in asse
    guidato: () => X.fase === 'provo',
    giusta() { const s = adesso(); if (!s || !s.leve) return null; for (const [i, v] of s.leve) { const d = v - A().s['alr'[i]]; if (Math.abs(d) > 1e-4) return { i, v: Math.sign(d), x: v }; } return null; },
    limite(n, k, v) {
      const no = (y) => { tipo = y; const s = pr.passi.find((q) => q.k === y) || E(y); return s.e || s.p; }, s0 = daFare().find((s) => s.leve), p = A().punta(n), fronte = p.z - 1.13, sb = (4.6 + n.l) * Math.cos(n.a), su = p.y - 1.70;
      if (!s0) return V('Fermati: qui il movimento non serve.');
      const m = mancano(s0).filter((q) => !q.leve); if (m.length) return no(m[0].k);
      if (pr.k === 'inclina') { if (k === 'r' || (k === 'l' && v > 0) || (k === 'a' && (v > 0 || n.l > 0.25))) return no(fatti.has('sfiloI') ? 'giuI' : 'sfiloI'); }
      if (n.a < 19.5 * RAD && ((k === 'l' && v > 0) || (k === 'r' && Math.abs(n.r) > Math.abs(A().s.r)))) return no('alza');
      if (k === 'a' && v < 0 && n.l > 0.25 && pr.k === 'chiudi') return no('sfilo');
      if (k === 'a' && v < 0 && n.a < 12 * RAD && Math.abs(n.r) > 1.6 * RAD) return no('asse');
      if (k === 'a' && v < 0 && n.a < 12 * RAD && n.l > 0.25) return no('sfilo');
      if (sb > 9.3 && k !== 'r') return no('allunga');
      if (p.x > 0.7 && su + 2.0 > 8.05 && fronte < -2.3) return no('sposta');
      if ((p.x < -0.5 && fronte < -2.75) || (p.x > 0.5 && fronte < -4.6) || fronte < -6 || Math.abs(p.x) > 6.4) return no('ruota');
      return '';
    },
    sbaglio() { if (X.fase !== 'solo') return false; const s = pr.passi.find((q) => q.k === tipo) || Object.assign({}, E(tipo), { eff: E(tipo).eff }); PLE.ferma(); errore(s); return true; },
    senzaSguardo() { if (pr && pr.sguardi) segna('sguardi'); },
    quadro() { const s = daFare().find((q) => q.leve); return s ? (pr.insieme || s.k === 'sposta' ? T_('Raggiungi la sagoma arancione') : T_('Riporta il cestello a terra')) : T_('Fermo'); },
    arrivi(ferme) {
      const s = A().s, l = daFare().filter((q) => q.leve); if (!l.length || !ferme) return;
      const alla = (k) => { const c = A().punta(s), m = A().punta(Object.assign({}, s, K.SAGOME[k])); return Math.abs(c.x - m.x) < 0.55 && Math.abs(c.y - m.y) < 0.5 && Math.abs(c.z - m.z) < 0.55; };
      if (X.fase === 'solo' && pr.insieme) { if (alla(pr.sagoma)) { PLE.ferma(); G().avviso(V('Sei arrivato: cestello fermo, piedi sul piano.'), true, 2600); compiuto(...l); } return; }
      for (const q of l) {
        if (X.fase === 'provo' && q !== adesso()) return;
        const ok = q.k === 'sposta' && X.fase === 'solo' ? alla(pr.sagoma) : q.leve.every(([i, v]) => Math.abs(s['alr'[i]] - v) < (i === 1 ? 0.06 : 0.6 * RAD));
        if (ok && !(q.k === 'giuI' && s.l > 0.1)) { if (q.leve.length === 1) { s['alr'[q.leve[0][0]]] = q.leve[0][1]; PLE.sposta(); } PLE.ferma(); compiuto(q); return; }
      }
    }
  };

  /* ---------- la frase in alto ---------- */
  X.compito = function () {
    if (!pr || X.fase === 'intro' || X.fase === 'scelta' || X.fase === 'fine') return null; const tot = pr.passi.length, n = Math.min(tot, fatti.size + 1), sotto = t(FASI[X.fase]) + ' · ' + t('{n} di {m}', { n, m: tot });
    if (X.fase === 'vedo') return cur ? { k: 'vedo-' + cur.s.k, frase: cur.s.t, testo: cur.s.p, pos: cur.s.leve ? P3().copy(A().cesto.position) : cur.s.l ? P3(...Q.LUOGHI[cur.s.l].mira) : mondo(cur.s), sotto: t(FASI.vedo) + ' · ' + t('{n} di {m}', { n: cur.i + 1, m: tot }), muto: true, subito: true, fermo: true, piccolo: true } : null;
    if (occupato) return null; const s = adesso(); if (!s) return null;
    if (X.fase === 'provo') {
      if (s.leve) { const g = regole.giusta(); if (!g || !PLE.manovra) return null; return Object.assign(PLE.guidaLeva(g), { sotto, testo: s.t }); }
      return { k: 'provo-' + s.k, frase: s.t, pos: mondo(s), sotto: sotto, subito: true, piccolo: !!s.c || M().piedi().distanceTo(mondo(s)) < 4 };
    }
    if (s.leve && PLE.inMoto()) ultimo = CVR.tempo;   // chi sta muovendo il cestello non è bloccato
    const fermo = CVR.tempo - ultimo > AIUTO;
    if (!fermo && CVR.tempo - inizioFase > 9000) return null;   // letta la sfida, la frase lascia libera la vista
    if (fermo && prova) prova.aiuti.add(s.k);   // chi si blocca riceve un indizio, e il docente lo sa
    return { k: 'solo-' + pr.k + (fermo ? s.k : ''), frase: fermo ? s.t : pr.sfida, muto: !fermo, pos: !fermo ? (PLE.meta.visible ? PLE.meta.position.clone().add(P3(0, -1.1, -0.6)) : null) : s.leve ? A().cesto.position : mondo(s), sotto, subito: true, piccolo: !!(s.c || s.leve) };
  };

  /* ---------- a ogni fotogramma: chi è in quota segue il cestello, l'allarme lampeggia e suona ---------- */
  let tl = 0; const tp = P3(), daDove = P3(); let sparsi = false;
  /* da solo i cartelli sono tutti accesi e, visto da dove si è, uno può nasconderne un altro: chi sta dietro sale quanto basta.
     Si ricalcola solo quando ci si sposta: un cartello che si muove mentre lo si punta non si riesce a premere */
  function spargi() {
    const l = [], messi = []; daDove.copy(tp);
    segni.forEach((g) => { if (g.passo.c || fatti.has(g.passo.k)) return; const p = g.el.object3D.position, k = g.el.object3D.scale.x, D = Math.max(0.5, Math.hypot(p.x - tp.x, p.z - tp.z)); l.push({ g, D, y: g.yk, h: g.p.h * k, az: Math.atan2(p.x - tp.x, p.z - tp.z), hw: Math.atan2(g.p.w * k / 2, D) }); });
    // si guarda dagli occhi ma si punta dalla mano, che sta più in basso: il cartello dietro deve restare libero da tutti e due
    const da = [tp.y, tp.y - 0.45], alza = (y, o, D) => Math.atan2(y - o, D);
    l.sort((a, b) => a.D - b.D).forEach((q) => {
      let su = 0;
      for (let n = 0; n < 16; n++) {
        const y1 = q.y + su - q.h / 2, y2 = q.y + su + q.h / 2;
        const chi = messi.find((m) => { const d = Math.abs(m.az - q.az); return Math.min(d, Math.PI * 2 - d) < (m.hw + q.hw) * 0.94 && da.some((o) => alza(y1, o, q.D) < alza(m.y2, o, m.D) + 0.005 && alza(y2, o, q.D) > alza(m.y1, o, m.D) - 0.005); });
        if (!chi) break; su = Math.max(...da.map((o) => o + q.D * Math.tan(Math.min(1.1, alza(chi.y2, o, chi.D) + 0.012)))) + q.h / 2 - q.y;
      }
      messi.push({ az: q.az, hw: q.hw, D: q.D, y1: q.y + su - q.h / 2, y2: q.y + su + q.h / 2 }); q.g.suA = su; if (!sparsi) q.g.su = su;
    });
    sparsi = true;
  }
  function tick(dt) {
    if (G().fase !== 'scuola') return true; segui();
    // i segnali lontani crescono, così si leggono anche dall'altra parte del piazzale; quelli in colonna si distanziano
    if (segni.length) { M().testa(tp); segni.forEach((g) => { const o = g.el.object3D; if (g.passo.c) return; const l = Q.LUOGHI[g.passo.l], k = Math.max(1, Math.min(2.2, Math.hypot(tp.x - g.base.x, tp.z - g.base.z) / 2.5)), y0 = l.base[1], z0 = l.base[2]; o.scale.setScalar(k); g.yk = y0 + (g.base.y - y0) * k; if (g.su !== undefined) g.su += (g.suA - g.su) * Math.min(1, dt / 220); o.position.y = g.yk + (g.su || 0); o.position.z = z0 + (g.base.z - z0) * k; if (Q.diretto) o.position.x = l.base[0] + (g.base.x - l.base[0]) * k; });
      if (X.fase === 'solo' && segni.every((g) => g.passo.c || g.yk !== undefined) && (!sparsi || daDove.distanceTo(tp) > 0.6)) spargi(); }
    if (K.q.allarme) { tl += dt; if (tl > 480) { tl = 0; K.metti({ lampo: !K.q.lampo }); if (K.q.lampo && !CVR.Voce.attiva) CVR.Suoni.tono(880, 0.16, 'square', 0.045); } }
    return true;
  }
  X.stato = () => ({ modulo: mod && mod.n, procedura: pr && pr.k, fase: X.fase, fatti: Array.from(fatti), occupato, prova: prova && { err: prova.err, aiuti: Array.from(prova.aiuti), tot: prova.tot }, adesso: pr && adesso() && adesso().k, x });
  X.daSolo = (i) => { G().chiudi(); ip = i; pr = mod.procedure[i]; X.procedura = pr; faccio('solo'); };   // per le prove
  X.tocca = (k) => { const s = pr.passi.concat(pr.falsi || []).find((q) => q.k === k); tocca(s); };   // per le prove
})();
