// Die Karte (M): aus der echten Höhenkarte gezeichnet – Höhenlinien, Küste, Wege, Wald, Orte – auf Pergament.
// Nur erkundete Gebiete sind gezeichnet; der Rest ist leeres Papier. Vermessungspunkte decken große Flächen auf.
import { WORLD } from '../core/config.js';
import { LAYOUT } from '../world/islandLayout.js';
import { rng } from '../core/math.js';

const RES = 64;           // Aufdeckungsraster
const MAPW = 1024;

export class MapView {
  constructor(game) {
    this.game = game;
    this.el = document.getElementById('map');
    this.cv = document.getElementById('mapCanvas');
    this.side = this.el.querySelector('.mapSide');
    this.reveal = new Uint8Array(RES * RES);
    this.base = null;
    this.dirty = true;
    this.open = false;
  }

  // Weltkoordinate -> Kartenpixel (Insel füllt die Karte mit Rand)
  w2m(x, z) { const s = MAPW / (WORLD.size * 0.86); return [MAPW / 2 + x * s, MAPW / 2 + z * s]; }

  load(str) {
    this.reveal.fill(0);
    if (!str) return;
    try { const bin = atob(str); for (let i = 0; i < this.reveal.length && i < bin.length; i++) this.reveal[i] = bin.charCodeAt(i); } catch { /* leer */ }
    this.dirty = true;
  }
  serialize() { let s = ''; for (const v of this.reveal) s += String.fromCharCode(v); return btoa(s); }

