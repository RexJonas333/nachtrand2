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
    this.follow = null; this.trail = []; this.viewDist = region.npcView || 110;
    model.root.position.copy(this.pos); model.root.rotation.y = yaw; model.root.userData.dyn = true;
    region.add(model.root);
    region.residents.push(id);
    this.talk = talk;
    this.interact = region.interact({
      id: 'npc_' + id, pos: this.pos, radius, ghostOk: true, posFn: () => this.pos.clone().setY(this.pos.y + 1.2),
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
  m.hood = hood;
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

// ---------------- Bewohner des Tanzwalds ----------------
// Eule: runder Körper, Gesichtsscheibe, Federohren. Als Dirigent im Frack, als Bassistin mit Kontrabass.
export function owlModel({ tails = false, bass = false, color = 0x8a6a4a } = {}) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const fe = M(color, 0.95), light = M(0xe8d8b8, 0.95), dark = M(0x1a1410, 0.3);
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), tails ? M(0x16161c, 0.6) : fe); torso.scale.set(1, 1.25, 0.95); torso.position.y = 0.62; torso.castShadow = true; body.add(torso);
  const bib = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 10, -0.9, 1.8, 0.4, 1.6), tails ? M(0xf4f0e6, 0.5) : light); bib.position.set(0, 0.62, 0.04); bib.scale.set(1, 1.25, 1); body.add(bib);
  if (tails) { const tie = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.03), dark); tie.position.set(0, 0.98, 0.37); body.add(tie); for (const s of [-1, 1]) { const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.04), M(0x16161c, 0.6)); tail.position.set(s * 0.12, 0.3, -0.36); tail.rotation.x = 0.25; body.add(tail); } }
  const head = new THREE.Group(); head.position.y = 1.22; body.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), fe); skull.scale.set(1.15, 0.95, 1); skull.castShadow = true; head.add(skull);
  const disk = new THREE.Mesh(new THREE.CircleGeometry(0.26, 18), light); disk.position.set(0, -0.02, 0.29); disk.scale.x = 1.3; head.add(disk);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), M(0xf2c84a, 0.25, { emissive: 0x4a3010, emissiveIntensity: 0.6 })); eye.position.set(s * 0.13, 0.02, 0.27); head.add(eye);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), dark); pup.position.set(s * 0.135, 0.02, 0.35); head.add(pup);
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 5), fe); tuft.position.set(s * 0.22, 0.28, 0.02); tuft.rotation.z = -s * 0.4; head.add(tuft);
  }
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 5), M(0x3a3020, 0.4)); beak.rotation.x = Math.PI / 2 + 0.6; beak.position.set(0, -0.08, 0.33); head.add(beak);
  if (tails) { const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.26, 16), dark); hat.position.y = 0.36; head.add(hat); const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.02, 16), dark); brim.position.y = 0.24; head.add(brim); }
  const wings = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * 0.38, 0.85, 0); body.add(w);
    const wm = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), tails ? M(0x16161c, 0.6) : fe); wm.scale.set(0.45, 1.3, 0.9); wm.position.y = -0.18; w.add(wm);
    wings.push(w);
  }
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 4), M(0xc8a030, 0.6)); f.position.set(s * 0.14, 0.05, 0.12); f.rotation.x = Math.PI / 2; body.add(f); }
  const out = { root, body, head, wings };
  if (tails) { const baton = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.45, 5), M(0xf4f0e6, 0.4)); baton.position.set(0, -0.36, 0.18); baton.rotation.x = 1.2; wings[1].add(baton); out.baton = baton; }
  if (bass) {
    const inst = new THREE.Group(); inst.position.set(0.32, 0.0, 0.42); inst.rotation.set(-0.15, -0.5, 0.18); root.add(inst);
    const wood = M(0x7a3a1a, 0.4);
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), wood); b1.scale.set(1, 1.0, 0.35); b1.position.y = 0.5; inst.add(b1);
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), wood); b2.scale.set(1, 1.0, 0.35); b2.position.y = 0.98; inst.add(b2);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.05), dark); neck.position.y = 1.55; inst.add(neck);
    const scroll = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.02, 6, 10), dark); scroll.position.y = 2.02; inst.add(scroll);
    for (let k = 0; k < 4; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.004, 1.5, 0.004), M(0xd8d0c0, 0.3)); st.position.set(-0.03 + k * 0.02, 1.15, 0.13); inst.add(st); }
    out.inst = inst;
  }
  root.scale.setScalar(tails ? 1.05 : 1.15);
  return out;
}

