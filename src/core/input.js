// Eingabe: Tastatur, Maus (Pointer Lock) und Gamepad, zusammengefasst zu einem Zustand pro Bild.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();     // in diesem Bild neu gedrückt
    this.mouseDX = 0; this.mouseDY = 0; this.wheel = 0;
    this.locked = false;
    this.enabled = true;
    this.gp = null;
    this.gpPrev = [];
    this.listeners = [];
    addEventListener('keydown', e => {
      if (e.repeat) return;
      if (['Tab', 'F3', 'F8', 'F9', 'Space'].includes(e.code) || (e.code === 'Escape')) e.preventDefault();
      this.keys.add(e.code); this.pressed.add(e.code);
      for (const l of this.listeners) l(e.code, e);
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    addEventListener('mousemove', e => { if (this.locked) { this.mouseDX += e.movementX; this.mouseDY += e.movementY; } });
    addEventListener('mousedown', e => { if (this.locked) this.pressed.add('Mouse' + e.button); });
    addEventListener('wheel', e => { if (this.locked) this.wheel += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; });
    // Gamepad
    addEventListener('gamepadconnected', e => { this.gpIndex = e.gamepad.index; });
  }
  onKey(fn) { this.listeners.push(fn); }
  lock() { if (!this.locked && this.canvas.requestPointerLock) { try { const p = this.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* manche Browser ohne Lock */ } } }
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
  down(code) { return this.enabled && this.keys.has(code); }
  hit(code) { return this.enabled && this.pressed.has(code); }

  // Gamepad-Zustand lesen (Standard-Belegung)
  pollGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = this.gpIndex != null ? pads[this.gpIndex] : [...pads].find(p => p);
    this.gp = gp || null;
    if (!gp) return;
    const btn = i => !!(gp.buttons[i] && gp.buttons[i].pressed);
    const map = { 0: 'Space', 1: 'Escape', 2: 'KeyE', 3: 'KeyF', 4: 'KeyH', 5: 'KeyV', 8: 'KeyM', 9: 'Escape', 12: 'KeyJ' };
    for (const [i, code] of Object.entries(map)) {
      const now = btn(+i), was = this.gpPrev[i];
      if (now && !was) { this.pressed.add(code); for (const l of this.listeners) l(code, { gamepad: true }); }
      this.gpPrev[i] = now;
    }
    this.gpRun = btn(10) || btn(6) || (gp.buttons[7] && gp.buttons[7].value > 0.5);
    this.gpJumpHeld = btn(0);
  }

  // Zustand für die Figur
  state() {
    this.pollGamepad();
    let x = 0, y = 0;
    if (this.down('KeyW') || this.down('ArrowUp')) y += 1;
    if (this.down('KeyS') || this.down('ArrowDown')) y -= 1;
    if (this.down('KeyD') || this.down('ArrowRight')) x += 1;
    if (this.down('KeyA') || this.down('ArrowLeft')) x -= 1;
    let lookX = 0, lookY = 0;
    if (this.gp && this.enabled) {
      const dz = v => (Math.abs(v) < 0.15 ? 0 : (v - Math.sign(v) * 0.15) / 0.85);
      x += dz(this.gp.axes[0] || 0); y -= dz(this.gp.axes[1] || 0);
      lookX = dz(this.gp.axes[2] || 0); lookY = dz(this.gp.axes[3] || 0);
    }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    return {
      move: { x, y },
      run: this.down('ShiftLeft') || this.down('ShiftRight') || !!this.gpRun,
      jump: this.hit('Space'),
      jumpHeld: this.down('Space') || !!this.gpJumpHeld,
      crouch: this.down('ControlLeft') || this.down('KeyC'),
      lookX, lookY,
    };
  }
  endFrame() { this.pressed.clear(); this.mouseDX = 0; this.mouseDY = 0; this.wheel = 0; }
}
