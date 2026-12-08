// Jahreszeiten: vier vollständige Licht- und Wetterprofile (Himmel, Sonne, Nebel, Farbe, Gras, Laub, Schnee, Wind, Regen, Teilchen).
// Ein Profil wird weich überblendet. Regionen ohne Jahreszeiten setzen alles auf neutral zurück (resetSeasonLook).
import * as THREE from 'three';
import { oceanUniforms } from './ocean.js';

// Gemeinsame Shader-Werte für Gelände, Gras und Laub. Neutral = kein Einfluss.
export const seasonUniforms = {
  uGrassTint: { value: new THREE.Color(1, 1, 1) },
  uLeafTint: { value: new THREE.Color(1, 1, 1) },
  uLeafTint2: { value: new THREE.Color(1, 1, 1) },
  uSnow: { value: 0 },
  uBloom: { value: 0 },
};

const C = (r, g, b) => [r, g, b];
// Farbmultiplikatoren für Zenit, Horizont, Sonne; Nebelfarbe (sRGB-Hex) und wie stark sie sich durchsetzt
export const PROFILES = {
  fruehling: {
    name: 'Frühling', hour: 9.6, zen: C(0.92, 1.0, 1.0), hor: C(0.96, 1.04, 1.0), sun: C(0.98, 1.0, 0.96), sunI: 0.72, hemiI: 1.18,
    fog: C(0.62, 0.70, 0.66), fogK: 0.55, fogD: 1.55, cloud: 0.74, sat: 1.07, shadow: C(0.94, 1.0, 1.04), high: C(1.0, 1.03, 0.95),
    grass: C(0.82, 1.18, 0.72), leaf: C(0.78, 1.22, 0.72), leaf2: C(1.6, 1.15, 1.35), snow: 0, bloom: 0.7, wind: 1.0, rain: 0.85, heat: 0,
    wave: 0.8, level: 0.45, ice: 0, part: 1, exposure: 0.04,
  },
  sommer: {
    name: 'Sommer', hour: 13.6, zen: C(0.86, 0.98, 1.22), hor: C(1.16, 1.05, 0.8), sun: C(1.08, 1.0, 0.82), sunI: 1.15, hemiI: 1.0,
    fog: C(0.92, 0.84, 0.62), fogK: 0.62, fogD: 0.55, cloud: 0.16, sat: 1.17, shadow: C(0.95, 0.96, 1.08), high: C(1.08, 1.02, 0.88),
    grass: C(1.28, 1.04, 0.52), leaf: C(1.0, 1.06, 0.78), leaf2: C(1.05, 1.0, 0.8), snow: 0, bloom: 1.0, wind: 0.6, rain: 0, heat: 0.35,
    wave: 0.55, level: 0, ice: 0, part: 2, exposure: -0.04,
  },
  herbst: {
    name: 'Herbst', hour: 17.25, zen: C(1.0, 0.9, 0.84), hor: C(1.16, 0.95, 0.74), sun: C(1.1, 0.86, 0.6), sunI: 1.0, hemiI: 0.9,
    fog: C(0.75, 0.55, 0.36), fogK: 0.55, fogD: 1.1, cloud: 0.48, sat: 1.08, shadow: C(0.9, 0.92, 1.1), high: C(1.12, 0.98, 0.82),
    grass: C(1.36, 0.96, 0.46), leaf: C(2.7, 1.15, 0.26), leaf2: C(2.5, 0.55, 0.2), snow: 0, bloom: 0, wind: 2.6, rain: 0, heat: 0,
    wave: 1.5, level: 0, ice: 0, part: 3, exposure: 0,
  },
  winter: {
    name: 'Winter', hour: 14.6, zen: C(0.92, 1.0, 1.1), hor: C(0.94, 1.0, 1.12), sun: C(0.95, 0.97, 1.08), sunI: 0.66, hemiI: 1.28,
    fog: C(0.78, 0.83, 0.9), fogK: 0.7, fogD: 1.65, cloud: 0.6, sat: 0.76, shadow: C(0.9, 0.97, 1.16), high: C(1.0, 1.0, 1.04),
    grass: C(0.9, 0.92, 0.98), leaf: C(1.7, 1.8, 2.0), leaf2: C(1.6, 1.7, 1.95), snow: 1, bloom: 0, wind: 0.8, rain: 0, heat: 0,
    wave: 0.05, level: 0, ice: 1, part: 4, exposure: -0.12,
  },
};
export const SEASON_ORDER = ['fruehling', 'sommer', 'herbst', 'winter'];
export const SEASON_COLOR = { fruehling: '#9fd88a', sommer: '#f2c94c', herbst: '#e07a3a', winter: '#a8c8f0' };

