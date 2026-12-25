/* Cantiere VR · Anomalie che tornano in più fasi: cambia il posto e la riga della scheda, il testo resta uno solo.
   Ogni funzione riceve o = { riga, d: [distrattore 1, distrattore 2], … } e restituisce un'anomalia per CVR.fase */
(function () {
  'use strict';
  const CVR = window.CVR, T_ = (x) => x, K = CVR.Kit, U = CVR.SitoComune, niente = () => {}, A = (CVR.AN = {});
  const C = (o, x) => Object.assign({ tipo: 'Cantiere', riga: o.riga, d: o.d, liv: o.liv, facile: o.facile, cade: o.cade, sempre: o.sempre }, x, o.extra || {});
  const Gs = (o, x) => Object.assign({ tipo: 'Gesto', chi: o.chi, riga: o.riga, d: o.d, liv: o.liv, facile: o.facile, dentro: o.dentro, cade: o.cade }, x, o.extra || {});
  const posa = (fn) => () => [{ tipo: 'posa', posa: 'sottogola', dur: 1.7, meta: fn }, { tipo: 'posa', posa: 'fermo', dur: 0.1 }];
  A.cavo = (o) => C(o, { nome: T_('Cavo rovinato riparato con il nastro'), sp: 'Il nastro non isola come la guaina: basta umidità o uno strappo per prendere la scossa. Il cavo si cambia.', corr: 'L\'elettricista porta un cavo integro.', sugg: T_('Segui i cavi dal quadro agli attrezzi: la guaina è integra?'),
    varianti: o.punti.map((p) => ({ si: K.cavo(p.linea), no: K.cavo(p.linea, p.nastro), zona: [1.0, 0.45, 0.55, p.nastro[0], p.nastro[1] + 0.1, p.nastro[2]], centro: [p.nastro[0], p.nastro[1] + 0.3, p.nastro[2]] })) });
  A.passaggio = (o) => C(o, { mani: null, nome: T_('Macerie nel passaggio'), sp: 'Nel passaggio si cammina con le mani occupate: un pezzo a terra fa cadere. Le macerie si tolgono man mano.', corr: 'La squadra raccoglie le macerie nel contenitore.', sugg: T_('Guarda per terra, dove si passa.'),
    varianti: o.punti.map(([x, z]) => ({ si: niente, no: K.macerie(x, z, 22, 0.6), zona: [1.4, 0.4, 1.3, x, 0.18, z], centro: [x, 0.4, z] })) });
  A.barriera = (o) => C(o, { mani: 'porta', nome: T_('Zona di lavoro senza barriera'), sp: 'Senza barriera chiunque può entrare mentre si lavora. La zona si chiude prima di cominciare.', corr: 'La squadra rimette la barriera.', sugg: T_('Fai il giro della zona di lavoro: è chiusa da tutte le parti?'),
    varianti: o.punti.map(([a, b, c, e]) => ({ si: K.transenna(a, b, c, e), no: niente, zona: [Math.max(0.35, Math.abs(c - a)), 1.1, Math.max(0.35, Math.abs(e - b)), (a + c) / 2, 0.55, (b + e) / 2], centro: [(a + c) / 2, 0.7, (b + e) / 2], scalaMano: 0.4 })) });
  A.elmetto = (o) => Gs(o, { nome: T_('Elmetto in mano nella zona di lavoro'), si: { posa: 'fermo' }, no: { posa: 'fermo', elmetto: 'mano' }, sp: 'L\'elmetto in mano non protegge. Si tiene in testa per tutto il tempo che si sta nella zona di lavoro.', corr: 'Lo rimette e chiude il sottogola.', sugg: T_('Guarda le teste di chi sta nella zona di lavoro.'),
    varianti: o.punti.map(([x, z, r]) => ({ no: { x, y: o.y || 0, z, r: r || 0 } })), correggi: posa((q) => { q.impostaElmetto(true); q.impostaSottogola(true); }) });
  const dpi = (o, cosa, altri, x) => Gs(o, Object.assign({ si: { posa: o.posa || 'lavoro', dpi: [cosa].concat(altri), attrezzo: o.attrezzo }, no: { posa: o.posa || 'lavoro', dpi: altri, attrezzo: o.attrezzo },
    varianti: o.punti.map(([a, z, r]) => ({ no: { x: a, y: o.y || 0, z, r: r === undefined ? Math.PI : r } })), correggi: posa((q) => K.indossa(q, cosa, true)) }, x));
  A.maschera = (o) => dpi(o, 'maschera', ['occhiali', 'cuffie'], { nome: T_('Senza facciale filtrante nella polvere'), sp: 'La polvere più fine non si vede e arriva in fondo ai polmoni. Il facciale si indossa prima di iniziare, non quando la polvere si vede.', corr: 'Si ferma, indossa il facciale e riprende.', sugg: T_('Guarda i visi di chi lavora nella polvere.'), ind: o.ind });
  A.cuffie = (o) => dpi(o, 'cuffie', ['occhiali', 'maschera'], { nome: T_('Senza otoprotettori vicino al rumore'), sp: 'Il rumore forte rovina l\'udito poco alla volta, e l\'udito perso non torna. Gli otoprotettori si mettono prima di accendere.', corr: 'Si ferma, mette le cuffie e riprende.', sugg: T_('Guarda le orecchie di chi usa o ha vicino un attrezzo rumoroso.'), ind: o.ind });
  A.occhiali = (o) => dpi(o, 'occhiali', ['cuffie', 'maschera'], { nome: T_('Senza occhiali davanti alle schegge'), sp: 'Una scheggia arriva prima che l\'occhio si chiuda. Gli occhiali si mettono prima di iniziare.', corr: 'Si ferma, mette gli occhiali e riprende.', sugg: T_('Guarda gli occhi di chi lavora con schegge o schizzi.') });
  A.guanti = (o) => Gs(o, { nome: o.nome || T_('Mani nude sul materiale'), si: { posa: o.posa || 'lavoro' }, no: { posa: o.posa || 'lavoro', maniNude: true }, sp: o.sp || 'Bordi, schegge e malta feriscono e irritano la pelle. I guanti si mettono prima di prendere il materiale.', corr: 'Mette i guanti adatti e riprende.', sugg: T_('Guarda le mani di chi tocca il materiale.'),
    varianti: o.punti.map(([x, z, r]) => ({ no: { x, y: o.y || 0, z, r: r === undefined ? Math.PI : r } })), correggi: posa((q) => q.impostaMani(false)) });
  /* un oggetto a posto o sbagliato: si e no sono funzioni del kit */
  A.cosa = (o) => C(o, { mani: o.mani, nome: o.nome, sp: o.sp, corr: o.corr, sugg: o.sugg, ind: o.ind, varianti: o.varianti || [{ si: o.si || niente, no: o.no || niente, zona: o.zona, centro: o.centro || [o.zona[3], o.zona[4], o.zona[5]], scalaMano: o.scalaMano, presa: o.presa }] });
  /* una persona nel posto o nel modo sbagliato */
  A.persona = (o) => Gs(o, { nome: o.nome, sp: o.sp, corr: o.corr, sugg: o.sugg, ind: o.ind, si: o.si, no: o.no, sempre: o.sempre, varianti: o.varianti, zonaOperaio: o.zonaOperaio, correggi: o.correggi || ((op, p, P) => [{ tipo: 'vai', a: P(p.x, p.y, p.z), vel: 2 }, { tipo: 'posa', posa: (o.si && o.si.posa) || 'fermo', dur: 0.3, verso: p.r }]) });
  A.posa = posa;
  /* passaggio osservato in forma breve: gesto (posa g, secondi tg) nel punto di decisione, poi il lavoro (posa l) in lav */
  A.oss = (o) => () => K.osserva({ inizio: o.inizio, decisione: o.dec, verso: o.verso, uscita: o.uscita, operaio: o.op,
    gesto: (p, op, vai) => { if (o.via) vai(o.via); p.push({ tipo: 'posa', posa: o.g || 'lavoro', dur: o.tg || 1.8, verso: o.vg === undefined ? (o.verso === undefined ? Math.PI : o.verso) : o.vg, meta: (q) => { CVR.Suoni[o.s || 'aggancio'](o.ms); if (o.meta) o.meta(q); } }); },
    lavoro: (p, op, vai, r) => { const l = r === 'R' && o.lavR ? o.lavR : o.lav; if (l) vai(l, o.vel); p.push({ tipo: 'posa', posa: r === 'R' && o.lR ? o.lR : o.l || 'lavoro', dur: o.tl || 2.2, verso: o.vl === undefined ? Math.PI : o.vl, meta: (q) => { if (o.metaL) o.metaL(q, r); } }); if (o.fine) p.push({ tipo: 'chiama', fn: (q) => o.fine(q, r) }); } });
  /* correzioni frequenti: posa a terra quello che ha in mano */
  A.giu = () => [{ tipo: 'posa', posa: 'ginocchio', dur: 1.1, meta: (o) => { if (o.attrezzo) o.attrezzo.visible = false; } }, { tipo: 'posa', posa: 'fermo', dur: 0.2 }];
  A.lega = () => [{ tipo: 'posa', posa: 'aggancia', dur: 1.6, meta: (o) => { o.aggancia(true); CVR.Suoni.aggancio(); } }, { tipo: 'posa', posa: 'fermo', dur: 0.2 }];
  A.gruppo = (g, h, ...f) => { const q = new window.THREE.Group(); h.root.add(q); f.forEach((x) => x && x(q, h)); CVR.fondi(q); return q; };
  /* carico in mano */
  A.box = (hex, w, a, d, y, z) => (g, h) => U.sc(g, h, hex, w, a, d, 0, y || 1.05, z || 0.4);
})();
