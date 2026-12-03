// Region 4 – Die Papierwüste. Dünen aus gefalteten Bögen, Sand aus Konfetti, Hitzeflimmern.
// Traumregel: Die Wüste ist eine Karte. Was man an einer Druckstelle stempelt (Brücke, Treppe, Laterne), entsteht dort.
// Der Wind schreibt Koordinaten in die Dünen. Planquadrate: Buchstaben A–H von Westen nach Osten, Zahlen 1–8 von Norden nach Süden.
// Hauptweg: Stempelsatz vom Landvermesser-Geist, Treppe auf den Atlas-Turm und vermessen, Brücke über den Canyon an der richtigen Stelle,
// im Nadelfeld die Stelle finden, an der alle Nadeln in einer Linie zeigen (Tor im Sand), Karawane einholen,
// in der Druckerei der Oase die fehlende Insel auf Ilses erste Seekarte stempeln.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Region, V3 } from './region.js';
import { R4 } from './layouts.js';
import { buildPier, buildBeacon, buildSurvey, buildLadder, buildItem, buildSand, buildSecret, buildHouse, updateWindows, buildGlideTarget } from './kit.js';
import { NPC, humanoid, surveyorGhostModel, devilModel, printerModel, camelModel } from '../actors/npc.js';
import { R4_FINDS, R4_ERRATA } from '../data/texts.js';
import { buildPrintSpot } from '../systems/stamp.js';
import { rng, clamp, damp, lerp, smoothstep, smoothPath, wrapAngle, dampAngle } from '../core/math.js';
import { skyUniforms } from '../world/sky.js';
import * as TX from '../world/textures.js';

let MATS4 = null, TEX4 = null;
const TAU = Math.PI * 2;
const COLS = 'ABCDEFGH';
export const gridLabel = (x, z) => COLS[clamp(Math.floor((x + 200) / 50), 0, 7)] + (clamp(Math.floor((z + 200) / 50), 0, 7) + 1);

export class Papierwueste extends Region {
  constructor(game) { super(game, R4); this.music = 'r4'; }

  terrainTex() {
    if (!TEX4) { const t = TX.makePaperDesertTextures(); TX.applyAnisotropy([t.sand, t.rock, t.path], this.game.pipeline.renderer); TEX4 = { ...this.game.tex, ...t }; }
    return TEX4;
  }
  // Papier ist zu glatt zum Klettern
  noClimb() {
    if (!this._climbToast) { this._climbToast = true; this.game.toast('Papier ist zu glatt.', 'An Seiten und Dünen findet man keinen Halt. Hier hilft nur, was man stempelt.', 4); }
    return true;
  }
  canyonZ(x) { const P = R4.canyons[0].pts; for (let k = 0; k < P.length - 1; k++) if (x >= P[k][0] && x <= P[k + 1][0]) return lerp(P[k][1], P[k + 1][1], (x - P[k][0]) / (P[k + 1][0] - P[k][0])); return 34; }

