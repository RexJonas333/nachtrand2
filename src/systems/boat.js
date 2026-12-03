// Das Faltboot: ein großes Papierschiffchen. Wird an Slipanlagen und Anlegern zu Wasser gelassen,
// fährt nur auf Tinte, die tief genug steht, und nur durch offene Schleusen. Mit E legt man an.
// Verlassen bleibt es vertäut liegen; daneben stehend lässt es sich wieder falten.
import * as THREE from 'three';
import { clamp, damp, dampAngle, lerp } from '../core/math.js';

export function paperBoatGeometry() {
  // Klassisches Papierschiff: ausgestellter Rumpf, in der Mitte zwei Segeldreiecke
  const L = 2.3, Wb = 0.55, Wt = 0.95, H = 0.62;
  const v = [];
  const tri = (a, b, c) => v.push(...a, ...b, ...c);
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const bot = [[-L * 0.75, 0, -Wb], [L * 0.75, 0, -Wb], [L * 0.75, 0, Wb], [-L * 0.75, 0, Wb]];
  const top = [[-L, H, -Wt], [L, H, -Wt], [L, H, Wt], [-L, H, Wt]];
  quad(bot[3], bot[2], bot[1], bot[0]);
  quad(bot[0], bot[1], top[1], top[0]);   // Bordwand links
  quad(bot[2], bot[3], top[3], top[2]);   // rechts
  tri(bot[1], bot[2], top[2]); tri(bot[1], top[2], top[1]);   // Bug
  tri(bot[3], bot[0], top[0]); tri(bot[3], top[0], top[3]);   // Heck
  // Segel: zwei gefaltete Dreiecke über der Mitte
  const peak = [0, 1.85, 0];
  tri([-0.9, H, -Wt * 0.15], [0.9, H, -Wt * 0.15], peak);
  tri([0.9, H, Wt * 0.15], [-0.9, H, Wt * 0.15], peak);
  tri([-0.9, H, -Wt * 0.15], peak, [-0.9, H, Wt * 0.15]);
  tri([0.9, H, Wt * 0.15], peak, [0.9, H, -Wt * 0.15]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

export class Boat {
  constructor(game) {
    this.g = game;
    this.state = 'pocket';           // pocket | moored | driving
    this.pos = new THREE.Vector3(); this.yaw = 0; this.speed = 0; this.q = null;
    this.lightPos = new THREE.Vector3(0, -100, 0);
    this.bob = 0;
  }
  // Mesh in der Region anlegen (bei jedem Regionsaufbau neu)
  attach(R) {
    this.R = R;
    const paper = new THREE.MeshStandardMaterial({ color: 0xf1e6cf, roughness: 0.9, side: THREE.DoubleSide, flatShading: true });
    const grp = new THREE.Group(); grp.userData.dyn = true; grp.visible = false;
    const hull = new THREE.Mesh(paperBoatGeometry(), paper); hull.castShadow = true; grp.add(hull);
    // Faltkanten als feine Linien
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(hull.geometry, 20), new THREE.LineBasicMaterial({ color: 0x8a7a60, transparent: true, opacity: 0.55 }));
    grp.add(edges);
    // Laterne am Bug
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.2, 5), R.mats.woodDark); pole.position.set(2.05, 1.2, 0); grp.add(pole);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), R.mats.glowWarm); lamp.position.set(2.05, 1.85, 0); grp.add(lamp);
    const glow = R.sprite(new THREE.Vector3(), 1.3, 0xffb060, 0.7); grp.add(glow); glow.position.set(2.05, 1.85, 0);
    R.add(grp); this.mesh = grp;
    R.light(this.lightPos, 0xffb060, () => this.state === 'pocket' ? 0 : 3.2, 9);
    // vertäutes Boot: Interaktion zum Einsteigen und Falten
    R.interact({ id: 'boat_board', radius: 3.2, posFn: () => this.pos.clone().setY(this.pos.y + 0.5), pos: this.pos,
      enabled: () => this.state === 'moored' && this.floating(),
      label: () => 'Ins Faltboot steigen', action: () => this.board() });
    R.interact({ id: 'boat_fold', radius: 3.2, posFn: () => this.pos.clone().setY(this.pos.y + 0.3), pos: this.pos,
      enabled: () => this.state === 'moored' && !this.floating(),
      label: () => 'Faltboot zusammenfalten', action: () => this.fold() });
    const st = this.g.save.data.boat;
    if (st && st.region === R.id && st.state === 'moored') { this.state = 'moored'; this.pos.set(st.x, 0, st.z); this.yaw = st.yaw; }
    else this.state = 'pocket';
    this.place();
  }
  store() {
    if (!this.R) return;
    this.g.save.data.boat = this.state === 'pocket' ? { state: 'pocket' } : { state: 'moored', region: this.R.id, x: this.pos.x, z: this.pos.z, yaw: this.yaw };
  }
  get city() { return this.R && this.R.city; }
  floating() { return !!(this.city && this.city.floatAt(this.pos.x, this.pos.z)); }
  waterY() {
    const c = this.city; if (!c) return 0;
    const k = c.at(this.pos.x, this.pos.z);
    const lv = k ? c.level(k.q) : 0, top = c.topAt(this.pos.x, this.pos.z) ?? 0;
    return Math.max(lv, top + 0.05);
  }
  // An einer Slipanlage oder einem Anleger zu Wasser lassen: at = Wasserpunkt, yaw = Richtung aufs Wasser
  launch(at, yaw) {
    if (!this.g.save.data.tools.boat) return false;
    if (!this.city.floatAt(at.x, at.z)) { this.g.toast('Hier ist keine Tinte', 'Das Faltboot braucht Tinte unter dem Kiel. Läute die Glocke des Viertels.'); return false; }
    this.pos.set(at.x, 0, at.z); this.yaw = yaw; this.speed = 0;
    this.g.audio.play('paper');
    this.board();
    return true;
  }
  board() {
    const g = this.g;
    this.state = 'driving'; g.vehicle = this; this.mesh.visible = true;
    g.player.vel.set(0, 0, 0);
    this.q = this.city.at(this.pos.x, this.pos.z)?.q;
    g.hud.toast('Im Faltboot', 'Fahren mit den Bewegungstasten. Anlegen mit E, wo ein Kai nah genug ist.');
    this.store();
  }
  fold() {
    this.state = 'pocket'; this.mesh.visible = false; this.g.audio.play('paper');
    this.g.hud.toast('Gefaltet', 'Das Boot steckt wieder in der Tasche. An Slipanlagen und Anlegern lässt es sich neu entfalten.');
    this.store();
  }
  // Anlegestelle vor, neben oder hinter dem Boot suchen
  landing() {
    const c = this.city, col = this.R.collision, L = this.waterY();
    // Slipanlagen und Anleger: immer ein trockener Ausstieg, egal bei welchem Wasserstand
    for (const s of this.R.slipSpots || []) {
      if (Math.hypot(this.pos.x - s.water.x, this.pos.z - s.water.z) > 7) continue;
      const gy = col.ground(s.land.x, s.land.z, L + 4).y, w = c.waterAt(s.land.x, s.land.z);
      if (w === null || w < gy - 0.05) return { x: s.land.x, z: s.land.z, y: gy };
    }
    const best = [];
    for (const a of [0, 0.5, -0.5, 1.0, -1.0, 1.57, -1.57, 2.4, -2.4, Math.PI]) {
      for (const r of [1.8, 2.6, 3.4, 4.2, 5.0]) {
        const x = this.pos.x + Math.cos(this.yaw + a) * r, z = this.pos.z - Math.sin(this.yaw + a) * r;
        const k = c.at(x, z);
        if (k && k.q !== c.at(this.pos.x, this.pos.z)?.q && !c.same(k.q, c.at(this.pos.x, this.pos.z)?.q)) continue;
        const gy = col.ground(x, z, L + 1.8).y;
        if (gy < L - 0.2 || gy > L + 1.7) continue;
        const w = c.waterAt(x, z); if (w !== null && w > gy - 0.05) continue;
        if (col.ceiling && col.ceiling(x, z, gy + 1.8, gy) < gy + 1.7) continue;
        best.push({ x, z, y: gy, s: r + Math.abs(a) * 0.6 });
      }
    }
    best.sort((a, b) => a.s - b.s);
    return best[0] || null;
  }
  leave() {
    const l = this.landing();
    if (!l) { this.g.toast('Kein Anleger', 'Fahr näher an einen Kai, eine Treppe oder einen Steg.'); return; }
    const g = this.g, P = g.player;
    this.state = 'moored'; g.vehicle = null; this.speed = 0;
    P.place(l.x, l.z, Math.atan2(l.x - this.pos.x, l.z - this.pos.z));
    P.position.y = l.y + 0.05; P.lastSafe.copy(P.position); P.mode = 'walk'; P.onGround = true;
    g.audio.play('step');
    this.store();
  }
  place() {
    if (!this.mesh) return;
    this.mesh.visible = this.state !== 'pocket';
    const y = this.waterY() + this.bob;
    this.mesh.position.set(this.pos.x, y, this.pos.z);
    this.mesh.rotation.set(Math.sin(this.g.time * 1.3) * 0.03, this.yaw, Math.sin(this.g.time * 0.9) * 0.025 + this.speed * 0.004);
    this.lightPos.set(this.pos.x + Math.cos(this.yaw) * 2.05, y + 1.85, this.pos.z - Math.sin(this.yaw) * 2.05);
  }
  // Prüft Rumpfpunkte an einer Position
  fits(x, z, yaw) {
    const c = this.city, q = c.at(this.pos.x, this.pos.z)?.q;
    for (const [u, v] of [[2.2, 0], [-2.0, 0], [0, 0.9], [0, -0.9], [1.4, 0.7], [1.4, -0.7], [-1.4, 0.7], [-1.4, -0.7]]) {
      const px = x + Math.cos(yaw) * u + Math.sin(yaw) * v, pz = z - Math.sin(yaw) * u + Math.cos(yaw) * v;
      if (!c.floatAt(px, pz, q)) return false;
    }
    return true;
  }
  update(dt, inp, camYaw) {
    if (this.state === 'moored') { this.bob = damp(this.bob, 0, 3, dt); this.place(); return; }
    if (this.state !== 'driving') { this.place(); return; }
    const g = this.g, P = g.player;
    // Eingabe relativ zur Kamera, Boot dreht sich zur gewünschten Richtung
    const mx = inp.move.x, my = inp.move.y, mag = Math.min(1, Math.hypot(mx, my));
    let want = 0;
    if (mag > 0.1) {
      const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
      const dx = fx * my - fz * mx, dz = fz * my + fx * mx;            // wie bei der Figur
      const goal = Math.atan2(-dz, dx);                                   // Bootskonvention: vorne = (cos, −sin)
      this.yaw = dampAngle(this.yaw, goal, 2.2, dt);
      const diff = Math.abs(((goal - this.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      want = mag * (inp.run ? 7.2 : 5.0) * clamp(1.2 - diff, 0, 1) * (g.save.data.upgrades.boatyard ? 1.25 : 1);
    }
    this.speed = damp(this.speed, want, want > this.speed ? 1.6 : 2.4, dt);
    const nx = this.pos.x + Math.cos(this.yaw) * this.speed * dt, nz = this.pos.z - Math.sin(this.yaw) * this.speed * dt;
    if (this.fits(nx, nz, this.yaw)) { this.pos.x = nx; this.pos.z = nz; }
    else if (this.fits(nx, this.pos.z, this.yaw)) { this.pos.x = nx; this.speed *= 0.7; }
    else if (this.fits(this.pos.x, nz, this.yaw)) { this.pos.z = nz; this.speed *= 0.7; }
    else { if (this.speed > 2.5) { g.audio.play('bump'); g.cameraRig.shake(0.08); } this.speed = 0; }
    // Fällt die Tinte unter dem Boot, sitzt es auf: aussteigen erzwingen
    if (!this.floating()) {
      const l = this.landing();
      if (l) this.leave();
      else { this.state = 'moored'; g.vehicle = null; P.place(this.pos.x, this.pos.z, P.yaw); P.position.y = (this.city.topAt(this.pos.x, this.pos.z) ?? P.position.y) + 0.05; }
      g.toast('Auf Grund gelaufen', 'Die Tinte ist abgelaufen. Das Boot liegt im Schlick.');
      this.store();
      return;
    }
    this.bob = Math.sin(g.time * 2.1) * 0.04;
    this.place();
    // Figur steht im Boot und stakt
    P.position.set(this.pos.x - Math.cos(this.yaw) * 0.9, this.mesh.position.y + 0.18, this.pos.z + Math.sin(this.yaw) * 0.9);
    P.yaw = Math.atan2(Math.cos(this.yaw), -Math.sin(this.yaw));
    P.model.root.position.copy(P.position); P.model.root.rotation.y = P.yaw;
    P.model.animate(dt, { speed: 0, mode: 'walk', yaw: P.yaw, vy: 0, lean: 0, time: g.time });
    this.q = this.city.at(this.pos.x, this.pos.z)?.q;
  }
}
