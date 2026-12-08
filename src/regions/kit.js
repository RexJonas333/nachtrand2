// Baukasten für alle Regionen: Materialien, Steg mit Fährmann, Leuchtfeuer, Vermessungspunkte, Leitern,
// Fundstücke, Schlafsand, Geheimnis-Zeichen. Jede Funktion bekommt die Region (R) und legt dort Meshes,
// Kollision, Interaktionen und Lichter an.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from '../core/math.js';
import { skyUniforms } from '../world/sky.js';
import { buildPrintSpot } from '../systems/stamp.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function glowTexture() {
  const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'), grd = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.25, 'rgba(255,220,160,0.7)'); grd.addColorStop(1, 'rgba(255,160,60,0)');
  g.fillStyle = grd; g.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function makeMaterials(tex) {
  return {
    wood: new THREE.MeshStandardMaterial({ map: tex.wood, roughness: 0.85 }),
    woodDark: new THREE.MeshStandardMaterial({ map: tex.wood, roughness: 0.9, color: 0x6a5a4c }),
    woodPaint: new THREE.MeshStandardMaterial({ map: tex.wood, roughness: 0.75, color: 0xb9c4c8 }),
    stone: new THREE.MeshStandardMaterial({ map: tex.rock, roughness: 0.92, color: 0xd8d0c4 }),
    plaster: new THREE.MeshStandardMaterial({ color: 0xe6ddc9, roughness: 0.95 }),
    brick: new THREE.MeshStandardMaterial({ map: tex.rock, roughness: 0.9, color: 0xb0624a }),
    roof: new THREE.MeshStandardMaterial({ map: tex.wood, roughness: 0.85, color: 0x7a3a2a }),
    thatch: new THREE.MeshStandardMaterial({ map: tex.sand, roughness: 1, color: 0xc8a860 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x2a2624, roughness: 0.55, metalness: 0.8 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc89a52, roughness: 0.32, metalness: 1.0 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xcfe6ef, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.25, depthWrite: false }),
    rope: new THREE.MeshStandardMaterial({ color: 0xb8a684, roughness: 1 }),
    cloak: new THREE.MeshStandardMaterial({ color: 0x1b1a22, roughness: 0.95 }),
    cloth: new THREE.MeshStandardMaterial({ map: tex.linen, roughness: 0.9, side: THREE.DoubleSide }),
    paper: new THREE.MeshStandardMaterial({ color: 0xe9dcc0, roughness: 0.95 }),
    ember: new THREE.MeshStandardMaterial({ color: 0x331a08, emissive: 0xff7a20, emissiveIntensity: 0, roughness: 0.6 }),
    glowWarm: new THREE.MeshStandardMaterial({ color: 0x302010, emissive: 0xffc070, emissiveIntensity: 2.2 }),
    glowCold: new THREE.MeshStandardMaterial({ color: 0x101820, emissive: 0x9fd8ff, emissiveIntensity: 2.0 }),
    windowLit: new THREE.MeshStandardMaterial({ color: 0x202020, emissive: 0xffc878, emissiveIntensity: 0 }),
    grey: new THREE.MeshStandardMaterial({ color: 0x8a8a8a, roughness: 1 }),
  };
}

const sharedGeo = {};
function geo(key, make) { return sharedGeo[key] || (sharedGeo[key] = make()); }

