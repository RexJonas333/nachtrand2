// Bewohner: prozedurale Figuren mit Leerlauf-Animation, Kopfdrehung zur Spielerin und einfachem Folgen.
import * as THREE from 'three';
import { damp, dampAngle, clamp, rng } from '../core/math.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const M = (color, rough = 0.85, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
const cap = (r, l, m) => { const g = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 4, 10), m); g.castShadow = true; return g; };

// Grundfigur: Beine, Rumpf/Kleid, Arme, Kopf. opts: colors, height, dress, head ('round'|'sack'|'smooth'), hat
export function humanoid(opts = {}) {
  const o = Object.assign({ coat: 0x5a4a3a, legs: 0x2b2a33, skin: 0xd8b898, scale: 1, dress: false, head: 'round', hat: null, hunch: 0 }, opts);
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const hips = new THREE.Group(); hips.position.y = 0.9; body.add(hips);
  const mc = M(o.coat), ml = M(o.legs), ms = M(o.skin, 0.7);
  const legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.1, 0, 0); hips.add(hip);
    const leg = cap(0.07, 0.62, ml); leg.position.y = -0.42; hip.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.22), M(0x2a2018, 0.6)); shoe.position.set(0, -0.86, 0.04); hip.add(shoe);
    legs.push(hip);
  }
  const spine = new THREE.Group(); spine.rotation.x = o.hunch; hips.add(spine);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.52, 12), mc); torso.position.y = 0.26; torso.castShadow = true; spine.add(torso);
  if (o.dress) {
    const pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push(new THREE.Vector2(0.16 + t * t * 0.2, -t * 0.78)); }
    const skirt = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), M(o.dressColor || o.coat, 0.9, { side: THREE.DoubleSide })); skirt.castShadow = true; skirt.position.y = 0.04; hips.add(skirt);
  }
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.21, 0.48, 0); spine.add(sh);
    const up = cap(0.055, 0.5, mc); up.position.y = -0.3; sh.add(up);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), ms); hand.position.y = -0.62; sh.add(hand);
    arms.push({ sh, s, hand });
  }
  const neck = new THREE.Group(); neck.position.y = 0.55; spine.add(neck);
  const head = new THREE.Group(); head.position.y = 0.14; neck.add(head);
  let skull;
  if (o.head === 'sack') {
    skull = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), M(0xc8b080, 1)); skull.scale.set(1, 1.15, 1);
    // genähtes Gesicht
    const st = M(0x2a1a10, 1);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.01), st); e.position.set(s * 0.05, 0.03, 0.135); e.rotation.z = 0.785; head.add(e); }
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.008, 0.01), st); mouth.position.set(0, -0.05, 0.13); head.add(mouth);
  } else if (o.head === 'smooth') {
    skull = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 16), M(0xf0e8e0, 0.35)); skull.scale.set(1, 1.15, 1);
  } else {
    skull = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), ms); skull.scale.set(1, 1.1, 1);
    const st = M(0x2a2018, 0.6);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 4), st); e.position.set(s * 0.042, 0.02, 0.108); head.add(e); }
  }
  skull.castShadow = true; head.add(skull);
  if (o.hair) { const hb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), M(o.hair, 0.9)); hb.position.set(0, 0.08, -0.09); head.add(hb); const hc = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(o.hair, 0.9)); hc.position.y = 0.01; hc.scale.set(1.02, 1.2, 1.04); head.add(hc); }
  if (o.hat === 'straw') { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.02, 18), M(0xd6b86a, 1)); b.position.y = 0.12; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.14, 14), M(0xd6b86a, 1)); c.position.y = 0.19; head.add(b, c); }
  if (o.hat === 'felt') { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.015, 18), M(0x3a2f3a)); b.position.y = 0.11; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.1, 14), M(0x3a2f3a)); c.position.y = 0.16; const fl = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), M(0xc23a5a)); fl.position.set(0.09, 0.15, 0.04); head.add(b, c, fl); }
  if (o.hat === 'scarf') { const sc = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), M(0x6a3a5a, 0.95)); sc.position.y = 0.01; sc.scale.set(1.05, 1.2, 1.1); head.add(sc); }
  root.scale.setScalar(o.scale);
  return { root, body, hips, spine, legs, arms, neck, head };
}

