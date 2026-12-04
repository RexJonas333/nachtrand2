// Region 7 – Das Wartezimmer. Eine riesige Wartehalle auf einem Strand, zugleich Bahnhof: Gleise laufen ins Meer,
// die Uhren haben keine Zeiger, die Anzeigetafel zeigt Namen statt Züge. Dazu das Flurlabyrinth, der Speisesaal mit
// Menschen aus Scherenschnitt und der Heimgarten mit Wäscheleinen.
// Traumregel: Wer seinen Namen vergisst, wird durchsichtig. Im Nebel (Dampf) verblasst auch die Kartografin. Durchsichtig geht
// man durch Glas, kann aber nichts greifen. Namenskarten machen wieder fest.
// Werkzeug: der Ariadnefaden (Ankerpunkte, im Labyrinth lesbare Flure, Heimweg-Faden).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Region, V3 } from './region.js';
import { R7 } from './layouts.js';
import { buildPier, buildBeacon, buildSurvey, buildLadder, buildItem, buildSand, buildSecret, buildAnchor } from './kit.js';
import { NPC, humanoid, girlModel } from '../actors/npc.js';
import { R7_FINDS } from '../data/texts.js';
import { rng, clamp, damp, lerp } from '../core/math.js';

const TAU = Math.PI * 2;
export const BOARD_NAMES = ['Henrik Hartwig', 'Ilse Hartwig', 'Anke Hartwig', 'Walter Brandt'];
export const BOARD_TIMES = ['2:17', '2:31', '16:00', '19:62'];
const BOARD_START = [2, 3, 0, 1];
const GLYPHS = ['I', 'L', 'S', 'E'];
const FOG_FILL = 1.8;          // Sekunden im Nebel, bis man ganz durchsichtig ist
const MOD = { zen: [1.12, 1.06, 0.96], hor: [1.25, 1.12, 0.96], sun: [1.12, 1.02, 0.9], sunI: 1.05, hemiI: 1.3, fog: [0.94, 0.89, 0.8], fogK: 0.75, fogD: 1.5, cloud: 0.3, exposure: 0.3 };

export class Wartezimmer extends Region {
  constructor(game) {
    super(game, R7);
    this.music = 'r7';
    this.alwaysStars = true;
    this.hourBefore = game.hour;
    this.live = false;
    this.fogZones = [];
    this.crumbs = [];
    this.npcView = 60;          // viele Figuren in der Halle: vom Steg aus nicht zeichnen
  }

