// Sternbild-Rätsel am Sternstein: Nachts die Sterne so verbinden wie die Ritzung im Stein.
export const PATTERNS = {
  r1: { name: 'Die Wäscheklammer', stars: [[0.42, 0.22], [0.5, 0.3], [0.58, 0.22], [0.5, 0.48], [0.46, 0.7], [0.54, 0.7]], edges: [[0, 1], [1, 2], [1, 3], [3, 4], [3, 5]] },
  r2: { name: 'Der Anker', stars: [[0.5, 0.18], [0.5, 0.3], [0.42, 0.32], [0.58, 0.32], [0.5, 0.66], [0.38, 0.58], [0.62, 0.58]], edges: [[0, 1], [2, 1], [1, 3], [1, 4], [4, 5], [4, 6]] },
  r3: { name: 'Die Geige', stars: [[0.5, 0.12], [0.5, 0.28], [0.41, 0.4], [0.59, 0.4], [0.45, 0.52], [0.55, 0.52], [0.4, 0.68], [0.6, 0.68]], edges: [[0, 1], [1, 2], [1, 3], [2, 4], [3, 5], [4, 6], [5, 7], [6, 7]] },
  r5: { name: 'Die Kerze', stars: [[0.5, 0.12], [0.45, 0.22], [0.55, 0.22], [0.5, 0.3], [0.42, 0.36], [0.58, 0.36], [0.42, 0.72], [0.58, 0.72]], edges: [[0, 1], [0, 2], [1, 3], [2, 3], [4, 5], [4, 6], [5, 7], [6, 7]] },
  r6: { name: 'Der Turm', stars: [[0.5, 0.12], [0.44, 0.22], [0.56, 0.22], [0.46, 0.32], [0.54, 0.32], [0.4, 0.74], [0.6, 0.74]], edges: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 4], [3, 5], [4, 6], [5, 6]] },
  r7: { name: 'Die Stricknadeln', stars: [[0.3, 0.18], [0.44, 0.38], [0.7, 0.18], [0.56, 0.38], [0.36, 0.66], [0.5, 0.72], [0.64, 0.66]], edges: [[0, 1], [2, 3], [1, 5], [3, 5], [4, 5], [5, 6], [4, 6]] },
  r8: { name: 'Der Radiergummi', stars: [[0.3, 0.4], [0.62, 0.3], [0.72, 0.52], [0.4, 0.62], [0.52, 0.46]], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [1, 4], [4, 3]] },
  r4: { name: 'Der Zirkel', stars: [[0.5, 0.14], [0.5, 0.24], [0.42, 0.46], [0.58, 0.46], [0.36, 0.7], [0.64, 0.7], [0.5, 0.46]], edges: [[0, 1], [1, 2], [1, 3], [2, 4], [3, 5], [2, 6], [6, 3]] },
};
let PATTERN = PATTERNS.r1;

