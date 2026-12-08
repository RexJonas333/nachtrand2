// Fotomodus (P): freie Kamera in der Nähe der Figur, Tageszeit, Filter, Tiefenschärfe, Belichtung, Bild als PNG.
// Die Welt läuft weiter (Wasser, Wind), die Figur steht still. Beim Verlassen wird alles zurückgesetzt.
import * as THREE from 'three';
import { clamp } from '../core/math.js';

const FILTERS = [['0', 'Kein Filter'], ['1', 'Schwarzweiß'], ['2', 'Sepia'], ['3', 'Cyanotypie'], ['4', 'Abendlicht'], ['5', 'Tuschezeichnung']];
const MAX_DIST = 30;
const fmt = (k, v) => k === 'hour' ? `${String(Math.floor(v)).padStart(2, '0')}:${String(Math.floor((v % 1) * 60)).padStart(2, '0')} Uhr`
  : k === 'focus' ? `${(+v).toFixed(1)} m` : k === 'fov' || k === 'roll' ? `${Math.round(v)}°` : (+v).toFixed(2);

export class PhotoMode {
  constructor(game) {
    this.g = game;
    this.active = false;
    this.cfg = { hour: 12, filter: 0, dof: false, focus: 8, aperture: 0.5, exposure: 0, fov: 55, figure: true, roll: 0 };
    this.drag = false;
    addEventListener('mousemove', e => { if (this.active && (this.drag || this.g.input.locked)) { this.yaw -= e.movementX * 0.0022; this.pitch = clamp(this.pitch - e.movementY * 0.002, -1.45, 1.45); } });
    addEventListener('mousedown', e => { if (this.active && e.target === this.g.canvas) { this.drag = true; e.preventDefault(); } });
    addEventListener('mouseup', () => { this.drag = false; });
    addEventListener('contextmenu', e => { if (this.active) e.preventDefault(); });
  }

  open() {
    const g = this.g;
    if (this.active || g.state !== 'play' || g.player.frozen || g.vehicle || g.climbTick) return;
    this.active = true;
    this.saved = { hour: g.hour, frozen: g.player.frozen, fov: g.camera.fov, fp: g.cameraRig.fp };
    const cam = g.camera, dir = new THREE.Vector3(); cam.getWorldDirection(dir);
    this.pos = cam.position.clone();
    this.yaw = Math.atan2(dir.x, dir.z); this.pitch = Math.asin(-clamp(dir.y, -1, 1));
    this.cfg.hour = g.hour; this.cfg.fov = Math.round(cam.fov);
    this.cfg.focus = Math.round(Math.max(1, cam.position.distanceTo(g.player.position)) * 10) / 10;
    g.player.frozen = true;
    g.state = 'photo';
    g.input.unlock();
    g.hud.show(false);
    this.panel(true);
    g.audio.play('ui');
  }
  close() {
    const g = this.g; if (!this.active) return;
    this.active = false;
    const P = g.pipeline, F = P.finish.uniforms;
    F.uFilter.value = 0; P.dof.enabled = false;
    g.hour = this.saved.hour; g.atmos.envHour = -99;
    g.camera.fov = this.saved.fov; g.camera.updateProjectionMatrix();
    g.player.frozen = this.saved.frozen;
    g.player.model.root.visible = true;
    g.camera.rotation.z = 0;
    this.panel(false);
    g.state = 'play'; g.hud.show(true); g.relock?.();
  }
  key(code) {
    if (code === 'Escape' || code === 'KeyP') return this.close();
    if (code === 'Enter' || code === 'NumpadEnter') return this.shoot();
    if (code === 'KeyU') return this.el?.classList.toggle('min');
    if (code.startsWith('Nav')) return this.g.padNav.handle(code);
  }