// Trommel-Specht: schwarz-weiß mit roter Kappe, eine kleine Trommel umgehängt
export function woodpeckerModel() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const blk = M(0x1a1a1e, 0.6), wht = M(0xeeeeea, 0.7), red = M(0xc0201a, 0.5);
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), blk); torso.scale.set(0.9, 1.4, 0.9); torso.position.y = 0.42; torso.castShadow = true; body.add(torso);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 8), wht); chest.scale.set(0.8, 1.3, 0.6); chest.position.set(0, 0.42, 0.08); body.add(chest);
  const head = new THREE.Group(); head.position.y = 0.8; body.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), blk));
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.152, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.4), red); cap.position.y = 0.01; head.add(cap);
  for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), wht); st.position.set(s * 0.1, -0.02, 0.06); head.add(st); const e = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), M(0x080808, 0.1)); e.position.set(s * 0.1, 0.02, 0.1); head.add(e); }
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.26, 5), M(0x5a5048, 0.4)); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0, 0.24); head.add(beak);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.04), blk); tail.position.set(0, 0.12, -0.18); tail.rotation.x = 0.4; body.add(tail);
  const drum = new THREE.Group(); drum.position.set(0, 0.28, 0.26); body.add(drum);
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 18), M(0xb03030, 0.5)); shell.rotation.x = Math.PI / 2 - 0.5; drum.add(shell);
  const skin = new THREE.Mesh(new THREE.CircleGeometry(0.155, 18), M(0xf0e8d8, 0.8)); skin.position.set(0, 0.03, 0.06); skin.rotation.x = -0.5 - Math.PI / 2 + Math.PI; drum.add(skin);
  root.scale.setScalar(1.25);
  return { root, body, head, drum };
}

// Geigen-Grille: grüner Körper, lange Fühler, eine winzige Geige
export function cricketModel() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const g = M(0x4a7a3a, 0.5), dk = M(0x2a4a20, 0.6);
  const abd = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.32, 4, 10), g); abd.position.set(0, 0.42, -0.12); abd.rotation.x = 0.9; abd.castShadow = true; body.add(abd);
  const thx = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), g); thx.position.y = 0.62; body.add(thx);
  const head = new THREE.Group(); head.position.set(0, 0.8, 0.04); body.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), g));
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), M(0x101010, 0.1)); e.position.set(s * 0.07, 0.02, 0.07); head.add(e);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.7, 4), dk); ant.position.set(s * 0.05, 0.36, -0.08); ant.rotation.set(-0.6, 0, s * 0.3); head.add(ant);
    for (const k of [0, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.01, 0.55, 4), dk); leg.position.set(s * 0.12, 0.25, -0.05 - k * 0.2); leg.rotation.set(0.3 + k * 0.5, 0, s * 0.35); body.add(leg); }
  }
  const wings = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 6), M(0x6a8a4a, 0.4, { transparent: true, opacity: 0.85 })); wings.scale.set(0.9, 0.3, 2.2); wings.position.set(0, 0.55, -0.22); wings.rotation.x = 0.85; body.add(wings);
  const arms = [];
  for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 0.1, 0.66, 0.05); body.add(a); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.01, 0.28, 4), dk); l.position.y = -0.14; a.add(l); arms.push(a); }
  const violin = new THREE.Group(); violin.position.set(-0.06, 0.74, 0.12); violin.rotation.set(0.3, 0.2, 0.9); body.add(violin);
  const vb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), M(0x9a4a1a, 0.35)); vb.scale.set(1, 1.6, 0.4); violin.add(vb);
  const vn = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.14, 0.015), M(0x1a1410, 0.4)); vn.position.y = 0.15; violin.add(vn);
  const bow = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.3, 4), M(0xd8c8a0, 0.5)); bow.position.set(0.02, -0.12, 0); bow.rotation.z = 1.3; arms[1].add(bow);
  root.scale.setScalar(1.35);
  return { root, body, head, arms, bow, violin };
}

