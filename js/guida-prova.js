/* Cantiere VR · La console di prova della guida. Gira in un riquadro a parte: il disegno e la logica sono quelli della console vera
   (index.html, console.css, console.js, percorsi.js); qui c'è solo ciò che nel gioco fanno la scena e il Foglio.
   Niente di quello che si tocca resta sul dispositivo, niente parte per il Foglio. */
(function () {
  'use strict';
  const CVR = window.CVR, imp = CVR.impostazioni, $ = (id) => document.getElementById(id), uno = (n) => (document.querySelector(`input[name="${n}"]:checked`) || {}).value;
  const PROVA = (window.PROVA = {}), FERMI = ['b-quest', 'b-vr', 'b-pc', 'b-qr', 'b-debrief', 'b-regia', 'b-richiamo', 'b-prova', 'b-invia', 'b-csv', 'b-cambia-scuola'];
  CVR.salvaImpostazioni = () => {}; CVR.scriviLocale = () => true; CVR.leggiLocale = (k, d) => d;
  Object.assign(CVR, { Accesso: {}, Gioco: {}, Dati: { d: { collegamenti: [] }, fonte: 'Foglio Google' }, Rischio: { GRADI: ['completa', 'leggera', 'spenta'], grado: () => imp.vuoto } });
  const DI_SERIE = { sessione: CVR.oggi(), squadra: 'Squadra 1', livello: 'Base', modalita: 'subito', mano: 'destra', posizione: 'piedi', scriptUrl: 'prova', definizione: 'media', vuoto: 'completa', percorso: null, lingua: 'it', nAnomalie: 0, cantiere: 'tracce', schema: 'scuola', vista: 'scena', facile: 0, minutiFacile: 8, modulo: 1, traguardo: 85 };
  const set = (n, v) => { const e = document.querySelector(`input[name="${n}"][value="${v}"]`); if (e) e.checked = true; };
  function cantiere() { const k = imp.cantiere; CVR.Cantiere = { k, scuola: k === 'scuola' || (imp.schema === 'scuola' && !!(CVR.INDICE || {})[k]), fase: (CVR.INDICE || {})[k] || null }; }
  function scrivi() {
    cantiere(); CVR.Percorso._i = null; const ple = CVR.Cantiere.k === 'ple';
    $('c-sessione').value = imp.sessione; $('c-squadra').value = imp.squadra; $('c-nanom').value = String(imp.nAnomalie); $('c-lingua').value = imp.lingua; $('c-traguardo').value = imp.traguardo; $('c-url').value = ''; $('c-facile').checked = !!imp.facile;
    set('c-modo', imp.modalita); set('c-mano', imp.mano); set('c-pos', imp.posizione); set('c-def', imp.definizione); set('c-liv', imp.livello); set('c-modulo', imp.modulo); set('c-minuti', imp.minutiFacile);
    $('fac-5').textContent = ple ? 'i sei passi con la piattaforma' : '3 pericoli da trovare e una frase da scegliere per il collega'; $('fac-8').textContent = ple ? 'i sei passi, poi 4 passaggi da osservare e una frase da scegliere' : 'come i 5 minuti, più 4 passaggi della squadra da osservare';
    document.querySelectorAll('#board-gruppi input[data-opz]').forEach((c) => { c.checked = imp.opzioni[c.dataset.opz]; });
    const n = CVR.OPZIONI.filter((o) => imp.opzioni[o.k] !== o.v).length; $('c-board-stato').textContent = !n ? 'come consigliato' : n === 1 ? 'una scelta diversa da quelle consigliate' : n + ' scelte diverse da quelle consigliate';
    CVR.Console.scrivi(); CVR.Console.visore(false); CVR.Console.pronto(true);
  }
  CVR.leggiCruscotto = function () {
    Object.assign(imp, { sessione: $('c-sessione').value.trim() || CVR.oggi(), squadra: $('c-squadra').value.trim(), modalita: uno('c-modo'), mano: uno('c-mano'), posizione: uno('c-pos'), livello: uno('c-liv'), nAnomalie: Number($('c-nanom').value) || 0, minutiFacile: Number(uno('c-minuti')) === 5 ? 5 : 8, modulo: Number(uno('c-modulo')) || 1, vuoto: uno('c-vuoto'), lingua: $('c-lingua').value, definizione: uno('c-def') });
    imp.facile = $('c-facile').checked ? imp.minutiFacile : 0; document.querySelectorAll('#board-gruppi input[data-opz]').forEach((c) => { imp.opzioni[c.dataset.opz] = c.checked; });
  };
  function tavola() {
    $('c-lingua').innerHTML = CVR.LINGUE.map((x) => `<option value="${x.c}">${x.n}${x.voce ? '' : ' (solo testo)'}</option>`).join('');
    const g = [...new Set(CVR.OPZIONI.filter((o) => !o.nascosta).map((o) => o.g))]; $('board-gruppi').innerHTML = g.map((n) => `<div class="board-gruppo${n === 'Voce e lingua' ? '' : ' con-facile-no'}"><h3>${n}</h3>${CVR.OPZIONI.filter((o) => o.g === n).map((o) => `<label class="scelta"><input type="checkbox" data-opz="${o.k}"> <b>${o.t}</b>${o.d || !o.v ? `<small>${o.d || ''}${o.v ? '' : (o.d ? ' · ' : '') + 'spenta di serie'}</small>` : ''}</label>`).join('')}</div>`).join('');
  }
  /* che cosa è impostato adesso: la guida lo confronta con il compito */
  PROVA.stato = () => { const p = CVR.Percorso.ora(); return { schema: CVR.Cantiere.scuola ? 'scuola' : 'comportamenti', lavoro: CVR.Cantiere.k === 'scuola' ? 'ple' : CVR.Cantiere.k, vista: imp.vista, percorso: p ? p.p.id : '', come: CVR.Console.come(), minuti: imp.minutiFacile, livello: imp.livello, modo: imp.modalita, vuoto: imp.vuoto, squadra: $('c-squadra').value.trim(), lingua: imp.lingua, modulo: imp.modulo, posizione: imp.posizione }; };
  PROVA.riparti = function (o) { Object.assign(imp, DI_SERIE, { opzioni: Object.fromEntries(CVR.OPZIONI.map((x) => [x.k, x.v])), ultime: {} }, o || {}); document.querySelectorAll('details[open]').forEach((d) => { d.open = false; }); $('c-cerca').value = ''; $('c-cerca').dispatchEvent(new Event('input')); scrivi(); $('cruscotto').scrollTop = 0; };
  PROVA.indica = function (sel, scorri) { document.querySelectorAll('.prova-qui').forEach((e) => e.classList.remove('prova-qui')); const e = sel && document.querySelector(sel); if (!e) return; e.classList.add('prova-qui'); if (scorri === false || /fixed|sticky/.test(getComputedStyle(e).position)) return;
    /* si scorre solo la console: scrollIntoView sposterebbe anche la guida che sta sotto */
    const c = $('cruscotto'), q = e.getBoundingClientRect(), v = document.querySelector('.via'), barra = getComputedStyle(v).position === 'fixed' ? v.offsetHeight : 0, alto = c.clientHeight - barra;
    c.scrollTo({ top: Math.max(0, c.scrollTop + q.top - Math.max(24, (alto - q.height) / 2)), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  PROVA.avvia = function (dati, avvisa) {
    CVR.INDICE = dati; cantiere(); Object.assign(imp, DI_SERIE); tavola(); CVR.Console.ricarica = scrivi;
    const c = $('cruscotto'), dopo = () => setTimeout(() => avvisa('cambio'), 0);
    c.addEventListener('click', (e) => { const b = e.target.closest('button, a[href]'); if (!b) return; if (b.tagName === 'A' || FERMI.includes(b.id)) { e.preventDefault(); e.stopPropagation(); avvisa('azione', b.id || 'link'); } }, true);
    c.addEventListener('change', (e) => {
      const n = e.target.name; if (['c-cantiere', 'c-percorso', 'c-tappa', 'c-vista', 'c-schema'].includes(n)) return dopo();
      if (!n && e.target.tagName !== 'SELECT' && !e.target.dataset.opz) return;   // la ricerca e i campi di testo si leggono mentre si scrive
      if (n === 'c-come') CVR.Console.scegliCome(e.target.value); CVR.leggiCruscotto(); scrivi(); dopo();
    });
    c.addEventListener('input', (e) => { if (e.target.id === 'c-squadra' || e.target.id === 'c-sessione') { imp[e.target.id.slice(2)] = e.target.value.trim(); CVR.Console.scrivi(); dopo(); } });
    $('b-consigliato').addEventListener('click', () => { CVR.OPZIONI.forEach((o) => { imp.opzioni[o.k] = o.v; }); imp.nAnomalie = 0; scrivi(); dopo(); });
    $('c-versione').textContent = 'console di prova'; $('foglio').hidden = true; PROVA.riparti();
  };
})();
