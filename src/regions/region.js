// Grundgerüst einer Region: erzeugt Gelände, Bewuchs, Wasser und Bauten aus einem Layout,
// verwaltet Kollision, Interaktionen, Lichter und räumt beim Verlassen alles wieder ab.
import * as THREE from 'three';
import { Heightfield } from '../world/heightfield.js';
import { Terrain } from '../world/terrain.js';
import { Vegetation } from '../world/vegetation.js';
import { makeFlowers } from '../world/grass.js';
import { makePond, makeRiver } from '../world/ocean.js';
import { Collision } from '../world/collision.js';
import { generateIsland } from '../worker/islandGen.js';
import { makeMaterials, glowTexture } from './kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { restorePrints } from '../systems/stamp.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
let SHARED = null;

export class Region {
  constructor(game, layout) {
    this.game = game;
    this.layout = layout;
    this.id = layout.id;
    this.name = layout.name;
    this.group = new THREE.Group();
    this.group.name = 'region_' + layout.id;
    this.colliders = [];
    this.interactables = [];
    this.updaters = [];
    this.lightSources = [];     // {pos, color, intensity(), range}
    this.waters = [];           // {type:'pond'|'river', ...} für den Tintensturz
    this.markers = [];          // Kompass: {id, x, z, color, name, when()}
    this.finds = [];            // Fundstücke für Siegel-Kreise und Fortschritt
    this.residents = [];        // Bewohner-IDs
    this.secrets = [];          // Geheimnisse für spätere Werkzeuge
    this.surveyPoints = [];
    this.beacons = [];
    this.printSpots = [];       // Druckstellen für den Stempelsatz
    this.drifters = [];
    this.disposables = [];
  }

  get save() { return this.game.save.region(this.id); }
  get G() { return this.game.save.data; }

  // ---------------- Aufbau ----------------
  async build(progress) {
    const g = this.game;
    if (!SHARED) SHARED = { mats: makeMaterials(g.tex), glow: glowTexture() };
    this.mats = SHARED.mats; this.glowTex = SHARED.glow;
    const data = await this.generate(progress);
    this.data = data;
    this.hf = new Heightfield(data);
    g.hfUniforms.uHeightTex.value = this.hf.texture;
    progress(0.55, 'Gelände wird modelliert …');
    this.terrain = new Terrain(g.scene, this.hf, this.terrainTex ? this.terrainTex() : g.tex);
    let k = 0;
    for (const _ of this.terrain.buildAll()) { if (++k % 4 === 0) { progress(0.55 + 0.2 * k / this.terrain.chunks.length); await frame(); } }
    progress(0.78, 'Wald wächst …');
    await frame();
    this.vegetation = new Vegetation(g.scene, data, g.tex);
    this.flowers = makeFlowers(g.scene, data.flowers, g.tex.flowers);
    for (const p of this.layout.ponds || []) {
      const m = makePond(this.group, p.x, p.z, p.level, p.r, g.hfUniforms);
      this.waters.push({ type: 'pond', x: p.x, z: p.z, r: p.r + 2, level: p.level });
      this.disposables.push(m);
    }
    for (const rv of data.rivers || []) {
      const m = makeRiver(this.group, rv, g.hfUniforms);
      this.waters.push({ type: 'river', pts: rv.pts, water: rv.water, width: rv.width });
      this.disposables.push(m);
    }
    g.scene.add(this.group);
    this.collision = new Collision(this.hf);
    g.collision = this.collision;
    g.hf = this.hf;
    progress(0.86, 'Bauten werden errichtet …');
    await frame();
    this.populate();
    g.ngp?.decorate(this);
    restorePrints(this);
    this.buildGlows();
    this.mergeStatic();
    this.setupCull();
    this.collision.add(this.vegetation.colliders);
    this.collision.add(this.colliders);
    g.pipeline.noAO.length = 0;
    g.pipeline.noAO.push(g.grass.mesh, g.grassFar.mesh, g.wheat.mesh, this.flowers, g.ocean.mesh, g.atmos.dome, ...this.disposables,
      ...this.vegetation.meshes.filter(m => m.name.includes('leaves') || m.name === 'bushes'));
    // Leuchtpunkte und Kleinteile tragen nichts zur Umgebungsverdeckung bei: aus dem AO-Pass nehmen (spart Draw Calls)
    const ws = new THREE.Vector3();
    this.group.updateMatrixWorld(true);
    this.group.traverse(o => {
      if (o.isSprite) { g.pipeline.noAO.push(o); return; }
      if (o.userData.dyn && !(o.parent && o.parent !== this.group && o.parent.userData.dyn)) { g.pipeline.noAO.push(o); return; }
      if (!o.isMesh || o.name === 'static') return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      o.getWorldScale(ws);
      if (o.geometry.boundingSphere.radius * Math.max(ws.x, ws.y, ws.z) < 0.45) g.pipeline.noAO.push(o);
    });
    progress(0.95);
  }

