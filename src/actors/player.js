// Mira, die Kartografin: prozedurales Modell mit Kompassrosen-Gesicht und eine Figurensteuerung
// mit Laufen, Rennen, Springen, Gleiten und Klettern an Steilhängen (mit Ausdauer).
import * as THREE from 'three';
import { PHYS, WORLD } from '../core/config.js';
import { clamp, damp, dampAngle, lerp, wrapAngle } from '../core/math.js';

const NO_ENV = { wx: 0, wz: 0, sink: 1, lift: 0 };
const mat = (color, rough = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });

// Kartensegel: eine alte Seekarte als Schirm, an vier Leinen. Nur beim Gleiten sichtbar.
function makeCanopy() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const c = cv.getContext('2d');
  c.fillStyle = '#e6d6ac'; c.fillRect(0, 0, 512, 256);
  c.fillStyle = 'rgba(80,120,150,0.35)'; c.fillRect(0, 0, 512, 256);
  c.fillStyle = '#d8c28c';
  for (const [x, y, r] of [[120, 120, 60], [300, 90, 40], [400, 180, 50], [210, 200, 26]]) { c.beginPath(); for (let a = 0; a < 6.3; a += 0.3) c.lineTo(x + Math.cos(a) * r * (0.8 + 0.3 * Math.sin(a * 3 + x)), y + Math.sin(a) * r * 0.7); c.fill(); }
  c.strokeStyle = 'rgba(40,40,70,0.55)'; c.lineWidth = 1.5;
  for (let k = 0; k <= 8; k++) { c.beginPath(); c.moveTo(k * 64, 0); c.lineTo(k * 64, 256); c.stroke(); }
  for (let k = 0; k <= 4; k++) { c.beginPath(); c.moveTo(0, k * 64); c.lineTo(512, k * 64); c.stroke(); }
  c.strokeStyle = '#8a1f24'; c.lineWidth = 3; c.beginPath(); c.arc(256, 128, 34, 0, 6.3); c.stroke();
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; c.beginPath(); c.moveTo(256, 128); c.lineTo(256 + Math.cos(a) * (k % 2 ? 26 : 46), 128 + Math.sin(a) * (k % 2 ? 26 : 46)); c.stroke(); }
  c.strokeStyle = 'rgba(60,40,20,0.6)'; c.lineWidth = 6; c.strokeRect(3, 3, 506, 250);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(3.4, 1.7, 16, 4);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const a = x / 3.4 * 2.2; p.setXYZ(i, Math.sin(a) * 1.7, Math.cos(a) * 0.9 - 0.9, y); }
  geo.computeVertexNormals();
  const g = new THREE.Group();
  const sheet = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide }));
  sheet.castShadow = true; g.add(sheet);
  const lp = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) lp.push(sx * 1.45, -0.55, sz * 0.8, sx * 0.24, -1.25, 0);
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)), new THREE.LineBasicMaterial({ color: 0x3a2a1a }));
  g.add(lines);
  g.position.y = 2.75; g.scale.setScalar(0.01); g.visible = false;
  return g;
}

