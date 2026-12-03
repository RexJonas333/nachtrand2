// Prozedurale, kachelbare Texturen. Keine Bilddateien: alles entsteht beim Laden aus Rauschen.
import * as THREE from 'three';
import { rng, clamp, smoothstep, lerp } from '../core/math.js';

// Periodisches Wertrauschen (kachelbar) als fBm, Werte ~0..1
function periodicFbm(size, baseFreq, octaves, seed, gain = 0.5) {
  const out = new Float32Array(size * size);
  let amp = 1, freq = baseFreq, norm = 0;
  for (let o = 0; o < octaves; o++) {
    const r = rng(seed + o * 101);
    const g = new Float32Array(freq * freq);
    for (let k = 0; k < g.length; k++) g[k] = r();
    for (let y = 0; y < size; y++) {
      const fy = y / size * freq, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty);
      const ya = (y0 % freq) * freq, yb = ((y0 + 1) % freq) * freq;
      for (let x = 0; x < size; x++) {
        const fx = x / size * freq, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx);
        const xa = x0 % freq, xb = (x0 + 1) % freq;
        const v = lerp(lerp(g[ya + xa], g[ya + xb], sx), lerp(g[yb + xa], g[yb + xb], sx), sy);
        out[y * size + x] += v * amp;
      }
    }
    norm += amp; amp *= gain; freq *= 2;
  }
  for (let k = 0; k < out.length; k++) out[k] /= norm;
  return out;
}

// Zellrauschen (kachelbar) für Steine, Risse und Kiesel: liefert Abstand zum nächsten Zellpunkt
function periodicCells(size, cells, seed) {
  const r = rng(seed);
  const pts = [];
  for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) pts.push([(i + r()) / cells, (j + r()) / cells]);
  const f1 = new Float32Array(size * size), f2 = new Float32Array(size * size), id = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size;
    const ci = Math.floor(u * cells), cj = Math.floor(v * cells);
    let d1 = 9, d2 = 9, best = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ii = (ci + di + cells) % cells, jj = (cj + dj + cells) % cells;
      const p = pts[jj * cells + ii];
      const px = p[0] + Math.floor((ci + di) / cells) * 1 + (ci + di < 0 ? 0 : 0);
      let dx = p[0] - u, dy = p[1] - v;
      dx -= Math.round(dx); dy -= Math.round(dy);
      const d = Math.hypot(dx, dy) * cells;
      if (d < d1) { d2 = d1; d1 = d; best = jj * cells + ii; } else if (d < d2) d2 = d;
      void px;
    }
    const k = y * size + x; f1[k] = d1; f2[k] = d2; id[k] = (best * 0.6180339) % 1;
  }
  return { f1, f2, id };
}

