// Szenen-Regionen des Finales: der Lampenraum oben im Leuchtturm, die echte Welt (Zimmer im Pflegeheim)
// und das versunkene Hotel Nachtrand. Sie haben keinen Steg und kein Muschelhorn; man betritt sie nur über das Finale
// bzw. über den Tintenfleck auf der Leuchtturm-Insel.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Region, V3 } from './region.js';
import { makeFerry, buildItem } from './kit.js';
import { NPC, humanoid, girlModel } from '../actors/npc.js';
import { rng, clamp, damp, lerp } from '../core/math.js';

const TAU = Math.PI * 2;
const tinyLayout = (id, name, extra = {}) => ({
  id, name, seed: 900 + id.length, radius: 18,
  coast: { steep: 6, gentle: 8, warp: 2, lobes: 1 }, base: { h: 0, amp: 0.05, amp2: 0, freq: 0.03 },
  cliffRise: 0, cliffRidge: 0, terrace: 0, isles: [], forests: [], trees: { groves: 0 }, flowers: 0, rockiness: 0, solitary: [], keepClear: [], noGrass: [], paths: [],
  ...extra,
});
const fakePier = (x, z, yaw) => ({ start: V3(x, 0, z), end: V3(x, 0, z), yaw, deckY: 1.5, dir: V3(Math.sin(yaw), 0, Math.cos(yaw)), len: 1, toW: (a, b) => V3(x + a, 0, z + b) });

