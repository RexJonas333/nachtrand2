// Gelände aus Kacheln mit Detailstufen. Material: physikalisch beleuchtet, Oberflächen werden im Shader gemischt
// (Wiese, Fels mit Dreifachprojektion an Steilhängen, Sand, Weg) und gegen sichtbare Kachelwiederholung variiert.
import * as THREE from 'three';
import { seasonUniforms } from './season.js';
import { WORLD } from '../core/config.js';

export class Terrain {
  constructor(scene, hf, tex) {
    this.scene = scene;
    this.hf = hf;
    this.group = new THREE.Group();
    this.group.name = 'terrain';
    scene.add(this.group);
    this.material = this.makeMaterial(tex);
    this.chunks = [];
    this.lodDist = [100, 240]; // Meter: darunter Stufe 1 m, dann 2 m, sonst 4 m
    const C = WORLD.chunk, count = WORLD.size / C;
    for (let cz = 0; cz < count; cz++) for (let cx = 0; cx < count; cx++) {
      this.chunks.push({ cx, cz, x0: cx * C - WORLD.half, z0: cz * C - WORLD.half, meshes: [null, null, null], lod: -1 });
    }
  }

  // Baut alle Kacheln in kleinen Portionen (für den Ladebalken)
  *buildAll() {
    for (const ch of this.chunks) {
      for (let l = 0; l < 3; l++) ch.meshes[l] = this.buildChunk(ch, 1 << l);
      ch.meshes.forEach(m => { m.visible = false; this.group.add(m); });
      yield;
    }
  }

