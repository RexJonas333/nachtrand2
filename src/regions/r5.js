// Region 5 – Das Haus am Deich. Ein Backsteinhaus, dessen Zimmer auf eigenen kleinen Inseln stehen, verbunden durch Treppen über die Tinte.
// Traumregel: Jede Tür führt in eine andere Jahreszeit, und die ganze Region wechselt mit.
// Winter: die Tinte gefriert, man geht darüber. Frühling: Regen hebt das Wasser, Ranken wachsen zum Klettern.
// Sommer: Blütenbrücken, ausgetrocknete Bachbetten. Herbst: starker Westwind trägt das Kartensegel weit, Laubwirbel heben es an.
// Hauptweg: Wetterhahn gibt das Kartensegel. Anke wird sechs: Kirschen (Sommer), Schnee (Winter), Äpfel (Herbst), Blüten (Frühling).
// Die Radiererin radiert die Küchenlampe aus und flieht über die Dachtreppe auf den Dachboden. Auf dem First nimmt sie die Kapuze ab (Wendung 1).
// Entscheidung „Der Streit an Ankes 16. Geburtstag“, danach die Kernerinnerung „Sechs Kerzen“ und die Lichtscherbe.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Region, V3 } from './region.js';
import { R5 } from './layouts.js';
import { buildPier, buildBeacon, buildSurvey, buildLadder, buildItem, buildSand, buildSecret } from './kit.js';
import { NPC, humanoid, girlModel, ankeModel, puddleDogModel, weathercockModel, neighbourModel, sheepModel } from '../actors/npc.js';
import { R5_FINDS, DECISIONS } from '../data/texts.js';
import { Seasons, SEASON_COLOR } from '../world/season.js';
import { rng, clamp, damp, lerp, smoothstep } from '../core/math.js';

const TAU = Math.PI * 2;
const SEASON_NAME = { fruehling: 'Frühling', sommer: 'Sommer', herbst: 'Herbst', winter: 'Winter' };
const DOOR_LABEL = { fruehling: 'Frühlingstür', sommer: 'Sommertür', herbst: 'Herbsttür', winter: 'Wintertür' };
const SEASON_TEXT = {
  fruehling: 'Regen. Das Wasser steigt, am Bauklotzturm wachsen Ranken.',
  sommer: 'Hitze. Der Bach im Wohnzimmer ist trocken, zur Kirschinsel blüht eine Brücke.',
  herbst: 'Sturm aus Westen. Das Kartensegel trägt weit, über der Tinte steigen Laubwirbel auf.',
  winter: 'Die Tinte ist gefroren. Man kann über sie gehen.',
};
const ING = { kirschen: 'Kirschen', schnee: 'Schnee', aepfel: 'Äpfel', blueten: 'Blüten' };
export const HIDE = [
  { x: -105.5, z: 20.4, where: 'hinter dem Sofa' }, { x: 117.6, z: 2.8, where: 'neben dem großen Bett' },
  { x: 64, z: 124, where: 'zwischen den Schafen' }, { x: -5.5, z: -104.6, where: 'hinter der Truhe' }, { x: 6.7, z: 28.9, where: 'am Ende der Tafel, unter dem Tischtuch' },
];
// Weg der Radiererin: Tafel, Küchenrand, Dachtreppe, Dachboden, Dach hinauf, First
export const CHASE = [[5, 28], [2, 14], [0, 8], [0, -37], [0, -82], [0, -90], [3, -98.6], [7.5, -100]];

let M5 = null;
const canvasTex = (w, h, draw, rep = 1) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4; return t; };

export class HausAmDeich extends Region {
  constructor(game) {
    super(game, R5);
    this.music = 'r5';
    this.seasons = new Seasons(game);
    this.alwaysStars = true;
    this.sw = { fruehling: 0, sommer: 0, herbst: 0, winter: 0 };
    this.decision = DECISIONS.r5;
    this.toggles = [];        // Dinge, die je nach Jahreszeit erscheinen
    this.hourBefore = game.hour;   // Uhrzeit draußen: beim Verlassen wiederherstellen
  }
  is(id) { return this.seasons.id === id && !this.seasons.blending; }
  get autumn() { return this.sw.herbst; }

  // Die Apfelinsel hat Wände wie Kacheln: kein Halt
  noClimb(x, z) {
    if (Math.hypot(x - R5.apple.x, z - R5.apple.z) > 26) return false;
    if (!this._climbToast) { this._climbToast = true; this.game.toast('Glatt wie Kacheln.', 'An der Apfelinsel findet man keinen Halt. Von oben müsste man kommen.', 4); }
    return true;
  }
  // Im Sommer ist der Bach trocken
  waterAt(x, z) { if (this.is('sommer')) return null; return super.waterAt(x, z); }
  // Wind: im Herbst Westwind (nach Osten), sonst je nach Jahreszeit
  windAim() { return { fruehling: { x: -0.3, y: -1 }, sommer: { x: 0.6, y: 0.4 }, herbst: { x: 1, y: -0.06 }, winter: { x: 0.1, y: 1 } }[this.seasons.id]; }
  // Gleiten: Herbstwind schiebt, Laubwirbel heben
  glideEnv(p) {
    const a = this.autumn;
    let lift = 0;
    for (const u of R5.updrafts) { const d = Math.hypot(p.x - u.x, p.z - u.z); if (d < u.r) lift = Math.max(lift, u.lift * (1 - d / u.r * 0.6) * a); }
    const w = this.game.windDir;
    return { wx: w.x * 7 * a, wz: w.y * 7 * a, sink: 1 - 0.5 * a, lift };
  }

