/* Cantiere VR · La console del docente: elenco dei lavori, «come si gioca», riepilogo della partita pronta.
   Le impostazioni restano quelle di sempre (js/avvio.js): qui cambia solo il modo di sceglierle. */
(function () {
  'use strict';
  const CVR = window.CVR, imp = CVR.impostazioni, $ = (id) => document.getElementById(id), C = (CVR.Console = {}), uno = (n) => document.querySelector(`input[name="${n}"]:checked`);
  const p = (d) => `<svg class="icona" viewBox="0 0 24 24" aria-hidden="true">${d.split('|').map((x) => (x[0] === 'o' ? '<circle cx="' + x.slice(1).split(' ').join('" cy="').replace(/" cy="([^"]*)$/, '" r="$1') + '"/>' : `<path d="${x}"/>`)).join('')}</svg>`;
  const ICONE = {
    copertura: 'M2 12 12 4l10 8|M5 10v10h14V10|M12 4v6|M8.5 7v5.5|M15.5 7v5.5', solaio: 'M3 8h18v4H3z|M6 12v9|M12 12v9|M18 12v9|M6 8V4|M10 8V4|M14 8V4|M18 8V4', trincea: 'M2 7h5v13h10V7h5|o12 16 2.6|M10 4v7|M14 4v7|M10 6h4|M10 9h4', strada: 'M8 3 4 21|M16 3l4 18|M12 4v3|M12 10.5v3|M12 17v4', ple: 'M3 17h13v-3H3z|o6 19.5 1.6|o13 19.5 1.6|M6 14 15 6|M15 7h6V2h-6z',
    fotovoltaico: 'M6 9h15l-3 10H3z|M11 9 9 19|M16 9l-2.500 10|M4.500 14h15|o5 4 1.600', interni: 'M7 21 10 3|M17 21 14 3|M10 3h4|M8.500 12h7|M7.800 16.500h8.400|M9.300 7.500h5.400', demolizione: 'M4 21 14 11|M11 6l7 7|M10 7l5-4 6 6-4 5z', gru: 'M7 21V3|M4 21h6|M3 7h18|M7 3l12 4|M17 7v5|M14 16l3-4 3 4z|M14 16h6v4h-6z', prefabbricati: 'M3 21V9h5v12|M16 21V9h5v12|M2 5h20v4H2z', escavatore: 'M2 17h11v3H2z|M4 17v-6h6l2 6|M10 12l5-8 5 6|M20 10l1 5h-5z', getto: 'M2 17h20|M4 17v-5h4v5|M9 14l3-7h7l2 7z|o6 19 1.800|o17 19 1.800', elettrico: 'M13 2 5 13h6l-1 9 9-12h-6z', pozzetto: 'M3 8h6|M15 8h6|M9 8v13h6V8|M12 3v9|M9.500 5.500 12 3l2.500 2.500', smerigliatrice: 'o8 14 5.500|o8 14 1.500|M12 10l7-5 2 3-7 5|M2 21h9', guaina: 'M4 20h9|M4 20a3 3 0 1 1 3-3v3|M20 4l-6 6|M13 9c-3 1-3 4-1 5 2.500 1 4-1.500 3-3z',
    tracce: 'M3 4h18v16H3z|M3 9.300h7|M14 9.300h7|M3 14.600h7|M14 14.600h7|M10 4v16|M14 4v16', massetto: 'M9 3h6|M12 3v3|M9.500 6h5v7h-5z|M12 13v6|M4 21l4-2 4 2 4-2 4 2', muro: 'M3 11h8v4H3z|M13 11h8v4h-8z|M3 17h4v4H3z|M9 17h8v4H9z|M19 17h2v4h-2z|M8 4h8v4H8z', pavimenti: 'M3 3h8v8H3z|M13 3h8v8h-8z|M3 13h8v8H3z|M14 14l7 7', controsoffitto: 'M2 4h20v4H2z|M6 8v3|M18 8v3|M12 21v-7|M8 14h8|M9 21h6', amianto: 'M2 9c2-3 4-3 6 0s4 3 6 0 4-3 6 0|M2 14c2-3 4-3 6 0s4 3 6 0 4-3 6 0|M12 17v2|M12 21.500v.1', resina: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z|M9 15a3 3 0 0 0 3 3', caldo: 'o12 12 4|M12 2v3|M12 19v3|M2 12h3|M19 12h3|M5 5l2 2|M17 17l2 2|M5 19l2-2|M17 7l2-2'
  };
  C.icona = (k) => p(ICONE[k] || ICONE.solaio);
  const CLASSICI = { copertura: ['Copertura', 'Tetto di una palazzina con ponteggio. Si osserva chi si aggancia prima di salire.'], solaio: ['Carpenteria', 'Solaio in cemento armato al secondo piano. Si osserva chi si aggancia prima del bordo.'], trincea: ['Trincea', 'Posa di una fognatura a 2,5 metri. Si osserva chi scende con la scala.'], strada: ['Strada', 'Asfaltatura con traffico alternato. Si osserva chi cammina sulla banchina.'], ple: ['Piattaforma (PLE)', 'Autocarrata su una facciata: la usi tu in sei passi. Si osserva chi si aggancia nel cestello.'] };
  const LIV = { Base: '4 pericoli evidenti, 6 passaggi da osservare.', Intermedio: '5 pericoli, anche meno evidenti, e 8 passaggi.', Avanzato: '6 pericoli, rumore di cantiere, chiamate alla radio e una trappola.' };
  const MODO = { subito: 'A ogni pericolo trovato: riga giusta della scheda e spiegazione.', primadopo: 'Come sopra, poi il pericolo si sistema davanti agli occhi.', conferma: 'Nessuna risposta durante il giro: serve per la verifica.' };
  const MODULI = ['', 'Il posto di lavoro, il giro della macchina con i difetti da trovare, l\'accensione.', 'Piastre, piedi e bolla, prova a vuoto, DPI, peso e cordino.', 'Le leve fino a due punti in quota, il vento, il rientro e la chiusura.', 'Malore in quota, macchina bloccata, allarme di inclinazione.'];
  const lavoro = () => (CVR.Cantiere.k === 'scuola' ? 'ple' : CVR.Cantiere.k), haScuola = () => !!CVR.Cantiere.fase || lavoro() === 'ple';
  let gruppo = '';
  /* passo 1 */
  function lavori() {
    if ($('lavori').childElementCount) return;
    const F = Object.values(CVR.FASI || {}), l = [['cantieri', 'Cantieri', Object.entries(CLASSICI).map(([k, v]) => [k, v[0]])], ['infortuni', 'Infortuni', F.filter((d) => d.gruppo === 'infortuni').map((d) => [d.k, d.nome])], ['salute', 'Salute', F.filter((d) => d.gruppo === 'salute').map((d) => [d.k, d.nome])]].filter((x) => x[2].length);
    $('gruppi').innerHTML = l.map(([g, n, v]) => `<button type="button" role="tab" data-g="${g}" id="tab-${g}" aria-controls="lav-${g}">${n} <small>${v.length}</small></button>`).join('');
    $('lavori').innerHTML = l.map(([g, , v]) => `<div class="lavori" role="radiogroup" id="lav-${g}" aria-labelledby="tab-${g}">` + v.map(([k, n]) => `<label><input type="radio" name="c-cantiere" value="${k}"><span>${C.icona(k)}${n}</span></label>`).join('') + '</div>').join('');
    $('gruppi').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) apri(b.dataset.g); });
    $('gruppi').addEventListener('keydown', (e) => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; const b = Array.from($('gruppi').children), i = b.findIndex((x) => x.dataset.g === gruppo), n = b[(i + (e.key === 'ArrowRight' ? 1 : b.length - 1)) % b.length]; apri(n.dataset.g); n.focus(); });
    apri(CVR.Cantiere.fase ? CVR.Cantiere.gruppo : 'cantieri');
  }
  function apri(g) { gruppo = g; Array.from($('gruppi').children).forEach((b) => { const si = b.dataset.g === g; b.setAttribute('aria-selected', si); b.tabIndex = si ? 0 : -1; }); document.querySelectorAll('.lavori').forEach((d) => { d.hidden = d.id !== 'lav-' + g; }); }
  /* cambiando lavoro la pagina si ricarica: si resta dove si era */
  C.ricarica = () => { try { sessionStorage.setItem('cvr_scorri', $('cruscotto').scrollTop); } catch (e) { /* si riparte dall'alto */ } location.reload(); };
  C.riprendi = () => { try { const y = Number(sessionStorage.getItem('cvr_scorri')); sessionStorage.removeItem('cvr_scorri'); if (y) $('cruscotto').scrollTop = y; } catch (e) { /* dall'alto */ } };
  /* passo 2: scuola, facile o completa → cantiere, schema, facile */
  C.come = () => (CVR.Cantiere.scuola ? 'scuola' : imp.facile ? 'facile' : 'completa');
  C.scegliCome = function (v) {
    const prima = CVR.Cantiere.scuola; $('c-facile').checked = v === 'facile'; document.querySelector(`input[name="c-schema"][value="${v === 'scuola' ? 'scuola' : 'comportamenti'}"]`).checked = true;
    if (lavoro() === 'ple') imp.cantiere = v === 'scuola' ? 'scuola' : 'ple'; return !!prima !== (v === 'scuola');   // true: la scena cambia, serve ricaricare
  };
  C.scegliLavoro = function (k) { imp.cantiere = k === 'ple' && C.come() === 'scuola' ? 'scuola' : k; if (!(CVR.FASI || {})[k] && k !== 'ple') { document.querySelector('input[name="c-schema"][value="comportamenti"]').checked = true; } };
  C.scrivi = function () {
    lavori(); const k = lavoro(), d = (CVR.FASI || {})[k], come = C.come(), q = $('cruscotto').classList, set = (n, v) => { const e = document.querySelector(`input[name="${n}"][value="${v}"]`); if (e) e.checked = true; };
    set('c-cantiere', k); set('c-come', come); $('come-scuola').hidden = !haScuola();
    ['scuola', 'facile', 'completa'].forEach((x) => q.toggle('come-' + x, x === come)); q.toggle('come-modulo', come === 'scuola' && !d);
    const min = uno('c-minuti').value; $('fac-5').hidden = min !== '5'; $('fac-8').hidden = min !== '8';
    const liv = uno('c-liv').value, m = Number(uno('c-modulo').value); $('aiuto-liv').textContent = LIV[liv]; $('aiuto-modo').textContent = MODO[uno('c-modo').value]; $('aiuto-modulo').textContent = MODULI[m];
    $('v-icona').innerHTML = C.icona(k); $('c-titolo-cantiere').textContent = d ? d.nome : CLASSICI[k][0]; $('v-breve').textContent = d ? d.breve.charAt(0).toUpperCase() + d.breve.slice(1) + '.' : CLASSICI[k][1];
    const lingua = CVR.LINGUE.find((x) => x.c === (imp.lingua || 'it')) || CVR.LINGUE[0], url = (imp.scriptUrl || '').trim(), dal = CVR.Dati.d && /^foglio google/i.test(CVR.Dati.fonte), righe = [
      ['Come', { scuola: d ? 'Scuola' : 'Scuola, modulo ' + m, facile: 'Partita facile', completa: 'Completa, ' + liv.toLowerCase() }[come]], ['Durata', { scuola: '7-9 minuti', facile: min + ' minuti', completa: '10-15 minuti' }[come]], ['Squadra', $('c-squadra').value || 'Squadra 1'], ['Lingua', lingua.n + (d && lingua.c !== 'it' && !CVR.fasiTradotte ? ', in parte' : lingua.voce ? '' : ', solo testo')],
      ['Risultati', !url ? 'su questo dispositivo' : !CVR.Dati.d ? 'controllo…' : dal ? 'nel Foglio Google' : 'Foglio non raggiunto', !url || !CVR.Dati.d ? '' : dal ? 'si' : 'no']];
    $('v-dati').innerHTML = righe.map(([a, , c]) => `<dt>${a}</dt><dd class="${c || ''}"></dd>`).join(''); $('v-dati').querySelectorAll('dd').forEach((e, i) => { e.textContent = righe[i][1]; });
    $('v-nuova').classList.toggle('nascosto', !(CVR.Gioco && CVR.Gioco.fase && CVR.Gioco.fase !== 'epilogo'));
  };
  /* finché la scena si prepara la console si usa già: aspettano solo i pulsanti per partire */
  C.pronto = function (x) { ['b-vr', 'b-pc'].forEach((id) => { $(id).disabled = x !== true || (id === 'b-vr' && !C.vr); }); $('v-stato').textContent = x === true ? '' : typeof x === 'number' ? `Preparo il cantiere… ${Math.round(x * 100)}%` : 'Preparo il cantiere…'; };
  C.visore = function (ok) { C.vr = ok; $('b-vr').classList.toggle('nascosto', !ok); $('b-quest').classList.toggle('nascosto', ok); $('c-nota-quest').classList.toggle('nascosto', ok); if (CVR.pronto) $('b-vr').disabled = !ok; };
})();
