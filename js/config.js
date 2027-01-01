/* Cantiere VR · Ogni gesto conta
   Impostazioni comuni a tutte le pagine: gioco, telefono, stampa.
   Se l'app web del Foglio Google cambia indirizzo, basta cambiarlo qui. */
window.CVR_CONFIG = {
  v: '1.5',   // in coda ai nomi dei file: dopo un aggiornamento il browser non usa quelli vecchi
  // app web del Foglio «VR Ogni gesto conta - collegamenti e risultati» (Apps Script, termina con /exec)
  urlFoglio: 'https://script.google.com/macros/s/AKfycbzEE_gMBIo6Xgh0KBEvcD9CE-cjqEhMj3B55Bsuy-jMZQBuLmBPZC3AodruAVhmkDGxjA/exec',
  // telefoni e stampe delle altre scuole: nel link viaggia solo il codice del loro Foglio (u), mai un indirizzo intero
  codiceFoglio(url) { const m = /^https:\/\/script\.google\.com\/(?:a\/macros\/([\w.-]+)|macros)\/s\/([\w-]+)\/exec$/.exec(String(url || '').trim()); return m ? (m[1] ? m[1] + '~' : '') + m[2] : 'no'; },
  foglioDaLink() { const u = new URLSearchParams(location.search).get('u'); if (u === null) return this.urlFoglio; const m = /^(?:([\w.-]+)~)?([\w-]{20,140})$/.exec(u); return m ? 'https://script.google.com/' + (m[1] ? 'a/macros/' + m[1] : 'macros') + '/s/' + m[2] + '/exec' : ''; },
  // indirizzo pubblico del gioco: lo usa il pulsante «Apri sul Meta Quest» del cruscotto
  urlGioco: 'https://formedil-perugia.github.io/cantiere-vr/',
  // traguardo comune della classe: media della % di passaggi sicuri dopo il feedback
  traguardoClasse: 85,
  versione: 'Versione 1.5 · 01/01/2027',
  // scene in cui un gesto saltato può costare la vita: chi gioca può dire «Ferma!». Il numero conta i tratti di strada prima del pericolo
  // (mezzo in più: a metà del lavoro che segue); la parola è la posa in cui comincia, per chi è già nel cestello o al posto di guida
  ferma: { copertura: 2, solaio: 2, strada: 2, ple: 'lavoro', sottomurazione: 1, abitata: 1, acciaio: 1, xlam: 1, galleria: 1, roccia: 1, fiume: 1, fotovoltaico: 1, demolizione: 1, prefabbricati: 1, escavatore: 1, elettrico: 1, pozzetto: 3,
    gronde: 1, ascensore: 1, ponteggio: 1, castello: 1.5, disarmo: 1, scarico: 1.5, telescopico: 1, miniescavatore: 'regge', serbatoio: 1,
    scala: 1.5, cavalletti: 1, argano: 1.5, autogru: 1.5, carrello: 1, carroponte: 1, polipo: 'regge', rullo: 1, pali: 1, cassone: 1.5,
    finestre: 1, volta: 1, soffitti: 1, tettolegno: 1, gas: 1.5, fibra: 1, tubi: 'regge', lampioni: 1, ponte: 1.5, generatore: 1.5 },
  // il numero di ogni scena, da 1 a 100: è lo stesso nella guida e non cambia più. Una scena nuova si aggiunge in fondo
  numeri: ('copertura solaio trincea strada ple sisma sottomurazione abitata acciaio xlam galleria roccia fiume abbattere ' +
    'gruatorre ventilata finestre volta soffitti tettolegno gas fibra tubi lampioni ponte batterie fotovoltaico interni ' +
    'demolizione gru prefabbricati escavatore getto elettrico pozzetto smerigliatrice guaina percorsi gronde ascensore ponteggio castello ' +
    'disarmo scarico telescopico miniescavatore serbatoio sega betoniera scala cavalletti sparachiodi trapano clipper intonacatrice motosega ' +
    'argano autogru carrello carroponte polipo rullo pala pali cassone furgone tracce massetto muro pavimenti ' +
    'controsoffitto amianto resina caldo ferro materiali guida intonaco tinta saldatura parquet schiuma sottotetto guano ' +
    'martello battipalo lastre braccia vibrare asfaltare sabbiare caldaia muschi generatore fuoco appeso folgorato nonrisponde ' +
    'frana tuttifuori').split(' '),
  // cantieri del gioco: riga osservata e parole per telefoni, stampe e regia
  cantieri: {
    copertura: { nome: 'Copertura', riga: 'OP-024-4.4', testo: 'Aggancia il cordino alla linea vita prima di salire sulla copertura.', S: 'se si aggancia prima di salire', R: 'se sale senza agganciarsi', NA: 'se nessuno sale', si: 'Si aggancia', no: 'Non si aggancia', chi: 'Chi si aggancia?', arriva: 'sta arrivando all\'accesso',
      prevedi: 'Prima di ogni salita prevedi se l\'operaio si aggancerà, poi segni la tacca.', esempio: 'Ti ho visto agganciarti prima di salire: è il gesto giusto', chiNo: 'chi non si aggancia', chiSi: 'chi si aggancia' },
    solaio: { nome: 'Carpenteria', riga: 'FL-030-4.5', testo: 'Aggancia il cordino al punto previsto prima di avvicinarsi al bordo.', S: 'se si aggancia prima di andare al bordo', R: 'se va al bordo senza agganciarsi', NA: 'se nessuno va al bordo', si: 'Si aggancia', no: 'Non si aggancia', chi: 'Chi si aggancia?', arriva: 'sta arrivando alla linea vita',
      prevedi: 'Prima di ogni passaggio prevedi se l\'operaio si aggancerà, poi segni la tacca.', esempio: 'Ti ho visto agganciarti prima del bordo: è il gesto giusto', chiNo: 'chi non si aggancia', chiSi: 'chi si aggancia' },
    trincea: { nome: 'Trincea', riga: 'FL-291-5.3', testo: 'Scende nello scavo con la scala a ogni accesso.', S: 'se scende con la scala', R: 'se scende da un altro punto', NA: 'se nessuno scende', si: 'Usa la scala', no: 'Non usa la scala', chi: 'Chi usa la scala?', arriva: 'sta arrivando allo scavo',
      prevedi: 'Prima di ogni discesa prevedi se l\'operaio userà la scala, poi segni la tacca.', esempio: 'Ti ho visto scendere con la scala: è il gesto giusto', chiNo: 'chi non usa la scala', chiSi: 'chi usa la scala' },
    strada: { nome: 'Strada', riga: 'FL-436-5.8', testo: 'Cammina sulla banchina durante gli spostamenti a piedi.', S: 'se cammina sulla banchina', R: 'se cammina sulla carreggiata', NA: 'se nessuno si sposta', si: 'Usa la banchina', no: 'Va sulla carreggiata', chi: 'Chi usa la banchina?', arriva: 'sta arrivando all\'uscita dal cantiere',
      prevedi: 'Prima di ogni spostamento prevedi se l\'operaio camminerà sulla banchina, poi segni la tacca.', esempio: 'Ti ho visto camminare sulla banchina: è il gesto giusto', chiNo: 'chi cammina sulla carreggiata', chiSi: 'chi cammina sulla banchina' },
    ple: { nome: 'PLE', riga: 'OP-005-5.9', testo: 'Aggancia il cordino all\'ancoraggio del cestello appena chiuso il cancelletto.', S: 'se si aggancia appena chiuso il cancelletto', R: 'se si solleva senza agganciarsi', NA: 'se nessuno sale', si: 'Si aggancia', no: 'Non si aggancia', chi: 'Chi si aggancia?', arriva: 'sta arrivando al cestello',
      prevedi: 'Prima di ogni salita prevedi se l\'operaio si aggancerà, poi segni la tacca.', esempio: 'Ti ho visto agganciarti appena chiuso il cancelletto: è il gesto giusto', chiNo: 'chi non si aggancia', chiSi: 'chi si aggancia' },
    scuola: { nome: 'Scuola PLE', riga: 'OP-005-5.9', testo: 'Aggancia il cordino all\'ancoraggio del cestello appena chiuso il cancelletto.', S: 'se si aggancia appena chiuso il cancelletto', R: 'se si solleva senza agganciarsi', NA: 'se nessuno sale', si: 'Si aggancia', no: 'Non si aggancia', chi: 'Chi si aggancia?', arriva: 'sta arrivando al cestello',
      prevedi: 'Prima di ogni salita prevedi se l\'operaio si aggancerà, poi segni la tacca.', esempio: 'Ti ho visto agganciarti appena chiuso il cancelletto: è il gesto giusto', chiNo: 'chi non si aggancia', chiSi: 'chi si aggancia' }
  }
};
