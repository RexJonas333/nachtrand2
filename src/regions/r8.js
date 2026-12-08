// Region 8 – Die Unterseite der Karte. Alles ist Bleistiftskizze auf grauem Papier. Berge aus Radiergummikrümeln,
// ausradierte Inseln als blasse Abdrücke, ein Schulranzen als Haus der Radiererin, am Rand die Papierkante.
// Traumregel: Hier gilt nur, was gezeichnet ist. Mit dem Stempelsatz zeichnet man Wege, der Radiergummi nimmt graue Hindernisse weg.
// Skizzen-Echos früherer Regionen verlangen mehrere Werkzeuge zugleich. Farbig bleiben nur die Erinnerungen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Region, V3 } from './region.js';
import { R8 } from './layouts.js';
import { buildPier, buildBeacon, buildSurvey, buildLadder, buildItem, buildSand, buildAnchor } from './kit.js';
import { buildPrintSpot } from '../systems/stamp.js';
import { NPC, humanoid, girlModel } from '../actors/npc.js';
import { R8_FINDS, DECISIONS, MEMORIES } from '../data/texts.js';
import { inkWritingMaterial } from '../world/lantern.js';
import { rng, clamp, damp, lerp } from '../core/math.js';

const TAU = Math.PI * 2;
const FOG_FILL = 1.8;
const MOD = { zen: [1.25, 1.22, 1.15], hor: [1.3, 1.28, 1.2], sun: [1, 1, 1], sunI: 0.95, hemiI: 1.05, fog: [0.86, 0.85, 0.82], fogK: 0.9, fogD: 1.6, cloud: 0, exposure: -0.12 };
const ECHO_COL = [0xff7a20, 0x30c0ff, 0xff3a8a];      // kräftig, damit sie in der Skizze farbig bleiben
const ECHO_NAME = ['Echo der Wüste und der Sturmnacht', 'Echo des Deichs und des Wartezimmers', 'Echo der Weiden und des Wartezimmers'];
const IMPRINTS = [['r1', 'Wäscheleinen-Weiden'], ['r2', 'Hafenstadt'], ['r3', 'Tanzwald'], ['r4', 'Papierwüste'], ['r5', 'Haus am Deich'], ['r6', 'Sturmnacht'], ['r7', 'Wartezimmer']];
const IMPRINT_COL = { r2: 0xff5040, r5: 0xffc020, r6: 0x40a0ff, r7: 0xc050ff };

export class Unterseite extends Region {
  constructor(game) {
    super(game, R8);
    this.music = 'r8';
    this.alwaysStars = true;
    this.noSea = true;
    this.boatY = 3.7;
    this.hourBefore = game.hour;
    this.live = false;
    this.fogZones = [];
    this.flights = [];
  }