// ------------------------------------------------------------------ Steg und Fährmann
export function buildPier(R, { x, angle, len = 40, width = 3.2, deckY = 1.55, scan = -60 }) {
  const dir = V3(Math.cos(angle), 0, Math.sin(angle));
  // Küste entlang der Richtung suchen
  let s0 = 20;
  for (let s = Math.min(-120, scan); s < 260; s += 0.5) { const px = x + dir.x * s, pz = dir.z * s; if (R.ground(px, pz) < 1.2 && s > scan) { s0 = s - 2.5; break; } }
  // Startpunkt: Linie geht durch (x, 0) in Richtung dir; s ist Abstand entlang dir vom Punkt (x, 0)
  const origin = V3(x + dir.x * s0, 0, dir.z * s0);
  const yaw = Math.PI / 2 - angle;
  const toW = (lx, lz) => V3(origin.x + Math.cos(yaw) * lx + Math.sin(yaw) * lz, 0, origin.z - Math.sin(yaw) * lx + Math.cos(yaw) * lz);
  const planks = [], posts = [];
  const r = rng(8);
  for (let z = 0; z < len; z += 0.34) {
    const g = new THREE.BoxGeometry(width + r.range(-0.1, 0.1), 0.08, 0.3);
    g.rotateY(r.range(-0.02, 0.02)); g.translate(r.range(-0.05, 0.05), deckY - 0.04, z); planks.push(g);
  }
  for (let z = 0; z <= len; z += 4) {
    const b = new THREE.BoxGeometry(width + 0.6, 0.22, 0.22); b.translate(0, deckY - 0.2, z); planks.push(b);
    for (const s of [-1, 1]) {
      const g = new THREE.CylinderGeometry(0.16, 0.18, 6, 8); g.translate(s * (width / 2 + 0.05), deckY - 2.1, z); posts.push(g);
      if (z % 8 === 0 && z > 0) { const rail = new THREE.CylinderGeometry(0.05, 0.05, 8, 6); rail.rotateX(Math.PI / 2); rail.translate(s * (width / 2 + 0.05), deckY + 0.9, z - 4); posts.push(rail); }
    }
  }
  const deck = new THREE.Group();
  deck.add(new THREE.Mesh(mergeGeometries(planks), R.mats.wood), new THREE.Mesh(mergeGeometries(posts), R.mats.woodDark));
  deck.children.forEach(m => { m.castShadow = m.receiveShadow = true; });
  deck.position.copy(origin); deck.rotation.y = yaw;
  R.add(deck);
  const mid = toW(0, len / 2);
  R.box(mid.x, mid.z, width / 2, len / 2 + 0.2, -6, deckY, yaw, 'wood');
  // Rampe vom Ufer
  const rs = toW(0, -1.6), by = R.ground(toW(0, -3.2).x, toW(0, -3.2).z);
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(width, 0.1, 3.4), R.mats.wood);
  ramp.position.set(rs.x, (deckY + by) / 2 - 0.05, rs.z); ramp.rotation.set(0, yaw, 0, 'YXZ'); ramp.rotateX(-Math.atan2(deckY - by, 3.2));
  ramp.castShadow = ramp.receiveShadow = true; R.add(ramp);
  R.colliders.push({ type: 'ramp', x: rs.x, z: rs.z, hx: width / 2, hz: 1.6, yA: by, yB: deckY, yaw, mat: 'wood' });
  // Leuchtboje am Stegende: von überall in der Region sichtbar
  const lp = toW(1.3, len - 1);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.4, 6), R.mats.iron); pole.position.set(lp.x, deckY + 1.7, lp.z); R.add(pole);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), R.mats.glowCold); lamp.position.set(lp.x, deckY + 3.5, lp.z); R.add(lamp);
  const halo = R.sprite(lamp.position, 3.2, 0x9fd8ff, 0.8);
  R.light(lamp.position.clone(), 0x9fd8ff, () => 6, 20);
  R.updaters.push((dt, t) => { halo.material.opacity = 0.55 + 0.25 * Math.sin(t * 1.4); });

  const pier = { origin, dir, yaw, len, deckY, start: toW(0, -4.5), end: toW(0, len - 3), toW };
  pier.start.y = R.ground(pier.start.x, pier.start.z);
  // Fährmann im Boot neben dem Stegende
  const boat = makeFerry(R);
  const bp = toW(-3.4, len - 5);
  boat.group.position.set(bp.x, 0, bp.z); boat.group.rotation.y = yaw;
  R.add(boat.group);
  R.updaters.push((dt, t) => {
    boat.group.position.y = R.game.ocean.heightAt(boat.group.position.x, boat.group.position.z, t) + 0.15;
    boat.group.rotation.z = Math.sin(t * 0.9) * 0.04;
    boat.lantern.getWorldPosition(boat.glow.position);
    boat.glow.material.opacity = 0.45 + 0.1 * Math.sin(t * 3.0);
  });
  pier.boat = boat;
  R.interact({
    id: 'faehrmann', pos: toW(-1.4, len - 5).setY(deckY + 0.8), radius: 3.2,
    label: () => 'Mit dem Fährmann sprechen',
    action: g => g.talkFerryman(),
  });
  R.marker({ id: 'steg', x: pier.start.x, z: pier.start.z, color: '#7fb6e0', name: 'Steg' });
  R.pier = pier;
  return pier;
}

export function makeFerry(R) {
  const g = new THREE.Group(); g.userData.dyn = true;
  const hull = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); hull.scale(0.95, 0.55, 2.5);
  const hm = new THREE.Mesh(hull, R.mats.woodDark); hm.castShadow = true; g.add(hm);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 24), R.mats.wood); rim.scale.set(0.95, 2.5, 1); rim.rotation.x = Math.PI / 2; g.add(rim);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.06, 0.35), R.mats.wood); seat.position.set(0, -0.05, -0.3); g.add(seat);
  const ferryman = new THREE.Group(); ferryman.position.set(0, 0, 1.2); g.add(ferryman);
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.44, 1.7, 10), R.mats.cloak); body.position.y = 0.7; body.castShadow = true; ferryman.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), R.mats.cloak); head.position.y = 1.62; ferryman.add(head);
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.55, 10, 1, true), R.mats.cloak); hood.position.y = 1.78; ferryman.add(hood);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.6), R.mats.brass); bell.position.set(-0.3, 1.1, 0.2); ferryman.add(bell);
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.6, 5), R.mats.woodDark); staff.position.set(0.32, 1.3, -0.2); staff.rotation.x = 0.25; ferryman.add(staff);
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), R.mats.glowCold); lantern.position.set(0.32, 2.6, -0.52); ferryman.add(lantern);
  const glow = R.sprite(V3(), 1.3, 0x8fd0ff, 0.6);
  return { group: g, ferryman, lantern, glow };
}

