/* Cantiere VR · Ogni gesto conta
   Pagina per il telefono, senza nomi:
   - in aula (osserva.html?m=aula&s=SESSIONE&q=SQUADRA, dal QR del docente): tacche della partita che si vede in TV;
   - in cantiere (osserva.html?m=cantiere&s=SESSIONE): osservazione vera con una riga della scheda, dopo il corso.
   Senza rete le tacche restano sul telefono e partono appena la rete torna. */
(function () {
  'use strict';
  const CONF = window.CVR_CONFIG || {};
  const URL_FOGLIO = (CONF.foglioDaLink ? CONF.foglioDaLink() : CONF.urlFoglio || '').trim();
  const VERSIONE = 'Telefono · ' + (CONF.versione || '0.2');
  const $ = (id) => document.getElementById(id);
  const par = new URLSearchParams(location.search);
  const K = (new URLSearchParams(location.search).get('k') || 'copertura').trim(), SITO = (window.CVR_CONFIG.cantieri || {})[K] || window.CVR_CONFIG.cantieri.copertura;
  const modo = par.get('m') === 'cantiere' ? 'cantiere' : 'aula';
  const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]));
  const leggi = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
  const scrivi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* memoria piena o negata */ } };
  const perc = (s, r) => (s + r > 0 ? Math.round((s / (s + r)) * 100) : null);
  const oggi = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  const ora = () => new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });

  /* codice anonimo del telefono: serve solo a non contare due volte lo stesso invio */
  function codiceOsservatore() {
    let c = leggi('cvr_osservatore', '');
    if (!/^[A-Z0-9]{4}$/.test(c)) {
      const alf = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      c = Array.from({ length: 4 }, () => alf[Math.floor(Math.random() * alf.length)]).join('');
      scrivi('cvr_osservatore', c);
    }
    return c;
  }

  /* invio al Foglio, con coda sul telefono se la rete manca */
  async function posta(r) {
    if (!URL_FOGLIO) return false;
    try {
      await fetch(URL_FOGLIO, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(r) });
      return true;
    } catch (e) { return false; }
  }
  async function invia(r) {
    r._quando = new Date().toISOString();
    if (await posta(r)) return true;
    const coda = leggi('cvr_coda_tel', []); coda.push(r); scrivi('cvr_coda_tel', coda.slice(-50));
    return false;
  }
  async function svuotaCoda() {
    const coda = leggi('cvr_coda_tel', []);
    if (!coda.length) return 0;
    const resto = [];
    for (const r of coda) { if (!(await posta(r))) resto.push(r); }
    scrivi('cvr_coda_tel', resto);
    return coda.length - resto.length;
  }
  window.addEventListener('online', () => svuotaCoda().then((n) => { if (n) stato(`Inviate ${n} osservazioni rimaste sul telefono.`, true); }));

  let righe = {};
  async function caricaRighe() {
    try { const r = await fetch('data/dati.json', { cache: 'no-cache' }); righe = (await r.json()).righe || {}; } catch (e) { righe = {}; }
    try { righe = Object.assign((await (await fetch('data/fasi-righe.json', { cache: 'no-cache' })).json()), righe); } catch (e) { /* solo le righe comuni */ }
    try { righe = Object.assign((await (await fetch('data/cantieri.json', { cache: 'no-cache' })).json()).righe, righe); } catch (e) { /* solo le righe comuni */ }
  }
  const testoRiga = (id, riserva) => (righe[id] && righe[id].testo) || riserva || id;
  function stato(t, ok) { const el = $('t-stato'); if (el) { el.textContent = t; el.className = 'tel-stato' + (ok ? ' ok' : ''); } }

  /* pulsantiera di tacche: S, R, NA con annulla */
  function pulsantiera(conteggi, cambia) {
    const storia = conteggi.storia || (conteggi.storia = []);
    const disegna = () => {
      ['S', 'R', 'NA'].forEach((k) => { $('n-' + k).textContent = conteggi[k]; });
      const p = perc(conteggi.S, conteggi.R);
      $('t-perc').textContent = p === null ? '–' : p + '%';
      $('b-annulla').disabled = !storia.length;
    };
    ['S', 'R', 'NA'].forEach((k) => $('b-' + k).addEventListener('click', () => {
      conteggi[k]++; storia.push(k);
      if (navigator.vibrate) navigator.vibrate(25);
      disegna(); cambia();
    }));
    $('b-annulla').addEventListener('click', () => {
      const k = storia.pop(); if (!k) return;
      conteggi[k] = Math.max(0, conteggi[k] - 1); disegna(); cambia();
    });
    disegna();
    return disegna;
  }
  const htmlTacche = () => `
    <div class="tel-tacche">
      <button id="b-S" class="t-S" type="button">Sicura<b id="n-S">0</b></button>
      <button id="b-R" class="t-R" type="button">A rischio<b id="n-R">0</b></button>
      <button id="b-NA" class="t-NA" type="button">N/A<b id="n-NA">0</b></button>
    </div>
    <div class="tel-riepilogo"><span>Passaggi sicuri</span><b id="t-perc">–</b></div>
    <button id="b-annulla" class="tel-azione sec" type="button">Annulla l'ultima tacca</button>`;

  /* ---------- in aula ---------- */
  function aula() {
    let s = (par.get('s') || '').trim(), q = (par.get('q') || '').trim();
    $('t-titolo').textContent = 'Osservatore in aula';
    if (!s || !q) {
      $('t-corpo').innerHTML = `<section class="tel-scheda"><p class="tel-nota">Di solito si arriva qui dal QR del docente. Se non l'hai inquadrato, scrivi sessione e squadra come sono sullo schermo.</p>
        <label>Codice sessione<input id="i-s" value="${esc(s || oggi())}" autocomplete="off"></label>
        <label>Squadra che gioca<input id="i-q" value="${esc(q || 'Squadra 1')}" autocomplete="off"></label>
        <button id="b-via" class="tel-azione" type="button">Comincia</button></section>`;
      $('b-via').addEventListener('click', () => {
        const u = new URL(location.href); u.searchParams.set('m', 'aula');
        u.searchParams.set('s', $('i-s').value.trim() || oggi()); u.searchParams.set('q', $('i-q').value.trim() || 'Squadra 1');
        location.href = u.toString();
      });
      return;
    }
    $('t-sotto').textContent = 'Guarda la partita in TV e segna una tacca per ogni passaggio.';
    const chiave = 'cvr_tel_aula:' + s + '|' + q;
    const st = leggi(chiave, { fase: 'base', base: { S: 0, R: 0, NA: 0, storia: [] }, dopo: { S: 0, R: 0, NA: 0, storia: [] }, inviato: '' });
    $('t-corpo').innerHTML = `
      <section class="tel-scheda"><span class="tel-chip">Sessione ${esc(s)}</span><span class="tel-chip">${esc(q)}</span>
        <div class="tel-riga">«${esc(testoRiga(SITO.riga, SITO.testo))}»<small>Scena ${CONF.numeri.indexOf(K === 'scuola' ? 'ple' : K) + 1}, ${esc(SITO.nome)} · scheda ${SITO.riga.slice(0, 6)}, riga ${SITO.riga.slice(7)}</small></div>
        <p class="tel-nota">Sicura ${SITO.S}, a rischio ${SITO.R}, N/A ${SITO.NA}.${(CONF.ferma || {})[K] !== undefined ? ' Chi viene fermato mentre salta il gesto si segna «a rischio».' : ''}</p></section>
      <section class="tel-scheda">
        <div class="tel-schede"><button id="f-base" type="button">Linea di base</button><button id="f-dopo" type="button">Dopo il feedback</button></div>
        <div id="t-tacche"></div>
        <button id="b-invia" class="tel-azione" type="button">Invia al docente</button>
        <p id="t-stato" class="tel-stato"></p>
      </section>
      <p class="tel-nota">Puoi inviare più volte: il docente vede l'ultimo invio di questo telefono (codice anonimo ${esc(codiceOsservatore())}).</p>`;
    const salva = () => scrivi(chiave, st);
    const mostraFase = () => {
      $('f-base').classList.toggle('att', st.fase === 'base'); $('f-dopo').classList.toggle('att', st.fase === 'dopo');
      $('t-tacche').innerHTML = htmlTacche();
      pulsantiera(st[st.fase], salva);
    };
    $('f-base').addEventListener('click', () => { st.fase = 'base'; salva(); mostraFase(); });
    $('f-dopo').addEventListener('click', () => { st.fase = 'dopo'; salva(); mostraFase(); });
    mostraFase();
    if (st.inviato) stato('Ultimo invio: ' + st.inviato, true);
    $('b-invia').addEventListener('click', async () => {
      $('b-invia').disabled = true; stato('Invio in corso…');
      const ok = await invia({ tipo: 'aula', 'Sessione': s, 'Squadra': q, 'Osservatore': codiceOsservatore(),
        'Base sicure': st.base.S, 'Base a rischio': st.base.R, 'Base N/A': st.base.NA,
        'Dopo sicure': st.dopo.S, 'Dopo a rischio': st.dopo.R, 'Dopo N/A': st.dopo.NA, 'Versione': VERSIONE });
      st.inviato = ora() + (ok ? '' : ' (sul telefono, in attesa di rete)'); salva();
      stato(ok ? `Inviato alle ${ora()}.` : 'Rete assente: le tacche restano sul telefono e partono appena torna la rete.', ok);
      $('b-invia').disabled = false;
    });
  }

  /* ---------- in cantiere, dopo il corso ---------- */
  function cantiere() {
    $('t-titolo').textContent = 'Osservazione in cantiere';
    $('t-sotto').textContent = 'Entro due settimane dal corso, nel tuo cantiere.';
    const ids = Object.keys(righe).filter((id) => /-(4|5)\.\d+$/.test(id));
    if (!ids.includes(SITO.riga)) ids.unshift(SITO.riga);
    const st = leggi('cvr_tel_cantiere', { sessione: (par.get('s') || '').trim(), riga: SITO.riga, conteggi: { S: 0, R: 0, NA: 0, storia: [] } });
    if (par.get('s')) st.sessione = par.get('s').trim();
    if (!ids.includes(st.riga)) st.riga = SITO.riga;
    const opzioni = ids.map((id) => `<option value="${esc(id)}"${id === st.riga ? ' selected' : ''}>${esc(id)} · ${esc(testoRiga(id).slice(0, 70))}${testoRiga(id).length > 70 ? '…' : ''}</option>`).join('');
    $('t-corpo').innerHTML = `
      <section class="tel-scheda">
        <label>Codice della sessione del corso<input id="i-s" value="${esc(st.sessione)}" placeholder="es. ${esc(oggi())}" autocomplete="off"></label>
        <label>Riga della scheda da osservare<select id="i-riga">${opzioni}</select></label>
        <div class="tel-riga" id="t-riga"></div>
        <details class="tel-vita"><summary>Se qualcuno rischia la vita, prima fermalo: a voce, senza entrare nel pericolo.</summary><ol><li>Digli il gesto giusto. Quando lo fa, diglielo subito.</li><li>Segna «a rischio»: conta quello che ha fatto da solo.</li><li>Se insiste, il preposto ferma il suo lavoro e avvisa i superiori. Chi non è preposto lo chiama.</li></ol></details>
      </section>
      <section class="tel-scheda">${htmlTacche()}
        <button id="b-invia" class="tel-azione" type="button">Invia l'osservazione</button>
        <button id="b-nuova" class="tel-azione sec" type="button">Nuova osservazione</button>
        <p id="t-stato" class="tel-stato"></p>
      </section>
      <section class="tel-scheda"><p class="tel-nota"><b>Come si osserva.</b> Spesso e per poco, dieci o quindici minuti alla volta. Una tacca per ogni passaggio, nel momento del gesto. Nessun nome: conti i passaggi, non le persone. Porta il risultato al richiamo del mese.</p></section>`;
    const salva = () => { st.sessione = $('i-s').value.trim(); scrivi('cvr_tel_cantiere', st); };
    const riga = () => { $('t-riga').innerHTML = `«${esc(testoRiga(st.riga))}»<small>${esc(st.riga)}</small>`; };
    riga();
    $('i-riga').addEventListener('change', () => { st.riga = $('i-riga').value; riga(); salva(); });
    $('i-s').addEventListener('change', salva);
    const ridisegna = pulsantiera(st.conteggi, salva);
    $('b-invia').addEventListener('click', async () => {
      const c = st.conteggi;
      if (c.S + c.R + c.NA === 0) { stato('Segna almeno una tacca.'); return; }
      $('b-invia').disabled = true; stato('Invio in corso…'); salva();
      const ok = await invia({ tipo: 'cantiere', 'Sessione': st.sessione, 'Osservatore': codiceOsservatore(), 'Riga': st.riga, 'Testo della riga': testoRiga(st.riga),
        'Sicure': c.S, 'A rischio': c.R, 'N/A': c.NA, '% sicuri': perc(c.S, c.R) === null ? '' : perc(c.S, c.R), 'Versione': VERSIONE });
      stato(ok ? `Inviata alle ${ora()}: ${perc(c.S, c.R) === null ? '–' : perc(c.S, c.R) + '%'} di passaggi sicuri.` : 'Rete assente: l\'osservazione resta sul telefono e parte appena torna la rete.', ok);
      $('b-invia').disabled = false;
    });
    $('b-nuova').addEventListener('click', () => {
      st.conteggi.S = st.conteggi.R = st.conteggi.NA = 0; st.conteggi.storia = []; salva(); ridisegna(); stato('');
    });
  }

  async function avvio() {
    $('t-versione').textContent = VERSIONE;
    await caricaRighe();
    if (modo === 'cantiere') cantiere(); else aula();
    const n = await svuotaCoda();
    if (n) stato(`Inviate ${n} osservazioni rimaste sul telefono.`, true);
  }
  avvio();
})();
