// Kollision für die Spielfigur: Gelände plus einfache Körper (Zylinder, gedrehte Quader, Rampen).
// Quader und Zylinder mit top=true sind begehbar; Wände werden seitlich weggeschoben.
export class Collision {
  constructor(hf) {
    this.hf = hf;
    this.list = [];
    this.grid = new Map();   // grobes 16-m-Raster für schnelle Abfragen
    this.cell = 16;
  }
  key(i, j) { return i * 10007 + j; }
  add(list) { for (const c of list) this.list.push(c); this.rebuild(); }
  rebuild() {
    this.grid.clear();
    this.movers = this.list.filter(c => c.move);      // bewegte Körper (Kronleuchter, Seerosen): immer prüfen
    for (const c of this.list) {
      if (c.move) continue;
      const r = c.type === 'cyl' ? c.r : Math.hypot(c.hx, c.hz);
      const i0 = Math.floor((c.x - r) / this.cell), i1 = Math.floor((c.x + r) / this.cell);
      const j0 = Math.floor((c.z - r) / this.cell), j1 = Math.floor((c.z + r) / this.cell);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const k = this.key(i, j);
        if (!this.grid.has(k)) this.grid.set(k, []);
        this.grid.get(k).push(c);
      }
    }
  }
  near(x, z) {
    const out = new Set();
    const i = Math.floor(x / this.cell), j = Math.floor(z / this.cell);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { const l = this.grid.get(this.key(i + di, j + dj)); if (l) for (const c of l) out.add(c); }
    if (this.movers) for (const c of this.movers) if (Math.abs(c.x - x) < 24 && Math.abs(c.z - z) < 24) out.add(c);
    return out;
  }
  // Lokale Koordinaten eines gedrehten Quaders
  local(c, x, z) {
    const dx = x - c.x, dz = z - c.z, cs = Math.cos(c.yaw || 0), sn = Math.sin(c.yaw || 0);
    return [dx * cs - dz * sn, dx * sn + dz * cs];
  }
  // Höchster begehbarer Boden unter (x, z), der nicht höher als maxY liegt
  ground(x, z, maxY) {
    let y = this.hf.height(x, z), mat = null, col = null;
    for (const c of this.near(x, z)) {
      if (c.off) continue;
      let top = null;
      if (c.type === 'box') { const [lx, lz] = this.local(c, x, z); if (Math.abs(lx) <= c.hx + 0.05 && Math.abs(lz) <= c.hz + 0.05) top = c.y1; }
      else if (c.type === 'ramp') { const [lx, lz] = this.local(c, x, z); if (Math.abs(lx) <= c.hx && Math.abs(lz) <= c.hz) top = c.yA + (c.yB - c.yA) * (lz / (2 * c.hz) + 0.5); }
      else if (c.type === 'cyl' && c.top) { if (Math.hypot(x - c.x, z - c.z) <= c.r * 0.9) top = c.y1; }
      if (top !== null && top <= maxY && top > y) { y = top; mat = c.mat; col = c; }
    }
    return { y, mat, col };
  }
  // Seitliches Herausschieben. Gibt true zurück, wenn etwas berührt wurde.
  push(pos, radius, height, stepUp) {
    let hit = false;
    const feet = pos.y;
    for (const c of this.near(pos.x, pos.z)) {
      if (c.type === 'ramp' || c.off || c.noPush || (c.glass && this.ghost)) continue;   // durchsichtig: durch Glas
      if (feet >= c.y1 - stepUp || feet + height <= c.y0) continue; // drüber oder drunter
      if (c.type === 'cyl') {
        const dx = pos.x - c.x, dz = pos.z - c.z, d = Math.hypot(dx, dz), min = c.r + radius;
        if (d < min && d > 1e-5) { pos.x = c.x + dx / d * min; pos.z = c.z + dz / d * min; hit = true; }
      } else if (c.type === 'box') {
        const [lx, lz] = this.local(c, pos.x, pos.z);
        const cx = Math.max(-c.hx, Math.min(c.hx, lx)), cz = Math.max(-c.hz, Math.min(c.hz, lz));
        let ox = lx - cx, oz = lz - cz, d = Math.hypot(ox, oz);
        if (d < radius) {
          if (d < 1e-5) { // Mittelpunkt im Quader: zur nächsten Kante
            const ex = c.hx - Math.abs(lx), ez = c.hz - Math.abs(lz);
            if (ex < ez) { ox = Math.sign(lx) || 1; oz = 0; d = 0; } else { oz = Math.sign(lz) || 1; ox = 0; d = 0; }
            const nl = [lx + ox * (ex + radius), lz + oz * (ez + radius)];
            this.setLocal(c, pos, ex < ez ? nl[0] : lx, ex < ez ? lz : nl[1]);
          } else {
            const s = radius / d;
            this.setLocal(c, pos, cx + ox * s, cz + oz * s);
          }
          hit = true;
        }
      }
    }
    return hit;
  }
  setLocal(c, pos, lx, lz) {
    const cs = Math.cos(-(c.yaw || 0)), sn = Math.sin(-(c.yaw || 0));
    pos.x = c.x + lx * cs - lz * sn; pos.z = c.z + lx * sn + lz * cs;
  }
  // Decke über dem Kopf (Unterseite eines Quaders), für Sprünge unter Stufen
  ceiling(x, z, headY, feetY) {
    let y = Infinity;
    for (const c of this.near(x, z)) {
      if (c.type !== 'box' || c.off) continue;
      const [lx, lz] = this.local(c, x, z);
      if (Math.abs(lx) <= c.hx && Math.abs(lz) <= c.hz && c.y0 >= feetY + 0.2 && c.y0 < headY) y = Math.min(y, c.y0);
    }
    return y;
  }
}