  // ================================================================ Aufbau
  populate() {
    const M = (color, rough = 0.95, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
    this.M = {
      paper: M(0xd8d4cc), crumb: M(0xc8b8b0), crumbDark: M(0x9a9088), graphite: M(0x2a2a2c, 0.5, { metalness: 0.3 }),
      pencil: M(0x3a3a3a), sketch: new THREE.MeshBasicMaterial({ color: 0x2a2a2a }),
      leather: M(0x7a5a3a, 0.8), leatherDark: M(0x5a4028, 0.8), buckle: this.mats.brass,
      grey: new THREE.MeshStandardMaterial({ color: 0x8a8a8e, roughness: 1, transparent: true, opacity: 1 }),
      card: new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.7, emissive: 0x806a40, emissiveIntensity: 0.4 }),
      sheet: new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.9, side: THREE.DoubleSide }),
      shadow: new THREE.MeshBasicMaterial({ color: 0x0c0c10, transparent: true, opacity: 0.82, depthWrite: false, side: THREE.DoubleSide }),
    };
    this.gy = R8.paperY;
    buildPier(this, R8.pier);
    this.buildMountains();
    this.buildStairs();
    this.buildRanzen();
    this.buildCrack();
    this.buildShadow();
    this.buildTowerAndIslet();
    this.buildGlass();
    this.buildShore();
    this.buildEdge();
    this.buildResidents();
    this.buildCollectibles();
    this.buildFog();
    for (const b of [{ id: 'steg', name: 'Stegfeuer', x: 8, z: 78 }, { id: 'riss', name: 'Rissfeuer', x: 30, z: -28 }, { id: 'ufer', name: 'Uferfeuer', x: -84, z: 20 }, { id: 'kante', name: 'Kantenfeuer', x: 100, z: 40 }]) buildBeacon(this, b);
    this.buildSurveys();
    this.updaters.push((dt, t, cam, pl) => this.tick(dt, t, cam, pl));
  }
  bx(x, z, w, d, y0, y1, mat, { yaw = 0, coll = 'wood', solid = true, shadow = true, glass = false } = {}) {
    const m = this.mesh(new THREE.BoxGeometry(w, y1 - y0, d), mat, { shadow });
    m.position.set(x, (y0 + y1) / 2, z); m.rotation.y = yaw;
    let c = null;
    if (solid) { c = this.box(x, z, w / 2, d / 2, y0, y1, yaw, coll); if (glass) c.glass = true; }
    return m;
  }
  // Krümelhaufen (nur Bild): viele kleine Brocken um eine Form
  crumbs(x, z, r, h, n, seed) {
    const g = [], rr = rng(seed);
    for (let i = 0; i < n; i++) {
      const a = rr() * TAU, d = Math.sqrt(rr()) * r, hh = h * (1 - d / r) * rr.range(0.6, 1);
      const s = rr.range(0.5, 1.6) * (0.5 + h * 0.06);
      const c = new THREE.DodecahedronGeometry(s, 0); c.scale(1, rr.range(0.6, 1), rr.range(0.7, 1.2)); c.rotateY(rr() * 6);
      c.translate(x + Math.cos(a) * d, this.gy + Math.max(0, hh) * rr(), z + Math.sin(a) * d); g.push(c);
    }
    return g;
  }

  // ================================================================ Graphitgebirge mit Hochebene
  buildMountains() {
    const P = R8.plateau, g = this.gy, M = this.M;
    const pl = this.mesh(new THREE.CylinderGeometry(P.r * 0.92, P.r * 1.25, P.top - g, 28, 4), M.crumb); pl.position.set(P.x, (P.top + g) / 2, P.z);
    this.cyl(P.x, P.z, P.r, g - 1, P.top, 'stone', true);
    const top = this.mesh(new THREE.CircleGeometry(P.r * 0.92, 32), M.paper, { shadow: false }); top.rotation.x = -Math.PI / 2; top.position.set(P.x, P.top + 0.02, P.z);
    const parts = [...this.crumbs(P.x, P.z, P.r * 1.6, P.top - g, 160, 81)];
    // Weitere Krümelgipfel (Kulisse) im Norden
    for (const [x, z, r, h, n] of [[-30, -68, 12, 16, 70], [32, -70, 13, 20, 80], [-60, -75, 10, 12, 50], [62, -62, 9, 11, 40], [14, -84, 10, 14, 50], [-14, -86, 9, 12, 40]]) {
      const c = new THREE.ConeGeometry(r, h, 14, 3); c.translate(x, g + h / 2, z); parts.push(c);
      parts.push(...this.crumbs(x, z, r * 1.2, h, n, x * 7 + z));
      this.cyl(x, z, r * 0.7, g - 1, g + h * 0.5, 'stone');
    }
    // Krümelvorsprung (Echo C) östlich der Treppe
    const L = R8.ledge;
    const ld = new THREE.CylinderGeometry(3.4, 5.5, L.top - g, 14, 2); ld.translate(L.x, (L.top + g) / 2, L.z); parts.push(ld);
    this.cyl(L.x, L.z, 3.6, g - 1, L.top, 'stone', true);
    parts.push(...this.crumbs(L.x, L.z, 7, L.top - g, 40, 83));
    this.mesh(mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p)), M.crumb);
  }

  // ================================================================ Die gezeichnete Treppe (ein Flug je Echo)
  buildStairs() {
    const g = this.gy, ys = [g, g + 4.67, g + 9.33, R8.plateau.top];
    R8.stairs.forEach(([A, B], k) => {
      const ya = ys[k], yb = ys[k + 1], dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz);
      const cols = [{ type: 'ramp', x: (A[0] + B[0]) / 2, z: (A[1] + B[1]) / 2, hx: 1.4, hz: L / 2, yA: ya, yB: yb, yaw, mat: 'wood' }];
      const ux = dx / L, uz = dz / L;
      cols.push({ type: 'box', x: B[0] + ux * 1.4, z: B[1] + uz * 1.4, hx: 1.8, hz: 1.8, y0: yb - 0.4, y1: yb, yaw, mat: 'wood' });
      for (const c of cols) { c.off = true; this.colliders.push(c); }
      // Bleistiftstriche: Stufen als Linien, Wangen, Absatz
      const grp = this.dyn(new THREE.Group()); grp.position.set(A[0], ya, A[1]); grp.rotation.y = yaw; this.add(grp);
      const parts = [], n = Math.ceil(Math.abs(yb - ya) / 0.3);
      for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; const s = new THREE.BoxGeometry(2.8, 0.05, L / n * 0.9); s.translate(0, (yb - ya) * t, L * t); parts.push(s); const e = new THREE.BoxGeometry(2.8, 0.3, 0.04); e.translate(0, (yb - ya) * t - 0.15, L * (i / n)); parts.push(e); }
      for (const s of [-1, 1]) { const w = new THREE.BoxGeometry(0.06, 0.06, Math.hypot(L, yb - ya)); w.rotateX(-Math.atan2(yb - ya, L)); w.translate(s * 1.4, (yb - ya) / 2 + 0.9, L / 2); parts.push(w); for (let i = 0; i <= 6; i++) { const p = new THREE.BoxGeometry(0.05, 0.9, 0.05); p.translate(s * 1.4, (yb - ya) * i / 6 + 0.45, L * i / 6); parts.push(p); } }
      const land = new THREE.BoxGeometry(3.6, 0.08, 3.6); land.translate(0, yb - ya, L + 1.4); parts.push(land);
      const m = new THREE.Mesh(mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p)), this.M.sketch); grp.add(m);
      grp.scale.set(1, 1, 0.001);
      this.flights.push({ cols, grp, k, grow: this.save.echoes[k] ? 1 : 0 });
    });
  }

  // ================================================================ Der Schulranzen der Radiererin
  buildRanzen() {
    const P = R8.plateau, y = P.top, M = this.M, x = P.x, z = P.z - 4, w = 10, d = 7, h = 8;
    this.ranzen = { x, z, y, w, d };
    // Wände (vorne eine breite Öffnung), Klappe als Dach
    this.bx(x, z - d / 2, w, 0.4, y, y + h, M.leather, { coll: 'wood' });
    this.bx(x - w / 2, z, 0.4, d, y, y + h, M.leather, { coll: 'wood' });
    this.bx(x + w / 2, z, 0.4, d, y, y + h, M.leather, { coll: 'wood' });
    this.bx(x - 3.4, z + d / 2, 3.2, 0.4, y, y + h, M.leather, { coll: 'wood' });
    this.bx(x + 3.4, z + d / 2, 3.2, 0.4, y, y + h, M.leather, { coll: 'wood' });
    this.bx(x, z + d / 2, 3.6, 0.4, y + 3.2, y + h, M.leather, { coll: 'wood', solid: false });
    const flap = this.mesh(new THREE.CylinderGeometry(d / 2 + 0.4, d / 2 + 0.4, w + 0.6, 20, 1, false, 0, Math.PI), M.leatherDark); flap.rotation.z = Math.PI / 2; flap.position.set(x, y + h, z);
    this.box(x, z, w / 2 + 0.3, d / 2 + 0.3, y + h, y + h + 0.3, 0, 'wood');
    for (const s of [-1, 1]) { const st = this.mesh(new THREE.BoxGeometry(0.6, h * 0.8, 0.1), M.leatherDark); st.position.set(x + s * 2.5, y + h * 0.5, z + d / 2 + 0.26); const bk = this.mesh(new THREE.BoxGeometry(0.8, 0.6, 0.12), M.buckle); bk.position.set(x + s * 2.5, y + h * 0.42, z + d / 2 + 0.33); }
    // Innen: Pult mit grauem Siegel, Zeichnungen an den Wänden, eine Lampe
    this.bx(x + 2.5, z - 1.8, 2.6, 1.2, y, y + 0.9, this.mats.woodDark, { coll: 'wood' });
    this.desk = { x: x + 2.5, z: z - 1.8, y: y + 0.9 };
    const dr = [];
    for (let i = 0; i < 7; i++) { const p = new THREE.PlaneGeometry(1.0, 0.7); p.translate(x - 4 + i * 1.3, y + 3 + (i % 2) * 0.9, z - d / 2 + 0.22); dr.push(p); }
    this.mesh(mergeGeometries(dr), this.mats.paper, { shadow: false });
    this.light(V3(x, y + 4, z), 0xfff0d0, () => 2.2, 12);
    // Zettel an der Öffnung, solange die Radiererin am Ufer ist
    const note = this.dyn(this.mesh(new THREE.PlaneGeometry(0.6, 0.8), new THREE.MeshStandardMaterial({ color: 0xfff8e0, emissive: 0x806030, emissiveIntensity: 0.3, side: THREE.DoubleSide }), { shadow: false }));
    note.position.set(x - 1.8 - 0.1, y + 1.8, z + d / 2 + 0.22);
    this.updaters.push(() => { note.visible = this.game.quests.at('r8_main', 'ufer'); });
    this.interact({ id: 'note', pos: V3(x - 1.9, y + 1.2, z + d / 2 + 0.6), radius: 1.8, enabled: () => this.game.quests.at('r8_main', 'ufer'), label: () => 'Zettel lesen', action: g => g.toast('Ein Zettel, in Kinderschrift.', '„Bin am Ufer. Bei den Abdrücken. Komm nach!“', 5) });
    // Grauer Fleck auf dem Pult: erste Übung mit dem Radiergummi
    this.greyBlock('siegel', { x: this.desk.x, z: this.desk.z, w: 0.9, d: 0.6, y0: this.desk.y, h: 0.35, label: 'Grauer Fleck auf dem Pult', onErase: g => this.sealErased() });
    // Fernrohr für die Sterne (Skizzenhimmel)
    const tel = this.mesh(new THREE.CylinderGeometry(0.12, 0.2, 1.6, 10), this.mats.brass); tel.rotation.z = 0.9; tel.position.set(P.x - 9, y + 1.6, P.z + 6);
    const tri = this.mesh(new THREE.ConeGeometry(0.5, 1.2, 3, 1, true), this.mats.woodDark); tri.position.set(P.x - 9, y + 0.6, P.z + 6);
    this.interact({ id: 'fernrohr', pos: V3(P.x - 9, y + 1, P.z + 6), radius: 2, label: () => 'Durch das Fernrohr in den Skizzenhimmel', action: g => g.starStone(this) });
    this.marker({ id: 'ranzen', x, z, color: '#c8a070', name: 'Ranzen' });
  }
  sealErased() {
    const g = this.game, q = g.quests;
    g.audio.play('memory');
    g.toast('Unter dem Fleck', 'Ein Brief und ein Bild, das farbig ist.', 4);
    if (q.at('r8_main', 'talk')) {
      g.takeLetter('r8l2');
      g.takeMemory('r8'); g.takeShard('r8');
    }
  }

  // ================================================================ Graue Hindernisse (Radiergummi)
  greyBlock(id, { x, z, w, d, h, y0, label = 'Grauer Fleck', onErase }) {
    const S = this.save, y = y0 ?? this.gy;
    const mat = this.M.grey.clone();
    const m = this.dyn(this.mesh(new THREE.BoxGeometry(w, h, d), mat));
    m.position.set(x, y + h / 2, z);
    const c = this.box(x, z, w / 2, d / 2, y, y + h, 0, 'stone');
    const gone = () => !!S.erased[id];
    let fade = gone() ? 0 : 1;
    this.updaters.push((dt) => { const want = gone() ? 0 : 1; fade = damp(fade, want, 3, dt); mat.opacity = fade; m.visible = fade > 0.02; c.off = gone(); });
    this.interact({ id: 'grey_' + id, pos: V3(x, y + Math.min(h, 1.2), z), radius: Math.max(w, d) / 2 + 1.8, enabled: () => !gone(),
      label: () => this.G.tools.eraser ? `${label}: ausradieren` : `${label} (Radiergummi nötig)`,
      action: g => this.erase(id, onErase) });
  }
  erase(id, onErase) {
    const g = this.game;
    if (!g.save.data.tools.eraser) { g.toast('Ein grauer Fleck.', 'Grau wie ein halb ausradierter Strich. Mit einem Radiergummi ginge er weg.', 5); return; }
    if (g.player.ghost) { g.toast('Durchsichtig.', 'Den Radiergummi kann man nur festhalten, wenn man fest ist.', 4); return; }
    this.save.erased[id] = true;
    g.audio.play('erase');
    onErase?.(g);
    g.persist();
  }

  // ================================================================ Echo A: Riss (Stempel) und Graphitschatten (Laterne)
  buildCrack() {
    const P = R8.print, g = this.gy;
    buildPrintSpot(this, { id: 'riss', label: 'R1', x: P.x, z: P.z, y: g, yaw: Math.PI / 2, hint: 'Hier hört das Papier auf. Erst eine gezeichnete Brücke trägt hinüber.',
      allow: { bridge: { to: [P.to[0], g, P.to[1]], width: 2.4 } }, fail: { stairs: 'Eine Treppe ins Nichts. Sie zerfällt zu Konfetti.', lantern: 'Die Laterne leuchtet in den Riss hinein. Da ist nichts. Sie zerfällt zu Konfetti.' } });
    // Bleistiftrand am Riss (nur Bild)
    const pts = [[44, -100], [40, -50], [46, -10], [42, 30], [48, 100]];
    const lines = [];
    for (const s of [-1, 1]) { const c = pts.map(([x, z]) => V3(x + s * 4.4, g + 0.03, z)); lines.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 80, 0.06, 3, false)); }
    this.mesh(mergeGeometries(lines), this.M.sketch, { shadow: false });
  }
  buildShadow() {
    const Sh = R8.shadow, g = this.gy, M = this.M;
    const disc = this.mesh(new THREE.CircleGeometry(Sh.r, 40), M.shadow, { shadow: false }); disc.rotation.x = -Math.PI / 2; disc.position.set(Sh.x, g + 0.03, Sh.z); disc.renderOrder = 2;
    const dome = this.dyn(this.mesh(new THREE.SphereGeometry(Sh.r * 1.05, 32, 16, 0, TAU, 0, Math.PI / 2), M.shadow, { shadow: false })); dome.position.set(Sh.x, g, Sh.z); dome.scale.y = 0.55; dome.renderOrder = 3;
    // Tintenschrift und Farbtupfer: nur im Laternenlicht
    const ink = inkWritingMaterial('Hier war Wüste. Hier war Sturm.', { w: 1024, h: 160, font: 'italic 64px Georgia' });
    const t = this.dyn(this.mesh(new THREE.PlaneGeometry(5.4, 0.85), ink, { shadow: false })); t.rotation.x = -Math.PI / 2; t.position.set(Sh.x, g + 0.06, Sh.z + 2.2); t.renderOrder = 5;
    this.dab(0, Sh.x, Sh.z, g, () => this.game.lanternLit());
  }
  darkAt(p) { const Sh = R8.shadow; return Math.hypot(p.x - Sh.x, p.z - Sh.z) < Sh.r; }

  // Farbtupfer: ein Echo ist gelöst, wenn man ihn berührt
  dab(k, x, z, y, enabled = () => true) {
    const S = this.save, col = ECHO_COL[k];
    const m = this.dyn(this.mesh(new THREE.IcosahedronGeometry(0.45, 1), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 2.2, roughness: 0.4 }), { shadow: false }));
    m.position.set(x, y + 1.2, z);
    const gl = this.sprite(V3(x, y + 1.2, z), 2.4, col, 0.8);
    this.updaters.push((dt, t) => { const on = enabled() && !S.echoes[k]; m.visible = on; if (gl) gl.visible = on; m.rotation.y = t; m.position.y = y + 1.2 + Math.sin(t * 2 + k) * 0.12; });
    this.interact({ id: 'echo_' + k, pos: V3(x, y + 1, z), radius: 2.2, enabled: () => enabled() && !S.echoes[k], label: () => 'Farbtupfer berühren', action: g => this.echo(k) });
  }
  echo(k) {
    const g = this.game, S = this.save, q = g.quests;
    S.echoes[k] = true;
    g.audio.play('shard');
    const n = Object.keys(S.echoes).length;
    g.toast(ECHO_NAME[k], n < 3 ? `Ein Abschnitt der Treppe zum Ranzen zeichnet sich selbst. ${n} von 3.` : 'Die Treppe zum Schulranzen ist fertig gezeichnet.', 6);
    if (n >= 3 && q.at('r8_main', 'echoes')) q.set('r8_main', 'ufer', true);
    g.persist();
  }

  // ================================================================ Echo B: Krümelturm, Papierinsel (Segel und Faden)
  buildTowerAndIslet() {
    const T = R8.tower, I = R8.islet, g = this.gy, M = this.M;
    const tw = this.mesh(new THREE.CylinderGeometry(2.4, 3.6, T.top - g, 14, 3), M.crumb); tw.position.set(T.x, (T.top + g) / 2, T.z);
    this.cyl(T.x, T.z, 2.9, g - 1, T.top, 'stone', true);
    this.mesh(mergeGeometries(this.crumbs(T.x, T.z, 5, 6, 30, 85).map(p => p.toNonIndexed())), M.crumb);
    buildLadder(this, { x: T.x, z: T.z + 3.2, y0: g, y1: T.top, yaw: 0, name: 'Krümelleiter', top: V3(T.x, T.top, T.z + 1.2) });
    this.towerTop = T.top;
    // Schwebende Papierinsel über dem Graben
    this.bx(I.x, I.z, 8, 8, I.y - 0.4, I.y, M.paper, { coll: 'wood' });
    const fr = []; for (const [a, b] of [[[-4, -4], [4, -4]], [[4, -4], [4, 4]], [[4, 4], [-4, 4]], [[-4, 4], [-4, -4]]]) fr.push(new THREE.TubeGeometry(new THREE.LineCurve3(V3(I.x + a[0], I.y + 0.02, I.z + a[1]), V3(I.x + b[0], I.y + 0.02, I.z + b[1])), 1, 0.05, 3));
    this.mesh(mergeGeometries(fr), M.sketch, { shadow: false });
    this.dab(1, I.x + 1.5, I.z - 1.5, I.y);
    const A = R8.anchorGround;
    buildAnchor(this, { id: 'insel', a: { x: I.x + 2.6, z: I.z + 2.6, y: I.y }, b: { x: A.x, z: A.z }, name: 'Ring auf der Papierinsel' });
  }

  // ================================================================ Echo C: Glaswand im Nebel, Laken nach oben (Nebel und Laken)
  buildGlass() {
    const Gl = R8.glass, g = this.gy, M = this.M, N = 18;
    for (let k = 0; k < N; k++) {
      const am = (k + 0.5) / N * TAU, x = Gl.x + Math.cos(am) * Gl.r, z = Gl.z + Math.sin(am) * Gl.r, len = 2 * Gl.r * Math.sin(Math.PI / N) + 0.05;
      this.bx(x, z, len, 0.12, g - 0.2, g + 2.8, this.mats.glass, { yaw: -am + Math.PI / 2, glass: true, coll: 'glass', shadow: false });
    }
    const ring = new THREE.TorusGeometry(Gl.r, 0.05, 4, 48); ring.rotateX(Math.PI / 2); ring.translate(Gl.x, g + 2.8, Gl.z); this.mesh(ring, M.sketch, { shadow: false });
    const F = R8.fog; this.fogZones.push({ x: F.x, z: F.z, r: F.r, h: 3 });
    this.cardStand('glas', Gl.x - 2.4, Gl.z - 1.0);
    // Laken zwischen zwei Pfählen
    const sx = Gl.x + 2.2, sz = Gl.z - 1.5;
    for (const s of [-1, 1]) { const p = this.mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.6, 6), this.mats.woodDark); p.position.set(sx + s * 0.9, g + 1.3, sz); }
    const sheet = this.dyn(this.mesh(new THREE.PlaneGeometry(1.7, 1.8, 6, 4), M.sheet)); sheet.position.set(sx, g + 1.5, sz);
    this.portal = { x: sx, z: sz, sheet };
    const L = R8.ledge;
    const sheet2 = this.dyn(this.mesh(new THREE.PlaneGeometry(1.7, 1.8, 6, 4), M.sheet)); sheet2.position.set(L.x - 1.6, L.top + 1.5, L.z); sheet2.rotation.y = Math.PI / 2;
    this.portal2 = sheet2;
    this.dab(2, L.x + 1.0, L.z - 0.8, L.top);
    this.marker({ id: 'glas', x: Gl.x, z: Gl.z, color: '#d0d8e0', name: 'Glaswand' });
  }
  cardStand(id, x, z) {
    const gy = this.ground(x, z);
    const post = this.mesh(new THREE.BoxGeometry(0.5, 1.2, 0.35), this.mats.woodDark); post.position.set(x, gy + 0.6, z);
    this.box(x, z, 0.25, 0.18, gy, gy + 1.2, 0, 'wood');
    const c = this.mesh(new THREE.BoxGeometry(0.34, 0.04, 0.22), this.M.card, { shadow: false }); c.position.set(x, gy + 1.22, z);
    this.interact({ id: 'card_' + id, ghostOk: true, pos: V3(x, gy + 1, z), radius: 1.8, label: () => 'Namenskarte nehmen', action: g => { if (g.player.ghost || g.player.fade > 0.05) g.setGhost(false); else g.toast('Namenskarten.', 'Du bist gerade ganz da.', 3); } });
  }

  // ================================================================ Ufer der Abdrücke
  buildShore() {
    const Sh = R8.shore, g = this.gy, S = this.G;
    const ring = [], fill = [];
    IMPRINTS.forEach(([rid, name], i) => {
      const z = lerp(Sh.z0, Sh.z1, i / (IMPRINTS.length - 1)), x = Sh.x + (i % 2 ? 4 : -2), r = 6 + (i % 3);
      const pts = []; for (let k = 0; k <= 40; k++) { const a = k / 40 * TAU; const rr = r * (1 + 0.18 * Math.sin(a * 3 + i) + 0.08 * Math.sin(a * 7)); pts.push(V3(x + Math.cos(a) * rr, g + 0.03, z + Math.sin(a) * rr * 0.75)); }
      ring.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 60, 0.06, 3, true));
      const f = new THREE.CircleGeometry(r * 0.95, 30); f.rotateX(-Math.PI / 2); f.scale(1, 1, 0.75); f.translate(x, g + 0.015, z); fill.push(f);
      const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex(name), transparent: true, depthWrite: false })); sign.position.set(x, g + 2.6, z); sign.scale.set(4, 1, 1); this.add(sign);
      const dec = DECISIONS[rid];
      if (dec) {
        const col = IMPRINT_COL[rid];
        const orb = this.dyn(this.mesh(new THREE.IcosahedronGeometry(0.7, 2), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.8, roughness: 0.3 }), { shadow: false }));
        orb.position.set(x, g + 1.4, z);
        const gl = this.sprite(V3(x, g + 1.4, z), 3, col, 0.7);
        this.updaters.push((dt, t) => { const rel = S.decisions[rid] === 'release'; orb.visible = rel; if (gl) gl.visible = rel; orb.position.y = g + 1.4 + Math.sin(t + i) * 0.2; orb.rotation.y = t * 0.5; });
        this.interact({ id: 'imprint_' + rid, pos: V3(x, g + 1, z), radius: 3.2, label: () => S.decisions[rid] === 'release' ? `${dec.title} (losgelassen)` : S.decisions[rid] ? `Abdruck: ${name}` : `Abdruck: ${name}`,
          action: gm => {
            const st = S.decisions[rid];
            if (st === 'release') gm.toast(dec.title, `${dec.scene} Sie leuchtet hier unten weiter. Nicht verloren, nur woanders.`, 9);
            else if (st === 'keep') gm.toast(`Abdruck: ${name}`, `Hier ist nichts. „${dec.title}“ hast du behalten, sie ist oben auf der Karte.`, 6);
            else gm.toast(`Abdruck: ${name}`, 'Ein blasser Umriss. Über diese Erinnerung hast du noch nicht entschieden.', 5);
          } });
      }
    });
    this.mesh(mergeGeometries(ring), this.M.sketch, { shadow: false });
    this.mesh(mergeGeometries(fill), new THREE.MeshStandardMaterial({ color: 0xe8e6e0, roughness: 1, transparent: true, opacity: 0.6, depthWrite: false }), { shadow: false });
    this.marker({ id: 'ufer', x: Sh.x, z: 0, color: '#e0e0e0', name: 'Ufer der Abdrücke' });
  }

  // ================================================================ Papierkante
  buildEdge() {
    const g = this.gy, X = R8.edgeX, r = rng(88);
    const strips = [];
    for (let z = -88; z < 90; z += 1.6) { const w = r.range(0.8, 2.4); const s = new THREE.BoxGeometry(w, 0.06, 1.7); s.rotateY(r.range(-0.2, 0.2)); s.translate(X + 1.2 + w / 2 - r.range(0, 0.6), g - 0.03, z); strips.push(s); }
    this.mesh(mergeGeometries(strips), this.M.paper, { shadow: false });
    this.bx(X - 6, 30, 2.4, 0.6, g, g + 0.5, this.mats.woodDark, { coll: 'wood' });
  }

  // ================================================================ Bewohner
  buildResidents() {
    const g = this.game, q = g.quests, gy = this.gy;
    // Radiererin: am Ufer (Schritt ufer), sonst im Ranzen
    const gm = girlModel(); gm.hood.visible = false;
    this.girl = new NPC(this, { id: 'radiererin', name: 'der Radiererin', model: gm, x: 0, z: 0, yaw: 0, voice: 'high', radius: 2.6, talk: (gg, n) => gg.talk('radiererin_r8', n) });
    this.girl.extra = (dt, t) => { gm.eraser && (gm.eraser.rotation.z = 1.2 + Math.sin(t * 1.3) * 0.15); };
    this.placeGirl();
    // Bleistiftstummel
    const St = R8.stub;
    const pm = stubModel(this.M);
    this.stub = new NPC(this, { id: 'stummel', name: 'dem Bleistiftstummel', model: pm, x: St.x, z: St.z, yaw: Math.PI, voice: 'high', radius: 2.2, talk: (gg, n) => gg.talk('stummel', n) });
    this.stub.extra = (dt, t) => { pm.body.rotation.z = Math.sin(t * 2) * 0.08; };
    // Die alte Dame mit dem Stadtplan (als Skizze)
    const L = R8.lady;
    const lm = humanoid({ coat: 0xd0d0d0, dress: true, dressColor: 0xc0c0c0, head: 'round', hat: 'scarf', hunch: 0.3, scale: 0.94 });
    const map = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.26), new THREE.MeshStandardMaterial({ color: 0xffd040, emissive: 0xffb020, emissiveIntensity: 0.9, side: THREE.DoubleSide })); map.position.set(0, -0.6, 0.15); lm.arms[0].sh.add(map);
    this.lady = new NPC(this, { id: 'dame', name: 'der alten Dame', model: lm, x: L.x, z: L.z, yaw: 0, voice: 'high', talk: (gg, n) => gg.talk('dame_r8', n) });
    if (q.done('r8_lady')) { const ps = this.pier.start; this.lady.pos.set(ps.x - 2.5, gy, ps.z - 3); }
    // Henriks Fähre am Steg (nur eine Bleistiftlinie)
    void gy;
  }
  placeGirl() {
    const q = this.game.quests, n = this.girl;
    if (q.at('r8_main', 'echoes') || q.at('r8_main', 'ufer')) { n.pos.set(R8.shore.x + 9, this.gy, 2); n.hidden = q.at('r8_main', 'echoes'); }
    else { const Rz = this.ranzen; n.pos.set(Rz.x - 1.5, Rz.y, Rz.z - 1.2); n.hidden = false; }
    n.yaw = n.baseYaw = q.at('r8_main', 'ufer') ? -Math.PI / 2 : 0;
  }

  // ================================================================ Sammeln
  buildCollectibles() {
    const g = this.game, S = this.save, gy = this.gy, q = g.quests;
    const at = f => {
      switch (f.at) {
        case 'pier': return { x: this.pier.start.x + 3, z: this.pier.start.z - 6 };
        case 'crack': return { x: 58, z: -6 };
        case 'shadow': return { x: R8.shadow.x + 6, z: R8.shadow.z - 4 };
        case 'tower': return { x: R8.tower.x + 0.8, z: R8.tower.z - 0.6, y: this.towerTop };
        case 'islet': return { x: R8.islet.x - 2.4, z: R8.islet.z + 2, y: R8.islet.y };
        case 'glass': return { x: R8.glass.x - 1.2, z: R8.glass.z + 2.4 };
        case 'ledge': return { x: R8.ledge.x - 0.8, z: R8.ledge.z + 1.4, y: R8.ledge.top };
        case 'shore': return { x: R8.shore.x + 12, z: -24 };
        case 'plateau': return { x: R8.plateau.x + 8, z: R8.plateau.z + 6, y: R8.plateau.top };
        case 'edge': return { x: R8.edgeX - 4, z: -40 };
        case 'grey': return { x: 76, z: 60 };
        case 'beach': return { x: -30, z: 80 };
      }
      return { x: f.x, z: f.z };
    };
    for (const f of R8_FINDS) {
      const p = at(f);
      buildItem(this, { id: f.id, x: p.x, z: p.z, y: p.y, shape: f.shape, label: f.name + ' aufheben', taken: () => !!S.finds[f.id], hidden: f.at === 'grey' ? () => !S.erased.fund : undefined, onTake: gm => gm.takeFind(this, f) });
      this.finds.push({ id: f.id, x: p.x, z: p.z });
    }
    // grauer Block über einem Fundstück
    this.greyBlock('fund', { x: 76, z: 60, w: 2.4, d: 2.4, h: 2.2, label: 'Grauer Block' });
    // Anspitzer unter grauem Fleck (Nebenaufgabe)
    const Sp = R8.sharpener;
    this.greyBlock('anspitzer', { x: Sp.x, z: Sp.z, w: 2.6, d: 2.6, h: 2.6, label: 'Grauer Block' });
    buildItem(this, { id: 'anspitzer', x: Sp.x, z: Sp.z, shape: 'button', glow: 0xffe0a0, kind: 'quest', label: 'Anspitzer aufheben', taken: () => S.sharpener, hidden: () => !S.erased.anspitzer,
      onTake: gm => { S.sharpener = true; gm.audio.play('pickup'); gm.toast('Ein Anspitzer.', 'Blech, mit einer Klinge, die noch scharf ist. Zum Bleistiftstummel im Süden.', 5); gm.persist(); } });
    // Brief 1 am Ufer, Brief 2 unter dem Siegel (wird beim Ausradieren genommen)
    buildItem(this, { id: 'r8l1', x: R8.shore.x + 8, z: 40, shape: 'letter', glow: 0xffe0b0, kind: 'letter', label: 'Brief aufheben', taken: () => !!g.save.data.letters.r8l1, onTake: gm => gm.takeLetter('r8l1') });
    // Nachtrand-Spur an der Papierkante
    buildItem(this, { id: 'trace_r8', x: R8.edgeX - 3, z: 30, shape: 'tag', glow: 0xffd8a0, kind: 'trace', label: 'Papierglocke aufheben', taken: () => !!g.save.data.traces.r8, onTake: gm => gm.takeTrace('r8') });
    // Schlafsand
    [[-12, 70], [26, 60], [-60, 60], [-80, -50], [-40, -40], [20, 20], [60, 30], [90, -60], [100, 70], [-100, 80], [10, -24], [-20, 20], [70, -80], [-10, 34]].forEach(([x, z], i) => buildSand(this, { id: 's' + i, x, z, amount: 3 }));
    void q; void gy;
  }

  // ================================================================ Nebel (für die Glaswand)
  buildFog() {
    const per = 160, N = this.fogZones.length * per, pos = new Float32Array(N * 3), ph = new Float32Array(N), r = rng(811);
    this.fogZones.forEach((f, zi) => { for (let i = 0; i < per; i++) { const a = r() * TAU, d = Math.sqrt(r()) * f.r * 0.95; pos.set([f.x + Math.cos(a) * d, this.gy + r() * 2.6, f.z + Math.sin(a) * d], (zi * per + i) * 3); ph[zi * per + i] = r(); } });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uScale: { value: 600 } },
      vertexShader: `attribute float aPh; uniform float uT, uScale; varying float vA; void main(){ vec3 p = position; float t = fract(uT * 0.08 + aPh); p.y += t * 1.2;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = min(uScale * 1.1 / -mv.z, 220.0); gl_Position = projectionMatrix * mv; vA = sin(t * 3.14159) * smoothstep(0.5, 3.0, -mv.z); }`,
      fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(0.95, 0.95, 0.95, vA * 0.2 * smoothstep(0.5, 0.0, d)); }` });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; this.add(this.dyn(pts)); this.disposables.push(pts);
    this.fogU = mat.uniforms;
  }
  inFog(p) { return this.fogZones.some(f => Math.hypot(p.x - f.x, p.z - f.z) < f.r && p.y < this.gy + f.h + 1); }

  buildSurveys() {
    const P = R8.plateau, T = R8.tower;
    const lm = {
      ranzen: { name: 'Schulranzen', x: this.ranzen.x, z: this.ranzen.z, y: P.top + 9 },
      turm: { name: 'Krümelturm', x: T.x, z: T.z, y: T.top + 1 },
      insel: { name: 'Papierinsel', x: R8.islet.x, z: R8.islet.z, y: R8.islet.y + 1 },
      steg: { name: 'Steg', x: this.pier.end.x, z: this.pier.end.z, y: this.pier.deckY + 4 },
      schatten: { name: 'Graphitschatten', x: R8.shadow.x, z: R8.shadow.z, y: this.gy + 8 },
    };
    buildSurvey(this, { id: 'hochebene', name: 'Rand der Hochebene', x: P.x + 10, z: P.z + 10, y: P.top, radius: 150, pillar: false, landmarks: [lm.turm, lm.steg, lm.schatten] });
    buildSurvey(this, { id: 'turm', name: 'Krümelturm', x: T.x, z: T.z, y: T.top, radius: 140, pillar: false, landmarks: [lm.ranzen, lm.insel, lm.steg] });
    buildSurvey(this, { id: 'kante', name: 'Papierkante', x: R8.edgeX - 6, z: 34, radius: 160, landmarks: [lm.ranzen, lm.schatten, lm.steg] });
  }

  // ================================================================ fortlaufend
  tick(dt, t, cam, pl) {
    if (!this.live) return;
    const g = this.game, P = g.player, q = g.quests, S = this.save;
    this.fogU.uT.value = t; this.fogU.uScale.value = innerHeight * g.pipeline.pixelRatio;
    // Treppe wächst, wenn ein Echo gelöst ist
    for (const f of this.flights) {
      const want = S.echoes[f.k] ? 1 : 0;
      f.grow = want ? Math.min(1, f.grow + dt / 1.6) : 0;
      f.grp.scale.z = Math.max(0.001, f.grow); f.grp.visible = f.grow > 0.01;
      for (const c of f.cols) c.off = f.grow < 1;
    }
    // Nebel macht durchsichtig
    if (!P.ghost && g.state === 'play') {
      if (this.inFog(pl.position)) { P.fade = Math.min(1, P.fade + dt / FOG_FILL); if (P.fade >= 1) g.setGhost(true); }
      else P.fade = Math.max(0, P.fade - dt * 0.6);
      P.model.setGhost(P.fade * 0.6);
    }
    // Laken: durch das gefüllte Tuch auf den Krümelvorsprung
    this.portal.sheet.rotation.y = Math.sin(t * 0.9) * 0.15; this.portal2.rotation.z = Math.sin(t * 1.1) * 0.05;
    const po = this.portal;
    if (g.state === 'play' && !P.frozen && Math.abs(pl.position.x - po.x) < 0.8 && Math.abs(pl.position.z - po.z) < 0.35 && pl.position.y < this.gy + 1) {
      if (t > (this._sheetT || 0)) { this._sheetT = t + 1.5; const L = R8.ledge; g.sheetJump({ x: L.x - 0.4, z: L.z, y: L.top }, 0); }
    }
    // Ufer der Abdrücke erreicht
    if (q.at('r8_main', 'ufer') && pl.position.x < R8.shore.x + 22 && !this._uferSeen) {
      this._uferSeen = true;
      g.toast('Das Ufer der Abdrücke.', 'Blasse Umrisse von Inseln. Was losgelassen wurde, leuchtet hier. Es ist nicht verloren, nur woanders.', 7);
    }
    this.placeGirlIfChanged();
    // Alte Dame am Steg
    if (this.lady.follow && g.state === 'play') {
      const ps = this.pier.start;
      if (Math.hypot(this.lady.pos.x - ps.x, this.lady.pos.z - ps.z) < 7) {
        this.lady.follow = null; this.lady.trail = [];
        q.finish('r8_lady', true); g.save.data.sand += 10;
        g.toast(`Erledigt: ${q.def('r8_lady').title}`, 'Schlafsand +10', 5); g.persist();
      }
    }
  }
  placeGirlIfChanged() {
    const qs = this.game.quests.state('r8_main'), st = qs ? qs.step + ':' + !!qs.done : '-';
    if (st !== this._girlState) { this._girlState = st; this.placeGirl(); }
  }

  onEnter() {
    const g = this.game;
    this.live = true;
    g.hour = 14;
    g.atmos.mod = MOD; g.atmos.envHour = -99;
    g.ocean.mesh.visible = false;
    const F = g.pipeline.finish.uniforms;
    F.uSketch.value = 1; F.uSat.value = 1; F.uShadowTint.value.setRGB(1, 1, 1); F.uHighTint.value.setRGB(1, 1, 1);
  }
  dispose() {
    if (this.hourBefore != null) { this.game.hour = this.hourBefore; this.game.atmos.envHour = -99; }
    this.game.ocean.mesh.visible = true;
    this.game.pipeline.finish.uniforms.uSketch.value = 0;
    this.game.setGhost(false, true);
    super.dispose();
  }
}

function labelTex(text) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const x = c.getContext('2d'); x.fillStyle = '#2a2a2a'; x.font = 'italic 52px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function stubModel(M) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const wood = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.7, 6), new THREE.MeshStandardMaterial({ color: 0xe0b060, roughness: 0.8 })); wood.position.y = 0.45; body.add(wood);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 6), new THREE.MeshStandardMaterial({ color: 0xe8d0a0 })); tip.position.y = 0.95; body.add(tip);
  const lead = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 6), M.graphite); lead.position.y = 1.1; body.add(lead);
  const ferr = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 8), new THREE.MeshStandardMaterial({ color: 0xb0b0b0, metalness: 0.7, roughness: 0.4 })); ferr.position.y = 0.06; body.add(ferr);
  const head = new THREE.Group(); head.position.y = 0.7; body.add(head);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), M.graphite); e.position.set(s * 0.07, 0, 0.15); head.add(e); }
  return { root, body, head };
}