// ------------------------------------------------------------------ Leuchtfeuer
export function buildBeacon(R, { id, name, x, z }) {
  const y = R.ground(x, z);
  const parts = [], r = rng(id.length * 13 + Math.round(x));
  for (let k = 0; k < 9; k++) {
    const rad = 1.15 - k * 0.06, g = new THREE.CylinderGeometry(rad, rad + 0.05, 0.38, 9);
    g.rotateY(r() * 3); g.translate(x + r.range(-0.04, 0.04), y + 0.19 + k * 0.37, z + r.range(-0.04, 0.04)); parts.push(g);
  }
  R.mesh(mergeGeometries(parts), R.mats.stone, { name: 'beacon_' + id });
  const top = y + 9 * 0.37;
  const bowl = new THREE.CylinderGeometry(0.9, 0.45, 0.55, 12, 1, true); bowl.translate(x, top + 0.3, z);
  const ring = new THREE.TorusGeometry(0.9, 0.05, 6, 20); ring.rotateX(Math.PI / 2); ring.translate(x, top + 0.58, z);
  R.mesh(mergeGeometries([bowl.toNonIndexed(), ring.toNonIndexed()]), R.mats.iron);
  const coals = R.mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.12, 12), R.mats.ember.clone(), { shadow: false });
  coals.position.set(x, top + 0.45, z);
  R.cyl(x, z, 1.15, y - 2, top + 0.6, 'stone', true);
  const flame = R.sprite(V3(x, top + 1.2, z), 0.01, 0xffa040, 0.95);
  const flame2 = R.sprite(V3(x, top + 1.0, z), 0.01, 0xffe0a0, 0.9);
  const b = { id, name, x, z, top, get lit() { return !!R.save.beacons[id]; } };
  R.beacons.push(b);
  R.light(V3(x, top + 1.6, z), 0xffa050, () => (b.lit ? 14 : 0), 26);
  R.interact({
    id: 'beacon_' + id, pos: V3(x, y + 1.4, z), radius: 3.2,
    label: () => b.lit ? 'Schnellreise (Leuchtfeuer)' : 'Leuchtfeuer entzünden',
    action: g => b.lit ? g.fastTravelMenu(b.id) : g.lightBeacon(b.id),
  });
  R.marker({ id: 'b_' + id, x, z, color: '#ff9a40', name, when: () => b.lit || R.game.mapView.isRevealed(x, z), dim: () => !b.lit });
  R.updaters.push((dt, t) => {
    const k = b.lit ? 1 : 0;
    const fl = 0.85 + 0.15 * Math.sin(t * 13 + x) * Math.sin(t * 7.3);
    flame.scale.setScalar(k * 3.2 * fl); flame2.scale.setScalar(k * 1.5 * (2 - fl));
    coals.material.emissiveIntensity = k * (2.5 + fl);
  });
  return b;
}

// ------------------------------------------------------------------ Vermessungspunkt (Theodolit auf Säule)
export function buildSurvey(R, { id, name, x, z, y, radius = 110, landmarks, pillar = true, ng = false }) {
  // Neues Spiel+: Vermessungspunkte werden nach dem Aufbau versetzt (systems/ngplus.js)
  if (!ng && R.G.ngPlus && !R.scene) { (R._ngSurveys ||= []).push({ id, name, x, z, y, radius, landmarks, pillar }); return null; }
  const gy = y ?? R.ground(x, z);
  if (pillar) {
    const pil = new THREE.CylinderGeometry(0.28, 0.36, 1.15, 8); pil.translate(x, gy + 0.575, z);
    R.mesh(pil, R.mats.stone);
    R.cyl(x, z, 0.4, gy - 1, gy + 1.2, 'stone');
  }
  const th = [];
  const base = new THREE.CylinderGeometry(0.16, 0.2, 0.12, 12); base.translate(0, 0.06, 0); th.push(base);
  const fork = new THREE.BoxGeometry(0.05, 0.28, 0.18); fork.translate(0.11, 0.24, 0); th.push(fork);
  const fork2 = fork.clone(); fork2.translate(-0.22, 0, 0); th.push(fork2);
  const tube = new THREE.CylinderGeometry(0.045, 0.065, 0.56, 10); tube.rotateX(Math.PI / 2); tube.translate(0, 0.34, 0); th.push(tube);
  const theo = R.mesh(mergeGeometries(th), R.mats.brass);
  theo.position.set(x, gy + (pillar ? 1.2 : 0.9), z);
  const ring = R.sprite(V3(x, gy + 1.9, z), 0.9, 0xffe6a0, 0.0);
  const sp = { id, name, x, z, eye: V3(x, gy + (pillar ? 1.65 : 1.4), z), radius, landmarks };
  R.surveyPoints.push(sp);
  R.interact({
    id: 'survey_' + id, pos: V3(x, gy + 1.1, z), radius: 2.4,
    label: () => !R.G.tools.scope ? 'Theodolit (ohne Messfernrohr nutzlos)' : R.save.surveyed[id] ? 'Durch das Messfernrohr sehen' : 'Vermessen',
    action: g => g.carto.startSurvey(R, sp),
  });
  R.marker({ id: 'sv_' + id, x, z, color: '#d8b97a', name: 'Vermessungspunkt ' + name, when: () => !R.save.surveyed[id] && R.G.tools.scope });
  R.updaters.push((dt, t) => {
    theo.rotation.y = Math.sin(t * 0.15 + x) * 0.6;
    ring.material.opacity = R.G.tools.scope && !R.save.surveyed[id] ? 0.25 + 0.2 * Math.sin(t * 2) : 0;
  });
  return sp;
}

