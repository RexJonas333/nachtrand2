// Bauten und Dinge der Probeinsel: Steg mit Fährmann, Leuchtfeuer, Vermessungspunkt, Wäscheleinen,
// Treppe ins Nichts, wandernde Tür, schwebende Inselchen, Treibgut und Himmelsfische.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LAYOUT } from './islandLayout.js';
import { rng, clamp } from '../core/math.js';
import { grassUniforms } from './grass.js';
import { skyUniforms } from './sky.js';
import { makeRockGeo, makeTreeType } from './vegetation.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

function glowTexture() {
  const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'), grd = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.25, 'rgba(255,220,160,0.7)'); grd.addColorStop(1, 'rgba(255,160,60,0)');
  g.fillStyle = grd; g.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Props {
  constructor(game) {
    this.game = game;
    const { scene, hf, tex } = game;
    this.scene = scene; this.hf = hf;
    this.colliders = [];
    this.interactables = [];
    this.updaters = [];
    this.lights = [];
    this.glowTex = glowTexture();
    this.mats = {
      wood: new THREE.MeshStandardMaterial({ map: tex.wood, roughness: 0.85 }),
      woodDark: new THREE.MeshStandardMaterial({ map: tex.wood, roughness: 0.9, color: 0x6a5a4c }),
      stone: new THREE.MeshStandardMaterial({ map: tex.rock, roughness: 0.92, color: 0xd8d0c4 }),
      iron: new THREE.MeshStandardMaterial({ color: 0x2a2624, roughness: 0.55, metalness: 0.8 }),
      brass: new THREE.MeshStandardMaterial({ color: 0xc89a52, roughness: 0.32, metalness: 1.0 }),
      rope: new THREE.MeshStandardMaterial({ color: 0xb8a684, roughness: 1 }),
      cloak: new THREE.MeshStandardMaterial({ color: 0x1b1a22, roughness: 0.95 }),
      ember: new THREE.MeshStandardMaterial({ color: 0x331a08, emissive: 0xff7a20, emissiveIntensity: 0, roughness: 0.6 }),
    };
    // feste Zahl von Punktlichtern (sonst kompiliert three.js bei jeder Änderung alle Shader neu)
    for (let i = 0; i < 3; i++) {
      const l = new THREE.PointLight(0xffa050, 0, 26, 1.6);
      l.position.set(0, -50, 0);
      scene.add(l); this.lights.push(l);
    }
    this.buildPier();
    this.buildBeacons();
    this.buildSurvey();
    this.buildWashingLines();
    this.buildStairs();
    this.buildDoor();
    this.buildIslets();
    this.buildFlotsam();
    this.buildSkyFish();
  }

  ground(x, z) { return this.hf.height(x, z); }
  addMesh(geo, mat, { shadow = true, name } = {}) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = shadow; m.receiveShadow = true;
    if (name) m.name = name;
    this.scene.add(m);
    return m;
  }
  box(x, z, hx, hz, y0, y1, yaw = 0, mat = 'wood') { this.colliders.push({ type: 'box', x, z, hx, hz, y0, y1, yaw, mat }); }
  cyl(x, z, r, y0, y1, mat = 'stone', top = false) { this.colliders.push({ type: 'cyl', x, z, r, y0, y1, mat, top }); }

  // ---------------- Steg und Fährmann ----------------
  buildPier() {
    const L = LAYOUT.pier;
    let zStart = 140;
    for (let z = 140; z < 230; z += 0.5) { if (this.ground(L.x, z) < 1.25) { zStart = z - 2.5; break; } }
    const deckY = 1.55, len = 44, width = 3.2;
    this.pierStart = V3(L.x, this.ground(L.x, zStart - 3) + 0.05, zStart - 3);
    this.pierEnd = V3(L.x, deckY, zStart + len);
    const planks = [], posts = [];
    const r = rng(8);
    for (let z = 0; z < len; z += 0.34) {
      const g = new THREE.BoxGeometry(width + r.range(-0.1, 0.1), 0.08, 0.3);
      g.rotateY(r.range(-0.02, 0.02));
      g.translate(L.x + r.range(-0.05, 0.05), deckY - 0.04 + r.range(-0.01, 0.01), zStart + z);
      planks.push(g);
    }
    for (let z = 0; z <= len; z += 4) for (const s of [-1, 1]) {
      const g = new THREE.CylinderGeometry(0.16, 0.18, 6, 8);
      g.translate(L.x + s * (width / 2 + 0.05), deckY - 2.6 + (z === 0 ? 1.4 : 0) + 0.9, zStart + z);
      posts.push(g);
      if (z % 8 === 0 && z > 0) { const rail = new THREE.CylinderGeometry(0.05, 0.05, 8, 6); rail.rotateX(Math.PI / 2); rail.translate(L.x + s * (width / 2 + 0.05), deckY + 0.9, zStart + z - 4); posts.push(rail); }
    }
    // Querträger
    for (let z = 0; z <= len; z += 4) { const b = new THREE.BoxGeometry(width + 0.6, 0.22, 0.22); b.translate(L.x, deckY - 0.2, zStart + z); planks.push(b); }
    this.addMesh(mergeGeometries(planks), this.mats.wood, { name: 'pier_deck' });
    this.addMesh(mergeGeometries(posts), this.mats.woodDark, { name: 'pier_posts' });
    this.box(L.x, zStart + len / 2 - 0.2, width / 2, len / 2 + 0.2, -6, deckY, 0, 'wood');
    // Rampe vom Strand
    const ramp = new THREE.BoxGeometry(width, 0.1, 3.2);
    const by = this.ground(L.x, zStart - 1.6);
    const ang = Math.atan2(deckY - by, 3.2);
    ramp.rotateX(-ang); ramp.translate(L.x, (deckY + by) / 2 - 0.05, zStart - 1.6);
    this.addMesh(ramp, this.mats.wood);
    this.colliders.push({ type: 'ramp', x: L.x, z: zStart - 1.6, hx: width / 2, hz: 1.6, yA: by, yB: deckY, mat: 'wood' });
    // Laterne am Stegende
    const lpost = new THREE.CylinderGeometry(0.07, 0.07, 2.4, 6); lpost.translate(L.x + 1.3, deckY + 1.2, zStart + len - 1);
    const lbox = new THREE.BoxGeometry(0.32, 0.42, 0.32); lbox.translate(L.x + 1.3, deckY + 2.55, zStart + len - 1);
    this.addMesh(mergeGeometries([lpost, lbox]), this.mats.iron);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffc070 }));
    lamp.position.set(L.x + 1.3, deckY + 2.55, zStart + len - 1); this.scene.add(lamp);
    this.lampSprite = this.sprite(lamp.position, 1.6, 0xffb060, 0.7);
    this.pierLight = this.lights[2];
    this.pierLight.position.copy(lamp.position);

    // Fährmann im Boot: schweigende Gestalt mit Laterne
    const boat = new THREE.Group();
    const hull = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    hull.scale(0.9, 0.55, 2.4);
    const hullM = new THREE.Mesh(hull, this.mats.woodDark); hullM.castShadow = true; boat.add(hullM);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 24), this.mats.wood); rim.scale.set(0.9, 2.4, 1); rim.rotation.x = Math.PI / 2; boat.add(rim);
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.5, 10), this.mats.cloak); body.position.set(0, 0.6, 0.6); body.castShadow = true; boat.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), this.mats.cloak); head.position.set(0, 1.42, 0.6); boat.add(head);
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.5, 10, 1, true), this.mats.cloak); hood.position.set(0, 1.55, 0.62); boat.add(hood);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 5), this.mats.woodDark); pole.position.set(0.3, 1.2, -1.4); pole.rotation.x = 0.4; boat.add(pole);
    const lan = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0x9fd8ff })); lan.position.set(0.3, 2.2, -1.85); boat.add(lan);
    this.ferryGlow = this.sprite(V3(0, 0, 0), 1.2, 0x8fd0ff, 0.6);
    boat.position.set(L.x - 3.4, 0, zStart + len - 4);
    this.scene.add(boat);
    this.boat = boat;
    this.interactables.push({
      id: 'faehrmann', pos: V3(L.x - 1.5, deckY + 0.8, zStart + len - 4), radius: 3,
      label: () => 'Den Fährmann ansprechen',
      action: g => g.say('Fährmann', ['…', 'Die Karte ist noch leer. Komm wieder, wenn sie dich trägt.'], { voice: 'low' }),
    });
    this.updaters.push((dt, t) => {
      const y = this.game.ocean.heightAt(boat.position.x, boat.position.z, t);
      boat.position.y = y + 0.15;
      boat.rotation.z = Math.sin(t * 0.9) * 0.04; boat.rotation.x = Math.sin(t * 0.7 + 1) * 0.03;
      lan.getWorldPosition(this.ferryGlow.position);
      this.ferryGlow.material.opacity = 0.45 + 0.1 * Math.sin(t * 3.0);
    });
  }

  sprite(pos, size, color, opacity = 1) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.position.copy(pos); s.scale.setScalar(size);
    this.scene.add(s);
    return s;
  }

  // ---------------- Leuchtfeuer ----------------
  buildBeacons() {
    this.beacons = [];
    const list = LAYOUT.places.filter(p => p.kind === 'beacon');
    list.forEach((p, i) => {
      const y = this.ground(p.x, p.z);
      const parts = [];
      const r = rng(20 + i);
      // Turm aus geschichteten Steinen
      for (let k = 0; k < 9; k++) {
        const rad = 1.15 - k * 0.06;
        const g = new THREE.CylinderGeometry(rad, rad + 0.05, 0.38, 9);
        g.rotateY(r() * 3); g.translate(p.x + r.range(-0.04, 0.04), y + 0.19 + k * 0.37, p.z + r.range(-0.04, 0.04));
        parts.push(g);
      }
      this.addMesh(mergeGeometries(parts), this.mats.stone, { name: 'beacon_' + p.id });
      const top = y + 9 * 0.37;
      const bowl = new THREE.CylinderGeometry(0.9, 0.45, 0.55, 12, 1, true); bowl.translate(p.x, top + 0.3, p.z);
      const ring = new THREE.TorusGeometry(0.9, 0.05, 6, 20); ring.rotateX(Math.PI / 2); ring.translate(p.x, top + 0.58, p.z);
      const legs = [];
      for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; const lg = new THREE.CylinderGeometry(0.05, 0.05, 0.8, 5); lg.rotateZ(0.4); lg.rotateY(a); lg.translate(p.x + Math.cos(a) * 0.55, top + 0.05, p.z + Math.sin(a) * 0.55); legs.push(lg); }
      const ironM = this.addMesh(mergeGeometries([bowl, ring, ...legs]), this.mats.iron);
      ironM.material = this.mats.iron;
      const coals = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.12, 12), this.mats.ember.clone());
      coals.position.set(p.x, top + 0.45, p.z); this.scene.add(coals);
      this.cyl(p.x, p.z, 1.15, y - 2, top + 0.6, 'stone', true);
      const flame = this.sprite(V3(p.x, top + 1.2, p.z), 0.01, 0xffa040, 0.95);
      const flame2 = this.sprite(V3(p.x, top + 1.0, p.z), 0.01, 0xffe0a0, 0.9);
      const b = { id: p.id, name: p.name, x: p.x, z: p.z, top, coals, flame, flame2, light: this.lights[i], lit: false };
      b.light.position.set(p.x, top + 1.6, p.z);
      this.beacons.push(b);
      this.interactables.push({
        id: 'beacon_' + p.id, pos: V3(p.x, y + 1.4, p.z), radius: 3.2,
        label: () => b.lit ? 'Schnellreise' : 'Leuchtfeuer entzünden',
        action: g => b.lit ? g.fastTravelMenu(b.id) : g.lightBeacon(b.id),
      });
    });
    this.updaters.push((dt, t) => {
      for (const b of this.beacons) {
        const k = b.lit ? 1 : 0;
        const fl = 0.85 + 0.15 * Math.sin(t * 13 + b.x) * Math.sin(t * 7.3);
        b.flame.scale.setScalar(k * 3.2 * fl); b.flame2.scale.setScalar(k * 1.5 * (2 - fl));
        b.flame.position.y = b.top + 1.2 + Math.sin(t * 5) * 0.05;
        b.coals.material.emissiveIntensity = k * (2.5 + fl);
        b.light.intensity = k * 14 * fl;
      }
    });
  }
  setBeaconLit(id, lit) { const b = this.beacons.find(b => b.id === id); if (b) b.lit = lit; }

  // ---------------- Vermessungspunkt ----------------
  buildSurvey() {
    const p = LAYOUT.places.find(p => p.kind === 'survey');
    const y = this.ground(p.x, p.z);
    const parts = [];
    const pil = new THREE.CylinderGeometry(0.32, 0.42, 1.2, 8); pil.translate(p.x, y + 0.6, p.z); parts.push(pil);
    const cap = new THREE.CylinderGeometry(0.5, 0.5, 0.12, 8); cap.translate(p.x, y + 1.26, p.z); parts.push(cap);
    // Steinkreis mit Kompassrose am Boden
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const s = new THREE.BoxGeometry(0.5, 0.25 + (k % 2 ? 0 : 0.2), 0.9); s.rotateY(-a); s.translate(p.x + Math.cos(a) * 4.2, y + 0.1, p.z + Math.sin(a) * 4.2); parts.push(s); }
    this.addMesh(mergeGeometries(parts), this.mats.stone, { name: 'survey_stone' });
    // Theodolit aus Messing
    const th = [];
    const base = new THREE.CylinderGeometry(0.18, 0.22, 0.12, 12); base.translate(0, 0.06, 0); th.push(base);
    const fork = new THREE.BoxGeometry(0.06, 0.3, 0.2); fork.translate(0.12, 0.25, 0); th.push(fork); const fork2 = fork.clone(); fork2.translate(-0.24, 0, 0); th.push(fork2);
    const tube = new THREE.CylinderGeometry(0.05, 0.07, 0.6, 10); tube.rotateZ(Math.PI / 2); tube.rotateY(Math.PI / 2); tube.translate(0, 0.36, 0); th.push(tube);
    const theo = new THREE.Mesh(mergeGeometries(th), this.mats.brass);
    theo.position.set(p.x, y + 1.32, p.z); theo.castShadow = true; this.scene.add(theo);
    this.theodolite = theo;
    this.cyl(p.x, p.z, 0.45, y - 1, y + 1.3, 'stone');
    this.surveyPos = V3(p.x, y, p.z);
    this.interactables.push({
      id: 'survey', pos: V3(p.x, y + 1.2, p.z), radius: 2.6,
      label: () => this.game.save.data.surveyed?.huegel ? 'Durch das Messfernrohr sehen' : 'Vermessen',
      action: g => g.survey('huegel', this.surveyPos),
    });
    this.updaters.push((dt, t) => { theo.rotation.y = Math.sin(t * 0.15) * 0.6; });
  }

  // ---------------- Wäscheleinen mit Laken ----------------
  buildWashingLines() {
    const poles = [], ropes = [];
    const sheetGeos = [];
    const r = rng(33);
    for (const [[ax, az], [bx, bz]] of LAYOUT.lines) {
      const ya = this.ground(ax, az), yb = this.ground(bx, bz);
      for (const [x, z, y] of [[ax, az, ya], [bx, bz, yb]]) {
        const g = new THREE.CylinderGeometry(0.07, 0.09, 3.0, 7); g.translate(x, y + 1.4, z); poles.push(g);
        const t = new THREE.BoxGeometry(0.9, 0.08, 0.08); t.rotateY(-Math.atan2(bz - az, bx - ax) + Math.PI / 2); t.translate(x, y + 2.75, z); poles.push(t);
        this.cyl(x, z, 0.14, y - 1, y + 2.9, 'wood');
      }
      const pts = [];
      const len = Math.hypot(bx - ax, bz - az);
      for (let k = 0; k <= 16; k++) { const t = k / 16; pts.push(V3(ax + (bx - ax) * t, ya + 2.72 + (yb - ya) * t - Math.sin(t * Math.PI) * 0.35, az + (bz - az) * t)); }
      ropes.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.018, 4));
      // Laken
      const n = Math.max(2, Math.floor(len / 2.6));
      const yaw = -Math.atan2(bz - az, bx - ax);
      for (let s = 0; s < n; s++) {
        const t = (s + 0.6) / (n + 0.2);
        const w = r.range(1.5, 2.1), h = r.range(1.8, 2.3);
        const g = new THREE.PlaneGeometry(w, h, 8, 10);
        g.translate(0, -h / 2, 0);
        const ry = ya + 2.72 + (yb - ya) * t - Math.sin(t * Math.PI) * 0.35;
        const pa = g.attributes.position;
        const ph = new Float32Array(pa.count).fill(r() * 10);
        g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
        g.rotateY(yaw);
        g.translate(ax + (bx - ax) * t, ry, az + (bz - az) * t);
        sheetGeos.push(g);
      }
    }
    this.addMesh(mergeGeometries(poles), this.mats.woodDark, { name: 'line_poles' });
    this.addMesh(mergeGeometries(ropes), this.mats.rope, { name: 'line_ropes', shadow: false });
    const sheetMat = new THREE.MeshStandardMaterial({ map: this.game.tex.linen, side: THREE.DoubleSide, roughness: 0.9, emissive: 0x3050a0, emissiveIntensity: 0 });
    sheetMat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, grassUniforms, { uNight: skyUniforms.uNight });
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
          attribute float aPhase; uniform float uTime, uWindStrength; uniform vec2 uWindDir;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float down = clamp(-(uv.y - 1.0), 0.0, 1.0);
          float wave = sin(uTime * 2.2 + aPhase + uv.x * 3.0 + down * 2.4) * 0.5 + sin(uTime * 3.7 + aPhase * 2.0 + uv.x * 6.0) * 0.2;
          vec3 push = vec3(uWindDir.x, 0.0, uWindDir.y) * (0.35 + 0.25 * wave) * uWindStrength;
          transformed += push * down * down * 1.1 + vec3(0.0, abs(wave) * down * 0.08, 0.0);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance = emissive * uNight * 0.35;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform float uNight;`);
    };
    sheetMat.customProgramCacheKey = () => 'sheet_v1';
    this.addMesh(mergeGeometries(sheetGeos), sheetMat, { name: 'sheets' });
  }

  // ---------------- Treppe ins Nichts ----------------
  buildStairs() {
    const S = LAYOUT.stairs;
    const y0 = this.ground(S.x, S.z);
    const steps = [];
    for (let k = 0; k < S.steps; k++) {
      const a = k * 0.42;
      const cx = S.x + Math.cos(a) * S.radius, cz = S.z + Math.sin(a) * S.radius;
      const y = y0 + 0.2 + k * S.rise;
      const g = new THREE.BoxGeometry(1.9, 0.22, 0.95);
      g.rotateY(-a);
      g.translate(cx, y, cz);
      steps.push(g);
      this.box(cx, cz, 0.95, 0.475, y - 0.11, y + 0.11, -a, 'stone');
    }
    const m = this.addMesh(mergeGeometries(steps), this.mats.stone, { name: 'stairs' });
    m.material = this.mats.stone;
    const topA = (S.steps - 1) * 0.42;
    const ty = y0 + 0.2 + (S.steps - 1) * S.rise;
    this.stairsTop = V3(S.x + Math.cos(topA) * S.radius, ty + 0.12, S.z + Math.sin(topA) * S.radius);
    // Ein Stuhl auf der letzten Stufe, mit Blick nach Norden
    const chair = [];
    const seat = new THREE.BoxGeometry(0.5, 0.06, 0.5); seat.translate(0, 0.46, 0); chair.push(seat);
    const back = new THREE.BoxGeometry(0.5, 0.6, 0.06); back.translate(0, 0.78, 0.22); chair.push(back);
    for (const [lx, lz] of [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]]) { const l = new THREE.BoxGeometry(0.05, 0.46, 0.05); l.translate(lx, 0.23, lz); chair.push(l); }
    const ch = new THREE.Mesh(mergeGeometries(chair), this.mats.wood);
    ch.position.copy(this.stairsTop); ch.rotation.y = -topA + Math.PI; ch.castShadow = true;
    this.scene.add(ch);
  }

  // ---------------- Die wandernde Tür ----------------
  buildDoor() {
    const g = new THREE.Group();
    const frameParts = [];
    const l = new THREE.BoxGeometry(0.14, 2.3, 0.18); l.translate(-0.56, 1.15, 0); frameParts.push(l);
    const rr = l.clone(); rr.translate(1.12, 0, 0); frameParts.push(rr);
    const t = new THREE.BoxGeometry(1.26, 0.14, 0.18); t.translate(0, 2.33, 0); frameParts.push(t);
    const frame = new THREE.Mesh(mergeGeometries(frameParts), this.mats.woodDark); frame.castShadow = true; g.add(frame);
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x3f5b6a, roughness: 0.7, map: this.game.tex.wood });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.98, 2.22, 0.06), doorMat); slab.position.set(0, 1.12, 0); slab.castShadow = true; g.add(slab);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), this.mats.brass); knob.position.set(0.36, 1.05, 0.06); g.add(knob);
    const num = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.01), this.mats.brass); num.position.set(0, 1.85, 0.035); g.add(num);
    // Lichtspalt unter der Tür
    const slit = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.03), new THREE.MeshBasicMaterial({ color: 0xffd9a0 }));
    slit.position.set(0, 0.03, 0.04); g.add(slit);
    this.scene.add(g);
    this.door = g;
    this.doorCol = { type: 'box', x: 0, z: 0, hx: 0.65, hz: 0.12, y0: -1, y1: 2.4, yaw: 0, mat: 'wood' };
    this.colliders.push(this.doorCol);
    this.doorIndex = 0;
    this.placeDoor(0);
    this.doorTimer = 0;
    this.interactables.push({
      id: 'door', pos: V3(), radius: 1.8, posFn: () => this.door.position.clone().add(V3(0, 1.1, 0)),
      label: () => 'Die Tür öffnen',
      action: g => { g.audio.play('locked'); g.toast('Verschlossen.', 'Dahinter hört man Klaviermusik. Und Regen.'); g.save.data.flags.doorTried = true; },
    });
    const frustum = new THREE.Frustum(), mtx = new THREE.Matrix4(), sph = new THREE.Sphere(V3(), 2);
    this.updaters.push((dt, t, cam, player) => {
      this.doorTimer += dt;
      mtx.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frustum.setFromProjectionMatrix(mtx);
      sph.center.copy(this.door.position).add(V3(0, 1, 0));
      const seen = frustum.intersectsSphere(sph);
      if (seen) { this.doorTimer = Math.min(this.doorTimer, 4); return; }
      if (this.doorTimer > 18 && player.position.distanceTo(this.door.position) > 22) {
        // Neuer Ort, der gerade ebenfalls nicht gesehen wird
        const spots = LAYOUT.doorSpots.map((s, i) => i).filter(i => i !== this.doorIndex);
        for (const i of spots.sort(() => Math.random() - 0.5)) {
          const [x, z] = LAYOUT.doorSpots[i];
          sph.center.set(x, this.ground(x, z) + 1, z);
          if (!frustum.intersectsSphere(sph) && player.position.distanceTo(sph.center) > 20) { this.placeDoor(i); this.game.save.data.flags.doorMoves = (this.game.save.data.flags.doorMoves || 0) + 1; break; }
        }
        this.doorTimer = 0;
      }
    });
  }
  placeDoor(i) {
    const [x, z, yaw] = LAYOUT.doorSpots[i];
    this.doorIndex = i;
    this.door.position.set(x, this.ground(x, z) - 0.02, z);
    this.door.rotation.y = yaw;
    Object.assign(this.doorCol, { x, z, yaw, y0: this.door.position.y - 1, y1: this.door.position.y + 2.4 });
    this.game.collision?.rebuild();
  }

  // ---------------- Schwebende Inselchen ----------------
  buildIslets() {
    const rockMat = this.mats.stone;
    const topMat = new THREE.MeshStandardMaterial({ map: this.game.tex.grass, roughness: 0.95, color: 0xd0e0b0 });
    this.islets = [];
    LAYOUT.islets.forEach((s, i) => {
      const g = new THREE.Group();
      const rock = makeRockGeo(900 + i * 7, 5);
      rock.scale(s.r, s.r * 1.6, s.r); rock.rotateX(Math.PI);
      const rm = new THREE.Mesh(rock, rockMat); rm.castShadow = true; rm.receiveShadow = true; rm.position.y = -s.r * 0.3; g.add(rm);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(s.r * 0.95, s.r * 0.75, 0.8, 18), topMat); top.position.y = 0.1; top.receiveShadow = true; top.castShadow = true; g.add(top);
      // Wurzeln hängen nach unten
      const roots = [];
      const r = rng(70 + i);
      for (let k = 0; k < 16; k++) {
        const a = r() * 6.28, d = r() * s.r * 0.7, len = r.range(2, 6);
        const pts = [V3(Math.cos(a) * d, -s.r * 0.6, Math.sin(a) * d)];
        for (let q = 1; q <= 4; q++) pts.push(V3(Math.cos(a) * d + r.range(-0.4, 0.4), -s.r * 0.6 - len * q / 4 - s.r * 0.4, Math.sin(a) * d + r.range(-0.4, 0.4)));
        roots.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.05, 4));
      }
      const rootM = new THREE.Mesh(mergeGeometries(roots), this.mats.woodDark); g.add(rootM);
      if (s.tree) {
        // Ein Baum, der kopfüber nach unten wächst
        const tt = makeTreeType(0, 777);
        const tm = new THREE.Group();
        const bark = new THREE.Mesh(tt.bark, new THREE.MeshStandardMaterial({ map: this.game.tex.bark, roughness: 0.95 }));
        const leaves = new THREE.Mesh(tt.leaves, this.game.vegetation.leafMat.clone());
        leaves.material.onBeforeCompile = () => {};
        bark.castShadow = leaves.castShadow = true;
        tm.add(bark, leaves); tm.rotation.x = Math.PI; tm.position.y = -s.r * 1.1; tm.scale.setScalar(0.8);
        g.add(tm);
        const up = new THREE.Mesh(tt.leaves, leaves.material); up.add(new THREE.Mesh(tt.bark, bark.material));
        up.scale.setScalar(0.6); up.position.y = 0.4; g.add(up);
      }
      g.position.set(s.x, s.y, s.z);
      this.scene.add(g);
      this.islets.push({ g, base: s.y, ph: i * 1.7 });
    });
    this.updaters.push((dt, t) => {
      for (const it of this.islets) { it.g.position.y = it.base + Math.sin(t * 0.35 + it.ph) * 0.8; it.g.rotation.y = Math.sin(t * 0.05 + it.ph) * 0.3; }
    });
  }

  // ---------------- Treibgut ----------------
  buildFlotsam() {
    this.flotsam = [];
    const shapes = {
      kompass: () => { const g = new THREE.CylinderGeometry(0.16, 0.16, 0.05, 16); return [g, this.mats.brass]; },
      flasche: () => { const g = new THREE.CylinderGeometry(0.07, 0.09, 0.34, 10); g.rotateZ(Math.PI / 2.3); return [g, new THREE.MeshStandardMaterial({ color: 0x5a8a7a, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.75 })]; },
      tasse: () => { const g = new THREE.CylinderGeometry(0.09, 0.07, 0.11, 12, 1, true); return [g, new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.3, side: THREE.DoubleSide })]; },
      schluessel: () => { const g = mergeGeometries([new THREE.TorusGeometry(0.05, 0.015, 6, 12), new THREE.BoxGeometry(0.02, 0.16, 0.02).translate(0, -0.1, 0)]); g.rotateX(Math.PI / 2); return [g, this.mats.brass]; },
      boot: () => { const g = new THREE.ConeGeometry(0.12, 0.3, 4); g.rotateZ(Math.PI / 2); g.scale(1, 0.6, 0.5); return [g, new THREE.MeshStandardMaterial({ color: 0xe7dcc2, roughness: 0.9 })]; },
      brief: () => { const g = new THREE.BoxGeometry(0.24, 0.01, 0.17); return [g, new THREE.MeshStandardMaterial({ color: 0xe9dcc0, roughness: 0.95 })]; },
    };
    for (const f of LAYOUT.flotsam) {
      const [geo, mat] = shapes[f.id]();
      const m = new THREE.Mesh(geo, mat);
      const y = Math.max(this.ground(f.x, f.z), 0.1);
      m.position.set(f.x, y + 0.12, f.z);
      m.castShadow = true;
      this.scene.add(m);
      const glow = this.sprite(V3(f.x, y + 0.25, f.z), 0.9, 0xfff0c0, 0.5);
      const item = { ...f, mesh: m, glow, y, taken: false };
      this.flotsam.push(item);
      this.interactables.push({
        id: 'flotsam_' + f.id, pos: V3(f.x, y + 0.3, f.z), radius: 1.6,
        enabled: () => !item.taken,
        label: () => 'Aufheben: ' + f.name,
        action: g => g.collectFlotsam(f.id),
      });
    }
    this.updaters.push((dt, t) => {
      for (const it of this.flotsam) {
        if (it.taken) { it.mesh.visible = it.glow.visible = false; continue; }
        it.mesh.rotation.y += dt * 0.6;
        it.mesh.position.y = it.y + 0.14 + Math.sin(t * 2 + it.x) * 0.04;
        it.glow.material.opacity = 0.25 + 0.2 * (Math.sin(t * 2.5 + it.z) * 0.5 + 0.5);
      }
    });
  }
  setFlotsamTaken(id) { const it = this.flotsam.find(f => f.id === id); if (it) it.taken = true; }

  // ---------------- Himmelsfische (nachts) ----------------
  buildSkyFish() {
    const n = 46;
    const body = new THREE.SphereGeometry(0.16, 8, 6); body.scale(1, 0.7, 2.6);
    const tail = new THREE.ConeGeometry(0.14, 0.3, 4); tail.rotateX(-Math.PI / 2); tail.translate(0, 0, -0.5); tail.scale(0.3, 1, 1);
    const geo = mergeGeometries([body, tail]);
    const mat = new THREE.MeshBasicMaterial({ color: 0x9fdcff, transparent: true, opacity: 0.9 });
    const im = new THREE.InstancedMesh(geo, mat, n);
    im.frustumCulled = false; im.name = 'skyfish';
    this.scene.add(im);
    const r = rng(404);
    const fish = [];
    for (let i = 0; i < n; i++) fish.push({ cx: r.range(-60, 80), cz: r.range(-80, 40), rad: r.range(8, 22), h: r.range(14, 34), sp: r.range(0.15, 0.35) * (r() < 0.5 ? -1 : 1), ph: r() * 6.28, school: i % 6 });
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = V3(), s = V3(1, 1, 1), e = new THREE.Euler();
    this.updaters.push((dt, t) => {
      const night = skyUniforms.uNight.value;
      im.visible = night > 0.05;
      if (!im.visible) return;
      mat.opacity = night * 0.85;
      for (let i = 0; i < n; i++) {
        const f = fish[i];
        const a = t * f.sp + f.ph;
        const groundY = this.ground(f.cx + Math.cos(a) * f.rad, f.cz + Math.sin(a) * f.rad);
        p.set(f.cx + Math.cos(a) * f.rad, Math.max(groundY + 4, f.h) + Math.sin(t * 0.8 + f.ph) * 1.5, f.cz + Math.sin(a) * f.rad);
        e.set(0, -a + (f.sp > 0 ? 0 : Math.PI), Math.sin(t * 6 + f.ph) * 0.2); q.setFromEuler(e);
        s.setScalar(night);
        m.compose(p, q, s); im.setMatrixAt(i, m);
      }
      im.instanceMatrix.needsUpdate = true;
    });
  }

  update(dt, t, camera, player) {
    for (const u of this.updaters) u(dt, t, camera, player);
    // Steglaterne nachts an
    const night = skyUniforms.uNight.value;
    this.pierLight.intensity = 6 * clamp(night * 1.5 + skyUniforms.uTwilight.value * 0.5, 0, 1);
    this.lampSprite.material.opacity = 0.2 + 0.6 * night;
  }
}
