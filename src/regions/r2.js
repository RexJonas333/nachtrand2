// Region 2 – Die Hafenstadt bei Ebbe. Speicherstadt aus Backstein zur blauen Stunde, Kanäle aus Tinte,
// nasses Pflaster mit Natriumlicht. Kräne sind riesige, langsame Wesen. Im Fleet liegt das Seekartenamt.
// Traumregel: Jedes Viertel hat eine Glocke. Sie wechselt dort zwischen Ebbe (Kanäle sind Straßen) und Flut (Gassen sind Kanäle).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Region, V3 } from './region.js';
import { R2 } from './layouts.js';
import { City, LV, TIDE } from './city.js';
import { buildPier, buildBeacon, buildSurvey, buildLadder, buildItem, buildSand, buildSecret, buildSheet } from './kit.js';
import { buildPrintSpot } from '../systems/stamp.js';
import { NPC, humanoid, mothModel, fishModel, paperManModel, girlModel, pencilLadyModel } from '../actors/npc.js';
import { R2_FINDS, R2_BOTTLES, DECISIONS, MEMORIES } from '../data/texts.js';
import { rng, clamp, damp, lerp } from '../core/math.js';
import * as TX from '../world/textures.js';

let CITYMATS = null;
// Innenraum des Seekartenamts: liegt weit draußen über dem Meer (innen größer als außen)
export const AMT_IN = { x: 200, z: -200, y: 60 };

export class Hafenstadt extends Region {
  constructor(game) { super(game, R2); this.music = 'r2'; }

  // ---------------- Hilfen ----------------
  P(c, r) { return { x: R2.city.x0 + (c + 0.5) * 8, z: R2.city.z0 + (r + 0.5) * 8 }; }
  top(c, r) { const k = this.city.cell(c, r); return k ? (k.ramp ? k.ramp.hi : k.top) : 0; }
  ground(x, z) {
    if (this.city) { const t = this.city.topAt(x, z); if (t !== null) return t; }
    return this.hf.height(x, z);
  }
  waterAt(x, z) { return this.city ? this.city.waterAt(x, z) : null; }
  inInterior(p) { return Math.abs(p.x - AMT_IN.x) < 30 && Math.abs(p.z - AMT_IN.z) < 30 && p.y > AMT_IN.y - 5; }

  mats2() {
    if (CITYMATS) return CITYMATS;
    const brick = TX.makeBrickTextures(), cob = TX.makeCobbleTextures(), mud = TX.makeMudTexture(), fac = TX.makeFacadeTextures();
    TX.applyAnisotropy([brick.map, cob.map, fac.map], this.game.pipeline.renderer);
    const glow = fac.glow.clone(); glow.repeat.set(0.25, 0.25); glow.needsUpdate = true;
    const water = this.game.tex.water.clone(); water.repeat.set(1, 1); water.needsUpdate = true;
    CITYMATS = {
      top: new THREE.MeshStandardMaterial({ map: cob.map, normalMap: cob.normal, normalScale: new THREE.Vector2(0.6, 0.6), roughnessMap: cob.rough, roughness: 0.85, color: 0xb8bcc8 }),
      low: new THREE.MeshStandardMaterial({ map: cob.map, normalMap: cob.normal, normalScale: new THREE.Vector2(0.6, 0.6), roughnessMap: cob.rough, roughness: 0.7, color: 0x8a8e9a }),
      bed: new THREE.MeshStandardMaterial({ map: brick.map, normalMap: brick.normal, roughness: 0.6, color: 0x6a5a58 }),
      mud: new THREE.MeshStandardMaterial({ map: mud, roughness: 0.35, color: 0x8a8890 }),
      wall: new THREE.MeshStandardMaterial({ map: brick.map, normalMap: brick.normal, roughness: 0.82, side: THREE.DoubleSide }),
      step: new THREE.MeshStandardMaterial({ color: 0x8a8a90, roughness: 0.6, side: THREE.DoubleSide }),
      facade: new THREE.MeshStandardMaterial({ map: fac.map, emissiveMap: glow, emissive: 0xffb060, emissiveIntensity: 1.25, roughness: 0.85 }),
      copper: new THREE.MeshStandardMaterial({ color: 0x5f9a86, roughness: 0.55, metalness: 0.35 }),
      slate: new THREE.MeshStandardMaterial({ color: 0x3a3e48, roughness: 0.6 }),
      ink: new THREE.MeshStandardMaterial({ color: 0x07080d, roughness: 0.14, metalness: 0.1, normalMap: water, normalScale: new THREE.Vector2(0.25, 0.25) }),
      gate: new THREE.MeshStandardMaterial({ map: this.game.tex.wood, color: 0x4a3a30, roughness: 0.8 }),
      iron: this.mats.iron,
      eraser: new THREE.MeshStandardMaterial({ color: 0x9a9a9a, roughness: 1, transparent: true, opacity: 1 }),
      sodium: new THREE.MeshStandardMaterial({ color: 0x302010, emissive: 0xffa040, emissiveIntensity: 3.2 }),
      bronze: new THREE.MeshStandardMaterial({ color: 0x9a7a3a, roughness: 0.35, metalness: 1 }),
      cabinet: null,
      brick: brick, cobble: cob,
    };
    return CITYMATS;
  }

