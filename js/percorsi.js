/* Cantiere VR · Percorsi scelti dal docente: per mestiere o per corso. Quattro o cinque scene in ordine.
   Tra una scena e l'altra una domanda su quella di prima: ripescare a distanza di tempo aiuta a ricordare. */
(function () {
  'use strict';
  const CVR = window.CVR, T_ = (x) => x, V = (x) => x, t = (x, v) => CVR.t(x, v), imp = CVR.impostazioni;
  CVR.PERCORSI = [
    { id: 'm-muratore', g: 'mestiere', nome: 'Muratore', l: ['muro', 'ponteggio', 'intonaco', 'materiali', 'sisma'] },
    { id: 'm-lattoniere', g: 'mestiere', nome: 'Lattoniere e copritetto', l: ['gronde', 'copertura', 'fotovoltaico', 'guaina', 'amianto'] },
    { id: 'm-ferraiolo', g: 'mestiere', nome: 'Ferraiolo e carpentiere', l: ['ferro', 'solaio', 'getto', 'disarmo', 'castello'] },
    { id: 'm-impiantista', g: 'mestiere', nome: 'Impiantista', l: ['elettrico', 'tracce', 'interni', 'ascensore', 'abitata'] },
    { id: 'm-conducente', g: 'mestiere', nome: 'Conducente di mezzi', l: ['escavatore', 'miniescavatore', 'telescopico', 'scarico', 'guida'] },
    { id: 'm-preposto', g: 'mestiere', nome: 'Preposto', l: ['percorsi', 'trincea', 'ponteggio', 'gruatorre', 'demolizione'] },
    { id: 'm-serramentista', g: 'mestiere', nome: 'Serramentista e facciatista', l: ['finestre', 'ventilata', 'lastre', 'scala', 'furgone'] },
    { id: 'm-restauratore', g: 'mestiere', nome: 'Restauratore', l: ['volta', 'soffitti', 'muschi', 'sabbiare', 'cavalletti'] },
    { id: 'm-asfaltista', g: 'mestiere', nome: 'Addetto ai lavori stradali', l: ['strada', 'asfaltare', 'rullo', 'fibra', 'lampioni'] },
    { id: 'm-legno', g: 'mestiere', nome: 'Carpentiere in legno', l: ['sega', 'tettolegno', 'xlam', 'sparachiodi', 'motosega'] },
    { id: 'm-gruista', g: 'mestiere', nome: 'Gruista e imbracatore', l: ['gru', 'autogru', 'carroponte', 'argano', 'tubi'] },
    { id: 'c-16ore', g: 'corso', nome: '16 ore primo ingresso', l: ['percorsi', 'materiali', 'ponteggio', 'tracce', 'scarico'] },
    { id: 'c-preposti', g: 'corso', nome: 'Preposti', l: ['copertura', 'trincea', 'prefabbricati', 'pozzetto', 'gruatorre'] },
    { id: 'c-quota', g: 'corso', nome: 'Lavori in quota', l: ['gronde', 'ponteggio', 'castello', 'fotovoltaico', 'ple'] },
    { id: 'c-attrezzature', g: 'corso', nome: 'Attrezzature di lavoro', l: ['ple', 'telescopico', 'miniescavatore', 'gruatorre', 'escavatore'] },
    { id: 'c-salute', g: 'corso', nome: 'Salute e malattie professionali', l: ['tracce', 'materiali', 'ferro', 'guida', 'resina'] },
    { id: 'c-attrezzi', g: 'corso', nome: 'Attrezzi di tutti i giorni', l: ['sega', 'betoniera', 'trapano', 'clipper', 'scala'] },
    { id: 'c-rumore', g: 'corso', nome: 'Rumore e vibrazioni', l: ['martello', 'battipalo', 'vibrare', 'massetto', 'guida'] },
    { id: 'c-confinati', g: 'corso', nome: 'Ambienti confinati', l: ['pozzetto', 'serbatoio', 'generatore', 'galleria', 'nonrisponde'] },
    { id: 'c-emergenze', g: 'corso', nome: 'Emergenze: i primi tre minuti', l: ['fuoco', 'folgorato', 'appeso', 'frana', 'tuttifuori'] }
  ];
  /* parole che un docente può cercare: rischio → scene */
  CVR.RISCHI = [
    ['caduta dall\'alto quota altezza parapetto', ['copertura', 'solaio', 'ple', 'fotovoltaico', 'interni', 'demolizione', 'prefabbricati', 'guaina', 'acciaio', 'xlam', 'roccia', 'abbattere', 'gronde', 'ascensore', 'ponteggio', 'castello', 'disarmo', 'amianto', 'controsoffitto', 'scala', 'cavalletti', 'argano', 'ventilata', 'finestre', 'tettolegno', 'volta', 'appeso', 'braccia']],
    ['imbracatura cordino linea vita', ['copertura', 'solaio', 'ple', 'fotovoltaico', 'acciaio', 'xlam', 'roccia', 'ascensore', 'castello', 'guaina', 'prefabbricati', 'tettolegno', 'argano', 'appeso']],
    ['seppellimento scavo crollo della terra trincea', ['trincea', 'sottomurazione', 'miniescavatore', 'escavatore', 'fiume', 'serbatoio', 'tubi', 'gas', 'rullo', 'frana']],
    ['corrente elettrica elettrocuzione folgorazione scossa', ['elettrico', 'tracce', 'abitata', 'getto', 'gruatorre', 'telescopico', 'miniescavatore', 'saldatura', 'folgorato', 'batterie', 'generatore', 'trapano', 'clipper', 'betoniera', 'vibrare', 'cassone', 'autogru']],
    ['caldo sole estate colpo di calore', ['caldo', 'guaina', 'sottotetto', 'asfaltare']],
    ['polvere silice polmoni silicosi mascherina respiratore', ['tracce', 'massetto', 'muro', 'pavimenti', 'demolizione', 'smerigliatrice', 'sisma', 'abitata', 'abbattere', 'galleria', 'parquet', 'intonaco', 'martello', 'trapano', 'sabbiare', 'ventilata', 'fibra', 'ponte', 'soffitti', 'volta', 'lastre', 'betoniera']],
    ['rumore udito sordità cuffie otoprotettori', ['tracce', 'massetto', 'smerigliatrice', 'demolizione', 'galleria', 'parquet', 'xlam', 'battipalo', 'martello', 'sega', 'sabbiare', 'motosega', 'sparachiodi', 'pali', 'ponte', 'rullo', 'generatore', 'clipper']],
    ['vibrazioni mani braccia schiena', ['massetto', 'tracce', 'guida', 'demolizione', 'galleria', 'martello', 'vibrare', 'rullo']],
    ['mal di schiena movimentazione manuale carichi sollevare peso muscoli', ['muro', 'materiali', 'ferro', 'intonaco', 'pavimenti', 'massetto', 'controsoffitto', 'lastre', 'braccia', 'finestre', 'ventilata', 'intonacatrice', 'betoniera', 'caldaia', 'fibra']],
    ['investimento mezzi veicoli retromarcia ribaltamento', ['strada', 'escavatore', 'telescopico', 'scarico', 'galleria', 'miniescavatore', 'guida', 'fiume', 'abbattere', 'getto', 'asfaltare', 'rullo', 'pala', 'fibra', 'lampioni', 'carrello', 'cassone', 'autogru', 'tubi', 'furgone', 'polipo']],
    ['carico sospeso sollevamento gru imbracatore schiacciamento', ['gru', 'gruatorre', 'prefabbricati', 'castello', 'acciaio', 'xlam', 'telescopico', 'scarico', 'abbattere', 'serbatoio', 'autogru', 'carroponte', 'polipo', 'argano', 'tubi', 'lampioni', 'ventilata', 'tettolegno', 'ponte']],
    ['chimico solventi vapori pelle allergia dermatite cromo cemento', ['resina', 'tinta', 'schiuma', 'parquet', 'pavimenti', 'intonaco', 'massetto', 'muschi', 'volta', 'lastre', 'vibrare', 'betoniera', 'asfaltare', 'intonacatrice']],
    ['gas ossigeno spazi confinati asfissia', ['pozzetto', 'serbatoio', 'galleria', 'sottotetto', 'nonrisponde', 'generatore', 'gas', 'frana']],
    ['amianto fibre tumore lana minerale', ['amianto', 'sottotetto', 'abbattere', 'caldaia']],
    ['biologico batteri funghi infezione animali', ['guano', 'muschi']],
    ['incendio fuoco esplosione ustioni', ['guaina', 'saldatura', 'tinta', 'serbatoio', 'parquet', 'abitata', 'fuoco', 'gas', 'batterie', 'tuttifuori', 'caldaia', 'generatore']],
    ['tagli proiezione schegge occhi occhiali disco', ['smerigliatrice', 'tracce', 'ferro', 'saldatura', 'parquet', 'sega', 'clipper', 'motosega', 'sparachiodi', 'trapano', 'finestre', 'ventilata', 'lastre']],
    ['inciampo scivolamento piede chiodi', ['percorsi', 'disarmo', 'ferro', 'materiali', 'cavalletti', 'folgorato', 'sega', 'clipper', 'lastre']],
    ['impigliamento organi in moto ingranaggi mani utensile attrezzo macchina utensile', ['sega', 'betoniera', 'intonacatrice', 'pali', 'motosega', 'trapano', 'clipper']],
    ['emergenza soccorso primo soccorso antincendio evacuazione 112 defibrillatore piano di emergenza', ['fuoco', 'appeso', 'folgorato', 'nonrisponde', 'frana', 'tuttifuori']],
    ['passanti pubblico scuola abitanti pedoni interferenze', ['soffitti', 'finestre', 'ventilata', 'fibra', 'lampioni', 'gas', 'ponte', 'abitata', 'strada']],
    ['incidente stradale tragitto itinere viaggio furgone', ['furgone']],
    ['restauro affreschi chiesa beni culturali', ['volta', 'soffitti', 'muschi', 'sabbiare']],
    ['monossido di carbonio motore scarico al chiuso', ['generatore', 'frana', 'galleria']]
  ];
  /* scene di prima: nome, che cosa si osserva, una domanda per il ripasso */
  CVR.CLASSICI = {
    copertura: { nome: 'Copertura', gruppo: 'cantieri', schede: 'OP-024 FL-158 FL-320 OP-003 OP-011', breve: 'tetto di una palazzina con ponteggio · si osserva chi si aggancia prima di salire', parole: 'tetto linea vita cordino imbracatura lucernario caduta dall\'alto quota vento', domande: [['Che cosa fai prima di salire sulla copertura?', 'Aggancio il cordino alla linea vita.'], ['Come sta il sottogola mentre lavori in quota?', 'Allacciato, da terra.']] },
    solaio: { nome: 'Carpenteria', gruppo: 'cantieri', schede: 'FL-030 AT-164 FL-111 FL-389 FL-418', breve: 'solaio in cemento armato al secondo piano · si osserva chi si aggancia prima del bordo', parole: 'carpentiere pignatte puntelli ferri vano aperto parapetto caduta dall\'alto quota sega circolare', domande: [['Che cosa fai prima di avvicinarti al bordo del solaio?', 'Aggancio il cordino al punto previsto.'], ['Dove metti i piedi sul solaio in costruzione?', 'Sui tavoloni, mai sulle pignatte.']] },
    trincea: { nome: 'Trincea', gruppo: 'cantieri', schede: 'FL-291 OP-002', breve: 'posa di una fognatura a 2,5 metri · si osserva chi scende con la scala', parole: 'scavo seppellimento blindaggio armatura ciglio tubi escavatore', domande: [['Come scendi nello scavo?', 'Con la scala, ogni volta.'], ['Dove metti la terra scavata?', 'Lontano dal ciglio.']] },
    strada: { nome: 'Strada', gruppo: 'cantieri', schede: 'FL-436 AT-095 FL-130', breve: 'asfaltatura con traffico alternato · si osserva chi cammina sulla banchina', parole: 'investimento asfalto rullo coni segnaletica moviere bitume veicoli', domande: [['Dove cammini quando ti sposti a piedi?', 'Sulla banchina.'], ['Come posi un segnale?', 'Guardando i veicoli che arrivano.']] },
    ple: { nome: 'Piattaforma (PLE)', gruppo: 'cantieri', schede: 'OP-005 AT-129', breve: 'autocarrata su una facciata: la usi tu in sei passi · si osserva chi si aggancia nel cestello', parole: 'piattaforma elevabile cestello stabilizzatori cordino caduta dall\'alto quota', domande: [['Che cosa fai appena chiudi il cancelletto?', 'Aggancio il cordino all\'ancoraggio del cestello.'], ['Che cosa metti sotto gli stabilizzatori?', 'Le piastre.']] }
  };
  const P = (CVR.Percorso = {});
  /* il numero della scena, lo stesso della guida */
  P.numero = (k) => CVR_CONFIG.numeri.indexOf(k === 'scuola' ? 'ple' : k) + 1;
  /* i codici delle schede da cui viene una scena: prima quella del gesto che si conta, poi quelle dei pericoli */
  P.schede = (d) => Array.from(new Set([d.riga].concat(d.anomalie.map((a) => a.riga)).map((r) => (/^[A-Z]{2}-\d{3}/.exec(r || '') || [''])[0]).filter(Boolean))).join(' ');
  /* elenco di tutte le scene che questa scuola può usare */
  P.indice = function () {
    if (P._i) return P._i; const o = {}, permesse = CVR.Accesso && CVR.Accesso.scene ? new Set(CVR.Accesso.scene) : null;
    Object.entries(CVR.CLASSICI).forEach(([k, d]) => { if (!permesse || permesse.has(k)) o[k] = Object.assign({ k, scuola: k === 'ple' }, d); });
    if (CVR.INDICE) Object.entries(CVR.INDICE).forEach(([k, d]) => { o[k] = Object.assign({ k, scuola: true }, d); });
    else Object.values(CVR.FASI || {}).forEach((d) => { o[d.k] = { k: d.k, scuola: true, nome: d.nome, gruppo: d.gruppo, breve: d.breve, domande: d.domande, parole: d.anomalie.map((a) => a.nome).join(' '), schede: P.schede(d) }; });
    Object.values(o).forEach((d) => { d.n = P.numero(d.k); });
    return (P._i = o);
  };
  P.lista = (id) => { const p = CVR.PERCORSI.find((x) => x.id === id), i = P.indice(); return p ? p.l.filter((k) => i[k] && (imp.schema !== 'scuola' || i[k].scuola)) : []; };
  P.disponibili = () => CVR.PERCORSI.filter((p) => P.lista(p.id).length >= 2);
  P.ora = function () { const q = imp.percorso; if (!q || !q.id) return null; const p = CVR.PERCORSI.find((x) => x.id === q.id), l = P.lista(q.id); if (!p || !l.length) return null; const qui = l.indexOf(CVR.Cantiere.k === 'scuola' ? 'ple' : CVR.Cantiere.k); return qui < 0 ? null : { p, l, i: qui }; };
  P.prossima = () => { const o = P.ora(); return o && o.i < o.l.length - 1 ? P.indice()[o.l[o.i + 1]] : null; };
  P.voce = () => { const n = P.prossima(), o = P.ora(); return n ? [{ id: 'seguente', t: t(T_('Scena seguente: {n}'), { n: t(n.nome) }) + ' (' + (o.i + 2) + '/' + o.l.length + ')', stile: 'primario' }] : []; };
  P.avanti = function () { const n = P.prossima(); if (!n) return; imp.cantiere = n.k === 'ple' && imp.schema === 'scuola' ? 'scuola' : n.k; CVR.salvaImpostazioni(); try { sessionStorage.setItem('cvr_segui', '1'); } catch (e) { /* si riparte dalla console */ } if (CVR.scena.is('vr-mode')) CVR.scena.exitVR(); setTimeout(() => location.reload(), 300); };
  /* una domanda sulla scena di prima, da ripescare senza aiuti */
  P.ripasso = function (poi) {
    const o = P.ora(), G = CVR.Gioco; if (!o || !o.i || !CVR.opz('ripasso')) return poi(); const d = P.indice()[o.l[o.i - 1]], l = (d && d.domande) || []; if (!l.length) return poi();
    const q = l[Math.floor(Math.random() * l.length)], testa = { tipo: 'etichetta', t: t(T_('Dalla scena di prima')) + ' · ' + t(d.nome) };
    G.apri({ blocchi: [testa, { tipo: 'titolo', t: t(q[0]), v: q[0] }, { tipo: 'testo', t: t('Rispondi nella testa o a voce, senza aiuti. Poi guarda la risposta.'), dim: 0.9, colore: CVR.COL.grigio }, { tipo: 'bottoni', voci: [{ id: 'mostra', t: t('Mostra la risposta'), stile: 'primario' }] }], azione: () =>
      G.apri({ blocchi: [testa, { tipo: 'testo', t: t(q[0]), peso: 700, colore: CVR.COL.blu, dim: 0.95 }, { tipo: 'riga', t: t(q[1]), codice: t('Risposta'), bordo: CVR.COL.blu2, sfondo: '#eaf2fb', v: q[1] }, { tipo: 'bottoni', voci: [{ id: 'ok', t: t('Avanti'), stile: 'primario' }] }], azione: () => { CVR.Suoni.ok(); G.chiudi(); poi(); } }) });
  };
})();