class PlayerModel {
  constructor(tex) {
    const M = {
      coat: mat(0x8c4c28, 0.85, { side: THREE.DoubleSide }), coatIn: mat(0x5c2f1c, 0.9),
      trousers: mat(0x2b2a33, 0.9), boots: mat(0x33231a, 0.6), glove: mat(0x5a3a22, 0.7),
      scarf: mat(0x8a1f24, 0.95), hat: mat(0x2b2630, 0.9), band: mat(0xc89a52, 0.35, { metalness: 1 }),
      head: mat(0xe6d6b6, 0.7), face: new THREE.MeshStandardMaterial({ map: tex.face, roughness: 0.6 }),
      needle: mat(0x9b1c1c, 0.4, { metalness: 0.3 }), needleS: mat(0xe9e2d0, 0.4), brass: mat(0xc89a52, 0.3, { metalness: 1 }),
      bag: mat(0x5b4030, 0.85), paper: mat(0xe3d4b0, 0.95),
    };
    this.M = M;
    const root = this.root = new THREE.Group();
    const body = this.body = new THREE.Group(); root.add(body);
    this.canopy = makeCanopy(); root.add(this.canopy);
    const hips = this.hips = new THREE.Group(); hips.position.y = 0.93; body.add(hips);
    const cap = (r, l, m) => { const g = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 4, 10), m); g.castShadow = true; return g; };

    // Beine
    this.legs = [];
    for (const s of [-1, 1]) {
      const hip = new THREE.Group(); hip.position.set(s * 0.1, -0.02, 0); hips.add(hip);
      const thigh = cap(0.075, 0.3, M.trousers); thigh.position.y = -0.21; hip.add(thigh);
      const knee = new THREE.Group(); knee.position.y = -0.43; hip.add(knee);
      const shin = cap(0.062, 0.3, M.trousers); shin.position.y = -0.2; knee.add(shin);
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.24), M.boots); boot.position.set(0, -0.43, 0.04); boot.castShadow = true; knee.add(boot);
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.07, 0.12, 10), M.boots); cuff.position.y = -0.34; knee.add(cuff);
      this.legs.push({ hip, knee });
    }
    // Rumpf
    const spine = this.spine = new THREE.Group(); spine.position.y = 0.02; hips.add(spine);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.5, 14), M.coat); torso.position.y = 0.25; torso.scale.z = 0.75; torso.castShadow = true; spine.add(torso);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.045, 8, 16), M.coat); collar.rotation.x = Math.PI / 2; collar.position.y = 0.5; spine.add(collar);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.018, 6, 20), M.boots); belt.rotation.x = Math.PI / 2; belt.position.y = 0.04; belt.scale.y = 0.75; spine.add(belt);
    // Mantelschoß (fächert beim Rennen und Gleiten auf)
    const pts = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector2(0.165 + t * t * 0.17 + t * 0.03, -t * 0.64)); }
    const skirt = this.skirt = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), M.coat); skirt.scale.z = 0.8; skirt.castShadow = true; skirt.position.y = 0.04; hips.add(skirt);
    // Tasche mit Kartenrollen
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.08), M.bag); bag.position.set(0.12, 0.2, -0.16); bag.rotation.z = -0.2; bag.castShadow = true; spine.add(bag);
    for (let k = 0; k < 3; k++) { const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 8), M.paper); roll.rotation.z = 0.55 + k * 0.06; roll.position.set(-0.02 + k * 0.035, 0.3 + k * 0.01, -0.2 - k * 0.02); spine.add(roll); }
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 4, 24, Math.PI * 1.1), M.boots); strap.position.set(0.0, 0.3, -0.01); strap.rotation.set(0, Math.PI / 2, 0.85); spine.add(strap);

    // Arme
    this.arms = [];
    for (const s of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(s * 0.21, 0.45, 0); spine.add(sh);
      const upper = cap(0.058, 0.22, M.coat); upper.position.y = -0.15; sh.add(upper);
      const elbow = new THREE.Group(); elbow.position.y = -0.3; sh.add(elbow);
      const fore = cap(0.05, 0.2, M.coat); fore.position.y = -0.13; elbow.add(fore);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), M.glove); hand.scale.set(0.9, 1.2, 0.8); hand.position.y = -0.29; elbow.add(hand);
      this.arms.push({ sh, elbow, hand, s });
    }
    // Henriks Laterne in der linken Hand (nur sichtbar, wenn sie brennt)
    const lan = this.lantern = new THREE.Group();
    const lf = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.2, 6, 1, true), new THREE.MeshStandardMaterial({ color: 0x2a2a26, metalness: 0.7, roughness: 0.4, side: THREE.DoubleSide, wireframe: false }));
    const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.16, 8), new THREE.MeshStandardMaterial({ color: 0xffd890, emissive: 0xffb050, emissiveIntensity: 2.5 }));
    const lc = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.07, 6), new THREE.MeshStandardMaterial({ color: 0x2a2a26, metalness: 0.7, roughness: 0.4 })); lc.position.y = 0.13;
    const lr = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 4, 10), lc.material); lr.position.y = 0.19;
    lan.add(lf, lg, lc, lr); lan.position.set(0, -0.2, 0.02); lan.visible = false;
    this.arms[0].hand.add(lan);
    this.ghostK = 0;
    // Kopf: Kompassrose als Gesicht, Nadel zeigt immer nach Norden
    const neck = this.neck = new THREE.Group(); neck.position.y = 0.52; spine.add(neck);
    const head = this.head = new THREE.Group(); head.position.y = 0.15; neck.add(head);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.118, 20, 16), M.head); skull.scale.set(1, 1.08, 1); skull.castShadow = true; head.add(skull);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.009, 6, 28), M.brass); rim.position.z = 0.098; head.add(rim);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.098, 28), M.face); face.position.z = 0.1; head.add(face);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.098, 28), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.16, metalness: 0, transparent: true, opacity: 0.12 })); glass.position.z = 0.112; head.add(glass);
    const needle = this.needle = new THREE.Group(); needle.position.z = 0.106; head.add(needle);
    const nN = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.075, 4), M.needle); nN.position.y = 0.037; nN.scale.z = 0.3; needle.add(nN);
    const nS = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.075, 4), M.needleS); nS.position.y = -0.037; nS.rotation.z = Math.PI; nS.scale.z = 0.3; needle.add(nS);
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), M.brass); pin.position.z = 0.004; needle.add(pin);
    // Hut
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.015, 24), M.hat); brim.position.y = 0.09; brim.castShadow = true;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.125, 0.13, 18), M.hat); crown.position.y = 0.16; crown.castShadow = true;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.127, 0.127, 0.025, 18, 1, true), M.band); band.position.y = 0.11;
    this.hat = new THREE.Group(); this.hat.add(brim, crown, band); this.hat.rotation.x = -0.12; head.add(this.hat);
    // Schal: Kette, die im Wind nachschleift
    this.scarfN = 7;
    this.scarfPts = []; this.scarfPrev = [];
    this.scarfMeshes = [];
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.035, 8, 18), M.scarf); wrap.rotation.x = Math.PI / 2; wrap.position.y = 0.5; spine.add(wrap);
    for (let i = 0; i < this.scarfN; i++) {
      this.scarfPts.push(new THREE.Vector3()); this.scarfPrev.push(new THREE.Vector3());
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.09 - i * 0.004, 0.012, 1), M.scarf); seg.castShadow = i % 2 === 0;
      this.scarfMeshes.push(seg);
    }
    this.scarfAnchor = new THREE.Object3D(); this.scarfAnchor.position.set(0.05, 0.47, -0.09); spine.add(this.scarfAnchor);
    this.phase = 0;
    this.scarfInit = false;
  }

  addToScene(scene) { scene.add(this.root); for (const s of this.scarfMeshes) scene.add(s); }

  // Animation aus dem Bewegungszustand
  // Durchsichtig werden (Wartezimmer): k = 0 fest, 1 ganz durchsichtig
  setGhost(k) {
    if (Math.abs(k - this.ghostK) < 0.01) return;
    this.ghostK = k;
    const op = 1 - k * 0.72;
    this.root.traverse(o => {
      if (!o.isMesh) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) {
        if (m.userData.op0 === undefined) { m.userData.op0 = m.opacity; m.userData.tr0 = m.transparent; m.userData.dw0 = m.depthWrite; }
        const tr = k > 0.01 || m.userData.tr0; if (tr !== m.transparent) { m.transparent = tr; m.needsUpdate = true; } m.opacity = m.userData.op0 * op; m.depthWrite = k < 0.5 ? m.userData.dw0 : false;
      }
      o.castShadow = k < 0.5;
    });
  }
  animate(dt, st) {
    const { speed, mode, yaw, vy, lean, time, climbMove } = st;
    const run = clamp((speed - PHYS.walk) / (PHYS.run - PHYS.walk), 0, 1);
    const moving = clamp(speed / 1.2, 0, 1);
    if (mode === 'walk') this.phase += dt * (speed * 2.25 + 0.0);
    const p = this.phase;
    const sw = Math.sin(p), cw = Math.cos(p);
    const amp = (0.45 + run * 0.35) * moving;
    const L = this.legs, A = this.arms;
    let bob = 0;
    if (mode === 'walk') {
      L[0].hip.rotation.x = damp(L[0].hip.rotation.x, sw * amp, 20, dt);
      L[1].hip.rotation.x = damp(L[1].hip.rotation.x, -sw * amp, 20, dt);
      L[0].knee.rotation.x = damp(L[0].knee.rotation.x, Math.max(0, -cw) * amp * 1.4 + 0.05, 20, dt);
      L[1].knee.rotation.x = damp(L[1].knee.rotation.x, Math.max(0, cw) * amp * 1.4 + 0.05, 20, dt);
      A[0].sh.rotation.x = damp(A[0].sh.rotation.x, -sw * amp * 0.9, 15, dt);
      A[1].sh.rotation.x = damp(A[1].sh.rotation.x, sw * amp * 0.9, 15, dt);
      for (const a of A) { a.sh.rotation.z = damp(a.sh.rotation.z, a.s * (0.08 + run * 0.05), 10, dt); a.elbow.rotation.x = damp(a.elbow.rotation.x, -0.25 - run * 0.9, 10, dt); }
      bob = Math.abs(cw) * 0.035 * moving * (1 + run);
      const breathe = Math.sin(time * 2.0) * 0.008 * (1 - moving);
      this.spine.rotation.x = damp(this.spine.rotation.x, 0.06 + run * 0.18 + lean * 0.1 + breathe, 8, dt);
      this.spine.rotation.y = damp(this.spine.rotation.y, sw * 0.08 * moving, 10, dt);
    } else if (mode === 'air' || mode === 'glide') {
      const g = mode === 'glide';
      L[0].hip.rotation.x = damp(L[0].hip.rotation.x, g ? 0.15 : (vy > 0 ? -0.7 : 0.25), 8, dt);
      L[1].hip.rotation.x = damp(L[1].hip.rotation.x, g ? -0.1 : (vy > 0 ? 0.2 : -0.15), 8, dt);
      L[0].knee.rotation.x = damp(L[0].knee.rotation.x, g ? 0.4 : 0.9, 8, dt);
      L[1].knee.rotation.x = damp(L[1].knee.rotation.x, g ? 0.3 : 0.5, 8, dt);
      for (const a of A) {
        a.sh.rotation.x = damp(a.sh.rotation.x, g ? -0.2 : -0.6, 8, dt);
        a.sh.rotation.z = damp(a.sh.rotation.z, a.s * (g ? 1.45 : 0.6), 8, dt);
        a.elbow.rotation.x = damp(a.elbow.rotation.x, g ? -0.1 : -0.6, 8, dt);
      }
      this.spine.rotation.x = damp(this.spine.rotation.x, g ? 0.5 : 0.1, 6, dt);
      this.spine.rotation.y = damp(this.spine.rotation.y, 0, 6, dt);
    } else if (mode === 'climb') {
      this.phase += dt * climbMove * 5;
      const c = Math.sin(this.phase);
      A[0].sh.rotation.x = damp(A[0].sh.rotation.x, -2.4 + c * 0.5, 12, dt);
      A[1].sh.rotation.x = damp(A[1].sh.rotation.x, -2.4 - c * 0.5, 12, dt);
      for (const a of A) { a.sh.rotation.z = damp(a.sh.rotation.z, a.s * 0.3, 8, dt); a.elbow.rotation.x = damp(a.elbow.rotation.x, -0.6, 8, dt); }
      L[0].hip.rotation.x = damp(L[0].hip.rotation.x, -0.5 - c * 0.4, 12, dt);
      L[1].hip.rotation.x = damp(L[1].hip.rotation.x, -0.5 + c * 0.4, 12, dt);
      L[0].knee.rotation.x = damp(L[0].knee.rotation.x, 0.9, 8, dt); L[1].knee.rotation.x = damp(L[1].knee.rotation.x, 0.9, 8, dt);
      this.spine.rotation.x = damp(this.spine.rotation.x, -0.15, 6, dt);
    }
    this.body.position.y = damp(this.body.position.y, bob - (mode === 'climb' ? 0.1 : 0), 15, dt);
    // Kartensegel öffnet sich beim Gleiten
    const cs = damp(this.canopy.scale.x, mode === 'glide' ? 1 : 0.01, mode === 'glide' ? 7 : 10, dt);
    this.canopy.scale.set(cs, mode === 'glide' ? cs : cs * 0.6, cs); this.canopy.visible = cs > 0.03;
    this.canopy.rotation.z = damp(this.canopy.rotation.z, mode === 'glide' ? Math.sin(time * 1.3) * 0.06 : 0, 4, dt);
    // Mantel fächert auf
    const flare = mode === 'glide' ? 1.7 : 1 + run * 0.25 + (mode === 'air' ? 0.2 : 0);
    this.skirt.scale.x = damp(this.skirt.scale.x, flare, 6, dt);
    this.skirt.scale.z = damp(this.skirt.scale.z, 0.8 * flare, 6, dt);
    this.skirt.rotation.x = damp(this.skirt.rotation.x, -0.2 * run - (mode === 'glide' ? 0.3 : 0), 6, dt);
    // Kompassnadel: zeigt nach Norden (-z), zittert etwas
    this.needle.rotation.z = dampAngle(this.needle.rotation.z, yaw - Math.PI + Math.sin(time * 3.1) * 0.05, 6, dt);
    this.head.rotation.x = damp(this.head.rotation.x, -this.spine.rotation.x * 0.6, 8, dt);
  }

  // Schal als Verlet-Kette
  updateScarf(dt, wind) {
    const a = new THREE.Vector3(); this.scarfAnchor.getWorldPosition(a);
    const P = this.scarfPts, Q = this.scarfPrev, seg = 0.085;
    if (!this.scarfInit) { for (let i = 0; i < P.length; i++) { P[i].copy(a).y -= i * seg; Q[i].copy(P[i]); } this.scarfInit = true; }
    const g = new THREE.Vector3(wind.x * 2.2, -6.0, wind.y * 2.2).multiplyScalar(dt * dt);
    for (let i = 1; i < P.length; i++) {
      const v = P[i].clone().sub(Q[i]).multiplyScalar(0.94);
      Q[i].copy(P[i]); P[i].add(v).add(g);
    }
    P[0].copy(a);
    for (let it = 0; it < 4; it++) for (let i = 1; i < P.length; i++) {
      const d = P[i].clone().sub(P[i - 1]), l = d.length() || 1e-4;
      P[i].copy(P[i - 1]).addScaledVector(d, seg / l);
    }
    for (let i = 0; i < this.scarfMeshes.length; i++) {
      const m = this.scarfMeshes[i], p0 = P[Math.max(0, i - 1)], p1 = P[i];
      const nxt = i === 0 ? P[1] : p1;
      const from = i === 0 ? P[0] : p0;
      m.position.copy(from).add(nxt).multiplyScalar(0.5);
      const d = nxt.clone().sub(from);
      m.scale.z = Math.max(d.length(), 0.02) * 1.15;
      m.lookAt(nxt);
    }
  }
}