// Steuerung einer Figur: Leerlauf, zur Spielerin schauen, gehen, folgen
export class NPC {
  constructor(region, { id, name, model, x, z, yaw = 0, talk, voice = 'mid', lookRange = 7, radius = 2.4, anim = 'idle', label }) {
    this.R = region; this.id = id; this.name = name; this.m = model; this.voice = voice;
    this.pos = new THREE.Vector3(x, region.ground(x, z), z);
    this.yaw = yaw; this.baseYaw = yaw; this.anim = anim; this.lookRange = lookRange;
    this.t = rng(id.length * 31)() * 10;
    this.follow = null; this.trail = []; this.viewDist = 110;
    model.root.position.copy(this.pos); model.root.rotation.y = yaw; model.root.userData.dyn = true;
    region.add(model.root);
    region.residents.push(id);
    this.talk = talk;
    this.interact = region.interact({
      id: 'npc_' + id, pos: this.pos, radius, posFn: () => this.pos.clone().setY(this.pos.y + 1.2),
      label: () => label ? label() : `Mit ${name} sprechen`,
      enabled: () => this.enabled ? this.enabled() : true,
      action: g => { g.save.data.met[id] = true; talk && talk(g, this); },
    });
    region.updaters.push((dt, t, cam, player) => this.update(dt, t, player));
  }
  update(dt, t, player) {
    const m = this.m; this.t += dt;
    if (this.hidden) { m.root.visible = false; return; }
    // weit entfernte Figuren nicht zeichnen (kleine Modelle, viele Einzelteile)
    const far = !this.follow && player.position.distanceToSquared(this.pos) > this.viewDist * this.viewDist;
    m.root.visible = !far;
    if (far) return;
    let moving = 0;
    if (this.follow) moving = this.updateFollow(dt, player);
    else if (this.walkTo) moving = this.updateWalk(dt);
    // Kopf und Körper zur Spielerin
    const dx = player.position.x - this.pos.x, dz = player.position.z - this.pos.z, d = Math.hypot(dx, dz);
    const toP = Math.atan2(dx, dz);
    if (!moving) {
      if (d < this.lookRange && !this.fixedYaw) this.yaw = dampAngle(this.yaw, toP, 2.5, dt);
      else if (!this.fixedYaw) this.yaw = dampAngle(this.yaw, this.baseYaw, 1, dt);
    }
    const rel = clamp(((toP - this.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI, -1.1, 1.1);
    if (m.head) m.head.rotation.y = damp(m.head.rotation.y, d < this.lookRange ? rel : 0, 5, dt);
    m.root.position.copy(this.pos);
    m.root.rotation.y = this.yaw;
    // Animation (nur bei menschlichen Modellen mit Armen und Beinen)
    const ph = this.t;
    const human = Array.isArray(m.legs) && m.legs.length >= 2 && Array.isArray(m.arms) && m.arms[0] && m.arms[0].sh;
    if (!human) { if (m.body) m.body.position.y = moving ? Math.abs(Math.cos(ph * 7)) * 0.04 : Math.sin(ph * 2) * 0.006; }
    else if (moving) {
      const s = Math.sin(ph * 7);
      m.legs[0].rotation.x = s * 0.5; m.legs[1].rotation.x = -s * 0.5;
      m.arms[0].sh.rotation.x = -s * 0.4; m.arms[1].sh.rotation.x = s * 0.4;
      m.body.position.y = Math.abs(Math.cos(ph * 7)) * 0.03;
    } else {
      m.legs[0].rotation.x = damp(m.legs[0].rotation.x, 0, 6, dt); m.legs[1].rotation.x = damp(m.legs[1].rotation.x, 0, 6, dt);
      m.body.position.y = Math.sin(ph * 2) * 0.006;
      if (this.anim === 'tremble') { m.spine.rotation.z = Math.sin(ph * 30) * 0.02; m.arms.forEach(a => (a.sh.rotation.z = a.s * (1.35 + Math.sin(ph * 25 + a.s) * 0.04))); }
      else if (this.anim === 'laundry') { const a = Math.sin(ph * 0.8); m.arms.forEach(r => { r.sh.rotation.x = -2.2 + a * 0.3; r.sh.rotation.z = r.s * 0.3; }); }
      else if (this.anim === 'watch') { m.arms[1].sh.rotation.x = damp(m.arms[1].sh.rotation.x, -1.2 + Math.sin(ph) * 0.1, 4, dt); m.head.rotation.x = 0.35; }
      else if (this.anim === 'map') { m.arms.forEach(r => { r.sh.rotation.x = -1.0; r.sh.rotation.z = r.s * -0.25; }); m.head.rotation.x = 0.3 + Math.sin(ph * 0.5) * 0.1; }
      else { m.arms.forEach(r => { r.sh.rotation.x = damp(r.sh.rotation.x, Math.sin(ph * 1.3 + r.s) * 0.04, 4, dt); r.sh.rotation.z = damp(r.sh.rotation.z, r.s * 0.08, 4, dt); }); }
    }
    if (this.extra) this.extra(dt, ph, d);
  }
  // Folgen: Brotkrumen-Spur der Spielerin, Abstand ~2 m
  updateFollow(dt, player) {
    const p = player.position;
    const last = this.trail[this.trail.length - 1];
    if (!last || last.distanceTo(p) > 0.8) this.trail.push(p.clone());
    if (this.trail.length > 200) this.trail.shift();
    const d = this.pos.distanceTo(p);
    if (d > 40) { this.pos.copy(p).add(new THREE.Vector3(1.5, 0, 1.5)); this.trail.length = 0; } // aufholen, wenn abgehängt
    if (d < 2.2 || !this.trail.length) return 0;
    const tgt = this.trail[0];
    const dx = tgt.x - this.pos.x, dz = tgt.z - this.pos.z, l = Math.hypot(dx, dz);
    if (l < 0.5) { this.trail.shift(); return 1; }
    const sp = Math.min(d > 6 ? 4.6 : 2.6, l / dt);
    this.pos.x += dx / l * sp * dt; this.pos.z += dz / l * sp * dt;
    const c = this.R.collision.ground(this.pos.x, this.pos.z, this.pos.y + 0.6);
    this.pos.y = c.y;
    this.yaw = dampAngle(this.yaw, Math.atan2(dx, dz), 8, dt);
    return 1;
  }
  updateWalk(dt) {
    const t = this.walkTo;
    const dx = t.x - this.pos.x, dz = t.z - this.pos.z, l = Math.hypot(dx, dz);
    if (l < 0.3) { this.walkTo = null; this.onArrive && this.onArrive(); return 0; }
    const sp = Math.min(2.2, l / dt);
    this.pos.x += dx / l * sp * dt; this.pos.z += dz / l * sp * dt;
    this.pos.y = this.R.collision.ground(this.pos.x, this.pos.z, this.pos.y + 0.6).y;
    this.yaw = dampAngle(this.yaw, Math.atan2(dx, dz), 8, dt);
    return 1;
  }
}

// ---- Besondere Figuren ----
export function scarecrowModel() {
  const h = humanoid({ coat: 0x4a5a3a, legs: 0x5a4a30, head: 'sack', hat: 'straw' });
  // Pfahl und Querbalken
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.6, 6), M(0x5a4030)); pole.position.y = 1.0; h.root.add(pole);
  const straw = M(0xd8b860, 1);
  for (let k = 0; k < 10; k++) { const s = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.18, 3), straw); const a = k / 10 * 6.28; s.position.set(Math.cos(a) * 0.12, 1.2 + (k % 3) * 0.1, Math.sin(a) * 0.1); s.rotation.z = Math.PI + Math.cos(a) * 0.6; h.root.add(s); }
  for (const a of h.arms) a.sh.rotation.z = a.s * 1.4;
  return h;
}