function toTexture(size, fill, { srgb = true, alpha = false } = {}) {
  const data = new Uint8Array(size * size * 4);
  const c = [0, 0, 0, 255];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    c[3] = 255;
    fill(x, y, y * size + x, c);
    const k = (y * size + x) * 4;
    data[k] = clamp(c[0], 0, 255); data[k + 1] = clamp(c[1], 0, 255); data[k + 2] = clamp(c[2], 0, 255); data[k + 3] = alpha ? clamp(c[3], 0, 255) : 255;
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

const mixC = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export function makeTerrainTextures(seed = 7) {
  const S = 512;
  // --- Wiesenboden: Erde mit Grasfilz und Halmstrichen ---
  const n1 = periodicFbm(S, 8, 6, seed), n2 = periodicFbm(S, 32, 4, seed + 3), n3 = periodicFbm(S, 64, 3, seed + 5);
  const grass = toTexture(S, (x, y, k, c) => {
    const soil = [74, 58, 38], mossD = [52, 72, 30], mossL = [104, 124, 52], dry = [134, 122, 70];
    let col = mixC(mossD, mossL, smoothstep(0.35, 0.7, n2[k]));
    col = mixC(col, dry, smoothstep(0.62, 0.8, n1[k]) * 0.6);
    col = mixC(col, soil, smoothstep(0.55, 0.75, n3[k]) * 0.45);
    const streak = Math.sin((x * 0.9 + y * 0.35 + n2[k] * 40)) * 0.5 + 0.5;
    const f = 0.88 + 0.22 * streak * n3[k];
    c[0] = col[0] * f; c[1] = col[1] * f; c[2] = col[2] * f;
  });
  // --- Fels: Schichten, Flechten, Risse ---
  const r1 = periodicFbm(S, 4, 6, seed + 11), r2 = periodicFbm(S, 16, 5, seed + 13);
  const rc = periodicCells(S, 6, seed + 17);
  const rock = toTexture(S, (x, y, k, c) => {
    const strata = Math.sin(y / S * Math.PI * 2 * 9 + r1[k] * 9) * 0.5 + 0.5;
    let col = mixC([92, 88, 82], [142, 134, 122], r2[k] * 0.7 + strata * 0.3);
    col = mixC(col, [106, 112, 76], smoothstep(0.62, 0.78, r1[k]) * 0.55);           // Flechten
    const crack = smoothstep(0.035, 0.0, rc.f2[k] - rc.f1[k]) * smoothstep(0.45, 0.65, r1[k]);
    col = mixC(col, [52, 48, 44], crack * 0.5);
    const facet = 0.94 + 0.1 * rc.id[k] + 0.12 * (r2[k] - 0.5);
    c[0] = col[0] * facet; c[1] = col[1] * facet; c[2] = col[2] * facet;
  });
  // --- Sand: feine Körnung, Rippel ---
  const s1 = periodicFbm(S, 8, 4, seed + 21), sg = periodicFbm(S, 128, 2, seed + 23);
  const sand = toTexture(S, (x, y, k, c) => {
    const ripple = Math.sin((y + s1[k] * 60) / S * Math.PI * 2 * 22) * 0.5 + 0.5;
    let col = mixC([176, 156, 118], [212, 194, 152], ripple * 0.4 + s1[k] * 0.6);
    const g = (sg[k] - 0.5) * 50;
    c[0] = col[0] + g; c[1] = col[1] + g; c[2] = col[2] + g * 0.9;
  });
  // --- Weg: festgetretene Erde mit Kieseln ---
  const p1 = periodicFbm(S, 8, 5, seed + 31), pc = periodicCells(S, 40, seed + 33);
  const path = toTexture(S, (x, y, k, c) => {
    let col = mixC([96, 76, 54], [138, 114, 82], p1[k]);
    const pebble = smoothstep(0.42, 0.3, pc.f1[k]);
    col = mixC(col, mixC([112, 100, 86], [150, 136, 116], pc.id[k]), pebble * 0.5 * smoothstep(0.35, 0.65, p1[k] + pc.id[k] * 0.4));
    const shade = 1 - smoothstep(0.3, 0.45, pc.f1[k]) * pebble * 0.15;
    c[0] = col[0] * shade; c[1] = col[1] * shade; c[2] = col[2] * shade;
  });
  return { grass, rock, sand, path };
}

// Blätter-Atlas: 2×2 Felder mit Blattbüscheln (Laub, Birke, Kiefernnadeln, Busch)
export function makeLeafAtlas(seed = 3) {
  const S = 512, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  const r = rng(seed);
  const cell = S / 2;
  const drawLeaf = (x, y, len, wid, ang, col) => {
    g.save(); g.translate(x, y); g.rotate(ang);
    g.fillStyle = col; g.beginPath(); g.moveTo(0, 0);
    g.quadraticCurveTo(wid, len * 0.45, 0, len); g.quadraticCurveTo(-wid, len * 0.45, 0, 0); g.fill();
    g.strokeStyle = 'rgba(30,40,10,0.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, len * 0.9); g.stroke();
    g.restore();
  };
  const tones = (h, s, l) => `hsl(${h + r.range(-8, 8)},${s + r.range(-8, 8)}%,${l + r.range(-10, 10)}%)`;
  const cluster = (ox, oy, kind) => {
    const cx = ox + cell / 2, cy = oy + cell / 2;
    if (kind === 2) { // Kiefer: Nadelfächer
      for (let b = 0; b < 16; b++) {
        const bx = cx + r.range(-75, 75), by = cy + r.range(-75, 75);
        const a0 = r.range(0, 6.28);
        for (let n = 0; n < 48; n++) {
          const a = a0 + r.range(-1.2, 1.2), l = r.range(22, 42);
          g.strokeStyle = tones(105, 32, 24); g.lineWidth = 2;
          g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.cos(a) * l, by + Math.sin(a) * l); g.stroke();
        }
      }
      return;
    }
    const count = kind === 3 ? 120 : 105;
    for (let n = 0; n < count; n++) {
      const a = r.range(0, 6.28), d = Math.sqrt(r()) * 100;
      const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
      const len = kind === 1 ? r.range(16, 24) : r.range(22, 34), wid = kind === 1 ? len * 0.55 : len * 0.42;
      const col = kind === 1 ? tones(78, 50, 40) : kind === 3 ? tones(96, 38, 26) : tones(92, 44, 28);
      drawLeaf(x, y, len, wid, r.range(0, 6.28), col);
    }
  };
  cluster(0, 0, 0); cluster(cell, 0, 1); cluster(0, cell, 2); cluster(cell, cell, 3);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.premultiplyAlpha = false;
  return t;
}