export class Player {
  constructor(game) {
    this.game = game;
    this.model = new PlayerModel(game.tex);
    this.model.addToScene(game.scene);
    this.position = new THREE.Vector3(0, 10, 0);   // Füße
    this.vel = new THREE.Vector3();
    this.yaw = 0;
    this.mode = 'walk';  // walk | air | glide | climb
    this.onGround = false;
    this.stamina = PHYS.staminaMax;
    this.groundMat = 'grass';
    this.lastSafe = new THREE.Vector3();
    this.safeTimer = 0;
    this.airTime = 0;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.climbN = new THREE.Vector3();
    this.frozen = false;
    this.lean = 0;
    this.speedH = 0;
    this.stepAcc = 0;
    this.fallStartY = 0;
    this.noclip = false;
    this.ghost = false; this.fade = 0;   // Wartezimmer: durchsichtig (Nebel) und wie weit
  }

  place(x, z, yaw = 0) {
    const g = this.game.collision.ground(x, z, 999);
    this.position.set(x, g.y + 0.02, z);
    this.vel.set(0, 0, 0);
    this.yaw = yaw;
    this.mode = 'walk';
    this.lastSafe.copy(this.position);
    this.model.scarfInit = false;
  }

  update(dt, input, camYaw) {
    if (this.frozen) { input = { move: { x: 0, y: 0 }, run: false, jump: false, jumpHeld: false }; }
    if (this.noclip) return this.updateNoclip(dt, input, camYaw);
    // Feste Teilschritte für stabile Physik
    const steps = Math.ceil(dt / (1 / 120));
    const h = dt / steps;
    if (input.jump) this.jumpBuffer = 0.15;
    for (let s = 0; s < steps; s++) this.step(h, input, camYaw);
    this.jumpBuffer -= dt;
    this.afterStep(dt);
  }

