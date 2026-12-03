// Die Karte (M): aus der Höhenkarte der Region gezeichnet. Durchwanderte Gebiete erscheinen als Bleistiftskizze,
// vermessene sauber in Tinte mit Lavierung. Eigene Stempel (Frage, Schatz, Gefahr, Notiz). Kartensiegel zeigt
// Bleistiftkreise um alle Fundstücke.
import { WORLD } from '../core/config.js';
import { rng } from '../core/math.js';

const RES = 64;
const MAPW = 1024;
const STAMPS = { frage: { sym: '?', col: '#2a4a8a', name: 'Frage' }, schatz: { sym: '✕', col: '#9b1c1c', name: 'Schatz' }, gefahr: { sym: '!', col: '#b06010', name: 'Gefahr' }, notiz: { sym: '✎', col: '#3a2412', name: 'Notiz' } };

const SYM = { boat: '⛵', fork: '♪', stamp: '✦', sail: '◭', lantern: '☀', thread: '∞', eraser: '▭' };

export class MapView {
  constructor(game) {
    this.game = game;
    this.el = document.getElementById('map');
    this.cv = document.getElementById('mapCanvas');
    this.side = this.el.querySelector('.mapSide');
    this.reveal = new Uint8Array(RES * RES);
    this.ink = new Uint8Array(RES * RES);
    this.open = false;
    this.stampType = null;
    this.anim = null;
    this.cv.addEventListener('click', e => this.onClick(e));
    this.cv.addEventListener('contextmenu', e => { e.preventDefault(); this.removeStamp(e); });
  }

  setRegion(R) {
    this.R = R;
    this.base = null; this.sketch = null;
    this.load(this.reveal, R.save.reveal);
    this.load(this.ink, R.save.ink);
  }
  load(arr, str) {
    arr.fill(0);
    if (!str) return;
    try { const bin = atob(str); for (let i = 0; i < arr.length && i < bin.length; i++) arr[i] = bin.charCodeAt(i); } catch { /* leer */ }
  }
  ser(arr) { let s = ''; for (const v of arr) s += String.fromCharCode(v); return btoa(s); }
  store() { if (!this.R) return; this.R.save.reveal = this.ser(this.reveal); this.R.save.ink = this.ser(this.ink); }

  w2m(x, z) { const s = MAPW / (WORLD.size * 0.86); return [MAPW / 2 + x * s, MAPW / 2 + z * s]; }
  m2w(px, py) { const s = MAPW / (WORLD.size * 0.86); return [(px - MAPW / 2) / s, (py - MAPW / 2) / s]; }

