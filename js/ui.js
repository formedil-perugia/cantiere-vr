/* Cantiere VR · Ogni gesto conta
   Interfaccia nel visore: pannelli disegnati su canvas, pulsanti, cartellina, segnali, avvisi. */
(function () {
  'use strict';
  const CVR = window.CVR;
  const THREE = window.THREE;
  const COL = {
    arancio: '#E8711A', blu: '#1F3864', blu2: '#005BAA', testo: '#1d2024', grigio: '#6b7078',
    carta: '#ffffff', fondo: '#f4f6f9', verde: '#1e7a3c', rosso: '#b3261e', filetto: '#d5dae1'
  };
  CVR.COL = COL;
  const FONT = 'Montserrat, "Segoe UI", Roboto, Arial, sans-serif';

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function righeTesto(ctx, testo, larg) {
    const out = [];
    String(testo).split('\n').forEach((par) => {
      const parole = par.split(' ');
      let riga = '';
      parole.forEach((p) => {
        const prova = riga ? riga + ' ' + p : p;
        if (ctx.measureText(prova).width > larg && riga) { out.push(riga); riga = p; } else riga = prova;
      });
      out.push(riga);
    });
    return out;
  }

  /* ---------- pannello generico ---------- */
  class Pannello {
    constructor(o) {
      this.w = o.larghezza; this.h = o.altezza;
      this.W = o.px || 1024; this.H = Math.round(this.W * this.h / this.w);
      this.canvas = document.createElement('canvas'); this.canvas.width = this.W; this.canvas.height = this.H;
      this.ctx = this.canvas.getContext('2d');
      this.tex = new THREE.CanvasTexture(this.canvas);
      this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
      this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, fog: false, side: THREE.DoubleSide, depthTest: o.sopra ? false : true });
      this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(this.w, this.h), this.mat);
      if (o.sopra) this.mesh.renderOrder = 20;
      this.el = document.createElement('a-entity');
      this.el.classList.add('clic');
      this.el.setObject3D('mesh', this.mesh);
      (o.genitore || CVR.scena).appendChild(this.el);
      this.zone = []; this.hover = null; this.spec = null; this.ultimoClic = 0;
      this.el.addEventListener('click', (ev) => this.clic(ev));
      CVR.pannelli.add(this);
    }
    mostra(spec) { this.spec = spec; this.hover = null; this.disegna(); this.el.object3D.visible = true; this.el.classList.add('clic'); }
    nascondi() { this.el.object3D.visible = false; this.el.classList.remove('clic'); this.spec = null; }
    get visibile() { return this.el.object3D.visible && !!this.spec; }
    distruggi() { CVR.pannelli.delete(this); if (this.el.parentNode) this.el.parentNode.removeChild(this.el); this.tex.dispose(); this.mat.dispose(); }
    zonaDa(uv) {
      if (!uv) return null;
      const x = uv.x * this.W, y = (1 - uv.y) * this.H;
      return this.zone.find((z) => !z.disattivo && x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) || null;
    }
    clic(ev) {
      if (!this.visibile) return;
      const now = performance.now();
      if (now - this.ultimoClic < 280) return;
      const it = ev.detail && ev.detail.intersection;
      const z = this.zonaDa(it && it.uv);
      if (!z) return;
      this.ultimoClic = now;
      CVR.Suoni.clic();
      CVR.vibra(CVR.manoDominante, 0.45, 35);
      if (this.spec && this.spec.azione) this.spec.azione(z.id, z);
    }
    aggiornaHover(uv) {
      const z = this.zonaDa(uv);
      const id = z ? z.id : null;
      if (id !== this.hover) { this.hover = id; this.disegna(); if (id) CVR.vibra(CVR.manoDominante, 0.12, 12); }
    }
    disegna() {
      const s = this.spec; if (!s) return;
      const ctx = this.ctx, W = this.W, H = this.H;
      let scala = 1;
      for (let tent = 0; tent < 6; tent++) {
        const alto = this.layout(s, scala, false);
        if (alto <= H - 2) break;
        scala *= 0.92;
      }
      ctx.clearRect(0, 0, W, H);
      this.layout(s, scala, true);
      this.tex.needsUpdate = true;
    }
    /* disegna (o misura) i blocchi; restituisce l'altezza usata */
    layout(s, scala, disegna) {
      const ctx = this.ctx, W = this.W, H = this.H;
      const f = (s.corpo || W * 0.036) * scala;
      const pad = W * 0.055;
      const larg = W - pad * 2;
      if (disegna) {
        this.zone = [];
        ctx.save();
        rr(ctx, 4, 4, W - 8, H - 8, W * 0.03);
        ctx.fillStyle = s.sfondo || COL.carta; ctx.fill();
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(31,56,100,0.25)'; ctx.stroke();
        ctx.clip();
        ctx.fillStyle = s.colBarra || COL.arancio; ctx.fillRect(0, 0, W, f * 0.42);
        ctx.restore();
      }
      let y = f * 0.42 + pad * 0.75;
      for (const b of s.blocchi || []) {
        if (b.tipo === 'etichetta') {
          ctx.font = `700 ${f * 0.62}px ${FONT}`;
          if (disegna) { ctx.fillStyle = b.colore || COL.arancio; ctx.fillText(String(b.t).toUpperCase(), pad, y + f * 0.6); }
          y += f * 1.05;
        } else if (b.tipo === 'titolo') {
          ctx.font = `800 ${f * 1.32}px ${FONT}`;
          const rr2 = righeTesto(ctx, b.t, larg);
          rr2.forEach((r, i) => { if (disegna) { ctx.fillStyle = b.colore || COL.blu; ctx.fillText(r, pad, y + f * 1.2 + i * f * 1.5); } });
          y += rr2.length * f * 1.5 + f * 0.45;
        } else if (b.tipo === 'testo') {
          const fs = f * (b.dim || 1);
          ctx.font = `${b.peso || 500} ${fs}px ${FONT}`;
          const rr2 = righeTesto(ctx, b.t, larg - (b.rientro || 0));
          rr2.forEach((r, i) => { if (disegna) { ctx.fillStyle = b.colore || COL.testo; ctx.fillText(r, pad + (b.rientro || 0), y + fs * 1.05 + i * fs * 1.36); } });
          y += rr2.length * fs * 1.36 + fs * (b.dopo === undefined ? 0.5 : b.dopo);
        } else if (b.tipo === 'riga') {
          const fs = f * (b.dim || 1.04);
          ctx.font = `700 ${fs}px ${FONT}`;
          const rr2 = righeTesto(ctx, '«' + b.t + '»', larg - f * 1.4);
          const alto = rr2.length * fs * 1.36 + fs * 0.9 + (b.codice ? f * 1.2 : 0);
          if (disegna) {
            rr(ctx, pad, y, larg, alto, f * 0.35); ctx.fillStyle = b.sfondo || '#fdf1e7'; ctx.fill();
            ctx.fillStyle = b.bordo || COL.arancio; ctx.fillRect(pad, y, f * 0.32, alto);
            ctx.fillStyle = COL.blu;
            rr2.forEach((r, i) => ctx.fillText(r, pad + f * 0.9, y + fs * 1.2 + i * fs * 1.36));
            if (b.codice) { ctx.font = `600 ${f * 0.72}px ${FONT}`; ctx.fillStyle = COL.grigio; ctx.fillText(b.codice, pad + f * 0.9, y + alto - f * 0.5); }
          }
          y += alto + f * 0.55;
        } else if (b.tipo === 'esito') {
          const ok = b.ok; const fs = f * 0.98;
          ctx.font = `700 ${fs}px ${FONT}`;
          const rr2 = righeTesto(ctx, b.t, larg - f * 1.6);
          const alto = rr2.length * fs * 1.36 + fs * 0.7;
          if (disegna) {
            rr(ctx, pad, y, larg, alto, f * 0.35); ctx.fillStyle = ok ? '#e6f4ea' : (ok === false ? '#fce8e6' : COL.fondo); ctx.fill();
            ctx.fillStyle = ok ? COL.verde : (ok === false ? COL.rosso : COL.blu2);
            ctx.font = `800 ${fs * 1.1}px ${FONT}`; ctx.fillText(ok ? '✓' : (ok === false ? '✗' : 'i'), pad + f * 0.45, y + fs * 1.22);
            ctx.font = `700 ${fs}px ${FONT}`;
            rr2.forEach((r, i) => ctx.fillText(r, pad + f * 1.45, y + fs * 1.18 + i * fs * 1.36));
          }
          y += alto + f * 0.5;
        } else if (b.tipo === 'dati') {
          const fs = f * (b.dim || 0.92);
          b.coppie.forEach(([k, v, colore]) => {
            ctx.font = `600 ${fs}px ${FONT}`;
            const rr2 = righeTesto(ctx, k, larg * 0.62);
            if (disegna) {
              ctx.fillStyle = COL.grigio; rr2.forEach((r, i) => ctx.fillText(r, pad, y + fs * 1.05 + i * fs * 1.3));
              ctx.font = `800 ${fs * 1.02}px ${FONT}`; ctx.fillStyle = colore || COL.blu;
              const tw = ctx.measureText(String(v)).width; ctx.fillText(String(v), pad + larg - tw, y + fs * 1.05);
              ctx.fillStyle = COL.filetto; ctx.fillRect(pad, y + rr2.length * fs * 1.3 + fs * 0.25, larg, 2);
            }
            y += rr2.length * fs * 1.3 + fs * 0.55;
          });
          y += f * 0.3;
        } else if (b.tipo === 'tacche') {
          const fs = f * 0.95;
          const voci = [[CVR.t('Sicure'), b.s, COL.verde], [CVR.t('A rischio'), b.r, COL.rosso], ['N/A', b.na, COL.grigio]];
          const cw = larg / 3;
          voci.forEach(([nome, n, c], i) => {
            const x = pad + i * cw;
            if (disegna) {
              ctx.font = `600 ${fs * 0.72}px ${FONT}`; ctx.fillStyle = COL.grigio; ctx.fillText(nome.toUpperCase(), x, y + fs * 0.8);
              ctx.font = `800 ${fs * 1.25}px ${FONT}`; ctx.fillStyle = c;
              ctx.fillText(n > 0 ? 'I'.repeat(Math.min(n, 12)).split('').join(' ') : '–', x, y + fs * 2.2);
            }
          });
          y += fs * 2.8;
        } else if (b.tipo === 'barra') {
          const alto = f * 0.5;
          if (disegna) {
            rr(ctx, pad, y, larg, alto, alto / 2); ctx.fillStyle = COL.fondo; ctx.fill();
            const v = Math.max(0, Math.min(1, b.valore));
            if (v > 0) { rr(ctx, pad, y, Math.max(alto, larg * v), alto, alto / 2); ctx.fillStyle = b.colore || COL.arancio; ctx.fill(); }
          }
          y += alto + f * 0.6;
        } else if (b.tipo === 'distintivi') {
          // medaglie su due colonne: piene se conquistate, grigie se no
          const gap = f * 0.4, bw = (larg - gap) / 2, fs = f * (b.dim || 0.8);
          const h = fs * 3.15, nr = Math.ceil(b.voci.length / 2);
          b.voci.forEach((v, i) => {
            const x = pad + (i % 2) * (bw + gap), yy = y + Math.floor(i / 2) * (h + gap);
            if (!disegna) return;
            const ok = v.ok === true, attesa = v.ok === null;
            rr(ctx, x, yy, bw, h, f * 0.32); ctx.fillStyle = ok ? '#fff4e8' : COL.fondo; ctx.fill();
            ctx.lineWidth = ok ? 4 : 2; ctx.strokeStyle = ok ? COL.arancio : '#dde2e8'; ctx.stroke();
            const cx = x + fs * 1.45, cy = yy + h / 2, R = fs * 1.0;
            ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fillStyle = ok ? COL.arancio : '#cfd5dc'; ctx.fill();
            ctx.beginPath();
            for (let k = 0; k < 10; k++) {
              const a = -Math.PI / 2 + k * Math.PI / 5, rk = k % 2 ? R * 0.27 : R * 0.62;
              ctx[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rk, cy + Math.sin(a) * rk);
            }
            ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.fill();
            ctx.fillStyle = ok ? COL.blu : '#8a9099'; ctx.font = `800 ${fs}px ${FONT}`;
            const xt = x + fs * 2.85, lt = bw - fs * 3.15;
            ctx.fillText(righeTesto(ctx, v.nome, lt)[0], xt, yy + fs * 1.3);
            ctx.font = `500 ${fs * 0.74}px ${FONT}`; ctx.fillStyle = ok ? COL.testo : '#9aa0a6';
            righeTesto(ctx, attesa ? (v.attesa || v.come) : v.come, lt).slice(0, 2).forEach((r, k) => ctx.fillText(r, xt, yy + fs * 2.25 + k * fs * 0.92));
          });
          y += nr * (h + gap) + f * 0.25;
        } else if (b.tipo === 'spazio') {
          y += f * (b.h || 0.6);
        } else if (b.tipo === 'bottoni') {
          const n = b.colonne || 1, gap = f * 0.45;
          const bw = (larg - gap * (n - 1)) / n;
          const fs = f * (b.dim || 0.98);
          ctx.font = `700 ${fs}px ${FONT}`;
          let righeH = [];
          const blocchi = b.voci.map((v) => righeTesto(ctx, v.t, bw - f * 1.4));
          for (let i = 0; i < b.voci.length; i += n) {
            const gr = blocchi.slice(i, i + n);
            righeH.push(Math.max(...gr.map((l) => l.length)) * fs * 1.3 + fs * (b.alto || 1.25));
          }
          b.voci.forEach((v, i) => {
            const r = Math.floor(i / n), c = i % n;
            const x = pad + c * (bw + gap);
            const yy = y + righeH.slice(0, r).reduce((a, h) => a + h + gap, 0);
            const h = righeH[r];
            if (disegna) {
              const hov = this.hover === v.id && !v.disattivo;
              const stile = v.stile || 'opzione';
              let fondo = '#eef2f7', bordo = '#c9d3df', col = COL.blu;
              if (stile === 'primario') { fondo = COL.arancio; bordo = COL.arancio; col = '#fff'; }
              if (stile === 'sicura') { fondo = '#e6f4ea'; bordo = COL.verde; col = COL.verde; }
              if (stile === 'rischio') { fondo = '#fce8e6'; bordo = COL.rosso; col = COL.rosso; }
              if (stile === 'ferma') { fondo = COL.rosso; bordo = '#7d1712'; col = '#fff'; }
              if (stile === 'bene') { fondo = COL.verde; bordo = '#14532d'; col = '#fff'; }
              if (stile === 'na') { fondo = '#f1f3f4'; bordo = '#9aa0a6'; col = '#3c4043'; }
              if (v.sel) { fondo = COL.blu; bordo = COL.blu; col = '#fff'; }
              if (v.esito === true) { fondo = '#e6f4ea'; bordo = COL.verde; col = COL.verde; }
              if (v.esito === false) { fondo = '#fce8e6'; bordo = COL.rosso; col = COL.rosso; }
              if (v.disattivo) { fondo = '#f4f5f7'; bordo = '#e1e4e8'; col = '#a0a4ab'; }
              rr(ctx, x, yy, bw, h, f * 0.38);
              ctx.fillStyle = fondo; ctx.fill();
              ctx.lineWidth = hov ? 8 : 3; ctx.strokeStyle = hov ? COL.arancio : bordo; ctx.stroke();
              ctx.fillStyle = col; ctx.font = `700 ${fs}px ${FONT}`;
              const lin = blocchi[i];
              const y0 = yy + (h - lin.length * fs * 1.3) / 2 + fs * 0.98;
              lin.forEach((l, k) => {
                const tw = ctx.measureText(l).width;
                const xx = v.sinistra ? x + f * 0.7 : x + (bw - tw) / 2;
                ctx.fillText(l, xx, y0 + k * fs * 1.3);
              });
              this.zone.push({ id: v.id, x, y: yy, w: bw, h, disattivo: !!v.disattivo });
            }
          });
          y += righeH.reduce((a, h) => a + h, 0) + gap * (righeH.length - 1) + f * 0.55;
        }
      }
      if (s.piede) {
        ctx.font = `500 ${f * 0.62}px ${FONT}`;
        if (disegna) { ctx.fillStyle = COL.grigio; ctx.fillText(s.piede, pad, H - pad * 0.45); }
        y += f * 1.1;
      }
      return y + pad * 0.3;
    }
  }
  CVR.Pannello = Pannello;
  CVR.pannelli = new Set();

  /* ---------- pannello davanti agli occhi (resta fermo nel mondo) ---------- */
  /* fin dove è libera la vista verso un rettangolo (i suoi quattro angoli, in giro): 1 = fino in fondo, 0.5 = c'è qualcosa a metà strada.
     Guarda ogni triangolo una volta sola e lo ritaglia dentro la piramide occhi-rettangolo: non sfugge neanche un tubo sottile. Le persone non contano, si spostano */
  CVR.vistaLibera = function (da, angoli) {
    const radice = CVR.S && CVR.S.h && CVR.S.h.root; if (!radice) return 1;
    const inv = new THREE.Matrix4(), M = new THREE.Matrix4(), e = new THREE.Vector3(), C = [0, 1, 2, 3].map(() => new THREE.Vector3()), a = new THREE.Vector3(), b = new THREE.Vector3(), N = new THREE.Vector3(), sf = new THREE.Sphere(); let q = 1;
    const guarda = (o, mondo) => {
      const g = o.geometry, pos = g.attributes.position, ix = g.index; inv.copy(mondo).invert(); e.copy(da).applyMatrix4(inv); C.forEach((c, k) => c.copy(angoli[k]).applyMatrix4(inv));
      // profondità: 0 agli occhi, 1 sul rettangolo; quattro piani laterali, dentro è positivo
      N.crossVectors(a.subVectors(C[1], C[0]), b.subVectors(C[2], C[0])); const D = a.subVectors(C[0], e).dot(N); if (!D) return; const px = N.x / D, py = N.y / D, pz = N.z / D, cx = (C[0].x + C[2].x) / 2, cy = (C[0].y + C[2].y) / 2, cz = (C[0].z + C[2].z) / 2, L = [];
      for (let k = 0; k < 4; k++) { b.crossVectors(a.subVectors(C[k], e), N.subVectors(C[(k + 1) % 4], e)).normalize(); if (b.x * (cx - e.x) + b.y * (cy - e.y) + b.z * (cz - e.z) < 0) b.negate(); L.push([b.x, b.y, b.z]); }
      if (!g.boundingSphere) g.computeBoundingSphere(); sf.copy(g.boundingSphere); const ox = sf.center.x - e.x, oy = sf.center.y - e.y, oz = sf.center.z - e.z; if (L.some((l) => l[0] * ox + l[1] * oy + l[2] * oz < -sf.radius)) return;
      const n = ix ? ix.count : pos.count, A = pos.isInterleavedBufferAttribute ? null : pos.array, r = pos.itemSize, due = o.material.side === THREE.DoubleSide, verso = mondo.determinant() < 0 ? -1 : 1, T = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], leggi = (t, i) => { if (A && !pos.normalized) { t[0] = A[i * r] - e.x; t[1] = A[i * r + 1] - e.y; t[2] = A[i * r + 2] - e.z; } else { t[0] = pos.getX(i) - e.x; t[1] = pos.getY(i) - e.y; t[2] = pos.getZ(i) - e.z; } };
      giro: for (let i = 0; i + 2 < n; i += 3) {
        for (let k = 0; k < 3; k++) leggi(T[k], ix ? ix.getX(i + k) : i + k);
        const [u, v, w] = T, z0 = px * u[0] + py * u[1] + pz * u[2], z1 = px * v[0] + py * v[1] + pz * v[2], z2 = px * w[0] + py * w[1] + pz * w[2]; if ((z0 > q && z1 > q && z2 > q) || (z0 < 0.03 && z1 < 0.03 && z2 < 0.03)) continue;
        for (let k = 0; k < 4; k++) { const l = L[k]; if (l[0] * u[0] + l[1] * u[1] + l[2] * u[2] < 0 && l[0] * v[0] + l[1] * v[1] + l[2] * v[2] < 0 && l[0] * w[0] + l[1] * w[1] + l[2] * w[2] < 0) continue giro; }
        if (!due) { const x1 = v[0] - u[0], y1 = v[1] - u[1], k1 = v[2] - u[2], x2 = w[0] - u[0], y2 = w[1] - u[1], k2 = w[2] - u[2]; if (verso * ((y1 * k2 - k1 * y2) * u[0] + (k1 * x2 - x1 * k2) * u[1] + (x1 * y2 - y1 * x2) * u[2]) >= 0) continue; }   // faccia girata dall'altra parte: non si vede
        let P = [[u[0], u[1], u[2]], [v[0], v[1], v[2]], [w[0], w[1], w[2]]];
        for (let k = 0; k < 5 && P.length; k++) { const l = L[k], f = k < 4 ? (t) => l[0] * t[0] + l[1] * t[1] + l[2] * t[2] : (t) => px * t[0] + py * t[1] + pz * t[2] - 0.03, R = []; for (let m = 0; m < P.length; m++) { const c = P[m], d = P[(m + 1) % P.length], fc = f(c), fd = f(d); if (fc >= 0) R.push(c); if ((fc >= 0) !== (fd >= 0)) { const s = fc / (fc - fd); R.push([c[0] + (d[0] - c[0]) * s, c[1] + (d[1] - c[1]) * s, c[2] + (d[2] - c[2]) * s]); } } P = R; }
        for (const t of P) q = Math.min(q, px * t[0] + py * t[1] + pz * t[2]);
      }
    };
    radice.traverseVisible((o) => { const m = o.material; if (!o.isMesh || o.isSkinnedMesh || !m || Array.isArray(m) || m.visible === false || m.side === THREE.BackSide || (m.transparent && m.opacity < 0.5) || !o.geometry.attributes.position) return;
      if (o.isInstancedMesh) for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, M); guarda(o, M.premultiply(o.matrixWorld).clone()); } else guarda(o, o.matrixWorld); });
    return Math.max(0, q);
  };
  /* gli angoli del pannello messo a distanza d davanti a p, girato verso chi guarda */
  const angoliDi = (pann, p, dir, d, k, alzata) => { const c = p.clone().addScaledVector(dir, d), lato = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(pann.w * k / 2), su = pann.h * k / 2; c.y = p.y + (alzata || -0.08) * k; return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => c.clone().addScaledVector(lato, a).add(new THREE.Vector3(0, b * su, 0))); };
  /* fra più posti di lato allo sguardo sceglie il primo libero, o il più libero */
  CVR.angoloLibero = function (pann, distanza, alzata, angoli) {
    const cam = CVR.camera.object3D, p = cam.getWorldPosition(new THREE.Vector3()), dir = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.getWorldQuaternion(new THREE.Quaternion())); dir.y = 0; if (dir.lengthSq() < 1e-4) dir.set(0, 0, -1); dir.normalize(); let m = angoli[0], mq = -1;
    for (const a of angoli) { const q = CVR.vistaLibera(p, angoliDi(pann, p, dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a), distanza, 1, alzata)); if (q > mq + 0.03) { mq = q; m = a; } if (q > 0.97) break; }
    return m;
  };
  CVR.davanti = function (pann, distanza, alzata, angolo, verso) {
    const cam = CVR.camera.object3D;
    const p = new THREE.Vector3(); cam.getWorldPosition(p);
    // di solito davanti allo sguardo; con «verso» accanto a un punto del cantiere (per esempio chi parla)
    const dir = verso ? verso.clone().sub(p) : new THREE.Vector3(0, 0, -1).applyQuaternion(cam.getWorldQuaternion(new THREE.Quaternion()));
    dir.y = 0; if (dir.lengthSq() < 1e-4) dir.set(0, 0, -1); dir.normalize();
    if (angolo) dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), angolo);   // a lato, per lasciare in vista chi parla
    let d = distanza || 1.15;
    // se davanti c'è un muro o il tetto, il pannello si avvicina (e si rimpicciolisce) per non finirci dentro
    if (CVR.S && CVR.S.ostacoli) {
      const rc = new THREE.Raycaster(p.clone(), dir.clone(), 0, d + 0.15);
      const hit = rc.intersectObjects(CVR.S.ostacoli, false)[0];
      if (hit) d = Math.max(0.5, hit.distance - 0.12);
    }
    // lo stesso se c'è una macchina, un vetro o un tubo: il pannello si legge sempre, e a chi guarda sembra grande uguale
    if (pann.mat.depthTest && pann.w) {
      const q = CVR.vistaLibera(p, angoliDi(pann, p, dir, d, d / (distanza || 1.15), alzata));
      if (q < 1) d = Math.max(0.4, d * q - 0.03);
    }
    pann.el.object3D.scale.setScalar(d / (distanza || 1.15));
    const pos = p.clone().add(dir.multiplyScalar(d));
    pos.y = p.y + (alzata || -0.08) * d / (distanza || 1.15);
    const o = pann.el.object3D;
    o.position.copy(pos);
    o.lookAt(p.x, pos.y, p.z);
  };

  /* ---------- avviso breve ---------- */
  CVR.avviso = function (testo, ok, ms) {
    if (!CVR._avviso) CVR._avviso = new Pannello({ larghezza: 0.62, altezza: 0.17, px: 900, sopra: true });
    const a = CVR._avviso;
    a.mostra({ corpo: 42, blocchi: [{ tipo: 'esito', ok: ok, t: testo }] });
    a.el.classList.remove('clic');
    CVR.davanti(a, 1.0, -0.36);
    clearTimeout(CVR._avvisoT);
    CVR._avvisoT = setTimeout(() => a.nascondi(), ms || 2200);
  };
  CVR.togliAvviso = function () { clearTimeout(CVR._avvisoT); if (CVR._avviso) CVR._avviso.nascondi(); };

  /* ---------- segnale cliccabile (scale, aggancio, punti) ---------- */
  class Segnale {
    constructor(o) {
      this.p = new Pannello({ larghezza: o.larghezza || 0.62, altezza: o.altezza || 0.2, px: 620, genitore: o.genitore });
      this.p.mostra({
        corpo: 36, colBarra: o.colore || COL.blu2,
        blocchi: [{ tipo: 'bottoni', voci: [{ id: 'vai', t: o.testo, stile: 'primario' }], alto: 0.9 }],
        azione: () => o.azione && o.azione()
      });
      this.el = this.p.el; this.azione = () => o.azione && o.azione();
      this.el.object3D.position.copy(o.pos);
      this.billboard = o.billboard !== false;
      CVR.segnali.add(this);
    }
    mostra(v) { if (v) { this.p.el.object3D.visible = true; this.p.el.classList.add('clic'); } else { this.p.el.object3D.visible = false; this.p.el.classList.remove('clic'); } }
    testo(t) { this.p.spec.blocchi[0].voci[0].t = t; this.p.disegna(); }
  }
  CVR.Segnale = Segnale;
  CVR.segnali = new Set();
  const tmpV = new THREE.Vector3(), tmpW = new THREE.Vector3();
  CVR.aggiornaSegnali = function () {
    if (!CVR.camera) return;
    CVR.camera.object3D.getWorldPosition(tmpV);
    CVR.segnali.forEach((s) => {
      if (!s.billboard || !s.el.object3D.visible) return;
      const o = s.el.object3D; o.getWorldPosition(tmpW); o.lookAt(tmpV.x, tmpW.y, tmpV.z);
    });
    CVR.seguiAvviso();
  };
  /* l'avviso breve segue con calma lo sguardo finché resta visibile */
  const tmpQ = new THREE.Quaternion(), tmpD = new THREE.Vector3(), tmpT = new THREE.Vector3();
  CVR.seguiAvviso = function () {
    const a = CVR._avviso;
    if (!a || !a.visibile) return;
    const cam = CVR.camera.object3D;
    cam.getWorldPosition(tmpV);
    tmpD.set(0, 0, -1).applyQuaternion(cam.getWorldQuaternion(tmpQ));
    tmpD.y = 0; if (tmpD.lengthSq() < 1e-4) return; tmpD.normalize();
    const o = a.el.object3D, s = o.scale.x || 1;
    // con un pannello aperto l'avviso scende sotto il pannello, così non lo copre
    const alz = CVR.Gioco && CVR.Gioco.pannelloAperto ? 0.62 : 0.36;
    tmpT.copy(tmpV).addScaledVector(tmpD, 1.0 * s); tmpT.y = tmpV.y - alz * s;
    if (o.position.distanceTo(tmpT) > 1.5) o.position.copy(tmpT); else o.position.lerp(tmpT, 0.06);
    o.lookAt(tmpV.x, o.position.y, tmpV.z);
  };
  /* chi sta accanto a un oggetto può averne la zona da puntare, invisibile, fra la mano e la cartellina: il clic andava all'oggetto
     (un falso allarme) invece che al pulsante acceso. Se il raggio tocca un pulsante di un pannello aperto, il clic è del pannello. */
  CVR.pulsanteAcceso = function () {
    const rc = CVR.raggioAttivo && CVR.raggioAttivo(), G = CVR.Gioco; if (!rc || !G) return null;
    return [G.C, G.tasti, G.P].filter((p) => p && p.visibile && p.hover).map((p) => ({ p, it: rc.getIntersection(p.el) })).filter((x) => x.it).sort((a, b) => a.it.distance - b.it.distance)[0] || null;
  };
  CVR.clicAiPannelli = function () {
    CVR.scena.addEventListener('click', (e) => {
      // il raggio manda ogni clic due volte, a sé stesso e all'oggetto toccato: conta solo il secondo
      if (!e.detail || !e.detail.cursorEl || !e.detail.intersection) return;
      const x = CVR.pulsanteAcceso(); if (!x || x.p.el === e.target) return;
      e.stopPropagation(); x.p.clic({ detail: { intersection: x.it } });
    }, true);
  };
  CVR.aggiornaHover = function () {
    const rc = CVR.raggioAttivo && CVR.raggioAttivo();
    CVR.pannelli.forEach((p) => {
      if (!p.visibile) return;
      let uv = null;
      if (rc) { const it = rc.getIntersection(p.el); if (it) uv = it.uv; }
      p.aggiornaHover(uv);
    });
  };
})();
