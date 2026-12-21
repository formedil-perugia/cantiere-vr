/* Cantiere VR · Ogni gesto conta
   Operai stilizzati e animati: camminata, aggancio del cordino, sottogola, lavoro in ginocchio.
   Nessun nome: si osserva il gesto, non la persona. */
(function () {
  'use strict';
  const CVR = window.CVR;
  const THREE = window.THREE;

  const ASPETTI = [
    { casco: 0xf2c200, gilet: 0xe8711a, maglia: 0x2e4a7a, pant: 0x2b2f36, pelle: 0xd9a27c },
    { casco: 0xe8711a, gilet: 0xcddc39, maglia: 0x56626c, pant: 0x3b3f46, pelle: 0xb57b55 },
    { casco: 0xf2c200, gilet: 0xcddc39, maglia: 0x34495e, pant: 0x26292e, pelle: 0xe2b590 },
    { casco: 0xe8711a, gilet: 0xe8711a, maglia: 0x6b4f3a, pant: 0x2f3338, pelle: 0x8d5b3c }
  ];
  const mats = {};
  function mat(c) { return mats[c] || (mats[c] = new THREE.MeshLambertMaterial({ color: c })); }
  const G = {
    torso: new THREE.BoxGeometry(0.42, 0.58, 0.24),
    striscia: new THREE.BoxGeometry(0.43, 0.04, 0.245),
    testa: new THREE.SphereGeometry(0.105, 12, 10),
    casco: new THREE.SphereGeometry(0.128, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    tesa: new THREE.CylinderGeometry(0.15, 0.15, 0.015, 16),
    braccio: new THREE.BoxGeometry(0.085, 0.29, 0.085),
    mano: new THREE.SphereGeometry(0.045, 8, 6),
    coscia: new THREE.BoxGeometry(0.13, 0.44, 0.14),
    stinco: new THREE.BoxGeometry(0.12, 0.44, 0.13),
    scarpa: new THREE.BoxGeometry(0.13, 0.09, 0.26),
    cinghia: new THREE.BoxGeometry(0.05, 0.6, 0.02),
    cintura: new THREE.BoxGeometry(0.44, 0.05, 0.26),
    sottogola: new THREE.TorusGeometry(0.088, 0.013, 6, 16, Math.PI),
    laccio: new THREE.BoxGeometry(0.022, 0.17, 0.022),
    rotolo: new THREE.TorusGeometry(0.1, 0.026, 6, 14),
    cordino: new THREE.CylinderGeometry(0.024, 0.024, 1, 6, 1, true),
    secchio: new THREE.CylinderGeometry(0.13, 0.11, 0.26, 10),
    ombra: new THREE.CircleGeometry(0.38, 16)
  };
  const matOmbra = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false });
  const matCordino = new THREE.MeshLambertMaterial({ color: 0xf2c200, emissive: 0x403000 });

  function pezzo(geo, m, x, y, z, genitore) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); genitore.add(o); return o; }
  function perno(x, y, z, genitore) { const g = new THREE.Group(); g.position.set(x, y, z); genitore.add(g); return g; }

  class Operaio {
    constructor(o) {
      const a = ASPETTI[(o.aspetto || 0) % ASPETTI.length];
      this.g = new THREE.Group();
      this.anca = perno(0, 0.95, 0, this.g);
      const torso = pezzo(G.torso, mat(a.gilet), 0, 0.31, 0, this.anca);
      pezzo(G.striscia, mat(0xdfe3e6), 0, 0.12, 0, torso); pezzo(G.striscia, mat(0xdfe3e6), 0, -0.02, 0, torso);
      // imbracatura
      this.imbrac = new THREE.Group(); this.anca.add(this.imbrac);
      [-0.1, 0.1].forEach((x) => { pezzo(G.cinghia, mat(0x1d1f22), x, 0.33, 0.125, this.imbrac); pezzo(G.cinghia, mat(0x1d1f22), x, 0.33, -0.125, this.imbrac); });
      pezzo(G.cintura, mat(0x1d1f22), 0, 0.05, 0, this.imbrac);
      this.imbrac.visible = !!o.imbracatura;
      // testa e casco
      this.collo = perno(0, 0.66, 0, this.anca);
      pezzo(G.testa, mat(a.pelle), 0, 0.1, 0, this.collo);
      const casco = pezzo(G.casco, mat(a.casco), 0, 0.14, 0, this.collo);
      pezzo(G.tesa, mat(a.casco), 0, 0.142, 0.015, this.collo);
      this.sottogolaChiuso = pezzo(G.sottogola, mat(0x222222), 0, 0.13, 0.0, this.collo);
      this.sottogolaChiuso.rotation.set(0, Math.PI / 2, Math.PI);
      this.lacci = new THREE.Group(); this.collo.add(this.lacci);
      [-0.115, 0.115].forEach((x) => { const l = pezzo(G.laccio, mat(0x111111), x, 0.03, 0.02, this.lacci); l.rotation.z = x > 0 ? 0.3 : -0.3; });
      this.casco = casco;
      // braccia
      this.spalle = [-0.26, 0.26].map((x) => {
        const s = perno(x, 0.55, 0, this.anca);
        pezzo(G.braccio, mat(a.maglia), 0, -0.14, 0, s);
        const gomito = perno(0, -0.29, 0, s);
        pezzo(G.braccio, mat(a.maglia), 0, -0.13, 0, gomito);
        const mano = pezzo(G.mano, mat(a.pelle), 0, -0.29, 0, gomito);
        return { s, gomito, mano };
      });
      // gambe
      this.gambe = [-0.11, 0.11].map((x) => {
        const s = perno(x, 0, 0, this.anca);
        pezzo(G.coscia, mat(a.pant), 0, -0.22, 0, s);
        const g = perno(0, -0.44, 0, s);
        pezzo(G.stinco, mat(a.pant), 0, -0.22, 0, g);
        pezzo(G.scarpa, mat(0x3a2a1c), 0, -0.46, 0.05, g);
        return { s, g };
      });
      // cordino: arrotolato sulla spalla oppure teso verso la linea vita
      this.rotolo = pezzo(G.rotolo, matCordino, -0.2, 0.62, 0.02, this.anca);
      this.rotolo.rotation.y = Math.PI / 2;
      this.rotolo.visible = !!o.imbracatura;
      this.cordino = new THREE.Mesh(G.cordino, matCordino); this.cordino.visible = false;
      CVR.scena.object3D.add(this.cordino);
      // ombra a terra
      this.ombra = new THREE.Mesh(G.ombra, matOmbra); this.ombra.rotation.x = -Math.PI / 2; this.ombra.position.y = 0.02; this.g.add(this.ombra);
      this.secchio = pezzo(G.secchio, mat(0x3a3d42), 0, -0.13, 0, this.spalle[1].mano); this.secchio.visible = false;

      this.g.position.copy(o.pos || new THREE.Vector3());
      this.g.rotation.y = o.direzione || 0;
      CVR.scena.object3D.add(this.g);
      this.passi = []; this.fase = 0; this.posa = o.posa || 'fermo'; this.tPosa = 0;
      this.agganciato = false;
      this.impostaSottogola(o.sottogola !== false);
      this.tLavoro = Math.random() * 10;
    }
    impostaSottogola(chiuso) { this.sottogola = chiuso; this.sottogolaChiuso.visible = chiuso; this.lacci.visible = !chiuso; }
    aggancia(v) {
      this.agganciato = v; this.cordino.visible = v; this.rotolo.visible = !v && this.imbrac.visible;
    }
    mostra(v) { this.g.visible = v; if (!v) { this.cordino.visible = false; } }
    distruggi() { CVR.scena.object3D.remove(this.g); CVR.scena.object3D.remove(this.cordino); }
    sequenza(passi) { this.passi = passi.slice(); this.attuale = null; }
    get libero() { return !this.attuale && !this.passi.length; }

    /* punto della linea vita più vicino al dorso dell'operaio */
    puntoLinea(p) {
      const S = CVR.S;
      const seg = p.z > 0.9 ? S.lineaAccesso : S.lineaVita;
      const ab = seg.b.clone().sub(seg.a);
      const t = Math.max(0, Math.min(1, p.clone().sub(seg.a).dot(ab) / ab.lengthSq()));
      return seg.a.clone().add(ab.multiplyScalar(t));
    }
    aggiorna(dt) {
      const s = dt / 1000;
      // esecuzione dei passi
      if (!this.attuale && this.passi.length) { this.attuale = this.passi.shift(); this.attuale.t = 0; if (this.attuale.inizio) this.attuale.inizio(this); }
      const p = this.attuale;
      let cammina = false;
      if (p) {
        p.t += s;
        if (p.tipo === 'vai') {
          const pos = this.g.position, d = p.a.clone().sub(pos);
          const dist = d.length(), passo = (p.vel || 1.1) * s;
          if (dist <= passo) { pos.copy(p.a); this.attuale = null; if (p.fine) p.fine(this); }
          else {
            pos.add(d.multiplyScalar(passo / dist)); cammina = true;
            const dir = p.a.clone().sub(pos); dir.y = 0;
            if (dir.lengthSq() > 1e-4) this.ruotaVerso(Math.atan2(dir.x, dir.z), s);
          }
          this.posa = 'cammina';
        } else if (p.tipo === 'posa') {
          this.posa = p.posa;
          if (p.verso !== undefined) this.ruotaVerso(p.verso, s);
          if (p.meta && !p.fatto && p.t >= p.dur / 2) { p.fatto = true; p.meta(this); }
          if (p.t >= p.dur) { this.attuale = null; if (p.fine) p.fine(this); }
        } else if (p.tipo === 'chiama') { this.attuale = null; p.fn(this); }
      } else if (this.posa === 'cammina') this.posa = 'fermo';
      this.anima(s, cammina);
      // cordino teso verso la linea vita
      if (this.agganciato && this.g.visible) {
        const dorso = new THREE.Vector3(0, 1.38, -0.14).applyMatrix4(this.g.matrixWorld);
        const lv = this.puntoLinea(dorso);
        const len = dorso.distanceTo(lv);
        this.cordino.position.copy(dorso).add(lv).multiplyScalar(0.5);
        this.cordino.scale.set(1, len, 1);
        this.cordino.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), lv.clone().sub(dorso).normalize());
        this.cordino.visible = true;
      }
    }
    ruotaVerso(ang, s) {
      let d = ang - this.g.rotation.y;
      while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      this.g.rotation.y += d * Math.min(1, s * 7);
    }
    anima(s, cammina) {
      this.fase += s * (cammina ? 7.5 : 0);
      this.tLavoro += s;
      const [sx, dx] = this.spalle, [gs, gd] = this.gambe;
      const sw = Math.sin(this.fase);
      // valori di base
      let anca = 0.95, sxR = 0, dxR = 0, sxG = -0.15, dxG = -0.15, sxZ = 0.06, dxZ = -0.06, gsR = 0, gdR = 0, gsK = 0, gdK = 0, busto = 0;
      if (this.posa === 'cammina') {
        gsR = sw * 0.5; gdR = -sw * 0.5; gsK = Math.max(0, -sw) * 0.7; gdK = Math.max(0, sw) * 0.7;
        sxR = -sw * 0.45; dxR = sw * 0.45; anca = 0.95 + Math.abs(Math.cos(this.fase)) * 0.025;
      } else if (this.posa === 'aggancia') {
        dxR = -2.5; dxG = -0.2; dxZ = -0.15; busto = 0.05;
      } else if (this.posa === 'sottogola') {
        sxR = -2.2; dxR = -2.2; sxG = -1.9; dxG = -1.9; sxZ = 0.45; dxZ = -0.45;
      } else if (this.posa === 'ginocchio') {
        anca = 0.55; gsR = -1.45; gsK = 1.5; gdR = -0.2; gdK = 1.55; busto = 0.25;
        dxR = -0.9 + Math.sin(this.tLavoro * 3) * 0.25; dxG = -0.6; sxR = -0.4;
      } else if (this.posa === 'lavoro') {
        dxR = -1.35 + Math.sin(this.tLavoro * 4) * 0.35; dxG = -0.5; sxR = -0.2;
      } else if (this.posa === 'appoggia') {
        anca = 0.82; busto = 0.45; dxR = -0.6; sxR = -0.3; gsK = 0.35; gdK = 0.35; gsR = -0.25; gdR = -0.25;
      } else if (this.posa === 'passo') {
        gsR = -0.8; gsK = 0.9; dxR = -0.6; sxR = -0.3;
      }
      const k = Math.min(1, s * 10);
      const lerp = (o, prop, v) => { o[prop] += (v - o[prop]) * k; };
      lerp(this.anca.position, 'y', anca); lerp(this.anca.rotation, 'x', busto);
      lerp(sx.s.rotation, 'x', sxR); lerp(dx.s.rotation, 'x', dxR);
      lerp(sx.gomito.rotation, 'x', sxG); lerp(dx.gomito.rotation, 'x', dxG);
      lerp(sx.s.rotation, 'z', sxZ); lerp(dx.s.rotation, 'z', dxZ);
      lerp(gs.s.rotation, 'x', gsR); lerp(gd.s.rotation, 'x', gdR);
      lerp(gs.g.rotation, 'x', gsK); lerp(gd.g.rotation, 'x', gdK);
    }
  }
  CVR.Operaio = Operaio;
  CVR.operai = new Set();
  CVR.nuovoOperaio = function (o) { const op = new Operaio(o); CVR.operai.add(op); return op; };
  CVR.togliOperaio = function (op) { op.distruggi(); CVR.operai.delete(op); };
  CVR.aggiornaOperai = function (dt) { CVR.operai.forEach((op) => { if (op.g.visible) op.aggiorna(dt); }); };
})();
