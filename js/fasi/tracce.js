/* Fase 13 · Tracce nel muro: la polvere di silice. Schede FL-124 e AT-157 */
(function () {
  'use strict';
  const CVR = window.CVR, T_ = (x) => x, V = (x) => x, K = CVR.Kit, AN = CVR.AN, U = CVR.SitoComune, Z = -4.98;
  const traccia = (x, alto) => (g, h) => { U.sc(g, h, '#5b3a2a', 0.09, alto, 0.02, x, 0.3 + alto / 2, Z + 0.004); U.sc(g, h, '#7d5340', 0.02, alto, 0.03, x - 0.055, 0.3 + alto / 2, Z + 0.004); };
  const segno = (x) => (g, h) => { [-0.05, 0.05].forEach((d) => U.sc(g, h, '#f2e21a', 0.012, 1.9, 0.006, x + d, 1.25, Z + 0.008)); };
  const cassetta = (g, h) => { U.sc(g, h, '#3a3f45', 0.12, 0.08, 0.05, 1.0, 0.45, Z + 0.02); U.sc(g, h, '#e9e6df', 0.1, 0.06, 0.02, 1.0, 0.45, Z + 0.05); };
  const tubo = (x, z) => (g, h) => K.tubo(g, h, '#23272c', [[x + 0.2, 0.42, z], [x + 0.55, 0.2, z - 0.2], [x + 0.35, 0.7, z - 0.7], [x - 0.35, 1.1, z - 1.0]], 0.032);
  const taglia = K.scanalatrice(0, 1.12, 0.42), nuda = K.scanalatrice(0, 1.12, 0.42, true);
  CVR.fase({
    k: 'tracce', n: 7, gruppo: 'salute', nome: V('Tracce nel muro'), titolo: 'Tracce nel muro con la scanalatrice', riga: 'FL-124-4.7', rigaDpi: 'FL-124-4.7', breve: 'polvere di silice · si osserva chi mette il facciale prima di tagliare',
    dpi2: T_('Facciale, occhiali e cuffie'), dpi2Ok: T_('Facciale FFP3, occhiali e cuffie: adesso sei pronto per la polvere e il rumore.'), dpiKit: K.dpiViso,
    ferma: V('Aspetta, metti prima il facciale!'), apertura: 'La squadra apre le tracce per l\'impianto elettrico. La polvere del muro contiene silice.',
    gate: { t: T_('Controlla che l\'aria sia aspirata'), riga: 'AT-157-5.2', ok: V('Aspiratore collegato e barriera chiusa: puoi entrare.'), prima: T_('Prima di entrare: controlla che l\'aria sia aspirata.'), dove: [0, 1.7, 3.5], entra: [0.6, 0, 1.4], mira: [0, 1.2, -4] },
    indicatori: { voci: [T_('Polvere nell\'aria'), T_('Rumore'), T_('Vibrazioni alle mani')], dove: [-6.2, 1.75, -4.86, 0] },
    config: { testo: 'Indossa il facciale FFP3 durante la scanalatura.', S: 'se indossa il facciale prima di tagliare', R: 'se taglia senza facciale', NA: 'se porta solo il materiale', chi: 'Chi mette il facciale prima di tagliare?' },
    scena(h, S) {
      K.interno(h, S, 'Tracce per impianti', ['Tracce nel muro al piano terra', 'Polvere: facciale FFP3 obbligatorio']); const g = new window.THREE.Group(); h.root.add(g);
      traccia(-3.4, 1.9)(g, h); traccia(3.6, 1.9)(g, h); segno(1.0)(g, h); cassetta(g, h); K.quadro(6.6, 0.8, -1.57)(g, h); K.sacchi(-6.3, 1.0, 3)(g, h); K.secchio(-5.7, 2.2)(g, h); K.macerie(3.6, -4.5, 10, 0.3)(g, h); K.transenna(-6.8, 3.2, -2.5, 3.2)(g, h); if (!CVR.Cantiere.scuola) K.aspiratore(-2.6, -2.9)(g, h);
      if (CVR.Cantiere.scuola) K.mensola(2.9, -2.2)(g, h);
      CVR.fondi(g); K.polvere = K.nuvola(1.0, 1.3, -4.5); if (!CVR.Cantiere.scuola) K.polvereA = K.nuvola(-3.4, 1.3, -4.4);
    },
    dopoPrepara(sc) { if (K.polvereA) K.polvereA.accendi(sc.A71 !== undefined ? 1 : 0); },
    osserva: () => K.osserva({ decisione: [1.6, 0, 1.4], operaio: { dpi: ['occhiali', 'cuffie'], attrezzo: taglia },
      gesto: (p) => p.push({ tipo: 'posa', posa: 'sottogola', dur: 1.6, verso: Math.PI, meta: (o) => K.indossa(o, 'maschera', true) }),
      lavoro: (p, op, vai) => { vai([1.0, 0, -3.9]); p.push({ tipo: 'chiama', fn: () => { K.polvere.accendi(0.5); CVR.Suoni.motore(2400); } }, { tipo: 'posa', posa: 'regge', dur: 3.2, verso: Math.PI }, { tipo: 'chiama', fn: () => K.polvere.accendi(0) }); } }),
    anomalie: [
      AN.cosa({ riga: 'AT-157-5.2', d: ['AT-157-OB.5', 'FL-124-5.3'], facile: true, ind: [0.8, 0, 0], nome: T_('Scanalatrice senza aspiratore'), sp: 'Il tubo dell\'aspiratore è staccato: tutta la polvere va nell\'aria e la respira anche chi passa.', corr: 'La squadra collega il tubo prima di riaccendere.', sugg: T_('Segui il tubo dell\'aspiratore: arriva alla scanalatrice?'), mani: 'porta', scalaMano: 0.45,
        si: tubo(-2.6, -2.9), no: niente2, zona: [1.3, 1.1, 1.3, -2.6, 0.55, -3.2], centro: [-2.6, 0.7, -3.2] }),
      AN.maschera({ riga: 'FL-124-4.7', d: ['FL-124-4.3', 'FL-124-5.1'], facile: true, chi: 'mihai', posa: 'regge', attrezzo: taglia, ind: [0.4, 0, 0], punti: [[-3.4, -3.95], [3.6, -3.95]] }),
      AN.cuffie({ riga: 'FL-124-4.6', d: ['FL-124-4.5', 'FL-124-4.1'], chi: 'ardit', facile: true, posa: 'regge', ind: [0, 0.8, 0], punti: [[5.2, -3.2, -2.4], [-5.2, -2.6, 2.2]] }),
      AN.cosa({ riga: 'AT-157-OB.4', d: ['AT-157-OB.3', 'AT-157-4.4'], liv: 'Intermedio', nome: T_('Scanalatrice senza carter'), sp: 'Senza carter le schegge volano e la polvere non arriva all\'aspiratore. Così l\'attrezzo non si usa.', corr: 'La scanalatrice va in magazzino e se ne prende una completa.', sugg: T_('Guarda bene l\'attrezzo appoggiato: c\'è qualcosa che manca?'),
        si: (g, h) => { U.legno(g, h, 1.0, 0.05, 0.6, -0.8, 0.8, -1.4); gambe(g, h, -0.8, -1.4); K.scanalatrice(-0.8, 0.98, -1.5)(g, h); }, no: (g, h) => { U.legno(g, h, 1.0, 0.05, 0.6, -0.8, 0.8, -1.4); gambe(g, h, -0.8, -1.4); K.scanalatrice(-0.8, 0.98, -1.5, true)(g, h); }, zona: [1.0, 0.6, 0.8, -0.8, 1.0, -1.4] }),
      AN.cavo({ riga: 'FL-124-OB.3', d: ['FL-124-OB.4', 'FL-124-OB.6'], punti: [{ linea: [[6.4, 0.9, 0.8], [5.6, 0.05, 0.4], [3.4, 0.03, 0.5], [0.4, 0.03, -0.6], [-0.5, 0.85, -1.3]], nastro: [3.4, 0.03, 0.5] }, { linea: [[6.4, 0.9, 0.6], [6.0, 0.05, -1.0], [5.6, 0.03, -2.6], [4.4, 0.03, -4.0]], nastro: [5.6, 0.03, -2.6] }] }),
      AN.passaggio({ riga: 'FL-124-OB.6', d: ['FL-124-OB.4', 'FL-124-OB.7'], punti: [[1.6, 2.6], [-1.6, 1.4]] }),
      AN.elmetto({ riga: 'FL-124-4.1', d: ['FL-124-4.4', 'FL-124-4.6'], chi: 'franco', liv: 'Intermedio', punti: [[-4.6, 0.8, 0.4], [4.6, 1.6, -0.4]] }),
      AN.cosa({ riga: 'FL-124-OB.4', d: ['FL-124-OB.5', 'FL-124-OB.2'], liv: 'Avanzato', nome: T_('Traccia orizzontale profonda nel muro portante'), sp: 'Una traccia orizzontale profonda toglie appoggio al muro e può farlo cedere. Decide il progettista, non chi taglia.', corr: 'La squadra si ferma e chiama il progettista.', sugg: T_('Guarda la direzione delle tracce nei muri.'),
        no: (g, h) => { U.sc(g, h, '#43291d', 0.03, 0.13, 3.0, -6.965, 1.35, -1.4); U.sc(g, h, '#7d5340', 0.04, 0.02, 3.0, -6.965, 1.43, -1.4); }, zona: [0.3, 0.5, 3.0, -6.9, 1.35, -1.4] })
    ],
    fbNo: 'Mihai, quando tagli il muro metti prima il facciale: la polvere fine non la vedi.', fbSi: 'Luca, ti ho visto mettere il facciale prima di accendere: così la polvere resta fuori.',
    quando: ['Quando prendo in mano la scanalatrice', 'Quando qualcuno taglia vicino a me'], allora: ['metto il facciale e provo se tiene', 'controllo che l\'aspiratore sia collegato'],
    domande: [['Che cosa indossi durante la scanalatura?', 'Il facciale FFP3.', 'FL-124-4.7'], ['Che cosa usi prima di tracciare il muro?', 'Il cercafili, per trovare gli impianti nascosti.', 'FL-124-5.1'], ['Che cosa colleghi prima di avviare lo scanalatore?', 'L\'aspiratore.', 'FL-124-5.2'], ['Come tieni la scanalatrice mentre tagli?', 'Con tutte e due le mani.', 'AT-157-5.3'], ['Con che cosa pulisci la zona a fine lavoro?', 'Con l\'aspiratore, mai con la scopa.', 'AT-157-5.4']],
    salto: { tipo: 'fiato', oggi: V('La polvere di oggi si ferma qui, prima di arrivare ai polmoni.'), gesto: T_('Metto il facciale e aspiro'), passi: [[V('È domenica. Tuo nipote ti chiama dal cortile: vieni a giocare a pallone?'), T_('Scendo le scale')], [V('Due rampe. A metà ti fermi e ti tieni al corrimano. Il fiato non torna.'), T_('Riprovo')], [V('Dal cortile non si sente più il pallone. Il bambino ti aspetta seduto.'), T_('Torno a oggi')]] },
    scuola: {
      luoghi: { muro: { base: [1.75, 1.75, -4.5], st: [1.3, -3.9], vista: [2.7, -1.9], mira: [1.0, 1.2, -4.9] }, quadro: { base: [6.0, 1.95, 0.8], st: [5.6, 1.3], vista: [3.6, 1.5], mira: [6.5, 1.2, 0.8], lato: 1 }, aspira: { base: [-0.5, 1.5, -3.2], st: [-0.1, -2.6], vista: [1.6, -1.0], mira: [-0.5, 0.6, -3.2] }, dpi: { base: [2.9, 1.8, -2.2], st: [2.1, -1.8], vista: [2.2, 0.4], mira: [2.9, 1.0, -2.2] }, zona: { base: [0, 1.5, 3.1], st: [0.5, 2.4], vista: [1.6, 0.8], mira: [0, 0.8, 3.2] } },
      oggetti: { aspiratore: K.aspiratore(-0.5, -3.2), tubo: tubo(-0.4, -3.2), segno: segno(1.0), scan: (g, h) => K.scanalatrice(1.0, 1.25, -4.72)(g, h), taglio: traccia(1.0, 1.9), polvere: K.macerie(1.0, -4.5, 16, 0.45), barriera: K.transenna(-2.4, 3.2, 6.8, 3.2), spento: K.cartello('NON ACCENDERE\nlavori in corso', 6.32, 1.6, 0.8, -1.57, '#b71c1c', 0.36) },
      procedure: [
        { k: 'prepara', nome: V('Prima di tagliare'), sfida: V('Prepara il taglio della traccia: conta l\'ordine.'), da: 'muro', stato: {}, passi: [
          { k: 'cerca', l: 'muro', t: V('Passa il cercafili sul muro.'), p: V('Dietro l\'intonaco possono esserci cavi e tubi: si cercano prima di tracciare.'), e: V('Il disco ha toccato un cavo nascosto: scossa.'), eff: 'scossa', suono: 'ok', scelta: [T_('Il cercafili suona vicino alla presa. Che cosa fai?'), [T_('Sposto la traccia'), T_('Taglio più piano')], V('Giusto: la traccia passa dove il muro è libero.'), V('Un cavo sotto tensione non si evita andando piano. La traccia si sposta.')] },
          { k: 'togli', l: 'quadro', t: V('Togli la tensione e metti il cartello.'), p: V('Il cartello dice a tutti di non riaccendere mentre lavori sul muro.'), e: V('L\'impianto è ancora in tensione: un cavo toccato dà la scossa.'), eff: 'scossa', m: { spento: true } },
          { k: 'traccia', l: 'muro', t: V('Segna la traccia, dritta e verticale.'), p: V('Le tracce orizzontali profonde indeboliscono il muro.'), m: { segno: true } },
          { k: 'chiudi', l: 'zona', t: V('Chiudi la zona con la barriera.'), p: V('Chi passa senza facciale respira la stessa polvere di chi taglia.'), m: { barriera: true } },
          { k: 'collega', l: 'aspira', t: V('Collega l\'aspiratore alla scanalatrice.'), p: V('L\'aspiratore per polveri fini, classe M o H, prende la polvere dove nasce.'), e: V('L\'aspiratore non è collegato: la polvere riempie la stanza.'), eff: 'polvere', m: { aspiratore: true, tubo: true, scan: true } }],
          falsi: [{ k: 'scopa', l: 'muro', t: T_('Prova un taglio veloce a secco.'), e: V('Bastano pochi secondi a secco e la polvere resta nell\'aria per ore.'), eff: 'polvere' }] },
        { k: 'taglia', dpi: ['maschera', 'occhiali', 'cuffie'], nome: V('Taglia senza polvere'), sfida: V('Taglia la traccia: proteggi prima i polmoni e le orecchie.'), da: 'dpi', stato: { segno: true, barriera: true, aspiratore: true, tubo: true, scan: true, spento: true }, passi: [
          { k: 'faccia', l: 'dpi', t: V('Indossa il facciale FFP3 e prova se tiene.'), p: V('Copri il filtro con le mani e soffia: se l\'aria esce dai bordi, il facciale va sistemato.'), e: V('Tagli senza facciale: la silice arriva in fondo ai polmoni.'), eff: 'polvere', scelta: [T_('Soffi e l\'aria esce di lato, vicino al naso. Che cosa fai?'), [T_('Stringo il nasello e riprovo'), T_('Va bene così')], V('Giusto: si riprova finché l\'aria non esce più dai bordi.'), V('Se l\'aria esce, la polvere entra. Il nasello si stringe e si riprova.')] },
          { k: 'orecchie', l: 'dpi', t: V('Metti occhiali e otoprotettori.'), p: V('Vanno messi prima di accendere: il rumore si somma dal primo minuto.'), e: V('L\'attrezzo è acceso e le orecchie sono scoperte.'), eff: 'rumore' },
          { k: 'accendi', l: 'aspira', t: V('Accendi prima l\'aspiratore.'), p: V('Se parte dopo, la prima nuvola di polvere è già nell\'aria.'), e: V('L\'aspiratore è spento: la polvere esce tutta.'), eff: 'polvere', suono: 'motore', ind: [0.15, 0.5, 0.1] },
          { k: 'duemani', l: 'muro', t: V('Tieni la scanalatrice con due mani e taglia.'), p: V('Con due mani e i piedi fermi l\'attrezzo non scappa.'), suono: 'motore', ms: 3000, tiene: taglia, polvere: 0.2, ind: [0.28, 0.85, 0.6], poi: [0.2, 0.3, 0.2], m: { taglio: true, segno: false, polvere: true } },
          { k: 'pausa', l: 'zona', t: V('Fai una pausa e dai il cambio.'), p: V('Vibrazioni e rumore si sommano: turni brevi proteggono mani e orecchie.'), ind: [0.12, 0.12, 0.1], suono: 'ok' }] },
        { k: 'chiude', dpi: ['maschera', 'occhiali'], nome: V('Fine lavoro senza alzare polvere'), sfida: V('Chiudi il lavoro: la polvere a terra non deve tornare nell\'aria.'), da: 'muro', stato: { barriera: true, aspiratore: true, tubo: true, scan: true, taglio: true, polvere: true, spento: true }, ind: [0.25, 0.1, 0.1], passi: [
          { k: 'stacca', l: 'quadro', t: V('Stacca la spina della scanalatrice.'), p: V('Il disco si tocca solo con la spina staccata.'), e: V('La spina è attaccata: il disco può ripartire tra le mani.'), eff: 'rumore' },
          { k: 'aspira', l: 'muro', t: V('Pulisci con l\'aspiratore.'), p: V('L\'aspiratore raccoglie la polvere fine senza rimetterla nell\'aria.'), suono: 'motore', ms: 2200, m: { polvere: false }, e: V('La polvere è ancora a terra: a ogni passo torna nell\'aria.'), eff: 'polvere' },
          { k: 'sacco', l: 'aspira', t: V('Chiudi il sacco dell\'aspiratore con il facciale ancora addosso.'), p: V('Quando si cambia il sacco la polvere può uscire di nuovo.'), m: { tubo: false } },
          { k: 'togliF', l: 'dpi', t: V('Per ultimo togli il facciale e lavati.'), p: V('Prima si pulisce, poi si toglie. Mani e viso si lavano prima di mangiare.'), suono: 'ok' }],
          falsi: [{ k: 'spazza', l: 'muro', t: T_('Spazza la polvere con la scopa.'), e: V('La scopa rialza la polvere più fine, quella che fa più danno.'), eff: 'polvere' }, { k: 'soffia', l: 'aspira', t: T_('Soffia via la polvere con l\'aria compressa.'), e: V('L\'aria compressa riempie la stanza di polvere.'), eff: 'polvere' }] }]
    }
  });
  function niente2() {}
  function gambe(g, h, x, z) { [[-0.4, -0.22], [0.4, -0.22], [-0.4, 0.22], [0.4, 0.22]].forEach(([a, b]) => U.tb(g, h, '#8a9097', [x + a, 0, z + b], [x + a, 0.78, z + b], 0.016)); }
})();