// Blüten-Atlas: 4 Felder (Margerite, Hahnenfuß, Glockenblume-Violett, Halm mit Rispe)
export function makeFlowerAtlas() {
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'), c = S / 2;
  const stem = (x, y0, y1) => { g.strokeStyle = '#3e5a22'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y1); g.quadraticCurveTo(x + 6, (y0 + y1) / 2, x, y0); g.stroke(); };
  const bloom = (ox, oy, petals, rad, col, center) => {
    const x = ox + c / 2, y = oy + 40; stem(x, y, oy + c);
    for (let p = 0; p < petals; p++) { const a = p / petals * 6.28; g.fillStyle = col; g.beginPath(); g.ellipse(x + Math.cos(a) * rad, y + Math.sin(a) * rad, rad * 0.95, rad * 0.45, a, 0, 6.28); g.fill(); }
    g.fillStyle = center; g.beginPath(); g.arc(x, y, rad * 0.55, 0, 6.28); g.fill();
  };
  bloom(0, 0, 12, 13, '#f3efe4', '#e3b52a');
  bloom(c, 0, 5, 12, '#f2cf2e', '#c98a12');
  // Glockenblumen
  { const x = c / 2, oy = c; stem(x, oy + 20, oy + c); for (let k = 0; k < 4; k++) { const yy = oy + 26 + k * 18; g.fillStyle = '#7d5fc4'; g.beginPath(); g.moveTo(x + (k % 2 ? 8 : -8), yy); g.lineTo(x + (k % 2 ? 22 : -22), yy + 16); g.lineTo(x + (k % 2 ? 2 : -2), yy + 16); g.fill(); } }
  // Rispengras
  { const x = c + c / 2, oy = c; stem(x, oy + 10, oy + c); for (let k = 0; k < 14; k++) { g.fillStyle = '#b8a670'; g.beginPath(); g.ellipse(x + (k % 2 ? 6 : -6), oy + 14 + k * 6, 5, 2.5, k % 2 ? 0.6 : -0.6, 0, 6.28); g.fill(); } }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Rinde: senkrechte Furchen
export function makeBarkTexture(seed = 41, birch = false) {
  const S = 256;
  const n = periodicFbm(S, 8, 5, seed), f = periodicFbm(S, 32, 3, seed + 1);
  return toTexture(S, (x, y, k, c) => {
    if (birch) {
      const band = smoothstep(0.62, 0.7, periodicSample(n, S, x * 4, y * 0.25));
      const col = mixC([226, 222, 210], [42, 38, 34], band * 0.9);
      c[0] = col[0] * (0.9 + 0.1 * f[k]); c[1] = col[1] * (0.9 + 0.1 * f[k]); c[2] = col[2] * (0.9 + 0.1 * f[k]);
      return;
    }
    const groove = Math.abs(Math.sin((x / S * 14 + n[k] * 3) * Math.PI));
    const col = mixC([46, 34, 26], [104, 86, 66], groove * 0.7 + f[k] * 0.3);
    c[0] = col[0]; c[1] = col[1]; c[2] = col[2];
  });
}
function periodicSample(arr, S, x, y) { const xi = ((Math.floor(x) % S) + S) % S, yi = ((Math.floor(y) % S) + S) % S; return arr[yi * S + xi]; }

// Wasser-Normalenkarte aus kachelbarem Rauschen
export function makeWaterNormals(seed = 61) {
  const S = 256;
  const h = periodicFbm(S, 8, 5, seed, 0.55);
  return toTexture(S, (x, y, k, c) => {
    const hx = h[y * S + ((x + 1) % S)] - h[y * S + ((x - 1 + S) % S)];
    const hy = h[((y + 1) % S) * S + x] - h[((y - 1 + S) % S) * S + x];
    const nx = -hx * 6, ny = -hy * 6, nz = 1, l = Math.hypot(nx, ny, nz);
    c[0] = (nx / l * 0.5 + 0.5) * 255; c[1] = (ny / l * 0.5 + 0.5) * 255; c[2] = (nz / l * 0.5 + 0.5) * 255;
  }, { srgb: false });
}

