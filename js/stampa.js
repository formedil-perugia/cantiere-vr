/* Cantiere VR · Ogni gesto conta
   Stampe in A4: check list per gli osservatori in aula (due per foglio), carte dei ruoli (quattro per foglio),
   osservazione in cantiere entro due settimane dal corso (con il QR della pagina per il telefono). Nessun nome. */
(function () {
  'use strict';
  const par = new URLSearchParams(location.search);
  const tipo = ['checklist', 'ruoli', 'cantiere', 'richiamo'].includes(par.get('tipo')) ? par.get('tipo') : 'checklist';
  const giorno = /^\d{4}-\d{2}-\d{2}$/.test(par.get('d') || '') ? par.get('d') : new Date().toISOString().slice(0, 10);
  const s = (par.get('s') || '').trim(), q = (par.get('q') || '').trim();
  const esc = (x) => String(x === undefined || x === null ? '' : x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]));
  const K = (new URLSearchParams(location.search).get('k') || 'copertura').trim(), SITO = (window.CVR_CONFIG.cantieri || {})[K] || window.CVR_CONFIG.cantieri.copertura;
  const RIGA = SITO.riga, NOMERIGA = 'Scheda ' + RIGA.slice(0, 6) + ' · riga ' + RIGA.slice(7);
  const RISERVA = SITO.testo;
  const testata = (titolo) => `<div class="marchio">FORMEDIL PERUGIA · CANTIERE VR · OGNI GESTO CONTA</div><h2>${titolo}</h2>`;
  const linea = (v) => (v ? `<b>${esc(v)}</b>` : '');

  document.querySelectorAll('.barra a').forEach((a) => {
    const u = new URL(a.getAttribute('href'), location.href);
    u.searchParams.set('k', K); if (s) u.searchParams.set('s', s);
    if (q) u.searchParams.set('q', q);
    a.href = u.toString();
    if (a.dataset.tipo === tipo) a.classList.add('att');
  });

  function tabella(titolo, n) {
    let corpo = '';
    for (let i = 1; i <= n; i++) corpo += `<tr><td class="n">${i}</td><td></td><td></td><td></td></tr>`;
    return `<div><h3>${titolo}</h3><table class="tacche"><thead><tr><th>Passaggio</th><th>Sicura</th><th>A rischio</th><th>N/A</th></tr></thead>
      <tbody>${corpo}</tbody><tfoot><tr><td>Totale</td><td></td><td></td><td></td></tr></tfoot></table>
      <p class="formula">Passaggi sicuri: <span></span> %</p></div>`;
  }
  function checklist(testo) {
    const copia = `<section class="copia">${testata('Osservatore in aula')}
      <div class="campi"><span>Sessione: ${linea(s)}</span><span>Squadra che gioca: ${linea(q)}</span></div>
      <div class="riga">«${esc(testo)}»<small>${NOMERIGA} · check list del preposto</small></div>
      <p class="istr">Guarda la partita in TV. Una tacca per ogni passaggio: <b>sicura</b> ${SITO.S}, <b>a rischio</b> ${SITO.R}, <b>N/A</b> ${SITO.NA}. % passaggi sicuri = sicure ÷ (sicure + a rischio) × 100. Alla fine si confrontano tre numeri: visore, aula, valori veri.</p>
      <div class="tabelle">${tabella('Linea di base', 6)}${tabella('Dopo il feedback', 4)}</div>
      <p class="piede">Nessun nome: si contano i passaggi, non le persone.</p></section>`;
    return `<div class="foglio">${copia}<div class="taglio"><span>✂ taglia qui</span></div>${copia}</div>`;
  }
  function ruoli() {
    const carta = (n, titolo, voci, scrivi) => `<div class="carta"><div class="num">${n}</div><div class="marchio">CANTIERE VR · RUOLI</div><h2>${titolo}</h2>
      <ul>${voci.map((v) => `<li>${v}</li>`).join('')}</ul>
      <div class="scrivi">${scrivi}<i></i><i></i></div></div>`;
    return `<div class="foglio"><div class="carte">
      ${carta(1, 'Preposto · gioca', ['Indossi il visore per 10-15 minuti, non di più.', 'Trovi le anomalie e dici se sono un gesto o una carenza del cantiere.', SITO.prevedi, 'Osservi il gesto, non la persona.'], 'Da dove hai scelto di osservare? Perché?')}
      ${carta(2, 'Osserva l\'osservatore', ['Guarda chi gioca, non la TV: dove guarda, quanto si avvicina all\'accesso.', 'Annota se segna le tacche subito o in ritardo.', 'Annota se la squadra poteva vederlo (effetto Hawthorne).', 'Nel debriefing racconti quello che hai visto, senza giudizi.'], 'Passaggi visti da vicino · tacche in ritardo:')}
      ${carta(3, 'Feedback', [`Prepari con chi gioca le due frasi alla squadra: una per ${SITO.chiNo}, una per ${SITO.chiSi}.`, 'Una buona frase dice il gesto e il momento.', 'Si dice subito, a voce, senza giudicare la persona.', `Esempio: «${SITO.esempio}».`], `La vostra frase per ${SITO.chiNo}:`)}
      ${carta(4, 'Debriefing', ['Guidi le quattro domande, una alla volta:', 'Che cosa doveva succedere? Che cosa è successo davvero?', 'Perché è andata così? Che cosa farai la prossima volta, nel tuo cantiere?', 'Parti dai numeri sullo schermo: visore, aula, valori veri.'], 'Una cosa che la squadra farà diversamente:')}
      </div><p class="piede" style="padding:0 8mm 4mm">Gruppi di quattro: si ruota a ogni partita, così ognuno prova tutti i ruoli. Nessun nome nei risultati: il punteggio è della squadra.</p></div>`;
  }
  function cantiere(testo) {
    let corpo = '';
    for (let i = 1; i <= 20; i++) corpo += `<tr><td class="n">${i}</td><td></td><td></td><td></td></tr>`;
    const u = new URL('osserva.html', location.href); u.search = ''; u.searchParams.set('m', 'cantiere'); u.searchParams.set('k', K); if (s) u.searchParams.set('s', s);
    let qr = '';
    try { const c = qrcode(0, 'M'); c.addData(u.toString()); c.make(); qr = c.createSvgTag({ cellSize: 4, margin: 1, scalable: true, alt: 'Codice QR della pagina per il telefono' }); } catch (e) { qr = ''; }
    return `<div class="foglio"><section class="cantiere">${testata('Osservazione in cantiere')}
      <p class="istr">Da fare <b>entro due settimane dal corso</b>, nel tuo cantiere, con la check list della scheda usata nel gioco. Il risultato si porta al richiamo del mese.</p>
      <div class="campi"><span>Data:</span><span>Sessione del corso: ${linea(s)}</span><span>Cantiere (senza nomi di persone):</span></div>
      <div class="due"><div>
        <div class="riga">«${esc(testo)}»<small>${NOMERIGA} · oppure un'altra riga: ____________________</small></div>
        <ul class="consigli"><li>Osserva spesso e per poco: dieci o quindici minuti alla volta.</li>
          <li>Una tacca per ogni passaggio, nel momento del gesto.</li>
          <li>Nessun nome: conti i passaggi, non le persone. La presenza del preposto diventa normale e vedi il gesto vero.</li>
          <li>Dopo l'osservazione, un feedback subito sul gesto, a chi lo fa giusto e a chi no.</li></ul>
      </div><div class="qr">${qr}<p>Oppure segna sul telefono</p></div></div>
      <table class="tacche"><thead><tr><th>Passaggio</th><th>Sicura</th><th>A rischio</th><th>N/A</th></tr></thead><tbody>${corpo}</tbody>
        <tfoot><tr><td>Totale</td><td></td><td></td><td></td></tr></tfoot></table>
      <p class="formula">% passaggi sicuri = sicure ÷ (sicure + a rischio) × 100 = <span></span> %</p>
      <p class="piede">FORMEDIL Perugia · Cantiere VR · Schede POS Rev. 03 del libro «Ogni gesto conta».</p></section></div>`;
  }

  /* richiami a 7 e 30 giorni: quattro biglietti per foglio con il QR della pagina per il telefono */
  function richiamo() {
    const u = new URL('richiamo.html', location.href); u.search = '';
    u.searchParams.set('k', K); if (s) u.searchParams.set('s', s); u.searchParams.set('d', giorno); u.searchParams.set('lg', 'it');
    let qr = '';
    try { const c = qrcode(0, 'M'); c.addData(u.toString()); c.make(); qr = c.createSvgTag({ cellSize: 4, margin: 1, scalable: true, alt: 'Codice QR della pagina dei richiami' }); } catch (e) { qr = ''; }
    const data = giorno.split('-').reverse().join('/');
    const biglietto = `<div class="carta richiamo"><div class="marchio">CANTIERE VR · OGNI GESTO CONTA</div><h2>Ricordalo tra 7 e 30 giorni</h2>
      <div class="due-r"><div class="qr">${qr}</div><ol>
        <li>Inquadra il codice con il telefono.</li><li>Scegli il tuo impegno «Quando… allora…».</li>
        <li>Aggiungi i due promemoria al calendario.</li><li>Al promemoria: cinque domande, due minuti.</li></ol></div>
      <p class="r-dati">Corso del ${esc(data)}${s ? ' · sessione ' + esc(s) : ''}</p>
      <p class="r-nota">Nessun dato personale: un codice di quattro caratteri creato sul telefono, la sessione e i numeri.</p></div>`;
    return `<div class="foglio"><div class="carte">${biglietto}${biglietto}${biglietto}${biglietto}</div></div>`;
  }

  async function avvio() {
    let testo = RISERVA;
    try { const r = await fetch('data/dati.json', { cache: 'no-cache' }); const d = await r.json(); if (d.righe && d.righe[RIGA]) testo = d.righe[RIGA].testo; } catch (e) { /* testo di riserva */ }
    document.getElementById('fogli').innerHTML = tipo === 'ruoli' ? ruoli() : tipo === 'cantiere' ? cantiere(testo) : tipo === 'richiamo' ? richiamo() : checklist(testo);
    document.title = { checklist: 'Check list per l\'aula', ruoli: 'Carte dei ruoli', cantiere: 'Osservazione in cantiere', richiamo: 'Richiami a 7 e 30 giorni' }[tipo] + ' · Cantiere VR';
  }
  avvio();
})();