  step(dt, input, camYaw) {
    const C = this.game.collision, hf = this.game.hf;
    const mv = input.move;
    const mlen = Math.min(1, Math.hypot(mv.x, mv.y));
    // Eingabe relativ zur Kamera
    const fwdX = Math.sin(camYaw), fwdZ = Math.cos(camYaw);
    let dx = fwdX * mv.y - fwdZ * mv.x, dz = fwdZ * mv.y + fwdX * mv.x;
    const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
    const wantRun = input.run && this.stamina > 1;

    if (this.mode === 'climb') return this.stepClimb(dt, input, camYaw, mv);

    const target = (wantRun ? PHYS.run : PHYS.walk) * mlen;
    const accel = this.onGround ? 14 : (this.mode === 'glide' ? 3 : PHYS.airControl * 10);
    const tvx = dx * target, tvz = dz * target;
    if (this.mode === 'glide') {
      // Gleiten: stetig vorwärts in Blickrichtung, sanft lenkbar
      const gs = PHYS.glideSpeed;
      const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
      const steerX = mlen > 0.1 ? dx : fx, steerZ = mlen > 0.1 ? dz : fz;
      const env = this.game.region?.glideEnv?.(this.position) || NO_ENV;
      this.vel.x = damp(this.vel.x, steerX * gs * (0.6 + 0.4 * mlen) + env.wx, 2.0, dt);
      this.vel.z = damp(this.vel.z, steerZ * gs * (0.6 + 0.4 * mlen) + env.wz, 2.0, dt);
      this.vel.y = Math.max(this.vel.y - PHYS.gravity * dt, -PHYS.glideFall * (this.game.save.data.upgrades?.glide ? 0.62 : 1) * env.sink);
      if (env.lift > 0) this.vel.y = Math.min(this.vel.y + env.lift * dt, 4.5);
    } else {
      if (mlen > 0.05 || this.onGround) {
        this.vel.x = damp(this.vel.x, tvx, accel, dt);
        this.vel.z = damp(this.vel.z, tvz, accel, dt);
      }
      this.vel.y -= PHYS.gravity * dt;
    }
    if (mlen > 0.1 && this.mode !== 'glide') this.yaw = dampAngle(this.yaw, Math.atan2(dx, dz), this.onGround ? 12 : 4, dt);
    if (this.mode === 'glide' && Math.hypot(this.vel.x, this.vel.z) > 0.5) this.yaw = dampAngle(this.yaw, Math.atan2(this.vel.x, this.vel.z), 5, dt);

    // Springen (mit Koyotenzeit und Eingabepuffer)
    if (this.jumpBuffer > 0 && (this.onGround || this.coyote > 0)) {
      this.vel.y = PHYS.jump;
      this.onGround = false; this.coyote = 0; this.jumpBuffer = 0;
      this.mode = 'air';
      this.game.audio.play('jump');
      this.game.onPlayerJump && this.game.onPlayerJump();
    }
    // Gleiten: Leertaste in der Luft halten, sobald es abwärts geht
    if (!this.onGround && input.jumpHeld && this.vel.y < -1.0 && this.airTime > 0.25 && this.game.save.data.tools.sail && this.mode !== 'glide') {
      this.game.audio.play('glide'); this.mode = 'glide';
      // Ausbau „Aufschwung“: einmal pro Flug trägt das Segel beim Öffnen nach oben
      if (this.game.save.data.upgrades?.sailBoost && !this.boosted) { this.boosted = true; this.vel.y = 5.5; this.game.audio.play('whoosh'); }
    }
    if (this.mode === 'glide' && (!input.jumpHeld || this.onGround)) this.mode = this.onGround ? 'walk' : 'air';

    const prevY = this.position.y;
    // Auf einem bewegten Körper (Kronleuchter, Planke) mitfahren
    const gc = this.groundCol;
    if (this.onGround && gc && gc.move) { this.position.x += (gc.vx || 0) * dt; this.position.z += (gc.vz || 0) * dt; }
    this.position.x += this.vel.x * dt;
    this.position.z += this.vel.z * dt;
    this.position.y += this.vel.y * dt;
    // Kopf an Unterseiten
    const ceil = C.ceiling(this.position.x, this.position.z, this.position.y + PHYS.height, prevY);
    if (this.position.y + PHYS.height > ceil && this.vel.y > 0) { this.position.y = ceil - PHYS.height; this.vel.y = 0; }

    C.ghost = !!this.ghost;
    C.push(this.position, PHYS.radius, PHYS.height, PHYS.stepUp);
    // Weltrand: unsichtbare Wand weit draußen im Meer
    const lim = WORLD.half - 4;
    this.position.x = clamp(this.position.x, -lim, lim); this.position.z = clamp(this.position.z, -lim, lim);

    const g = C.ground(this.position.x, this.position.z, Math.max(prevY, this.position.y) + PHYS.stepUp);
    const wasGround = this.onGround;
    if (this.position.y <= g.y + 0.001 || (wasGround && this.vel.y <= 0 && this.position.y - g.y < 0.35)) {
      // Auf dem Boden (auch beim Hinabgehen kleiner Stufen bleiben)
      if (!wasGround && this.airTime > 0.25) this.land(prevY);
      this.position.y = g.y;
      this.vel.y = 0;
      this.onGround = true;
      this.coyote = 0.12;
      this.boosted = false;
      this.groundMat = g.mat || hf.surface(this.position.x, this.position.z);
      this.groundCol = g.col;
      if (this.mode !== 'walk') this.mode = 'walk';
      // Zu steil? Nur auf Gelände, nicht auf Bauten
      if (!g.mat) {
        const n = hf.normal(this.position.x, this.position.z, this.climbN);
        if (n.y < PHYS.slopeLimit) {
          const into = -(n.x * dx + n.z * dz) * mlen;
          if (into > 0.35 && this.stamina > 8 && n.y > 0.12 && !this.game.region?.noClimb?.(this.position.x, this.position.z)) { this.mode = 'climb'; this.game.audio.play('grab'); return; }
          // Nicht einfach hochlaufen: Anteil gegen den Hang entfernen, dann abrutschen
          const nl = Math.hypot(n.x, n.z) || 1, nx = n.x / nl, nz = n.z / nl;
          const vd = this.vel.x * nx + this.vel.z * nz;
          if (vd < 0) { this.vel.x -= nx * vd; this.vel.z -= nz * vd; this.position.x -= nx * vd * dt; this.position.z -= nz * vd * dt; }
          this.vel.x += n.x * 18 * dt; this.vel.z += n.z * 18 * dt;
          this.slideTimer = 0.2;
        }
      }
    } else {
      this.onGround = false; this.groundCol = null;
      if (this.mode === 'walk') this.mode = 'air';
      this.coyote -= dt;
      if (wasGround) this.fallStartY = this.position.y;
    }
  }

