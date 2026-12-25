/* Cantiere VR · Ogni gesto conta
   Richiami sul telefono del corsista, senza dati personali:
   - iscrizione (richiamo.html?s=SESSIONE&d=AAAA-MM-GG, dal QR del docente a fine corso): il proprio impegno
     «Quando… allora…» e due promemoria nel calendario, a 7 e a 30 giorni;
   - richiamo (richiamo.html?r=7|30&s=…&c=CODICE&d=…, dal promemoria): cinque domande a memoria e il punto sull'impegno.
   Nel Foglio arrivano solo sessione, un codice di quattro lettere e i numeri. Senza rete il risultato resta sul telefono. */
(function () {
  'use strict';
  const CONF = window.CVR_CONFIG || {};
  const URL_FOGLIO = (CONF.foglioDaLink ? CONF.foglioDaLink() : CONF.urlFoglio || '').trim();
  const VERSIONE = CONF.versione || 'Versione 0.3';
  const $ = (id) => document.getElementById(id);
  const par = new URLSearchParams(location.search);
  const K = ((window.CVR_CONFIG.cantieri || {})[par.get('k')] && par.get('k')) || 'copertura';   // cantiere del corso
  const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]));
  const leggi = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
  const scrivi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* memoria piena o negata */ } };
  const p2 = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;

  /* ---------- lingua: stesse traduzioni del visore (chiave = impronta del testo italiano) ---------- */
  const LINGUE = [['it', 'Italiano'], ['en', 'English'], ['fr', 'Français'], ['es', 'Español'], ['ro', 'Română'], ['sq', 'Shqip']];
  const norm = (x) => String(x === undefined || x === null ? '' : x).replace(/\s+/g, ' ').trim();
  function impronta(x) {
    const s = norm(x);
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return ('0000000' + h.toString(16)).slice(-8);
  }
  let lingua = 'it', diz = {};
  const T_ = (x) => x;   // segna un testo da tradurre
  const t = (it, val) => {
    let s = norm(it);
    if (lingua !== 'it') { const tr = diz[impronta(s)]; if (tr) s = tr; }
    if (val) s = s.replace(/\{(\w+)\}/g, (m, k) => (val[k] === undefined ? m : String(val[k])));
    return s;
  };
  async function caricaLingua(c) {
    lingua = LINGUE.some((x) => x[0] === c) ? c : 'it'; diz = {};
    document.documentElement.lang = lingua;
    if (lingua !== 'it') { try { const r = await fetch('data/lingue/' + lingua + '.json', { cache: 'no-cache' }); diz = await r.json(); } catch (e) { diz = {}; } }
  }
  function linguaIniziale() {
    const daLink = par.get('lg'), salvata = leggi('cvr_lingua_tel', ''), tel = (navigator.language || 'it').slice(0, 2).toLowerCase();
    return [daLink, salvata, tel].find((x) => LINGUE.some((l) => l[0] === x)) || 'it';
  }

  /* ---------- dati del corso ---------- */
  const sessione = String(par.get('s') || '').trim().slice(0, 60);
  const giornoCorso = /^\d{4}-\d{2}-\d{2}$/.test(par.get('d') || '') ? par.get('d') : iso(new Date());
  const quale = par.get('r') === '7' ? 7 : par.get('r') === '30' ? 30 : 0;
  let dati = { domande: [], frasi: [] };
  async function caricaDati() {
    try { const r = await fetch('data/dati.json', { cache: 'no-cache' }); dati = await r.json(); } catch (e) { dati = { domande: [], frasi: [] }; }
    // domande e impegni del cantiere giocato; M7 e M8 valgono per tutti
    const comune = (q) => K === 'copertura' || ['M7', 'M8'].includes(String(q['ID domanda']));
    dati.domande = (dati.domande || []).filter(comune);
    if (K !== 'copertura') {
      try {
        const n = await (await fetch(((window.CVR_CONFIG.cantieri || {})[K] || {}).fase ? 'data/fasi.json' : 'data/cantieri.json', { cache: 'no-cache' })).json(), fine = ' · ' + K;
        dati.domande = n.domande.filter((q) => q['Cantiere'] === K).concat(dati.domande);
        const sue = n.frasi.filter((f) => f['Gruppo'].endsWith(fine)).map((f) => Object.assign({}, f, { 'Gruppo': f['Gruppo'].slice(0, -fine.length) })), gr = new Set(sue.map((f) => f['Gruppo']));
        dati.frasi = sue.concat((dati.frasi || []).filter((f) => !gr.has(f['Gruppo'])));
      } catch (e) { /* restano quelle comuni */ }
    }
  }
  const testi = (gruppo) => (dati.frasi || []).filter((f) => String(f['Gruppo']).trim().toLowerCase() === gruppo.toLowerCase()).map((f) => String(f['Testo'] || '').trim()).filter(Boolean);
  function codice() {
    const dalLink = String(par.get('c') || '').toUpperCase();
    if (/^[A-Z0-9]{4}$/.test(dalLink)) return dalLink;
    let c = leggi('cvr_richiamo_codice', '');
    if (!/^[A-Z0-9]{4}$/.test(c)) {
      const alf = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      c = Array.from({ length: 4 }, () => alf[Math.floor(Math.random() * alf.length)]).join('');
      scrivi('cvr_richiamo_codice', c);
    }
    return c;
  }

  /* ---------- invio al Foglio, con coda sul telefono ---------- */
  async function posta(r) {
    if (!URL_FOGLIO) return false;
    try { await fetch(URL_FOGLIO, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(r) }); return true; } catch (e) { return false; }
  }
  async function invia(r) {
    r._quando = new Date().toISOString();
    if (await posta(r)) return true;
    const coda = leggi('cvr_coda_richiami', []); coda.push(r); scrivi('cvr_coda_richiami', coda.slice(-20));
    return false;
  }
  async function svuotaCoda() {
    const coda = leggi('cvr_coda_richiami', []);
    const resto = [];
    for (const r of coda) { if (!(await posta(r))) resto.push(r); }
    scrivi('cvr_coda_richiami', resto);
  }
  window.addEventListener('online', svuotaCoda);

  /* ---------- calendario ---------- */
  function dataRichiamo(giorni, hhmm) {
    const d = new Date(giornoCorso + 'T12:00:00');
    d.setDate(d.getDate() + giorni);
    const domani = new Date(); domani.setDate(domani.getDate() + 1);
    if (d < domani) d.setTime(domani.getTime());
    const h = Number(hhmm.slice(0, 2)), m = Number(hhmm.slice(2));
    d.setHours(h, m, 0, 0);
    return d;
  }
  const locale = (d) => `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}T${p2(d.getHours())}${p2(d.getMinutes())}00`;
  function linkRichiamo(giorni, cod) {
    const u = new URL(location.href); u.search = ''; u.hash = '';
    u.searchParams.set('k', K); u.searchParams.set('r', String(giorni)); if (sessione) u.searchParams.set('s', sessione);
    if (par.has('u')) u.searchParams.set('u', par.get('u')); u.searchParams.set('c', cod); u.searchParams.set('d', giornoCorso); u.searchParams.set('lg', lingua);
    return u.toString();
  }
  function eventi(cod, hhmm) {
    return [7, 30].map((g) => {
      const inizio = dataRichiamo(g, hhmm), fine = new Date(inizio.getTime() + 10 * 60000);
      const url = linkRichiamo(g, cod);
      return {
        uid: `cvr-${cod}-${g}-${giornoCorso}@formedil-perugia`, inizio, fine, url,
        titolo: t('Ogni gesto conta · richiamo a {n} giorni', { n: g }),
        testo: t('Cinque domande sul corso, due minuti: {url}', { url })
      };
    });
  }
  const escIcs = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  function piega(riga) {
    // righe di al massimo 75 byte (UTF-8), le successive iniziano con uno spazio
    const out = []; let cur = '', n = 0;
    for (const ch of riga) {
      const b = new TextEncoder().encode(ch).length;
      if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; n = 0; }
      cur += ch; n += b;
    }
    out.push(cur);
    return out.join('\r\n ');
  }
  function ics(ev) {
    const ora = new Date(), stamp = `${ora.getUTCFullYear()}${p2(ora.getUTCMonth() + 1)}${p2(ora.getUTCDate())}T${p2(ora.getUTCHours())}${p2(ora.getUTCMinutes())}00Z`;
    const righe = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FORMEDIL Perugia//Cantiere VR//IT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    ev.forEach((e) => {
      righe.push('BEGIN:VEVENT', 'UID:' + e.uid, 'DTSTAMP:' + stamp, 'DTSTART:' + locale(e.inizio), 'DTEND:' + locale(e.fine),
        'SUMMARY:' + escIcs(e.titolo), 'DESCRIPTION:' + escIcs(e.testo), 'URL:' + e.url,
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + escIcs(e.titolo), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
    });
    righe.push('END:VCALENDAR');
    return righe.map(piega).join('\r\n') + '\r\n';
  }
  function linkGoogle(e) {
    const u = new URL('https://calendar.google.com/calendar/render');
    u.searchParams.set('action', 'TEMPLATE'); u.searchParams.set('text', e.titolo);
    u.searchParams.set('dates', locale(e.inizio) + '/' + locale(e.fine)); u.searchParams.set('details', e.testo);
    return u.toString();
  }

  /* ---------- pagina ---------- */
  function testata(titolo, sotto) { $('t-titolo').textContent = titolo; $('t-sotto').textContent = sotto || ''; }
  function piede() {
    $('t-privacy').textContent = t('Nessun dato personale: un codice di quattro caratteri creato su questo telefono, la sessione del corso e i numeri.');
    $('t-versione').textContent = 'Cantiere VR · ' + VERSIONE;
  }
  const opzioni = (lista, scelto) => lista.map((x) => `<option value="${esc(x)}"${x === scelto ? ' selected' : ''}>${esc(t(x))}</option>`).join('');

  function iscrizione() {
    const cod = codice();
    const salvato = leggi('cvr_richiamo', {});
    const quando = testi('Piano: quando'), allora = testi('Piano: allora');
    const pq = (salvato.piano && salvato.piano.quando) || quando[1] || '', pa = (salvato.piano && salvato.piano.allora) || allora[0] || '';
    testata(t('Ricordalo tra 7 e 30 giorni'), sessione ? t('Corso del {d} · sessione {s}', { d: giornoCorso.split('-').reverse().join('/'), s: sessione }) : '');
    $('t-corpo').innerHTML = `
      <section class="tel-scheda"><p class="tel-grande">${esc(t('Un gesto si ricorda meglio se lo ripeschi dopo qualche giorno. Mettiamo nel tuo calendario due promemoria, a 7 e a 30 giorni dal corso: ognuno apre cinque domande, due minuti in tutto.'))}</p></section>
      ${quando.length && allora.length ? `<section class="tel-scheda"><h2>${esc(t('Il tuo impegno'))}</h2>
        <label>${esc(t('Quando…'))}<select id="r-quando">${opzioni(quando, pq)}</select></label>
        <label>${esc(t('…allora'))}<select id="r-allora">${opzioni(allora, pa)}</select></label>
        <p class="tel-nota">${esc(t('Resta solo su questo telefono: al richiamo te lo ricordiamo.'))}</p></section>` : ''}
      <section class="tel-scheda">
        <label>${esc(t('A che ora vuoi il promemoria?'))}<select id="r-ora">
          <option value="0800">8:00</option><option value="1300" selected>13:00</option><option value="1900">19:00</option></select></label>
        <button class="tel-azione" id="r-ics" type="button">${esc(t('Aggiungi i due promemoria al calendario'))}</button>
        <p class="tel-nota">${esc(t('Su iPhone e su molti Android il calendario si apre da solo. Con Google Calendar puoi anche aggiungerli uno alla volta:'))}</p>
        <div class="tel-doppio"><a class="tel-link" id="r-g7" target="_blank" rel="noopener">${esc(t('Google · 7 giorni'))}</a><a class="tel-link" id="r-g30" target="_blank" rel="noopener">${esc(t('Google · 30 giorni'))}</a></div>
        <p id="r-stato" class="tel-stato"></p>
      </section>`;
    if (salvato.ora) $('r-ora').value = salvato.ora;
    const salva = () => {
      const piano = $('r-quando') ? { quando: $('r-quando').value, allora: $('r-allora').value } : null;
      scrivi('cvr_richiamo', { codice: cod, sessione, giorno: giornoCorso, piano, ora: $('r-ora').value });
      const ev = eventi(cod, $('r-ora').value);
      $('r-g7').href = linkGoogle(ev[0]); $('r-g30').href = linkGoogle(ev[1]);
      return ev;
    };
    ['r-quando', 'r-allora', 'r-ora'].forEach((id) => { if ($(id)) $(id).addEventListener('change', salva); });
    salva();
    $('r-ics').addEventListener('click', () => {
      const ev = salva();
      const a = document.createElement('a');
      a.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics(ev));
      a.download = 'ogni-gesto-conta-richiami.ics';
      document.body.appendChild(a); a.click(); a.remove();
      const f = (d) => d.toLocaleDateString(lingua, { weekday: 'long', day: 'numeric', month: 'long' });
      $('r-stato').textContent = t('Promemoria pronti: {a} e {b}.', { a: f(ev[0].inizio), b: f(ev[1].inizio) });
      $('r-stato').classList.add('ok');
    });
  }

  /* cinque domande diverse per codice e richiamo, sempre le stesse se la pagina si riapre */
  function domandeDel(cod) {
    const tutte = (dati.domande || []).filter((q) => String(q['Domanda'] || '').trim() && String(q['Attiva'] || 'SÌ').trim().toUpperCase() !== 'NO');
    let seme = parseInt(impronta(cod + '|' + quale), 16) || 1;
    const caso = () => { seme = (Math.imul(seme, 1664525) + 1013904223) >>> 0; return seme / 4294967296; };
    const mescolate = tutte.map((q) => ({ q, k: caso() })).sort((a, b) => a.k - b.k).map((x) => x.q);
    return mescolate.slice(0, Math.min(5, mescolate.length));
  }
  function richiamo() {
    const cod = codice();
    const salvato = leggi('cvr_richiamo', {});
    const domande = domandeDel(cod);
    const fatti = leggi('cvr_richiami_fatti', {});
    const chiave = cod + '|' + quale + '|' + giornoCorso;
    const giorni = Math.max(0, Math.round((new Date(iso(new Date()) + 'T12:00:00') - new Date(giornoCorso + 'T12:00:00')) / 86400000));
    testata(t('Richiamo a {n} giorni', { n: quale }), sessione ? t('Corso del {d} · sessione {s}', { d: giornoCorso.split('-').reverse().join('/'), s: sessione }) : '');
    let i = 0, ricordate = 0;
    const PRATICA = [T_('Sì, più volte'), T_('Una volta'), T_('Non ancora'), T_('Non ho avuto occasione')];
    const inizio = () => {
      $('t-corpo').innerHTML = `<section class="tel-scheda"><p class="tel-grande">${esc(t('Cinque domande sul corso. Rispondi nella testa o a voce, senza aiuti, poi guarda la risposta.'))}</p>
        ${fatti[chiave] ? `<p class="tel-nota">${esc(t('Questo richiamo l\'hai già fatto il {d}: puoi rifarlo, il Foglio conta l\'ultimo.', { d: fatti[chiave] }))}</p>` : ''}
        <button class="tel-azione" id="r-via" type="button">${esc(t('Comincia'))}</button></section>`;
      $('r-via').addEventListener('click', domanda);
    };
    const domanda = () => {
      if (i >= domande.length) return pratica();
      const q = domande[i];
      $('t-corpo').innerHTML = `<section class="tel-scheda"><div class="tel-chip">${esc(t('Domanda {n} di {m}', { n: i + 1, m: domande.length }))}</div>
        <h2 class="tel-domanda">${esc(t(q['Domanda']))}</h2>
        <button class="tel-azione" id="r-mostra" type="button">${esc(t('Mostra la risposta'))}</button></section>`;
      $('r-mostra').addEventListener('click', () => {
        $('t-corpo').innerHTML = `<section class="tel-scheda"><div class="tel-chip">${esc(t('Domanda {n} di {m}', { n: i + 1, m: domande.length }))}</div>
          <h2 class="tel-domanda">${esc(t(q['Domanda']))}</h2>
          <div class="tel-riga">${esc(t(q['Risposta']))}</div>
          <p class="tel-nota"><b>${esc(t('Ti era venuta in mente?'))}</b></p>
          <div class="tel-doppio"><button class="tel-azione" data-r="si" type="button">${esc(t('Sì, più o meno così'))}</button><button class="tel-azione sec" data-r="no" type="button">${esc(t('No, non così'))}</button></div></section>`;
        document.querySelectorAll('[data-r]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.r === 'si') ricordate++; i++; domanda(); }));
      });
    };
    const pratica = () => {
      const p = salvato.piano;
      const frase = p && p.quando && p.allora ? `«${t(p.quando)}, ${t('allora')} ${t(p.allora)}»` : t('Agganciare il cordino alla linea vita prima di salire in copertura, e guardare se lo fa la squadra.');
      $('t-corpo').innerHTML = `<section class="tel-scheda"><h2>${esc(t('Il tuo impegno'))}</h2><div class="tel-riga">${esc(frase)}</div>
        <p class="tel-nota"><b>${esc(t('L\'hai messo in pratica?'))}</b></p>
        ${PRATICA.map((x, k) => `<button class="tel-azione${k ? ' sec' : ''}" data-p="${k}" type="button">${esc(t(x))}</button>`).join('')}</section>`;
      document.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => fine(PRATICA[+b.dataset.p])));
    };
    const fine = async (pr) => {
      fatti[chiave] = new Date().toLocaleDateString(lingua); scrivi('cvr_richiami_fatti', fatti);
      $('t-corpo').innerHTML = `<section class="tel-scheda"><h2>${esc(t('Ricordate {a} su {b}', { a: ricordate, b: domande.length }))}</h2>
        <p class="tel-grande">${esc(quale === 7 ? t('Il prossimo promemoria arriva a 30 giorni dal corso: è già nel tuo calendario.') : t('Hai finito i richiami. Il gesto si mantiene così: osservare spesso e per poco, e dirlo subito.'))}</p>
        <p id="r-stato" class="tel-stato">${esc(t('Invio in corso…'))}</p></section>`;
      const ok = await invia({ tipo: 'richiamo', 'Sessione': sessione, 'Codice': cod, 'Richiamo': quale + ' giorni', 'Giorni dal corso': giorni,
        'Risposte ricordate': ricordate, 'Domande': domande.length, 'Piano messo in pratica': pr, 'Lingua': lingua, 'Versione': VERSIONE });
      $('r-stato').textContent = ok ? t('Risultato inviato, senza nomi.') : t('Rete assente: il risultato resta sul telefono e parte appena la rete torna.');
      if (ok) $('r-stato').classList.add('ok');
    };
    if (!domande.length) { $('t-corpo').innerHTML = `<section class="tel-scheda"><p>${esc(t('Domande non disponibili: riprova più tardi.'))}</p></section>`; return; }
    inizio();
  }

  function disegna() {
    const sel = $('t-lingua');
    sel.innerHTML = LINGUE.map(([c, n]) => `<option value="${c}"${c === lingua ? ' selected' : ''}>${n}</option>`).join('');
    piede();
    if (quale) richiamo(); else iscrizione();
  }
  async function avvio() {
    await Promise.all([caricaDati(), caricaLingua(linguaIniziale())]);
    $('t-lingua').addEventListener('change', async () => { scrivi('cvr_lingua_tel', $('t-lingua').value); await caricaLingua($('t-lingua').value); disegna(); });
    disegna();
    svuotaCoda();
  }
  avvio();
})();