// ------------------------------------------------------------------ Leiter (Klettern auf Knopfdruck)
export function buildLadder(R, { x, z, y0, y1, yaw = 0, top, name = 'Leiter' }) {
  const h = y1 - y0, parts = [];
  for (const s of [-0.28, 0.28]) { const g = new THREE.BoxGeometry(0.07, h + 0.6, 0.07); g.translate(s, h / 2 + 0.3, 0); parts.push(g); }
  for (let k = 0.3; k < h + 0.4; k += 0.32) { const g = new THREE.CylinderGeometry(0.025, 0.025, 0.56, 5); g.rotateZ(Math.PI / 2); g.translate(0, k, 0); parts.push(g); }
  const m = R.mesh(mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p)), R.mats.woodDark);
  m.position.set(x, y0, z); m.rotation.y = yaw;
  const out = V3(Math.sin(yaw), 0, Math.cos(yaw));     // Leiterseite, von der man sie besteigt
  const bottom = V3(x + out.x * 0.7, y0, z + out.z * 0.7);
  const topPos = top || V3(x - out.x * 0.9, y1, z - out.z * 0.9);
  R.interact({ id: 'ladder_up_' + x.toFixed(1) + z.toFixed(1), pos: V3(bottom.x, y0 + 1, bottom.z), radius: 1.6, label: () => name + ' hinaufsteigen', action: g => g.climbLadder(bottom, topPos, yaw + Math.PI, true) });
  R.interact({ id: 'ladder_dn_' + x.toFixed(1) + z.toFixed(1), pos: V3(topPos.x, y1 + 1, topPos.z), radius: 1.5, label: () => name + ' hinabsteigen', action: g => g.climbLadder(topPos, bottom, yaw, false) });
  return { bottom, top: topPos };
}