  stepClimb(dt, input, camYaw, mv) {
    const hf = this.game.hf;
    const n = hf.normal(this.position.x, this.position.z, this.climbN);
    // Aufwärts entlang der Fläche
    const upT = new THREE.Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize();
    const right = new THREE.Vector3().crossVectors(upT, n).normalize();
    const moveUp = mv.y, moveSide = mv.x;
    const sp = PHYS.climbSpeed * (input.run ? 1.35 : 1);
    const mvLen = Math.min(1, Math.hypot(moveUp, moveSide));
    this.position.addScaledVector(upT, moveUp * sp * dt);
    this.position.addScaledVector(right, moveSide * sp * dt);
    this.position.y = hf.height(this.position.x, this.position.z);
    this.yaw = dampAngle(this.yaw, Math.atan2(-n.x, -n.z), 10, dt);
    this.vel.set(0, 0, 0);
    this.climbMove = mvLen * (moveUp >= 0 ? 1 : -1);
    this.stamina -= dt * (mvLen > 0.1 ? (input.run ? 16 : 9) : 3.5);
    const n2 = hf.normal(this.position.x, this.position.z);
    if (n2.y > PHYS.slopeLimit + 0.04) { this.mode = 'walk'; this.vel.y = 2.0; this.position.addScaledVector(upT, 0.15); return; }   // oben angekommen
    if (this.jumpBuffer > 0) { // abspringen
      this.mode = 'air'; this.jumpBuffer = 0; this.onGround = false;
      this.vel.set(n.x * 4 + upT.x * 3, 5.5, n.z * 4 + upT.z * 3);
      this.game.audio.play('jump'); this.game.onPlayerJump && this.game.onPlayerJump(); return;
    }
    if (this.stamina <= 0 || moveUp < -0.6 && n2.y > 0.6) { this.mode = 'air'; this.onGround = false; this.vel.set(n.x * 2, 0, n.z * 2); this.stamina = Math.max(0, this.stamina); }
  }

