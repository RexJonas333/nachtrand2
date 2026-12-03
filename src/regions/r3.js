// Region 3 – Der Tanzwald. Alter Laubwald bei Mondlicht, Kronleuchter in den Ästen, Parkett zwischen den Stämmen.
// Traumregel: Der Wald tanzt im Takt der Musik. Dielen, Seerosen und Planken gehören zu den Schlägen 1, 2 oder 3
// und weichen auf ihrem Schlag aus. Wer im Takt geht, bleibt auf dem Weg. In der Pause nach jeder Phrase erstarrt alles.
// Die Stimmgabel hält einzelne Teile fünf Sekunden fest und bringt Glas zum Zerspringen.
// Jeder gefundene Musiker der Eulenkapelle fügt dem Lied eine Spur hinzu und dem Wald eine neue Bewegung.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Region, V3 } from './region.js';
import { R3 } from './layouts.js';
import { buildPier, buildBeacon, buildSurvey, buildLadder, buildItem, buildSand, buildSecret, buildSheet, updateWindows, buildGlideTarget } from './kit.js';
import { buildPrintSpot } from '../systems/stamp.js';
import { NPC, humanoid, owlModel, woodpeckerModel, cricketModel, wallflowerModel, shoesModel, candleModel } from '../actors/npc.js';
import { R3_FINDS, R3_CLUES, MEMORIES } from '../data/texts.js';
import { rng, clamp, damp, lerp, smoothstep } from '../core/math.js';
import { skyUniforms } from '../world/sky.js';
import * as TX from '../world/textures.js';

let MATS3 = null;
const TAU = Math.PI * 2;
const DOT = ['·', '··', '···'];

export class Tanzwald extends Region {
  constructor(game) { super(game, R3); this.music = 'r3'; this.freezables = []; this.dancers = []; }

  get rh() { return this.game.rhythm; }
  get band() { return this.save.band; }
  bandCount() { const b = this.band; return (b.cricket ? 1 : 0) + (b.owl ? 1 : 0) + (b.woodpecker ? 1 : 0); }
  isFrozen(f) { return f.until > this.game.time; }

  // Boden: Moorinsel und Bauten über dem Wasser kennt die Höhenkarte nicht
  ground(x, z) {
    const M = R3.moor;
    if (this.islandTop !== undefined && Math.hypot(x - M.x, z - M.z) < M.island) return this.islandTop;
    return this.hf.height(x, z);
  }

