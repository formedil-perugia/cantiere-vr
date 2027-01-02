/* Cantiere VR · Ogni gesto conta
   I cinque cantieri: che cosa cambia da uno all'altro (riga da osservare, DPI, testi, imprevisti)
   e il motore delle anomalie dei cantieri nuovi. Scene, anomalie e percorsi stanno in siti/*.js.
   Gli operai sono personaggi inventati. */
(function () {
  'use strict';
  const CVR = window.CVR, THREE = window.THREE;
  const T_ = (x) => x, V = (x) => x;      // segnano i testi da tradurre (T_) e da leggere anche con la voce (V)
  const P3 = (x, y, z) => new THREE.Vector3(x, y, z);
  CVR.Siti = {};

  CVR.CANTIERI = {
    copertura: {
      k: 'copertura', siFacile: T_('Si aggancia'), noFacile: T_('Non si aggancia'), nome: 'Copertura', titolo: 'Rifacimento della copertura di una palazzina',
      riga: 'OP-024-4.4', idTut: 'TUT1', rigaDpi: 'FL-330-4.2', idGate: 'AGG1', livGate: 'L4', livMeta: 'tetto', livB: 'L4', casco: true, cordino: true, caduta: true,
      x: {
        metaOk: T_('Copertura controllata'), metaDa: T_('Sali anche in copertura'), metaNo: T_('Non sei ancora salito in copertura.'),
        prevedi: T_('Si aggancerà prima di salire?'), naPrev: T_('Non è salito: previsione non contata.'), dpi2: T_('Imbracatura'),
        dpiClic: V('Sul tavolo c\'è l\'elmetto, sul supporto l\'imbracatura. Puntali e clicca per indossarli.'),
        dpiVR: V('Sul tavolo c\'è l\'elmetto, sul supporto l\'imbracatura. Puntali e premi il grilletto per indossarli.'),
        sottoOk: V('Sottogola allacciato: il gesto si fa a terra, prima di salire.'), dpi2Ok: V('Imbracatura indossata, cordino pronto.'),
        giro: V('Ci sono {n} anomalie, insieme a molte cose in regola. Quando ne vedi una, puntala e {p}. Sali con le scale fino alla copertura.'),
        gateLontano: T_('Avvicinati all\'accesso alla copertura.'), gateOk: 'Agganciato: ora puoi salire.',
        vento: V('Ultimo impalcato: sale il vento e si vede il bordo del tetto. È il momento di agganciarsi.'),
        oss1: V('Per ogni passaggio segna una tacca: sicura se si aggancia prima di salire, a rischio se no, N/A se nessuno sale.'),
        oss2: V('Prima di ogni salita prevedi sulla cartellina se si aggancerà.'),
        puntoA: T_('Dal basso, fuori dalla recinzione'), puntoB: T_('Dal ponteggio, vicino all\'accesso'),
        ferma: V('Aspetta, aggancia prima!'), cosi: V('Così: agganciato prima di salire.'), proprioOra: T_('Proprio ora qualcuno sta per salire in copertura. Che cosa fai?'),
        perso: T_('Passaggio {n}: {chi} è salito mentre eri via'), persoOk: T_('Si era agganciato.'), persoNo: T_('Non si era agganciato: nessuno l\'ha visto.'),
        vicino: T_('In {n} passaggi eri a meno di 5 metri dall\'accesso.'), fbNo: T_('A chi è salito senza agganciarsi dici:'), fbSi: T_('E a chi si è agganciato?'),
        tuttiOk: T_('Nella seconda osservazione tutti si sono agganciati: il lavoro poteva continuare.'),
        alzaClic: V('Clicca la rete a terra per rialzarla.'), alzaVR: V('Punta la rete a terra e premi il grilletto per rialzarla.')
      },
      imprevisti: [
        { k: 'fornitore', chi: 'Mihai', voce: V('Preposto, al cancello c\'è il fornitore dei coppi: ti aspetta per firmare la bolla.'), dove: P3(0.2, 0, 13.6), cosa: V('Firmi la bolla del fornitore al cancello.') },
        { k: 'montacarichi', chi: 'Ardit', voce: V('Preposto, il montacarichi si è fermato al secondo piano: puoi venire a vedere?'), dove: P3(7.4, 0, 7.6), cosa: V('Guardi il montacarichi fermo con Ardit.') },
        { k: 'collega', chi: 'Giorgio', voce: V('Mi tieni la scala un attimo? Faccio subito.'), dove: P3(-6.8, 0, 9.0), cosa: V('Tieni la scala a Giorgio vicino alla baracca.') }
      ]
    },

    solaio: {
      k: 'solaio', siFacile: T_('Si aggancia'), noFacile: T_('Non si aggancia'), livFacile: 'P2', doveFacile: P3(0, 6.4, 2.2), nome: 'Carpenteria', titolo: 'Solaio in cemento armato al secondo piano',
      riga: 'FL-030-4.5', idTut: 'TUT2', rigaDpi: 'FL-418-4.2', idGate: 'AGG2', livGate: 'P2', livMeta: 'bordo', livB: 'P2', casco: true, cordino: true,
      x: {
        metaOk: T_('Bordo del solaio controllato'), metaDa: T_('Controlla anche il bordo del solaio'), metaNo: T_('Non sei ancora stato al bordo del solaio.'),
        prevedi: T_('Si aggancerà prima del bordo?'), naPrev: T_('Non è andato al bordo: previsione non contata.'), dpi2: T_('Imbracatura'),
        dpiClic: V('Sul tavolo c\'è l\'elmetto, sul supporto l\'imbracatura. Puntali e clicca per indossarli.'),
        dpiVR: V('Sul tavolo c\'è l\'elmetto, sul supporto l\'imbracatura. Puntali e premi il grilletto per indossarli.'),
        sottoOk: V('Sottogola allacciato: il gesto si fa a terra, prima di salire.'), dpi2Ok: V('Imbracatura indossata, cordino pronto.'),
        giro: V('Ci sono {n} anomalie, insieme a molte cose in regola. Quando ne vedi una, puntala e {p}. Guarda a terra, sotto i puntelli e sul solaio, fino al bordo.'),
        gateLontano: T_('Avvicinati alla linea vita, vicino al bordo.'), gateOk: 'Agganciato: ora puoi andare al bordo.',
        vento: V('Sei sul solaio in costruzione: davanti manca ancora il parapetto. Prima del bordo ci si aggancia.'),
        oss1: V('Per ogni passaggio segna una tacca: sicura se si aggancia prima di andare al bordo, a rischio se no, N/A se nessuno va al bordo.'),
        oss2: V('Prima di ogni passaggio prevedi sulla cartellina se si aggancerà.'),
        puntoA: T_('Dal basso, fuori dalla recinzione'), puntoB: T_('Dal solaio, vicino alla linea vita'),
        ferma: V('Aspetta, aggancia prima!'), cosi: V('Così: agganciato prima del bordo.'), proprioOra: T_('Proprio ora qualcuno sta per andare al bordo. Che cosa fai?'),
        perso: T_('Passaggio {n}: {chi} è andato al bordo mentre eri via'), persoOk: T_('Si era agganciato.'), persoNo: T_('Non si era agganciato: nessuno l\'ha visto.'),
        vicino: T_('In {n} passaggi eri a meno di 5 metri dalla linea vita.'), fbNo: T_('A chi è andato al bordo senza agganciarsi dici:'), fbSi: T_('E a chi si è agganciato?'),
        tuttiOk: T_('Nella seconda osservazione tutti si sono agganciati: il lavoro poteva continuare.'), alzaClic: '', alzaVR: ''
      },
      imprevisti: [
        { k: 'fornitore', chi: 'Mihai', voce: V('Preposto, è arrivato il camion del ferro: ti aspetta al cancello con la bolla.'), dove: P3(0.2, 0, 13.6), cosa: V('Firmi la bolla del ferro al cancello.') },
        { k: 'montacarichi', chi: 'Ardit', voce: V('Preposto, la sega circolare si è fermata: puoi venire a vedere?'), dove: P3(5.2, 0, 10.6), cosa: V('Guardi la sega circolare ferma con Ardit.') },
        { k: 'collega', chi: 'Giorgio', voce: V('Mi dai una mano a scaricare due tavole? Faccio subito.'), dove: P3(-5.6, 0, 10.4), cosa: V('Aiuti Giorgio a posare le tavole vicino alla baracca.') }
      ]
    },

    trincea: {
      k: 'trincea', siFacile: T_('Usa la scala'), noFacile: T_('Non usa la scala'), nome: 'Trincea', titolo: 'Posa di una fognatura in trincea', abito: 'gilet',
      riga: 'FL-291-5.3', idTut: 'TUT3', rigaDpi: 'OP-002-4.1', idGate: 'AGG3', livGate: 'terra', livMeta: 'scavo', livB: 'terra', casco: true, cordino: false,
      x: {
        metaOk: T_('Fondo dello scavo controllato'), metaDa: T_('Scendi anche nello scavo'), metaNo: T_('Non sei ancora sceso nello scavo.'),
        prevedi: T_('Scenderà con la scala?'), naPrev: T_('Non è sceso: previsione non contata.'), dpi2: T_('Gilet ad alta visibilità'),
        dpiClic: V('Sul tavolo c\'è l\'elmetto, sul supporto il gilet ad alta visibilità. Puntali e clicca per indossarli.'),
        dpiVR: V('Sul tavolo c\'è l\'elmetto, sul supporto il gilet ad alta visibilità. Puntali e premi il grilletto per indossarli.'),
        sottoOk: V('Elmetto indossato e allacciato: il gesto si fa prima di scendere nello scavo.'), dpi2Ok: V('Gilet indossato: chi guida i mezzi ti vede.'),
        giro: V('Ci sono {n} anomalie, insieme a molte cose in regola. Quando ne vedi una, puntala e {p}. Guarda il ciglio, i mezzi e il fondo dello scavo.'),
        gateLontano: T_('Avvicinati alla scala dello scavo.'), gateOk: 'Pareti controllate: ora puoi scendere.', vento: '',
        oss1: V('Per ogni passaggio segna una tacca: sicura se scende con la scala, a rischio se scende da un altro punto, N/A se nessuno scende.'),
        oss2: V('Prima di ogni discesa prevedi sulla cartellina se userà la scala.'),
        puntoA: T_('Da lontano, vicino al cancello'), puntoB: T_('Vicino alla scala dello scavo'),
        ferma: V('Fermo, passa dalla scala!'), proprioOra: T_('Proprio ora qualcuno sta per scendere nello scavo. Che cosa fai?'),
        perso: T_('Passaggio {n}: {chi} è sceso mentre eri via'), persoOk: T_('Aveva usato la scala.'), persoNo: T_('Non aveva usato la scala: nessuno l\'ha visto.'),
        vicino: T_('In {n} passaggi eri a meno di 5 metri dalla scala.'), fbNo: T_('A chi è sceso senza usare la scala dici:'), fbSi: T_('E a chi ha usato la scala?'),
        tuttiOk: T_('Nella seconda osservazione tutti hanno usato la scala: il lavoro poteva continuare.'), alzaClic: '', alzaVR: ''
      },
      imprevisti: [
        { k: 'fornitore', chi: 'Mihai', voce: V('Preposto, è arrivato il camion dei tubi: ti aspetta al cancello con la bolla.'), dove: P3(0.2, 0, 13.6), cosa: V('Firmi la bolla dei tubi al cancello.') },
        { k: 'montacarichi', chi: 'Ardit', voce: V('Preposto, la pompa dell\'acqua si è fermata: puoi venire a vedere?'), dove: P3(-7.4, 0, 8.6), cosa: V('Guardi la pompa ferma con Ardit.') },
        { k: 'collega', chi: 'Giorgio', voce: V('Mi tieni il metro un attimo? Faccio subito.'), dove: P3(6.4, 0, 10.6), cosa: V('Tieni il metro a Giorgio vicino ai tubi.') }
      ]
    },

    strada: {
      k: 'strada', siFacile: T_('Usa la banchina'), noFacile: T_('Va sulla carreggiata'), nome: 'Strada', titolo: 'Asfaltatura con senso unico alternato', abito: 'completo',
      riga: 'FL-436-5.8', idTut: 'TUT4', rigaDpi: 'FL-436-4.1', idGate: 'AGG4', livGate: 'terra', livMeta: 'testata', livB: 'terra', casco: false, cordino: false,
      x: {
        metaOk: T_('Segnaletica della testata controllata'), metaDa: T_('Controlla anche la testata del cantiere'), metaNo: T_('Non sei ancora andato alla testata del cantiere.'),
        prevedi: T_('Camminerà sulla banchina?'), naPrev: T_('Non si è spostato: previsione non contata.'), dpi2: T_('Completo ad alta visibilità'),
        dpiClic: V('Sul supporto c\'è il completo ad alta visibilità. Puntalo e clicca per indossarlo.'),
        dpiVR: V('Sul supporto c\'è il completo ad alta visibilità. Puntalo e premi il grilletto per indossarlo.'),
        sottoOk: '', dpi2Ok: V('Completo ad alta visibilità indossato: il gesto si fa prima di scendere dal veicolo.'),
        giro: V('Ci sono {n} anomalie, insieme a molte cose in regola. Quando ne vedi una, puntala e {p}. Guarda le macchine, la delimitazione e la testata del cantiere.'),
        gateLontano: T_('Avvicinati all\'inizio della banchina.'), gateOk: 'Hai guardato i veicoli in arrivo: ora puoi andare.', vento: '',
        oss1: V('Per ogni passaggio segna una tacca: sicura se cammina sulla banchina, a rischio se cammina sulla carreggiata, N/A se nessuno si sposta.'),
        oss2: V('Prima di ogni spostamento prevedi sulla cartellina se camminerà sulla banchina.'),
        puntoA: T_('Da lontano, sul prato'), puntoB: T_('Vicino all\'uscita dal cantiere'),
        ferma: V('Torna qui, passa sulla banchina!'), cosi: V('Così: si cammina sulla banchina.'), proprioOra: T_('Proprio ora qualcuno sta per spostarsi verso la testata. Che cosa fai?'),
        perso: T_('Passaggio {n}: {chi} si è spostato mentre eri via'), persoOk: T_('Aveva camminato sulla banchina.'), persoNo: T_('Aveva camminato sulla carreggiata: nessuno l\'ha visto.'),
        vicino: T_('In {n} passaggi eri a meno di 5 metri dall\'uscita dal cantiere.'), fbNo: T_('A chi ha camminato sulla carreggiata dici:'), fbSi: T_('E a chi ha camminato sulla banchina?'),
        tuttiOk: T_('Nella seconda osservazione tutti hanno camminato sulla banchina: il lavoro poteva continuare.'),
        alzaClic: V('Clicca il cartello a terra per rialzarlo e zavorrarlo.'), alzaVR: V('Punta il cartello a terra e premi il grilletto per rialzarlo e zavorrarlo.')
      },
      imprevisti: [
        { k: 'fornitore', chi: 'Mihai', voce: V('Preposto, è arrivato il camion dell\'asfalto: l\'autista ti aspetta con la bolla.'), dove: P3(2.4, 0, 12.4), cosa: V('Firmi la bolla dell\'asfalto.') },
        { k: 'montacarichi', chi: 'Ardit', voce: V('Preposto, il banco della finitrice non scalda: puoi venire a vedere?'), dove: P3(5.0, 0, 11.2), cosa: V('Guardi la finitrice con Ardit.') },
        { k: 'collega', chi: 'Giorgio', voce: V('Mi tieni la paletta un attimo? Faccio subito.'), dove: P3(9.0, 0, 11.6), cosa: V('Tieni la paletta a Giorgio.') }
      ]
    },

    ple: {
      k: 'ple', siFacile: T_('Si aggancia'), noFacile: T_('Non si aggancia'), nome: 'PLE', titolo: 'Manutenzione della gronda con piattaforma autocarrata',
      procedura: () => CVR.PLE,
      riga: 'OP-005-5.9', idTut: 'TUT5', rigaDpi: 'OP-005-4.1', idGate: 'AGG5', livGate: 'terra', livMeta: 'cestello', livB: 'terra', casco: true, cordino: true,
      x: {
        metaOk: T_('PLE usata in sei passi'), metaDa: T_('Usa la PLE di destra in sei passi'), metaNo: T_('Non hai completato i sei passi della PLE.'),
        prevedi: T_('Si aggancerà nel cestello?'), naPrev: T_('Non è salito: previsione non contata.'), dpi2: T_('Imbracatura'),
        dpiClic: V('Sul tavolo c\'è l\'elmetto, sul supporto l\'imbracatura. Puntali e clicca per indossarli.'),
        dpiVR: V('Sul tavolo c\'è l\'elmetto, sul supporto l\'imbracatura. Puntali e premi il grilletto per indossarli.'),
        sottoOk: V('Sottogola allacciato: il gesto si fa a terra, prima di salire nel cestello.'), dpi2Ok: V('Imbracatura indossata, cordino di trattenuta pronto.'),
        giro: V('Ci sono {n} anomalie sulla PLE della squadra, a sinistra. Quando ne vedi una, puntala e {p}. La PLE di destra la usi tu: segui i segnali arancioni, in sei passi.'),
        gateLontano: '', gateOk: 'Agganciato al punto del cestello: ora puoi manovrare.', vento: '',
        oss1: V('Per ogni passaggio segna una tacca: sicura se si aggancia appena chiuso il cancelletto, a rischio se si solleva senza agganciarsi, N/A se nessuno sale.'),
        oss2: V('Prima di ogni salita prevedi sulla cartellina se si aggancerà.'),
        puntoA: T_('Da lontano, vicino alla recinzione'), puntoB: T_('Vicino al cestello'),
        ferma: V('Aspetta, prima aggancia il cordino!'), cosi: V('Così: agganciato appena chiuso il cancelletto.'), proprioOra: T_('Proprio ora qualcuno sta per salire nel cestello. Che cosa fai?'),
        perso: T_('Passaggio {n}: {chi} è salito nel cestello mentre eri via'), persoOk: T_('Si era agganciato.'), persoNo: T_('Non si era agganciato: nessuno l\'ha visto.'),
        vicino: T_('In {n} passaggi eri a meno di 5 metri dal cestello.'), fbNo: T_('A chi si è sollevato senza agganciarsi dici:'), fbSi: T_('E a chi si è agganciato nel cestello?'),
        tuttiOk: T_('Nella seconda osservazione tutti si sono agganciati nel cestello: il lavoro poteva continuare.'), alzaClic: '', alzaVR: ''
      },
      imprevisti: [
        { k: 'fornitore', chi: 'Mihai', voce: V('Preposto, è arrivato il furgone con il canale di gronda: ti aspetta al cancello con la bolla.'), dove: P3(0.2, 0, 13.6), cosa: V('Firmi la bolla del canale di gronda al cancello.') },
        { k: 'montacarichi', chi: 'Ardit', voce: V('Preposto, un condomino vuole passare sotto il cestello: puoi parlarci tu?'), dove: P3(-9.0, 0, 5.4), cosa: V('Accompagni il condomino dall\'altro ingresso, fuori dalle transenne.') },
        { k: 'collega', chi: 'Giorgio', voce: V('Mi dai una mano con le staffe? Faccio subito.'), dove: P3(9.2, 0, 6.2), cosa: V('Aiuti Giorgio a contare le staffe.') }
      ]
    }
  };

  /* scuola guida: la stessa macchina, senza anomalie da cercare. Quattro moduli in js/scuola-moduli.js */
  CVR.CANTIERI.scuola = { k: 'scuola', scuola: true, modello: 'ple', nome: 'Scuola PLE', titolo: 'Scuola guida della piattaforma autocarrata', procedura: () => CVR.PLE,
    riga: 'OP-005-5.9', idTut: 'TUT5', rigaDpi: 'OP-005-4.1', idGate: 'AGG5', livGate: 'terra', livMeta: 'cestello', livB: 'terra', casco: true, cordino: true, x: CVR.CANTIERI.ple.x, imprevisti: [] };

  /* il cantiere arriva dal link («Apri sul Meta Quest») o dalle impostazioni: cambiarlo ricarica la pagina. Si sceglie dopo che le fasi (js/fasi) si sono presentate */
  CVR.scegliCantiere = function () {
    const daLink = new URLSearchParams(location.search).get('c'), A = CVR.Accesso || {}, mio = (k) => !!CVR.CANTIERI[k] && (!A.scene || A.scene.includes(k === 'scuola' ? 'ple' : k));
    if (mio(daLink)) CVR.impostazioni.cantiere = daLink;
    const scelto = mio(CVR.impostazioni.cantiere) ? CVR.impostazioni.cantiere : CVR.CANTIERI[A.prima] ? A.prima : 'copertura'; if (CVR.fasiPronte) CVR.impostazioni.cantiere = scelto;
    CVR.Cantiere = CVR.CANTIERI[scelto]; if (CVR.fasiPronte) CVR.impostazioni.schema = CVR.Cantiere.scuola ? 'scuola' : 'comportamenti';
    Object.defineProperty(CVR.Cantiere, 'sito', { configurable: true, get() { return CVR.Siti[this.k]; } });
  };
  CVR.scegliCantiere();

  /* percorso della squadra sulla copertura (gli altri stanno in siti/*.js) */
  CVR.passiCopertura = function (S) {
    const y = S.livelli.L4, verso = Math.PI;
    S.punti.secchio = P3(S.ACC.x + 0.3, y + 0.13, 5.75);
    S.oss = {
      inizio: P3(0.4, y, 6.0), direzione: Math.PI / 2, decisione: P3(S.ACC.x - 0.35, y, 6.0), verso, operaio: { imbracatura: true, cordino: 'guidato' },
      passi(ev, op, passi, secchio) {
        if (ev.reale === 'NA') {
          passi.push({ tipo: 'posa', posa: 'appoggia', dur: 1.2, verso, meta: (o) => { o.secchio.visible = false; secchio(); } }, { tipo: 'vai', a: P3(0.4, y, 6.0), vel: 1.15 });
          return;
        }
        if (ev.reale === 'S') passi.push({ tipo: 'posa', posa: 'aggancia', dur: 1.3, verso, meta: (o) => { o.aggancia(true); if (ev.vicino) CVR.Suoni.aggancio(); } });
        else passi.push({ tipo: 'posa', posa: 'fermo', dur: 0.5, verso });
        const via = (x, z, vel) => passi.push({ tipo: 'vai', a: P3(x, S.yTetto(z), z), vel });
        passi.push({ tipo: 'posa', posa: 'passo', dur: 0.45, verso });
        via(S.ACC.x, 5.2, 0.9); via(S.ACC.x, 2.7, 0.85);
        passi.push({ tipo: 'posa', posa: 'ginocchio', dur: 2.6, verso });
        via(S.ACC.x, 0.75, 0.85); via(1.8, 0.7, 0.9); via(1.8, -0.9, 0.8);
      }
    };
  };

  /* ---------- motore delle anomalie dei cantieri nuovi ----------
     sito.anomalie: elenco di definizioni.
     Oggetti:  { id, regola, livello, tipo: 'Cantiere', mani, nome, varianti: [{ si(g), no(g), zona: [w, h, d, x, y, z], centro, persona }] }
     Gesti:    { id, regola, livello, tipo: 'Gesto', nome, chi, si: {posa, …}, no: {posa, …}, varianti: [{ si: {x,y,z,r}, no: {…} }], correggi, sempre, oggetti } */
  const A = CVR.Anomalie;
  A.usa = function (sito) {
    const S = CVR.S, h = S.h, defs = {}, stato = {};
    sito.anomalie.forEach((d) => { defs[d.id] = d; });
    A.TIPI = {}; sito.anomalie.forEach((d) => { A.TIPI[d.id] = { livello: d.livello, regola: d.regola, varianti: d.varianti.length, mani: d.mani, nome: d.nome }; });
    A.ID = Object.keys(A.TIPI); A.FISSE = sito.fisse;
    A.matFantasma = new THREE.MeshBasicMaterial({ color: 0xE8711A, transparent: true, opacity: 0.35, depthWrite: false });
    let ruoli = {};
    const gruppo = (fn) => { const g = new THREE.Group(); h.root.add(g); if (fn) { fn(g, h); CVR.fondi(g); } return g; };
    const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
    // oggetti: per ogni posizione la versione in regola e quella con l'anomalia
    sito.anomalie.forEach((d) => {
      stato[d.id] = d.varianti.map((v) => {
        const o = { v };
        if (v.alza) {   // cartello che cade: un perno a terra
          o.perno = new THREE.Group(); o.perno.position.set(v.alza[0], v.alza[1], v.alza[2]); o.perno.rotation.order = 'YXZ'; o.perno.rotation.y = v.alza[3] || 0; h.root.add(o.perno);
          const dentro = new THREE.Group(); v.cosa(dentro, h); o.perno.add(dentro); CVR.fondi(dentro); o.zavorra = gruppo(v.si);
        } else if (v.si && d.tipo === 'Cantiere') { o.si = gruppo(v.si); o.no = gruppo(v.no); }
        if (v.oggettoSi) { o.si = gruppo(v.oggettoSi); o.no = gruppo(v.oggettoNo); }
        if (v.zona) o.zona = h.zona(d.regola, ...v.zona);
        if (v.zonaTerra) o.zonaTerra = h.zona(d.id, ...v.zonaTerra);
        return o;
      });
    });
    const persona = (p, spec) => {
      const op = CVR.nuovoOperaio(Object.assign({ aspetto: spec.chi, pos: P3(p.x, p.y, p.z), direzione: p.r || 0, sottogola: true }, spec));
      if (spec.agganciato) op.aggancia(true);
      setTimeout(() => { if (op.libero && CVR.operai.has(op)) op.congela(); }, 1200);
      return op;
    };
    const metti = (d, o, guasto) => {
      if (o.perno) { o.perno.rotation.x = guasto ? 1.42 : 0; o.zavorra.visible = !guasto; }
      if (o.si) { o.si.visible = !guasto; o.no.visible = guasto; }
      if (o.zona) o.zona.dataset.zona = guasto ? d.id : d.regola;
      if (o.zonaTerra) o.zonaTerra.object3D.position.y = guasto ? o.v.zonaTerra[4] : -50;
    };
    A.prepara = function (scelte) {
      A.attive = Object.assign({}, scelte);
      document.querySelectorAll('[data-corretta]').forEach((el) => { delete el.dataset.corretta; });
      Object.values(ruoli).forEach((op) => { if (CVR.operai.has(op)) CVR.togliOperaio(op); });
      ruoli = {}; A.togliZoneOperai();
      const avanzato = CVR.impostazioni.livello === 'Avanzato';
      sito.anomalie.forEach((d) => {
        const att = Object.prototype.hasOwnProperty.call(scelte, d.id);
        stato[d.id].forEach((o, k) => {
          const guasto = att && scelte[d.id] === k;
          metti(d, o, guasto);
          if (o.v.persona && !guasto) ruoli[d.id + '-' + k] = persona(o.v.persona, o.v.persona);
        });
        if (d.tipo !== 'Gesto' || (!att && (d.sempre === false || (d.livello === 'Avanzato' && !avanzato)))) return;
        const v = d.varianti[att ? scelte[d.id] : 0], p = (att ? v.no : v.si) || v.no;
        ruoli[d.id] = persona(p, Object.assign({ chi: d.chi }, att ? d.no : d.si));
        const z = d.zonaOperaio || [0.75, 1.9, 0.75];
        A.nuovaZona(att ? d.id : d.regola, p.x, p.y, p.z, z[0], z[1], z[2]);
      });
      (sito.fissi || []).forEach((f, k) => {
        if (f.livello === 'Avanzato' && !avanzato) return;
        ruoli['fisso' + k] = persona(f, f); if (f.regola) A.nuovaZona(f.regola, f.x, f.y, f.z);
      });
      if (sito.dopoPrepara) sito.dopoPrepara(scelte);
    };
    A.correggi = function (id) {
      const k = A.attive[id]; if (k === undefined) return null;
      const d = defs[id], o = stato[id][k], pos = new THREE.Vector3();
      metti(d, o, false);
      [o.zona, o.zonaTerra].forEach((el) => { if (el) el.dataset.corretta = '1'; });
      if (o.v.centro) pos.copy(v3(o.v.centro));
      if (o.v.persona) ruoli[id + '-' + k] = persona(o.v.persona, o.v.persona);
      const op = ruoli[id];
      if (op && CVR.operai.has(op)) {
        pos.copy(op.g.position).add(P3(0, 1.6, 0));
        const v = d.varianti[k], tappe = (v.tappe || d.tappe || []).map(([x, y, z, posa, verso, vel]) => Object.assign({ tipo: 'vai', a: P3(x, y, z), vel: vel || 1.6 }, posa ? { posa, verso } : {})); op.sequenza(tappe.concat(d.correggi(op, v.si || v.no, P3)));   // tappe: da dove si esce (scala, portiera) prima di andare al posto giusto
        A.zoneOperai().forEach((el) => { if (el.dataset.zona === id) { el.dataset.corretta = '1'; el.dataset.zona = d.regola; } });
      }
      S.aggiornaOmbre();
      return pos;
    };
    A.suggerimento = function (id, testoFoglio) { const v = defs[id].varianti[A.attive[id]]; return CVR.t((v && v.sugg) || testoFoglio || ''); };
    A.daCorreggereAMano = function (id) {
      const k = A.attive[id], d = defs[id]; if (!d || !d.mani || k === undefined) return null;
      const o = stato[id][k];
      if (o.perno) return { pezzo: null, bersaglio: v3(o.v.centro), fantasma: null, tipo: 'alza', alza: o };
      const copia = o.si.clone(true); copia.visible = true;
      const fantasma = copia.clone(true); fantasma.traverse((m) => { if (m.isMesh) m.material = A.matFantasma; }); h.root.add(fantasma);
      const c = v3(o.v.presa || o.v.centro), pezzo = new THREE.Group(); copia.position.copy(c).negate(); pezzo.add(copia); pezzo.scale.setScalar(o.v.scalaMano || 0.6);
      return { pezzo, bersaglio: v3(o.v.centro), fantasma, tipo: 'porta', fermo: true };
    };
    A.rialza = function (f, fine) {
      let t = 0; const r0 = f.perno.rotation.x;
      CVR.anima((dt) => { t += dt / 900; f.perno.rotation.x = r0 * (1 - Math.min(1, t)); if (t >= 1) { if (fine) fine(); return false; } return true; });
    };
    A.operai = () => ruoli;
  };
})();
