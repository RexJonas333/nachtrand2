// Bäume, Büsche und Steine: prozedural modelliert, als Instanzen gezeichnet (wenige Draw Calls).
import * as THREE from 'three';
import { seasonUniforms } from './season.js';
import { rng, makeNoise } from '../core/math.js';
import { skyUniforms } from './sky.js';
import { grassUniforms } from './grass.js';

// Verjüngte Röhre entlang einer Punktliste
function taperTube(points, radii, radial = 7, vScale = 0.35) {
  const pos = [], nor = [], uv = [], idx = [];
  const up = new THREE.Vector3(0, 1, 0), t = new THREE.Vector3(), n = new THREE.Vector3(), b = new THREE.Vector3();
  let len = 0;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (i > 0) len += p.distanceTo(points[i - 1]);
    const nxt = points[Math.min(i + 1, points.length - 1)], prv = points[Math.max(i - 1, 0)];
    t.subVectors(nxt, prv).normalize();
    n.crossVectors(Math.abs(t.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : up, t).normalize();
    b.crossVectors(t, n).normalize();
    for (let r = 0; r <= radial; r++) {
      const a = r / radial * Math.PI * 2;
      const dx = Math.cos(a), dy = Math.sin(a);
      const nn = new THREE.Vector3().addScaledVector(n, dx).addScaledVector(b, dy);
      pos.push(p.x + nn.x * radii[i], p.y + nn.y * radii[i], p.z + nn.z * radii[i]);
      nor.push(nn.x, nn.y, nn.z);
      uv.push(r / radial, len * vScale);
    }
  }
  for (let i = 0; i < points.length - 1; i++) for (let r = 0; r < radial; r++) {
    const a = i * (radial + 1) + r, c = a + radial + 1;
    idx.push(a, c, a + 1, a + 1, c, c + 1);
  }
  return { pos, nor, uv, idx };
}

class GeoBuilder {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.idx = []; this.extra = []; }
  add(part, extra = 0) {
    const off = this.pos.length / 3;
    this.pos.push(...part.pos); this.nor.push(...part.nor); this.uv.push(...part.uv);
    for (const i of part.idx) this.idx.push(i + off);
    for (let k = 0; k < part.pos.length / 3; k++) this.extra.push(extra);
  }
  quad(center, size, rotQ, normal, uvRect) {
    const off = this.pos.length / 3;
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [cx, cy] of corners) {
      const v = new THREE.Vector3(cx * size * 0.5, cy * size * 0.5, 0).applyQuaternion(rotQ).add(center);
      this.pos.push(v.x, v.y, v.z);
      this.nor.push(normal.x, normal.y, normal.z);
      this.uv.push(uvRect[0] + (cx * 0.5 + 0.5) * uvRect[2], uvRect[1] + (cy * 0.5 + 0.5) * uvRect[3]);
      this.extra.push(1);
    }
    this.idx.push(off, off + 1, off + 2, off, off + 2, off + 3);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aSway', new THREE.Float32BufferAttribute(this.extra, 1));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

// Atlas-Felder (CanvasTexture ist vertikal gespiegelt: oben im Canvas = oben in UV)
const CELL = { broad: [0, 0.5, 0.5, 0.5], birch: [0.5, 0.5, 0.5, 0.5], pine: [0, 0, 0.5, 0.5], bush: [0.5, 0, 0.5, 0.5] };

function leafCloud(gb, r, center, radii, count, size, cell) {
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < count; i++) {
    const u = r() * 2 - 1, a = r() * Math.PI * 2, rr = Math.cbrt(r()) * 0.95 + 0.05;
    const dir = new THREE.Vector3(Math.sqrt(1 - u * u) * Math.cos(a), u, Math.sqrt(1 - u * u) * Math.sin(a));
    const p = new THREE.Vector3(dir.x * radii.x * rr, dir.y * radii.y * rr, dir.z * radii.z * rr).add(center);
    e.set(r() * Math.PI, r() * Math.PI * 2, r() * Math.PI);
    q.setFromEuler(e);
    const n = dir.clone().multiplyScalar(0.8).add(new THREE.Vector3(0, 0.35, 0)).normalize(); // kugelige Normalen = weiches Kronenlicht
    gb.quad(p, size * (0.75 + r() * 0.5), q, n, cell);
  }
}

