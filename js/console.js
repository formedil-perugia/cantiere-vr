/* Cantiere VR · La console del docente. Quattro domande: che cosa si fa (Scuola o Comportamenti), quale lavoro o percorso,
   come si gioca, chi gioca. A destra la partita pronta. Le impostazioni restano quelle di sempre (js/avvio.js). */
(function () {
  'use strict';
  const CVR = window.CVR, imp = CVR.impostazioni, P = CVR.Percorso, $ = (id) => document.getElementById(id), C = (CVR.Console = {}), uno = (n) => document.querySelector(`input[name="${n}"]:checked`);
  const p = (d) => `<svg class="icona" viewBox="0 0 24 24" aria-hidden="true">${d.split('|').map((x) => (x[0] === 'o' ? '<circle cx="' + x.slice(1).split(' ').join('" cy="').replace(/" cy="([^"]*)$/, '" r="$1') + '"/>' : `<path d="${x}"/>`)).join('')}</svg>`;
  const ICONE = {
    copertura: 'M2 12 12 4l10 8|M5 10v10h14V10|M12 4v6|M8.5 7v5.5|M15.5 7v5.5', solaio: 'M3 8h18v4H3z|M6 12v9|M12 12v9|M18 12v9|M6 8V4|M10 8V4|M14 8V4|M18 8V4', trincea: 'M2 7h5v13h10V7h5|o12 16 2.6|M10 4v7|M14 4v7|M10 6h4|M10 9h4', strada: 'M8 3 4 21|M16 3l4 18|M12 4v3|M12 10.5v3|M12 17v4', ple: 'M3 17h13v-3H3z|o6 19.5 1.6|o13 19.5 1.6|M6 14 15 6|M15 7h6V2h-6z',
    fotovoltaico: 'M6 9h15l-3 10H3z|M11 9 9 19|M16 9l-2.500 10|M4.500 14h15|o5 4 1.600', interni: 'M7 21 10 3|M17 21 14 3|M10 3h4|M8.500 12h7|M7.800 16.500h8.400|M9.300 7.500h5.400', demolizione: 'M4 21 14 11|M11 6l7 7|M10 7l5-4 6 6-4 5z', gru: 'M7 21V3|M4 21h6|M3 7h18|M7 3l12 4|M17 7v5|M14 16l3-4 3 4z|M14 16h6v4h-6z', prefabbricati: 'M3 21V9h5v12|M16 21V9h5v12|M2 5h20v4H2z', escavatore: 'M2 17h11v3H2z|M4 17v-6h6l2 6|M10 12l5-8 5 6|M20 10l1 5h-5z', getto: 'M2 17h20|M4 17v-5h4v5|M9 14l3-7h7l2 7z|o6 19 1.800|o17 19 1.800', elettrico: 'M13 2 5 13h6l-1 9 9-12h-6z', pozzetto: 'M3 8h6|M15 8h6|M9 8v13h6V8|M12 3v9|M9.500 5.500 12 3l2.500 2.500', smerigliatrice: 'o8 14 5.500|o8 14 1.500|M12 10l7-5 2 3-7 5|M2 21h9', guaina: 'M4 20h9|M4 20a3 3 0 1 1 3-3v3|M20 4l-6 6|M13 9c-3 1-3 4-1 5 2.500 1 4-1.500 3-3z',
    tracce: 'M3 4h18v16H3z|M3 9.300h7|M14 9.300h7|M3 14.600h7|M14 14.600h7|M10 4v16|M14 4v16', massetto: 'M9 3h6|M12 3v3|M9.500 6h5v7h-5z|M12 13v6|M4 21l4-2 4 2 4-2 4 2', muro: 'M3 11h8v4H3z|M13 11h8v4h-8z|M3 17h4v4H3z|M9 17h8v4H9z|M19 17h2v4h-2z|M8 4h8v4H8z', pavimenti: 'M3 3h8v8H3z|M13 3h8v8h-8z|M3 13h8v8H3z|M14 14l7 7', controsoffitto: 'M2 4h20v4H2z|M6 8v3|M18 8v3|M12 21v-7|M8 14h8|M9 21h6', amianto: 'M2 9c2-3 4-3 6 0s4 3 6 0 4-3 6 0|M2 14c2-3 4-3 6 0s4 3 6 0 4-3 6 0|M12 17v2|M12 21.500v.1', resina: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z|M9 15a3 3 0 0 0 3 3', caldo: 'o12 12 4|M12 2v3|M12 19v3|M2 12h3|M19 12h3|M5 5l2 2|M17 17l2 2|M5 19l2-2|M17 7l2-2',
    sisma: 'M3 11 12 4l9 7|M5 10v11h14V10|M12.500 8l-2.500 4 3.500 2.500-2.500 6', sottomurazione: 'M7 3h10v8H7z|M2 11h5v9h10v-9h5|M12 13v5|M9.500 15.500 12 18l2.500-2.500', abitata: 'M3 21V5h10v16|M6 9h4|M6 13h4|M6 17h4|M13 13l5-5|M16 5l5 5', acciaio: 'M4 4h16v3H4z|M4 17h16v3H4z|M10.500 7v10|M13.500 7v10', xlam: 'M3 7l9-4 9 4-9 4z|M3 7v10l9 4 9-4V7|M3 12l9 4 9-4', galleria: 'M3 21v-9a9 9 0 0 1 18 0v9|M7 21v-8a5 5 0 0 1 10 0v8|M2 21h20', roccia: 'M3 21 9 4h6l6 17|M7.500 9h9|M5.700 14h12.600|M10 4 9 21|M14 4l1 17', fiume: 'M2 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0|M2 20c2-2 4-2 6 0s4 2 6 0 4-2 6 0|M2 10h7l4-6h9', abbattere: 'M12 21v-6|M12 3l5 6h-3l4 6H6l4-6H7z|M8 21h8', gruatorre: 'M8 21V3|M12 21V7|M2 7h20|M8 3 21 7|M8 3 3 7|M18 7v5|M16 12h4v4h-4z|M6 21h8',
    percorsi: 'o5 19 2|o19 5 2|M7 19h7a3.500 3.500 0 0 0 0-7h-4a3.500 3.500 0 0 1 0-7h7', gronde: 'M2 10 13 3v7|M2 10h11|M13 10h7v1.500a3.500 3.500 0 0 1-7 0z|M16.500 15v6', ascensore: 'M4 3h16v18H4z|M12 3v18|M6.300 11 8 8.500 9.700 11z|M14.300 13l1.700 2.500 1.700-2.500z', ponteggio: 'M4 21V3|M12 21V3|M20 21V3|M4 8h16|M4 15h16|M4 15l8-7|M12 15l8-7', castello: 'M5 21V6|M15 21V6|M3 6h18|M5 13h10|M5 21l10-8|M19 6v7|M17 13h4v4h-4z', disarmo: 'M3 4h18v3H3z|M6 7v14|M18 7v14|M4 21h4|M16 21h4|M12 10v8|M9 15l3 3 3-3', scarico: 'M2 9h11v7H2z|M13 11h5l3 3v2h-8|o6.500 18.500 2|o17 18.500 2|M5 9V5h5v4', telescopico: 'M3 12h12v4H3z|o6 18.500 2|o13 18.500 2|M5 12 18 4|M18 4v6h4', miniescavatore: 'M3 17h10v3H3z|M5 17v-6h5l2 6|M9 11V7H4|M10 12l5-6 4 4|M19 10l1.500 4.500L16 15z', serbatoio: 'M5 8c0-2.500 14-2.500 14 0v11c0 2.500-14 2.500-14 0z|M5 8c0 2.500 14 2.500 14 0|M10 2.500h4v3h-4z',
    ferro: 'M4 21 15 3|M9 21 20 3|M3 9l14 11|M6 4l15 12', materiali: 'M6 10h12l2 11H4z|M9.500 10C9 7.500 7.500 7 8 4h8c.5 3-1 3.500-1.500 6|M9 15h6', guida: 'o12 12 9|o12 12 2.500|M12 14.500V21|M9.700 11 3.500 9|M14.300 11l6.200-2', intonaco: 'M3 14 12 5l7 7-10 5z|M15.500 8.500 19 5|M17.500 3.500l3 3|M3 21h18', tinta: 'M4 4h13v5H4z|M17 6.500h3V12h-8v3|M10.500 15h3v6h-3z', saldatura: 'M6 3h12v10a6 6 0 0 1-12 0z|M8.500 7.500h7v3.500h-7z|M20 18l1.500 1.500|M20.500 14.500H22|M17 20.500V22', parquet: 'M3 4h18v16H3z|M3 9.300h18|M3 14.600h18|M9 4v5.300|M15 9.300v5.300|M8 14.600V20', schiuma: 'M3 8h11v4H3z|M7 12l-1 8h4l1-8|M14 9l3-2v6l-3-2|M20 6v.1|M21.500 10v.1|M20 14v.1', sottotetto: 'M2 14 12 4l10 10|M5 11v9h14v-9|M7.500 17c1.500-2.500 3-2.500 4.500 0s3 2.500 4.500 0', guano: 'M3 13c3 5.500 9 5.500 12.500 1l3-6.500L22 6l-4-1.500C16.500 2 13 2.500 12 6c-1 3-5 5.500-9 7z|M9.500 17v4|M13 16.500V21|o16.500 6 .4',
    '-scuola': 'M2 9l10-5 10 5-10 5z|M6 11.500V17c3 2.500 9 2.500 12 0v-5.500|M22 9v6', '-comportamenti': 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z|o12 12 3.200'
  };
  C.icona = (k) => p(ICONE[k] || ICONE.solaio);
  const GRUPPI = [['cantieri', 'Cantieri'], ['infortuni', 'Infortuni'], ['salute', 'Salute']], MIN = { scuola: 8, completa: 13 };
  const LIV = { Base: '4 pericoli evidenti, 6 passaggi da osservare.', Intermedio: '5 pericoli, anche meno evidenti, e 8 passaggi.', Avanzato: '6 pericoli, rumore di cantiere, chiamate alla radio e una trappola.' };
  const MODO = { subito: 'A ogni pericolo trovato: riga giusta della scheda e spiegazione.', primadopo: 'Come sopra, poi il pericolo si sistema davanti agli occhi.', conferma: 'Nessuna risposta durante il giro: serve per la verifica.' };
  const VUOTO = { completa: 'La vista scende di scatto, poi buio: partita finita, si ricomincia. Chi è agganciato nel modo giusto resta appeso e continua.', leggera: 'Solo buio, senza movimento: partita finita, si ricomincia. Adatta alla prima volta e a chi soffre l\'altezza.', spenta: 'Nessuna caduta: un avviso spiega l\'errore e si torna indietro.' };
  const MODULI = ['', 'Il posto di lavoro, il giro della macchina con i difetti da trovare, l\'accensione.', 'Piastre, piedi e bolla, prova a vuoto, DPI, peso e cordino.', 'Le leve fino a due punti in quota, il vento, il rientro e la chiusura.', 'Malore in quota, macchina bloccata, allarme di inclinazione.'];
  const lavoro = () => (CVR.Cantiere.k === 'scuola' ? 'ple' : CVR.Cantiere.k), scuola = () => !!CVR.Cantiere.scuola, scene = () => Object.values(P.indice()).filter((d) => !scuola() || d.scuola);
  const maiuscola = (x) => x.charAt(0).toUpperCase() + x.slice(1), piano = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let gruppo = '', cerca = '';

  /* ---------- 2. una scena: gruppi e ricerca ---------- */
  const carta = (d) => `<label title="${maiuscola(d.breve)}"><input type="radio" name="c-cantiere" value="${d.k}"${d.k === lavoro() ? ' checked' : ''}><span>${C.icona(d.k)}${d.nome}</span></label>`;
  function lavori() {
    const l = scene(), q = piano(cerca).split(/\s+/).filter(Boolean), dei = (g) => l.filter((d) => d.gruppo === g), ci = GRUPPI.filter(([g]) => dei(g).length);
    if (!ci.some(([g]) => g === gruppo)) { const d = P.indice()[lavoro()]; gruppo = d && ci.some(([g]) => g === d.gruppo) ? d.gruppo : ci[0][0]; }
    $('gruppi').innerHTML = ci.map(([g, n]) => `<button type="button" role="tab" data-g="${g}" id="tab-${g}" aria-controls="lavori" aria-selected="${!q.length && g === gruppo}" tabindex="${g === gruppo ? 0 : -1}">${n} <small>${dei(g).length}</small></button>`).join('');
    const mestieri = (k) => CVR.PERCORSI.filter((x) => x.l.includes(k)).map((x) => x.nome).join(' '), trovate = q.length ? l.filter((d) => { const t = piano([d.nome, d.breve, d.parole, mestieri(d.k), CVR.RISCHI.filter((r) => r[1].includes(d.k)).map((r) => r[0]).join(' ')].join(' ')); return q.every((x) => t.includes(x)); }) : dei(gruppo);
    $('lavori').innerHTML = trovate.length ? `<div class="lavori" role="radiogroup" aria-label="${q.length ? 'Risultati della ricerca' : GRUPPI.find(([g]) => g === gruppo)[1]}">${trovate.map(carta).join('')}</div>` : '<p class="aiuto">Nessuna scena con queste parole. Prova con il nome di un attrezzo o di un rischio.</p>';
  }
  /* ---------- 2. un percorso: elenco, poi le scene in ordine ---------- */
  const minuti = (n) => { const m = Math.round(n * (scuola() ? MIN.scuola : imp.facile || MIN.completa) / 5) * 5; return m < 58 ? m + ' minuti' : m < 70 ? 'un\'ora' : (Math.round(m / 30) / 2 + ' ore').replace('.', ','); };
  function percorsi() {
    const v = imp.vista, box = $('vista-percorso'), l = P.disponibili().filter((x) => x.g === v), ora = P.ora(), i = P.indice(); if (v === 'scena') { box.innerHTML = ''; return; }
    box.innerHTML = (l.length ? `<div class="percorsi" role="radiogroup" aria-label="Percorsi">${l.map((x) => `<label><input type="radio" name="c-percorso" value="${x.id}"${ora && ora.p.id === x.id ? ' checked' : ''}><span><b>${x.nome}</b><small>${P.lista(x.id).length} scene, circa ${minuti(P.lista(x.id).length)}</small></span></label>`).join('')}</div>` : '<p class="aiuto">Per questa scuola non ci sono ancora percorsi completi.</p>')
      + (ora && ora.p.g === v ? `<h3>${ora.p.nome}: le scene in ordine</h3><ol class="tappe">${ora.l.map((k, n) => `<li><label><input type="radio" name="c-tappa" value="${k}"${n === ora.i ? ' checked' : ''}><span><i>${n + 1}</i>${C.icona(k)}${i[k].nome}</span></label></li>`).join('')}</ol><p class="aiuto">Si comincia dalla scena segnata. Alla fine il gioco propone la seguente, con una domanda su quella appena fatta.</p>` : l.length ? '<p class="aiuto">Scegli un percorso: vedrai le scene in ordine.</p>' : '');
  }
  function ascolta() {
    $('gruppi').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { gruppo = b.dataset.g; cerca = $('c-cerca').value = ''; lavori(); $('tab-' + gruppo).focus(); } });
    $('gruppi').addEventListener('keydown', (e) => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; const b = Array.from($('gruppi').children), n = b[(b.findIndex((x) => x.dataset.g === gruppo) + (e.key === 'ArrowRight' ? 1 : b.length - 1)) % b.length]; gruppo = n.dataset.g; cerca = $('c-cerca').value = ''; lavori(); $('tab-' + gruppo).focus(); });
    $('c-cerca').addEventListener('input', () => { cerca = $('c-cerca').value; lavori(); });
    $('scelta-cantiere').addEventListener('change', (e) => {
      const n = e.target.name, v = e.target.value;
      if (n === 'c-vista') { imp.vista = v; if (v === 'scena' || (P.ora() && P.ora().p.g !== v)) imp.percorso = null; CVR.salvaImpostazioni(); C.scrivi(); }
      if (n === 'c-cantiere') { imp.percorso = null; vai(v); }
      if (n === 'c-tappa') vai(v);
      if (n === 'c-percorso') { imp.percorso = { id: v }; const prima = P.lista(v)[0]; if (prima === lavoro()) { CVR.salvaImpostazioni(); C.scrivi(); } else vai(prima); }
    });
    $('schemi').addEventListener('change', (e) => schema(e.target.value));
    $('b-cambia-scuola').addEventListener('click', (e) => { const b = e.currentTarget; if (b.dataset.si) return CVR.Accesso.esci(); b.dataset.si = '1'; b.textContent = 'Confermi? Servirà il codice'; setTimeout(() => { delete b.dataset.si; b.textContent = 'Cambia codice'; }, 5000); });
    $('sg-chiudi').addEventListener('click', () => $('velo-segui').classList.add('nascosto')); $('sg-via').addEventListener('click', () => { $('velo-segui').classList.add('nascosto'); if (C.vr) CVR.avviaVR(); else CVR.avviaDesktop(); });
  }
  /* cambiando lavoro la pagina si ricarica: si resta dove si era */
  C.ricarica = () => { try { sessionStorage.setItem('cvr_scorri', $('cruscotto').scrollTop); } catch (e) { /* si riparte dall'alto */ } location.reload(); };
  C.riprendi = () => { try { const y = Number(sessionStorage.getItem('cvr_scorri')); sessionStorage.removeItem('cvr_scorri'); if (y) $('cruscotto').scrollTop = y; if (sessionStorage.getItem('cvr_segui')) { sessionStorage.removeItem('cvr_segui'); segui(); } } catch (e) { /* dall'alto */ } };
  const vero = (k) => (k === 'ple' && imp.schema === 'scuola' ? 'scuola' : k);
  function vai(k) { CVR.leggiCruscotto(); imp.ultime = Object.assign({}, imp.ultime, { [imp.schema]: k }); imp.cantiere = vero(k); CVR.salvaImpostazioni(); C.ricarica(); }
  /* 1. Scuola o Comportamenti: se il lavoro di adesso non c'è nell'altro gruppo, si torna all'ultimo giocato lì */
  function schema(v) {
    const i = P.indice(), k = lavoro(), buona = (x) => i[x] && (v !== 'scuola' || i[x].scuola); CVR.leggiCruscotto(); imp.schema = v; let n = buona(k) ? k : buona((imp.ultime || {})[v]) ? imp.ultime[v] : (Object.values(i).find((d) => buona(d.k)) || { k }).k;
    if (imp.percorso) { const l = P.lista(imp.percorso.id); if (l.length < 2) imp.percorso = null; else if (!l.includes(n)) n = l[0]; }
    imp.ultime = Object.assign({}, imp.ultime, { [v]: n }); imp.cantiere = vero(n); CVR.salvaImpostazioni(); C.ricarica();
  }
  /* 3. come si gioca */
  C.come = () => (scuola() ? 'scuola' : imp.facile ? 'facile' : 'completa');
  C.scegliCome = function (v) { $('c-facile').checked = v === 'facile'; };

  /* ---------- la partita pronta ---------- */
  const posto = () => { const o = P.ora(); return o ? `Percorso ${o.p.nome}, scena ${o.i + 1} di ${o.l.length}` : ''; };
  let montata = false;
  C.scrivi = function () {
    if (!montata) { montata = true; ascolta(); $('i-scuola').innerHTML = C.icona('-scuola'); $('i-comportamenti').innerHTML = C.icona('-comportamenti'); $('tre-volte').innerHTML = [['Guardo', 'Rosa mostra ogni passo.'], ['Provo', 'Con la guida, senza fretta.'], ['Da solo', 'Senza indizi: chi sbaglia vede che cosa succede.']].map(([a, b]) => `<li><b>${a}</b><small>${b}</small></li>`).join(''); const s = CVR.Accesso && CVR.Accesso.scuola; $('t-scuola').textContent = s ? s.nome : ''; $('b-cambia-scuola').hidden = !s; avvisi(s); }
    const k = lavoro(), d = P.indice()[k] || CVR.CLASSICI[k], come = C.come(), q = $('cruscotto').classList, set = (n, v) => { const e = document.querySelector(`input[name="${n}"][value="${v}"]`); if (e) e.checked = true; };
    if (!['mestiere', 'corso'].includes(imp.vista)) imp.vista = 'scena'; if (imp.percorso && !P.ora()) imp.percorso = null; if (imp.percorso) imp.vista = P.ora().p.g;
    set('c-schema', scuola() ? 'scuola' : 'comportamenti'); set('c-vista', imp.vista); set('c-come', come); set('c-vuoto', CVR.Rischio.grado()); $('vista-scena').hidden = imp.vista !== 'scena'; $('vista-percorso').hidden = imp.vista === 'scena'; lavori(); percorsi();
    ['scuola', 'facile', 'completa'].forEach((x) => q.toggle('come-' + x, x === come)); q.toggle('come-modulo', come === 'scuola' && k === 'ple'); q.toggle('come-comportamenti', come !== 'scuola');
    const min = uno('c-minuti').value; $('fac-5').hidden = min !== '5'; $('fac-8').hidden = min !== '8';
    const liv = uno('c-liv').value, m = Number(uno('c-modulo').value); $('aiuto-liv').textContent = LIV[liv]; $('aiuto-modo').textContent = MODO[uno('c-modo').value]; $('aiuto-modulo').textContent = MODULI[m]; $('aiuto-vuoto').textContent = VUOTO[CVR.Rischio.grado()];
    $('v-percorso').textContent = posto(); $('v-percorso').classList.toggle('nascosto', !posto()); $('v-icona').innerHTML = C.icona(k); $('c-titolo-cantiere').textContent = d.nome; $('v-breve').textContent = maiuscola(d.breve) + '.' + (come !== 'scuola' && !(come === 'facile' && min === '5') && CVR.opz('ferma') && ((window.CVR_CONFIG || {}).ferma || {})[k] !== undefined ? ' Con il tasto «Ferma!».' : '');
    const fase = CVR.Cantiere.fase, lingua = CVR.LINGUE.find((x) => x.c === (imp.lingua || 'it')) || CVR.LINGUE[0], url = (imp.scriptUrl || '').trim(), dal = CVR.Dati.d && /^foglio google/i.test(CVR.Dati.fonte), righe = [
      ['Come', { scuola: k === 'ple' ? 'Scuola, modulo ' + m : 'Scuola', facile: 'Partita facile', completa: 'Completa, ' + liv.toLowerCase() }[come]], ['Durata', { scuola: '7-9 minuti', facile: min + ' minuti', completa: '10-15 minuti' }[come]], ['Squadra', $('c-squadra').value || 'Squadra 1'], ['Lingua', lingua.n + (fase && lingua.c !== 'it' && !CVR.fasiTradotte ? ', in parte' : lingua.voce ? '' : ', solo testo')],
      ['Risultati', !url ? 'su questo dispositivo' : !CVR.Dati.d ? 'controllo…' : dal ? 'nel Foglio Google' : 'Foglio non raggiunto', !url || !CVR.Dati.d ? '' : dal ? 'si' : 'no']];
    $('v-dati').innerHTML = righe.map(([a, , c]) => `<dt>${a}</dt><dd class="${c || ''}"></dd>`).join(''); $('v-dati').querySelectorAll('dd').forEach((e, i) => { e.textContent = righe[i][1]; });
    $('v-nuova').classList.toggle('nascosto', !(CVR.Gioco && CVR.Gioco.fase && CVR.Gioco.fase !== 'epilogo'));
  };
  function avvisi(s) {
    const g = s && s.scadenza ? Math.round((new Date(s.scadenza + 'T12:00:00') - Date.now()) / 864e5) : 999, t = CVR.Accesso.avviso || (g <= 30 ? `L'accesso di «${s.nome}» scade il ${s.scadenza.split('-').reverse().join('/')}. Per rinnovarlo scrivi a Formedil Perugia.` : '');
    $('avviso-scadenza').textContent = t; $('avviso-scadenza').classList.toggle('nascosto', !t);
  }
  /* nei percorsi, dopo una scena si riparte subito dalla seguente */
  function segui() { const d = P.indice()[lavoro()]; if (!d || !P.ora()) return; $('sg-percorso').textContent = posto(); $('sg-titolo').textContent = d.nome; $('sg-breve').textContent = maiuscola(d.breve) + '.'; $('velo-segui').classList.remove('nascosto'); }
  /* finché la scena si prepara la console si usa già: aspettano solo i pulsanti per partire */
  C.pronto = function (x) { ['b-vr', 'b-pc', 'sg-via'].forEach((id) => { $(id).disabled = x !== true || (id === 'b-vr' && !C.vr); }); $('sg-via').textContent = x === true ? 'Continua' : 'Preparo la scena…'; $('v-stato').textContent = x === true ? '' : typeof x === 'number' ? `Preparo il cantiere… ${Math.round(x * 100)}%` : 'Preparo il cantiere…'; };
  C.visore = function (ok) { C.vr = ok; $('b-vr').classList.toggle('nascosto', !ok); $('b-quest').classList.toggle('nascosto', ok); $('c-nota-quest').classList.toggle('nascosto', ok); if (CVR.pronto) $('b-vr').disabled = !ok; };
})();