// ------------------------------------------------------------------ Fundstücke
const SHAPES = {
  bottle: R => { const g = new THREE.CylinderGeometry(0.07, 0.09, 0.34, 10); g.rotateZ(Math.PI / 2.3); return [g, new THREE.MeshStandardMaterial({ color: 0x5a8a7a, roughness: 0.1, transparent: true, opacity: 0.8 })]; },
  cup: R => [new THREE.CylinderGeometry(0.09, 0.07, 0.11, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.3, side: THREE.DoubleSide })],
  key: R => { const g = mergeGeometries([new THREE.TorusGeometry(0.05, 0.015, 6, 12).toNonIndexed(), new THREE.BoxGeometry(0.02, 0.16, 0.02).translate(0, -0.1, 0).toNonIndexed()]); g.rotateX(Math.PI / 2); return [g, R.mats.brass]; },
  paper: R => [new THREE.BoxGeometry(0.24, 0.01, 0.17), R.mats.paper],
  letter: R => [new THREE.BoxGeometry(0.22, 0.012, 0.15), new THREE.MeshStandardMaterial({ color: 0xf4e4c4, roughness: 0.9, emissive: 0x5a4020, emissiveIntensity: 0.3 })],
  boat: R => { const g = new THREE.ConeGeometry(0.12, 0.3, 4); g.rotateZ(Math.PI / 2); g.scale(1, 0.6, 0.5); return [g, R.mats.paper]; },
  button: R => [new THREE.CylinderGeometry(0.05, 0.05, 0.02, 12), new THREE.MeshStandardMaterial({ color: 0x8a2a2a, roughness: 0.4 })],
  marble: R => [new THREE.SphereGeometry(0.05, 12, 10), new THREE.MeshStandardMaterial({ color: 0x4a8acf, roughness: 0.15 })],
  spoon: R => { const g = mergeGeometries([new THREE.SphereGeometry(0.04, 8, 6).scale(1, 0.3, 1.4).toNonIndexed(), new THREE.BoxGeometry(0.015, 0.008, 0.18).translate(0, 0, 0.13).toNonIndexed()]); return [g, R.mats.brass]; },
  ribbon: R => [new THREE.TorusGeometry(0.08, 0.012, 4, 16), new THREE.MeshStandardMaterial({ color: 0xc23a5a, roughness: 0.8 })],
  pin: R => [new THREE.BoxGeometry(0.03, 0.09, 0.012), new THREE.MeshStandardMaterial({ color: 0xc8a070, roughness: 0.7 })],
  shell: R => [new THREE.SphereGeometry(0.08, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.4, 1.2), new THREE.MeshStandardMaterial({ color: 0xf0d8c8, roughness: 0.4 })],
  feather: R => [new THREE.PlaneGeometry(0.06, 0.22), new THREE.MeshStandardMaterial({ color: 0x302830, side: THREE.DoubleSide })],
  clockhand: R => [new THREE.BoxGeometry(0.03, 0.01, 0.26), R.mats.iron],
  drawing: R => [new THREE.BoxGeometry(0.36, 0.01, 0.26), new THREE.MeshStandardMaterial({ color: 0xf6efe0, roughness: 0.9, emissive: 0x806040, emissiveIntensity: 0.25 })],
  shard: R => [new THREE.OctahedronGeometry(0.14, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0b0, emissiveIntensity: 3 })],
  tag: R => [new THREE.BoxGeometry(0.06, 0.012, 0.12), R.mats.brass],
  glyph: R => [new THREE.BoxGeometry(0.22, 0.3, 0.07), new THREE.MeshStandardMaterial({ map: R.mats.wood.map, color: 0xd8b070, roughness: 0.7, emissive: 0x402810, emissiveIntensity: 0.4 })],
  wool: R => [new THREE.SphereGeometry(0.14, 12, 10), new THREE.MeshStandardMaterial({ color: 0xc8302a, roughness: 1 })],
  ticket: R => [new THREE.BoxGeometry(0.16, 0.01, 0.08), new THREE.MeshStandardMaterial({ color: 0xe8d8a0, roughness: 0.9, emissive: 0x403010, emissiveIntensity: 0.3 })],
  pendulum: R => { const g = mergeGeometries([new THREE.CylinderGeometry(0.11, 0.11, 0.03, 16).rotateX(Math.PI / 2).toNonIndexed(), new THREE.BoxGeometry(0.02, 0.4, 0.02).translate(0, 0.2, 0).toNonIndexed()]); return [g, R.mats.brass]; },
};

// Ein aufhebbares Ding. kind: 'find' | 'letter' | 'trace' | 'quest' ; onTake(g) entscheidet, was passiert
export function buildItem(R, { id, x, z, y, shape = 'paper', glow = 0xfff0c0, label, taken, onTake, kind = 'find', hidden }) {
  const [g, m] = SHAPES[shape](R);
  const mesh = R.dyn(R.mesh(g, m, { shadow: true }));
  const gy = y ?? Math.max(R.ground(x, z), 0.1);
  mesh.position.set(x, gy + 0.12, z);
  const halo = R.sprite(V3(x, gy + 0.25, z), shape === 'shard' ? 2.2 : 0.9, glow, 0.5);
  const it = { id, x, z, y: gy, mesh, halo, kind, taken };
  R.interact({
    id: 'item_' + id, pos: V3(x, gy + 0.3, z), radius: 1.6,
    enabled: () => !taken() && !(hidden && hidden()),
    label: () => label,
    action: gm => { onTake(gm); },
  });
  R.updaters.push((dt, t) => {
    const gone = taken() || (hidden && hidden());
    mesh.visible = halo.visible = !gone;
    if (gone) return;
    mesh.rotation.y += dt * 0.6;
    mesh.position.y = it.y + 0.14 + Math.sin(t * 2 + x) * 0.04;
    halo.material.opacity = 0.25 + 0.2 * (Math.sin(t * 2.5 + z) * 0.5 + 0.5);
  });
  return it;
}

// Schlafsand: kleine leuchtende Häufchen, Währung für den Ausbau der Leuchtturm-Insel
export function buildSand(R, { id, x, z, amount = 3 }) {
  const y = R.ground(x, z);
  const m = R.mesh(geo('sand', () => new THREE.ConeGeometry(0.22, 0.14, 10)), geo('sandMat', () => new THREE.MeshStandardMaterial({ color: 0xd8c8ff, emissive: 0x8070ff, emissiveIntensity: 0.6, roughness: 0.8 })), { shadow: false }); R.dyn(m);
  m.position.set(x, y + 0.06, z);
  const s = R.sprite(V3(x, y + 0.25, z), 0.7, 0xb0a0ff, 0.4);
  const taken = () => !!R.save.sand?.[id];
  R.sandTotal = (R.sandTotal || 0) + amount;
  R.interact({ id: 'sand_' + id, pos: V3(x, y + 0.3, z), radius: 1.4, enabled: () => !taken(), label: () => 'Schlafsand einsammeln', action: g => g.takeSand(R, id, amount) });
  R.updaters.push((dt, t) => { const v = !taken(); m.visible = s.visible = v; if (v) s.material.opacity = 0.25 + 0.15 * Math.sin(t * 3 + x); });
}

