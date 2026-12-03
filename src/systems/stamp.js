// Der Stempelsatz: An Druckstellen entsteht aus Tinte, was man stempelt (Brücke, Treppe, Laterne).
// Jeder Abdruck kostet einen Tropfen Tinte. Tinte lädt an Tintenquellen (Oasen, Tintenfässer) und an entzündeten Leuchtfeuern nach.
// Abdrücke bleiben gespeichert und lassen sich abwaschen; dann kommt der Tropfen zurück.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V3 } from '../regions/region.js';
import { rng } from '../core/math.js';

export const STAMP_KINDS = {
  bridge: { name: 'Brücke', sym: '═', art: 'eine Brücke' },
  stairs: { name: 'Treppe', sym: '⌐', art: 'eine Treppe' },
  lantern: { name: 'Laterne', sym: '✶', art: 'eine Laterne' },
};

let INK = null;
function inkMats() {
  if (INK) return INK;
  INK = {
    ink: new THREE.MeshStandardMaterial({ color: 0x15132a, roughness: 0.22, metalness: 0.25, emissive: 0x2a2458, emissiveIntensity: 0.55 }),
    edge: new THREE.MeshStandardMaterial({ color: 0x1a1838, emissive: 0x7a70ff, emissiveIntensity: 1.1, roughness: 0.4 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0x302010, emissive: 0xffd890, emissiveIntensity: 3 }),
  };
  return INK;
}

export class Stamps {
  constructor(game) { this.game = game; this.busy = false; }
  get S() { return this.game.save.data; }
  max() { return 3 + (this.S.upgrades.inkwell ? 1 : 0) + (this.S.upgrades.cistern ? 1 : 0); }
  ink() { if (this.S.ink === undefined || this.S.ink === null) this.S.ink = this.max(); return Math.min(this.S.ink, this.max()); }
  dots() { const n = this.ink(), m = this.max(); return '●'.repeat(n) + '○'.repeat(m - n); }

  refill(where, silent) {
    if (!this.S.tools.stamp) return false;
    const was = this.ink();
    this.S.ink = this.max();
    if (was < this.max() && !silent) { this.game.audio.play('inkFill'); this.game.toast('Tinte aufgefüllt', `${where ? where + ': ' : ''}${this.dots()}`, 3); }
    return was < this.max();
  }