export function cowModel(opts = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const white = M(opts.cloud ? 0xf4f6fa : 0xeee8dc, opts.cloud ? 1 : 0.8), black = M(0x26221f, 0.8);
  if (opts.cloud) {
    // Wolkenkuh: weiche Bausche
    const puffs = [[0, 0, 0, 1.1], [0.9, 0.1, 0, 0.9], [-0.9, 0.1, 0, 0.95], [1.7, 0.4, 0, 0.6], [0.3, 0.6, 0.2, 0.7], [-0.5, 0.5, -0.2, 0.7]];
    const parts = [];
    for (const [x, y, z, r] of puffs) parts.push(new THREE.IcosahedronGeometry(r, 2).translate(x, y, z));
    for (const [x, z] of [[0.8, 0.5], [0.8, -0.5], [-0.8, 0.5], [-0.8, -0.5]]) parts.push(new THREE.CylinderGeometry(0.18, 0.12, 1.1, 8).toNonIndexed().translate(x, -0.9, z));
    const horn = new THREE.ConeGeometry(0.08, 0.35, 6).toNonIndexed(); horn.rotateZ(-0.5); horn.translate(2.0, 0.85, 0.25); parts.push(horn);
    for (const g of parts) for (const n of Object.keys(g.attributes)) if (!['position', 'normal'].includes(n)) g.deleteAttribute(n);
    const cloud = new THREE.Mesh(mergeGeometries(parts), white); cloud.castShadow = true; body.add(cloud);
    return { root, body };
  }
  const trunk = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 1.1, 4, 12), white); trunk.rotation.z = Math.PI / 2; trunk.position.y = 1.0; trunk.castShadow = true; body.add(trunk);
  for (const [x, y, z, r] of [[0.3, 1.2, 0.35, 0.22], [-0.4, 0.9, -0.38, 0.25], [-0.1, 1.35, -0.2, 0.18]]) { const p = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), black); p.position.set(x, y, z); p.scale.set(1.3, 0.8, 0.5); body.add(p); }
  const legs = [];
  for (const [x, z] of [[0.55, 0.25], [0.55, -0.25], [-0.55, 0.25], [-0.55, -0.25]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.75, 6), white); l.position.set(x, 0.38, z); l.castShadow = true; body.add(l); legs.push(l); }
  const head = new THREE.Group(); head.position.set(1.0, 1.25, 0); body.add(head);
  const hm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.3), white); hm.castShadow = true; head.add(hm);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.28), M(0xd8a8a0, 0.6)); snout.position.set(0.25, -0.06, 0); head.add(snout);
  for (const s of [-1, 1]) { const horn = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 5), M(0xe8dcc0)); horn.position.set(-0.05, 0.22, s * 0.12); head.add(horn); const ear = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.14), white); ear.position.set(-0.08, 0.1, s * 0.2); head.add(ear); }
  // Taschenuhr an der Kette
  const watch = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.025, 14), M(0xc89a52, 0.3, { metalness: 1 })); watch.rotation.z = Math.PI / 2; watch.position.set(0.85, 0.85, 0.2); body.add(watch);
  return { root, body, head, legs, watch };
}