// ================================================================ Der Lampenraum
export const LAMP_LAYOUT = tinyLayout('lampe', 'Lampenraum', { rects: [{ x0: -12, z0: -12, x1: 12, z1: 12, h: 2, edge: 6, clear: true }] });
export class Lampenraum extends Region {
  constructor(game) { super(game, LAMP_LAYOUT); this.scene = true; this.noHorn = true; this.alwaysStars = true; this.music = 'lampe'; this.hourBefore = game.hour; }
  populate() {
    const g = this.game, Y = 40, M = this.mats;
    this.floorY = Y;
    this.pier = fakePier(0, 4, 0);
    const white = new THREE.MeshStandardMaterial({ color: 0xeae4d8, roughness: 0.85 }), red = new THREE.MeshStandardMaterial({ color: 0x9a3a2c, roughness: 0.85 });
    // Turmschaft (rot-weiß) bis zum Lampenraum
    for (let k = 0; k < 8; k++) { const s = this.mesh(new THREE.CylinderGeometry(5.6 - k * 0.12, 5.7 - k * 0.12, 4.75, 24, 1, true), k % 2 ? red : white); s.position.set(0, 2 + k * 4.75 + 2.37, 0); }
    // Boden, Glaswand, Dach
    this.mesh(new THREE.CylinderGeometry(7.2, 6.6, 0.5, 32), M.iron).position.set(0, Y - 0.25, 0);
    this.cyl(0, 0, 7.2, Y - 3, Y, 'stone', true);
    const glass = this.mesh(new THREE.CylinderGeometry(6.4, 6.4, 4.2, 32, 1, true), M.glass, { shadow: false }); glass.position.set(0, Y + 2.1, 0);
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, x = Math.cos(a) * 6.4, z = Math.sin(a) * 6.4; this.box(x, z, 0.9, 0.15, Y, Y + 4.2, -a + Math.PI / 2, 'glass'); }
    const frame = []; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, p = new THREE.BoxGeometry(0.12, 4.2, 0.12); p.translate(Math.cos(a) * 6.4, Y + 2.1, Math.sin(a) * 6.4); frame.push(p); }
    this.mesh(mergeGeometries(frame), M.iron);
    const roof = this.mesh(new THREE.ConeGeometry(7.4, 3.2, 32), red); roof.position.set(0, Y + 5.8, 0);
    // Die Lampe (Linse) in der Mitte
    const ped = this.mesh(new THREE.CylinderGeometry(0.6, 0.9, 1.2, 16), M.brass); ped.position.set(0, Y + 0.6, 0); this.cyl(0, 0, 0.9, Y, Y + 1.2, 'stone');
    this.lensMat = new THREE.MeshStandardMaterial({ color: 0xfff4d8, emissive: 0xfff0c0, emissiveIntensity: 0.3, roughness: 0.05, transparent: true, opacity: 0.92 });
    const lens = this.mesh(new THREE.SphereGeometry(1.05, 24, 16), this.lensMat, { shadow: false }); lens.position.set(0, Y + 2.1, 0); this.lens = this.dyn(lens);
    this.lampPos = V3(0, Y + 2.1, 0);
    this.light(this.lampPos.clone(), 0xfff0c0, () => 2 + this.lensMat.emissiveIntensity * 2.5, 30);
    // Strahl (für das Ende „Das Licht“)
    this.beamMat = new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const bg = new THREE.ConeGeometry(16, 320, 24, 1, true); bg.translate(0, -160, 0); bg.rotateZ(Math.PI / 2);
    this.beam = this.dyn(new THREE.Mesh(bg, this.beamMat)); this.beam.position.copy(this.lampPos); this.beam.frustumCulled = false; this.add(this.beam);
    // Kartentisch mit der Karte
    this.bx(3.4, 0, 1.6, 2.4, Y, Y + 0.95, M.woodDark);
    this.mapCanvas = document.createElement('canvas'); this.mapCanvas.width = 512; this.mapCanvas.height = 384;
    this.mapTex = new THREE.CanvasTexture(this.mapCanvas); this.mapTex.colorSpace = THREE.SRGBColorSpace;
    const mp = this.dyn(this.mesh(new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshStandardMaterial({ map: this.mapTex, roughness: 0.9, emissive: 0x403020, emissiveIntensity: 0.25 }), { shadow: false }));
    mp.rotation.x = -Math.PI / 2; mp.rotation.z = Math.PI / 2; mp.position.set(3.4, Y + 0.97, 0); this.mapMesh = mp;
    this.drawMap(0);
    // Luke zurück in den Turm
    const hatch = this.mesh(new THREE.BoxGeometry(1.3, 0.06, 1.3), M.woodDark); hatch.position.set(-4.2, Y + 0.03, -2.2);
    this.interact({ id: 'luke', pos: V3(-4.2, Y + 0.5, -2.2), radius: 1.8, label: () => 'Durch die Luke wieder hinunter', action: gm => gm.finale.descend() });
    this.interact({ id: 'kartentisch', pos: V3(3.4, Y + 1, 0), radius: 2.2, label: () => 'Der Kartentisch: deine Karte', action: gm => gm.finale.choose() });
    // Figuren
    const fm = ferrymanFigure(M);
    this.henrik = new NPC(this, { id: 'henrik_l', name: 'Henrik', model: fm, x: -3.2, z: 2.4, yaw: 1.9, voice: 'low', radius: 2.4, talk: (gg, n) => gg.talk('henrik_lampe', n) });
    this.henrik.pos.y = Y; this.henrik.fixedYaw = true;
    const gm = girlModel(); gm.hood.visible = false;
    this.girl = new NPC(this, { id: 'radiererin_l', name: 'der Radiererin', model: gm, x: 3.9, z: -1.6, yaw: -1.6, voice: 'high', radius: 2.2, talk: (gg, n) => gg.talk('radiererin_lampe', n) });
    this.girl.pos.y = Y; this.girl.fixedYaw = true;
    const lm = humanoid({ coat: 0x5a6a7a, dress: true, dressColor: 0x4a5a6a, head: 'round', hat: 'scarf', hunch: 0.3, scale: 0.94 });
    const plan = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.26), new THREE.MeshStandardMaterial({ color: 0xf0e0b0, side: THREE.DoubleSide })); plan.position.set(0, -0.6, 0.15); lm.arms[0].sh.add(plan);
    this.ilse = new NPC(this, { id: 'ilse_l', name: 'der alten Dame', model: lm, x: 2.6, z: 2.8, yaw: -2.3, voice: 'high', radius: 2.2, talk: (gg, n) => gg.talk('ilse_lampe', n) });
    this.ilse.pos.y = Y; this.ilse.fixedYaw = true;
    for (const n of [this.henrik, this.girl, this.ilse]) n.update = wrapY(n, Y);
    // Inseln am Horizont (für die Enden)
    this.islands = [];
    const ids = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8'];
    ids.forEach((rid, i) => {
      const a = i / 8 * TAU + 0.3, r = 230;
      const mat = new THREE.MeshStandardMaterial({ color: 0x1a2030, emissive: 0xfff0c0, emissiveIntensity: 0, roughness: 1, fog: true });
      const isl = this.dyn(this.mesh(new THREE.ConeGeometry(26 + (i % 3) * 8, 14 + (i % 2) * 10, 10, 1), mat, { shadow: false }));
      isl.position.set(Math.cos(a) * r, 2, Math.sin(a) * r); isl.scale.y = 0.6;
      this.islands.push({ m: isl, mat, a, r, rid });
    });
    // Die neue Insel (gemeinsame Karte) und die Fähre
    this.newIsle = this.dyn(this.mesh(new THREE.ConeGeometry(18, 12, 12, 1), new THREE.MeshStandardMaterial({ color: 0xc8a870, emissive: 0xffc080, emissiveIntensity: 0.6 }), { shadow: false }));
    this.newIsle.position.set(-60, -14, -150); this.newIsle.visible = false;
    this.ferry = makeFerry(this); this.add(this.ferry.group); this.ferry.group.visible = false; this.ferry.glow.visible = false;
  }
  // alles auf Anfang (für einen zweiten Blick auf ein anderes Ende)
  reset() {
    const Y = this.floorY;
    this.henrik.hidden = false; this.ferry.group.visible = false; this.ferry.glow.visible = false;
    for (const is of this.islands) { is.m.position.set(Math.cos(is.a) * is.r, 2, Math.sin(is.a) * is.r); is.mat.emissiveIntensity = 0; }
    this.mapMesh.visible = true; this.mapMesh.position.set(3.4, Y + 0.97, 0); this.mapMesh.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
    this.newIsle.visible = false; this.newIsle.position.y = -14;
    this.lensMat.emissiveIntensity = 0.3; this.beamMat.opacity = 0;
    this.ilse.pos.x = 2.6; this.ilse.pos.z = 2.8; this.ilse.yaw = -2.3;
    this.drawMap(0);
  }
  drawMap(k) {
    const c = this.mapCanvas.getContext('2d'), S = this.G;
    c.fillStyle = '#e8dcc0'; c.fillRect(0, 0, 512, 384);
    c.strokeStyle = '#8a6a40'; c.lineWidth = 6; c.strokeRect(8, 8, 496, 368);
    c.fillStyle = '#c8302a'; c.beginPath(); c.arc(256, 192, 12, 0, TAU); c.fill();
    ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8'].forEach((rid, i) => {
      const a = i / 8 * TAU - Math.PI / 2, x = 256 + Math.cos(a) * 140, y = 192 + Math.sin(a) * 118;
      const rel = S.decisions?.[rid] === 'release';
      c.globalAlpha = rel ? 0.35 : 1;
      c.fillStyle = '#b89860'; c.beginPath(); c.ellipse(x, y, 34, 24, a, 0, TAU); c.fill();
      c.strokeStyle = '#4a3a20'; c.lineWidth = 2.5; c.stroke();
      c.globalAlpha = 1;
      c.fillStyle = '#3a2a18'; c.font = '16px Georgia'; c.textAlign = 'center'; c.fillText(rid.toUpperCase(), x, y + 5);
    });
    if (k > 0) {
      // die letzte Insel, Strich für Strich
      const pts = 60, n = Math.floor(pts * clamp(k, 0, 1));
      c.strokeStyle = '#2a1a0a'; c.lineWidth = 3; c.beginPath();
      for (let i = 0; i <= n; i++) { const a = i / pts * TAU, r = 30 + 6 * Math.sin(a * 3) + 4 * Math.sin(a * 5); const x = 400 + Math.cos(a) * r, y = 300 + Math.sin(a) * r * 0.7; i ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke();
      if (k >= 1) { c.fillStyle = '#2a1a0a'; c.font = 'italic 22px Georgia'; c.fillText('Mira', 400, 350); }
    }
    this.mapTex.needsUpdate = true;
  }
  onEnter() {
    const g = this.game;
    g.hour = 23.2; g.atmos.envHour = -99;
    g.atmos.mod = { zen: [0.9, 0.95, 1.1], hor: [0.9, 0.95, 1.1], sun: [1, 1, 1], sunI: 1, hemiI: 1.1, fog: [0.05, 0.07, 0.12], fogK: 0.4, fogD: 0.6, cloud: 0.2, exposure: 0.1 };
  }
  dispose() { this.game.hour = this.hourBefore; this.game.atmos.envHour = -99; super.dispose(); }
  bx(x, z, w, d, y0, y1, mat) { const m = this.mesh(new THREE.BoxGeometry(w, y1 - y0, d), mat); m.position.set(x, (y0 + y1) / 2, z); this.box(x, z, w / 2, d / 2, y0, y1, 0, 'wood'); return m; }
}
function wrapY(n, Y) { const orig = n.update.bind(n); return (...a) => { n.pos.y = Y; return orig(...a); }; }
function ferrymanFigure(M) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const b = new THREE.Mesh(new THREE.ConeGeometry(0.44, 1.7, 10), M.cloak); b.position.y = 0.85; b.castShadow = true; body.add(b);
  const head = new THREE.Group(); head.position.y = 1.78; body.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshStandardMaterial({ color: 0xd8b8a0, roughness: 0.8 })));
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.1, 14), new THREE.MeshStandardMaterial({ color: 0x1a2030 })); cap.position.y = 0.14; head.add(cap);
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.6, 5), M.woodDark); staff.position.set(0.32, 1.3, 0.1); body.add(staff);
  const lan = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), M.glowCold); lan.position.set(0.32, 2.62, 0.1); body.add(lan);
  return { root, body, head };
}