// Mauerblume: eine schüchterne Blume an der Mauer. Blütenkopf mit Gesicht, Blätter als Hände.
export function wallflowerModel() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.5, 6), M(0x3a6a2a, 0.8)); stem.position.y = 0.75; body.add(stem);
  const leaves = [];
  for (const s of [-1, 1]) { const l = new THREE.Group(); l.position.set(0, 0.8, 0); body.add(l); const lm = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), M(0x4a8a3a, 0.7)); lm.scale.set(2.2, 0.25, 1); lm.position.x = s * 0.24; l.add(lm); leaves.push({ g: l, s }); }
  const head = new THREE.Group(); head.position.y = 1.62; body.add(head);
  const petals = [];
  for (let k = 0; k < 10; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), M(0xd86a8a, 0.6, { side: THREE.DoubleSide })); const a = k / 10 * Math.PI * 2; p.scale.set(0.7, 1.8, 0.25); p.position.set(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0); p.rotation.z = a - Math.PI / 2; head.add(p); petals.push(p); }
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.14, 16), M(0xf0c860, 0.7)); face.position.z = 0.03; head.add(face);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), M(0x2a1a10, 0.3)); e.position.set(s * 0.045, 0.02, 0.05); head.add(e); const blush = new THREE.Mesh(new THREE.CircleGeometry(0.025, 8), M(0xe08070, 0.8)); blush.position.set(s * 0.08, -0.03, 0.045); head.add(blush); }
  root.scale.setScalar(1.1);
  return { root, body, head, petals, leaves };
}

// Ein Paar Tanzschuhe ohne Besitzer: schwarz, blank, mit Schnürsenkeln aus Tauwerk
export function shoesModel() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const lack = M(0x101014, 0.18, { metalness: 0.2 }), rope = M(0xb8a684, 1);
  const feet = [];
  for (const s of [-1, 1]) {
    const f = new THREE.Group(); f.position.set(s * 0.13, 0, 0); body.add(f);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.035, 0.3), M(0x2a1a12, 0.7)); sole.position.y = 0.018; f.add(sole);
    const up = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), lack); up.scale.set(0.75, 0.9, 2.0); up.position.set(0, 0.035, 0.0); up.castShadow = true; f.add(up);
    const heel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.07), lack); heel.position.set(0, 0.06, -0.11); f.add(heel);
    const lace = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 4, 10), rope); lace.position.set(0, 0.11, 0.03); lace.rotation.x = Math.PI / 2; f.add(lace);
    feet.push(f);
  }
  return { root, body, feet };
}

// Die Kerze, die nicht ausgehen will: Wachs mit Gesicht, Messingschale
export function candleModel() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.04, 14), M(0xc89a52, 0.3, { metalness: 1 })); dish.position.y = 0.02; body.add(dish);
  const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.075, 0.42, 14), M(0xf2e8d2, 0.5, { emissive: 0x6a4010, emissiveIntensity: 0.25 })); wax.position.y = 0.25; wax.castShadow = true; body.add(wax);
  for (let k = 0; k < 4; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), M(0xf2e8d2, 0.5)); d.scale.y = 2.2; d.position.set(Math.cos(k * 1.7) * 0.072, 0.36 - k * 0.05, Math.sin(k * 1.7) * 0.072); body.add(d); }
  const head = new THREE.Group(); head.position.y = 0.3; body.add(head);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 4), M(0x2a1a10, 0.3)); e.position.set(s * 0.025, 0.02, 0.07); head.add(e); }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.003, 4, 8, Math.PI), M(0x2a1a10, 0.3)); mouth.position.set(0, -0.015, 0.071); mouth.rotation.z = Math.PI; head.add(mouth);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.09, 8), new THREE.MeshBasicMaterial({ color: 0xffd080 })); flame.position.y = 0.52; body.add(flame);
  root.scale.setScalar(2.2);
  return { root, body, head, flame };
}

