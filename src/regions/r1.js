// Region 1 – Die Wäscheleinen-Weiden. Hügelwiesen bei spätsommerlicher Dämmerung, Laken bis zum Horizont,
// Wolkenkühe kopfüber am Himmel, ein Bauernhaus, das zu einem Turm aus zu vielen Stockwerken gewachsen ist.
// Traumregel: Ein Laken ist eine Tür, wenn der Wind es füllt. Gleiche Zeichen sind verbunden.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Region, V3 } from './region.js';
import { R1 } from './layouts.js';
import { buildPier, buildBeacon, buildSurvey, buildLadder, buildItem, buildSand, buildSecret, buildHouse, updateWindows, buildPerch, buildGlideTarget } from './kit.js';
import { SheetField, WINDS } from '../systems/sheets.js';
import { NPC, humanoid, scarecrowModel, cowModel, henModel, crowModel } from '../actors/npc.js';
import { makeRockGeo, makeTreeType } from '../world/vegetation.js';
import { R1_FINDS, LETTERS, MEMORIES, TRACES } from '../data/texts.js';
import { rng, clamp, damp, lerp } from '../core/math.js';
import { skyUniforms } from '../world/sky.js';

export class Wascheleinen extends Region {
  constructor(game) { super(game, R1); this.music = 'r1'; }

  get wind() { return this.save.wind ?? 0; }
  windVec() { const w = WINDS[this.wind].vec; return { x: w[0], y: w[1] }; }

  populate() {
    this.river = this.data.rivers[0];
    buildPier(this, R1.pier);
    for (const b of [
      { id: 'huegel', name: 'Hügelfeuer', x: -70, z: 90 }, { id: 'muehle', name: 'Mühlenfeuer', x: 22, z: 40 },
      { id: 'hof', name: 'Hoffeuer', x: 6, z: -84 }, { id: 'feld', name: 'Feldfeuer', x: 126, z: -56 },
    ]) buildBeacon(this, b);
    this.sheets = new SheetField(this);
    this.buildMill();
    this.buildBridge();
    this.buildStones();
    this.buildLogPuzzle();
    this.buildTower();
    this.buildLines();
    this.buildFelsnadel();
    this.sheets.finish();
    this.buildScarecrow();
    this.buildFarmyard();
    this.buildField();
    this.buildWascheBaum();
    this.buildResidents();
    this.buildCollectibles();
    this.buildSecrets();
    buildPerch(this, { id: 'heuschober', x: -46, z: 136, h: 8, r: 3, mat: this.mats.thatch, dx: 14, label: 'Heu', hint: 'Der höchste Heuschober im Land. Oben liegt etwas Helles. Hinauf kommt man nur mit einer Treppe.' });
    this.buildDoor();
    this.buildFarLighthouse();
    this.updaters.push((dt, t, cam, player) => {
      updateWindows(this.mats);
      if (this.game.state === 'play') this.sheets.update(dt, player, this.windVec());
    });
  }

  // ---------------- Hilfen ----------------
  riverNear(x, z) {
    const P = this.river.pts; let b = 1e9, bi = 0;
    for (let k = 0; k < P.length; k += 2) { const d = Math.hypot(P[k] - x, P[k + 1] - z); if (d < b) { b = d; bi = k / 2; } }
    const i0 = Math.max(0, bi - 1), i1 = Math.min(P.length / 2 - 1, bi + 1);
    const tx = P[i1 * 2] - P[i0 * 2], tz = P[i1 * 2 + 1] - P[i0 * 2 + 1], l = Math.hypot(tx, tz);
    return { x: P[bi * 2], z: P[bi * 2 + 1], level: this.river.water[bi], tx: tx / l, tz: tz / l };
  }
  ring(x, z, y, rIn, rOut, segs = 12, mat = 'wood') {
    for (let k = 0; k < segs; k++) {
      const a = (k + 0.5) / segs * Math.PI * 2, rm = (rIn + rOut) / 2;
      this.box(x + Math.cos(a) * rm, z + Math.sin(a) * rm, Math.PI * rm / segs + 0.15, (rOut - rIn) / 2, y - 0.4, y, a + Math.PI / 2, mat);
    }
  }