// ================================================================ Die echte Welt: ein Zimmer im Pflegeheim bei Morgengrauen
export const WORLD_LAYOUT = tinyLayout('welt', 'Haus Abendrot', { rects: [{ x0: -14, z0: -14, x1: 14, z1: 14, h: 2, edge: 6, clear: true }] });
export class EchteWelt extends Region {
  constructor(game) { super(game, WORLD_LAYOUT); this.noSea = true; this.scene = true; this.noHorn = true; this.music = 'welt'; this.hourBefore = game.hour; }
  populate() {
    const M = this.mats, y = this.ground(0, 0) + 0.06, W = 5, D = 4.2, H = 2.7;
    this.pier = fakePier(0, 0, 0);
    this.floorY = y;
    const plaster = new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.95 }), floorM = new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 0.7, map: M.wood.map });
    const box = (x, z, w, d, y0, y1, mat, solid = true) => { const m = this.mesh(new THREE.BoxGeometry(w, y1 - y0, d), mat); m.position.set(x, (y0 + y1) / 2, z); if (solid) this.box(x, z, w / 2, d / 2, y0, y1, 0, 'wood'); return m; };
    box(0, 0, W * 2 + 0.4, D * 2 + 0.4, y - 0.3, y, floorM);
    box(0, -D, W * 2, 0.2, y, y + H, plaster); box(0, D, W * 2, 0.2, y, y + H, plaster); box(-W, 0, 0.2, D * 2, y, y + H, plaster);
    // Ostwand mit Fenster (Morgensonne fällt herein)
    box(W, -2.6, 0.2, 3.2, y, y + H, plaster); box(W, 2.6, 0.2, 3.2, y, y + H, plaster); box(W, 0, 0.2, 2.0, y, y + 0.9, plaster); box(W, 0, 0.2, 2.0, y + 2.3, y + H, plaster);
    box(0, 0, W * 2, D * 2, y + H, y + H + 0.2, plaster);
    const sill = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.6 });
    box(W - 0.1, 0, 0.35, 2.1, y + 0.88, y + 0.94, sill, false);
    // Bett mit Ilse, Karte auf der Decke
    box(1.2, -2.6, 2.1, 1.1, y, y + 0.55, new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.8 }));
    box(1.2, -2.6, 2.0, 1.05, y + 0.55, y + 0.7, new THREE.MeshStandardMaterial({ color: 0xb8c8d8, roughness: 1 }), false);
    const pillow = box(0.35, -2.6, 0.45, 0.8, y + 0.7, y + 0.85, new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 1 }), false); void pillow;
    const il = humanoid({ coat: 0xe8e0e0, skin: 0xe0c8b8, hair: 0xd8d8d8, head: 'round', scale: 0.9 });
    il.root.rotation.set(-Math.PI / 2, 0, Math.PI / 2); il.root.position.set(1.95, y + 0.76, -2.6);
    this.add(this.dyn(il.root)); this.ilseModel = il;
    this.mapCanvas = document.createElement('canvas'); this.mapCanvas.width = 512; this.mapCanvas.height = 384;
    this.mapTex = new THREE.CanvasTexture(this.mapCanvas); this.mapTex.colorSpace = THREE.SRGBColorSpace;
    const mp = this.dyn(this.mesh(new THREE.PlaneGeometry(0.6, 0.45), new THREE.MeshStandardMaterial({ map: this.mapTex, roughness: 0.95 }), { shadow: false }));
    mp.rotation.x = -Math.PI / 2; mp.position.set(1.5, y + 0.72, -2.4); this.mapMesh = mp; this.mapHome = mp.position.clone();
    this.drawMap(0);
    // Sessel mit Mira, Bleistift in der Hand
    box(2.6, 0.4, 0.9, 0.9, y, y + 0.45, new THREE.MeshStandardMaterial({ color: 0x5a6a5a, roughness: 0.9 }));
    box(2.6, 0.86, 0.9, 0.2, y + 0.45, y + 1.1, new THREE.MeshStandardMaterial({ color: 0x5a6a5a, roughness: 0.9 }), false);
    const mi = humanoid({ coat: 0x4a5a7a, legs: 0x2a2a3a, skin: 0xe8c8a8, hair: 0x6a4020, scale: 0.92 });
    mi.root.position.set(2.6, y - 0.3, 0.45); mi.root.rotation.y = Math.PI;
    mi.legs.forEach(l => { l.rotation.x = -1.35; }); mi.head.rotation.x = 0.45; mi.head.rotation.z = 0.25;
    const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.17, 6), new THREE.MeshStandardMaterial({ color: 0xe0b040 })); pen.position.set(0, -0.62, 0.05); pen.rotation.x = 1.2; mi.arms[1].sh.add(pen);
    const compass = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.008, 12), this.mats.brass); compass.rotation.x = Math.PI / 2; compass.position.set(0, 0.25, 0.13); mi.torso?.add?.(compass);
    this.add(this.dyn(mi.root)); this.miraModel = mi; this.pen = pen;
    // Nachttisch mit Uhr, Bild an der Wand, Vorhang
    box(1.2, -3.6, 0.5, 0.45, y, y + 0.6, M.woodDark);
    const clock = this.mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 16), new THREE.MeshStandardMaterial({ color: 0xf4f0e6 })); clock.rotation.x = Math.PI / 2; clock.position.set(1.2, y + 0.72, -3.6);
    const pic = this.mesh(new THREE.PlaneGeometry(0.7, 0.5), new THREE.MeshStandardMaterial({ color: 0x6a8aa8, roughness: 0.9 }), { shadow: false }); pic.position.set(-W + 0.12, y + 1.6, -1); pic.rotation.y = Math.PI / 2;
    const cur = this.mesh(new THREE.PlaneGeometry(0.5, 1.6, 4, 4), new THREE.MeshStandardMaterial({ color: 0xd8c8a8, side: THREE.DoubleSide, roughness: 1 }), { shadow: false }); cur.position.set(W - 0.18, y + 1.55, 1.25); cur.rotation.y = Math.PI / 2;
    // Draußen vor dem Fenster: Himmel bei Morgengrauen (Bildfläche)
    const sky = document.createElement('canvas'); sky.width = 4; sky.height = 128; const sc = sky.getContext('2d'); const gr = sc.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#8aa8c8'); gr.addColorStop(0.6, '#f0c8a8'); gr.addColorStop(1, '#ffe8c0'); sc.fillStyle = gr; sc.fillRect(0, 0, 4, 128);
    const skyT = new THREE.CanvasTexture(sky); skyT.colorSpace = THREE.SRGBColorSpace;
    const win = this.mesh(new THREE.PlaneGeometry(2.4, 1.8), new THREE.MeshBasicMaterial({ map: skyT, fog: false }), { shadow: false }); win.position.set(W + 1.5, y + 1.6, 0); win.rotation.y = -Math.PI / 2;
    this.light(V3(W - 0.6, y + 1.7, 0), 0xffe0c0, () => 2.4, 9);
    this.light(V3(-2, y + 2.2, 1), 0xdde4f0, () => 0.9, 10);
    this.eye = V3(-1.4, y, 1.8);
  }
  drawMap(k, folded = false) {
    const c = this.mapCanvas.getContext('2d');
    c.fillStyle = '#f2ead8'; c.fillRect(0, 0, 512, 384);
    c.strokeStyle = '#3a3a3a'; c.lineWidth = 2;
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - Math.PI / 2, x = 256 + Math.cos(a) * 150, y = 192 + Math.sin(a) * 120; c.beginPath(); c.ellipse(x, y, 32, 22, a, 0, TAU); c.stroke(); }
    c.beginPath(); c.arc(256, 192, 10, 0, TAU); c.stroke();
    c.font = '14px Georgia'; c.fillStyle = '#3a3a3a'; c.fillText('N', 470, 40); c.beginPath(); c.moveTo(474, 46); c.lineTo(474, 80); c.stroke();
    if (k > 0) {
      c.strokeStyle = '#1a1a1a'; c.lineWidth = 2.5; c.beginPath();
      const n = Math.floor(50 * clamp(k, 0, 1));
      for (let i = 0; i <= n; i++) { const a = i / 50 * TAU, r = 22 + 4 * Math.sin(a * 3); const x = 410 + Math.cos(a) * r, y = 310 + Math.sin(a) * r * 0.7; i ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke();
      if (k >= 1) { c.fillStyle = '#1a1a1a'; c.font = 'italic 20px Georgia'; c.fillText('Mira', 392, 356); }
    }
    void folded;
    this.mapTex.needsUpdate = true;
  }
  onEnter() {
    const g = this.game;
    g.hour = 6.4; g.atmos.envHour = -99;
    g.atmos.mod = { zen: [1, 1, 1], hor: [1, 1, 1], sun: [1.1, 1.0, 0.92], sunI: 1.4, hemiI: 1.0, fog: [0.9, 0.86, 0.8], fogK: 0, fogD: 0.01, cloud: 0, exposure: 0.2 };
    // Ohne Nachbearbeitung: kein Bloom, kein Korn, keine Vignette, neutrale Farben
    const P = g.pipeline, F = P.finish.uniforms;
    this.saved = { bloom: P.bloom.enabled, grain: F.uGrain.value, vig: F.uVignette.value, aberr: F.uAberr.value };
    P.bloom.enabled = false; F.uGrain.value = 0; F.uVignette.value = 0; F.uAberr.value = 0; F.uSat.value = 1;
    F.uShadowTint.value.setRGB(1, 1, 1); F.uHighTint.value.setRGB(1, 1, 1);
    g.ocean.mesh.visible = false;
  }
  dispose() {
    const g = this.game, P = g.pipeline, F = P.finish.uniforms, s = this.saved;
    if (s) { P.bloom.enabled = s.bloom; F.uGrain.value = s.grain; F.uVignette.value = s.vig; F.uAberr.value = s.aberr; }
    g.ocean.mesh.visible = true;
    g.hour = this.hourBefore; g.atmos.envHour = -99;
    super.dispose();
  }
}