function makeTreeType(type, seed) {
  const r = rng(seed);
  const bark = new GeoBuilder(), leaves = new GeoBuilder();
  if (type === 0) { // Laubbaum
    const H = 4.6, pts = [], rad = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector3(Math.sin(t * 2.2) * 0.25, t * H, Math.cos(t * 1.7) * 0.15)); rad.push(0.36 * (1 - t * 0.55) + (i === 0 ? 0.12 : 0)); }
    bark.add(taperTube(pts, rad, 8), 0);
    for (let k = 0; k < 7; k++) {
      const h0 = 2.4 + r() * 2.0, a = k / 7 * Math.PI * 2 + r() * 0.6, len = 2.0 + r() * 1.4;
      const base = new THREE.Vector3(Math.sin(h0 / H * 2.2) * 0.25, h0, 0);
      const bp = [], br = [];
      for (let i = 0; i <= 4; i++) { const t = i / 4; bp.push(base.clone().add(new THREE.Vector3(Math.cos(a) * len * t, t * len * 0.75 + Math.sin(t * 3) * 0.2, Math.sin(a) * len * t))); br.push(0.15 * (1 - t * 0.8)); }
      bark.add(taperTube(bp, br, 5), 0.5);
      leafCloud(leaves, r, bp[4].clone().add(new THREE.Vector3(0, 0.3, 0)), new THREE.Vector3(1.5, 1.2, 1.5), 26, 1.9, CELL.broad);
    }
    leafCloud(leaves, r, new THREE.Vector3(0, H + 1.4, 0), new THREE.Vector3(3.0, 2.3, 3.0), 110, 2.1, CELL.broad);
  } else if (type === 1) { // Birke
    const H = 7.5, pts = [], rad = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector3(Math.sin(t * 3) * 0.18, t * H, Math.sin(t * 2.1) * 0.12)); rad.push(0.2 * (1 - t * 0.7)); }
    bark.add(taperTube(pts, rad, 7, 0.5), 0);
    for (let k = 0; k < 9; k++) {
      const h0 = 3.2 + r() * 3.8, a = r() * Math.PI * 2, len = 1.0 + r() * 1.1;
      const base = new THREE.Vector3(Math.sin(h0 / H * 3) * 0.18, h0, 0);
      const bp = [base, base.clone().add(new THREE.Vector3(Math.cos(a) * len, len * 0.5, Math.sin(a) * len))];
      bark.add(taperTube(bp, [0.07, 0.02], 4), 0.6);
      leafCloud(leaves, r, bp[1], new THREE.Vector3(1.0, 1.2, 1.0), 18, 1.4, CELL.birch);
    }
    leafCloud(leaves, r, new THREE.Vector3(0, H - 0.6, 0), new THREE.Vector3(1.7, 2.7, 1.7), 64, 1.5, CELL.birch);
  } else { // Kiefer
    const H = 9, pts = [], rad = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector3(Math.sin(t * 4) * 0.12, t * H, 0)); rad.push(0.3 * (1 - t * 0.85)); }
    bark.add(taperTube(pts, rad, 7), 0);
    const q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let w = 0; w < 9; w++) {
      const t = w / 9, y = 2.6 + t * (H - 2.2), radius = 2.8 * (1 - t) + 0.4;
      const n = 7 + Math.round((1 - t) * 6);
      for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2 + r() * 0.5 + w;
        const d = radius * (0.45 + r() * 0.55);
        const p = new THREE.Vector3(Math.cos(a) * d, y - d * 0.28 + r() * 0.3, Math.sin(a) * d);
        e.set(-Math.PI / 2 + 0.35 + r() * 0.3, 0, a + r() * 0.5); q.setFromEuler(e);
        const nn = new THREE.Vector3(Math.cos(a), 0.9, Math.sin(a)).normalize();
        leaves.quad(p, 2.0 + (1 - t) * 1.1, q, nn, CELL.pine);
      }
    }
  }
  return { bark: bark.build(), leaves: leaves.build() };
}

function makeBushGeo(seed) {
  const r = rng(seed), gb = new GeoBuilder();
  leafCloud(gb, r, new THREE.Vector3(0, 0.75, 0), new THREE.Vector3(1.1, 0.8, 1.1), 34, 1.0, CELL.bush);
  return gb.build();
}

