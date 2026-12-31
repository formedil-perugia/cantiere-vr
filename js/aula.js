/* Cantiere VR · Ogni gesto conta
   Strumenti per l'aula sul computer del docente: QR per i telefoni degli osservatori,
   debriefing sullo schermo grande (visore, aula, valori veri; quattro domande; sfida tra squadre), stampe.
   Nessun nome: si leggono solo sessione, squadra, codici anonimi e numeri. */
(function () {
  'use strict';
  const CVR = window.CVR;
  const $ = (id) => document.getElementById(id);
  const imp = CVR.impostazioni;
  const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]));
  const num = (v) => { const n = parseFloat(String(v === undefined ? '' : v).replace('%', '').replace(',', '.')); return isFinite(n) ? n : null; };
  const perc = (s, r) => (s + r > 0 ? Math.round((s / (s + r)) * 100) : null);
  const fmt = (n, dec) => (n === null || n === undefined ? '–' : (dec ? n.toFixed(dec).replace('.', ',') : String(Math.round(n))));

  function sessioneSquadra() {
    return { s: ($('c-sessione').value.trim() || CVR.oggi()), q: ($('c-squadra').value.trim() || 'Squadra 1') };
  }
  function indirizzo(pagina, param) {
    const u = new URL(pagina, location.href.split('#')[0]);
    u.search = '';
    u.searchParams.set('k', CVR.Cantiere.k); const foglio = String(imp.scriptUrl || '').trim(), CONF = window.CVR_CONFIG; if (foglio !== CONF.urlFoglio) u.searchParams.set('u', CONF.codiceFoglio(foglio));
    Object.entries(param || {}).forEach(([k, v]) => u.searchParams.set(k, v));
    return u.toString();
  }
  function apriVelo(id) { $(id).classList.remove('nascosto'); document.body.classList.add('con-velo'); }
  function chiudiVelo(id) { $(id).classList.add('nascosto'); document.body.classList.remove('con-velo'); }

  /* ---------- QR per i telefoni degli osservatori ---------- */
  function mostraQR() {
    const { s, q } = sessioneSquadra();
    const url = indirizzo('osserva.html', { m: 'aula', s, q });
    const qr = qrcode(0, 'M'); qr.addData(url); qr.make();
    $('qr-immagine').innerHTML = qr.createSvgTag({ cellSize: 10, margin: 2, scalable: true, alt: 'Codice QR della pagina degli osservatori' });
    $('qr-sessione').textContent = s; $('qr-squadra').textContent = q;
    $('qr-link').textContent = url; $('qr-link').href = url;
    const locale = /^(localhost|127\.|\[::1\])/.test(location.hostname) || location.protocol === 'file:';
    $('qr-nota').textContent = locale ? 'Attenzione: questa pagina è aperta da questo computer. Perché i telefoni la raggiungano, apri la console dall\'indirizzo pubblicato su GitHub Pages.' : '';
    apriVelo('velo-qr');
  }

  /* ---------- dati della sessione: dal Foglio, altrimenti da questo computer ---------- */
  async function caricaSessione(s) {
    const url = (imp.scriptUrl || '').trim();
    if (url) {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 9000);
      try {
        const r = await fetch(url + (url.includes('?') ? '&' : '?') + 'azione=sessione&sessione=' + encodeURIComponent(s), { signal: ctl.signal });
        const j = await r.json();
        if (j.ok && Array.isArray(j.partite)) return { partite: j.partite, aula: j.aula || [], fonte: 'Foglio Google' };
        if (j.ok) return { partite: locali(s), aula: [], fonte: 'questo computer', avviso: 'Lo script del Foglio è ancora quello della versione 0.1: incolla il nuovo Codice.gs e fai una nuova versione del deployment.' };
        throw new Error(j.errore || 'risposta non valida');
      } catch (e) {
        return { partite: locali(s), aula: [], fonte: 'questo computer', avviso: 'Foglio non raggiungibile: mostro le partite salvate su questo computer.' };
      } finally { clearTimeout(t); }
    }
    return { partite: locali(s), aula: [], fonte: 'questo computer', avviso: 'Foglio non collegato: mostro le partite salvate su questo computer.' };
  }
  const locali = (s) => CVR.leggiLocale('cvr_storico', []).filter((r) => String(r['Sessione']).trim() === s);

  /* tacche dell'aula per una squadra: l'ultimo invio di ogni telefono, poi la media */
  function aulaDi(righe, squadra) {
    const perTel = {};
    righe.filter((r) => String(r['Squadra']).trim() === squadra).forEach((r) => { perTel[r['Osservatore'] || Math.random()] = r; });
    const tel = Object.values(perTel);
    const fase = (p) => {
      const v = tel.map((r) => ({ S: num(r[p + ' sicure']) || 0, R: num(r[p + ' a rischio']) || 0, NA: num(r[p + ' N/A']) || 0 }))
        .filter((x) => x.S + x.R + x.NA > 0);
      if (!v.length) return null;
      const media = (k) => v.reduce((a, x) => a + x[k], 0) / v.length;
      const pc = v.map((x) => perc(x.S, x.R)).filter((x) => x !== null);
      return { n: v.length, S: media('S'), R: media('R'), NA: media('NA'), p: pc.length ? pc.reduce((a, x) => a + x, 0) / pc.length : null, lista: v };
    };
    return { n: tel.length, base: fase('Base'), dopo: fase('Dopo') };
  }
  function vero(g, p) {
    const S = num(g[p + ' vero sicure']), R = num(g[p + ' vero a rischio']), NA = num(g[p + ' vero N/A']);
    if (S === null && R === null) return null;
    return { S: S || 0, R: R || 0, NA: NA || 0, p: perc(S || 0, R || 0) };
  }
  function visore(g, p) {
    const S = num(g[p + ' sicure']) || 0, R = num(g[p + ' a rischio']) || 0, NA = num(g[p + ' N/A']) || 0;
    return { S, R, NA, p: perc(S, R) };
  }

  /* ---------- debriefing ---------- */
  /* la scena della partita, con il numero della guida, e la conversazione della Palestra del feedback che la continua */
  const giocata = (g) => { const k = (/cantiere (\w+)/.exec(String((g || {})['Versione gioco'] || '')) || [])[1] || CVR.Cantiere.k; return k === 'scuola' ? 'ple' : k; };
  const scena = (k) => { const d = CVR.Percorso.indice()[k]; return d ? ` · scena ${d.n}, ${esc(d.nome)}` : ''; };
  function palestra(k) {
    const p = CVR.PALESTRA, l = (p && p.da[k]) || []; if (!l.length) return '';
    return `<section class="db-blocco db-largo db-palestra"><div><h3>Poi, nella Palestra del feedback</h3><p>Conversazione <b>${l[0]}</b>, ${esc(p.titoli[l[0]])}${l.length > 1 ? `. Vicine a questa scena anche ${l.slice(1).join(', ').replace(/, (\d+)$/, ' e $1')}` : ''}.</p></div><a href="${esc(p.url)}" target="_blank" rel="noopener">Apri la Palestra</a></section>`;
  }
  let ultimo = null;
  async function mostraDebriefing(squadraScelta) {
    const { s, q } = sessioneSquadra();
    apriVelo('velo-debrief');
    $('db-corpo').innerHTML = '<p class="db-attesa">Leggo i dati della sessione…</p>';
    $('db-sessione').textContent = s;
    const dati = ultimo && ultimo.s === s && squadraScelta ? ultimo.dati : await caricaSessione(s);
    ultimo = { s, dati };
    const partite = dati.partite.filter((x) => !/^(Scuola|Caduta)/.test(String(x['Modalità'])));   // la scuola guida ha la sua scheda (stampa.html?tipo=scuola)
    const squadre = Array.from(new Set(partite.map((g) => String(g['Squadra']).trim()).filter(Boolean)));
    const squadra = squadraScelta || (squadre.includes(q) ? q : squadre[squadre.length - 1]) || q;
    $('db-squadra').innerHTML = (squadre.length ? squadre : [squadra]).map((x) => `<option${x === squadra ? ' selected' : ''}>${esc(x)}</option>`).join('');
    $('db-fonte').textContent = `Dati: ${dati.fonte} · ${partite.length} partite in questa sessione` + (dati.avviso ? ' · ' + dati.avviso : '');
    const g = partite.filter((x) => String(x['Squadra']).trim() === squadra).slice(-1)[0];
    const D = CVR.Dati;
    const domande = D.testi('Debriefing');
    const nonSpia = D.testi('Preposto che non spia')[0] || '';
    let h = '';
    if (!g) {
      h += `<section class="db-blocco"><h3>Nessuna partita della ${esc(squadra)}</h3><p>Le partite arrivano qui quando il corsista salva i risultati alla fine del gioco. Prova ad aggiornare tra poco.</p></section>`;
    } else {
      const au = aulaDi(dati.aula, squadra);
      const riga = (nome, x, nota) => x ? `<tr><th>${nome}</th><td>${fmt(x.S, nota ? 1 : 0)}</td><td>${fmt(x.R, nota ? 1 : 0)}</td><td>${fmt(x.NA, nota ? 1 : 0)}</td><td class="db-pc">${x.p === null ? '–' : fmt(x.p) + '%'}</td></tr>`
        : `<tr><th>${nome}</th><td colspan="4" class="db-vuoto">nessun dato</td></tr>`;
      const tabella = (p, titolo) => {
        const a = au[p === 'Base' ? 'base' : 'dopo'];
        const ve = vero(g, p);
        const accordo = a && ve ? a.lista.filter((x) => x.S === ve.S && x.R === ve.R && x.NA === ve.NA).length : null;
        return `<div class="db-tab"><h4>${titolo}</h4><table><thead><tr><th></th><th>Sicure</th><th>A rischio</th><th>N/A</th><th>% sicuri</th></tr></thead><tbody>
          ${riga('Visore', visore(g, p))}${riga(a ? `Aula (${a.n} ${a.n === 1 ? 'telefono' : 'telefoni'})` : 'Aula', a, true)}${riga('Valori veri', ve)}</tbody></table>
          ${accordo !== null ? `<p class="db-nota">Telefoni con le stesse tacche dei valori veri: <b>${accordo} su ${a.n}</b></p>` : ''}</div>`;
      };
      h += `<section class="db-blocco db-largo"><h3>Tre numeri a confronto · ${esc(squadra)}</h3><div class="db-due">${tabella('Base', 'Linea di base')}${tabella('Dopo', 'Dopo il feedback')}</div></section>`;
      const vicini = num(g['Passaggi osservati da vicino']) || 0;
      const chip = (k, v, cl) => `<div class="db-chip ${cl || ''}"><span>${esc(k)}</span><b>${esc(v)}</b></div>`;
      const fm = /· ferma (\d+) su (\d+)(?: in ([\d,]+) s)?/.exec(String(g['Versione gioco'] || ''));   // «Ferma!»: quanti in tempo, su quanti, in quanti secondi
      const cv = /· così va bene (\d+) su (\d+)/.exec(String(g['Versione gioco'] || ''));   // a quanti, fermati, è stato detto subito che il gesto era giusto
      const fbOk = ['Feedback correttivo efficace', 'Feedback positivo efficace'].filter((k) => /^S[ÌI]$/i.test(String(g[k]).trim())).length;
      h += `<section class="db-blocco db-largo"><h3>La partita${scena(giocata(g))}</h3><div class="db-chips">
        ${chip('Anomalie trovate', `${g['Anomalie trovate'] || 0} su ${g['Anomalie totali'] || 4}`)}
        ${chip('Falsi allarmi', g['Falsi allarmi'] || 0, num(g['Falsi allarmi']) ? 'db-att' : '')}
        ${chip('Errori fatti con sicurezza', g['Errori sicuri'] === undefined || g['Errori sicuri'] === '' ? '–' : g['Errori sicuri'], num(g['Errori sicuri']) ? 'db-att' : '')}
        ${chip('Previsioni giuste', g['Previsioni fatte'] ? `${g['Previsioni giuste']} su ${g['Previsioni fatte']}` : '–')}
        ${chip('Punto di osservazione', g['Punto di osservazione'] || '–')}
        ${chip('Passaggi visti da vicino', vicini, vicini >= 2 ? 'db-att' : '')}
        ${chip('Feedback efficaci', `${fbOk} su 2`)}
        ${chip('Esito scelto', g['Esito'] || '–')}
        ${chip('Punteggio della squadra', g['Punteggio squadra'] || '–', 'db-forte')}
        ${g['Livello'] ? chip('Livello', g['Livello']) : ''}
        ${g['Corrette a mano'] ? chip('Corrette con le mani', g['Corrette a mano']) : ''}
        ${g['Scelta imprevisto'] ? chip('Imprevisto', g['Scelta imprevisto'], g['Scelta imprevisto'] === 'Vado subito' ? 'db-att' : '') : ''}
        ${num(g['Passaggi non visti']) ? chip('Passaggi persi', g['Passaggi non visti'], 'db-att') : ''}
        ${fm ? chip('Persone fermate in tempo', `${fm[1]} su ${fm[2]}${fm[3] ? ` · ${fm[3]} s` : ''}`, fm[1] === fm[2] ? 'db-forte' : 'db-att') : ''}
        ${cv ? chip('Detto subito «così va bene»', `${cv[1]} su ${cv[2]}`, cv[1] === cv[2] ? 'db-forte' : 'db-att') : ''}
        ${num(g['Correzioni della squadra']) ? chip('La squadra si è corretta', g['Correzioni della squadra']) : ''}
        ${g['Pronto per il livello'] ? chip('Pronto per il livello', g['Pronto per il livello'], 'db-forte') : ''}
      </div>
      ${g['Distintivi'] ? `<p class="db-nota">Distintivi: <b>${esc(g['Distintivi'])}</b></p>` : ''}
      ${g['Piano'] ? `<p class="db-piano">«${esc(g['Piano'])}»</p>` : ''}</section>`;
      if (/^S[ÌI]$/i.test(String(g['Ripetuta per Hawthorne']).trim()) || vicini >= 2) {
        h += `<section class="db-blocco db-largo db-hawthorne"><h3>Effetto Hawthorne in questa partita</h3><p>La squadra vedeva il preposto da vicino e si è comportata meglio del solito.</p></section>`;
      }
    }
    h += `<section class="db-blocco"><h3>Le quattro domande</h3><ol class="db-domande">${domande.map((d) => `<li>${esc(d)}</li>`).join('')}</ol></section>`;
    if (nonSpia) h += `<section class="db-blocco db-spia"><h3>Il preposto che non spia</h3><p>${esc(nonSpia)}</p></section>`;
    h += palestra(giocata(g));
    h += sfida(partite);
    $('db-corpo').innerHTML = h;
  }
  /* sfida tra squadre (mai tra persone) e traguardo comune della classe */
  function sfida(partite) {
    if (!partite.length) return '';
    const per = {};
    partite.forEach((g) => {
      const q = String(g['Squadra']).trim() || '–';
      const p = num(g['Punteggio squadra']);
      per[q] = per[q] || { record: null, partite: 0 };
      per[q].partite++;
      if (p !== null && (per[q].record === null || p > per[q].record)) per[q].record = p;
    });
    const valori = partite.map((g) => num(g['Dopo vero %']) !== null ? num(g['Dopo vero %']) : num(g['Dopo %'])).filter((x) => x !== null);
    const media = valori.length ? valori.reduce((a, x) => a + x, 0) / valori.length : null;
    const trag = num($('c-traguardo').value) || imp.traguardo || 85;
    const max = Math.max(200, ...Object.values(per).map((x) => x.record || 0));
    const righe = Object.entries(per).sort((a, b) => (b[1].record || 0) - (a[1].record || 0)).map(([q, x]) =>
      `<div class="db-barra"><span>${esc(q)}</span><div><i style="width:${Math.round(((x.record || 0) / max) * 100)}%"></i></div><b>${x.record === null ? '–' : fmt(x.record)}</b></div>`).join('');
    const ok = media !== null && media >= trag;
    return `<section class="db-blocco db-largo"><h3>Sfida tra squadre</h3>
      <p class="db-nota">Record di ogni squadra: precisione dell'osservazione + miglioramento dei passaggi sicuri dopo il feedback.</p>${righe}
      <div class="db-traguardo ${ok ? 'db-ok' : ''}"><span>Traguardo della classe: media dei passaggi sicuri dopo il feedback</span>
      <div><i style="width:${media === null ? 0 : Math.min(100, Math.round(media))}%"></i><em style="left:${Math.min(100, trag)}%"></em></div>
      <b>${media === null ? '–' : fmt(media) + '%'} su ${fmt(trag)}%${ok ? ' · raggiunto' : ''}</b></div></section>`;
  }

  /* ---------- regia dal computer: comandi al visore tramite il Foglio ---------- */
  let timerRegia = null;
  const urlFoglio = () => (imp.scriptUrl || '').trim();
  async function leggiStatoRegia() {
    const { s, q } = sessioneSquadra();
    const url = urlFoglio();
    if (!url) { $('rg-stato').innerHTML = 'Collega prima il Foglio nella console (Foglio Google e risultati).'; return; }
    try {
      const r = await fetch(url + (url.includes('?') ? '&' : '?') + 'azione=regia_stato&sessione=' + encodeURIComponent(s) + '&squadra=' + encodeURIComponent(q));
      const j = await r.json();
      if (!j.ok) throw new Error(j.errore || '');
      const st = j.stato;
      if (!st) { $('rg-stato').innerHTML = 'In attesa del visore…<small>Nel board del visore accendi «Regista dal computer», con la stessa sessione e la stessa squadra.</small>'; return; }
      const fase = st.fase === 'dopo' ? 'Dopo il feedback' : 'Linea di base';
      const fatto = st.reale ? (st.reale === 'S' ? ' · gesto sicuro' : st.reale === 'R' ? ' · gesto a rischio' : ' · N/A') : ' · ' + CVR_CONFIG.cantieri[CVR.Cantiere.k].arriva;
      const fa = Math.max(0, Math.round((j.ora - st.ora) / 1000));
      $('rg-stato').innerHTML = `${esc(fase)} · passaggio ${esc(st.n)} di ${esc(st.tot)}: ${esc(st.chi)}${esc(fatto)}${st.regia ? ' (comando del regista)' : ''}<small>aggiornato ${fa < 5 ? 'adesso' : fa + ' secondi fa'}</small>`;
    } catch (e) {
      $('rg-stato').innerHTML = 'Foglio non raggiungibile.<small>Lo script deve essere quello della versione 0.3, con una nuova versione del deployment.</small>';
    }
  }
  async function comandoRegia(corpo, bottone) {
    const { s, q } = sessioneSquadra();
    const url = urlFoglio();
    if (!url) { $('rg-esito').textContent = 'Collega prima il Foglio.'; return; }
    document.querySelectorAll('.regia-pulsanti button').forEach((b) => b.classList.remove('scelto'));
    bottone.classList.add('scelto');
    try {
      await fetch(url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ tipo: 'regia', 'Sessione': s, 'Squadra': q }, corpo)) });
      $('rg-esito').textContent = 'Inviato alle ' + new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ': «' + bottone.textContent + '». Arriva al visore in 2 o 3 secondi.';
    } catch (e) { $('rg-esito').textContent = 'Invio non riuscito: controlla la rete.'; }
  }
  function mostraRegia() {
    const { s, q } = sessioneSquadra();
    $('rg-sessione').textContent = s; $('rg-squadra').textContent = q; $('rg-esito').textContent = '';
    if (!CVR.opz('regista')) $('rg-esito').textContent = 'Nel board di questo computer «Regista dal computer» è spento: accendilo anche nel board del visore (o usa «Apri sul Meta Quest»).';
    apriVelo('velo-regia');
    leggiStatoRegia();
    clearInterval(timerRegia); timerRegia = setInterval(leggiStatoRegia, 2500);
  }
  function chiudiRegia() { clearInterval(timerRegia); timerRegia = null; chiudiVelo('velo-regia'); }

  /* ---------- richiami a 7 e 30 giorni: QR per i telefoni dei corsisti ---------- */
  function mostraRichiamo() {
    const { s } = sessioneSquadra();
    const url = indirizzo('richiamo.html', { s, d: CVR.oggi(), lg: imp.lingua || 'it' });
    const qr = qrcode(0, 'M'); qr.addData(url); qr.make();
    $('rc-immagine').innerHTML = qr.createSvgTag({ cellSize: 10, margin: 2, scalable: true, alt: 'Codice QR della pagina dei richiami' });
    $('rc-link').textContent = url; $('rc-link').href = url;
    apriVelo('velo-richiamo');
  }

  function init() {
    $('c-traguardo').value = imp.traguardo || 85;
    $('c-traguardo').addEventListener('change', () => { imp.traguardo = num($('c-traguardo').value) || 85; CVR.salvaImpostazioni(); });
    $('b-qr').addEventListener('click', mostraQR);
    $('b-debrief').addEventListener('click', () => mostraDebriefing());
    $('qr-chiudi').addEventListener('click', () => chiudiVelo('velo-qr'));
    $('qr-debrief').addEventListener('click', () => { chiudiVelo('velo-qr'); mostraDebriefing(); });
    $('db-chiudi').addEventListener('click', () => chiudiVelo('velo-debrief'));
    $('db-aggiorna').addEventListener('click', () => { ultimo = null; mostraDebriefing($('db-squadra').value); });
    $('db-squadra').addEventListener('change', () => mostraDebriefing($('db-squadra').value));
    const link = (id, pagina, param) => $(id).addEventListener('click', (e) => { e.preventDefault(); const { s, q } = sessioneSquadra(); window.open(indirizzo(pagina, param(s, q)), '_blank'); });
    link('l-checklist', 'stampa.html', (s, q) => ({ tipo: 'checklist', s, q }));
    link('l-ruoli', 'stampa.html', () => ({ tipo: 'ruoli' }));
    link('l-cantiere-carta', 'stampa.html', (s) => ({ tipo: 'cantiere', s }));
    link('l-cantiere-tel', 'osserva.html', (s) => ({ m: 'cantiere', s }));
    link('l-richiamo-carta', 'stampa.html', (s) => ({ tipo: 'richiamo', s, d: CVR.oggi() }));
    $('b-regia').addEventListener('click', mostraRegia);
    $('rg-chiudi').addEventListener('click', chiudiRegia);
    document.querySelectorAll('#velo-regia [data-azione]').forEach((b) => b.addEventListener('click', () => comandoRegia({ azione: b.dataset.azione }, b)));
    document.querySelectorAll('#velo-regia [data-imprevisto]').forEach((b) => b.addEventListener('click', () => comandoRegia({ imprevisto: b.dataset.imprevisto }, b)));
    $('b-richiamo').addEventListener('click', mostraRichiamo);
    $('rc-chiudi').addEventListener('click', () => chiudiVelo('velo-richiamo'));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { chiudiVelo('velo-qr'); chiudiVelo('velo-debrief'); chiudiRegia(); chiudiVelo('velo-richiamo'); } });
  }
  CVR.Aula = { init, mostraQR, mostraDebriefing, mostraRegia, mostraRichiamo };
})();