// Leinen für die Laken: Webstruktur mit eingesticktem Kartengitter
export function makeLinenTexture() {
  const S = 256;
  const n = periodicFbm(S, 16, 3, 91);
  return toTexture(S, (x, y, k, c) => {
    const weave = ((x & 1) ^ (y & 1)) ? 0.96 : 1.0;
    let v = (232 + n[k] * 18) * weave;
    const grid = (x % 64 === 0 || y % 64 === 0) ? 1 : 0;
    const cont = Math.abs(Math.sin(Math.hypot(x - 128, y - 140) * 0.09 + n[k] * 3)) < 0.06 ? 1 : 0;
    const ink = Math.max(grid * 0.5, cont * 0.35);
    c[0] = lerp(v, 70, ink); c[1] = lerp(v * 0.98, 86, ink); c[2] = lerp(v * 0.93, 120, ink);
  });
}

// Gesicht der Kartografin: eine Kompassrose auf Pergament (Nadel separat als Mesh)
export function makeCompassFace() {
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'), c = S / 2;
  const grd = g.createRadialGradient(c, c, 10, c, c, c);
  grd.addColorStop(0, '#f1e6cc'); grd.addColorStop(1, '#cdb88d');
  g.fillStyle = grd; g.fillRect(0, 0, S, S);
  g.strokeStyle = '#6a4a26'; g.lineWidth = 3; g.beginPath(); g.arc(c, c, c * 0.86, 0, 6.28); g.stroke();
  g.lineWidth = 1; g.beginPath(); g.arc(c, c, c * 0.78, 0, 6.28); g.stroke();
  for (let i = 0; i < 32; i++) { const a = i / 32 * 6.28, r0 = c * (i % 4 ? 0.8 : 0.72); g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.lineTo(c + Math.cos(a) * c * 0.86, c + Math.sin(a) * c * 0.86); g.stroke(); }
  // achtstrahliger Stern
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * 6.28 - Math.PI / 2, long = i % 2 === 0, r0 = long ? c * 0.66 : c * 0.42, w = long ? 0.16 : 0.2;
    g.fillStyle = i % 2 ? '#9a7442' : '#3c2c1c';
    g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a - w) * r0 * 0.35, c + Math.sin(a - w) * r0 * 0.35); g.lineTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.closePath(); g.fill();
    g.fillStyle = i % 2 ? '#c9a46a' : '#6b5232';
    g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a + w) * r0 * 0.35, c + Math.sin(a + w) * r0 * 0.35); g.lineTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.closePath(); g.fill();
  }
  g.fillStyle = '#3c2c1c'; g.font = 'bold 22px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('N', c, c - c * 0.92 + 14); g.fillText('S', c, c + c * 0.92 - 14); g.fillText('O', c + c * 0.92 - 14, c); g.fillText('W', c - c * 0.92 + 14, c);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function applyAnisotropy(list, renderer) {
  const max = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  for (const t of list) { t.anisotropy = max; t.needsUpdate = true; }
}

// Holz: Planken mit Maserung
export function makeWoodTexture(seed = 71) {
  const S = 256;
  const n = periodicFbm(S, 4, 5, seed), f = periodicFbm(S, 64, 2, seed + 2);
  return toTexture(S, (x, y, k, c) => {
    const ring = Math.sin((y / S * 40 + n[k] * 8) * Math.PI) * 0.5 + 0.5;
    const plank = (x % 64 < 2) ? 0.55 : 1;
    const col = mixC([70, 50, 34], [128, 98, 68], ring * 0.6 + f[k] * 0.4);
    c[0] = col[0] * plank; c[1] = col[1] * plank; c[2] = col[2] * plank;
  });
}

// ---------------- Hafenstadt ----------------
// Normalenkarte aus einem Höhenfeld (periodisch)
function heightToNormal(S, h, strength) {
  return toTexture(S, (x, y, k, c) => {
    const hx = h[y * S + ((x + 1) % S)] - h[y * S + ((x - 1 + S) % S)];
    const hy = h[((y + 1) % S) * S + x] - h[((y - 1 + S) % S) * S + x];
    const nx = -hx * strength, ny = -hy * strength, l = Math.hypot(nx, ny, 1);
    c[0] = (nx / l * 0.5 + 0.5) * 255; c[1] = (ny / l * 0.5 + 0.5) * 255; c[2] = (1 / l * 0.5 + 0.5) * 255;
  }, { srgb: false });
}

