// Zugriff auf die Höhenkarte im Hauptthread: Höhe, Normale, Oberfläche und GPU-Textur.
import * as THREE from 'three';
import { WORLD } from '../core/config.js';
import { clamp } from '../core/math.js';

export class Heightfield {
  constructor(data) {
    this.N = WORLD.n;
    this.H = WORLD.half;
    this.res = WORLD.res;
    this.heights = data.heights;
    this.splat = data.splat;
    this.grass = data.grass;
    this.wheat = data.wheat;
    this.slopeArr = data.slope;
    this.texture = this.makeTexture();
  }
  idx(i, j) { return j * this.N + i; }
  inside(x, z) { return Math.abs(x) < this.H && Math.abs(z) < this.H; }

  height(x, z) {
    const N = this.N;
    const fx = clamp((x + this.H) / this.res, 0, N - 1.001), fz = clamp((z + this.H) / this.res, 0, N - 1.001);
    const i = fx | 0, j = fz | 0, tx = fx - i, tz = fz - j;
    const h = this.heights, k = j * N + i;
    const a = h[k], b = h[k + 1], c = h[k + N], d = h[k + N + 1];
    // Dreiecksweise Interpolation passend zur Gitter-Triangulierung (Diagonale von a nach d)
    if (tx > tz) return a + (b - a) * tx + (d - b) * tz;
    return a + (d - c) * tx + (c - a) * tz;
  }

  normal(x, z, out = new THREE.Vector3()) {
    const e = 0.8;
    const hl = this.height(x - e, z), hr = this.height(x + e, z), hd = this.height(x, z - e), hu = this.height(x, z + e);
    return out.set(hl - hr, 2 * e, hd - hu).normalize();
  }

  // Oberfläche an der Stelle: 'path' | 'sand' | 'rock' | 'grass' | 'water'
  surface(x, z) {
    if (this.height(x, z) < WORLD.seaLevel + 0.05) return 'water';
    const i = clamp(Math.round((x + this.H) / this.res), 0, this.N - 1), j = clamp(Math.round((z + this.H) / this.res), 0, this.N - 1);
    const k = this.idx(i, j) * 4, s = this.splat;
    const p = s[k], sa = s[k + 1], r = s[k + 2];
    const m = Math.max(p, sa, r);
    if (m < 110) return 'grass';
    return m === r ? 'rock' : m === p ? 'path' : 'sand';
  }

  // RGBA-Float-Textur: R Höhe, G Grasdichte, B Weizen, A Weg/Sand/Fels. Im Shader per texelFetch bilinear gelesen.
  makeTexture() {
    const N = this.N, arr = new Float32Array(N * N * 4);
    for (let k = 0; k < N * N; k++) {
      arr[k * 4] = this.heights[k];
      arr[k * 4 + 1] = this.grass[k] / 255;
      arr[k * 4 + 2] = this.wheat ? this.wheat[k] / 255 : 0;
      arr[k * 4 + 3] = Math.max(this.splat[k * 4] , this.splat[k * 4 + 1], this.splat[k * 4 + 2]) / 255;
    }
    const t = new THREE.DataTexture(arr, N, N, THREE.RGBAFormat, THREE.FloatType);
    t.minFilter = t.magFilter = THREE.NearestFilter;
    t.needsUpdate = true;
    return t;
  }

  // Strahl gegen Gelände (Marschieren), für Kamera und Zielen
  raycast(origin, dir, maxDist = 200, step = 0.5) {
    let prev = 0;
    for (let t = step; t < maxDist; t += step) {
      const x = origin.x + dir.x * t, y = origin.y + dir.y * t, z = origin.z + dir.z * t;
      if (y < this.height(x, z)) {
        // Verfeinern
        let a = prev, b = t;
        for (let k = 0; k < 8; k++) { const m = (a + b) / 2; const yy = origin.y + dir.y * m; if (yy < this.height(origin.x + dir.x * m, origin.z + dir.z * m)) b = m; else a = m; }
        return a;
      }
      prev = t;
      if (t > 30) step = 1.0;
    }
    return null;
  }
}

// GLSL-Baustein: bilineares Lesen der Höhenkarte (Float-Textur ohne Filter-Erweiterung)
export const HEIGHT_GLSL = /* glsl */`
uniform sampler2D uHeightTex;
uniform float uWorldHalf;
vec4 hfSample(vec2 xz) {
  vec2 f = clamp(xz + uWorldHalf, vec2(0.0), vec2(uWorldHalf * 2.0 - 0.001));
  ivec2 i = ivec2(floor(f));
  vec2 t = fract(f);
  vec4 a = texelFetch(uHeightTex, i, 0);
  vec4 b = texelFetch(uHeightTex, i + ivec2(1, 0), 0);
  vec4 c = texelFetch(uHeightTex, i + ivec2(0, 1), 0);
  vec4 d = texelFetch(uHeightTex, i + ivec2(1, 1), 0);
  return mix(mix(a, b, t.x), mix(c, d, t.x), t.y);
}
`;