// ================================================================ Das versunkene Hotel Nachtrand
export const HOTEL_LAYOUT = tinyLayout('hotel', 'Hotel Nachtrand', { rects: [{ x0: -16, z0: -16, x1: 16, z1: 16, h: 1, edge: 6, clear: true }] });
export class Hotel extends Region {
  constructor(game) { super(game, HOTEL_LAYOUT); this.noSea = true; this.scene = true; this.noHorn = true; this.music = 'hotel'; this.hourBefore = game.hour; }
  populate() {
    const M = this.mats, y = this.ground(0, 0) + 0.06, W = 7, D = 6, H = 4.2;
    this.pier = fakePier(0, 4, Math.PI);
    this.floorY = y;
    const wall = new THREE.MeshStandardMaterial({ color: 0x3a4a3a, roughness: 0.8 }), trim = M.brass;
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? '#d8d0c0' : '#2a2a2a'; c.fillRect(i * 16, j * 16, 16, 16); }
    const ft = new THREE.CanvasTexture(cv); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(6, 5); ft.colorSpace = THREE.SRGBColorSpace;
    const box = (x, z, w, d, y0, y1, mat, solid = true) => { const m = this.mesh(new THREE.BoxGeometry(w, y1 - y0, d), mat); m.position.set(x, (y0 + y1) / 2, z); if (solid) this.box(x, z, w / 2, d / 2, y0, y1, 0, 'wood'); return m; };
    box(0, 0, W * 2 + 0.4, D * 2 + 0.4, y - 0.3, y, new THREE.MeshStandardMaterial({ map: ft, roughness: 0.4 }));
    box(0, -D, W * 2, 0.3, y, y + H, wall); box(-W, 0, 0.3, D * 2, y, y + H, wall); box(W, 0, 0.3, D * 2, y, y + H, wall);
    box(-4.2, D, 5.6, 0.3, y, y + H, wall); box(4.2, D, 5.6, 0.3, y, y + H, wall); box(0, D, 2.8, 0.3, y + 3, y + H, wall);
    box(0, 0, W * 2, D * 2, y + H, y + H + 0.3, wall);
    // Rezeption mit Portiersglocke, Schlüsselbrett, Uhr
    box(0, -3.6, 4.4, 0.9, y, y + 1.1, M.woodDark);
    const bell = this.mesh(new THREE.SphereGeometry(0.12, 14, 8, 0, TAU, 0, Math.PI / 2), trim); bell.position.set(0.8, y + 1.1, -3.4);
    this.interact({ id: 'glocke', pos: V3(0.8, y + 1.1, -3.4), radius: 1.8, label: () => 'Portiersglocke', action: g => { g.audio.play('bell', { f: 1320 }); g.hud.subtitle('', '(Ping. Irgendwo über dem Wasser antwortet eine Möwe.)', 3, true); } });
    const keys = this.mesh(new THREE.BoxGeometry(2.4, 1.4, 0.08), M.woodDark); keys.position.set(0, y + 2.4, -D + 0.2);
    for (let k = 0; k < 13; k++) { const kk = this.mesh(new THREE.BoxGeometry(0.06, 0.2, 0.03), trim); kk.position.set(-1 + (k % 7) * 0.33, y + 2.6 - Math.floor(k / 7) * 0.5, -D + 0.26); }
    const clock = this.mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 24), new THREE.MeshStandardMaterial({ color: 0xf0e8d0 })); clock.rotation.x = Math.PI / 2; clock.position.set(-3.6, y + 3, -D + 0.2);
    const hand = this.dyn(this.mesh(new THREE.BoxGeometry(0.03, 0.4, 0.02).translate(0, 0.18, 0), M.iron)); hand.position.set(-3.6, y + 3, -D + 0.26);
    this.updaters.push((dt, t) => { hand.rotation.z = -t * 0.05; });
    // Kronleuchter, Sessel, Treppe ins Nichts
    const ch = this.mesh(new THREE.TorusGeometry(0.9, 0.05, 6, 24), trim); ch.rotation.x = Math.PI / 2; ch.position.set(0, y + 3.4, 0);
    this.light(V3(0, y + 3.2, 0), 0xffe0b0, () => 3, 14);
    box(-4.6, 1.5, 1.0, 1.0, y, y + 0.5, new THREE.MeshStandardMaterial({ color: 0x6a2a2a, roughness: 0.8 }));
    box(4.6, 1.5, 1.0, 1.0, y, y + 0.5, new THREE.MeshStandardMaterial({ color: 0x6a2a2a, roughness: 0.8 }));
    // Die Postkarte
    buildItem(this, { id: 'postkarte', x: -0.8, z: -3.4, y: y + 1.1, shape: 'paper', glow: 0xffe8c0, kind: 'quest', label: 'Postkarte aufheben', taken: () => !!this.G.flags.postcard,
      onTake: g => { g.save.data.flags.postcard = true; g.audio.play('paper'); g.openPanel(); g.menus.showPaper('Eine Postkarte', 'Vorne ein Leuchtturm im Abendlicht. Hinten, in einer Handschrift, die du kennst und nicht kennst: „Für Mira, vom Hotel Nachtrand.“', 'Mehr steht nicht darauf.'); g.persist(); } });
    // Blasen
    const N = 300, pos = new Float32Array(N * 3), r = rng(13);
    for (let i = 0; i < N; i++) pos.set([r.range(-W, W), y + r.range(0, H), r.range(-D, D)], i * 3);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.bubbles = this.dyn(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xc8e8ff, size: 0.05, transparent: true, opacity: 0.7, depthWrite: false })));
    this.bubbles.frustumCulled = false; this.add(this.bubbles);
    this.updaters.push((dt) => { const a = geo.attributes.position; for (let i = 0; i < N; i++) { let yy = a.getY(i) + dt * (0.3 + (i % 5) * 0.1); if (yy > y + H) yy = y; a.setY(i, yy); } a.needsUpdate = true; });
    // Auftauchen
    this.interact({ id: 'auftauchen', pos: V3(0, y + 1, D - 0.4), radius: 1.8, label: () => 'Auftauchen', action: g => g.finale.leaveHotel() });
  }
  onEnter() {
    const g = this.game;
    g.hour = 13; g.atmos.envHour = -99;
    g.atmos.mod = { zen: [0.4, 0.7, 1.0], hor: [0.3, 0.6, 0.9], sun: [0.5, 0.8, 1.0], sunI: 0.4, hemiI: 0.9, fog: [0.05, 0.22, 0.32], fogK: 1, fogD: 3, cloud: 0, exposure: -0.1 };
    const F = g.pipeline.finish.uniforms; F.uShadowTint.value.setRGB(0.8, 0.95, 1.15); F.uHighTint.value.setRGB(0.9, 1.05, 1.1); F.uSat.value = 0.9;
    g.ocean.mesh.visible = false;
  }
  dispose() { this.game.ocean.mesh.visible = true; this.game.hour = this.hourBefore; this.game.atmos.envHour = -99; super.dispose(); }
}
void damp; void lerp;