  // Nächste Druckstelle in Reichweite
  spotNear(R, p) {
    let best = null, bd = 1e9;
    for (const s of R.printSpots || []) { const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < s.radius && Math.abs(p.y - s.y) < 4 && d < bd) { best = s; bd = d; } }
    return best;
  }

  // F mit gewähltem Stempelsatz
  async use() {
    const g = this.game, R = g.region;
    if (this.busy) return;
    const spot = this.spotNear(R, g.player.position);
    if (!spot) { g.toast('Der Stempelsatz klappert.', 'Gestempelt wird an Druckstellen: ein Rahmen aus Tinte im Boden, mit Planquadrat.', 4); return; }
    if (R.save.prints[spot.id]) return this.washMenu(R, spot);
    if (this.ink() < 1) { g.audio.play('locked'); g.toast('Keine Tinte mehr.', 'Tinte gibt es an Tintenquellen und an jedem entzündeten Leuchtfeuer.', 5); return; }
    this.busy = true;
    g.openPanel();
    const opts = Object.entries(STAMP_KINDS).map(([k, v]) => ({ label: `${v.sym}  ${v.name}`, k }));
    const pick = await g.menus.choice(`Druckstelle ${spot.label}`, `Tinte: ${this.dots()}. Was soll hier entstehen?`, opts);
    g.closePanels();
    this.busy = false;
    if (!pick) return;
    this.stampWith(R, spot, pick.k);
  }
  // Ein Abdruck mit einer bestimmten Form (auch für Tests ohne Menü)
  stampWith(R, spot, kind) {
    if (R.save.prints[spot.id]) return false;
    if (this.ink() < 1) return false;
    this.S.ink = this.ink() - 1;
    if (!spot.allow[kind]) { this.fail(R, spot, kind); return false; }
    this.print(R, spot, kind, true);
    this.game.persist();
    return true;
  }

  async washMenu(R, spot) {
    const g = this.game, kind = R.save.prints[spot.id];
    if (spot.fixed) { g.toast(`Druckstelle ${spot.label}`, spot.fixedText || 'Dieser Abdruck ist fest geworden. Er bleibt.', 4); return; }
    this.busy = true;
    g.openPanel();
    const pick = await g.menus.choice(`Druckstelle ${spot.label}`, `Hier steht ${STAMP_KINDS[kind].art} aus Tinte.`, [{ label: 'Abdruck abwaschen (Tinte zurück)', w: true }, { label: 'Stehen lassen', w: false }]);
    g.closePanels();
    this.busy = false;
    if (!pick || !pick.w) return;
    this.wash(R, spot);
  }

  wash(R, spot) {
    const g = this.game;
    const made = spot.made;
    if (made) {
      for (const c of made.colliders) c.off = true;
      const t0 = g.time;
      R.updaters.push(function fade(dt) {
        const k = Math.min(1, (g.time - t0) / 0.8);
        made.group.scale.setScalar(Math.max(0.001, 1 - k));
        if (k >= 1) { made.group.parent?.remove(made.group); const i = R.updaters.indexOf(fade); if (i >= 0) R.updaters.splice(i, 1); }
      });
      if (made.light) made.light.intensity = () => 0;
    }
    spot.made = null;
    delete R.save.prints[spot.id];
    this.S.ink = Math.min(this.max(), this.ink() + 1);
    g.audio.play('erase');
    g.toast('Abgewaschen.', `Die Tinte fließt zurück in den Stempelsatz: ${this.dots()}`, 3);
    spot.onWash?.(g);
    g.persist();
  }

  fail(R, spot, kind) {
    const g = this.game;
    g.audio.play('stamp'); g.audio.play('rustle');
    this.confetti(R, V3(spot.x, spot.y + 0.4, spot.z));
    const txt = spot.fail?.[kind] || {
      bridge: 'Die Brücke findet drüben kein Ufer. Sie zerfällt zu Konfetti.',
      stairs: 'Die Treppe findet nichts, woran sie lehnen kann. Sie zerfällt zu Konfetti.',
      lantern: 'Hier will kein Licht stehen. Die Laterne zerfällt zu Konfetti.',
    }[kind];
    g.toast(`${STAMP_KINDS[kind].name}: Fehldruck`, `${txt} Tinte: ${this.dots()}`, 6);
    spot.onFail?.(kind, g);
    g.persist();
  }

  // Abdruck entstehen lassen (animate: beim Stempeln, sonst beim Laden aus dem Spielstand)
  print(R, spot, kind, animate) {
    const g = this.game;
    R.save.prints[spot.id] = kind;
    const made = this.build(R, spot, kind);
    spot.made = made;
    if (animate) {
      g.audio.play('print');
      for (const c of made.colliders) c.off = true;
      if (kind === 'lantern') made.group.scale.setScalar(0.001); else made.group.scale.z = 0.001;
      const t0 = g.time, dur = kind === 'lantern' ? 0.8 : 1.4;
      R.updaters.push(function grow() {
        const k = Math.min(1, (g.time - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        if (kind === 'lantern') made.group.scale.setScalar(Math.max(0.001, e));
        else made.group.scale.z = Math.max(0.001, e);
        if (k >= 1) { for (const c of made.colliders) c.off = false; const i = R.updaters.indexOf(grow); if (i >= 0) R.updaters.splice(i, 1); }
      });
      g.cameraRig.shake(0.12);
      g.toast(`${STAMP_KINDS[kind].name} gedruckt`, `Tinte: ${this.dots()}`, 3);
    }
    spot.onPrint?.(kind, g, animate);
  }

  build(R, spot, kind) {
    const M = inkMats(), A = spot.allow[kind];
    const grp = new THREE.Group(); grp.userData.dyn = true;
    const colliders = [];
    let light = null;
    if (kind === 'bridge' || kind === 'stairs') {
      const a = V3(spot.x, spot.y, spot.z), b = V3(...A.to);
      const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz), w = A.width ?? 2.2, rise = b.y - a.y;
      grp.position.copy(a); grp.rotation.y = yaw;
      const parts = [], edges = [];
      if (kind === 'bridge') {
        const n = Math.max(2, Math.round(len / 0.55));
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n, sag = Math.sin(t * Math.PI) * Math.min(0.5, len * 0.015);
          const gb = new THREE.BoxGeometry(w, 0.12, len / n * 0.86); gb.translate(0, rise * t - 0.06 - sag, len * t); parts.push(gb);
        }
        for (const s of [-1, 1]) {
          for (let k = 0; k <= 8; k++) { const t = k / 8, sag = Math.sin(t * Math.PI) * Math.min(0.5, len * 0.015); const p = new THREE.BoxGeometry(0.08, 1.0, 0.08); p.translate(s * (w / 2 - 0.05), rise * t + 0.45 - sag, len * t); parts.push(p); }
          const rl = new THREE.BoxGeometry(0.06, 0.06, Math.hypot(len, rise)); rl.rotateX(-Math.atan2(rise, len)); rl.translate(s * (w / 2 - 0.05), rise / 2 + 0.95 - Math.min(0.5, len * 0.015) * 0.6, len / 2); edges.push(rl);
        }
        const c = { type: 'ramp', x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, hx: w / 2, hz: len / 2, yA: a.y, yB: b.y, yaw, mat: 'wood' };
        colliders.push(c);
        // Geländer als dünne Wände, damit man nicht hinunterläuft, wenn man der Brücke folgt
        for (const s of [-1, 1]) colliders.push({ type: 'box', x: (a.x + b.x) / 2 + Math.cos(yaw) * s * (w / 2 + 0.05), z: (a.z + b.z) / 2 - Math.sin(yaw) * s * (w / 2 + 0.05), hx: 0.06, hz: len / 2 - 0.6, y0: Math.min(a.y, b.y) - 0.5, y1: Math.max(a.y, b.y) + 1.0, yaw, mat: 'wood' });
      } else {
        const n = Math.max(3, Math.ceil(Math.abs(rise) / 0.28));
        for (let k = 0; k < n; k++) {
          const t0 = k / n, t1 = (k + 1) / n, h = rise * t1;
          const sb = new THREE.BoxGeometry(w, Math.max(0.15, h - rise * t0 + 0.15), len / n); sb.translate(0, h - (h - rise * t0 + 0.15) / 2, len * (t0 + t1) / 2); parts.push(sb);
          const lip = new THREE.BoxGeometry(w + 0.04, 0.04, 0.06); lip.translate(0, h + 0.01, len * t0 + 0.03); edges.push(lip);
        }
        for (const s of [-1, 1]) { const st = new THREE.BoxGeometry(0.1, 0.5, Math.hypot(len, rise)); st.rotateX(-Math.atan2(rise, len)); st.translate(s * (w / 2 + 0.05), rise / 2 + 0.1, len / 2); parts.push(st); }
        colliders.push({ type: 'ramp', x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, hx: w / 2, hz: len / 2, yA: a.y, yB: b.y, yaw, mat: 'wood' });
        // Absatz oben: 1,2 m weiter in Laufrichtung, damit man sicher auf die Kante kommt
        const ux = dx / len, uz = dz / len;
        colliders.push({ type: 'box', x: b.x + ux * 0.6, z: b.z + uz * 0.6, hx: w / 2, hz: 0.65, y0: b.y - 0.3, y1: b.y, yaw, mat: 'wood' });
        const land = new THREE.BoxGeometry(w, 0.12, 1.2); land.translate(0, rise - 0.06, len + 0.6); parts.push(land);
      }
      const m = new THREE.Mesh(mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p)), M.ink); m.castShadow = m.receiveShadow = true; grp.add(m);
      if (edges.length) { const e = new THREE.Mesh(mergeGeometries(edges.map(p => p.index ? p.toNonIndexed() : p)), M.edge); grp.add(e); }
    } else {
      grp.position.set(spot.x, spot.y, spot.z);
      const parts = [];
      const post = new THREE.CylinderGeometry(0.09, 0.14, 3.2, 8); post.translate(0, 1.6, 0); parts.push(post);
      const foot = new THREE.CylinderGeometry(0.4, 0.5, 0.25, 10); foot.translate(0, 0.12, 0); parts.push(foot);
      const arm = new THREE.BoxGeometry(0.8, 0.07, 0.07); arm.translate(0.32, 3.1, 0); parts.push(arm);
      const cage = new THREE.CylinderGeometry(0.22, 0.16, 0.42, 6, 1, true); cage.translate(0.68, 2.82, 0); parts.push(cage);
      const capG = new THREE.ConeGeometry(0.3, 0.25, 6); capG.translate(0.68, 3.15, 0); parts.push(capG);
      const m = new THREE.Mesh(mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p)), M.ink); m.castShadow = true; grp.add(m);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), M.lamp); lamp.position.set(0.68, 2.82, 0); grp.add(lamp);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: R.glowTex, color: 0xffd890, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
      halo.position.copy(lamp.position); halo.scale.setScalar(3.2); grp.add(halo);
      light = R.light(V3(spot.x + 0.68, spot.y + 2.8, spot.z), 0xffd8a0, () => 9, A.radius ? A.radius + 6 : 16);
      colliders.push({ type: 'cyl', x: spot.x, z: spot.z, r: 0.35, y0: spot.y - 0.5, y1: spot.y + 3.2, mat: 'wood' });
    }
    R.add(grp);
    R.game.collision.add(colliders);
    return { group: grp, colliders, light, kind };
  }

  confetti(R, pos) {
    const g = this.game, r = rng(Math.floor(g.time * 100));
    const cols = [0xf2e6c8, 0xe0a0a0, 0xa0c0e0, 0xf0d070, 0x9ad0a0, 0x1a1838];
    const bits = [];
    const grp = new THREE.Group(); grp.position.copy(pos); R.add(grp);
    const geoB = new THREE.PlaneGeometry(0.12, 0.08);
    for (let k = 0; k < 70; k++) {
      const m = new THREE.Mesh(geoB, new THREE.MeshBasicMaterial({ color: cols[k % cols.length], side: THREE.DoubleSide }));
      m.position.set(r.range(-0.8, 0.8), r.range(0, 1.2), r.range(-0.8, 0.8));
      grp.add(m); bits.push({ m, v: V3(r.range(-2, 2), r.range(2, 5), r.range(-2, 2)), s: V3(r.range(-8, 8), r.range(-8, 8), 0) });
    }
    const t0 = g.time;
    R.updaters.push(function fall(dt) {
      for (const b of bits) { b.v.y -= 6 * dt; b.v.multiplyScalar(0.985); b.m.position.addScaledVector(b.v, dt); b.m.rotation.x += b.s.x * dt; b.m.rotation.y += b.s.y * dt; if (b.m.position.y < -pos.y + 0.05) b.m.position.y = -100; }
      if (g.time - t0 > 3) { R.group.remove(grp); grp.traverse(o => o.material?.dispose?.()); geoB.dispose(); const i = R.updaters.indexOf(fall); if (i >= 0) R.updaters.splice(i, 1); }
    });
  }

  // Liegt (x, z) im Licht einer gestempelten Laterne?
  litAt(R, x, z) {
    for (const s of R.printSpots || []) if (R.save.prints[s.id] === 'lantern' && Math.hypot(x - s.x, z - s.z) < (s.allow.lantern?.radius ?? 8)) return true;
    return false;
  }
}

