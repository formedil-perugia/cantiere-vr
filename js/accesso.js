/* Cantiere VR · Accesso. Ogni scuola entra con il proprio codice e trova le sue scene e il suo Foglio Google.
   I codici non sono scritti da nessuna parte del sito: contenuti/scuole.json contiene, per ogni scuola, una scheda
   cifrata che solo il codice apre; dentro ci sono le chiavi delle scene assegnate (contenuti/<scena>.bin).
   Chi toglie una scuola dall'elenco le chiude l'accesso alla prima apertura con la rete.
   Codici ed elenco si preparano con la pagina «gestione-scuole.html», che resta a Formedil Perugia. */
(function () {
  'use strict';
  const CVR = (window.CVR = window.CVR || {}), CONF = window.CVR_CONFIG || {}, $ = (id) => document.getElementById(id), A = (CVR.Accesso = { scuola: null, scene: null, avviso: '' });
  const SOLO = !!window.CVR_SOLO_ACCESSO;   // la guida riconosce la scuola senza far partire il gioco
  const PRIMA = ['aframe-1.8.0.min', 'base', 'ui', 'scena', 'operai', 'strada', 'persone', 'anomalie', 'cantieri', 'siti/comune', 'siti/solaio', 'siti/trincea', 'siti/strada', 'fase', 'kit-attrezzi', 'kit-cantieri', 'kit-mezzi', 'mezzi', 'macchine', 'attrezzi', 'novita', 'fasi/comuni'];
  const POI = ['ple', 'guida', 'siti/ple', 'siti/scuola', 'scuola-moduli', 'scuola', 'rischio', 'tentazioni', 'percorsi', 'palestra', 'movimento', 'gioco', 'qrcode', 'aula'], FINE = ['console', 'avvio'];
  const leggi = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, scrivi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* si richiederà il codice */ } }, togli = (k) => { try { localStorage.removeItem(k); } catch (e) { /* niente */ } };
  const da64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), a64 = (b) => btoa(String.fromCharCode(...b)), testo = (b) => new TextDecoder().decode(b);
  const carica = (l) => Promise.all(l.map((n) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/' + n + '.js' + (CONF.v ? '?v=' + CONF.v : ''); s.async = false; s.onload = ok; s.onerror = () => no(new Error('js/' + n + '.js')); document.head.appendChild(s); })));
  const esegui = (codice, nome) => { const s = document.createElement('script'); s.textContent = codice + '\n//# sourceURL=' + nome; document.head.appendChild(s); s.remove(); };

  /* ---------- chiavi ---------- */
  async function deriva(codice, sale, giri) {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(codice), 'PBKDF2', false, ['deriveBits']);
    return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sale, iterations: giri }, k, 256));
  }
  async function decifra(chiave, dati) {
    const k = await crypto.subtle.importKey('raw', chiave, 'AES-GCM', false, ['decrypt']);
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: dati.subarray(0, 12) }, k, dati.subarray(12)));
  }

  /* ---------- scuola ---------- */
  const giorno = (s) => String(s || '').split('-').reverse().join('/'), oggi = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  async function elenco() { const r = await fetch('contenuti/scuole.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('elenco'); return r.json(); }
  async function apriScheda(id, chiave, voce) {
    let p; try { p = JSON.parse(testo(await decifra(chiave, da64(voce.p)))); } catch (e) { return null; }
    if (p.scadenza && oggi() > p.scadenza) return { scaduta: `L'accesso di «${p.nome}» è scaduto il ${giorno(p.scadenza)}. Per rinnovarlo scrivi a Formedil Perugia.` };
    A.id = id; A.scuola = p; A.scene = (p.classiche || []).concat(Object.keys(p.scene || {})); return p;
  }
  /* risultati e partite in attesa restano della scuola che li ha fatti, anche se sullo stesso dispositivo entra un'altra scuola */
  function archivio(id) {
    const prima = leggi('cvr_scuola'); if (prima === id) return;
    if (prima) ['cvr_storico', 'cvr_attesa'].forEach((k) => { try { const v = localStorage.getItem(k), sue = localStorage.getItem(k + '@' + id); if (v !== null) localStorage.setItem(k + '@' + prima, v); if (sue !== null) localStorage.setItem(k, sue); else localStorage.removeItem(k); } catch (e) { /* niente da spostare */ } });
    scrivi('cvr_scuola', id);
  }

  /* ---------- modulo del codice ---------- */
  const pulito = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  function chiedi(messaggio) {
    return new Promise((ok) => {
      const campo = $('acc-codice'), esito = $('acc-esito'), bott = $('acc-entra'); esito.textContent = messaggio || ''; $('caricamento').classList.add('nascosto'); $('accesso').classList.remove('nascosto'); if (!SOLO && matchMedia('(hover: hover)').matches) campo.focus();
      campo.addEventListener('input', () => { const c = pulito(campo.value).slice(0, 12), fine = campo.selectionStart === campo.value.length; if (fine) campo.value = c.replace(/(.{4})(?=.)/g, '$1-'); esito.textContent = ''; });
      $('acc-modulo').addEventListener('submit', async (e) => {
        e.preventDefault(); const c = pulito(campo.value); if (bott.disabled) return;
        if (c.length !== 12) { esito.textContent = 'Il codice ha 12 caratteri, a gruppi di quattro.'; campo.focus(); return; }
        bott.disabled = true; bott.textContent = 'Controllo…'; let err = '';
        try {
          const el = await elenco(), voce = (el.scuole || {})[c.slice(0, 4)], chiave = voce ? await deriva(c, da64(voce.s), el.giri) : null, p = voce ? await apriScheda(c.slice(0, 4), chiave, voce) : null;
          if (!p) err = 'Codice non riconosciuto. Controlla le lettere e riprova.'; else if (p.scaduta) err = p.scaduta; else { scrivi('cvr_accesso', { id: c.slice(0, 4), k: a64(chiave) }); campo.value = ''; $('accesso').classList.add('nascosto'); $('caricamento').classList.remove('nascosto'); bott.disabled = false; bott.textContent = 'Entra'; return ok(); }
        } catch (x) { err = window.crypto && crypto.subtle ? 'Non riesco a leggere l\'elenco delle scuole. Controlla la rete e riprova.' : 'Questo browser non può aprire i contenuti: usa Chrome o il browser del Meta Quest.'; }
        bott.disabled = false; bott.textContent = 'Entra'; esito.textContent = err; campo.select();
      });
    });
  }
  async function accedi() {
    const s = leggi('cvr_accesso'); if (!s || !s.id || !s.k) return chiedi();
    let el; try { el = await elenco(); } catch (e) { return chiedi('Non riesco a leggere l\'elenco delle scuole. Controlla la rete e riprova.'); }
    const voce = (el.scuole || {})[s.id]; if (!voce) { togli('cvr_accesso'); return chiedi('Questo codice non è più attivo. Chiedi a Formedil Perugia un codice nuovo.'); }
    const p = await apriScheda(s.id, da64(s.k), voce); if (!p) { togli('cvr_accesso'); return chiedi('Il codice della scuola è cambiato: scrivi quello nuovo.'); }
    if (p.scaduta) return chiedi(p.scaduta);
    return null;
  }
  A.esci = function () { togli('cvr_accesso'); location.reload(); };

  /* ---------- scene ---------- */
  A.apri = async function (k) { const r = await fetch('contenuti/' + k + '.bin', { cache: 'no-cache' }); if (!r.ok) throw new Error('contenuti/' + k + '.bin'); esegui(testo(await decifra(da64(A.scuola.scene[k]), new Uint8Array(await r.arrayBuffer()))), k + '.js'); };
  async function schede() { const r = await (await fetch('contenuti/indice.json', { cache: 'no-cache' })).json(), o = {}; await Promise.all(Object.entries(A.scuola.scene).map(async ([k, ch]) => { if (r[k]) o[k] = JSON.parse(testo(await decifra(da64(ch), da64(r[k])))); })); CVR.INDICE = Object.fromEntries(Object.keys(r).filter((k) => o[k]).map((k) => [k, o[k]])); }
  /* le scene assegnate si salvano sul dispositivo: dopo la prima volta si gioca anche senza rete */
  A.salva = async function () {
    if (!A.scuola || !navigator.serviceWorker || !navigator.serviceWorker.controller) return; const segno = 'cvr_scene_salvate', l = Object.keys(A.scuola.scene), firma = CVR.VERSIONE + ' ' + l.join(); if (leggi(segno) === firma) return;
    try { for (const k of l) { const r = await fetch('contenuti/' + k + '.bin', { cache: 'no-cache' }); if (!r.ok) return; } scrivi(segno, firma); } catch (e) { /* senza rete: si riprova alla prossima apertura */ }
  };

  function mie() {
    const i = CVR.impostazioni, url = String(A.scuola.foglio || '').trim(), scritto = String((leggi('cvr_impostazioni') || {}).scriptUrl || '').trim();
    CVR.URL_FOGLIO = url; if (i.scriptScuola !== url || !scritto) { i.scriptScuola = url; i.scriptUrl = url; }
    const base = (k) => (k === 'scuola' ? 'ple' : k), link = new URLSearchParams(location.search).get('c'), voluta = link || i.cantiere; A.prima = A.scene[0];
    if (link && !A.scene.includes(base(link))) A.avviso = 'La scena del link non è tra quelle della tua scuola: scegline un\'altra.';
    const k = A.scene.includes(base(voluta)) ? voluta : A.scene.includes(base(i.cantiere)) ? i.cantiere : A.prima; if (k !== link) i.cantiere = k; return base(k);
  }

  Object.assign(A, { accedi, decifra, da64, testo });
  if (SOLO) return;
  async function avvia() {
    const prima = carica(PRIMA); prima.catch(() => {});
    if (CONF.aperto) { await prima; await carica((await (await fetch('js/fasi/elenco.json')).json()).map((k) => 'fasi/' + k)); }
    else { await accedi(); archivio(A.id); await prima; const k = mie(); await Promise.all([schede(), A.scuola.scene[k] ? A.apri(k) : null]); }
    CVR.fasiPronte = true; CVR.scegliCantiere(); await carica(POI);
    document.body.appendChild(document.importNode($('t-scena').content, true)); await carica(FINE); $('cruscotto').classList.remove('nascosto');
  }
  avvia().catch((e) => { const c = $('caricamento'); c.classList.remove('nascosto'); c.textContent = 'Il gioco non si è caricato (' + e.message + '). Controlla la rete e ricarica la pagina.'; console.error(e); });
})();
