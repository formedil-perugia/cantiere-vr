/* Cantiere VR · Ogni gesto conta
   Stampe in A4: check list per gli osservatori in aula (due per foglio), carte dei ruoli (quattro per foglio),
   osservazione in cantiere entro due settimane dal corso (con il QR della pagina per il telefono). Nessun nome. */
(function () {
  'use strict';
  const par = new URLSearchParams(location.search);
  const tipo = ['checklist', 'ruoli', 'cantiere', 'richiamo', 'scuola'].includes(par.get('tipo')) ? par.get('tipo') : 'checklist';
  const giorno = /^\d{4}-\d{2}-\d{2}$/.test(par.get('d') || '') ? par.get('d') : new Date().toISOString().slice(0, 10);
  const s = (par.get('s') || '').trim(), q = (par.get('q') || '').trim();
  const esc = (x) => String(x === undefined || x === null ? '' : x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]));
  const K = (new URLSearchParams(location.search).get('k') || 'copertura').trim(), SITO = (window.CVR_CONFIG.cantieri || {})[K] || window.CVR_CONFIG.cantieri.copertura;
  const RIGA = SITO.riga, NOMERIGA = 'Scheda ' + RIGA.slice(0, 6) + ' · riga ' + RIGA.slice(7);
  const RISERVA = SITO.testo, SCENA = 'Scena ' + (window.CVR_CONFIG.numeri.indexOf(K === 'scuola' ? 'ple' : K) + 1) + ', ' + SITO.nome;   // il numero è lo stesso della guida
  const testata = (titolo) => `<div class="marchio">FORMEDIL PERUGIA · CANTIERE VR · OGNI GESTO CONTA</div><h2>${titolo}</h2>`;
  const linea = (v) => (v ? `<b>${esc(v)}</b>` : '');

  document.querySelectorAll('.barra a').forEach((a) => {
    const u = new URL(a.getAttribute('href'), location.href);
    u.searchParams.set('k', K); if (s) u.searchParams.set('s', s);
    if (q) u.searchParams.set('q', q); if (par.has('u')) u.searchParams.set('u', par.get('u'));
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
      <div class="riga">«${esc(testo)}»<small>${SCENA} · ${NOMERIGA}</small></div>
      <p class="istr">Guarda la partita in TV. Una tacca per ogni passaggio: <b>sicura</b> ${SITO.S}, <b>a rischio</b> ${SITO.R}, <b>N/A</b> ${SITO.NA}.${(window.CVR_CONFIG.ferma || {})[K] !== undefined ? ' Chi viene fermato mentre salta il gesto si segna <b>a rischio</b>.' : ''} % passaggi sicuri = sicure ÷ (sicure + a rischio) × 100. Alla fine si confrontano tre numeri: visore, aula, valori veri.</p>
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
    for (let i = 1; i <= 19; i++) corpo += `<tr><td class="n">${i}</td><td></td><td></td><td></td></tr>`;
    const u = new URL('osserva.html', location.href); u.search = ''; u.searchParams.set('m', 'cantiere'); u.searchParams.set('k', K); if (par.has('u')) u.searchParams.set('u', par.get('u')); if (s) u.searchParams.set('s', s);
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
      <div class="vita"><b>Se qualcuno rischia la vita</b><ol><li>Fermalo a voce, senza entrare nel pericolo.</li><li>Digli il gesto giusto. Quando lo fa, diglielo subito.</li><li>Segna «a rischio»: conta quello che ha fatto da solo.</li><li>Se insiste, il preposto ferma il suo lavoro e avvisa i superiori. Chi non è preposto lo chiama.</li></ol></div>
      <table class="tacche"><thead><tr><th>Passaggio</th><th>Sicura</th><th>A rischio</th><th>N/A</th></tr></thead><tbody>${corpo}</tbody>
        <tfoot><tr><td>Totale</td><td></td><td></td><td></td></tr></tfoot></table>
      <p class="formula">% passaggi sicuri = sicure ÷ (sicure + a rischio) × 100 = <span></span> %</p>
      <p class="piede">FORMEDIL Perugia · Cantiere VR · Schede POS Rev. 03 del libro «Ogni gesto conta».</p></section></div>`;
  }

  /* richiami a 7 e 30 giorni: quattro biglietti per foglio con il QR della pagina per il telefono */
  function richiamo() {
    const u = new URL('richiamo.html', location.href); u.search = ''; if (par.has('u')) u.searchParams.set('u', par.get('u'));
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

  /* scuola guida della PLE: una scheda per ogni modulo svolto, dal Foglio della sessione e da questo dispositivo */
  const leggiLocale = (k) => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) { return []; } };
  async function righeScuola() {
    let r = [], fonte = 'questo dispositivo'; const imp = (() => { try { return JSON.parse(localStorage.getItem('cvr_impostazioni') || '{}'); } catch (e) { return {}; } })(), url = (imp.scriptUrl === undefined ? window.CVR_CONFIG.urlFoglio : imp.scriptUrl || '').trim();
    if (s && url) { try { const c = new AbortController(), o = setTimeout(() => c.abort(), 12000), j = await (await fetch(url + (url.includes('?') ? '&' : '?') + 'azione=sessione&sessione=' + encodeURIComponent(s), { signal: c.signal })).json(); clearTimeout(o); if (j.ok && Array.isArray(j.partite)) { r = j.partite; fonte = 'Foglio Google'; } } catch (e) { /* senza rete restano le partite di questo dispositivo */ } }
    const e = (x) => /SCUOLA modulo/.test(String(x['Versione gioco'] || '')); r = r.filter(e); const visti = new Set(r.map((x) => x['Squadra'] + '|' + x['Note']));
    leggiLocale('cvr_storico').filter((x) => e(x) && (!s || String(x['Sessione']).trim() === s)).forEach((x) => { if (!visti.has(x['Squadra'] + '|' + x['Note'])) { visti.add(x['Squadra'] + '|' + x['Note']); r.push(x); } });
    return { r, fonte };
  }
  async function scuola() {
    const { r, fonte } = await righeScuola(), PRATICA = ['Controlli prima dell\'uso', 'Stabilizzazione e bolla', 'Imbracatura e aggancio', 'Manovra con le leve', 'Rientro e chiusura', 'Discesa di emergenza'];
    const fase = (x) => (window.CVR_CONFIG.cantieri || {})[(/cantiere (\w+)/.exec(String((x || {})['Versione gioco'])) || [])[1]] || {};
    const pratica = (f) => `<h3>${f.fase ? 'Prova pratica in laboratorio' : 'Prova sulla macchina vera'} (da compilare a mano)</h3><table class="tacche scuola"><thead><tr><th>Che cosa</th><th>Fatto da solo</th><th>Con aiuto</th><th>Da rifare</th></tr></thead><tbody>${(f.pratica || PRATICA).map((x) => `<tr><td>${x}</td><td></td><td></td><td></td></tr>`).join('')}</tbody></table>`;
    const scheda = (x) => {
      const f = fase(x);
      const p = String(x['Note']).split(' | '), dopo = (k) => (p.find((y) => y.startsWith(k)) || '').slice(k.length).trim(), proc = p.slice(1).filter((y) => !/^(ERRORI|AIUTI|DA RIVEDERE):/.test(y)), elenco = (y) => (/^(nessuno|niente)?$/.test(y) ? `<p>${y || 'niente'}</p>` : `<ul class="consigli">${y.split('; ').map((z) => `<li>${esc(z)}</li>`).join('')}</ul>`);
      return `<div class="foglio"><section class="cantiere">${testata((f.fase ? 'Scuola' : 'Scuola PLE') + ' · scheda per il docente')}
        <div class="campi"><span>Sessione: ${linea(x['Sessione'])}</span><span>Squadra o postazione: ${linea(x['Squadra'])}</span><span>Durata: ${linea(String(x['Durata giro (min)'] || '').replace('.', ',') + ' min')}</span></div>
        <div class="riga">${esc(p[0])}<small>${esc(x['Esito'])}</small></div>
        <table class="tacche scuola"><thead><tr><th>Procedura fatta da solo</th><th>Giuste al primo colpo</th></tr></thead><tbody>${proc.map((y) => { const i = y.indexOf(': '); return `<tr><td>${esc(y.slice(0, i))}</td><td><b>${esc(y.slice(i + 2))}</b></td></tr>`; }).join('')}</tbody></table>
        <div class="tabelle"><div><h3>Errori (quante volte)</h3>${elenco(dopo('ERRORI:'))}<h3>Passi fatti con un indizio</h3>${elenco(dopo('AIUTI:'))}</div><div><h3>Da rivedere insieme</h3>${elenco(dopo('DA RIVEDERE:'))}</div></div>${pratica(f)}
        <p class="piede">Nessun nome. L'allenamento nel visore non sostituisce ${f.fase ? 'la prova pratica' : 'la prova pratica sulla macchina vera per l\'abilitazione'}. Dati: ${fonte}.</p></section></div>`;
    };
    if (r.length) return r.map(scheda).join('');
    return `<div class="foglio"><section class="cantiere">${testata('Scuola · scheda per il docente')}<div class="riga">Nessun modulo registrato${s ? ' nella sessione ' + esc(s) : ''}.<small>La scheda si riempie alla fine di ogni modulo. Aprila dalla console con la stessa sessione usata nel visore.</small></div>${SITO.fase ? `<h3>Fase: ${esc(SITO.nome)}</h3>` : ""}${pratica(SITO)}</section></div>`;
  }

  async function avvio() {
    let testo = RISERVA;
    try { const r = await fetch('data/dati.json', { cache: 'no-cache' }); const d = await r.json(); if (d.righe && d.righe[RIGA]) testo = d.righe[RIGA].testo; } catch (e) { /* testo di riserva */ }
    document.getElementById('fogli').innerHTML = tipo === 'ruoli' ? ruoli() : tipo === 'cantiere' ? cantiere(testo) : tipo === 'richiamo' ? richiamo() : tipo === 'scuola' ? await scuola() : checklist(testo);
    document.title = { checklist: 'Check list per l\'aula', ruoli: 'Carte dei ruoli', cantiere: 'Osservazione in cantiere', richiamo: 'Richiami a 7 e 30 giorni', scuola: 'Scuola: scheda per il docente' }[tipo] + ' · Cantiere VR';
  }
  avvio();
})();