  mats7() {
    const M = (color, rough = 0.85, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
    return {
      iron: M(0x6a6058, 0.55, { metalness: 0.6 }), cream: M(0xeee2c8, 0.9), plaster: M(0xe8dcc4, 0.95), brick: this.mats.brick,
      bench: M(0x8a6a48, 0.8), rail: M(0x8a8078, 0.4, { metalness: 0.8 }), sleeper: M(0x5a4636, 0.95),
      loco: M(0x2a2e34, 0.45, { metalness: 0.5 }), locoRed: M(0x8a2a22, 0.5), brass: this.mats.brass,
      board: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.6 }),
      paper: new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.9, side: THREE.DoubleSide }),
      light: new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xfff0d0, emissiveIntensity: 1.6 }),
      card: new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.7, emissive: 0x806a40, emissiveIntensity: 0.4 }),
      wool: new THREE.MeshStandardMaterial({ color: 0xc8302a, roughness: 0.9, emissive: 0x6a1008, emissiveIntensity: 0.5 }),
      sheet: this.mats.cloth,
      glow: new THREE.MeshBasicMaterial({ color: 0xfffaf0, transparent: true, opacity: 0.85, fog: false }),
      grey: this.mats.grey,
    };
  }

  // ================================================================ Aufbau
  populate() {
    this.M = this.mats7();
    this.gy = this.ground(0, -10);
    buildPier(this, R7.pier);
    this.buildHall();
    this.buildLoco();
    this.buildLuggage();
    this.buildBoard();
    this.buildMaze();
    this.buildSaal();
    this.buildGarden();
    this.buildResidents();
    this.buildCollectibles();
    this.buildFog();
    for (const b of [{ id: 'halle', name: 'Hallenfeuer', x: -2, z: 20 }, { id: 'flur', name: 'Flurfeuer', x: -44, z: -24 }, { id: 'saal', name: 'Saalfeuer', x: 46, z: -40 }, { id: 'garten', name: 'Gartenfeuer', x: 36, z: 70 }]) buildBeacon(this, b);
    this.buildSurveys();
    this.updaters.push((dt, t, cam, pl) => this.tick(dt, t, cam, pl));
  }
  bx(x, z, w, d, y0, y1, mat, { yaw = 0, coll = 'wood', solid = true, shadow = true, glass = false } = {}) {
    const m = this.mesh(new THREE.BoxGeometry(w, y1 - y0, d), mat, { shadow });
    m.position.set(x, (y0 + y1) / 2, z); m.rotation.y = yaw;
    let c = null;
    if (solid) { c = this.box(x, z, w / 2, d / 2, y0, y1, yaw, coll); if (glass) c.glass = true; }
    m.userData.col = c;
    return m;
  }
  // Wand entlang x (bei z) oder entlang z (bei x) mit Lücken: gaps = [[a, b], ...]
  wallX(z, x0, x1, y0, y1, mat, gaps = [], t = 0.3, opt = {}) {
    let a = x0; const G = [...gaps].sort((p, q) => p[0] - q[0]);
    for (const [g0, g1] of [...G, [x1, x1]]) { if (g0 - a > 0.05) this.bx((a + g0) / 2, z, g0 - a, t, y0, y1, mat, opt); a = Math.max(a, g1); }
  }
  wallZ(x, z0, z1, y0, y1, mat, gaps = [], t = 0.3, opt = {}) {
    let a = z0; const G = [...gaps].sort((p, q) => p[0] - q[0]);
    for (const [g0, g1] of [...G, [z1, z1]]) { if (g0 - a > 0.05) this.bx(x, (a + g0) / 2, t, g0 - a, y0, y1, mat, opt); a = Math.max(a, g1); }
  }
  // Tür, die nur von innen per Hebel aufgeht (bleibt danach offen)
  leverDoor(id, { x, z, w = 1.6, h = 2.3, alongX = true, lever, label = 'Hebel ziehen' }) {
    const g = this.gy, S = this.save;
    const d = this.dyn(this.mesh(new THREE.BoxGeometry(alongX ? w : 0.12, h, alongX ? 0.12 : w), this.mats.woodPaint));
    d.position.set(x, g + h / 2, z);
    const c = this.box(x, z, alongX ? w / 2 : 0.08, alongX ? 0.08 : w / 2, g, g + h, 0, 'wood');
    const lv = this.dyn(this.mesh(new THREE.BoxGeometry(0.06, 0.5, 0.06), this.mats.iron)); lv.position.set(lever.x, g + 1.2, lever.z);
    const base = this.mesh(new THREE.BoxGeometry(0.2, 0.2, 0.08), this.mats.iron); base.position.set(lever.x, g + 1.0, lever.z);
    const open = () => !!S.doors[id];
    this.updaters.push(() => { const o = open(); c.off = o; d.visible = !o; lv.rotation.z = o ? 0.9 : -0.3; });
    this.interact({ id: 'lever_' + id, pos: V3(lever.x, g + 1, lever.z), radius: 1.4, enabled: () => !open(), label: () => label, action: gm => { S.doors[id] = true; gm.audio.play('drawer'); gm.toast('Die Tür springt auf.', 'Von innen ging sie ganz leicht.', 3); gm.persist(); } });
    return { open };
  }
  cardStand(id, x, z, y) {
    const gy = y ?? this.ground(x, z), M = this.M;
    const post = this.mesh(new THREE.BoxGeometry(0.5, 1.2, 0.35), this.mats.woodDark); post.position.set(x, gy + 0.6, z);
    this.box(x, z, 0.25, 0.18, gy, gy + 1.2, 0, 'wood');
    for (let k = 0; k < 4; k++) { const c = this.mesh(new THREE.BoxGeometry(0.34, 0.01, 0.22), M.card, { shadow: false }); c.position.set(x + (k % 2) * 0.03 - 0.015, gy + 1.21 + k * 0.012, z); c.rotation.y = k * 0.2; }
    this.glow(V3(x, gy + 1.5, z), 0.9, 0xfff0c0, 0.5);
    this.interact({ id: 'card_' + id, ghostOk: true, pos: V3(x, gy + 1, z), radius: 1.8, label: () => this.game.player.ghost ? 'Namenskarte nehmen' : 'Namenskarten', action: g => {
      if (!g.player.ghost && g.player.fade < 0.05) { g.toast('Namenskarten.', 'Auf jeder steht dein Name. Du bist gerade ganz da, du brauchst keine.', 3); return; }
      g.setGhost(false);
      if (!g.save.data.flags.card) { g.save.data.flags.card = true; g.toast('Eine Namenskarte.', 'Du liest deinen Namen und bist wieder fest. Im Nebel verblasst du wieder.', 5); }
    } });
  }
  addFog(x, z, r, h = 3) { this.fogZones.push({ x, z, r, h }); }

  // ================================================================ Wartehalle
  buildHall() {
    const H = R7.hall, g = this.gy, M = this.M;
    // Säulen und Bögen (elliptisch, Scheitel 17 m)
    const cols = [], arch = [];
    for (let x = H.x0; x <= H.x1; x += 10) {
      for (const z of [H.z0, H.z1]) { const c = new THREE.CylinderGeometry(0.45, 0.55, 9, 10); c.translate(x, g + 4.5, z); cols.push(c); this.cyl(x, z, 0.55, g - 1, g + 9, 'stone'); }
      const pts = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * i / 24; pts.push(V3(x, g + 9 + Math.sin(a) * 8, -10 + Math.cos(a) * 20)); }
      arch.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.28, 6, false));
    }
    this.mesh(mergeGeometries(cols), M.cream);
    this.mesh(mergeGeometries(arch), M.iron);
    // Längsträger
    const beams = [];
    for (const z of [H.z0, H.z1]) { const b = new THREE.BoxGeometry(H.x1 - H.x0 + 1, 0.6, 0.6); b.translate(0, g + 9, z); beams.push(b); }
    this.mesh(mergeGeometries(beams), M.iron);
    // Glasdach (halbe Ellipse, eine Fläche)
    const roof = new THREE.CylinderGeometry(20, 20, H.x1 - H.x0, 32, 1, true, 0, Math.PI);
    roof.rotateZ(Math.PI / 2);
    roof.scale(1, 8 / 20, 1);
    const rm = this.mesh(roof, this.mats.glass, { shadow: false }); rm.position.set(0, g + 9, -10); rm.renderOrder = 3;
    // Firststeg oben auf dem Dach (Vermessung, Blick auf alle Inseln)
    this.ridgeY = g + 17.25;
    this.bx(0, -10, H.x1 - H.x0 - 4, 2.0, g + 16.95, this.ridgeY, M.iron, { coll: 'stone' });
    const rr = []; for (const s of [-1, 1]) { const r = new THREE.BoxGeometry(H.x1 - H.x0 - 4, 0.05, 0.05); r.translate(0, this.ridgeY + 1.0, -10 + s * 1.0); rr.push(r); }
    for (let x = H.x0 + 2; x <= H.x1 - 2; x += 3) for (const s of [-1, 1]) { const p = new THREE.BoxGeometry(0.05, 1.0, 0.05); p.translate(x, this.ridgeY + 0.5, -10 + s * 1.0); rr.push(p); }
    this.mesh(mergeGeometries(rr), M.iron);
    // Galerie an der Südseite mit Treppe am Ostende
    const G = R7.gallery; this.galleryY = g + G.h;
    this.bx((G.x0 + G.x1) / 2, (G.z0 + G.z1) / 2, G.x1 - G.x0, G.z1 - G.z0, g + G.h - 0.35, g + G.h, this.mats.wood, { coll: 'wood' });
    const gr = []; { const r = new THREE.BoxGeometry(G.x1 - G.x0, 0.06, 0.06); r.translate((G.x0 + G.x1) / 2, g + G.h + 1.0, G.z0); gr.push(r); }
    for (let x = G.x0; x <= G.x1; x += 2) { const p = new THREE.BoxGeometry(0.05, 1.0, 0.05); p.translate(x, g + G.h + 0.5, G.z0); gr.push(p); }
    for (let x = G.x0 + 4; x < G.x1; x += 10) { const p = new THREE.CylinderGeometry(0.18, 0.18, G.h, 8); p.translate(x, g + G.h / 2, G.z0 + 0.3); gr.push(p); }
    this.mesh(mergeGeometries(gr), M.iron);
    const St = R7.stairs, L = Math.abs(St.x0 - St.x1);
    this.colliders.push({ type: 'ramp', x: (St.x0 + St.x1) / 2, z: St.z, hx: 1.2, hz: L / 2, yA: g + 0.02, yB: g + G.h, yaw: Math.atan2(St.x1 - St.x0, 0), mat: 'wood' });
    const sg = []; const n = 22;
    for (let i = 0; i < n; i++) { const b = new THREE.BoxGeometry(L / n + 0.02, 0.18, 2.4); b.translate(St.x0 - (i + 0.5) * L / n, g + (i + 0.5) / n * G.h - 0.06, St.z); sg.push(b); }
    this.mesh(mergeGeometries(sg), this.mats.wood);
    // Gleise: drei Gleise von der Halle bis ins Meer
    const rails = [], sleepers = [];
    for (const tx of R7.tracks) {
      for (let z = 8; z > -170; z -= 1.2) {
        const y = Math.max(this.ground(tx, z), -0.4) + 0.06;
        const sl = new THREE.BoxGeometry(2.4, 0.12, 0.26); sl.translate(tx, y, z); sleepers.push(sl);
      }
      for (const s of [-0.72, 0.72]) {
        const pts = []; for (let z = 8; z > -170; z -= 4) pts.push(V3(tx + s, Math.max(this.ground(tx + s, z), -0.4) + 0.18, z));
        rails.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.05, 4, false));
      }
      // Bahnsteigkante neben jedem Gleis
      const ed = new THREE.BoxGeometry(0.4, 0.22, 36); ed.translate(tx - 2.2, g + 0.11, -10); sleepers.push(ed);
    }
    this.mesh(mergeGeometries(sleepers), M.sleeper);
    this.mesh(mergeGeometries(rails), M.rail);
    // Bänke
    const benches = [];
    const bench = (x, z, yaw = 0) => {
      const s = new THREE.BoxGeometry(3.2, 0.1, 0.55); s.translate(0, 0.48, 0); const b = new THREE.BoxGeometry(3.2, 0.6, 0.08); b.translate(0, 0.85, -0.26);
      const l1 = new THREE.BoxGeometry(0.08, 0.48, 0.5); l1.translate(-1.4, 0.24, 0); const l2 = l1.clone(); l2.translate(2.8, 0, 0);
      for (const p of [s, b, l1, l2]) { p.rotateY(yaw); p.translate(x, g, z); benches.push(p); }
      this.box(x, z, 1.6, 0.3, g, g + 0.53, yaw, 'wood');
    };
    for (const [x, z, yaw] of [[-8, -2.6, 0], [-14, -2.6, 0], [-20, 2.4, 0], [6, -2.6, 0], [12, 2.4, Math.PI], [-26, -16, Math.PI / 2], [-6, -18, Math.PI], [6, -18, Math.PI]]) bench(x, z, yaw);
    this.mesh(mergeGeometries(benches), M.bench);
    this.ladyBench = { x: -8, z: -2.6, y: g + 0.53 };
    // Uhren ohne Zeiger an den Säulen
    const faces = [], rims = [];
    for (let x = H.x0 + 10; x < H.x1; x += 20) for (const z of [H.z0 + 0.7, H.z1 - 0.7]) {
      const f = new THREE.CylinderGeometry(1.0, 1.0, 0.08, 24); f.rotateX(Math.PI / 2); f.translate(x, g + 7, z); faces.push(f);
      const r = new THREE.TorusGeometry(1.0, 0.07, 6, 24); r.translate(x, g + 7, z); rims.push(r);
    }
    this.mesh(mergeGeometries(faces), M.cream); this.mesh(mergeGeometries(rims), M.brass);
    // Hängelampen (leuchten, auch tagsüber)
    const lamps = [];
    for (let x = H.x0 + 5; x < H.x1; x += 10) { const l = new THREE.SphereGeometry(0.4, 12, 8); l.translate(x, g + 12, -10); lamps.push(l); this.glow(V3(x, g + 12, -10), 3, 0xfff4d8, 0.35); }
    this.mesh(mergeGeometries(lamps), M.light, { shadow: false });
    // Graue Gepäckaufgabe (Loslassen öffnet sie)
    const B = { x: -28, z: -26 };
    this.bx(B.x, B.z - 1.5, 3.4, 0.25, g, g + 2.8, M.plaster, { coll: 'stone' });
    this.bx(B.x - 1.6, B.z, 0.25, 3.2, g, g + 2.8, M.plaster, { coll: 'stone' });
    this.bx(B.x, B.z + 1.5, 3.4, 0.25, g, g + 2.8, M.plaster, { coll: 'stone' });
    this.bx(B.x, B.z, 3.6, 3.4, g + 2.8, g + 3.0, M.plaster, { coll: 'stone' });
    const gd = this.dyn(this.mesh(new THREE.BoxGeometry(0.15, 2.6, 2.8), this.mats.grey)); gd.position.set(B.x + 1.65, g + 1.3, B.z);
    const gc = this.box(B.x + 1.65, B.z, 0.1, 1.4, g, g + 2.6, 0, 'stone');
    this.updaters.push(() => { const o = this.G.decisions.r7 === 'release'; gd.visible = !o; gc.off = o; });
    this.greyBooth = B;
    this.marker({ id: 'halle', x: 0, z: -10, color: '#d8c8a8', name: 'Wartehalle' });
  }

  // ================================================================ Lokomotive mit Dampf (Nebelzone)
  buildLoco() {
    const L = R7.loco, g = this.gy, M = this.M;
    const grp = new THREE.Group(); grp.position.set(L.x, g + 0.2, L.z);
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 8, 18), M.loco); boiler.rotation.x = Math.PI / 2; boiler.position.set(0, 2.2, 2); grp.add(boiler);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.2, 3), M.loco); cab.position.set(0, 2.6, -3.6); grp.add(cab);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 3.4), M.locoRed); roof.position.set(0, 4.3, -3.6); grp.add(roof);
    const chim = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.3, 1.6, 12), M.loco); chim.position.set(0, 4.0, 5.2); grp.add(chim);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8, 0, TAU, 0, Math.PI / 2), M.brass); dome.position.set(0, 3.3, 2.4); grp.add(dome);
    const buf = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 0.3), M.locoRed); buf.position.set(0, 1.0, 6.1); grp.add(buf);
    for (const s of [-1, 1]) for (const z of [-3.6, -1, 1.6, 4.2]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(z > 0 && z < 3 ? 0.95 : 0.6, z > 0 && z < 3 ? 0.95 : 0.6, 0.2, 16), M.locoRed); w.rotation.z = Math.PI / 2; w.position.set(s * 1.25, z > 0 && z < 3 ? 0.95 : 0.6, z); grp.add(w); }
    grp.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    this.add(grp);
    this.box(L.x, L.z + 1, 1.5, 5.4, g, g + 4.4, 0, 'stone');
    this.chimney = V3(L.x, g + 5, L.z + 5.2);
    const St = R7.steam; this.addFog(St.x, St.z, St.r);
    this.steamSrc = [this.chimney, V3(St.x, g + 0.5, St.z)];
  }

  // ================================================================ Gepäckaufbewahrung (Glas, Tutorial)
  buildLuggage() {
    const Lg = R7.luggage, g = this.gy, M = this.M;
    this.wallZ(Lg.x0, Lg.z0, Lg.z1, g, g + 3, this.mats.glass, [], 0.15, { glass: true, coll: 'glass', shadow: false });
    this.wallX(Lg.z0, Lg.x0, Lg.x1, g, g + 3, this.mats.glass, [], 0.15, { glass: true, coll: 'glass', shadow: false });
    this.wallZ(Lg.x1, Lg.z0, Lg.z1, g, g + 3, M.plaster, [], 0.3, { coll: 'stone' });
    this.wallX(Lg.z1, Lg.x0, Lg.x1, g, g + 3, M.plaster, [[30.2, 31.8]], 0.3, { coll: 'stone' });
    // Rahmen der Glaswände
    const fr = [];
    for (let z = Lg.z0; z <= Lg.z1; z += 2.5) { const p = new THREE.BoxGeometry(0.1, 3, 0.1); p.translate(Lg.x0, g + 1.5, z); fr.push(p); }
    for (let x = Lg.x0; x <= Lg.x1; x += 2.5) { const p = new THREE.BoxGeometry(0.1, 3, 0.1); p.translate(x, g + 1.5, Lg.z0); fr.push(p); }
    { const t = new THREE.BoxGeometry(0.12, 0.12, Lg.z1 - Lg.z0); t.translate(Lg.x0, g + 3, (Lg.z0 + Lg.z1) / 2); fr.push(t); const t2 = new THREE.BoxGeometry(Lg.x1 - Lg.x0, 0.12, 0.12); t2.translate((Lg.x0 + Lg.x1) / 2, g + 3, Lg.z0); fr.push(t2); }
    this.mesh(mergeGeometries(fr), M.iron);
    // Regale mit Koffern
    const shelves = [], cases = [];
    for (const z of [-4.8, 2.6]) { const s = new THREE.BoxGeometry(6, 0.08, 0.8); s.translate(31, g + 1.2, z); shelves.push(s); const s2 = s.clone(); s2.translate(0, 0.9, 0); shelves.push(s2); }
    const r = rng(77);
    for (let k = 0; k < 14; k++) { const w = r.range(0.6, 1.1), h = r.range(0.35, 0.6); const c = new THREE.BoxGeometry(w, h, 0.5); c.translate(28.4 + (k % 7) * 0.85, g + 1.24 + h / 2 + (k > 6 ? 0.9 : 0), k % 2 ? -4.8 : 2.6); cases.push(c); }
    this.mesh(mergeGeometries(shelves), this.mats.woodDark); this.mesh(mergeGeometries(cases), this.mats.brick);
    this.leverDoor('luggage', { x: 31, z: Lg.z1, lever: { x: 32.4, z: Lg.z1 - 0.6 }, label: 'Hebel an der Tür ziehen' });
    this.cardStand('luggage', 33.4, -2.6);
    this.marker({ id: 'luggage', x: 31, z: -1, color: '#c8b8a0', name: 'Gepäckaufbewahrung' });
  }

  // ================================================================ Anzeigetafel und Stellpult
  buildBoard() {
    const B = R7.board, g = this.gy, M = this.M, S = this.save;
    if (!S.board) S.board = [...BOARD_START];
    const zc = (B.z0 + B.z1) / 2, W = B.z1 - B.z0;
    for (const z of [B.z0 + 1, B.z1 - 1]) { const p = this.mesh(new THREE.CylinderGeometry(0.4, 0.5, 11, 10), M.iron); p.position.set(B.x - 0.4, g + 5.5, z); this.cyl(B.x - 0.4, z, 0.5, g - 1, g + 11, 'stone'); }
    this.bx(B.x - 0.4, zc, 1.0, W, g + 5, g + 11, M.board, { coll: 'stone' });
    this.boardTop = g + 11.25;
    this.bx(B.x - 0.4, zc, 1.4, W + 0.4, g + 11, this.boardTop, M.iron, { coll: 'stone' });
    // Schrift
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 320;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const face = this.dyn(this.mesh(new THREE.PlaneGeometry(W - 0.6, 5.6), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.9, roughness: 0.5 }), { shadow: false }));
    face.position.set(B.x + 0.12, g + 8, zc); face.rotation.y = Math.PI / 2;
    this.boardCanvas = cv; this.boardTex = tex;
    this.drawBoard();
    // Stellpult mit vier Hebeln
    const P = R7.panel;
    this.bx(P.x, P.z, 0.9, 4.4, g, g + 1.0, this.mats.woodDark, { coll: 'wood' });
    this.levers = [];
    for (let i = 0; i < 4; i++) {
      const z = P.z - 1.5 + i;
      const lv = this.dyn(this.mesh(new THREE.BoxGeometry(0.06, 0.55, 0.06), M.brass)); lv.position.set(P.x + 0.1, g + 1.25, z);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), M.locoRed); knob.position.y = 0.28; lv.add(knob);
      this.levers.push(lv);
      this.interact({ id: 'board_' + i, pos: V3(P.x + 0.4, g + 1, z), radius: 0.85, label: () => `Hebel ${i + 1}: ${BOARD_NAMES[i]} (${BOARD_TIMES[S.board[i]]})`, action: gm => this.pullLever(i) });
    }
    this.marker({ id: 'board', x: B.x, z: zc, color: '#f0d060', name: 'Anzeigetafel' });
  }
  drawBoard() {
    const c = this.boardCanvas.getContext('2d'), S = this.save, q = this.game.quests;
    c.fillStyle = '#0d0d0d'; c.fillRect(0, 0, 1024, 320);
    c.font = 'bold 30px "Courier New", monospace'; c.textBaseline = 'middle';
    c.fillStyle = '#f0d060';
    const solved = q.reached('r7_main', 'visit');
    c.fillText(solved ? 'BESUCH FÜR ILSE HARTWIG · GLEIS 2 · JETZT' : 'ABFAHRT · ANKUNFT · ERINNERUNG', 40, 34);
    c.fillStyle = '#383020'; c.fillRect(30, 58, 964, 3);
    BOARD_NAMES.forEach((n, i) => {
      const y = 100 + i * 56, ok = S.board[i] === i;
      c.fillStyle = '#f0d060'; c.fillText(n.toUpperCase(), 50, y);
      c.fillStyle = ok && solved ? '#a0f080' : '#f0d060'; c.textAlign = 'right'; c.fillText(BOARD_TIMES[S.board[i]], 980, y); c.textAlign = 'left';
      c.fillStyle = '#2a2418'; for (let x = 560; x < 860; x += 22) c.fillRect(x, y - 2, 10, 4);
    });
    this.boardTex.needsUpdate = true;
  }
  pullLever(i) {
    const g = this.game, S = this.save, q = g.quests;
    if (!q.reached('r7_main', 'board')) { g.audio.play('locked'); g.toast('Der Hebel klemmt.', 'Auf der Tafel fehlt noch ein Name. Die alte Dame auf der Bank weiß ihren nicht mehr.', 5); return; }
    if (q.reached('r7_main', 'visit')) { g.toast('Die Tafel stimmt.', 'Vier Namen, vier Zeiten.', 3); return; }
    S.board[i] = (S.board[i] + 1) % 4;
    g.audio.play('typeRun');
    this.drawBoard();
    if (S.board.every((v, k) => v === k)) this.solveBoard();
    g.persist();
  }
  solveBoard() {
    const g = this.game;
    g.quests.set('r7_main', 'visit', true);
    this.drawBoard();
    g.audio.play('bell', { f: 262 });
    g.toast('Die Tafel klappert.', '„Besuch für Ilse Hartwig, Gleis 2.“ Vom Meer her kommt jemand die Gleise entlang.', 7);
    this.ankeArrives();
    g.persist();
  }

  // ================================================================ Flurlabyrinth
  buildMaze() {
    const Mz = R7.maze, g = this.gy, M = this.M, h = 4, rooms = Mz.rooms, hz = Mz.half, zc = Mz.z, Z = Mz.doors;
    const zA = zc - hz, zB = zc + hz;
    const wmat = M.plaster, opt = { coll: 'stone' };
    const x0 = rooms[rooms.length - 1] - hz, x1 = rooms[0] + hz;
    // Eingangsflur (vom Hallenende her)
    this.wallX(zc - 1.25, x1, Mz.x0, g, g + h, wmat, [], 0.3, opt);
    this.wallX(zc + 1.25, x1, Mz.x0, g, g + h, wmat, [], 0.3, opt);
    // Lange Außenwände (Süd mit Ausgangstür am Endraum)
    const R4 = rooms[rooms.length - 1];
    this.wallX(zA, x0, x1, g, g + h, wmat, [], 0.3, opt);
    this.wallX(zB, x0, x1, g, g + h, wmat, [[R4 - 1, R4 + 1]], 0.3, opt);
    this.wallZ(x0, zA, zB, g, g + h, wmat, [], 0.3, opt);
    // Raumwände: Ost (Eingang je nach Lösung), West (drei Türen)
    const door = k => [Z[k] - 1, Z[k] + 1];
    this.wallZ(x1, zA, zB, g, g + h, wmat, [[zc - 1, zc + 1]], 0.3, opt);
    this.wrong = [];
    for (let i = 0; i < rooms.length - 1; i++) {
      const cx = rooms[i], wx = cx - hz, ex = rooms[i + 1] + hz, sol = Mz.sol[i];
      this.wallZ(wx, zA, zB, g, g + h, wmat, [door(0), door(1), door(2)], 0.3, opt);
      this.wallZ(ex, zA, zB, g, g + h, wmat, [door(sol)], 0.3, opt);
      for (const zs of [(Z[0] + Z[1]) / 2, (Z[1] + Z[2]) / 2]) this.wallX(zs, ex, wx, g, g + h, wmat, [], 0.3, opt);
      for (let k = 0; k < 3; k++) if (k !== sol) {
        this.wrong.push({ i, k, x: ex + 3.5, z: Z[k] });
        const gl = this.mesh(new THREE.PlaneGeometry(2.1, h), M.glow, { shadow: false }); gl.position.set(ex + 0.2, g + h / 2, Z[k]); gl.rotation.y = Math.PI / 2;
      }
    }
    // Dach über allem
    this.mazeRoof = g + h + 0.3;
    this.bx((x0 + Mz.x0) / 2, zc, Mz.x0 - x0 + 0.6, 2 * hz + 1.4, g + h, this.mazeRoof, this.mats.roof, { coll: 'stone' });
    // Deckenlampen (Streifen) und Lichter
    const strips = [];
    for (const cx of rooms) { const s = new THREE.BoxGeometry(3, 0.06, 0.3); s.translate(cx, g + h - 0.05, zc); strips.push(s); this.light(V3(cx, g + h - 0.6, zc), 0xfff0d0, () => 2.2, 11); }
    for (let i = 0; i < rooms.length - 1; i++) for (const z of Z) { const s = new THREE.BoxGeometry(2.2, 0.06, 0.2); s.translate(rooms[i] - 9, g + h - 0.05, z); strips.push(s); }
    this.mesh(mergeGeometries(strips), M.light, { shadow: false });
    // Teppichläufer und Türschilder ohne Schrift
    const rugs = [];
    for (const cx of rooms) { const r = new THREE.BoxGeometry(6, 0.02, 1.4); r.translate(cx, g + 0.02, zc); rugs.push(r); }
    this.mesh(mergeGeometries(rugs), new THREE.MeshStandardMaterial({ color: 0x8a3a30, roughness: 1 }), { shadow: false });
    // Der alte rote Faden der Strickerin auf dem Boden: nur sichtbar, wenn man selbst einen Faden hat
    const pts = [V3(Mz.x0 + 2, g + 0.05, zc), V3(x1 + 0.5, g + 0.05, zc), V3(rooms[0], g + 0.05, zc)];
    for (let i = 0; i < rooms.length - 1; i++) {
      const zs = Z[Mz.sol[i]];
      pts.push(V3(rooms[i] - 2, g + 0.05, lerp(zc, zs, 0.6)), V3(rooms[i] - hz - 0.5, g + 0.05, zs), V3(rooms[i + 1] + hz + 0.5, g + 0.05, zs), V3(rooms[i + 1] + 2, g + 0.05, lerp(zc, zs, 0.6)), V3(rooms[i + 1], g + 0.05, zc));
    }
    const tube = this.dyn(this.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2), 400, 0.035, 5, false), M.wool, { shadow: false }));
    this.updaters.push(() => { tube.visible = !!this.G.tools.thread; });
    // Eigener Faden (Brotkrumen) während man im Labyrinth ist
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 1200), 3)); lg.setDrawRange(0, 0);
    this.ownLine = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xff4030 })); this.ownLine.frustumCulled = false; this.add(this.dyn(this.ownLine));
    // Endraum: Ausgangstür (Hebel innen), Leiter aufs Dach, Uhrturm
    this.leverDoor('maze', { x: R4, z: zB, lever: { x: R4 + 1.8, z: zB - 0.6 }, label: 'Hebel an der Tür ziehen' });
    buildLadder(this, { x: R4 + 3, z: zA + 0.2, y0: g, y1: this.mazeRoof, yaw: 0, name: 'Leiter zum Dach', top: V3(R4 + 3, this.mazeRoof, zA - 0.4) });
    const T = { x: R4, z: zc }, tTop = this.mazeRoof + 3.4;
    this.bx(T.x, T.z, 2.6, 2.6, this.mazeRoof, tTop, this.mats.brick, { coll: 'stone' });
    const cf = this.mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.08, 20), M.cream); cf.rotation.z = Math.PI / 2; cf.position.set(T.x + 1.32, this.mazeRoof + 2.2, T.z);
    buildLadder(this, { x: T.x + 1.45, z: T.z + 0.8, y0: this.mazeRoof, y1: tTop, yaw: Math.PI / 2, name: 'Leiter am Uhrturm', top: V3(T.x + 0.3, tTop, T.z + 0.8) });
    this.towerTop = { x: T.x, z: T.z, y: tTop };
    this.mazeBox = { x0, x1: Mz.x0, z0: zA, z1: zB };
    this.marker({ id: 'maze', x: (x0 + x1) / 2, z: zc, color: '#c8a888', name: 'Flure' });
  }
  inMaze(p) { const B = this.mazeBox; return p.x > B.x0 && p.x < B.x1 && p.z > B.z0 && p.z < B.z1 && p.y < this.mazeRoof - 0.5; }
  threadHome() {
    const g = this.game, p = g.player.position;
    if (!this.inMaze(p) || this.crumbs.length < 2) return false;
    const pts = [p.clone(), ...[...this.crumbs].reverse(), V3(R7.maze.x0 + 2.5, this.gy, R7.maze.z)];
    g.toast('Am Faden zurück.', 'Du wickelst ihn auf und ziehst dich zum Eingang.', 3);
    g.pullAlong(pts, { speed: 12 });
    this.crumbs = []; this.ownLine.geometry.setDrawRange(0, 0);
    return true;
  }

  // ================================================================ Speisesaal mit Personalraum
  buildSaal() {
    const Sa = R7.saal, g = this.gy, M = this.M, h = 6, opt = { coll: 'stone' }, wm = M.plaster;
    this.wallX(Sa.z0, Sa.x0, Sa.x1, g, g + h, wm, [], 0.3, opt);
    this.wallX(Sa.z1, Sa.x0, Sa.x1, g, g + h, wm, [], 0.3, opt);
    this.wallZ(Sa.x0, Sa.z0, Sa.z1, g, g + h, wm, [[Sa.door - 1.2, Sa.door + 1.2]], 0.3, opt);
    this.wallZ(Sa.x1, Sa.z0, Sa.z1, g, g + h, wm, [[Sa.door - 1, Sa.door + 1]], 0.3, opt);
    this.wallZ(Sa.part, Sa.z0, Sa.z1, g, g + h, wm, [[Sa.door - 0.8, Sa.door + 0.8]], 0.3, opt);
    this.bx((Sa.x0 + Sa.x1) / 2, (Sa.z0 + Sa.z1) / 2, Sa.x1 - Sa.x0 + 0.8, Sa.z1 - Sa.z0 + 0.8, g + h, g + h + 0.3, this.mats.roof, opt);
    this.saalRoof = g + h + 0.3;
    // Fensterbänder aus Licht (oben)
    const win = [];
    for (let x = Sa.x0 + 3; x < Sa.part - 1; x += 4) for (const z of [Sa.z0 + 0.17, Sa.z1 - 0.17]) { const w = new THREE.PlaneGeometry(2.2, 1.6); if (z > Sa.z0 + 1) w.rotateY(Math.PI); w.translate(x, g + 4.2, z); win.push(w); }
    this.mesh(mergeGeometries(win), M.glow, { shadow: false });
    for (const x of [56, 66]) this.light(V3(x, g + 5, -20), 0xfff0d8, () => 2.4, 16);
    this.light(V3(77, g + 4.5, -20), 0xfff0d8, () => 2.2, 12);
    // Tische mit weißen Decken
    const tbl = [], legs = [];
    for (const z of [-27, -13]) { const t = new THREE.BoxGeometry(14, 0.08, 1.6); t.translate(61, g + 0.78, z); tbl.push(t); for (const x of [54.5, 61, 67.5]) for (const s of [-0.6, 0.6]) { const l = new THREE.BoxGeometry(0.08, 0.76, 0.08); l.translate(x, g + 0.38, z + s); legs.push(l); } this.box(61, z, 7, 0.8, g, g + 0.82, 0, 'wood'); }
    this.mesh(mergeGeometries(tbl), M.cream); this.mesh(mergeGeometries(legs), this.mats.woodDark);
    // Gäste aus Scherenschnitt: flache schwarze Figuren
    const sil = [], r = rng(707);
    for (const z of [-27, -13]) for (let x = 55; x <= 67; x += 2) for (const s of [-1, 1]) {
      if (r() < 0.25) continue;
      const p = paperGeometry(r);
      p.rotateY(s > 0 ? Math.PI : 0); p.translate(x + r.range(-0.3, 0.3), g, z + s * 1.25);
      sil.push(p);
    }
    this.mesh(mergeGeometries(sil), M.paper, { shadow: true });
    // Dampf vom Essenswagen vor dem Personalraum (Nebelzone)
    const cart = this.mesh(new THREE.BoxGeometry(1.2, 0.9, 0.8), M.iron); cart.position.set(70, g + 0.45, -22.4); this.box(70, -22.4, 0.6, 0.4, g, g + 0.9, 0, 'stone');
    const pot = this.mesh(new THREE.CylinderGeometry(0.35, 0.3, 0.45, 14), M.brass); pot.position.set(70, g + 1.12, -22.4);
    this.addFog(69.6, Sa.door, 2.7);
    this.potPos = V3(70, g + 1.4, -22.4);
    // Durchgang zum Personalraum: die Pflegerin hält jeden auf, den sie sieht
    this.nurseCol = this.box(Sa.part, Sa.door, 0.25, 0.8, g, g + 3, 0, 'stone'); this.nurseCol.glass = true;
    // Personalraum: Namenskarten, Ausgang nach Osten (Hebel innen)
    this.cardStand('staff', 79.6, -29.4);
    this.leverDoor('staff', { x: Sa.x1, z: Sa.door, alongX: false, lever: { x: Sa.x1 - 0.6, z: Sa.door - 1.6 }, label: 'Hebel an der Hintertür ziehen' });
    const shelf = this.mesh(new THREE.BoxGeometry(0.6, 1.8, 2.4), this.mats.woodDark); shelf.position.set(81.4, g + 0.9, -12); this.box(81.4, -12, 0.3, 1.2, g, g + 1.8, 0, 'wood');
    // Deckenbild mit Sternen
    const sky = this.mesh(new THREE.PlaneGeometry(10, 6), new THREE.MeshStandardMaterial({ color: 0x1a2a50, emissive: 0x203060, emissiveIntensity: 0.6 }), { shadow: false }); sky.rotation.x = Math.PI / 2; sky.position.set(61, g + h - 0.02, -20);
    for (let k = 0; k < 7; k++) this.glow(V3(57 + k * 1.3, g + h - 0.08, -21 + Math.sin(k * 2.1) * 1.8), 0.4, 0xfff8e0, 0.8);
    this.interact({ id: 'deckenbild', pos: V3(61, g + 1, -20), radius: 2.4, label: () => 'Deckenbild mit Sternen betrachten', action: gm => gm.starStone(this) });
    this.marker({ id: 'saal', x: 66, z: -20, color: '#c8b090', name: 'Speisesaal' });
  }

  // ================================================================ Heimgarten: Wäscheleinen, Glaszaun, Teich
  buildGarden() {
    const Gd = R7.garden, Ln = R7.lines, M = this.M;
    // Wäscheleinen (Echo aus Region 1)
    const poles = [], lines = [];
    this.sheets = [];
    for (const z of [36, 41, 46]) {
      for (const x of [Ln.x0, (Ln.x0 + Ln.x1) / 2, Ln.x1]) { const y = this.ground(x, z); const p = new THREE.CylinderGeometry(0.07, 0.09, 2.6, 6); p.translate(x, y + 1.3, z); poles.push(p); this.cyl(x, z, 0.12, y, y + 2.6, 'wood'); }
      const pts = []; for (let x = Ln.x0; x <= Ln.x1; x += 2) pts.push(V3(x, this.ground(x, z) + 2.45 - Math.sin((x - Ln.x0) / (Ln.x1 - Ln.x0) * Math.PI * 2) ** 2 * 0.2, z));
      lines.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.015, 3, false));
      for (let x = Ln.x0 + 2; x < Ln.x1 - 1; x += 3.4) {
        const s = this.dyn(this.mesh(new THREE.PlaneGeometry(1.8, 1.4, 4, 3), M.sheet, { shadow: true }));
        s.position.set(x, this.ground(x, z) + 1.7, z); this.sheets.push(s);
      }
    }
    this.mesh(mergeGeometries(poles), this.mats.woodDark); this.mesh(mergeGeometries(lines), this.mats.rope);
    this.pendelPos = { x: (Ln.x0 + Ln.x1) / 2 + 0.3, z: 41 };
    // Teich mit Insel
    const lvl = 1.7;
    const ink = this.mesh(new THREE.CircleGeometry(10.4, 48), new THREE.MeshStandardMaterial({ color: 0x101420, roughness: 0.05, metalness: 0.5 }), { shadow: false });
    ink.rotation.x = -Math.PI / 2; ink.position.set(Gd.x, lvl, Gd.z);
    this.waters.push({ type: 'pond', x: Gd.x, z: Gd.z, r: 9.8, level: lvl });
    this.islet = { x: Gd.x, z: Gd.z, r: 2.4 };
    // Glaszaun ringsum (Kreis aus Scheiben)
    const N = 30, fr = [];
    for (let k = 0; k < N; k++) {
      const a0 = k / N * TAU, a1 = (k + 1) / N * TAU, am = (a0 + a1) / 2;
      const x = Gd.x + Math.cos(am) * Gd.fence, z = Gd.z + Math.sin(am) * Gd.fence, len = 2 * Gd.fence * Math.sin(Math.PI / N) + 0.05;
      const y = this.ground(x, z);
      this.bx(x, z, len, 0.12, y - 0.3, y + 2.4, this.mats.glass, { yaw: -am + Math.PI / 2, glass: true, coll: 'glass', shadow: false });
      const p = new THREE.BoxGeometry(0.08, 2.5, 0.08); p.translate(Gd.x + Math.cos(a0) * Gd.fence, this.ground(Gd.x + Math.cos(a0) * Gd.fence, Gd.z + Math.sin(a0) * Gd.fence) + 1.2, Gd.z + Math.sin(a0) * Gd.fence); fr.push(p);
    }
    this.mesh(mergeGeometries(fr), M.iron);
    // Sprenger erzeugt Nebel am Westrand des Zauns
    const F = Gd.fog; this.addFog(F.x, F.z, F.r);
    const spr = this.mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.8, 6), M.brass); spr.position.set(F.x - 1.6, this.ground(F.x - 1.6, F.z) + 0.4, F.z);
    this.cardStand('garden', Gd.card.x, Gd.card.z);
    buildAnchor(this, { id: 'teich', a: { x: Gd.anchorA.x, z: Gd.anchorA.z }, b: { x: Gd.anchorB.x, z: Gd.anchorB.z }, name: 'Ring am Teich' });
    this.marker({ id: 'garten', x: Gd.x, z: Gd.z, color: '#90b080', name: 'Heimgarten' });
  }
  waterAt(x, z) {
    const I = this.islet;
    if (I && Math.hypot(x - I.x, z - I.z) < I.r + 0.4) return null;
    return super.waterAt(x, z);
  }

  // ================================================================ Bewohner
  buildResidents() {
    const g = this.game, q = g.quests, S = this.save, gy = this.gy;
    // Die alte Dame (Ilse), durchsichtig, bis ihr Name vollständig ist
    const lb = this.ladyBench;
    const lady = humanoid({ coat: 0x6a7a8a, dress: true, dressColor: 0x5a6a7a, head: 'round', hat: 'scarf', hunch: 0.3, scale: 0.94 });
    this.lady = new NPC(this, { id: 'dame', name: 'der alten Dame', model: lady, x: lb.x + 0.6, z: lb.z + 0.1, yaw: 0, voice: 'high', talk: (gm, n) => gm.talk('dame_r7', n) });
    this.lady.fixedYaw = true;
    this.ladyMats = []; lady.root.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; this.ladyMats.push(o.material); } });
    this.lady.extra = () => { lady.root.position.y = lb.y - 0.8; lady.legs.forEach(l => { l.rotation.x = -1.4; }); };
    // Strickerin mit endlosem Schal
    const K = R7.knitter;
    const kn = humanoid({ coat: 0x8a8a90, dress: true, dressColor: 0x6a6a74, head: 'round', hair: 0xb8b8b8, hunch: 0.2, scale: 0.9 });
    this.knitter = new NPC(this, { id: 'strickerin', name: 'der Strickerin', model: kn, x: K.x, z: 2.45, yaw: 0, voice: 'mid', anim: 'laundry', talk: (gm, n) => gm.talk('strickerin', n) });
    this.knitter.fixedYaw = true;
    this.knitter.extra = () => { kn.root.position.y = gy + 0.53 - 0.78; kn.legs.forEach(l => { l.rotation.x = -1.4; }); };
    const scarf = []; for (let k = 0; k <= 40; k++) scarf.push(V3(K.x + 0.3 + k * 0.32, gy + 0.05 + Math.max(0, 0.55 - k * 0.12), 2.9 + Math.sin(k * 0.3) * 0.8 + k * 0.1));
    this.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(scarf), 80, 0.09, 4, false), this.M.wool, { shadow: false });
    // Herr Brandt mit Koffer
    const Br = R7.brandt;
    const bm = humanoid({ coat: 0x4a4a52, legs: 0x2a2a30, hat: 'felt', scale: 1.0 });
    this.brandt = new NPC(this, { id: 'brandt', name: 'Herrn Brandt', model: bm, x: Br.x, z: Br.z, yaw: Math.PI, voice: 'low', anim: 'watch', talk: (gm, n) => gm.talk('brandt', n) });
    const suit = this.mesh(new THREE.BoxGeometry(0.7, 0.45, 0.22), this.mats.brick); suit.position.set(Br.x + 0.5, this.ground(Br.x, Br.z) + 0.23, Br.z - 0.2);
    // Die Uhr ohne Zeiger (Standuhr)
    const C = R7.clock, cm = clockModel(this.M, this.mats);
    this.clockNpc = new NPC(this, { id: 'uhr', name: 'der Uhr ohne Zeiger', model: cm, x: C.x, z: C.z, yaw: 0, voice: 'mid', radius: 2.6, talk: (gm, n) => gm.talk('uhr', n) });
    this.clockNpc.fixedYaw = true;
    this.clockNpc.extra = (dt, t) => { cm.pendulum.rotation.z = q.done('r7_pendel') ? Math.sin(t * 3.1) * 0.25 : 0; cm.pendulum.visible = q.done('r7_pendel'); };
    // Die Pflegerin aus Licht im Durchgang zum Personalraum
    const Sa = R7.saal;
    const nm = humanoid({ coat: 0xfff4e0, legs: 0xfff4e0, skin: 0xfff8f0, dress: true, dressColor: 0xfff0e0, head: 'smooth', scale: 1.02 });
    nm.root.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.emissive = new THREE.Color(0xfff0d8); o.material.emissiveIntensity = 1.1; o.material.transparent = true; o.material.opacity = 0.85; } });
    this.nurse = new NPC(this, { id: 'pflegerin', name: 'der Pflegerin', model: nm, x: Sa.part, z: Sa.door, yaw: -Math.PI / 2, voice: 'high', radius: 2.4, talk: (gm, n) => gm.talk('pflegerin', n) });
    this.glow(V3(Sa.part, gy + 1.4, Sa.door), 3.2, 0xfff0d0, 0.35);
    // Gäste aus Papier (sprechen kurz)
    [[57, -25.75, Math.PI], [63, -14.25, 0], [65, -25.75, Math.PI]].forEach(([x, z, yaw], i) => {
      const pm = paperModel(this.M);
      const n = new NPC(this, { id: 'gast' + i, name: 'dem Gast aus Papier', model: pm, x, z, yaw, voice: 'mid', radius: 1.8, talk: (gm, npc) => gm.talk('scherenschnitt', npc) });
      n.def = { i }; n.fixedYaw = true;
    });
    // Kellner aus Papier (im Garten, Nebenaufgabe)
    const wm = paperModel(this.M, true);
    const wpos = S.waiterHome || q.done('r7_waiter') ? { x: 56, z: -20 } : { x: 40, z: 60 };
    this.waiter = new NPC(this, { id: 'kellner', name: 'dem Kellner', model: wm, x: wpos.x, z: wpos.z, yaw: 0, voice: 'mid', talk: (gm, n) => gm.talk('kellner', n) });
    this.waiter.extra = (dt, t) => { wm.body.rotation.z = Math.sin(t * 2.3) * (this.waiter.follow ? 0.12 : 0.04); };
    // Anke, erwachsen (kommt nach der Anzeigetafel)
    const am = humanoid({ coat: 0x7a6248, legs: 0x3a3440, skin: 0xe0c0a0, hair: 0x6a4020, dress: true, dressColor: 0x5a4a3a, scale: 0.96 });
    const fl = new THREE.Group(); for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), new THREE.MeshStandardMaterial({ color: [0xe04040, 0xf0c040, 0xf0f0f0, 0xd060a0, 0xe08040][k] })); b.position.set(Math.cos(k) * 0.06, 0.08 + (k % 2) * 0.04, Math.sin(k) * 0.06); fl.add(b); } fl.position.y = -0.62; am.arms[1].sh.add(fl);
    const visitAt = this.visitSpot();
    const seen = q.reached('r7_main', 'visit');
    this.anke = new NPC(this, { id: 'anke7', name: 'Anke', model: am, x: seen ? visitAt.x : 0, z: seen ? visitAt.z : -60, yaw: Math.PI, voice: 'mid', talk: (gm, n) => gm.talk('anke_r7', n) });
    this.anke.hidden = !seen;
    // Radiererin
    const gm = girlModel(); gm.hood.visible = false;
    this.girl = new NPC(this, { id: 'radiererin', name: 'der Radiererin', model: gm, x: lb.x - 2.2, z: lb.z + 0.3, yaw: 0.6, voice: 'high', radius: 2.2, talk: (gg, n) => gg.talk('radiererin_r7', n) });
    this.girl.hidden = !q.reached('r7_main', 'memory');
    this.eraserIn = !this.girl.hidden;
    // Kinderzeichnung auf der Bank (Kernerinnerung)
    const dr = this.dyn(this.mesh(new THREE.PlaneGeometry(0.42, 0.3), new THREE.MeshStandardMaterial({ map: drawingTexture(), roughness: 0.9, emissive: 0x403020, emissiveIntensity: 0.3 }), { shadow: false }));
    dr.rotation.x = -Math.PI / 2; dr.rotation.z = 0.3; dr.position.set(lb.x - 0.7, lb.y + 0.01, lb.z + 0.05);
    this.updaters.push(() => { dr.visible = q.reached('r7_main', 'memory') && !g.save.data.memories.r7; });
    this.interact({ id: 'drawing', pos: V3(lb.x - 0.7, lb.y + 0.3, lb.z), radius: 1.8, enabled: () => q.at('r7_main', 'memory'), label: () => 'Kinderzeichnung ansehen', action: () => this.memoryCine() });
  }
  visitSpot() { const lb = this.ladyBench; return { x: lb.x + 1.6, z: lb.z + 1.3 }; }
  eraserEnters() { this.eraserIn = true; this.girl.hidden = false; this.game.audio.play('erase'); }
  ankeArrives() {
    const a = this.anke, v = this.visitSpot();
    a.hidden = false; a.pos.set(0, this.ground(0, -48), -48);
    a.walkTo = { x: v.x, z: v.z };
    a.onArrive = () => { a.baseYaw = Math.PI * 1.25; a.yaw = a.baseYaw; };
  }
  memoryCine() {
    const g = this.game, lb = this.ladyBench;
    g.player.frozen = true; g.state = 'cine'; g.hud.show(false);
    g.audio.play('memory');
    const look = V3(lb.x - 0.4, lb.y + 0.6, lb.z);
    g.cameraRig.play(6, k => {
      const a = 2.2 + k * 0.9, r = 3.4 - k * 1.4;
      return { pos: look.clone().add(V3(Math.cos(a) * r, 0.9 + k * 0.4, Math.sin(a) * r)), look };
    }, () => {
      g.player.frozen = false; g.state = 'play'; g.hud.show(true);
      g.cameraRig.target.copy(g.player.position).y += 1.5;
      g.takeMemory('r7'); g.takeShard('r7');
    });
  }

  // ================================================================ Sammeln
  buildCollectibles() {
    const g = this.game, S = this.save, q = g.quests, gy = this.gy, Mz = R7.maze, Gd = R7.garden;
    const at = f => {
      switch (f.at) {
        case 'bench': return { x: -14.5, z: -2.2, y: gy + 0.53 };
        case 'rail': return { x: 0.9, z: -96 };
        case 'loco': return { x: 16.6, z: -16 };
        case 'gallery': return { x: -22, z: 8.5, y: this.galleryY };
        case 'maze': return { x: Mz.rooms[1] - 9, z: Mz.doors[Mz.sol[1]] };
        case 'tower': return { x: this.towerTop.x - 0.4, z: this.towerTop.z - 0.4, y: this.towerTop.y };
        case 'saal': return { x: 53, z: -30.5 };
        case 'staff': return { x: 77, z: -14 };
        case 'garden': return { x: 82, z: 58 };
        case 'islet': return { x: Gd.x + 1.2, z: Gd.z + 1.0 };
        case 'ridge': return { x: -18, z: -10, y: this.ridgeY };
        case 'beach': return { x: -64, z: 58 };
      }
      return { x: f.x, z: f.z };
    };
    for (const f of R7_FINDS) {
      const p = at(f);
      buildItem(this, { id: f.id, x: p.x, z: p.z, y: p.y, shape: f.shape, label: f.name + ' aufheben', taken: () => !!S.finds[f.id], onTake: gm => gm.takeFind(this, f) });
      this.finds.push({ id: f.id, x: p.x, z: p.z });
    }
    // Die vier Buchstaben
    const Sa = R7.saal;
    const spots = { I: { x: R7.board.x - 0.4, z: -10, y: this.boardTop }, L: { x: Mz.rooms[Mz.rooms.length - 1] - 2, z: Mz.z - 2 }, S: { x: 81.3, z: -12, y: gy + 1.8 }, E: { x: Gd.x - 0.6, z: Gd.z - 0.9 } };
    this.glyphSpots = spots;
    for (const k of GLYPHS) {
      const p = spots[k];
      buildItem(this, { id: 'glyph_' + k, x: p.x, z: p.z, y: p.y, shape: 'glyph', glow: 0xffe0a0, kind: 'quest', label: `Holzbuchstabe „${k}“ aufheben`, taken: () => !!S.glyphs[k], hidden: () => !q.reached('r7_main', 'letters'),
        onTake: gm => this.addGlyph(k) });
    }
    // Wollknäuel, Fahrkarte, Pendel
    buildItem(this, { id: 'wool', x: 34.4, z: 0.6, shape: 'wool', glow: 0xffa080, kind: 'quest', label: 'Wollknäuel aufheben', taken: () => S.ball, hidden: () => !q.reached('r7_main', 'ball'),
      onTake: gm => { S.ball = true; gm.audio.play('pickup'); gm.toast('Das Wollknäuel.', 'Rot, mit einem Faden, der irgendwo hinführt. Zurück zur Strickerin. Die Tür hat innen einen Hebel.', 6); gm.persist(); } });
    buildItem(this, { id: 'ticket', x: 58, z: -12.6, shape: 'ticket', glow: 0xfff0c0, kind: 'quest', label: 'Fahrkarte aufheben', taken: () => S.ticket, hidden: () => !q.active('r7_ticket'),
      onTake: gm => { S.ticket = true; gm.audio.play('paper'); gm.toast('Eine Fahrkarte.', 'Zweite Klasse, Gleis 3, 19:62. Hin und zurück. Gestempelt 1962.', 5); gm.persist(); } });
    buildItem(this, { id: 'pendel', x: this.pendelPos.x, z: this.pendelPos.z, y: this.ground(this.pendelPos.x, this.pendelPos.z) + 1.4, shape: 'pendulum', glow: 0xffe0a0, kind: 'quest', label: 'Pendel abhängen', taken: () => S.pendel, hidden: () => !q.active('r7_pendel'),
      onTake: gm => { S.pendel = true; gm.audio.play('pickup'); gm.toast('Das Pendel.', 'Es schwingt noch ein bisschen nach. Zurück zur Uhr ohne Zeiger in der Halle.', 5); gm.persist(); } });
    // Briefe: Funde in der Gepäckaufbewahrung? Nein: Brief 1 auf der Galerie, Brief 2 nach der Entscheidung
    buildItem(this, { id: 'r7l1', x: 18, z: 8.8, y: this.galleryY, shape: 'letter', glow: 0xffe0b0, kind: 'letter', label: 'Brief aufheben', taken: () => !!g.save.data.letters.r7l1, onTake: gm => gm.takeLetter('r7l1') });
    buildItem(this, { id: 'r7l2_keep', x: R7.board.x + 1.6, z: -10, shape: 'letter', glow: 0xffe0b0, kind: 'letter', label: 'Brief aufheben', taken: () => !!g.save.data.letters.r7l2, hidden: () => g.save.data.decisions.r7 !== 'keep', onTake: gm => gm.takeLetter('r7l2') });
    const B = this.greyBooth;
    buildItem(this, { id: 'r7l2_booth', x: B.x, z: B.z, shape: 'letter', glow: 0xffe0b0, kind: 'letter', label: 'Brief aufheben', taken: () => !!g.save.data.letters.r7l2, hidden: () => g.save.data.decisions.r7 !== 'release', onTake: gm => gm.takeLetter('r7l2') });
    // Nachtrand-Spur: am Ende der Gleise, wo der Strand aufhört
    buildItem(this, { id: 'trace_r7', x: 14.9, z: -116, shape: 'tag', glow: 0xffd8a0, kind: 'trace', label: 'Gepäckschein aufheben', taken: () => !!g.save.data.traces.r7, onTake: gm => gm.takeTrace('r7') });
    // Schlafsand
    [[-30, 20], [24, 22], [-58, 30], [-90, 10], [-120, -30], [-80, -40], [30, -50], [60, -48], [88, -20], [20, 60], [70, 84], [-20, -70], [10, -110], [-40, 90]].forEach(([x, z], i) => buildSand(this, { id: 's' + i, x, z, amount: 3 }));
    // Geheimnisse für den Radiergummi
    const sec = (id, x, z, name, text, mesh = true) => { if (mesh) { const m = this.mesh(new THREE.BoxGeometry(1.2, 0.9, 0.6), this.mats.grey); m.position.set(x, this.ground(x, z) + 0.45, z); } buildSecret(this, { id, x, z: z + 1.2, tool: 'eraser', name, text }); };
    sec('grauer_koffer', -52, 34, 'Grauer Koffer', 'Ein Koffer, grau wie ausradiert. Er ist zu, aber nicht abgeschlossen. Nur weggewischt.');
    sec('grauer_fahrplan', 86, -40, 'Grauer Fahrplan', 'Ein Fahrplanaushang, auf dem alle Zeilen grau sind. Darunter ist etwas eingeritzt, das man nicht lesen kann.');
    sec('graue_mauer', -100, 6, 'Graue Mauer', 'Ein Stück Flurwand ohne Flur dahinter. Grau. Als hätte jemand eine Tür weggewischt.');
  }
  addGlyph(k) {
    const g = this.game, S = this.save, q = g.quests;
    S.glyphs[k] = true;
    g.audio.play('pickup');
    const n = Object.keys(S.glyphs).length;
    const name = GLYPHS.map(c => (S.glyphs[c] ? c : '·')).join(' ');
    g.toast(`Holzbuchstabe „${k}“`, n < 4 ? `${n} von 4: ${name}. Die alte Dame wird ein bisschen deutlicher.` : 'I L S E. Die alte Dame auf der Bank ist wieder ganz da.', 6);
    if (n >= 4 && q.at('r7_main', 'letters')) {
      q.set('r7_main', 'board', true);
      g.dialogue.run(async d => {
        await d.say('Ilse', 'Ilse. Ich heiße Ilse. Natürlich. Wie konnte ich das vergessen.', { voice: 'high' });
        await d.say('Ilse', 'Sehen Sie die Tafel da hinten? Die stimmt nicht. Da steht mein Name bei einer falschen Zeit. Ich warte doch auf jemanden. Ich weiß nur nicht mehr, wann.', { voice: 'high' });
      });
    }
    g.persist();
  }

  // ================================================================ Nebel (Dampf), sichtbar als weiche Wolken
  buildFog() {
    const per = 160, N = this.fogZones.length * per, pos = new Float32Array(N * 3), ph = new Float32Array(N), r = rng(711);
    this.fogZones.forEach((f, zi) => {
      const y = this.ground(f.x, f.z);
      for (let i = 0; i < per; i++) {
        const a = r() * TAU, d = Math.sqrt(r()) * f.r * 0.95;
        pos.set([f.x + Math.cos(a) * d, y + r() * 2.6, f.z + Math.sin(a) * d], (zi * per + i) * 3); ph[zi * per + i] = r();
      }
    });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uScale: { value: 600 } },
      vertexShader: `attribute float aPh; uniform float uT, uScale; varying float vA;
        void main(){ vec3 p = position; float t = fract(uT * 0.08 + aPh); p.y += t * 1.2; p.x += sin(uT * 0.5 + aPh * 20.0) * 0.3;
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = min(uScale * 1.1 / -mv.z, 220.0); gl_Position = projectionMatrix * mv; vA = sin(t * 3.14159) * smoothstep(0.5, 3.0, -mv.z); }`,
      fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(1.0, 0.98, 0.95, vA * 0.16 * smoothstep(0.5, 0.0, d)); }` });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; this.add(this.dyn(pts)); this.disposables.push(pts);
    this.fogU = mat.uniforms;
  }
  inFog(p) { return this.fogZones.some(f => Math.hypot(p.x - f.x, p.z - f.z) < f.r && p.y < this.ground(f.x, f.z) + f.h + 1); }

  buildSurveys() {
    const B = R7.board, T = this.towerTop;
    const lm = {
      tafel: { name: 'Anzeigetafel', x: B.x, z: -10, y: this.boardTop + 1 },
      dach: { name: 'Firststeg der Halle', x: 0, z: -10, y: this.ridgeY + 1 },
      turm: { name: 'Uhrturm über den Fluren', x: T.x, z: T.z, y: T.y + 1 },
      saal: { name: 'Speisesaal', x: 66, z: -20, y: this.saalRoof + 1 },
      teich: { name: 'Insel im Gartenteich', x: R7.garden.x, z: R7.garden.z, y: 4 },
      steg: { name: 'Leuchtboje am Steg', x: this.pier.end.x, z: this.pier.end.z, y: this.pier.deckY + 4 },
    };
    buildSurvey(this, { id: 'dach', name: 'Firststeg', x: 26, z: -10, y: this.ridgeY, radius: 150, pillar: false, landmarks: [lm.tafel, lm.turm, lm.teich, lm.steg] });
    buildSurvey(this, { id: 'tafel', name: 'Auf der Anzeigetafel', x: B.x - 0.4, z: -16, y: this.boardTop, radius: 130, pillar: false, landmarks: [lm.dach, lm.turm, lm.saal] });
    buildSurvey(this, { id: 'uhrturm', name: 'Uhrturm', x: T.x, z: T.z, y: T.y, radius: 130, pillar: false, landmarks: [lm.dach, lm.tafel, lm.steg] });
    // Faden-Anker: Galerie ↔ Anzeigetafel, Galerie ↔ Firststeg
    buildAnchor(this, { id: 'tafel', a: { x: -31.5, z: 8.6, y: this.galleryY }, b: { x: B.x - 0.4, z: -1.4, y: this.boardTop }, name: 'Ring an der Galerie' });
    buildAnchor(this, { id: 'dach', a: { x: 22.5, z: 8.6, y: this.galleryY }, b: { x: 22.5, z: -10, y: this.ridgeY }, name: 'Ring zum Dach' });
  }

  // ================================================================ fortlaufend
  tick(dt, t, cam, pl) {
    if (!this.live) return;
    const g = this.game, P = g.player, q = g.quests, S = this.save;
    this.fogU.uT.value = t; this.fogU.uScale.value = innerHeight * g.pipeline.pixelRatio;
    for (const s of this.sheets) s.rotation.y = Math.sin(t * 0.8 + s.position.x) * 0.25;
    // Nebel macht durchsichtig
    if (!P.ghost && g.state === 'play') {
      if (this.inFog(pl.position)) { P.fade = Math.min(1, P.fade + dt / FOG_FILL); if (P.fade >= 1) g.setGhost(true); }
      else P.fade = Math.max(0, P.fade - dt * 0.6);
      P.model.setGhost(P.fade * 0.6);
    }
    // Pflegerin hält Sichtbare auf
    const Sa = R7.saal;
    if (!P.ghost && Math.hypot(pl.position.x - Sa.part, pl.position.z - Sa.door) < 1.3 && t > (this._nurseT || 0)) { this._nurseT = t + 6; g.hud.subtitle('Pflegerin', 'Nur für Personal. Wer sichtbar ist, wartet bitte draußen.', 3); }
    // Die alte Dame wird mit jedem Buchstaben deutlicher
    const n = Object.keys(S.glyphs).length, op = n >= 4 || q.reached('r7_main', 'board') ? 1 : 0.14 + n * 0.16;
    for (const m of this.ladyMats) m.opacity = damp(m.opacity, op, 2, dt);
    // Labyrinth: eigener Faden und Flure, die sich wiederholen
    if (this.inMaze(pl.position)) {
      const last = this.crumbs[this.crumbs.length - 1];
      if (!last || last.distanceTo(pl.position) > 0.7) {
        this.crumbs.push(pl.position.clone()); if (this.crumbs.length > 1100) this.crumbs.shift();
        if (g.save.data.tools.thread) { const a = this.ownLine.geometry.attributes.position; this.crumbs.forEach((c, i) => a.setXYZ(i, c.x, c.y + 0.08, c.z)); a.needsUpdate = true; this.ownLine.geometry.setDrawRange(0, this.crumbs.length); }
      }
      for (const w of this.wrong) {
        if (pl.position.x < w.x && pl.position.x > w.x - 4 && Math.abs(pl.position.z - w.z) < 1.0) { this.loopBack(); break; }
      }
    } else if (this.crumbs.length && pl.position.x > R7.maze.x0 + 1) { this.crumbs = []; this.ownLine.geometry.setDrawRange(0, 0); }
    // Kellner folgt bis zur Tür des Speisesaals
    if (this.waiter.follow && g.state === 'play' && Math.hypot(this.waiter.pos.x - (Sa.x0 - 1.5), this.waiter.pos.z - Sa.door) < 4) {
      this.waiter.follow = null; this.waiter.trail = []; S.waiterHome = true;
      this.waiter.walkTo = { x: 56, z: Sa.door };
      q.finish('r7_waiter', true); g.save.data.sand += 8;
      g.toast(`Erledigt: ${q.def('r7_waiter').title}`, 'Schlafsand +8', 5); g.persist();
    }
  }
  loopBack() {
    const g = this.game, P = g.player, Mz = R7.maze;
    const fade = document.getElementById('fade');
    fade.style.background = '#fbf6ea'; fade.style.transition = 'opacity .1s'; fade.classList.add('on');
    this.loops = (this.loops || 0) + 1;
    const doIt = () => {
      P.position.set(Mz.x0 - 1.5, this.gy, Mz.z); P.vel.set(0, 0, 0); P.lastSafe.copy(P.position);
      this.crumbs = []; this.ownLine.geometry.setDrawRange(0, 0);
      g.cameraRig.target.copy(P.position).y += 1.5;
      fade.classList.remove('on'); setTimeout(() => { fade.style.background = ''; fade.style.transition = ''; }, 300);
    };
    if (g.state === 'play' && !window.__simActive) setTimeout(doIt, 110); else doIt();
    g.audio.play('tick');
    if (this.loops === 1 || this.loops % 4 === 0) g.toast('Der Flur ist derselbe wie vorhin.', g.save.data.tools.thread ? 'Folge dem alten roten Faden am Boden. Er zeigt, wo jemand schon einmal durchgekommen ist.' : 'Die Flure wiederholen sich. Ohne Faden findet man hier nicht durch.', 5);
  }

  onEnter() {
    const g = this.game;
    this.live = true;
    g.hour = 15.4;
    g.atmos.mod = MOD; g.atmos.envHour = -99;
    const F = g.pipeline.finish.uniforms;
    F.uSat.value = 0.82; F.uShadowTint.value.setRGB(1.02, 0.98, 0.94); F.uHighTint.value.setRGB(1.1, 1.04, 0.92);
    if (g.quests.reached('r7_main', 'visit') && this.anke.hidden) { this.anke.hidden = false; const v = this.visitSpot(); this.anke.pos.set(v.x, this.ground(v.x, v.z), v.z); }
  }
  dispose() {
    if (this.hourBefore != null) { this.game.hour = this.hourBefore; this.game.atmos.envHour = -99; }
    this.game.setGhost(false, true);
    super.dispose();
  }
}

// ---------------- Modelle ----------------
// Flache Figur aus Scherenschnitt (Geometrie für die vielen Gäste)
function paperGeometry(r) {
  const s = new THREE.Shape();
  const w = 0.22 + r() * 0.08, hh = 1.05 + r() * 0.15;
  s.moveTo(-w, 0); s.lineTo(-w * 0.9, hh * 0.55); s.lineTo(-w * 1.2, hh * 0.78); s.lineTo(-0.07, hh * 0.86); s.lineTo(0.07, hh * 0.86); s.lineTo(w * 1.2, hh * 0.78); s.lineTo(w * 0.9, hh * 0.55); s.lineTo(w, 0); s.lineTo(-w, 0);
  const head = new THREE.Shape(); head.absarc(0, hh + 0.1, 0.12, 0, TAU, false);
  const g1 = new THREE.ShapeGeometry(s), g2 = new THREE.ShapeGeometry(head);
  const g = mergeGeometries([g1, g2]); g.translate(0, 0.42, 0);
  return g;
}
function paperModel(M, tall = false) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const r = rng(tall ? 5 : Math.floor(Math.random() * 1000));
  const m = new THREE.Mesh(paperGeometry(r), M.paper); m.castShadow = true; if (tall) m.position.y = -0.42; body.add(m);
  if (tall) { const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 14), M.paper); tray.position.set(0.32, 1.05, 0); body.add(tray); }
  const head = new THREE.Group(); head.position.y = 1.5; body.add(head);
  return { root, body, head };
}
function clockModel(M, mats) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const caseM = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.2, 0.45), mats.woodDark); caseM.position.y = 1.1; caseM.castShadow = true; body.add(caseM);
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.15, 0.55), mats.woodDark); top.position.y = 2.25; body.add(top);
  const head = new THREE.Group(); head.position.set(0, 1.8, 0.23); body.add(head);
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.03, 24), M.cream); face.rotation.x = Math.PI / 2; head.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 24), M.brass); head.add(rim);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.9), mats.glass); win.position.set(0, 0.95, 0.231); body.add(win);
  const pendulum = new THREE.Group(); pendulum.position.set(0, 1.4, 0.18); body.add(pendulum);
  const rod = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.6, 0.02), M.brass); rod.position.y = -0.3; pendulum.add(rod);
  const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 14), M.brass); bob.rotation.x = Math.PI / 2; bob.position.y = -0.62; pendulum.add(bob);
  return { root, body, head, pendulum };
}
// Kinderzeichnung: Inseln, Leuchtturm, Schiff, Wachsmalstift
function drawingTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 180;
  const x = c.getContext('2d');
  x.fillStyle = '#f6efe0'; x.fillRect(0, 0, 256, 180);
  x.fillStyle = '#7ab0e0'; x.fillRect(6, 6, 244, 168);
  const isl = [[60, 60, 26], [190, 50, 20], [70, 130, 22], [180, 130, 28], [128, 92, 16]];
  x.fillStyle = '#e8c060'; for (const [a, b, r] of isl) { x.beginPath(); x.arc(a, b, r, 0, 6.3); x.fill(); }
  x.fillStyle = '#d03030'; x.fillRect(124, 66, 8, 22); x.fillStyle = '#fff0a0'; x.beginPath(); x.moveTo(132, 70); x.lineTo(250, 40); x.lineTo(250, 90); x.fill();
  x.strokeStyle = '#303030'; x.lineWidth = 2; x.beginPath(); x.arc(30, 150, 14, 0, 6.3); x.stroke(); x.beginPath(); x.moveTo(30, 132); x.lineTo(30, 168); x.moveTo(12, 150); x.lineTo(48, 150); x.stroke();
  x.fillStyle = '#303030'; x.font = 'bold 18px Georgia'; x.fillText('MIRA', 196, 172);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