// Backstein (Klinker der Speicherstadt): 256 px = 1 m, Läuferverband, dunkle Fugen
export function makeBrickTextures(seed = 211) {
  const S = 256, BH = 18, BW = 60, MO = 3;
  const n = periodicFbm(S, 16, 3, seed), R = rng(seed);
  const tint = []; for (let i = 0; i < 400; i++) tint.push([R(), R(), R()]);
  const h = new Float32Array(S * S);
  const map = toTexture(S, (x, y, k, c) => {
    const row = Math.floor(y / BH), off = (row % 2) * (BW / 2);
    const xx = (x + off) % S, col = Math.floor(xx / BW);
    const lx = xx - col * BW, ly = y - row * BH;
    const mortar = lx < MO || ly < MO;
    const t = tint[(row * 7 + col * 13) % tint.length];
    const base = mixC(mixC([118, 52, 38], [86, 40, 40], t[0]), [140, 78, 52], t[1] * 0.35);
    const burnt = t[2] > 0.85 ? 0.62 : 1;
    const v = 0.86 + n[k] * 0.28;
    let col3 = mortar ? [92, 88, 82] : [base[0] * v * burnt, base[1] * v * burnt, base[2] * v * burnt];
    h[k] = mortar ? 0 : 0.7 + n[k] * 0.3 - (Math.min(lx - MO, ly - MO) < 2 ? 0.25 : 0);
    c[0] = col3[0]; c[1] = col3[1]; c[2] = col3[2];
  });
  return { map, normal: heightToNormal(S, h, 5) };
}

// Kopfsteinpflaster: 256 px = 2 m, Reihen mit Versatz, gewölbte Steine, Fugen halten Wasser
export function makeCobbleTextures(seed = 223) {
  const S = 256, CW = 26, CH = 22;
  const n = periodicFbm(S, 8, 4, seed), R = rng(seed);
  const tint = []; for (let i = 0; i < 300; i++) tint.push([R(), R()]);
  const h = new Float32Array(S * S), wet = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const row = Math.floor(y / CH), off = (row % 2) * (CW / 2) + (row * 5 % 7);
    const xx = (x + off) % S, col = Math.floor(xx / CW);
    const dx = (xx - col * CW - CW / 2) / (CW / 2), dy = (y - row * CH - CH / 2) / (CH / 2);
    const d = Math.pow(Math.pow(Math.abs(dx), 2.6) + Math.pow(Math.abs(dy), 2.6), 1 / 2.6);
    const k = y * S + x;
    h[k] = Math.max(0, 1 - d * d) * (0.8 + n[k] * 0.4);
    wet[k] = d > 0.86 ? 1 : 0;
  }
  const map = toTexture(S, (x, y, k, c) => {
    const row = Math.floor(y / CH), off = (row % 2) * (CW / 2) + (row * 5 % 7), col = Math.floor(((x + off) % S) / CW);
    const t = tint[(row * 11 + col * 17) % tint.length];
    const stone = mixC(mixC([92, 92, 98], [112, 100, 88], t[0]), [70, 74, 84], t[1] * 0.5);
    const v = 0.75 + h[k] * 0.35 + n[k] * 0.15;
    const g = wet[k] ? 0.35 : v;
    c[0] = stone[0] * g; c[1] = stone[1] * g; c[2] = stone[2] * g;
  });
  // Rauheit: Steine nass glänzend, Fugen fast spiegelnd (Pfützen)
  const rough = toTexture(S, (x, y, k, c) => { const r = wet[k] ? 30 : 120 + n[k] * 60 - h[k] * 30; c[0] = c[1] = c[2] = r; }, { srgb: false });
  return { map, normal: heightToNormal(S, h, 3.5), rough };
}

// Schlick im Hafenbecken und in den Kanalbetten
export function makeMudTexture(seed = 229) {
  const S = 256, n = periodicFbm(S, 8, 5, seed), m = periodicFbm(S, 32, 2, seed + 1);
  return toTexture(S, (x, y, k, c) => {
    const v = 0.6 + n[k] * 0.5, p = m[k] > 0.62 ? 0.55 : 1;
    c[0] = 58 * v * p; c[1] = 54 * v * p; c[2] = 56 * v * p;
  });
}

