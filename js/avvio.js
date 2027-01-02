/* Cantiere VR · Ogni gesto conta
   Avvio: ciclo della scena, cruscotto docente, ingresso nel visore o prova sul computer. */
(function () {
  'use strict';
  const CVR = window.CVR;

  const $ = (id) => document.getElementById(id);
  const imp = CVR.impostazioni;
  const CONF = window.CVR_CONFIG || {};

  function leggiCruscotto() {
    imp.sessione = $('c-sessione').value.trim() || CVR.oggi();
    imp.squadra = $('c-squadra').value.trim() || 'Squadra 1';
    imp.modalita = document.querySelector('input[name="c-modo"]:checked').value;
    imp.mano = document.querySelector('input[name="c-mano"]:checked').value;
    imp.posizione = document.querySelector('input[name="c-pos"]:checked').value;
    imp.livello = document.querySelector('input[name="c-liv"]:checked').value;
    imp.nAnomalie = Number($('c-nanom').value) || 0;
    imp.scriptUrl = $('c-url').value.trim();
    imp.minutiFacile = Number(document.querySelector('input[name="c-minuti"]:checked').value) === 5 ? 5 : 8; imp.facile = $('c-facile').checked ? imp.minutiFacile : 0;
    imp.modulo = Number((document.querySelector('input[name="c-modulo"]:checked') || {}).value) || 1;
    imp.vuoto = document.querySelector('input[name="c-vuoto"]:checked').value;
    const nu = document.querySelector('input[name="c-nuovi"]:checked'); leggiBoard(); if (nu) imp.opzioni.nuovi = nu.value === 'si';
    CVR.salvaImpostazioni();
  }
  CVR.leggiCruscotto = leggiCruscotto;
  /* ---------- Partita facile ---------- */
  function scriviFacile() {
    const m = CVR.facile() || (Number(imp.minutiFacile) === 5 ? 5 : 8), ple = CVR.Cantiere.k === 'ple';
    $('c-facile').checked = !!CVR.facile(); document.querySelector(`input[name="c-minuti"][value="${m}"]`).checked = true;
    $('fac-5').textContent = ple ? 'i sei passi con la piattaforma' : '3 pericoli da trovare e una frase da scegliere per il collega';
    $('fac-8').textContent = ple ? 'i sei passi, poi 4 passaggi da osservare e una frase da scegliere' : 'come i 5 minuti, più 4 passaggi della squadra da osservare';
    CVR.Console.scrivi();
  }
  function cambiaFacile() { leggiCruscotto(); scriviFacile(); if (CVR.Gioco.fase) $('c-nuova').checked = true; }
  /* ---------- board delle opzioni ---------- */
  function costruisciBoard() {
    const box = $('board-gruppi'); box.innerHTML = '';
    const gruppi = [];
    CVR.OPZIONI.forEach((o) => { if (!o.nascosta && !gruppi.includes(o.g)) gruppi.push(o.g); });
    gruppi.forEach((g) => {
      const div = document.createElement('div'); div.className = 'board-gruppo' + (g === 'Voce e lingua' ? '' : ' con-facile-no');
      const h = document.createElement('h3'); h.textContent = g; div.appendChild(h);
      if (g === 'Voce e lingua') {
        const sel = $('c-lingua');
        CVR.LINGUE.forEach((x) => { const op = document.createElement('option'); op.value = x.c; op.textContent = x.n + (x.voce ? '' : ' (solo testo)'); sel.appendChild(op); });
        sel.addEventListener('change', () => { leggiCruscotto(); caricaLingua(); CVR.Console.scrivi(); });
      }
      CVR.OPZIONI.filter((o) => o.g === g).forEach((o) => {
        const l = document.createElement('label'); l.className = 'scelta';
        const c = document.createElement('input'); c.type = 'checkbox'; c.dataset.opz = o.k;
        c.addEventListener('change', () => { leggiCruscotto(); statoBoard(); });
        const b = document.createElement('b'); b.textContent = o.t;
        l.append(c, ' ', b);
        if (o.d || !o.v) { const sm = document.createElement('small'); sm.textContent = (o.d || '') + (o.v ? '' : (o.d ? ' · ' : '') + 'spenta di serie'); l.appendChild(sm); }
        div.appendChild(l);
      });
      box.appendChild(div);
    });
    $('b-consigliato').addEventListener('click', () => {
      const rifai = imp.opzioni.nuovi === false; CVR.OPZIONI.forEach((o) => { imp.opzioni[o.k] = o.v; });
      imp.nAnomalie = 0; CVR.salvaImpostazioni(); scriviCruscotto(); if (rifai) CVR.Console.ricarica();
    });
  }
  function leggiBoard() {
    document.querySelectorAll('#board-gruppi input[data-opz]').forEach((c) => { imp.opzioni[c.dataset.opz] = c.checked; });
    const sel = $('c-lingua'); if (sel) imp.lingua = sel.value;
  }
  function scriviBoard() {
    document.querySelectorAll('#board-gruppi input[data-opz]').forEach((c) => { c.checked = imp.opzioni[c.dataset.opz] !== false; });
    const sel = $('c-lingua'); if (sel) sel.value = imp.lingua || 'it';
    statoBoard();
  }
  function statoBoard() {
    const accesa = (o) => imp.opzioni[o.k] !== false;
    const diverse = CVR.OPZIONI.filter((o) => accesa(o) !== o.v).length;
    document.querySelectorAll('#board-gruppi .scelta').forEach((l) => { const c = l.querySelector('input'); l.classList.toggle('spenta', !c.checked); });
    const lingua = CVR.LINGUE.find((x) => x.c === imp.lingua) || CVR.LINGUE[0];
    let nota = diverse ? (diverse === 1 ? 'una scelta diversa da quelle consigliate' : `${diverse} scelte diverse da quelle consigliate`) : 'come consigliato';
    if (CVR.opz('voce') && !lingua.voce) nota += ` · in ${lingua.n} la voce non c'è: solo testo`;
    if (imp.lingua !== 'it' && CVR.Lingua.codice === imp.lingua && !Object.keys(CVR.Lingua.d).length) nota += ' · traduzione non trovata: resta l\'italiano';
    $('c-board-stato').textContent = nota;
  }
  let linguaPronta = Promise.resolve();
  function caricaLingua() { linguaPronta = caricaLingua2(); return linguaPronta; }
  async function caricaLingua2() {
    await CVR.Lingua.carica(imp.lingua);
    if (!CVR.Voce.elenco) await CVR.Voce.carica();
    statoBoard();
    salvaVoci();
  }
  /* le voci della lingua scelta si scaricano una volta sola: così funzionano anche senza rete */
  async function salvaVoci() {
    const l = imp.lingua || 'it', voce = (CVR.Voce.elenco || {})[l];
    if (CVR.opz('voce') && navigator.serviceWorker && navigator.serviceWorker.controller) { const pc = imp.percorso ? CVR.Percorso.lista(imp.percorso.id) : []; for (const k of new Set([CVR.Cantiere.k, 'comuni'].concat(pc))) if (CVR.Voce.fasi && CVR.Voce.fasi[l] && CVR.Voce.fasi[l][k]) { try { await fetch(`voci/${l}/${k}.mp3`); } catch (e) { break; } } }
    if (CVR.Accesso) CVR.Accesso.salva();
    const chiave = 'cvr_voci_' + l + '_' + CVR.VERSIONE;
    if (!CVR.opz('voce') || !voce || !('serviceWorker' in navigator) || !navigator.serviceWorker.controller || CVR.leggiLocale(chiave, false)) return;
    try { const r = await fetch('voci/' + l + '.mp3'); if (r.ok) CVR.scriviLocale(chiave, true); } catch (e) { /* senza rete: riprova la prossima volta */ }
  }
  function scriviCruscotto() {
    CVR.Console.scrivi();
    $('c-sessione').value = imp.sessione || CVR.oggi();
    $('c-squadra').value = imp.squadra || 'Squadra 1';
    const set = (name, v) => { const el = document.querySelector(`input[name="${name}"][value="${v}"]`); if (el) el.checked = true; };
    set('c-modo', imp.modalita || 'subito'); set('c-mano', imp.mano || 'destra'); set('c-pos', imp.posizione || 'piedi');
    set('c-def', CVR.definizione()); set('c-nuovi', imp.opzioni.nuovi === false ? 'no' : 'si'); notaFluidita();
    const pc = CONF.cantieri[CVR.Cantiere.k]; $('rg-chi').textContent = pc.chi; $('rg-si').textContent = pc.si; $('rg-no').textContent = pc.no;
    set('c-liv', imp.livello || 'Base'); set('c-modulo', String([1, 2, 3, 4].includes(Number(imp.modulo)) ? imp.modulo : 1));
    $('c-nanom').value = String(imp.nAnomalie || 0);
    scriviBoard(); scriviFacile();
    $('c-url').value = imp.scriptUrl || '';
    aggiornaStato();
  }
  function aggiornaStato() {
    $('c-dati').textContent = `Dati: ${CVR.Dati.fonte}${CVR.Dati.aggiornato ? ' (' + CVR.Dati.aggiornato + ')' : ''} · ${CVR.Dati.d ? CVR.Dati.d.collegamenti.length : 0} collegamenti`;
    const att = CVR.leggiLocale('cvr_attesa', []), sto = CVR.leggiLocale('cvr_storico', []);
    $('c-attesa').textContent = (att.length ? `${att.length} da inviare · ` : '') + (sto.length === 1 ? 'una partita salvata qui' : `${sto.length} partite salvate qui`);
    if (CVR.Console) CVR.Console.scrivi();
    $('b-invia').disabled = !att.length;
    $('b-csv').disabled = !sto.length;
  }

  /* sessione, squadra e modalità arrivate nell'indirizzo (pulsante «Apri sul Meta Quest» del computer):
     si applicano una volta, poi si tolgono dall'indirizzo, così un ricaricamento non annulla le modifiche fatte qui */
  const PARAMETRI = ['s', 'q', 'modo', 'l', 'n', 'lg', 'o', 'def', 'c', 'f', 'm', 'sc', 'p', 'v'];
  function daIndirizzo() {
    const par = new URLSearchParams(location.search);
    if (!PARAMETRI.some((k) => par.has(k))) return;
    const testo = (k) => String(par.get(k) || '').trim().slice(0, 60);
    if (testo('s')) imp.sessione = testo('s');
    if (testo('q')) imp.squadra = testo('q');
    if (['subito', 'conferma', 'primadopo'].includes(par.get('modo'))) imp.modalita = par.get('modo');
    if (CVR.LIVELLI[testo('l')]) imp.livello = testo('l');
    if (par.has('n')) { const n = Number(par.get('n')); imp.nAnomalie = n >= 3 && n <= 6 ? n : 0; }
    if (CVR.LINGUE.some((x) => x.c === testo('lg'))) imp.lingua = testo('lg');
    if (testo('o')) CVR.applicaCodiceOpzioni(testo('o'));
    if (CVR.GRADI.includes(testo('def'))) imp.definizione = testo('def');
    if (par.has('f')) { const f = Number(par.get('f')); imp.facile = f === 5 || f === 8 ? f : 0; if (imp.facile) imp.minutiFacile = f; }
    if (par.has('sc')) imp.schema = testo('sc') === '1' ? 'scuola' : 'comportamenti';
    if (['1', '2', '3', '4'].includes(testo('m'))) imp.modulo = Number(testo('m'));
    if (CVR.Rischio.GRADI.includes(testo('v'))) imp.vuoto = testo('v');
    if (par.has('c')) { const pc = CVR.PERCORSI.find((x) => x.id === testo('p')); imp.percorso = pc ? { id: pc.id } : null; imp.vista = pc ? pc.g : 'scena'; }
    CVR.salvaImpostazioni();
    PARAMETRI.forEach((k) => par.delete(k));
    try { history.replaceState(null, '', location.pathname + (par.toString() ? '?' + par.toString() : '') + location.hash); } catch (e) { /* indirizzo invariato */ }
  }
  /* Web Launch di Meta: dal computer o dal telefono il gioco si apre nel Meta Quest Browser del visore */
  function indirizzoGioco() {
    const pubblico = location.protocol === 'https:' && !/^(localhost|127\.|\[::1\])/.test(location.hostname);
    const u = new URL(pubblico ? location.origin + location.pathname.replace(/index\.html$/, '') : (CONF.urlGioco || 'https://formedil-perugia.github.io/cantiere-vr/'));
    u.search = ''; u.hash = '';
    u.searchParams.set('s', imp.sessione); u.searchParams.set('q', imp.squadra); u.searchParams.set('modo', imp.modalita);
    u.searchParams.set('l', imp.livello || 'Base'); u.searchParams.set('n', String(imp.nAnomalie || 0));
    u.searchParams.set('lg', imp.lingua || 'it'); u.searchParams.set('o', CVR.codiceOpzioni()); u.searchParams.set('def', CVR.definizione()); u.searchParams.set('c', CVR.Cantiere.k); u.searchParams.set('f', String(CVR.facile()));
    u.searchParams.set('v', CVR.Rischio.grado()); if (imp.percorso) u.searchParams.set('p', imp.percorso.id);
    if (CVR.Cantiere.fase) u.searchParams.set('sc', CVR.Cantiere.scuola ? '1' : '0'); else if (CVR.Cantiere.scuola) u.searchParams.set('m', String(imp.modulo || 1));
    return u.toString();
  }
  function apriSulQuest() {
    leggiCruscotto();
    const u = new URL('https://www.oculus.com/open_url/');
    u.searchParams.set('url', indirizzoGioco());
    window.open(u.toString(), '_blank', 'noopener');
  }

  async function provaFoglio() {
    leggiCruscotto();
    $('c-dati').textContent = 'Collegamento al foglio in corso…';
    await CVR.Dati.carica();
    aggiornaStato();
  }
  async function inviaAttesa() {
    leggiCruscotto();
    const att = CVR.leggiLocale('cvr_attesa', []);
    const resto = [];
    for (const r of att) { if (!(await CVR.inviaRisultato(r))) resto.push(r); }
    CVR.scriviLocale('cvr_attesa', resto);
    aggiornaStato();
  }
  function scaricaCSV() {
    const sto = CVR.leggiLocale('cvr_storico', []);
    if (!sto.length) return;
    const cols = Object.keys(sto[0]).filter((k) => k[0] !== '_');
    const esc = (v) => '"' + String(v === undefined ? '' : v).replace(/"/g, '""') + '"';
    const csv = [['Data e ora'].concat(cols).map(esc).join(';')].concat(sto.map((r) => [r._quando].concat(cols.map((c) => r[c])).map(esc).join(';'))).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `risultati-cantiere-vr-${CVR.oggi()}.csv`; a.click();
  }

  let inizializzato = null;
  function prepara(desktop) {
    leggiCruscotto();
    CVR.Suoni.init();
    if (inizializzato === null) { CVR.Mov.init(desktop); inizializzato = desktop; }
    else if (inizializzato !== desktop) { location.reload(); return false; }
    return true;
  }
  CVR.avviaVR = async function () {
    if (!prepara(false)) return;
    $('cruscotto').classList.add('nascosto');
    try { await CVR.scena.enterVR(); } catch (e) { $('cruscotto').classList.remove('nascosto'); alert('Il visore non ha aperto la modalità VR: ' + e.message); }
  };
  CVR.avviaDesktop = async function () {
    if (!prepara(true)) return;
    if (CVR.Lingua.codice !== (imp.lingua || 'it')) await caricaLingua(); else await linguaPronta;
    $('cruscotto').classList.add('nascosto'); $('b-esci').classList.remove('nascosto');
    if (!CVR.Gioco.fase || CVR.Gioco.fase === 'epilogo' || $('c-nuova').checked) CVR.Gioco.avvia();
  };
  CVR.esci = function () {
    if (CVR.scena.is('vr-mode')) CVR.scena.exitVR();
    $('cruscotto').classList.remove('nascosto'); $('b-esci').classList.add('nascosto');
    aggiornaStato();
  };

  /* fluidità misurata nel visore: media dei fotogrammi al secondo, una lettura ogni 2 secondi */
  const NOMI_GRADI = { minima: 'Minima', bassa: 'Bassa', media: 'Media', alta: 'Alta' };
  CVR.fluidita = null;
  function misuraFluidita(sc) {
    let n = 0, t0 = 0, somma = 0, letture = 0;
    CVR.contaFotogramma = (ora) => {
      if (!sc.is('vr-mode')) { t0 = 0; return; }
      if (!t0) { t0 = ora; n = 0; return; }
      n++;
      if (ora - t0 > 2000) {
        const fps = n * 1000 / (ora - t0); t0 = ora; n = 0;
        if (++letture > 3) { somma += fps; CVR.fluidita = Math.round(somma / (letture - 3)); CVR.scriviLocale('cvr_fluidita', { grado: CVR.definizione(), fps: CVR.fluidita }); confronta(CVR.fluidita); }
      }
    };
  }
  /* scene in prova: la fluidità con le macchine nuove e con quelle di prima, una accanto all'altra nella console */
  function confronta(fps) {
    const f = CVR.Cantiere; if (!f || !['media', 'alta'].includes(CVR.definizione())) return;
    const c = CVR.leggiLocale('cvr_confronto', null) || {}; c[f.k] = Object.assign({}, c[f.k], { [CVR.Mezzi && CVR.Mezzi.attive ? 'nuovi' : 'prima']: fps }); CVR.scriviLocale('cvr_confronto', c);
  }
  function notaNuovi() {
    // solo le cinque scene più pesanti tra quelle provate nel visore
    const c = CVR.leggiLocale('cvr_confronto', null) || {}, basso = (r) => Math.min(r.nuovi || 999, r.prima || 999), t = Object.keys(c).map((k) => [CVR.Percorso.numero(k), c[k]]).filter(([n]) => n > 0), l = t.sort((a, b) => basso(a[1]) - basso(b[1])).slice(0, 5);
    if (l.length) $('nuovi-nota').textContent = (t.length > 5 ? 'Le cinque scene più pesanti provate in questo visore, in fotogrammi al secondo: ' : 'Fotogrammi al secondo in questo visore: ') + l.map(([n, r]) => `scena ${n}, ` + [r.nuovi && `nuovi ${r.nuovi}`, r.prima && `di prima ${r.prima}`].filter(Boolean).join(' e ')).join('; ') + '. Da 65 in su è fluido.';
  }
  function notaFluidita() {
    notaNuovi();
    const f = CVR.leggiLocale('cvr_fluidita', null), i = f ? CVR.GRADI.indexOf(f.grado) : -1;
    if (!f || !f.fps || i < 0) return;
    let x = `Ultima partita nel visore, grado ${NOMI_GRADI[f.grado]}: ${f.fps} fotogrammi al secondo. `;
    x += f.fps >= 65 ? 'Fluido.' : i > 0 ? `Meglio scendere a ${NOMI_GRADI[CVR.GRADI[i - 1]]}.` : 'È già il grado più leggero.';
    $('def-nota').textContent = x;
  }

  async function avvio() {
    const sc = (CVR.scena = document.querySelector('a-scene'));
    CVR.camera = $('testa');
    try { await Promise.all([document.fonts.load('800 40px Montserrat'), document.fonts.load('500 30px Montserrat'), document.fonts.load('700 30px Montserrat', 'șțăĂȘȚ')]); } catch (e) { /* carattere di riserva */ }
    daIndirizzo();   // prima della scena: il link può portare anche la definizione
    costruisciBoard(); scriviCruscotto(); collega(sc); CVR.Console.pronto(); $('caricamento').classList.add('nascosto'); CVR.Console.riprendi();
    await CVR.Dati.carica(); aggiornaStato();
    const grado = CVR.definizione(), pixel = { minima: 0.8, bassa: 1, media: 1, alta: 1.2 }[grado];
    if (pixel !== 1 && sc.renderer && sc.renderer.xr) { try { sc.renderer.xr.setFramebufferScaleFactor(pixel); } catch (e) { /* valore di serie */ } }
    if (grado === 'media' || grado === 'alta') await CVR.Persone.carica(grado, CVR.Console.pronto); if (CVR.Mezzi) await CVR.Mezzi.vesti(grado === 'alta');
    await CVR.S.costruisci();
    CVR.pronto = true;
    caricaLingua();
    misuraFluidita(sc); CVR.Console.pronto(true);
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
    if (/[?&]prova=1/.test(location.search)) CVR.avviaDesktop();
  }

  function collega(sc) {
    sc.addEventListener('enter-vr', async () => {
      $('cruscotto').classList.add('nascosto');
      if (CVR.Lingua.codice !== (imp.lingua || 'it')) await caricaLingua(); else await linguaPronta;
      if (!CVR.Gioco.fase || CVR.Gioco.fase === 'epilogo' || $('c-nuova').checked) CVR.Gioco.avvia();
      $('c-nuova').checked = false;
    });
    sc.addEventListener('exit-vr', () => { notaFluidita(); $('cruscotto').classList.remove('nascosto'); aggiornaStato(); });
    $('mano-dom').addEventListener('triggerdown', () => CVR.Gioco.grilletto());
    $('mano-dom').addEventListener('triggerup', () => CVR.PLE.rilascio());
    $('b-vr').addEventListener('click', CVR.avviaVR);
    $('b-pc').addEventListener('click', CVR.avviaDesktop);
    $('b-quest').addEventListener('click', apriSulQuest);
    $('b-esci').addEventListener('click', CVR.esci);
    $('b-prova').addEventListener('click', provaFoglio);
    $('b-invia').addEventListener('click', inviaAttesa);
    $('b-csv').addEventListener('click', scaricaCSV);
    $('c-versione').textContent = CVR.VERSIONE;
    // la definizione e il lavoro si scelgono prima di costruire la scena: cambiarli ricarica la pagina, che resta dov'era
    const su = (nome, fn) => document.querySelectorAll(`input[name="${nome}"]`).forEach((el) => el.addEventListener('change', () => fn(el)));
    const cambia = () => { leggiCruscotto(); CVR.Console.scrivi(); if (CVR.Gioco.fase) $('c-nuova').checked = true; };
    su('c-def', (el) => { leggiCruscotto(); imp.definizione = el.value; CVR.salvaImpostazioni(); CVR.Console.ricarica(); });
    su('c-nuovi', (el) => { leggiCruscotto(); imp.opzioni.nuovi = el.value === 'si'; CVR.salvaImpostazioni(); CVR.Console.ricarica(); });
    su('c-come', (el) => { CVR.Console.scegliCome(el.value); cambiaFacile(); });
    ['c-modulo', 'c-liv', 'c-modo'].forEach((n) => su(n, cambia)); su('c-vuoto', () => { leggiCruscotto(); CVR.Console.scrivi(); }); su('c-minuti', cambiaFacile);
    ['c-squadra', 'c-sessione'].forEach((id) => $(id).addEventListener('input', () => CVR.Console.scrivi()));
    $('l-scheda').addEventListener('click', () => { leggiCruscotto(); $('l-scheda').href = 'stampa.html?tipo=scuola&s=' + encodeURIComponent(imp.sessione); });
    if (CVR.Aula) CVR.Aula.init();
    // un solo pulsante principale: nel visore «Entra in VR», altrove «Apri sul Meta Quest»
    CVR.Console.visore(false); if (navigator.xr && navigator.xr.isSessionSupported) navigator.xr.isSessionSupported('immersive-vr').then(CVR.Console.visore).catch(() => {});
  }
  const sc = document.querySelector('a-scene');
  if (sc.hasLoaded) avvio(); else sc.addEventListener('loaded', avvio);
})();
