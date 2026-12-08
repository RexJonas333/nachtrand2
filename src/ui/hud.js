// Bildschirmanzeige: Kompassband mit Markierungen, Hinweise, Meldungen, Untertitel, Ausdauerring, Uhrzeit.
import { wrapAngle } from '../core/math.js';

const $ = id => document.getElementById(id);
const DIRS = [['N', 0, 1], ['NO', 45, 0], ['O', 90, 1], ['SO', 135, 0], ['S', 180, 1], ['SW', 225, 0], ['W', 270, 1], ['NW', 315, 0]];

export class Hud {
  constructor() {
    this.el = $('hud');
    this.promptEl = $('prompt'); this.toastEl = $('toast'); this.subEl = $('subtitle');
    this.stamEl = $('stamina'); this.stamFg = this.stamEl.querySelector('.fg');
    this.clockEl = $('clock');
    this.beatEl = $('beat'); this.beatDots = [...this.beatEl.querySelectorAll('i')]; this.beatTxt = this.beatEl.querySelector('span');
    this.toolEl = $('tool'); this.lastTool = null; this.toolFlash = 0;
    this.strip = $('compassStrip'); this.marks = $('compassMarks');
    this.toastTimer = 0; this.subTimer = 0;
    this.labels = [];
    for (const [t, b, big] of DIRS) { const d = document.createElement('div'); d.className = 'c' + (big ? ' big' : ''); d.textContent = t; d.dataset.b = b; this.strip.appendChild(d); this.labels.push(d); }
    for (let b = 15; b < 360; b += 15) { if (b % 45 === 0) continue; const d = document.createElement('div'); d.className = 'c minor'; d.textContent = '·'; d.dataset.b = b; this.strip.appendChild(d); this.labels.push(d); }
    this.markEls = new Map();
    this.lastPrompt = '';
  }
  show(on) { this.el.classList.toggle('hidden', !on); }
  setFP(on) { this.el.classList.toggle('fp', on); }

  prompt(text, key = 'E') {
    const t = text ? `<b>${key}</b>${text}` : '';
    if (t !== this.lastPrompt) { this.promptEl.innerHTML = t; this.lastPrompt = t; }
    this.promptEl.classList.toggle('on', !!text);
  }
  toast(title, sub = '', dur = 3.5) {
    this.toastEl.innerHTML = `${title}${sub ? `<small>${sub}</small>` : ''}`;
    this.toastEl.classList.add('on');
    this.toastTimer = dur;
  }
  subtitle(speaker, text, dur, bg) {
    this.subEl.innerHTML = speaker ? `<span style="color:#d8b97a">${speaker}:</span> ${text}` : text;
    this.subEl.classList.toggle('bg', !!bg);
    this.subTimer = dur;
  }

  // Form je Art (für „Formen zusätzlich zur Farbe“): Ziel Dreieck, Leuchtfeuer Quadrat, Vermessung Raute, Steg Ring, Strand Stern
  static shape(id) { return id === 'quest' ? 'tri' : id.startsWith('b_') ? 'sq' : id.startsWith('sv_') ? 'dia' : /^(pier|steg|slip_)/.test(id) ? 'ring' : /^(beach_|bs_)/.test(id) ? 'star' : 'dot'; }
  // Peilung 0..360°, Norden = -z, im Uhrzeigersinn
  static bearing(dx, dz) { let b = Math.atan2(dx, -dz) * 180 / Math.PI; return (b + 360) % 360; }

  flashTool() { this.toolFlash = 1.2; }
  update(dt, { camYaw, markers, stamina, staminaMax, climbing, clock, wind, beat, tool }) {
    if (this.toastTimer > 0) { this.toastTimer -= dt; if (this.toastTimer <= 0) this.toastEl.classList.remove('on'); }
    if (this.subTimer > 0) { this.subTimer -= dt; if (this.subTimer <= 0) this.subEl.innerHTML = ''; }
    const heading = Hud.bearing(Math.sin(camYaw), Math.cos(camYaw));
    const span = 180;
    const place = (el, b) => {
      const d = wrapAngle((b - heading) * Math.PI / 180) * 180 / Math.PI;
      el.style.left = (50 + d / span * 100) + '%';
      el.style.display = Math.abs(d) > span / 2 + 5 ? 'none' : '';
    };
    for (const el of this.labels) place(el, +el.dataset.b);
    const seen = new Set();
    for (const m of markers) {
      let el = this.markEls.get(m.id);
      if (!el) { el = document.createElement('i'); el.className = 'm ' + Hud.shape(m.id); this.marks.appendChild(el); this.markEls.set(m.id, el); }
      el.style.background = m.color; el.style.color = m.color;
      el.style.opacity = m.dim ? 0.45 : 1;
      el.title = m.name;
      place(el, m.bearing);
      seen.add(m.id);
    }
    for (const [id, el] of this.markEls) if (!seen.has(id)) { el.remove(); this.markEls.delete(id); }
    // Ausdauer
    const frac = stamina / staminaMax;
    const show = frac < 0.995 || climbing;
    this.stamEl.classList.toggle('on', show);
    this.stamEl.classList.toggle('low', frac < 0.25);
    this.stamFg.style.strokeDashoffset = String(100.5 * (1 - frac));
    this.clockEl.textContent = clock + (wind ? `  ·  ${wind}` : '');
    // Takt
    this.beatEl.classList.toggle('on', !!beat);
    if (beat) {
      const pause = beat.pause, b = beat.beat;
      this.beatEl.classList.toggle('pause', pause);
      this.beatDots.forEach((d, i) => { d.classList.toggle('now', !pause && i === b && beat.phase < 0.45); d.classList.toggle('next', !pause && i === (b + 1) % 3 && beat.phase > 0.6); });
      const t = pause ? '‖' : '';
      if (this.beatTxt.textContent !== t) this.beatTxt.textContent = t;
    }
    // Werkzeug (Tab wechselt)
    this.toolFlash = Math.max(0, this.toolFlash - dt);
    const tl = tool ? `<b>F</b>${tool}` : '';
    if (tl !== this.lastTool) { this.toolEl.innerHTML = tl; this.lastTool = tl; }
    this.toolEl.classList.toggle('flash', this.toolFlash > 0);
  }
}
