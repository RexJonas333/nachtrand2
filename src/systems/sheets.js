// Wäscheleinen mit Laken. Traumregel der Region 1: Ein Laken ist eine Tür, wenn der Wind es füllt.
// Gefüllt ist ein Laken, wenn der Wind quer zur Leine weht. Zwei Laken mit demselben eingestickten Zeichen sind verbunden. Wer durch ein gefülltes Laken geht,
// tritt aus dem anderen heraus. Leere (schlaffe) Laken sind nur Stoff.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { grassUniforms } from '../world/grass.js';
import { skyUniforms } from '../world/sky.js';
import { rng } from '../core/math.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const SYMBOLS = ['Kreis', 'Welle', 'Stern', 'Mond'];
// Wind kommt aus …  -> Bewegungsrichtung (x, z)
export const WINDS = [
  { name: 'Westwind', vec: [1, 0] }, { name: 'Südwind', vec: [0, -1] }, { name: 'Ostwind', vec: [-1, 0] }, { name: 'Nordwind', vec: [0, 1] },
];

function symbolAtlas() {
  const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'), c = S / 4;
  g.strokeStyle = g.fillStyle = 'rgba(40,60,120,1)'; g.lineWidth = 10; g.lineCap = 'round';
  const at = i => [(i % 2) * S / 2 + c, Math.floor(i / 2) * S / 2 + c];
  { const [x, y] = at(0); g.beginPath(); g.arc(x, y, 70, 0, 6.28); g.stroke(); g.beginPath(); g.arc(x, y, 40, 0, 6.28); g.stroke(); }
  { const [x, y] = at(1); for (let k = -1; k <= 1; k++) { g.beginPath(); for (let t = -80; t <= 80; t += 4) g.lineTo(x + t, y + k * 36 + Math.sin(t / 18) * 14); g.stroke(); } }
  { const [x, y] = at(2); g.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28 - Math.PI / 2, r = k % 2 ? 32 : 80; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.stroke(); }
  { const [x, y] = at(3); g.beginPath(); g.arc(x, y, 70, Math.PI * 0.35, Math.PI * 1.65); g.arc(x + 34, y, 52, Math.PI * 1.45, Math.PI * 0.55, true); g.closePath(); g.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class SheetField {
  constructor(R) {
    this.R = R;
    this.lines = [];
    this.sheets = [];       // alle Laken (für Füllgrad)
    this.portals = [];      // Laken mit Zeichen
    this.geos = [];
    this.poleGeos = []; this.ropeGeos = [];
    this.r = rng(77);
    this.cool = 0;
  }

  // a, b: [x, z] Pfähle. opts: { y (Leinenhöhe über Boden oder absolut mit abs:true), sheets: [{t, w, h, sym}] , count }
  line(a, b, opts = {}) {
    const R = this.R, r = this.r;
    const ya = opts.ya ?? R.ground(a[0], a[1]), yb = opts.yb ?? R.ground(b[0], b[1]);
    const lh = opts.height ?? 2.75;
    if (!opts.noPoles) for (const [x, z, y] of [[a[0], a[1], ya], [b[0], b[1], yb]]) {
      const g = new THREE.CylinderGeometry(0.07, 0.09, lh + 0.3, 7); g.translate(x, y + lh / 2, z); this.poleGeos.push(g.toNonIndexed());
      R.cyl(x, z, 0.14, y - 1, y + lh + 0.1, 'wood');
    }
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const sag = Math.min(0.5, len * 0.02);
    const at = t => V3(a[0] + (b[0] - a[0]) * t, ya + lh + (yb - ya) * t - Math.sin(t * Math.PI) * sag, a[1] + (b[1] - a[1]) * t);
    const pts = []; for (let k = 0; k <= 16; k++) pts.push(at(k / 16));
    this.ropeGeos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.018, 4).toNonIndexed());
    const tang = V3(b[0] - a[0], 0, b[1] - a[1]).normalize();
    const nrm = V3(tang.z, 0, -tang.x);                       // Laken-Normale (zeigt nach "rechts" der Leine)
    const yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    const list = opts.sheets || (() => { const n = opts.count ?? Math.max(2, Math.floor(len / 2.6)); return Array.from({ length: n }, (_, s) => ({ t: (s + 0.6) / (n + 0.2) })); })();
    for (const sd of list) {
      const w = sd.w ?? r.range(1.5, 2.1), h = sd.h ?? r.range(1.8, 2.3);
      const top = at(sd.t);
      const g = new THREE.PlaneGeometry(w, h, 8, 10);
      g.translate(0, -h / 2, 0);
      const n = g.attributes.position.count;
      const sym = sd.sym ?? -1;
      g.setAttribute('aPhase', new THREE.BufferAttribute(new Float32Array(n).fill(r() * 10), 1));
      g.setAttribute('aNrm', new THREE.BufferAttribute(new Float32Array(n * 2).map((_, i) => (i % 2 ? nrm.z : nrm.x)), 2));
      g.setAttribute('aSym', new THREE.BufferAttribute(new Float32Array(n).fill(sym), 1));
      g.rotateY(yaw);
      g.translate(top.x, top.y, top.z);
      this.geos.push(g);
      const sheet = { top, w, h, nrm, tang, sym, pair: sd.pair, line: this.lines.length, fill: 0 };
      this.sheets.push(sheet);
      if (sym >= 0) this.portals.push(sheet);
    }
    this.lines.push({ a, b });
  }

  finish() {
    const R = this.R;
    if (this.poleGeos.length) R.mesh(mergeGeometries(this.poleGeos), R.mats.woodDark, { name: 'line_poles' });
    if (this.ropeGeos.length) R.mesh(mergeGeometries(this.ropeGeos), R.mats.rope, { name: 'line_ropes', shadow: false });
    const mat = new THREE.MeshStandardMaterial({ map: R.game.tex.linen, side: THREE.DoubleSide, roughness: 0.9 });
    const atlas = symbolAtlas();
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, grassUniforms, { uNight: skyUniforms.uNight, uSym: { value: atlas } });
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
          attribute float aPhase; attribute vec2 aNrm; attribute float aSym;
          uniform float uTime, uWindStrength; uniform vec2 uWindDir;
          varying float vFill; varying float vSym; varying vec2 vSUv;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float down = clamp(1.0 - uv.y, 0.0, 1.0);
          float side = dot(uWindDir, aNrm);
          float fill = smoothstep(0.35, 0.85, abs(side));
          vFill = fill;
          vSym = aSym; vSUv = uv;
          float wave = sin(uTime * 2.2 + aPhase + uv.x * 3.0 + down * 2.4) * 0.5 + sin(uTime * 3.7 + aPhase * 2.0 + uv.x * 6.0) * 0.2;
          float bulge = sin(uv.x * 3.14159) * (0.6 + 0.4 * down);
          vec3 pushDir = vec3(aNrm.x, 0.0, aNrm.y) * sign(side);
          vec3 alongW = vec3(uWindDir.x, 0.0, uWindDir.y);
          transformed += pushDir * bulge * fill * (0.75 + 0.25 * wave) * down * 1.3 * uWindStrength;
          transformed += alongW * (0.15 + 0.1 * wave) * down * down * (1.0 - fill) * uWindStrength;
          transformed.y += (1.0 - fill) * 0.0 + fill * down * down * 0.25;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          if (vSym >= 0.0) {
            vec2 cell = vec2(mod(vSym, 2.0), floor(vSym / 2.0));
            vec2 suv = (vec2(vSUv.x, 1.0 - vSUv.y) - 0.5) * 1.3 + 0.5;
            float inside = step(0.0, suv.x) * step(suv.x, 1.0) * step(0.0, suv.y) * step(suv.y, 1.0);
            vec4 sc = texture2D(uSym, (vec2(suv.x, 1.0 - suv.y) + cell) * 0.5) * inside;
            diffuseColor.rgb = mix(diffuseColor.rgb, sc.rgb, sc.a * 0.85);
            totalEmissiveRadiance += vec3(0.35, 0.55, 1.0) * sc.a * vFill * (0.5 + uNight * 1.5);
            totalEmissiveRadiance += vec3(0.6, 0.7, 1.0) * vFill * 0.08 * (0.3 + uNight);
          }`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform float uNight; uniform sampler2D uSym; varying float vFill; varying float vSym; varying vec2 vSUv;`);
    };
    mat.customProgramCacheKey = () => 'sheets_v2';
    // Shader-Werte im Fragment-Teil brauchen dieselben Uniforms
    this.mesh = R.mesh(mergeGeometries(this.geos), mat, { name: 'sheets' });
    this.mesh.castShadow = true;
  }

  // Füllgrad eines Laken bei aktuellem Wind (gleiche Formel wie im Shader)
  isOpen(sheet, wind) { return Math.abs(wind.x * sheet.nrm.x + wind.y * sheet.nrm.z) > 0.62; }

  // Durchgehen prüfen. Gibt true zurück, wenn teleportiert wurde.
  update(dt, player, wind) {
    this.cool -= dt;
    const p = player.position;
    for (const s of this.portals) {
      const rel = V3(p.x - s.top.x, 0, p.z - s.top.z);
      const d = rel.dot(s.nrm), along = rel.dot(s.tang);
      const prev = s.lastD;
      s.lastD = d;
      if (prev === undefined || this.cool > 0) continue;
      if (Math.abs(along) > s.w / 2 + 0.1 || p.y > s.top.y + 0.2 || p.y + 1.7 < s.top.y - s.h - 0.2) continue;
      if (Math.sign(prev) === Math.sign(d) || Math.abs(d) > 1.2) continue;
      if (!this.isOpen(s, wind)) continue;
      const twin = this.portals.find(o => o !== s && o.sym === s.sym);
      if (!twin) continue;
      this.cool = 1.2;
      const side = Math.sign(d) || 1;
      const out = V3(twin.top.x, twin.top.y - twin.h, twin.top.z).addScaledVector(twin.nrm, side * 1.1).addScaledVector(twin.tang, Math.max(-twin.w / 2 + 0.4, Math.min(twin.w / 2 - 0.4, along)));
      const yawDelta = Math.atan2(twin.nrm.x, twin.nrm.z) - Math.atan2(s.nrm.x, s.nrm.z);
      for (const o of this.portals) o.lastD = undefined;
      this.R.game.sheetJump(out, yawDelta, twin);
      return true;
    }
    return false;
  }
}