// Geheimnis für ein späteres Werkzeug: immer gleiches Zeichen im Gelände
export const TOOL_INFO = {
  scope: { name: 'Messfernrohr', sym: '◎' }, boat: { name: 'Faltboot', sym: '⛵' }, fork: { name: 'Stimmgabel', sym: '♪' }, stamp: { name: 'Stempelsatz', sym: '✦' },
  sail: { name: 'Kartensegel', sym: '◭' }, lantern: { name: 'Henriks Laterne', sym: '☀' }, thread: { name: 'Ariadnefaden', sym: '∞' }, eraser: { name: 'Radiergummi', sym: '▭' },
};
export function buildSecret(R, { id, x, z, y: yIn, tool, name, text, open }) {
  const y = yIn ?? R.ground(x, z);
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,0)'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#e9dcc0'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 52, 0, 6.28); g.stroke();
  g.fillStyle = '#e9dcc0'; g.font = 'bold 64px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(TOOL_INFO[tool].sym, 64, 68);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, opacity: 0.85, depthWrite: false }));
  sign.position.set(x, y + 2.2, z); sign.scale.setScalar(1.1);
  R.add(sign);
  const sec = { id, x, z, y, tool, name, text, open, sign };
  R.secrets.push(sec);
  const opened = () => !!R.save.secretsOpened?.[id];
  R.interact({
    id: 'secret_' + id, pos: V3(x, y + 1, z), radius: 3.5,
    label: () => opened() ? name + ' (geöffnet)' : open && R.G.tools[tool] ? `${name}: ${TOOL_INFO[tool].name} benutzen` : name,
    action: gm => gm.inspectSecret(R, sec),
  });
  R.updaters.push((dt, tt) => { sign.material.opacity = opened() ? 0.12 : 0.55 + 0.3 * Math.sin(tt * 1.5 + x); sign.position.y = y + 2.2 + Math.sin(tt) * 0.08; });
  return sec;
}

// Einfaches Haus aus Wänden mit Türöffnung (begehbar), lokales Koordinatensystem
export function buildHouse(R, { x, z, w, d, h = 3, yaw = 0, door = 'south', doorW = 1.3, mat, roofMat, roof = 'gable', floorY, name = 'house' }) {
  const y0 = floorY ?? R.ground(x, z);
  const grp = new THREE.Group(); grp.position.set(x, y0, z); grp.rotation.y = yaw; R.add(grp);
  const t = 0.22;
  const walls = [];
  const addWall = (cx, cz, lx, lz) => { const g = new THREE.BoxGeometry(lx, h, lz); g.translate(cx, h / 2, cz); walls.push(g); colliderLocal(cx, cz, lx / 2, lz / 2); };
  const colliderLocal = (cx, cz, hx, hz) => {
    const wx = x + Math.cos(yaw) * cx + Math.sin(yaw) * cz, wz = z - Math.sin(yaw) * cx + Math.cos(yaw) * cz;
    R.box(wx, wz, hx, hz, y0 - 0.5, y0 + h, yaw, 'wood');
  };
  // Süd = +z lokal (Tür)
  const dw = doorW / 2;
  if (door === 'south') { addWall(-(w / 2 + dw) / 2 - 0.0, d / 2, w / 2 - dw, t); addWall((w / 2 + dw) / 2, d / 2, w / 2 - dw, t); const lint = new THREE.BoxGeometry(doorW, h - 2.2, t); lint.translate(0, 2.2 + (h - 2.2) / 2, d / 2); walls.push(lint); }
  else addWall(0, d / 2, w, t);
  addWall(0, -d / 2, w, t);
  addWall(-w / 2, 0, t, d);
  addWall(w / 2, 0, t, d);
  const wm = new THREE.Mesh(mergeGeometries(walls.map(g => g.toNonIndexed())), mat || R.mats.plaster); wm.castShadow = wm.receiveShadow = true; grp.add(wm);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), R.mats.wood); floor.position.y = 0.06; floor.receiveShadow = true; grp.add(floor);
  colliderFloor();
  function colliderFloor() { R.box(x, z, w / 2, d / 2, y0 - 2, y0 + 0.12, yaw, 'wood'); }
  if (roof === 'gable') {
    const span = Math.hypot(w / 2 + 0.5, 1.8);
    const ang = Math.atan2(1.8, w / 2 + 0.5);
    for (const s of [-1, 1]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(span, 0.14, d + 0.8), roofMat || R.mats.roof);
      r.position.set(s * (w / 4 + 0.25), h + 0.9, 0); r.rotation.z = -s * ang; r.castShadow = true; grp.add(r);
    }
    const gableShape = new THREE.Shape(); gableShape.moveTo(-w / 2, 0); gableShape.lineTo(w / 2, 0); gableShape.lineTo(0, 1.8); gableShape.closePath();
    for (const s of [-1, 1]) { const gm = new THREE.Mesh(new THREE.ShapeGeometry(gableShape), mat || R.mats.plaster); gm.position.set(0, h, s * d / 2); gm.material = (mat || R.mats.plaster); gm.material.side = THREE.DoubleSide; grp.add(gm); }
  } else {
    const r = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.2, d + 0.4), roofMat || R.mats.roof); r.position.y = h + 0.1; r.castShadow = true; grp.add(r);
  }
  // Fenster (leuchten nachts warm)
  const winM = R.mats.windowLit;
  for (const [cx, cz, ry] of [[-w / 2 - 0.12, 0, Math.PI / 2], [w / 2 + 0.12, 0, Math.PI / 2], [w / 4, -d / 2 - 0.12, 0]]) {
    const wn = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.0), winM); wn.position.set(cx, 1.6, cz); wn.rotation.y = ry; grp.add(wn);
    const wn2 = wn.clone(); wn2.position.x += cx < 0 ? 0.25 : cx > 0 && Math.abs(cz) < 0.1 ? -0.25 : 0; wn2.position.z += cz < 0 ? 0.25 : 0; grp.add(wn2);
  }
  const local = (lx, lz, ly = 0) => V3(x + Math.cos(yaw) * lx + Math.sin(yaw) * lz, y0 + ly, z - Math.sin(yaw) * lx + Math.cos(yaw) * lz);
  return { group: grp, y0, local, h };
}

