// Die Stadt als Raster aus Zellen mit festen Höhenstufen. Baut Kaiplatten, Kanalwände, Treppen und Brücken
// als wenige zusammengefasste Meshes, legt die Kollision an und verwaltet die Gezeiten der drei Viertel.
// Zellzeichen und Höhen siehe layouts.js (R2.city).
import * as THREE from 'three';

export const LV = { F: 0.6, C: 1.6, L: 3.4, H: 5.2 };
export const TIDE = { ebb: 1.3, flood: 4.0 };
export const BASE = 0.3;
const RAMP = {
  n: [0, 'C', 'L'], e: [1, 'C', 'L'], s: [2, 'C', 'L'], w: [3, 'C', 'L'],
  1: [0, 'L', 'H'], 2: [1, 'L', 'H'], 3: [2, 'L', 'H'], 4: [3, 'L', 'H'],
  5: [0, 'C', 'H'], 6: [1, 'C', 'H'], 7: [2, 'C', 'H'], 8: [3, 'C', 'H'],
};
const KIND = { H: 'H', B: 'H', K: 'H', W: 'H', A: 'H', Z: 'H', X: 'H', L: 'L', C: 'C', P: 'C', U: 'C', Y: 'C', F: 'F' };
// Richtungen: 0 Nord (−z), 1 Ost (+x), 2 Süd (+z), 3 West (−x)
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const WATERY = new Set(['C', 'P', 'U', 'Y', 'F', 'L']);
const QNAMES = { A: 'Speicherviertel', B: 'Kranhafen', C: 'Fischmarkt' };

export class City {
  constructor(R, def) {
    this.R = R; this.def = def;
    this.S = def.cell; this.x0 = def.x0; this.z0 = def.z0;
    this.rows = def.rows; this.nr = this.rows.length; this.nc = this.rows[0].length;
    this.cells = [];
    for (let r = 0; r < this.nr; r++) for (let c = 0; c < this.nc; c++) {
      const t = this.rows[r][c];
      const q = def.overrides?.[`${c},${r}`] || (c <= 11 ? 'A' : r <= 12 ? 'C' : 'B');
      const cell = { c, r, t, q, ramp: null, solid: t === 'W' || t === 'A' || t === 'X' };
      if (RAMP[t]) { const [d, lo, hi] = RAMP[t]; cell.ramp = { d, lo: LV[lo], hi: LV[hi] }; cell.top = LV[lo]; }
      else if (t !== '.') cell.top = LV[KIND[t]];
      cell.watery = !!cell.ramp || WATERY.has(t);
      this.cells.push(cell);
    }
    // Gezeiten je Viertel: Ziel und aktueller Pegel
    const st = R.save.tides || (R.save.tides = { ...def.initial });
    this.tide = st;
    this.levels = {}; this.target = {};
    for (const q of ['A', 'B', 'C']) this.levels[q] = this.target[q] = TIDE[st[q]];
    this.waterMeshes = {}; this.gates = [];
  }
  static qname(q) { return QNAMES[q]; }

  cell(c, r) { return c >= 0 && r >= 0 && c < this.nc && r < this.nr ? this.cells[r * this.nc + c] : null; }
  at(x, z) { return this.cell(Math.floor((x - this.x0) / this.S), Math.floor((z - this.z0) / this.S)); }
  center(c, r) { return { x: this.x0 + (c + 0.5) * this.S, z: this.z0 + (r + 0.5) * this.S }; }
  inside(x, z) { return x >= this.x0 && z >= this.z0 && x < this.x0 + this.nc * this.S && z < this.z0 + this.nr * this.S; }