  revealAt(x, z, radius) {
    const cell = WORLD.size / RES;
    let changed = false;
    const r = Math.ceil(radius / cell);
    const ci = Math.floor((x + WORLD.half) / cell), cj = Math.floor((z + WORLD.half) / cell);
    for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
      if (i < 0 || j < 0 || i >= RES || j >= RES) continue;
      const d = Math.hypot((i + 0.5) * cell - WORLD.half - x, (j + 0.5) * cell - WORLD.half - z);
      const v = d < radius * 0.7 ? 255 : d < radius ? Math.round(255 * (1 - (d - radius * 0.7) / (radius * 0.3))) : 0;
      if (v > this.reveal[j * RES + i]) { this.reveal[j * RES + i] = v; changed = true; }
    }
    if (changed) this.dirty = true;
    return changed;
  }
  revealedFraction() {
    let land = 0, seen = 0;
    const cell = WORLD.size / RES;
    for (let j = 0; j < RES; j++) for (let i = 0; i < RES; i++) {
      const h = this.game.hf.height((i + 0.5) * cell - WORLD.half, (j + 0.5) * cell - WORLD.half);
      if (h > 0) { land++; if (this.reveal[j * RES + i] > 128) seen++; }
    }
    return land ? seen / land : 0;
  }

  // Grundkarte einmal zeichnen
  buildBase() {
    const hf = this.game.hf;
    const cv = document.createElement('canvas'); cv.width = cv.height = MAPW;
    const g = cv.getContext('2d');
    const S = 2, n = WORLD.size / S + 1;
    const H = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = hf.height(i * S - WORLD.half, j * S - WORLD.half);
    const sc = MAPW / (WORLD.size * 0.86);
    const px = i => MAPW / 2 + (i * S - WORLD.half) * sc;

    // Land leicht getönt, Meer mit Schraffur an der Küste
    const img = g.createImageData(MAPW, MAPW);
    for (let y = 0; y < MAPW; y++) for (let x = 0; x < MAPW; x++) {
      const wx = (x - MAPW / 2) / sc, wz = (y - MAPW / 2) / sc;
      const h = hf.height(wx, wz);
      const k = (y * MAPW + x) * 4;
      let a = 0, r = 0, gg = 0, b = 0;
      if (h > 0) { r = 120; gg = 100; b = 60; a = Math.min(60, 18 + h * 1.4); }
      else if (h > -6) { r = 40; gg = 60; b = 90; a = (1 + h / 6) * 40; }
      img.data[k] = r; img.data[k + 1] = gg; img.data[k + 2] = b; img.data[k + 3] = a;
    }
    g.putImageData(img, 0, 0);
    // Höhenlinien (Marching Squares)
    const levels = [];
    for (let L = -8; L <= 40; L += 2) levels.push(L);
    for (const L of levels) {
      const major = L % 10 === 0;
      g.strokeStyle = L === 0 ? 'rgba(48,30,14,0.95)' : L < 0 ? 'rgba(40,60,90,0.35)' : major ? 'rgba(92,58,28,0.75)' : 'rgba(110,72,36,0.38)';
      g.lineWidth = L === 0 ? 2.6 : major ? 1.5 : 0.8;
      g.beginPath();
      for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
        const a = H[j * n + i], b = H[j * n + i + 1], c = H[(j + 1) * n + i + 1], d = H[(j + 1) * n + i];
        let idx = 0; if (a > L) idx |= 8; if (b > L) idx |= 4; if (c > L) idx |= 2; if (d > L) idx |= 1;
        if (idx === 0 || idx === 15) continue;
        const x0 = px(i), y0 = px(j), x1 = px(i + 1), y1 = px(j + 1);
        const t = (p, q) => (L - p) / (q - p);
        const top = [x0 + (x1 - x0) * t(a, b), y0], right = [x1, y0 + (y1 - y0) * t(b, c)];
        const bot = [x0 + (x1 - x0) * t(d, c), y1], left = [x0, y0 + (y1 - y0) * t(a, d)];
        const seg = (p, q) => { g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); };
        switch (idx) {
          case 1: case 14: seg(left, bot); break;
          case 2: case 13: seg(bot, right); break;
          case 3: case 12: seg(left, right); break;
          case 4: case 11: seg(top, right); break;
          case 5: seg(left, top); seg(bot, right); break;
          case 6: case 9: seg(top, bot); break;
          case 7: case 8: seg(left, top); break;
          case 10: seg(top, right); seg(left, bot); break;
        }
      }
      g.stroke();
    }
    // Küstenschraffur im Meer
    g.strokeStyle = 'rgba(40,60,90,0.25)'; g.lineWidth = 0.7;
    for (let k = 1; k <= 4; k++) {
      g.beginPath();
      for (let a = 0; a < Math.PI * 2; a += 0.004) {
        // vom Zentrum nach außen zur Küste marschieren
        let r0 = 0;
        for (let r = 60; r < 260; r += 1) if (hf.height(Math.cos(a) * r, Math.sin(a) * r) < 0) { r0 = r; break; }
        if (!r0) continue;
        const rr = r0 + k * 6;
        const [x, y] = this.w2m(Math.cos(a) * rr, Math.sin(a) * rr);
        if (a === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
    }
    // Wege gestrichelt
    g.setLineDash([7, 5]); g.strokeStyle = 'rgba(70,40,20,0.85)'; g.lineWidth = 1.6;
    for (const path of this.game.islandData.paths) {
      g.beginPath();
      for (let k = 0; k < path.length; k += 2) { const [x, y] = this.w2m(path[k], path[k + 1]); if (k === 0) g.moveTo(x, y); else g.lineTo(x, y); }
      g.stroke();
    }
    g.setLineDash([]);
    // Bäume als kleine Zeichen
    const T = this.game.islandData.trees;
    for (let k = 0; k < T.length; k += 6) {
      const [x, y] = this.w2m(T[k], T[k + 2]);
      g.fillStyle = 'rgba(60,70,30,0.55)';
      if (T[k + 5] === 2) { g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 4, y + 3); g.lineTo(x - 4, y + 3); g.fill(); }
      else { g.beginPath(); g.arc(x, y - 2, 3.6, 0, 6.28); g.fill(); g.fillRect(x - 0.6, y, 1.2, 3); }
    }
    // Teich
    { const p = LAYOUT.pond, [x, y] = this.w2m(p.x, p.z); g.fillStyle = 'rgba(30,30,70,0.55)'; g.beginPath(); g.arc(x, y, p.r * sc * 0.9, 0, 6.28); g.fill(); }
    this.base = cv;
    this.paper = this.makePaper();
  }

  makePaper() {
    const cv = document.createElement('canvas'); cv.width = cv.height = MAPW;
    const g = cv.getContext('2d');
    const grd = g.createRadialGradient(MAPW / 2, MAPW / 2, MAPW * 0.2, MAPW / 2, MAPW / 2, MAPW * 0.75);
    grd.addColorStop(0, '#efe2c4'); grd.addColorStop(1, '#c9b083');
    g.fillStyle = grd; g.fillRect(0, 0, MAPW, MAPW);
    const r = rng(5);
    for (let i = 0; i < 2400; i++) { g.fillStyle = `rgba(110,80,40,${r() * 0.05})`; g.beginPath(); g.arc(r() * MAPW, r() * MAPW, r() * 18, 0, 6.28); g.fill(); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(80,60,30,${r() * 0.12})`; g.fillRect(r() * MAPW, r() * MAPW, 1, 1); }
    // Rahmen
    g.strokeStyle = '#5a3d1e'; g.lineWidth = 3; g.strokeRect(22, 22, MAPW - 44, MAPW - 44);
    g.lineWidth = 1; g.strokeRect(30, 30, MAPW - 60, MAPW - 60);
    // Gradnetz
    g.strokeStyle = 'rgba(90,60,30,0.12)';
    for (let k = -250; k <= 250; k += 50) { const [x] = this.w2m(k, 0); const [, y] = this.w2m(0, k); g.beginPath(); g.moveTo(x, 30); g.lineTo(x, MAPW - 30); g.moveTo(30, y); g.lineTo(MAPW - 30, y); g.stroke(); }
    return cv;
  }

  draw() {
    if (!this.base) this.buildBase();
    const g = this.cv.getContext('2d');
    g.drawImage(this.paper, 0, 0);
    // Erkundetes durch eine weiche Maske zeigen (Tinte läuft an den Rändern aus)
    const mask = document.createElement('canvas'); mask.width = mask.height = RES;
    const mg = mask.getContext('2d'), id = mg.createImageData(RES, RES);
    for (let k = 0; k < RES * RES; k++) { id.data[k * 4 + 3] = this.reveal[k]; }
    mg.putImageData(id, 0, 0);
    const tmp = document.createElement('canvas'); tmp.width = tmp.height = MAPW;
    const tg = tmp.getContext('2d');
    tg.drawImage(this.base, 0, 0);
    tg.globalCompositeOperation = 'destination-in';
    tg.imageSmoothingEnabled = true; tg.imageSmoothingQuality = 'high';
    const [x0, y0] = this.w2m(-WORLD.half, -WORLD.half), [x1, y1] = this.w2m(WORLD.half, WORLD.half);
    tg.filter = 'blur(6px)';
    tg.drawImage(mask, x0, y0, x1 - x0, y1 - y0);
    tg.filter = 'none';
    g.drawImage(tmp, 0, 0);

    const S = this.game.save.data;
    const font = '"Palatino Linotype", Palatino, Georgia, serif';
    // Orte
    for (const p of LAYOUT.places) {
      const known = this.isRevealed(p.x, p.z);
      if (!known) continue;
      const [x, y] = this.w2m(p.x, p.z);
      g.fillStyle = '#3a2412'; g.strokeStyle = '#3a2412';
      if (p.kind === 'beacon') {
        const lit = !!S.beacons[p.id];
        g.fillStyle = lit ? '#d06a1c' : '#6b5232'; g.beginPath(); g.moveTo(x, y - 12); g.lineTo(x + 7, y + 6); g.lineTo(x - 7, y + 6); g.closePath(); g.fill();
        if (lit) { g.fillStyle = 'rgba(255,160,60,0.35)'; g.beginPath(); g.arc(x, y - 4, 16, 0, 6.28); g.fill(); }
      } else if (p.kind === 'survey') {
        g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x + 9, y + 6); g.lineTo(x - 9, y + 6); g.closePath(); g.stroke();
        g.beginPath(); g.arc(x, y + 1, 2.5, 0, 6.28); g.fill();
      } else if (p.kind === 'pier') {
        g.lineWidth = 2; g.beginPath(); g.arc(x, y - 3, 4, 0, 6.28); g.moveTo(x, y + 1); g.lineTo(x, y + 12); g.moveTo(x - 6, y + 8); g.quadraticCurveTo(x, y + 15, x + 6, y + 8); g.stroke();
      }
      g.font = `italic 19px ${font}`; g.fillStyle = 'rgba(50,30,14,0.92)'; g.textAlign = 'center';
      g.fillText(p.name, x, y + (p.kind === 'area' ? 0 : 30));
    }
    // Gefundenes Treibgut
    for (const f of LAYOUT.flotsam) if (S.flotsam[f.id]) { const [x, y] = this.w2m(f.x, f.z); g.fillStyle = '#7a1e1e'; g.beginPath(); g.arc(x, y, 3.5, 0, 6.28); g.fill(); }
    // Titelkartusche, Maßstab, Kompassrose
    g.textAlign = 'center'; g.fillStyle = '#3a2412';
    g.font = `34px ${font}`; g.fillText('Probeinsel', MAPW / 2, 78);
    g.font = `italic 16px ${font}`; g.fillText('aufgenommen von M., Kartografin', MAPW / 2, 102);
    const [sx0] = this.w2m(0, 0), [sx1] = this.w2m(50, 0);
    g.lineWidth = 2; g.beginPath(); g.moveTo(70, MAPW - 70); g.lineTo(70 + sx1 - sx0, MAPW - 70); g.moveTo(70, MAPW - 76); g.lineTo(70, MAPW - 64); g.moveTo(70 + sx1 - sx0, MAPW - 76); g.lineTo(70 + sx1 - sx0, MAPW - 64); g.stroke();
    g.font = `15px ${font}`; g.textAlign = 'left'; g.fillText('50 m', 70, MAPW - 82);
    this.drawRose(g, MAPW - 110, MAPW - 120, 52);
    // Spielerin
    const P = this.game.player;
    const [px, py] = this.w2m(P.position.x, P.position.z);
    g.save(); g.translate(px, py); g.rotate(-P.yaw + Math.PI);
    g.fillStyle = '#9b1c1c'; g.beginPath(); g.moveTo(0, -13); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath(); g.fill();
    g.restore();
    // Seitenleiste
    const frac = Math.round(this.revealedFraction() * 100);
    const found = Object.keys(S.flotsam).length;
    const lit = Object.keys(S.beacons).length;
    this.side.innerHTML = `<h3>Probeinsel</h3>
      <p>Gezeichnet: ${frac} %<br>Treibgut: ${found} / ${LAYOUT.flotsam.length}<br>Leuchtfeuer: ${lit} / 2<br>Vermessen: ${S.surveyed.huegel ? 'ja' : 'noch nicht'}</p>
      <div class="leg"><i style="background:#9b1c1c"></i> Du</div>
      <div class="leg"><i style="background:#d06a1c"></i> Leuchtfeuer (entzündet)</div>
      <div class="leg"><i style="background:#7a1e1e"></i> Treibgut gefunden</div>
      <p>Was du gehst, zeichnet sich. Vom Kartenhügel aus lässt sich die ganze Insel vermessen.</p>
      <p><small>M oder Esc schließt die Karte.</small></p>`;
    this.dirty = false;
  }

  drawRose(g, cx, cy, r) {
    g.save(); g.translate(cx, cy);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2 - Math.PI / 2, long = i % 2 === 0, rr = long ? r : r * 0.6;
      g.fillStyle = i % 2 ? '#a07a46' : '#3a2412';
      g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - 0.2) * rr * 0.3, Math.sin(a - 0.2) * rr * 0.3); g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); g.closePath(); g.fill();
      g.fillStyle = i % 2 ? '#c9a46a' : '#6b5232';
      g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a + 0.2) * rr * 0.3, Math.sin(a + 0.2) * rr * 0.3); g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); g.closePath(); g.fill();
    }
    g.fillStyle = '#3a2412'; g.font = 'bold 18px Georgia, serif'; g.textAlign = 'center'; g.fillText('N', 0, -r - 8);
    g.restore();
  }

  isRevealed(x, z) {
    const cell = WORLD.size / RES;
    const i = Math.floor((x + WORLD.half) / cell), j = Math.floor((z + WORLD.half) / cell);
    return i >= 0 && j >= 0 && i < RES && j < RES && this.reveal[j * RES + i] > 100;
  }

  show(on) {
    this.open = on;
    this.el.classList.toggle('hidden', !on);
    if (on) this.draw();
  }
}