// ---- Region 4: Papierwüste ----
// Der Geist eines Landvermessers: durchscheinend, Mütze mit Schirm, Messlatte über der Schulter
export function surveyorGhostModel() {
  const m = humanoid({ coat: 0xbcd0e0, legs: 0xa8bccc, skin: 0xd8e4ee, hunch: 0.08 });
  const ghost = new THREE.MeshStandardMaterial({ color: 0xcfe0f0, emissive: 0x6a90c0, emissiveIntensity: 0.45, transparent: true, opacity: 0.55, roughness: 0.6, depthWrite: false });
  m.root.traverse(o => { if (o.isMesh) { o.material = ghost; o.castShadow = false; } });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 14), ghost); cap.position.y = 0.13; m.head.add(cap);
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.1), ghost); brim.position.set(0, 0.1, 0.12); m.head.add(brim);
  const rod = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.2, 0.04), new THREE.MeshStandardMaterial({ color: 0xd84a3a, emissive: 0x803020, emissiveIntensity: 0.4, transparent: true, opacity: 0.7 }));
  rod.position.set(0, -0.3, 0.05); rod.rotation.z = 0.15; m.arms[1].sh.add(rod);
  for (let k = 0; k < 5; k++) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.2, 0.045), new THREE.MeshStandardMaterial({ color: 0xf0f0f0, transparent: true, opacity: 0.7 })); w.position.y = -1.2 + k * 0.44; rod.add(w); }
  m.ghost = ghost;
  return m;
}

// Der Fehlerteufel: klein, rot, mit Bleistift-Schwanz und Radiergummi-Hörnchen
export function devilModel() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const red = M(0xb83a2a, 0.6), dark = M(0x2a1a1a, 0.5);
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), red); torso.scale.set(1, 1.2, 0.9); torso.position.y = 0.45; torso.castShadow = true; body.add(torso);
  const head = new THREE.Group(); head.position.y = 0.82; body.add(head);
  const sk = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), red); sk.castShadow = true; head.add(sk);
  for (const s of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 8), M(0xe88a9a, 0.8)); horn.position.set(s * 0.09, 0.15, 0); horn.rotation.z = -s * 0.35; head.add(horn);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), M(0xfff0c0, 0.3, { emissive: 0xffe080, emissiveIntensity: 0.8 })); eye.position.set(s * 0.06, 0.03, 0.14); head.add(eye);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.3, 6), dark); leg.position.set(s * 0.09, 0.15, 0); body.add(leg);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.28, 6), red); arm.position.set(s * 0.24, 0.5, 0.02); arm.rotation.z = s * 0.7; body.add(arm);
  }
  const grin = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.01, 4, 10, Math.PI), dark); grin.position.set(0, -0.04, 0.15); grin.rotation.z = Math.PI; head.add(grin);
  const tail = new THREE.Group(); tail.position.set(0, 0.35, -0.18); body.add(tail);
  const pencil = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6), M(0xe0b040, 0.6)); pencil.rotation.x = -1.0; pencil.position.set(0, 0.1, -0.2); tail.add(pencil);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.08, 6), dark); tip.position.set(0, 0.25, -0.38); tip.rotation.x = -1.0 + Math.PI; tail.add(tip);
  root.scale.setScalar(1.1);
  return { root, body, head, tail };
}

// Die Druckerin: Schürze voller Druckerschwärze, Augenschirm, Ärmelschoner
export function printerModel() {
  const m = humanoid({ coat: 0x4a5a6a, legs: 0x2a2a30, skin: 0xd8b898, hair: 0x3a2a20, dress: true, dressColor: 0x2a2a34 });
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.6, 0.02), M(0x1a1a22, 0.9)); apron.position.set(0, -0.05, 0.17); m.spine.add(apron);
  const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 16, 1, true, -1.2, 2.4), M(0x2a7a5a, 0.4, { side: THREE.DoubleSide, transparent: true, opacity: 0.85 })); visor.position.y = 0.06; visor.rotation.x = 0.25; m.head.add(visor);
  for (const s of [-1, 1]) { const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.18, 8), M(0x1a1a22)); sl.position.y = -0.48; m.arms[s > 0 ? 1 : 0].sh.add(sl); }
  return m;
}