// Speicherfassade: 512 px = 4 × 4 m, Backstein mit Rundbogenfenster; zweite Karte: Glas leuchtet
export function makeFacadeTextures(seed = 233) {
  const S = 512, n = periodicFbm(S, 32, 3, seed), R = rng(seed);
  const brick = (x, y, k) => {
    const BH = 9, BW = 30, row = Math.floor(y / BH), off = (row % 2) * 15, xx = (x + off) % S;
    const mortar = (xx % BW) < 2 || (y % BH) < 2;
    const v = 0.8 + n[k] * 0.35, t = ((Math.floor(xx / BW) * 7 + row * 3) % 5) / 5;
    return mortar ? [80, 74, 70] : mixC([110, 48, 36], [84, 38, 40], t).map(a => a * v);
  };
  // Fenster: Breite 1,2 m, Höhe 2,2 m, Rundbogen, mittig in der Achse
  const win = (x, y) => {
    const cx = 256, x0 = cx - 77, x1 = cx + 77, y0 = 150, y1 = 430;
    if (x < x0 || x > x1 || y > y1) return 0;
    const ar = 77, acy = y0 + ar;
    if (y < acy) { const d = Math.hypot(x - cx, y - acy); if (d > ar) return 0; return d > ar - 12 ? 2 : 1; }
    if (x < x0 + 12 || x > x1 - 12 || y > y1 - 14) return 2;
    if (Math.abs(x - cx) < 5 || Math.abs(y - 300) < 5) return 2;
    return 1;
  };
  const map = toTexture(S, (x, y, k, c) => {
    const w = win(x, y);
    let col = brick(x, y, k);
    if (w === 2) col = [62, 58, 52];
    else if (w === 1) col = [22, 26, 32];
    if (y > 470) col = col.map(a => a * 0.7);   // Gesims
    c[0] = col[0]; c[1] = col[1]; c[2] = col[2];
  });
  // Leuchtkarte: 4 × 4 Fenster mit zufällig erleuchteten Scheiben (wird mit repeat 1/4 über die Fassade gelegt)
  const on = []; for (let i = 0; i < 16; i++) on.push(R() < 0.42 ? 0.55 + R() * 0.45 : 0);
  const glow = toTexture(S, (x, y, k, c) => {
    const tx = Math.floor(x / 128), ty = Math.floor(y / 128), w = win((x % 128) * 4, (y % 128) * 4);
    const v = w === 1 ? 255 * on[ty * 4 + tx] * (0.8 + n[k] * 0.2) : 0;
    c[0] = v; c[1] = v * 0.7; c[2] = v * 0.36;
  });
  return { map, glow };
}

// ---------------- Tanzwald ----------------
// Dielenparkett, 256 px = 2 m: Stäbe 12,5 cm breit, 1 m lang, versetzte Stöße, Lack-Glanz in der Rauheit
export function makeParquetTextures(seed = 307) {
  const S = 256, W = 16, L = 128, n = periodicFbm(S, 8, 3, seed), g = periodicFbm(S, 64, 2, seed + 5), R = rng(seed);
  const tint = []; for (let i = 0; i < 512; i++) tint.push(R());
  const offs = []; for (let i = 0; i < S / W; i++) offs.push(Math.floor(R() * S));
  const h = new Float32Array(S * S), rough = new Uint8Array(S * S);
  const map = toTexture(S, (x, y, k, c) => {
    const row = Math.floor(y / W), lx = (x + offs[row]) % S, col = Math.floor(lx / L), ly = y - row * W, px = lx - col * L;
    const t = tint[(row * 7 + col * 13) % tint.length];
    const seam = ly < 1.2 || px < 1.2;
    const grain = Math.sin((px * 0.06 + ly * 0.5 + g[k] * 16) * 1.7) * 0.5 + 0.5;
    const base = mixC(mixC([150, 112, 70], [196, 156, 104], t), [120, 86, 52], grain * 0.25);
    const v2 = 0.88 + n[k] * 0.22;
    c[0] = seam ? 52 : base[0] * v2; c[1] = seam ? 36 : base[1] * v2; c[2] = seam ? 24 : base[2] * v2;
    h[k] = seam ? 0 : 1;
    rough[k] = seam ? 255 : 90 + t * 60 + n[k] * 40;
  });
  const roughMap = toTexture(S, (x, y, k, c) => { c[0] = c[1] = c[2] = rough[k]; }, { srgb: false });
  return { map, normal: heightToNormal(S, h, 2), rough: roughMap };
}