  // Höhe der begehbaren Fläche (Treppen interpoliert), null außerhalb
  topAt(x, z) {
    const k = this.at(x, z); if (!k || k.t === '.') return null;
    if (!k.ramp) return k.top;
    const { x: cx, z: cz } = this.center(k.c, k.r);
    const [dx, dz] = DIRS[k.ramp.d];
    const u = ((x - cx) * dx + (z - cz) * dz) / this.S + 0.5;     // 0 unten, 1 oben
    return k.ramp.lo + (k.ramp.hi - k.ramp.lo) * Math.min(1, Math.max(0, u));
  }
  level(q) { return this.levels[q]; }
  // Tintenpegel an einer Stelle, falls dort Tinte über dem Boden steht
  waterAt(x, z) {
    const k = this.at(x, z); if (!k || !k.watery) return null;
    const L = this.levels[k.q], top = this.topAt(x, z);
    return L > top ? L : null;
  }

  // ---------------- Aufbau ----------------
  build(mats) {
    const R = this.R, S = this.S;
    const buf = {};
    const B = name => buf[name] || (buf[name] = { p: [], n: [], u: [] });
    // Viereck mit Weltkoordinaten-UV (Draufsicht: x/z, Wand: entlang/y)
    const quad = (name, a, b, c, d, nrm, uvMode, uvScale = 0.25) => {
      const o = B(name);
      for (const v of [a, b, c, a, c, d]) {
        o.p.push(v[0], v[1], v[2]); o.n.push(nrm[0], nrm[1], nrm[2]);
        if (uvMode === 'top') o.u.push(v[0] * 0.5, v[2] * 0.5);   // Pflaster: 2 m je Kachel
        else if (uvMode === 'x') o.u.push(v[0] * uvScale, v[1] * uvScale);
        else o.u.push(v[2] * uvScale, v[1] * uvScale);
      }
    };
    const topMat = k => k.t === 'P' || k.t === 'F' ? 'mud' : k.t === 'C' || k.t === 'U' || k.t === 'Y' ? 'bed' : k.t === 'L' ? 'low' : 'top';
    // Höhe einer Zelle an ihrer Kante in Richtung d (für Wände)
    const edgeH = (k, d) => {
      if (!k || k.t === '.') return BASE;
      if (!k.ramp) return k.top;
      if (d === k.ramp.d) return k.ramp.hi;
      return k.ramp.lo;
    };
    const wall = (c, r, d, y0, y1) => {
      if (y1 - y0 < 0.01) return;
      const x0 = this.x0 + c * S, z0 = this.z0 + r * S, x1 = x0 + S, z1 = z0 + S;
      if (d === 0) quad('wall', [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], 'x');
      if (d === 2) quad('wall', [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], 'x');
      if (d === 1) quad('wall', [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], 'z');
      if (d === 3) quad('wall', [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], 'z');
    };
    const cols = [];
    for (const k of this.cells) {
      if (k.t === '.') continue;
      const x0 = this.x0 + k.c * S, z0 = this.z0 + k.r * S, x1 = x0 + S, z1 = z0 + S;
      if (!k.ramp) {
        const y = k.top;
        quad(topMat(k), [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], 'top');
        for (let d = 0; d < 4; d++) {
          const n = this.cell(k.c + DIRS[d][0], k.r + DIRS[d][1]);
          const nh = n ? edgeH(n, (d + 2) % 4) : BASE;
          if (nh < y) wall(k.c, k.r, d, nh, y);
        }
      } else this.buildStair(k, quad, edgeH);
    }
    // Kollision: je Zeile Läufe gleicher Höhe zu einem Quader zusammenfassen
    for (let r = 0; r < this.nr; r++) {
      let c = 0;
      while (c < this.nc) {
        const k = this.cell(c, r);
        if (k.t === '.' || k.ramp) { c++; continue; }
        let e = c; while (e + 1 < this.nc) { const n = this.cell(e + 1, r); if (n.t === '.' || n.ramp || n.top !== k.top) break; e++; }
        const cx = this.x0 + (c + e + 1) / 2 * S, cz = this.z0 + (r + 0.5) * S;
        const col = R.box(cx, cz, (e - c + 1) * S / 2, S / 2, BASE - 2, k.top, 0, k.t === 'P' || k.t === 'F' ? 'mud' : 'stone');
        col.city = true;
        c = e + 1;
      }
    }
    // Brücken über Kanalzellen (Deck auf Kaihöhe) und Tunneldecken
    for (const k of this.cells) {
      if (k.t !== 'Y' && k.t !== 'U') continue;
      const { x, z } = this.center(k.c, k.r);
      const ew = this.cell(k.c - 1, k.r)?.top === LV.H && this.cell(k.c + 1, k.r)?.top === LV.H;   // Brücke spannt Ost-West
      if (k.t === 'Y') {
        const deck = new THREE.Mesh(new THREE.BoxGeometry(ew ? S : 5, 0.5, ew ? 5 : S), mats.top); deck.position.set(x, LV.H - 0.25, z); R.add(deck); deck.castShadow = deck.receiveShadow = true;
        // gemauerter Bogen unter dem Deck
        const arch = new THREE.Mesh(this.archGeo(ew ? S : 5, ew ? 5 : S, ew), mats.wall); arch.position.set(x, LV.H - 0.5, z); R.add(arch); arch.castShadow = true;
        for (const s of [-1, 1]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(ew ? S : 0.3, 0.9, ew ? 0.3 : S), mats.wall);
          rail.position.set(x + (ew ? 0 : s * 2.35), LV.H + 0.45, z + (ew ? s * 2.35 : 0)); R.add(rail); rail.castShadow = true;
          R.box(rail.position.x, rail.position.z, ew ? S / 2 : 0.15, ew ? 0.15 : S / 2, LV.H, LV.H + 0.9);
        }
        const c1 = R.box(x, z, ew ? S / 2 : 2.5, ew ? 2.5 : S / 2, LV.H - 0.5, LV.H); c1.bridge = true;
      } else {
        const roof = new THREE.Mesh(new THREE.BoxGeometry(S, 0.6, S), mats.wall); roof.position.set(x, LV.H - 0.3, z); R.add(roof);
        const c1 = R.box(x, z, S / 2, S / 2, LV.H - 0.6, LV.H + 10); c1.roof = true;
      }
    }
    // Meshes erzeugen
    const matOf = { top: mats.top, low: mats.low, bed: mats.bed, mud: mats.mud, wall: mats.wall, step: mats.step };
    for (const [name, o] of Object.entries(buf)) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, matOf[name]); m.receiveShadow = true; m.castShadow = name === 'wall' || name === 'step';
      m.name = 'city_' + name; R.add(m);
    }
    this.buildWater(mats);
    this.buildGates(mats);
  }

  // Treppe als Stufen; seitliche Wangen dort, wo der Nachbar tiefer liegt; Rampe für die Kollision
  buildStair(k, quad, edgeH) {
    const R = this.R, S = this.S, { d, lo, hi } = k.ramp;
    const x0 = this.x0 + k.c * S, z0 = this.z0 + k.r * S;
    const n = Math.max(3, Math.round((hi - lo) / 0.3)), rise = (hi - lo) / n, run = S / n;
    // lokale Achsen: u entlang der Steigung (0 unten), v quer (0..S)
    const P = (u, v, y) => {
      if (d === 0) return [x0 + v, y, z0 + S - u];
      if (d === 2) return [x0 + S - v, y, z0 + u];
      if (d === 1) return [x0 + u, y, z0 + S - v];
      return [x0 + S - u, y, z0 + v];
    };
    const fw = DIRS[d], nUp = [0, 1, 0], nFront = [-fw[0], 0, -fw[1]];
    for (let i = 0; i < n; i++) {
      const y = lo + rise * (i + 1), u0 = i * run, u1 = (i + 1) * run;
      quad('step', P(u0, 0, y), P(u0, S, y), P(u1, S, y), P(u1, 0, y), nUp, 'top');
      quad('step', P(u0, 0, y - rise), P(u0, S, y - rise), P(u0, S, y), P(u0, 0, y), nFront, d % 2 ? 'z' : 'x');
    }
    // Wangen an den Seiten
    const sides = [[(d + 3) % 4, 0], [(d + 1) % 4, S]];
    for (const [sd, v] of sides) {
      const nb = this.cell(k.c + DIRS[sd][0], k.r + DIRS[sd][1]);
      const nh = nb ? edgeH(nb, (sd + 2) % 4) : BASE;
      const nrm = [DIRS[sd][0], 0, DIRS[sd][1]];
      const guard = [];
      for (let i = 0; i < n; i++) {
        const y = lo + rise * (i + 1);
        if (nh >= y) continue;
        const a = P(i * run, v, nh), b = P((i + 1) * run, v, nh), c = P((i + 1) * run, v, y), e = P(i * run, v, y);
        // Wicklung nach außen
        const cross = (b[0] - a[0]) * nrm[2] - (b[2] - a[2]) * nrm[0];
        if (cross > 0) quad('wall', a, b, c, e, nrm, sd % 2 ? 'z' : 'x'); else quad('wall', b, a, e, c, nrm, sd % 2 ? 'z' : 'x');
        guard.push(i);
      }
      // Kollision: niedrige Mauern in 8 Abschnitten verhindern das seitliche Hineinlaufen unter die Treppe
      if (nh < hi - 0.3) {
        const segs = 8;
        for (let s = 0; s < segs; s++) {
          const uMid = (s + 0.5) / segs * S, yTop = lo + (hi - lo) * (s + 1) / segs;
          if (yTop <= nh + 0.05) continue;
          const p = P(uMid, v === 0 ? 0.12 : S - 0.12, 0);
          const along = d % 2 === 0;
          const c = R.box(p[0], p[2], along ? 0.12 : S / segs / 2, along ? S / segs / 2 : 0.12, nh - 0.5, yTop);
          c.guard = true;
        }
      }
    }
    // Rampe für die Kollision. Rampenrahmen: lz von −hz (yA) bis +hz (yB) entlang der lokalen z-Achse.
    const { x, z } = this.center(k.c, k.r);
    const yaw = [Math.PI, Math.PI / 2, 0, -Math.PI / 2][d];   // (sin yaw, cos yaw) zeigt bergauf
    const c = { type: 'ramp', x, z, hx: S / 2, hz: S / 2, yA: lo, yB: hi, yaw, mat: 'stone', y0: lo - 1, y1: hi, city: true };
    R.colliders.push(c);
  }

  archGeo(w, d, ew) {
    // Halbrunder Bogen als Ausschnitt: Brückenkörper von der Deckunterseite 1,6 m tief
    const shape = new THREE.Shape();
    const span = ew ? w : d, hw = span / 2;
    shape.moveTo(-hw, 0); shape.lineTo(hw, 0); shape.lineTo(hw, -1.6);
    shape.absarc(0, -1.6, hw - 0.6, 0, Math.PI, false);
    shape.lineTo(-hw, -1.6); shape.lineTo(-hw, 0);
    const g = new THREE.ExtrudeGeometry(shape, { depth: ew ? d : w, bevelEnabled: false, curveSegments: 10 });
    g.translate(0, 0, -(ew ? d : w) / 2);
    if (!ew) g.rotateY(Math.PI / 2);
    return g;
  }

  // Tintenflächen je Viertel: über allen Zellen, die Wasser führen können; Höhe folgt dem Pegel
  buildWater(mats) {
    const S = this.S;
    for (const q of ['A', 'B', 'C']) {
      const p = [], n = [], u = [];
      for (const k of this.cells) {
        if (k.q !== q || !k.watery) continue;
        const x0 = this.x0 + k.c * S, z0 = this.z0 + k.r * S, x1 = x0 + S, z1 = z0 + S;
        for (const v of [[x0, z1], [x1, z1], [x1, z0], [x0, z1], [x1, z0], [x0, z0]]) { p.push(v[0], 0, v[1]); n.push(0, 1, 0); u.push(v[0] / 24, v[1] / 24); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mats.ink); m.receiveShadow = true; m.position.y = this.levels[q]; m.name = 'ink_' + q;
      m.userData.dyn = true;
      this.R.add(m); this.waterMeshes[q] = m;
    }
  }

  // Schleusentore an Kanten zwischen Wasserzellen verschiedener Viertel
  buildGates(mats) {
    const S = this.S, R = this.R;
    for (const k of this.cells) {
      if (!k.watery || k.t === 'L') continue;
      for (const d of [1, 2]) {
        const n = this.cell(k.c + DIRS[d][0], k.r + DIRS[d][1]);
        if (!n || !n.watery || n.q === k.q || n.t === 'L') continue;
        const { x, z } = this.center(k.c, k.r);
        const ex = x + DIRS[d][0] * S / 2, ez = z + DIRS[d][1] * S / 2;
        const grp = new THREE.Group(); grp.position.set(ex, 0, ez); grp.rotation.y = d === 1 ? Math.PI / 2 : 0; grp.userData.dyn = true;
        const leaves = [];
        for (const s of [-1, 1]) {
          const hinge = new THREE.Group(); hinge.position.set(s * S / 2, 0, 0); grp.add(hinge);
          const leaf = new THREE.Mesh(new THREE.BoxGeometry(S / 2 - 0.1, LV.H - LV.C + 0.2, 0.35), mats.gate);
          leaf.position.set(-s * (S / 4 - 0.05), (LV.C + LV.H) / 2, 0); leaf.castShadow = true; hinge.add(leaf);
          for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(S / 2 - 0.1, 0.12, 0.42), mats.iron); b.position.set(-s * (S / 4 - 0.05), LV.C + 0.5 + i * 1.0, 0); hinge.add(b); }
          leaves.push({ hinge, s });
        }
        const walk = new THREE.Mesh(new THREE.BoxGeometry(S, 0.15, 0.9), mats.gate); walk.position.y = LV.H + 0.05; grp.add(walk);
        R.add(grp);
        this.gates.push({ grp, leaves, a: k.q, b: n.q, open: 0 });
      }
    }
  }

  // ---------------- Gezeiten ----------------
  ring(q) {
    this.tide[q] = this.tide[q] === 'ebb' ? 'flood' : 'ebb';
    this.target[q] = TIDE[this.tide[q]];
    return this.tide[q];
  }
  same(a, b) { return Math.abs(this.levels[a] - this.levels[b]) < 0.05; }
  update(dt, t) {
    for (const q of ['A', 'B', 'C']) {
      const L = this.levels[q], T = this.target[q];
      if (L !== T) this.levels[q] = Math.abs(T - L) < 0.01 ? T : L + Math.sign(T - L) * Math.min(Math.abs(T - L), dt * 0.85);
      const m = this.waterMeshes[q]; if (m) m.position.y = this.levels[q] - 0.02;
    }
    for (const gt of this.gates) {
      const want = this.same(gt.a, gt.b) && Math.abs(this.levels[gt.a] - this.target[gt.a]) < 0.01 ? 1 : 0;
      gt.open += (want - gt.open) * Math.min(1, dt * 1.5);
      for (const { hinge, s } of gt.leaves) hinge.rotation.y = s * gt.open * 1.45;
    }
  }
  moving() { return ['A', 'B', 'C'].some(q => Math.abs(this.levels[q] - this.target[q]) > 0.01); }

  // ---------------- Faltboot ----------------
  // Kann das Boot an (x, z) schwimmen? Tiefe ≥ 0,4 m, keine Brücke/Decke im Weg, Schleusen offen.
  floatAt(x, z, fromQ) {
    const k = this.at(x, z); if (!k || !k.watery) return null;
    const L = this.levels[k.q];
    if (fromQ && fromQ !== k.q && !this.same(fromQ, k.q)) return null;
    if (L - this.topAt(x, z) < 0.4) return null;
    for (const c of this.R.collision.near(x, z)) {
      if (c.city || c.type !== 'box') continue;
      const [lx, lz] = this.R.collision.local(c, x, z);
      if (Math.abs(lx) > c.hx + 0.6 || Math.abs(lz) > c.hz + 0.6) continue;
      if (c.y0 < L + 1.8 && c.y1 > L - 0.3) return null;
    }
    return { level: L, q: k.q };
  }
}
