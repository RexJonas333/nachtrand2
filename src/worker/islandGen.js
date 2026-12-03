// Erzeugt Höhenkarte, Oberflächen-Gewichte und Bewuchs einer Insel aus einem Bauplan (Layout).
// Reine Funktion ohne DOM, läuft im Web Worker (und zur Not im Hauptthread).
// Alle Regionen nutzen denselben Generator; das Layout bestimmt Hügel, Plateaus, Teiche, Bäche, Felder, Wald und Wege.
import { makeNoise, rng, smoothstep, clamp, lerp, distToPolyline, smoothPath } from '../core/math.js';
import { WORLD } from '../core/config.js';

export function generateIsland(L, progress = () => {}) {
  const N = WORLD.n, H = WORLD.half;
  const seed = L.seed || 1;
  const R = L.radius || 190;
  const nz = makeNoise(seed), nz2 = makeNoise(seed + 77), nz3 = makeNoise(seed + 501);
  const heights = new Float32Array(N * N);
  const idx = (i, j) => j * N + i;
  const toW = i => i * WORLD.res - H;
  const C = Object.assign({ steep: 16, gentle: 60, steepAngle: -Math.PI / 2, warp: 26, lobes: 3 }, L.coast || {});
  const B = Object.assign({ h: 3.5, amp: 6, amp2: 4, freq: 0.006 }, L.base || {});
  const paths = (L.paths || []).map(p => smoothPath(p, 10));

  // ---------- 1. Rohes Gelände ----------
  for (let j = 0; j < N; j++) {
    const z = toW(j);
    for (let i = 0; i < N; i++) {
      const x = toW(i);
      const d0 = Math.hypot(x, z);
      const ang = Math.atan2(z, x);
      const warp = C.warp * nz.fbm(x * 0.007 + 3, z * 0.007 - 7, 4) + 10 * Math.sin(ang * C.lobes + 0.7);
      const d = d0 + warp;
      // Steile Seite (Klippen) in Richtung steepAngle, sonst flacher Strand
      const facing = Math.cos(ang - C.steepAngle);
      const width = lerp(C.gentle, C.steep, smoothstep(-0.1, 0.8, facing));
      let land = smoothstep(R + width * 0.25, R - width, d);

      let h = B.h + B.amp * (nz.fbm(x * B.freq, z * B.freq, 5) * 0.5 + 0.5);
      // Inselgruppe (Haus am Deich): viele kleine Inseln mit eigener Höhe statt einer großen
      let shelfW = 0, shelfH = 0;
      if (L.isles) {
        let best = 0, hb = 0;
        for (const is of L.isles) {
          let dd;
          if (is.p1) { const ax = is.p1[0] - is.x, az = is.p1[1] - is.z, tt = clamp(((x - is.x) * ax + (z - is.z) * az) / (ax * ax + az * az), 0, 1); dd = Math.hypot(x - is.x - ax * tt, z - is.z - az * tt); }
          else dd = Math.hypot(x - is.x, z - is.z);
          dd += (is.warp ?? 3) * nz.fbm(x * 0.035 + is.x * 0.1, z * 0.035, 3);
          const w = smoothstep(is.r + 2, is.r - (is.shore ?? 8), dd);
          if (w > best) { best = w; hb = is.h; }
          // Flacher Sockel unter Wasser (Watt): im Winter steigt man vom Eis bequem an Land
          if (is.shelf) { const sw = smoothstep(is.r + 2 + is.shelf.w, is.r + 2, dd); if (sw > shelfW) { shelfW = sw; shelfH = is.shelf.h; } }
        }
        land = best;
        h = hb + B.amp * nz.fbm(x * B.freq, z * B.freq, 4);
      }
      h += B.amp2 * nz2.fbm(x * 0.02, z * 0.02, 3);
      for (const hl of L.hills || []) {
        const r = Math.hypot(x - hl.x, z - hl.z);
        h += hl.h * Math.exp(-Math.pow(r / hl.r, 2)) * (0.85 + 0.15 * nz.n2(x * 0.03, z * 0.03));
      }
      // Dünen: lange, gebogene Kämme quer zum Wind (Papierwüste)
      for (const du of L.dunes || []) {
        const r = Math.hypot(x - du.x, z - du.z), w = smoothstep(du.r, du.r * 0.55, r);
        if (w <= 0) continue;
        const ca = Math.cos(du.dir ?? 0.4), sa = Math.sin(du.dir ?? 0.4);
        const u = (x * ca + z * sa) * (du.freq ?? 0.045) + 2.2 * nz2.n2(x * 0.012, z * 0.012);
        const crest = Math.pow(1 - Math.abs(Math.sin(u)), 2.2);
        h += (du.amp ?? 5) * w * crest * (0.6 + 0.4 * nz3.n2(x * 0.02 + 5, z * 0.02));
      }
      const rise = smoothstep(0.2, 0.95, facing) * smoothstep(R * 0.2, R * 0.85, d0);
      h += (L.cliffRise ?? 10) * rise + (L.cliffRidge ?? 8) * rise * nz3.ridged(x * 0.015, z * 0.015, 4);
      for (const p of L.plateaus || []) {
        const r = Math.hypot(x - p.x, z - p.z);
        h = lerp(h, p.h + 1.4 * nz.n2(x * 0.02, z * 0.02), smoothstep(p.r, p.r * 0.45, r) * (p.strength ?? 0.9));
      }
      for (const f of L.fields || []) {
        const r = Math.hypot(x - f.x, z - f.z);
        h = lerp(h, f.h + 0.8 * nz.n2(x * 0.015, z * 0.015), smoothstep(f.r + 10, f.r * 0.5, r) * 0.85);
      }
      for (const f of L.forests || []) h += 3 * smoothstep(f.r, 0, Math.hypot(x - f.x, z - f.z)) * nz2.n2(x * 0.03, z * 0.03);
      const T = L.terrace ?? 1;
      const rocky = (rise * 0.8 + 0.3 * smoothstep(0.35, 0.8, nz3.n2(x * 0.01 + 9, z * 0.01))) * T;
      if (rocky > 0.05) {
        const step = 2.6, t = h / step, fl = Math.floor(t), fr2 = t - fl;
        h = lerp(h, (fl + smoothstep(0.35, 0.65, fr2)) * step, clamp(rocky, 0, 0.75));
      }
      // Senken (Treibsand): zuletzt auf feste Höhe ziehen, ein Tafelberg in der Mitte bleibt stehen
      for (const b of L.basins || []) {
        const r = Math.hypot(x - b.x, z - b.z);
        h = lerp(h, b.h, smoothstep(b.r, b.r * 0.82, r));
        if (b.inner) h = lerp(h, b.inner.h + 1.0 * nz.n2(x * 0.02, z * 0.02), smoothstep(b.inner.r, b.inner.r * 0.45, r));
      }
      const seaFloor = -11 - 4 * smoothstep(R, R + 120, d0) + 2 * nz.n2(x * 0.02, z * 0.02);
      heights[idx(i, j)] = lerp(lerp(seaFloor, shelfH, shelfW), h, land);
    }
    if (j % 64 === 0) progress(0.05 + 0.3 * j / N, 'Gelände wird aufgeschüttet …');
  }

  // ---------- 2. Teiche ----------
  for (const p of [...(L.ponds || []), ...(L.bowls || [])]) {
    forBox(p.x, p.z, p.r + 16, (i, j, x, z) => {
      const r = Math.hypot(x - p.x, z - p.z) + 3 * nz.n2(x * 0.08, z * 0.08);
      const depth = p.depth ?? 5.5;
      const bowl = p.level - depth + depth * Math.pow(clamp(r / p.r, 0, 1.6), 2.2);
      const k = idx(i, j);
      heights[k] = lerp(heights[k], Math.min(heights[k], Math.max(bowl, p.level - depth)), smoothstep(p.r + 14, p.r + 2, r));
      if (r < p.r + 6) heights[k] = Math.max(heights[k], Math.min(bowl, p.level + 1.4));
    });
  }

  // ---------- 3. Bäche: Rinne einschneiden, Wasserspiegel entlang des Laufs ----------
  const riverOut = [];
  const riverMask = new Float32Array(N * N);
  for (const rv of L.rivers || []) {
    const pts = smoothPath(rv.pts, 8);
    const prof = pts.map(([x, z]) => sampleArr(heights, x, z));
    const water = [];
    let cur = Infinity;
    for (let k = 0; k < prof.length; k++) {
      let s = 0, c = 0; for (let o = -5; o <= 5; o++) { s += prof[clamp(k + o, 0, prof.length - 1)]; c++; }
      cur = Math.min(cur, s / c - (rv.drop ?? 1.6));
      water.push(Math.max(cur, rv.minLevel ?? 0.3));
    }
    const w = rv.width ?? 4, dep = rv.depth ?? 1.4;
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (const [x, z] of pts) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
    const pad = w + 10;
    for (let j = gi(minZ - pad); j <= gi(maxZ + pad); j++) for (let i = gi(minX - pad); i <= gi(maxX + pad); i++) {
      const x = toW(i), z = toW(j);
      const [dist, t] = distToPolyline(x, z, pts);
      if (dist > pad) continue;
      const wl = water[Math.round(t * (water.length - 1))];
      const k = idx(i, j);
      const bed = wl - dep * smoothstep(w * 0.75, 0, dist);
      const bank = wl + 0.6 + (dist - w * 0.6) * 0.35;
      const target = dist < w * 0.75 ? bed : Math.min(heights[k], Math.max(bank, wl + 0.4));
      heights[k] = lerp(heights[k], target, smoothstep(pad, w * 0.8, dist));
      riverMask[k] = Math.max(riverMask[k], smoothstep(w * 0.9, w * 0.4, dist));
    }
    riverOut.push({ pts: pts.flat(), water, width: w });
  }

  // ---------- 4. Wege einschneiden ----------
  const pathMask = new Float32Array(N * N);
  for (const pts of paths) {
    const prof = pts.map(([x, z]) => sampleArr(heights, x, z));
    const sm = prof.map((_, k) => { let s = 0, c = 0; for (let o = -6; o <= 6; o++) { s += prof[clamp(k + o, 0, prof.length - 1)]; c++; } return s / c; });
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (const [x, z] of pts) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
    const pad = 9;
    for (let j = gi(minZ - pad); j <= gi(maxZ + pad); j++) for (let i = gi(minX - pad); i <= gi(maxX + pad); i++) {
      const x = toW(i), z = toW(j);
      const [dist, t] = distToPolyline(x, z, pts);
      if (dist > pad) continue;
      const k = idx(i, j);
      if (riverMask[k] > 0.3) continue; // Wege queren Bäche nicht; dort gibt es Brücken oder Trittsteine
      const wob = 0.6 * nz.n2(x * 0.2, z * 0.2);
      const target = sm[Math.round(t * (sm.length - 1))];
      heights[k] = lerp(heights[k], Math.max(target, 0.9), smoothstep(pad, 2.2, dist) * 0.85);
      pathMask[k] = Math.max(pathMask[k], smoothstep(2.3 + wob, 1.0 + wob, dist));
    }
  }
  progress(0.45, 'Wege werden getreten …');

  // ---------- 5. Bauplätze einebnen ----------
  for (const f of L.flatten || []) {
    const h0 = f.h ?? heights[idx(gi(f.x), gi(f.z))];
    const e = f.edge ?? 6;
    forBox(f.x, f.z, f.r + e, (i, j, xx, zz) => {
      const k = idx(i, j);
      heights[k] = lerp(heights[k], h0, smoothstep(f.r + e, f.r, Math.hypot(xx - f.x, zz - f.z)));
    });
  }

  // Rechteckige Bauflächen (Stadt): auf Höhe h einebnen, weicher Übergang über edge Meter
  const rectDist = (r, x, z) => Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1));
  for (const r of L.rects || []) {
    const e = r.edge ?? 12;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = toW(i), z = toW(j), d = rectDist(r, x, z);
      if (d > e) continue;
      const k = idx(i, j);
      heights[k] = lerp(heights[k], r.h, smoothstep(e, 0, d));
    }
  }
  const inRect = (x, z, pad = 0) => (L.rects || []).some(r => r.clear !== false && rectDist(r, x, z) <= pad);

  // Schluchten: senkrechte Wände, ebener Boden (Atlas-Canyon)
  const canyonMask = new Float32Array(N * N);
  for (const cy of L.canyons || []) {
    const pts = smoothPath(cy.pts, 10), hw = cy.width / 2, wall = cy.wall ?? 1.5;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = toW(i), z = toW(j);
      const [dist] = distToPolyline(x, z, pts);
      const e = hw + 2.2 * nz.n2(x * 0.09, z * 0.09);
      if (dist > e + wall) continue;
      const k = idx(i, j);
      heights[k] = lerp(cy.floor + 0.4 * nz2.n2(x * 0.1, z * 0.1), heights[k], smoothstep(e, e + wall, dist));
      canyonMask[k] = smoothstep(e + wall, e, dist);
    }
  }

  // ---------- 6. Neigung, Oberflächen ----------
  const slope = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const hl = heights[idx(Math.max(i - 1, 0), j)], hr2 = heights[idx(Math.min(i + 1, N - 1), j)];
    const hd = heights[idx(i, Math.max(j - 1, 0))], hu = heights[idx(i, Math.min(j + 1, N - 1))];
    slope[idx(i, j)] = 1 / Math.hypot((hl - hr2) / 2, 1, (hd - hu) / 2);
  }
  const splat = new Uint8Array(N * N * 4);   // R Weg, G Sand, B Fels, A Wiesenblüte
  const grass = new Uint8Array(N * N);
  const wheat = new Uint8Array(N * N);
  const inside = (list, x, z, pad = 0) => (list || []).some(f => Math.hypot(x - f.x, z - f.z) < f.r + pad);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = idx(i, j), x = toW(i), z = toW(j), h = heights[k], ny = slope[k];
    const n = nz2.fbm(x * 0.05, z * 0.05, 3);
    const rock = clamp(smoothstep(0.86, 0.7, ny + 0.05 * n) + (h < -0.5 ? smoothstep(-0.5, -4, h) * 0.6 : 0), 0, 1);
    const sand = L.desert ? clamp(1 - rock * 0.85, 0, 1) : clamp(Math.max(smoothstep(2.6 + 0.8 * n, 1.2, h), riverMask[k] * 0.9) * (1 - rock * 0.7), 0, 1);
    const path = clamp(pathMask[k] * (1 - rock * 0.5), 0, 1);
    let forest = 0; for (const f of L.forests || []) forest = Math.max(forest, smoothstep(f.r, f.r * 0.5, Math.hypot(x - f.x, z - f.z)));
    let bloomZ = 0; for (const f of L.meadows || []) bloomZ = Math.max(bloomZ, smoothstep(f.r, f.r * 0.3, Math.hypot(x - f.x, z - f.z)));
    const bloom = clamp(smoothstep(0.1, 0.6, nz3.fbm(x * 0.03, z * 0.03, 3) + 0.5 * bloomZ), 0, 1) * (L.flowers ?? 1);
    let wh = 0;
    for (const f of L.fields || []) if (f.kind === 'wheat') wh = Math.max(wh, smoothstep(f.r, f.r - 8 + 3 * nz.n2(x * 0.1, z * 0.1), Math.hypot(x - f.x, z - f.z)));
    wh *= (1 - Math.max(path, rock, sand)) * smoothstep(1.6, 3, h);
    splat[k * 4] = path * 255; splat[k * 4 + 1] = sand * 255; splat[k * 4 + 2] = rock * 255; splat[k * 4 + 3] = bloom * 255;
    let g = L.desert ? 0 : (1 - Math.max(path, sand, rock)) * smoothstep(1.4, 2.8, h) * (1 - 0.55 * forest);
    g *= (0.55 + 0.45 * smoothstep(-0.4, 0.4, n)) * (1 - wh * 0.85);
    for (const p of L.ponds || []) if (Math.hypot(x - p.x, z - p.z) < p.r + 2) g *= 0.2;
    for (const [cx, cz, cr] of L.noGrass || []) g *= smoothstep(cr - 0.6, cr + 0.6, Math.hypot(x - cx, z - cz));
    for (const r of L.rects || []) if (r.clear !== false) g *= smoothstep(0, 3, rectDist(r, x, z));
    grass[k] = clamp(g, 0, 1) * 255;
    wheat[k] = clamp(wh, 0, 1) * 255;
  }
  progress(0.6, 'Bäume werden gepflanzt …');

  // ---------- 7. Bewuchs ----------
  const R2 = rng(seed + 9);
  const keep = L.keepClear || [];
  const clear = (x, z, extra = 0) => keep.every(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) > cr + extra) && !inRect(x, z, 3 + extra);
  const onPath = (x, z, m) => pathMask[idx(gi(x), gi(z))] > m || sampleArr(pathMask, x + 2, z) > m || sampleArr(pathMask, x - 2, z) > m;
  const wet = (x, z) => sampleArr(riverMask, x, z) > 0.05 || sampleArr(riverMask, x + 3, z) > 0.05 || sampleArr(riverMask, x, z + 3) > 0.05;
  const trees = [], rocks = [], bushes = [], flowers = [];
  const TD = L.trees || {};
  for (let z = -H + 8; z < H - 8; z += 6.5) for (let x = -H + 8; x < H - 8; x += 6.5) {
    const px = x + R2.range(-2.8, 2.8), pz = z + R2.range(-2.8, 2.8);
    const h = sampleArr(heights, px, pz), ny = sampleArr(slope, px, pz);
    if (h < 2.8 || ny < 0.83 || !clear(px, pz, 2) || onPath(px, pz, 0.05) || wet(px, pz) || inside(L.fields, px, pz, 4)) continue;
    let dens = 0, mix = [0.75, 0.25, 0];
    for (const f of L.forests || []) {
      const v = smoothstep(f.r + 10, f.r * 0.35, Math.hypot(px - f.x, pz - f.z)) * (f.density ?? 0.9);
      if (v > dens) { dens = v; mix = f.mix || mix; }
    }
    const groves = smoothstep(0.45, 0.75, nz3.n2(px * 0.012 + 40, pz * 0.012)) * (TD.groves ?? 0.55);
    const steepSide = smoothstep(0.4, 0.9, Math.cos(Math.atan2(pz, px) - C.steepAngle)) * smoothstep(R * 0.3, R * 0.8, Math.hypot(px, pz));
    if (groves > dens) { dens = groves; mix = steepSide > 0.4 ? [0.2, 0.1, 0.7] : [0.7, 0.3, 0]; }
    if (R2() > dens) continue;
    const u = R2();
    trees.push(px, h - 0.15, pz, R2() * Math.PI * 2, R2.range(0.75, 1.25) * (TD.scale ?? 1), u < mix[0] ? 0 : u < mix[0] + mix[1] ? 1 : 2);
  }
  for (const [x, z, type = 0, sc = 1.35] of L.solitary || []) trees.push(x, sampleArr(heights, x, z) - 0.15, z, R2() * 6.28, sc, type);

  for (let n = 0; n < 14000 && rocks.length < 900 * 8; n++) {
    const px = R2.range(-H + 10, H - 10), pz = R2.range(-H + 10, H - 10);
    const k = idx(gi(px), gi(pz)), h = heights[k];
    if (h < -2.5 || !clear(px, pz) || pathMask[k] > 0.2 || inside(L.fields, px, pz) || canyonMask[k] > 0.1) continue;
    const rock = splat[k * 4 + 2] / 255, sand = splat[k * 4 + 1] / 255;
    if (R2() > (rock * 0.7 + sand * 0.12 + 0.03) * (L.rockiness ?? 1)) continue;
    const big = R2() < 0.12 + rock * 0.2;
    const s = big ? R2.range(1.4, 3.4) : R2.range(0.25, 0.9);
    rocks.push(px, h - s * 0.25, pz, R2() * 6.28, s, R2.int(0, 3), R2.range(-0.25, 0.25), R2.range(-0.25, 0.25));
  }
  for (let n = 0; n < 9000 && bushes.length < 700 * 5; n++) {
    const px = R2.range(-H + 10, H - 10), pz = R2.range(-H + 10, H - 10);
    const k = idx(gi(px), gi(pz)), h = heights[k];
    if (h < 2.4 || slope[k] < 0.8 || !clear(px, pz) || pathMask[k] > 0.1 || riverMask[k] > 0.05 || inside(L.fields, px, pz, 2)) continue;
    let edge = 0; for (const f of L.forests || []) edge = Math.max(edge, smoothstep(f.r + 25, f.r * 0.6, Math.hypot(px - f.x, pz - f.z)));
    const wetB = sampleArr(riverMask, px + 4, pz) > 0.1 || sampleArr(riverMask, px - 4, pz) > 0.1 ? 0.3 : 0;
    if (R2() > 0.05 + edge * 0.5 + wetB + 0.2 * smoothstep(0.5, 0.8, nz.n2(px * 0.02, pz * 0.02))) continue;
    if (L.desert) continue;
    bushes.push(px, h - 0.1, pz, R2() * 6.28, R2.range(0.6, 1.5));
  }
  for (let n = 0; n < 160000 && flowers.length < 9000 * 6; n++) {
    const px = R2.range(-H + 10, H - 10), pz = R2.range(-H + 10, H - 10);
    const k = idx(gi(px), gi(pz));
    const bloom = splat[k * 4 + 3] / 255, g = grass[k] / 255;
    if (g < 0.4 || R2() > bloom * bloom * 0.9) continue;
    const pal = nz.n2(px * 0.04, pz * 0.04) > 0.15 ? 0 : (nz2.n2(px * 0.05, pz * 0.05) > 0 ? 1 : 2);
    flowers.push(px, heights[k], pz, R2() * 6.28, R2.range(0.7, 1.3), pal);
  }
  progress(0.9, 'Treibgut wird angespült …');

  return {
    heights, splat, grass, wheat, slope,
    trees: new Float32Array(trees), rocks: new Float32Array(rocks),
    bushes: new Float32Array(bushes), flowers: new Float32Array(flowers),
    paths: paths.map(p => p.flat()), rivers: riverOut,
  };

  function gi(w) { return clamp(Math.round((w + H) / WORLD.res), 0, N - 1); }
  function forBox(cx, cz, r, fn) { for (let j = gi(cz - r); j <= gi(cz + r); j++) for (let i = gi(cx - r); i <= gi(cx + r); i++) fn(i, j, toW(i), toW(j)); }
  function sampleArr(arr, x, z) {
    const fx = clamp((x + H) / WORLD.res, 0, N - 1.001), fz = clamp((z + H) / WORLD.res, 0, N - 1.001);
    const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j;
    const a = arr[idx(i, j)], b = arr[idx(i + 1, j)], c = arr[idx(i, j + 1)], d = arr[idx(i + 1, j + 1)];
    return (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
  }
}