  land(prevY) {
    const drop = this.fallStartY - this.position.y;
    this.game.audio.play('land', { surface: this.game.hf.surface(this.position.x, this.position.z), strength: clamp(drop / 8, 0.2, 1) });
    if (drop > 6) this.game.cameraRig.shake(clamp(drop / 20, 0.1, 0.5));
  }

  afterStep(dt) {
    const hf = this.game.hf;
    this.speedH = Math.hypot(this.vel.x, this.vel.z);
    if (this.mode === 'air' || this.mode === 'glide') this.airTime += dt; else this.airTime = 0;
    // Ausdauer: Rennen und Klettern verbrauchen, Stehen füllt auf
    const running = this.onGround && this.speedH > PHYS.walk + 0.4;
    if (running) this.stamina -= dt * 6;
    else if (this.mode === 'walk' && this.onGround) this.stamina += dt * (this.speedH < 0.2 ? 30 : 18);
    this.stamina = clamp(this.stamina, 0, PHYS.staminaMax);

    // Schritte hören
    if (this.mode === 'walk' && this.onGround && this.speedH > 0.6) {
      this.stepAcc += this.speedH * dt;
      const stride = running ? 1.55 : 1.05;
      if (this.stepAcc > stride) { this.stepAcc -= stride; this.game.audio.play('step', { surface: this.groundMat, run: running }); }
    }

    // In die Tinte gefallen? -> ohne Strafe zurück an die letzte sichere Stelle
    const ground = hf.height(this.position.x, this.position.z);
    const wl = this.game.region ? this.game.region.waterAt(this.position.x, this.position.z) : null;
    const inWater = wl !== null && this.position.y < wl - 0.5 && !(this.onGround && this.groundMat === 'wood') && !(this.onGround && this.groundMat === 'rock' && this.position.y > wl - 0.1);
    if ((this.position.y < WORLD.seaLevel - 1.0 && ground < WORLD.seaLevel) || inWater || this.position.y < -20) this.game.inkFall();

    if (this.onGround && this.mode === 'walk' && ground > 0.4 && wl === null && !this.groundMat?.startsWith?.('wood_')) {
      this.safeTimer += dt;
      if (this.safeTimer > 0.6) { this.lastSafe.copy(this.position); this.safeTimer = 0; }
    } else this.safeTimer = 0;

    // Modell nachführen
    const m = this.model;
    m.root.position.copy(this.position);
    m.root.rotation.y = this.yaw;
    this.lean = damp(this.lean, this.mode === 'walk' ? clamp((this.speedH - PHYS.walk) / 4, 0, 1) : 0, 4, dt);
    m.animate(dt, { speed: this.onGround ? this.speedH : 0, mode: this.mode, yaw: this.yaw, vy: this.vel.y, lean: this.lean, time: this.game.time, climbMove: this.climbMove || 0 });
    const w = this.game.windVec;
    m.updateScarf(Math.min(dt, 1 / 30), { x: w.x - this.vel.x * 0.25, y: w.y - this.vel.z * 0.25 });
  }

  updateNoclip(dt, input, camYaw) {
    const sp = (input.run ? 40 : 14) * dt;
    const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
    this.position.x += (fx * input.move.y - fz * input.move.x) * sp;
    this.position.z += (fz * input.move.y + fx * input.move.x) * sp;
    if (input.jumpHeld) this.position.y += sp; if (input.crouch) this.position.y -= sp;
    this.model.root.position.copy(this.position);
  }

  get headPos() { return new THREE.Vector3(this.position.x, this.position.y + 1.55, this.position.z); }
}

export { wrapAngle, lerp };