  // ---------------- Mühle mit Galerie, Windhebel und Flügeln ----------------
  buildMill() {
    const M = R1.mill, g0 = this.ground(M.x, M.z);
    const grp = new THREE.Group(); grp.position.set(M.x, g0, M.z); this.add(grp);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 3.6, 9, 8), this.mats.brick); body.position.y = 4.5; body.castShadow = body.receiveShadow = true; grp.add(body);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.75, 1.2, 8), this.mats.plaster); band.position.y = 8.2; grp.add(band);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(3.1, 2.8, 8), this.mats.thatch); cap.position.y = 10.4; cap.castShadow = true; grp.add(cap);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.0), this.mats.woodDark); door.position.set(0, 1.0, 3.45); door.rotation.x = -0.12; grp.add(door);
    this.cyl(M.x, M.z, 3.3, g0 - 1, g0 + 11.5, 'stone');
    // Galerie auf 7 m, Geländer
    const gy = g0 + 7;
    const deck = new THREE.Mesh(new THREE.RingGeometry(2.6, 4.8, 24), this.mats.wood); deck.rotation.x = -Math.PI / 2; deck.position.set(M.x, gy + 0.02, M.z); deck.receiveShadow = true; this.add(deck);
    const under = deck.clone(); under.rotation.x = Math.PI / 2; under.position.y = gy - 0.12; this.add(under);
    this.ring(M.x, M.z, gy, 2.7, 4.8, 16);
    const rails = [];
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; const p = new THREE.CylinderGeometry(0.04, 0.04, 1.0, 4); p.translate(M.x + Math.cos(a) * 4.7, gy + 0.5, M.z + Math.sin(a) * 4.7); rails.push(p); }
    const top = new THREE.TorusGeometry(4.7, 0.04, 4, 40); top.rotateX(Math.PI / 2); top.translate(M.x, gy + 1.0, M.z); rails.push(top);
    this.mesh(mergeGeometries(rails.map(r => r.toNonIndexed())), this.mats.woodDark, { shadow: false });
    for (let k = 0; k < 16; k++) { const a = (k + 0.5) / 16 * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))) < 0.25) continue; this.box(M.x + Math.cos(a) * 4.85, M.z + Math.sin(a) * 4.85, 1.0, 0.1, gy, gy + 1.1, a + Math.PI / 2, 'wood'); }
    // Leiter an der Südseite (Lücke im Geländer)
    buildLadder(this, { x: M.x, z: M.z + 5.05, y0: g0, y1: gy, yaw: 0, top: V3(M.x, gy + 0.05, M.z + 3.6), name: 'Mühlenleiter' });
    // Flügel
    const sails = this.dyn(new THREE.Group()); sails.position.set(0, 9.4, 0); grp.add(sails);
    const rotor = new THREE.Group(); sails.add(rotor);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.6, 8), this.mats.woodDark); hub.rotation.x = Math.PI / 2; rotor.add(hub);
    for (let k = 0; k < 4; k++) {
      const arm = new THREE.Group(); arm.rotation.z = k * Math.PI / 2; rotor.add(arm);
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 7.2, 0.18), this.mats.woodDark); beam.position.y = 3.6; beam.castShadow = true; arm.add(beam);
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 5.6), this.mats.cloth); cloth.position.set(0.85, 4.2, 0.05); cloth.castShadow = true; arm.add(cloth);
      for (let q = 0; q < 6; q++) { const lat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, 0.05), this.mats.woodDark); lat.position.set(0.8, 1.6 + q * 0.95, 0.08); arm.add(lat); }
    }
    rotor.position.z = 0;
    this.millSails = sails; this.millRotor = rotor;
    // Theodolit und Windhebel auf der Galerie
    buildSurvey(this, {
      id: 'muehle', name: 'Mühle', x: M.x + 3.6, z: M.z - 1.2, y: gy, radius: 125, pillar: false,
      landmarks: [
        { name: 'Hof-Turm', x: R1.tower.x, z: R1.tower.z, y: this.ground(R1.tower.x, R1.tower.z) + 29 },
        { name: 'Wäschebaum', x: R1.wascheBaum.x, z: R1.wascheBaum.z, y: this.ground(R1.wascheBaum.x, R1.wascheBaum.z) + 15 },
        { name: 'Felsnadel', x: R1.felsnadel.x, z: R1.felsnadel.z, y: this.ground(R1.felsnadel.x, R1.felsnadel.z) + 24 },
        { name: 'Leuchtboje am Steg', x: this.pier.end.x, z: this.pier.end.z, y: this.pier.deckY + 4 },
      ],
    });
    const lever = this.dyn(new THREE.Group()); lever.position.set(M.x - 3.5, gy, M.z - 1.6); this.add(lever);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.05, 6, 16), this.mats.iron); wheel.position.y = 1.0; lever.add(wheel);
    for (let k = 0; k < 4; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.04, 0.04), this.mats.iron); sp.position.y = 1.0; sp.rotation.z = k * Math.PI / 4; lever.add(sp); }
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, 0.12), this.mats.woodDark); post.position.y = 0.5; lever.add(post);
    const vane = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 4), this.mats.brass); vane.rotation.x = Math.PI / 2; vane.position.y = 1.6; lever.add(vane);
    this.vane = vane; this.wheel = wheel;
    this.interact({
      id: 'windlever', pos: V3(M.x - 3.5, gy + 1, M.z - 1.6), radius: 1.8,
      label: () => `Wind drehen (jetzt ${WINDS[this.wind].name})`,
      action: g => g.turnWind(this),
    });
    this.updaters.push((dt, t) => {
      const w = this.windVec();
      const tgt = Math.atan2(-w.x, -w.y);    // Flügel stehen gegen den Wind
      sails.rotation.y = damp(sails.rotation.y, tgt, 1.5, dt);
      sails.position.set(Math.sin(sails.rotation.y) * 3.0, 9.4, Math.cos(sails.rotation.y) * 3.0);
      rotor.rotation.z += dt * 0.6 * this.game.windStrength;
      vane.rotation.y = Math.atan2(w.x, w.y); wheel.rotation.z = damp(wheel.rotation.z, this.wind * Math.PI / 2, 4, dt);
    });
    this.millGallery = V3(M.x, gy, M.z);
  }

  // ---------------- Zugbrücke über den Bach (senkt sich nach der Vermessung der Mühle) ----------------
  buildBridge() {
    const rv = this.riverNear(R1.bridge.x, R1.bridge.z);
    const px = -rv.tz, pz = rv.tx;                 // quer zum Bach
    const half = 7;
    const ax = rv.x - px * half, az = rv.z - pz * half, bx = rv.x + px * half, bz = rv.z + pz * half;
    const ya = this.ground(ax, az), yb = this.ground(bx, bz);
    const yaw = Math.atan2(px, pz);
    const deck = new THREE.Group(); deck.position.set(ax, ya + 0.2, az); deck.rotation.y = yaw; this.add(deck);
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, half * 2), this.mats.wood); plank.position.z = half; plank.castShadow = plank.receiveShadow = true;
    const tilt = this.dyn(new THREE.Group()); deck.add(tilt); tilt.add(plank);
    for (const s of [-1, 1]) { const rl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, half * 2), this.mats.woodDark); rl.position.set(s * 1.25, 0.5, half); tilt.add(rl); }
    // Ketten-Pfosten
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4, 0.25), this.mats.woodDark); p.position.set(ax + Math.cos(yaw) * s * 1.6, ya + 2, az - Math.sin(yaw) * s * 1.6); p.castShadow = true; this.add(p); }
    const slope = Math.atan2(yb - ya, half * 2);
    const col = { type: 'ramp', x: rv.x, z: rv.z, hx: 1.3, hz: half, yA: ya + 0.25, yB: yb + 0.25, yaw, mat: 'wood' };
    this.colliders.push(col);
    this.bridgeTilt = tilt;
    const down = () => !!this.save.surveyed.muehle;
    this.updaters.push((dt) => {
      const tgt = down() ? -slope : -1.25;
      tilt.rotation.x = damp(tilt.rotation.x, tgt, 1.2, dt);
      col.yA = down() ? ya + 0.25 : -99; col.yB = down() ? yb + 0.25 : -99;
    });
    tilt.rotation.x = down() ? -slope : -1.25;
  }

  // ---------------- Trittsteine (wandern, solange nicht vermessen) ----------------
  buildStones() {
    const rv = this.riverNear(R1.stones.x, R1.stones.z);
    const px = -rv.tz, pz = rv.tx;
    const n = 6, span = 16;
    const stones = [];
    const geoS = makeRockGeo(41, 2); geoS.scale(0.8, 0.5, 0.8);
    const cfgs = [];
    const r = rng(5);
    // Konfiguration 0: gerade Reihe, gut springbar. Andere: verstreut, manche Lücken zu groß.
    cfgs.push(Array.from({ length: n }, (_, i) => [rv.x + px * (-span / 2 + i * span / (n - 1)), rv.z + pz * (-span / 2 + i * span / (n - 1))]));
    for (let c = 1; c < 4; c++) cfgs.push(Array.from({ length: n }, (_, i) => [rv.x + px * (-span / 2 + i * span / (n - 1)) + rv.tx * r.range(-7, 7), rv.z + pz * (-span / 2 + i * span / (n - 1)) + rv.tz * r.range(-7, 7)]));
    const top = rv.level + 0.35;
    for (let i = 0; i < n; i++) {
      const m = this.mesh(geoS, this.mats.stone); m.position.y = top - 0.15;
      const c = this.cyl(0, 0, 0.75, top - 3, top, 'rock', true);
      this.dyn(m); stones.push({ m, c });
    }
    const dr = {
      id: 'stones', x: rv.x, z: rv.z, y: rv.level, r: 10, configs: cfgs.length, helpful: 0, current: -1, every: 4,
      apply: k => { stones.forEach((s, i) => { const [x, z] = cfgs[k][i]; s.m.position.x = x; s.m.position.z = z; s.c.x = x; s.c.z = z; }); this.collision?.rebuild(); },
    };
    dr.apply(this.isStable(rv.x, rv.z) ? 0 : 2); dr.current = this.isStable(rv.x, rv.z) ? 0 : 2;
    this.drifters.push(dr);
    const shimmer = this.sprite(V3(rv.x, rv.level + 1, rv.z), 0.01, 0xd0e0ff, 0.6);
    dr.onShimmer = k => shimmer.scale.setScalar(k * 18);
  }

  // ---------------- Fels im Bach mit wanderndem Treibholz-Steg (Wäscheklammer 2) ----------------
  buildLogPuzzle() {
    const rv = this.riverNear(R1.logRock.x, R1.logRock.z);
    const rock = this.mesh(makeRockGeo(77, 3), this.mats.stone); rock.scale.set(1.6, 1.2, 1.6); rock.position.set(rv.x, rv.level - 0.2, rv.z);
    const rockTop = rv.level + 0.9;
    this.cyl(rv.x, rv.z, 1.4, rv.level - 3, rockTop, 'rock', true);
    // Treibholz
    const log = this.mesh(new THREE.CylinderGeometry(0.28, 0.32, 6.4, 8), this.mats.woodDark); log.rotation.z = Math.PI / 2;
    const logG = this.dyn(new THREE.Group()); logG.add(log); this.add(logG);
    log.position.set(0, 0, 0);
    const px = -rv.tz, pz = rv.tx;
    const bankX = rv.x + px * 4.2, bankZ = rv.z + pz * 4.2;
    const bankY = this.ground(bankX + px * 1.5, bankZ + pz * 1.5);
    const col = { type: 'ramp', x: 0, z: 0, hx: 0.38, hz: 3.0, yA: 0, yB: 0, yaw: 0, mat: 'wood' };
    this.colliders.push(col);
    const cfgs = [
      { x: (rv.x + bankX) / 2 + px * 0.6, z: (rv.z + bankZ) / 2 + pz * 0.6, yaw: Math.atan2(px, pz), yA: rockTop - 0.1, yB: bankY + 0.15, bridge: true },
      { x: rv.x + rv.tx * 7, z: rv.z + rv.tz * 7, yaw: Math.atan2(rv.tx, rv.tz), yA: rv.level + 0.1, yB: rv.level + 0.1 },
      { x: bankX + px * 3 + rv.tx * 4, z: bankZ + pz * 3 + rv.tz * 4, yaw: Math.atan2(rv.tx, rv.tz) + 0.4, yA: -99, yB: -99 },
    ];
    const dr = {
      id: 'log', x: rv.x, z: rv.z, y: rv.level, r: 7, configs: cfgs.length, helpful: 0, current: -1, every: 5,
      apply: k => {
        const c = cfgs[k];
        logG.position.set(c.x, (c.yA + c.yB) / 2 - 0.15, c.z); logG.rotation.set(0, c.yaw + Math.PI / 2, 0);
        log.rotation.set(0, 0, Math.PI / 2 + (c.bridge ? Math.atan2(c.yB - c.yA, 6) : 0));
        Object.assign(col, { x: c.x, z: c.z, yaw: c.yaw, yA: c.bridge ? c.yA : -99, yB: c.bridge ? c.yB : -99 });
        this.collision?.rebuild();
      },
    };
    const start = this.isStable(rv.x, rv.z) ? 0 : 1;
    dr.apply(start); dr.current = start;
    this.drifters.push(dr);
    const sh = this.sprite(V3(rv.x, rv.level + 1, rv.z), 0.01, 0xd0e0ff, 0.6);
    dr.onShimmer = k => sh.scale.setScalar(k * 14);
    this.pinSpots = this.pinSpots || {};
    this.pinSpots.bach = V3(rv.x, rockTop, rv.z);
  }

  // ---------------- Hof-Turm: Zimmer übereinander ----------------
  buildTower() {
    const T = R1.tower, g0 = this.ground(T.x, T.z);
    const FH = 3.0, levels = 9;
    this.towerRooms = [];
    const r = rng(9);
    const wallMats = [this.mats.plaster, this.mats.brick, this.mats.woodPaint];
    for (let i = 0; i < levels; i++) {
      const y = g0 + 0.1 + i * FH;
      const ox = Math.sin(i * 1.3) * 0.7, oz = Math.cos(i * 0.9) * 0.6;
      const yaw = (i === 7 ? 0 : (r() - 0.5) * 0.3);
      const w = i === 8 ? 5.6 : 6.6 + r.range(-0.4, 0.6), d = i === 8 ? 4.8 : 5.6 + r.range(-0.3, 0.4);
      const cx = T.x + ox, cz = T.z + oz;
      const cs = Math.cos(yaw), sn = Math.sin(yaw);
      const L = (lx, lz, ly = 0) => V3(cx + cs * lx + sn * lz, y + ly, cz - sn * lx + cs * lz);
      const grp = new THREE.Group(); grp.position.set(cx, y, cz); grp.rotation.y = yaw; this.add(grp);
      const wm = wallMats[i % 3];
      const parts = [];
      const wall = (px, pz, sx, sz, h = FH - 0.2) => { const g = new THREE.BoxGeometry(sx, h, sz); g.translate(px, h / 2 + 0.15, pz); parts.push(g.toNonIndexed()); const p = L(px, pz); this.box(p.x, p.z, sx / 2, sz / 2, y, y + h + 0.15, yaw, 'wood'); };
      wall(0, -d / 2, w, 0.2);
      wall(-w / 2, 0, 0.2, d);
      wall(w / 2, 0, 0.2, d);
      if (i === 8) { wall(-w / 4 - 0.3, d / 2, w / 2 - 0.6, 0.2); wall(w / 4 + 0.3, d / 2, w / 2 - 0.6, 0.2); }  // Dachboden fast geschlossen, Dachfenster in der Mitte
      const walls = new THREE.Mesh(mergeGeometries(parts), wm); walls.castShadow = walls.receiveShadow = true; grp.add(walls);
      const fl = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.2, d + 0.3), this.mats.wood); fl.position.y = 0.05; fl.castShadow = fl.receiveShadow = true; grp.add(fl);
      this.box(cx, cz, (w + 0.3) / 2, (d + 0.3) / 2, y - 0.4, y + 0.15, yaw, 'wood');
      // Fensterlicht in der Rückwand
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.9), this.mats.windowLit); win.position.set(w / 4, 1.7, -d / 2 - 0.11); win.rotation.y = Math.PI; grp.add(win);
      this.towerRooms.push({ i, y, cx, cz, yaw, w, d, L, grp });
    }
    // Dach über dem Dachboden: flache Terrasse mit Geländer (Vermessungspunkt)
    const top = this.towerRooms[8];
    const roofY = top.y + FH;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(top.w + 0.6, 0.25, top.d + 0.6), this.mats.roof); roof.position.y = FH; roof.castShadow = true; top.grp.add(roof);
    this.box(top.cx, top.cz, (top.w + 0.6) / 2, (top.d + 0.6) / 2, roofY - 0.3, roofY + 0.12, top.yaw, 'wood');
    for (const [lx, lz, sx, sz] of [[0, -(top.d + 0.6) / 2, top.w + 0.6, 0.06], [-(top.w + 0.6) / 2, 0, 0.06, top.d + 0.6], [(top.w + 0.6) / 2, 0, 0.06, top.d + 0.6]]) {
      const rl = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.9, sz), this.mats.woodDark); rl.position.set(lx, FH + 0.55, lz); top.grp.add(rl);
      const p = top.L(lx, lz); this.box(p.x, p.z, sx / 2 + 0.05, sz / 2 + 0.05, roofY, roofY + 1.0, top.yaw, 'wood');
    }
    buildSurvey(this, {
      id: 'turm', name: 'Hof-Turm', ...(() => { const p = top.L(1.2, -0.8, FH + 0.12); return { x: p.x, z: p.z, y: p.y }; })(), radius: 130, pillar: false,
      landmarks: [
        { name: 'Felsnadel', x: R1.felsnadel.x, z: R1.felsnadel.z, y: this.ground(R1.felsnadel.x, R1.felsnadel.z) + 24 },
        { name: 'Gewächshaus', x: R1.greenhouse.x, z: R1.greenhouse.z, y: this.ground(R1.greenhouse.x, R1.greenhouse.z) + 3 },
        { name: 'Graue Scheune', x: R1.barn.x, z: R1.barn.z, y: this.ground(R1.barn.x, R1.barn.z) + 6 },
        { name: 'Mühle', x: R1.mill.x, z: R1.mill.z, y: this.ground(R1.mill.x, R1.mill.z) + 11 },
      ],
    });
    // Balkon im 7. Stock mit Wäscheleine (Stern-Laken)
    const r7 = this.towerRooms[7];
    const bal = new THREE.Mesh(new THREE.BoxGeometry(r7.w + 0.3, 0.2, 3.4), this.mats.wood); bal.position.set(0, 0.05, r7.d / 2 + 1.7); bal.castShadow = true; r7.grp.add(bal);
    const bc = r7.L(0, r7.d / 2 + 1.7); this.box(bc.x, bc.z, (r7.w + 0.3) / 2, 1.7, r7.y - 0.4, r7.y + 0.15, r7.yaw, 'wood');
    for (const [lx, lz, sx, sz] of [[0, r7.d / 2 + 3.4, r7.w + 0.3, 0.06], [-(r7.w + 0.3) / 2, r7.d / 2 + 1.7, 0.06, 3.4], [(r7.w + 0.3) / 2, r7.d / 2 + 1.7, 0.06, 3.4]]) {
      const rl = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.9, sz), this.mats.woodDark); rl.position.set(lx, 0.6, lz); r7.grp.add(rl);
      const p = r7.L(lx, lz); this.box(p.x, p.z, sx / 2 + 0.05, sz / 2 + 0.05, r7.y, r7.y + 1.0, r7.yaw, 'wood');
    }
    this.balcony = { y: r7.y + 0.15, a: r7.L(-r7.w / 2 + 0.4, r7.d / 2 + 2.4), b: r7.L(r7.w / 2 - 0.4, r7.d / 2 + 2.4) };
    // Leitern zwischen den Stockwerken (2 -> 3 fehlt: vom Wind mitgenommen)
    for (let i = 0; i < 8; i++) {
      const A = this.towerRooms[i], B = this.towerRooms[i + 1];
      const sd = i % 2 ? 1 : -1;
      const lp = A.L(sd * (A.w / 2 - 0.9), -A.d / 2 + 0.7);
      const tp = B.L(sd * (B.w / 2 - 1.6), -B.d / 2 + 1.5, 0.15);
      if (i === 2) {
        const stub = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.9, 0.08), this.mats.woodDark); stub.position.set(lp.x, A.y + 0.6, lp.z); stub.rotation.y = A.yaw; this.add(stub);
        this.interact({ id: 'brokenladder', pos: V3(lp.x, A.y + 1, lp.z), radius: 1.8, label: () => 'Leiterstumpf', action: g => { g.toast('Hier fehlt eine Leiter.', 'Der Wind hat sie mitgenommen. Nach oben geht es nur von oben.'); g.audio.play('locked'); } });
        continue;
      }
      if (i === 7) continue;   // Dachboden: Luke, erst nach der Mutter
      buildLadder(this, { x: lp.x, z: lp.z, y0: A.y + 0.15, y1: B.y + 0.15, yaw: A.yaw, top: tp, name: 'Leiter' });
    }
    // Leiter vom Balkon aufs Dach (außen)
    const rl0 = r7.L(r7.w / 2 + 0.35, 0.6);
    buildLadder(this, { x: rl0.x, z: rl0.z, y0: r7.y + 0.15, y1: roofY + 0.12, yaw: r7.yaw - Math.PI / 2, top: top.L(1.4, 0.2, FH + 0.15), name: 'Dachleiter' });
    // Luke zum Dachboden
    const hatchPos = r7.L(r7.w / 2 - 1.0, -r7.d / 2 + 1.0, 0);
    const hatch = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 1.0), this.mats.woodDark); hatch.position.set(hatchPos.x, r7.y + FH - 0.05, hatchPos.z); this.add(hatch);
    this.interact({
      id: 'hatch', pos: V3(hatchPos.x, r7.y + 1.4, hatchPos.z), radius: 1.8,
      label: () => this.G.flags.r1Attic ? 'Zum Dachboden hinaufsteigen' : 'Luke zum Dachboden (verschlossen)',
      action: g => {
        if (!this.G.flags.r1Attic) { g.toast('Die Luke ist verriegelt.', 'Von oben. Vielleicht weiß die Frau am Balkon mehr.'); g.audio.play('locked'); return; }
        g.climbLadder(V3(hatchPos.x, r7.y + 0.15, hatchPos.z), this.towerRooms[8].L(0.6, 0.4, 0.15), r7.yaw, true);
      },
    });
    const att = this.towerRooms[8];
    const down = att.L(att.w / 2 - 1.0, -att.d / 2 + 1.0, 0.15);
    this.interact({ id: 'hatchdown', pos: V3(down.x, att.y + 1, down.z), radius: 1.6, label: () => 'Durch die Luke hinab', action: g => g.climbLadder(down, r7.L(r7.w / 2 - 1.6, -r7.d / 2 + 1.8, 0.15), r7.yaw, false) });
    // Dachboden: Staffelei mit Kinderzeichnung, Laterne mit Lichtscherbe
    const easel = new THREE.Group(); const ep = att.L(1.3, -1.2); easel.position.set(ep.x, att.y + 0.15, ep.z); easel.rotation.y = att.yaw + 0.4; this.add(easel);
    for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.5, 0.05), this.mats.woodDark); l.position.set(s * 0.35, 0.75, 0); l.rotation.z = s * 0.12; easel.add(l); }
    buildItem(this, {
      id: 'memory_r1', ...(() => { const p = att.L(1.3, -1.0); return { x: p.x, z: p.z, y: att.y + 0.9 }; })(), shape: 'drawing', glow: 0xffd8a0,
      label: 'Die Kinderzeichnung ansehen', taken: () => !!this.G.memories.r1,
      onTake: g => g.takeMemory('r1'),
    });
    buildItem(this, {
      id: 'shard_r1', ...(() => { const p = att.L(0, att.d / 2 - 0.6); return { x: p.x, z: p.z, y: att.y + 1.2 }; })(), shape: 'shard', glow: 0xfff4c0,
      label: 'Lichtscherbe aus der Laterne nehmen', taken: () => !!this.G.shards.r1,
      onTake: g => g.takeShard('r1'),
    });
    this.light(att.L(0, 0, 2.2), 0xffe0a0, () => (this.G.shards.r1 ? 2.5 : 6), 9);
    // Licht im 7. Stock
    this.light(r7.L(0, 0, 2.2), 0xffd8a0, () => 4, 10);
    this.light(this.towerRooms[4].L(0, 0, 2.2), 0xffd8a0, () => 3, 9);
    // Brief im 4. Stock (Schublade)
    const r4 = this.towerRooms[4];
    const dresser = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 0.5), this.mats.woodDark); const dp = r4.L(1.6, -r4.d / 2 + 0.5); dresser.position.set(dp.x, r4.y + 0.6, dp.z); dresser.rotation.y = r4.yaw; dresser.castShadow = true; this.add(dresser);
    buildItem(this, { id: 'r1l2', x: dp.x, z: dp.z, y: r4.y + 1.05, shape: 'letter', glow: 0xffe0b0, label: 'Brief aus der Schublade nehmen', kind: 'letter', taken: () => !!this.G.letters.r1l2, onTake: g => g.takeLetter('r1l2') });
    this.towerTop = roofY;
  }

  // ---------------- Wäscheleinen auf dem Leinenhügel ----------------
  buildLines() {
    const S = this.sheets, r = rng(21);
    const H = R1.hills[0];
    // dekorative Leinen in Reihen über den Hügel
    for (let k = 0; k < 16; k++) {
      const a = r() * 6.28, d = 14 + r() * 52;
      const cx = H.x + Math.cos(a) * d, cz = H.z + Math.sin(a) * d * 0.9;
      const ang = r() * Math.PI, len = 12 + r() * 10;
      const ax = cx - Math.cos(ang) * len / 2, az = cz - Math.sin(ang) * len / 2, bx = cx + Math.cos(ang) * len / 2, bz = cz + Math.sin(ang) * len / 2;
      if ([[-128, 74], [-44, 70], [-104, -2], [-96, 22], [H.x, H.z]].some(([x, z]) => Math.hypot(cx - x, cz - z) < 16)) continue;
      if (this.ground(ax, az) < 3 || this.ground(bx, bz) < 3) continue;
      S.line([ax, az], [bx, bz]);
    }
    // Leinen im Süden zur Wiese hin
    S.line([-70, 140], [-52, 136]); S.line([-8, 128], [10, 124]);
    // Portal-Leinen (genau Nord-Süd: füllen sich bei West-/Ostwind; genau West-Ost: bei Nord-/Südwind)
    const ns = (x, z, sym, len = 7) => S.line([x, z - len / 2], [x, z + len / 2], { sheets: [{ t: 0.5, w: 2.2, h: 2.2, sym }] });
    const ew = (x, z, sym, len = 7, extra = {}) => S.line([x - len / 2, z], [x + len / 2, z], { sheets: [{ t: 0.5, w: 2.2, h: 2.2, sym }], ...extra });
    ns(-128, 74, 0); ns(-44, 70, 0);                 // Kreis: zum Üben
    ns(-104, -2, 3);                                  // Mond: zur Felsnadel
    ew(-96, 22, 2);                                   // Stern: zum Turm-Balkon
    ew(62, -30, 1); ew(-36, 150, 1);                  // Welle: Weizenmeer <-> Steg
    // Stern-Gegenstück auf dem Balkon (exakt West-Ost, Pfähle auf dem Balkon)
    const B = this.balcony;
    const bz = (B.a.z + B.b.z) / 2;
    S.line([B.a.x, bz], [B.b.x, bz], { ya: B.y, yb: B.y, height: 2.6, sheets: [{ t: 0.5, w: 2.2, h: 2.1, sym: 2 }] });
    // Hinweis-Tafel bei den Kreis-Laken
    this.interact({
      id: 'kreis_hint', pos: V3(-44, this.ground(-44, 66) + 1, 66), radius: 3, label: () => 'Ein Laken mit eingesticktem Kreis',
      action: g => g.toast('Ein Kreis aus blauem Garn.', 'Auf dem Hügel im Westen weht ein Laken mit demselben Kreis. Der Wind bläht beide gerade auf.'),
    });
  }

  // ---------------- Felsnadel mit Mond-Laken und Wäscheklammer 3 ----------------
  buildFelsnadel() {
    const F = R1.felsnadel, g0 = this.ground(F.x, F.z);
    const rock = this.mesh(makeRockGeo(66, 4), this.mats.stone); rock.scale.set(5, 13, 5); rock.position.set(F.x, g0 + 8, F.z);
    const topY = g0 + 20.5;
    const plat = this.mesh(new THREE.CylinderGeometry(3.6, 4.2, 1.2, 12), this.mats.stone); plat.position.set(F.x, topY - 0.6, F.z);
    const grassTop = this.mesh(new THREE.CylinderGeometry(3.55, 3.55, 0.12, 12), new THREE.MeshStandardMaterial({ map: this.game.tex.grass, color: 0xc8d8a0 })); grassTop.position.set(F.x, topY + 0.02, F.z);
    this.cyl(F.x, F.z, 3.6, g0 - 2, topY + 0.05, 'rock', true);
    this.cyl(F.x, F.z, 4.4, g0 - 2, topY - 1.2, 'rock', false);
    this.sheets.line([F.x + 1.2, F.z - 3.2], [F.x + 1.2, F.z + 3.2], { ya: topY, yb: topY, sheets: [{ t: 0.5, w: 2.2, h: 2.1, sym: 3 }] });
    this.pinSpots = this.pinSpots || {};
    this.pinSpots.nadel = V3(F.x - 1.6, topY + 0.05, F.z);
    this.felsTop = topY;
  }

  // ---------------- Vogelscheuche, Krähen, festgebundene Laken ----------------
  buildScarecrow() {
    const C = R1.scarecrow;
    const sc = scarecrowModel();
    this.scarecrow = new NPC(this, { id: 'vogelscheuche', name: 'der Vogelscheuche', model: sc, x: C.x, z: C.z, yaw: Math.PI, anim: 'tremble', talk: (g, n) => g.talk('vogelscheuche', n) });
    this.crows = [];
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * Math.PI * 2 + 0.5, x = C.x + Math.cos(a) * 9, z = C.z + Math.sin(a) * 9;
      const y = this.ground(x, z);
      const post = this.mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.6, 6), this.mats.woodDark); post.position.set(x, y + 0.8, z);
      this.cyl(x, z, 0.15, y - 1, y + 1.6, 'wood');
      const crow = crowModel(); this.dyn(crow.root); crow.root.position.set(x, y + 1.6, z); crow.root.rotation.y = Math.atan2(C.x - x, C.z - z); this.add(crow.root);
      // festgebundenes Laken am Boden daneben
      const lx = x + Math.cos(a + 1.2) * 2.6, lz = z + Math.sin(a + 1.2) * 2.6, ly = this.ground(lx, lz);
      const flagPole = this.mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.4, 5), this.mats.woodDark); flagPole.position.set(lx, ly + 1.2, lz);
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.0, 6, 4), this.mats.cloth); cloth.castShadow = true;
      const clothG = this.dyn(new THREE.Group()); clothG.position.set(lx, ly + 0.08, lz); this.add(clothG); clothG.add(cloth);
      cloth.position.set(0.7, 0, 0); cloth.rotation.x = -Math.PI / 2;
      const rope = this.dyn(this.mesh(new THREE.TorusGeometry(0.25, 0.02, 4, 10), this.mats.rope)); rope.position.set(lx + 0.6, ly + 0.05, lz); rope.rotation.x = Math.PI / 2;
      const c = { i, x, z, y, crow, cloth, clothG, rope, flying: 0, gone: () => !!this.save.crows?.[i] };
      this.crows.push(c);
      this.interact({
        id: 'crowsheet_' + i, pos: V3(lx, ly + 0.6, lz), radius: 2.0,
        enabled: () => !c.gone(),
        label: () => 'Laken losbinden',
        action: g => g.untieSheet(this, c),
      });
    }
    this.updaters.push((dt, t) => {
      for (const c of this.crows) {
        const gone = c.gone();
        if (gone) {
          c.flying += dt;
          c.clothG.position.y = damp(c.clothG.position.y, c.y + 1.9, 3, dt);
          c.cloth.rotation.x = damp(c.cloth.rotation.x, 0, 3, dt);
          c.cloth.rotation.y = Math.sin(t * 5 + c.i) * 0.35;
          c.rope.visible = false;
          if (c.flying < 6) { c.crow.root.position.y += dt * 5; c.crow.root.position.x += dt * 6 * Math.cos(c.i); c.crow.root.position.z -= dt * 6; c.crow.wings.forEach((w, k) => (w.rotation.z = Math.sin(t * 25) * 0.8 * (k ? 1 : -1))); }
          else c.crow.root.visible = false;
        } else {
          c.crow.root.position.y = c.y + 1.6 + Math.abs(Math.sin(t * 2 + c.i)) * 0.03;
          c.crow.root.rotation.z = Math.sin(t * 1.7 + c.i) * 0.08;
        }
      }
    });
  }

  // ---------------- Hof: Huhn, Nest am Südufer ----------------
  buildFarmyard() {
    const Hn = R1.hen;
    const coop = buildHouse(this, { x: Hn.x - 5, z: Hn.z - 4, w: 3, d: 2.4, h: 1.8, yaw: 0.3, door: 'south', doorW: 0.9, mat: this.mats.woodPaint, roofMat: this.mats.roof });
    void coop;
    const fence = [];
    for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; if (k === 4 || k === 5) continue; const x = Hn.x + Math.cos(a) * 9, z = Hn.z + Math.sin(a) * 9; const p = new THREE.BoxGeometry(0.1, 1.0, 0.1); p.translate(x, this.ground(x, z) + 0.5, z); fence.push(p.toNonIndexed()); }
    this.mesh(mergeGeometries(fence), this.mats.woodDark);
    const hen = henModel();
    this.hen = new NPC(this, { id: 'huhn', name: 'dem Huhn', model: hen, x: Hn.x, z: Hn.z, radius: 2, talk: (g, n) => g.talk('huhn', n) });
    this.hen.extra = (dt, t) => { hen.head.rotation.x = Math.max(0, Math.sin(t * 3)) * 0.6; };
    // Nest
    const N = R1.nest, ny = this.ground(N.x, N.z);
    const nest = this.mesh(new THREE.TorusGeometry(0.35, 0.14, 6, 14), this.mats.thatch); nest.rotation.x = Math.PI / 2; nest.position.set(N.x, ny + 0.12, N.z);
    this.nestEgg = this.mesh(new THREE.SphereGeometry(0.1, 12, 10), new THREE.MeshStandardMaterial({ color: 0xe0f4ff, roughness: 0.18, transparent: true, opacity: 0.7, emissive: 0x80c0ff, emissiveIntensity: 0.6 }));
    this.nestEgg.scale.y = 1.3; this.nestEgg.position.set(N.x, ny + 0.22, N.z);
    this.interact({
      id: 'nest', pos: V3(N.x, ny + 0.5, N.z), radius: 1.8,
      label: () => this.game.carry?.type === 'egg' ? 'Das gläserne Ei ins Nest legen' : 'Ein leeres Nest aus Stroh',
      action: g => g.deliverEgg(this),
    });
    this.updaters.push(() => { this.nestEgg.visible = this.game.quests.done('r1_hen'); });
    // Brunnen auf dem Hof
    const well = this.mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.9, 12, 1, true), this.mats.stone); well.position.set(Hn.x + 5, this.ground(Hn.x + 5, Hn.z + 3) + 0.45, Hn.z + 3); well.material = this.mats.stone; well.material.side = THREE.DoubleSide;
    this.cyl(Hn.x + 5, Hn.z + 3, 0.95, -50, this.ground(Hn.x + 5, Hn.z + 3) + 0.9, 'stone');
  }

  // ---------------- Weizenmeer mit Wolkenkühen, Pilzkreisen, Uhrzeigern ----------------
  buildField() {
    const F = R1.fields[0];
    this.cloudCows = [];
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false });
    const spots = [[96, -40], [130, 6], [84, 12]];
    const mush = [];
    const mushGeo = mergeGeometries([new THREE.CylinderGeometry(0.03, 0.04, 0.18, 6).translate(0, 0.09, 0).toNonIndexed(), new THREE.SphereGeometry(0.09, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.16, 0).toNonIndexed()]);
    const mushMat = new THREE.MeshStandardMaterial({ color: 0xe8dcc8, roughness: 0.6, emissive: 0x403020, emissiveIntensity: 0.3 });
    for (let i = 0; i < 3; i++) {
      const cow = cowModel({ cloud: true });
      this.dyn(cow.root); cow.root.rotation.x = Math.PI;    // kopfüber
      cow.root.scale.setScalar(2.2);
      this.add(cow.root);
      const sh = new THREE.Mesh(new THREE.CircleGeometry(4.2, 24), shadowMat); sh.rotation.x = -Math.PI / 2; sh.scale.set(1.4, 1, 1); this.dyn(sh); this.add(sh);
      const [sx, sz] = spots[i];
      const ring = this.dyn(new THREE.Group()); ring.position.set(sx, this.ground(sx, sz), sz); this.add(ring);
      for (let k = 0; k < 11; k++) { const a = k / 11 * 6.28; const m = new THREE.Mesh(mushGeo, mushMat); m.position.set(Math.cos(a) * 2.2, this.ground(sx + Math.cos(a) * 2.2, sz + Math.sin(a) * 2.2) - ring.position.y, Math.sin(a) * 2.2); m.scale.setScalar(1.2 + (k % 3) * 0.3); ring.add(m); }
      mush.push(ring);
      this.cloudCows.push({ cow, sh, ring, spot: [sx, sz], ph: i * 2.1, shaded: 0 });
    }
    this.updaters.push((dt, t) => {
      for (const c of this.cloudCows) {
        // Kühe ziehen langsam Kreise und verweilen über ihrem Pilzkreis
        const a = t * 0.07 + c.ph;
        const linger = Math.pow(Math.max(0, Math.cos(a)), 6);
        const x = lerp(F.x + Math.cos(a * 1.3) * 40, c.spot[0], linger), z = lerp(F.z + Math.sin(a) * 34, c.spot[1], linger);
        c.cow.root.position.set(x, 30 + Math.sin(t * 0.3 + c.ph) * 1.5, z);
        c.cow.root.rotation.y = a * 1.3 + Math.PI / 2;
        c.sh.position.set(x, this.ground(x, z) + 0.08, z);
        const d = Math.hypot(x - c.spot[0], z - c.spot[1]);
        c.shaded = damp(c.shaded, d < 5 ? 1 : 0, 1.5, dt);
        c.ring.scale.setScalar(0.3 + c.shaded * 0.7);
      }
    });
    this.pinSpots = this.pinSpots || {};
    this.pinSpots.weizen = V3(spots[0][0], this.ground(spots[0][0], spots[0][1]), spots[0][1]);
    this.pinShade = () => this.cloudCows[0].shaded > 0.6;
  }

  // ---------------- Wäschebaum: riesiger Baum mit Plattform (Vermessungspunkt) ----------------
  buildWascheBaum() {
    const W = R1.wascheBaum, g0 = this.ground(W.x, W.z);
    const py = g0 + 9.5;
    const plat = this.mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.25, 14), this.mats.wood); plat.position.set(W.x, py, W.z);
    this.cyl(W.x, W.z, 2.6, py - 0.4, py + 0.12, 'wood', true);
    this.cyl(W.x, W.z, 0.9, g0 - 1, py - 0.5, 'wood');
    const rails = [];
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; if (k === 3) continue; const p = new THREE.BoxGeometry(0.06, 0.9, 1.1); p.rotateY(-a); p.translate(W.x + Math.cos(a) * 2.55, py + 0.55, W.z + Math.sin(a) * 2.55); rails.push(p.toNonIndexed()); this.box(W.x + Math.cos(a) * 2.6, W.z + Math.sin(a) * 2.6, 0.55, 0.08, py, py + 1.0, -a + Math.PI / 2, 'wood'); }
    this.mesh(mergeGeometries(rails), this.mats.woodDark, { shadow: false });
    const la = 3 / 14 * Math.PI * 2;
    buildLadder(this, { x: W.x + Math.cos(la) * 3.1, z: W.z + Math.sin(la) * 3.1, y0: this.ground(W.x + Math.cos(la) * 3.1, W.z + Math.sin(la) * 3.1), y1: py + 0.12, yaw: Math.atan2(Math.cos(la), Math.sin(la)), top: V3(W.x + Math.cos(la) * 1.6, py + 0.13, W.z + Math.sin(la) * 1.6), name: 'Strickleiter' });
    buildSurvey(this, {
      id: 'baum', name: 'Wäschebaum', x: W.x - 1.2, z: W.z - 0.8, y: py + 0.12, radius: 115, pillar: false,
      landmarks: [
        { name: 'Sternstein', x: R1.starStone.x, z: R1.starStone.z, y: this.ground(R1.starStone.x, R1.starStone.z) + 2 },
        { name: 'Mühle', x: R1.mill.x, z: R1.mill.z, y: this.ground(R1.mill.x, R1.mill.z) + 11 },
        { name: 'Leuchtboje am Steg', x: this.pier.end.x, z: this.pier.end.z, y: this.pier.deckY + 4 },
      ],
    });
    // Leinen hängen vom Baum in alle Richtungen
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28 + 0.3; this.sheets.line([W.x + Math.cos(a) * 1.5, W.z + Math.sin(a) * 1.5], [W.x + Math.cos(a) * 14, W.z + Math.sin(a) * 14], { ya: g0 + 3, height: 2.8, count: 3 }); }
  }

  // ---------------- Bewohner ----------------
  buildResidents() {
    const g = this.game;
    // Kuh mit Taschenuhr
    const C = R1.cow, cow = cowModel();
    this.cow = new NPC(this, { id: 'kuh', name: 'der Kuh', model: cow, x: C.x, z: C.z, yaw: -0.6, radius: 3, lookRange: 9, talk: (gm, n) => gm.talk('kuh', n), voice: 'low' });
    this.cow.extra = (dt, t) => { cow.head.rotation.z = Math.sin(t * 0.6) * 0.15 - 0.2; cow.watch.rotation.y = t * 2; };
    // Die Mutter im 7. Stock, gesichtslos, hängt Wäsche auf
    const r7 = this.towerRooms[7];
    const mom = humanoid({ coat: 0x6a7a8a, dress: true, dressColor: 0x8a9aa8, head: 'smooth', hair: 0x4a3020 });
    const mp = r7.L(0.2, r7.d / 2 + 2.0);
    this.mother = new NPC(this, { id: 'mutter', name: 'der Mutter', model: mom, x: mp.x, z: mp.z, yaw: 0, anim: 'laundry', radius: 2.6, voice: 'high', talk: (gm, n) => gm.talk('mutter', n) });
    this.mother.pos.y = r7.y + 0.15; this.mother.fixedYaw = true; this.mother.baseYaw = 0;
    this.mother.yaw = 0;
    this.updaters.push((dt, t) => { if (Math.random() < dt * 0.15 && g.player.position.distanceTo(this.mother.pos) < 14 && g.state === 'play') g.audio.play('hum'); });
    // Die alte Dame mit dem Stadtplan
    const B = R1.bench, by = this.ground(B.x, B.z);
    const bench = this.mesh(new THREE.BoxGeometry(1.8, 0.1, 0.5), this.mats.wood); bench.position.set(B.x, by + 0.48, B.z);
    const back = this.mesh(new THREE.BoxGeometry(1.8, 0.5, 0.08), this.mats.wood); back.position.set(B.x, by + 0.8, B.z - 0.24);
    this.box(B.x, B.z, 0.9, 0.3, by, by + 0.55, 0, 'wood');
    const lady = humanoid({ coat: 0x4a3a5a, legs: 0x3a3030, dress: true, dressColor: 0x5a4a6a, hat: 'felt', hunch: 0.25, scale: 0.92, hair: 0xd8d4cc });
    const plan = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.32), new THREE.MeshStandardMaterial({ color: 0xe8dcc0, side: THREE.DoubleSide })); plan.position.set(0, -0.62, 0.22); plan.rotation.x = -0.9; lady.arms[1].sh.add(plan);
    this.lady = new NPC(this, { id: 'dame', name: 'der alten Dame', model: lady, x: B.x + 0.3, z: B.z + 0.6, yaw: 0, anim: 'map', voice: 'high', talk: (gm, n) => gm.talk('dame', n) });
    this.lady.enabled = () => !g.quests.done('r1_lady');
    this.updaters.push(() => {
      this.lady.hidden = g.quests.done('r1_lady');
      if (this.lady.follow && this.pier && this.lady.pos.distanceTo(this.pier.start) < 7) g.ladyArrived(this);
    });
  }

  // ---------------- Sammelsachen ----------------
  buildCollectibles() {
    const g = this.game, S = this.save;
    for (const f of R1_FINDS) buildItem(this, { id: f.id, x: f.x, z: f.z, shape: f.shape, label: 'Aufheben: ' + f.name, taken: () => !!S.finds[f.id], onTake: gm => gm.takeFind(this, f) });
    this.finds = R1_FINDS.map(f => ({ id: f.id, x: f.x, z: f.z }));
    // Wäscheklammern (Hauptpfad)
    const pins = [
      { id: 'weizen', p: this.pinSpots.weizen, hidden: () => !this.pinShade() },
      { id: 'bach', p: this.pinSpots.bach }, { id: 'nadel', p: this.pinSpots.nadel },
    ];
    for (const pn of pins) {
      buildItem(this, { id: 'pin_' + pn.id, x: pn.p.x, z: pn.p.z, y: pn.p.y, shape: 'pin', glow: 0xfff0c0, label: 'Wäscheklammer aufheben', kind: 'quest', taken: () => !!S.pins?.[pn.id], hidden: pn.hidden, onTake: gm => gm.takePin(this, pn.id) });
      this.finds.push({ id: 'pin_' + pn.id, x: pn.p.x, z: pn.p.z });
    }
    // Uhrzeiger im Weizen (Nebenaufgabe Kuh)
    for (const [i, [x, z]] of [[100, -30], [128, 10]].entries()) {
      buildItem(this, { id: 'hand' + i, x, z, shape: 'clockhand', label: 'Ein Uhrzeiger im Weizen', kind: 'quest', taken: () => !!S.hands?.[i], hidden: () => !g.quests.active('r1_cow') && !S.hands?.[i], onTake: gm => gm.takeHand(this, i) });
    }
    // Schlafsand
    const r = rng(303);
    let n = 0;
    for (let k = 0; k < 200 && n < 14; k++) {
      const x = r.range(-170, 170), z = r.range(-170, 170);
      const h = this.ground(x, z);
      if (h < 3 || this.waterAt(x, z) !== null || this.hf.normal(x, z).y < 0.85) continue;
      buildSand(this, { id: 'r1s' + n, x, z, amount: 3 }); n++;
    }
    // Sternstein (nachts: Sternbild verbinden)
    const St = R1.starStone, sy = this.ground(St.x, St.z);
    const stone = this.mesh(makeRockGeo(12, 3), this.mats.stone); stone.scale.set(1.2, 1.4, 1.0); stone.position.set(St.x, sy + 0.6, St.z);
    this.cyl(St.x, St.z, 1.1, sy - 1, sy + 1.6, 'rock');
    const glyph = this.sprite(V3(St.x, sy + 2.0, St.z), 0.01, 0xa0c0ff, 0.6);
    this.interact({
      id: 'starstone', pos: V3(St.x, sy + 1, St.z), radius: 2.4,
      label: () => this.G.constellations.r1 ? 'Sternstein (Die Wäscheklammer)' : 'Sternstein mit eingeritzten Punkten',
      action: gm => gm.starStone(this),
    });
    this.updaters.push((dt, t) => { const n2 = skyUniforms.uNight.value; glyph.scale.setScalar(n2 > 0.4 && !this.G.constellations.r1 ? 1.5 + Math.sin(t * 2) * 0.3 : 0.01); });
    // Brief 1 bekommt man von der Kuh; Kernerinnerung und Scherbe im Dachboden
    void LETTERS; void MEMORIES;
  }

  // ---------------- Geheimnisse für spätere Werkzeuge ----------------
  buildSecrets() {
    // Grotte hinter der Mühle (Faltboot)
    const Gr = R1.grotto, gy = this.ground(Gr.x, Gr.z);
    const arch = this.mesh(new THREE.TorusGeometry(2.2, 0.9, 8, 14, Math.PI), this.mats.stone); arch.position.set(Gr.x, gy, Gr.z); arch.rotation.y = 0.8;
    const dark = this.mesh(new THREE.CircleGeometry(2.0, 16, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x020205 })); dark.position.set(Gr.x, gy, Gr.z); dark.rotation.y = 0.8;
    buildSecret(this, { id: 'grotte', x: Gr.x, z: Gr.z, tool: 'boat', name: 'Grotte hinter der Mühle', text: 'Tinte fließt in eine Grotte. Zu Fuß kommt man nicht hinein. Mit einem Boot vielleicht.' });
    // Gewächshaus aus Glas (Stimmgabel)
    const Gh = R1.greenhouse, hy = this.ground(Gh.x, Gh.z);
    const frame = [];
    for (const [x, z] of [[-2, -3], [2, -3], [-2, 3], [2, 3]]) { const p = new THREE.BoxGeometry(0.1, 2.6, 0.1); p.translate(Gh.x + x, hy + 1.3, Gh.z + z); frame.push(p.toNonIndexed()); }
    this.mesh(mergeGeometries(frame), this.mats.iron);
    const glass = this.dyn(this.mesh(new THREE.BoxGeometry(4, 2.6, 6), new THREE.MeshStandardMaterial({ color: 0xa8d8e8, roughness: 0.15, transparent: true, opacity: 0.35 }))); glass.position.set(Gh.x, hy + 1.3, Gh.z);
    const ghCol = this.box(Gh.x, Gh.z, 2.05, 3.05, hy - 1, hy + 2.6, 0, 'stone');
    const bloom = this.dyn(this.mesh(new THREE.SphereGeometry(0.35, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4e0, emissiveIntensity: 0.6 }))); bloom.position.set(Gh.x, hy + 0.6, Gh.z); bloom.scale.y = 0.6;
    const opened = () => !!this.save.secretsOpened?.gewaechshaus;
    this.updaters.push(() => { const o = opened(); glass.visible = !o; ghCol.off = o; });
    const gsec = buildSecret(this, { id: 'gewaechshaus', x: Gh.x, z: Gh.z + 4, tool: 'fork', name: 'Gewächshaus aus Glas', text: 'Darin blüht etwas Weißes. Das Glas summt leise, wenn man klopft. Es gibt keine Tür.',
      open: g => { g.audio.play('shatter'); g.save.data.sand += 10; g.toast('Das Glas singt und springt.', 'Drinnen blüht eine weiße Blume. Sie riecht nach Seife und Sonntag. Daneben liegt Schlafsand (+10).', 7); } });
    gsec.openedText = 'Die weiße Blume blüht jetzt draußen. Sie nickt dir zu.';
    // Graue Scheune (Radiergummi)
    const Ba = R1.barn;
    buildHouse(this, { x: Ba.x, z: Ba.z, w: 8, d: 6, h: 4, yaw: 0.2, door: 'none', mat: this.mats.grey, roofMat: this.mats.grey });
    buildSecret(this, { id: 'scheune', x: Ba.x, z: Ba.z + 5, tool: 'eraser', name: 'Graue Scheune', text: 'Die Scheune ist grau wie ein halb ausradierter Bleistiftstrich. Davor liegen Radierkrümel.' });
    // Wolkenkuh-Inselchen (Kartensegel) – vom Turmdach aus sichtbar
    const ix = 50.4, iz = -130, iy = this.towerTop - 10;     // 38 m vom Turmdach, 10 m tiefer: mit dem Kartensegel erreichbar
    const isl = this.mesh(makeRockGeo(88, 4), this.mats.stone); isl.scale.set(6, 8, 6); isl.rotation.x = Math.PI; isl.position.set(ix, iy - 3, iz);
    const top = this.mesh(new THREE.CylinderGeometry(5.6, 4.6, 0.8, 16), new THREE.MeshStandardMaterial({ map: this.game.tex.grass, color: 0xd0e0b0 })); top.position.set(ix, iy, iz);
    const cc = cowModel({ cloud: true }); cc.root.position.set(ix, iy + 2.2, iz); cc.root.scale.setScalar(0.9); this.add(cc.root);
    buildGlideTarget(this, { id: 'kuhinsel', x: ix, z: iz, top: iy + 0.4, r: 5.2, base: iy - 3, name: 'Wolkenkuh-Insel', text: 'Gelandet. Die Wolkenkuh hebt kurz den Kopf, kaut weiter und regnet ein bisschen.' });
    const roof = this.towerRooms[8];
    buildSecret(this, { id: 'kuhinsel', ...(() => { const p = roof.L(-1.6, 1.0); return { x: p.x, z: p.z }; })(), y: this.towerTop, tool: 'sail', name: 'Blick zur Wolkenkuh-Insel', text: 'Eine Insel schwebt über dem Hof. Darauf grast eine Wolkenkuh richtig herum. Zu weit zum Springen. Mit einem Segel vielleicht.' });
  }

  // ---------------- Die wandernde Tür (Nachtrand-Spur) ----------------
  buildDoor() {
    const spots = [[-140, 40, 0.4], [-60, -60, 2.2], [70, 100, -1.1], [-20, 130, 0.9]];
    const g = this.dyn(new THREE.Group());
    const fr = []; for (const [x, w, h] of [[-0.56, 0.14, 2.3], [0.56, 0.14, 2.3]]) { const b = new THREE.BoxGeometry(w, h, 0.18); b.translate(x, h / 2, 0); fr.push(b); }
    const t = new THREE.BoxGeometry(1.26, 0.14, 0.18); t.translate(0, 2.33, 0); fr.push(t);
    g.add(new THREE.Mesh(mergeGeometries(fr), this.mats.woodDark));
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.98, 2.22, 0.06), new THREE.MeshStandardMaterial({ color: 0x3f5b6a, map: this.game.tex.wood })); slab.position.y = 1.12; g.add(slab);
    const num = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.01), this.mats.brass); num.position.set(0, 1.85, 0.035); g.add(num);
    const slit = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.03), new THREE.MeshBasicMaterial({ color: 0xffd9a0 })); slit.position.set(0, 0.03, 0.04); g.add(slit);
    g.children.forEach(c => { c.castShadow = true; });
    this.add(g);
    const col = this.box(0, 0, 0.65, 0.12, -1, 2.4, 0, 'wood');
    const place = i => { const [x, z, yaw] = spots[i]; g.position.set(x, this.ground(x, z) - 0.02, z); g.rotation.y = yaw; Object.assign(col, { x, z, yaw, y0: g.position.y - 1, y1: g.position.y + 2.4 }); this.collision?.rebuild(); };
    place(0);
    this.drifters.push({ id: 'door', get x() { return g.position.x; }, get z() { return g.position.z; }, r: 3, configs: spots.length, helpful: -1, current: 0, every: 14, minDist: 20, apply: place, alwaysWander: true });
    this.interact({ id: 'door', pos: V3(), radius: 1.8, posFn: () => g.position.clone().add(V3(0, 1.1, 0)), label: () => 'Die Tür öffnen', action: gm => { gm.audio.play('locked'); gm.toast('Verschlossen.', 'Dahinter Klaviermusik und Regen. Auf dem Messingschild: 13.'); } });
    buildItem(this, {
      id: 'trace_r1', x: 0, z: 0, shape: 'tag', glow: 0xffd8a0, label: 'Schlüsselanhänger aufheben', kind: 'trace',
      taken: () => !!this.G.traces.r1, onTake: gm => gm.takeTrace('r1'),
    });
    const tagItem = this.interactables[this.interactables.length - 1];
    const tagMesh = this.group.children[this.group.children.length - 2];
    const tagHalo = this.group.children[this.group.children.length - 1];
    this.updaters.push(() => {
      const fx = g.position.x + Math.sin(g.rotation.y) * 0.9, fz = g.position.z + Math.cos(g.rotation.y) * 0.9;
      tagItem.pos.set(fx, this.ground(fx, fz) + 0.3, fz);
      tagMesh.position.x = fx; tagMesh.position.z = fz; tagMesh.position.y = this.ground(fx, fz) + 0.2; tagHalo.position.set(fx, this.ground(fx, fz) + 0.25, fz);
    });
    this.doorGroup = g;
  }

  // ---------------- Leuchtturm am Horizont ----------------
  buildFarLighthouse() {
    const x = 640, z = -560;
    const m = this.mesh(new THREE.CylinderGeometry(4, 7, 34, 12), new THREE.MeshStandardMaterial({ color: 0x8a8890, roughness: 1 }), { shadow: false }); m.position.set(x, 17, z);
    const isl = this.mesh(new THREE.ConeGeometry(70, 16, 9), new THREE.MeshStandardMaterial({ color: 0x2a3040 }), { shadow: false }); isl.position.set(x, 2, z); isl.scale.y = 0.6;
    const glow = this.sprite(V3(x, 36, z), 0.01, 0xfff0c0, 0.9);
    this.updaters.push(() => { const n = Object.keys(this.G.shardsPlaced).length; glow.scale.setScalar(n ? 40 : 0.01); });
  }

  onSurveyed(id) {
    const g = this.game;
    if (id === 'muehle') {
      g.quests.set('r1_main', 'wind');
      setTimeout(() => g.toast('Die Zugbrücke senkt sich.', 'Und die Trittsteine im Bach liegen jetzt still.'), 3500);
    }
  }

  onEnter(first) {
    const g = this.game;
    g.audio.setTheme('r1');
    if (first) g.quests.start('r1_main', true);
  }
}