  mats5() {
    if (M5) return M5;
    const g = this.game;
    const tiles = canvasTex(256, 256, (c, w) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? '#e8dcc4' : '#a8503a'; c.fillRect(i * 32, j * 32, 32, 32); } c.strokeStyle = 'rgba(60,40,30,0.25)'; for (let k = 0; k <= 8; k++) { c.beginPath(); c.moveTo(k * 32, 0); c.lineTo(k * 32, w); c.stroke(); c.beginPath(); c.moveTo(0, k * 32); c.lineTo(w, k * 32); c.stroke(); } }, 5);
    const paper = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#d8e0c8'; c.fillRect(0, 0, w, h); for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? '#c8d4b4' : '#e0e6d2'; c.fillRect(k * 32, 0, 16, h); } c.fillStyle = '#e8b84a'; for (let k = 0; k < 14; k++) { const x = (k * 71) % w, y = (k * 113) % h; c.beginPath(); for (let a = 0; a < 10; a++) { const r = a % 2 ? 4 : 9; c.lineTo(x + Math.cos(a * Math.PI / 5) * r, y + Math.sin(a * Math.PI / 5) * r); } c.fill(); } }, 1);
    const rug = canvasTex(256, 256, (c, w, h) => { const cols = ['#7a2a2a', '#c8a050', '#2a4a6a', '#a8503a', '#e8dcc4', '#5a6a3a']; for (let k = 12; k > 0; k--) { c.fillStyle = cols[k % 6]; c.beginPath(); c.arc(w / 2, h / 2, k * 10.5, 0, TAU); c.fill(); } }, 1);
    const roofT = canvasTex(256, 256, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
        if (((i * 7 + j * 13) % 11) === 3 || ((i * 5 + j * 3) % 17) === 6) continue;     // fehlende Ziegel: hier regnet es rein
        c.fillStyle = ['#8a3a2a', '#9a4a30', '#7a3424'][(i + j * 2) % 3]; c.fillRect(i * 32 + (j % 2) * 16 - 16, j * 32, 31, 30);
        c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(i * 32 + (j % 2) * 16 - 16, j * 32 + 26, 31, 4);
      }
    }, 1);
    const ice = canvasTex(512, 512, (c, w, h) => {
      c.fillStyle = '#c8d8e8'; c.fillRect(0, 0, w, h);
      for (let k = 0; k < 40; k++) { c.fillStyle = `rgba(255,255,255,${0.15 + (k % 5) * 0.06})`; c.beginPath(); c.ellipse((k * 137) % w, (k * 251) % h, 30 + (k % 7) * 12, 10 + (k % 3) * 6, k, 0, TAU); c.fill(); }
      c.strokeStyle = 'rgba(70,100,140,0.45)'; c.lineWidth = 1.4;
      for (let k = 0; k < 26; k++) { let x = (k * 97) % w, y = (k * 173) % h; c.beginPath(); c.moveTo(x, y); for (let s = 0; s < 6; s++) { x += Math.cos(k * 1.7 + s) * 28; y += Math.sin(k * 2.3 + s * 1.3) * 28; c.lineTo(x, y); } c.stroke(); }
    }, 40);
    const board = canvasTex(256, 256, (c, w, h) => { for (let k = 0; k < 8; k++) { c.fillStyle = ['#8a6a48', '#7a5a3c', '#9a7854'][k % 3]; c.fillRect(0, k * 32, w, 31); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(((k * 97) % w), k * 32, 2, 32); } }, 4);
    const M = (color, rough = 0.85, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
    M5 = {
      tiles: new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.6 }),
      wallpaper: new THREE.MeshStandardMaterial({ map: paper, roughness: 0.9 }),
      rug: new THREE.MeshStandardMaterial({ map: rug, roughness: 1 }),
      roofTiles: new THREE.MeshStandardMaterial({ map: roofT, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 }),
      board: new THREE.MeshStandardMaterial({ map: board, roughness: 0.9 }),
      ice: new THREE.MeshStandardMaterial({ map: ice, roughness: 0.22, metalness: 0.05, transparent: true, opacity: 0, color: 0xeaf2ff }),
      cloth: M(0xf4f0e6, 0.95), plate: M(0xf8f4ec, 0.3), cake: M(0xf6ece0, 0.7), glaze: M(0xffffff, 0.35, { emissive: 0x404048, emissiveIntensity: 0.2 }),
      cherry: M(0x8a0e1a, 0.25, { emissive: 0x200004 }), apple: M(0xb8281e, 0.35), appleG: M(0x9ab830, 0.4),
      blossom: M(0xf4c8d8, 0.8, { emissive: 0x402028, emissiveIntensity: 0.3 }), blossomW: M(0xfaf2f4, 0.8, { emissive: 0x303030, emissiveIntensity: 0.25 }),
      leafC: M(0x4a7a2a, 0.9), leafA: M(0x5a8a30, 0.9), vine: M(0x3a6a22, 0.9), bark: M(0x4a3426, 0.95),
      snow: M(0xf4f8ff, 0.5, { emissive: 0x303844, emissiveIntensity: 0.2 }),
      enamel: M(0x2a5a4a, 0.35, { metalness: 0.2 }), bulb: M(0x302010, 0.4, { emissive: 0xffd890, emissiveIntensity: 3 }),
      flame: new THREE.MeshBasicMaterial({ color: 0xffd080 }),
      wax: M(0xf2e8d2, 0.6), sofa: M(0x5a6a8a, 0.95), chair: M(0x8a5a3a, 0.8), green: M(0x2f6a2a, 0.6), hose: M(0x2a7a2a, 0.5),
      toy: [M(0xc8402e, 0.6), M(0x2a6ab8, 0.6), M(0xf2c94c, 0.6), M(0x3a9a4a, 0.6), M(0xe8e0d0, 0.6)],
      grey: M(0x8a8a8e, 1), chimney: g.tex ? new THREE.MeshStandardMaterial({ map: g.tex.rock, color: 0x9a5a44, roughness: 0.9 }) : M(0x9a5a44),
    };
    return M5;
  }

  // ================================================================ Aufbau
  populate() {
    this.M = this.mats5();
    const S = this.save;
    // Bach im Wohnzimmer: Mesh merken, im Sommer ausblenden
    this.riverMeshes = this.group.children.filter(o => o.isMesh);
    this.riverMeshes.forEach(m => { m.userData.dyn = true; });
    buildPier(this, R5.pier);
    this.seasons.attach(this);
    this.buildIce();
    this.buildStairs();
    this.buildDeich();
    this.buildKitchen();
    this.buildEndlessTable();
    this.buildLiving();
    this.buildBlossomBridge();
    this.buildCherry();
    this.buildNursery();
    this.buildAttic();
    this.buildChimney();
    this.buildApple();
    this.buildHose();
    this.buildUpdrafts();
    this.buildResidents();
    this.buildCollectibles();
    this.buildSecrets();
    for (const b of [
      { id: 'deich', name: 'Deichfeuer', x: 14, z: 134 }, { id: 'herd', name: 'Herdfeuer', x: -5, z: 43 },
      { id: 'kamin', name: 'Kaminfeuer', x: -95, z: 31 }, { id: 'dach', name: 'Dachfeuer', x: 14, z: -88 },
    ]) buildBeacon(this, b);
    this.buildSurveys();
    this.updaters.push((dt, t, cam, pl) => this.tickSeasons(dt, t, cam, pl));
    if (!S.season) S.season = 'herbst';
    this.seasons.set(S.season, true);
    for (const k of Object.keys(this.sw)) this.sw[k] = k === S.season ? 1 : 0;
  }

  // Boden folgt dem Gelände (Teppiche, Beete)
  drape(geo, lift = 0.04) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, this.ground(p.getX(i), p.getZ(i)) + lift);
    geo.computeVertexNormals();
    return geo;
  }
  // Quader als Mesh mit Kollider
  bx(x, z, w, d, y0, y1, mat, { yaw = 0, coll = 'wood', shadow = true, solid = true } = {}) {
    const m = this.mesh(new THREE.BoxGeometry(w, y1 - y0, d), mat, { shadow });
    m.position.set(x, (y0 + y1) / 2, z); m.rotation.y = yaw;
    if (solid) this.box(x, z, w / 2, d / 2, y0, y1, yaw, coll);
    return m;
  }

  // ================================================================ Eis (Winter)
  buildIce() {
    const m = this.dyn(this.mesh(new THREE.CircleGeometry(250, 96), this.M.ice, { shadow: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.16; m.renderOrder = 1;
    this.iceMesh = m;
    this.iceCol = { type: 'box', x: 0, z: 0, hx: 250, hz: 250, y0: -3, y1: 0.16, yaw: 0, mat: 'stone', noPush: true, off: true };
    this.colliders.push(this.iceCol);
    this.disposables.push(m);
  }

  // ================================================================ Treppen über die Tinte
  stairBridge({ a, b, apex, W = 2.6, mat, rail, toggle }) {
    const [ax, az] = a, [bx, bz] = b;
    const ya = this.ground(ax, az) + 0.05, yb = this.ground(bx, bz) + 0.05;
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
    const top = Math.max(ya, yb) + apex, land = 1.6, mid = L / 2;
    const yaw = Math.atan2(ux, uz);
    const at = s => [ax + ux * s, az + uz * s];
    const cols = [];
    const r1 = [at(0), at(mid - land)], r2 = [at(mid + land), at(L)];
    cols.push({ type: 'ramp', x: (r1[0][0] + r1[1][0]) / 2, z: (r1[0][1] + r1[1][1]) / 2, hx: W / 2, hz: (mid - land) / 2, yA: ya, yB: top, yaw, mat: 'stone' });
    const c = at(mid);
    cols.push({ type: 'box', x: c[0], z: c[1], hx: W / 2, hz: land, y0: top - 0.6, y1: top, yaw, mat: 'stone' });
    cols.push({ type: 'ramp', x: (r2[0][0] + r2[1][0]) / 2, z: (r2[0][1] + r2[1][1]) / 2, hx: W / 2, hz: (L - mid - land) / 2, yA: top, yB: yb, yaw, mat: 'stone' });
    for (const col of cols) { this.colliders.push(col); if (toggle) col.off = true; }
    // Stufen, Unterbau, Brüstung, Pfeiler
    const steps = [], body = [], rails = [];
    const run = (s0, s1, y0, y1) => {
      const len = s1 - s0, n = Math.max(1, Math.ceil(Math.abs(y1 - y0) / 0.22));
      for (let k = 0; k < n; k++) {
        const s = s0 + len * (k + 0.5) / n, yt = y0 + (y1 - y0) * (y1 > y0 ? (k + 1) / n : k / n);
        const g = new THREE.BoxGeometry(W, 0.45, len / n + 0.02); g.rotateY(yaw); const p = at(s); g.translate(p[0], yt - 0.22, p[1]); steps.push(g);
      }
      const slope = Math.atan2(y1 - y0, len), sl = Math.hypot(len, y1 - y0), pm = at((s0 + s1) / 2), ym = (y0 + y1) / 2;
      const bg = new THREE.BoxGeometry(W - 0.1, 0.9, sl); bg.rotateX(-slope); bg.rotateY(yaw); bg.translate(pm[0], ym - 0.75, pm[1]); body.push(bg);
      for (const sd of [-1, 1]) {
        const rg = new THREE.BoxGeometry(0.22, 0.62, sl); rg.rotateX(-slope); rg.rotateY(yaw);
        rg.translate(pm[0] + uz * sd * (W / 2 + 0.06), ym + 0.15, pm[1] - ux * sd * (W / 2 + 0.06)); rails.push(rg);
      }
    };
    run(0, mid - land, ya, top);
    { const g = new THREE.BoxGeometry(W, 0.6, land * 2); g.rotateY(yaw); g.translate(c[0], top - 0.3, c[1]); steps.push(g); }
    run(mid + land, L, top, yb);
    for (let s = 6; s < L - 4; s += 9) {
      const p = at(s), gy = this.ground(p[0], p[1]); if (gy > 1) continue;
      const yTop = s < mid ? lerp(ya, top, clamp(s / (mid - land), 0, 1)) : lerp(top, yb, clamp((s - mid - land) / (L - mid - land), 0, 1));
      const pg = new THREE.BoxGeometry(1.4, yTop - 1.2 + 6, 1.4); pg.translate(p[0], (yTop - 1.2 - 6) / 2, p[1]); body.push(pg);
    }
    const grp = new THREE.Group();
    const m1 = new THREE.Mesh(mergeGeometries(steps), mat || this.mats.brick), m2 = new THREE.Mesh(mergeGeometries(body), this.mats.brick), m3 = new THREE.Mesh(mergeGeometries(rails), rail || this.mats.brick);
    for (const m of [m1, m2, m3]) { m.castShadow = m.receiveShadow = true; grp.add(m); }
    this.add(grp);
    if (toggle) this.dyn(grp);
    return { grp, cols, top, mid: V3(c[0], top, c[1]), yaw };
  }
  buildStairs() {
    this.stairs = {};
    for (const s of R5.stairs) this.stairs[s.id] = this.stairBridge({ a: s.a, b: s.b, apex: s.apex, mat: s.roof ? this.M.roofTiles.clone() : undefined, rail: s.roof ? this.mats.woodDark : undefined });
    // Dachtreppe: Ziegelstufen brauchen ein festes Material
    const nord = this.stairs.nord.grp.children[0]; nord.material = new THREE.MeshStandardMaterial({ color: 0x8a3a2a, roughness: 0.8, map: this.game.tex.rock });
  }

  // ================================================================ Jahreszeitentüren
  seasonDoor({ x, z, yaw, season, small = false, label, action }) {
    const gy = this.ground(x, z), M = this.M;
    const w = small ? 0.8 : 1.2, h = small ? 1.6 : 2.3;
    const grp = new THREE.Group(); grp.position.set(x, gy, z); grp.rotation.y = yaw; this.add(grp);
    const frame = mergeGeometries([-1, 1].map(s => new THREE.BoxGeometry(0.14, h + 0.1, 0.18).translate(s * (w / 2 + 0.07), (h + 0.1) / 2, 0)).concat([new THREE.BoxGeometry(w + 0.42, 0.16, 0.22).translate(0, h + 0.12, 0)]));
    const fm = new THREE.Mesh(frame, this.mats.woodPaint); fm.castShadow = true; grp.add(fm);
    const hinge = new THREE.Group(); hinge.position.set(-w / 2, 0, 0); grp.add(hinge);
    const col = new THREE.Color(season ? SEASON_COLOR[season] : '#c8b898');
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 0.8, map: this.game.tex.wood })); leaf.position.set(w / 2, h / 2, 0); leaf.castShadow = true; hinge.add(leaf);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.6, h * 0.35), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.5, roughness: 0.2, side: THREE.DoubleSide }));
    pane.position.set(w / 2, h * 0.68, 0.035); hinge.add(pane);
    this.dyn(grp);
    for (const s of [-1, 1]) this.cyl(x + Math.cos(yaw) * s * (w / 2 + 0.07), z - Math.sin(yaw) * s * (w / 2 + 0.07), 0.12, gy, gy + h, 'wood');
    const door = { x, z, yaw, gy, hinge, open: 0, season };
    this.updaters.push(dt => { door.open = Math.max(0, door.open - dt * 0.8); hinge.rotation.y = -Math.sin(Math.min(1, door.open) * Math.PI) * 1.4; });
    this.interact({ id: 'door_' + (season || 'back') + '_' + Math.round(x) + '_' + Math.round(z), pos: V3(x, gy + 1, z), radius: 2.2,
      label: () => label || `Durch die ${DOOR_LABEL[season]} gehen`, action: gm => (action ? action(gm, door) : this.useDoor(season, door)) });
    return door;
  }
  // Durch eine Tür treten: auf die andere Seite, Jahreszeit wechselt
  stepThrough(door) {
    const p = this.game.player.position, nx = Math.sin(door.yaw), nz = Math.cos(door.yaw);
    const side = Math.sign((p.x - door.x) * nx + (p.z - door.z) * nz) || 1;
    const tx = door.x - nx * side * 1.5, tz = door.z - nz * side * 1.5;
    this.movePlayer(tx, tz, Math.atan2(-nx * side, -nz * side));
  }
  movePlayer(x, z, yaw, yHint) {
    const g = this.game, P = g.player;
    const y = g.collision.ground(x, z, (yHint ?? P.position.y) + 1.5).y;
    P.position.set(x, y + 0.02, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.mode = 'walk';
    g.cameraRig.yaw = yaw; g.cameraRig.target.copy(P.position).y += 1.5;
  }
  useDoor(id, door) {
    const g = this.game;
    if (!g.save.data.tools.sail) { g.audio.play('locked'); g.toast('Die Tür klemmt.', 'Sie geht erst auf, wenn man weiß, woher der Wind weht. Frag den Wetterhahn oben auf der Hauswand am Deich.', 5); return; }
    if (this.seasons.id === id && !door.always) { g.toast(`Hier ist schon ${SEASON_NAME[id]}.`, 'Die Tür geht auf, und dahinter ist es genauso.', 3); door.open = 1.2; return; }
    door.open = 1.4;
    this.setSeason(id);
    if (!door.stay) this.stepThrough(door);
  }
  setSeason(id, quiet = false) {
    const g = this.game, S = this.save;
    S.season = id;
    this.seasons.set(id);
    g.audio.season = id;
    if (quiet) return;
    g.audio.play('season', { id });
    this.flash(SEASON_COLOR[id]);
    g.toast(SEASON_NAME[id], SEASON_TEXT[id], 5);
    g.atmos.envHour = -99;
    g.persist();
  }
  flash(color) {
    let el = document.getElementById('seasonFlash');
    if (!el) { el = document.createElement('div'); el.id = 'seasonFlash'; el.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;transition:opacity 0.9s ease;z-index:30;mix-blend-mode:screen'; document.getElementById('app')?.appendChild(el); }
    el.style.background = `radial-gradient(circle at 50% 55%, ${color}cc, ${color}33 70%)`;
    el.style.transition = 'none'; el.style.opacity = '0.75';
    requestAnimationFrame(() => { el.style.transition = 'opacity 1.4s ease'; el.style.opacity = '0'; });
  }
  backDoor(x, z, yaw) {
    return this.seasonDoor({ x, z, yaw, small: true, label: 'Kleine Tür: zurück in die Küche', action: (gm, door) => {
      door.open = 1.4; gm.audio.play('drawer');
      gm.teleport(13.5, 22.5, Math.PI * 0.9, 'Durch die Speisekammer zurück in die Küche.');
    } });
  }

  // ================================================================ Jahreszeit fortlaufend
  tickSeasons(dt, t, cam, pl) {
    const g = this.game, S = this.save, sw = this.sw, M = this.M;
    this.seasons.update(dt, t, cam);
    for (const k of Object.keys(sw)) sw[k] = clamp(sw[k] + ((k === this.seasons.id ? 1 : 0) - sw[k]) * Math.min(1, dt * 1.4), 0, 1);
    if (!this.seasons.blending && this._wasBlending) g.atmos.envHour = -99;
    this._wasBlending = this.seasons.blending;
    // Eis
    M.ice.opacity = sw.winter * 0.96; this.iceMesh.visible = sw.winter > 0.02;
    this.iceCol.off = !this.is('winter');
    if (this.is('winter') && pl.onGround && pl.position.y < 0.5 && pl.speedH > 3 && t > (this._crackT || 0)) { this._crackT = t + 2 + Math.random() * 4; g.audio.play('crack'); }
    // Beim Klettern nie unter das Eis rutschen
    if (this.is('winter') && pl.mode === 'climb' && pl.position.y < 0.2) { pl.position.y = 0.17; pl.mode = 'walk'; pl.vel.set(0, 0, 0); }
    // Regen: Frühling überall, über dem Dachboden immer
    const A = R5.attic, nearAttic = Math.hypot(pl.position.x - A.x, pl.position.z - A.z) < 34;
    const rain = Math.max(this.seasons.cur.rain, nearAttic ? 1 : 0);
    g.rain.set(rain > 0.25, rain);
    // Bach: im Sommer trocken
    for (const m of this.riverMeshes) m.visible = sw.sommer < 0.5;
    for (const tg of this.toggles) tg(dt, t, sw);
  }

  // ================================================================ Deich: Hauswand, Wetterhahn, Schafe, Nachbar, grauer Schuppen
  buildDeich() {
    const F = R5.facade, gy = this.ground(F.x, F.z), M = this.M;
    this.facadeY = gy; this.terraceY = gy + 10;
    // Hausblock: Vorderwand mit Fenstern und Haustür, dahinter die Terrasse (Rest des ersten Stocks)
    const W = 14, z0 = F.z, z1 = F.z + 3.5;
    this.bx(F.x, (z0 + z1) / 2, W, z1 - z0, gy - 1, gy + 10, this.mats.brick, { coll: 'stone' });
    // Giebel
    const gs = new THREE.Shape(); gs.moveTo(-W / 2, 0); gs.lineTo(W / 2, 0); gs.lineTo(0, 4.2); gs.lineTo(-W / 2, 0);
    const gable = this.mesh(new THREE.ExtrudeGeometry(gs, { depth: 0.5, bevelEnabled: false }), this.mats.brick); gable.position.set(F.x, gy + 10, z0 - 0.02);
    // Fenster (dunkel mit hellem Rahmen), Haustür
    for (const [dx, dy] of [[-4.5, 2.2], [4.5, 2.2], [-4.5, 6.4], [0, 6.4], [4.5, 6.4], [0, 11.2]]) {
      const fr = this.mesh(new THREE.BoxGeometry(1.5, 1.9, 0.12), this.mats.woodPaint); fr.position.set(F.x + dx, gy + dy, z0 - 0.04);
      const gl = this.mesh(new THREE.PlaneGeometry(1.2, 1.6), this.mats.windowLit, { shadow: false }); gl.position.set(F.x + dx, gy + dy, z0 - 0.11); gl.rotation.y = Math.PI;
    }
    this.frontDoor = this.seasonDoor({ x: F.x, z: z0 - 0.35, yaw: Math.PI, season: 'winter', label: 'Durch die Haustür gehen (Winter)' });
    this.frontDoor.stay = true;
    // Leiter an der Ostseite
    buildLadder(this, { x: F.x + W / 2 + 0.2, z: z0 + 2, y0: gy, y1: gy + 10, yaw: Math.PI / 2, name: 'Leiter' });
    // Geländer am Terrassenrand (nur Bild)
    const rl = this.mesh(new THREE.BoxGeometry(W, 0.08, 0.08), this.mats.iron); rl.position.set(F.x, gy + 10.9, z1 - 0.1);
    // Wetterhahn auf der Giebelspitze
    const wc = weathercockModel(); wc.root.position.set(F.x, gy + 14.1, z0 + 0.25); wc.root.scale.setScalar(1.3); this.add(this.dyn(wc.root));
    this.cock = wc;
    this.updaters.push((dt, t) => { const w = this.game.windDir; const want = Math.atan2(w.x, w.y) + Math.sin(t * 1.7) * 0.15 * (0.5 + this.autumn); wc.vane.rotation.y = damp(wc.vane.rotation.y, want, 3, dt); });
    this.marker({ id: 'facade', x: F.x, z: F.z, color: '#e0b090', name: 'Hauswand' });
    // Grauer Schuppen am Steg (öffnet sich nach dem Loslassen)
    const sx = 22, sz = 127, sy = this.ground(sx, sz);
    this.bx(sx - 2.2, sz + 1.5, 0.3, 3.4, sy - 0.5, sy + 2.6, this.mats.brick, { coll: 'stone' });
    this.bx(sx + 2.2, sz + 1.5, 0.3, 3.4, sy - 0.5, sy + 2.6, this.mats.brick, { coll: 'stone' });
    this.bx(sx, sz + 3.1, 4.7, 0.3, sy - 0.5, sy + 2.6, this.mats.brick, { coll: 'stone' });
    const roof = this.mesh(new THREE.BoxGeometry(5.2, 0.25, 4.2), this.mats.roof); roof.position.set(sx, sy + 2.75, sz + 1.5); roof.rotation.x = 0.12;
    const grey = this.dyn(this.mesh(new THREE.BoxGeometry(4.1, 2.6, 0.25), M.grey)); grey.position.set(sx, sy + 1.3, sz - 0.1);
    const greyCol = this.box(sx, sz - 0.1, 2.05, 0.15, sy - 0.5, sy + 2.6, 0, 'stone');
    this.shed = { x: sx, z: sz + 1.6, y: sy };
    this.updaters.push(() => { const open = this.game.save.data.decisions.r5 === 'release'; grey.visible = !open; greyCol.off = open; });
    // Schafe
    this.sheep = [];
    const r = rng(551);
    for (let k = 0; k < 8; k++) {
      const x = 26 + k * 12 + r.range(-3, 3), z = 143 - (x + 165) * 26 / 320 + r.range(-3, 3);
      const m = sheepModel(k + 3); this.add(this.dyn(m.root));
      const sh = { m, x, z, hx: x, hz: z, tx: x, tz: z, yaw: r() * TAU, wait: r() * 4 };
      this.sheep.push(sh);
    }
    this.updaters.push((dt, t, cam, pl) => {
      for (const sh of this.sheep) {
        sh.wait -= dt;
        const dx = sh.tx - sh.x, dz = sh.tz - sh.z, d = Math.hypot(dx, dz);
        let moving = false;
        if (d > 0.3 && sh.wait < 0) { const sp = 0.7 * dt; sh.x += dx / d * Math.min(sp, d); sh.z += dz / d * Math.min(sp, d); sh.yaw = damp(sh.yaw, Math.atan2(dx, dz), 3, dt); moving = true; }
        else if (sh.wait < -3) { sh.tx = sh.hx + (Math.random() - 0.5) * 10; sh.tz = sh.hz + (Math.random() - 0.5) * 4; sh.wait = 2 + Math.random() * 5; }
        const pd = Math.hypot(pl.position.x - sh.x, pl.position.z - sh.z);
        if (pd > 120) { sh.m.root.visible = false; continue; }
        sh.m.root.visible = true;
        sh.m.root.position.set(sh.x, this.ground(sh.x, sh.z), sh.z); sh.m.root.rotation.y = sh.yaw;
        sh.m.legs.forEach((l, i) => { l.rotation.x = moving ? Math.sin(t * 7 + i * Math.PI / 2) * 0.35 : 0; });
        sh.m.head.rotation.x = moving ? 0 : 0.5 + Math.sin(t * 2 + sh.hx) * 0.2;
        if (pd < 6 && t > (sh.baa || 0)) { sh.baa = t + 8 + Math.random() * 10; this.game.audio.play('baa'); }
      }
    });
    // Schuppen des Nachbarn
    const N = R5.neighbour, ny = this.ground(N.x - 6, N.z - 4);
    this.bx(N.x - 7, N.z - 4.5, 4, 3, ny - 0.5, ny + 2.4, this.mats.woodDark, { coll: 'wood' });
    const nr = this.mesh(new THREE.BoxGeometry(4.6, 0.2, 3.6), this.mats.roof); nr.position.set(N.x - 7, ny + 2.5, N.z - 4.5); nr.rotation.x = 0.15;
    const reel = this.mesh(new THREE.TorusGeometry(0.45, 0.16, 8, 18), M.hose); reel.position.set(N.x + 1.5, this.ground(N.x + 1.5, N.z) + 0.6, N.z); reel.rotation.y = 0.5;
  }

  // ================================================================ Küche mit Geburtstagstafel
  buildKitchen() {
    const K = R5.kitchen, gy = this.ground(K.x, K.z), M = this.M, S = this.save;
    this.kitchenY = gy;
    const floor = this.mesh(new THREE.CircleGeometry(17, 48), M.tiles, { shadow: false }); floor.rotation.x = -Math.PI / 2; floor.position.set(K.x, gy + 0.03, K.z);
    // Wandstück im Südwesten: Fenster, Herd, Buffet
    const wx = -12.5, wz = 37.5, wyaw = -0.86;
    this.bx(wx, wz, 13, 0.4, gy, gy + 3.6, M.wallpaper, { yaw: wyaw, coll: 'stone' });
    const fr = this.mesh(new THREE.BoxGeometry(2.4, 1.6, 0.5), this.mats.woodPaint); fr.position.set(wx, gy + 2.0, wz); fr.rotation.y = wyaw;
    const gl = this.mesh(new THREE.BoxGeometry(2.0, 1.2, 0.52), new THREE.MeshStandardMaterial({ color: 0x9fc8e0, emissive: 0x6090b0, emissiveIntensity: 0.5, roughness: 0.1 }), { shadow: false }); gl.position.set(wx, gy + 2.0, wz); gl.rotation.y = wyaw;
    const ux = Math.cos(wyaw), uz = -Math.sin(wyaw), nx = Math.sin(wyaw), nz = Math.cos(wyaw);   // entlang der Wand, zur Küche hin
    const along = (s, o) => [wx + ux * s - nx * o, wz + uz * s - nz * o];
    const [hx, hz] = along(3.6, 0.8);
    this.bx(hx, hz, 1.4, 0.9, gy, gy + 0.95, this.mats.iron, { yaw: wyaw, coll: 'stone' });
    const pot = this.mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.35, 12), this.mats.iron); pot.position.set(hx, gy + 1.15, hz);
    // Buffet mit Schublade (Brief) und Stuhl davor
    const [bx, bz] = along(-3.6, 0.7);
    this.bx(bx, bz, 2.2, 0.8, gy, gy + 1.95, M.chair, { yaw: wyaw, coll: 'wood' });
    const dr = this.mesh(new THREE.BoxGeometry(1.8, 0.25, 0.05), this.mats.woodDark); dr.position.set(bx - nx * 0.42, gy + 1.0, bz - nz * 0.42); dr.rotation.y = wyaw;
    this.dresser = { x: bx, z: bz, y: gy + 1.95 };
    const [cx, cz] = along(-1.8, 1.9);
    this.chairAt(cx, cz, gy, wyaw + 0.5, true);
    this.interact({ id: 'drawer', pos: V3(bx - nx * 0.6, gy + 1, bz - nz * 0.6), radius: 1.8, enabled: () => !this.game.save.data.letters.r5l1,
      label: () => 'Schublade aufziehen', action: gm => { gm.audio.play('drawer'); gm.takeLetter('r5l1'); } });
    // Geburtstagstafel
    const T = { x: K.x, z: K.z, len: 12, w: 1.6, top: gy + 0.95 };
    this.table = T;
    this.bx(T.x, T.z, T.len, T.w, gy + 0.85, T.top, this.mats.wood, { coll: 'wood' });
    this.box(T.x, T.z, T.len / 2, T.w / 2, gy, gy + 0.85, 0, 'wood');
    const cloth = this.mesh(new THREE.BoxGeometry(T.len + 0.3, 0.02, T.w + 0.5), M.cloth, { shadow: false }); cloth.position.set(T.x, T.top + 0.01, T.z);
    for (const s of [-1, 1]) { const hang = this.mesh(new THREE.PlaneGeometry(T.len + 0.3, 0.35), M.cloth, { shadow: false }); hang.position.set(T.x, T.top - 0.16, T.z + s * (T.w / 2 + 0.25)); hang.rotation.y = s > 0 ? 0 : Math.PI; }
    for (const [lx, lz] of [[-5.6, -0.6], [5.6, -0.6], [-5.6, 0.6], [5.6, 0.6], [0, -0.6], [0, 0.6]]) { const l = this.mesh(new THREE.BoxGeometry(0.12, 0.85, 0.12), this.mats.woodDark); l.position.set(T.x + lx, gy + 0.42, T.z + lz); }
    const plates = [];
    for (let k = 0; k < 6; k++) for (const s of [-1, 1]) {
      const x = T.x - 5 + k * 2, z = T.z + s * 0.5;
      const p = new THREE.CylinderGeometry(0.2, 0.16, 0.03, 14); p.translate(x, T.top + 0.04, z); plates.push(p);
      const cup = new THREE.CylinderGeometry(0.05, 0.04, 0.09, 8); cup.translate(x + 0.3, T.top + 0.07, z); plates.push(cup);
      this.chairAt(x, T.z + s * 1.45, gy, s > 0 ? Math.PI : 0);
    }
    this.mesh(mergeGeometries(plates), M.plate, { shadow: false });
    // Zutaten auf dem Tisch, solange keine Torte da ist
    const ingM = {
      kirschen: [new THREE.SphereGeometry(0.06, 8, 6), M.cherry, 9], schnee: [new THREE.SphereGeometry(0.22, 10, 8), M.snow, 1],
      aepfel: [new THREE.SphereGeometry(0.1, 10, 8), M.apple, 4], blueten: [new THREE.SphereGeometry(0.06, 6, 5), M.blossom, 10],
    };
    Object.entries(ingM).forEach(([k, [geo, mat, n]], i) => {
      const grp = this.dyn(new THREE.Group()); grp.position.set(T.x - 2.2 + i * 1.5, T.top + 0.06, T.z);
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 8, 0, TAU, Math.PI / 2, Math.PI / 2), M.plate); bowl.position.y = 0.3; grp.add(bowl);
      for (let j = 0; j < n; j++) { const b = new THREE.Mesh(geo, mat); b.position.set(Math.cos(j * 2.4) * 0.14 * Math.min(1, j), 0.12 + (j % 3) * 0.05, Math.sin(j * 2.4) * 0.14 * Math.min(1, j)); grp.add(b); }
      this.add(grp);
      this.updaters.push(() => { grp.visible = !!S.ing[k] && !S.cake; });
    });
    // Torte mit sechs Kerzen
    const cake = this.dyn(new THREE.Group()); cake.position.set(T.x, T.top + 0.03, T.z); this.add(cake);
    const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.58, 0.32, 28), M.cake); c1.position.y = 0.16; cake.add(c1);
    const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.57, 0.05, 28), M.glaze); c2.position.y = 0.34; cake.add(c2);
    for (let j = 0; j < 12; j++) { const a = j / 12 * TAU; const ch = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), j % 2 ? M.cherry : M.blossom); ch.position.set(Math.cos(a) * 0.46, 0.39, Math.sin(a) * 0.46); cake.add(ch); }
    for (let j = 0; j < 5; j++) { const ap = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.03, 6, 10, Math.PI), M.appleG); ap.position.set(-0.2 + j * 0.1, 0.38, 0.12 - (j % 2) * 0.24); ap.rotation.x = -Math.PI / 2; cake.add(ap); }
    this.candles = [];
    for (let j = 0; j < 6; j++) {
      const a = j / 6 * TAU, cx2 = Math.cos(a) * 0.25, cz2 = Math.sin(a) * 0.25;
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 6), M.wax); w.position.set(cx2, 0.47, cz2); if (j === 3) w.rotation.z = 0.25; cake.add(w);
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.07, 6), M.flame); f.position.set(cx2 + (j === 3 ? -0.03 : 0), 0.6, cz2); f.visible = false; cake.add(f);
      this.candles.push(f);
    }
    this.cakeGroup = cake;
    this.updaters.push((dt, t) => { cake.visible = !!S.cake; for (const f of this.candles) if (f.visible) f.scale.set(1, 0.85 + 0.25 * Math.sin(t * 13 + f.position.x * 40), 1); });
    this.interact({ id: 'table_cake', pos: V3(T.x, T.top + 0.5, T.z), radius: 3.6, enabled: () => this.game.quests.at('r5_main', 'cake'), label: () => 'Die Zutaten auf die Tafel legen', action: () => this.bakeCake() });
    this.interact({ id: 'table_candles', pos: V3(T.x, T.top + 0.5, T.z), radius: 3.6, enabled: () => this.game.quests.at('r5_main', 'candles'), label: () => 'Die sechs Kerzen anzünden', action: () => this.lightCandles() });
    // Küchenlampe: grüner Emailschirm an einem Kabel, das im Himmel verschwindet
    const lamp = this.dyn(new THREE.Group()); lamp.position.set(T.x, gy + 4.4, T.z); this.add(lamp);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.5, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0x2a5a4a, roughness: 0.35, side: THREE.DoubleSide, transparent: true, opacity: 1 })); lamp.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), new THREE.MeshStandardMaterial({ color: 0x302010, emissive: 0xffd890, emissiveIntensity: 3, transparent: true, opacity: 1 })); bulb.position.y = -0.2; lamp.add(bulb);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 40, 4), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, transparent: true, opacity: 1 })); cable.position.y = 20.2; lamp.add(cable);
    this.lamp = { grp: lamp, mats: [shade.material, bulb.material, cable.material], fade: S.lamp === 'gone' ? 0 : 1 };
    this.light(V3(T.x, gy + 4.0, T.z), 0xffd890, () => (this.lamp.fade > 0.5 ? (S.cake && this.candles[0].visible ? 6 : 4) : 0), 14);
    this.glow(V3(T.x, gy + 4.15, T.z), 1.4, 0xffe0a0, 0.6);
    this.updaters.push((dt, t) => {
      const L = this.lamp, want = S.lamp === 'gone' ? 0 : 1;
      L.fade = damp(L.fade, want, want ? 1.5 : 0.8, dt);
      L.mats.forEach(m => { m.opacity = L.fade; m.depthWrite = L.fade > 0.9; });
      L.grp.visible = L.fade > 0.02;
      L.grp.rotation.z = Math.sin(t * 0.7) * 0.02 * (1 + this.autumn * 2);
    });
    // Kräuterbeet am Ende des endlosen Schlauchs
    const hb = this.bx(9, 15, 2.4, 1.2, gy, gy + 0.45, this.mats.woodDark, { coll: 'wood' }); void hb;
    const herbs = [];
    for (let k = 0; k < 18; k++) { const g = new THREE.ConeGeometry(0.06, 0.4 + (k % 3) * 0.1, 4); g.translate(8 + (k % 6) * 0.4, gy + 0.65, 14.6 + Math.floor(k / 6) * 0.4); herbs.push(g); }
    this.mesh(mergeGeometries(herbs), M.green, { shadow: false });
    // Jahreszeitentüren im Nordwesten der Küche, Speisekammertür im Nordosten
    const doors = ['fruehling', 'sommer', 'herbst', 'winter'];
    [200, 220, 240, 260].forEach((deg, i) => {
      const a = deg * Math.PI / 180, x = K.x + Math.cos(a) * 16, z = K.z + Math.sin(a) * 16;
      this.seasonDoor({ x, z, yaw: Math.atan2(K.x - x, K.z - z), season: doors[i] });
    });
    this.seasonDoor({ x: 14, z: 20.5, yaw: Math.atan2(-14, 7.5), label: 'Speisekammer', action: gm => gm.toast('Speisekammer.', 'Hier kommt man an, wenn man durch eine der kleinen Türen auf den Außeninseln geht.', 4) });
    this.marker({ id: 'kitchen', x: K.x, z: K.z, color: '#ffd890', name: 'Küche' });
  }
  chairAt(x, z, gy, yaw, coll = false) {
    const M = this.M, parts = [];
    const seat = new THREE.BoxGeometry(0.5, 0.06, 0.5); seat.translate(0, 0.5, 0); parts.push(seat);
    const back = new THREE.BoxGeometry(0.5, 0.6, 0.05); back.translate(0, 0.83, -0.23); parts.push(back);
    for (const [lx, lz] of [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]]) { const l = new THREE.BoxGeometry(0.05, 0.5, 0.05); l.translate(lx, 0.25, lz); parts.push(l); }
    const g = mergeGeometries(parts); g.rotateY(yaw); g.translate(x, gy, z);
    this.mesh(g, M.chair);
    if (coll) this.box(x, z, 0.27, 0.27, gy, gy + 0.53, yaw, 'wood');
  }
  bakeCake() {
    const g = this.game, S = this.save;
    S.cake = true;
    g.audio.play('memory');
    g.toast('Eine Torte.', 'Kirschen, Äpfel, Zuckerguss aus Schnee, Blüten obendrauf. Sechs Kerzen. Anke klatscht.', 5);
    g.quests.set('r5_main', 'chase', true);
    // Die Radiererin kommt und radiert die Lampe aus (nach 2,5 s Spielzeit)
    this.girlAt = g.time + 2.5;
    g.persist();
  }
  girlArrives() {
    const g = this.game, S = this.save;
    {
      S.lamp = 'gone';
      g.audio.play('erase');
      this.chase.i = 0; this.chase.wait = 0;
      const p = CHASE[0]; this.girl.pos.set(p[0], this.table.top, p[1]); this.girl.hidden = false;
      g.hud.subtitle('Radiererin', 'Die nehme ich mit. Die tut nicht weh. Aber sie ist im Weg.', 5, true);
      g.toast('Die Lampe ist weg.', 'Ein Mädchen im gelben Regenmantel springt von der Tafel und läuft nach Norden. Hinterher!', 6);
      g.persist();
    }
  }
  lightCandles() {
    const g = this.game, T = this.table;
    g.audio.play('candle');
    g.player.frozen = true; g.state = 'cine'; g.hud.show(false);
    const c = V3(T.x, T.top + 0.5, T.z);
    let lit = 0, said = 0;
    g.cameraRig.play(9, k => {
      const n = Math.min(6, Math.floor(k * 14));
      while (lit < n) { this.candles[lit++].visible = true; g.audio.play('tick'); }
      if (k > 0.45 && said === 0) { said = 1; g.hud.subtitle('', '(Unter der Lampe sitzt ein Mädchen mit Papierkrone. Neben ihr eine Frau, die ganz leise mitpustet.)', 4.5, true); }
      if (k > 0.75 && said === 1) { said = 2; g.hud.subtitle('', '(Am Fenster steht ein Stuhl, auf dem keiner sitzt.)', 3, true); }
      const a = 0.4 + k * 1.4;
      return { pos: c.clone().add(V3(Math.cos(a) * (3.4 - k), 2.2 - k * 0.9, Math.sin(a) * (3.4 - k))), look: c.clone().add(V3(0, 0.6 + k * 0.6, 0)) };
    }, () => {
      g.player.frozen = false; g.state = 'play'; g.hud.show(true);
      g.cameraRig.target.copy(g.player.position).y += 1.5;
      this.candles.forEach(f => (f.visible = true));
      g.takeMemory('r5'); g.takeShard('r5');
    });
  }

  // ================================================================ Die endlose Tafel
  buildEndlessTable() {
    const T = R5.table, M = this.M, [ax, az] = T.from, [bx, bz] = T.to;
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, yaw = Math.atan2(ux, uz);
    const top = this.kitchenY + 0.95;
    const parts = [], legs = [], ware = [], chairs = [];
    const at = s => [ax + ux * s, az + uz * s];
    { const g = new THREE.BoxGeometry(1.6, 0.1, L); g.rotateY(yaw); const p = at(L / 2); g.translate(p[0], top - 0.05, p[1]); parts.push(g); }
    { const g = new THREE.BoxGeometry(1.9, 0.02, L + 0.2); g.rotateY(yaw); const p = at(L / 2); g.translate(p[0], top + 0.01, p[1]); ware.push(g); }
    const r = rng(571);
    for (let s = 1.5; s < L; s += 3) { const p = at(s); for (const sd of [-1, 1]) { const g = new THREE.BoxGeometry(0.12, top + 4, 0.12); g.translate(p[0] + uz * sd * 0.65, (top - 4) / 2, p[1] - ux * sd * 0.65); legs.push(g); } }
    for (let s = 1.0; s < L - 1; s += 1.6) {
      for (const sd of [-1, 1]) {
        const p = at(s), ox = uz * sd * 0.5, oz = -ux * sd * 0.5;
        const pl = new THREE.CylinderGeometry(0.2, 0.16, 0.03, 12); pl.translate(p[0] + ox, top + 0.04, p[1] + oz); ware.push(pl);
        if (r() < 0.5) { const cup = new THREE.CylinderGeometry(0.05, 0.04, 0.09, 8); cup.translate(p[0] + ox + ux * 0.3, top + 0.07, p[1] + oz + uz * 0.3); ware.push(cup); }
        if (r() < 0.8 && s > 4) {
          const ch = [new THREE.BoxGeometry(0.5, 0.06, 0.5).translate(0, 0.5, 0), new THREE.BoxGeometry(0.5, 0.6, 0.05).translate(0, 0.83, -0.23)];
          for (const [lx, lz] of [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]]) ch.push(new THREE.BoxGeometry(0.05, 0.5 + 4, 0.05).translate(lx, 0.25 - 2, lz));
          const g = mergeGeometries(ch); g.rotateY(yaw + (sd > 0 ? -Math.PI / 2 : Math.PI / 2) + r.range(-0.15, 0.15)); g.translate(p[0] + uz * sd * 1.3, top - 0.95, p[1] - ux * sd * 1.3); chairs.push(g);
        }
      }
    }
    this.mesh(mergeGeometries(parts), this.mats.wood);
    this.mesh(mergeGeometries(legs), this.mats.woodDark);
    this.mesh(mergeGeometries(ware), M.plate, { shadow: false });
    this.mesh(mergeGeometries(chairs), M.chair);
    const mid = at(L / 2);
    this.box(mid[0], mid[1], 0.8, L / 2, this.kitchenY, top, yaw, 'wood');
    // Am Ende: ein letzter Stuhl, eine Kerze, ein Zuckerwürfel
    this.tableEnd = { x: bx - ux * 0.6, z: bz - uz * 0.6, y: top };
    const c = this.mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 8), M.wax); c.position.set(bx - ux * 1.2, top + 0.11, bz - uz * 1.2);
    this.glow(V3(bx - ux * 1.2, top + 0.3, bz - uz * 1.2), 0.5, 0xffd080, 0.8);
  }

  // ================================================================ Wohnzimmergarten
  buildLiving() {
    const L = R5.living, M = this.M, S = this.save;
    // Teppich auf der Wiese
    const rg = new THREE.CircleGeometry(7, 40); rg.rotateX(-Math.PI / 2); rg.translate(-100, 0, 12); this.mesh(this.drape(rg, 0.06), M.rug, { shadow: false });
    // Sofa als Brücke über den Bach
    const sx = -109.4, sz = 22, sy = this.ground(sx + 3.5, sz), seat = sy + 0.55;
    this.bx(sx, sz, 6.6, 1.1, seat - 0.45, seat, M.sofa, { coll: 'wood' });
    this.bx(sx, sz - 0.75, 6.6, 0.4, seat - 0.2, seat + 0.75, M.sofa, { coll: 'wood' });
    for (const s of [-1, 1]) this.bx(sx + s * 3.15, sz, 0.35, 1.5, seat - 0.2, seat + 0.4, M.sofa, { solid: false });
    for (const s of [-1, 1]) { const l = this.mesh(new THREE.BoxGeometry(0.2, 3, 0.2), this.mats.woodDark); l.position.set(sx + s * 2.6, seat - 1.9, sz); }
    this.riverbed = { x: sx + 0.1, z: sz + 1.4, y: this.ground(sx + 0.1, sz + 1.4) };
    // Sessel, Stehlampe, Kamin
    const ax = -96, az = 16, ay = this.ground(ax, az);
    this.bx(ax, az, 1.3, 1.2, ay, ay + 0.55, M.sofa, { coll: 'wood' }); this.bx(ax, az - 0.5, 1.3, 0.3, ay, ay + 1.25, M.sofa, { coll: 'wood' });
    const lp = this.mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.8, 6), this.mats.brass); lp.position.set(ax + 1.8, ay + 0.9, az - 0.6);
    const ls = this.mesh(new THREE.ConeGeometry(0.35, 0.4, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xe8d4a0, emissive: 0xffc070, emissiveIntensity: 0.8, side: THREE.DoubleSide })); ls.position.set(ax + 1.8, ay + 1.85, az - 0.6);
    this.light(V3(ax + 1.8, ay + 1.7, az - 0.6), 0xffc070, () => 2.5, 9);
    // Bücherregal und Regentonne (Frühling): im Frühling hebt der Regen den Deckel bis knapp unter das Regal
    const BR = { x: -119, z: 9 }, by = this.ground(BR.x, BR.z), bxp = BR.x - 2.45, bzp = BR.z;
    this.barrelY = by;
    this.bx(bxp, bzp, 1.6, 3.0, by - 1, by + 3.1, this.mats.woodDark, { coll: 'wood' });
    const books = [];
    for (let sh = 0; sh < 4; sh++) for (let k = 0; k < 10; k++) { const g = new THREE.BoxGeometry(0.2, 0.5 + (k % 3) * 0.08, 0.22); g.translate(bxp + 0.82, by + 0.35 + sh * 0.75, bzp - 1.3 + k * 0.27); books.push(g); }
    this.mesh(mergeGeometries(books), new THREE.MeshStandardMaterial({ color: 0x8a5a4a, roughness: 0.8 }));
    this.shelfTop = { x: bxp, z: bzp, y: by + 3.1 };
    const barrel = this.mesh(new THREE.CylinderGeometry(1.45, 1.35, 2.0, 18, 1, true), new THREE.MeshStandardMaterial({ map: this.game.tex.wood, color: 0x8a6a48, roughness: 0.9, side: THREE.DoubleSide })); barrel.position.set(BR.x, by + 1.0, BR.z);
    for (const h of [0.2, 1.0, 1.8]) { const ring = this.mesh(new THREE.TorusGeometry(1.44, 0.04, 6, 24), this.mats.iron); ring.rotation.x = Math.PI / 2; ring.position.set(BR.x, by + h, BR.z); }
    const water = this.dyn(this.mesh(new THREE.CircleGeometry(1.38, 20), new THREE.MeshStandardMaterial({ color: 0x2a3a50, roughness: 0.05, metalness: 0.3 }), { shadow: false })); water.rotation.x = -Math.PI / 2;
    const lid = this.dyn(this.mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.12, 16), this.mats.wood));
    this.barrelCol = this.cyl(BR.x, BR.z, 1.35, by - 1, by + 0.45, 'wood', true);
    this.bx(BR.x + 2.6, BR.z + 2.2, 1.0, 1.0, by - 0.5, by + 0.9, this.mats.woodDark, { coll: 'wood' });
    this.barrel = { lid, water, level: 0.45, x: BR.x, z: BR.z };
    this.toggles.push(dt => {
      const want = this.is('fruehling') ? 1.9 : 0.45;
      const B = this.barrel; B.level = damp(B.level, want, 0.6, dt);
      lid.position.set(BR.x, by + B.level - 0.06, BR.z); water.position.set(BR.x, by + B.level - 0.1, BR.z);
      this.barrelCol.y1 = by + B.level;
    });
    // Sommertür neben der Westtreppe, Dackel-Pfütze wohnt hier
    this.seasonDoor({ x: -92, z: 27, yaw: Math.atan2(5, -8), season: 'sommer' });
    this.marker({ id: 'living', x: L.x, z: L.z, color: '#b0d890', name: 'Wohnzimmergarten' });
  }

  // ================================================================ Blütenbrücke (Sommer) und Kirschinsel
  buildBlossomBridge() {
    const B = R5.blossom;
    const br = this.stairBridge({ a: B.from, b: B.to, apex: 3, W: 2.0, mat: this.M.blossom, rail: this.M.blossomW, toggle: true });
    // Blütenbüschel an der Brüstung
    const bl = [], r = rng(591), [ax, az] = B.from, [bx, bz] = B.to;
    for (let k = 0; k < 120; k++) { const t = r(), x = lerp(ax, bx, t), z = lerp(az, bz, t), y = this.ground(ax, az) + 3 * Math.sin(t * Math.PI) + 0.5; const g = new THREE.IcosahedronGeometry(0.22 + r() * 0.15, 0); g.translate(x + r.range(-1.2, 1.2), y + r.range(0, 0.6), z + r.range(-1.2, 1.2)); bl.push(g); }
    const bm = new THREE.Mesh(mergeGeometries(bl), this.M.blossomW); br.grp.add(bm);
    this.blossomBridge = br;
    this.toggles.push((dt, t, sw) => {
      const k = sw.sommer;
      br.grp.visible = k > 0.02; br.grp.scale.set(1, Math.max(0.01, k), 1);
      for (const c of br.cols) c.off = !this.is('sommer');
    });
  }
  // Ein Baum, der sich mit der Jahreszeit färbt
  seasonTree(x, z, { size = 1, fruit, fruitMat, fruitSeason, blossomSeason = 'fruehling' } = {}) {
    const gy = this.ground(x, z), M = this.M;
    const trunk = this.mesh(new THREE.CylinderGeometry(0.22 * size, 0.35 * size, 3.2 * size, 8), M.bark); trunk.position.set(x, gy + 1.6 * size, z);
    this.cyl(x, z, 0.4 * size, gy, gy + 3 * size, 'wood');
    const br = [];
    for (let k = 0; k < 6; k++) { const a = k * 1.1, g = new THREE.CylinderGeometry(0.05 * size, 0.1 * size, 2 * size, 5); g.rotateZ(0.9); g.rotateY(a); g.translate(x + Math.cos(a) * 0.7 * size, gy + 3.4 * size, z - Math.sin(a) * 0.7 * size); br.push(g); }
    this.mesh(mergeGeometries(br), M.bark);
    const mat = new THREE.MeshStandardMaterial({ color: 0x4a7a2a, roughness: 0.9 });
    const crown = this.dyn(new THREE.Group()); crown.position.set(x, gy + 3.8 * size, z); this.add(crown);
    const r = rng(Math.round(x * 7 + z));
    for (let k = 0; k < 7; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry((1.0 + r() * 0.5) * size, 1), mat); b.position.set(r.range(-1.3, 1.3) * size, r.range(-0.3, 1.1) * size, r.range(-1.3, 1.3) * size); b.castShadow = true; crown.add(b); }
    let fr = null;
    if (fruit) {
      fr = this.dyn(new THREE.Group()); fr.position.copy(crown.position); this.add(fr);
      for (let k = 0; k < fruit; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(fruitMat === this.M.cherry ? 0.09 : 0.16, 8, 6), fruitMat); const a = k * 2.39, rr = (1.4 + (k % 3) * 0.3) * size; f.position.set(Math.cos(a) * rr, r.range(-0.6, 0.9) * size, Math.sin(a) * rr); fr.add(f); }
    }
    const C = { fruehling: new THREE.Color(0xf6dce6), sommer: new THREE.Color(0x3a6a22), herbst: new THREE.Color(0xc8641e), winter: new THREE.Color(0xe8eef6) };
    const tmp = new THREE.Color();
    this.toggles.push((dt, t, sw) => {
      tmp.setRGB(0, 0, 0);
      for (const k of Object.keys(C)) tmp.r += C[k].r * sw[k], tmp.g += C[k].g * sw[k], tmp.b += C[k].b * sw[k];
      if (blossomSeason !== 'fruehling') void 0;
      mat.color.copy(tmp);
      const s = 1 - sw.winter * 0.65;
      crown.scale.setScalar(Math.max(0.05, s));
      crown.rotation.z = Math.sin(t * 1.2 + x) * 0.03 * (1 + this.autumn * 2);
      if (fr) { const k = sw[fruitSeason]; fr.visible = k > 0.05; fr.scale.setScalar(Math.max(0.05, k)); }
    });
    return { gy, crown, fruit: fr, top: gy + 3.8 * size };
  }
  buildCherry() {
    const C = R5.cherry;
    this.cherryTree = this.seasonTree(C.x - 1, C.z + 1, { size: 1.1, fruit: 40, fruitMat: this.M.cherry, fruitSeason: 'sommer' });
    const t = this.cherryTree;
    this.interact({ id: 'ing_kirschen', pos: V3(C.x - 1, t.gy + 1.2, C.z + 1), radius: 3.4, enabled: () => !this.save.ing.kirschen && this.is('sommer'),
      label: () => 'Kirschen pflücken', action: () => this.takeIngredient('kirschen') });
    this.backDoor(C.x - 4, C.z - 4, Math.atan2(4, 4));
  }

  // ================================================================ Kinderzimmer
  buildNursery() {
    const N = R5.nursery, gy = this.ground(N.x, N.z), M = this.M;
    this.nurseryY = gy;
    const fl = this.mesh(new THREE.PlaneGeometry(24, 20), M.board, { shadow: false }); fl.rotation.x = -Math.PI / 2; fl.position.set(N.x + 2, gy + 0.03, N.z);
    // Tapetenwände
    this.bx(N.x + 2, N.z - 10.2, 24, 0.35, gy, gy + 4.2, M.wallpaper, { coll: 'stone' });
    this.bx(N.x + 14.2, N.z - 1, 0.35, 18.4, gy, gy + 4.2, M.wallpaper, { coll: 'stone' });
    // Großes Bett
    const bxp = N.x + 9, bzp = N.z - 5;
    this.bx(bxp, bzp, 3.2, 5.2, gy, gy + 1.0, this.mats.wood, { coll: 'wood' });
    const blanket = this.mesh(new THREE.BoxGeometry(3.3, 0.3, 3.8), new THREE.MeshStandardMaterial({ color: 0xe8a0a0, roughness: 0.95 })); blanket.position.set(bxp, gy + 1.15, bzp + 0.6);
    const pillow = this.mesh(new THREE.BoxGeometry(2.4, 0.35, 0.9), M.cloth); pillow.position.set(bxp, gy + 1.2, bzp - 2.0);
    this.bx(bxp, bzp - 2.75, 3.4, 0.25, gy, gy + 2.4, this.mats.wood, { coll: 'wood' });
    this.box(bxp, bzp + 0.6, 1.65, 1.9, gy + 1.0, gy + 1.3, 0, 'wood');
    this.bedSpot = { x: bxp + 1.9, z: bzp + 3.4, y: gy };
    // Bauklotzturm mit Ranken (Frühling)
    const tx = N.x - 2, tz = N.z - 6, H = 14;
    this.blockTop = gy + H; this.blockPos = { x: tx, z: tz };
    const r = rng(531);
    for (let y = 0, k = 0; y < H - 0.01; k++) {
      const h = Math.min(H - y, r.range(0.9, 1.6)), w = 4 + r.range(-0.3, 0.2);
      const b = this.mesh(new THREE.BoxGeometry(w, h, w), M.toy[k % 5]); b.position.set(tx + r.range(-0.15, 0.15), gy + y + h / 2, tz + r.range(-0.15, 0.15)); b.rotation.y = r.range(-0.08, 0.08);
      y += h;
    }
    this.box(tx, tz, 2.0, 2.0, gy - 1, gy + H, 0, 'wood');
    // Ranken: wachsen im Frühling, dann kann man an ihnen hinauf
    const vine = this.dyn(new THREE.Group()); vine.position.set(tx, gy, tz + 2.05); this.add(vine);
    const vp = [];
    for (let k = 0; k < 3; k++) { const pts = []; for (let y = 0; y <= H; y += 1) pts.push(V3(-0.6 + k * 0.6 + Math.sin(y * 0.9 + k) * 0.25, y, 0.05)); vp.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.05, 5)); }
    vine.add(new THREE.Mesh(mergeGeometries(vp), M.vine));
    const lv = [];
    for (let k = 0; k < 70; k++) { const g = new THREE.PlaneGeometry(0.22, 0.14); g.rotateY(k); g.translate(-0.9 + (k % 7) * 0.3, (k * 0.2) % H, 0.12); lv.push(g); }
    vine.add(new THREE.Mesh(mergeGeometries(lv), new THREE.MeshStandardMaterial({ color: 0x4a8a2a, side: THREE.DoubleSide, roughness: 0.9 })));
    const bloomTop = this.dyn(new THREE.Group()); bloomTop.position.set(tx, gy + H, tz); this.add(bloomTop);
    for (let k = 0; k < 26; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), k % 3 ? M.blossom : M.blossomW); b.position.set(Math.cos(k * 2.4) * (0.6 + (k % 4) * 0.35), 0.15 + (k % 3) * 0.1, Math.sin(k * 2.4) * (0.6 + (k % 4) * 0.35)); bloomTop.add(b); }
    this.toggles.push((dt, t, sw) => {
      const k = sw.fruehling; vine.visible = k > 0.02; vine.scale.set(1, Math.max(0.01, k), 1);
      bloomTop.visible = k > 0.05; bloomTop.scale.setScalar(Math.max(0.05, k));
    });
    const bottom = V3(tx, gy, tz + 2.75), top = V3(tx, gy + H, tz + 1.1);
    this.interact({ id: 'vine_up', pos: V3(bottom.x, gy + 1, bottom.z), radius: 1.8, enabled: () => this.is('fruehling'), label: () => 'An den Ranken hinaufklettern', action: gm => gm.climbLadder(bottom, top, Math.PI, true) });
    this.interact({ id: 'vine_dn', pos: V3(top.x, gy + H + 1, top.z), radius: 1.6, enabled: () => this.is('fruehling'), label: () => 'An den Ranken hinabklettern', action: gm => gm.climbLadder(top, bottom, 0, false) });
    this.interact({ id: 'blocks_info', pos: V3(bottom.x, gy + 1, bottom.z), radius: 1.8, enabled: () => !this.is('fruehling'), label: () => 'Bauklotzturm', action: gm => gm.toast('Ein Turm aus Bauklötzen.', 'Viel zu glatt zum Klettern. Unten an der Südseite stecken vertrocknete Ranken in den Fugen.', 4) });
    this.interact({ id: 'ing_blueten', pos: V3(tx, gy + H + 0.6, tz), radius: 2.6, enabled: () => !this.save.ing.blueten && this.is('fruehling'), label: () => 'Blüten pflücken', action: () => this.takeIngredient('blueten') });
    // Schaukelpferd, Eisenbahn, Nachttisch mit Sternenlampe
    const hx = N.x - 6, hz = N.z + 6, hy = gy;
    const horse = this.dyn(new THREE.Group()); horse.position.set(hx, hy, hz); this.add(horse);
    const rock = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.08, 6, 20, Math.PI * 0.7), this.mats.wood); rock.rotation.z = Math.PI + Math.PI * 0.15; rock.position.y = 1.25; horse.add(rock);
    const hb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 1.4), M.toy[4]); hb.position.y = 0.9; horse.add(hb);
    const hh = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.7, 0.45), M.toy[4]); hh.position.set(0, 1.35, 0.65); hh.rotation.x = 0.3; horse.add(hh);
    this.updaters.push((dt, t) => { horse.rotation.x = Math.sin(t * 1.6) * 0.12 * (0.4 + this.autumn); });
    const ring = this.mesh(new THREE.TorusGeometry(3, 0.06, 4, 48), this.mats.iron, { shadow: false }); ring.rotation.x = Math.PI / 2; ring.position.set(N.x + 1, gy + 0.08, N.z + 6);
    const train = this.dyn(new THREE.Group()); this.add(train);
    for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.35, 0.7), M.toy[k]); c.userData.k = k; train.add(c); }
    this.updaters.push((dt, t) => train.children.forEach(c => { const a = t * 0.5 - c.userData.k * 0.26; c.position.set(N.x + 1 + Math.cos(a) * 3, gy + 0.25, N.z + 6 + Math.sin(a) * 3); c.rotation.y = -a; }));
    const SL = R5.starLamp, sly = this.ground(SL.x, SL.z);
    this.bx(SL.x, SL.z, 0.7, 0.7, sly, sly + 0.7, this.mats.wood, { coll: 'wood' });
    const sl = this.mesh(new THREE.IcosahedronGeometry(0.3, 1), new THREE.MeshStandardMaterial({ color: 0x1a2a5a, emissive: 0xffe0a0, emissiveIntensity: 1.2, roughness: 0.4 })); sl.position.set(SL.x, sly + 1.0, SL.z);
    this.interact({ id: 'starlamp', pos: V3(SL.x, sly + 1, SL.z), radius: 2.4, label: () => 'Sternenlampe', action: gm => gm.starStone(this) });
    this.light(V3(SL.x, sly + 1.4, SL.z), 0xffe0a0, () => 2, 8);
    this.seasonDoor({ x: N.x - 10, z: N.z + 8, yaw: Math.atan2(-8, -2), season: 'fruehling' });
    this.marker({ id: 'nursery', x: N.x, z: N.z, color: '#f2c94c', name: 'Kinderzimmer' });
  }

  // ================================================================ Dachboden im Regen
  buildAttic() {
    const A = R5.attic, gy = this.ground(A.x, A.z), M = this.M;
    this.atticY = gy;
    const ridge = gy + 11, x0 = A.x - 10, x1 = A.x + 10, zr = A.z, zs = A.z + 9, zn = A.z - 9;
    this.ridgeY = ridge;
    const fl = this.mesh(new THREE.PlaneGeometry(20, 18), M.board, { shadow: false }); fl.rotation.x = -Math.PI / 2; fl.position.set(A.x, gy + 0.04, A.z);
    // Dachflächen (begehbar), mit fehlenden Ziegeln
    const slant = Math.hypot(9, 11), ang = Math.atan2(11, 9);
    M.roofTiles.map.repeat.set(5, 4);
    for (const sd of [1, -1]) {
      const th = Math.atan2(-sd * 9, 11);
      const m = this.mesh(new THREE.PlaneGeometry(20, slant, 1, 1), M.roofTiles);
      m.position.set(A.x, gy + 0.25 + 5.375, zr + sd * 4.5); m.rotation.x = th;
      // Rampe: vom Traufrand hinauf zum First
      const ez = zr + sd * 9;
      this.colliders.push({ type: 'ramp', x: A.x, z: (ez + zr) / 2, hx: 10, hz: 4.5, yA: gy + 0.25, yB: ridge, yaw: sd > 0 ? Math.PI : 0, mat: 'wood' });
    }
    // Sparren innen, Firstbalken (begehbar)
    const raft = [];
    for (let x = x0; x <= x1 + 0.01; x += 2.5) for (const sd of [1, -1]) {
      const th = Math.atan2(-sd * 9, 11), gg = new THREE.BoxGeometry(0.18, slant, 0.18); gg.rotateX(th);
      gg.translate(x, gy + 0.25 + 5.375 + Math.sin(th) * 0.15 * sd, zr + sd * 4.5 - Math.cos(th) * 0.15 * sd); raft.push(gg);
    }
    this.mesh(mergeGeometries(raft), this.mats.woodDark);
    this.bx(A.x, zr, 20.4, 0.35, ridge - 0.3, ridge + 0.05, this.mats.woodDark, { solid: false });
    void ang;
    // Westgiebel mit rundem Fenster
    const gs = new THREE.Shape(); gs.moveTo(-9, 0); gs.lineTo(9, 0); gs.lineTo(0, 11); gs.lineTo(-9, 0);
    const hole = new THREE.Path(); hole.absarc(0, 6, 1.2, 0, TAU, true); gs.holes.push(hole);
    const gm = this.mesh(new THREE.ExtrudeGeometry(gs, { depth: 0.3, bevelEnabled: false }), this.mats.brick); gm.rotation.y = Math.PI / 2; gm.position.set(x0 - 0.1, gy, zr);
    this.box(x0, zr, 0.2, 9, gy, gy + 3, 0, 'stone');
    // Kram: Truhe, Kisten, Schneiderpuppe, Schaukelstuhl, Fotoalbum
    const tr = this.bx(A.x - 5, A.z - 2.5, 1.8, 1.0, gy, gy + 0.9, this.mats.wood, { coll: 'wood' }); void tr;
    const lidT = this.mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.8, 10, 1, false, 0, Math.PI), this.mats.wood); lidT.rotation.z = Math.PI / 2; lidT.position.set(A.x - 5, gy + 0.9, A.z - 2.5);
    this.trunk = { x: A.x - 5, z: A.z - 2.5, y: gy + 0.9 };
    for (const [x, z, s] of [[A.x + 4, A.z - 4, 1.0], [A.x + 5.2, A.z - 3.2, 0.7], [A.x + 4.6, A.z - 4.2, 0.5], [A.x - 7, A.z + 3, 0.9], [A.x + 6, A.z + 4, 0.8]]) this.bx(x, z, s, s, gy, gy + s, M.chair, { coll: 'wood' });
    this.album = { x: A.x + 4, z: A.z - 4, y: gy + 1.0 };
    const form = this.mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.9, 10), M.cloth); form.position.set(A.x - 3, gy + 1.3, A.z + 4);
    const fpost = this.mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), this.mats.woodDark); fpost.position.set(A.x - 3, gy + 0.45, A.z + 4);
    this.bx(A.x + 2, A.z + 3, 0.8, 0.8, gy, gy + 0.5, M.chair, { coll: 'wood' });
    this.light(V3(A.x, gy + 3.5, A.z), 0xc8d8ff, () => 1.5, 14);
    // Herbsttür unter dem Dach
    this.seasonDoor({ x: A.x - 1, z: A.z + 4.5, yaw: 0, season: 'herbst' });
    // Truhe: Brief nach dem Behalten
    this.interact({ id: 'trunk_letter', pos: V3(this.trunk.x, gy + 1, this.trunk.z), radius: 2.2, enabled: () => this.game.save.data.decisions.r5 === 'keep' && !this.game.save.data.letters.r5l2,
      label: () => 'Die Truhe öffnen', action: gm => { gm.audio.play('drawer'); gm.takeLetter('r5l2'); } });
    this.marker({ id: 'attic', x: A.x, z: A.z, color: '#a8b8d8', name: 'Dachboden' });
  }

  // ================================================================ Schornsteininsel (Winter) und Apfelinsel (Herbst)
  buildChimney() {
    const C = R5.chimney, gy = this.ground(C.x, C.z), M = this.M;
    this.chimneyY = gy;
    this.bx(C.x, C.z, 2.2, 2.2, gy - 1, gy + 9, M.chimney, { coll: 'stone' });
    const cap = this.mesh(new THREE.BoxGeometry(2.8, 0.3, 2.8), M.chimney); cap.position.set(C.x, gy + 9.15, C.z);
    // Rauch: im Winter dichter
    const smoke = [];
    for (let k = 0; k < 6; k++) { const s = this.sprite(V3(C.x, gy + 10, C.z), 2, 0xc8c8d0, 0.25); s.material.blending = THREE.NormalBlending; smoke.push(s); }
    this.updaters.push((dt, t) => smoke.forEach((s, k) => { const ph = (t * 0.25 + k / 6) % 1; s.position.set(C.x + ph * 4 * this.game.windDir.x, gy + 9.5 + ph * 8, C.z + ph * 4 * this.game.windDir.y); s.scale.setScalar(1.5 + ph * 5); s.material.opacity = (1 - ph) * (0.15 + 0.25 * this.sw.winter); }));
    // Bank mit sauberem Schnee
    const bx = C.x + 3.5, bz = C.z + 2.5;
    this.bx(bx, bz, 2.4, 0.6, gy, gy + 0.5, this.mats.wood, { coll: 'wood' });
    const drift = this.dyn(this.mesh(new THREE.SphereGeometry(1, 14, 8, 0, TAU, 0, Math.PI / 2), this.M.snow)); drift.scale.set(1.1, 0.35, 0.3); drift.position.set(bx, gy + 0.5, bz);
    this.toggles.push((dt, t, sw) => { drift.visible = sw.winter > 0.05; drift.scale.set(1.1 * Math.max(0.05, sw.winter), 0.35 * Math.max(0.05, sw.winter), 0.3); });
    this.interact({ id: 'ing_schnee', pos: V3(bx, gy + 1, bz), radius: 2.4, enabled: () => !this.save.ing.schnee && this.is('winter'), label: () => 'Sauberen Schnee einsammeln', action: () => this.takeIngredient('schnee') });
    this.backDoor(C.x - 3.5, C.z + 3, Math.atan2(5, 2));
  }
  buildApple() {
    const A = R5.apple;
    this.appleTree = this.seasonTree(A.x + 1, A.z - 1, { size: 1.0, fruit: 18, fruitMat: this.M.apple, fruitSeason: 'herbst' });
    const t = this.appleTree;
    this.appleTop = t.gy;
    this.interact({ id: 'ing_aepfel', pos: V3(A.x + 1, t.gy + 1.2, A.z - 1), radius: 3.4, enabled: () => !this.save.ing.aepfel && this.is('herbst'), label: () => 'Äpfel pflücken', action: () => this.takeIngredient('aepfel') });
    this.backDoor(A.x - 3, A.z + 4, Math.atan2(-3, 4));
    this.marker({ id: 'apple', x: A.x, z: A.z, color: '#d06040', name: 'Apfelinsel', when: () => this.game.mapView.isRevealed(A.x, A.z) });
  }
  takeIngredient(k) {
    const g = this.game, S = this.save, q = g.quests;
    if (!q.reached('r5_main', 'ingredients')) {
      g.toast(ING[k], { kirschen: 'Dunkel und reif. Die sind für jemanden gedacht.', schnee: 'Ganz sauber. Der wäre gut für einen Zuckerguss. Für wen auch immer.', aepfel: 'Rotbackig. Für einen Kuchen gewachsen.', blueten: 'Zum Verzieren, sagen sie. Wer feiert hier?' }[k], 4);
      return;
    }
    S.ing[k] = true;
    g.audio.play('pickup');
    const n = Object.keys(S.ing).filter(x => S.ing[x]).length;
    g.toast(ING[k], n < 4 ? `${n} von 4 Zutaten. ${{ kirschen: 'Aus dem Sommer.', schnee: 'Aus dem Winter.', aepfel: 'Aus dem Herbst.', blueten: 'Aus dem Frühling.' }[k]}` : 'Alle vier Zutaten. Zurück in die Küche zur Geburtstagstafel.', 5);
    if (n >= 4 && q.at('r5_main', 'ingredients')) q.set('r5_main', 'cake', true);
    g.persist();
  }

  // ================================================================ Der endlose Gartenschlauch
  buildHose() {
    const S = this.save, M = this.M;
    const pts = R5.hose.map(([x, z]) => { const gy = this.ground(x, z); return V3(x, Math.max(gy, 0.12) + 0.12, z); });
    const curve = new THREE.CatmullRomCurve3(pts);
    const n = 400, sp = curve.getSpacedPoints(n);
    for (const p of sp) { const gy = this.ground(p.x, p.z); p.y = Math.max(gy, 0.12) + 0.12; }
    const tube = this.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sp), n, 0.07, 6), M.hose, { shadow: false });
    void tube;
    this.knots = [2, 5, 8].map((i, k) => {
      const p = pts[i];
      const m = this.dyn(this.mesh(new THREE.TorusKnotGeometry(0.2, 0.07, 32, 6), M.hose)); m.position.set(p.x, p.y + 0.15, p.z);
      this.updaters.push((dt, t) => { m.visible = !S.knots[k]; m.rotation.y = t * 0.3; });
      this.interact({ id: 'knot' + k, pos: V3(p.x, p.y + 0.6, p.z), radius: 2.0, enabled: () => !S.knots[k] && this.game.quests.active('r5_hose'),
        label: () => 'Knick aus dem Schlauch ziehen', action: gm => {
          S.knots[k] = true; gm.audio.play('rustle');
          const c = Object.keys(S.knots).length;
          gm.toast('Knick raus.', c < 3 ? `${c} von 3. Der Schlauch zuckt.` : 'Alle drei. Zurück zum Nachbarn auf dem Deich.', 4);
          if (c >= 3) gm.quests.set('r5_hose', 'back', true);
          gm.persist();
        } });
      return { p, m };
    });
    // Sprühregen am Ende, wenn das Wasser ankommt
    const end = pts[pts.length - 1];
    const N = 160, pos = new Float32Array(N * 3), ph = new Float32Array(N);
    for (let i = 0; i < N; i++) { ph[i] = Math.random(); pos.set([Math.random() - 0.5, 0, Math.random() - 0.5], i * 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uOn: { value: 0 } },
      vertexShader: 'attribute float aPh; uniform float uTime; varying float vA; void main(){ float t = fract(uTime * 0.9 + aPh); vec3 p = vec3(position.x * 2.2 * t, 2.4 * t - 3.0 * t * t, position.z * 2.2 * t); vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = 120.0 / -mv.z; gl_Position = projectionMatrix * mv; vA = 1.0 - t; }',
      fragmentShader: 'uniform float uOn; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(0.75, 0.88, 1.0, vA * uOn * 0.7); }' });
    const spray = new THREE.Points(geo, mat); spray.position.copy(end); spray.frustumCulled = false; this.add(this.dyn(spray)); this.disposables.push(spray);
    this.hoseOn = this.game.quests.done('r5_hose');
    this.updaters.push((dt, t) => { mat.uniforms.uTime.value = t; mat.uniforms.uOn.value = damp(mat.uniforms.uOn.value, this.hoseOn ? 1 : 0, 2, dt); spray.visible = mat.uniforms.uOn.value > 0.01; });
  }
  hoseFlow(on) { this.hoseOn = on; this.game.audio.play('inkFill'); }

  // ================================================================ Laubwirbel (Aufwind im Herbst)
  buildUpdrafts() {
    const U = R5.updrafts, per = 90, N = U.length * per;
    const pos = new Float32Array(N * 3), ph = new Float32Array(N);
    U.forEach((u, k) => { for (let i = 0; i < per; i++) { const j = k * per + i; pos.set([u.x, 0, u.z], j * 3); ph[j] = Math.random(); } });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uA: { value: 0 }, uScale: { value: 600 } },
      vertexShader: `attribute float aPh; uniform float uTime, uScale; varying float vA; varying vec3 vC;
        void main(){ float t = fract(uTime * 0.12 + aPh); float a = aPh * 60.0 + uTime * (1.5 + aPh); float r = 1.2 + 5.0 * t;
          vec3 p = position + vec3(cos(a) * r, 1.0 + t * 26.0, sin(a) * r);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = min(uScale * 0.18 / -mv.z, 20.0); gl_Position = projectionMatrix * mv;
          vA = sin(t * 3.14159); vC = mix(vec3(0.85, 0.32, 0.08), vec3(0.95, 0.68, 0.18), fract(aPh * 7.0)); }`,
      fragmentShader: 'uniform float uA; varying float vA; varying vec3 vC; void main(){ vec2 q = gl_PointCoord - 0.5; if (abs(q.x) + abs(q.y) * 1.6 > 0.48) discard; gl_FragColor = vec4(vC, vA * uA); }' });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; this.add(this.dyn(pts)); this.disposables.push(pts);
    this.updaters.push((dt, t) => { mat.uniforms.uTime.value = t; mat.uniforms.uA.value = this.autumn; mat.uniforms.uScale.value = innerHeight * this.game.pipeline.pixelRatio; pts.visible = this.autumn > 0.02; });
  }

  // ================================================================ Bewohner
  buildResidents() {
    const g = this.game, S = this.save, K = R5.kitchen;
    // Wetterhahn: spricht von der Terrasse aus
    const F = R5.facade, dummy = { root: new THREE.Group() };
    this.cockNpc = new NPC(this, { id: 'wetterhahn', name: 'dem Wetterhahn', model: dummy, x: F.x, z: F.z + 1.2, voice: 'high', radius: 4.2, talk: (gg, n) => gg.talk('wetterhahn', n) });
    this.cockNpc.pos.y = this.terraceY + 0.6;
    // Anke: an der Tafel, später in Verstecken
    const am = ankeModel();
    this.anke = new NPC(this, { id: 'anke', name: 'Anke', model: am, x: K.x - 1.5, z: K.z + 2.2, yaw: Math.PI, voice: 'high', radius: 2.6, talk: (gg, n) => gg.talk('anke', n) });
    this.ankeHome = this.anke.pos.clone();
    if (g.quests.active('r5_hide')) this.placeAnke();
    this.updaters.push((dt, t, cam, pl) => {
      if (!g.quests.active('r5_hide') || g.state !== 'play') return;
      if (Math.hypot(pl.position.x - this.anke.pos.x, pl.position.z - this.anke.pos.z) < 3.0 && Math.abs(pl.position.y - this.anke.pos.y) < 3) this.foundAnke();
    });
    // Pfützenhund
    const dm = puddleDogModel(), DH = { x: -98, z: 4 };
    this.dog = new NPC(this, { id: 'hund', name: 'dem Pfützenhund', model: dm, x: DH.x, z: DH.z, yaw: 0.5, voice: 'low', radius: 2.6, talk: (gg, n) => gg.talk('hund', n) });
    this.dogHome = this.dog.pos.clone();
    if (S.dog === 'home') this.dog.pos.set(R5.attic.x + 4, this.atticY, R5.attic.z + 1);
    this.dog.extra = (dt, t) => { dm.tail.rotation.z = Math.sin(t * 9) * 0.6; dm.pool.scale.set(1 + Math.sin(t * 3) * 0.04, 1.35, 1); };
    this.updaters.push((dt, t) => {
      const d = this.dog;
      const size = S.dog === 'home' ? 1.2 : d.follow ? 0.85 - 0.25 * this.sw.sommer : 0.9 - 0.3 * this.sw.sommer;
      dm.root.scale.setScalar(Math.max(0.3, size));
      if (!d.follow) return;
      if (this.is('sommer')) {
        d.follow = null; d.trail = []; d.pos.copy(this.dogHome);
        g.toast('Der Pfützenhund ist ausgetrocknet.', 'Im Sommer verdunstet er. Er ist zurück im Wohnzimmergarten und füllt sich langsam wieder. In einer anderen Jahreszeit hält er durch.', 7);
        return;
      }
      const A = R5.attic;
      if (Math.hypot(d.pos.x - A.x, d.pos.z - A.z) < 12 && d.pos.y > this.atticY - 1) {
        d.follow = null; S.dog = 'home';
        g.quests.finish('r5_dog');
        g.save.data.sand += 8;
        g.audio.play('bark');
        g.toast('Der Pfützenhund ist im Regen.', 'Er legt sich unter das Loch im Dach und wird groß. Schlafsand +8', 6);
        g.persist();
      } else if (t > (this._barkT || 0)) { this._barkT = t + 6 + Math.random() * 6; g.audio.play('bark'); }
    });
    // Nachbar mit dem Gartenschlauch
    const N = R5.neighbour;
    this.neighbour = new NPC(this, { id: 'nachbar', name: 'dem Nachbarn', model: neighbourModel(), x: N.x, z: N.z, yaw: -Math.PI / 2, voice: 'mid', talk: (gg, n) => gg.talk('nachbar', n) });
    // Radiererin: erscheint, wenn die Torte steht
    const gm = girlModel();
    this.girl = new NPC(this, { id: 'radiererin', name: 'der Radiererin', model: gm, x: CHASE[0][0], z: CHASE[0][1], voice: 'high', radius: 3.0, talk: (gg, n) => gg.talk('radiererin_r5', n) });
    this.girlModel = gm;
    this.chase = { i: 0, wait: 0 };
    const q = g.quests;
    const showGirl = () => q.reached('r5_main', 'chase');
    this.girl.hidden = !showGirl();
    this.girl.enabled = () => q.reached('r5_main', 'decision');
    if (q.reached('r5_main', 'decision')) { const L = CHASE[CHASE.length - 1]; this.chase.i = CHASE.length - 1; this.girl.pos.set(L[0], this.ridgeY, L[1]); }
    else if (q.at('r5_main', 'chase')) this.girl.pos.set(CHASE[0][0], this.table.top, CHASE[0][1]);
    if (g.save.data.decisions.r5 || q.reached('r5_main', 'candles')) { this.revealed = true; gm.hood.visible = false; }
    gm.eraser.rotation.z = 1.2;
    this.updaters.push((dt, t, cam, pl) => this.updateChase(dt, t, pl));
    // Die alte Dame
    const L = R5.lady;
    const lady = humanoid({ coat: 0x7a8a9a, dress: true, dressColor: 0x6a7a8a, head: 'round', hat: 'scarf', hunch: 0.25, scale: 0.94 });
    this.lady = new NPC(this, { id: 'dame', name: 'der alten Dame', model: lady, x: L.x, z: L.z, yaw: -Math.PI / 2, anim: 'map', voice: 'high', talk: (gg, n) => gg.talk('dame_r5', n) });
    this.lady.enabled = () => !g.quests.done('r5_lady');
    this.lady.hidden = g.quests.done('r5_lady');
    this.updaters.push(() => {
      if (!this.lady.follow || g.state !== 'play') return;
      const ps = this.pier.start;
      if (Math.hypot(this.lady.pos.x - ps.x, this.lady.pos.z - ps.z) < 9) g.ladyArrived(this);
    });
  }
  // Verstecken
  startHide() { const S = this.save; S.hide = 0; this.game.quests.start('r5_hide'); this.placeAnke(); this.game.audio.play('giggle'); this.game.toast('Verstecken.', 'Anke ist weg. Sie versteckt sich nur in Zimmern. Und auf dem Deich, das zählt auch.', 5); }
  placeAnke() {
    const H = HIDE[this.save.hide % HIDE.length];
    this.anke.pos.set(H.x, this.ground(H.x, H.z), H.z);
    if (this.atticY && Math.hypot(H.x - R5.attic.x, H.z - R5.attic.z) < 14) this.anke.pos.y = this.atticY;
    this.anke.baseYaw = this.anke.yaw = Math.random() * TAU;
  }
  foundAnke() {
    const g = this.game, S = this.save;
    if (this._foundLock && g.time < this._foundLock) return;
    this._foundLock = g.time + 0.3;
    const H = HIDE[S.hide % HIDE.length];
    S.hide++;
    g.audio.play('giggle');
    if (S.hide >= HIDE.length) {
      g.quests.finish('r5_hide');
      g.save.data.sand += 10;
      this.anke.pos.copy(this.ankeHome);
      g.toast(`Gefunden, ${H.where}!`, 'Fünfmal. Anke rennt zurück in die Küche und will gleich noch mal. Schlafsand +10', 6);
    } else {
      g.toast(`Gefunden, ${H.where}!`, `${S.hide} von 5. Anke kichert und ist schon wieder weg.`, 4);
      this.placeAnke();
    }
    g.persist();
  }
  // Die Radiererin läuft voraus und wartet, wenn man zurückfällt
  updateChase(dt, t, pl) {
    const g = this.game, q = g.quests, girl = this.girl, gm = this.girlModel;
    if (this.girlAt && g.time > this.girlAt) { this.girlAt = 0; this.girlArrives(); }
    if (this.girlAt) return;
    if (girl.hidden && q.reached('r5_main', 'chase')) girl.hidden = false;
    if (girl.hidden) return;
    gm.eraser.rotation.z = 1.2 + Math.sin(t * 1.3) * 0.15;
    if (!q.at('r5_main', 'chase')) return;
    const C = this.chase, last = CHASE.length - 1;
    const p = girl.pos, pp = pl.position;
    const dPl = Math.hypot(pp.x - p.x, pp.z - p.z) + Math.abs(pp.y - p.y) * 0.5;
    if (C.i < last) {
      const nx = CHASE[C.i + 1], dNext = Math.hypot(pp.x - nx[0], pp.z - nx[1]);
      if (dPl < 13 || dNext < 13 || C.running) {
        C.running = true;
        const n = CHASE[C.i + 1], dx = n[0] - p.x, dz = n[1] - p.z, d = Math.hypot(dx, dz);
        const sp = 6.2 * dt;
        if (d < sp) { p.x = n[0]; p.z = n[1]; C.i++; C.running = false; }
        else { p.x += dx / d * sp; p.z += dz / d * sp; }
        p.y = this.collision.ground(p.x, p.z, p.y + 1.2).y;
        girl.fixedYaw = true; girl.yaw = Math.atan2(dx, dz);
        const s = Math.sin(t * 12); gm.legs[0].rotation.x = s * 0.7; gm.legs[1].rotation.x = -s * 0.7; gm.arms[0].sh.rotation.x = -s * 0.5;
      } else {
        girl.fixedYaw = false;
        gm.legs[0].rotation.x = gm.legs[1].rotation.x = 0;
        if (t > (C.tease || 0) && dPl < 30) { C.tease = t + 7; g.audio.play('giggle'); }
      }
      return;
    }
    // Auf dem First angekommen: warten, bis man oben ist
    girl.fixedYaw = false;
    if (dPl < 5 && pp.y > this.ridgeY - 3 && pl.onGround && g.state === 'play') {
      q.set('r5_main', 'decision', true);
      g.persist();
      this.revealCine();
    }
  }
  revealHood() { this.revealed = true; this.girlModel.hood.visible = false; this.game.audio.play('paper'); }
  revealCine() {
    const g = this.game, p = this.girl.pos;
    g.player.frozen = true; g.state = 'cine'; g.hud.show(false);
    const c = V3(p.x, p.y + 1.0, p.z);
    let done = false;
    g.cameraRig.play(4, k => {
      if (k > 0.55 && !done) { done = true; this.revealHood(); }
      this.girl.yaw = Math.atan2(g.player.position.x - p.x, g.player.position.z - p.z);
      return { pos: c.clone().add(V3(Math.sin(this.girl.yaw) * (2.2 - k * 0.8), 0.3 - k * 0.2, Math.cos(this.girl.yaw) * (2.2 - k * 0.8))), look: c };
    }, () => {
      g.player.frozen = false; g.state = 'play'; g.hud.show(true);
      g.cameraRig.target.copy(g.player.position).y += 1.5;
      g.talk('radiererin_r5', this.girl);
    });
  }
  lampBack() { this.save.lamp = 'back'; this.game.audio.play('shard'); this.game.persist(); }

  // ================================================================ Sammelsachen
  buildCollectibles() {
    const g = this.game, S = this.save, T = this.table;
    const at = f => {
      if (f.at === 'table') return { x: T.x + 4.5, z: T.z - 0.3, y: T.top + 0.02 };
      if (f.at === 'dresser') return { ...this.dresser };
      if (f.at === 'bed') return { ...this.bedSpot };
      if (f.at === 'riverbed') return { ...this.riverbed };
      if (f.at === 'album') return { ...this.album };
      if (f.at === 'terrace') return { x: R5.facade.x - 5, z: R5.facade.z + 2, y: this.terraceY };
      if (f.at === 'cherry') return { x: R5.cherry.x + 3, z: R5.cherry.z + 3, y: undefined };
      if (f.at === 'shed') return { x: R5.neighbour.x - 7, z: R5.neighbour.z - 1.4, y: undefined };
      if (f.at === 'shelf') return { ...this.shelfTop };
      if (f.at === 'chimney') return { x: R5.chimney.x + 2, z: R5.chimney.z - 3, y: undefined };
      if (f.at === 'apple') return { x: R5.apple.x - 2, z: R5.apple.z - 3, y: this.appleTop };
      return { x: f.x, z: f.z, y: undefined };
    };
    for (const f of R5_FINDS) {
      const p = at(f);
      const hidden = f.at === 'riverbed' ? () => !this.is('sommer') : undefined;
      buildItem(this, { id: f.id, x: p.x, z: p.z, y: p.y, shape: f.shape, label: f.name + ' aufheben', taken: () => !!S.finds[f.id], hidden, onTake: gm => gm.takeFind(this, f) });
      this.finds.push({ id: f.id, x: p.x, z: p.z });
    }
    // Briefe: Schublade in der Küche (r5l1); r5l2 nach der Entscheidung (Truhe oder grauer Schuppen)
    const sh = this.shed;
    buildItem(this, { id: 'r5l2_shed', x: sh.x, z: sh.z, y: sh.y, shape: 'letter', glow: 0xffe0b0, label: 'Brief aufheben', kind: 'letter',
      taken: () => !!g.save.data.letters.r5l2, hidden: () => g.save.data.decisions.r5 !== 'release', onTake: gm => gm.takeLetter('r5l2') });
    buildSand(this, { id: 'shed', x: sh.x + 1, z: sh.z + 0.6, amount: 6 });
    // Nachtrand-Spur am Ende der endlosen Tafel
    const E = this.tableEnd;
    buildItem(this, { id: 'trace_r5', x: E.x, z: E.z, y: E.y + 0.02, shape: 'button', glow: 0xffd8a0, label: 'Zuckerwürfel aufheben', kind: 'trace', taken: () => !!g.save.data.traces.r5, onTake: gm => gm.takeTrace('r5') });
    // Schlafsand
    const sand = [[30, 126], [-62, 136], [-118, 142], [92, 118], [-8, 36], [15, 44], [-98, 28], [-120, 32], [96, 6], [112, 24], [-4, -106], [6, -93], [-152, 84], [-114, -86]];
    sand.forEach(([x, z], i) => buildSand(this, { id: 's' + i, x, z, amount: 3 }));
  }

  // ================================================================ Geheimnisse für spätere Werkzeuge
  buildSecrets() {
    const K = R5.kitchen, gy = this.kitchenY;
    const hatch = this.mesh(new THREE.BoxGeometry(1.4, 0.05, 1.4), this.mats.woodDark, { shadow: false }); hatch.position.set(K.x + 6, gy + 0.05, K.z - 8);
    buildSecret(this, { id: 'kellerluke', x: K.x + 6, z: K.z - 8, tool: 'lantern', name: 'Luke im Küchenboden', text: 'Darunter ist es stockdunkel. Es riecht nach Äpfeln und Kohlen, und ganz unten tickt eine Uhr.' });
    for (const [x, z] of [[-150, 132], [-158, 91]]) { const py = this.ground(x, z); const post = this.mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.2, 8), this.mats.woodDark); post.position.set(x, py + 1.1, z); const ring = this.mesh(new THREE.TorusGeometry(0.3, 0.05, 6, 14), this.mats.iron); ring.position.set(x, py + 2.0, z); }
    buildSecret(this, { id: 'deichpfahl', x: -150, z: 132, tool: 'thread', name: 'Pfahl mit Ring', text: 'Drüben auf der Kirschinsel steht derselbe Pfahl. Mit einem Faden dazwischen bräuchte man keine Jahreszeit.' });
    const A = R5.attic, ay = this.atticY;
    const patch = this.mesh(new THREE.PlaneGeometry(2.2, 2.2), this.M.grey, { shadow: false }); patch.position.set(A.x - 9.6, ay + 1.6, A.z + 3); patch.rotation.y = Math.PI / 2;
    buildSecret(this, { id: 'grauer_giebel', x: A.x - 8.5, z: A.z + 3, y: ay, tool: 'eraser', name: 'Grauer Fleck am Giebel', text: 'Eine graue Stelle in der Backsteinwand, wie übermalt. Dahinter knistert Papier.' });
  }

  // ================================================================ Vermessung
  buildSurveys() {
    const F = R5.facade, A = R5.attic, ps = this.pier.end, B = this.blockPos;
    const lm = {
      hahn: { name: 'Wetterhahn', x: F.x, z: F.z, y: this.terraceY + 5 },
      first: { name: 'Dachfirst', x: A.x, z: A.z, y: this.ridgeY + 1 },
      turm: { name: 'Bauklotzturm', x: B.x, z: B.z, y: this.blockTop + 1 },
      schornstein: { name: 'Schornstein', x: R5.chimney.x, z: R5.chimney.z, y: this.chimneyY + 10 },
      apfel: { name: 'Apfelbaum', x: R5.apple.x, z: R5.apple.z, y: this.appleTop + 5 },
      kirsch: { name: 'Kirschbaum', x: R5.cherry.x, z: R5.cherry.z, y: this.cherryTree.top + 2 },
      boje: { name: 'Leuchtboje am Steg', x: ps.x, z: ps.z, y: this.pier.deckY + 4 },
      lampe: { name: 'Küchenlampe', x: R5.kitchen.x, z: R5.kitchen.z, y: this.kitchenY + 4.4 },
    };
    buildSurvey(this, { id: 'giebel', name: 'Terrasse am Giebel', x: F.x - 3, z: F.z + 2.2, y: this.terraceY, radius: 130, pillar: true, landmarks: [lm.boje, lm.lampe, lm.kirsch, lm.turm] });
    buildSurvey(this, { id: 'first', name: 'Dachfirst', x: A.x - 7, z: A.z, y: this.ridgeY, radius: 140, pillar: false, landmarks: [lm.schornstein, lm.apfel, lm.lampe, lm.turm] });
    buildSurvey(this, { id: 'turm', name: 'Bauklotzturm', x: B.x + 1.2, z: B.z - 1.2, y: this.blockTop, radius: 110, pillar: false, landmarks: [lm.hahn, lm.first, lm.apfel, lm.lampe] });
  }

  // ================================================================ Karte, Ereignisse
  mapOverlay(ctx, toC) {
    ctx.save();
    ctx.strokeStyle = 'rgba(140,60,40,0.7)'; ctx.lineWidth = 3;
    for (const s of R5.stairs) { const [ax, ay] = toC(s.a[0], s.a[1]), [bx, by] = toC(s.b[0], s.b[1]); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); }
    ctx.setLineDash([3, 4]); ctx.strokeStyle = 'rgba(200,120,150,0.6)';
    { const [ax, ay] = toC(...R5.blossom.from), [bx, by] = toC(...R5.blossom.to); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); }
    ctx.setLineDash([]);
    const id = this.seasons.id, [lx, ly] = toC(150, 175);
    ctx.fillStyle = SEASON_COLOR[id]; ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center'; ctx.fillText(SEASON_NAME[id], lx, ly);
    if (id === 'herbst') for (const u of R5.updrafts) { const [ux, uy] = toC(u.x, u.z); ctx.strokeStyle = 'rgba(220,120,40,0.7)'; ctx.beginPath(); ctx.arc(ux, uy, 5, 0, TAU); ctx.stroke(); }
    ctx.restore();
  }
  onEnter(first) {
    const g = this.game;
    g.audio.setTheme('r5');
    g.audio.season = this.seasons.id;
    this.seasons.apply();
    g.atmos.envHour = -99;
    void first;
  }
  dispose() {
    document.getElementById('seasonFlash')?.remove();
    if (this.hourBefore != null) { this.game.hour = this.hourBefore; this.game.atmos.envHour = -99; }
    super.dispose();
  }
}