export function henModel() {
  const root = new THREE.Group();
  const w = M(0xf0ece0, 0.9), red = M(0xc0302a, 0.6), y = M(0xe0a020, 0.6);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), w); b.scale.set(1, 0.85, 1.25); b.position.y = 0.25; b.castShadow = true; root.add(b);
  const head = new THREE.Group(); head.position.set(0, 0.42, 0.18); root.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), w));
  const comb = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, 0.08), red); comb.position.y = 0.08; head.add(comb);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.06, 4), y); beak.rotation.x = Math.PI / 2; beak.position.z = 0.09; head.add(beak);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 5), w); tail.position.set(0, 0.36, -0.22); tail.rotation.x = -0.8; root.add(tail);
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.14, 4), y); l.position.set(s * 0.06, 0.07, 0); root.add(l); }
  return { root, head };
}

export function crowModel() {
  const root = new THREE.Group();
  const k = M(0x16141a, 0.5);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), k); b.scale.set(0.8, 0.8, 1.5); b.position.y = 0.14; root.add(b);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), k); h.position.set(0, 0.24, 0.14); root.add(h);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.09, 4), M(0x303030)); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.23, 0.24); root.add(beak);
  const wings = [];
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.16), k); w.position.set(s * 0.13, 0.17, -0.02); w.userData.keep = true; root.add(w); wings.push(w); }
  return { root, wings };
}