function makeRockGeo(seed, detail = 3) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const nz = makeNoise(seed);
  const p = g.attributes.position, v = new THREE.Vector3();
  const sx = 0.8 + (seed % 5) * 0.12, sy = 0.55 + (seed % 3) * 0.12;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = nz.fbm(v.x * 1.3 + v.z * 0.4, v.y * 1.3 - v.z * 0.7, 4) * 0.28 + nz.ridged(v.x * 2.4 + 5, v.z * 2.4 + v.y, 3) * 0.12;
    v.multiplyScalar(1 + n);
    v.x *= sx; v.y *= sy;
    if (v.y < -0.25) v.y = -0.25 + (v.y + 0.25) * 0.3; // flache Unterseite
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  // Moos auf Oberseiten über Vertexfarben
  const nor = g.attributes.normal, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const up = Math.max(0, nor.getY(i)), moss = Math.min(1, Math.max(0, (up - 0.55) * 2.5));
    col[i * 3] = 1 - moss * 0.45; col[i * 3 + 1] = 1 - moss * 0.15; col[i * 3 + 2] = 1 - moss * 0.6;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

function swayMaterial(mat, strength, leaf) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, grassUniforms, { uSunDir: skyUniforms.uSunDir, uSunColor: skyUniforms.uSunColor, uSunVis: skyUniforms.uSunVis, uLeafTint: seasonUniforms.uLeafTint, uLeafTint2: seasonUniforms.uLeafTint2, uSnow: seasonUniforms.uSnow });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aSway; uniform float uTime, uWindStrength; uniform vec2 uWindDir;
        ${leaf ? 'varying float vLeafBack; varying float vLeafVar; uniform vec3 uSunDir; uniform float uSunVis;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 ipos = vec3(instanceMatrix[3]);
        float ph = ipos.x * 0.21 + ipos.z * 0.17;
        float hgt = max(position.y, 0.0);
        float sw = (sin(uTime * 1.1 + ph) * 0.6 + sin(uTime * 2.3 + ph * 1.7) * 0.25) * uWindStrength;
        transformed.xz += uWindDir * sw * ${strength.toFixed(3)} * hgt * hgt * 0.02;
        transformed += aSway * vec3(sin(uTime * 3.1 + position.x * 2.0 + ph), sin(uTime * 2.7 + position.z * 2.0) * 0.5, cos(uTime * 2.9 + position.y + ph)) * 0.05 * uWindStrength;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        ${leaf ? 'vec3 wpL = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz; vLeafBack = pow(max(dot(normalize(wpL - cameraPosition), uSunDir), 0.0), 3.0) * uSunVis; vLeafVar = fract(sin(dot(ipos.xz, vec2(12.9898, 78.233))) * 43758.5453);' : ''}`);
    if (leaf) {
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          varying float vLeafBack; varying float vLeafVar; uniform vec3 uSunColor, uLeafTint, uLeafTint2; uniform float uSnow;`)
        .replace('#include <map_fragment>', `#include <map_fragment>
          // Jahreszeit: jeder Baum etwas anders gefärbt (Herbst: gelb bis rot), Schnee auf der Oberseite
          diffuseColor.rgb *= mix(uLeafTint, uLeafTint2, vLeafVar);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.85, 0.9, 0.97), uSnow * 0.45 * smoothstep(0.0, 0.6, vNormal.y + 0.3));
          vec2 lduv = dFdx(vMapUv * 512.0), lduv2 = dFdy(vMapUv * 512.0);
          float lmip = 0.5 * log2(max(max(dot(lduv, lduv), dot(lduv2, lduv2)), 1e-6));
          diffuseColor.a *= 1.0 + max(lmip, 0.0) * 0.28;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += diffuseColor.rgb * uSunColor * vLeafBack * 0.35;`);
    }
  };
  mat.customProgramCacheKey = () => (leaf ? 'leaf2' : 'bark') + strength;
}