// ---------------- Region 4: Papierwüste ----------------
// Sand aus Papier: helle Bögen mit Falzkanten, Konfetti-Körnung, leichte Schriftschatten
export function makePaperDesertTextures(seed = 401) {
  const S = 512;
  const n1 = periodicFbm(S, 4, 5, seed), n2 = periodicFbm(S, 64, 3, seed + 3), cells = periodicCells(S, 3, seed + 5), conf = periodicCells(S, 90, seed + 7);
  const sand = toTexture(S, (x, y, k, c) => {
    // Bögen: Zellen als übereinanderliegende Blätter, Kanten als feine Schattenlinie
    let col = mixC([170, 150, 116], [204, 186, 152], 0.35 + 0.65 * cells.id[k] * 0.6 + n1[k] * 0.3);
    const edge = smoothstep(0.035, 0.0, cells.f2[k] - cells.f1[k]);
    col = mixC(col, [138, 122, 98], edge * 0.32);
    // Falz: diagonale Knicklinien
    const fold = Math.abs(((x + y * 0.6) / S * 5 + n1[k] * 0.4) % 1 - 0.5);
    col = mixC(col, [150, 136, 112], smoothstep(0.03, 0.0, Math.abs(fold - 0.25)) * 0.4);
    // Konfetti
    const dot = smoothstep(0.22, 0.12, conf.f1[k]) * (conf.id[k] > 0.72 ? 1 : 0);
    const pal = [[214, 96, 96], [96, 140, 200], [222, 186, 72], [110, 170, 120]][Math.floor(conf.id[k] * 97) % 4];
    col = mixC(col, pal, dot * 0.8);
    // Schriftzeilen, kaum sichtbar
    const line = (Math.floor(y / 9) % 3 === 0 && (Math.sin(x * 0.7 + Math.floor(y / 9) * 13) > -0.2)) ? 1 : 0;
    col = mixC(col, [150, 140, 128], line * 0.06 * (y % 9 < 2 ? 1 : 0));
    const g = (n2[k] - 0.5) * 18;
    c[0] = col[0] + g; c[1] = col[1] + g; c[2] = col[2] + g;
  });
  // Atlanten im Fels: waagerechte Schichten aus Buchseiten und farbigen Einbänden
  const r1 = periodicFbm(S, 8, 4, seed + 11), r2 = periodicFbm(S, 32, 3, seed + 13);
  const rock = toTexture(S, (x, y, k, c) => {
    const band = Math.floor((y + r1[k] * 18) / 22);
    const r = rng(band * 7 + 3);
    const cover = r() < 0.33;
    const covers = [[120, 52, 44], [44, 70, 104], [58, 92, 60], [138, 102, 52], [82, 46, 70]];
    let col = cover ? covers[Math.floor(r() * covers.length)] : mixC([226, 216, 196], [204, 192, 168], r());
    if (!cover) { const page = Math.sin(y * 3.1 + r2[k] * 4) * 0.5 + 0.5; col = mixC(col, [176, 164, 140], page * 0.25); }
    else { const gold = smoothstep(0.92, 1.0, Math.sin(x * 0.08 + band) * 0.5 + 0.5); col = mixC(col, [214, 178, 96], gold * 0.6); }
    const gap = (y + r1[k] * 18) % 22; col = mixC(col, [60, 50, 40], smoothstep(1.6, 0, gap) * 0.6);
    const sh = 0.9 + 0.18 * r2[k];
    c[0] = col[0] * sh; c[1] = col[1] * sh; c[2] = col[2] * sh;
  });
  // Wege: festgetretenes Packpapier
  const p1 = periodicFbm(S, 8, 5, seed + 31);
  const path = toTexture(S, (x, y, k, c) => {
    let col = mixC([170, 146, 110], [196, 174, 136], p1[k]);
    const fiber = Math.sin(x * 0.9 + p1[k] * 30) * Math.sin(y * 0.13) * 0.5 + 0.5;
    col = mixC(col, [150, 124, 92], fiber * 0.15);
    c[0] = col[0]; c[1] = col[1]; c[2] = col[2];
  });
  return { sand, rock, path };
}