// Das Kamel aus gefalteten Karten: kantig, mit Höhenlinien bemalt; fold 1 = ganz, 0 = aufgelöst
export function camelModel() {
  const paper = new THREE.MeshStandardMaterial({ color: 0xe8dcbc, roughness: 0.95, flatShading: true, transparent: true, opacity: 1 });
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const add = (geo, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, paper); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; body.add(m); return m; };
  add(new THREE.OctahedronGeometry(0.6, 0).scale(1, 0.55, 1.5), 0, 1.45, 0);
  add(new THREE.ConeGeometry(0.32, 0.5, 4), 0, 1.95, -0.25, 0, 0.78);
  add(new THREE.ConeGeometry(0.3, 0.45, 4), 0, 1.92, 0.35, 0, 0.78);
  const neck = add(new THREE.BoxGeometry(0.2, 0.9, 0.22), 0, 1.85, 0.85, 0.55);
  const head = add(new THREE.OctahedronGeometry(0.2, 0).scale(0.8, 0.7, 1.6), 0, 2.3, 1.15);
  const legs = [];
  for (const [x, z] of [[-0.25, -0.55], [0.25, -0.55], [-0.25, 0.55], [0.25, 0.55]]) legs.push(add(new THREE.BoxGeometry(0.12, 1.2, 0.12).translate(0, -0.6, 0), x, 1.25, z));
  return { root, body, head, neck, legs, paper };
}

