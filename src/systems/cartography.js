// Kartografie: Vermessen mit dem Messfernrohr (Zielübung), stabile und unstabile Gebiete,
// wandernde Dinge (Drifter), Kartensiegel. Die Zeichnung selbst übernimmt die Karte (ui/map.js).
import * as THREE from 'three';
import { clamp, damp } from '../core/math.js';
import { TEST } from '../core/config.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export class Cartography {
  constructor(game) {
    this.game = game;
    this.el = document.createElement('div');
    this.el.id = 'scope'; this.el.className = 'hidden';
    this.el.innerHTML = `<div class="ring"></div><div class="cross"></div>
      <svg class="prog" viewBox="0 0 40 40"><circle cx="20" cy="20" r="16"/></svg>
      <div class="list"></div><div class="hint">Fadenkreuz ruhig auf die Landmarke halten · Mausrad: Zoom · Esc: abbrechen</div>`;
    document.getElementById('app').appendChild(this.el);
    this.progEl = this.el.querySelector('.prog circle');
    this.listEl = this.el.querySelector('.list');
    this.s = null;
    this.flags = [];
    this.frustum = new THREE.Frustum(); this.mtx = new THREE.Matrix4(); this.sph = new THREE.Sphere();
  }

  // ---------------- Vermessung ----------------
  startSurvey(R, sp, free = false) {
    const g = this.game;
    if (!g.save.data.tools.scope) { g.hud.toast('Ohne Messfernrohr sieht man durch den Theodoliten nur Nebel.', 'Vielleicht hat jemand in der Gegend eines.'); g.audio.play('locked'); return; }
    const done = free || !!R.save.surveyed[sp.id];
    this.s = { R, sp, done, idx: 0, prog: 0, t: 0, zoom: 1, yaw: g.cameraRig.yaw, pitch: 0.05, hold: 0 };
    // Fähnchen an den Landmarken
    for (const lm of sp.landmarks) {
      const y = lm.y ?? R.ground(lm.x, lm.z) + 3;
      const f = R.sprite(V3(lm.x, y, lm.z), 2.5, 0xff6040, 0.9);
      this.flags.push(f);
      lm._base = V3(lm.x, y, lm.z);
    }
    g.state = 'survey';
    g.player.frozen = true;
    g.hud.prompt('');
    g.hud.show(false);
    this.el.classList.remove('hidden');
    g.audio.play('survey');
    // Blick zur ersten Landmarke grob ausrichten (halbe Hilfe)
    const lm = sp.landmarks[0];
    if (!done) { const d = V3(lm.x - sp.eye.x, 0, lm.z - sp.eye.z); this.s.yaw = Math.atan2(d.x, d.z) + 0.35; }
    this.renderList();
  }

  renderList() {
    const s = this.s; if (!s) return;
    const lms = s.sp.landmarks;
    this.listEl.innerHTML = `<div style="color:var(--brass);letter-spacing:.12em;text-transform:uppercase;font-size:13px">${s.sp.name}</div>` +
      (s.done ? '<div>Bereits vermessen. Sieh dich um.</div>' :
        lms.map((l, i) => `<div class="${i < s.idx ? 'done' : i === s.idx ? 'cur' : ''}">${i < s.idx ? '✓' : i === s.idx ? '▸' : '·'} ${l.name}</div>`).join(''));
  }

  update(dt) {
    const s = this.s; if (!s) return;
    const g = this.game, cam = g.camera, inp = g.input;
    s.t += dt;
    if (inp.locked || TEST) { s.yaw -= inp.mouseDX * 0.0011 / s.zoom * g.settings.data.sensitivity; s.pitch += inp.mouseDY * 0.001 / s.zoom * g.settings.data.sensitivity; }
    const st = inp.state();
    s.yaw -= st.lookX * dt * 0.8 / s.zoom + (inp.down('KeyA') ? dt * 0.5 / s.zoom : 0) - (inp.down('KeyD') ? dt * 0.5 / s.zoom : 0);
    s.pitch += st.lookY * dt * 0.6 / s.zoom + (inp.down('KeyS') ? dt * 0.4 / s.zoom : 0) - (inp.down('KeyW') ? dt * 0.4 / s.zoom : 0);
    if (inp.wheel) s.zoom = clamp(s.zoom - inp.wheel * 0.4, 1, 4);
    s.pitch = clamp(s.pitch, -0.9, 0.9);
    const dir = V3(Math.sin(s.yaw) * Math.cos(s.pitch), -Math.sin(s.pitch), Math.cos(s.yaw) * Math.cos(s.pitch));
    cam.position.copy(s.sp.eye);
    cam.lookAt(cam.position.clone().add(dir));
    const fov = 28 / s.zoom;
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    // Landmarken schwanken traumhaft
    s.sp.landmarks.forEach((l, i) => {
      const f = this.flags[i];
      const a = s.t * (0.7 + i * 0.13);
      const w = g.save.data.upgrades.lens ? 0.5 : 1;   // Linsenschleiferei: ruhigeres Fadenkreuz
      f.position.copy(l._base).add(V3(Math.sin(a) * 2.2 * w, Math.sin(a * 1.7) * 1.2 * w, Math.cos(a * 0.8) * 2.2 * w));
      f.material.opacity = s.done ? 0.3 : i < s.idx ? 0.25 : i === s.idx ? 0.95 : 0.5;
      f.material.color.set(i < s.idx ? 0x80ff90 : 0xff6040);
    });
    if (s.done) { this.progEl.style.strokeDashoffset = '100.5'; return; }
    const cur = s.sp.landmarks[s.idx];
    const to = this.flags[s.idx].position.clone().sub(cam.position).normalize();
    const ang = Math.acos(clamp(dir.dot(to), -1, 1)) * 180 / Math.PI;
    const tol = 1.7 / Math.sqrt(s.zoom) + 0.4;
    if (ang < tol) s.prog += dt / 1.3; else s.prog = Math.max(0, s.prog - dt * 0.6);
    this.progEl.style.strokeDashoffset = String(100.5 * (1 - clamp(s.prog, 0, 1)));
    if (s.prog >= 1) {
      s.prog = 0; s.idx++;
      g.audio.play('ui'); g.audio.play('pickup');
      this.renderList();
      if (s.idx >= s.sp.landmarks.length) this.completeSurvey();
    }
    void cur;
  }

  completeSurvey() {
    const s = this.s, g = this.game, R = s.R;
    R.save.surveyed[s.sp.id] = true;
    this.stop();
    g.audio.play('survey');
    g.hud.toast(`${s.sp.name} vermessen`, 'Was gezeichnet ist, bleibt, wo es ist.', 5);
    g.mapView.inkAt(s.sp.x, s.sp.z, s.sp.radius, true);
    this.checkSeal(R);
    R.onSurveyed && R.onSurveyed(s.sp.id);
    g.persist();
    // Karte zeigen, damit man die Feder zeichnen sieht
    setTimeout(() => { if (g.state === 'play') g.toggleMap(true); }, 400);
  }

  stop() {
    const g = this.game;
    for (const f of this.flags) { f.parent && f.parent.remove(f); f.material.dispose(); }
    this.flags = [];
    this.el.classList.add('hidden');
    this.s = null;
    g.player.frozen = false;
    g.state = 'play';
    g.hud.show(true);
    g.cameraRig.target.copy(g.player.position).y += 1.5;
    g.relock();
  }
  cancel() { if (this.s) this.stop(); }
  debugComplete() { if (this.s && !this.s.done) { this.s.idx = this.s.sp.landmarks.length; this.completeSurvey(); } }

  checkSeal(R) {
    if (R.save.seal || !R.surveyPoints.length) return;
    if (R.surveyPoints.every(sp => R.save.surveyed[sp.id])) {
      R.save.seal = true;
      setTimeout(() => this.game.hud.toast('Kartensiegel erhalten', 'Auf der Karte zeigen Bleistiftkreise jetzt, wo Fundstücke liegen.', 7), 2500);
    }
  }

  // ---------------- Drifter: Dinge in unvermessenen Gebieten wechseln den Platz, wenn niemand hinsieht ----------------
  updateDrift(R, dt, cam, player) {
    if (!R.drifters.length) return;
    this.mtx.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.mtx);
    for (const d of R.drifters) {
      const stable = !d.alwaysWander && R.isStable(d.x, d.z);
      if (stable) { if (d.current !== d.helpful) d.apply(d.helpful); d.current = d.helpful; continue; }
      d.timer = (d.timer || 0) + dt;
      this.sph.center.set(d.x, d.y ?? R.ground(d.x, d.z), d.z); this.sph.radius = d.r || 6;
      const seen = this.frustum.intersectsSphere(this.sph) && player.position.distanceTo(this.sph.center) < 160;
      if (seen) {
        if (d.moved) { d.moved = false; d.shimmer = 1; this.game.audio.play('paper'); }
        d.timer = Math.min(d.timer, 2);
      } else if (d.timer > (d.every || 5) && player.position.distanceTo(this.sph.center) > (d.minDist ?? 5)) {
        let n = d.current;
        while (n === d.current && d.configs > 1) n = Math.floor(Math.random() * d.configs);
        d.apply(n); d.current = n; d.moved = true; d.timer = 0;
      }
      if (d.shimmer > 0) { d.shimmer = Math.max(0, d.shimmer - dt * 1.5); d.onShimmer && d.onShimmer(d.shimmer); }
    }
  }
}