  mats4() {
    if (MATS4) return MATS4;
    const g = this.game;
    MATS4 = {
      paper: new THREE.MeshStandardMaterial({ color: 0xf0e8d6, roughness: 0.95 }),
      paperFold: new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.95, flatShading: true, side: THREE.DoubleSide }),
      kraft: new THREE.MeshStandardMaterial({ color: 0xb89a6a, roughness: 0.95 }),
      ink: new THREE.MeshStandardMaterial({ color: 0x15132a, roughness: 0.25, metalness: 0.2, emissive: 0x201c40, emissiveIntensity: 0.4 }),
      needleRed: new THREE.MeshStandardMaterial({ color: 0xb83a2a, roughness: 0.45, metalness: 0.2, emissive: 0xff5030, emissiveIntensity: 0 }),
      needleWhite: new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: 0.45, metalness: 0.2, emissive: 0xffe0a0, emissiveIntensity: 0 }),
      quill: new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.5 }),
      vane: new THREE.MeshStandardMaterial({ color: 0xe8e0cc, roughness: 0.8, side: THREE.DoubleSide }),
      nib: new THREE.MeshStandardMaterial({ color: 0x2a2620, roughness: 0.3, metalness: 0.9 }),
      felt: new THREE.MeshStandardMaterial({ color: 0x3a5a4a, roughness: 1 }),
      canvas: new THREE.MeshStandardMaterial({ color: 0xe0d2b0, roughness: 0.95, side: THREE.DoubleSide }),
      table: new THREE.MeshStandardMaterial({ map: g.tex.wood, color: 0xc8a878, roughness: 0.8 }),
      book: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }),
      pages: new THREE.MeshStandardMaterial({ color: 0xece2cc, roughness: 0.9 }),
    };
    return MATS4;
  }

  populate() {
    this.M4 = this.mats4();
    this.covers = [0x7a3428, 0x2c466a, 0x3a5c3c, 0x8a663a, 0x52304a, 0x6a6a7a];
    buildPier(this, R4.pier);
    this.buildCamp();
    this.buildTower();
    this.buildWind();
    this.buildCanyon();
    this.buildNeedles();
    this.buildSerai();
    this.buildCaravan();
    this.buildQuicksand();
    this.buildOasis();
    this.buildResidents();
    this.buildCollectibles();
    this.buildErrata();
    this.buildSecrets();
    this.buildDust();
    for (const b of [
      { id: 'lager', name: 'Lagerfeuer', x: 18, z: 160 }, { id: 'canyon', name: 'Canyonfeuer', x: -6, z: 66 },
      { id: 'nadel', name: 'Nadelfeuer', x: -96, z: -18 }, { id: 'oase', name: 'Oasenfeuer', x: 126, z: -68 },
    ]) buildBeacon(this, b);
    this.buildSurveys();
    this.updaters.push(() => updateWindows(this.mats));
  }

  // ================================================================ Lager des Landvermessers (Süden)
  buildCamp() {
    const C = R4.camp, gy = this.ground(C.x, C.z), M4 = this.M4;
    this.campY = gy;
    // Zelt aus Packpapier
    const tent = new THREE.ConeGeometry(3.2, 3.4, 4, 1, false); tent.rotateY(Math.PI / 4);
    const t = this.mesh(tent, new THREE.MeshStandardMaterial({ color: 0xd2c19c, roughness: 0.95, flatShading: true })); t.position.set(C.x - 4, gy + 1.7, C.z - 3);
    const flap = this.mesh(new THREE.PlaneGeometry(1.4, 1.9), new THREE.MeshStandardMaterial({ color: 0x2a2418, roughness: 1 }), { shadow: false }); flap.position.set(C.x - 4, gy + 0.95, C.z - 3 + 2.27);
    // Messwagen: Theodolit-Stativ, Klapptisch mit Karte, Tintenfass
    const tbl = this.mesh(new THREE.BoxGeometry(1.8, 0.08, 1.1), M4.table); tbl.position.set(C.x + 3, gy + 0.9, C.z + 1);
    for (const [dx, dz] of [[-0.8, -0.45], [0.8, -0.45], [-0.8, 0.45], [0.8, 0.45]]) { const l = this.mesh(new THREE.BoxGeometry(0.06, 0.9, 0.06), this.mats.woodDark); l.position.set(C.x + 3 + dx, gy + 0.45, C.z + 1 + dz); }
    const map = this.mesh(new THREE.PlaneGeometry(1.5, 0.9), this.mats.paper, { shadow: false }); map.rotation.x = -Math.PI / 2; map.position.set(C.x + 3, gy + 0.95, C.z + 1);
    this.box(C.x + 3, C.z + 1, 0.9, 0.55, gy, gy + 0.95, 0, 'wood');
    const pot = this.mesh(new THREE.CylinderGeometry(0.35, 0.42, 0.55, 14), M4.ink); pot.position.set(C.x + 5.2, gy + 0.28, C.z - 0.6);
    this.cyl(C.x + 5.2, C.z - 0.6, 0.45, gy, gy + 0.55, 'stone');
    this.interact({ id: 'ink_camp', pos: V3(C.x + 5.2, gy + 0.8, C.z - 0.6), radius: 2.0, label: () => this.G.tools.stamp ? 'Tinte nachfüllen' : 'Ein Fass voll Tinte', action: gm => { if (!gm.save.data.tools.stamp) { gm.toast('Ein Fass voll Tinte.', 'Tiefschwarz, mit einem violetten Schimmer. Wozu braucht ein Geist so viel Tinte?'); return; } if (!gm.stamps.refill('Tintenfass')) gm.toast('Der Stempelsatz ist voll.', gm.stamps.dots(), 2); } });
    // Übungs-Druckstelle: hier zeigt der Geist, wie gestempelt wird (Laterne vor dem dunklen Zelt)
    buildPrintSpot(this, {
      id: 'lager', x: C.x - 1, z: C.z - 6, label: gridLabel(C.x - 1, C.z - 6), hint: 'Das Zelt ist innen dunkel. Hier hat der Landvermesser immer eine Laterne aufgestellt.',
      allow: { lantern: { radius: 9 } },
      fail: { bridge: 'Hier gibt es nichts zu überbrücken, nur Sand. Die Brücke zerfällt zu Konfetti.', stairs: 'Eine Treppe wohin? In den Himmel? Sie zerfällt zu Konfetti.' },
      onPrint: (kind, g, anim) => { if (anim && g.quests.at('r4_main', 'geist')) g.talk('geist_lantern'); },
    });
    this.tentInside = V3(C.x - 4, gy, C.z - 3);
    this.marker({ id: 'camp', x: C.x, z: C.z, color: '#cfe0f0', name: 'Lager' });
  }

  // ================================================================ Atlas-Turm mit Bücherstapel und Treppen-Druckstelle
  buildTower() {
    const T = R4.tower, gy = this.ground(T.x, T.z), M4 = this.M4, r = rng(410);
    this.towerY = gy;
    const H = 15, Lh = 6;
    this.towerTop = gy + H; this.ledgeTop = gy + Lh;
    const geos = [], cols = [];
    // Stapel aus Atlanten: Einband (Farbe) + Seitenblock (hell), leicht gedreht
    const stack = (cx, cz, w, d, y0, y1, seed) => {
      const rr = rng(seed);
      for (let y = y0; y < y1 - 0.01;) {
        const h = Math.min(y1 - y, rr.range(0.55, 1.1));
        const ww = w + rr.range(-0.4, 0.4), dd = d + rr.range(-0.4, 0.4), rot = rr.range(-0.06, 0.06);
        const cover = new THREE.BoxGeometry(ww, h, dd); cover.rotateY(rot); cover.translate(cx, y + h / 2, cz); geos.push(cover); cols.push(this.covers[Math.floor(rr() * this.covers.length)]);
        const pg = new THREE.BoxGeometry(ww - 0.12, h * 0.8, dd + 0.02); pg.rotateY(rot); pg.translate(cx + 0.06, y + h / 2, cz); geos.push(pg); cols.push(0xece2cc);
        y += h;
      }
    };
    stack(T.x, T.z, 6, 6, gy - 0.5, gy + H, 411);
    this.box(T.x, T.z, 3.1, 3.1, gy - 1, gy + H, 0, 'wood');
    const Ld = T.ledge;
    stack(Ld.x, Ld.z, 4, 4, gy - 0.5, gy + Lh, 412);
    this.box(Ld.x, Ld.z, 2.1, 2.1, gy - 1, gy + Lh, 0, 'wood');
    // Bücherstufen nach Osten hinunter (je 1,2 m)
    for (let k = 1; k <= 4; k++) {
      const x = Ld.x + 2 + 1.6 * (k - 0.5), top = gy + Lh - 1.2 * k;
      stack(x, Ld.z, 1.6, 3, gy - 0.5, top, 420 + k);
      this.box(x, Ld.z, 0.8, 1.5, gy - 1, top, 0, 'wood');
    }
    // eine Farbe pro Vertex über ein Attribut ist teuer: stattdessen je Farbe zusammenfassen
    const byCol = new Map();
    geos.forEach((gg, i) => { const c = cols[i]; if (!byCol.has(c)) byCol.set(c, []); byCol.get(c).push(gg.toNonIndexed()); });
    for (const [c, list] of byCol) { const m = this.mesh(mergeGeometries(list), new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 })); m.name = 'atlas'; }
    void r;
    // Druckstelle auf dem Bücherstapel: Treppe hinauf auf den Turm
    buildPrintSpot(this, {
      id: 'turm', x: Ld.x, z: Ld.z, y: gy + Lh, label: gridLabel(Ld.x, Ld.z), yaw: Math.PI / 2,
      hint: 'Von hier oben bis auf den Atlas-Turm fehlt nur ein Stück Weg nach oben.',
      allow: { stairs: { to: [T.x + 3.3, gy + H, T.z], width: 2 }, lantern: { radius: 8 } },
      fail: { bridge: 'Die Brücke will waagerecht hinüber, aber der Turm ist neun Meter höher. Sie zerfällt zu Konfetti.' },
      onPrint: (kind, g, anim) => { if (anim && kind === 'stairs' && g.quests.at('r4_main', 'tower')) g.quests.set('r4_main', 'read', true); },
    });
  }

  // ================================================================ Der Wind schreibt Koordinaten in die Dünen
  buildWind() {
    const W = R4.windField, gy = this.ground(W.x, W.z);
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512;
    const c = cv.getContext('2d');
    c.clearRect(0, 0, 1024, 512);
    c.font = 'bold 420px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    // Rippel-Schrift: viele leicht versetzte Striche, wie vom Wind gezogen
    for (let k = 0; k < 9; k++) { c.fillStyle = `rgba(120,100,70,${0.08 + k * 0.03})`; c.fillText('E 6', 512 + (k - 4) * 3, 270 + (k % 3) * 2); }
    c.fillStyle = 'rgba(90,70,50,0.55)'; c.fillText('E 6', 512, 268);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -3 });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), mat); q.rotation.x = -Math.PI / 2; q.position.set(W.x, gy + 0.08, W.z); q.userData.dyn = true; q.renderOrder = 3;
    this.add(q);
    this.windLetters = { mat, cycle: 0 };
    this.updaters.push((dt, t) => {
      // 14 s lesbar, dann verweht es und wird neu geschrieben
      const ph = (t % 20) / 20;
      mat.opacity = smoothstep(0.0, 0.15, ph) * (1 - smoothstep(0.75, 0.9, ph)) * 0.95;
    });
  }

  // ================================================================ Atlas-Canyon mit vier Druckstellen am Südrand
  buildCanyon() {
    const M4 = this.M4;
    // Bücherstapel entlang beider Ränder: ein einziger Draw Call
    const r = rng(430), inst = [];
    for (let x = -196; x <= 196; x += 5.5) {
      const zc = this.canyonZ(x);
      for (const s of [-1, 1]) {
        if (r() < 0.35) continue;
        const z = zc + s * (19 + r.range(0, 4)), gy = this.ground(x, z);
        if (gy < 2.5) continue;
        const n = 1 + Math.floor(r() * 4);
        let y = gy - 0.2;
        for (let k = 0; k < n; k++) { const h = r.range(0.4, 0.9); inst.push({ x: x + r.range(-1, 1), y: y + h / 2, z, w: r.range(1.6, 2.6), h, d: r.range(1.2, 1.9), rot: r.range(-0.3, 0.3), c: this.covers[Math.floor(r() * this.covers.length)] }); y += h; }
      }
    }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M4.book, inst.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
    inst.forEach((b, i) => { q.setFromAxisAngle(V3(0, 1, 0), b.rot); m.compose(V3(b.x, b.y, b.z), q, V3(b.w, b.h, b.d)); im.setMatrixAt(i, m); im.setColorAt(i, col.set(b.c)); });
    im.castShadow = im.receiveShadow = true; im.name = 'canyonBooks'; im.userData.keep = true; this.add(im); this.disposables.push(im);
    // Klippen aus Atlanten an beiden Mündungen: der Nordrand ist vom Strand aus nicht zu erreichen
    for (const s of [-1, 1]) {
      for (let k = 0; k < 9; k++) {
        const x = s * (166 + k * 9), zc = this.canyonZ(x), z = zc - 15.5;
        const h = 18 + (k % 3) * 2;
        const b = this.mesh(new THREE.BoxGeometry(9.4, h, 6), new THREE.MeshStandardMaterial({ color: this.covers[k % this.covers.length], roughness: 0.8 })); b.position.set(x, -6 + h / 2, z - 1.5); b.rotation.y = (k % 2 ? 0.03 : -0.03);
        const pg = this.mesh(new THREE.BoxGeometry(9.5, h * 0.9, 5.4), M4.pages); pg.position.set(x, -6 + h / 2, z - 1.2);
        this.box(x, z - 1.5, 4.8, 3.2, -10, -6 + h, 0, 'wood');
      }
    }
    // Bücherpfeiler an der Südwand: oben in Randhöhe, damit eine Treppe sauber an- und ablegt
    const fl0 = R4.canyons[0].floor;
    const pillar = (x) => {
      const zc = this.canyonZ(x), rim = this.ground(x, zc + 21), z0 = zc + 11, z1 = zc + 21;
      const b = this.mesh(new THREE.BoxGeometry(4, rim - fl0 + 1, z1 - z0), new THREE.MeshStandardMaterial({ color: this.covers[Math.abs(Math.round(x)) % this.covers.length], roughness: 0.8 }));
      b.position.set(x, (rim + fl0 - 1) / 2, (z0 + z1) / 2);
      const pg = this.mesh(new THREE.BoxGeometry(4.1, rim - fl0 - 0.2, z1 - z0 - 0.4), M4.pages); pg.position.set(x, (rim + fl0 - 1) / 2, (z0 + z1) / 2);
      this.box(x, (z0 + z1) / 2, 2, (z1 - z0) / 2, fl0 - 2, rim, 0, 'wood');
      return { zc, rim, z0 };
    };
    this.pillarC = pillar(-70);
    this.pillarA = pillar(-40);
    // Vier Druckstellen am Südrand; nur an der Stelle aus dem Wind findet eine Brücke ein Ufer
    this.canyonSpots = [];
    for (const S of R4.canyonSpots) {
      const zc = this.canyonZ(S.x), z = zc + 19.5, zn = zc - 19.5, gy = this.ground(S.x, z);
      const allow = { lantern: { radius: 8 } };
      if (S.right) allow.bridge = { to: [S.x, this.ground(S.x, zn), zn], width: 2.4 };
      let sx = S.x, sz = z, sy = gy;
      if (S.stairs) { const P = this.pillarC; sz = P.z0 + 0.5; sy = P.rim; allow.stairs = { to: [S.x, fl0, P.zc - 3], width: 1.8 }; }
      const sp = buildPrintSpot(this, {
        id: 'canyon_' + gridLabel(S.x, z), x: sx, z: sz, y: sy, label: gridLabel(S.x, z), yaw: Math.PI,
        hint: 'Am Rand des Canyons. Drüben stehen die Seiten eines Atlas wie eine Wand.',
        allow,
        fail: { bridge: 'Drüben ist kein Ufer, nur die glatten Seiten eines Atlas. Die Brücke zerfällt zu Konfetti.', stairs: 'Die Treppe findet keinen Boden, der sie trägt. Sie zerfällt zu Konfetti.' },
        onFail: (kind, g) => { if (kind === 'bridge') g.save.data.flags.r4WrongBridge = (g.save.data.flags.r4WrongBridge || 0) + 1; },
        onPrint: (kind, g, anim) => { if (kind === 'bridge' && g.quests.reached('r4_main', 'bridge') && !g.quests.reached('r4_main', 'needles')) g.quests.set('r4_main', 'needles', !anim); if (kind === 'bridge' && anim) setTimeout(() => g.toast('Die Brücke trägt.', 'Drüben beginnt das Nadelfeld. Die Nadeln dort zeigen alle woandershin.', 6), 1600); },
      });
      this.canyonSpots.push(sp);
    }
    // Abstieg auf dem Grund: Treppe aus dem Canyon (Druckstelle unten), dunkle Nische mit Laternen-Druckstelle
    const fl = R4.canyons[0].floor;
    const ax = -40, PA = this.pillarA;
    buildPrintSpot(this, {
      id: 'abstieg', x: ax, z: PA.zc - 4, y: this.ground(ax, PA.zc - 4), label: gridLabel(ax, PA.zc - 4), yaw: 0,
      hint: 'Ganz unten im Canyon. Der Rand ist hoch über dir, aber an der Wand lehnt ein Stapel Atlanten bis ganz nach oben.',
      allow: { stairs: { to: [ax, PA.rim, PA.z0 - 0.4], width: 1.8 }, lantern: { radius: 8 } },
    });
    const nx = 60, nzc = this.canyonZ(nx);
    // Nische unter einem überhängenden Atlas: dunkel, bis eine Laterne steht
    const over = this.mesh(new THREE.BoxGeometry(10, 1.2, 7), new THREE.MeshStandardMaterial({ color: 0x2c466a, roughness: 0.8 })); over.position.set(nx, fl + 4.2, nzc - 9.5);
    const overP = this.mesh(new THREE.BoxGeometry(9.6, 1.0, 7.2), M4.pages); overP.position.set(nx, fl + 4.2, nzc - 9.3);
    const shade = this.mesh(new THREE.BoxGeometry(10, 4, 0.4), M4.ink); shade.position.set(nx, fl + 2, nzc - 13);
    this.box(nx, nzc - 9.5, 5, 3.5, fl + 3.6, fl + 4.8, 0, 'wood');
    this.niche = { x: nx, z: nzc - 9.5, y: fl };
    buildPrintSpot(this, { id: 'nische', x: nx, z: nzc - 4, y: this.ground(nx, nzc - 4), label: gridLabel(nx, nzc - 4), hint: 'Unter dem Überhang ist es so dunkel, dass man die Hand nicht sieht.', allow: { lantern: { radius: 9 } } });
  }

  // ================================================================ Nadelfeld: Kompassnadeln zeigen auf dich
  buildNeedles() {
    const N = R4.needles, M4 = this.M4;
    const d = V3(N.dir[0], 0, N.dir[1]).normalize();
    this.needles = [];
    const needleGeo = (len) => {
      const red = new THREE.OctahedronGeometry(1, 0); red.scale(0.45, 0.22, len / 2); red.translate(0, 0, len / 4);
      const white = red.clone(); white.translate(0, 0, -len / 2);
      return [red, white];
    };
    N.ts.forEach((t, i) => {
      const x = N.p0[0] + d.x * t, z = N.p0[1] + d.z * t, gy = this.ground(x, z), ph = 2.6 + (i % 3) * 0.5, len = 8 + (i % 2) * 2;
      const ped = this.mesh(new THREE.CylinderGeometry(0.6, 1.0, ph, 10), this.mats.stone); ped.position.set(x, gy + ph / 2 - 0.3, z);
      const cap = this.mesh(new THREE.ConeGeometry(0.3, 0.5, 8), this.mats.brass); cap.position.set(x, gy + ph + 0.15, z);
      this.cyl(x, z, 1.0, gy - 1, gy + ph, 'stone');
      const pivot = this.dyn(new THREE.Group()); pivot.position.set(x, gy + ph + 0.25, z); this.add(pivot);
      const [rg, wg] = needleGeo(len);
      const rm = new THREE.Mesh(rg, M4.needleRed.clone()), wm = new THREE.Mesh(wg, M4.needleWhite.clone());
      rm.castShadow = wm.castShadow = true; pivot.add(rm, wm);
      const n = { x, z, y: gy + ph, pivot, rm, wm, yaw: i * 1.3 };
      pivot.rotation.y = n.yaw;
      this.needles.push(n);
    });
    // Die Linie, auf der alle Nadeln liegen: erscheint als Tintenspur, sobald sie einmal übereinstimmen
    const last = N.ts[N.ts.length - 1], len = N.gateT + 6;
    const lineMat = new THREE.MeshBasicMaterial({ color: 0x2a2458, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    // Linie folgt dem Gelände: in Stücken
    const segs = [];
    for (let s = -4; s < len - 4; s += 3) { const px = N.p0[0] + d.x * s, pz = N.p0[1] + d.z * s; const sg = new THREE.PlaneGeometry(0.5, 3.1); sg.rotateX(-Math.PI / 2); sg.rotateY(Math.atan2(d.x, d.z)); sg.translate(px + d.x * 1.5, this.ground(px + d.x * 1.5, pz + d.z * 1.5) + 0.1, pz + d.z * 1.5); segs.push(sg); }
    const lineMesh = this.dyn(this.mesh(mergeGeometries(segs), lineMat, { shadow: false, receive: false })); lineMesh.renderOrder = 3;
    this.needleLine = lineMat;
    this.needleDir = d;
    this.needleInfo = { dev: 9, aligned: false };
    void last;
    this.updaters.push((dt, t, cam, pl) => this.updateNeedles(dt, t, pl));
  }
  updateNeedles(dt, t, pl) {
    const p = pl.position, S = this.save;
    const cp = this.game.camera.position;
    for (const n of this.needles) n.pivot.visible = Math.hypot(n.x - cp.x, n.z - cp.z) < 230;
    let near = 1e9;
    for (const n of this.needles) near = Math.min(near, Math.hypot(p.x - n.x, p.z - n.z));
    const active = near < 140;
    const angs = [];
    for (const n of this.needles) {
      const a = Math.atan2(p.x - n.x, p.z - n.z);
      if (active) n.yaw = dampAngle(n.yaw, a, 2.2, dt);
      else n.yaw += dt * 0.05;
      n.pivot.rotation.y = n.yaw;
      angs.push(n.yaw);
    }
    // Abweichung der Nadeln voneinander
    let sx = 0, sz = 0; for (const a of angs) { sx += Math.sin(a); sz += Math.cos(a); }
    const mean = Math.atan2(sx, sz);
    let dev = 0; for (const a of angs) dev = Math.max(dev, Math.abs(wrapAngle(a - mean)));
    this.needleInfo.dev = dev;
    const glow = active ? clamp(1 - dev / 0.5, 0, 1) : 0;
    for (const n of this.needles) { n.rm.material.emissiveIntensity = glow * glow * 1.2 + (S.gate ? 0.3 : 0); n.wm.material.emissiveIntensity = glow * glow * 0.6; }
    this.needleLine.opacity = S.gate ? 0.75 : clamp((0.12 - dev) / 0.08, 0, 1) * 0.8;
    if (!S.gate && active && dev < 0.05 && this.game.state === 'play' && pl.onGround) this.openGate();
  }
  openGate() {
    const g = this.game, S = this.save;
    S.gate = true;
    g.audio.play('tide'); g.audio.play('rustle');
    g.cameraRig.shake(0.25);
    g.toast('Alle Nadeln zeigen in eine Linie.', 'Am Ende der Linie rutscht der Sand von einem Tor. Dahinter: die Karawanserei.', 8);
    if (g.quests.reached('r4_main', 'needles') && !g.quests.reached('r4_main', 'caravan')) g.quests.set('r4_main', 'caravan', true);
    g.persist();
  }

  // ================================================================ Karawanserei (Tor im Sand) mit Glocke
  buildSerai() {
    const Sv = R4.serai, gy = this.ground(Sv.x, Sv.z), M4 = this.M4;
    this.seraiY = gy;
    const w = 20, d = 11, h = 5.5;
    const x0 = Sv.x - w / 2, x1 = Sv.x + w / 2;
    // Wände aus Packpapier-Ziegeln, Tor im Osten (offen 5 m)
    const walls = [], add = (cx, cz, lx, lz, hh = h) => { const gg = new THREE.BoxGeometry(lx, hh, lz); gg.translate(cx, gy + hh / 2 - 0.3, cz); walls.push(gg); this.box(cx, cz, lx / 2, lz / 2, gy - 1, gy + hh, 0, 'stone'); };
    add(Sv.x, Sv.z - d / 2, w, 0.6); add(Sv.x, Sv.z + d / 2, w, 0.6); add(x0, Sv.z, 0.6, d);
    add(x1, Sv.z - d / 2 + 1.5, 0.6, 3); add(x1, Sv.z + d / 2 - 1.5, 0.6, 3);
    const lint = new THREE.BoxGeometry(0.6, 1.3, 5); lint.translate(x1, gy + h - 0.95, Sv.z); walls.push(lint);
    this.mesh(mergeGeometries(walls.map(gg => gg.toNonIndexed())), M4.kraft);
    const roof = this.mesh(new THREE.BoxGeometry(w + 1, 0.4, d + 1), M4.paperFold); roof.position.set(Sv.x, gy + h, Sv.z);
    // Bögen aus Papier oben auf dem Dach
    for (let k = 0; k < 4; k++) { const a = this.mesh(new THREE.TorusGeometry(1.2, 0.15, 6, 16, Math.PI), M4.paperFold); a.position.set(Sv.x - 7 + k * 4.6, gy + h + 0.2, Sv.z); }
    const fl = this.mesh(new THREE.BoxGeometry(w - 0.6, 0.1, d - 0.6), M4.kraft, { shadow: false }); fl.position.set(Sv.x, gy + 0.02, Sv.z);
    this.light(V3(Sv.x - 3, gy + 4, Sv.z), 0xffd8a0, () => 4, 12);
    // Sanddeckel vor dem Tor: verschwindet, wenn die Nadeln übereinstimmen
    const lid = this.dyn(this.mesh(new THREE.SphereGeometry(5, 16, 10, 0, TAU, 0, Math.PI / 2).scale(0.6, 0.9, 1.1), new THREE.MeshStandardMaterial({ map: this.terrainTex().sand, color: 0xe8dcc0, roughness: 1 })));
    lid.position.set(x1 + 1.5, gy - 0.2, Sv.z);
    const lidC = this.box(x1 + 0.8, Sv.z, 1.4, 3.2, gy - 1, gy + 5, 0, 'stone');
    this.updaters.push((dt) => {
      const open = !!this.save.gate;
      lidC.off = open;
      lid.position.y = damp(lid.position.y, open ? gy - 5.5 : gy - 0.2, 1.5, dt);
      lid.visible = lid.position.y > gy - 5.3;
    });
    this.seraiDoor = V3(x1, gy, Sv.z);
    // Glocke der Karawane, drinnen an der Westwand
    const bx = x0 + 1.5, bz = Sv.z - 3;
    const post = this.mesh(new THREE.BoxGeometry(0.15, 2.4, 0.15), this.mats.woodDark); post.position.set(bx, gy + 1.2, bz);
    const bell = this.mesh(new THREE.SphereGeometry(0.35, 12, 8, 0, TAU, 0, Math.PI * 0.6), this.mats.brass); bell.position.set(bx, gy + 2.2, bz); bell.rotation.x = Math.PI;
    this.interact({ id: 'bell_west', pos: V3(bx, gy + 1.4, bz), radius: 2.4, enabled: () => !!this.save.gate, label: () => this.caravanLabel('west'), action: gm => this.ringBell('west') });
    this.marker({ id: 'serai', x: Sv.x, z: Sv.z, color: '#e8d8b0', name: 'Karawanserei', when: () => !!this.save.gate });
  }

  // ================================================================ Die Karawane: Zeichentische auf Beinen
  buildCaravan() {
    const M4 = this.M4;
    const pts = smoothPath(R4.route.map(([x, z]) => [x, z]), 8);
    pts.unshift([R4.serai.x - 8, R4.serai.z]);
    const cum = [0];
    for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
    this.route = { pts, cum, L: cum[cum.length - 1] };
    const n = 5, gap = 3.4;
    this.caravan = { n, gap, speed: 4.9, dir: 0, tables: [] };
    for (let i = 0; i < n; i++) {
      const grp = this.dyn(new THREE.Group()); this.add(grp);
      // Platte mit aufgespanntem Bogen (ein Mesh, zwei Materialgruppen), Beine je ein Mesh
      const tg = new THREE.BoxGeometry(2.2, 0.1, 1.4).toNonIndexed(); tg.translate(0, 1.25, 0);
      const sg = new THREE.BoxGeometry(1.9, 0.01, 1.1).toNonIndexed(); sg.translate(0, 1.305, 0);
      const top = new THREE.Mesh(mergeGeometries([tg, sg], true), [M4.table, this.mats.paper]); top.castShadow = top.receiveShadow = true; grp.add(top);
      const legGeo = mergeGeometries([new THREE.BoxGeometry(0.07, 1.2, 0.07).translate(0, -0.6, 0).toNonIndexed(), new THREE.BoxGeometry(0.14, 0.05, 0.2).translate(0, -1.2, 0).toNonIndexed()]);
      const legs = [];
      for (const [lx, lz] of [[-0.95, -0.55], [0.95, -0.55], [-0.95, 0.55], [0.95, 0.55]]) {
        const hip = new THREE.Mesh(legGeo, this.mats.woodDark); hip.position.set(lx, 1.2, lz); hip.castShadow = true; grp.add(hip);
        legs.push(hip);
      }
      const col = { type: 'box', x: 0, z: 0, hx: 1.1, hz: 0.7, y0: 0, y1: 1.3, yaw: 0, mat: 'wood', move: true, vx: 0, vz: 0, noPush: true };
      this.colliders.push(col);
      this.caravan.tables.push({ grp, legs, col, p: 0, ph: i * 0.7 });
    }
    // Startzustand aus dem Spielstand
    const atEast = this.save.caravan === 1;
    this.caravan.tables.forEach((tb, i) => { tb.p = atEast ? this.route.L - (n - 1 - i) * gap : i * gap; });
    this.placeTables(0);
    // Haltestelle an der Oase mit Glocke
    const E = R4.route[R4.route.length - 1], ey = this.ground(E[0] + 3, E[1] - 3);
    const post = this.mesh(new THREE.BoxGeometry(0.15, 2.4, 0.15), this.mats.woodDark); post.position.set(E[0] + 3, ey + 1.2, E[1] - 3);
    const bell = this.mesh(new THREE.SphereGeometry(0.35, 12, 8, 0, TAU, 0, Math.PI * 0.6), this.mats.brass); bell.position.set(E[0] + 3, ey + 2.2, E[1] - 3); bell.rotation.x = Math.PI;
    const sign = this.mesh(new THREE.BoxGeometry(1.2, 0.5, 0.06), this.M4.kraft); sign.position.set(E[0] + 3, ey + 1.6, E[1] - 3.1);
    this.interact({ id: 'bell_east', pos: V3(E[0] + 3, ey + 1.4, E[1] - 3), radius: 2.4, label: () => this.caravanLabel('east'), action: gm => this.ringBell('east') });
    this.updaters.push((dt, t) => this.updateCaravan(dt, t));
  }
  routeAt(p) {
    const R = this.route; p = clamp(p, 0, R.L);
    let k = 1; while (k < R.cum.length - 1 && R.cum[k] < p) k++;
    const a = R.pts[k - 1], b = R.pts[k], s = (p - R.cum[k - 1]) / Math.max(1e-6, R.cum[k] - R.cum[k - 1]);
    return { x: lerp(a[0], b[0], s), z: lerp(a[1], b[1], s), yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) };
  }
  caravanLabel(side) {
    const C = this.caravan, atEast = this.save.caravan === 1;
    if (side === 'west' && !this.save.gate) return 'Glocke (verschüttet)';
    if (C.dir || C.pending) return 'Die Karawane ist unterwegs';
    if (side === 'west') return atEast ? 'Glocke läuten: die Karawane zurückrufen' : 'Glocke läuten: die Karawane bricht auf';
    return atEast ? 'Glocke läuten: die Karawane bricht auf' : 'Glocke läuten: die Karawane herrufen';
  }
  ringBell(side) {
    const g = this.game, C = this.caravan;
    if (C.dir || C.pending || (side === 'west' && !this.save.gate)) return;
    g.audio.play('bell', { f: 330 });
    const atEast = this.save.caravan === 1;
    // west: ist sie da, bricht sie nach Osten auf; ist sie drüben, kommt sie zurück. Osten umgekehrt.
    const goEast = !atEast;   // steht sie hier, bricht sie auf; steht sie drüben, kommt sie her
    const dir = goEast ? 1 : -1;
    C.pending = { at: g.time + 1.2, dir };   // in Spielzeit, damit es auch in der Simulation stimmt
    if (goEast && side === 'west' && !g.save.data.flags.r4Caravan) { g.save.data.flags.r4Caravan = true; g.toast('Die Tische stehen auf.', 'Sie gehen los, Richtung Osten, über den Treibsand. Hinterher, und hinauf!', 7); }
    if (!goEast && side === 'east') g.toast('Die Karawane bricht auf.', 'Zurück zur Karawanserei.', 4);
    if (side === 'east' && !atEast) g.toast('Die Glocke klingt weit.', 'Drüben in der Karawanserei stehen die Tische auf und kommen herüber.', 5);
  }
  placeTables(dt) {
    const C = this.caravan;
    for (const tb of C.tables) {
      const r = this.routeAt(tb.p);
      const gy = Math.max(this.ground(r.x, r.z), 3.4);
      const moving = C.dir !== 0 || !!C.pending;
      // In Ruhe knien die Tische (Platte 0,3 m hoch, man steigt einfach auf), unterwegs stehen sie auf (1,3 m)
      tb.h = tb.h === undefined ? (moving ? 1.3 : 0.3) : damp(tb.h, moving ? 1.3 : 0.3, 2.5, dt || 0.016);
      const bob = moving ? Math.abs(Math.sin(tb.ph * 2)) * 0.06 : 0;
      tb.grp.position.set(r.x, gy + bob + (tb.h - 1.3), r.z);
      tb.legs.forEach(l => { l.scale.y = clamp(tb.h / 1.3, 0.2, 1); l.position.y = 1.2; });
      tb.grp.rotation.y = r.yaw + Math.PI / 2;
      const ox = tb.col.x, oz = tb.col.z;
      tb.col.x = r.x; tb.col.z = r.z; tb.col.yaw = r.yaw + Math.PI / 2; tb.col.y0 = gy + tb.h - 0.3; tb.col.y1 = gy + tb.h + bob;
      tb.col.vx = dt > 0 ? (r.x - ox) / dt : 0; tb.col.vz = dt > 0 ? (r.z - oz) / dt : 0;
      tb.legs.forEach((l, k) => { l.rotation.z = moving ? Math.sin(tb.ph + (k % 2 ? Math.PI : 0) + (k > 1 ? Math.PI : 0)) * 0.35 : damp(l.rotation.z, 0, 4, dt || 0.016); });
    }
  }
  updateCaravan(dt) {
    const C = this.caravan, g = this.game;
    const cp = g.camera.position;
    for (const tb of C.tables) tb.grp.visible = Math.hypot(tb.grp.position.x - cp.x, tb.grp.position.z - cp.z) < 170;
    if (C.pending && g.time >= C.pending.at) { C.dir = C.pending.dir; C.pending = null; g.audio.play('typeRun'); }
    if (C.dir) {
      let arrived = true;
      for (let i = 0; i < C.n; i++) {
        const tb = C.tables[i];
        const target = C.dir > 0 ? this.route.L - (C.n - 1 - i) * C.gap : i * C.gap;
        tb.p += C.dir * C.speed * dt;
        if ((C.dir > 0 && tb.p >= target) || (C.dir < 0 && tb.p <= target)) tb.p = target; else arrived = false;
        tb.ph += dt * 7;
      }
      if (arrived) {
        this.save.caravan = C.dir > 0 ? 1 : 0;
        C.dir = 0;
        g.audio.play('bell', { f: 392 });
        g.persist();
      }
    }
    this.placeTables(dt);
    // Angekommen in der Oase (oben auf dem Tafelberg)
    const p = g.player.position, O = R4.oasis;
    if (!g.save.data.flags.r4Oasis && g.state === 'play' && g.player.onGround && Math.hypot(p.x - O.x, p.z - O.z) < 40 && p.y > 4.4 && !g.player.groundCol?.move) {
      g.save.data.flags.r4Oasis = true;
      if (g.quests.at('r4_main', 'caravan')) g.quests.set('r4_main', 'press', true);
      setTimeout(() => g.toast('Die Tintenoase.', 'Palmen aus Federkielen, ein Teich aus Tinte und eine Druckerei. Dort brennt Licht.', 7), 600);
      g.persist();
    }
  }

  // ================================================================ Konfetti-Treibsand rund um die Oase
  buildQuicksand() {
    const O = R4.oasis, [r0, r1] = O.quick;
    const geo = new THREE.RingGeometry(r0 - 2, r1 + 3, 96, 4); geo.rotateX(-Math.PI / 2);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uC: { value: new THREE.Vector2(O.x, O.z) } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uTime; uniform vec2 uC; varying vec3 vW;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main(){
          vec2 d = vW.xz - uC; float r = length(d), a = atan(d.y, d.x);
          float sw = a * 9.0 + r * 0.25 - uTime * 0.35;
          vec2 q = vec2(sw, r * 1.6);
          vec2 cell = floor(q * 3.0); vec2 f = fract(q * 3.0) - 0.5;
          float k = h(cell);
          vec3 base = mix(vec3(0.88, 0.84, 0.76), vec3(0.95, 0.92, 0.86), 0.5 + 0.5 * sin(sw * 0.5));
          vec3 pal = k < 0.25 ? vec3(0.84, 0.38, 0.36) : k < 0.5 ? vec3(0.36, 0.55, 0.8) : k < 0.75 ? vec3(0.88, 0.73, 0.28) : vec3(0.44, 0.68, 0.48);
          float dot0 = smoothstep(0.32, 0.2, length(f)) * step(0.45, h(cell + 7.0));
          vec3 col = mix(base, pal, dot0 * 0.85);
          float swirl = 0.5 + 0.5 * sin(sw * 2.0);
          col *= 0.86 + 0.14 * swirl;
          float edge = smoothstep(${(r0 - 2).toFixed(1)}, ${(r0 + 2).toFixed(1)}, r) * smoothstep(${(r1 + 3).toFixed(1)}, ${(r1 - 1).toFixed(1)}, r);
          gl_FragColor = vec4(col, edge);
        }`,
      transparent: true, depthWrite: false,
    });
    const m = this.dyn(new THREE.Mesh(geo, mat)); m.position.set(O.x, 3.5, O.z); m.renderOrder = 2; this.add(m); this.disposables.push(m);
    this.updaters.push((dt, t) => { mat.uniforms.uTime.value = t; });
    this.qs = { sink: 0, safe: null };
    this.updaters.push((dt, t, cam, pl) => this.updateQuicksand(dt, pl));
  }
  inBand(x, z) { const O = R4.oasis, r = Math.hypot(x - O.x, z - O.z); return r > O.quick[0] - 1 && r < O.quick[1] + 1; }
  inQuicksand(x, z, y) {
    const O = R4.oasis, r = Math.hypot(x - O.x, z - O.z);
    return r > O.quick[0] && r < O.quick[1] && y < 4.2 && this.hf.height(x, z) < 4.0;
  }
  updateQuicksand(dt, pl) {
    const g = this.game, Q = this.qs, p = pl.position;
    if (Q.back && g.time >= Q.back.at) { const s = Q.back.s; Q.back = null; pl.frozen = false; g.teleport(s.x, s.z, s.yaw, s.msg, s.y); Q.sink = 0; return; }
    if (g.state !== 'play' || pl.frozen) return;
    const on = pl.onGround && !pl.groundCol && this.inQuicksand(p.x, p.z, p.y);
    if (!on) { if (pl.onGround && !pl.groundCol?.move && !this.inBand(p.x, p.z)) Q.safe = { x: p.x, z: p.z, y: p.y, yaw: pl.yaw }; Q.sink = 0; return; }
    Q.sink += dt;
    if (Q.sink > 0.35) {
      Q.sink = -99;
      g.audio.play('rustle'); g.audio.play('ink');
      pl.frozen = true;
      const s = Q.safe || { x: this.pier.start.x, z: this.pier.start.z, y: undefined, yaw: 0 };
      const first = !g.save.data.flags.r4Quick; g.save.data.flags.r4Quick = true;
      Q.back = { at: g.time + 0.5, s: { ...s, msg: first ? 'Der Konfetti-Treibsand trägt nicht. Nur die Karawane kommt hinüber.' : null } };
    }
  }

  // ================================================================ Tintenoase: Teich, Federkiel-Palmen, Druckerei, Letternturm
  buildOasis() {
    const O = R4.oasis, M4 = this.M4, r = rng(450);
    const pond = R4.ponds[0];
    // Federkiel-Palmen: Kiel steckt mit der Feder nach oben im Sand
    const trunks = [], vanes = [], nibs = [];
    this.palmShade = [];
    const palm = (x, z, h, lean, upside) => {
      const gy = this.ground(x, z), dir = r() * TAU;
      const sh = new THREE.CylinderGeometry(0.12, 0.2, h, 8); sh.translate(0, h / 2, 0); sh.rotateZ(lean); sh.rotateY(dir); sh.translate(x, gy, z);
      trunks.push(sh);
      const top = V3(0, h, 0).applyAxisAngle(V3(0, 0, 1), lean).applyAxisAngle(V3(0, 1, 0), dir).add(V3(x, gy, z));
      for (let k = 0; k < 12; k++) {
        const v = new THREE.PlaneGeometry(1.3, 3.6); v.translate(0, 1.8, 0); v.rotateX(0.7 + r() * 0.7); v.rotateY(k / 12 * TAU + r() * 0.3); v.translate(top.x, top.y - 0.2, top.z);
        vanes.push(v);
      }
      const nb = new THREE.ConeGeometry(0.22, 0.6, 6); nb.rotateX(Math.PI); nb.translate(x, gy + 0.2, z); nibs.push(nb);
      this.cyl(x, z, 0.35, gy - 1, gy + h, 'wood');
      this.palmShade.push({ x: top.x, z: top.z, r: 3.6 });
      if (upside) return top;
    };
    for (let k = 0; k < 11; k++) {
      const a = k / 11 * TAU + r() * 0.3, rad = 13 + r() * 14;
      const x = O.x + Math.cos(a) * rad, z = O.z + Math.sin(a) * rad;
      if (Math.hypot(x - R4.press.x, z - R4.press.z) < 10 || Math.hypot(x - pond.x, z - pond.z) < pond.r + 2 || Math.hypot(x - R4.waterTower.x, z - R4.waterTower.z) < 5) continue;
      palm(x, z, 6 + r() * 3, r.range(-0.25, 0.25), false);
    }
    this.mesh(mergeGeometries(trunks.map(t => t.toNonIndexed())), M4.quill);
    this.mesh(mergeGeometries(vanes.map(t => t.toNonIndexed())), M4.vane, { shadow: true });
    this.mesh(mergeGeometries(nibs.map(t => t.toNonIndexed())), M4.nib);
    // Tinte schöpfen am Teich
    const ix = pond.x - pond.r - 0.6, iz = pond.z, iy = this.ground(ix, iz);
    const ladle = this.mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.3, 12), this.mats.brass); ladle.position.set(ix, iy + 0.2, iz);
    this.interact({ id: 'ink_pond', pos: V3(ix, iy + 0.8, iz), radius: 2.6, label: () => this.G.tools.stamp ? 'Tinte schöpfen' : 'Ein Teich aus Tinte', action: gm => { if (!gm.stamps.refill('Tintenteich')) gm.toast('Der Stempelsatz ist voll.', gm.stamps.dots(), 2); } });
    // Druckerei mit Druckbett: die Seekarte liegt als Druckstelle am Boden
    const P = R4.press;
    const h = buildHouse(this, { x: P.x, z: P.z, w: 13, d: 10, h: 4.2, yaw: 0, door: 'south', doorW: 2.0, mat: M4.kraft, roofMat: M4.paperFold });
    const L = h.local;
    this.pressY = h.y0;
    const press = new THREE.Group(); const pp = L(0, -3.2, 0); press.position.copy(pp); this.add(press);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.6, 1.4), this.mats.iron); frame.position.y = 1.3; frame.castShadow = true; press.add(frame);
    const wheel = this.dyn(new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.08, 6, 18), this.mats.brass)); wheel.position.set(2.1, 1.6, 0); wheel.rotation.y = Math.PI / 2; press.add(wheel);
    const plate = this.dyn(new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 1.2), this.mats.iron)); plate.position.set(0, 2.4, 0); press.add(plate);
    this.box(pp.x, pp.z, 1.8, 0.7, pp.y, pp.y + 2.6, 0, 'stone');
    this.pressParts = { wheel, plate };
    const cases = this.mesh(new THREE.BoxGeometry(0.5, 2.2, 3.6), this.mats.wood); const cp = L(-6, 0, 0); cases.position.set(cp.x + 0.3, cp.y + 1.1, cp.z);
    this.light(L(0, 0, 3.6), 0xffe0b0, () => 5, 11);
    const sp = L(0, 0.6, 0);
    this.mapSpot = buildPrintSpot(this, {
      id: 'seekarte', x: sp.x, z: sp.z, y: h.y0 + 0.13, label: '?', fixed: true, fixedText: 'Die Insel ist gedruckt. Sie bleibt auf der Karte.',
      hint: 'Ilses erste Seekarte liegt im Druckbett. Mitten im Meer ist eine leere Stelle mit einem Rahmen.',
      allow: { lantern: { radius: 5 } },
      fail: { bridge: 'Eine Brücke mitten ins Meer, von nirgends nach nirgends. Sie zerfällt zu Konfetti.', stairs: 'Eine Treppe im Meer führt nirgendwohin. Sie zerfällt zu Konfetti.' },
      onPrint: (kind, g, anim) => { if (anim) this.printChart(); },
    });
    // die große Seekarte unter der Druckstelle
    const chart = this.mesh(new THREE.PlaneGeometry(5.6, 4), new THREE.MeshStandardMaterial({ map: this.chartTexture(), roughness: 0.9 }), { shadow: false }); chart.rotation.x = -Math.PI / 2; chart.position.set(sp.x, h.y0 + 0.125, sp.z);
    this.marker({ id: 'press', x: P.x, z: P.z, color: '#e8d8b0', name: 'Druckerei', when: () => !!this.G.flags.r4Oasis });
    // Letternturm (Wassertank voller Lettern) mit Leiter: Vermessungspunkt
    const W = R4.waterTower, wy = this.ground(W.x, W.z), th = 10;
    const legs = [];
    for (const [dx, dz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) { const l = new THREE.CylinderGeometry(0.15, 0.18, th, 6); l.translate(W.x + dx, wy + th / 2, W.z + dz); legs.push(l); this.cyl(W.x + dx, W.z + dz, 0.2, wy - 1, wy + th, 'wood'); }
    this.mesh(mergeGeometries(legs), this.mats.woodDark);
    const tank = this.mesh(new THREE.CylinderGeometry(2.6, 2.6, 2.4, 16), M4.kraft); tank.position.set(W.x, wy + th + 1.2, W.z);
    const deck = this.mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.2, 16), this.mats.wood); deck.position.set(W.x, wy + th, W.z);
    this.cyl(W.x, W.z, 3.6, wy + th - 0.3, wy + th + 0.1, 'wood', true);
    this.cyl(W.x, W.z, 2.6, wy + th + 0.1, wy + th + 2.4, 'wood');
    this.waterTop = wy + th + 0.1;
    buildLadder(this, { x: W.x, z: W.z + 3.25, y0: wy, y1: this.waterTop, yaw: 0, top: V3(W.x + 2.9, this.waterTop, W.z + 0.6), name: 'Leiter' });
    // Abkürzung über den Treibsand: Druckstelle am Südhang der Oase
    const Sc = R4.shortcut;
    buildPrintSpot(this, {
      id: 'abkuerzung', x: Sc.from[0], z: Sc.from[1], label: gridLabel(Sc.from[0], Sc.from[1]), yaw: Math.PI,
      hint: 'Von hier sieht man über den Treibsand bis zum Canyon. Ein langer Weg, aber kein unmöglicher.',
      allow: { bridge: { to: [Sc.to[0], this.ground(Sc.to[0], Sc.to[1]), Sc.to[1]], width: 2.2 }, lantern: { radius: 8 } },
    });
  }
  chartTexture() {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 732;
    const c = cv.getContext('2d');
    c.fillStyle = '#efe6cf'; c.fillRect(0, 0, 1024, 732);
    c.fillStyle = 'rgba(70,110,150,0.18)'; c.fillRect(30, 30, 964, 672);
    c.strokeStyle = 'rgba(40,60,90,0.5)'; c.lineWidth = 2;
    for (let k = 0; k < 12; k++) { c.beginPath(); c.moveTo(30, 60 + k * 56); c.bezierCurveTo(300, 40 + k * 56, 700, 90 + k * 56, 994, 60 + k * 56); c.stroke(); }
    // Küste der Elbe links, Inseln rechts
    c.fillStyle = '#d8c89a'; c.strokeStyle = '#5a4a30'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(30, 30); c.lineTo(260, 30); c.bezierCurveTo(220, 200, 300, 330, 210, 480); c.bezierCurveTo(160, 600, 240, 660, 180, 702); c.lineTo(30, 702); c.closePath(); c.fill(); c.stroke();
    for (const [x, y, rx, ry] of [[760, 160, 60, 28], [860, 520, 44, 22], [620, 600, 30, 16]]) { c.beginPath(); c.ellipse(x, y, rx, ry, 0.3, 0, TAU); c.fill(); c.stroke(); }
    c.fillStyle = '#3a2a1a'; c.font = 'italic 34px Georgia'; c.fillText('Elbmündung und Wattenmeer', 300, 90);
    c.font = '22px Georgia'; c.fillText('I. Brandt, Seekartenamt Hamburg', 640, 690);
    for (let k = 0; k < 40; k++) { c.fillText(String(2 + (k * 7) % 19), 320 + (k * 97) % 560, 160 + (k * 53) % 460); }
    // Kompassrose
    c.strokeStyle = '#5a3a2a'; c.beginPath(); c.arc(880, 330, 60, 0, TAU); c.stroke();
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; c.beginPath(); c.moveTo(880, 330); c.lineTo(880 + Math.cos(a) * (k % 2 ? 40 : 70), 330 + Math.sin(a) * (k % 2 ? 40 : 70)); c.stroke(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }
  // Die gedruckte Insel: Laterne wird Leuchtturm, Kernerinnerung
  printChart() {
    const g = this.game, P = this.pressParts, sp = this.mapSpot;
    g.audio.play('memory'); g.audio.play('typeRun');
    g.player.frozen = true; g.state = 'cine'; g.hud.show(false);
    const c = V3(sp.x, sp.y + 0.6, sp.z);
    let said = false;
    g.cameraRig.play(7, k => {
      P.wheel.rotation.x = k * 12; P.plate.position.y = 2.4 - Math.sin(Math.min(1, k * 2) * Math.PI) * 0.8;
      if (k > 0.5 && !said) { said = true; g.hud.subtitle('', '(Auf der Karte erscheint eine kleine Insel. Mit einem Leuchtturm. Die gibt es nicht. Doch, jetzt schon.)', 5, true); }
      const a = 0.6 + k * 1.2;
      return { pos: c.clone().add(V3(Math.cos(a) * 4.5, 3.2 - k * 1.2, Math.sin(a) * 4.5)), look: c };
    }, () => {
      g.player.frozen = false; g.state = 'play'; g.hud.show(true);
      g.cameraRig.target.copy(g.player.position).y += 1.5;
      this.save.chart = true;
      g.takeMemory('r4'); g.takeShard('r4');
    });
  }

  // ================================================================ Bewohner
  buildResidents() {
    const g = this.game, C = R4.camp, S = this.save;
    // Landvermesser-Geist
    const gm = surveyorGhostModel();
    this.geist = new NPC(this, { id: 'geist', name: 'dem Landvermesser', model: gm, x: C.x + 1.5, z: C.z + 2.5, yaw: Math.PI, voice: 'low', radius: 2.8, talk: (gg, n) => gg.talk('geist', n) });
    this.geist.extra = (dt, t) => { gm.ghost.opacity = 0.45 + 0.12 * Math.sin(t * 1.7); this.geist.m.root.position.y = this.geist.pos.y + 0.15 + Math.sin(t * 1.3) * 0.08; };
    // Fehlerteufel am Steg, in einem Setzkasten
    const D = R4.devil, dy = this.ground(D.x, D.z);
    const box = this.mesh(new THREE.BoxGeometry(1.6, 0.9, 1.0), this.mats.wood); box.position.set(D.x, dy + 0.45, D.z);
    this.box(D.x, D.z, 0.8, 0.5, dy, dy + 0.9, 0, 'wood');
    const dm = devilModel();
    this.devil = new NPC(this, { id: 'fehlerteufel', name: 'dem Fehlerteufel', model: dm, x: D.x, z: D.z, yaw: Math.PI, voice: 'high', radius: 2.6, talk: (gg, n) => gg.talk('fehlerteufel', n) });
    this.devil.pos.y = dy + 0.9;
    this.devil.extra = (dt, t) => { dm.tail.rotation.y = Math.sin(t * 3) * 0.6; dm.body.position.y = Math.abs(Math.sin(t * 2.2)) * 0.05; };
    // Die Druckerin in der Druckerei
    const pm = printerModel(), pl = V3(R4.press.x + 2.4, 0, R4.press.z - 2.2);
    this.printer = new NPC(this, { id: 'druckerin', name: 'der Druckerin', model: pm, x: pl.x, z: pl.z, yaw: Math.PI, voice: 'mid', radius: 2.6, talk: (gg, n) => gg.talk('druckerin', n) });
    this.printer.pos.y = this.pressY + 0.12;
    // Das Kamel aus gefalteten Karten
    this.buildCamel();
    // Die alte Dame
    const L = R4.lady;
    const lady = humanoid({ coat: 0x8a7a5a, dress: true, dressColor: 0x9a8a6a, head: 'round', hat: 'straw', hunch: 0.25, scale: 0.94 });
    this.lady = new NPC(this, { id: 'dame', name: 'der alten Dame', model: lady, x: L.x, z: L.z, yaw: 0, anim: 'map', voice: 'high', talk: (gg, n) => gg.talk('dame_r4', n) });
    this.lady.enabled = () => !g.quests.done('r4_lady');
    this.lady.hidden = g.quests.done('r4_lady');
    this.updaters.push(() => {
      if (!this.lady.follow || g.state !== 'play') return;
      const ps = this.pier.start;
      if (Math.hypot(this.lady.pos.x - ps.x, this.lady.pos.z - ps.z) < 9) g.ladyArrived(this);
    });
    void S;
  }
  // Kamel: folgt dir, löst sich in der Sonne auf, erholt sich im Schatten (Palmen, Schirme, Brücke über dem Treibsand nicht)
  buildCamel() {
    const g = this.game, S = this.save, C = R4.camel, M4 = this.M4;
    const cm = camelModel();
    this.camel = new NPC(this, { id: 'kamel', name: 'dem Kamel', model: cm, x: C.x, z: C.z, yaw: -Math.PI / 2, voice: 'low', radius: 3.0, talk: (gg, n) => gg.talk('kamel', n) });
    this.camelHome = V3(C.x, this.ground(C.x, C.z), C.z);
    // Sonnenschirme aus Zeitungspapier auf dem Weg zur Abkürzung
    this.shades = [];
    for (const [x, z] of [[72, 4], [100, 2], [110, -50], [96, -66]]) {
      const gy = this.ground(x, z);
      const pole = this.mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 6), this.mats.woodDark); pole.position.set(x, gy + 1.6, z);
      const top = this.mesh(new THREE.ConeGeometry(2.6, 0.9, 8, 1, true), M4.canvas); top.position.set(x, gy + 3.3, z);
      this.shades.push({ x, z, r: 3.2 });
    }
    this.camelState = { fold: 1, toast: 0 };
    if (S.camel === 'home') { this.camel.pos.set(R4.oasis.x - 6, this.ground(R4.oasis.x - 6, R4.oasis.z + 6), R4.oasis.z + 6); }
    this.updaters.push((dt, t) => {
      const st = this.camelState;
      cm.legs.forEach((l, k) => { l.rotation.x = this.camel.follow ? Math.sin(t * 6 + (k % 2) * Math.PI) * 0.35 : 0; });
      if (S.camel === 'home') { cm.paper.opacity = 1; return; }
      if (!this.camel.follow) { st.fold = Math.min(1, st.fold + dt * 0.3); cm.paper.opacity = 0.3 + 0.7 * st.fold; return; }
      const p = this.camel.pos;
      const shade = [...this.shades, ...this.palmShade].some(s => Math.hypot(p.x - s.x, p.z - s.z) < s.r);
      st.fold = clamp(st.fold + (shade ? 0.25 : -0.03) * dt, 0, 1);
      cm.paper.opacity = 0.25 + 0.75 * st.fold;
      cm.body.scale.y = 0.75 + 0.25 * st.fold;
      if (!shade && st.fold < 0.35 && t > st.toast) { st.toast = t + 8; g.hud.subtitle('Kamel', '(Das Kamel wird dünn wie Pauspapier. Es braucht Schatten.)', 3, true); }
      if (st.fold <= 0) {
        this.camel.follow = null; this.camel.trail = [];
        this.camel.pos.copy(this.camelHome); st.fold = 0.2;
        g.audio.play('rustle');
        g.toast('Das Kamel hat sich aufgelöst.', 'Ein paar Bögen wehen zurück zu seinem Platz am Canyon. Dort faltet es sich neu. Im Schatten von Schirmen und Palmen hält es länger.', 8);
      }
      if (Math.hypot(p.x - R4.oasis.x, p.z - R4.oasis.z) < 24) {
        S.camel = 'home'; this.camel.follow = null;
        g.quests.finish('r4_camel');
        g.save.data.sand += 12;
        g.toast('Das Kamel ist an der Oase.', 'Es trinkt Tinte und wird wieder ganz dick. Schlafsand +12', 6);
        g.persist();
      }
    });
  }

  // ================================================================ Sammelsachen
  buildCollectibles() {
    const g = this.game, S = this.save;
    const N = this.needles, BN = R4.bigNeedle;
    const at = f => {
      if (f.at === 'tent') return { x: this.tentInside.x + 0.6, z: this.tentInside.z + 0.4, y: this.campY };
      if (f.at === 'towerTop') return { x: R4.tower.x - 1.5, z: R4.tower.z + 1.5, y: this.towerTop };
      if (f.at === 'serai') return { x: R4.serai.x - 6, z: R4.serai.z + 3, y: this.seraiY };
      if (f.at === 'bigNeedle') return { x: BN.x + 0.6, z: BN.z - 0.6, y: this.bigNeedleTop };
      if (f.at === 'press') { const p = R4.press; return { x: p.x - 4, z: p.z + 2.5, y: this.pressY + 0.12 }; }
      if (f.at === 'waterTop') return { x: R4.waterTower.x, z: R4.waterTower.z - 3.0, y: this.waterTop };
      if (f.at === 'canyon') { const z = this.canyonZ(f.x); return { x: f.x, z: z + (f.dz || 0), y: undefined }; }
      return { x: f.x, z: f.z, y: undefined };
    };
    for (const f of R4_FINDS) {
      const p = at(f);
      const hidden = f.at === 'tent' ? () => !g.stamps.litAt(this, p.x, p.z) : undefined;
      buildItem(this, { id: f.id, x: p.x, z: p.z, y: p.y, shape: f.shape, label: f.name + ' aufheben', taken: () => !!S.finds[f.id], hidden, onTake: gm => gm.takeFind(this, f) });
      this.finds.push({ id: f.id, x: p.x, z: p.z });
    }
    void N;
    // Briefe: einer auf dem Turm, einer gibt der Fehlerteufel
    buildItem(this, { id: 'r4l1', x: R4.tower.x + 1.5, z: R4.tower.z - 1.2, y: this.towerTop, shape: 'letter', glow: 0xffe0b0, label: 'Brief aufheben', kind: 'letter', taken: () => !!g.save.data.letters.r4l1, onTake: gm => gm.takeLetter('r4l1') });
    // Nachtrand-Spur: in der dunklen Nische im Canyon, sichtbar nur im Licht einer Laterne
    const ni = this.niche;
    buildItem(this, { id: 'trace_r4', x: ni.x + 1.5, z: ni.z - 1.2, y: ni.y + 0.2, shape: 'paper', glow: 0xffd8a0, label: 'Briefbogen aufheben', kind: 'trace',
      taken: () => !!g.save.data.traces.r4, hidden: () => !g.stamps.litAt(this, ni.x, ni.z), onTake: gm => gm.takeTrace('r4') });
    // Schlafsand
    const sand = [[8, 170], [-20, 120], [40, 130], [80, 110], [-60, 100], [60, 70], [-90, 62], [-140, 40, 'canyon'], [100, 36, 'canyon'],
      [-60, -10], [-130, -60], [0, -50], [120, -60], [100, -100]];
    sand.forEach(([x, z, a], i) => {
      if (a === 'canyon') { buildSand(this, { id: 's' + i, x, z: this.canyonZ(x) - 3, amount: 3 }); return; }
      buildSand(this, { id: 's' + i, x, z, amount: 3 });
    });
    // Sternstein auf einer Düne
    const ss = R4.starStone, sy = this.ground(ss.x, ss.z);
    const stone = this.mesh(new THREE.DodecahedronGeometry(0.9, 0), this.mats.stone); stone.scale.set(1, 0.6, 0.8); stone.position.set(ss.x, sy + 0.4, ss.z);
    this.cyl(ss.x, ss.z, 0.9, sy - 1, sy + 0.9, 'stone', true);
    this.interact({ id: 'starstone', pos: V3(ss.x, sy + 1, ss.z), radius: 2.4, label: () => 'Sternstein', action: gm => gm.starStone(this) });
  }

  // ================================================================ Fünf Druckfehler für den Fehlerteufel
  buildErrata() {
    const g = this.game, S = this.save, M4 = this.M4;
    this.errata = [];
    for (const E of R4_ERRATA) {
      let x = E.x, z = E.z;
      const gy = this.ground(x, z);
      if (E.id === 'schild') {
        const post = this.mesh(new THREE.BoxGeometry(0.15, 2.2, 0.15), this.mats.woodDark); post.position.set(x, gy + 1.1, z);
        const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const c = cv.getContext('2d');
        c.fillStyle = '#b89a6a'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#2a1a10'; c.font = 'bold 64px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PAPIERWÜSSTE', 256, 66);
        const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
        const sg = this.mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshStandardMaterial({ map: tx, side: THREE.DoubleSide, roughness: 0.9 })); sg.position.set(x, gy + 1.9, z); sg.rotation.y = 0.4;
      } else if (E.id === 'nadel') {
        const ped = this.mesh(new THREE.CylinderGeometry(0.3, 0.5, 1.4, 8), this.mats.stone); ped.position.set(x, gy + 0.7, z);
        for (const s of [-1, 1]) { const n = this.mesh(new THREE.OctahedronGeometry(1, 0).scale(0.2, 0.1, 1.1), M4.needleRed); n.position.set(x + s * 0.55 * 0, gy + 1.55, z + s * 0.55); }
      } else if (E.id === 'atlas') {
        const cv = document.createElement('canvas'); cv.width = 128; cv.height = 512; const c = cv.getContext('2d');
        c.fillStyle = '#2c466a'; c.fillRect(0, 0, 128, 512); c.fillStyle = '#e0c070'; c.font = 'bold 58px Georgia'; c.textAlign = 'center';
        'ATALS'.split('').forEach((ch, i) => c.fillText(ch, 64, 90 + i * 84));
        const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
        const b = this.mesh(new THREE.BoxGeometry(0.6, 2.4, 1.8), [M4.pages, M4.pages, M4.pages, M4.pages, new THREE.MeshStandardMaterial({ map: tx }), M4.pages]); b.position.set(x, gy + 1.2, z); b.rotation.y = -0.3;
      } else if (E.id === 'schatten') {
        const post = this.mesh(new THREE.CylinderGeometry(0.12, 0.15, 2.6, 8), this.mats.woodDark); post.position.set(x, gy + 1.3, z);
        // Schatten zeigt zur Sonne: ein gemalter Schatten, der in die falsche Richtung fällt
        const sh = this.dyn(this.mesh(new THREE.PlaneGeometry(0.4, 4), new THREE.MeshBasicMaterial({ color: 0x3a3226, transparent: true, opacity: 0.45, depthWrite: false }), { shadow: false, receive: false }));
        sh.rotation.x = -Math.PI / 2; sh.position.set(x, gy + 0.06, z);
        this.updaters.push(() => { const s = skyUniforms.uSunDir.value; const a = Math.atan2(s.x, s.z); sh.rotation.z = a; sh.position.set(x + Math.sin(a) * 2, gy + 0.06, z + Math.cos(a) * 2); });
      } else if (E.id === 'palme') {
        const tr = this.mesh(new THREE.CylinderGeometry(0.2, 0.12, 6, 8), M4.quill); tr.position.set(x, gy + 3, z);
        for (let k = 0; k < 6; k++) { const v = this.mesh(new THREE.PlaneGeometry(0.8, 3), M4.vane); v.position.set(x + Math.cos(k) * 1.1, gy + 0.9, z + Math.sin(k) * 1.1); v.rotation.set(-0.9, k, 0); }
        const nib = this.mesh(new THREE.ConeGeometry(0.22, 0.6, 6), M4.nib); nib.position.set(x, gy + 6.3, z);
      }
      // roter Kringel, sobald angestrichen
      const ring = this.dyn(this.mesh(new THREE.TorusGeometry(1.6, 0.08, 6, 28), new THREE.MeshBasicMaterial({ color: 0xd03020 }), { shadow: false, receive: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(x, gy + 0.15, z);
      this.updaters.push(() => { ring.visible = !!S.errata[E.id]; });
      this.interact({
        id: 'errata_' + E.id, pos: V3(x, gy + 1.2, z), radius: 3.0, enabled: () => !S.errata[E.id],
        label: () => 'Hier stimmt etwas nicht', action: gm => this.markErratum(E),
      });
      this.errata.push({ ...E, y: gy });
    }
  }
  markErratum(E) {
    const g = this.game, S = this.save;
    S.errata[E.id] = true;
    g.audio.play('quill');
    const n = Object.keys(S.errata).length;
    if (!g.quests.active('r4_errata') && !g.quests.done('r4_errata')) g.quests.start('r4_errata', true);
    g.toast(`Druckfehler: ${E.name}`, `${E.text} (${n} / 5)`, 6);
    if (n >= 5) g.quests.set('r4_errata', 'back', true);
    g.persist();
  }

  // ================================================================ Geheimnisse für spätere Werkzeuge
  buildSecrets() {
    const T = R4.tower;
    buildGlideTarget(this, { id: 'tafelberg', x: T.x + 36, z: T.z + 12, top: this.towerTop - 8, r: 5, kind: 'mesa', name: 'Tafelberg aus Landkarten', text: 'Oben flattert eine rote Fahne. Auf der obersten Karte ist genau dieser Berg eingezeichnet, mit einem Kreuz: „Hier stand ich.“' });
    buildSecret(this, { id: 'tafelberg', x: T.x - 1.5, z: T.z - 1.5, y: this.towerTop, tool: 'sail', name: 'Blick nach Osten', text: 'Weit im Osten steht ein Tafelberg aus gestapelten Landkarten. Oben flattert eine Fahne. Zu weit zum Springen. Gleiten müsste man können.' });
    const Sv = R4.serai;
    buildSecret(this, { id: 'tintenschrift', x: Sv.x - 8, z: Sv.z - 3.5, y: this.seraiY, tool: 'lantern', name: 'Leere Wand', text: 'Die Wand ist leer, aber sie riecht nach frischer Tinte. Als hätte jemand mit unsichtbarer Schrift etwas daraufgeschrieben.' });
    for (const s of [-1, 1]) { const ax = 46 + s * 18, az = -84, ay = this.ground(ax, az); const ring = this.mesh(new THREE.TorusGeometry(0.4, 0.06, 6, 14), this.mats.iron); ring.position.set(ax, ay + 3, az); const post = this.mesh(new THREE.CylinderGeometry(0.15, 0.2, 3, 6), this.mats.woodDark); post.position.set(ax, ay + 1.5, az); }
    buildSecret(this, { id: 'treibanker', x: 22, z: -82, tool: 'thread', name: 'Zwei Anker', text: 'Zwei eiserne Ringe, dazwischen nur Treibsand. Mit einem Faden könnte man sich hinüberziehen.' });
    const P = R4.press;
    const blot = this.mesh(new THREE.CircleGeometry(1.4, 16), new THREE.MeshStandardMaterial({ color: 0x5a5a62, roughness: 1 }), { shadow: false }); blot.position.set(P.x - 6.35, this.pressY + 1.8, P.z + 1); blot.rotation.y = Math.PI / 2;
    buildSecret(this, { id: 'klecks', x: P.x - 5, z: P.z + 1, y: this.pressY, tool: 'eraser', name: 'Grauer Klecks', text: 'Ein grauer Klecks an der Wand, wie ein Fehler, den jemand nicht wegmachen konnte. Dahinter klingt die Wand hohl.' });
    // Große Nadel: liegt schräg an ihrem Sockel und dient als Rampe; oben ist ein Vermessungspunkt
    const B = R4.bigNeedle, by = this.ground(B.x, B.z), top = by + 7;
    this.bigNeedleTop = top;
    const ped = this.mesh(new THREE.CylinderGeometry(1.8, 2.4, 7, 12), this.mats.stone); ped.position.set(B.x, by + 3.5, B.z);
    this.cyl(B.x, B.z, 2.4, by - 1, top, 'stone', true);
    const len = 15, ex = B.x + 3.0, rx = B.x + 15, rz = B.z, ry = this.ground(rx, B.z);
    const rise = top - ry, yaw = Math.atan2(ex - rx, 0);
    const ng = new THREE.OctahedronGeometry(1, 0); ng.scale(0.9, 0.35, len / 2); ng.rotateX(-Math.atan2(rise, rx - ex)); ng.rotateY(yaw); ng.translate((rx + ex) / 2 - 0.6, ry + rise / 2, rz);
    this.mesh(ng, this.M4.needleRed);
    this.colliders.push({ type: 'ramp', x: (rx + ex) / 2, z: rz, hx: 0.8, hz: (rx - ex) / 2, yA: ry, yB: top, yaw, mat: 'stone' });
    this.colliders.push({ type: 'box', x: ex - 0.6, z: rz, hx: 0.65, hz: 0.8, y0: top - 0.3, y1: top, yaw: 0, mat: 'stone' });
  }

  // ================================================================ Papierschnipsel im Wind, Hitzeflimmern
  buildDust() {
    const N = 360, pos = new Float32Array(N * 3), ph = new Float32Array(N), col = new Float32Array(N * 3), r = rng(461);
    const pal = [[0.95, 0.92, 0.86], [0.86, 0.4, 0.38], [0.4, 0.58, 0.82], [0.9, 0.76, 0.3], [0.46, 0.7, 0.5]];
    for (let i = 0; i < N; i++) { pos[i * 3] = r.range(-40, 40); pos[i * 3 + 1] = r.range(0.1, 6); pos[i * 3 + 2] = r.range(-40, 40); ph[i] = r() * TAU; const c = pal[i % 5]; col.set(c, i * 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aPh', new THREE.BufferAttribute(ph, 1)); geo.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uCam: { value: V3() }, uScale: { value: 300 }, uWind: { value: new THREE.Vector2(1, 0.3) } },
      vertexShader: `attribute float aPh; attribute vec3 aCol; uniform float uTime, uScale; uniform vec3 uCam; uniform vec2 uWind; varying vec3 vC; varying float vA;
        void main() {
          vec3 p = position;
          p.xz += uWind * uTime * (2.0 + fract(aPh) * 2.0);
          p.y += sin(uTime * 1.7 + aPh * 3.0) * 0.4;
          p.xz = mod(p.xz - uCam.xz + 40.0, 80.0) - 40.0 + uCam.xz;
          p.y += uCam.y - 2.0;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vC = aCol; vA = 0.6 + 0.4 * sin(uTime * 6.0 + aPh * 9.0);
          gl_PointSize = uScale * 0.05 / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `varying vec3 vC; varying float vA; void main() { vec2 q = abs(gl_PointCoord - 0.5); if (max(q.x, q.y * 1.6) > 0.5) discard; gl_FragColor = vec4(vC * vA, 1.0); }`,
    });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.userData.dyn = true; this.add(pts); this.disposables.push(pts);
    this.updaters.push((dt, t, cam) => {
      mat.uniforms.uTime.value = t; mat.uniforms.uCam.value.copy(cam.position);
      mat.uniforms.uScale.value = innerHeight * this.game.pipeline.pixelRatio;
      mat.uniforms.uWind.value.set(this.game.windVec.x, this.game.windVec.y);
    });
  }

  // ================================================================ Vermessung: Atlas-Turm, Große Nadel, Letternturm
  buildSurveys() {
    const T = R4.tower, B = R4.bigNeedle, W = R4.waterTower, ps = this.pier.end, C = R4.camp;
    const lm = {
      turm: { name: 'Atlas-Turm', x: T.x, z: T.z, y: this.towerTop + 1 },
      nadel: { name: 'Große Nadel', x: B.x, z: B.z, y: this.bigNeedleTop + 1 },
      lettern: { name: 'Letternturm', x: W.x, z: W.z, y: this.waterTop + 2.4 },
      lager: { name: 'Zelt des Landvermessers', x: C.x - 4, z: C.z - 3, y: this.campY + 3.4 },
      boje: { name: 'Leuchtboje am Steg', x: ps.x, z: ps.z, y: this.pier.deckY + 4 },
      serai: { name: 'Karawanserei', x: R4.serai.x, z: R4.serai.z, y: this.seraiY + 6 },
      druck: { name: 'Druckerei', x: R4.press.x, z: R4.press.z, y: this.pressY + 5.5 },
    };
    buildSurvey(this, { id: 'atlas', name: 'Atlas-Turm', x: T.x - 1.2, z: T.z + 1.2, y: this.towerTop, radius: 130, pillar: true, landmarks: [lm.lager, lm.boje, lm.serai, lm.lettern] });
    buildSurvey(this, { id: 'nadel', name: 'Große Nadel', x: B.x - 0.6, z: B.z + 0.6, y: this.bigNeedleTop, radius: 110, pillar: false, landmarks: [lm.turm, lm.serai, lm.lettern] });
    buildSurvey(this, { id: 'lettern', name: 'Letternturm', x: W.x - 2.9, z: W.z, y: this.waterTop, radius: 120, pillar: false, landmarks: [lm.druck, lm.nadel, lm.turm, lm.serai] });
  }

  // ================================================================ Karte, Ereignisse
  mapOverlay(ctx, toC, scale) {
    // Planquadrate: die Wüste ist eine Karte
    ctx.save();
    ctx.strokeStyle = 'rgba(60,50,90,0.35)'; ctx.lineWidth = 1;
    ctx.fillStyle = 'rgba(40,30,70,0.75)'; ctx.font = `${Math.max(10, 14 * scale)}px Georgia`; ctx.textAlign = 'center';
    for (let k = 0; k <= 8; k++) {
      const v = -200 + k * 50;
      let [ax, ay] = toC(v, -200), [bx, by] = toC(v, 200); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      [ax, ay] = toC(-200, v); [bx, by] = toC(200, v); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      if (k < 8) { const [lx, ly] = toC(v + 25, -196); ctx.fillText(COLS[k], lx, ly); const [nx, ny] = toC(-194, v + 28); ctx.fillText(String(k + 1), nx, ny); }
    }
    const O = R4.oasis, [ox, oy] = toC(O.x, O.z);
    ctx.strokeStyle = 'rgba(200,100,90,0.6)'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(ox, oy, O.quick[1] * scale, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    for (const sp of this.printSpots) { const [sx, sy] = toC(sp.x, sp.z); ctx.strokeStyle = 'rgba(40,30,90,0.85)'; ctx.strokeRect(sx - 3, sy - 3, 6, 6); }
    ctx.restore();
  }
  onSurveyed(id) {
    const g = this.game;
    if (id === 'atlas') {
      if (g.quests.reached('r4_main', 'tower') && !g.quests.reached('r4_main', 'bridge')) {
        g.quests.set('r4_main', 'bridge', true);
        setTimeout(() => g.toast('Von hier oben liest man den Wind.', 'Im Dünental östlich des Lagers schreibt er zwei Zeichen in den Sand. Ein Planquadrat.', 8), 2500);
      }
    }
  }
  onEnter(first) {
    const g = this.game;
    g.audio.setTheme('r4');
    if (first && (g.hour < 9 || g.hour > 17)) { g.hour = 15.4; g.atmos.envHour = -99; }   // beim ersten Mal: gleißender Nachmittag
  }
}