export class Stars {
  constructor(game) {
    this.game = game;
    this.el = document.createElement('div'); this.el.id = 'starsUI'; this.el.className = 'hidden';
    this.el.innerHTML = '<canvas></canvas><div class="hint">Verbinde die Sterne wie die Ritzung im Stein (unten links). Klick auf einen Stern, dann auf den nächsten. Esc beendet.</div>';
    document.getElementById('app').appendChild(this.el);
    this.cv = this.el.querySelector('canvas');
    this.cv.addEventListener('click', e => this.click(e));
  }
  open(R) {
    const g = this.game;
    this.R = R; PATTERN = PATTERNS[R.id] || PATTERNS.r1; this.sel = -1; this.lines = []; this.bad = null; this.t = 0;
    const r = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(42);
    this.decoys = Array.from({ length: 70 }, () => [r(), r() * 0.9, 0.3 + r() * 0.7]);
    this.state = g.state; g.state = 'stars'; g.player.frozen = true; g.hud.show(false); g.input.unlock();
    this.el.classList.remove('hidden');
    this.resize();
  }
  close(done) {
    const g = this.game;
    this.el.classList.add('hidden');
    g.state = 'play'; g.player.frozen = false; g.hud.show(true); g.relock();
    if (done) {
      g.save.data.constellations[this.R.id] = true;
      g.audio.play('pickup'); g.audio.play('memory');
      g.toast(`Sternbild: ${PATTERN.name}`, 'Am Leuchtturm gibt es dafür später ein Lied.', 6);
      g.persist();
    }
  }
  resize() { this.cv.width = innerWidth; this.cv.height = innerHeight; }
  pos(i) { const [x, y] = PATTERN.stars[i]; return [x * this.cv.width, y * this.cv.height]; }
  click(e) {
    const mx = e.clientX, my = e.clientY;
    let hit = -1;
    PATTERN.stars.forEach((_, i) => { const [x, y] = this.pos(i); if (Math.hypot(mx - x, my - y) < 26) hit = i; });
    if (hit < 0) { this.sel = -1; return; }
    if (this.sel < 0 || this.sel === hit) { this.sel = hit; this.game.audio.play('ui'); return; }
    const a = Math.min(this.sel, hit), b = Math.max(this.sel, hit);
    const ok = PATTERN.edges.some(([p, q]) => p === a && q === b);
    if (ok && !this.lines.some(([p, q]) => p === a && q === b)) { this.lines.push([a, b]); this.game.audio.play('pickup'); }
    else if (!ok) { this.bad = { a, b, t: 1 }; this.game.audio.play('locked'); }
    this.sel = hit;
    if (this.lines.length === PATTERN.edges.length) setTimeout(() => this.close(true), 900);
  }
  update(dt) {
    this.t += dt;
    const g = this.cv.getContext('2d'), W = this.cv.width, H = this.cv.height;
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(4,6,16,0.55)'; g.fillRect(0, 0, W, H);
    for (const [x, y, b] of this.decoys) { g.fillStyle = `rgba(230,235,255,${b * (0.5 + 0.5 * Math.sin(this.t * 2 + x * 40))})`; g.beginPath(); g.arc(x * W, y * H, 1.2 + b, 0, 6.28); g.fill(); }
    g.lineWidth = 2.5; g.strokeStyle = 'rgba(180,210,255,0.9)';
    for (const [a, b] of this.lines) { const [x1, y1] = this.pos(a), [x2, y2] = this.pos(b); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
    if (this.bad) { this.bad.t -= dt * 1.5; const [x1, y1] = this.pos(this.bad.a), [x2, y2] = this.pos(this.bad.b); g.strokeStyle = `rgba(255,120,100,${Math.max(0, this.bad.t)})`; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); if (this.bad.t <= 0) this.bad = null; }
    PATTERN.stars.forEach((_, i) => {
      const [x, y] = this.pos(i);
      const grd = g.createRadialGradient(x, y, 0, x, y, 18); grd.addColorStop(0, 'rgba(255,255,240,1)'); grd.addColorStop(1, 'rgba(255,255,240,0)');
      g.fillStyle = grd; g.beginPath(); g.arc(x, y, 18, 0, 6.28); g.fill();
      if (i === this.sel) { g.strokeStyle = '#ffd890'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 14, 0, 6.28); g.stroke(); }
    });
    // Ritzung im Stein als Vorlage
    const ox = 40, oy = H - 220, s = 160;
    g.fillStyle = 'rgba(120,110,100,0.5)'; g.fillRect(ox - 10, oy - 10, s + 20, s + 20);
    g.strokeStyle = 'rgba(40,30,20,0.9)'; g.lineWidth = 2;
    for (const [a, b] of PATTERN.edges) { const [x1, y1] = PATTERN.stars[a], [x2, y2] = PATTERN.stars[b]; g.beginPath(); g.moveTo(ox + (x1 - 0.3) * s * 2.5, oy + (y1 - 0.15) * s * 1.6); g.lineTo(ox + (x2 - 0.3) * s * 2.5, oy + (y2 - 0.15) * s * 1.6); g.stroke(); }
  }
}