// Druckstelle: Rahmen aus Tinte im Boden mit Planquadrat. allow: { bridge: { to, width }, stairs: { to, width }, lantern: { radius } }
export function buildPrintSpot(R, def) {
  const g = R.game;
  const y = def.y ?? R.ground(def.x, def.z);
  const spot = Object.assign({ radius: 3.4, label: '?' }, def, { y, made: null });
  (R.printSpots ||= []).push(spot);
  // Rahmen mit Planquadrat-Beschriftung als Bodenbild
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const c = cv.getContext('2d');
  c.strokeStyle = 'rgba(30,26,60,0.95)'; c.lineWidth = 14; c.strokeRect(14, 14, 228, 228);
  c.lineWidth = 3; c.strokeRect(34, 34, 188, 188);
  c.fillStyle = 'rgba(30,26,60,0.9)'; c.font = `bold ${Math.min(64, Math.round(300 / Math.max(1, String(spot.label).length)))}px Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(spot.label, 128, 118);
  c.font = 'italic 26px Georgia, serif'; c.fillText('Druckstelle', 128, 182);
  for (const [px, py] of [[34, 34], [222, 34], [34, 222], [222, 222]]) { c.beginPath(); c.arc(px, py, 9, 0, 6.28); c.fill(); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), mat);
  quad.rotation.x = -Math.PI / 2; quad.rotation.z = -(def.yaw ?? 0); quad.position.set(spot.x, y + 0.04, spot.z); quad.userData.dyn = true; quad.renderOrder = 3;
  R.add(quad);
  spot.quad = quad;
  R.interact({
    id: 'print_' + spot.id, pos: V3(spot.x, y + 0.8, spot.z), radius: spot.radius,
    label: () => R.save.prints[spot.id] ? `Druckstelle ${spot.label}: Abdruck (F)` : R.G.tools.stamp ? `Druckstelle ${spot.label}: stempeln (F)` : `Druckstelle ${spot.label}`,
    action: gm => {
      if (!gm.save.data.tools.stamp) { gm.toast(`Druckstelle ${spot.label}`, spot.hint || 'Ein Rahmen aus Tinte, wie auf einer Karte. Hier ließe sich etwas drucken. (Später mit: Stempelsatz)', 6); R.save.secretsSeen['print_' + spot.id] = true; return; }
      if (R.save.prints[spot.id]) return gm.stamps.washMenu(R, spot);
      gm.toast(`Druckstelle ${spot.label}`, (spot.hint ? spot.hint + ' ' : '') + 'Stempelsatz wählen (Tab) und F drücken.', 5);
    },
  });
  R.updaters.push((dt, t) => {
    const done = !!R.save.prints[spot.id];
    mat.opacity = done ? 0.35 : R.G.tools.stamp ? 0.7 + 0.3 * Math.sin(t * 2.4 + spot.x) : 0.8;
  });
  return spot;
}

// Gespeicherte Abdrücke einer Region wieder aufbauen (nach populate)
export function restorePrints(R) {
  const st = R.game.stamps;
  for (const s of R.printSpots || []) { const k = R.save.prints[s.id]; if (k && s.allow[k]) st.print(R, s, k, false); }
}