  paint(arr, x, z, radius) {
    const cell = WORLD.size / RES, r = Math.ceil(radius / cell);
    const ci = Math.floor((x + WORLD.half) / cell), cj = Math.floor((z + WORLD.half) / cell);
    let changed = false;
    for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
      if (i < 0 || j < 0 || i >= RES || j >= RES) continue;
      const d = Math.hypot((i + 0.5) * cell - WORLD.half - x, (j + 0.5) * cell - WORLD.half - z);
      const v = d < radius * 0.7 ? 255 : d < radius ? Math.round(255 * (1 - (d - radius * 0.7) / (radius * 0.3))) : 0;
      if (v > arr[j * RES + i]) { arr[j * RES + i] = v; changed = true; }
    }
    return changed;
  }
  revealAt(x, z, radius) { return this.paint(this.reveal, x, z, radius); }
  // Vermessung: Tinte breitet sich mit Federstrich-Animation aus
  inkAt(x, z, radius, animate) {
    this.paint(this.reveal, x, z, radius);
    if (!animate) { this.paint(this.ink, x, z, radius); return; }
    this.anim = { x, z, radius, t: 0 };
  }
  isRevealed(x, z) { const k = this.cellIdx(x, z); return k >= 0 && this.reveal[k] > 100; }
  isInked(x, z) { const k = this.cellIdx(x, z); return k >= 0 && this.ink[k] > 100; }
  cellIdx(x, z) { const cell = WORLD.size / RES, i = Math.floor((x + WORLD.half) / cell), j = Math.floor((z + WORLD.half) / cell); return i >= 0 && j >= 0 && i < RES && j < RES ? j * RES + i : -1; }
  fraction(arr) {
    const hf = this.R.hf, cell = WORLD.size / RES;
    let land = 0, seen = 0;
    for (let j = 0; j < RES; j++) for (let i = 0; i < RES; i++) { if (hf.height((i + 0.5) * cell - WORLD.half, (j + 0.5) * cell - WORLD.half) > 0) { land++; if (arr[j * RES + i] > 128) seen++; } }
    return land ? seen / land : 0;
  }

  // ---------------- Grundkarte (Tinte) und Skizze (Bleistift) ----------------
  buildBase() {
    const R = this.R, hf = R.hf;
    const S = 2, n = WORLD.size / S + 1;
    const H = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = hf.height(i * S - WORLD.half, j * S - WORLD.half);
    const sc = MAPW / (WORLD.size * 0.86);
    const px = i => MAPW / 2 + (i * S - WORLD.half) * sc;
    const make = (pencil) => {
      const cv = document.createElement('canvas'); cv.width = cv.height = MAPW;
      const g = cv.getContext('2d');
      if (!pencil) {
        // Lavierung: Land ockergrün nach Höhe, flaches Wasser blau
        const img = g.createImageData(MAPW, MAPW);
        for (let y = 0; y < MAPW; y++) for (let x = 0; x < MAPW; x++) {
          const wx = (x - MAPW / 2) / sc, wz = (y - MAPW / 2) / sc, h = hf.height(wx, wz), k = (y * MAPW + x) * 4;
          if (h > 0) { const t = Math.min(1, h / 28); img.data[k] = 110 + t * 40; img.data[k + 1] = 118 - t * 10; img.data[k + 2] = 60; img.data[k + 3] = 40 + t * 35; }
          else if (h > -7) { img.data[k] = 40; img.data[k + 1] = 70; img.data[k + 2] = 110; img.data[k + 3] = (1 + h / 7) * 55; }
          const wh = hf.wheat ? hf.wheat[Math.round(wz + WORLD.half) * WORLD.n + Math.round(wx + WORLD.half)] : 0;
          if (wh > 100) { img.data[k] = 190; img.data[k + 1] = 150; img.data[k + 2] = 60; img.data[k + 3] = 80; }
        }
        g.putImageData(img, 0, 0);
      }
      // Höhenlinien (Marching Squares)
      for (let L = -8; L <= 44; L += 2) {
        const major = L % 10 === 0;
        if (pencil) { g.strokeStyle = L === 0 ? 'rgba(60,55,50,0.75)' : 'rgba(70,65,60,' + (major ? 0.35 : 0.16) + ')'; g.lineWidth = L === 0 ? 1.6 : 0.8; }
        else { g.strokeStyle = L === 0 ? 'rgba(48,30,14,0.95)' : L < 0 ? 'rgba(40,60,90,0.35)' : major ? 'rgba(92,58,28,0.75)' : 'rgba(110,72,36,0.38)'; g.lineWidth = L === 0 ? 2.6 : major ? 1.5 : 0.8; }
        g.beginPath();
        for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
          const a = H[j * n + i], b = H[j * n + i + 1], c = H[(j + 1) * n + i + 1], d = H[(j + 1) * n + i];
          let idx = 0; if (a > L) idx |= 8; if (b > L) idx |= 4; if (c > L) idx |= 2; if (d > L) idx |= 1;
          if (idx === 0 || idx === 15) continue;
          const x0 = px(i), y0 = px(j), x1 = px(i + 1), y1 = px(j + 1), t = (p, q) => (L - p) / (q - p);
          const top = [x0 + (x1 - x0) * t(a, b), y0], right = [x1, y0 + (y1 - y0) * t(b, c)], bot = [x0 + (x1 - x0) * t(d, c), y1], left = [x0, y0 + (y1 - y0) * t(a, d)];
          const seg = (p, q) => { g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); };
          switch (idx) { case 1: case 14: seg(left, bot); break; case 2: case 13: seg(bot, right); break; case 3: case 12: seg(left, right); break; case 4: case 11: seg(top, right); break; case 5: seg(left, top); seg(bot, right); break; case 6: case 9: seg(top, bot); break; case 7: case 8: seg(left, top); break; case 10: seg(top, right); seg(left, bot); break; }
        }
        g.stroke();
      }
      // Bäche
      for (const rv of R.data.rivers || []) {
        g.strokeStyle = pencil ? 'rgba(70,70,80,0.6)' : 'rgba(30,60,120,0.85)'; g.lineWidth = pencil ? 2 : 4; g.lineCap = 'round';
        g.beginPath(); for (let k = 0; k < rv.pts.length; k += 2) { const [x, y] = this.w2m(rv.pts[k], rv.pts[k + 1]); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
      }
      // Wege
      g.setLineDash([7, 5]); g.strokeStyle = pencil ? 'rgba(60,55,50,0.55)' : 'rgba(70,40,20,0.85)'; g.lineWidth = pencil ? 1.1 : 1.6;
      for (const path of R.data.paths) { g.beginPath(); for (let k = 0; k < path.length; k += 2) { const [x, y] = this.w2m(path[k], path[k + 1]); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
      g.setLineDash([]);
      // Stadtgrundriss (Hafenstadt)
      if (R.mapOverlay) { g.save(); if (pencil) g.globalAlpha = 0.6; R.mapOverlay(g, (x, z) => this.w2m(x, z), sc); g.restore(); }
      // Bäume
      const T = R.data.trees;
      g.fillStyle = pencil ? 'rgba(70,65,60,0.4)' : 'rgba(60,70,30,0.55)';
      for (let k = 0; k < T.length; k += 6) {
        const [x, y] = this.w2m(T[k], T[k + 2]);
        if (T[k + 5] === 2) { g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 4, y + 3); g.lineTo(x - 4, y + 3); g.fill(); }
        else { g.beginPath(); g.arc(x, y - 2, 3.6, 0, 6.28); g.fill(); }
      }
      // Bleistift: Schraffur-Rauschen
      if (pencil) { const r = rng(9); g.strokeStyle = 'rgba(80,75,70,0.08)'; for (let k = 0; k < 2500; k++) { const x = r() * MAPW, y = r() * MAPW; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8, y - 5); g.stroke(); } }
      return cv;
    };
    this.base = make(false);
    this.sketch = make(true);
    if (!this.paper) this.paper = this.makePaper();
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
    g.strokeStyle = '#5a3d1e'; g.lineWidth = 3; g.strokeRect(22, 22, MAPW - 44, MAPW - 44);
    g.lineWidth = 1; g.strokeRect(30, 30, MAPW - 60, MAPW - 60);
    g.strokeStyle = 'rgba(90,60,30,0.12)';
    for (let k = -250; k <= 250; k += 50) { const [x] = this.w2m(k, 0); const [, y] = this.w2m(0, k); g.beginPath(); g.moveTo(x, 30); g.lineTo(x, MAPW - 30); g.moveTo(30, y); g.lineTo(MAPW - 30, y); g.stroke(); }
    return cv;
  }

  masked(src, arr, blur) {
    const mask = document.createElement('canvas'); mask.width = mask.height = RES;
    const mg = mask.getContext('2d'), id = mg.createImageData(RES, RES);
    for (let k = 0; k < RES * RES; k++) id.data[k * 4 + 3] = arr[k];
    mg.putImageData(id, 0, 0);
    const tmp = document.createElement('canvas'); tmp.width = tmp.height = MAPW;
    const tg = tmp.getContext('2d');
    tg.drawImage(src, 0, 0);
    tg.globalCompositeOperation = 'destination-in';
    tg.imageSmoothingEnabled = true;
    const [x0, y0] = this.w2m(-WORLD.half, -WORLD.half), [x1, y1] = this.w2m(WORLD.half, WORLD.half);
    tg.filter = `blur(${blur}px)`;
    tg.drawImage(mask, x0, y0, x1 - x0, y1 - y0);
    tg.filter = 'none';
    return tmp;
  }

  draw() {
    if (!this.R) return;
    if (!this.base) this.buildBase();
    const g = this.cv.getContext('2d'), R = this.R, S = R.save, G = this.game.save.data;
    g.drawImage(this.paper, 0, 0);
    g.drawImage(this.masked(this.sketch, this.reveal, 5), 0, 0);
    g.drawImage(this.masked(this.base, this.ink, 4), 0, 0);
    const font = '"Palatino Linotype", Palatino, Georgia, serif';
    // Leuchtfeuer, Vermessungspunkte, Steg
    for (const b of R.beacons) {
      if (!this.isRevealed(b.x, b.z) && !b.lit) continue;
      const [x, y] = this.w2m(b.x, b.z);
      g.fillStyle = b.lit ? '#d06a1c' : '#6b5232'; g.beginPath(); g.moveTo(x, y - 12); g.lineTo(x + 7, y + 6); g.lineTo(x - 7, y + 6); g.closePath(); g.fill();
      if (b.lit) { g.fillStyle = 'rgba(255,160,60,0.3)'; g.beginPath(); g.arc(x, y - 4, 15, 0, 6.28); g.fill(); }
      g.font = `italic 15px ${font}`; g.fillStyle = 'rgba(50,30,14,0.9)'; g.textAlign = 'center'; g.fillText(b.name, x, y + 22);
    }
    for (const sp of R.surveyPoints) {
      if (!this.isRevealed(sp.x, sp.z)) continue;
      const [x, y] = this.w2m(sp.x, sp.z), done = S.surveyed[sp.id];
      g.strokeStyle = done ? '#3a2412' : '#8a6d45'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x + 9, y + 6); g.lineTo(x - 9, y + 6); g.closePath(); g.stroke();
      if (done) { g.fillStyle = '#3a2412'; g.beginPath(); g.arc(x, y + 1, 2.5, 0, 6.28); g.fill(); }
    }
    { const [x, y] = this.w2m(R.pier.start.x, R.pier.start.z); g.strokeStyle = '#2a4a7a'; g.lineWidth = 2; g.beginPath(); g.arc(x, y - 3, 4, 0, 6.28); g.moveTo(x, y + 1); g.lineTo(x, y + 12); g.moveTo(x - 6, y + 8); g.quadraticCurveTo(x, y + 15, x + 6, y + 8); g.stroke(); g.font = `italic 15px ${font}`; g.fillStyle = '#2a4a7a'; g.textAlign = 'center'; g.fillText('Steg', x, y + 30); }
    // Ortsnamen aus Vermessung
    for (const p of R.layout.labels || []) if (this.isInked(p.x, p.z) || this.isRevealed(p.x, p.z)) { const [x, y] = this.w2m(p.x, p.z); g.font = `italic ${this.isInked(p.x, p.z) ? 19 : 16}px ${font}`; g.fillStyle = this.isInked(p.x, p.z) ? 'rgba(50,30,14,0.92)' : 'rgba(70,65,60,0.6)'; g.textAlign = 'center'; g.fillText(p.name, x, y); }
    // Geheimnisse (gesehen)
    const cab = !!this.game.save.data.upgrades.cabinet;
    for (const s of R.secrets) {
      const seen = S.secretsSeen[s.id], known = seen || (cab && R.isStable(s.x, s.z));
      if (!known) continue;
      const [x, y] = this.w2m(s.x, s.z); g.strokeStyle = '#5a3d1e'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 8, 0, 6.28); g.stroke();
      g.font = '12px Georgia'; g.fillStyle = '#5a3d1e'; g.textAlign = 'center'; g.fillText(cab ? (SYM[s.tool] || '?') : '?', x, y + 4);
    }
    // Druckstellen (Rahmen) – gesehen, betreten oder bedruckt
    for (const sp of R.printSpots || []) {
      if (!(S.prints?.[sp.id] || S.secretsSeen['print_' + sp.id] || this.isRevealed(sp.x, sp.z))) continue;
      const [x, y] = this.w2m(sp.x, sp.z);
      g.strokeStyle = S.prints?.[sp.id] ? '#2a2458' : 'rgba(42,36,88,0.6)'; g.lineWidth = 1.6; g.strokeRect(x - 5, y - 5, 10, 10);
      if (S.prints?.[sp.id]) { g.fillStyle = 'rgba(42,36,88,0.7)'; g.fillRect(x - 3, y - 3, 6, 6); }
    }
    // Kartensiegel: Bleistiftkreise um noch nicht gefundene Dinge
    if (S.seal) {
      g.strokeStyle = 'rgba(60,55,50,0.6)'; g.lineWidth = 1.2; g.setLineDash([3, 3]);
      for (const f of R.finds) { const taken = S.finds[f.id] || (f.id.startsWith('pin_') && S.pins[f.id.slice(4)]); if (taken) continue; const [x, y] = this.w2m(f.x, f.z); g.beginPath(); g.arc(x, y, 9, 0, 6.28); g.stroke(); }
      g.setLineDash([]);
      this.drawSeal(g, MAPW - 120, 130);
    }
    // gefundene Dinge
    for (const f of R.finds) if (S.finds[f.id]) { const [x, y] = this.w2m(f.x, f.z); g.fillStyle = '#7a1e1e'; g.beginPath(); g.arc(x, y, 3, 0, 6.28); g.fill(); }
    // Stempel
    for (const st of S.stamps) {
      const [x, y] = this.w2m(st.x, st.z), def = STAMPS[st.t];
      g.save(); g.translate(x, y); g.rotate(-0.12);
      g.strokeStyle = def.col; g.fillStyle = def.col; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 11, 0, 6.28); g.stroke();
      g.font = 'bold 15px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(def.sym, 0, 1);
      g.restore();
      if (st.text) { g.font = `italic 13px ${font}`; g.fillStyle = def.col; g.textAlign = 'left'; g.fillText(st.text, x + 14, y + 4); }
    }
    // Titel, Maßstab, Rose
    g.textAlign = 'center'; g.fillStyle = '#3a2412';
    g.font = `34px ${font}`; g.fillText(R.name, MAPW / 2, 78);
    g.font = `italic 16px ${font}`; g.fillText('aufgenommen von M., Kartografin', MAPW / 2, 102);
    const [sx0] = this.w2m(0, 0), [sx1] = this.w2m(50, 0);
    g.lineWidth = 2; g.beginPath(); g.moveTo(70, MAPW - 70); g.lineTo(70 + sx1 - sx0, MAPW - 70); g.moveTo(70, MAPW - 76); g.lineTo(70, MAPW - 64); g.moveTo(70 + sx1 - sx0, MAPW - 76); g.lineTo(70 + sx1 - sx0, MAPW - 64); g.stroke();
    g.font = `15px ${font}`; g.textAlign = 'left'; g.fillText('50 m', 70, MAPW - 82);
    this.drawRose(g, MAPW - 110, MAPW - 120, 52);
    // Spielerin
    const P = this.game.player, [px, py] = this.w2m(P.position.x, P.position.z);
    g.save(); g.translate(px, py); g.rotate(-P.yaw + Math.PI);
    g.fillStyle = '#9b1c1c'; g.beginPath(); g.moveTo(0, -13); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath(); g.fill();
    g.restore();
    this.drawSide();
  }

  drawSeal(g, x, y) {
    g.save(); g.translate(x, y); g.rotate(-0.25);
    g.fillStyle = '#8a1e1e'; g.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * 6.28, r = k % 2 ? 38 : 44; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill();
    g.strokeStyle = '#e9c0a0'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 30, 0, 6.28); g.stroke();
    g.fillStyle = '#f0d0b0'; g.font = 'bold 22px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('✦', 0, -6);
    g.font = '10px Georgia'; g.fillText('VERMESSEN', 0, 14);
    g.restore();
  }

  drawRose(g, cx, cy, r) {
    g.save(); g.translate(cx, cy);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2 - Math.PI / 2, rr = i % 2 === 0 ? r : r * 0.6;
      g.fillStyle = i % 2 ? '#a07a46' : '#3a2412';
      g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - 0.2) * rr * 0.3, Math.sin(a - 0.2) * rr * 0.3); g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); g.closePath(); g.fill();
      g.fillStyle = i % 2 ? '#c9a46a' : '#6b5232';
      g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a + 0.2) * rr * 0.3, Math.sin(a + 0.2) * rr * 0.3); g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); g.closePath(); g.fill();
    }
    g.fillStyle = '#3a2412'; g.font = 'bold 18px Georgia, serif'; g.textAlign = 'center'; g.fillText('N', 0, -r - 8);
    g.restore();
  }

  drawSide() {
    const R = this.R, S = R.save, G = this.game.save.data;
    const inked = Math.round(this.fraction(this.ink) * 100), walked = Math.round(this.fraction(this.reveal) * 100);
    const findsAll = R.finds.filter(f => !f.id.startsWith('pin_'));
    const found = findsAll.filter(f => S.finds[f.id]).length;
    const met = R.residents.filter(id => G.met[id]).length;
    const secrets = R.secrets.filter(s => S.secretsSeen[s.id]).length;
    const surveyed = R.surveyPoints.filter(sp => S.surveyed[sp.id]).length;
    this.side.innerHTML = `<h3>${R.name}</h3>
      <p>Vermessen: ${inked} % · skizziert: ${walked} %<br>
      Vermessungspunkte: ${surveyed} / ${R.surveyPoints.length}${S.seal ? ' · Siegel ✦' : ''}<br>
      Leuchtfeuer: ${R.beacons.filter(b => b.lit).length} / ${R.beacons.length}<br>
      Fundstücke: ${found} / ${findsAll.length}<br>
      Bewohner getroffen: ${met} / ${R.residents.length}<br>
      Geheimnisse gesehen: ${secrets} / ${R.secrets.length}</p>
      <h3>Stempel</h3>
      <div class="stampBar">${Object.entries(STAMPS).map(([k, v]) => `<button data-st="${k}" class="${this.stampType === k ? 'on' : ''}" style="color:${v.col}">${v.sym} ${v.name}</button>`).join('')}</div>
      <p><small>Stempel wählen, dann auf die Karte klicken. Rechtsklick entfernt den nächsten Stempel.</small></p>
      <div class="leg"><i style="background:#9b1c1c"></i> Du</div>
      <div class="leg"><i style="background:#d06a1c"></i> Leuchtfeuer</div>
      <div class="leg"><i style="background:#7a1e1e"></i> gefunden</div>
      <p>Grau ist nur skizziert. Vermiss von hohen Orten aus, dann wird die Karte zu Tinte und das Land hält still.</p>
      <p><small>M oder Esc schließt die Karte.</small></p>`;
    this.side.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { this.stampType = this.stampType === b.dataset.st ? null : b.dataset.st; this.game.audio.play('ui'); this.drawSide(); });
  }

  onClick(e) {
    if (!this.stampType || !this.R) return;
    const rect = this.cv.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width * MAPW, py = (e.clientY - rect.top) / rect.height * MAPW;
    const [x, z] = this.m2w(px, py);
    let text = '';
    if (this.stampType === 'notiz') { text = (prompt('Notiz für die Karte:', '') || '').slice(0, 40); if (!text) return; }
    this.R.save.stamps.push({ t: this.stampType, x, z, text });
    this.game.audio.play('stamp');
    this.draw();
  }
  removeStamp(e) {
    if (!this.R) return;
    const rect = this.cv.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width * MAPW, py = (e.clientY - rect.top) / rect.height * MAPW;
    const [x, z] = this.m2w(px, py), st = this.R.save.stamps;
    let bi = -1, bd = 15;
    st.forEach((s, i) => { const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; bi = i; } });
    if (bi >= 0) { st.splice(bi, 1); this.game.audio.play('paper'); this.draw(); }
  }

  show(on) {
    this.open = on;
    this.el.classList.toggle('hidden', !on);
    if (on) {
      this.draw();
      if (this.anim) this.runInkAnim();
    }
  }
  // Feder zeichnet die Vermessung ein
  runInkAnim() {
    const a = this.anim; this.anim = null;
    let r = 10;
    const step = () => {
      if (!this.open) { this.paint(this.ink, a.x, a.z, a.radius); return; }
      r = Math.min(a.radius, r + a.radius / 40);
      this.paint(this.ink, a.x, a.z, r);
      this.draw();
      const g = this.cv.getContext('2d'), [mx, my] = this.w2m(a.x, a.z), s = MAPW / (WORLD.size * 0.86);
      const ang = r * 0.15;
      g.save(); g.translate(mx + Math.cos(ang) * r * s, my + Math.sin(ang) * r * s); g.rotate(-0.8);
      g.fillStyle = '#2a1a0a'; g.beginPath(); g.moveTo(0, 0); g.lineTo(4, -30); g.lineTo(-4, -30); g.closePath(); g.fill();
      g.fillStyle = '#e9dcc0'; g.fillRect(-2, -60, 4, 30); g.restore();
      if (r < a.radius) setTimeout(step, 40); else { this.game.audio.play('stamp'); this.store(); }
    };
    this.game.audio.play('quill');
    step();
  }
}
