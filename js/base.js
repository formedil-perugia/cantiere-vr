/* Cantiere VR · Ogni gesto conta
   Base: impostazioni, dati dal foglio, suoni, vibrazione. */
(function () {
  'use strict';
  const CVR = (window.CVR = window.CVR || {});
  CVR.VERSIONE = 'Prototipo 0.1 · 21/12/2026';

  /* ---------- impostazioni salvate sul dispositivo ---------- */
  const CHIAVE = 'cvr_impostazioni';
  CVR.impostazioni = {
    sessione: '', squadra: '', livello: 'Base', modalita: 'subito',
    mano: 'destra', posizione: 'piedi', scriptUrl: ''
  };
  CVR.leggiLocale = function (k, def) {
    try { const v = localStorage.getItem(k); return v === null ? def : JSON.parse(v); } catch (e) { return def; }
  };
  CVR.scriviLocale = function (k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
  };
  /* indirizzo dell'app web del Foglio «VR Ogni gesto conta - collegamenti e risultati»:
     vale per ogni computer e visore; dal cruscotto se ne può mettere un altro su un singolo dispositivo */
  CVR.URL_FOGLIO = 'https://script.google.com/macros/s/AKfycbzEE_gMBIo6Xgh0KBEvcD9CE-cjqEhMj3B55Bsuy-jMZQBuLmBPZC3AodruAVhmkDGxjA/exec';
  Object.assign(CVR.impostazioni, CVR.leggiLocale(CHIAVE, {}));
  if (!String(CVR.impostazioni.scriptUrl || '').trim()) CVR.impostazioni.scriptUrl = CVR.URL_FOGLIO;
  CVR.salvaImpostazioni = function () { CVR.scriviLocale(CHIAVE, CVR.impostazioni); };

  /* ---------- dati: copia interna, poi foglio Google se collegato ---------- */
  const ID_RE = /^(FL|AT|OP)-\d{3}-(4|5|NF|OB|DV|AV|R)\.\d+$/;
  CVR.Dati = {
    fonte: 'copia interna del gioco',
    aggiornato: '',
    d: null,
    async carica() {
      const r = await fetch('data/dati.json', { cache: 'no-cache' });
      this.d = await r.json();
      this.fonte = 'copia interna del gioco';
      this.aggiornato = this.d.versione || '';
      const url = (CVR.impostazioni.scriptUrl || '').trim();
      if (url) {
        try {
          const dal = await this.dalFoglio(url);
          this.d.collegamenti = dal.collegamenti;
          if (dal.frasi && dal.frasi.length) this.d.frasi = dal.frasi;
          Object.assign(this.d.righe, dal.righe || {});
          this.fonte = 'Foglio Google';
          this.aggiornato = (dal.aggiornato || '').slice(0, 16).replace('T', ' ');
        } catch (e) {
          this.fonte = 'copia interna (foglio non raggiungibile)';
        }
      }
      return this.d;
    },
    async dalFoglio(url) {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 7000);
      try {
        const r = await fetch(url + (url.includes('?') ? '&' : '?') + 'azione=dati', { signal: ctl.signal });
        const j = await r.json();
        if (!j.ok || !Array.isArray(j.collegamenti) || !j.collegamenti.length) throw new Error(j.errore || 'dati vuoti');
        return j;
      } finally { clearTimeout(t); }
    },
    colleg(id) {
      return (this.d.collegamenti || []).find((c) => String(c['ID elemento']).trim() === id) || null;
    },
    attivo(id) {
      const c = this.colleg(id);
      if (!c) return false;
      const a = String(c['Attivo'] || 'SÌ').trim().toUpperCase();
      return a !== 'NO';
    },
    campo(id, nome) { const c = this.colleg(id); return c ? String(c[nome] || '').trim() : ''; },
    riga(id) { return (this.d.righe || {})[id] || null; },
    /* un ID diventa il testo della riga; un testo libero resta com'è */
    testo(x) {
      x = String(x || '').trim();
      if (ID_RE.test(x)) { const r = this.riga(x); return r ? r.testo : x; }
      return x;
    },
    eId(x) { return ID_RE.test(String(x || '').trim()); },
    frasi(gruppo) {
      return (this.d.frasi || []).filter((f) => String(f['Gruppo']).trim().toLowerCase() === gruppo.toLowerCase());
    }
  };

  /* ---------- suoni sintetizzati (nessun file da scaricare) ---------- */
  CVR.Suoni = {
    ctx: null, vento: null,
    init() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        const n = this.ctx.sampleRate * 2, buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = buf.getChannelData(0);
        let b = 0;
        for (let i = 0; i < n; i++) { b = 0.985 * b + 0.015 * (Math.random() * 2 - 1); d[i] = b * 6; }
        const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
        const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520;
        const g = this.ctx.createGain(); g.gain.value = 0;
        src.connect(f); f.connect(g); g.connect(this.ctx.destination); src.start();
        this.vento = g;
      } catch (e) { this.ctx = null; }
    },
    tono(freq, dur, tipo, vol, ritardo) {
      if (!this.ctx) return;
      const t0 = this.ctx.currentTime + (ritardo || 0);
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = tipo || 'sine'; o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.18, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(this.ctx.destination); o.start(t0); o.stop(t0 + dur + 0.02);
    },
    clic() { this.tono(1250, 0.05, 'square', 0.05); },
    tacca() { this.tono(900, 0.07, 'triangle', 0.16); this.tono(1350, 0.06, 'triangle', 0.08, 0.05); },
    ok() { this.tono(660, 0.12, 'sine', 0.16); this.tono(990, 0.22, 'sine', 0.14, 0.1); },
    no() { this.tono(220, 0.25, 'sawtooth', 0.07); },
    trovato() { [523, 659, 784, 1047].forEach((f, i) => this.tono(f, 0.22, 'sine', 0.12, i * 0.07)); },
    aggancio() { this.tono(2400, 0.03, 'square', 0.08); this.tono(1800, 0.05, 'square', 0.06, 0.04); },
    impostaVento(altezza) {
      if (!this.vento || !this.ctx) return;
      const v = Math.max(0, Math.min(0.11, (altezza - 1.5) * 0.013));
      this.vento.gain.setTargetAtTime(v, this.ctx.currentTime, 0.6);
    }
  };

  /* ---------- vibrazione del controller ---------- */
  CVR.vibra = function (manoEl, intensita, ms) {
    try {
      const tc = manoEl && manoEl.components && manoEl.components['tracked-controls'];
      const gp = tc && tc.controller && tc.controller.gamepad;
      const h = gp && gp.hapticActuators && gp.hapticActuators[0];
      if (h && h.pulse) h.pulse(intensita || 0.5, ms || 40);
    } catch (e) { /* nessuna vibrazione disponibile */ }
  };


  /* ---------- ciclo per fotogramma (funziona anche dentro il visore) ---------- */
  const animazioni = new Set();
  CVR.tempo = 0; CVR.velocita = 1;
  CVR.anima = (fn) => animazioni.add(fn);
  AFRAME.registerComponent('cvr-motore', {
    tick(t, dt) {
      if (!CVR.pronto) return;
      dt = Math.min(dt || 16, 100) * (CVR.velocita || 1);
      CVR.tempo += dt;
      animazioni.forEach((fn) => { if (fn(dt, t) === false) animazioni.delete(fn); });
      CVR.aggiornaOperai(dt);
      if (CVR.Mov.rig) CVR.Mov.tick();
      CVR.aggiornaSegnali();
      CVR.aggiornaHover();
      if (CVR.Gioco.fase) CVR.Gioco.tick(CVR.tempo);
    }
  });

  CVR.mescola = function (a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  CVR.oggi = function () {
    const d = new Date(), p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  };
})();