  // jedes Bild: Kamera bewegen, Einstellungen anwenden
  update(dt) {
    const g = this.g, inp = g.input, c = this.cfg, cam = g.camera;
    const sp = (inp.down('ShiftLeft') || inp.gpRun ? 9 : 3) * dt;
    const fwd = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), -Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
    const right = new THREE.Vector3(-Math.cos(this.yaw), 0, Math.sin(this.yaw));
    const st = inp.state();
    let mx = st.move.x, my = st.move.y, up = 0;
    if (inp.down('KeyQ') || inp.down('Space') || inp.gpUp) up += 1;
    if (inp.down('KeyE') || inp.down('KeyC') || inp.gpDown) up -= 1;
    this.yaw -= st.lookX * 1.8 * dt; this.pitch = clamp(this.pitch + st.lookY * 1.4 * dt, -1.45, 1.45);
    this.pos.addScaledVector(fwd, my * sp).addScaledVector(right, -mx * sp);
    this.pos.y += up * sp;
    // nicht zu weit von der Figur und nicht unter den Boden
    const pp = g.player.position, off = this.pos.clone().sub(pp);
    if (off.length() > MAX_DIST) this.pos.copy(pp).addScaledVector(off.normalize(), MAX_DIST);
    const gy = g.collision ? g.collision.ground(this.pos.x, this.pos.z, this.pos.y + 0.5).y : -1e9;
    const wy = g.region?.scene ? -1e9 : g.ocean.heightAt(this.pos.x, this.pos.z, g.time);
    this.pos.y = Math.max(this.pos.y, gy + 0.25, wy + 0.25);
    cam.position.copy(this.pos);
    cam.lookAt(this.pos.clone().add(fwd));
    cam.rotateZ(c.roll * Math.PI / 180);
    if (Math.abs(cam.fov - c.fov) > 0.01) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
    // Einstellungen
    g.hour = c.hour; g.atmos.envHour = -99;
    const P = g.pipeline;
    P.finish.uniforms.uFilter.value = +c.filter;
    P.dof.enabled = !!c.dof; P.dof.uniforms.uFocus.value = c.focus; P.dof.uniforms.uAperture.value = c.aperture;
    g.player.model.root.visible = !!c.figure;
  }
  exposure() { return this.active ? this.cfg.exposure : 0; }

  shoot() {
    const g = this.g, P = g.pipeline;
    this.el?.classList.add('flash');
    P.render(0, g.time);
    const name = 'nachtrand2-' + new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '').replace(/^(\d{8})/, '$1-') + '.png';
    g.canvas.toBlob(b => {
      if (!b) return;
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
      this.last = name; window.__lastPhoto = { name, size: b.size };
    }, 'image/png');
    g.audio.play('shutter');
    setTimeout(() => this.el?.classList.remove('flash'), 180);
  }

  // ---------------- Leiste am Bildrand ----------------
  panel(on) {
    let el = document.getElementById('photoPanel');
    if (!on) { if (el) el.classList.add('hidden'); return; }
    if (!el) { el = document.createElement('div'); el.id = 'photoPanel'; el.className = 'panel'; document.getElementById('app').appendChild(el); }
    this.el = el;
    const c = this.cfg;
    const rng = (k, l, min, max, step, unit = '') => `<div class="row"><label>${l} <small data-v="${k}">${fmt(k, c[k])}</small></label><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${c[k]}"></div>`;
    const chk = (k, l) => `<div class="row"><label>${l}</label><input type="checkbox" data-k="${k}" ${c[k] ? 'checked' : ''}></div>`;
    el.innerHTML = `<h3>Fotomodus</h3>
      ${rng('hour', 'Tageszeit', 0, 23.9, 0.1, ' Uhr')}
      <div class="row"><label>Filter</label><select data-k="filter">${FILTERS.map(([v, l]) => `<option value="${v}" ${String(c.filter) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      ${chk('dof', 'Tiefenschärfe')}
      ${rng('focus', 'Fokus', 0.5, 60, 0.1, ' m')}
      ${rng('aperture', 'Blende (Unschärfe)', 0.05, 1.5, 0.05)}
      ${rng('exposure', 'Belichtung', -1, 1, 0.05)}
      ${rng('fov', 'Brennweite (Sichtfeld)', 20, 100, 1, '°')}
      ${rng('roll', 'Neigung', -30, 30, 1, '°')}
      ${chk('figure', 'Figur zeigen')}
      <div class="btnRow"><button class="btn primary" data-a="shot">Foto (Enter)</button><button class="btn" data-a="close">Zurück (P)</button></div>
      <p class="hint">WASD bewegen · Q/E heben, senken · Maus ziehen: umsehen · Umschalt: schneller · U: Leiste ein/aus${this.last ? `<br>Zuletzt gespeichert: ${this.last}` : ''}</p>`;
    el.classList.remove('hidden', 'min');
    const apply = t => {
      const k = t.dataset.k; if (!k) return;
      c[k] = t.type === 'checkbox' ? t.checked : t.tagName === 'SELECT' ? +t.value : parseFloat(t.value);
      const v = el.querySelector(`[data-v="${k}"]`); if (v) v.textContent = fmt(k, c[k]);
    };
    el.oninput = e => apply(e.target); el.onchange = e => apply(e.target);
    el.onclick = e => { const a = e.target.dataset.a; if (a === 'shot') this.shoot(); if (a === 'close') this.close(); };
    el.onkeydown = e => { if (e.code === 'Enter') { e.preventDefault(); } };
  }
}