// ---------------- Bewohner der Hafenstadt ----------------
// Hafenmeister: eine Motte in Uniform. Pelziger Kopf, Fühler wie Farnwedel, große Flügel als Umhang.
export function mothModel() {
  const m = humanoid({ coat: 0x1e2a44, legs: 0x1a1f2c, skin: 0xc9b89a, head: 'round' });
  m.head.clear();
  const fur = M(0xc8b48e, 1), eye = M(0x1a1410, 0.2);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), fur); skull.scale.set(1.1, 0.95, 1); skull.castShadow = true; m.head.add(skull);
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), eye); e.position.set(s * 0.09, 0.03, 0.09); m.head.add(e);
    const ant = new THREE.Group(); ant.position.set(s * 0.05, 0.12, 0.06); ant.rotation.set(-0.5, 0, s * 0.45); m.head.add(ant);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.32, 4), fur); stem.position.y = 0.16; ant.add(stem);
    for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.08 - i * 0.008, 0.008, 0.012), fur); f.position.y = 0.06 + i * 0.04; ant.add(f); }
  }
  // Mütze mit Messingschild
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.09, 16), M(0x141c30, 0.7)); cap.position.y = 0.15; m.head.add(cap);
  const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.015, 16, 1, false, -0.9, 1.8), M(0x0c0f18, 0.3)); visor.position.set(0, 0.11, 0.02); m.head.add(visor);
  const badge = new THREE.Mesh(new THREE.CircleGeometry(0.03, 10), M(0xd8a850, 0.3, { metalness: 1 })); badge.position.set(0, 0.16, 0.152); m.head.add(badge);
  // Flügel als Umhang auf dem Rücken
  const wingMat = M(0x9a8a6c, 0.95, { side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.bezierCurveTo(s * 0.5, 0.25, s * 0.7, -0.2, s * 0.45, -0.75); shape.bezierCurveTo(s * 0.3, -0.95, s * 0.1, -0.6, 0, -0.5);
    const w = new THREE.Mesh(new THREE.ShapeGeometry(shape, 10), wingMat); w.position.set(s * 0.05, 0.5, -0.16); w.rotation.y = s * 0.35; m.spine.add(w);
    const spot = new THREE.Mesh(new THREE.CircleGeometry(0.07, 14), M(0x3a2a1a, 0.9, { side: THREE.DoubleSide })); spot.position.set(s * 0.33, 0.33, -0.175); spot.rotation.y = s * 0.35; m.spine.add(spot);
  }
  // Messingknöpfe
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 4), M(0xd8a850, 0.3, { metalness: 1 })); b.position.set(0, 0.1 + i * 0.11, 0.165); m.spine.add(b); }
  return m;
}

// Herr Klaasen: ein Fisch im gelben Ölzeug, der Wetterberichte vorliest
export function fishModel() {
  const m = humanoid({ coat: 0xd8a823, legs: 0x2a3038, skin: 0x7a9aa8 });
  m.head.clear();
  const scale = M(0x6f93a3, 0.35, { metalness: 0.3 }), belly = M(0xd9dfd6, 0.4);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), scale); body.scale.set(0.8, 1.0, 1.7); body.position.z = 0.05; body.castShadow = true; m.head.add(body);
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), belly); b2.scale.set(0.7, 0.8, 1.5); b2.position.set(0, -0.04, 0.06); m.head.add(b2);
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), M(0xf4f0e0, 0.2)); e.position.set(s * 0.1, 0.04, 0.14); m.head.add(e);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), M(0x080808, 0.1)); p.position.set(s * 0.125, 0.045, 0.15); m.head.add(p);
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 4), scale); fin.position.set(s * 0.12, -0.05, -0.04); fin.rotation.z = s * 1.9; m.head.add(fin);
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.012, 6, 12), M(0x8a5a5a, 0.6)); mouth.position.set(0, -0.03, 0.3); m.head.add(mouth);
  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 4), scale); dorsal.position.set(0, 0.17, -0.02); dorsal.scale.z = 2; m.head.add(dorsal);
  // Südwester
  const hat = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), M(0xd8a823, 0.5)); hat.position.y = 0.05; hat.scale.set(1, 0.7, 1.3); m.head.add(hat);
  // Zeitung in der rechten Hand
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.42), M(0xe8e2d2, 0.95, { side: THREE.DoubleSide }));
  paper.position.set(0, -0.62, 0.08); paper.rotation.x = -0.4; m.arms[1].sh.add(paper); m.paper = paper;
  return m;
}

