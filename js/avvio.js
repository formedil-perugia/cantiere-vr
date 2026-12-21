/* Cantiere VR · Ogni gesto conta
   Avvio: ciclo della scena, cruscotto docente, ingresso nel visore o prova sul computer. */
(function () {
  'use strict';
  const CVR = window.CVR;

  const $ = (id) => document.getElementById(id);
  const imp = CVR.impostazioni;

  function leggiCruscotto() {
    imp.sessione = $('c-sessione').value.trim() || CVR.oggi();
    imp.squadra = $('c-squadra').value.trim() || 'Squadra 1';
    imp.modalita = document.querySelector('input[name="c-modo"]:checked').value;
    imp.mano = document.querySelector('input[name="c-mano"]:checked').value;
    imp.posizione = document.querySelector('input[name="c-pos"]:checked').value;
    imp.scriptUrl = $('c-url').value.trim();
    CVR.salvaImpostazioni();
  }
  function scriviCruscotto() {
    $('c-sessione').value = imp.sessione || CVR.oggi();
    $('c-squadra').value = imp.squadra || 'Squadra 1';
    const set = (name, v) => { const el = document.querySelector(`input[name="${name}"][value="${v}"]`); if (el) el.checked = true; };
    set('c-modo', imp.modalita || 'subito'); set('c-mano', imp.mano || 'destra'); set('c-pos', imp.posizione || 'piedi');
    $('c-url').value = imp.scriptUrl || '';
    aggiornaStato();
  }
  function aggiornaStato() {
    $('c-dati').textContent = `Dati: ${CVR.Dati.fonte}${CVR.Dati.aggiornato ? ' (' + CVR.Dati.aggiornato + ')' : ''} · ${CVR.Dati.d ? CVR.Dati.d.collegamenti.length : 0} collegamenti`;
    const att = CVR.leggiLocale('cvr_attesa', []), sto = CVR.leggiLocale('cvr_storico', []);
    $('c-attesa').textContent = `${att.length} da inviare · ${sto.length} partite salvate su questo dispositivo`;
    $('b-invia').disabled = !att.length;
    $('b-csv').disabled = !sto.length;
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
  CVR.avviaDesktop = function () {
    if (!prepara(true)) return;
    $('cruscotto').classList.add('nascosto'); $('b-esci').classList.remove('nascosto');
    if (!CVR.Gioco.fase || CVR.Gioco.fase === 'epilogo' || $('c-nuova').checked) CVR.Gioco.avvia();
  };
  CVR.esci = function () {
    if (CVR.scena.is('vr-mode')) CVR.scena.exitVR();
    $('cruscotto').classList.remove('nascosto'); $('b-esci').classList.add('nascosto');
    aggiornaStato();
  };

  async function avvio() {
    const sc = (CVR.scena = document.querySelector('a-scene'));
    CVR.camera = $('testa');
    try { await Promise.all([document.fonts.load('800 40px Montserrat'), document.fonts.load('500 30px Montserrat')]); } catch (e) { /* carattere di riserva */ }
    await CVR.Dati.carica();
    CVR.S.costruisci();
    CVR.pronto = true;
    scriviCruscotto();
    sc.addEventListener('enter-vr', () => {
      $('cruscotto').classList.add('nascosto');
      if (!CVR.Gioco.fase || CVR.Gioco.fase === 'epilogo' || $('c-nuova').checked) CVR.Gioco.avvia();
      $('c-nuova').checked = false;
    });
    sc.addEventListener('exit-vr', () => { $('cruscotto').classList.remove('nascosto'); aggiornaStato(); });
    $('mano-dom').addEventListener('triggerdown', () => CVR.Gioco.grilletto());
    $('b-vr').addEventListener('click', CVR.avviaVR);
    $('b-pc').addEventListener('click', CVR.avviaDesktop);
    $('b-esci').addEventListener('click', CVR.esci);
    $('b-prova').addEventListener('click', provaFoglio);
    $('b-invia').addEventListener('click', inviaAttesa);
    $('b-csv').addEventListener('click', scaricaCSV);
    $('c-versione').textContent = CVR.VERSIONE;
    if (navigator.xr && navigator.xr.isSessionSupported) {
      navigator.xr.isSessionSupported('immersive-vr').then((ok) => {
        $('b-vr').disabled = !ok;
        if (!ok) $('c-nota-vr').textContent = 'Questo dispositivo non apre la realtà virtuale: usa «Prova sul computer» oppure apri il link dal Meta Quest Browser.';
      }).catch(() => { $('b-vr').disabled = true; });
    } else { $('b-vr').disabled = true; $('c-nota-vr').textContent = 'Realtà virtuale non disponibile qui: apri il link dal Meta Quest Browser.'; }
    $('caricamento').classList.add('nascosto');
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
    if (/[?&]prova=1/.test(location.search)) CVR.avviaDesktop();
  }
  const sc = document.querySelector('a-scene');
  if (sc.hasLoaded) avvio(); else sc.addEventListener('loaded', avvio);
})();
