/* Cantiere VR · Le novità delle scene dalla 55 alla 100, una per gruppo:
   1. l'attrezzo che vibra in mano · 2. la stessa manovra da due posti, in cabina e a terra · 3. la gente intorno al cantiere
   4. il danno che si sente, vent'anni dopo · 5. l'emergenza che ritrova quello che la squadra ha preparato (o no).
   Ognuna si spegne dal cruscotto. */
(function () {
  'use strict';
  const CVR = window.CVR, THREE = window.THREE, K = CVR.Kit, T_ = (x) => x, V = (x) => x, t = (x, v) => CVR.t(x, v), P3 = (x, y, z) => new THREE.Vector3(x, y, z), G = () => CVR.Gioco;
  const leva = (g) => { if (g.parent) g.parent.remove(g); g.traverse((o) => { if (o.geometry && !o.isSkinnedMesh) o.geometry.dispose(); }); };   // tolto dalla scena e dalla memoria del visore
  const testo = (s, x) => Object.assign(G().testoV(s), { t: t(s) }, x || {}), uno = (x) => ({ tipo: 'bottoni', voci: [{ id: 'ok', t: t(x), stile: 'primario' }] });

  /* ---------- 1. l'attrezzo in mano: tutte e due le mani, finché gira ---------- */
  K.vibraAttrezzo = function (ms, forza) {
    if (!CVR.opz('attrezzo')) return; let u = 0, da = 999; const f = Math.min(0.6, forza || 0.35);
    CVR.anima((dt) => { u += dt; da += dt; if (da > 95) { da = 0; CVR.vibra(CVR.manoDominante, f, 85); CVR.vibra(CVR.manoNonDominante, f * 0.7, 85); } return u < Math.min(ms, 4000); });
  };

  /* ---------- 2. due posti: chi guida e chi sta a terra vedono due cose diverse ----------
     o = { cabina: [x, y, z] (i piedi: gli occhi stanno 1,6 m più su), mira: [x, y, z], dove: [x, z], chi, posa, attrezzo, lato: 1 pannello a sinistra, mostra: fn(g, h), dietro: testo, torna: [x, y, z] } */
  K.duePosti = function (o, fine) {
    if (!CVR.opz('duePosti')) return fine();
    const M = CVR.Mov, S = CVR.S, qui = M.piedi().clone(), liv = M.livello, dove = P3(o.dove[0], 0, o.dove[1]), cab = P3(...o.cabina), mira = P3(...o.mira), part = CVR.partita, sf = K.sfumaVelo; let op = null, g = null, finito = false;
    const aut = K.oggetti && K.oggetti.autista, cera = !!aut && aut.visible, guida = (v) => { if (aut) aut.visible = v; };   // al posto di guida ci sei tu: la figura di chi guida torna quando scendi
    const nasc = (o.nascondi || []).filter((q) => K.oggetti && K.oggetti[q] && K.oggetti[q].visible), via = () => { guida(cera); nasc.forEach((q) => { K.oggetti[q].visible = true; }); if (op && CVR.operai.has(op)) CVR.togliOperaio(op); op = null; if (g) { leva(g); g = null; } CVR.Rischio.pausa = false; };
    const chiudi = () => { if (finito) return; finito = true; K.sgombera = null; via(); if (part === CVR.partita) fine(); };
    // il pannello sta di lato, dove non lo copre niente: davanti si vede (o non si vede) il collega
    const apri = (spec) => { const l = o.lato || -1, P = G().P; G().apri(spec, 1.15, P ? CVR.angoloLibero(P, 1.15, -0.05, [0.52, -0.52, 0.66, -0.66, 0.8, -0.8, 0.34].map((a) => a * l)) : l * 0.52); };
    CVR.Rischio.pausa = true; K.sgombera = () => { K.sgombera = null; finito = true; via(); };   // «Nuova partita» a metà: non resta niente in scena
    sf(1, 260, () => {
      op = CVR.nuovoOperaio({ aspetto: o.chi || 'mihai', pos: dove.clone(), direzione: Math.atan2(cab.x - dove.x, cab.z - dove.z), posa: o.posa || 'fermo', attrezzo: o.attrezzo, sottogola: true });
      if (o.mostra) g = K.vivo(S.h, o.mostra, true); guida(false); nasc.forEach((q) => { K.oggetti[q].visible = false; }); M.vai(liv, cab, mira, true); K.davantiAlVelo();
      sf(0, 380, () => apri({ blocchi: [{ tipo: 'etichetta', t: t(T_('Al posto di guida')) }, testo(V('Adesso guidi tu. Guardati intorno: vedi il collega?')), { tipo: 'bottoni', colonne: 2, voci: [{ id: 'si', t: t(T_('Lo vedo')) }, { id: 'no', t: t(T_('Non lo vedo')) }] }], azione: () => {
        G().chiudi(); apri({ blocchi: [{ tipo: 'etichetta', t: t(T_('Dov\'è?')) }, testo(o.dietro, { peso: 700, colore: CVR.COL.blu }), uno(T_('Adesso scendo'))], azione: () => {
          G().chiudi(); sf(1, 260, () => {
            if (op) { CVR.togliOperaio(op); op = null; } guida(cera); M.vai(liv, dove, P3(cab.x, cab.y + 1.2, cab.z), true); K.davantiAlVelo();
            sf(0, 380, () => apri({ blocchi: [{ tipo: 'etichetta', t: t(T_('A terra, al suo posto')) }, testo(V('Adesso sei tu quello a terra. La macchina la vedi tutta, e ti sembra che chi guida ti veda.')), testo(V('Finché non vi guardate negli occhi, per lui non ci sei.'), { peso: 800, colore: CVR.COL.blu }), uno(T_('Ho capito'))], azione: () => {
              G().chiudi(); CVR.Suoni.trovato(); sf(1, 220, () => { via(); M.vai(liv, qui, P3(...(o.torna || o.mira)), true); sf(0, 320, chiudi); }); } }));
          }); } }); } }));
    });
  };

  /* ---------- 3. la gente intorno: passa sul marciapiede davanti al cantiere, senza elmetto e senza saperne niente ----------
     l = [[aspetto, x da, z da, x a, z a, velocità, quota], …] */
  K.passanti = function (l) {
    const vivi = l.map((p) => ({ p, op: null })), S = CVR.S; let u = 0;
    CVR.anima((dt) => {
      u += dt; if (u < 900) return CVR.S === S; u = 0; if (!CVR.Gioco || !CVR.Gioco.fase || CVR.Rischio.inCorso) return true;
      if (!CVR.opz('gente')) { vivi.forEach((v) => { if (v.op && CVR.operai.has(v.op)) CVR.togliOperaio(v.op); v.op = null; }); return true; }
      vivi.forEach((v, i) => {
        if (v.op && CVR.operai.has(v.op)) { if (v.fermo) { v.fermo = false; v.giro(); } return; }
        const [chi, xa, za, xb, zb, vel, yy] = v.p, y0 = yy === undefined ? 0.03 : yy, a = P3(xa, y0, za), b = P3(xb, y0, zb), k = (i * 0.37 + 0.2) % 1, q = a.clone().lerp(b, k);
        v.op = CVR.nuovoOperaio({ aspetto: chi, pos: q, direzione: Math.atan2(b.x - a.x, b.z - a.z), posa: 'fermo', elmetto: false, maniNude: true, abito: null }); v.op.passante = true;
        v.giro = () => v.op.sequenza([{ tipo: 'vai', a: b, vel: vel || 1.1 }, { tipo: 'posa', posa: 'fermo', dur: 1.2 + i }, { tipo: 'vai', a, vel: vel || 1.1 }, { tipo: 'posa', posa: 'fermo', dur: 1.6 }, { tipo: 'chiama', fn: () => { v.fermo = true; } }]); v.giro();
      }); return true;
    });
  };
  const STRADA = [['paolo', -26, 15.9, 26, 15.9, 1.05], ['ionut', 24, 16.6, -24, 16.6, 1.25]];
  K.genteDavanti = () => K.passanti(STRADA);

  /* ---------- 4. il danno che si sente ---------- */
  /* la stessa voce, sentita da un orecchio rovinato: un lettore a parte, così la voce del gioco non cambia mai */
  K.ovattato = function (it, fine) {
    const S = CVR.Suoni, p = CVR.opz('voce') && CVR.Voce.pezzo(it), c = S.ctx, poi = (ms) => setTimeout(fine, ms / (CVR.velocita || 1));
    S.tono(6100, 3.2, 'sine', 0.014); if (!p || !c) return poi(900);
    try {
      const a = new Audio(p[2]), s = c.createMediaElementSource(a), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 0.3; g.gain.value = 0.6; s.connect(f); f.connect(g); g.connect(c.destination);
      a.currentTime = p[0]; const pr = a.play(); if (pr && pr.catch) pr.catch(() => {}); K.orecchio = a; setTimeout(() => { try { a.pause(); s.disconnect(); } catch (e) { /* già chiuso */ } }, p[1] * 1000 + 120); poi(p[1] * 1000 + 200);
    } catch (e) { poi(600); }
  };
  /* le mani che non sentono più il bottone: due tentativi che non riescono */
  K.abbottona = function (fine) {
    const l = [V('Il bottone scappa dalle dita.'), V('Le punte delle dita non lo sentono.')]; let k = 0;
    const giro = () => { [0, 160, 340, 560, 700].forEach((ms) => setTimeout(() => { CVR.vibra(CVR.manoDominante, 0.3 + (ms % 200) / 500, 90); CVR.vibra(CVR.manoNonDominante, 0.25, 70); }, ms)); G().apri({ blocchi: [{ tipo: 'etichetta', t: t(T_('Vent\'anni dopo')) }, testo(l[k]), uno(T_('Riprovo'))], azione: () => { G().chiudi(); if (++k < l.length) setTimeout(giro, 300 / (CVR.velocita || 1)); else fine(); } }); };
    giro();
  };

  /* ---------- 5. i primi tre minuti: succede davvero, e si trova solo quello che la squadra ha preparato ----------
     e = { inizio, da: [x, z], mira: [x, y, z], mostra: fn(g, h), suono, passi: [{ d, v: [giusta, no, no], ok, no: [testo, testo] }], quando: dopo quale passo si vede se il gesto era stato fatto,
           pronto: [testo, fn], vuoto: [testo, fn], bene, male } */
  K.emergenza = function (e, pronto, fine) {
    const M = CVR.Mov, S = CVR.S, gruppi = [], metti = (fn) => { if (fn) gruppi.push(K.vivo(S.h, fn, true)); }, qui = M.piedi().clone(), liv = M.livello, LA = P3(...e.mira), nascosti = []; let primi = 0;
    // il pannello sta di lato: quello che succede resta in vista. e.lato: 1 a sinistra, −1 a destra
    const apri = (spec, dove) => { const d = (dove || LA).clone(); d.y = Math.max(d.y, 0.8); G().apri(spec, 1.15, (e.lato || -1) * 0.5, d); };
    if (e.soli) CVR.operai.forEach((op) => { if (op !== G().rosa && op.g.visible) { op.g.visible = false; nascosti.push(op); } });
    const allarme = () => [0, 0.42, 0.84].forEach((d) => { CVR.Suoni.tono(880, 0.2, 'square', 0.05, d); CVR.Suoni.tono(660, 0.2, 'square', 0.05, d + 0.2); });
    const chiudi = () => { G().chiudi(); }, togli = () => { K.sgombera = null; gruppi.splice(0).forEach(leva); nascosti.splice(0).forEach((op) => { op.g.visible = true; }); if (e.esce) e.esce(); CVR.Rischio.pausa = false; }, finisci = () => { togli(); M.vai(liv, qui, P3(...e.mira), true); fine(); };
    CVR.Rischio.pausa = true; K.sgombera = togli; G().emergenza = { pronto, primi: 0, tot: e.passi.length }; if (e.entra) e.entra(pronto);   // la scena riprende dallo stato lasciato dall'ultima osservazione
    const mostraPronto = (poi) => { const q = pronto ? e.pronto : e.vuoto; metti(q[1]); const g = pronto ? e.guarda : e.guardaNo || e.guarda; apri({ blocchi: [{ tipo: 'etichetta', t: t(pronto ? T_('Quello che la squadra ha preparato') : T_('Quello che la squadra non ha preparato')) }, { tipo: 'esito', ok: pronto, t: t(q[0]), v: q[0] }, uno(T_('Avanti'))], azione: () => { chiudi(); poi(); } }, g && P3(...g)); };
    const passo = (i) => {
      if (i >= e.passi.length) return finale(); const p = e.passi[i]; let sbagli = 0;
      const chiedi = () => apri({ blocchi: [{ tipo: 'etichetta', t: t(T_('I primi tre minuti')) + ' · ' + (i + 1) + '/' + e.passi.length }, testo(p.d, { peso: 700 }), { tipo: 'bottoni', voci: CVR.mescola(p.v.map((x, k) => ({ id: 'v' + k, t: t(x), sinistra: true }))) }], azione: (id) => {
        const k = +id.slice(1); chiudi(); if (k) { sbagli++; CVR.Suoni.no(); CVR.vibra(CVR.manoDominante, 0.8, 160); const n = p.no[k - 1]; return apri({ blocchi: [{ tipo: 'esito', ok: false, t: t(n), v: n }, uno(T_('Torno indietro'))], azione: () => { chiudi(); chiedi(); } }); }
        if (!sbagli) primi++; CVR.Suoni.ok(); apri({ blocchi: [{ tipo: 'esito', ok: true, t: t(p.ok), v: p.ok }, uno(T_('Avanti'))], azione: () => { chiudi(); if ((e.quando || 0) === i) mostraPronto(() => passo(i + 1)); else passo(i + 1); } });
      } });
      chiedi();
    };
    const finale = () => {
      const x = pronto ? e.bene : e.male, poi = pronto ? e.dopo : e.dopoNo; G().emergenza.primi = primi; if (poi) { gruppi[0].visible = false; if (typeof poi === 'function') metti(poi); } (pronto ? CVR.Suoni.trovato : CVR.Suoni.no).call(CVR.Suoni);
      const b = [{ tipo: 'etichetta', t: t(T_('Tre minuti dopo')) }, { tipo: 'esito', ok: pronto, t: t(x), v: x }, { tipo: 'dati', coppie: [[t(T_('Decisioni giuste al primo colpo')), primi + '/' + e.passi.length]] }];
      if (!pronto) b.push(testo(V('Nell\'ultima osservazione qualcuno aveva saltato il gesto. È lì che si è deciso, stamattina.'), { peso: 700, colore: CVR.COL.blu }));
      apri({ blocchi: b.concat([uno(T_('Avanti'))]), azione: () => { chiudi(); finisci(); } });
    };
    allarme(); metti(e.mostra); if (e.da) M.vai(liv, P3(e.da[0], 0, e.da[1]), P3(...e.mira), true);
    apri({ blocchi: [{ tipo: 'etichetta', t: t(T_('Stavi per firmare la scheda')) }, testo(e.inizio, { peso: 700 }), uno(T_('Vado'))], azione: () => { chiudi(); passo(0); } });
  };
})();
