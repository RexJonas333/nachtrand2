// Erzeugt Höhenkarte, Oberflächen-Gewichte und Bewuchs der Probeinsel.
// Reine Funktion ohne DOM, läuft im Web Worker (und zur Not im Hauptthread).
import { makeNoise, rng, smoothstep, clamp, lerp, distToPolyline, smoothPath } from '../core/math.js';
import { WORLD } from '../core/config.js';
import { LAYOUT } from '../world/islandLayout.js';

export function generateIsland(seed, progress = () => {}) {
  const N = WORLD.n, H = WORLD.half, R = WORLD.islandRadius;
  const nz = makeNoise(seed), nz2 = makeNoise(seed + 77), nz3 = makeNoise(seed + 501);
  const heights = new Float32Array(N * N);
  const idx = (i, j) => j * N + i;
  const toW = i => i * WORLD.res - H;

  const L = LAYOUT;
  const paths = L.paths.map(p => smoothPath(p, 10));

  // ---------- 1. Rohes Gelände ----------
  for (let j = 0; j < N; j++) {
    const z = toW(j);
    for (let i = 0; i < N; i++) {
      const x = toW(i);
      const d0 = Math.hypot(x, z);
      const ang = Math.atan2(z, x);
      // unregelmäßige Küste: Radius schwankt mit Winkel und Rauschen
      const warp = 26 * nz.fbm(x * 0.007 + 3, z * 0.007 - 7, 4) + 10 * Math.sin(ang * 3 + 0.7);
      const d = d0 + warp;
      const south = z / (d0 + 1e-3);                                  // -1 Norden … +1 Süden
      const width = lerp(16, 60, smoothstep(-0.2, 0.85, south));      // Norden steil, Süden flacher Strand
      const land = smoothstep(R + width * 0.25, R - width, d);

      let h = 3.5 + 6 * (nz.fbm(x * 0.006, z * 0.006, 5) * 0.5 + 0.5);
      h += 4 * nz2.fbm(x * 0.02, z * 0.02, 3);
      // Kartenhügel
      const hr = Math.hypot(x - L.hill.x, z - L.hill.z);
      h += L.hill.h * Math.exp(-Math.pow(hr / L.hill.r, 2)) * (0.85 + 0.15 * nz.n2(x * 0.03, z * 0.03));
      // Nordplateau steigt zu den Klippen hin an
      const northRise = smoothstep(-30, -150, z);
      h += 10 * northRise + 8 * northRise * nz3.ridged(x * 0.015, z * 0.015, 4);
      // Wiese: weich zu einem flachen Plateau ziehen
      const mr = Math.hypot(x - L.meadow.x, z - L.meadow.z);
      const mm = smoothstep(L.meadow.r, L.meadow.r * 0.45, mr);
      h = lerp(h, L.meadow.h + 1.6 * nz.n2(x * 0.02, z * 0.02), mm * 0.9);
      // Wald: sanft gewellt
      const fr = Math.hypot(x - L.forest.x, z - L.forest.z);
      h += 3 * smoothstep(L.forest.r, 0, fr) * nz2.n2(x * 0.03, z * 0.03);
      // Felsige Stufen in den Klippenzonen
      const rocky = northRise * 0.8 + 0.3 * smoothstep(0.35, 0.8, nz3.n2(x * 0.01 + 9, z * 0.01));
      if (rocky > 0.05) {
        const step = 2.6;
        const t = h / step, fl = Math.floor(t), fr2 = t - fl;
        const terr = (fl + smoothstep(0.35, 0.65, fr2)) * step;
        h = lerp(h, terr, clamp(rocky, 0, 0.75));
      }

      const seaFloor = -11 - 4 * smoothstep(R, R + 120, d0) + 2 * nz.n2(x * 0.02, z * 0.02);
      heights[idx(i, j)] = lerp(seaFloor, h, land);
    }
    if (j % 64 === 0) progress(0.05 + 0.35 * j / N, 'Gelände wird aufgeschüttet …');
  }

  // ---------- 2. Teich ----------
  {
    const p = L.pond;
    forBox(p.x, p.z, p.r + 16, (i, j, x, z) => {
      const r = Math.hypot(x - p.x, z - p.z) + 3 * nz.n2(x * 0.08, z * 0.08);
      const bowl = p.level - 5.5 + 5.5 * Math.pow(clamp(r / p.r, 0, 1.6), 2.2);
      const rim = smoothstep(p.r + 14, p.r + 2, r);
      const k = idx(i, j);
      heights[k] = lerp(heights[k], Math.min(heights[k], Math.max(bowl, p.level - 5.5)), rim);
      if (r < p.r + 6) heights[k] = Math.max(heights[k], Math.min(bowl, p.level + 1.4)); // Rand schließen
    });
  }

  // ---------- 3. Wege einschneiden ----------
  const pathMask = new Float32Array(N * N);
  for (const pts of paths) {
    // Höhenprofil entlang des Weges glätten
    const prof = pts.map(([x, z]) => sample(heights, x, z));
    const sm = prof.map((_, k) => { let s = 0, c = 0; for (let o = -6; o <= 6; o++) { const q = prof[clamp(k + o, 0, prof.length - 1)]; s += q; c++; } return s / c; });
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (const [x, z] of pts) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
    const pad = 9;
    for (let j = gi(minZ - pad); j <= gi(maxZ + pad); j++) {
      for (let i = gi(minX - pad); i <= gi(maxX + pad); i++) {
        if (i < 0 || j < 0 || i >= N || j >= N) continue;
        const x = toW(i), z = toW(j);
        const [dist, t] = distToPolyline(x, z, pts);
        if (dist > pad) continue;
        const wob = 0.6 * nz.n2(x * 0.2, z * 0.2);
        const target = sm[Math.round(t * (sm.length - 1))];
        const k = idx(i, j);
        const blend = smoothstep(pad, 2.2, dist);
        heights[k] = lerp(heights[k], Math.max(target, 0.9), blend * 0.85);
        const m = smoothstep(2.3 + wob, 1.0 + wob, dist);
        pathMask[k] = Math.max(pathMask[k], m);
      }
    }
  }
  progress(0.5, 'Wege werden getreten …');

  // ---------- 4. Bauplätze einebnen ----------
  const flatten = (x, z, r, hTarget) => forBox(x, z, r + 6, (i, j, xx, zz) => {
    const k = idx(i, j); const t = smoothstep(r + 6, r, Math.hypot(xx - x, zz - z));
    heights[k] = lerp(heights[k], hTarget ?? heights[idx(gi(x), gi(z))], t);
  });
  flatten(L.hill.x, L.hill.z, 6);
  for (const p of L.places.filter(p => p.kind === 'beacon')) flatten(p.x, p.z, 5);
  flatten(L.stairs.x, L.stairs.z, 7);

  // ---------- 5. Normalen, Neigung, Oberflächen ----------
  const slope = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const hl = heights[idx(Math.max(i - 1, 0), j)], hr2 = heights[idx(Math.min(i + 1, N - 1), j)];
    const hd = heights[idx(i, Math.max(j - 1, 0))], hu = heights[idx(i, Math.min(j + 1, N - 1))];
    const nx = (hl - hr2) / (2 * WORLD.res), nzv = (hd - hu) / (2 * WORLD.res);
    slope[idx(i, j)] = 1 / Math.hypot(nx, 1, nzv); // = Normale.y
  }

  const splat = new Uint8Array(N * N * 4);   // R Weg, G Sand, B Fels, A Wiesenblüte/Üppigkeit
  const grass = new Uint8Array(N * N);       // Grasdichte 0..255
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = idx(i, j), x = toW(i), z = toW(j), h = heights[k], ny = slope[k];
    const n = nz2.fbm(x * 0.05, z * 0.05, 3);
    const rock = clamp(smoothstep(0.86, 0.7, ny + 0.05 * n) + (h < -0.5 ? smoothstep(-0.5, -4, h) * 0.6 : 0), 0, 1);
    const sand = clamp(smoothstep(2.6 + 0.8 * n, 1.2, h) * (1 - rock * 0.7), 0, 1);
    const path = clamp(pathMask[k] * (1 - rock * 0.5), 0, 1);
    const fr = Math.hypot(x - L.forest.x, z - L.forest.z);
    const forest = smoothstep(L.forest.r, L.forest.r * 0.5, fr);
    const mr = Math.hypot(x - L.meadow.x, z - L.meadow.z);
    const bloom = clamp(smoothstep(0.1, 0.6, nz3.fbm(x * 0.03, z * 0.03, 3) + 0.5 * smoothstep(L.meadow.r, 10, mr)), 0, 1);
    splat[k * 4] = path * 255; splat[k * 4 + 1] = sand * 255; splat[k * 4 + 2] = rock * 255; splat[k * 4 + 3] = bloom * 255;
    const pr = Math.hypot(x - L.pond.x, z - L.pond.z);
    let g = (1 - Math.max(path, sand, rock)) * smoothstep(1.4, 2.8, h) * (1 - 0.55 * forest);
    g *= 0.55 + 0.45 * smoothstep(-0.4, 0.4, n);
    if (pr < L.pond.r + 2) g *= 0.2;
    grass[k] = clamp(g, 0, 1) * 255;
  }
  progress(0.65, 'Bäume werden gepflanzt …');

  // ---------- 6. Bewuchs ----------
  const R2 = rng(seed + 9);
  const clear = (x, z, extra = 0) => L.keepClear.every(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) > cr + extra);
  const onPath = (x, z, m) => pathMask[idx(gi(x), gi(z))] > m || sampleArr(pathMask, x + 2, z) > m || sampleArr(pathMask, x - 2, z) > m;
  const trees = [], rocks = [], bushes = [], flowers = [];

  // Bäume: gezittertes Raster
  for (let z = -H + 8; z < H - 8; z += 6.5) for (let x = -H + 8; x < H - 8; x += 6.5) {
    const px = x + R2.range(-2.8, 2.8), pz = z + R2.range(-2.8, 2.8);
    const h = sample(heights, px, pz), ny = sample(slope, px, pz);
    if (h < 2.8 || ny < 0.83 || !clear(px, pz, 2) || onPath(px, pz, 0.05)) continue;
    const fr = Math.hypot(px - L.forest.x, pz - L.forest.z);
    const forest = smoothstep(L.forest.r + 10, L.forest.r * 0.35, fr);
    const north = smoothstep(-60, -150, pz);
    const groves = smoothstep(0.45, 0.75, nz3.n2(px * 0.012 + 40, pz * 0.012));
    const dens = Math.max(forest * 0.9, groves * 0.55, north * 0.18 * groves + north * 0.08);
    if (R2() > dens) continue;
    let type = R2() < 0.25 ? 1 : 0;              // 0 Laubbaum, 1 Birke
    if (north > 0.4 || (h > 22 && R2() < 0.6)) type = 2; // 2 Kiefer
    trees.push(px, h - 0.15, pz, R2() * Math.PI * 2, R2.range(0.75, 1.25), type);
  }
  // Einzelne Solitärbäume auf der Wiese und am Hügel
  for (const [x, z] of [[70, 2], [138, 40], [28, 20], [-36, 40], [-30, -40], [84, -20]]) {
    if (!clear(x, z, 1)) continue;
    trees.push(x, sample(heights, x, z) - 0.15, z, R2() * 6.28, 1.35, 0);
  }

  // Steine: auf Felsflächen, am Strand und vereinzelt
  for (let n = 0; n < 14000 && rocks.length < 900 * 8; n++) {
    const px = R2.range(-H + 10, H - 10), pz = R2.range(-H + 10, H - 10);
    const k = idx(gi(px), gi(pz));
    const h = heights[k];
    if (h < -2.5 || !clear(px, pz) || pathMask[k] > 0.2) continue;
    const rock = splat[k * 4 + 2] / 255, sand = splat[k * 4 + 1] / 255;
    const p = rock * 0.7 + sand * 0.12 + 0.03;
    if (R2() > p) continue;
    const big = R2() < 0.12 + rock * 0.2;
    const s = big ? R2.range(1.4, 3.4) : R2.range(0.25, 0.9);
    rocks.push(px, h - s * 0.25, pz, R2() * 6.28, s, R2.int(0, 3), R2.range(-0.25, 0.25), R2.range(-0.25, 0.25));
  }
  // Büsche: Waldränder und Hügelhänge
  for (let n = 0; n < 9000 && bushes.length < 700 * 5; n++) {
    const px = R2.range(-H + 10, H - 10), pz = R2.range(-H + 10, H - 10);
    const k = idx(gi(px), gi(pz)), h = heights[k];
    if (h < 2.4 || slope[k] < 0.8 || !clear(px, pz) || pathMask[k] > 0.1) continue;
    const fr = Math.hypot(px - L.forest.x, pz - L.forest.z);
    const edge = smoothstep(L.forest.r + 25, L.forest.r * 0.6, fr);
    const p = 0.05 + edge * 0.5 + 0.2 * smoothstep(0.5, 0.8, nz.n2(px * 0.02, pz * 0.02));
    if (R2() > p) continue;
    bushes.push(px, h - 0.1, pz, R2() * 6.28, R2.range(0.6, 1.5));
  }
  // Blumen: in Blütenflecken der Wiese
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
    heights, splat, grass, slope,
    trees: new Float32Array(trees), rocks: new Float32Array(rocks),
    bushes: new Float32Array(bushes), flowers: new Float32Array(flowers),
    paths: paths.map(p => p.flat()),
  };

  // ----- Hilfen -----
  function gi(w) { return clamp(Math.round((w + H) / WORLD.res), 0, N - 1); }
  function forBox(cx, cz, r, fn) {
    for (let j = gi(cz - r); j <= gi(cz + r); j++) for (let i = gi(cx - r); i <= gi(cx + r); i++) fn(i, j, toW(i), toW(j));
  }
  function sample(arr, x, z) { return sampleArr(arr, x, z); }
  function sampleArr(arr, x, z) {
    const fx = clamp((x + H) / WORLD.res, 0, N - 1.001), fz = clamp((z + H) / WORLD.res, 0, N - 1.001);
    const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j;
    const a = arr[idx(i, j)], b = arr[idx(i + 1, j)], c = arr[idx(i, j + 1)], d = arr[idx(i + 1, j + 1)];
    return (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
  }
}
