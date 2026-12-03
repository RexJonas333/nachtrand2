// Gras als GPU-Instanzen, die mit dem Spieler mitwandern (Positionen werden im Shader umgebrochen).
// Ein Draw Call pro Schicht. Dichte und Höhe kommen aus der Höhenkarten-Textur, Wind und Spieler biegen die Halme.
import * as THREE from 'three';
import { HEIGHT_GLSL } from './heightfield.js';
import { skyUniforms } from './sky.js';
import { rng } from '../core/math.js';
import { seasonUniforms } from './season.js';

export const grassUniforms = {
  uCenter: { value: new THREE.Vector2() },
  uPlayer: { value: new THREE.Vector3(0, -100, 0) },
  uTime: { value: 0 },
  uWindDir: { value: new THREE.Vector2(0.86, 0.5) },
  uWindStrength: { value: 1 },
};

function bladeGeometry(segments = 5) {
  const pos = [], idx = [];
  for (let s = 0; s <= segments; s++) {
    const t = s / segments;
    const w = 0.5 * (1 - Math.pow(t, 1.4)) + 0.02;
    if (s < segments) { pos.push(-w, t, 0, w, t, 0); }
    else pos.push(0, 1, 0);
  }
  for (let s = 0; s < segments - 1; s++) { const a = s * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const last = (segments - 1) * 2; idx.push(last, last + 1, last + 2);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  g.setIndex(idx);
  return g;
}

export class GrassLayer {
  constructor(scene, hfUniforms, { count, size, minDist = 0, bladeW = 0.045, bladeH = 0.42, segments = 4, name = 'grass', wheat = false }) {
    this.size = size;
    const geo = bladeGeometry(segments);
    this.geo = geo;
    this.maxCount = count;
    const r = rng(1234 + count);
    const off = new Float32Array(count * 2), rnd = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      off[i * 2] = r() * size; off[i * 2 + 1] = r() * size;
      rnd[i * 4] = r(); rnd[i * 4 + 1] = r(); rnd[i * 4 + 2] = r() * Math.PI * 2; rnd[i * 4 + 3] = r();
    }
    geo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(off, 2));
    geo.setAttribute('aRand', new THREE.InstancedBufferAttribute(rnd, 4));
    geo.instanceCount = count;
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);

    const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.95, metalness: 0, envMapIntensity: 0.35 });
    mat.name = name;
    const local = { uSize: { value: size }, uMinDist: { value: minDist }, uBladeW: { value: bladeW }, uBladeH: { value: bladeH }, uDensity: { value: 1 } };
    this.uniforms = local;
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, hfUniforms, grassUniforms, local, { uGrassTint: seasonUniforms.uGrassTint, uSnow: seasonUniforms.uSnow, uBloom: seasonUniforms.uBloom, uSunDir: skyUniforms.uSunDir, uSunColor: skyUniforms.uSunColor, uSunVis: skyUniforms.uSunVis });
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
          #define WHEAT ${wheat ? 'true' : 'false'}
          ${HEIGHT_GLSL}
          attribute vec2 aOffset;
          attribute vec4 aRand;
          uniform vec2 uCenter, uWindDir;
          uniform vec3 uPlayer, uSunDir, uSunColor;
          uniform float uTime, uWindStrength, uSize, uMinDist, uBladeW, uBladeH, uDensity, uSunVis, uSnow, uBloom;
          uniform vec3 uGrassTint;
          varying vec3 vGCol;
          varying float vTip;
          varying vec3 vBack;
          float gh(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
          float gn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(gh(i), gh(i + vec2(1, 0)), f.x), mix(gh(i + vec2(0, 1)), gh(i + vec2(1, 1)), f.x), f.y); }`)
        .replace('#include <beginnormal_vertex>', `
          vec2 wxz = uCenter + mod(aOffset - uCenter, uSize) - uSize * 0.5;
          vec4 hs = hfSample(wxz);
          float dist = length(wxz - uCenter);
          float fade = 1.0 - smoothstep(uSize * 0.36, uSize * 0.5, dist);
          fade *= smoothstep(uMinDist, uMinDist + 6.0, dist);
          float macro = gn(wxz * 0.045);
          float dens = WHEAT ? hs.b : hs.g;
          float keep = step(aRand.x, dens * uDensity * (0.75 + 0.5 * macro));
          float bh = uBladeH * (0.5 + 0.8 * aRand.y) * mix(0.65, 1.35, macro) * (0.6 + 0.6 * hs.g);
          bh *= fade * keep;
          if (WHEAT) bh = uBladeH * (0.85 + 0.3 * aRand.y) * fade * keep * smoothstep(0.0, 0.3, hs.b);
          if (hs.r < 0.4) bh = 0.0;
          float ang = aRand.z;
          vec2 fwd = vec2(cos(ang), sin(ang));
          float t = position.y;
          // Wind: wandernde Böen
          float gust = gn(wxz * 0.08 - uWindDir * uTime * 1.6) * 0.8 + gn(wxz * 0.35 - uWindDir * uTime * 3.0) * 0.25;
          vec2 wind = uWindDir * (0.15 + gust * 0.75) * uWindStrength + vec2(sin(uTime * 2.3 + aRand.w * 20.0), cos(uTime * 1.9 + aRand.w * 13.0)) * 0.05;
          // Spieler drückt die Halme weg
          vec2 away = wxz - uPlayer.xz;
          float pd = length(away);
          float push = (1.0 - smoothstep(0.2, 1.3, pd)) * step(abs(uPlayer.y - hs.r), 1.6);
          vec2 bend = fwd * (0.25 + aRand.w * 0.3) + wind + (pd > 0.001 ? away / pd : vec2(0.0)) * push * 1.4;
          float curve = t * t;
          float wmul = WHEAT ? (t > 0.72 ? 2.6 : 0.7) : 1.0;
          vec3 local = vec3(-fwd.y, 0.0, fwd.x) * position.x * uBladeW * wmul * (0.7 + 0.6 * aRand.w) * (bh > 0.0 ? 1.0 : 0.0);
          local.y = t * bh * (1.0 - 0.35 * push);
          local.xz += bend * curve * bh * 0.75;
          vec3 bladeN = normalize(vec3(fwd.x, 0.35, fwd.y));
          vec3 objectNormal = normalize(mix(bladeN, vec3(0.0, 1.0, 0.0), 0.55 + 0.3 * t));
          #ifdef USE_TANGENT
            vec3 objectTangent = vec3(1.0, 0.0, 0.0);
          #endif
          // Farbe: dunkle Wurzel, helle Spitze, trockene und blühende Flecken
          vec3 lush = vec3(0.09, 0.22, 0.03), dry = vec3(0.40, 0.33, 0.09), fresh = vec3(0.24, 0.38, 0.05);
          float patchN = gn(wxz * 0.11 + 17.0);
          vec3 tipC = mix(mix(lush, fresh, aRand.w), dry, smoothstep(0.5, 0.85, macro * 0.7 + patchN * 0.3) * 0.85);
          tipC *= 0.85 + 0.3 * aRand.y;
                    vGCol = mix(vec3(0.018, 0.035, 0.008), tipC, smoothstep(0.0, 0.85, t));
          // Jahreszeit: Färbung, Blüten an einzelnen Spitzen, Schnee auf den Halmen
          vGCol *= uGrassTint;
          if (uBloom > 0.0 && aRand.x > 0.94 && t > 0.8) vGCol = mix(vGCol, mix(vec3(0.95, 0.45, 0.6), vec3(0.95, 0.9, 0.4), step(0.97, aRand.x)) * 1.2, uBloom);
          vGCol = mix(vGCol, vec3(0.78, 0.82, 0.9), uSnow * smoothstep(0.15, 0.9, t) * 0.85);
          if (WHEAT) { vec3 gold = mix(vec3(0.42, 0.30, 0.08), vec3(0.62, 0.46, 0.14), aRand.w); vGCol = mix(vec3(0.10, 0.09, 0.03), gold, smoothstep(0.0, 0.6, t)); if (t > 0.78) vGCol = gold * 1.15; }
          vTip = t;
          vec3 vd = normalize(vec3(wxz.x, hs.r + 0.5, wxz.y) - cameraPosition);
          vBack = uSunColor * pow(max(dot(vd, uSunDir), 0.0), 4.0) * t * uSunVis * 0.35;`)
        .replace('#include <begin_vertex>', `vec3 transformed = vec3(wxz.x, hs.r - 0.04, wxz.y) + local;`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vGCol;
          varying float vTip;
          varying vec3 vBack;`)
        .replace('#include <map_fragment>', `diffuseColor.rgb = vGCol;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += vBack * vGCol * 6.0;`);
    };
    mat.customProgramCacheKey = () => 'grass_v3' + (wheat ? 'w' : '');
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = false;
    this.mesh.name = name;
    scene.add(this.mesh);
  }
  setCount(n) { this.geo.instanceCount = Math.min(n, this.maxCount); this.mesh.visible = n > 0; }
}