// Der Bootsbauer aus Papier: gefaltete, kantige Figur
export function paperManModel() {
  const paper = new THREE.MeshStandardMaterial({ color: 0xeee5d0, roughness: 0.95, flatShading: true });
  const m = humanoid({ coat: 0xeee5d0, legs: 0xe2d8c0, skin: 0xeee5d0 });
  m.root.traverse(o => { if (o.isMesh) { o.material = paper; } });
  m.head.clear();
  const h = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), paper); h.scale.set(0.9, 1.25, 0.8); h.castShadow = true; m.head.add(h);
  const fold = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.2, 3), paper); fold.position.y = 0.2; fold.rotation.y = 0.5; m.head.add(fold);   // Papierhut
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.008, 0.01), M(0x3a3a4a)); e.position.set(s * 0.05, 0.02, 0.12); m.head.add(e); }
  return m;
}

// Die Radiererin: ein kleines Mädchen im gelben Regenmantel mit einem riesigen Radiergummi
export function girlModel() {
  const m = humanoid({ coat: 0xf0c020, legs: 0x3a4a6a, skin: 0xe8c8a8, scale: 0.68, hair: 0x6a4020, dress: true, dressColor: 0xf0c020 });
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), M(0xf0c020, 0.45)); hood.scale.set(1.05, 1.15, 1.15); hood.position.set(0, 0.01, -0.01); m.head.add(hood);
  const eraser = new THREE.Group();
  const e1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.32, 0.26), M(0xe88a9a, 0.8)); e1.castShadow = true; eraser.add(e1);
  const e2 = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.33, 0.27), M(0x3a6ab8, 0.8)); e2.position.x = 0.16; eraser.add(e2);
  eraser.position.set(0, -0.7, 0.18); eraser.rotation.set(0.2, 0.3, 1.2); m.arms[1].sh.add(eraser); m.eraser = eraser;
  return m;
}

// Die Kollegin mit den tausend Bleistiften: Dutt voller Stifte, Brille, Strickjacke
export function pencilLadyModel() {
  const m = humanoid({ coat: 0x5a6a4a, legs: 0x3a3a3a, skin: 0xdcc0a0, hair: 0x8a8a8a, dress: true, dressColor: 0x4a4a5a, hunch: 0.12 });
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), M(0x8a8a8a, 0.9)); bun.position.set(0, 0.12, -0.07); m.head.add(bun);
  const cols = [0xd8b030, 0xc83a3a, 0x3a6ac8, 0x3a9a5a, 0x2a2a2a];
  const pencils = [];
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, t = (i % 7) / 7;
    const g = new THREE.CylinderGeometry(0.006, 0.006, 0.22, 6); g.rotateX(Math.PI / 2 * 0.0);
    const p = new THREE.Mesh(g, M(cols[i % cols.length], 0.6));
    p.position.set(Math.cos(a) * 0.05, 0.15 + t * 0.06, -0.07 + Math.sin(a) * 0.05);
    p.rotation.set(Math.sin(a) * 0.9, 0, Math.cos(a) * 0.9);
    m.head.add(p); pencils.push(p);
  }
  for (const s of [-1, 1]) { const gl = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.005, 6, 14), M(0x3a2a1a, 0.4)); gl.position.set(s * 0.045, 0.025, 0.115); m.head.add(gl); }
  return m;
}