  // Quader mit Welt-UV (1 Einheit = 4 m), für Fassaden und Mauern
  boxUV(w, h, d, x, y, z, mat, { shadow = true, uvScale = 0.25 } = {}) {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i) + x, py = p.getY(i) + y, pz = p.getZ(i) + z;
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
      if (ay > 0.5) uv.setXY(i, px * uvScale, pz * uvScale);
      else if (ax > 0.5) uv.setXY(i, pz * uvScale, (py - LV.H) * uvScale);
      else uv.setXY(i, px * uvScale, (py - LV.H) * uvScale);
    }
    g.translate(x, y, z);
    const m = this.mesh(g, mat, { shadow });
    return m;
  }

  populate() {
    const g = this.game;
    this.M2 = this.mats2();
    this.city = new City(this, R2.city);
    this.city.build(this.M2);
    this.buildGate();
    buildPier(this, R2.pier);
    this.buildWarehouses();
    this.buildZollhaus();
    this.buildAmt();
    this.buildInterior();
    this.buildBells();
    this.buildCrane();
    this.buildHarborLife();
    this.buildLamps();
    for (const b of [
      { id: 'tor', name: 'Torfeuer', ...this.P(6, 23) }, { id: 'speicher', name: 'Speicherfeuer', ...this.P(9, 2) },
      { id: 'kran', name: 'Kranfeuer', ...this.P(24, 23) }, { id: 'markt', name: 'Marktfeuer', ...this.P(13, 11) },
    ]) buildBeacon(this, b);
    this.buildResidents();
    this.buildCollectibles();
    this.buildSecrets();
    this.buildDecision();
    g.boat.attach(this);
    this.updaters.push((dt, t, cam, player) => {
      this.city.update(dt, t);
      this.M2.ink.normalMap.offset.set(t * 0.004, t * 0.006);
      g.rain.indoor = this.inInterior(player.position) || this.inInterior(cam);
    });
  }

  // ---------------- Stadttor und Deich ----------------
  buildGate() {
    const G = this.P(4, 24), z0 = R2.city.z0 + 25 * 8;     // Südkante der Stadt (z = 80)
    const lo = this.hf.height(G.x, z0 + 13), hi = LV.H;
    // Freitreppe vom Vorland zum Tor
    const n = 11, run = 12 / n, rise = (hi - lo) / n, parts = [];
    for (let i = 0; i < n; i++) { const b = new THREE.BoxGeometry(10, rise * (i + 1) + 1.5, run); b.translate(G.x, lo - 1.5 + (rise * (i + 1) + 1.5) / 2, z0 + 12 - run * (i + 0.5)); parts.push(b.toNonIndexed()); }
    const st = this.mesh(mergeGeometries(parts), this.M2.step); st.receiveShadow = true;
    this.colliders.push({ type: 'ramp', x: G.x, z: z0 + 6, hx: 5, hz: 6, yA: lo, yB: hi, yaw: Math.PI, mat: 'stone', y0: lo - 1, y1: hi });
    for (const s of [-1, 1]) {
      this.boxUV(1.4, hi - lo + 1.2, 12, G.x + s * 5.7, (lo + hi) / 2 - 0.2, z0 + 6, this.M2.wall);
      this.box(G.x + s * 5.7, z0 + 6, 0.7, 6, lo - 1, hi + 1.0, 0, 'stone');
    }
    // Torbogen mit Schild
    for (const s of [-1, 1]) this.boxUV(1.6, 8, 1.6, G.x + s * 5.2, hi + 4, z0 - 0.8, this.M2.wall);
    this.boxUV(12, 1.8, 1.8, G.x, hi + 8.6, z0 - 0.8, this.M2.wall);
    for (const s of [-1, 1]) this.box(G.x + s * 5.2, z0 - 0.8, 0.8, 0.8, hi, hi + 8);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const c = cv.getContext('2d');
    c.fillStyle = '#1c2230'; c.fillRect(0, 0, 512, 96); c.fillStyle = '#d8c08a'; c.font = '52px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('HAFENSTADT', 256, 50);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const sign = this.mesh(new THREE.PlaneGeometry(8, 1.5), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.25 }));
    sign.position.set(G.x, hi + 8.6, z0 + 0.15);
    // Sternstein auf dem Deich
    const ss = { x: -58, z: 98 }, sy = this.hf.height(ss.x, ss.z);
    const stone = this.mesh(new THREE.DodecahedronGeometry(0.9, 0), this.mats.stone); stone.scale.set(1, 0.6, 0.8); stone.position.set(ss.x, sy + 0.4, ss.z);
    this.cyl(ss.x, ss.z, 0.9, sy - 1, sy + 0.9, 'stone', true);
    this.interact({ id: 'starstone', pos: V3(ss.x, sy + 1, ss.z), radius: 2.4, label: () => 'Sternstein', action: gm => gm.starStone(this) });
    this.starStonePos = ss;
  }

  // ---------------- Speicher aus den W-Zellen ----------------
  buildWarehouses() {
    const C = this.city, seen = new Set(), rnd = rng(77);
    this.houses = [];
    for (let r = 0; r < C.nr; r++) for (let c = 0; c < C.nc; c++) {
      const k = C.cell(c, r); if (k.t !== 'W' || seen.has(k)) continue;
      let c1 = c; while (c1 + 1 < C.nc && C.cell(c1 + 1, r).t === 'W' && !seen.has(C.cell(c1 + 1, r))) c1++;
      let r1 = r;
      while (r1 + 1 < C.nr) { let ok = true; for (let cc = c; cc <= c1; cc++) if (C.cell(cc, r1 + 1).t !== 'W') ok = false; if (!ok) break; r1++; }
      for (let rr = r; rr <= r1; rr++) for (let cc = c; cc <= c1; cc++) seen.add(C.cell(cc, rr));
      const x0 = C.x0 + c * 8, x1 = C.x0 + (c1 + 1) * 8, z0 = C.z0 + r * 8, z1 = C.z0 + (r1 + 1) * 8;
      const nearCrane = c >= 26 && r >= 13;
      const h = nearCrane ? 12 : c >= 13 && r <= 2 ? 10 : 13 + Math.floor(rnd() * 3) * 2;
      this.warehouse(x0 + 0.2, z0 + 0.2, x1 - 0.2, z1 - 0.2, h, { long: (x1 - x0) < (z1 - z0), rnd });
    }
  }
  warehouse(x0, z0, x1, z1, h, { long, rnd }) {
    const M = this.M2, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y0 = LV.H;
    this.boxUV(w, h, d, cx, y0 + h / 2, cz, M.facade);
    // Gesimse und Sockel
    this.boxUV(w + 0.5, 0.5, d + 0.5, cx, y0 + h + 0.25, cz, M.wall);
    this.boxUV(w + 0.3, 1.0, d + 0.3, cx, y0 + 0.5, cz, M.wall);
    // Treppengiebel an den Stirnseiten (Seite mit der kürzeren Kante)
    const span = long ? w : d, steps = 4, gableParts = [];
    for (const s of [-1, 1]) for (let i = 0; i < steps; i++) {
      const sw = span * (1 - i / steps) * 0.92, sh = 1.4;
      const b = new THREE.BoxGeometry(long ? sw : 0.6, sh, long ? 0.6 : sw);
      b.translate(long ? cx : cx + s * (w / 2 - 0.3), y0 + h + 0.5 + sh * (i + 0.5), long ? cz + s * (d / 2 - 0.3) : cz);
      gableParts.push(b.toNonIndexed());
    }
    const gm = this.mesh(mergeGeometries(gableParts), M.wall); gm.castShadow = true;
    // flaches Kupferdach mit Brüstung
    const roof = this.mesh(new THREE.BoxGeometry(w - 0.6, 0.25, d - 0.6), M.slate); roof.position.set(cx, y0 + h + 0.4, cz);
    // Windenhäuschen über einer Ladeluke an der Längsseite
    const side = long ? (rnd() < 0.5 ? -1 : 1) : (rnd() < 0.5 ? -1 : 1);
    const wx = long ? cx + side * (w / 2 + 0.6) : cx, wz = long ? cz : cz + side * (d / 2 + 0.6);
    const winch = this.mesh(new THREE.BoxGeometry(long ? 1.2 : 2.4, 2.2, long ? 2.4 : 1.2), M.copper); winch.position.set(wx, y0 + h - 1.0, wz);
    const beam = this.mesh(new THREE.BoxGeometry(long ? 1.6 : 0.2, 0.2, long ? 0.2 : 1.6), this.mats.woodDark); beam.position.set(long ? wx + side * 0.9 : wx, y0 + h - 2.3, long ? wz : wz + side * 0.9);
    // Kollision: Körper und begehbares Dach
    this.box(cx, cz, w / 2, d / 2, y0 - 0.1, y0 + h + 0.53, 0, 'stone');
    this.houses.push({ x0, z0, x1, z1, h, roof: y0 + h + 0.53 });
  }

  // ---------------- Zollhaus über dem Tunnel, Zollgitter, Sperrmauern ----------------
  buildZollhaus() {
    const M = this.M2, C = this.city;
    const x0 = C.x0 + 12 * 8, x1 = C.x0 + 14 * 8, z0 = C.z0 + 17 * 8, z1 = C.z0 + 20 * 8, y0 = LV.H, h = 11;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    this.boxUV(x1 - x0, h, z1 - z0, cx, y0 + h / 2, cz, M.facade);
    this.boxUV(x1 - x0 + 0.5, 0.6, z1 - z0 + 0.5, cx, y0 + h + 0.3, cz, M.copper);
    const tower = this.boxUV(4, 5, 4, cx, y0 + h + 2.5, cz, M.wall);
    const cap = this.mesh(new THREE.ConeGeometry(3.2, 4.5, 4), M.copper); cap.position.set(cx, y0 + h + 7.2, cz); cap.rotation.y = Math.PI / 4;
    this.box(cx, cz, (x1 - x0) / 2, (z1 - z0) / 2, y0 - 0.1, y0 + h + 0.6, 0, 'stone');
    // Tunnelportale: Bögen an West- und Ostseite über der Kanalzelle (Reihe 18)
    for (const x of [x0 - 0.3, x1 + 0.3]) {
      const arch = this.mesh(new THREE.TorusGeometry(3.4, 0.5, 6, 16, Math.PI), M.wall); arch.position.set(x, LV.C + 1.2, C.z0 + 18.5 * 8); arch.rotation.y = Math.PI / 2;
    }
    const sign = this.sprite(V3(x0 - 0.6, LV.C + 4.6, C.z0 + 18.5 * 8), 0.9, 0xffa040, 0.6);
    // Zollgitter: hohes Eisengitter an der Ostkante des Zollkanals (außer am Zollhaus)
    const gx = C.x0 + 12 * 8 + 0.25, bars = [];
    for (const [ra, rb] of [[1, 17], [20, 24]]) {
      const za = C.z0 + ra * 8, zb = C.z0 + rb * 8;
      for (let z = za; z < zb; z += 0.5) { const b = new THREE.CylinderGeometry(0.03, 0.03, 3.2, 4); b.translate(gx, LV.H + 1.6, z); bars.push(b.toNonIndexed()); }
      for (const y of [0.2, 3.0]) { const rail = new THREE.BoxGeometry(0.08, 0.08, zb - za); rail.translate(gx, LV.H + y, (za + zb) / 2); bars.push(rail.toNonIndexed()); }
      this.box(gx, (za + zb) / 2, 0.15, (zb - za) / 2, LV.H - 3.6, LV.H + 3.3, 0, 'iron');
    }
    this.mesh(mergeGeometries(bars), this.mats.iron, { shadow: false });
    // Sperrmauern an den Enden des Zollkanals (X-Zellen)
    for (const k of C.cells) if (k.t === 'X') {
      const { x, z } = this.P(k.c, k.r);
      this.boxUV(8, 7, 8, x, LV.H + 0.3, z, M.wall);
      this.box(x, z, 4, 4, 0, LV.H + 3.8, 0, 'stone');
    }
    // Hinweistafel am Zollkanal
    this.tunnel = { x: C.x0 + 12 * 8, z: C.z0 + 18.5 * 8 };
  }

  // ---------------- Seekartenamt (außen) ----------------
  buildAmt() {
    const M = this.M2, C = this.city, g = this.game;
    const x0 = C.x0 + 21 * 8, x1 = C.x0 + 26 * 8, z0 = C.z0 + 3 * 8, z1 = C.z0 + 6 * 8, y0 = LV.H, h = 18;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    this.boxUV(x1 - x0 - 0.4, h, z1 - z0 - 0.4, cx, y0 + h / 2, cz, M.facade);
    this.boxUV(x1 - x0 + 0.4, 0.8, z1 - z0 + 0.4, cx, y0 + h + 0.4, cz, M.wall);
    // Pilaster und Mittelrisalit mit Uhrturm
    for (let i = 0; i <= 10; i++) this.boxUV(0.8, h, 0.6, x0 + 0.4 + i * (x1 - x0 - 0.8) / 10, y0 + h / 2, z1 - 0.1, M.wall);
    this.boxUV(10, h + 4, 1.2, cx, y0 + (h + 4) / 2, z1 + 0.2, M.wall);
    this.boxUV(6, 8, 6, cx, y0 + h + 4, cz, M.wall);
    const dome = this.mesh(new THREE.SphereGeometry(3.6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.copper); dome.position.set(cx, y0 + h + 8, cz);
    const spire = this.mesh(new THREE.ConeGeometry(0.5, 5, 8), M.copper); spire.position.set(cx, y0 + h + 13, cz);
    // Uhr ohne Zeiger
    const clock = this.mesh(new THREE.CircleGeometry(1.6, 32), new THREE.MeshStandardMaterial({ color: 0xe8e0c8, emissive: 0xffe0a0, emissiveIntensity: 0.6 }));
    clock.position.set(cx, y0 + h + 4.5, cz + 3.05);
    // Tür und Treppe
    const door = this.mesh(new THREE.BoxGeometry(2.8, 4.2, 0.3), M.gate); door.position.set(cx, y0 + 2.1, z1 + 0.85);
    const lamp1 = this.sprite(V3(cx - 2.2, y0 + 3.8, z1 + 1.2), 1.4, 0xffb060, 0.8), lamp2 = this.sprite(V3(cx + 2.2, y0 + 3.8, z1 + 1.2), 1.4, 0xffb060, 0.8);
    this.light(V3(cx, y0 + 3.5, z1 + 2.5), 0xffb060, () => 6, 14);
    this.box(cx, cz, (x1 - x0) / 2, (z1 - z0) / 2 + 0.4, y0 - 0.1, y0 + h + 0.8, 0, 'stone');
    // Dachbrüstung und Dachluke
    const roofY = y0 + h + 0.8;
    for (const [px, pz, hx, hz] of [[cx, z0, (x1 - x0) / 2, 0.2], [cx, z1, (x1 - x0) / 2, 0.2], [x0, cz, 0.2, (z1 - z0) / 2], [x1, cz, 0.2, (z1 - z0) / 2]]) {
      this.boxUV(hx * 2, 1.1, hz * 2, px, roofY + 0.55, pz, M.wall); this.box(px, pz, hx, hz, roofY, roofY + 1.1);
    }
    this.amt = { cx, cz, x0, x1, z0, z1, roofY, door: V3(cx, y0, z1 + 2.2) };
    this.interact({ id: 'amt_door', pos: V3(cx, y0 + 1.2, z1 + 1.6), radius: 2.8, label: () => 'Seekartenamt betreten', action: () => this.enterAmt() });
    // Dachluke (führt nach innen auf die oberste Plattform)
    const hatch = this.mesh(new THREE.BoxGeometry(1.8, 0.3, 1.8), M.gate); hatch.position.set(cx + 8, roofY + 0.15, cz - 4);
    this.interact({ id: 'amt_hatch_out', pos: V3(cx + 8, roofY + 0.8, cz - 4), radius: 2.2, label: () => 'Durch die Dachluke hinabsteigen', action: () => this.teleport(this.inner.top.x, this.inner.top.z, this.inner.top.y, Math.PI) });
    // Vermessungspunkt auf dem Dach
    buildSurvey(this, {
      id: 'amt', name: 'Seekartenamt', x: cx - 8, z: cz - 4, y: roofY, radius: 130,
      landmarks: [
        { name: 'Großer Kran', x: this.P(28, 18).x, z: this.P(28, 18).z, y: LV.H + 30 },
        { name: 'Speicherglocke', x: this.P(8, 21).x, z: this.P(8, 21).z, y: LV.H + 16 },
        { name: 'Stadttor', x: this.P(4, 24).x, z: this.P(4, 24).z + 1, y: LV.H + 9 },
        { name: 'Marktglocke', x: this.P(17, 11).x, z: this.P(17, 11).z, y: LV.H + 13 },
      ],
    });
    // Anleger im Fleet südlich vom Amt (auch zum Einsetzen des Boots)
    const jx = cx, jz0 = z1 + 3, jz1 = z1 + 10.5;
    const jetty = this.mesh(new THREE.BoxGeometry(3, 0.3, jz1 - jz0), this.mats.wood); jetty.position.set(jx, LV.H - 0.9, (jz0 + jz1) / 2);
    for (const s of [-1, 1]) for (const z of [jz0 + 1, jz1 - 0.5]) { const p = this.mesh(new THREE.CylinderGeometry(0.18, 0.2, 6, 6), this.mats.woodDark); p.position.set(jx + s * 1.4, LV.H - 3.5, z); }
    this.colliders.push({ type: 'ramp', x: jx, z: (jz0 + jz1) / 2, hx: 1.5, hz: (jz1 - jz0) / 2, yA: LV.H - 0.75, yB: LV.H, yaw: Math.PI, mat: 'wood', y0: LV.H - 1.2, y1: LV.H });
    this.slip({ id: 'amt', x: jx, z: jz1 - 1, water: { x: jx, z: z1 + 13 }, yaw: -Math.PI / 2, name: 'Anleger' });
  }
  teleport(x, z, y, yaw) {
    const g = this.game, P = g.player, fade = document.getElementById('fade');
    fade.classList.add('on'); P.frozen = true;
    setTimeout(() => {
      P.place(x, z, yaw); P.position.y = y + 0.05; P.vel.set(0, 0, 0); P.lastSafe.copy(P.position);
      g.cameraRig.yaw = yaw; g.cameraRig.snap && g.cameraRig.snap(P);
      fade.classList.remove('on'); P.frozen = false;
    }, 450);
  }
  enterAmt() {
    const g = this.game, q = g.quests;
    if (q.at('r2_main', 'bells')) { q.set('r2_main', 'desk', true); g.toast('Das Seekartenamt', 'Innen ist es größer als außen. Viel größer.', 6); }
    this.teleport(AMT_IN.x, AMT_IN.z + 17, AMT_IN.y, Math.PI);
    g.audio.play('drawer');
  }

  // ---------------- Seekartenamt (innen): Halle mit Schubladen-Treppen ----------------
  buildInterior() {
    // Eigene Gruppe: wird nur gezeichnet, wenn die Figur drinnen oder auf dem Weg hinein ist
    const main = this.group, inner = new THREE.Group(); inner.name = 'amt_innen'; inner.userData.dyn = true; main.add(inner);
    this.group = inner;
    try { this.buildInteriorParts(); } finally { this.group = main; }
    this.interiorGroup = inner;
    this.updaters.push((dt, t, cam, player) => { inner.visible = this.inInterior(player.position) || this.inInterior(cam); });
  }
  buildInteriorParts() {
    const M = this.M2, g = this.game, X = AMT_IN.x, Z = AMT_IN.z, Y = AMT_IN.y, H = 30, S = 20;
    if (!M.cabinet) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d');
      c.fillStyle = '#4a3020'; c.fillRect(0, 0, 512, 512);
      for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) {
        const x = i * 128 + 6, y = j * 64 + 5;
        const grd = c.createLinearGradient(x, y, x, y + 54); grd.addColorStop(0, '#7a5434'); grd.addColorStop(1, '#5a3a24');
        c.fillStyle = grd; c.fillRect(x, y, 116, 54);
        c.fillStyle = '#e8dcc0'; c.fillRect(x + 38, y + 10, 40, 14);
        c.fillStyle = '#3a2a1a'; c.font = '10px Georgia'; c.fillText(['ELBE', 'WESER', 'JADE', 'EMS', 'TRAVE', 'EIDER', 'SCHLEI', 'OSTE'][(i + j * 3) % 8] + ' ' + (j * 4 + i + 1), x + 41, y + 21);
        c.fillStyle = '#c8a050'; c.beginPath(); c.arc(x + 58, y + 38, 6, 0, 6.28); c.fill();
      }
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
      M.cabinet = new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 });
      M.plasterIn = new THREE.MeshStandardMaterial({ color: 0xd8ccb4, roughness: 0.95, side: THREE.BackSide });
      M.parquet = new THREE.MeshStandardMaterial({ map: this.game.tex.wood, color: 0x9a7a5a, roughness: 0.7 });
    }
    // Hülle
    const shell = this.mesh(new THREE.BoxGeometry(S * 2, H, S * 2), M.plasterIn, { shadow: false }); shell.position.set(X, Y + H / 2, Z);
    const floor = this.mesh(new THREE.BoxGeometry(S * 2, 0.4, S * 2), M.parquet); floor.position.set(X, Y - 0.2, Z);
    this.box(X, Z, S, S, Y - 2, Y, 0, 'wood');
    for (const [px, pz, hx, hz] of [[X - S - 0.5, Z, 0.5, S], [X + S + 0.5, Z, 0.5, S], [X, Z - S - 0.5, S, 0.5], [X, Z + S + 0.5, S, 0.5]]) this.box(px, pz, hx, hz, Y - 1, Y + H, 0, 'stone');
    this.box(X, Z, S, S, Y + H, Y + H + 1, 0, 'stone');
    // Schrankwände (West, Nord, Ost) mit Schubladen-Raster
    const cab = (w, h, x, y, z, ry) => { const p = new THREE.PlaneGeometry(w, h); const u = p.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 4, u.getY(i) * h / 4); const m = this.mesh(p, M.cabinet, { shadow: false }); m.position.set(x, y, z); m.rotation.y = ry; return m; };
    cab(S * 2 - 0.1, H - 0.5, X, Y + H / 2, Z - S + 0.05, 0);
    cab(S * 2 - 0.1, H - 0.5, X - S + 0.05, Y + H / 2, Z, Math.PI / 2);
    cab(S * 2 - 0.1, H - 0.5, X + S - 0.05, Y + H / 2, Z, -Math.PI / 2);
    // Galerien: G1 (West, +5), G2 (Nord, +10), Plattform oben (Nordost, +15)
    const plat = (x0, z0, x1, z1, y, rail) => {
      const w = x1 - x0, d = z1 - z0;
      const m = this.mesh(new THREE.BoxGeometry(w, 0.35, d), M.parquet); m.position.set(X + (x0 + x1) / 2, Y + y - 0.175, Z + (z0 + z1) / 2);
      this.box(X + (x0 + x1) / 2, Z + (z0 + z1) / 2, w / 2, d / 2, Y + y - 0.35, Y + y, 0, 'wood');
      if (rail) for (const [rx, rz, rw, rd] of rail) { const rm = this.mesh(new THREE.BoxGeometry(rw, 1.0, rd), this.mats.brass); rm.position.set(X + rx, Y + y + 0.5, Z + rz); this.box(X + rx, Z + rz, rw / 2, rd / 2, Y + y, Y + y + 1.0, 0, 'iron'); }
    };
    // Schrankblöcke unter und hinter den Galerien: aus ihnen kommen die Schubladen
    const block = (x0, x1, z0, z1, y0, y1) => {
      const m = this.boxUV(x1 - x0, y1 - y0, z1 - z0, X + (x0 + x1) / 2, Y + (y0 + y1) / 2, Z + (z0 + z1) / 2, M.cabinet);
      this.box(X + (x0 + x1) / 2, Z + (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, Y + y0, Y + y1, 0, 'wood');
    };
    block(-20, -16, -14, 14, 0, 4.65);
    block(-20, 15, -20, -16, 0, 9.65);
    block(8, 15, -20, -16, 10, 14.65);
    block(15, 20, -20, -14, 0, 14.65);
    plat(-20, -14, -16, 14, 5, [[-16, 10, 0.08, 8]]);
    plat(-14, -20, 14, -16, 10, [[1, -16, 12, 0.08]]);
    plat(15, -20, 20, -14, 15, [[17.5, -14, 5, 0.08]]);
    // Schubladen: [id, x, z, y (Oberkante, relativ), Wand ('w'|'n'), linked, locked]
    const D = [
      ['d1', -15.2, 10, 1], ['d2', -15.2, 8.4, 2], ['d3', -15.2, 6.8, 3], ['d4', -15.2, 5.2, 4, 'w', 'd5'],
      ['d5', -13.6, -15.2, 6, 'n', 'd4'], ['d6', -12.0, -15.2, 7, 'n'], ['d7', -10.4, -15.2, 8, 'n'], ['d8', -8.8, -15.2, 9, 'n'],
      ['d9', 9.0, -15.2, 11, 'n'], ['d10', 10.6, -15.2, 12, 'n', null, true], ['d11', 12.2, -15.2, 13, 'n'], ['d12', 13.8, -15.2, 14, 'n'],
    ];
    this.drawers = {};
    const S2 = this.save;
    for (const [id, dx, dz, dy, wall = 'w', link, locked] of D) {
      const west = wall === 'w';
      const grp = new THREE.Group(); grp.userData.dyn = true; this.add(grp);
      const box = new THREE.Mesh(new THREE.BoxGeometry(west ? 1.6 : 1.2, 0.55, west ? 1.2 : 1.6), M.cabinet); box.castShadow = true; grp.add(box);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), this.mats.brass); knob.position.set(west ? 0.82 : 0, 0, west ? 0 : 0.82); grp.add(knob);
      const outPos = V3(X + dx, Y + dy - 0.275, Z + dz), inPos = V3(X + dx + (west ? -1.5 : 0), Y + dy - 0.275, Z + dz + (west ? 0 : -1.5));
      const col = this.box(X + dx, Z + dz, west ? 0.8 : 0.6, west ? 0.6 : 0.8, Y + dy - 0.55, Y + dy, 0, 'wood');
      const dr = { id, grp, outPos, inPos, col, link, locked, top: Y + dy, k: S2.drawers[id] ? 1 : 0 };
      this.drawers[id] = dr;
      this.interact({
        id: 'drawer_' + id, pos: V3(X + dx, Y + dy - 0.2, Z + dz), radius: 2.4,
        label: () => dr.locked && !this.G.flags.r2Key ? 'Schublade (klemmt)' : S2.drawers[id] ? 'Schublade hineinschieben' : 'Schublade ausziehen',
        action: () => this.toggleDrawer(id),
      });
    }
    this.updaters.push(dt => {
      for (const dr of Object.values(this.drawers)) {
        const want = S2.drawers[dr.id] ? 1 : 0;
        dr.k += clamp(want - dr.k, -dt * 2.2, dt * 2.2);
        dr.grp.position.lerpVectors(dr.inPos, dr.outPos, dr.k);
        dr.col.y1 = dr.k > 0.95 ? dr.top : -999;
      }
    });
    // Ilses Schreibtisch auf G2
    const desk = new THREE.Group(); desk.position.set(X - 6, Y + 10, Z - 18.2); this.add(desk);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 1.2), M.parquet); top.position.y = 1.0; top.rotation.x = -0.12; desk.add(top);
    for (const [x, z] of [[-1.2, -0.5], [1.2, -0.5], [-1.2, 0.5], [1.2, 0.5]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1, 0.08), this.mats.woodDark); l.position.set(x, 0.5, z); desk.add(l); }
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.9), new THREE.MeshStandardMaterial({ color: 0xece0c0, roughness: 0.95 })); sheet.rotation.x = -Math.PI / 2 - 0.12; sheet.position.y = 1.07; desk.add(sheet);
    const lampD = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), this.mats.brass); lampD.position.set(1.0, 1.3, -0.3); desk.add(lampD);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.2, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0x2a6a4a, side: THREE.DoubleSide, roughness: 0.4 })); shade.position.set(1.0, 1.55, -0.2); desk.add(shade);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.04), this.mats.brass); plate.position.set(0, 1.12, 0.55); desk.add(plate);
    this.light(V3(X - 5, Y + 11.6, Z - 18.4), 0xfff0c0, () => 12, 10);
    this.interact({ id: 'ilse_desk', pos: V3(X - 6, Y + 11, Z - 18), radius: 2.6, label: () => 'Schreibtisch „I. Brandt“', action: () => this.readDesk() });
    // Lampen im Raum
    for (const [lx, lz, ly] of [[0, 0, 12], [-10, 10, 6], [12, 8, 6], [10, -10, 16]]) {
      const cord = this.mesh(new THREE.CylinderGeometry(0.02, 0.02, H - ly, 4), this.mats.iron, { shadow: false }); cord.position.set(X + lx, Y + ly + (H - ly) / 2, Z + lz);
      const bulb = this.mesh(new THREE.SphereGeometry(0.3, 12, 8), this.mats.glowWarm, { shadow: false }); bulb.position.set(X + lx, Y + ly, Z + lz);
      this.sprite(V3(X + lx, Y + ly, Z + lz), 2.4, 0xffd090, 0.6);
      this.light(V3(X + lx, Y + ly - 0.4, Z + lz), 0xffd8a0, () => 40, 28);
    }
    // Ausgang
    const door = this.mesh(new THREE.BoxGeometry(2.8, 4.2, 0.3), M.gate); door.position.set(X, Y + 2.1, Z + S - 0.2);
    this.interact({ id: 'amt_exit', pos: V3(X, Y + 1.2, Z + S - 1.2), radius: 2.6, label: () => 'Hinaus in den Regen', action: () => this.teleport(this.amt.door.x, this.amt.door.z, this.amt.door.y, 0) });
    // Leiter zur Dachluke auf der oberen Plattform
    this.inner = { top: V3(X + 17.5, Y + 15, Z - 16.5) };
    buildLadder(this, { x: X + 18.6, z: Z - 18.6, y0: Y + 15, y1: Y + 18, yaw: -Math.PI / 4, name: 'Leiter zur Dachluke', top: V3(X + 18.6, Y + 18, Z - 18.6) });
    this.interact({ id: 'amt_hatch_in', pos: V3(X + 18.6, Y + 17.4, Z - 18.6), radius: 2.0, label: () => 'Aufs Dach', action: () => this.teleport(this.amt.cx + 6.5, this.amt.cz - 4, this.amt.roofY, 0) });
    // Schreibtisch der Kollegin mit Bleistiftbergen
    const kd = this.mesh(new THREE.BoxGeometry(3, 0.1, 1.4), M.parquet); kd.position.set(X + 6, Y + 1.0, Z + 10);
    this.box(X + 6, Z + 10, 1.5, 0.7, Y, Y + 1.05, 0, 'wood');
    const pens = []; const pr = rng(5);
    for (let i = 0; i < 160; i++) { const p = new THREE.CylinderGeometry(0.012, 0.012, 0.3, 5); p.rotateZ(Math.PI / 2); p.rotateY(pr() * 6.28); p.translate(X + 6 + (pr() - 0.5) * 2.6, Y + 1.07 + pr() * 0.12, Z + 10 + (pr() - 0.5) * 1.1); pens.push(p.toNonIndexed()); }
    this.mesh(mergeGeometries(pens), new THREE.MeshStandardMaterial({ color: 0xd8b030, roughness: 0.6 }), { shadow: false });
    this.kolleginPos = { x: X + 6, z: Z + 11.4, y: Y };
  }
  toggleDrawer(id) {
    const g = this.game, S = this.save, dr = this.drawers[id];
    if (dr.locked && !this.G.flags.r2Key) { g.audio.play('locked'); g.toast('Die Schublade klemmt.', 'Im Schloss steckt kein Schlüssel. Vielleicht liegt er in einem Schreibtisch.'); return; }
    S.drawers[id] = !S.drawers[id];
    if (S.drawers[id] && dr.link && S.drawers[dr.link]) { S.drawers[dr.link] = false; g.toast('Klack.', 'Eine andere Schublade ist dafür hineingerutscht. Sie hängen zusammen.'); }
    g.audio.play('drawer');
  }
  readDesk() {
    const g = this.game, q = g.quests;
    g.openPanel();
    g.menus.showPaper('Der Schreibtisch von I. Brandt', 'Eine halbfertige Seekarte der Elbmündung, Blatt 3. Alle Linien sind sauber, nur an einer Stelle ist ein Fleck, als hätte jemand mit dem Ärmel darübergewischt. Daneben ein Zettel: „Sonntag, halb vier, am Kran. Schirm mitbringen?“ Und in der Schublade: ein kleiner Messingschlüssel mit einem Etikett: „Für die Kartenschränke. Nicht verlieren, Ilse.“', 'Der Schlüssel passt zu den Schubladen an der Nordwand.');
    if (!g.save.data.flags.r2Key) { g.save.data.flags.r2Key = true; g.audio.play('pickup'); }
    if (q.at('r2_main', 'desk')) q.set('r2_main', 'roof', true);
    g.persist();
  }

  // ---------------- Glocken ----------------
  buildBells() {
    const M = this.M2;
    const tower = (c, r, q, h, survey) => {
      const { x, z } = this.P(c, r), y0 = LV.H;
      this.boxUV(3.6, h, 3.6, x, y0 + h / 2, z, M.wall);
      for (const [dx, dz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) this.boxUV(0.6, 3.4, 0.6, x + dx, y0 + h + 1.7, z + dz, M.wall);
      const roof = this.mesh(new THREE.ConeGeometry(3.0, 3.2, 4), M.copper); roof.position.set(x, y0 + h + 5.0, z); roof.rotation.y = Math.PI / 4;
      const deck = this.mesh(new THREE.BoxGeometry(3.6, 0.3, 3.6), this.mats.woodDark); deck.position.set(x, y0 + h + 0.15, z);
      this.box(x, z, 1.8, 1.8, y0 - 0.1, y0 + h + 0.3, 0, 'stone');
      const bell = new THREE.Group(); bell.position.set(x, y0 + h + 3.2, z); bell.userData.dyn = true; this.add(bell);
      const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(0.35 + Math.pow(t, 2.2) * 0.55, -t * 1.1)); }
      const b = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), M.bronze); b.castShadow = true; bell.add(b);
      // Seil bis zum Boden an der Turmseite
      const rope = this.mesh(new THREE.CylinderGeometry(0.03, 0.03, h + 1.6, 5), this.mats.rope, { shadow: false }); rope.position.set(x + 2.1, y0 + (h + 1.6) / 2 + 0.4, z);
      const handle = this.mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 6), this.mats.wood); handle.position.set(x + 2.1, y0 + 1.2, z);
      const st = { q, bell, swing: 0, x, z };
      this.interact({
        id: 'bell_' + q, pos: V3(x + 2.1, y0 + 1.2, z), radius: 2.2,
        label: () => q === 'K' ? 'Kranglocke läuten' : `Glocke läuten (${City.qname(q)}: ${this.city.tide[q] === 'ebb' ? 'Ebbe' : 'Flut'})`,
        action: () => q === 'K' ? this.ringCrane(st) : this.ringBell(st),
      });
      this.updaters.push((dt, t) => { st.swing *= Math.exp(-dt * 0.6); bell.rotation.z = Math.sin(t * 3.2) * st.swing; });
      if (survey) buildLadder(this, { x: x, z: z + 1.8, y0, y1: y0 + h + 0.3, yaw: 0, name: 'Turmleiter', top: V3(x, y0 + h + 0.3, z + 0.4) });
      return st;
    };
    this.bellA = tower(8, 21, 'A', 14, true);
    this.bellB = tower(14, 22, 'B', 10);
    this.bellC = tower(17, 11, 'C', 12);
    const At = this.P(8, 21);
    buildSurvey(this, {
      id: 'glocke', name: 'Speicherglocke', x: At.x - 0.8, z: At.z - 0.8, y: LV.H + 14.3, radius: 140, pillar: false,
      landmarks: [
        { name: 'Seekartenamt', x: this.P(23, 4).x, z: this.P(23, 4).z, y: LV.H + 30 },
        { name: 'Großer Kran', x: this.P(28, 18).x, z: this.P(28, 18).z, y: LV.H + 30 },
        { name: 'Zollhaus', x: this.P(12, 18).x + 4, z: this.P(12, 18).z, y: LV.H + 17 },
        { name: 'Leuchtboje am Steg', x: this.pier.end.x, z: this.pier.end.z, y: this.pier.deckY + 4 },
      ],
    });
  }
  ringBell(st) {
    const g = this.game, q = st.q, C = this.city;
    if (C.moving()) { g.toast('Die Tinte bewegt sich noch.', 'Warte, bis sie still steht.'); return; }
    const now = C.ring(q);
    st.swing = 0.5;
    g.audio.play('bell', { f: { A: 196, B: 165, C: 220 }[q] });
    setTimeout(() => g.audio.play('tide', { up: now === 'flood' }), 600);
    g.toast(`${City.qname(q)}: ${now === 'ebb' ? 'Ebbe' : 'Flut'}`, now === 'ebb' ? 'Die Tinte zieht sich zurück. Die Kanäle werden zu Straßen.' : 'Die Tinte steigt. Die Gassen werden zu Kanälen.', 4);
    g.persist();
  }

  // ---------------- Der große Kran ----------------
  buildCrane() {
    const M = this.M2, g = this.game, { x: px, z: pz } = this.P(28, 18), y0 = LV.H, deckY = y0 + 26;
    const parts = [];
    const add = (geo, x, y, z) => { geo.translate(x, y, z); parts.push(geo.toNonIndexed()); };
    // Gittermast
    for (const [dx, dz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) add(new THREE.BoxGeometry(0.35, 26, 0.35), px + dx, y0 + 13, pz + dz);
    for (let y = 1; y < 26; y += 2.6) for (const [a, b, ax] of [[-1.6, -1.6, 'x'], [-1.6, 1.6, 'x'], [-1.6, -1.6, 'z'], [1.6, -1.6, 'z']]) {
      const g2 = new THREE.BoxGeometry(ax === 'x' ? 3.4 : 0.14, 0.14, ax === 'z' ? 3.4 : 0.14);
      add(g2, ax === 'x' ? px : px + a, y0 + y, ax === 'z' ? pz : pz + b);
      const dg = new THREE.BoxGeometry(ax === 'x' ? 4.6 : 0.12, 0.12, ax === 'z' ? 4.6 : 0.12);
      if (ax === 'x') dg.rotateZ(((y * 10) % 2 ? 1 : -1) * 0.75); else dg.rotateX(((y * 10) % 2 ? 1 : -1) * 0.75);
      add(dg, ax === 'x' ? px : px + a, y0 + y + 1.3, ax === 'z' ? pz : pz + b);
    }
    // Portalbeine (das Wesen steht breitbeinig über dem Kai)
    for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) { const l = new THREE.BoxGeometry(0.6, 7, 0.6); l.rotateZ(dx * 0.03); l.rotateX(-dz * 0.03); add(l, px + dx * 0.85, y0 + 3.5, pz + dz * 0.85); }
    add(new THREE.BoxGeometry(8, 0.8, 8), px, y0 + 7, pz);
    const mast = this.mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ color: 0x8a3a2a, roughness: 0.7, metalness: 0.4 }));
    for (const [dx, dz] of [[-3.4, -3.4], [3.4, -3.4], [-3.4, 3.4], [3.4, 3.4]]) this.box(px + dx, pz + dz, 0.4, 0.4, y0, y0 + 7);
    this.cyl(px, pz, 2.2, y0, deckY - 0.3, 'iron');
    // Plattform oben mit Kranbude (fest), Drehkranz
    const deck = this.mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.35, 20), this.mats.woodDark); deck.position.set(px, deckY - 0.17, pz);
    this.cyl(px, pz, 3.8, deckY - 1, deckY, 'wood', true);
    const cab = this.boxUV(3.2, 2.6, 2.6, px, deckY + 1.3, pz + 2.2, new THREE.MeshStandardMaterial({ color: 0xc8b890, roughness: 0.7 }));
    this.box(px, pz + 2.2, 1.6, 1.3, deckY, deckY + 2.6);
    // Augen der Bude (das Wesen schaut)
    for (const s of [-1, 1]) this.sprite(V3(px + s * 0.8, deckY + 1.8, pz + 0.85), 0.9, 0xffd070, 0.9);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const post = this.mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 4), this.mats.iron, { shadow: false }); post.position.set(px + Math.cos(a) * 3.5, deckY + 0.5, pz + Math.sin(a) * 3.5); }
    // Drehbarer Ausleger: Gruppe um die Mastachse
    const arm = new THREE.Group(); arm.position.set(px, deckY, pz); arm.userData.dyn = true; this.add(arm);
    const L0 = 3, L1 = 34, yTip = 17.6 - deckY;     // lokale x-Achse = Auslegerrichtung, y relativ zum Deck
    const slope = Math.atan2(-yTip, L1 - L0);
    const jib = [];
    const len = Math.hypot(L1 - L0, yTip);
    for (const s of [-1, 1]) {
      const ch = new THREE.BoxGeometry(len, 0.3, 0.3); ch.rotateZ(-slope); ch.translate((L0 + L1) / 2, yTip / 2 - 0.15, s * 1.25); jib.push(ch.toNonIndexed());
      const rl = new THREE.BoxGeometry(len, 0.08, 0.08); rl.rotateZ(-slope); rl.translate((L0 + L1) / 2, yTip / 2 + 1.0, s * 1.1); jib.push(rl.toNonIndexed());
      for (let i = 0; i <= 16; i++) { const u = i / 16, xx = lerp(L0, L1, u), yy = lerp(0, yTip, u); const p = new THREE.BoxGeometry(0.06, 1.0, 0.06); p.translate(xx, yy + 0.5, s * 1.1); jib.push(p.toNonIndexed()); }
    }
    for (let i = 0; i <= 20; i++) { const u = i / 20, xx = lerp(L0, L1, u), yy = lerp(0, yTip, u); const b = new THREE.BoxGeometry(0.12, 0.12, 2.5); b.translate(xx, yy - 0.15, 0); jib.push(b.toNonIndexed()); const d = new THREE.BoxGeometry(1.9, 0.1, 0.1); d.rotateY(i % 2 ? 0.9 : -0.9); d.translate(xx + 0.8, yy - 0.15, 0); jib.push(d.toNonIndexed()); }
    const walk = new THREE.BoxGeometry(len, 0.06, 2.2); walk.rotateZ(-slope); walk.translate((L0 + L1) / 2, yTip / 2 - 0.02, 0); jib.push(walk.toNonIndexed());
    // Gegengewicht und Abspannung
    const cw = new THREE.BoxGeometry(3, 2.4, 2.6); cw.translate(-4.5, -0.6, 0); jib.push(cw.toNonIndexed());
    const jm = new THREE.Mesh(mergeGeometries(jib), new THREE.MeshStandardMaterial({ color: 0xa04430, roughness: 0.65, metalness: 0.4 })); jm.castShadow = true; arm.add(jm);
    // Haken mit Container voller Erinnerungen
    const hookX = 20, hookY = lerp(0, yTip, (hookX - L0) / (L1 - L0));
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 9, 4), this.mats.iron); cable.position.set(hookX, hookY - 4.5, 0); arm.add(cable);
    const cont = new THREE.Mesh(new THREE.BoxGeometry(6, 2.6, 2.4), new THREE.MeshStandardMaterial({ color: 0x2a5a7a, roughness: 0.7, metalness: 0.3 })); cont.position.set(hookX, hookY - 10.3, 0); cont.castShadow = true; arm.add(cont);
    this.crane = { arm, px, pz, deckY, L0, L1, yTip, dir: this.save.crane ?? 0, turn: 0, from: 0, cont, cols: [] };
    // Richtungen: 0 West, 1 Nord, 2 Ost, 3 Süd (Uhrzeigersinn von oben)
    this.craneAngle = i => [Math.PI, Math.PI / 2, 0, -Math.PI / 2][i];
    arm.rotation.y = this.craneAngle(this.crane.dir);
    this.craneColliders();
    this.updaters.push((dt, t) => this.updateCrane(dt, t));
    // Kranglocke am Fuß
    this.bellK = null;
    const kb = this.P(27, 21);
    this.craneBellTower(kb.x, kb.z);
    // Leiter auf den Speicher nördlich vom Kran
    const wh = this.houses.find(h => h.x0 > 80 && h.z1 < 1);
    if (wh) { buildLadder(this, { x: 96, z: wh.z1 + 0.35, y0: LV.H, y1: wh.roof, yaw: 0, name: 'Leiter aufs Speicherdach', top: V3(96, wh.roof, wh.z1 - 1.2) }); this.craneRoof = wh; }
    // Vermessung in der Bude
    buildSurvey(this, {
      id: 'kran', name: 'Großer Kran', x: px, z: pz - 1.2, y: deckY, radius: 150, pillar: false,
      landmarks: [
        { name: 'Seekartenamt', x: this.P(23, 4).x, z: this.P(23, 4).z, y: LV.H + 30 },
        { name: 'Speicherglocke', x: this.P(8, 21).x, z: this.P(8, 21).z, y: LV.H + 16 },
        { name: 'Zollhaus', x: this.P(12, 18).x + 4, z: this.P(12, 18).z, y: LV.H + 17 },
        { name: 'Marktglocke', x: this.P(17, 11).x, z: this.P(17, 11).z, y: LV.H + 13 },
      ],
    });
  }
  craneBellTower(x, z) {
    const M = this.M2, y0 = LV.H;
    const post = this.boxUV(0.5, 4.2, 0.5, x - 1, y0 + 2.1, z, M.wall); this.boxUV(0.5, 4.2, 0.5, x + 1, y0 + 2.1, z, M.wall);
    this.boxUV(2.6, 0.4, 0.6, x, y0 + 4.3, z, M.wall);
    this.box(x - 1, z, 0.25, 0.25, y0, y0 + 4.2); this.box(x + 1, z, 0.25, 0.25, y0, y0 + 4.2);
    const bell = new THREE.Group(); bell.position.set(x, y0 + 4.0, z); bell.userData.dyn = true; this.add(bell);
    const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector2(0.2 + Math.pow(t, 2) * 0.3, -t * 0.6)); }
    bell.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 16), M.bronze));
    const st = { q: 'K', bell, swing: 0, x, z };
    this.interact({ id: 'bell_K', pos: V3(x, y0 + 1.2, z + 0.6), radius: 2.4, label: () => 'Kranglocke läuten', action: () => this.ringCrane(st) });
    this.updaters.push((dt, t) => { st.swing *= Math.exp(-dt * 0.8); bell.rotation.z = Math.sin(t * 4) * st.swing; });
  }
  ringCrane(st) {
    const g = this.game, K = this.crane;
    if (K.turn > 0) return;
    st.swing = 0.6;
    g.audio.play('bell', { f: 262 }); setTimeout(() => g.audio.play('crane'), 400);
    K.from = this.craneAngle(K.dir); K.dir = (K.dir + 1) % 4; this.save.crane = K.dir; K.turn = 0.0001;
    K.to = K.from - Math.PI / 2;
    this.craneColliders(true);
    const names = ['Westen', 'Norden', 'Osten', 'Süden'];
    g.toast('Der Kran erwacht.', `Langsam, wie etwas sehr Altes, dreht er den Arm nach ${names[K.dir]}.`, 5);
    if (g.quests.at('r2_main', 'crane') && K.dir === 1) g.toast('Der Arm liegt jetzt über dem Speicherdach.', 'Die Leiter steht an der Südseite des Speichers.', 6);
    g.persist();
  }
  updateCrane(dt) {
    const K = this.crane;
    if (K.turn > 0) {
      K.turn = Math.min(1, K.turn + dt / 6.5);
      const e = K.turn * K.turn * (3 - 2 * K.turn);
      K.arm.rotation.y = K.from + (K.to - K.from) * e;
      K.arm.position.y = K.deckY + Math.sin(K.turn * Math.PI) * 0.15;
      if (K.turn >= 1) { K.turn = 0; K.arm.rotation.y = this.craneAngle(K.dir); this.craneColliders(); }
    }
    K.cont.rotation.y = Math.sin(this.game.time * 0.4) * 0.08;
  }
  // Laufsteg des Auslegers als Rampe mit Geländer, passend zur aktuellen Richtung
  craneColliders(off = false) {
    const K = this.crane;
    for (const c of K.cols) { const i = this.live ? this.collision.list.indexOf(c) : -1; if (i >= 0) this.collision.list.splice(i, 1); const j = this.colliders.indexOf(c); if (j >= 0) this.colliders.splice(j, 1); }
    K.cols = [];
    if (!off) {
      const a = this.craneAngle(K.dir), dx = Math.cos(a), dz = -Math.sin(a);
      const mid = (K.L0 + K.L1) / 2, hz = (K.L1 - K.L0) / 2;
      const yaw = Math.atan2(-dx, -dz);       // bergauf zeigt zur Mastachse
      const yLow = K.deckY + K.yTip, yHigh = K.deckY;
      K.cols.push({ type: 'ramp', x: K.px + dx * mid, z: K.pz + dz * mid, hx: 1.1, hz, yA: yLow, yB: yHigh, yaw, mat: 'iron', y0: yLow - 1, y1: yHigh });
      const segs = 14;
      for (const s of [-1, 1]) for (let i = 0; i < segs; i++) {
        const u = (i + 0.5) / segs, d = lerp(K.L1, K.L0, u), yy = lerp(yLow, yHigh, u);
        const ox = -dz * s * 1.2, oz = dx * s * 1.2;
        K.cols.push({ type: 'box', x: K.px + dx * d + ox, z: K.pz + dz * d + oz, hx: 0.12, hz: (K.L1 - K.L0) / segs / 2 + 0.05, y0: yy - 0.4, y1: yy + 1.0, yaw, mat: 'iron' });
      }
    }
    for (const c of K.cols) this.colliders.push(c);
    if (this.live) { for (const c of K.cols) this.collision.list.push(c); this.collision.rebuild(); }
  }

  // ---------------- Hafenleben: kleine Kräne, Flaschenschiffe, Marktstände, Boote ----------------
  buildHarborLife() {
    const M = this.M2, g = this.game, y0 = LV.H;
    // zwei kleine Portalkräne am Westkai des Beckens (mit Augen, sie atmen)
    this.smallCranes = [];
    for (const [c, r] of [[15, 15], [15, 20]]) {
      const { x, z } = this.P(c, r);
      const grp = new THREE.Group(); grp.position.set(x - 1, y0, z); grp.userData.dyn = true; this.add(grp);
      const red = new THREE.MeshStandardMaterial({ color: 0x9a4a32, roughness: 0.7, metalness: 0.3 });
      for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.4, 8, 0.4), red); l.position.set(dx, 4, dz); l.castShadow = true; grp.add(l); }
      const top = new THREE.Mesh(new THREE.BoxGeometry(5, 1.2, 5), red); top.position.y = 8.4; grp.add(top);
      const head = new THREE.Group(); head.position.y = 9; grp.add(head);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2, 2), new THREE.MeshStandardMaterial({ color: 0xd8c8a0, roughness: 0.7 })); cab.position.y = 1; head.add(cab);
      const jib = new THREE.Mesh(new THREE.BoxGeometry(14, 0.5, 0.6), red); jib.position.set(7, 2.2, 0); jib.rotation.z = 0.12; head.add(jib);
      for (const s of [-1, 1]) { const e = this.sprite(V3(0, 0, 0), 0.55, 0xffd070, 0.9); head.add(e); e.position.set(1.21, 1.4, s * 0.5); }
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 6, 4), this.mats.iron); rope.position.set(13, 0, 0); head.add(rope);
      const box = new THREE.Mesh(new THREE.BoxGeometry(3, 1.6, 1.6), new THREE.MeshStandardMaterial({ color: [0x6a7a3a, 0x8a5a2a][c % 2 === 0 ? 0 : 1], roughness: 0.7 })); box.position.set(13, -3.8, 0); head.add(box);
      for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) this.box(x - 1 + dx, z + dz, 0.25, 0.25, y0, y0 + 8);
      const ph = c * 1.7 + r;
      this.updaters.push((dt, t) => { head.rotation.y = Math.sin(t * 0.07 + ph) * 0.9; head.position.y = 9 + Math.sin(t * 0.5 + ph) * 0.06; });
      this.smallCranes.push({ x: x - 1, z, head });
    }
    // Flaschenschiff so groß wie ein Haus (Glas klingt, wenn man klopft)
    const bottle = (x, z, s, yaw) => {
      const grp = new THREE.Group(); grp.position.set(x, y0, z); grp.rotation.y = yaw; this.add(grp);
      const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; const r = t < 0.7 ? 2.2 : t < 0.8 ? lerp(2.2, 0.8, (t - 0.7) / 0.1) : 0.8; pts.push(new THREE.Vector2(r * s, t * 9 * s)); }
      const glass = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), new THREE.MeshPhysicalMaterial({ color: 0xa8d8c0, roughness: 0.1, transmission: 0.0, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
      glass.rotation.z = Math.PI / 2; glass.position.set(4.5 * s, 2.3 * s, 0); grp.add(glass);
      const hull = new THREE.Mesh(new THREE.BoxGeometry(5 * s, 1 * s, 1.6 * s), this.mats.woodDark); hull.position.set(0, 1.4 * s, 0); grp.add(hull);
      for (const m of [-1.2, 0.4, 1.8]) { const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * s, 0.05 * s, 3 * s, 5), this.mats.woodDark); mast.position.set(m * s, 3.2 * s, 0); grp.add(mast); const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.2 * s, 1.6 * s), this.mats.cloth); sail.position.set(m * s, 3.4 * s, 0.03); grp.add(sail); }
      const stand = new THREE.Mesh(new THREE.BoxGeometry(6 * s, 0.6, 2 * s), this.mats.woodDark); stand.position.set(4.5 * s, 0.3, 0); grp.add(stand);
      this.box(x + Math.cos(-yaw) * 4.5 * s, z + Math.sin(-yaw) * 4.5 * s, 5 * s, 2.3 * s, y0, y0 + 4.6 * s, yaw, 'glass');
    };
    bottle(this.P(13, 14).x - 4, this.P(13, 14).z, 1.0, 0);
    bottle(this.P(28, 8).x - 6, this.P(28, 9).z, 0.8, Math.PI);
    // Marktstände auf dem Fischmarkt (L, bei Flut stehen sie in der Tinte) und am Kai
    const stand = (x, z, y, col) => {
      const grp = new THREE.Group(); grp.position.set(x, y, z); this.add(grp);
      const tbl = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 1.2), this.mats.woodDark); tbl.position.y = 0.45; tbl.castShadow = true; grp.add(tbl);
      for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 5), this.mats.woodDark); p.position.set(s * 1.2, 1.2, -0.5); grp.add(p); }
      const awn = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.05, 1.6), new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 })); awn.position.set(0, 2.4, -0.1); awn.rotation.x = 0.25; grp.add(awn);
      for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: 0x9ab0c0, roughness: 0.25, metalness: 0.4, emissive: 0x204060, emissiveIntensity: 0.6 })); f.scale.set(2.2, 0.6, 0.8); f.position.set(-0.9 + i * 0.45, 0.95, 0.1); grp.add(f); }
      this.box(x, z, 1.3, 0.6, y, y + 0.9);
    };
    const cols = [0xa83a3a, 0x3a6a9a, 0xc89a3a, 0x3a8a6a];
    let si = 0;
    for (const [c, r] of [[14, 4], [16, 4], [14, 7], [16, 7], [15, 9]]) { const p = this.P(c, r); stand(p.x, p.z, LV.L, cols[si++ % 4]); }
    for (const [c, r] of [[22, 9], [24, 9], [26, 9], [23, 11], [25, 11]]) { const p = this.P(c, r); stand(p.x, p.z, LV.H, cols[si++ % 4]); }
    // vertäute Papierboote im Becken (Deko) und Poller an den Kaikanten
    const boats = [];
    const poll = [];
    for (const k of this.city.cells) {
      if (k.t !== 'H' && k.t !== 'K') continue;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = this.city.cell(k.c + dx, k.r + dz);
        if (!n || !n.watery || n.t === 'L' || (k.c * 7 + k.r * 3) % 4) continue;
        const { x, z } = this.P(k.c, k.r);
        const b = new THREE.CylinderGeometry(0.22, 0.28, 0.7, 8); b.translate(x + dx * 3.5, LV.H + 0.35, z + dz * 3.5); poll.push(b.toNonIndexed());
      }
    }
    if (poll.length) this.mesh(mergeGeometries(poll), this.mats.iron);
  }

  // ---------------- Straßenlaternen (Natriumlicht) ----------------
  buildLamps() {
    const C = this.city, posts = [], heads = [];
    let n = 0;
    for (const k of C.cells) {
      if (!['H', 'K'].includes(k.t)) continue;
      let edge = null;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nb = C.cell(k.c + dx, k.r + dz); if (nb && (nb.watery || nb.t === 'L')) { edge = [dx, dz]; break; } }
      if (!edge || (k.c + k.r * 2) % 3) continue;
      const { x, z } = this.P(k.c, k.r), lx = x + edge[0] * 3.2, lz = z + edge[1] * 3.2;
      const p = new THREE.CylinderGeometry(0.07, 0.1, 4.6, 6); p.translate(lx, LV.H + 2.3, lz); posts.push(p.toNonIndexed());
      const arm = new THREE.BoxGeometry(0.08, 0.08, 0.9); arm.translate(lx, LV.H + 4.5, lz + 0.35); posts.push(arm.toNonIndexed());
      const h = new THREE.ConeGeometry(0.32, 0.45, 6); h.translate(lx, LV.H + 4.55, lz + 0.75); heads.push(h.toNonIndexed());
      this.glow(V3(lx, LV.H + 4.3, lz + 0.75), 1.8, 0xffa040, 0.75);
      this.light(V3(lx, LV.H + 4.2, lz + 0.75), 0xff9a3c, () => 7, 15);
      this.box(lx, lz, 0.12, 0.12, LV.H, LV.H + 4.6);
      n++;
    }
    this.mesh(mergeGeometries(posts), this.mats.iron);
    this.mesh(mergeGeometries(heads), this.M2.sodium, { shadow: false });
    this.lampCount = n;
  }

  // ---------------- Slipanlage / Anleger ----------------
  slip({ id, x, z, water, yaw, name }) {
    const g = this.game;
    // Anlegepunkt: 3 m landeinwärts vom Slip, damit man dort auch bei Flut trocken aussteigt
    const dx = x - water.x, dz = z - water.z, dl = Math.hypot(dx, dz) || 1;
    (this.slipSpots ||= []).push({ id, water: { x: water.x, z: water.z }, land: { x: x + dx / dl * 3, z: z + dz / dl * 3 } });
    this.interact({
      id: 'slip_' + id, pos: V3(x, this.ground(x, z) + 1, z), radius: 3.0,
      enabled: () => g.save.data.tools.boat && g.boat.state === 'pocket',
      label: () => `${name}: Faltboot zu Wasser lassen`,
      action: () => g.boat.launch(water, yaw),
    });
    const sign = this.sprite(V3(x, this.ground(x, z) + 2.6, z), 0.8, 0xe8dcc0, 0.6);
    this.marker({ id: 'slip_' + id, x, z, color: '#c8d8e8', name, when: () => g.save.data.tools.boat && g.boat.state === 'pocket' && g.quests.at('r2_main', 'bells') });
  }

  // ---------------- Bewohner ----------------
  buildResidents() {
    const g = this.game;
    const H = this.P(5, 23);
    this.harbor = new NPC(this, { id: 'hafenmeister', name: 'dem Hafenmeister', model: mothModel(), x: H.x, z: H.z - 1, yaw: Math.PI, talk: (gm, n) => gm.talk('hafenmeister', n) });
    // Bootsbauer an seinem Werktisch beim Zollkanal
    const B = this.P(9, 20);
    const bb = paperManModel();
    this.builder = new NPC(this, { id: 'bootsbauer', name: 'dem Bootsbauer', model: bb, x: B.x - 1.5, z: B.z + 1, yaw: Math.PI / 2, voice: 'high', talk: (gm, n) => gm.talk('bootsbauer', n) });
    const bench = this.mesh(new THREE.BoxGeometry(2.4, 0.9, 1.1), this.mats.wood); bench.position.set(B.x + 0.4, LV.H + 0.45, B.z + 1);
    this.box(B.x + 0.4, B.z + 1, 1.2, 0.55, LV.H, LV.H + 0.9);
    const folds = []; const fr = rng(9);
    for (let i = 0; i < 6; i++) { const f = new THREE.ConeGeometry(0.2 + fr() * 0.2, 0.3, 3); f.translate(B.x - 0.4 + i * 0.32, LV.H + 1.05, B.z + 1 + (fr() - 0.5) * 0.5); folds.push(f.toNonIndexed()); }
    this.mesh(mergeGeometries(folds), new THREE.MeshStandardMaterial({ color: 0xf0e8d4, roughness: 0.95, flatShading: true }));
    this.builder.extra = (dt, t) => { bb.arms[0].sh.rotation.x = -1.0 + Math.sin(t * 3) * 0.3; bb.arms[1].sh.rotation.x = -1.0 + Math.cos(t * 3.3) * 0.3; };
    // Slipanlagen
    const sA = this.P(10, 21), sB = this.P(18, 22);
    this.slip({ id: 'A', x: sA.x - 3, z: sA.z, water: this.P(11, 21), yaw: 0, name: 'Slipanlage Zollkanal' });
    this.slip({ id: 'B', x: sB.x, z: sB.z + 3, water: this.P(18, 21), yaw: Math.PI / 2, name: 'Slipanlage Kranhafen' });
    // Herr Klaasen am Fischmarkt
    const K = this.P(18, 8);
    const fish = fishModel();
    this.klaasen = new NPC(this, { id: 'klaasen', name: 'Herrn Klaasen', model: fish, x: K.x, z: K.z, yaw: -Math.PI / 2, voice: 'low', talk: (gm, n) => gm.talk('klaasen', n) });
    this.klaasen.extra = (dt, t) => { fish.arms[1].sh.rotation.x = -1.1 + Math.sin(t * 0.7) * 0.05; fish.head.rotation.x = 0.2; };
    // Die Kollegin im Amt
    const kp = this.kolleginPos;
    this.colleague = new NPC(this, { id: 'kollegin', name: 'der Kollegin', model: pencilLadyModel(), x: kp.x, z: kp.z, yaw: Math.PI, voice: 'high', talk: (gm, n) => gm.talk('kollegin', n) });
    this.colleague.pos.y = kp.y; this.colleague.viewDist = 60;
    // Alte Dame
    const D = this.P(8, 10);
    const lady = humanoid({ coat: 0x7a6a8a, dress: true, dressColor: 0x8a7a9a, head: 'round', hat: 'felt', hunch: 0.25, scale: 0.94 });
    this.lady = new NPC(this, { id: 'dame', name: 'der alten Dame', model: lady, x: D.x + 2, z: D.z, yaw: -Math.PI / 2, anim: 'map', voice: 'high', talk: (gm, n) => gm.talk('dame_r2', n) });
    this.lady.enabled = () => !g.quests.done('r2_lady');
    this.lady.hidden = g.quests.done('r2_lady');
    this.updaters.push(() => {
      if (!this.lady.follow || g.state !== 'play') return;
      const ps = this.pier.start;
      if (Math.hypot(this.lady.pos.x - ps.x, this.lady.pos.z - ps.z) < 9) g.ladyArrived(this);
    });
  }

  // ---------------- Sammelsachen ----------------
  buildCollectibles() {
    const g = this.game, S = this.save;
    for (const f of R2_FINDS) {
      let x, z, y;
      if (f.interior) { x = AMT_IN.x + f.interior[0]; y = AMT_IN.y + f.interior[1]; z = AMT_IN.z + f.interior[2]; }
      else {
        ({ x, z } = this.P(f.c, f.r));
        if (f.roof) { const h = this.houses.find(h => x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1); y = h ? h.roof : undefined; }
        if (f.amtRoof) { x = this.amt.cx + 12; z = this.amt.cz + 4; y = this.amt.roofY; }
      }
      const it = buildItem(this, { id: f.id, x, z, y, shape: f.shape, label: f.name + ' aufheben', taken: () => !!S.finds[f.id], onTake: gm => gm.takeFind(this, f) });
      this.finds.push({ id: f.id, x, z });
    }
    // Zwölf Bleistifte für die Kollegin
    const pens = [[1, 7], [9, 4], [5, 16], [12, 22], [16, 14], [17, 20], [21, 13], [13, 8], [28, 11], [26, 6], null, null];
    pens.forEach((p, i) => {
      const id = 'pen' + i;
      let x, z, y;
      if (p) { ({ x, z } = this.P(p[0], p[1])); x += 1.5; }
      else if (i === 10) { const a = this.crane; x = a.px + 1.6; z = a.pz - 1.6; y = a.deckY; }
      else { x = AMT_IN.x - 12; z = AMT_IN.z + 14; y = AMT_IN.y; }
      buildItem(this, { id, x, z, y, shape: 'pin', glow: 0xffe070, label: 'Bleistift aufheben', kind: 'pencil',
        taken: () => !!S.pencils[id], hidden: () => !g.quests.active('r2_pencils') && !g.quests.done('r2_pencils'),
        onTake: gm => { S.pencils[id] = true; gm.audio.play('pickup'); const n = Object.keys(S.pencils).length; gm.toast('Ein Bleistift', n < 12 ? `${n} von 12.` : 'Alle zwölf. Zurück zur Kollegin im Seekartenamt.', 4); if (n >= 12) gm.quests.set('r2_pencils', 'back', true); gm.persist(); } });
    });
    // Schlafsand
    const sand = [[0, 3], [9, 9], [3, 4], [10, 20], [13, 23], [19, 17], [25, 15], [29, 22], [12, 1], [20, 2], [27, 12], [15, 10], [6, 23], [22, 24]];
    sand.forEach(([c, r], i) => { const { x, z } = this.P(c, r); buildSand(this, { id: 's' + i, x: x + 2, z: z - 2, amount: 3 }); });
    // Zeitung von morgen am Kiosk (nachts)
    const kp = this.P(9, 23);
    const kiosk = this.boxUV(2.6, 2.8, 2.0, kp.x + 1, LV.H + 1.4, kp.z, new THREE.MeshStandardMaterial({ color: 0x2a4a3a, roughness: 0.6 }));
    const kroof = this.mesh(new THREE.ConeGeometry(2.2, 1.2, 4), this.M2.copper); kroof.position.set(kp.x + 1, LV.H + 3.4, kp.z); kroof.rotation.y = Math.PI / 4;
    this.box(kp.x + 1, kp.z, 1.3, 1.0, LV.H, LV.H + 2.8);
    const night = () => g.hour >= 23.5 || g.hour < 5;
    buildItem(this, { id: 'paper', x: kp.x + 1, z: kp.z + 1.6, y: LV.H + 0.6, shape: 'paper', label: 'Zeitung von morgen nehmen', kind: 'quest',
      taken: () => !!g.save.data.flags.r2Paper, hidden: () => !night() || !g.quests.active('r2_paper'),
      onTake: gm => { gm.save.data.flags.r2Paper = true; gm.audio.play('paper'); gm.toast('Die Zeitung von morgen', 'Das Datum ist unscharf. Das Wetter ist gut lesbar. Bring sie Herrn Klaasen.', 5); gm.quests.set('r2_paper', 'back', true); gm.persist(); } });
    this.interact({ id: 'kiosk', pos: V3(kp.x + 1, LV.H + 1.2, kp.z + 1.4), radius: 2.2, enabled: () => !night() && g.quests.active('r2_paper') && !g.save.data.flags.r2Paper, label: () => 'Kiosk (geschlossen)', action: gm => gm.toast('Geschlossen.', 'Auf dem Schild: „Morgige Ausgabe ab Mitternacht.“ Schlafen kann man im Wärterhäuschen auf der Leuchtturm-Insel.') });
    // Flaschenpost
    R2_BOTTLES.forEach((b, i) => {
      const { x, z } = this.P(b.c, b.r);
      const k = this.city.at(x, z);
      const yFn = () => b.float ? this.city.level(k.q) : this.city.topAt(x, z);
      const it = buildItem(this, { id: b.id, x, z, y: yFn(), shape: 'bottle', glow: 0xa0e0ff, label: 'Flaschenpost öffnen', kind: 'quest',
        taken: () => !!S.bottles[b.id], hidden: () => i > 0 && !S.bottles[R2_BOTTLES[i - 1].id] || (!b.float && this.city.waterAt(x, z) !== null),
        onTake: gm => this.openBottle(i) });
      if (b.float) this.updaters.push(() => { it.y = this.city.level(k.q) - 0.1; });
    });
  }
  openBottle(i) {
    const g = this.game, S = this.save, b = R2_BOTTLES[i];
    S.bottles[b.id] = true;
    g.audio.play('glass');
    if (i === 0) g.quests.start('r2_bottles', true);
    const steps = ['two', 'three'];
    if (i < 2) { g.quests.set('r2_bottles', steps[i], true); g.openPanel(); g.menus.showPaper(`Flaschenpost ${i + 1}`, b.text, 'Tagebuch: Aufgaben'); }
    else { g.quests.finish('r2_bottles', true); g.openPanel(); g.menus.showPaper('Flaschenpost 3', b.text, 'Nachtrand-Spur'); setTimeout(() => g.takeTrace('r2'), 400); }
    g.persist();
  }

  // ---------------- Geheimnisse für spätere Werkzeuge ----------------
  buildSecrets() {
    const s = [
      { id: 'flaschenschiff', ...this.P(13, 14), tool: 'fork', name: 'Ein Flaschenschiff, so groß wie ein Haus', text: 'Hinter dem Glas segelt ein Schiff, das nie ankommt. Das Glas summt leise. Ein bestimmter Ton könnte es zum Klingen bringen.',
        open: g => { g.audio.play('shatter'); g.save.data.sand += 10; g.toast('Das Glas singt und springt.', 'Das Schiff segelt hinaus ins Becken und ist im Regen verschwunden. Wo es lag, glitzert Schlafsand (+10).', 7); } },
      { id: 'speicherboden', ...this.P(0, 9), tool: 'lantern', name: 'Dunkler Speicherboden', text: 'Eine Ladeluke steht offen. Dahinter ist es so dunkel, dass die Dunkelheit fast tropft.' },
      { id: 'kranseil', ...this.P(14, 17), tool: 'thread', name: 'Zwischen den kleinen Kränen', text: 'Zwischen den beiden roten Kränen hing einmal ein Seil. Man könnte sich hinüberziehen, wenn man einen Faden hätte.' },
    ];
    for (const d of s) { const sec = buildSecret(this, d); if (d.id === 'flaschenschiff') sec.openedText = 'Hier lag ein Flaschenschiff. Jetzt ist es unterwegs.'; }
    // Kai-Inselchen im Hafenbecken: Druckstelle am Ostkai, eine Brücke führt hinüber
    const ip = this.P(21.5, 20), H = LV.H;
    const isl = this.mesh(new THREE.BoxGeometry(7, H + 2, 7), this.mats.stone); isl.position.set(ip.x, H / 2 - 1, ip.z);
    this.box(ip.x, ip.z, 3.5, 3.5, -2, H, 0, 'stone');
    const lp = this.mesh(new THREE.CylinderGeometry(0.08, 0.1, 3, 6), this.mats.iron); lp.position.set(ip.x - 2, H + 1.5, ip.z - 2);
    const lb = this.mesh(new THREE.SphereGeometry(0.2, 8, 6), this.mats.glowWarm); lb.position.set(ip.x - 2, H + 3.1, ip.z - 2);
    this.light(V3(ip.x - 2, H + 3, ip.z - 2), 0xffc070, () => 5, 12);
    buildSheet(this, { x: ip.x + 0.5, z: ip.z + 0.5, y: H });
    const kp = this.P(26, 20);
    buildPrintSpot(this, { id: 'kaiinsel', x: kp.x, z: kp.z + 2, y: H, label: 'Kai', yaw: Math.PI / 2,
      hint: 'Mitten im Becken liegt ein Inselchen mit einer Laterne. Eine Brücke ist nicht da, aber man sieht noch, wo sie hingehört.',
      allow: { bridge: { to: [ip.x + 3.3, H, ip.z + 2], width: 2.2 }, lantern: { radius: 8 } } });
  }

  // ---------------- Erinnerungs-Entscheidung und Kernerinnerung ----------------
  buildDecision() {
    const g = this.game, K = this.crane, S = g.save.data;
    this.decision = DECISIONS.r2;
    // Container auf der Kranplattform: „Der Streit mit dem Vater“
    const cx = K.px + 2.6, cz = K.pz - 0.6, cy = K.deckY;
    const box = new THREE.Group(); box.position.set(cx, cy, cz); box.userData.dyn = true; this.add(box);
    const mat = new THREE.MeshStandardMaterial({ color: 0x6a3a2a, roughness: 0.75, metalness: 0.3, transparent: true, opacity: 1 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 2.0), mat); body.position.y = 0.55; body.castShadow = true; box.add(body);
    const glowM = new THREE.MeshStandardMaterial({ color: 0x201008, emissive: 0xffb070, emissiveIntensity: 0, transparent: true, opacity: 0.9 });
    const inside = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.9), glowM); inside.position.set(-0.66, 0.55, 0); inside.rotation.y = -Math.PI / 2; box.add(inside);
    const label = this.sprite(V3(cx, cy + 1.6, cz), 0.6, 0xffc080, 0.4);
    this.decisionBox = { box, mat, glowM, label };
    // Radiererin erscheint nach der Vermessung vom Kran
    const girl = girlModel();
    this.eraserGirl = new NPC(this, { id: 'radiererin', name: 'der Radiererin', model: girl, x: K.px - 1.8, z: K.pz - 1.4, yaw: Math.PI / 2, voice: 'high', radius: 3.0, talk: (gm, n) => gm.talk('radiererin', n) });
    this.eraserGirl.pos.y = K.deckY;
    this.eraserGirl.extra = (dt, t) => { girl.eraser.rotation.z = 1.2 + Math.sin(t * 1.3) * 0.15; };
    this.updaters.push((dt, t) => {
      const st = S.decisions.r2;
      this.eraserGirl.hidden = !this.save.surveyed.kran || !!st && g.quests.reached('r2_main', 'home');
      if (st === 'release') { mat.opacity = Math.max(0, mat.opacity - dt * 0.4); box.visible = mat.opacity > 0.01; label.visible = false; }
      else if (st === 'keep') { glowM.emissiveIntensity = 1.8 + Math.sin(t * 2) * 0.2; label.material.opacity = 0; }
      else label.material.opacity = this.save.surveyed.kran ? 0.4 + 0.3 * Math.sin(t * 2) : 0;
    });
    this.interact({ id: 'decision_box', pos: V3(cx, cy + 0.9, cz), radius: 2.4, enabled: () => S.decisions.r2 === 'keep' && !S.letters.r2l2, label: () => 'In den Container sehen', action: gm => gm.takeLetter('r2l2') });
    // Graue Mauer im Speicherviertel (verschwindet beim Loslassen) – dahinter ein Hinterhof
    const yard = { x0: R2.city.x0 + 6 * 8, x1: R2.city.x0 + 8 * 8, z0: R2.city.z0 + 20 * 8, z1: R2.city.z0 + 23 * 8 };
    const grey = this.M2.eraser.clone();
    const walls = [];
    const wall = (x, z, w, d) => { const m = this.mesh(new THREE.BoxGeometry(w, 4.5, d), grey); m.position.set(x, LV.H + 2.25, z); const c = this.box(x, z, w / 2, d / 2, LV.H, LV.H + 4.5, 0, 'stone'); walls.push({ m, c }); };
    wall((yard.x0 + yard.x1) / 2, yard.z1 - 0.3, yard.x1 - yard.x0, 0.6);
    wall(yard.x0 + 0.3, (yard.z0 + yard.z1) / 2, 0.6, yard.z1 - yard.z0);
    wall((yard.x0 + yard.x1) / 2, yard.z0 + 0.3, yard.x1 - yard.x0, 0.6);
    wall(yard.x1 - 0.3, (yard.z0 + yard.z1) / 2 - 4, 0.6, yard.z1 - yard.z0 - 8);
    // Schraffur als Zeichen „radierbar“
    const hatch = this.sprite(V3((yard.x0 + yard.x1) / 2, LV.H + 5.4, yard.z1 + 0.2), 1.0, 0xc8c8c8, 0.5);
    this.updaters.push((dt) => {
      const open = S.decisions.r2 === 'release';
      for (const w of walls) { if (open) { w.m.material.opacity = Math.max(0, w.m.material.opacity - dt * 0.35); w.m.visible = w.m.material.opacity > 0.01; w.c.y1 = -999; } }
      hatch.visible = !open;
    });
    const yc = { x: (yard.x0 + yard.x1) / 2, z: (yard.z0 + yard.z1) / 2 };
    buildItem(this, { id: 'r2l2_yard', x: yc.x, z: yc.z, y: LV.H, shape: 'letter', label: 'Brief aufheben', kind: 'letter',
      taken: () => !!S.letters.r2l2, hidden: () => S.decisions.r2 !== 'release', onTake: gm => gm.takeLetter('r2l2') });
    buildSand(this, { id: 'yard', x: yc.x + 2, z: yc.z + 3, amount: 12 });
    // Kernerinnerung „Unter dem Kran“: zwei Gestalten unter einem Schirm im eigenen Regen
    const mx = K.px, mz = K.pz + 12, my = LV.H;
    const scene = new THREE.Group(); scene.position.set(mx, my, mz); scene.userData.dyn = true; this.add(scene);
    const sailor = humanoid({ coat: 0x1a2a4a, legs: 0x1a2030, skin: 0xd8b898, hat: null, hair: 0x2a1a10 });
    sailor.root.position.set(-0.35, 0, 0); sailor.root.rotation.y = 0.5; scene.add(sailor.root); sailor.arms[1].sh.rotation.x = -2.6; sailor.arms[1].sh.rotation.z = 0.2;
    const woman = humanoid({ coat: 0x8a5a4a, dress: true, dressColor: 0x6a4a5a, skin: 0xe0c0a0, hair: 0x5a3a20 });
    woman.root.position.set(0.35, 0, 0.1); woman.root.rotation.y = -0.9; scene.add(woman.root);
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 8), this.mats.paper); roll.rotation.z = 1.2; roll.position.set(0.1, -0.5, 0.1); woman.arms[0].sh.add(roll);
    const umb = new THREE.Group(); umb.position.set(-0.1, 2.15, 0.05); scene.add(umb);
    const can = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.35, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0x141418, roughness: 0.5, side: THREE.DoubleSide })); umb.add(can);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.0, 5), this.mats.iron); shaft.position.y = -0.45; umb.add(shaft);
    // warmes Leuchten, Sepia
    const sep = new THREE.MeshStandardMaterial({ color: 0xc8a070, emissive: 0x806040, emissiveIntensity: 0.5, roughness: 0.8 });
    scene.traverse(o => { if (o.isMesh && o.material !== can.material) o.material = sep; });
    const halo = this.sprite(V3(mx, my + 1.2, mz), 4.5, 0xffd0a0, 0.25);
    this.light(V3(mx, my + 3.0, mz), 0xffc890, () => scene.visible ? 5 : 0, 9);
    // eigener Regenvorhang
    const dropsG = new THREE.BufferGeometry(), dp = [];
    for (let i = 0; i < 260; i++) { const a = Math.random() * 6.28, r = 1.2 + Math.random() * 1.8, y = Math.random() * 5; dp.push(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a) * r, y - 0.35, Math.sin(a) * r); }
    dropsG.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
    const drops = new THREE.LineSegments(dropsG, new THREE.LineBasicMaterial({ color: 0xc8d4e8, transparent: true, opacity: 0.35 })); scene.add(drops);
    this.updaters.push((dt, t) => {
      const show = (g.quests.reached('r2_main', 'memory') || g.quests.done('r2_main')) && !S.memories.r2;
      scene.visible = show; halo.visible = show;
      if (!show) return;
      drops.position.y = -((t * 4) % 1) * 0.6; umb.rotation.z = Math.sin(t * 0.8) * 0.04;
    });
    this.interact({ id: 'memory_r2', pos: V3(mx, my + 1.2, mz), radius: 3.0, enabled: () => scene.visible, label: () => 'Unter den Schirm treten',
      action: gm => { gm.takeMemory('r2'); gm.takeShard('r2'); } });
  }

  // ---------------- Karte: Stadtgrundriss ----------------
  mapOverlay(ctx, toC, scale) {
    const C = this.city, S = 8;
    for (const k of C.cells) {
      if (k.t === '.') continue;
      const [x, y] = toC(C.x0 + k.c * S, C.z0 + k.r * S), w = S * scale;
      ctx.fillStyle = k.t === 'W' || k.t === 'A' || k.t === 'Z' || k.t === 'X' ? 'rgba(70,45,35,0.85)' : k.watery && k.t !== 'L' ? 'rgba(40,40,60,0.55)' : k.t === 'L' ? 'rgba(150,140,120,0.55)' : 'rgba(190,175,150,0.55)';
      ctx.fillRect(x, y, w + 0.5, w + 0.5);
    }
  }

  onSurveyed(id) {
    const g = this.game;
    if (id === 'amt' && g.quests.reached('r2_main', 'desk') && !g.quests.reached('r2_main', 'crane')) g.quests.set('r2_main', 'crane', true);
    if (id === 'kran' && g.quests.at('r2_main', 'crane')) { g.quests.set('r2_main', 'decision', true); g.toast('Jemand sitzt auf dem Container.', 'Ein Mädchen in einem gelben Regenmantel.', 6); }
  }
  onEnter() {
    const g = this.game;
    this.live = true;      // ab jetzt Kollision direkt ändern (Kranarm)
    g.audio.setTheme('r2');
    if (g.hour > 6.5 && g.hour < 18.8) { g.hour = 19.3; g.atmos.envHour = -99; }   // blaue Stunde
  }
}