// Fenster-Leuchten global nach Nacht steuern
export function updateWindows(mats) {
  mats.windowLit.emissiveIntensity = 0.15 + skyUniforms.uNight.value * 2.2 + skyUniforms.uTwilight.value * 0.6;
}

// Kartenblatt als Lohn für eine Druckstelle in einer früheren Region (je eines pro Region und auf der Leuchtturm-Insel)
export function buildSheet(R, { x, z, y }) {
  const rid = R.id;
  return buildItem(R, { id: 'sheet_' + rid, x, z, y, shape: 'drawing', glow: 0xb8b0ff, label: 'Kartenblatt aufheben', kind: 'quest', taken: () => !!R.G.sheets?.[rid], onTake: g => g.takeSheet(rid) });
}

// Hoher Ort mit Druckstelle am Fuß: eine Treppe führt hinauf, oben liegt ein Kartenblatt
export function buildPerch(R, { id, x, z, h, r = 3, mat, dx = 15, label, hint, top }) {
  const gy = R.ground(x, z);
  const pil = R.mesh(new THREE.CylinderGeometry(r, r + 0.6, h + 2, 10), mat || R.mats.stone); pil.position.set(x, gy + h / 2 - 1, z);
  R.cyl(x, z, r + 0.4, gy - 2, gy + h, 'stone', true);
  if (top) top(gy + h);
  const sx = x + dx, sy = R.ground(sx, z);
  const spot = buildPrintSpot(R, {
    id, x: sx, z, y: sy, label, yaw: -Math.PI / 2, hint,
    allow: { stairs: { to: [x + r + 0.6, gy + h, z], width: 1.8 }, lantern: { radius: 8 } },
    fail: { bridge: 'Eine Brücke braucht zwei Ufer auf gleicher Höhe. Die eine Seite ist hier viel höher. Sie zerfällt zu Konfetti.' },
  });
  buildSheet(R, { x: x - 0.8, z: z + 0.6, y: gy + h });
  return { spot, top: gy + h };
}

