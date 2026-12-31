/* Cantiere VR · La scaletta pronta: da persone, visori e minuti alla lezione organizzata, con i turni e gli orari.
   La usano la pagina della guida e il PDF: i tempi sono gli stessi. I testi per ogni corso stanno nella parte con il codice. */
(function (radice) {
  'use strict';
  /* gioco: minuti nel visore; cambio: togliere, pulire, consegnare, far partire */
  const TIPI = {
    completa: { nome: 'Partita completa, livello Base', gioco: 13, cambio: 4, schema: 'comportamenti' },
    facile8: { nome: 'Partita facile da 8 minuti', gioco: 8, cambio: 3, schema: 'comportamenti' },
    facile5: { nome: 'Partita facile da 5 minuti', gioco: 5, cambio: 3, schema: 'comportamenti' },
    scuola: { nome: 'Scuola', gioco: 8, cambio: 4, schema: 'scuola' }
  };
  const ora = (m) => { const x = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); };
  const minuti = (h) => { const p = String(h || '09:00').split(':').map(Number); return (p[0] || 0) * 60 + (p[1] || 0); };
  const durata = (m) => { const h = Math.floor(m / 60), r = m % 60; return !h ? r + ' minuti' : (h === 1 ? '1 ora' : h + ' ore') + (r ? ' e ' + r + ' minuti' : ''); };
  /* quanto serve perché tutti giochino una volta, senza apertura e discussione */
  const tempoTutti = (persone, visori, tipo) => { const t = TIPI[tipo]; return Math.ceil(persone / visori) * (t.gioco + t.cambio); };

  function ruoli(persone, visori) {
    const q = persone / visori;
    if (visori === 1) return 'Una persona gioca, una le sta accanto. Le altre contano dal telefono, guardando la TV.';
    if (q <= 2.5) return 'A coppie: una persona gioca, l\'altra le sta accanto e conta le tacche. Poi si scambiano.';
    return `${visori} squadre da ${Math.floor(q)}${q % 1 ? ' o ' + Math.ceil(q) : ''} persone, una per visore. In ogni squadra una persona gioca, una le sta accanto, le altre contano e preparano le due frasi.`;
  }

  /* o: { persone, visori, minuti, inizio, tipo: 'auto' | uno dei TIPI, schema: 'comportamenti' | 'scuola', scene: [nomi], pranzo } */
  function prepara(o) {
    const persone = Math.max(1, Math.min(30, Math.round(o.persone) || 1)), visori = Math.max(1, Math.min(persone, Math.round(o.visori) || 1)), T = Math.max(20, Math.round(o.minuti) || 60), scene = (o.scene || []).filter(Boolean), avvisi = [];
    const apertura = T <= 25 ? 3 : T <= 35 ? 5 : 10, chiusura = T <= 25 ? 2 : 5, discussione0 = T <= 25 ? 5 : T <= 35 ? 7 : T < 75 ? 10 : 15, nPause = T >= 210 ? 2 : T >= 130 ? 1 : 0, fisso = apertura + chiusura + discussione0, disp = T - fisso - nPause * 10;
    const passo = (k) => TIPI[k].gioco + TIPI[k].cambio, turniMax = (k) => Math.max(0, Math.floor(disp / passo(k))), perTutti = Math.ceil(persone / visori), q = persone / visori;
    let tipo = o.tipo && TIPI[o.tipo] ? o.tipo : null;
    if (!tipo) { const l = o.schema === 'scuola' ? ['scuola'] : ['completa', 'facile8', 'facile5']; tipo = l.find((k) => turniMax(k) >= perTutti) || l[l.length - 1]; }
    const t = TIPI[tipo], massimo = turniMax(tipo), cicli = massimo >= perTutti ? Math.min(3, Math.max(1, Math.floor(massimo / perTutti))) : 1, turni = massimo >= perTutti ? cicli * perTutti : massimo, giocano = Math.min(persone, turni * visori);
    if (!turni) avvisi.push('In questo tempo non entra nemmeno un turno: allunga la lezione o scegli una partita più corta.');
    else if (giocano < persone) avvisi.push(`In questo tempo ${giocano === 1 ? 'gioca una persona' : 'giocano ' + giocano + ' persone'} su ${persone}. Le altre contano e discutono: è metà del lavoro. Per far giocare ogni persona servono ${durata(perTutti * passo(tipo) + fisso)}, oppure più visori.`);
    if (cicli > 1) avvisi.push(`C'è tempo per giocare ${cicli === 2 ? 'due' : 'tre'} volte a testa.`);
    if (t.gioco > 8 && visori === 1 && persone > 8) avvisi.push('Con un visore solo e una partita lunga chi guarda aspetta molto: valuta la partita facile.');

    let m = minuti(o.inizio), pranzo = o.pranzo !== false && m < 13 * 60 && m + T > 13 * 60 + 15, avanzo = T - fisso - turni * passo(tipo), daPausa = 0, pause = nPause; const righe = [], inizio = m;
    const metti = (dur, tipoRiga, titolo, testo, altro) => { righe.push(Object.assign({ da: ora(m), a: ora(m + dur), min: dur, tipo: tipoRiga, titolo, testo }, altro || {})); m += dur; daPausa = tipoRiga === 'pausa' ? 0 : daPausa + dur; };
    metti(apertura, 'apri', 'Apri', 'La frase d\'apertura, il patto, le regole del visore, chi gioca e chi conta. Non anticipare i pericoli.');
    for (let i = 0; i < turni; i++) {
      if (pranzo && m + passo(tipo) > 13 * 60) {
        const att = 13 * 60 - m; if (att >= 5 && avanzo >= att) { avanzo -= att; metti(att, 'parla', 'Primi numeri', 'Confrontate le tacche fatte finora.'); }
        metti(14 * 60 - m, 'pausa', 'Pausa pranzo', 'Visori in carica.', { pranzo: true }); pranzo = false; pause = Math.max(0, pause - 1);
      } else if (pause && daPausa >= 70 && avanzo >= 10) { avanzo -= 10; pause -= 1; metti(10, 'pausa', 'Pausa', 'Visori in carica, mascherine pulite.'); }
      const n = (i % perTutti) + 1;
      metti(passo(tipo), 'gioca', `Turno ${i + 1} di ${turni}`, `${t.gioco} minuti nel visore, ${t.cambio} per il cambio.`, { scena: scene.length ? scene[i % scene.length] : '', chi: visori === 1 ? `Gioca la persona ${n}` : perTutti === 1 ? 'Gioca tutto il gruppo' : `Gioca la persona ${n} di ogni ${q <= 2.5 ? 'coppia' : 'squadra'}` });
    }
    const piu = Math.min(10, Math.floor(avanzo / 5) * 5), discussione = discussione0 + piu; avanzo -= piu;
    if (pranzo && m + discussione + chiusura > 13 * 60 + 15) { metti(14 * 60 - m, 'pausa', 'Pausa pranzo', 'Visori in carica.', { pranzo: true }); pranzo = false; }
    const scorta = turni && avanzo >= 5 ? Math.min(15, Math.floor(avanzo / 5) * 5) : 0; if (scorta) { metti(scorta, 'gioca', 'Tempo di scorta', 'Serve per i ritardi. Se avanza, rivedete insieme la scena più difficile.'); avanzo -= scorta; }
    metti(discussione, 'parla', 'Conta e parla', 'Tre numeri a confronto, poi le quattro domande.');
    metti(chiusura, 'torna', 'Torna in cantiere', 'L\'impegno «Quando… allora…» e il QR dei richiami a 7 e 30 giorni.');
    if (turni && avanzo >= 10) avvisi.push(`Restano ${durata(Math.floor(avanzo / 5) * 5)} liberi: usali per la prova pratica o per la Scuola della stessa scena.`);
    const copie = Math.max(1, Math.ceil((persone - visori) / 2)), fogliRuoli = visori === 1 ? 1 : visori, richiami = Math.ceil(persone / 4);
    return { persone, visori, minuti: T, inizio: ora(inizio), fine: ora(m), tipo, nome: t.nome, schema: t.schema, turni, cicli, giocano, discussione, ruoli: ruoli(persone, visori), righe, avvisi, nelVisore: turni * t.gioco,
      materiali: [visori === 1 ? 'Un visore carico, con il caricatore' : `${visori} visori carichi, con i caricatori`, `${persone} copriviso, oppure salviette per pulire a ogni cambio`, 'Computer e TV, con lo stesso codice sessione del visore', `Le due pagine della scheda con la check list: ${Math.ceil(persone / 2)} ${persone < 3 ? 'copia' : 'copie, una ogni due persone'}`, `Check list per chi non usa il telefono: ${copie} ${copie === 1 ? 'foglio' : 'fogli'}, due per foglio`, `Carte dei ruoli: ${fogliRuoli} ${fogliRuoli === 1 ? 'foglio' : 'fogli, uno per squadra'}`, `Richiami a 7 e 30 giorni: ${richiami} ${richiami === 1 ? 'foglio' : 'fogli'}, quattro biglietti per foglio`, `«Vedo, conto, parlo»: ${persone} ${persone === 1 ? 'foglio' : 'fogli, uno a testa'}`] };
  }
  /* il testo da mettere nel progetto formativo */
  const progetto = (s, scene) => `Esercitazione in realtà virtuale con il Cantiere VR «Ogni gesto conta» di Formedil Perugia. Metodologia didattica attiva (Accordo Stato-Regioni 17 aprile 2025, rep. 59/CSR, parte IV, punto 2.4). Durata ${durata(s.minuti)}, ${s.persone} partecipanti, ${s.visori} ${s.visori === 1 ? 'visore' : 'visori'}. ${scene.length > 1 ? 'Scene' : 'Scena'}: ${scene.join('; ')}. Svolgimento: ${s.nome.charAt(0).toLowerCase() + s.nome.slice(1)}, osservazione guidata da parte dell'aula, discussione finale. L'esercitazione non sostituisce la prova pratica.`;
  const E = { TIPI, prepara, tempoTutti, durata, ora, progetto };
  if (typeof module !== 'undefined' && module.exports) module.exports = E; else radice.CVR_SCALETTA = E;
})(typeof window !== 'undefined' ? window : this);