  buildChunk(ch, step) {
    const C = WORLD.chunk, n = C / step + 1, hf = this.hf;
    const ring = n + 2; // mit Schürze gegen Spalten zwischen Detailstufen
    const pos = new Float32Array(ring * ring * 3), nor = new Float32Array(ring * ring * 3), spl = new Float32Array(ring * ring * 4);
    const tmp = new THREE.Vector3();
    const N = WORLD.n;
    let minY = 1e9, maxY = -1e9;
    for (let j = 0; j < ring; j++) for (let i = 0; i < ring; i++) {
      const ii = Math.min(Math.max(i - 1, 0), n - 1), jj = Math.min(Math.max(j - 1, 0), n - 1);
      const skirt = i === 0 || j === 0 || i === ring - 1 || j === ring - 1;
      const gx = Math.round((ch.x0 + WORLD.half) / WORLD.res) + ii * step, gz = Math.round((ch.z0 + WORLD.half) / WORLD.res) + jj * step;
      const k = gz * N + gx;
      const x = ch.x0 + ii * step, z = ch.z0 + jj * step;
      let y = hf.heights[k];
      if (skirt) y -= 2.5 * step;
      const v = (j * ring + i);
      pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z;
      hf.normal(x, z, tmp);
      nor[v * 3] = tmp.x; nor[v * 3 + 1] = tmp.y; nor[v * 3 + 2] = tmp.z;
      // Oberflächengewichte über die Schrittweite mitteln, damit ferne Kacheln nicht flimmern
      let r = 0, g = 0, b = 0, a = 0, c = 0;
      const rad = step > 1 ? 1 : 0;
      for (let dj = -rad; dj <= rad; dj++) for (let di = -rad; di <= rad; di++) {
        const qx = Math.min(Math.max(gx + di, 0), N - 1), qz = Math.min(Math.max(gz + dj, 0), N - 1), q = (qz * N + qx) * 4;
        r += hf.splat[q]; g += hf.splat[q + 1]; b += hf.splat[q + 2]; a += hf.splat[q + 3]; c++;
      }
      spl[v * 4] = r / c / 255; spl[v * 4 + 1] = g / c / 255; spl[v * 4 + 2] = b / c / 255; spl[v * 4 + 3] = a / c / 255;
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
    const idx = [];
    for (let j = 0; j < ring - 1; j++) for (let i = 0; i < ring - 1; i++) {
      const a = j * ring + i, b = a + 1, c = a + ring, d = c + 1;
      idx.push(a, d, b, a, c, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('splat', new THREE.BufferAttribute(spl, 4));
    geo.setIndex(ring * ring > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
    geo.boundingBox = new THREE.Box3(new THREE.Vector3(ch.x0, minY, ch.z0), new THREE.Vector3(ch.x0 + C, maxY, ch.z0 + C));
    geo.boundingSphere = geo.boundingBox.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(geo, this.material);
    m.receiveShadow = true;
    m.castShadow = step === 1;   // nur die nahe Stufe wirft Schatten (Hügel, Klippen)
    m.matrixAutoUpdate = false;
    m.name = `chunk_${ch.cx}_${ch.cz}_s${step}`;
    // Unterwasser-Kacheln ganz außen ohne Land: keine Schatten
    if (maxY < -3) m.castShadow = false;
    return m;
  }

  update(camPos) {
    for (const ch of this.chunks) {
      const cx = ch.x0 + WORLD.chunk / 2, cz = ch.z0 + WORLD.chunk / 2;
      const d = Math.hypot(camPos.x - cx, camPos.z - cz) - WORLD.chunk * 0.5;
      const lod = d < this.lodDist[0] ? 0 : d < this.lodDist[1] ? 1 : 2;
      if (lod !== ch.lod) {
        if (ch.lod >= 0) ch.meshes[ch.lod].visible = false;
        ch.meshes[lod].visible = true;
        ch.lod = lod;
      }
    }
  }

  dispose() {
    for (const ch of this.chunks) for (const m of ch.meshes) if (m) { m.geometry.dispose(); }
    this.scene.remove(this.group);
    this.material.dispose();
  }

  setLodScale(s) { this.lodDist = [100 * s, 240 * s]; }

  makeMaterial(tex) {
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0.0, color: 0xffffff });
    mat.name = 'terrain';
    const u = this.uniforms = {
      tGrass: { value: tex.grass }, tRock: { value: tex.rock }, tSand: { value: tex.sand }, tPath: { value: tex.path },
      uWet: { value: 0 },
      uGrassTint: seasonUniforms.uGrassTint, uSnow: seasonUniforms.uSnow,
    };
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
          attribute vec4 splat;
          varying vec4 vSplat;
          varying vec3 vWPos;
          varying vec3 vWNor;`)
        .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
          vSplat = splat;
          vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vWNor = normalize(mat3(modelMatrix) * objectNormal);`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform sampler2D tGrass, tRock, tSand, tPath;
          uniform float uWet, uSnow;
          uniform vec3 uGrassTint;
          varying vec4 vSplat;
          varying vec3 vWPos;
          varying vec3 vWNor;
          float th21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
          float tnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(th21(i), th21(i + vec2(1, 0)), f.x), mix(th21(i + vec2(0, 1)), th21(i + vec2(1, 1)), f.x), f.y); }
          // Zwei Maßstäbe, leicht gedreht, gegen Kachelmuster
          vec3 tex2(sampler2D t, vec2 p, float s) {
            vec3 a = texture2D(t, p * s).rgb;
            vec2 q = mat2(0.8, -0.6, 0.6, 0.8) * p * s * 0.27 + 0.37;
            vec3 b = texture2D(t, q).rgb;
            return mix(a, b, 0.42);
          }
          vec3 triRock(vec3 p, vec3 n, float s) {
            vec3 w = pow(abs(n), vec3(4.0)); w /= (w.x + w.y + w.z);
            vec3 a = texture2D(tRock, p.zy * s).rgb * w.x + texture2D(tRock, p.xz * s).rgb * w.y + texture2D(tRock, p.xy * s).rgb * w.z;
            float s2 = s * 4.3;
            vec3 b = texture2D(tRock, p.zy * s2).rgb * w.x + texture2D(tRock, p.xz * s2).rgb * w.y + texture2D(tRock, p.xy * s2).rgb * w.z;
            return a * (0.55 + 0.9 * dot(b, vec3(0.333)));
          }`)
        .replace('#include <map_fragment>', `
          vec2 wp = vWPos.xz;
          float macro = tnoise(wp * 0.02) * 0.6 + tnoise(wp * 0.07) * 0.4;
          vec3 cGrass = tex2(tGrass, wp, 0.22);
          cGrass *= mix(vec3(0.82, 0.9, 0.7), vec3(1.12, 1.05, 0.88), macro);   // satte und trockene Flecken
          cGrass *= uGrassTint;
          vec3 cSand = tex2(tSand, wp, 0.18);
          vec3 cPath = tex2(tPath, wp, 0.3);
          vec3 cRock = triRock(vWPos, normalize(vWNor), 0.09);
          vec4 sp = vSplat;
          float slopeRock = smoothstep(0.80, 0.62, vWNor.y);
          float rockW = max(sp.b, slopeRock);
          float sandW = sp.g * (1.0 - rockW);
          float pathW = sp.r * (1.0 - rockW);
          // Ränder mit Rauschen aufbrechen
          float edgeN = tnoise(wp * 0.9) - 0.5;
          sandW = clamp(sandW + edgeN * 0.35 * sandW * (1.0 - sandW) * 4.0, 0.0, 1.0);
          pathW = clamp(pathW + edgeN * 0.5 * pathW * (1.0 - pathW) * 4.0, 0.0, 1.0);
          vec3 albedo = cGrass;
          albedo = mix(albedo, cSand, sandW);
          albedo = mix(albedo, cPath, pathW);
          albedo = mix(albedo, cRock, smoothstep(0.25, 0.65, rockW + edgeN * 0.2));
          // Schnee: auf flachen Stellen über dem Wasser, mit Verwehungen
          float snowW = uSnow * smoothstep(0.55, 0.85, vWNor.y) * smoothstep(0.1, 0.9, vWPos.y) * smoothstep(0.15, 0.55, macro + edgeN * 0.4 + 0.35);
          albedo = mix(albedo, vec3(0.86, 0.9, 0.97) * (0.92 + 0.08 * macro), snowW);
          // nasser, dunkler Saum an der Wasserlinie und unter Wasser
          float wetLine = smoothstep(1.1, 0.15, vWPos.y);
          albedo *= mix(1.0, 0.55, wetLine);
          albedo = mix(albedo, albedo * vec3(0.45, 0.55, 0.7), smoothstep(0.0, -3.0, vWPos.y));
          diffuseColor.rgb *= albedo;
          float terrRough = mix(mix(0.95, 0.75, rockW), 0.6, snowW) - wetLine * 0.45;
        `)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp(terrRough, 0.25, 1.0);`);
    };
    mat.customProgramCacheKey = () => 'terrain_v2';
    return mat;
  }
}
