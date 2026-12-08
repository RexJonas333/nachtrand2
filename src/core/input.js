// Eingabe: Tastatur, Maus (Pointer Lock) und Gamepad, zusammengefasst zu einem Zustand pro Bild.
// Tasten sind frei belegbar: Das Spiel arbeitet mit den Standard-Codes (z. B. KeyE), die Belegung übersetzt
// die gedrückte Taste in diesen Code. Esc, F-Tasten und Zahlen bleiben fest.
// Gamepad mit Xbox-Belegung; die Belegung hängt davon ab, ob gerade gespielt, gesprochen oder ein Menü bedient wird.

export const ACTIONS = [
  ['forward', 'KeyW', 'Vorwärts'], ['back', 'KeyS', 'Rückwärts'], ['left', 'KeyA', 'Links'], ['right', 'KeyD', 'Rechts'],
  ['run', 'ShiftLeft', 'Rennen'], ['jump', 'Space', 'Springen, halten zum Gleiten'], ['crouch', 'KeyC', 'Ducken'],
  ['use', 'KeyE', 'Benutzen, sprechen, aufheben'], ['tool', 'KeyF', 'Werkzeug einsetzen'], ['nextTool', 'Tab', 'Werkzeug wechseln'],
  ['map', 'KeyM', 'Karte'], ['journal', 'KeyJ', 'Tagebuch'], ['horn', 'KeyH', 'Muschelhorn'], ['view', 'KeyV', 'Ansicht wechseln'],
  ['photo', 'KeyP', 'Fotomodus'],
];
export const FIXED = new Set(['Escape', 'F3', 'F8', 'F9', 'Enter', 'NumpadEnter', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8']);
export function keyName(code) {
  if (!code) return '–';
  const n = { Space: 'Leertaste', ShiftLeft: 'Umschalt', ShiftRight: 'Umschalt rechts', ControlLeft: 'Strg', ControlRight: 'Strg rechts', AltLeft: 'Alt', Tab: 'Tab', Backquote: '^',
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', CapsLock: 'Feststell', Backspace: 'Rück', Semicolon: 'Ö', Quote: 'Ä', BracketLeft: 'Ü', Minus: 'ß', Comma: ',', Period: '.', Slash: '-' }[code];
  if (n) return n;
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return 'Num ' + code.slice(6);
  return code;
}

// Xbox-Belegung (Standard-Gamepad der Browser)
const PAD = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, VIEW: 8, MENU: 9, LS: 10, RS: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
const PAD_PLAY = { A: 'Space', B: 'Escape', X: 'KeyE', Y: 'KeyF', LB: 'ToolPrev', RB: 'Tab', VIEW: 'KeyM', MENU: 'Escape', RS: 'KeyV', UP: 'KeyJ', DOWN: 'KeyH', LEFT: 'KeyP', RIGHT: 'Tab' };
const PAD_DIALOG = { A: 'Space', B: 'Escape', X: 'KeyE', Y: 'KeyE', UP: 'Digit1', RIGHT: 'Digit2', DOWN: 'Digit3', LEFT: 'Digit4', MENU: 'Escape' };
const PAD_MENU = { A: 'NavOk', B: 'Escape', X: 'NavOk', UP: 'NavUp', DOWN: 'NavDown', LEFT: 'NavLeft', RIGHT: 'NavRight', MENU: 'Escape', VIEW: 'KeyM', LB: 'NavPrev', RB: 'NavNext' };
const PAD_CINE = { A: 'Space', B: 'Escape', X: 'KeyE', MENU: 'Escape' };
const PAD_PHOTO = { A: 'Enter', B: 'Escape', MENU: 'Escape', X: 'KeyU', LEFT: 'NavLeft', RIGHT: 'NavRight', UP: 'NavUp', DOWN: 'NavDown', Y: 'KeyP' };
export const PAD_HELP = [['A', 'Springen, halten zum Gleiten · im Gespräch weiter'], ['B', 'Zurück, Menü schließen'], ['X', 'Benutzen, sprechen'], ['Y', 'Werkzeug einsetzen'],
  ['LB / RB', 'Werkzeug wechseln'], ['LT oder L-Stick drücken', 'Rennen'], ['R-Stick drücken', 'Ansicht wechseln'], ['Steuerkreuz ↑', 'Tagebuch'], ['Steuerkreuz ↓', 'Muschelhorn'],
  ['Steuerkreuz ←', 'Fotomodus'], ['Ansicht-Taste', 'Karte'], ['Menü-Taste', 'Pause'], ['Steuerkreuz im Gespräch', 'Antwort 1 bis 4'], ['Steuerkreuz und A in Menüs', 'auswählen'], ['Fotomodus: A', 'Foto aufnehmen · LB/RB senken/heben · X Leiste aus']];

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
    this.remap = {};
    this.context = 'play';        // vom Spiel gesetzt: play | dialog | menu | cine
    this.capture = null;          // Tastenbelegung: nächste Taste abfangen
    this.navRepeat = { dir: null, t: 0 };
    addEventListener('keydown', e => {
      if (this.capture) { e.preventDefault(); const f = this.capture; this.capture = null; f(e.code); return; }
      if (e.repeat) return;
      if (['Tab', 'F3', 'F8', 'F9', 'Space'].includes(e.code) || (e.code === 'Escape')) e.preventDefault();
      const code = this.map(e.code); if (!code) return;
      if (code === 'Tab' || code === 'Space') e.preventDefault();
      this.keys.add(code); this.pressed.add(code);
      this.emit(code, e);
    });
    addEventListener('keyup', e => { const code = this.map(e.code); if (code) this.keys.delete(code); });
    addEventListener('blur', () => this.keys.clear());
    addEventListener('mousemove', e => { if (this.locked) { this.mouseDX += e.movementX; this.mouseDY += e.movementY; } });
    addEventListener('mousedown', e => { if (this.locked) this.pressed.add('Mouse' + e.button); });
    addEventListener('wheel', e => { if (this.locked) this.wheel += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; });
    addEventListener('gamepadconnected', e => { this.gpIndex = e.gamepad.index; this.padSeen = true; });
  }
  emit(code, e = {}) { for (const l of [...this.listeners]) l(code, e); }
  onKey(fn) { this.listeners.push(fn); }
  offKey(fn) { this.listeners = this.listeners.filter(l => l !== fn); }
  map(code) { return code in this.remap ? this.remap[code] : code; }
  // Belegung: Aktion -> physische Taste. Daraus wird die Übersetzung physisch -> Standard-Code.
  setBinds(binds = {}) {
    const remap = {}, bound = new Set();
    for (const [id, def] of ACTIONS) { const k = binds[id] || def; bound.add(k); if (k !== def) remap[k] = def; }
    for (const [id, def] of ACTIONS) { const k = binds[id] || def; if (k !== def && !bound.has(def)) remap[def] = ''; }
    this.remap = remap; this.binds = { ...binds };
  }
  bindOf(id) { const a = ACTIONS.find(a => a[0] === id); return (this.binds && this.binds[id]) || (a && a[1]); }
  lock() { if (!this.locked && this.canvas.requestPointerLock) { try { const p = this.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* manche Browser ohne Lock */ } } }
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
  down(code) { return this.enabled && this.keys.has(code); }
  hit(code) { return this.enabled && this.pressed.has(code); }

  // Gamepad-Zustand lesen (Standard-Belegung), Tasten je nach Lage übersetzen
  pollGamepad(dt = 1 / 60) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = this.gpIndex != null ? pads[this.gpIndex] : [...pads].find(p => p);
    this.gp = gp || null;
    if (!gp) return;
    const btn = i => !!(gp.buttons[i] && gp.buttons[i].pressed);
    const ctx = this.context, map = ctx === 'dialog' ? PAD_DIALOG : ctx === 'menu' ? PAD_MENU : ctx === 'cine' ? PAD_CINE : ctx === 'photo' ? PAD_PHOTO : PAD_PLAY;
    for (const [name, i] of Object.entries(PAD)) {
      const now = btn(i), was = this.gpPrev[i];
      const code = map[name];
      if (now && !was && code) { this.pressed.add(code); this.emit(code, { gamepad: true }); }
      this.gpPrev[i] = now;
    }
    // In Menüs bewegt auch der linke Stick die Auswahl (mit Wiederholung beim Halten)
    if (ctx === 'menu') {
      const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
      const dir = ay < -0.6 ? 'NavUp' : ay > 0.6 ? 'NavDown' : ax < -0.6 ? 'NavLeft' : ax > 0.6 ? 'NavRight' : null;
      const R = this.navRepeat;
      if (dir !== R.dir) { R.dir = dir; R.t = 0.35; if (dir) this.emit(dir, { gamepad: true }); }
      else if (dir) { R.t -= dt; if (R.t <= 0) { R.t = 0.12; this.emit(dir, { gamepad: true }); } }
    }
    this.gpRun = btn(PAD.LS) || btn(PAD.LT) || (gp.buttons[PAD.RT] && gp.buttons[PAD.RT].value > 0.5);
    this.gpJumpHeld = ctx === 'play' && btn(PAD.A);
    this.gpUp = btn(PAD.RB) && ctx === 'photo'; this.gpDown = btn(PAD.LB) && ctx === 'photo';
  }

  // Zustand für die Figur
  state() {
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