const KEYS_NUM = ['hour', 'sunI', 'hemiI', 'fogK', 'fogD', 'cloud', 'sat', 'snow', 'bloom', 'wind', 'rain', 'heat', 'wave', 'level', 'ice', 'exposure'];
const KEYS_COL = ['zen', 'hor', 'sun', 'fog', 'shadow', 'high', 'grass', 'leaf', 'leaf2'];
const clone = p => { const o = {}; for (const k of KEYS_NUM) o[k] = p[k]; for (const k of KEYS_COL) o[k] = p[k].slice(); o.part = p.part; return o; };
const ease = k => k * k * (3 - 2 * k);

// Teilchen: 1 Blütenblätter, 2 Pollen, 3 Laub, 4 Schnee. Ein einziger Draw Call, im Shader bewegt.
function makeParticles(count = 2600) {
  const pos = new Float32Array(count * 3), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) { pos[i * 3] = Math.random() * 60 - 30; pos[i * 3 + 1] = Math.random(); pos[i * 3 + 2] = Math.random() * 60 - 30; seed[i] = Math.random(); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const u = { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uWind: { value: new THREE.Vector2() }, uScale: { value: 600 }, uA: { value: new THREE.Vector4(0, 0, 0, 0) } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: /* glsl */`attribute float aSeed; uniform float uTime, uScale; uniform vec3 uCam; uniform vec2 uWind; uniform vec4 uA;
      varying vec3 vC; varying float vA; varying float vRot; varying float vKind;
      void main() {
        // uA: Gewichte der vier Arten (Blüten, Pollen, Laub, Schnee). Jedes Teilchen gehört zu einer Art.
        float k = floor(aSeed * 4.0);
        float w = k < 0.5 ? uA.x : k < 1.5 ? uA.y : k < 2.5 ? uA.z : uA.w;
        float H = 22.0;
        float fall = k < 0.5 ? 1.1 : k < 1.5 ? 0.08 : k < 2.5 ? 1.6 : 1.3;
        float drift = k < 0.5 ? 1.4 : k < 1.5 ? 0.4 : k < 2.5 ? 5.0 : 0.9;
        float ph = aSeed * 97.0;
        vec3 p = position;
        p.y = mod(position.y * H - uTime * fall * (0.7 + fract(ph) * 0.6), H) - H * 0.3;
        p.xz += uWind * uTime * drift + vec2(sin(uTime * 0.9 + ph), cos(uTime * 0.7 + ph * 1.3)) * (k < 1.5 ? 1.2 : 0.6);
        if (k > 1.5 && k < 2.5) p.y += sin(uTime * 2.3 + ph) * 0.6;
        p.xz = mod(p.xz - uCam.xz + 30.0, 60.0) - 30.0 + uCam.xz;
        p.y += uCam.y;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float size = k < 0.5 ? 0.13 : k < 1.5 ? 0.05 : k < 2.5 ? 0.2 : 0.09;
        gl_PointSize = w > 0.01 ? min(uScale * size / -mv.z, 14.0) : 0.0;
        gl_Position = projectionMatrix * mv;
        float h = fract(ph * 1.7);
        vC = k < 0.5 ? mix(vec3(1.0, 0.78, 0.86), vec3(1.0, 0.95, 0.97), h)
           : k < 1.5 ? vec3(1.0, 0.9, 0.55)
           : k < 2.5 ? mix(vec3(0.85, 0.32, 0.08), vec3(0.95, 0.66, 0.15), h)
           : vec3(0.96, 0.98, 1.0);
        vA = w * smoothstep(30.0, 14.0, length(p.xz - uCam.xz)) * smoothstep(1.2, 3.5, -mv.z) * (k > 0.5 && k < 1.5 ? 0.5 + 0.5 * sin(uTime * 3.0 + ph) : 1.0);
        vRot = uTime * (1.0 + h * 3.0) + ph; vKind = k;
      }`,
    fragmentShader: /* glsl */`varying vec3 vC; varying float vA; varying float vRot; varying float vKind;
      void main() {
        vec2 q = gl_PointCoord - 0.5;
        float c = cos(vRot), s = sin(vRot); q = mat2(c, -s, s, c) * q;
        float a;
        if (vKind < 0.5) a = smoothstep(0.5, 0.35, length(q * vec2(1.0, 2.2)));          // Blütenblatt: schmal
        else if (vKind < 1.5) a = smoothstep(0.5, 0.1, length(q));                          // Pollen: weich
        else if (vKind < 2.5) a = step(abs(q.x) + abs(q.y) * 1.6, 0.48);                    // Blatt: Raute
        else a = smoothstep(0.5, 0.2, length(q));                                           // Schneeflocke
        if (a * vA < 0.02) discard;
        gl_FragColor = vec4(vC, a * vA * 0.95);
      }`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 6;
  return { pts, u };
}

export class Seasons {
  constructor(game) {
    this.game = game;
    this.id = 'herbst';
    this.cur = clone(PROFILES.herbst);
    this.from = null; this.to = null; this.k = 1; this.dur = 1.8;
    const P = makeParticles();
    this.particles = P.pts; this.pu = P.u;
    this.partW = [0, 0, 0, 0];
    this.fogCol = new THREE.Color();
  }
  attach(R) { R.add(this.particles); R.disposables.push(this.particles); this.particles.userData.dyn = true; }
  set(id, instant = false) {
    if (!PROFILES[id]) return;
    this.id = id;
    if (instant) { this.cur = clone(PROFILES[id]); this.k = 1; this.from = this.to = null; this.partW = [0, 0, 0, 0]; this.partW[PROFILES[id].part - 1] = 1; return; }
    this.from = clone(this.cur); this.to = clone(PROFILES[id]); this.k = 0;
  }
  get blending() { return this.k < 1; }
  update(dt, t, cam) {
    if (this.k < 1 && this.to) {
      this.k = Math.min(1, this.k + dt / this.dur);
      const e = ease(this.k), a = this.from, b = this.to, c = this.cur;
      for (const key of KEYS_NUM) c[key] = a[key] + (b[key] - a[key]) * e;
      for (const key of KEYS_COL) for (let i = 0; i < 3; i++) c[key][i] = a[key][i] + (b[key][i] - a[key][i]) * e;
      c.part = b.part;
    }
    const g = this.game, c = this.cur;
    // Teilchenarten weich ein- und ausblenden
    for (let i = 0; i < 4; i++) this.partW[i] += ((c.part === i + 1 ? 1 : 0) - this.partW[i]) * Math.min(1, dt * 1.2);
    this.pu.uA.value.set(...this.partW);
    this.pu.uTime.value = t; this.pu.uCam.value.copy(cam.position);
    this.pu.uWind.value.set(g.windVec.x * 0.6, g.windVec.y * 0.6);
    this.pu.uScale.value = innerHeight * g.pipeline.pixelRatio;
    this.apply();
  }
  // Profil in Himmel, Licht, Nebel, Farbe und Shader schreiben
  apply() {
    const g = this.game, c = this.cur, A = g.atmos;
    g.hour = c.hour;
    A.mod = c;
    const F = g.pipeline.finish.uniforms;
    F.uSat.value = c.sat;
    F.uShadowTint.value.setRGB(...c.shadow);
    F.uHighTint.value.setRGB(...c.high);
    F.uHeat.value = g.settings.data.reduceMotion ? 0 : c.heat;
    seasonUniforms.uGrassTint.value.setRGB(...c.grass);
    seasonUniforms.uLeafTint.value.setRGB(...c.leaf);
    seasonUniforms.uLeafTint2.value.setRGB(...c.leaf2);
    seasonUniforms.uSnow.value = c.snow;
    seasonUniforms.uBloom.value = c.bloom;
    oceanUniforms.uWaveAmp.value = c.wave;
    oceanUniforms.uLevel.value = c.level;
    g.ocean.mesh.position.y = c.level;
  }
}

// Alles zurück auf neutral (beim Laden jeder Region)
export function resetSeasonLook(g) {
  g.atmos.mod = null;
  const F = g.pipeline.finish.uniforms;
  F.uSat.value = 1.04; F.uShadowTint.value.setRGB(0.93, 0.97, 1.08); F.uHighTint.value.setRGB(1.05, 1.0, 0.93);
  seasonUniforms.uGrassTint.value.setRGB(1, 1, 1); seasonUniforms.uLeafTint.value.setRGB(1, 1, 1); seasonUniforms.uLeafTint2.value.setRGB(1, 1, 1);
  seasonUniforms.uSnow.value = 0; seasonUniforms.uBloom.value = 0;
  oceanUniforms.uWaveAmp.value = 1; oceanUniforms.uLevel.value = 0;
  g.ocean.mesh.position.y = 0; g.ocean.mesh.visible = true;
  F.uSketch.value = 0;
}
