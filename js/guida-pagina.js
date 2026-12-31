/* Cantiere VR · La guida sul sito. La prima parte è di tutti; il resto si apre con il codice della scuola, lo stesso del gioco:
   una delle chiavi delle sue scene apre la chiave della guida (contenuti/manuale.json), che apre capitoli, foto e PDF completo. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id), tutti = (s, r) => Array.from((r || document).querySelectorAll(s)), CONF = window.CVR_CONFIG || {}, S = window.CVR_SCALETTA, V = CONF.v ? '?v=' + CONF.v : '';
  const esc = (x) => String(x === undefined ? '' : x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), piano = (x) => String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const ricorda = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('cvr_guida_' + k)); localStorage.setItem('cvr_guida_' + k, JSON.stringify(v)); } catch (e) { /* si riparte da capo */ } return null; };
  const nudo = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent.replace(/\u00a0/g, ' '); };   // i testi delle lezioni hanno dentro i rimandi alle scene
  let D = null, FOTO = null, chiave = null, mie = null;

  /* ---------- apertura: tre frasi, una sola aggancia Franco ---------- */
  tutti('.ap-frasi button').forEach((b) => b.addEventListener('click', () => {
    const si = b.dataset.si === '1'; tutti('.ap-frasi button').forEach((x) => { x.className = x === b ? (si ? 'si' : 'no') : x.classList.contains('no') ? 'no' : ''; });
    $('ap-esito').textContent = b.dataset.esito; $('ap-si').classList.toggle('via', !si); $('apertura').classList.toggle('detto', si);
  }));

  /* ---------- indice: dove sei ---------- */
  const visti = new Map(); let guarda = null;
  function indice() {
    if (guarda) guarda.disconnect(); visti.clear();
    guarda = new IntersectionObserver((l) => { l.forEach((e) => visti.set(e.target.id, e.isIntersecting)); const ora = tutti('main .cap').find((c) => visti.get(c.id)); if (ora) segna(ora.id); }, { rootMargin: '-12% 0px -76% 0px' });
    tutti('main .cap').forEach((c) => guarda.observe(c));
  }
  function segna(id) { tutti('#ind-lista a.qui').forEach((a) => a.classList.remove('qui')); const a = document.querySelector(`#ind-lista a[href="#${id}"]`); if (!a) return; a.classList.add('qui'); $('ind-qui').textContent = a.textContent; const box = document.querySelector('.indice'), r = a.getBoundingClientRect(), q = box.getBoundingClientRect(); if (box.scrollHeight > box.clientHeight + 4 && (r.top < q.top + 60 || r.bottom > q.bottom - 60)) box.scrollTop += r.top - q.top - q.height / 2; }
  $('ind-apri').addEventListener('click', () => $('ind-apri').setAttribute('aria-expanded', String($('ind-apri').getAttribute('aria-expanded') !== 'true')));
  $('ind-lista').addEventListener('click', (e) => { if (e.target.closest('a')) $('ind-apri').setAttribute('aria-expanded', 'false'); });
  /* un capitolo chiuso porta al codice */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return; const id = decodeURIComponent(a.getAttribute('href').slice(1)); if (id.startsWith('scena-') && D) { e.preventDefault(); return scheda(id.slice(6)); }
    if (!$(id)) { e.preventDefault(); voluto = id; $('cancello').scrollIntoView(); const c = $('acc-codice'); if (c && !$('accesso').classList.contains('nascosto')) c.focus({ preventScroll: true }); } else if (a.dataset.corso && D) corso(a.dataset.corso);
  });
  window.addEventListener('hashchange', () => { const id = decodeURIComponent(location.hash.slice(1)); if (D && id.startsWith('scena-')) scheda(id.slice(6)); });
  let voluto = location.hash.length > 1 ? decodeURIComponent(location.hash.slice(1)) : '';
  if (voluto && $(voluto)) voluto = '';

  /* ---------- la parte con il codice ---------- */
  async function file(n, aperto) { const r = await fetch('contenuti/' + n, { cache: 'no-cache' }); if (!r.ok) throw new Error(n); return aperto ? r.json() : new Uint8Array(await r.arrayBuffer()); }
  async function apriGuida() {
    const A = window.CVR && CVR.Accesso; if (!A || !A.accedi) return; $('caricamento').classList.remove('nascosto');
    try { await A.accedi(); } catch (e) { $('caricamento').textContent = 'Non riesco a controllare il codice. Verifica la rete e ricarica la pagina.'; return; }
    $('caricamento').classList.remove('nascosto'); $('caricamento').textContent = 'Apro la guida…';
    try {
      const p = A.scuola; if (p.guida) chiave = A.da64(p.guida); else { const g = await file('manuale.json', true), k = Object.keys(p.scene || {}).find((x) => g.chiavi[x]); if (!k) { $('caricamento').textContent = `Il codice di «${p.nome}» apre solo i cinque cantieri di base. Per leggere questa parte chiedi a Formedil Perugia di aggiornarlo.`; return; } chiave = await A.decifra(A.da64(p.scene[k]), A.da64(g.chiavi[k])); }
      D = JSON.parse(A.testo(await A.decifra(chiave, await file('manuale.bin'))));
    } catch (e) { $('caricamento').textContent = 'La guida non si è caricata. Controlla la rete e ricarica la pagina.'; console.error(e); return; }
    mie = new Set(A.scene); mostra(A.scuola.nome);
  }
  function mostra(scuola) {
    const c = $('cancello'); c.classList.add('aperto'); $('can-titolo').textContent = 'La guida è aperta'; c.querySelector('.can-dentro p').textContent = `Codice di ${scuola}. Da qui in poi trovi come preparare e condurre la lezione.`;
    c.insertAdjacentHTML('beforeend', `<div class="can-pdf"><button type="button" class="tasto pieno" id="b-pdf">Scarica la guida completa</button><span id="pdf-stato">PDF, ${D.pagine} pagine, ${D.mega} MB</span><button type="button" class="lieve" id="b-esci">Cambia codice</button></div>`);
    $('b-pdf').addEventListener('click', pdf); $('b-esci').addEventListener('click', (e) => { const b = e.currentTarget; if (b.dataset.si) return CVR.Accesso.esci(); b.dataset.si = '1'; b.textContent = 'Confermi? Servirà anche per giocare'; setTimeout(() => { delete b.dataset.si; b.textContent = 'Cambia codice'; }, 5000); });
    $('docente').innerHTML = Object.keys(D.parti).map((n) => `<div class="parte" id="p${n}">${D.parti[n]}</div>`).join(''); tutti('.ind .chiusa').forEach((x) => x.classList.remove('chiusa'));
    tutti('#docente [data-prova]').forEach((b) => b.addEventListener('click', () => prova(b.dataset.prova))); tutti('#docente [data-stampa]').forEach((b) => b.addEventListener('click', () => stampa($(b.dataset.stampa).innerHTML))); tutti('#docente .copia').forEach((b) => b.insertAdjacentHTML('afterend', '<p class="tasti"><button type="button" class="tasto" data-copia>Copia il testo</button></p>'));
    $('docente').addEventListener('click', (e) => { const b = e.target.closest('[data-copia]'); if (b) copia(b.closest('.tasti').previousElementSibling.textContent, b); });
    scaletta(); frase(); scene(); tabelle(); indice(); segni();
    if (voluto && voluto.startsWith('scena-')) { $('scene').scrollIntoView(); scheda(voluto.slice(6)); } else if (voluto && $(voluto)) $(voluto).scrollIntoView(); voluto = '';
  }
  async function pdf() {
    const b = $('b-pdf'), st = $('pdf-stato'), prima = st.textContent; b.disabled = true; st.textContent = 'Preparo il PDF…';
    try { const d = await CVR.Accesso.decifra(chiave, await file('manuale-pdf.bin')); scarica(new Blob([d], { type: 'application/pdf' }), 'Guida Cantiere VR.pdf'); st.textContent = 'Fatto: è nei tuoi scaricati.'; } catch (e) { st.textContent = 'Non riesco a scaricarlo. Controlla la rete e riprova.'; }
    b.disabled = false; setTimeout(() => { st.textContent = prima; }, 8000);
  }
  function scarica(blob, nome) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  async function copia(testo, b) {
    const prima = b.dataset.prima || (b.dataset.prima = b.textContent); let ok = true;
    try { await navigator.clipboard.writeText(testo); } catch (e) { const t = document.createElement('textarea'); t.value = testo; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); try { ok = document.execCommand('copy'); } catch (x) { ok = false; } t.remove(); }
    b.textContent = ok ? 'Copiato' : 'Non riesco a copiare: selezionalo'; setTimeout(() => { b.textContent = prima; }, 2500);
  }
  function stampa(html) {
    $('foglio-stampa').innerHTML = `<div class="st-testa"><img src="img/logo-formedil.png" alt="Formedil Perugia"><span>Cantiere VR, guida per chi insegna</span></div>${html}`; document.body.classList.add('stampa');
    const via = () => { document.body.classList.remove('stampa'); window.removeEventListener('afterprint', via); }; window.addEventListener('afterprint', via); const img = $('foglio-stampa').querySelector('img'), vai = () => setTimeout(() => window.print(), 60); if (img.complete) vai(); else { img.onload = vai; img.onerror = vai; }
  }

  /* ---------- la scaletta pronta ---------- */
  const ALTRO = { nome: 'La tua lezione', dove: 'Dopo la spiegazione e prima della prova pratica.', imposta: 'Comportamenti, partita facile alla prima volta.', obiettivo: 'Alla fine ogni persona trova almeno tre pericoli in una scena e dice il gesto che li evita.', apri: '«Entri in un cantiere dove puoi sbagliare senza farti male. Quando vedi qualcosa che non va, dimmi quale gesto manca.»', domanda: '«Domattina entri in un cantiere vero. Qual è la prima cosa che guardi?»', evita: 'Elencare i pericoli prima di giocare. Chi gioca deve cercarli.', tempo: '' };
  const numero = (nome) => { const s = Object.values(D.scene).find((x) => x.nome === nome) || (/^Piattaforma, modulo/.test(nome) ? D.scene.ple : null); return s ? s.n : 0; };
  const nomi = (l) => l.filter((k) => D.scene[k] && mie.has(k)).map((k) => D.scene[k].nome);
  function scelto() { const id = $('sc-corso').value; if (id !== 'altro') return D.corsi.find((c) => c.id === id); const v = $('sc-percorso').value, p = D.percorsi.find((x) => x.id === v), sc = $('sc-tipo').value === 'scuola'; return Object.assign({}, ALTRO, { id: 'altro', schema: sc ? 'scuola' : 'comportamenti', percorso: p ? p.id : '', k: p ? null : [v], imposta: sc ? 'Scuola.' : ALTRO.imposta, palestra: p ? `Dopo questo percorso apri ${esc(p.poi)}. In alternativa, ogni scheda ha la sua conversazione, sotto «Cambiare».` : D.scene[v] ? `Finita la partita apri la conversazione <b>${D.scene[v].conv[0][0]}</b>, ${esc(D.scene[v].conv[0][1])}. Bastano dieci minuti.` : '' }); }
  function corso(id) { const c = D.corsi.find((x) => x.id === id); if (!c) return; $('sc-corso').value = id; pieni(c); calcola(); }
  function pieni(c) { $('sc-persone').value = c.persone; $('sc-visori').value = c.visori; if (!$('sc-tempo').querySelector(`[value="${c.minuti}"]`)) $('sc-tempo').insertAdjacentHTML('beforeend', `<option value="${c.minuti}">${S.durata(c.minuti)}</option>`); $('sc-tempo').value = c.minuti; $('sc-inizio').value = c.inizio; $('sc-tipo').value = 'auto'; }
  let ultima = null;
  function calcola() {
    const c = scelto(), altro = c.id === 'altro'; $('sc-corso').closest('.modulo').querySelector('.sc-altro').hidden = !altro; const lista = c.percorso ? (D.percorsi.find((p) => p.id === c.percorso) || { l: [] }).l : c.k || [];
    let sc = c.scene && !c.percorso ? c.scene.slice() : c.scene && nomi(['ple']).length ? c.scene.slice() : nomi(lista); const manca = !sc.length || (c.id === 'organizza' && !mie.has('solaio')); if (manca) sc = ['una scena a tua scelta'];
    const tipo = $('sc-tipo').value, o = { persone: +$('sc-persone').value, visori: +$('sc-visori').value, minuti: +$('sc-tempo').value, inizio: $('sc-inizio').value || '09:00', schema: c.schema, scene: sc, tipo: tipo === 'auto' ? undefined : tipo }; if (!o.persone || !o.visori) return;
    const r = S.prepara(o), usate = [...new Set(r.righe.map((q) => q.scena).filter(Boolean))], una = r.visori === 1; ultima = { c, r, usate };
    const riga = (q) => { let t = `<b>${esc(q.titolo)}</b><br><span>${esc(q.testo)}</span>`; if (q.scena) t = `<b>${esc(q.titolo.split(' di ')[0])}. ${esc(q.scena)}</b><br><span>${numero(q.scena) ? `Scena ${numero(q.scena)}. ` : ''}${esc(q.chi)}</span>`; else if (q.tipo === 'parla' && q.titolo.startsWith('Conta')) t = `<b>Conta e parla</b><br><span>Tre numeri a confronto, le quattro domande, poi:</span> ${esc(c.domanda)}`; return `<tr class="${q.tipo}"><td>${q.da}</td><td>${q.min} min</td><td>${t}</td></tr>`; };
    const avvisi = r.avvisi.slice(); if (manca && c.percorso) avvisi.unshift('Le scene di questo percorso non sono tra quelle della tua scuola: scegline una dalla console.');
    $('sc-esito').innerHTML = `<h3>${esc(c.nome)}</h3><p class="somma">${r.persone === 1 ? 'Una persona' : r.persone + ' persone'}, ${una ? 'un visore' : r.visori + ' visori'}, dalle ${r.inizio} alle ${r.fine}. ${esc(r.nome)}. ${r.giocano >= r.persone ? 'Gioca tutto il gruppo.' : r.giocano === 1 ? 'Gioca una persona, le altre contano.' : `Giocano in ${r.giocano}, chi non gioca conta.`}</p>${avvisi.map((a) => `<p class="avviso-sc">${esc(a)}</p>`).join('')}
      <div class="testa"><p><b>Alla fine</b>${esc(c.obiettivo.replace(/^Alla fine /, '').replace(/^./, (x) => x.toUpperCase()))}</p><p><b>Dove nel corso</b>${esc(c.dove)}</p><p><b>Come imposti la console</b>${tipo === 'auto' ? c.imposta : esc(r.schema === 'scuola' ? 'Scuola.' : 'Comportamenti, ' + r.nome.charAt(0).toLowerCase() + r.nome.slice(1) + '.')}</p><p><b>Chi fa che cosa</b>${esc(r.ruoli)}</p></div>
      <p class="dire"><small>La frase con cui apri</small>${esc(c.apri)}</p><table class="orario"><tbody>${r.righe.map(riga).join('')}</tbody></table>
      ${c.palestra ? `<p class="attento"><b>Con la Palestra.</b> ${c.palestra}</p>` : ''}<p><b>Da evitare.</b> ${esc(c.evita)}</p>${c.tempo ? `<p><b>Se hai più tempo.</b> ${c.tempo}</p>` : ''}
      <h4>Da preparare</h4><ul class="spunta">${r.materiali.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>
      <h4>Per il progetto formativo</h4><blockquote class="copia">${esc(S.progetto(r, usate.map((n) => (numero(n) ? `${n} (${numero(n)})` : n))))}</blockquote><p class="tasti"><button type="button" class="tasto" data-copia>Copia il testo</button></p>
      <p class="tasti"><button type="button" class="tasto pieno" id="sc-stampa">Stampa la scaletta</button><button type="button" class="tasto" id="sc-copia">Copia la scaletta</button></p>`;
    $('sc-stampa').addEventListener('click', () => stampa($('sc-esito').innerHTML.replace('<h3>', '<h2>').replace('</h3>', '</h2>'))); $('sc-copia').addEventListener('click', (e) => copia(testuale(), e.currentTarget));
    ricorda('scaletta', { corso: $('sc-corso').value, percorso: $('sc-percorso').value, persone: o.persone, visori: o.visori, minuti: o.minuti, inizio: o.inizio, tipo });
  }
  function testuale() { const { c, r } = ultima; return [c.nome, `${r.persone} persone, ${r.visori} ${r.visori === 1 ? 'visore' : 'visori'}, ${S.durata(r.minuti)}. ${r.nome}.`, '', 'La frase con cui apri: ' + c.apri, ''].concat(r.righe.map((q) => `${q.da}  ${q.scena ? q.titolo.split(' di ')[0] + '. ' + q.scena + (numero(q.scena) ? ', scena ' + numero(q.scena) : '') + '. ' + q.chi : q.titolo + (q.titolo.startsWith('Conta') ? '. Poi: ' + c.domanda : '')} (${q.min} min)`), ['', c.palestra ? 'Con la Palestra: ' + nudo(c.palestra) : '', 'Da evitare: ' + c.evita, '', 'Da preparare:'], r.materiali.map((m) => '- ' + m)).join('\n'); }
  function scaletta() {
    const mieK = Object.keys(D.scene).filter((k) => mie.has(k)), pc = D.percorsi.filter((p) => nomi(p.l).length > 1); $('sc-percorso').innerHTML = `<optgroup label="Un percorso">${pc.map((p) => `<option value="${p.id}">${esc(p.nome)}</option>`).join('')}</optgroup><optgroup label="Una scena sola">${mieK.map((k) => `<option value="${k}">${esc(D.scene[k].nome)}</option>`).join('')}</optgroup>`;
    const m = ricorda('scaletta'); pieni(D.corsi[0]); if (m && (m.corso === 'altro' || D.corsi.some((c) => c.id === m.corso))) { $('sc-corso').value = m.corso; if (m.percorso) $('sc-percorso').value = m.percorso; $('sc-persone').value = m.persone; $('sc-visori').value = m.visori; $('sc-tempo').value = m.minuti; if (!$('sc-tempo').value) $('sc-tempo').value = 120; $('sc-inizio').value = m.inizio; $('sc-tipo').value = m.tipo || 'auto'; }
    $('sc-modulo').addEventListener('submit', (e) => e.preventDefault()); $('sc-modulo').addEventListener('input', (e) => { if (e.target.id === 'sc-corso') { const c = scelto(); if (c.id !== 'altro') pieni(c); } calcola(); }); $('sc-modulo').addEventListener('change', (e) => { if (e.target.type === 'number') { e.target.value = Math.min(+e.target.max, Math.max(1, Math.round(+e.target.value) || 1)); calcola(); } }); calcola();
  }

  /* ---------- la frase alla prova ---------- */
  const MOMENTO = /(?:^|[\s,;:«"(])(prima (?:di|che|del|della|dei|degli|delle|dell['’])|appena|quando|ogni volta che|dopo (?:aver|che|il|la|ogni)|mentre|finché|fino a quando|a ogni|all['’]inizio|alla fine)(?=[\s,]|$)/i;
  const GENERICHE = /\b(attent[oaie]|attenzione|sicurezza|prudenza|prudent[ei]|cautela|mi raccomando|occhio|buon senso|responsabil[ei]|con calma|dpi|le regole|le procedure|come si deve|per bene)\b/i;
  const PERSONA = /\b((?:sei|siete) (?:sempre|proprio|il solito|i soliti|un|una|dei|troppo|davvero|tutti|sempre i soliti) [a-zàèéìòù']+|distratt[oaie]|disattent[oaie]|sbadat[oaie]|incoscient[ei]|testard[oaie]|testone|pigr[oaie]|imbranat[oaie]|irresponsabil[ei]|incapac[ei]|ignorant[ei]|scem[oaie]|stupid[oaie]|matt[oaie]|pazz[oaie]|non impari|come al solito|il solito|sempre tu|bravo|brava|bravi|bravissim[oaie])\b/i;
  const GESTI = 'agganci|allacc|guard|controll|mett|togli|tolga|appoggi|spost|bagn|indoss|chiud|apri|apra|scend|sali|cammin|passa|fermat|ferma|spegn|stacc|legg|misur|lega|sollev|pieg|tieni|tenet|posa|posi|usa|usate|chiam|segnal|copri|mont|smont|blocc|azion|pulisc|puli|lavat|lava|bevi|bevet|esci|uscite|resta|abbass|alza|infil|stringi|stringet|prendi|prendet|porta|butta|svuot|raccog|raccol|innaff|aspett|taglia|gira|punta|scav|puntell|sgombr|liber|avvis|fissa|incastr|sciogl|sospend|cambia|metti|sistema|ripar|accend|soffia|aspira|inumid|protegg|transenn|recint'.split('|');
  /* il primo verbo che si può fotografare: non un nome (lo scavo, il taglio), non il verbo che dice il momento (quando sali, prima di salire) */
  function gestoIn(frase) {
    const w = frase.split(/([,;:.!?])|[^A-Za-zÀ-ú'’]+/).filter(Boolean), l = w.map(piano); let tempo = -9;
    for (let i = 0; i < l.length; i++) {
      if (/^[,;:.!?]$/.test(l[i])) { tempo = -9; continue; } if (/^(quando|mentre|appena|finche)$/.test(l[i])) tempo = i;
      if (l[i].length < 3 || !GESTI.some((x) => l[i].startsWith(x))) continue; const prima = l[i - 1] || '', fatto = /^(hai|ha|ho|avete|hanno|abbiamo|aver|averlo|averla)$/.test(prima);
      if (/(o|ura|ione|aggi|tore|tori)$/.test(l[i]) && l[i] !== 'misura' && !fatto) continue; if (/^(la|una|di|dalla|alla|della|il|un|lo|le|i|gli|delle|dei|sulla|nella)$/.test(prima) && /[aei]$/.test(l[i])) continue;
      if (/(are|ere|ire|arsi|ersi|irsi|arlo|arla|erlo|erla)$/.test(l[i]) && /^(di|prima|dopo|per|senza)$/.test(prima)) continue; if (/^(aver|averlo|averla)$/.test(prima)) continue;
      if (tempo >= 0 && i - tempo <= 5) { tempo = -9; continue; } const poi = l.slice(i + 1, i + 4).join(' '); if (/^(us|mett|tien|fa)/.test(l[i]) && /\b(attenzione|prudenza|cautela|dpi|buon senso)\b/.test(poi)) continue; if (/^us/.test(l[i]) && /\b(testa|cervello)\b/.test(poi)) continue;
      return w[i].toLowerCase();
    }
    return '';
  }
  function esamina(t) {
    const pulita = String(t || '').trim().replace(/\s+/g, ' '); if (!pulita) return null; const parole = pulita.split(' ').filter((x) => /[\wàèéìòù]/i.test(x)), out = [], m = MOMENTO.exec(pulita), g = GENERICHE.exec(pulita), p = PERSONA.exec(pulita), gesto = gestoIn(pulita);
    if (gesto) out.push(['si', `C'è un gesto che si può fotografare: «${gesto}».`]); else out.push(['no', g ? `«${g[1].toLowerCase()}» non si può fotografare. Che cosa fanno le mani, o i piedi?` : 'Non trovo un gesto. Che cosa fanno le mani, o i piedi?']);
    if (m) out.push(['si', `Dice quando: «${m[1].toLowerCase()}».`]); else out.push(['no', 'Manca il momento. Prova a cominciare con «Prima di…» oppure «Appena…».']);
    if (p) out.push(['no', `«${p[1].toLowerCase()}» parla della persona. Toglilo: resta il gesto.`]); else out.push(['si', 'Parla di quello che si fa, e lascia in pace la persona.']);
    if (gesto && g) out.push(['no', `«${g[1].toLowerCase()}» puoi toglierlo: il gesto basta da solo.`]);
    if (parole.length <= 22) out.push(['si', `Sta in un respiro: ${parole.length === 1 ? 'una parola' : parole.length + ' parole'}.`]); else out.push(['no', `Sono ${parole.length} parole. In un respiro ce ne sta una ventina: taglia.`]);
    if (/\b(perch[eé]|cos[iì]|altrimenti|se no|sennò|è quello che|serve a|servono a)\b|:/i.test(pulita)) out.push(['si', 'C\'è anche il motivo: chi ascolta sa a che cosa serve.']); else if (gesto && m) out.push(['neutro', 'Se vuoi aggiungi il motivo, in poche parole: «è quello che ti tiene».']);
    return out;
  }
  function frase() {
    const t = $('fr-testo'), fai = () => { const r = esamina(t.value); $('fr-esito').innerHTML = r ? r.map(([c, x]) => `<li class="${c}">${esc(x)}</li>`).join('') : ''; }; let attesa = 0;
    t.addEventListener('input', () => { clearTimeout(attesa); attesa = setTimeout(fai, 350); }); $('fr-modulo').addEventListener('submit', (e) => { e.preventDefault(); fai(); }); tutti('#prova-frase [data-frase]').forEach((b) => b.addEventListener('click', () => { t.value = b.dataset.frase; fai(); }));
  }

  /* ---------- le scene ---------- */
  const GRUPPI = { cantieri: 'Cantieri', infortuni: 'Infortuni', attrezzi: 'Attrezzi', macchine: 'Macchine', salute: 'Salute', emergenze: 'Emergenze' }; let trovate = [], aperta = '', url = {};
  const dipingi = (r) => tutti('img[data-foto]:not([src])', r).forEach((i) => { if (url[i.dataset.foto]) i.src = url[i.dataset.foto]; });
  async function foto() { if (FOTO) return FOTO; return (FOTO = (async () => { const d = await CVR.Accesso.decifra(chiave, await file('manuale-foto.bin')), n = new DataView(d.buffer, d.byteOffset).getUint32(0, true), t = JSON.parse(CVR.Accesso.testo(d.subarray(4, 4 + n))); Object.entries(t).forEach(([k, [i, l]]) => { url[k] = URL.createObjectURL(new Blob([d.subarray(4 + n + i, 4 + n + i + l)], { type: 'image/webp' })); }); dipingi(document); })().catch((e) => { FOTO = null; console.error(e); })); }
  const codice = (x) => { const m = /^(op|at|fl)[\s-]?(\d{1,3})$/i.exec(x.trim()); return m ? m[1].toUpperCase() + '-' + m[2].padStart(3, '0') : ''; };
  function filtra() {
    const x = $('tr-cerca').value.trim(), c = codice(x), q = piano(x).split(/\s+/).filter(Boolean), r = $('tr-rischio').value, g = $('tr-luogo').value, p = D.percorsi.find((y) => y.id === $('tr-percorso').value); let l = p ? p.l.slice() : D.ordine.slice(); if (r !== '') l = l.filter((k) => D.rischi[+r][1].includes(k)); if (g !== '') l = l.filter((k) => D.luoghi[+g][1].includes(k));
    if (/^\d{1,3}$/.test(x)) l = l.filter((k) => D.scene[k].n === Number(x)); else if (c) l = l.filter((k) => D.scene[k].schede.includes(c)).sort((a, b) => D.scene[b].schede.startsWith(c) - D.scene[a].schede.startsWith(c)); else if (q.length) l = l.filter((k) => { const y = piano(D.scene[k].cerca + ' ' + D.scene[k].schede); return q.every((z) => y.includes(z)); });
    trovate = l; $('tr-quante').textContent = l.length === D.ordine.length ? 'Tutte e ' + l.length + '.' : !l.length ? 'Nessuna scena con queste scelte: togline una.' : l.length === 1 ? 'Una scena.' : `${l.length} scene${p && !q.length && r === '' && g === '' ? ', in ordine. Dopo, nella Palestra: ' + p.poi : ''}.`;
    $('tr-carte').innerHTML = l.map((k) => { const s = D.scene[k]; return `<button type="button" class="carta-scena${mie.has(k) ? '' : ' altra'}" data-k="${k}"><img data-foto="${k}" alt="" width="760" height="475"><b><i>${s.n}</i> ${esc(s.nome)}</b><small>${GRUPPI[s.gruppo]}${mie.has(k) ? (s.scuola ? '' : ', solo Comportamenti') : ', non nella tua scuola'}</small></button>`; }).join(''); dipingi($('tr-carte'));
  }
  function scheda(k) {
    const s = D.scene[k]; if (!s) return; if (!trovate.includes(k)) trovate = D.ordine.slice(); aperta = k; foto(); const v = $('velo-scena'), i = trovate.indexOf(k);
    $('vs-corpo').innerHTML = s.html; if (!mie.has(k)) $('vs-corpo').querySelector('.dove').insertAdjacentHTML('afterend', '<p class="altra-nota">Questa scena non è tra quelle della tua scuola. Se ti serve, chiedila a Formedil Perugia.</p>'); dipingi(v);
    const g = $('vs-gioca'); g.classList.toggle('nascosto', !mie.has(k)); g.href = `index.html?c=${k}&sc=0`; tutti('.vs-tasti [data-vai]').forEach((b) => { b.disabled = !trovate[i + Number(b.dataset.vai)]; }); if (!v.open) v.showModal(); v.scrollTop = 0;
  }
  function scene() {
    ['tr-cerca', 'tr-rischio', 'tr-luogo', 'tr-percorso'].forEach((id) => $(id).addEventListener('input', filtra)); $('tr-carte').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) scheda(b.dataset.k); });
    tutti('.vs-tasti [data-vai]').forEach((b) => b.addEventListener('click', () => scheda(trovate[trovate.indexOf(aperta) + Number(b.dataset.vai)]))); filtra();
    const o = new IntersectionObserver((l) => { if (l.some((x) => x.isIntersecting)) { o.disconnect(); foto(); } }, { rootMargin: '900px' }); o.observe($('scene'));
  }
  /* tabelle lunghe: si filtrano con un numero, un codice o una parola */
  function tabelle() {
    tutti('#docente [data-filtra]').forEach((i) => { const sez = $(i.dataset.filtra), righe = tutti('.cercabile tbody tr', sez), niente = sez.querySelector('.niente-riga'), testi = righe.map((r) => piano(r.textContent));
      i.closest('form').addEventListener('submit', (e) => e.preventDefault());
      i.addEventListener('input', () => { const x = i.value.trim(), c = codice(x), q = piano(x).split(/\s+/).filter(Boolean), solo = /^\d{1,3}$/.test(x) && !/^[A-Z]/.test(righe[0].dataset.n) ? x : c; let n = 0; righe.forEach((r, y) => { const si = !q.length || (solo ? r.dataset.n === solo : q.every((z) => testi[y].includes(z))); r.hidden = !si; if (si) n++; }); niente.hidden = n > 0; sez.querySelector('.lunga-tab').scrollTop = 0; });
    });
  }
  tutti('dialog').forEach((v) => v.addEventListener('click', (e) => { if (e.target === v || e.target.closest('[data-chiudi]')) v.close(); }));

  /* ---------- la console di prova ---------- */
  const PASSI = [
    ['#schemi', 'Scegli Comportamenti', 'Chi entra per la prima volta in un cantiere deve imparare a vedere i pericoli.', (s) => s.schema === 'comportamenti'],
    ['#viste', 'Apri «Percorso per corso»', 'Non serve cercare le scene una per una.', (s) => s.vista === 'corso'],
    ['#vista-percorso', 'Scegli «16 ore primo ingresso»', 'Cinque scene, già in ordine.', (s) => s.percorso === 'c-16ore'],
    ['#come', 'Scegli «Partita facile»', 'Quasi nessuno ha mai messo un visore. Lascia otto minuti.', (s) => s.come === 'facile' && s.minuti === 8],
    ['.errore-mortale', 'Scegli «Caduta leggera»', 'Alla prima volta la caduta completa può dare fastidio.', (s) => s.vuoto === 'leggera'],
    ['#c-squadra', 'Dai un nome alla squadra', 'Per esempio «Gialli». Mai i nomi delle persone.', (s) => s.squadra && !/^squadra 1$/i.test(s.squadra)],
    ['.via', 'Rileggi il riquadro, poi premi «Apri sul Meta Quest»', 'Lavoro, durata, squadra, lingua: se li leggi ad alta voce ti accorgi degli errori.', null]
  ];
  const CASI = [
    { nome: 'La verifica dei preposti', t: 'Dodici preposti, aggiornamento. Hanno già giocato. Vuoi sapere quanti pericoli vedono davvero, senza che il gioco li aiuti.', via: { schema: 'comportamenti', cantiere: 'copertura', facile: 8, minutiFacile: 8 }, c: [[(s) => s.schema === 'comportamenti', 'Comportamenti: un preposto osserva chi lavora.', 'Un preposto osserva chi lavora: servono i Comportamenti.'], [(s) => s.come === 'completa', 'Partita completa: la verifica vuole tutto il giro.', 'La partita facile guida passo passo. Per una verifica serve quella completa.'], [(s) => s.come === 'completa' && s.livello !== 'Base', 'Livello più alto del Base: hanno già giocato.', 'Hanno già giocato: sali almeno al livello Intermedio.'], [(s) => s.come === 'completa' && s.modo === 'conferma', 'Risposte «Alla fine»: durante il giro nessun aiuto.', 'Guarda «Le risposte»: con «Alla fine» il gioco non aiuta durante il giro.']] },
    { nome: 'Domani salgono davvero', t: 'Otto persone al corso sulla piattaforma. Domani provano la macchina vera. Oggi devono imparare in che ordine si controlla, dall\'inizio.', via: { schema: 'comportamenti', cantiere: 'ponteggio', modulo: 3 }, c: [[(s) => s.schema === 'scuola', 'Scuola: si impara un lavoro, un passo alla volta.', 'Qui si impara una procedura: serve la Scuola.'], [(s) => s.lavoro === 'ple', 'Piattaforma: la macchina di domani.', 'La macchina di domani è la piattaforma: cercala, si chiama «Piattaforma (PLE)».'], [(s) => s.schema === 'scuola' && s.lavoro === 'ple' && s.modulo === 1, 'Modulo 1: prima si prepara, poi si sale.', 'I moduli sono quattro. Per cominciare dall\'inizio serve «1 · Prepara».']] },
    { nome: 'Mezz\'ora in baracca', t: 'Sei persone, mezz\'ora prima di cominciare. Oggi si lavora sul ponteggio. Una di loro soffre l\'altezza.', via: { schema: 'scuola', cantiere: 'tracce' }, c: [[(s) => s.schema === 'comportamenti', 'Comportamenti: si osserva il lavoro di oggi.', 'In mezz\'ora si osserva e si discute: servono i Comportamenti.'], [(s) => s.lavoro === 'ponteggio', '«Lavorare sul ponteggio»: la scena del lavoro di oggi.', 'Oggi si lavora sul ponteggio: scegli quella scena.'], [(s) => s.come === 'facile' && s.minuti === 5, 'Cinque minuti: restano venti minuti per parlare.', 'Con mezz\'ora serve la partita facile da 5 minuti, così resta il tempo per parlare.'], [(s) => s.vuoto !== 'completa', 'Caduta leggera o spenta: chi soffre l\'altezza gioca tranquillo.', 'Una persona soffre l\'altezza: non lasciare la caduta completa.']] }
  ];
  const AZIONI = { 'b-quest': 'Nella console vera, adesso la partita si apre nel visore acceso.', 'b-pc': 'Nella console vera la partita si apre qui, sul computer: ti muovi con il mouse e la tastiera.', 'b-qr': 'Nella console vera compare un QR: chi non gioca lo inquadra e segna le tacche dal telefono.', 'b-debrief': 'Nella console vera si apre il confronto fra visore, aula e valori veri.', 'b-regia': 'Nella console vera decidi tu chi fa il gesto sicuro al prossimo passaggio.', 'b-richiamo': 'Nella console vera compare il QR dei richiami a 7 e 30 giorni.', link: 'Nella console vera si apre in un\'altra pagina.' };
  const P = { q: null, tipo: '', n: 0 }; let fatte = new Set(ricorda('prove') || []);
  const segni = () => tutti('[data-prova]').forEach((b) => b.classList.toggle('risolta', fatte.has(b.dataset.prova)));
  async function quadro() {
    if (P.q) return P.q; const h = await (await fetch('index.html', { cache: 'no-cache' })).text(), d = new DOMParser().parseFromString(h, 'text/html'), m = d.getElementById('cruscotto'), segue = d.getElementById('velo-segui'); m.classList.remove('nascosto'); const f = document.createElement('iframe'); f.title = 'Console di prova';
    f.srcdoc = `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="css/stile.css${V}"><link rel="stylesheet" href="css/console.css${V}"><style>.chi-entra{display:none}.prova-qui{outline:4px solid #e8711a !important;outline-offset:7px;border-radius:14px}</style></head><body>${m.outerHTML}${segue ? segue.outerHTML : ''}<script>window.AFRAME={registerComponent(){},components:{}}<\/script>${['config', 'base', 'percorsi', 'guida-prova', 'console'].map((n) => `<script src="js/${n}.js${V}"><\/script>`).join('')}</body></html>`;
    $('pr-quadro').appendChild(f); await new Promise((ok) => { f.onload = ok; }); P.w = f.contentWindow; P.w.PROVA.avvia(D.indice, (che, id) => (che === 'cambio' ? cambio() : azione(id))); return (P.q = f);
  }
  const testa = (dove, titolo, che) => { $('pr-dove').textContent = dove; $('pr-titolo').textContent = titolo; $('pr-che').textContent = che; };
  function passo() { const p = PASSI[P.n]; testa(`Ti accompagno, ${P.n + 1} di ${PASSI.length}`, p[1], p[2]); P.w.PROVA.indica(p[0]); $('pr-fai').textContent = 'Mostrami dove'; }
  /* mentre si scrive il nome della squadra si aspetta che la parola sia finita */
  let penna = 0; function cambio() { clearTimeout(penna); if (P.tipo === 'guidata' && PASSI[P.n] && PASSI[P.n][0] === '#c-squadra') penna = setTimeout(avanza, 1000); else avanza(); }
  function avanza() { if (P.tipo === 'guidata' && P.n < PASSI.length) { const p = PASSI[P.n]; if (p[3] && p[3](P.w.PROVA.stato())) { P.n++; while (PASSI[P.n][3] && PASSI[P.n][3](P.w.PROVA.stato())) P.n++; passo(); } } else if (P.controllata) controlla(); }
  function azione(id) {
    const t = AZIONI[id] || AZIONI.link; if (P.tipo === 'guidata' && P.n === PASSI.length - 1 && id === 'b-quest') { P.n++; vinta('guidata'); testa('Fatto', 'La lezione di domani è pronta', t + ' Hai fatto le quattro scelte: che cosa, quale lavoro, come, chi.'); P.w.PROVA.indica(''); $('pr-fai').textContent = 'Prova un caso da solo'; return; }
    if (P.tipo !== 'guidata' && id === 'b-quest') return controlla(); $('pr-che').textContent = t;
  }
  function controlla() {
    const c = CASI[+P.tipo], s = P.w.PROVA.stato(), r = c.c.map(([f, si, no]) => (f(s) ? ['si', si] : ['no', no])), ok = r.every((x) => x[0] === 'si'); P.controllata = true; $('pr-esito').innerHTML = r.map(([k, x]) => `<li class="${k}">${esc(x)}</li>`).join('');
    if (ok) { vinta(P.tipo); testa('Risolto', c.nome, 'La partita è pronta: così la porteresti in aula.'); $('pr-fai').textContent = +P.tipo < CASI.length - 1 ? 'Il prossimo caso' : 'Finito: torna alla guida'; P.ok = true; } else { P.ok = false; testa('Un caso da risolvere', c.nome, c.t); $('pr-fai').textContent = 'Controlla'; }
  }
  function vinta(k) { fatte.add(String(k)); ricorda('prove', [...fatte]); segni(); }
  async function prova(tipo) {
    const v = $('velo-prova'); if (!v.open) v.showModal(); document.documentElement.style.overflow = 'hidden'; testa('', 'Preparo la console…', ''); $('pr-esito').innerHTML = ''; $('pr-fai').disabled = true;
    try { await quadro(); } catch (e) { testa('', 'La console di prova non si è caricata', 'Controlla la rete e riprova.'); console.error(e); return; }
    $('pr-fai').disabled = false; Object.assign(P, { tipo: String(tipo), n: 0, controllata: false, ok: false }); if (tipo === 'guidata') { P.w.PROVA.riparti(); passo(); } else { const c = CASI[+tipo]; P.w.PROVA.riparti(c.via); P.w.PROVA.indica(''); testa('Un caso da risolvere', c.nome, c.t); $('pr-fai').textContent = 'Controlla'; }
  }
  $('pr-fai').addEventListener('click', () => { if (P.tipo === 'guidata') { if (P.n >= PASSI.length) return prova('0'); return P.w.PROVA.indica(PASSI[P.n][0]); } if (!P.ok) return controlla(); if (+P.tipo < CASI.length - 1) prova(String(+P.tipo + 1)); else $('velo-prova').close(); });
  $('pr-chiudi').addEventListener('click', () => $('velo-prova').close()); $('velo-prova').addEventListener('close', () => { document.documentElement.style.overflow = ''; });

  window.CVR_GUIDA = { esamina, prova, get dati() { return D; }, get P() { return P; } };
  indice(); apriGuida();
})();
