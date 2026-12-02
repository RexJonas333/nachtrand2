// Dritte-Person-Kamera mit Gelände-Ausweichen, Zoom, Erste-Person-Ansicht (V), Wackeln und Kamerafahrten.
import * as THREE from 'three';
import { clamp, damp, dampAngle, lerp } from '../core/math.js';

export class CameraRig {
  constructor(game, camera) {
    this.game = game;
    this.camera = camera;
    this.yaw = Math.PI;        // Blick nach Norden
    this.pitch = 0.22;
    this.dist = 5.2;
    this.distWanted = 5.2;
    this.curDist = 5.2;
    this.fp = false;
    this.target = new THREE.Vector3();
    this.shakeAmt = 0;
    this.cine = null;          // laufende Kamerafahrt
    this.fovBase = 62;
    this.fovKick = 0;
    this.sens = 1;
    this.invertY = false;
  }
  toggleView() { this.fp = !this.fp; }
  look(dx, dy) {
    this.yaw -= dx * 0.0024 * this.sens;
    this.pitch += dy * 0.0022 * this.sens * (this.invertY ? -1 : 1);
    this.pitch = clamp(this.pitch, -1.2, 1.35);
  }
  zoom(d) { this.distWanted = clamp(this.distWanted + d, 2.2, 10); }
  shake(a) { if (!this.game.settings.data.reduceMotion) this.shakeAmt = Math.max(this.shakeAmt, a); }
  forward() { return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }

  // Kamerafahrt: fn(t) -> {pos, look}; dauert dur Sekunden
  play(dur, fn, done) { this.cine = { t: 0, dur, fn, done }; }

  update(dt, player) {
    const cam = this.camera;
    if (this.cine) {
      const c = this.cine;
      c.t += dt;
      const k = clamp(c.t / c.dur, 0, 1);
      const { pos, look } = c.fn(k, c.t);
      cam.position.copy(pos); cam.lookAt(look);
      if (k >= 1) { this.cine = null; c.done && c.done(); }
      return;
    }
    const p = player.position;
    const fp = this.fp && player.mode !== 'climb';
    player.model.root.visible = !fp;
    for (const s of player.model.scarfMeshes) s.visible = !fp;
    const headH = fp ? 1.58 : 1.5;
    this.target.x = damp(this.target.x, p.x, 18, dt);
    this.target.z = damp(this.target.z, p.z, 18, dt);
    this.target.y = damp(this.target.y, p.y + headH, player.onGround ? 12 : 6, dt);
    if (Math.abs(this.target.y - (p.y + headH)) > 4 || this.target.distanceTo(p) > 8) this.target.set(p.x, p.y + headH, p.z);

    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const dir = new THREE.Vector3(Math.sin(this.yaw) * cp, -sp, Math.cos(this.yaw) * cp);
    if (fp) {
      cam.position.set(p.x, p.y + 1.6, p.z).addScaledVector(this.forward(), 0.1);
    } else {
      // Schulterversatz nach rechts
      const right = new THREE.Vector3(-Math.cos(this.yaw), 0, Math.sin(this.yaw));
      const tgt = this.target.clone().addScaledVector(right, 0.32);
      let want = this.distWanted;
      // Gelände zwischen Figur und Kamera? Dann heranrücken
      const hf = this.game.hf;
      const col = this.game.collision;
      const near = [...col.near(tgt.x - dir.x * want * 0.5, tgt.z - dir.z * want * 0.5)].filter(c => (c.type === 'cyl' && c.r > 0.6) || c.type === 'box');
      for (let k = 1; k <= 14; k++) {
        const d = want * k / 14;
        const x = tgt.x - dir.x * d, y = tgt.y - dir.y * d, z = tgt.z - dir.z * d;
        let hit = y < hf.height(x, z) + 0.45;
        if (!hit) for (const c of near) {
          if (c.type === 'cyl') { if (y > c.y0 && y < c.y1 + 0.3 && Math.hypot(x - c.x, z - c.z) < c.r + 0.25) { hit = true; break; } }
          else { const [lx, lz] = col.local(c, x, z); if (Math.abs(lx) < c.hx + 0.2 && Math.abs(lz) < c.hz + 0.2 && y > c.y0 - 0.2 && y < c.y1 + 0.2) { hit = true; break; } }
        }
        if (hit) { want = Math.max(1.2, d - 0.4); break; }
      }
      this.curDist = want < this.curDist ? damp(this.curDist, want, 25, dt) : damp(this.curDist, want, 3, dt);
      cam.position.copy(tgt).addScaledVector(dir, -this.curDist);
      const gy = hf.height(cam.position.x, cam.position.z) + 0.35;
      if (cam.position.y < gy) cam.position.y = gy;
      if (cam.position.y < 0.3) cam.position.y = 0.3; // nicht unter die Tinte
    }
    const look = cam.position.clone().add(dir);
    cam.lookAt(look);
    // Wackeln
    if (this.shakeAmt > 0.001) {
      const t = this.game.time * 40;
      cam.rotation.x += Math.sin(t) * this.shakeAmt * 0.03; cam.rotation.y += Math.cos(t * 1.3) * this.shakeAmt * 0.03;
      this.shakeAmt = damp(this.shakeAmt, 0, 6, dt);
    }
    // Sichtfeld weitet sich beim Rennen und Gleiten
    const kick = player.mode === 'glide' ? 10 : (player.speedH > 6 ? 5 : 0);
    this.fovKick = damp(this.fovKick, this.game.settings.data.reduceMotion ? 0 : kick, 3, dt);
    const fov = this.fovBase + this.fovKick;
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }

  // Blickrichtung der Figur für Laufrichtung
  get moveYaw() { return this.yaw; }
}

export { lerp, dampAngle };