// ------------------------------------------------------------------ Ziel für das Kartensegel (Geheimnis aus früheren Regionen)
// Wer oben landet, öffnet das Geheimnis. kind: 'none' (Bild schon vorhanden), 'needle' (Felsnadel mit Notenständer), 'mesa' (Tafelberg aus Karten)
export function buildGlideTarget(R, { id, x, z, top, r = 4.5, kind = 'none', base, reward = 10, name, text }) {
  const gy = Math.max(R.ground(x, z), -2);
  if (kind === 'needle') {
    const g = new THREE.CylinderGeometry(r * 0.85, r * 1.6, top - gy + 4, 9, 4); g.translate(x, (top + gy - 4) / 2, z);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.sin(i * 12.9898) * 0.35; p.setX(i, p.getX(i) + k); p.setZ(i, p.getZ(i) - k); }
    g.computeVertexNormals(); R.mesh(g, R.mats.stone);
    const stand = mergeGeometries([new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6).translate(0, 0.6, 0), new THREE.BoxGeometry(0.6, 0.45, 0.04).translate(0, 1.25, 0).rotateX(-0.3)]);
    stand.translate(x, top, z); R.mesh(stand, R.mats.iron);
    const sheet = R.mesh(new THREE.PlaneGeometry(0.5, 0.4), R.mats.paper, { shadow: false }); sheet.position.set(x, top + 1.27, z + 0.04); sheet.rotation.x = -0.3;
  }
  if (kind === 'mesa') {
    const parts = [], rr = rng(id.length * 7);
    for (let y = gy - 2; y < top - 0.01;) { const h = Math.min(top - y, rr.range(0.6, 1.3)), w = r * 2 + rr.range(-0.6, 0.6); const g = new THREE.BoxGeometry(w, h, w * rr.range(0.85, 1.1)); g.rotateY(rr.range(-0.2, 0.2)); g.translate(x, y + h / 2, z); parts.push(g); y += h; }
    R.mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ color: 0xe0d2b0, roughness: 0.95, flatShading: true }));
    const pole = R.mesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 6), R.mats.woodDark); pole.position.set(x + 1, top + 1.5, z);
    const flag = R.dyn(R.mesh(new THREE.PlaneGeometry(1.2, 0.7), new THREE.MeshStandardMaterial({ color: 0xc8402e, side: THREE.DoubleSide, roughness: 0.9 }), { shadow: false })); flag.position.set(x + 1.6, top + 2.6, z);
    R.updaters.push((dt, t) => { flag.rotation.y = Math.sin(t * 2.3) * 0.4; });
  }
  R.cyl(x, z, r, base ?? gy - 2, top, 'stone', true);
  const opened = () => !!R.save.secretsOpened?.[id];
  R.updaters.push((dt, t, cam, pl) => {
    if (opened() || !pl.onGround || R.game.state !== 'play') return;
    if (Math.hypot(pl.position.x - x, pl.position.z - z) < r && Math.abs(pl.position.y - top) < 0.7) {
      const g = R.game;
      (R.save.secretsOpened ||= {})[id] = true; R.save.secretsSeen[id] = true;
      g.save.data.sand += reward;
      g.audio.play('shard');
      g.toast(name, `${text} Schlafsand +${reward}`, 7);
      g.persist();
    }
  });
}

// ------------------------------------------------------------------ Ankerpunkte für den Ariadnefaden
// Zwei Pfähle mit Eisenring. Mit dem Faden zieht man sich von einem zum anderen (in beide Richtungen).
const _threadMat = () => new THREE.MeshStandardMaterial({ color: 0xc8302a, roughness: 0.9, emissive: 0x501008, emissiveIntensity: 0.6 });
export function buildAnchor(R, { id, a, b, name = 'Eisenring', postH = 1.6 }) {
  const ends = [a, b].map(p => V3(p.x, p.y ?? R.ground(p.x, p.z), p.z));
  for (const p of ends) {
    const pole = R.mesh(new THREE.CylinderGeometry(0.09, 0.12, postH, 7), R.mats.woodDark); pole.position.set(p.x, p.y + postH / 2, p.z);
    const ring = R.mesh(new THREE.TorusGeometry(0.16, 0.035, 6, 14), R.mats.iron); ring.position.set(p.x, p.y + postH + 0.12, p.z);
    R.cyl(p.x, p.z, 0.14, p.y, p.y + postH, 'wood');
  }
  // gespannter Faden zwischen den Ringen (nur sichtbar, wenn man selbst einen hat)
  const A = ends[0].clone().setY(ends[0].y + postH + 0.12), B = ends[1].clone().setY(ends[1].y + postH + 0.12), L = A.distanceTo(B);
  const curve = new THREE.CatmullRomCurve3([A, A.clone().lerp(B, 0.5).setY((A.y + B.y) / 2 - Math.min(1.2, L * 0.04)), B]);
  const tube = R.dyn(R.mesh(new THREE.TubeGeometry(curve, 24, 0.025, 5, false), _threadMat(), { shadow: false }));
  R.updaters.push(() => { tube.visible = !!R.G.tools.thread; });
  const path = from => {
    const s = ends[from], e = ends[1 - from], pts = [], n = Math.max(8, Math.ceil(s.distanceTo(e) / 1.2));
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = s.clone().lerp(e, t);
      p.y -= Math.min(0.8, s.distanceTo(e) * 0.03) * 4 * t * (1 - t);
      if (i > 0 && i < n) p.y = Math.max(p.y, R.ground(p.x, p.z) + 0.15);
      pts.push(p);
    }
    const o = e.clone().sub(s).setY(0).normalize();     // hinter dem Pfahl absetzen, nicht darauf
    pts[pts.length - 1] = e.clone().addScaledVector(o, 0.7);
    return pts;
  };
  ends.forEach((p, i) => R.interact({
    id: `anchor_${id}_${i}`, pos: V3(p.x, p.y + 1, p.z), radius: 2.2,
    label: () => R.G.tools.thread ? `${name}: am Faden hinüberziehen` : `${name} (Faden nötig)`,
    action: g => {
      if (!g.save.data.tools.thread) { g.toast(name, 'Zwei Ringe, zwischen denen nichts gespannt ist. Mit einem Faden könnte man sich hinüberziehen.', 5); return; }
      g.pullAlong(path(i));
    },
  }));
  return { ends, path };
}