  mats3() {
    if (MATS3) return MATS3;
    const pq = TX.makeParquetTextures(), brick = TX.makeBrickTextures(241);
    TX.applyAnisotropy([pq.map, brick.map], this.game.pipeline.renderer);
    MATS3 = {
      parquet: new THREE.MeshStandardMaterial({ map: pq.map, normalMap: pq.normal, normalScale: new THREE.Vector2(0.5, 0.5), roughnessMap: pq.rough, roughness: 0.7, color: 0xf0e0c8 }),
      wall: new THREE.MeshStandardMaterial({ map: brick.map, normalMap: brick.normal, roughness: 0.85, color: 0xb8a8a0 }),
      ivy: new THREE.MeshStandardMaterial({ color: 0x2f5a2a, roughness: 0.9, flatShading: true }),
      crystal: new THREE.MeshStandardMaterial({ color: 0xe8f4ff, emissive: 0xbfe0ff, emissiveIntensity: 0.9, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.85 }),
      flame: new THREE.MeshBasicMaterial({ color: 0xffd890 }),
      lily: new THREE.MeshStandardMaterial({ color: 0x3d6a32, roughness: 0.55 }),
      lilyFlower: new THREE.MeshStandardMaterial({ color: 0xf0c0d8, emissive: 0xff80c0, emissiveIntensity: 0.25, roughness: 0.6 }),
      marble: new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.35 }),
      copper: new THREE.MeshStandardMaterial({ color: 0x5f9a86, roughness: 0.55, metalness: 0.35 }),
      bark: new THREE.MeshStandardMaterial({ map: this.game.tex.bark, color: 0x9a7a6a, roughness: 0.95 }),
      crown: new THREE.MeshStandardMaterial({ color: 0x24402a, roughness: 1, flatShading: true }),
      plank: new THREE.MeshStandardMaterial({ map: this.game.tex.wood, color: 0xb89878, roughness: 0.8 }),
      felt: new THREE.MeshStandardMaterial({ color: 0x5a1a2a, roughness: 1 }),
      moss: new THREE.MeshStandardMaterial({ color: 0x4a6a3a, roughness: 1 }),
      turf: new THREE.MeshStandardMaterial({ map: this.game.tex.grass, color: 0x7a9a6a, roughness: 1 }),
    };
    MATS3.bark.map = this.game.tex.bark.clone(); MATS3.bark.map.wrapS = MATS3.bark.map.wrapT = THREE.RepeatWrapping; MATS3.bark.map.repeat.set(6, 10); MATS3.bark.map.needsUpdate = true;
    return MATS3;
  }

  populate() {
    const g = this.game;
    this.M3 = this.mats3();
    this.islandTop = R3.ponds[0].level + 0.5;
    buildPier(this, R3.pier);
    this.buildClearing();
    this.buildDanceBridge();
    this.buildMusicTower();
    this.buildMoor();
    this.buildMammut();
    this.buildLake();
    this.buildResidents();
    this.buildCollectibles();
    this.buildSecrets();
    this.buildFireflies();
    for (const b of [
      { id: 'allee', name: 'Alleefeuer', x: -6, z: 128 }, { id: 'lichtung', name: 'Lichtungsfeuer', x: -14, z: 64 },
      { id: 'moor', name: 'Moorfeuer', x: R3.moor.x + 3, z: R3.moor.z + 4 }, { id: 'mammut', name: 'Mammutfeuer', x: 88, z: 10 },
    ]) buildBeacon(this, b);
    this.buildSurveys();
    this.updaters.push((dt, t) => { updateWindows(this.mats); this.updateDancers(dt, t); });
  }

  // Drei Vermessungspunkte: Spieluhrturm, Hochsitz im Moor, Krone des Mammutbaums
  buildSurveys() {
    const T = R3.musicTower, Mm = R3.mammut, P = R3.pavilion, H = this.hochsitz, ps = this.pier.end;
    const lm = {
      mammut: { name: 'Mammutbaum', x: Mm.x, z: Mm.z, y: this.spiral.crownY + 14 },
      pavillon: { name: 'Pavillon im See', x: P.x, z: P.z, y: this.deckY + 8.8 },
      turm: { name: 'Spieluhrturm', x: T.x, z: T.z, y: this.towerTop + 1 },
      hochsitz: { name: 'Hochsitz im Moor', x: H.x, z: H.z, y: H.y + 2.5 },
      boje: { name: 'Leuchtboje am Steg', x: ps.x, z: ps.z, y: this.pier.deckY + 4 },
      band: { name: 'Musikpavillon', x: R3.bandstand.x, z: R3.bandstand.z, y: this.clearY + 6 },
    };
    buildSurvey(this, { id: 'spieluhr', name: 'Spieluhrturm', x: T.x - 1.4, z: T.z - 1.4, y: this.towerTop, radius: 120, pillar: false, landmarks: [lm.mammut, lm.hochsitz, lm.band, lm.boje] });
    buildSurvey(this, { id: 'hochsitz', name: 'Hochsitz', x: H.x - 0.8, z: H.z - 0.8, y: H.y, radius: 110, pillar: false, landmarks: [lm.turm, lm.mammut, lm.pavillon] });
    const c = this.crownPos;
    buildSurvey(this, { id: 'mammut', name: 'Mammutbaum', x: c.x, z: c.z, y: this.spiral.crownY, radius: 150, pillar: true, landmarks: [lm.pavillon, lm.turm, lm.hochsitz, lm.boje] });
  }

  // ================================================================ Takt-Hilfen
  // Gruppenzustand: ist etwas der Gruppe grp gerade „weg“? (auf seinem Schlag, in Pausen gehalten)
  away(grp) { return this.rh.group === grp; }
  warn(grp) { return !this.rh.pause && this.rh.nextGroup === grp && this.rh.phase > 0.45; }
  // Gemeinsamer Updater für alles, was auf Schläge ausweicht (Dielen, Seerosen, Planken)
  updateDancers(dt) {
    for (const d of this.dancers) {
      const frozen = d.freeze && this.isFrozen(d.freeze);
      let want;
      if (frozen) want = d.frozenWant ?? d.want;
      else { want = d.state(); d.frozenWant = want; }
      d.want = want;
      d.ext += clamp(want - d.ext, -dt * d.speed, dt * d.speed);
      d.apply(d.ext, frozen ? 0 : d.warn ? (d.warn() ? 1 : 0) : 0, frozen);
    }
  }
  addFreezable(f) { f.until = 0; this.freezables.push(f); return f; }

  // ================================================================ Kronleuchter-Lichtung
  buildClearing() {
    const C = R3.clearing, gy = this.ground(C.x, C.z), M3 = this.M3;
    this.clearY = gy;
    // Parkett: Kreis mit Welt-UV (1 Kachel = 2 m) und Messing-Intarsie
    const disc = new THREE.CircleGeometry(C.r, 72); disc.rotateX(-Math.PI / 2);
    const p = disc.attributes.position, uv = disc.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + C.x) * 0.5, (p.getZ(i) + C.z) * 0.5);
    const floor = this.mesh(disc, M3.parquet, { shadow: false }); floor.position.set(C.x, gy + 0.04, C.z);
    const inlay = this.mesh(new THREE.RingGeometry(C.r - 0.35, C.r, 96).rotateX(-Math.PI / 2), this.mats.brass, { shadow: false }); inlay.position.set(C.x, gy + 0.05, C.z);
    const rose = this.mesh(new THREE.RingGeometry(3.6, 4.0, 48).rotateX(-Math.PI / 2), this.mats.brass, { shadow: false }); rose.position.set(C.x, gy + 0.05, C.z);
    this.cyl(C.x, C.z, C.r + 0.3, gy - 2, gy + 0.04, 'wood', true);
    // Kronleuchter in den Ästen der alten Eichen: schwingen im Takt
    const r = rng(303);
    this.chandeliersDeco = [];
    for (let k = 0; k < 7; k++) {
      const a = k / 7 * TAU + 0.3, rad = 15 + r() * 6, x = C.x + Math.cos(a) * rad, z = C.z + Math.sin(a) * rad;
      const ch = this.makeChandelier(1.1 + r() * 0.5, 6 + (k % 3) * 2);
      const pivot = this.dyn(new THREE.Group()); pivot.position.set(x, gy + 34, z); this.add(pivot);
      ch.group.position.y = -(34 - (6 + r() * 3)); pivot.add(ch.group);
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, -ch.group.position.y, 4), this.mats.iron); chain.position.y = ch.group.position.y / 2; pivot.add(chain);
      const lp = V3(x, gy + 34 + ch.group.position.y - 0.3, z);
      this.light(lp, 0xffc880, () => 7, 16);
      this.chandeliersDeco.push({ pivot, phase: r() * TAU, amp: 0.012 + r() * 0.01, glow: ch.glow });
    }
    this.updaters.push(() => {
      const d = this.rh.dance;
      for (const c of this.chandeliersDeco) {
        c.pivot.rotation.z = Math.sin(d / 3 * TAU + c.phase) * c.amp;
        c.pivot.rotation.x = Math.cos(d / 3 * TAU + c.phase) * c.amp * 0.6;
        c.glow.material.opacity = 0.3 + 0.2 * this.rh.flash;
      }
    });
    this.buildBandstand();
    this.buildWall();
    this.buildCafe();
  }

  // Kronleuchter: Messingreif, Kerzen, Kristallgehänge, Leuchten. size = Reifradius
  makeChandelier(size = 1.4, candles = 8, { floor = false } = {}) {
    const g = this.dyn(new THREE.Group()), M3 = this.M3;
    const br = [];
    const r1 = new THREE.TorusGeometry(size, 0.06 * size, 8, 32); r1.rotateX(Math.PI / 2); br.push(r1);
    const r2 = new THREE.TorusGeometry(size * 0.55, 0.045 * size, 6, 24); r2.rotateX(Math.PI / 2); r2.translate(0, 0.5 * size, 0); br.push(r2);
    for (let k = 0; k < 4; k++) { const arm = new THREE.CylinderGeometry(0.025 * size, 0.025 * size, size * 1.2, 4); arm.rotateZ(Math.PI / 2); arm.rotateY(k * Math.PI / 4); arm.translate(0, 0.25 * size, 0); br.push(arm); }
    g.add(new THREE.Mesh(mergeGeometries(br), this.mats.brass));
    if (floor) { const plate = new THREE.Mesh(new THREE.CylinderGeometry(size * 0.98, size * 0.9, 0.16, 28), this.M3.plank); plate.position.y = -0.08; plate.castShadow = true; plate.receiveShadow = true; g.add(plate); }
    const cands = [], drops = [];
    for (let k = 0; k < candles; k++) {
      const a = k / candles * TAU;
      const c = new THREE.CylinderGeometry(0.035 * size, 0.035 * size, 0.22 * size, 6); c.translate(Math.cos(a) * size, 0.12 * size, Math.sin(a) * size); cands.push(c.toNonIndexed());
      const f = new THREE.ConeGeometry(0.022 * size, 0.07 * size, 5); f.translate(Math.cos(a) * size, 0.27 * size, Math.sin(a) * size); drops.push(f.toNonIndexed());
    }
    g.add(new THREE.Mesh(mergeGeometries(cands), this.mats.paper));
    g.add(new THREE.Mesh(mergeGeometries(drops), M3.flame));
    const cr = [];
    for (let k = 0; k < candles * 2; k++) { const a = (k + 0.5) / (candles * 2) * TAU; const o = new THREE.OctahedronGeometry(0.06 * size, 0); o.scale(1, 2.2, 1); o.translate(Math.cos(a) * size * 0.95, -0.22 * size - (k % 2) * 0.12 * size, Math.sin(a) * size * 0.95); cr.push(o); }
    const crystals = new THREE.Mesh(mergeGeometries(cr), M3.crystal); g.add(crystals);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: 0xffc070, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.scale.setScalar(size * 2.2); glow.position.y = 0.3 * size; g.add(glow);
    return { group: g, glow, crystals };
  }

  // ---------------- Musikpavillon der Eulenkapelle ----------------
  buildBandstand() {
    const B = R3.bandstand, gy = this.clearY, h = gy + 0.42;
    const deck = this.mesh(new THREE.CylinderGeometry(5.2, 5.4, 0.42, 8), this.mats.woodPaint); deck.position.set(B.x, gy + 0.21, B.z);
    this.cyl(B.x, B.z, 5.6, gy - 1, h, 'wood', true);
    const posts = [], rails = [];
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * TAU + Math.PI / 8, x = B.x + Math.cos(a) * 4.8, z = B.z + Math.sin(a) * 4.8;
      const pg = new THREE.CylinderGeometry(0.11, 0.13, 3.6, 8); pg.translate(x, h + 1.8, z); posts.push(pg.toNonIndexed());
      this.cyl(x, z, 0.16, h, h + 3.6, 'wood');
      if (k !== 1) { const a2 = (k + 1) / 8 * TAU + Math.PI / 8, x2 = B.x + Math.cos(a2) * 4.8, z2 = B.z + Math.sin(a2) * 4.8, L = Math.hypot(x2 - x, z2 - z); const rg = new THREE.BoxGeometry(L, 0.07, 0.07); rg.rotateY(-Math.atan2(z2 - z, x2 - x)); rg.translate((x + x2) / 2, h + 0.9, (z + z2) / 2); rails.push(rg.toNonIndexed()); }
    }
    this.mesh(mergeGeometries(posts), this.mats.woodPaint);
    this.mesh(mergeGeometries(rails), this.mats.woodPaint, { shadow: false });
    const roof = this.mesh(new THREE.ConeGeometry(6.4, 2.6, 8), this.M3.copper); roof.position.set(B.x, h + 4.9, B.z); roof.rotation.y = Math.PI / 8;
    const tip = this.mesh(new THREE.SphereGeometry(0.25, 10, 8), this.mats.brass); tip.position.set(B.x, h + 6.3, B.z);
    // Lichterkette unter dem Dachrand
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; this.glow(V3(B.x + Math.cos(a) * 5.6, h + 3.5, B.z + Math.sin(a) * 5.6), 0.6, 0xffd090, 0.8); }
    this.light(V3(B.x, h + 3, B.z), 0xffd090, () => 9, 14);
    // Dirigentenpult und drei Stühle mit Notenständern (Plätze der Musiker)
    const pod = this.mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.3, 10), this.mats.woodDark); pod.position.set(B.x, h + 0.15, B.z - 2.4);
    this.cyl(B.x, B.z - 2.4, 0.8, h, h + 0.3, 'wood', true);
    const stand = this.mesh(new THREE.BoxGeometry(0.6, 0.04, 0.45), this.mats.iron); stand.position.set(B.x, h + 1.4, B.z - 1.7); stand.rotation.x = -0.8;
    this.podium = V3(B.x, h + 0.3, B.z - 2.4);
    this.seats = {};
    [['owl', -2.6, 0.6], ['cricket', 0, 1.7], ['woodpecker', 2.6, 0.6]].forEach(([id, dx, dz]) => {
      const x = B.x + dx, z = B.z + dz;
      const chair = new THREE.Group(); chair.position.set(x, h, z); chair.rotation.y = Math.PI + Math.atan2(dx, dz - (-2.4)); this.add(chair);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.5), this.M3.felt); seat.position.y = 0.48; chair.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.05), this.mats.woodDark); back.position.set(0, 0.8, -0.24); chair.add(back);
      for (const [lx, lz] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.48, 4), this.mats.woodDark); l.position.set(lx, 0.24, lz); chair.add(l); }
      const ms = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.03, 0.34), this.mats.iron); ms.position.set(0, 1.15, 0.7); ms.rotation.x = 0.8; chair.add(ms);
      this.seats[id] = { x, z, y: h, yaw: chair.rotation.y };
    });
  }

  // ---------------- Alte Gartenmauer mit Efeu (Mauerblume) ----------------
  buildWall() {
    const W = R3.wall, gy = this.ground(W.x, (W.z0 + W.z1) / 2), len = W.z1 - W.z0, H = 3.2;
    const geo = new THREE.BoxGeometry(0.7, H, len).toNonIndexed();
    const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)); if (ax > 0.5) uv.setXY(i, (p.getZ(i)) * 0.9, (p.getY(i) + H / 2) * 0.9); else uv.setXY(i, p.getX(i) * 0.9, p.getY(i) * 0.9); }
    const wall = this.mesh(geo, this.M3.wall); wall.position.set(W.x, gy + H / 2 - 0.3, (W.z0 + W.z1) / 2);
    this.box(W.x, (W.z0 + W.z1) / 2, 0.35, len / 2, gy - 1, gy + H - 0.3, 0, 'stone');
    const cap = this.mesh(new THREE.BoxGeometry(0.9, 0.18, len + 0.2), this.mats.stone); cap.position.set(W.x, gy + H - 0.2, (W.z0 + W.z1) / 2);
    // Efeu: Blattbüschel auf der Westseite, dichter an den Verstecken der Mauerblume
    const r = rng(77), clumps = [];
    this.flowerSpots = [W.z0 + 6, (W.z0 + W.z1) / 2, W.z1 - 6].map(z => ({ x: W.x - 0.5, z, y: gy }));
    for (let k = 0; k < 140; k++) {
      const near = k < 60 ? this.flowerSpots[k % 3] : null;
      const z = near ? near.z + r.range(-1.6, 1.6) : W.z0 + r() * len, y = gy + (near ? r.range(0.2, 2.6) : r.range(0.6, 3.0));
      const g = new THREE.IcosahedronGeometry(r.range(0.25, 0.5), 0); g.scale(0.5, 1, 1); g.translate(W.x - 0.42, y, z); clumps.push(g);
    }
    this.mesh(mergeGeometries(clumps), this.M3.ivy, { shadow: false });
    // Laternen auf der Mauerkrone
    for (const z of [W.z0 + 2, (W.z0 + W.z1) / 2 + 3, W.z1 - 2]) {
      const lp = this.mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.4, 6), this.mats.glowWarm, { shadow: false }); lp.position.set(W.x, gy + H + 0.1, z);
      this.glow(V3(W.x, gy + H + 0.15, z), 1.4, 0xffc070, 0.8);
      this.light(V3(W.x - 1.2, gy + H + 0.4, z), 0xffc880, () => 5, 12);
    }
  }

  // ---------------- Cafétisch mit der Glasglocke (Geigen-Grille) ----------------
  buildCafe() {
    const C = R3.cafe, gy = this.ground(C.x, C.z);
    const top = this.mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.05, 20), this.M3.marble); top.position.set(C.x, gy + 0.78, C.z);
    const leg = this.mesh(new THREE.CylinderGeometry(0.05, 0.25, 0.78, 8), this.mats.iron); leg.position.set(C.x, gy + 0.39, C.z);
    this.cyl(C.x, C.z, 0.72, gy, gy + 0.8, 'stone');
    for (const s of [-1, 1]) {
      const ch = new THREE.Group(); ch.position.set(C.x + s * 1.2, gy, C.z); ch.rotation.y = -s * Math.PI / 2; this.add(ch);
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 12), this.mats.iron); seat.position.y = 0.46; ch.add(seat);
      const back = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.015, 4, 12, Math.PI), this.mats.iron); back.position.set(0, 0.7, -0.2); ch.add(back);
    }
    // Teetasse und die Glasglocke
    const cup = this.mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.07, 10), this.M3.marble); cup.position.set(C.x - 0.35, gy + 0.84, C.z + 0.2);
    const bell = this.dyn(this.mesh(new THREE.SphereGeometry(0.42, 18, 12, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd8ecf4, roughness: 0.05, transparent: true, opacity: 0.32, depthWrite: false }), { shadow: false }));
    bell.position.set(C.x + 0.1, gy + 0.81, C.z - 0.05); bell.scale.y = 1.6;
    const knob = this.dyn(this.mesh(new THREE.SphereGeometry(0.05, 8, 6), this.mats.brass)); knob.position.set(C.x + 0.1, gy + 0.81 + 0.42 * 1.6, C.z - 0.05);
    const shards = [];
    for (let k = 0; k < 14; k++) { const s = new THREE.Mesh(new THREE.TetrahedronGeometry(0.08), bell.material); s.visible = false; this.add(s); s.userData.dyn = true; shards.push({ m: s, v: V3() }); }
    const R = this;
    this.cloche = this.addFreezable({
      id: 'cloche', name: 'Glasglocke', glass: true, pos: () => V3(C.x + 0.1, gy + 1.1, C.z - 0.05), radius: 1,
      get broken() { return !!R.save.band.cricketFree; },
      shatter: gm => {
        R.save.band.cricketFree = true;
        gm.audio.play('shatter');
        shards.forEach((s, k) => { s.m.visible = true; s.m.position.copy(bell.position).add(V3(Math.cos(k) * 0.3, 0.3 + (k % 3) * 0.15, Math.sin(k) * 0.3)); s.v.set(Math.cos(k) * 2, 2 + (k % 4), Math.sin(k) * 2); s.t = 1.4; });
        if (gm.quests.at('r3_main', 'cricket')) gm.toast('Die Glocke singt und zerspringt.', 'Die Grille streckt sich, rückt ihre Geige zurecht und sieht dich erwartungsvoll an.', 6);
        gm.persist();
      },
    });
    this.updaters.push((dt) => {
      const broken = !!this.save.band.cricketFree;
      bell.visible = knob.visible = !broken;
      for (const s of shards) { if (!s.t) continue; s.t -= dt; s.v.y -= 12 * dt; s.m.position.addScaledVector(s.v, dt); if (s.m.position.y < gy + 0.03) { s.m.position.y = gy + 0.03; s.v.set(0, 0, 0); } s.m.rotation.x += dt * 5; if (s.t <= 0) { s.t = 0; } }
    });
    this.interact({ id: 'cloche', pos: V3(C.x, gy + 1.0, C.z), radius: 2.2, enabled: () => !this.save.band.cricketFree, label: () => 'Glasglocke ansehen',
      action: gm => gm.toast('Unter der Glasglocke sitzt eine Grille mit Geige.', gm.save.data.tools.fork ? 'Sie klopft an das Glas. Glas singt, wenn man den richtigen Ton anschlägt: Stimmgabel (F).' : 'Sie klopft an das Glas. Es ist zu schwer zum Anheben und summt leise.', 6) });
    this.cafePos = V3(C.x + 0.1, gy + 0.83, C.z - 0.05);
  }

  // ================================================================ Tanzsteg: die Regel zum ersten Mal, gefahrlos
  buildDanceBridge() {
    const B = R3.dancebridge, M3 = this.M3, H = 1.3, n = 7, len = (B.z0 - B.z1) / n;
    const yS = this.ground(B.x, B.z0 + 3), yN = this.ground(B.x, B.z1 - 3);
    const deckS = yS + H, deckN = yN + H;
    // Auffahrten an beiden Enden (fest)
    for (const [zA, zB, yA, yB] of [[B.z0 + 4, B.z0, yS, deckS], [B.z1 - 4, B.z1, yN, deckN]]) {
      const zc = (zA + zB) / 2, L = Math.abs(zB - zA);
      const m = this.mesh(new THREE.BoxGeometry(2.4, 0.16, Math.hypot(L, yB - yA)), M3.plank); m.position.set(B.x, (yA + yB) / 2, zc); m.rotation.x = Math.atan2(yB - yA, L) * (zB < zA ? 1 : -1);
      this.colliders.push({ type: 'ramp', x: B.x, z: zc, hx: 1.2, hz: L / 2, yA: zB < zA ? yB : yA, yB: zB < zA ? yA : yB, yaw: 0, mat: 'wood' });
    }
    const posts = [];
    for (let k = 0; k <= n; k++) for (const s of [-1, 1]) { const z = B.z0 - k * len, y = lerp(deckS, deckN, k / n); const pg = new THREE.CylinderGeometry(0.08, 0.1, H + 0.9, 6); pg.translate(B.x + s * 1.3, y - H / 2 + 0.45, z); posts.push(pg.toNonIndexed()); }
    this.mesh(mergeGeometries(posts), this.mats.woodDark);
    this.danceBridge = { planks: [], first: false };
    for (let k = 0; k < n; k++) {
      const z = B.z0 - (k + 0.5) * len, top = lerp(deckS, deckN, (k + 0.5) / n), grp = k % 3;
      const m = this.dyn(this.mesh(new THREE.BoxGeometry(2.3, 0.18, len - 0.08), M3.plank.clone(), { shadow: false }));
      m.material.emissive = new THREE.Color(0xffb060);
      const dots = this.dotMarks(grp, 0.12); dots.position.set(0, 0.1, 0); m.add(dots);
      const col = this.box(B.x, z, 1.15, len / 2, top - 0.5, top, 0, 'wood_dance');
      this.dancers.push({ ext: 1, speed: 7, state: () => (this.away(grp) ? 0 : 1), warn: () => this.warn(grp),
        apply: (e, w) => { m.position.set(B.x, top - 0.09 - (1 - e) * (H - 0.15), z); m.rotation.z = (1 - e) * 0.25 * (k % 2 ? 1 : -1); col.y1 = lerp(top - H + 0.1, top, e); col.y0 = col.y1 - 0.5; m.material.emissiveIntensity = w * 0.35; } });
      this.danceBridge.planks.push({ z, grp });
    }
    this.interact({ id: 'tanzsteg', pos: V3(B.x, deckS + 1, B.z0 + 2), radius: 3.2, enabled: () => !this.G.flags.r3Steg, label: () => 'Tanzsteg',
      action: gm => { gm.save.data.flags.r3Steg = true; gm.toast('Die Dielen tanzen im Takt.', 'Jede Diele trägt eine Zahl: ein, zwei oder drei Punkte. Auf ihrem Schlag sinkt sie. Wer im Takt geht, bleibt oben.', 8); } });
    this.updaters.push(() => {
      if (this.G.flags.r3Steg) return;
      const p = this.game.player.position;
      if (Math.abs(p.x - B.x) < 3 && p.z < B.z0 + 3 && p.z > B.z1 - 3) { this.G.flags.r3Steg = true; this.game.toast('Die Dielen tanzen im Takt.', 'Jede Diele trägt eine Zahl: ein, zwei oder drei Punkte. Auf ihrem Schlag sinkt sie. Wer im Takt geht, bleibt oben.', 8); }
    });
  }
  // Ein bis drei leuchtende Punkte als Schlag-Kennzeichen
  dotMarks(grp, s = 0.1) {
    const parts = [];
    for (let i = 0; i <= grp; i++) { const d = new THREE.SphereGeometry(s, 8, 5); d.scale(1, 0.4, 1); d.translate((i - grp / 2) * s * 3, 0, 0); parts.push(d); }
    const m = new THREE.Mesh(mergeGeometries(parts), this.mats.glowWarm); m.castShadow = false;
    return m;
  }

  // ================================================================ Spieluhrturm (Vermessungspunkt)
  buildMusicTower() {
    const T = R3.musicTower, gy = this.ground(T.x, T.z), H = 12, r = 3;
    const body = this.mesh(new THREE.CylinderGeometry(r, r + 0.3, H, 20), this.mats.woodPaint); body.position.set(T.x, gy + H / 2, T.z);
    const bands = [];
    for (const y of [1.2, 4, 7, 10]) { const t = new THREE.TorusGeometry(r + 0.05, 0.08, 6, 32); t.rotateX(Math.PI / 2); t.translate(T.x, gy + y, T.z); bands.push(t.toNonIndexed()); }
    // Kamm und Walze der Spieluhr, außen sichtbar
    for (let k = 0; k < 18; k++) { const c = new THREE.BoxGeometry(0.06, 1.2 + (k % 5) * 0.25, 0.04); c.translate(T.x - 0.9 + k * 0.1, gy + 5.4, T.z + r + 0.04); bands.push(c.toNonIndexed()); }
    this.mesh(mergeGeometries(bands), this.mats.brass);
    const drum = this.dyn(this.mesh(new THREE.CylinderGeometry(0.4, 0.4, 2.2, 16), this.mats.brass)); drum.rotation.z = Math.PI / 2; drum.position.set(T.x, gy + 4.4, T.z + r + 0.3);
    this.cyl(T.x, T.z, r + 0.3, gy - 1, gy + H, 'wood', true);
    const top = this.mesh(new THREE.CylinderGeometry(r + 0.6, r + 0.6, 0.25, 20), this.mats.wood); top.position.set(T.x, gy + H + 0.12, T.z);
    this.cyl(T.x, T.z, r + 0.6, gy + H - 0.3, gy + H + 0.25, 'wood', true);
    const rails = [];
    for (let k = 0; k < 20; k++) { const a = k / 20 * TAU; if (Math.abs(Math.sin(a) - 1) < 0.1) continue; const p = new THREE.CylinderGeometry(0.035, 0.035, 1, 4); p.translate(T.x + Math.cos(a) * (r + 0.5), gy + H + 0.75, T.z + Math.sin(a) * (r + 0.5)); rails.push(p.toNonIndexed()); }
    this.mesh(mergeGeometries(rails), this.mats.woodDark, { shadow: false });
    // Kurbel auf dem Dach: dreht sich im Takt
    const crank = this.dyn(new THREE.Group()); crank.position.set(T.x - 1.6, gy + H + 0.25, T.z - 1.2); this.add(crank);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.4), this.mats.brass); arm.position.set(0, 1, 0.6); crank.add(arm);
    const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 6), this.mats.brass); ax.position.y = 0.5; crank.add(ax);
    this.updaters.push(() => { const d = this.rh.dance; crank.rotation.y = d / 3 * TAU; drum.rotation.x = d * 0.4; });
    buildLadder(this, { x: T.x, z: T.z + r + 0.45, y0: gy, y1: gy + H + 0.25, yaw: 0, name: 'Leiter am Spieluhrturm', top: V3(T.x, gy + H + 0.25, T.z + r - 0.8) });
    this.towerTop = gy + H + 0.25;
  }

  // ================================================================ Seerosen-Moor mit Hochsitz-Insel
  buildMoor() {
    const M = R3.moor, L = R3.ponds[0].level, M3 = this.M3, top = this.islandTop;
    // Insel aus Torf und Moos
    const isl = this.mesh(new THREE.CylinderGeometry(M.island + 0.6, M.island + 1.6, 5, 28), M3.turf); isl.position.set(M.x, top - 2.5, M.z);
    const rim = this.mesh(new THREE.TorusGeometry(M.island + 0.7, 0.35, 6, 32), M3.moss, { shadow: false }); rim.rotation.x = Math.PI / 2; rim.position.set(M.x, L + 0.1, M.z);
    this.cyl(M.x, M.z, M.island / 0.9, L - 6, top, 'grass', true);
    const reeds = [], r = rng(41);
    for (let k = 0; k < 120; k++) { const a = r() * TAU, d = M.island + 0.2 + r() * 1.5; if (Math.abs(Math.sin(a)) < 0.75 && Math.cos(a) > 0) continue; const h = 0.8 + r() * 1.2; const g = new THREE.CylinderGeometry(0.012, 0.02, h, 3); g.translate(M.x + Math.cos(a) * d, L + h / 2, M.z + Math.sin(a) * d); reeds.push(g.toNonIndexed()); }
    this.mesh(mergeGeometries(reeds), new THREE.MeshStandardMaterial({ color: 0x6a7a3a, roughness: 1 }), { shadow: false });
    // Hochsitz: vier Beine, Plattform, Dach, Leiter
    const hx = M.x - 2.5, hz = M.z - 2, hy = top + 6;
    const legs = [];
    for (const [dx, dz] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) { const lg = new THREE.CylinderGeometry(0.12, 0.14, 7.2, 6); lg.translate(hx + dx, top + 3.4, hz + dz); legs.push(lg.toNonIndexed()); this.cyl(hx + dx, hz + dz, 0.16, top, hy, 'wood'); }
    this.mesh(mergeGeometries(legs), this.mats.woodDark);
    const plat = this.mesh(new THREE.BoxGeometry(3.2, 0.2, 3.2), this.mats.wood); plat.position.set(hx, hy - 0.1, hz);
    this.box(hx, hz, 1.6, 1.6, hy - 0.4, hy, 0, 'wood');
    for (const [dx, dz, w, d] of [[0, -1.55, 3.2, 0.1], [-1.55, 0, 0.1, 3.2], [1.55, 0, 0.1, 3.2]]) { const rl = this.mesh(new THREE.BoxGeometry(w, 1, d), this.mats.woodDark); rl.position.set(hx + dx, hy + 0.5, hz + dz); this.box(hx + dx, hz + dz, w / 2, d / 2, hy, hy + 1, 0, 'wood'); }
    const roof = this.mesh(new THREE.ConeGeometry(2.6, 1.4, 4), this.mats.roof); roof.position.set(hx, hy + 2.9, hz); roof.rotation.y = Math.PI / 4;
    for (const [dx, dz] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) { const pp = this.mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.3, 4), this.mats.woodDark); pp.position.set(hx + dx, hy + 1.15, hz + dz); }
    buildLadder(this, { x: hx, z: hz + 1.75, y0: top, y1: hy, yaw: 0, name: 'Leiter zum Hochsitz', top: V3(hx, hy, hz + 0.6) });
    this.hochsitz = V3(hx, hy, hz);
    // Stege am Ostufer, je einer pro Seerosen-Bahn
    const lanes = [{ z: M.z - 4, dir: 'west' }, { z: M.z + 4, dir: 'east' }];
    const x0 = M.x + 29.6;                 // Ende des Stegs über dem Wasser
    this.moorJetty = [];
    for (const ln of lanes) this.moorJetty.push(this.jetty(x0, ln.z, x0 + 14, L + 0.55, 'x'));
    // Seerosen: zwei Bahnen zu je neun Blättern mit den Zahlen 1 2 3 1 2 3 …
    // Gehbar ist eine Bahn nur in der Richtung, in der die Zahlen steigen (eine Rose pro Schlag):
    // die nördliche nach Westen, die südliche nach Osten. In der Pause bleibt mehr Zeit.
    this.pads = [];
    lanes.forEach((ln, li) => {
      for (let k = 0; k < 9; k++) {
        const x = x0 - 1.0 - 2.5 * k, z = ln.z + Math.sin(k * 1.7 + li) * 0.4;
        const grp = li === 0 ? k % 3 : (8 - k) % 3;
        this.makePad(x, z, grp, L, `${li}_${k}`);
      }
    });
    // Zierblätter ohne Tragkraft
    const deco = [];
    for (let k = 0; k < 40; k++) { const a = r() * TAU, d = M.island + 4 + r() * 20; const x = M.x + Math.cos(a) * d, z = M.z + Math.sin(a) * d; if (Math.abs(z - M.z) < 7 && x > M.x) continue; const gg = new THREE.CylinderGeometry(0.4 + r() * 0.4, 0.4, 0.04, 10); gg.translate(x, L + 0.03, z); deco.push(gg.toNonIndexed()); }
    this.mesh(mergeGeometries(deco), M3.lily, { shadow: false });
    // Glühende Irrlichter über dem Moor
    for (let k = 0; k < 10; k++) this.glow(V3(M.x + Math.cos(k * 2.3) * (14 + k), L + 1.5 + (k % 3) * 0.6, M.z + Math.sin(k * 2.3) * (14 + k)), 0.9, 0x9fe0c0, 0.6);
  }
  // Steg von xA (Wasser) nach xB (Land) entlang x (oder z), Deckhöhe y; am Landende eine Rampe zum Gelände
  jetty(a, c, b, y, axis = 'x') {
    const dir = Math.sign(b - a);
    let land = b;
    for (let s = a; dir > 0 ? s < b + 30 : s > b - 30; s += dir * 0.5) { const gx = axis === 'x' ? s : c, gz = axis === 'x' ? c : s; if (this.hf.height(gx, gz) > y - 0.05) { land = s; break; } }
    const mid = (a + land) / 2, L = Math.abs(land - a);
    const geo = new THREE.BoxGeometry(axis === 'x' ? L : 2.4, 0.2, axis === 'x' ? 2.4 : L);
    const m = this.mesh(geo, this.M3.plank); if (axis === 'x') m.position.set(mid, y - 0.1, c); else m.position.set(c, y - 0.1, mid);
    if (axis === 'x') this.box(mid, c, L / 2, 1.2, y - 3, y, 0, 'wood'); else this.box(c, mid, 1.2, L / 2, y - 3, y, 0, 'wood');
    const posts = [];
    for (let s = 0; s <= L; s += 3) for (const o of [-1.1, 1.1]) { const p = new THREE.CylinderGeometry(0.1, 0.12, 4, 6); const px = axis === 'x' ? a + dir * s : c + o, pz = axis === 'x' ? c + o : a + dir * s; p.translate(px, y - 2, pz); posts.push(p.toNonIndexed()); }
    this.mesh(mergeGeometries(posts), this.mats.woodDark);
    // Rampe vom Gelände herab, falls das Ufer höher liegt
    const gEnd = axis === 'x' ? this.hf.height(land + dir * 4, c) : this.hf.height(c, land + dir * 4);
    if (gEnd > y + 0.3) {
      const rl = 4, rc = land + dir * rl / 2;
      const rm = this.mesh(new THREE.BoxGeometry(axis === 'x' ? Math.hypot(rl, gEnd - y) : 2.4, 0.16, axis === 'x' ? 2.4 : Math.hypot(rl, gEnd - y)), this.M3.plank);
      if (axis === 'x') { rm.position.set(rc, (y + gEnd) / 2, c); rm.rotation.z = Math.atan2(gEnd - y, rl) * dir; }
      else { rm.position.set(c, (y + gEnd) / 2, rc); rm.rotation.x = -Math.atan2(gEnd - y, rl) * dir; }
      // Rampe: Höhe steigt Richtung Land
      if (axis === 'x') this.colliders.push({ type: 'ramp', x: rc, z: c, hx: 1.2, hz: rl / 2, yA: dir > 0 ? y : gEnd, yB: dir > 0 ? gEnd : y, yaw: -Math.PI / 2, mat: 'wood' });
      else this.colliders.push({ type: 'ramp', x: c, z: rc, hx: 1.2, hz: rl / 2, yA: dir > 0 ? y : gEnd, yB: dir > 0 ? gEnd : y, yaw: 0, mat: 'wood' });
    }
    return { a, land, y, c };
  }
  makePad(x, z, grp, L, id) {
    const M3 = this.M3, R = this;
    const g = this.dyn(new THREE.Group()); g.position.set(x, L, z); this.add(g);
    const leaf = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.3, 0.1, 22, 1, false, 0.25, TAU - 0.5), M3.lily); leaf.rotation.y = Math.random() * TAU; leaf.castShadow = false; leaf.receiveShadow = true; g.add(leaf);
    const flMat = M3.lilyFlower.clone();
    const pet = [];
    for (let k = 0; k < 7; k++) { const p = new THREE.SphereGeometry(0.1, 6, 4); const a = k / 7 * TAU; p.scale(0.6, 0.5, 1.6); p.rotateX(-0.5); p.rotateY(-a); p.translate(0.55 + Math.cos(a) * 0.11, 0.11, 0.2 + Math.sin(a) * 0.11); pet.push(p); }
    const flower = new THREE.Mesh(mergeGeometries(pet), flMat); g.add(flower);
    const dots = this.dotMarks(grp, 0.11); dots.position.set(-0.35, 0.08, -0.2); g.add(dots);
    const col = { type: 'cyl', x, z, r: 1.5, y0: L - 3, y1: L + 0.1, mat: 'wood_pad', top: true };
    this.colliders.push(col);
    const pad = { id, x, z, grp, g, col };
    const fz = this.addFreezable({ id: 'pad_' + id, name: 'Seerose', pos: () => V3(x, g.position.y + 0.3, z), radius: 1.6, kind: 'pad' });
    this.dancers.push({
      ext: 0, speed: 5, freeze: fz,
      state: () => (!this.band.cricket ? 0 : this.away(grp) ? 0 : 1),
      warn: () => this.band.cricket && this.warn(grp),
      apply: (e, w, frozen) => {
        const t = this.game.time;
        g.position.y = L + 0.05 - (1 - e) * 0.85 + (w ? Math.sin(t * 40) * 0.02 : 0);
        col.y1 = g.position.y + 0.06; col.off = e < 0.35;
        flMat.emissiveIntensity = frozen ? 1.6 : 0.25 + w * 1.2;
        flMat.emissive.setHex(frozen ? 0x80c0ff : 0xff80c0);
      },
    });
    this.pads.push(pad);
    return pad;
  }

  // ================================================================ Der Mammutbaum mit tanzendem Spiralweg
  buildMammut() {
    const T = R3.mammut, y0 = this.ground(T.x, T.z), M3 = this.M3, R = this;
    const trunk = this.mesh(new THREE.CylinderGeometry(4.6, 6.6, 64, 28, 6), M3.bark); trunk.position.set(T.x, y0 + 30, T.z);
    this.cyl(T.x, T.z, 5.6, y0 - 2, y0 + 64, 'wood');
    // Wurzeln
    const roots = [];
    const aStart = Math.atan2(2 - T.z, 84 - T.x);
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + 0.2; if (Math.abs(Math.atan2(Math.sin(a - aStart), Math.cos(a - aStart))) < 1.1) continue; const g = new THREE.ConeGeometry(1.4, 7, 6); g.rotateZ(Math.PI / 2 - 0.35); g.rotateY(-a); g.translate(T.x + Math.cos(a) * 6.6, y0 + 0.8, T.z + Math.sin(a) * 6.6); roots.push(g.toNonIndexed()); }
    this.mesh(mergeGeometries(roots), M3.bark);
    // Krone: dunkle Blattwolken von 30 bis 62 m
    const r = rng(19), cl = [];
    for (let k = 0; k < 26; k++) { const a = r() * TAU, d = 3 + r() * 9, y = y0 + 32 + r() * 28; const g = new THREE.IcosahedronGeometry(4 + r() * 4, 1); g.scale(1, 0.7, 1); g.translate(T.x + Math.cos(a) * d, y, T.z + Math.sin(a) * d); cl.push(g); }
    this.mesh(mergeGeometries(cl), M3.crown);
    // Spiralweg: Segmente zu je 20°. fest = Anlauf, move = tanzt (Gruppe i%3), land = Absatz, top = Wipfelstiege
    const kinds = [];
    const push = (k, n) => { for (let i = 0; i < n; i++) kinds.push(k); };
    push('fix', 3); push('move', 15); push('land', 3); push('move', 15); push('land', 3); push('move', 15); push('land', 3); push('top', 6);
    const toPath = { x: 84 - T.x, z: 2 - T.z }, a0 = Math.atan2(toPath.z, toPath.x) - 0.15;
    const step = 20 * Math.PI / 180, rise = 0.42, rIn = 5.4, rOut = 8.6, rc = (rIn + rOut) / 2;
    let y = y0 + 0.05, moveIdx = 0;
    this.spiral = { segs: [], landings: [], T, y0 };
    const freeze = this.addFreezable({ id: 'spiral', name: 'Spiralweg', pos: () => V3(T.x + Math.cos(a0) * rc, y0 + 6, T.z + Math.sin(a0) * rc), radius: 30, kind: 'spiral',
      near: (p) => Math.hypot(p.x - T.x, p.z - T.z) < 14 });
    this.spiralFreeze = freeze;
    kinds.forEach((kind, i) => {
      const a = a0 + i * step, am = a + step / 2;
      const yA = y, yB = kind === 'land' ? y : y + rise; y = yB;
      const cx = T.x + Math.cos(am) * rc, cz = T.z + Math.sin(am) * rc;
      const len = 2 * rc * Math.sin(step / 2) + 0.2;
      const yaw = -am;   // lokale z-Achse zeigt entlang der Tangente
      const grpI = kind === 'move' ? (moveIdx++) % 3 : -1;
      const mat = kind === 'land' ? M3.plank : M3.plank.clone();
      if (kind !== 'land') { mat.emissive = new THREE.Color(kind === 'top' ? 0x80c0ff : 0xffb060); mat.emissiveIntensity = 0; }
      const m = this.mesh(new THREE.BoxGeometry(rOut - rIn, 0.22, len), mat, { shadow: kind === 'land' || kind === 'fix' });
      m.rotation.order = 'YXZ'; m.rotation.y = yaw; m.rotation.x = -Math.atan2(yB - yA, len);
      m.position.set(cx, (yA + yB) / 2 - 0.11, cz);
      const col = { type: 'ramp', x: cx, z: cz, hx: (rOut - rIn) / 2, hz: len / 2, yA, yB, yaw, mat: 'wood' };
      this.colliders.push(col);
      if (kind === 'move' || kind === 'top') {
        this.dyn(m);
        if (kind === 'move') { const d = this.dotMarks(grpI, 0.13); d.position.set(0.9, 0.13, 0); m.add(d); }
        const out = V3(Math.cos(am), 0, Math.sin(am));
        this.dancers.push({
          ext: 0, speed: 6, freeze,
          state: () => {
            if (!this.band.owl) return 0;
            if (kind === 'top') return !this.rh.pause && this.rh.beat === 0 ? 1 : 0;
            return this.away(grpI) ? 0 : 1;
          },
          warn: () => this.band.owl && (kind === 'top' ? (!this.rh.pause && this.rh.beat === 2 && this.rh.phase > 0.5) : this.warn(grpI)),
          apply: (e, w, frozen) => {
            const pull = (1 - e) * 3.0;
            m.position.set(cx - out.x * pull, (yA + yB) / 2 - 0.11, cz - out.z * pull);
            col.off = e < 0.55;
            mat.emissiveIntensity = frozen ? 0.6 : w * 0.45;
            if (frozen) mat.emissive.setHex(0x80c0ff); else mat.emissive.setHex(kind === 'top' ? 0x80c0ff : 0xffb060);
          },
        });
      }
      this.spiral.segs.push({ kind, a: am, yA, yB, cx, cz });
      if (kind === 'land' && (i === 0 || kinds[i - 1] !== 'land')) this.spiral.landings.push({ a: a + step * 1.5, y: yA, x: T.x + Math.cos(a + step * 1.5) * rc, z: T.z + Math.sin(a + step * 1.5) * rc });
    });
    // Krone: Plattform rundum auf der Endhöhe, Geländer außen
    const yc = y, crown = [];
    this.spiral.crownY = yc;
    // Der Ring schließt an das Ende der Wipfelstiege an und läuft 240° herum (über der Stiege selbst bleibt er offen)
    const topA1 = a0 + 63 * step;
    for (let k = 0; k < 12; k++) {
      const am = topA1 + (k + 0.5) * step;
      const cx = T.x + Math.cos(am) * (rc + 0.6), cz = T.z + Math.sin(am) * (rc + 0.6), len = 2 * (rc + 0.6) * Math.sin(step / 2) + 0.3;
      const g = new THREE.BoxGeometry(rOut - rIn + 1.2, 0.3, len); g.rotateY(-am); g.translate(cx, yc - 0.15, cz); crown.push(g.toNonIndexed());
      this.colliders.push({ type: 'ramp', x: cx, z: cz, hx: (rOut - rIn + 1.2) / 2, hz: len / 2, yA: yc, yB: yc, yaw: -am, mat: 'wood' });
      const rx = T.x + Math.cos(am) * (rOut + 1.15), rz = T.z + Math.sin(am) * (rOut + 1.15);
      const rg = new THREE.BoxGeometry(0.1, 1, len); rg.rotateY(-am); rg.translate(rx, yc + 0.5, rz); crown.push(rg.toNonIndexed());
      this.box(rx, rz, 0.06, len / 2, yc, yc + 1.0, -am, 'wood');
    }
    this.mesh(mergeGeometries(crown), this.mats.wood);
    this.light(V3(T.x, yc + 2, T.z), 0xffd8a0, () => 6, 14);
    this.crownPos = V3(T.x + Math.cos(a0 + 0.6) * (rc + 1), yc, T.z + Math.sin(a0 + 0.6) * (rc + 1));
    // Laternen an den Absätzen
    for (const l of this.spiral.landings) { this.glow(V3(l.x, l.y + 2.2, l.z), 1.2, 0xffc070, 0.8); this.light(V3(l.x, l.y + 2, l.z), 0xffc880, () => 5, 10); }
  }

  // ================================================================ Der See: Kronleuchter-Brücke und Pavillon
  buildLake() {
    const Lk = R3.lake, P = R3.pavilion, L = R3.ponds[1].level, deck = L + 1.4, M3 = this.M3;
    this.deckY = deck;
    const shoreZ = Lk.z + Lk.r;           // Südufer
    this.lakeJetty = this.jetty(shoreZ - 3, 0, shoreZ + 14, deck, 'z');
    // Pavillon auf Stelzen
    const floor = this.mesh(new THREE.CylinderGeometry(P.r + 0.6, P.r + 0.6, 0.5, 32), M3.marble); floor.position.set(P.x, deck - 0.25, P.z);
    this.cyl(P.x, P.z, (P.r + 0.6) / 0.9, L - 6, deck, 'stone', true);
    const stilts = [];
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; const s = new THREE.CylinderGeometry(0.25, 0.3, 8, 8); s.translate(P.x + Math.cos(a) * (P.r - 0.4), deck - 4.5, P.z + Math.sin(a) * (P.r - 0.4)); stilts.push(s.toNonIndexed()); }
    this.mesh(mergeGeometries(stilts), M3.marble);
    const cols = [];
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * TAU + Math.PI / 8;
      if (Math.abs(a - Math.PI / 2) < 0.5) continue;      // Eingang zur Brücke (Süden)
      const x = P.x + Math.cos(a) * (P.r - 0.3), z = P.z + Math.sin(a) * (P.r - 0.3);
      const c = new THREE.CylinderGeometry(0.22, 0.26, 4.4, 12); c.translate(x, deck + 2.2, z); cols.push(c.toNonIndexed());
      this.cyl(x, z, 0.28, deck, deck + 4.4, 'stone');
    }
    this.mesh(mergeGeometries(cols), M3.marble);
    const dome = this.mesh(new THREE.SphereGeometry(P.r + 0.4, 32, 12, 0, TAU, 0, Math.PI / 2), M3.copper); dome.position.set(P.x, deck + 4.4, P.z); dome.scale.y = 0.55;
    const ringB = this.mesh(new THREE.TorusGeometry(P.r + 0.3, 0.18, 6, 40), M3.marble); ringB.rotation.x = Math.PI / 2; ringB.position.set(P.x, deck + 4.45, P.z);
    const lantern = this.mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.2, 8), this.mats.glowWarm); lantern.position.set(P.x, deck + 8.8, P.z);
    this.glow(V3(P.x, deck + 8.8, P.z), 5, 0xffd8a0, 0.7);
    this.light(V3(P.x, deck + 3.6, P.z), 0xffe0b0, () => 10, 16);
    // Tisch für die Kerze (Norden)
    const tz = P.z - P.r + 1.6;
    const tbl = this.mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 16), M3.marble); tbl.position.set(P.x, deck + 0.85, tz);
    const tl = this.mesh(new THREE.CylinderGeometry(0.04, 0.2, 0.85, 8), this.mats.iron); tl.position.set(P.x, deck + 0.42, tz);
    this.cyl(P.x, tz, 0.5, deck, deck + 0.88, 'stone');
    this.tablePos = V3(P.x, deck + 0.88, tz);
    // Walzer-Platten: Sechseck um die Mitte, beschriftet 1 2 3 1 2 3
    this.plates = [];
    for (let k = 0; k < 6; k++) {
      const a = -Math.PI / 2 + k / 6 * TAU, x = P.x + Math.cos(a) * 2.5, z = P.z + Math.sin(a) * 2.5;
      const mat = new THREE.MeshStandardMaterial({ color: 0xd8c8a8, emissive: 0xffd080, emissiveIntensity: 0, roughness: 0.4 });
      const m = this.mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.05, 6), mat, { shadow: false }); m.position.set(x, deck + 0.03, z);
      const d = this.dotMarks(k % 3, 0.1); d.position.set(x, deck + 0.07, z); this.add(d);
      this.plates.push({ x, z, mat });
    }
    this.waltz = { lit: -1, progress: 0, active: false, done: !!this.save.waltz, idle: 0 };
    this.buildPartner();
    this.rh.listeners = this.rh.listeners.filter(l => !l.r3);
    const onBeat = info => this.waltzBeat(info); onBeat.r3 = true; this.rh.onBeat(onBeat);
    this.updaters.push((dt, t) => {
      this.updateWaltz(dt, t);
      const g = this.game;
      if (g.state === 'play' && g.quests.at('r3_main', 'bridge') && this.inPavilion()) {
        g.quests.set('r3_main', 'waltz', true);
        g.toast('Im Pavillon leuchten Bodenplatten.', 'Sie leuchten im Takt nacheinander auf. Stell dich bis zum nächsten Schlag auf die helle Platte. Zwölf Schritte.', 8);
      }
    });
    // Kronleuchter-Brücke: fünf Leuchter kreisen paarweise gegenläufig. Erst mit der Trommel senken sie sich.
    this.lamps = [];
    const z0 = shoreZ - 6, A = 1.6;
    for (let i = 0; i < 5; i++) {
      const cz = z0 - i * 6, cx = 0;
      const ch = this.makeChandelier(2.0, 12, { floor: true });
      this.add(ch.group);
      const chain = this.dyn(this.mesh(new THREE.CylinderGeometry(0.04, 0.04, 60, 4), this.mats.iron, { shadow: false }));
      const col = { type: 'cyl', x: cx, z: cz, r: 2.15, y0: deck - 1, y1: deck, mat: 'wood_lamp', top: true, move: true, vx: 0, vz: 0, off: true };
      this.colliders.push(col);
      const lamp = { i, cx, cz, ch, chain, col, lag: 0, off: (i % 2) * Math.PI, y: deck + 16 };
      lamp.freeze = this.addFreezable({ id: 'lamp' + i, name: 'Kronleuchter', pos: () => V3(col.x, lamp.y + 0.5, col.z), radius: 2.2, kind: 'lamp' });
      this.lamps.push(lamp);
      this.light(V3(cx, deck + 1.5, cz), 0xffc880, () => (this.band.woodpecker ? 6 : 2), 12);
      ch.lightPos = this.lightSources[this.lightSources.length - 1].pos;
    }
    this.updaters.push((dt) => this.updateLamps(dt));
  }
  lampAngle(l) { return (this.rh.dance - l.lag) / 6 * TAU + l.off; }
  updateLamps(dt) {
    const down = !!this.band.woodpecker, deck = this.deckY, A = 1.6;
    for (const l of this.lamps) {
      const frozen = this.isFrozen(l.freeze);
      const spb = this.rh.spb;
      // eingefroren: Phase bleibt stehen (lag wächst); danach holt der Leuchter sanft auf
      const moving = !this.rh.pause && this.game.state !== 'panel';
      if (frozen) { if (moving) l.lag += dt / spb; }
      else if (l.lag > 0) l.lag = Math.max(0, l.lag - dt / spb * 0.5);
      const th = this.lampAngle(l);
      const x = l.cx + Math.cos(th) * A, z = l.cz + Math.sin(th) * A;
      const ty = down ? deck : deck + 16;
      const prevY = l.y;
      l.y = damp(l.y, ty, down ? 0.6 : 2, dt);
      if (Math.abs(l.y - ty) < 0.02) l.y = ty;
      const vx = dt > 0 ? (x - l.col.x) / dt : 0, vz = dt > 0 ? (z - l.col.z) / dt : 0;
      l.col.vx = Math.abs(vx) < 20 ? vx : 0; l.col.vz = Math.abs(vz) < 20 ? vz : 0;
      l.col.x = x; l.col.z = z; l.col.y1 = l.y; l.col.y0 = l.y - 1;
      l.col.off = Math.abs(l.y - deck) > 0.3;
      l.ch.group.position.set(x, l.y, z);
      l.ch.group.rotation.y = th * 0.5;
      l.chain.position.set(x, l.y + 30.5, z);
      l.ch.lightPos.set(x, l.y + 1.5, z);
      l.ch.crystals.material.emissiveIntensity = frozen ? 2.4 : 0.9 + this.rh.flash * 0.6;
      l.ch.crystals.material.emissive.setHex(frozen ? 0x80c0ff : 0xbfe0ff);
    }
  }

  // ---------------- Der Walzer im Pavillon ----------------
  buildPartner() {
    const P = R3.pavilion;
    const h = humanoid({ coat: 0x1a2a4a, legs: 0x1a2030, skin: 0xd8b898, hair: 0x2a1a10 });
    const mat = new THREE.MeshStandardMaterial({ color: 0x9ab0d8, emissive: 0x405a90, emissiveIntensity: 0.6, transparent: true, opacity: 0, roughness: 0.7, depthWrite: false });
    h.root.traverse(o => { if (o.isMesh) { o.material = mat; o.castShadow = false; } });
    h.root.position.set(P.x, this.deckY, P.z); h.root.userData.dyn = true; this.add(h.root);
    this.partner = { h, mat, show: 0 };
  }
  inPavilion(p = this.game.player.position) { const P = R3.pavilion; return Math.hypot(p.x - P.x, p.z - P.z) < P.r && p.y > this.deckY - 0.5 && p.y < this.deckY + 3; }
  onPlate(k, p = this.game.player.position) { const pl = this.plates[k]; return pl && Math.hypot(p.x - pl.x, p.z - pl.z) < 0.95 && Math.abs(p.y - this.deckY) < 0.6; }
  waltzBeat(info) {
    const W = this.waltz, g = this.game;
    if (this !== g.region || W.done || !g.quests.at('r3_main', 'waltz') || !this.inPavilion() || g.state !== 'play') { W.active = false; W.lit = -1; W.progress = 0; return; }
    if (info.pause) return;
    if (!W.active) { W.active = true; W.lit = 0; W.progress = 0; return; }
    // Stand die Figur auf der Platte, die seit dem letzten Schlag leuchtet?
    if (this.onPlate(W.lit)) { W.progress++; g.audio.play('waltzStep', { n: W.progress }); }
    else if (W.progress > 0) { W.progress = 0; g.audio.play('waltzMiss'); }
    if (W.progress >= 12) { this.finishWaltz(); return; }
    W.lit = (W.lit + 1) % 6;
    if (window.__autoWaltz) { const pl = this.plates[W.lit]; g.player.position.set(pl.x, this.deckY + 0.02, pl.z); g.player.vel.set(0, 0, 0); }
  }
  updateWaltz(dt, t) {
    const W = this.waltz, P = this.partner;
    const nextLit = W.active ? (W.lit + 1) % 6 : -1;
    for (let k = 0; k < 6; k++) {
      const pl = this.plates[k];
      const tgt = W.done ? 0.3 + 0.2 * Math.sin(t * 2 + k) : !this.game.quests.at('r3_main', 'waltz') ? 0 : k === W.lit ? 2.6 * (0.7 + 0.3 * this.rh.flash) : k === nextLit ? 0.35 : W.active ? 0.05 : 0.25 + 0.25 * Math.sin(t * 3 + k);
      pl.mat.emissiveIntensity = damp(pl.mat.emissiveIntensity, tgt, 12, dt);
    }
    // Partner: erscheint mit dem dritten richtigen Schritt, tanzt in der Mitte mit
    const want = W.done && !this.save.waltzSeen ? 1 : W.active ? clamp(W.progress / 6, 0, 1) * 0.85 : 0;
    P.show = damp(P.show, want, 2, dt);
    P.mat.opacity = P.show * 0.75; P.h.root.visible = P.show > 0.01;
    const pp = this.game.player.position, Pv = R3.pavilion;
    P.h.root.rotation.y = Math.atan2(pp.x - Pv.x, pp.z - Pv.z);
    const sw = Math.sin(this.rh.dance / 3 * TAU);
    P.h.legs[0].rotation.x = sw * 0.3; P.h.legs[1].rotation.x = -sw * 0.3; P.h.arms[0].sh.rotation.x = -1.2; P.h.arms[1].sh.rotation.x = -0.9 + sw * 0.1;
  }
  finishWaltz() {
    const g = this.game, W = this.waltz, P = R3.pavilion;
    W.done = true; W.active = false; this.save.waltz = true;
    g.audio.play('memory');
    g.player.frozen = true; g.state = 'cine'; g.hud.show(false);
    const c = V3(P.x, this.deckY + 1.2, P.z);
    let stepped = false;
    g.cameraRig.play(6, k => {
      if (k > 0.55 && !stepped) { stepped = true; g.audio.play('bump'); g.audio.play('laugh'); g.hud.subtitle('', '(Er tritt dir auf den Fuß. Und lacht. Und du lachst mit.)', 4, true); }
      const a = k * 1.6 + 0.4;
      return { pos: c.clone().add(V3(Math.cos(a) * 6, 2.2 - k, Math.sin(a) * 6)), look: c };
    }, () => {
      g.player.frozen = false; g.state = 'play'; g.hud.show(true);
      g.cameraRig.target.copy(g.player.position).y += 1.5;
      this.save.waltzSeen = true;
      g.takeMemory('r3'); g.takeShard('r3');
    });
  }

  // ================================================================ Bewohner
  buildResidents() {
    const g = this.game, B = R3.bandstand, S = this.save;
    // Der Eulen-Dirigent
    const cond = owlModel({ tails: true, color: 0x6a5a4a });
    this.conductor = new NPC(this, { id: 'dirigent', name: 'dem Eulen-Dirigenten', model: cond, x: this.podium.x, z: this.podium.z, yaw: 0, voice: 'low', radius: 3.2, talk: (gm, n) => gm.talk('dirigent', n) });
    this.conductor.pos.y = this.podium.y;
    this.conductor.extra = (dt, t) => {
      const d = this.rh.dance, ph = (d % 3) / 3, pause = this.rh.pause;
      // Taktfigur des Dreiertakts: unten, rechts, oben
      const bx = [0.0, 0.9, 0.2][Math.floor(d) % 3], by = [-0.4, -0.1, 0.5][Math.floor(d) % 3];
      cond.wings[1].rotation.z = damp(cond.wings[1].rotation.z, pause ? -0.2 : -0.6 - bx * 0.5, 10, dt);
      cond.wings[1].rotation.x = damp(cond.wings[1].rotation.x, pause ? -1.5 : -1.2 - by, 10, dt);
      cond.wings[0].rotation.z = 0.3 + Math.sin(t) * 0.05;
      cond.body.rotation.z = pause ? 0 : Math.sin(ph * TAU) * 0.05;
    };
    // Die Mauerblume: schüchtern. Solange Musik spielt, versteckt sie sich, wenn man näher als sechs Meter kommt.
    const fl = wallflowerModel();
    const sp = this.flowerSpots;
    S.flowerSpot = S.flowerSpot ?? 1;
    this.flower = new NPC(this, { id: 'mauerblume', name: 'der Mauerblume', model: fl, x: sp[S.flowerSpot].x, z: sp[S.flowerSpot].z, yaw: -Math.PI / 2, voice: 'high', radius: 2.6,
      label: () => (g.save.data.tools.fork ? 'Mit der Mauerblume sprechen' : 'Die Mauerblume zum Tanz auffordern'), talk: (gm, n) => gm.talk('mauerblume', n) });
    this.flower.fixedYaw = true;
    const F = { hide: 0, hiding: false, t: 0 };
    this.flowerState = F;
    this.flower.enabled = () => !F.hiding && F.hide < 0.3;
    this.flower.extra = (dt, t) => {
      const p = g.player.position, d = Math.hypot(p.x - this.flower.pos.x, p.z - this.flower.pos.z);
      const shy = !g.save.data.tools.fork && !this.rh.pause && d < 6 && g.state === 'play';
      if (shy && !F.hiding) { F.hiding = true; F.t = 0; g.audio.play('rustle'); if (!g.save.data.flags.r3Shy) { g.save.data.flags.r3Shy = true; g.toast('Die Mauerblume versteckt sich im Efeu.', 'Sie ist schüchtern. Vielleicht traut sie sich, wenn die Musik Atem holt.', 7); } }
      if (F.hiding) {
        F.t += dt;
        if (F.t > 0.8 && F.hide > 0.95 && d > 7) {
          // woanders an der Mauer wieder hervorkommen
          let next = (S.flowerSpot + 1 + (Math.random() < 0.5 ? 1 : 0)) % 3;
          const far = sp.map((s, i) => [i, Math.hypot(p.x - s.x, p.z - s.z)]).sort((a, b) => b[1] - a[1])[0][0];
          if (Math.hypot(p.x - sp[next].x, p.z - sp[next].z) < 8) next = far;
          S.flowerSpot = next; this.flower.pos.set(sp[next].x, sp[next].y, sp[next].z); F.hiding = false;
        } else if (F.t > 2.4 && d >= 6) F.hiding = false;
      }
      F.hide = damp(F.hide, F.hiding ? 1 : 0, 6, dt);
      fl.root.scale.setScalar(1.1 * (1 - F.hide * 0.85));
      fl.body.position.x = F.hide * 0.3;
      const sw = Math.sin(this.rh.dance / 3 * TAU);
      fl.head.rotation.z = sw * 0.15; fl.leaves.forEach(l => (l.g.rotation.z = l.s * (0.2 + 0.2 * Math.sin(t * 2 + l.s))));
      for (const pt of fl.petals) pt.scale.y = 1.8 * (1 - F.hide * 0.5);
    };
    // Die Musiker: zuerst an ihren Fundorten, nach dem Gespräch auf ihren Stühlen
    const C = this.cafePos, I = R3.moor, L2 = this.spiral.landings[1];
    this.musicians = {};
    const mk = (id, name, model, home, talkId, voice, scaleHome = 1) => {
      const at = S.band[id] ? this.seats[id] : home;
      const npc = new NPC(this, { id, name, model, x: at.x, z: at.z, yaw: at.yaw ?? 0, voice, radius: 2.6, talk: (gm, n) => gm.talk(talkId, n) });
      npc.pos.y = at.y; npc.home = home; npc.scaleHome = scaleHome;
      model.root.scale.multiplyScalar(S.band[id] ? 1 : scaleHome);
      this.musicians[id] = npc;
      return npc;
    };
    const cr = cricketModel(), ow = owlModel({ bass: true, color: 0x7a6248 }), wp = woodpeckerModel();
    mk('cricket', 'der Geigen-Grille', cr, { x: C.x, z: C.z, y: C.y, yaw: Math.PI }, 'grille', 'high', 0.35);
    mk('owl', 'der Kontrabass-Eule', ow, { x: I.x + 4, z: I.z - 3, y: this.islandTop, yaw: Math.PI / 2 }, 'eule', 'low');
    mk('woodpecker', 'dem Trommel-Specht', wp, { x: L2.x, z: L2.z, y: L2.y, yaw: Math.atan2(R3.mammut.x - L2.x, R3.mammut.z - L2.z) }, 'specht', 'mid');
    this.musicians.cricket.enabled = () => !!S.band.cricketFree || !!S.band.cricket;
    cr.root.userData.keep = true;
    this.musicians.cricket.extra = (dt, t) => { const on = S.band.cricket; cr.arms[1].rotation.z = on && !this.rh.pause ? -0.6 + Math.sin(this.rh.dance * Math.PI) * 0.5 : -0.6; cr.body.rotation.y = on ? Math.sin(this.rh.dance / 3 * TAU) * 0.1 : 0; };
    this.musicians.owl.extra = (dt, t) => { const on = S.band.owl; ow.inst.rotation.z = 0.18 + (on && !this.rh.pause ? Math.sin(this.rh.dance / 3 * TAU) * 0.05 : 0); ow.wings[1].rotation.x = on && !this.rh.pause && this.rh.beat === 0 ? -0.6 : -0.3; };
    this.musicians.woodpecker.extra = (dt, t) => {
      const on = S.band.woodpecker, ph = this.rh.phase;
      // am Baum: hackt aus dem Takt; in der Kapelle: im Takt auf 2 und 3
      wp.head.rotation.x = on ? (!this.rh.pause && this.rh.beat > 0 && ph < 0.2 ? 0.5 : 0) : (Math.sin(t * 22) > 0.6 ? 0.45 : 0);
    };
    // Die Schuhe ohne Besitzer: Walzer-Grundschritt im Quadrat auf dem Parkett
    const sh = shoesModel();
    const So = R3.shoes;
    this.shoes = new NPC(this, { id: 'schuhe', name: 'den Schuhen', model: sh, x: So.x, z: So.z, yaw: 0, voice: 'mid', radius: 2.0, label: () => 'Die Schuhe ansprechen', talk: (gm, n) => gm.talk('schuhe', n) });
    this.shoes.fixedYaw = true;
    this.shoes.extra = (dt, t) => {
      if (this.rh.pause) return;
      const d = this.rh.dance, box = [[0, 0], [0, 0.6], [0.6, 0.6], [0.6, 0], [0, 0], [-0.6, 0]];
      const k = Math.floor(d) % 6, f = this.rh.phase, a = box[k], b = box[(k + 1) % 6];
      const s = Math.min(1, f * 2.5);
      this.shoes.pos.x = So.x + lerp(a[0], b[0], s); this.shoes.pos.z = So.z + lerp(a[1], b[1], s);
      this.shoes.yaw = Math.floor(d / 6) * 0.6;
      sh.feet[k % 2].position.y = f < 0.4 ? Math.sin(f / 0.4 * Math.PI) * 0.08 : 0;
    };
    // Die Kerze, die nicht ausgehen will (auf einem heruntergefallenen Kronleuchter)
    const Ca = R3.candle, cy = this.ground(Ca.x, Ca.z);
    const fallen = this.makeChandelier(1.3, 8); fallen.group.position.set(Ca.x, cy + 0.15, Ca.z); fallen.group.rotation.z = 0.2; this.add(fallen.group);
    const cm = candleModel();
    this.candle = new NPC(this, { id: 'kerze', name: 'der Kerze', model: cm, x: Ca.x + 0.6, z: Ca.z, yaw: Math.PI / 2, voice: 'high', radius: 2.2, talk: (gm, n) => gm.talk('kerze', n) });
    this.candle.pos.y = cy + 0.1;
    this.candleHome = V3(Ca.x + 0.6, cy + 0.1, Ca.z);
    this.candleLight = this.light(V3(Ca.x + 0.6, cy + 1.4, Ca.z), 0xffb060, () => (this.save.candle === 'out' ? 0 : 4), 8);
    this.candle.enabled = () => this.save.candle !== 'carried';
    this.updaters.push((dt, t) => {
      const st = this.save.candle;
      this.candle.hidden = st === 'carried';
      if (st === 'carried') { const hp = g.player.position; this.candleLight.pos.set(hp.x, hp.y + 1.4, hp.z); return; }
      if (st === 'out') { this.candle.pos.copy(this.tablePos); cm.flame.visible = false; this.candleLight.pos.copy(this.tablePos); return; }
      this.candle.pos.copy(this.candleHome); this.candleLight.pos.set(this.candleHome.x, this.candleHome.y + 1.2, this.candleHome.z);
      cm.flame.visible = true; cm.flame.scale.set(1, 0.9 + Math.sin(t * 13) * 0.15, 1);
    });
    this.interact({ id: 'pavilion_table', pos: V3(this.tablePos.x, this.tablePos.y + 0.3, this.tablePos.z), radius: 2.0, enabled: () => this.save.candle === 'carried', label: () => 'Die Kerze auf den Tisch stellen', action: gm => gm.talk('kerze_tisch') });
    // Die alte Dame
    const D = R3.lady;
    const lady = humanoid({ coat: 0x7a6a8a, dress: true, dressColor: 0x8a7a9a, head: 'round', hat: 'felt', hunch: 0.25, scale: 0.94 });
    this.lady = new NPC(this, { id: 'dame', name: 'der alten Dame', model: lady, x: D.x, z: D.z, yaw: Math.PI, anim: 'map', voice: 'high', talk: (gm, n) => gm.talk('dame_r3', n) });
    this.lady.enabled = () => !g.quests.done('r3_lady');
    this.lady.hidden = g.quests.done('r3_lady');
    this.updaters.push(() => {
      if (!this.lady.follow || g.state !== 'play') return;
      const ps = this.pier.start;
      if (Math.hypot(this.lady.pos.x - ps.x, this.lady.pos.z - ps.z) < 9) g.ladyArrived(this);
    });
  }
  // Musiker setzt sich in die Kapelle
  joinBand(id) {
    const g = this.game, S = this.save, n = this.musicians[id];
    if (S.band[id]) return;
    S.band[id] = true;
    const fade = document.getElementById('fade');
    fade.classList.add('on');
    setTimeout(() => {
      const s = this.seats[id];
      n.pos.set(s.x, s.y + (id === 'woodpecker' ? 0.5 : id === 'cricket' ? 0.45 : 0.05), s.z); n.yaw = n.baseYaw = s.yaw; n.fixedYaw = true;
      if (n.scaleHome !== 1) n.m.root.scale.multiplyScalar(1 / n.scaleHome);
      fade.classList.remove('on');
    }, 500);
    const k = this.bandCount();
    const what = { cricket: ['Eine Geige spielt jetzt mit.', 'Draußen im Moor heben sich die Seerosen aus der Tinte.'], owl: ['Ein Kontrabass spielt jetzt mit.', 'Am Mammutbaum fahren die Planken des Spiralwegs aus.'], woodpecker: ['Die Trommel spielt jetzt mit.', 'Über dem See senken sich die Kronleuchter.'] }[id];
    g.audio.play('bandJoin');
    setTimeout(() => g.toast(`${what[0]} (${k} / 3)`, what[1], 7), 900);
    if (id === 'cricket' && g.quests.at('r3_main', 'cricket')) g.quests.set('r3_main', 'moor', true);
    if (id === 'owl' && g.quests.reached('r3_main', 'moor') && !g.quests.reached('r3_main', 'tree')) g.quests.set('r3_main', 'tree', true);
    if (id === 'woodpecker' && g.quests.at('r3_main', 'tree')) g.quests.set('r3_main', 'survey', true);
    if (k >= 3) this.checkBridge();
    g.persist();
  }
  checkBridge() {
    const g = this.game;
    if (this.bandCount() >= 3 && this.save.surveyed.mammut && g.quests.reached('r3_main', 'survey') && !g.quests.reached('r3_main', 'bridge')) {
      g.quests.set('r3_main', 'bridge', true);
      setTimeout(() => g.toast('Die Kapelle ist vollständig.', 'Über dem See senken sich die Kronleuchter und beginnen zu kreisen. Sie führen zum Pavillon.', 8), 1800);
    }
  }

  // ================================================================ Sammelsachen
  buildCollectibles() {
    const g = this.game, S = this.save;
    const at = f => {
      if (f.at === 'island') return { x: R3.moor.x + f.dx, z: R3.moor.z + f.dz, y: this.islandTop };
      if (f.at === 'hochsitz') return { x: this.hochsitz.x + 0.8, z: this.hochsitz.z - 0.6, y: this.hochsitz.y };
      if (f.at && f.at.startsWith('L')) { const l = this.spiral.landings[+f.at[1] - 1]; return { x: l.x, z: l.z, y: l.y }; }
      if (f.at === 'crown') return { x: this.crownPos.x, z: this.crownPos.z, y: this.spiral.crownY };
      if (f.at === 'tower') return { x: R3.musicTower.x + 1.2, z: R3.musicTower.z - 1, y: this.towerTop };
      if (f.at === 'pavilion') return { x: R3.pavilion.x + 4, z: R3.pavilion.z + 2, y: this.deckY };
      if (f.at === 'bandstand') return { x: R3.bandstand.x + 3, z: R3.bandstand.z - 2, y: this.clearY + 0.42 };
      return { x: f.x, z: f.z, y: undefined };
    };
    for (const f of R3_FINDS) {
      const p = at(f);
      buildItem(this, { id: f.id, x: p.x, z: p.z, y: p.y, shape: f.shape, label: f.name + ' aufheben', taken: () => !!S.finds[f.id], onTake: gm => gm.takeFind(this, f) });
      this.finds.push({ id: f.id, x: p.x, z: p.z });
    }
    // Spuren für die Schuhe
    for (const c of R3_CLUES) {
      const p = at(c);
      buildItem(this, { id: c.id, x: p.x, z: p.z, y: p.y, shape: c.shape, glow: 0xc8d8ff, label: c.name + ' aufheben', kind: 'quest',
        taken: () => !!S.clues[c.id], hidden: () => !g.quests.active('r3_shoes'),
        onTake: gm => { S.clues[c.id] = true; gm.audio.play('pickup'); const n = Object.keys(S.clues).length; gm.toast(c.name, `${c.text} (${n} / 3)`, 6); if (n >= 3) gm.quests.set('r3_shoes', 'back', true); gm.persist(); } });
    }
    // Schlafsand
    const sand = [[10, 150], [-30, 110], [40, 96], [-20, 30], [24, 46], [-60, 40], [-112, 14, 'island'], [60, 0], [104, -14, 'L1'], [-40, -20], [20, -40], [130, 40], [-140, -40], [70, -80]];
    sand.forEach(([x, z, a], i) => {
      if (a === 'island') { buildSand(this, { id: 's' + i, x: R3.moor.x - 3, z: R3.moor.z + 5, amount: 3 }); return; }
      if (a === 'L1') { const l = this.spiral.landings[0]; const id = 's' + i; this.sandOnLanding(id, l); return; }
      buildSand(this, { id: 's' + i, x, z, amount: 3 });
    });
    // Sternstein auf dem Hügel im Westen
    const ss = R3.starStone, sy = this.ground(ss.x, ss.z);
    const stone = this.mesh(new THREE.DodecahedronGeometry(0.9, 0), this.mats.stone); stone.scale.set(1, 0.6, 0.8); stone.position.set(ss.x, sy + 0.4, ss.z);
    this.cyl(ss.x, ss.z, 0.9, sy - 1, sy + 0.9, 'stone', true);
    this.interact({ id: 'starstone', pos: V3(ss.x, sy + 1, ss.z), radius: 2.4, label: () => 'Sternstein', action: gm => gm.starStone(this) });
    // Nachtrand-Spur: liegt auf dem Notenpult, sobald die Kapelle vollständig ist
    const st = this.podium;
    buildItem(this, { id: 'trace_r3', x: st.x + 0.6, z: st.z + 0.9, y: st.y + 0.95, shape: 'paper', glow: 0xffd8a0, label: 'Tanzkarte aufheben', kind: 'trace',
      taken: () => !!g.save.data.traces.r3, hidden: () => this.bandCount() < 3, onTake: gm => gm.takeTrace('r3') });
  }
  // Schlafsand auf einem Absatz des Spiralwegs (Höhe nicht aus dem Gelände)
  sandOnLanding(id, l) {
    const m = this.dyn(this.mesh(new THREE.ConeGeometry(0.22, 0.14, 10), new THREE.MeshStandardMaterial({ color: 0xd8c8ff, emissive: 0x8070ff, emissiveIntensity: 0.6 }), { shadow: false }));
    m.position.set(l.x, l.y + 0.07, l.z);
    const taken = () => !!this.save.sand?.[id];
    this.interact({ id: 'sand_' + id, pos: V3(l.x, l.y + 0.3, l.z), radius: 1.4, enabled: () => !taken(), label: () => 'Schlafsand einsammeln', action: g => g.takeSand(this, id, 3) });
    this.updaters.push(() => { m.visible = !taken(); });
  }

  // ================================================================ Geheimnisse für spätere Werkzeuge
  buildSecrets() {
    const Lk = R3.lake;
    // kleines Inselchen im See mit einer Bank (Stempel: Brücke)
    const ix = Lk.x - 22, iz = Lk.z - 8, L = R3.ponds[1].level;
    const top = L + 1.2;
    const isl = this.mesh(new THREE.CylinderGeometry(3, 3.6, 6, 16), this.M3.turf); isl.position.set(ix, top - 3, iz);
    this.cyl(ix, iz, 3.6, L - 6, top, 'stone', true);
    const bench = this.mesh(new THREE.BoxGeometry(1.6, 0.1, 0.5), this.mats.wood); bench.position.set(ix, top + 0.45, iz - 1);
    buildSheet(this, { x: ix + 0.8, z: iz + 0.8, y: top });
    const sx = Lk.x - Lk.r - 9, sz = iz + 2;
    buildPrintSpot(this, { id: 'seeinsel', x: sx, z: sz, label: 'See', yaw: -Math.PI / 2,
      hint: 'Draußen im See steht eine Bank auf einem Inselchen. Jemand hat dort gesessen und gewartet. Eine Brücke müsste man drucken.',
      allow: { bridge: { to: [ix - 3.0, top, iz + 0.5], width: 2.0 }, lantern: { radius: 8 } } });
    // Hohle Eiche (Laterne)
    const hx = -100, hz = -60, hy = this.ground(hx, hz);
    const tr = this.mesh(new THREE.CylinderGeometry(2.2, 2.8, 9, 14, 1, true), this.M3.bark); tr.position.set(hx, hy + 4.5, hz);
    const hole = this.mesh(new THREE.CircleGeometry(1.0, 12), new THREE.MeshBasicMaterial({ color: 0x010102 })); hole.position.set(hx, hy + 1.2, hz + 2.6);
    this.cyl(hx, hz, 2.6, hy - 1, hy + 9, 'wood');
    buildSecret(this, { id: 'hohleiche', x: hx, z: hz + 4.5, tool: 'lantern', name: 'Hohle Eiche', text: 'In der Eiche ist es dunkler als die Nacht draußen. Von innen hört man ein Klavier, ganz leise.' });
    // Wipfelflug vom Mammutbaum (Kartensegel)
    const c = this.crownPos;
    buildGlideTarget(this, { id: 'wipfelflug', x: c.x + 46, z: c.z + 4, top: this.spiral.crownY - 13, r: 3.2, kind: 'needle', name: 'Felsnadel mit Notenständer', text: 'Auf dem Notenständer liegt ein Walzer in d-Moll. Darunter mit Bleistift: „Für I., zum Üben. Ich trete dir trotzdem auf die Füße.“' });
    buildSecret(this, { id: 'wipfelflug', x: c.x + 1.5, z: c.z + 1.5, y: this.spiral.crownY, tool: 'sail', name: 'Ausblick nach Osten', text: 'Weit im Osten steht eine Felsnadel mit einem Notenständer darauf. Zu weit zum Springen. Mit einem Segel vielleicht.' });
    // Eisenringe über dem Moorgraben (Ariadnefaden)
    const ax = -150, az = 40, ay = this.ground(ax, az);
    for (const s of [-1, 1]) { const ring = this.mesh(new THREE.TorusGeometry(0.4, 0.06, 6, 14), this.mats.iron); ring.position.set(ax + s * 6, ay + 3, az); const post = this.mesh(new THREE.CylinderGeometry(0.15, 0.2, 3, 6), this.mats.woodDark); post.position.set(ax + s * 6, ay + 1.5, az); }
    buildSecret(this, { id: 'moorringe', x: ax, z: az + 2, tool: 'thread', name: 'Zwei Eisenringe', text: 'Zwei Ringe, zwischen denen einmal eine Leine gespannt war. Man könnte sich hinüberziehen, wenn man einen Faden hätte.' });
  }

  // ================================================================ Glühwürmchen
  buildFireflies() {
    const N = 420, pos = new Float32Array(N * 3), ph = new Float32Array(N), r = rng(91);
    for (let i = 0; i < N; i++) { pos[i * 3] = r.range(-40, 40); pos[i * 3 + 1] = r.range(0.4, 7); pos[i * 3 + 2] = r.range(-40, 40); ph[i] = r() * TAU; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uCam: { value: V3() }, uNight: { value: 1 }, uBeat: { value: 0 }, uScale: { value: 300 } },
      vertexShader: `attribute float aPh; uniform float uTime, uBeat, uScale; uniform vec3 uCam; varying float vA;
        void main() {
          vec3 p = position;
          p.x += sin(uTime * 0.3 + aPh) * 2.0; p.z += cos(uTime * 0.27 + aPh * 1.3) * 2.0; p.y += sin(uTime * 0.5 + aPh * 2.0) * 0.6;
          p.xz = mod(p.xz - uCam.xz + 40.0, 80.0) - 40.0 + uCam.xz;
          p.y += uCam.y - 1.5;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vA = (0.4 + 0.6 * max(0.0, sin(uTime * 2.3 + aPh * 5.0))) * (0.75 + 0.5 * uBeat);
          gl_PointSize = uScale * 0.09 / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform float uNight; varying float vA;
        void main() { float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vec3(1.0, 0.92, 0.5) * a * vA * uNight * 1.6, a * vA); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.userData.dyn = true; this.add(pts);
    this.disposables.push(pts);
    this.updaters.push((dt, t, cam) => {
      mat.uniforms.uTime.value = t; mat.uniforms.uCam.value.copy(cam.position);
      mat.uniforms.uNight.value = 0.3 + skyUniforms.uNight.value * 0.7; mat.uniforms.uBeat.value = this.rh.flash;
      mat.uniforms.uScale.value = innerHeight * this.game.pipeline.pixelRatio;
    });
  }

  // ================================================================ Karte, Ereignisse
  mapOverlay(ctx, toC, scale) {
    const circ = (x, z, r, fill, stroke) => { const [cx, cy] = toC(x, z); ctx.beginPath(); ctx.arc(cx, cy, r * scale, 0, TAU); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); } };
    circ(R3.clearing.x, R3.clearing.z, R3.clearing.r, 'rgba(170,120,70,0.35)', 'rgba(120,80,40,0.6)');
    circ(R3.moor.x, R3.moor.z, R3.moor.island, 'rgba(110,130,80,0.6)');
    circ(R3.mammut.x, R3.mammut.z, 8.6, null, 'rgba(80,50,30,0.8)');
    circ(R3.mammut.x, R3.mammut.z, 5.4, 'rgba(80,50,30,0.7)');
    circ(R3.pavilion.x, R3.pavilion.z, R3.pavilion.r, 'rgba(220,210,190,0.75)', 'rgba(90,120,110,0.8)');
    const W = R3.wall, [x0, y0] = toC(W.x, W.z0), [x1, y1] = toC(W.x, W.z1);
    ctx.strokeStyle = 'rgba(120,50,40,0.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  onSurveyed(id) {
    const g = this.game;
    if (id === 'mammut') {
      if (g.quests.reached('r3_main', 'tree') && !g.quests.reached('r3_main', 'survey')) g.quests.set('r3_main', 'survey', true);
      this.checkBridge();
    }
  }
  onEnter() {
    const g = this.game;
    g.audio.setTheme('r3');
    if (g.hour > 5 && g.hour < 21) { g.hour = 22.4; g.atmos.envHour = -99; }   // Mondnacht
  }
}