export class Vegetation {
  constructor(scene, data, tex) {
    this.scene = scene;
    this.colliders = [];
    this.meshes = [];
    const leafMat = new THREE.MeshStandardMaterial({ map: tex.leaves, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75, metalness: 0 });
    swayMaterial(leafMat, 1.0, true);
    const barkMats = [
      new THREE.MeshStandardMaterial({ map: tex.bark, roughness: 0.95 }),
      new THREE.MeshStandardMaterial({ map: tex.birch, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ map: tex.bark, roughness: 0.95, color: 0xb39a8a }),
    ];
    barkMats.forEach(m => swayMaterial(m, 0.6, false));
    this.leafMat = leafMat;

    // ---- Bäume nach Typ gruppieren ----
    const T = data.trees, byType = [[], [], []];
    for (let i = 0; i < T.length; i += 6) byType[T[i + 5]].push(i);
    const leafTint = [new THREE.Color(1, 1, 1), new THREE.Color(1.05, 1.08, 0.85), new THREE.Color(0.85, 0.95, 0.9)];
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
    const rr = rng(55);
    for (let type = 0; type < 3; type++) {
      const list = byType[type];
      if (!list.length) continue;
      const geo = makeTreeType(type, 100 + type);
      const bark = new THREE.InstancedMesh(geo.bark, barkMats[type], list.length);
      const leaves = new THREE.InstancedMesh(geo.leaves, leafMat, list.length);
      list.forEach((o, i) => {
        p.set(T[o], T[o + 1], T[o + 2]); q.setFromAxisAngle(up, T[o + 3]);
        const sc = T[o + 4]; s.set(sc, sc * (0.9 + rr() * 0.25), sc);
        m.compose(p, q, s);
        bark.setMatrixAt(i, m); leaves.setMatrixAt(i, m);
        c.copy(leafTint[type]).multiplyScalar(0.85 + rr() * 0.3);
        c.r *= 0.9 + rr() * 0.25;
        leaves.setColorAt(i, c);
        this.colliders.push({ type: 'cyl', x: T[o], z: T[o + 2], r: (type === 1 ? 0.25 : 0.4) * sc, y0: T[o + 1] - 1, y1: T[o + 1] + 6, mat: 'wood' });
      });
      for (const im of [bark, leaves]) { im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); this.meshes.push(im); }
      bark.name = 'trees_bark_' + type; leaves.name = 'trees_leaves_' + type;
    }

    // ---- Büsche ----
    const B = data.bushes, nb = B.length / 5;
    if (nb) {
      const bush = new THREE.InstancedMesh(makeBushGeo(7), leafMat, nb);
      for (let i = 0; i < nb; i++) {
        const o = i * 5; p.set(B[o], B[o + 1], B[o + 2]); q.setFromAxisAngle(up, B[o + 3]); s.setScalar(B[o + 4]);
        m.compose(p, q, s); bush.setMatrixAt(i, m);
        c.setRGB(0.75 + rr() * 0.2, 0.85 + rr() * 0.2, 0.7 + rr() * 0.15); bush.setColorAt(i, c);
      }
      bush.castShadow = true; bush.receiveShadow = true; bush.name = 'bushes';
      bush.computeBoundingSphere();
      scene.add(bush); this.meshes.push(bush);
    }

    // ---- Steine ----
    const R = data.rocks, nr = R.length / 8;
    const rockMat = new THREE.MeshStandardMaterial({ map: tex.rock, vertexColors: true, roughness: 0.9 });
    const byVar = [[], [], [], []];
    for (let i = 0; i < nr; i++) byVar[R[i * 8 + 5]].push(i * 8);
    const e = new THREE.Euler();
    byVar.forEach((list, v) => {
      if (!list.length) return;
      const im = new THREE.InstancedMesh(makeRockGeo(300 + v * 13, 2), rockMat, list.length);
      list.forEach((o, i) => {
        p.set(R[o], R[o + 1], R[o + 2]); e.set(R[o + 6], R[o + 3], R[o + 7]); q.setFromEuler(e);
        const sc = R[o + 4]; s.set(sc, sc * 0.9, sc * 1.1);
        m.compose(p, q, s); im.setMatrixAt(i, m);
        const tint = 0.8 + rr() * 0.3; c.setRGB(tint, tint * 0.98, tint * 0.95); im.setColorAt(i, c);
        if (sc > 0.9) this.colliders.push({ type: 'cyl', x: R[o], z: R[o + 2], r: sc * 0.85, y0: R[o + 1] - 2, y1: R[o + 1] + sc * 0.55, mat: 'rock', top: true });
      });
      im.castShadow = true; im.receiveShadow = true; im.name = 'rocks_' + v;
      im.computeBoundingSphere();
      scene.add(im); this.meshes.push(im);
    });
  }

  setShadows(on) { for (const m of this.meshes) m.castShadow = on; }
  dispose() { for (const m of this.meshes) { this.scene.remove(m); m.geometry.dispose(); m.dispose && m.dispose(); } this.meshes = []; }
}

export { makeRockGeo, makeTreeType, leafCloud, GeoBuilder, taperTube };