  generate(progress) {
    return new Promise((resolve, reject) => {
      let worker;
      try { worker = new Worker(new URL('../worker/terrainWorker.js', import.meta.url), { type: 'module' }); }
      catch { resolve(generateIsland(this.layout, progress)); return; }
      worker.onmessage = e => {
        const m = e.data;
        if (m.type === 'progress') progress(m.p * 0.5, m.msg);
        if (m.type === 'done') { worker.terminate(); resolve(m.data); }
        if (m.type === 'error') { worker.terminate(); reject(new Error(m.message)); }
      };
      worker.onerror = e => { worker.terminate(); console.warn('Worker-Fehler, Rückfall', e.message); resolve(generateIsland(this.layout, progress)); };
      worker.postMessage({ layout: this.layout });
    });
  }

  // Unbewegliche Bauteile mit gleichem Material zu wenigen Meshes je 64-m-Zelle zusammenfassen.
  // Alles, was sich bewegt, ein- oder ausgeblendet wird oder später verschwindet, trägt userData.dyn.
  // Zusätzlich werden die Updater probeweise mit verschiedenen Zeiten ausgeführt: was sich dabei bewegt, bleibt einzeln.
  mergeStatic() {
    const root = this.group;
    root.updateMatrixWorld(true);
    const snap = new Map();
    root.traverse(o => snap.set(o, { m: o.matrixWorld.clone(), v: o.visible, s: o.scale.clone() }));
    const cam = this.game.camera, pl = this.game.player;
    for (const t of [3.1, 17.7, 45.2]) { try { for (const u of this.updaters) u(0.4, t, cam, pl); } catch (e) { console.warn('Probelauf', e.message); } }
    root.updateMatrixWorld(true);
    const moving = new Set();
    root.traverse(o => { const a = snap.get(o); if (a && (!a.m.equals(o.matrixWorld) || a.v !== o.visible)) moving.add(o); });
    // Zustand zurücksetzen (Position, Sichtbarkeit), damit der Probelauf nichts verschiebt
    root.traverse(o => { const a = snap.get(o); if (!a || !moving.has(o)) return; o.visible = a.v; });
    const blocked = o => { for (let p = o; p && p !== root; p = p.parent) if (p.userData.dyn || moving.has(p)) return true; return false; };
    const groups = new Map();
    const ok = new Set(['MeshStandardMaterial', 'MeshPhysicalMaterial', 'MeshLambertMaterial', 'MeshBasicMaterial']);
    root.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || !ok.has(o.material.type)) return;
      if (o.material.transparent || !o.visible || o.morphTargetInfluences || o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return;
      if (blocked(o)) return;
      for (let p = o.parent; p && p !== root; p = p.parent) if (!p.visible) return;
      const g = o.geometry, names = Object.keys(g.attributes).filter(n => ['position', 'normal', 'uv'].includes(n)).sort();
      if (!names.includes('position') || !names.includes('normal')) return;
      const c = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
      const key = [o.material.uuid, o.castShadow ? 1 : 0, o.receiveShadow ? 1 : 0, names.join(','), Math.floor(c.x / 64), Math.floor(c.z / 64)].join('|');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(o);
    });
    let merged = 0, removed = 0;
    for (const list of groups.values()) {
      if (list.length < 2) continue;
      const names = Object.keys(list[0].geometry.attributes).filter(n => ['position', 'normal', 'uv'].includes(n));
      const geos = list.map(o => {
        let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        for (const n of Object.keys(g.attributes)) if (!names.includes(n)) g.deleteAttribute(n);
        g.morphAttributes = {};
        g.clearGroups();
        g.applyMatrix4(o.matrixWorld);
        return g;
      });
      const geo = mergeGeometries(geos, false);
      geos.forEach(g => g.dispose());
      if (!geo) continue;
      geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, list[0].material);
      m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; m.name = 'static';
      m.matrixAutoUpdate = false;
      root.add(m);
      for (const o of list) o.parent.remove(o);
      merged++; removed += list.length;
    }
    // Innerhalb beweglicher Gruppen: starre Geschwister mit gleichem Material zusammenfassen (Flügelräder, Boot, Gesichter)
    const inDyn = o => { for (let p = o; p && p !== root; p = p.parent) if (p.userData.dyn) return true; return false; };
    const parents = new Set();
    root.traverse(o => { if (o.isMesh && o.parent && o.parent !== root && inDyn(o.parent)) parents.add(o.parent); });
    let local = 0;
    for (const par of parents) {
      const byMat = new Map();
      for (const o of par.children) {
        if (!o.isMesh || o.isInstancedMesh || o.children.length || o.userData.dyn || o.userData.keep || moving.has(o) || Array.isArray(o.material)) continue;
        if (!ok.has(o.material.type) || o.material.transparent || !o.visible) continue;
        const names = Object.keys(o.geometry.attributes).filter(n => ['position', 'normal', 'uv'].includes(n)).sort();
        if (!names.includes('normal')) continue;
        const key = o.material.uuid + '|' + names.join(',') + '|' + (o.castShadow ? 1 : 0);
        if (!byMat.has(key)) byMat.set(key, []);
        byMat.get(key).push(o);
      }
      for (const list of byMat.values()) {
        if (list.length < 2) continue;
        const names = Object.keys(list[0].geometry.attributes).filter(n => ['position', 'normal', 'uv'].includes(n));
        const geos = list.map(o => { o.updateMatrix(); const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const n of Object.keys(g.attributes)) if (!names.includes(n)) g.deleteAttribute(n); g.morphAttributes = {}; g.clearGroups(); g.applyMatrix4(o.matrix); return g; });
        const geo = mergeGeometries(geos, false); geos.forEach(g => g.dispose());
        if (!geo) continue;
        const m = new THREE.Mesh(geo, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow;
        par.add(m); for (const o of list) par.remove(o);
        local += list.length - 1;
      }
    }
    this.mergeInfo = { merged, removed, moving: moving.size, local };
  }
  dyn(o) { o.userData.dyn = true; return o; }

  // Leistung: kleine Einzelteile (Bewohner, Sammelsachen, Leuchtpunkte, bewegliche Kleinteile) werden ab einer
  // Entfernung nicht mehr gezeichnet, auch nicht im Schatten. Über Ebenen statt .visible, damit Updater nichts davon merken.
  setupCull() {
    const list = [], ws = new THREE.Vector3(), sc = new THREE.Vector3();
    this.group.updateMatrixWorld(true);
    this.group.traverse(o => {
      if (!(o.isMesh || o.isSprite || o.isPoints) || o.name === 'static' || o.isInstancedMesh || o.frustumCulled === false || o.userData.noCull) return;
      let r = 0.5;
      if (o.geometry) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); r = o.geometry.boundingSphere?.radius ?? 0.5; }
      o.matrixWorld.decompose(ws, new THREE.Quaternion(), sc);
      r *= Math.max(sc.x, sc.y, sc.z);
      if (o.isSprite) r = Math.max(r, 0.3);
      if (r > 6) return;
      list.push({ o, r, far: false });
    });
    this.cullList = list; this.cullFrame = 0; this.cullCount = 0;
  }
  updateCull(cam, base) {
    const L = this.cullList; if (!L || !L.length) return;
    if (++this.cullFrame % 5) return;
    const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z;
    let n = 0;
    for (const c of L) {
      const e = c.o.matrixWorld.elements, dx = e[12] - cx, dy = e[13] - cy, dz = e[14] - cz;
      const lim = base * Math.min(2.5, Math.max(0.6, c.r / 0.8));
      const far = dx * dx + dy * dy + dz * dz > lim * lim;
      if (far !== c.far) { c.far = far; c.o.layers.mask = far ? 1 << 5 : 1; }
      if (far) n++;
    }
    this.cullCount = n;
  }

  populate() {}       // in den Regionen überschrieben
  onEnter() {}        // nach dem Laden, wenn die Figur steht
  onNight() {}

  update(dt, t, cam, player) { for (const u of this.updaters) u(dt, t, cam, player); }

  dispose() {
    const g = this.game;
    this.terrain.dispose();
    this.vegetation.dispose();
    g.scene.remove(this.flowers); this.flowers.geometry.dispose();
    g.scene.remove(this.group);
    this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    this.hf.texture.dispose();
  }

  // ---------------- Hilfen für Bauten ----------------
  ground(x, z) { return this.hf.height(x, z); }
  add(obj) { this.group.add(obj); return obj; }
  mesh(geo, mat, { shadow = true, receive = true, name } = {}) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = shadow; m.receiveShadow = receive;
    if (name) m.name = name;
    this.group.add(m);
    return m;
  }
  box(x, z, hx, hz, y0, y1, yaw = 0, mat = 'wood') { const c = { type: 'box', x, z, hx, hz, y0, y1, yaw, mat }; this.colliders.push(c); return c; }
  cyl(x, z, r, y0, y1, mat = 'stone', top = false) { const c = { type: 'cyl', x, z, r, y0, y1, mat, top }; this.colliders.push(c); return c; }
  sprite(pos, size, color, opacity = 1) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.position.copy(pos); s.scale.setScalar(size);
    this.group.add(s);
    return s;
  }
  // Unbewegliche Leuchtpunkte: werden nach dem Aufbau zu einem einzigen Draw Call gebündelt
  glow(pos, size, color, opacity = 1) { (this._glows ||= []).push({ pos: pos.clone(), size, color: new THREE.Color(color).multiplyScalar(opacity) }); }
  buildGlows() {
    const G = this._glows; this._glows = null;
    if (!G || !G.length) return;
    const mat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: this.glowTex } }]),
      vertexShader: `varying vec2 vUv; varying vec3 vCol;
        #include <fog_pars_vertex>
        void main() {
          vUv = uv; vCol = instanceColor;
          vec4 c = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float s = length(instanceMatrix[0].xyz);
          vec4 mvPosition = c + vec4(position.xy * s, 0.0, 0.0);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec3 vCol;
        #include <fog_pars_fragment>
        void main() {
          vec4 t = texture2D(map, vUv);
          gl_FragColor = vec4(vCol * t.rgb * t.a, t.a);
          #ifdef USE_FOG
            #ifdef FOG_EXP2
              float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
            #else
              float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
            #endif
            gl_FragColor.rgb *= 1.0 - fogFactor;
          #endif
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
    });
    const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, G.length);
    const m = new THREE.Matrix4();
    G.forEach((g, i) => { m.makeScale(g.size, g.size, g.size).setPosition(g.pos); im.setMatrixAt(i, m); im.setColorAt(i, g.color); });
    im.computeBoundingSphere(); im.frustumCulled = false; im.name = 'glows'; im.userData.keep = true; im.castShadow = false; im.receiveShadow = false;
    this.group.add(im);
    this.disposables.push(im);
  }
  interact(def) { this.interactables.push(def); return def; }
  light(pos, color, intensityFn, range = 22) { const l = { pos, color: new THREE.Color(color), intensity: intensityFn, range }; this.lightSources.push(l); return l; }
  marker(def) { this.markers.push(def); return def; }

  // Wasser (Teich, Bach) an einer Stelle: Wasserspiegel oder null
  waterAt(x, z) {
    for (const w of this.waters) {
      if (w.type === 'pond') { if (Math.hypot(x - w.x, z - w.z) < w.r) return w.level; continue; }
      const P = w.pts;
      let best = 1e9, bi = 0;
      for (let k = 0; k < P.length; k += 2) { const d = (P[k] - x) ** 2 + (P[k + 1] - z) ** 2; if (d < best) { best = d; bi = k / 2; } }
      if (Math.sqrt(best) < w.width * 0.8) return w.water[bi];
    }
    return null;
  }

  // Ist ein Punkt in einem vermessenen (stabilen) Gebiet?
  isStable(x, z) {
    const S = this.save.surveyed;
    return this.surveyPoints.some(sp => S[sp.id] && Math.hypot(x - sp.x, z - sp.z) < sp.radius);
  }
}

export const frame = () => new Promise(r => requestAnimationFrame(() => r()));
export { V3 };