// Blumen: statische Instanzen aus der Streuliste (Kreuz aus zwei Quads mit Atlas-Ausschnitt)
export function makeFlowers(scene, list, atlas) {
  const count = list.length / 6;
  const quad = new THREE.PlaneGeometry(0.34, 0.5, 1, 2);
  quad.translate(0, 0.25, 0);
  const q2 = quad.clone().rotateY(Math.PI / 2);
  const geo = mergeTwo(quad, q2);
  const tile = new Float32Array(count * 2);
  const mat = new THREE.MeshStandardMaterial({ map: atlas, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7 });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < count; i++) {
    const o = i * 6;
    p.set(list[o], list[o + 1] - 0.03, list[o + 2]);
    q.setFromAxisAngle(up, list[o + 3]);
    const sc = list[o + 4];
    s.set(sc, sc * (0.8 + (i % 7) * 0.06), sc);
    m.compose(p, q, s);
    mesh.setMatrixAt(i, m);
    const pal = list[o + 5];
    const t = pal === 2 ? (i % 2 ? 2 : 3) : pal;
    tile[i * 2] = (t % 2) * 0.5; tile[i * 2 + 1] = t < 2 ? 0.5 : 0.0;
  }
  geo.setAttribute('aTile', new THREE.InstancedBufferAttribute(tile, 2));
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, grassUniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec2 aTile; uniform float uTime; uniform vec2 uWindDir;`)
      .replace('#include <uv_vertex>', `#include <uv_vertex>
        vMapUv = uv * 0.5 + aTile;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 ip = vec3(instanceMatrix[3]);
        transformed.xz += uWindDir * sin(uTime * 1.7 + ip.x * 0.3 + ip.z * 0.2) * 0.06 * position.y * 2.0;`);
  };
  mat.customProgramCacheKey = () => 'flower_v1';
  mesh.receiveShadow = true;
  mesh.name = 'flowers';
  mesh.frustumCulled = false;
  scene.add(mesh);
  return mesh;
}

export function mergeTwo(a, b) {
  const g = new THREE.BufferGeometry();
  for (const name of Object.keys(a.attributes)) {
    const A = a.attributes[name], B = b.attributes[name];
    const arr = new Float32Array(A.array.length + B.array.length);
    arr.set(A.array); arr.set(B.array, A.array.length);
    g.setAttribute(name, new THREE.BufferAttribute(arr, A.itemSize));
  }
  const ia = a.index.array, ib = b.index.array, off = a.attributes.position.count;
  const idx = new Uint32Array(ia.length + ib.length);
  idx.set(ia); for (let i = 0; i < ib.length; i++) idx[ia.length + i] = ib[i] + off;
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