// ---------------- Region 5: Das Haus am Deich ----------------
// Anke mit sechs: rotes Kleid, blonde Zöpfe, Papierkrone
export function ankeModel() {
  const m = humanoid({ coat: 0xc8402e, legs: 0xe8e0d0, skin: 0xf0d0b0, scale: 0.6, hair: 0xe0b860, dress: true, dressColor: 0xc8402e });
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.16, 3, 6), M(0xe0b860, 0.9)); b.position.set(s * 0.13, -0.06, -0.03); b.rotation.z = s * 0.3; m.head.add(b); }
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.09, 10, 1, true), M(0xf2c94c, 0.6, { side: THREE.DoubleSide, emissive: 0x403010 }));
  crown.position.y = 0.13; m.head.add(crown);
  for (let k = 0; k < 6; k++) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.06, 4), M(0xf2c94c, 0.6)); const a = k / 6 * Math.PI * 2; t.position.set(Math.cos(a) * 0.13, 0.2, Math.sin(a) * 0.13); m.head.add(t); }
  return m;
}
// Der Hund, der eine Pfütze ist: flache Wasserfläche mit Ohren, Augen und Schwanz aus Wasser
export function puddleDogModel() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const water = new THREE.MeshStandardMaterial({ color: 0x3a5a7a, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.85, emissive: 0x0a1a2a });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(0.75, 20), water); pool.rotation.x = -Math.PI / 2; pool.scale.set(1, 1.35, 1); pool.position.y = 0.03; body.add(pool);
  const head = new THREE.Group(); head.position.set(0, 0.03, 0.85); body.add(head);
  const hp = new THREE.Mesh(new THREE.CircleGeometry(0.32, 14), water); hp.rotation.x = -Math.PI / 2; head.add(hp);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), water); ear.scale.set(0.8, 0.5, 1.4); ear.position.set(s * 0.26, 0.0, -0.05); head.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x8090a0, emissiveIntensity: 0.4 })); eye.position.set(s * 0.1, 0.04, 0.1); head.add(eye);
  }
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.4, 3, 6), water); tail.position.set(0, 0.25, -0.95); tail.rotation.x = -0.6; body.add(tail);
  return { root, body, head, tail, water, pool };
}
// Der Wetterhahn: Blech auf einem Pfeil, mit Himmelsrichtungen
export function weathercockModel() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const tin = M(0x9a7a3a, 0.35, { metalness: 0.85 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.4, 6), tin); pole.position.y = 1.2; root.add(pole);
  for (const [a, l] of [[0, 'N'], [Math.PI / 2, 'O'], [Math.PI, 'S'], [-Math.PI / 2, 'W']]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.9), tin); arm.position.set(Math.sin(a) * 0.45, 1.3, -Math.cos(a) * 0.45); arm.rotation.y = a; root.add(arm); void l; }
  const vane = new THREE.Group(); vane.position.y = 2.3; body.add(vane);
  const arrow = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 1.8), tin); vane.add(arrow);
  const tipG = new THREE.ConeGeometry(0.12, 0.3, 4); tipG.rotateX(Math.PI / 2); const tip = new THREE.Mesh(tipG, tin); tip.position.z = 1.0; vane.add(tip);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.35, 0.4), tin); fl.position.z = -0.85; vane.add(fl);
  // Hahn als flaches Blechprofil
  const sh = new THREE.Shape();
  [[-0.5, 0], [-0.3, 0.25], [-0.6, 0.65], [-0.35, 0.55], [-0.15, 0.4], [0.1, 0.45], [0.25, 0.7], [0.42, 0.72], [0.48, 0.58], [0.6, 0.55], [0.45, 0.45], [0.35, 0.2], [0.15, 0.0]].forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y));
  const cock = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }), tin); cock.rotation.y = -Math.PI / 2; cock.position.set(0.015, 0.02, -0.1); cock.scale.setScalar(1.3); vane.add(cock);
  const comb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), M(0xb83a2a, 0.5)); comb.position.set(0, 1.0, 0.45); vane.add(comb);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), M(0xf0e8d0, 0.3, { emissive: 0xffe0a0, emissiveIntensity: 0.6 })); eye.position.set(0.04, 0.88, 0.5); vane.add(eye);
  return { root, body, vane, head: vane };
}
// Nachbar mit Gartenhut und Gummistiefeln
export function neighbourModel() {
  const m = humanoid({ coat: 0x4a6a3a, legs: 0x2a3a5a, skin: 0xd8b090, hat: 'straw', hunch: 0.15 });
  const boots = M(0x2a5a2a, 0.4);
  m.legs.forEach(l => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.35, 8), boots); b.position.y = -0.7; l.add(b); });
  const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.25, 8), M(0x2a7a2a, 0.5)); noz.rotation.x = Math.PI / 2; noz.position.set(0, -0.65, 0.12); m.arms[1].sh.add(noz);
  return m;
}
// Schaf: Wollwolke auf vier Beinen
export function sheepModel(seed = 1) {
  const r = rng(seed);
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const wool = M(0xece6d8, 1), dark = M(0x2a2622, 0.8);
  const wg = [];
  for (let k = 0; k < 7; k++) { const g = new THREE.IcosahedronGeometry(0.32 + r() * 0.1, 1); g.translate(r.range(-0.22, 0.22), 0.78 + r.range(-0.08, 0.1), r.range(-0.4, 0.4)); wg.push(g); }
  const fleece = new THREE.Mesh(mergeGeometries(wg), wool); fleece.castShadow = true; body.add(fleece);
  const head = new THREE.Group(); head.position.set(0, 0.85, 0.6); body.add(head);
  const hg = [new THREE.BoxGeometry(0.2, 0.22, 0.32).translate(0, 0, 0.08)];
  for (const s of [-1, 1]) hg.push(new THREE.BoxGeometry(0.16, 0.05, 0.08).rotateZ(s * 0.4).translate(s * 0.15, 0.06, 0));
  head.add(new THREE.Mesh(mergeGeometries(hg), dark));
  const legs = [];
  for (const [x, z] of [[-0.15, -0.3], [0.15, -0.3], [-0.15, 0.3], [0.15, 0.3]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.55, 0.07).translate(0, -0.27, 0), dark); l.position.set(x, 0.55, z); body.add(l); legs.push(l); }
  return { root, body, head, legs };
}
