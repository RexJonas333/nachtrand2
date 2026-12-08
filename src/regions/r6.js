// Region 6 – Die Sturmnacht. Eine Hallig mit Warft und Henriks kleinem Turm, eine Sandbank mit Wrack, dazwischen die Brandung.
// Traumregel: Die Wellen sind fest, solange es blitzt. Die Blitze kommen im Rhythmus (zweimal einfach, einmal doppelt),
// Wetterleuchten kündigt jeden an. Zwischen den Blitzen fließt das Meer. Henriks Laterne zeigt im Dunkeln Tintenschrift und Wege aus Licht.
// Hauptweg: Laterne im Wrack, über die Glaswellen zur Hallig, fünf Wörter der letzten Funknachricht, im Funkraum erkennt der Fährmann
// sich im Spiegel als Henrik (Wendung 2), Entscheidung „Die Sturmnacht“, Kernerinnerung „Mach das Licht an“. Danach Stille und Morgengrauen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Region, V3 } from './region.js';
import { R6 } from './layouts.js';
import { buildPier, buildBeacon, buildSurvey, buildLadder, buildItem, buildSand, buildSecret } from './kit.js';
import { NPC, humanoid, girlModel } from '../actors/npc.js';
import { R6_FINDS, DECISIONS } from '../data/texts.js';
import { skyUniforms } from '../world/sky.js';
import { oceanUniforms } from '../world/ocean.js';
import { inkWritingMaterial, lightPathMaterial } from '../world/lantern.js';
import { rng, clamp, damp, lerp } from '../core/math.js';

const TAU = Math.PI * 2;
// Blitz-Rhythmus: [Wetterleuchten, fest, dunkel, doppelt]
export const CYCLES = [[1.5, 4.2, 3.0, false], [1.5, 4.2, 3.0, false], [1.5, 6.0, 3.0, true]];
const CYCLE_T = CYCLES.reduce((a, c) => a + c[0] + c[1] + c[2], 0);
export const WORDS = ['Mach', 'das', 'Licht', 'an,', 'ich finde heim.'];
const C3 = (r, g, b) => [r, g, b];
const STORM = { zen: C3(0.38, 0.5, 0.95), hor: C3(0.34, 0.46, 0.82), sun: C3(1, 1, 1), sunI: 1, hemiI: 0.7, fog: C3(0.035, 0.05, 0.09), fogK: 0.82, fogD: 1.9, cloud: 1.0, exposure: -0.95 };
const DAWN = { zen: C3(1.0, 0.95, 1.05), hor: C3(1.2, 0.98, 0.92), sun: C3(1.05, 0.95, 0.9), sunI: 1, hemiI: 1.1, fog: C3(0.78, 0.66, 0.68), fogK: 0.35, fogD: 0.75, cloud: 0.35, exposure: 0.05 };
const KEYS_C = ['zen', 'hor', 'sun', 'fog'], KEYS_N = ['sunI', 'hemiI', 'fogK', 'fogD', 'cloud', 'exposure'];

let M6 = null;

export class Sturmnacht extends Region {
  constructor(game) {
    super(game, R6);
    this.music = 'r6';
    this.dark = true;
    this.alwaysStars = true;
    this.hourBefore = game.hour;
    this.storm = { t: 0, solid: false, solidK: 0, flash: 0, glow: 0, phase: 'dark', cycle: -1, flashDir: V3(0.5, 0.7, 0.3).normalize(), calmK: 0, seaT: 0, thunderAt: 0, lastFlashStart: -1 };
    this.mod = { zen: [1, 1, 1], hor: [1, 1, 1], sun: [1, 1, 1], fog: [0, 0, 0], sunI: 1, hemiI: 1, fogK: 0, fogD: 1, cloud: 1, exposure: 0, flash: 0, glow: 0, flashDir: this.storm.flashDir };
    this.glassU = { uSolid: { value: 0 }, uFlash: { value: 0 }, uSeaT: { value: 0 } };
    this.glassCols = [];
    this.lightPaths = [];
    this.decision = DECISIONS.r6;
    this.live = false;          // erst nach onEnter: der Probelauf in mergeStatic soll nichts auslösen
  }
  get windMul() { return this.save.calm ? 0.35 : 2.3; }
  windAim() { return this.save.calm ? { x: 0.5, y: 0.2 } : { x: 0.85, y: -0.5 }; }

  mats6() {
    if (M6) return M6;
    const M = (color, rough = 0.85, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
    const stripes = document.createElement('canvas'); stripes.width = 16; stripes.height = 128;
    { const c = stripes.getContext('2d'); for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? '#e8e4da' : '#a8322a'; c.fillRect(0, k * 16, 16, 16); } }
    const st = new THREE.CanvasTexture(stripes); st.colorSpace = THREE.SRGBColorSpace;
    M6 = {
      plank: M(0x3a2c22, 0.95), plankLight: M(0x5a4430, 0.9), towerT: new THREE.MeshStandardMaterial({ map: st, roughness: 0.7 }),
      glassRoom: new THREE.MeshStandardMaterial({ color: 0xc8d8e8, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.35 }),
      lens: new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffe0a0, emissiveIntensity: 0, roughness: 0.1 }),
      buoy: M(0xc8402e, 0.5), cork: M(0xb08a5a, 1), orange: M(0xe0702a, 0.6), boat: M(0x6a5a4a, 0.85), gullW: M(0xf4f4f0, 0.7), gullG: M(0x8a9098, 0.7), beak: M(0xe0b030, 0.5),
      radio: M(0x2a2e2a, 0.5, { metalness: 0.4 }), dial: M(0x302010, 0.4, { emissive: 0xffb050, emissiveIntensity: 1.2 }),
      mirror: new THREE.MeshStandardMaterial({ color: 0xb8c0c8, roughness: 0.02, metalness: 0.95, transparent: true, opacity: 0.45 }),
      pool: new THREE.MeshStandardMaterial({ color: 0x05070c, roughness: 0.02, metalness: 0.6 }),
      anchor: M(0x3a3430, 0.6, { metalness: 0.6 }), grey: M(0x8a8a8e, 1), seaweed: M(0x2a3a22, 0.9),
      bolt: new THREE.MeshBasicMaterial({ color: 0xdce6ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }),
      beam: new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    };
    return M6;
  }
  // Glaswellen: fester Zustand ist die Form, flüssig schmilzt sie in die bewegte See
  glassMaterial(permanent = false) {
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.08, metalness: 0.55, transparent: true, opacity: 0.8, vertexColors: true, emissive: 0x03080f, depthWrite: true });
    const U = permanent ? { uSolid: { value: 1 }, uFlash: this.glassU.uFlash, uSeaT: this.glassU.uSeaT } : this.glassU;
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = 'uniform float uSolid, uSeaT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float liq = 0.05 + 0.45 * sin(uSeaT * 1.6 + position.x * 0.35 + position.z * 0.22) + 0.25 * sin(uSeaT * 2.3 - position.z * 0.5);
        transformed.y = mix(liq, transformed.y, uSolid);`);
      sh.fragmentShader = 'uniform float uFlash, uSolid;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float fres = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.0);
        totalEmissiveRadiance += vec3(0.45, 0.62, 1.0) * fres * (uFlash * 1.1 + uSolid * 0.3) + vec3(0.015, 0.04, 0.07) * uSolid;
        diffuseColor.a *= smoothstep(0.02, 0.7, uSolid);`);
    };
    mat.customProgramCacheKey = () => 'glasswave1';
    return mat;
  }

  // ================================================================ Aufbau
  populate() {
    this.M = this.mats6();
    this.glassMat = this.glassMaterial(false);
    this.glassPerm = this.glassMaterial(true);
    const S = this.save;
    buildPier(this, R6.pier);
    this.buildWreck();
    this.buildSurf();
    this.buildHallig();
    this.buildTower();
    this.buildHut();
    this.buildGrund();
    this.buildSpray();
    this.buildBolt();
    this.buildResidents();
    this.buildFragments();
    this.buildCollectibles();
    this.buildSecrets();
    for (const b of [{ id: 'wrack', name: 'Wrackfeuer', x: 14, z: 132 }, { id: 'ufer', name: 'Uferfeuer', x: -14, z: 0 }, { id: 'warft', name: 'Warftfeuer', x: 0, z: -57 }, { id: 'grund', name: 'Grundfeuer', x: -90, z: -58 }]) buildBeacon(this, b);
    this.buildSurveys();
    this.updaters.push((dt, t, cam, pl) => this.tickStorm(dt, t, cam, pl));
    if (S.calm) this.storm.calmK = 1;
  }
  bx(x, z, w, d, y0, y1, mat, { yaw = 0, coll = 'wood', solid = true, shadow = true } = {}) {
    const m = this.mesh(new THREE.BoxGeometry(w, y1 - y0, d), mat, { shadow });
    m.position.set(x, (y0 + y1) / 2, z); m.rotation.y = yaw;
    if (solid) this.box(x, z, w / 2, d / 2, y0, y1, yaw, coll);
    return m;
  }

  // ================================================================ Das Wrack auf der Sandbank
  buildWreck() {
    const W = R6.wreck, gy = this.ground(W.x, W.z), M = this.M, c = Math.cos(W.yaw), s = Math.sin(W.yaw);
    const toW = (lx, lz) => [W.x + lx * c + lz * s, W.z - lx * s + lz * c];
    this.wreckToW = toW; this.wreckY = gy;
    const H = 4.2, out = [[-12, -3.6], [7, -3.6], [12.5, 0], [7, 3.6], [-12, 3.6]];
    const wall = (p, q, lo = 0, hi = H) => {
      const [px, pz] = toW(...p), [qx, qz] = toW(...q), L = Math.hypot(qx - px, qz - pz);
      this.bx((px + qx) / 2, (pz + qz) / 2, L + 0.3, 0.4, gy - 0.6 + lo, gy + hi, this.mats.woodDark, { yaw: Math.atan2(-(qz - pz), qx - px) });
    };
    // Bordwände, an der Südseite ein Leck zum Hineinkriechen
    wall(out[0], out[1]); wall(out[1], out[2]); wall(out[2], out[3]);
    wall(out[3], [0.4, 3.6]); wall([-2.6, 3.6], out[4]); wall([0.4, 3.6], [-2.6, 3.6], 2.9, H);
    wall(out[4], out[0]);
    // Deck über dem Heck (begehbar), vorne gebrochen: nur Spanten
    const [dx, dz] = toW(-6, 0);
    this.bx(dx, dz, 12.4, 7.6, gy + H - 0.3, gy + H, this.mats.wood, { yaw: W.yaw });
    this.deckY = gy + H;
    const ribs = [];
    for (let lx = 1; lx < 11; lx += 1.6) { const g = new THREE.TorusGeometry(3.4 - Math.max(0, lx - 7) * 0.5, 0.12, 5, 12, Math.PI); g.rotateY(Math.PI / 2); g.translate(lx, -0.2, 0); ribs.push(g); }
    const rm = this.mesh(mergeGeometries(ribs), M.plank); rm.position.set(W.x, gy, W.z); rm.rotation.y = W.yaw;
    // Planke vom Sand aufs Deck (Steuerbord, zur Sandbank hin)
    const [ax, az] = toW(-8, 12.6), [bx2, bz2] = toW(-8, 3.7);
    this.colliders.push({ type: 'ramp', x: (ax + bx2) / 2, z: (az + bz2) / 2, hx: 0.6, hz: Math.hypot(bx2 - ax, bz2 - az) / 2, yA: this.ground(ax, az) + 0.05, yB: gy + H, yaw: Math.atan2(bx2 - ax, bz2 - az), mat: 'wood' });
    const pl = this.mesh(new THREE.BoxGeometry(1.2, 0.12, Math.hypot(bx2 - ax, bz2 - az, H) + 0.3), M.plankLight); pl.position.set((ax + bx2) / 2, gy + H / 2, (az + bz2) / 2); pl.rotation.order = 'YXZ'; pl.rotation.y = Math.atan2(bx2 - ax, bz2 - az); pl.rotation.x = -Math.atan2(H, Math.hypot(bx2 - ax, bz2 - az));
    // Mast mit Krähennest
    const [mx, mz] = toW(-8, 0), mastTop = gy + H + 9;
    const mast = this.mesh(new THREE.CylinderGeometry(0.16, 0.22, 10, 8), M.plank); mast.position.set(mx, gy + H + 5, mz); mast.rotation.z = 0.05;
    this.cyl(mx, mz, 0.25, gy + H, mastTop - 0.1, 'wood');
    const nest = this.mesh(new THREE.CylinderGeometry(1.1, 0.9, 0.8, 10, 1, true), M.plank); nest.position.set(mx, mastTop + 0.3, mz);
    this.cyl(mx, mz, 1.05, mastTop - 0.15, mastTop, 'wood', true);
    this.nest = { x: mx, z: mz, y: mastTop };
    const [lx2, lz2] = toW(-8, 0.35);
    buildLadder(this, { x: lx2, z: lz2, y0: gy + H, y1: mastTop, yaw: W.yaw, name: 'Wanten' });
    // Laterne am Haken unter Deck, schwach glimmend
    const [hx, hz] = toW(-9, -2.6), hy = gy + 2.3;
    const hang = this.dyn(new THREE.Group()); hang.position.set(hx, hy, hz); this.add(hang);
    const lf = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.34, 6, 1, true), new THREE.MeshStandardMaterial({ color: 0x2a2a26, metalness: 0.7, roughness: 0.4, side: THREE.DoubleSide })); hang.add(lf);
    const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.28, 8), new THREE.MeshStandardMaterial({ color: 0xffd890, emissive: 0xffb050, emissiveIntensity: 1.5 })); hang.add(lg);
    const glow = this.glow(V3(hx, hy, hz), 1.2, 0xffc070, 0.7);
    this.light(V3(hx, hy, hz), 0xffb060, () => (this.game.save.data.tools.lantern ? 0 : 1.6), 8);
    this.updaters.push((dt, t) => { const has = !!this.game.save.data.tools.lantern; hang.visible = !has; if (glow) glow.visible = !has; hang.rotation.z = Math.sin(t * 1.3) * 0.12; });
    this.interact({ id: 'lantern_hook', pos: V3(hx, gy + 1, hz), radius: 2.4, enabled: () => !this.game.save.data.tools.lantern, label: () => 'Die Laterne vom Haken nehmen', action: g => this.takeLantern() });
    this.lanternHook = { x: hx, z: hz };
    this.marker({ id: 'wreck', x: W.x, z: W.z, color: '#c8a070', name: 'Wrack' });
  }
  takeLantern() {
    const g = this.game;
    g.giveTool('lantern');
    if (g.quests.at('r6_main', 'arrive')) g.quests.set('r6_main', 'waves', true);
    g.hud.subtitle('', '(Auf dem Messing steht eingeritzt: H. H. Das Glas ist warm, als hätte sie gerade jemand losgelassen.)', 5, true);
  }

  // ================================================================ Erstarrte Brandung
  // Eine Welle von A nach B: begehbarer Kamm (Rampen wie eine Treppe ohne Stufen), Ränder fallen zur See ab
  waveSegment(A, B, { apex = 3.2, hw = 4.5, W = 24, walk = true, mat }) {
    const ya = walk ? this.ground(A[0], A[1]) + 0.05 : 0.3, yb = walk ? this.ground(B[0], B[1]) + 0.05 : 0.3;
    const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, yaw = Math.atan2(ux, uz);
    const top = Math.max(ya, yb) + apex, land = Math.min(1.6, L * 0.08), mid = L / 2;
    const P = s => s < mid - land ? lerp(ya, top, s / (mid - land)) : s <= mid + land ? top : lerp(top, yb, (s - mid - land) / (L - mid - land));
    const nS = Math.ceil(L * 1.5), nV = 24;
    const pos = [], col = [], idx = [];
    const deep = new THREE.Color(0.02, 0.06, 0.11), midC = new THREE.Color(0.06, 0.18, 0.27), foam = new THREE.Color(0.7, 0.82, 0.92), cc = new THREE.Color();
    for (let j = 0; j <= nS; j++) for (let i = 0; i <= nV; i++) {
      const s = j / nS * L, v = (i / nV - 0.5) * W;
      let y = P(s);
      const av = Math.abs(v);
      if (av > hw) y -= Math.pow(av - hw, 1.35) * (walk ? 0.32 : 0.5);
      const rip = Math.sin(s * 1.7 + v * 0.6) * 0.05 + Math.sin(s * 0.6 - v * 1.3) * 0.04;
      if (av > hw - 0.3 || !walk) y += rip;
      y = Math.max(y, -1.2);
      // Kamm leicht gebogen: die Mitte steht etwas vor
      const bend = Math.sin(s / L * Math.PI) * 0.8;
      pos.push(A[0] + ux * s + uz * (v + bend), y, A[1] + uz * s - ux * (v + bend));
      const crest = clamp((y - Math.min(ya, yb)) / Math.max(0.5, top - Math.min(ya, yb)), 0, 1) * (av < hw ? 1 : 0.6);
      const streak = Math.pow(Math.max(0, Math.sin(v * 2.3 + s * 0.4) * Math.sin(v * 0.9 - s * 0.7)), 3);
      cc.copy(deep).lerp(midC, crest * 0.8).lerp(foam, clamp(Math.pow(crest, 9) * 0.85 + streak * Math.pow(crest, 3) * 0.35, 0, 1)); col.push(cc.r, cc.g, cc.b);
    }
    for (let j = 0; j < nS; j++) for (let i = 0; i < nV; i++) { const a = j * (nV + 1) + i, b = a + nV + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = this.dyn(this.mesh(g, mat || this.glassMat, { shadow: false })); m.renderOrder = 2; m.receiveShadow = true;
    const cols = [];
    if (walk) {
      const at = s => [A[0] + ux * s, A[1] + uz * s];
      const r1 = [at(0), at(mid - land)], r2 = [at(mid + land), at(L)], c = at(mid);
      cols.push({ type: 'ramp', x: (r1[0][0] + r1[1][0]) / 2, z: (r1[0][1] + r1[1][1]) / 2, hx: hw, hz: (mid - land) / 2, yA: ya, yB: top, yaw, mat: 'stone' });
      cols.push({ type: 'box', x: c[0], z: c[1], hx: hw, hz: land, y0: top - 0.6, y1: top, yaw, mat: 'stone' });
      cols.push({ type: 'ramp', x: (r2[0][0] + r2[1][0]) / 2, z: (r2[0][1] + r2[1][1]) / 2, hx: hw, hz: (L - mid - land) / 2, yA: top, yB: yb, yaw, mat: 'stone' });
      for (const cl of cols) { this.colliders.push(cl); this.glassCols.push(cl); }
    }
    return { mesh: m, cols, top, L };
  }
  buildSurf() {
    const route = R6.route, M = this.M;
    this.segments = [];
    for (let k = 0; k < route.length - 1; k++) this.segments.push(this.waveSegment(route[k], route[k + 1], { apex: 3.0 + (k % 2) * 0.6 }));
    // Brecher links und rechts: nur zum Ansehen (tragen nicht)
    const r = rng(661);
    for (let k = 0; k < 26; k++) {
      const side = k % 2 ? 1 : -1, z = 86 - (k / 26) * 62 + r.range(-3, 3), x = side * r.range(13, 46) + r.range(-3, 3), len = r.range(10, 22), ang = r.range(-0.35, 0.35) + Math.PI / 2;
      if (Math.abs(x) < 11) continue;
      const A = [x - Math.sin(ang) * len / 2, z - Math.cos(ang) * len / 2], B = [x + Math.sin(ang) * len / 2, z + Math.cos(ang) * len / 2];
      this.waveSegment(A, B, { apex: r.range(1.6, 3.2), walk: false, hw: 2.5, W: 10 });
    }
    // Pricken (Birkenstangen) markieren die tragende Brandung
    const pr = [];
    for (let k = 0; k < route.length - 1; k++) {
      const [ax, az] = route[k], [bx, bz] = route[k + 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
      for (const t of [0.3, 0.7]) for (const sd of [-1, 1]) { const g = new THREE.CylinderGeometry(0.05, 0.07, 4.5, 5); g.rotateZ(sd * 0.08); g.translate(ax + ux * L * t + uz * sd * 5.4, 1.2, az + uz * L * t - ux * sd * 5.4); pr.push(g); }
    }
    this.mesh(mergeGeometries(pr), M.plank);
    // Boje auf der dritten Klippe (Wort 2)
    const [kx, kz] = route[3], ky = this.ground(kx, kz);
    const buoy = this.mesh(new THREE.SphereGeometry(0.9, 14, 10), M.buoy); buoy.position.set(kx + 2.4, ky + 0.4, kz + 0.6); buoy.scale.set(1, 0.8, 1.3); buoy.rotation.z = 0.8;
    this.box(kx + 2.4, kz + 0.6, 0.8, 1.0, ky - 0.5, ky + 1.0, 0, 'stone');
    this.buoyPos = { x: kx + 2.4, z: kz + 0.6, y: ky + 0.4 };
  }

  // ================================================================ Hallig, Turm, Funkraum
  buildHallig() {
    const M = this.M;
    // Umgedrehtes Boot (Wort 5)
    const B = R6.boatF, by = this.ground(B.x, B.z);
    const hull = new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, Math.PI / 2); hull.scale(1.3, 0.9, 3.4);
    const hm = this.mesh(hull, M.boat); hm.position.set(B.x, by - 0.05, B.z); hm.rotation.y = 0.6;
    this.box(B.x, B.z, 1.2, 3.0, by - 0.5, by + 0.8, 0.6, 'wood');
    this.boatPos = { x: B.x, z: B.z, y: by };
    // Warftstein (Wort 4)
    const Wst = R6.warftStone, wy = this.ground(Wst.x, Wst.z);
    this.bx(Wst.x, Wst.z, 1.2, 0.45, wy - 0.3, wy + 1.7, this.mats.stone, { yaw: 0.3, coll: 'stone' });
    this.stonePos = { x: Wst.x, z: Wst.z, y: wy };
    // Bank der alten Dame, Rettungsboot des Korkmanns
    const Ld = R6.lady, ly = this.ground(Ld.x, Ld.z);
    this.bx(Ld.x, Ld.z - 0.4, 2.2, 0.5, ly, ly + 0.45, this.mats.wood, { coll: 'wood' });
    const Co = R6.cork, cy = this.ground(Co.x, Co.z);
    const rb = new THREE.SphereGeometry(1, 14, 8, 0, TAU, Math.PI / 2, Math.PI / 2); rb.scale(0.9, 0.55, 2.2);
    const rbm = this.mesh(rb, M.orange); rbm.position.set(Co.x, cy + 0.5, Co.z); rbm.rotation.y = 1.2;
    this.box(Co.x, Co.z, 0.9, 2.1, cy - 0.3, cy + 0.5, 1.2, 'wood');
    // Möwenpfähle
    for (const [x, z] of R6.gullPosts) { const py = this.ground(x, z); const p = this.mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.6, 7), M.plank); p.position.set(x, py + 0.8, z); this.cyl(x, z, 0.2, py, py + 1.6, 'wood'); }
    this.marker({ id: 'hallig', x: R6.hallig.x, z: R6.hallig.z, color: '#a8c0d8', name: 'Hallig' });
  }
  buildTower() {
    const T = R6.tower, gy = this.ground(T.x, T.z), M = this.M, H = 15;
    this.towerY = gy; this.galleryY = gy + H;
    const body = this.mesh(new THREE.CylinderGeometry(2.2, 2.8, H, 20), M.towerT); body.position.set(T.x, gy + H / 2, T.z);
    this.cyl(T.x, T.z, 2.8, gy - 1, gy + H - 0.05, 'stone');
    const gal = this.mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.3, 24), this.mats.iron); gal.position.set(T.x, gy + H - 0.15, T.z);
    this.cyl(T.x, T.z, 3.6, gy + H - 0.4, gy + H, 'stone', true);
    const rail = this.mesh(new THREE.TorusGeometry(3.5, 0.05, 4, 32), this.mats.iron); rail.rotation.x = Math.PI / 2; rail.position.set(T.x, gy + H + 1.0, T.z);
    const room = this.mesh(new THREE.CylinderGeometry(1.8, 1.8, 2.5, 16, 1, true), M.glassRoom, { shadow: false }); room.position.set(T.x, gy + H + 1.25, T.z);
    this.cyl(T.x, T.z, 1.9, gy + H, gy + H + 2.5, 'stone');
    const roof = this.mesh(new THREE.ConeGeometry(2.2, 1.6, 16), M.buoy); roof.position.set(T.x, gy + H + 3.3, T.z);
    const lens = this.mesh(new THREE.SphereGeometry(0.55, 14, 10), M.lens, { shadow: false }); lens.position.set(T.x, gy + H + 1.2, T.z); lens.scale.set(1, 1.3, 1);
    this.lensPos = V3(T.x, gy + H + 1.2, T.z);
    // Lichtkegel nach dem Einschalten
    const beam = this.dyn(new THREE.Group()); beam.position.copy(this.lensPos); this.add(beam);
    for (const sd of [1, -1]) { const g = new THREE.ConeGeometry(6, 70, 16, 1, true); g.translate(0, -35, 0); g.rotateZ(sd * Math.PI / 2); const m = new THREE.Mesh(g, M.beam); m.renderOrder = 7; beam.add(m); }
    this.beam = beam;
    this.light(this.lensPos.clone(), 0xfff0c0, () => (this.lit ? 5 : 0), 40);
    this.updaters.push((dt, t) => { const on = this.lit ? 1 : 0; M.lens.emissiveIntensity = damp(M.lens.emissiveIntensity, on * 1.8, 2, dt); M.beam.opacity = damp(M.beam.opacity, on * 0.1, 1.5, dt); beam.visible = M.beam.opacity > 0.005; beam.rotation.y = t * 0.6; });
    // Leiter auf der Südseite zur Galerie
    buildLadder(this, { x: T.x, z: T.z + 2.95, y0: gy, y1: gy + H, yaw: 0, name: 'Turmleiter', top: V3(T.x, gy + H, T.z + 2.75) });
    this.interact({ id: 'lamp', pos: V3(T.x, gy + H + 1, T.z), radius: 3.4, enabled: () => this.game.quests.at('r6_main', 'light'), label: () => 'Das Licht anmachen', action: () => this.lightCine() });
    // Graue Tür am Turmfuß (nach dem Loslassen offen)
    const gd = this.dyn(this.mesh(new THREE.BoxGeometry(1.3, 2.1, 0.2), M.grey)); gd.position.set(T.x - 2.75, gy + 1.05, T.z); gd.rotation.y = Math.PI / 2;
    this.updaters.push(() => { gd.visible = this.game.save.data.decisions.r6 !== 'release'; });
    this.greyDoor = { x: T.x - 3.6, z: T.z, y: gy };
    this.marker({ id: 'tower', x: T.x, z: T.z, color: '#ffe0a0', name: 'Henriks Turm' });
  }
  buildHut() {
    const Hh = R6.hut, gy = this.ground(Hh.x, Hh.z), M = this.M, w = 5, d = 4, h = 2.6, t = 0.3;
    this.hutY = gy;
    const x0 = Hh.x - w / 2, x1 = Hh.x + w / 2, z0 = Hh.z - d / 2, z1 = Hh.z + d / 2;
    this.hutBox = { x0, x1, z0, z1 };
    this.bx(Hh.x, z0, w, t, gy - 0.3, gy + h, this.mats.woodDark, { coll: 'wood' });
    this.bx(Hh.x, z1, w, t, gy - 0.3, gy + h, this.mats.woodDark, { coll: 'wood' });
    this.bx(x1, Hh.z, t, d, gy - 0.3, gy + h, this.mats.woodDark, { coll: 'wood' });
    this.bx(x0, z0 + 0.8, t, 1.6, gy - 0.3, gy + h, this.mats.woodDark, { coll: 'wood' });     // Westwand mit Tür
    this.bx(x0, z1 - 0.6, t, 1.2, gy - 0.3, gy + h, this.mats.woodDark, { coll: 'wood' });
    this.bx(x0, Hh.z + 0.2, t, 1.2, gy + 2.0, gy + h, this.mats.woodDark, { coll: 'wood', solid: false });
    const roof = this.mesh(new THREE.BoxGeometry(w + 0.6, 0.2, d + 0.6), this.mats.roof); roof.position.set(Hh.x, gy + h + 0.1, Hh.z);
    this.box(Hh.x, Hh.z, w / 2 + 0.3, d / 2 + 0.3, gy + h, gy + h + 0.2, 0, 'wood');
    const fl = this.mesh(new THREE.PlaneGeometry(w - 0.2, d - 0.2), M.plankLight, { shadow: false }); fl.rotation.x = -Math.PI / 2; fl.position.set(Hh.x, gy + 0.04, Hh.z);
    // Funktisch an der Ostwand (Süd-Hälfte), darauf das Funkgerät mit glimmenden Skalen
    const dz = Hh.z + 0.9;
    this.bx(x1 - 0.5, dz, 0.8, 1.8, gy, gy + 0.8, this.mats.wood, { coll: 'wood' });
    const radio = this.mesh(new THREE.BoxGeometry(0.5, 0.45, 0.8), M.radio); radio.position.set(x1 - 0.42, gy + 1.03, dz + 0.4);
    for (let k = 0; k < 3; k++) { const dl = this.mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 10), M.dial, { shadow: false }); dl.rotation.z = Math.PI / 2; dl.position.set(x1 - 0.68, gy + 1.05, dz + 0.15 + k * 0.22); }
    this.light(V3(x1 - 0.9, gy + 1.4, dz + 0.4), 0xffb050, () => 0.8, 5);
    this.desk = { x: x1 - 0.5, z: dz - 0.5, y: gy + 0.8 };
    this.interact({ id: 'logbook', pos: V3(x1 - 0.6, gy + 1, dz - 0.1), radius: 1.6, enabled: () => !this.game.save.data.letters.r6l1, label: () => 'Funkbuch lesen', action: g => g.takeLetter('r6l1') });
    // Uhr an der Nordwand (Möwen-Aufgabe)
    const cx = Hh.x - 1.0;
    const clock = this.mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 18), this.mats.paper); clock.rotation.x = Math.PI / 2; clock.position.set(cx, gy + 1.9, z0 + 0.2);
    const hg = new THREE.BoxGeometry(0.03, 0.24, 0.02); hg.translate(0, 0.1, 0);
    const hg2 = new THREE.BoxGeometry(0.035, 0.16, 0.02); hg2.translate(0, 0.07, 0);
    const hand = this.dyn(this.mesh(hg, this.mats.iron, { shadow: false })); hand.position.set(cx, gy + 1.9, z0 + 0.26);
    const hand2 = this.dyn(this.mesh(hg2, this.mats.iron, { shadow: false })); hand2.position.set(cx, gy + 1.9, z0 + 0.27);
    this.updaters.push(() => { const set = this.game.quests.done('r6_gulls'); const mm = set ? 17 : 49, hh = (set ? 2 : 1) + mm / 60; hand.rotation.z = -mm / 60 * TAU; hand2.rotation.z = -hh / 12 * TAU; });
    this.interact({ id: 'clock', pos: V3(cx, gy + 1, z0 + 0.8), radius: 1.6, enabled: () => this.game.quests.active('r6_gulls'), label: () => 'Die Uhr stellen', action: () => this.setClock() });
    // Sternkarte an der Südwand
    const chart = this.mesh(new THREE.PlaneGeometry(1.0, 0.7), new THREE.MeshStandardMaterial({ color: 0x1a2a4a, emissive: 0x304060, emissiveIntensity: 0.5 })); chart.position.set(Hh.x - 0.8, gy + 1.7, z1 - 0.17); chart.rotation.y = Math.PI;
    this.interact({ id: 'starchart', pos: V3(Hh.x - 0.8, gy + 1, z1 - 0.8), radius: 1.6, label: () => 'Sternkarte an der Wand', action: g => g.starStone(this) });
    // Standspiegel in der Nordostecke, schräg in den Raum gedreht; dahinter das Spiegelbild
    const yaw = -0.64, nx = Math.sin(yaw), nz = Math.cos(yaw);
    const mx = x1 - 0.75, mz = z0 + 0.65;
    const frame = this.mesh(new THREE.BoxGeometry(1.0, 2.0, 0.08), this.mats.woodDark); frame.position.set(mx - nx * 0.06, gy + 1.1, mz - nz * 0.06); frame.rotation.y = yaw;
    const glass = this.dyn(this.mesh(new THREE.PlaneGeometry(0.85, 1.8), M.mirror, { shadow: false })); glass.position.set(mx, gy + 1.1, mz); glass.rotation.y = yaw; glass.renderOrder = 3;
    const ref = humanoid({ coat: 0x1a2a4a, legs: 0x1a1a2a, skin: 0xd8b8a0, scale: 0.8 });
    const capM = new THREE.MeshStandardMaterial({ color: 0x1a2030, roughness: 0.8 });
    const capC = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 14), capM); capC.position.y = 0.1; const capB = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.015, 0.1), capM); capB.position.set(0, 0.07, 0.12); ref.head.add(capC, capB);
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8, 0, TAU, Math.PI * 0.45, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 1 })); beard.position.set(0, -0.02, 0.03); ref.head.add(beard);
    ref.root.position.set(mx - nx * 0.34, gy + 0.04, mz - nz * 0.34); ref.root.rotation.y = yaw;
    this.add(this.dyn(ref.root)); ref.root.visible = false;
    this.reflection = ref.root;
    this.mirror = { x: mx, z: mz, y: gy, yaw, nx, nz };
    this.marker({ id: 'hut', x: Hh.x, z: Hh.z, color: '#ffb050', name: 'Funkraum' });
  }
  setClock() {
    const g = this.game, S = this.save;
    const heard = R6.gullPosts.filter(p => S.gulls[p[3]]).map(p => p[3]);
    g.dialogue.run(async d => {
      if (!heard.length) { await d.say('', '(Die Uhr steht auf 1 Uhr 49. Welche Zeit ist die richtige? Draußen rufen die Möwen Uhrzeiten.)', { voice: 'low' }); return; }
      const c = await d.choose([...heard.map(h => `Auf ${h} stellen`), 'Lieber nicht']);
      if (c >= heard.length) return;
      if (heard[c] === '2:17') {
        await d.say('', '(Der Zeiger springt auf 2 Uhr 17 und bleibt dort. Draußen verstummen die Möwen, eine nach der anderen.)', { voice: 'low' });
        g.quests.finish('r6_gulls', true); g.save.data.sand += 8;
        g.toast(`Erledigt: ${g.quests.def('r6_gulls').title}`, 'Schlafsand +8', 5); g.persist();
      } else {
        await d.say('', `(Der Zeiger steht auf ${heard[c]}. Die Uhr tickt einmal und hält wieder an. Das war nicht die Zeit.)`, { voice: 'low' });
      }
    });
  }

  // ================================================================ Meeresgrund: Tintentümpel und Wege aus Licht
  lightPath(A, B, { apex = 0, W = 2.2 } = {}) {
    const ya = this.ground(A[0], A[1]) + 0.06, yb = this.ground(B[0], B[1]) + 0.06;
    const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, yaw = Math.atan2(ux, uz);
    const top = Math.max(ya, yb) + apex, mid = L / 2, land = apex > 0 ? 1.4 : 0;
    const P = s => apex <= 0 ? lerp(ya, yb, s / L) : s < mid - land ? lerp(ya, top, s / (mid - land)) : s <= mid + land ? top : lerp(top, yb, (s - mid - land) / (L - mid - land));
    const nS = Math.ceil(L * 2), pos = [], uv = [], idx = [];
    for (let j = 0; j <= nS; j++) for (let i = 0; i <= 1; i++) { const s = j / nS * L, v = (i - 0.5) * W; pos.push(A[0] + ux * s + uz * v, P(s) + 0.02, A[1] + uz * s - ux * v); uv.push(i, s / 2.2); }
    for (let j = 0; j < nS; j++) { const a = j * 2; idx.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const mat = lightPathMaterial(0xffd890);
    const m = this.dyn(this.mesh(g, mat, { shadow: false })); m.renderOrder = 4;
    const at = s => [A[0] + ux * s, A[1] + uz * s];
    const cols = [];
    if (apex <= 0) cols.push({ type: 'ramp', x: (A[0] + B[0]) / 2, z: (A[1] + B[1]) / 2, hx: W / 2, hz: L / 2, yA: ya, yB: yb, yaw, mat: 'stone' });
    else {
      const r1 = [at(0), at(mid - land)], r2 = [at(mid + land), at(L)], c = at(mid);
      cols.push({ type: 'ramp', x: (r1[0][0] + r1[1][0]) / 2, z: (r1[0][1] + r1[1][1]) / 2, hx: W / 2, hz: (mid - land) / 2, yA: ya, yB: top, yaw, mat: 'stone' });
      cols.push({ type: 'box', x: c[0], z: c[1], hx: W / 2, hz: land, y0: top - 0.4, y1: top, yaw, mat: 'stone' });
      cols.push({ type: 'ramp', x: (r2[0][0] + r2[1][0]) / 2, z: (r2[0][1] + r2[1][1]) / 2, hx: W / 2, hz: (L - mid - land) / 2, yA: top, yB: yb, yaw, mat: 'stone' });
    }
    for (const c of cols) { c.off = true; this.colliders.push(c); }
    const path = { A, B, cols, mat, L };
    this.lightPaths.push(path);
    return path;
  }
  buildGrund() {
    const G = R6.grund, M = this.M;
    // Tintentümpel: dunkle Spiegel, wer hineintritt, fällt in die Tinte
    for (const b of R6.bowls) {
      const m = this.mesh(new THREE.CircleGeometry(b.r + 0.6, 40), M.pool, { shadow: false }); m.rotation.x = -Math.PI / 2; m.position.set(b.x, b.level, b.z);
      this.waters.push({ type: 'pond', x: b.x, z: b.z, r: b.r - 0.2, level: b.level });
    }
    // Inselchen in den Tümpeln liegen über dem Spiegel: dort gilt kein Wasser
    this.islets = [{ x: -106, z: -46, r: 2.6 }, { x: -122, z: -20, r: 2.0 }];
    // Anker auf dem Ankerstein (Wort 3)
    const ay = this.ground(G.x, G.z);
    const anchor = mergeGeometries([new THREE.CylinderGeometry(0.12, 0.12, 2.6, 8).translate(0, 1.3, 0), new THREE.TorusGeometry(1.0, 0.13, 6, 16, Math.PI).rotateZ(Math.PI).translate(0, 0.6, 0), new THREE.TorusGeometry(0.3, 0.08, 6, 12).translate(0, 2.8, 0), new THREE.BoxGeometry(1.2, 0.15, 0.15).translate(0, 2.2, 0)]);
    const am = this.mesh(anchor, M.anchor); am.position.set(G.x + 0.8, ay, G.z - 0.6); am.rotation.set(0.25, 0.4, 0.15);
    this.bx(G.x - 0.7, G.z + 0.5, 1.4, 0.5, ay - 0.2, ay + 1.0, this.mats.stone, { coll: 'stone' });
    this.anchorStone = { x: G.x - 0.7, z: G.z + 0.5, y: ay };
    // Wege aus Licht: Hallig ↔ Meeresgrund, und zu den Inselchen
    const LB = R6.lightBridge;
    this.lightPath(LB.from, LB.to, { apex: 1.4, W: 2.6 });
    for (const p of R6.grundPaths) this.lightPath(p.from, p.to, { W: 2.0 });
    // Erstarrte Brecher rund um den Meeresgrund (immer fest, Glas)
    const r = rng(667);
    for (let k = 0; k < 14; k++) {
      const a = Math.PI * 0.55 + k / 13 * Math.PI * 0.95, R = 41 + r.range(-2, 3), cx = G.x + Math.cos(a) * R, cz = G.z + Math.sin(a) * R, len = r.range(20, 27), ta = a + Math.PI / 2;
      this.waveSegment([cx - Math.cos(ta) * len / 2, cz - Math.sin(ta) * len / 2], [cx + Math.cos(ta) * len / 2, cz + Math.sin(ta) * len / 2], { apex: r.range(4, 8), walk: false, hw: 1.5, W: 14, mat: this.glassPerm });
    }
    // Der große Brecher: begehbar (Vermessung)
    const Bk = R6.breaker, by = this.ground(Bk.x + 14, Bk.z);
    const A = [Bk.x + 15, Bk.z], B = [Bk.x, Bk.z];
    const top = by + 10.5, yaw = Math.atan2(-1, 0);
    this.colliders.push({ type: 'ramp', x: (A[0] + B[0] + 2) / 2, z: Bk.z, hx: 1.6, hz: 6.5, yA: by + 0.05, yB: top, yaw, mat: 'stone' });
    this.colliders.push({ type: 'box', x: Bk.x - 0.5, z: Bk.z, hx: 2.2, hz: 2.2, y0: top - 0.5, y1: top, yaw: 0, mat: 'stone' });
    this.waveSegment([A[0] + 2, A[1]], [B[0] - 4, B[1]], { apex: 0, walk: false, hw: 2.2, W: 9, mat: this.glassPerm });
    const wv = this.mesh(new THREE.CylinderGeometry(2.6, 3.4, top - by + 1, 14, 1), this.glassPerm, { shadow: false }); wv.position.set(Bk.x - 0.5, (top + by) / 2 - 0.5, Bk.z);
    wv.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Array(wv.geometry.attributes.position.count * 3).fill(0.35), 3));
    const rp = new THREE.BoxGeometry(3.0, 0.3, 13.8); rp.rotateX(Math.atan2(top - by, 13)); const rpm = this.mesh(rp, this.glassPerm, { shadow: false }); rpm.rotation.y = yaw; rpm.position.set((A[0] + B[0] + 2) / 2, (top + by) / 2 - 0.1, Bk.z);
    rp.setAttribute('color', new THREE.Float32BufferAttribute(new Array(rp.attributes.position.count * 3).fill(0.6), 3));
    this.breakerTop = { x: Bk.x - 0.5, z: Bk.z, y: top };
    this.marker({ id: 'grund', x: G.x, z: G.z, color: '#6a7a9a', name: 'Meeresgrund' });
  }
  waterAt(x, z) {
    for (const i of this.islets || []) if (Math.hypot(x - i.x, z - i.z) < i.r + 0.3) return null;
    return super.waterAt(x, z);
  }

  // ================================================================ Gischt und Blitz
  buildSpray() {
    const N = 1100, pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), ph = new Float32Array(N), r = rng(668);
    const em = [];
    for (const [x, z] of R6.route) em.push([x, z, 3]);
    for (let k = 0; k < 30; k++) em.push([r.range(-50, 50), r.range(4, 100), 2]);
    for (let k = 0; k < 16; k++) { const a = r() * TAU; em.push([Math.cos(a) * 50, -36 + Math.sin(a) * 50, 2]); }
    for (let i = 0; i < N; i++) {
      const e = em[i % em.length];
      pos.set([e[0] + r.range(-e[2], e[2]) * 2, r.range(0, 0.6), e[1] + r.range(-e[2], e[2])], i * 3);
      vel.set([r.range(-2, 2), r.range(3, 8), r.range(-2, 2)], i * 3); ph[i] = r();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aVel', new THREE.BufferAttribute(vel, 3)); geo.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: this.glassU.uSeaT, uFlash: this.glassU.uFlash, uScale: { value: 600 }, uCalm: { value: 0 } },
      vertexShader: `attribute vec3 aVel; attribute float aPh; uniform float uT, uScale, uCalm; varying float vA;
        void main(){ float t = fract(uT * 0.45 + aPh); vec3 p = position + aVel * t * 0.9 + vec3(0.0, -4.9 * t * t * 0.81, 0.0);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = min(uScale * 0.09 / -mv.z, 12.0); gl_Position = projectionMatrix * mv; vA = sin(t * 3.14159) * (1.0 - uCalm); }`,
      fragmentShader: `uniform float uFlash; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(vec3(0.8, 0.88, 1.0) * (1.0 + uFlash * 0.7), vA * 0.65 * smoothstep(0.5, 0.15, d)); }` });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; this.add(this.dyn(pts)); this.disposables.push(pts);
    this.sprayU = mat.uniforms;
  }
  buildBolt() {
    const r = rng(669), parts = [];
    const branch = (x, y, len, ang, w, depth) => {
      let px = x, py = y;
      const n = Math.ceil(len / 6);
      for (let k = 0; k < n; k++) {
        const nx = px + Math.sin(ang + r.range(-0.6, 0.6)) * 6, ny = py - 6;
        const g = new THREE.PlaneGeometry(w, Math.hypot(nx - px, 6)); g.rotateZ(Math.atan2(nx - px, 6)); g.translate((px + nx) / 2, (py + ny) / 2, 0); parts.push(g);
        if (depth < 2 && r() < 0.2) branch(nx, ny, len * 0.35, ang + r.range(-1, 1), w * 0.6, depth + 1);
        px = nx; py = ny;
      }
    };
    branch(0, 160, 165, 0, 1.6, 0);
    const bolt = new THREE.Mesh(mergeGeometries(parts), this.M.bolt); bolt.frustumCulled = false; bolt.renderOrder = 8;
    this.add(this.dyn(bolt)); this.bolt = bolt; bolt.visible = false;
  }

  // ================================================================ Sturm fortlaufend
  stormPhase(t) {
    let u = ((t % CYCLE_T) + CYCLE_T) % CYCLE_T, ci = 0;
    for (const c of CYCLES) {
      const [w, s, d, dbl] = c;
      if (u < w) return { phase: 'warn', u, cycle: ci, dur: w, dbl };
      u -= w; if (u < s) return { phase: 'solid', u, cycle: ci, dur: s, dbl };
      u -= s; if (u < d) return { phase: 'dark', u, cycle: ci, dur: d, dbl };
      u -= d; ci++;
    }
    return { phase: 'dark', u: 0, cycle: 0, dur: 1, dbl: false };
  }
  tickStorm(dt, t, cam, pl) {
    if (!this.live) return;
    const g = this.game, S = this.save, st = this.storm, M = this.M;
    st.calmK = damp(st.calmK, S.calm ? 1 : 0, 0.35, dt);
    let flash = 0, glow = 0, solid;
    if (!S.calm) {
      if (!this.hold) st.t += dt * (g.settings.data.slowRhythm ? 0.7 : 1);     // hold: Debug/Bilder – Sturm anhalten; langsamer: Barrierefreiheit
      const ph = this.stormPhase(st.t);
      st.phase = ph.phase;
      solid = ph.phase === 'solid';
      if (ph.phase === 'warn') glow = 0.45 * (0.5 + 0.5 * Math.sin(ph.u * 17) * Math.sin(ph.u * 5.3)) * Math.min(1, ph.u / 0.3);
      if (solid) {
        const key = Math.floor(st.t / CYCLE_T) * 10 + ph.cycle;
        if (key !== st.lastFlashStart) { st.lastFlashStart = key; this.newFlash(t); }
        flash = Math.exp(-ph.u * 5) + 0.14 * (0.5 + 0.5 * Math.sin(ph.u * 23) * Math.sin(ph.u * 7)) * (1 - ph.u / ph.dur);
        if (ph.dbl && ph.u > 2.8) { flash += Math.exp(-(ph.u - 2.8) * 5); if (!st.second) { st.second = true; this.newFlash(t, true); } }
        if (!ph.dbl || ph.u < 2.8) st.second = false;
      }
      if (ph.phase === 'warn' && ph.u < dt * 1.5 && Math.hypot(pl.position.x, pl.position.z) < 260) g.audio.play('rumble');
    } else solid = true;
    const noFlash = !!g.settings.data.noFlash;
    const soft = g.settings.data.reduceMotion ? 0.35 : 1;        // „Weniger Bewegung“ dämpft auch die Blitzhelligkeit
    // „Keine Blitze“: statt greller Blitze ein ruhiges Leuchten, solange die Wellen fest sind
    st.soft = damp(st.soft || 0, solid && !S.calm ? 0.2 : 0, 2.5, dt);
    st.solid = solid; st.flash = noFlash ? st.soft * (1 - st.calmK) : flash * (1 - st.calmK) * soft; st.glow = glow * (1 - st.calmK);
    st.solidK = damp(st.solidK, solid ? 1 : 0, solid ? 20 : 2.4, dt);
    if (st.thunderAt && t > st.thunderAt) { st.thunderAt = 0; g.audio.play('thunder'); }
    for (const c of this.glassCols) c.off = !solid;
    // Meer und Wolken stehen im Blitz still
    st.seaT += dt * (S.calm ? 0.2 : 1 - st.solidK);
    this.glassU.uSolid.value = st.solidK; this.glassU.uFlash.value = st.flash; this.glassU.uSeaT.value = st.seaT;
    skyUniforms.uTime.value = st.seaT * 4;
    oceanUniforms.uWaveAmp.value = lerp(2.3, 0.3, st.calmK);
    this.sprayU.uScale.value = innerHeight * g.pipeline.pixelRatio; this.sprayU.uCalm.value = st.calmK;
    // Himmel: Sturm oder Morgengrauen, dazu Blitz und Wetterleuchten
    const k = st.calmK, Mo = this.mod;
    for (const key of KEYS_C) for (let i = 0; i < 3; i++) Mo[key][i] = lerp(STORM[key][i], DAWN[key][i], k);
    for (const key of KEYS_N) Mo[key] = lerp(STORM[key], DAWN[key], k);
    Mo.flash = st.flash; Mo.glow = st.glow; Mo.flashDir = st.flashDir;
    Mo.exposure += st.flash * 0.5;
    g.atmos.mod = Mo;
    g.hour = lerp(2.28, 6.05, k);
    const F = g.pipeline.finish.uniforms;
    F.uSat.value = lerp(0.72, 1.02, k);
    F.uShadowTint.value.setRGB(lerp(0.82, 0.95, k), lerp(0.92, 0.95, k), lerp(1.25, 1.02, k));
    F.uHighTint.value.setRGB(lerp(0.92, 1.08, k), lerp(0.98, 1.0, k), lerp(1.12, 0.92, k));
    g.rain.set(k < 0.5, 1 - k);
    // Blitzstrahl
    M.bolt.opacity = clamp((st.flash - 0.35) * 2, 0, 1);
    this.bolt.visible = M.bolt.opacity > 0.01;
    if (this.bolt.visible) this.bolt.lookAt(cam.position.x, this.bolt.position.y, cam.position.z);
    // Wege aus Licht tragen nur im Laternenlicht
    const lit = g.lanternLit(), rad = (g.save.data.upgrades.lanternWide ? 14 : 9) + 2;
    this.lit = this.lit || false;
    for (const p of this.lightPaths) {
      p.mat.uniforms.uTime.value = t;
      let on = false;
      if (lit) { const ax = p.A[0], az = p.A[1], bx = p.B[0], bz = p.B[1], vx = bx - ax, vz = bz - az; const tt = clamp(((pl.position.x - ax) * vx + (pl.position.z - az) * vz) / (vx * vx + vz * vz), 0, 1); on = Math.hypot(pl.position.x - ax - vx * tt, pl.position.z - az - vz * tt) < rad; }
      for (const c of p.cols) c.off = !on;
    }
    // Ankunft auf der Hallig
    if (g.quests.at('r6_main', 'waves') && g.state === 'play' && pl.onGround && Math.hypot(pl.position.x - R6.hallig.x, pl.position.z - R6.hallig.z) < 42 && pl.position.y > 1.5) {
      g.quests.set('r6_main', 'message', true);
      if (Object.keys(S.frags).length >= 5) g.quests.set('r6_main', 'radio', true);
      g.toast('Die Hallig.', 'Im Funkraum neben dem Turm liegt ein leeres Funkformular. Die letzte Nachricht ist in fünf Wörter zerfallen.', 6);
      g.persist();
    }
  }
  newFlash(t, second = false) {
    const r = Math.random() * TAU, e = 0.5 + Math.random() * 0.3;
    this.storm.flashDir.set(Math.cos(r) * Math.cos(e), Math.sin(e), Math.sin(r) * Math.cos(e)).normalize();
    const p = this.game.player.position, d = this.storm.flashDir;
    this.bolt.position.set(p.x + d.x / Math.hypot(d.x, d.z) * 170, -6, p.z + d.z / Math.hypot(d.x, d.z) * 170);
    this.storm.thunderAt = t + (second ? 0.3 : 0.55);
    if (!this.game.settings.data.noFlash) this.game.cameraRig.shake?.(second ? 0.05 : 0.08);
  }

  // ================================================================ Bewohner
  gullModel() {
    const M = this.M, root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), M.gullW); b.scale.set(1, 0.85, 1.6); body.add(b);
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.5), M.gullG); w.position.set(s * 0.18, 0.05, -0.05); w.rotation.z = s * 0.25; body.add(w); }
    const head = new THREE.Group(); head.position.set(0, 0.22, 0.28); body.add(head);
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), M.gullW));
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.16, 6), M.beak); beak.rotation.x = Math.PI / 2; beak.position.z = 0.16; head.add(beak);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.22), M.gullG); tail.position.set(0, 0.04, -0.4); body.add(tail);
    return { root, body, head };
  }
  ferrymanFigure() {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const cloak = this.mats.cloak;
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.44, 1.7, 10), cloak); b.position.y = 0.85; b.castShadow = true; body.add(b);
    const head = new THREE.Group(); head.position.y = 1.78; body.add(head);
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), cloak));
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.55, 10, 1, true), cloak); hood.position.y = 0.16; head.add(hood);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.6, 5), this.mats.woodDark); staff.position.set(0.32, 1.3, 0.1); body.add(staff);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6, 0, TAU, 0, Math.PI * 0.6), this.mats.brass); bell.position.set(-0.3, 1.15, 0.2); body.add(bell);
    return { root, body, head };
  }
  buildResidents() {
    const g = this.game, S = this.save, q = g.quests, M = this.M;
    // Möwen auf den Pfählen
    this.gulls = R6.gullPosts.map(([x, z, call, time], i) => {
      const py = this.ground(x, z), m = this.gullModel();
      const n = new NPC(this, { id: 'moewe' + i, name: 'der Möwe', model: m, x, z, voice: 'high', radius: 3.0, talk: (gg, npc) => gg.talk('moewe', npc) });
      n.def = { call, time };
      n.pos.y = py + 1.62;
      m.root.scale.setScalar(1.4);
      n.fixedYaw = true; n.yaw = i;
      n.extra = (dt, t) => { m.head.rotation.x = Math.sin(t * 2 + i) * 0.2; m.body.rotation.z = Math.sin(t * 3 + i) * 0.05 * (1 - this.storm.calmK); };
      n.enabled = () => !q.done('r6_gulls');
      return n;
    });
    this.updaters.push((dt, t, cam, pl) => {
      if (!this.live || q.done('r6_gulls') || this.save.calm) return;
      if (t > (this._gullT || 0)) { const near = this.gulls.find(n => n.pos.distanceTo(pl.position) < 22); if (near) { this._gullT = t + 5 + Math.random() * 6; g.audio.play('gull'); if (Math.random() < 0.6) g.hud.subtitle('Möwe', near.def.call, 2.2); } }
    });
    // Seenotretter aus Kork im Ruderboot
    const Co = R6.cork;
    const cm = humanoid({ coat: 0xe0702a, legs: 0xb08a5a, skin: 0xb08a5a, scale: 0.9, head: 'round' });
    this.corkman = new NPC(this, { id: 'korkretter', name: 'dem Seenotretter aus Kork', model: cm, x: Co.x + 1.6, z: Co.z + 0.4, yaw: -1.4, voice: 'mid', talk: (gg, n) => gg.talk('korkretter', n) });
    this.corkman.extra = (dt, t) => { cm.root.position.y += Math.sin(t * 1.4) * 0.04; };
    // Der Fährmann, später im Funkraum
    const Hh = R6.hut, fm = this.ferrymanFigure();
    this.henrik = new NPC(this, { id: 'henrik', name: 'dem Fährmann', model: fm, x: this.mirror.x + this.mirror.nx * 1.4, z: this.mirror.z + this.mirror.nz * 1.4, yaw: Math.PI + 0.6, voice: 'low', radius: 2.6, talk: (gg, n) => gg.talk('henrik', n) });
    this.henrik.fixedYaw = true; this.henrik.yaw = Math.atan2(this.mirror.x - this.henrik.pos.x, this.mirror.z - this.henrik.pos.z);
    this.henrik.hidden = !q.reached('r6_main', 'radio');
    this.henrik.enabled = () => q.reached('r6_main', 'decision');
    if (q.reached('r6_main', 'decision')) { this.revealed = true; this.reflection.visible = true; }
    this.updaters.push((dt, t, cam, pl) => {
      if (!this.live) return;
      if (this.henrik.hidden && q.reached('r6_main', 'radio')) this.henrik.hidden = false;
      if (q.at('r6_main', 'radio') && g.state === 'play' && Math.hypot(pl.position.x - this.henrik.pos.x, pl.position.z - this.henrik.pos.z) < 3.4 && Math.abs(pl.position.y - this.henrik.pos.y) < 2) {
        q.set('r6_main', 'decision', true); g.persist(); this.revealCine();
      }
      this.reflection.visible = this.revealed && g.lanternLit();
    });
    // Radiererin in der Tür
    const gm = girlModel();
    this.girl = new NPC(this, { id: 'radiererin', name: 'der Radiererin', model: gm, x: Hh.x - 3.4, z: Hh.z + 0.2, yaw: Math.PI / 2, voice: 'high', radius: 2.4, talk: (gg, n) => gg.talk('radiererin_r6', n) });
    gm.hood.visible = false;
    this.girl.hidden = !q.reached('r6_main', 'light');
    this.eraserIn = !this.girl.hidden;
    // Die alte Dame am Ufer
    const L = R6.lady;
    const lady = humanoid({ coat: 0x5a6a7a, dress: true, dressColor: 0x4a5a6a, head: 'round', hat: 'scarf', hunch: 0.3, scale: 0.94 });
    this.lady = new NPC(this, { id: 'dame', name: 'der alten Dame', model: lady, x: L.x, z: L.z - 0.4, yaw: 0, voice: 'high', talk: (gg, n) => gg.talk('dame_r6', n) });
    this.updaters.push(() => {
      if (!this.live || !this.lady.follow || g.state !== 'play') return;
      const T = R6.tower;
      if (Math.hypot(this.lady.pos.x - T.x, this.lady.pos.z - (T.z + 3.6)) < 4) this.ladyAtTower();
    });
  }
  eraserEnters() { this.eraserIn = true; this.girl.hidden = false; this.game.audio.play('erase'); }
  ladyAtTower() {
    const g = this.game, q = g.quests;
    this.lady.follow = null; this.lady.trail = [];
    q.finish('r6_lady', true); g.save.data.sand += 8; g.persist();
    g.dialogue.run(async d => {
      await d.say('Alte Dame', 'Da ist der Turm. Ich soll das Licht anmachen. Ich habe so gekurbelt. Meine Hände haben geblutet, sehen Sie?', { voice: 'high' });
      await d.say('Alte Dame', 'Nein. Das machen Sie. Ich halte nur die Hand an die Tür. Dann merkt er, dass jemand da ist.', { voice: 'high' });
      g.toast(`Erledigt: ${q.def('r6_lady').title}`, 'Schlafsand +8. Du wirst ihr noch einmal begegnen.', 6);
    });
  }
  revealCine() {
    const g = this.game, m = this.mirror;
    g.player.frozen = true; g.state = 'cine'; g.hud.show(false);
    const look = V3(m.x, m.y + 1.3, m.z);
    let shown = false;
    g.cameraRig.play(4.5, k => {
      if (k > 0.45 && !shown) { shown = true; this.revealed = true; this.reflection.visible = true; g.audio.play('memory'); }
      const r = 2.7 - k * 1.1, sx = m.nx * 0.82 - m.nz * 0.57, sz = m.nz * 0.82 + m.nx * 0.57;
      return { pos: look.clone().add(V3(sx * r, 0.15, sz * r)), look };
    }, () => {
      g.player.frozen = false; g.state = 'play'; g.hud.show(true);
      g.cameraRig.target.copy(g.player.position).y += 1.5;
      g.talk('henrik', this.henrik);
    });
  }
  lightCine() {
    const g = this.game, S = this.save;
    g.player.frozen = true; g.state = 'cine'; g.hud.show(false);
    g.audio.play('candle');
    const c = this.lensPos.clone();
    let lit = false, said = 0;
    g.cameraRig.play(11, k => {
      if (k > 0.25 && !lit) { lit = true; this.lit = true; g.audio.play('shard'); }
      if (k > 0.1 && said === 0) { said = 1; g.hud.subtitle('', '(Eine Kurbel. Du drehst. Sie ist schwer, als hätte jemand sie sehr lange gehalten.)', 3, true); }
      if (k > 0.33 && said === 1) { said = 2; g.hud.subtitle('Funkgerät', '„… mach das Licht an, ich finde heim …“', 4, true); }
      if (k > 0.62 && said === 2) { said = 3; S.calm = true; g.hud.subtitle('', '(Der Donner hört auf. Die Wellen bleiben stehen, und sie bleiben Glas. Im Osten wird es grau, dann rosa.)', 4.5, true); }
      const a = 0.4 + k * 2.4, rr = 9 + k * 14;
      return { pos: c.clone().add(V3(Math.cos(a) * rr, 2 + k * 8, Math.sin(a) * rr)), look: c.clone().add(V3(0, -2 - k * 4, 0)) };
    }, () => {
      g.player.frozen = false; g.state = 'play'; g.hud.show(true);
      g.cameraRig.target.copy(g.player.position).y += 1.5;
      S.calm = true; this.lit = true;
      g.audio.setTheme('r6calm');
      g.takeMemory('r6'); g.takeShard('r6');
    });
  }

  // ================================================================ Die fünf Wörter
  buildFragments() {
    const g = this.game, S = this.save, toW = this.wreckToW, gy = this.wreckY;
    const [fx, fz] = toW(-5, -3.35);
    const spots = [
      { x: fx, z: fz, y: gy + 1.8, yaw: R6.wreck.yaw, w: 2.2 },                             // Wrack, Innenwand
      { x: this.buoyPos.x, z: this.buoyPos.z + 1.45, y: this.buoyPos.y + 0.7, yaw: 0, w: 1.6 },  // Boje
      { x: this.anchorStone.x, z: this.anchorStone.z + 0.28, y: this.anchorStone.y + 0.5, yaw: 0, w: 1.4 },  // Ankerstein
      { x: this.stonePos.x + Math.sin(0.3) * 0.26, z: this.stonePos.z + Math.cos(0.3) * 0.26, y: this.stonePos.y + 0.9, yaw: 0.3, w: 1.1 },   // Warftstein
      { x: this.boatPos.x, z: this.boatPos.z, y: this.boatPos.y + 0.9, yaw: 0.6 + Math.PI / 2, w: 3.2, flat: true },   // umgedrehtes Boot
    ];
    this.fragSpots = spots;
    spots.forEach((p, i) => {
      const mat = inkWritingMaterial(WORDS[i], { w: 512, h: 160, font: `italic ${i === 4 ? 70 : 96}px Georgia` });
      const m = this.dyn(this.mesh(new THREE.PlaneGeometry(p.w, p.w * 0.32), mat, { shadow: false }));
      m.position.set(p.x, p.y, p.z); m.renderOrder = 5;
      if (p.flat) { m.rotation.order = 'YXZ'; m.rotation.y = p.yaw; m.rotation.x = -Math.PI / 2; m.position.y += 0.02; } else m.rotation.y = p.yaw;
      this.interact({ id: 'frag' + i, pos: V3(p.x, p.y - 0.4, p.z), radius: 3.0, enabled: () => !S.frags[i] && g.lanternLit(), label: () => 'Tintenschrift lesen', action: () => this.readFragment(i) });
    });
  }
  readFragment(i) {
    const g = this.game, S = this.save;
    S.frags[i] = true;
    g.audio.play('paper');
    const n = Object.keys(S.frags).length;
    const msg = WORDS.map((w, k) => (S.frags[k] ? w : '…')).join(' ');
    g.toast(`„${WORDS[i]}“`, `${n} von 5 Wörtern: ${msg}`, 6);
    if (n >= 5 && g.quests.reached('r6_main', 'message') && !g.quests.reached('r6_main', 'radio')) g.quests.set('r6_main', 'radio', true);
    g.persist();
  }

  // ================================================================ Sammeln
  buildCollectibles() {
    const g = this.game, S = this.save;
    const route = R6.route, toW = this.wreckToW;
    const at = f => {
      const T = R6.tower;
      switch (f.at) {
        case 'deck': { const [x, z] = toW(-4, 1.5); return { x, z, y: this.deckY }; }
        case 'k1': return { x: route[1][0] + 1.6, z: route[1][1] - 1.0 };
        case 'k3': return { x: route[3][0] - 1.6, z: route[3][1] + 1.0 };
        case 'grund1': return { x: -106 + 1.2, z: -46 - 1.2 };
        case 'grund2': return { x: -122 + 0.9, z: -20 + 0.6 };
        case 'shore': return { x: 19, z: -1 };
        case 'gallery': return { x: T.x + 2.7, z: T.z - 0.5, y: this.galleryY };
        case 'post': return { x: R6.gullPosts[1][0] + 1.0, z: R6.gullPosts[1][1] + 0.8 };
        case 'corkboat': return { x: R6.cork.x - 1.2, z: R6.cork.z + 2.6 };
        case 'desk': return { ...this.desk };
        case 'bench': return { x: R6.lady.x + 1.4, z: R6.lady.z + 0.8 };
        case 'nest': return { ...this.nest };
      }
      return { x: f.x, z: f.z };
    };
    for (const f of R6_FINDS) {
      const p = at(f);
      buildItem(this, { id: f.id, x: p.x, z: p.z, y: p.y, shape: f.shape, label: f.name + ' aufheben', taken: () => !!S.finds[f.id], onTake: gm => gm.takeFind(this, f) });
      this.finds.push({ id: f.id, x: p.x, z: p.z });
    }
    // Fernglas des Seenotretters (Inselchen im Nordwesten des Meeresgrunds)
    buildItem(this, { id: 'binos', x: -122 - 0.8, z: -20 - 0.4, shape: 'bottle', glow: 0xb0d0ff, label: 'Fernglas aufheben', kind: 'quest', taken: () => !!S.binos,
      onTake: gm => { S.binos = true; gm.audio.play('pickup'); gm.toast('Ein Fernglas.', gm.quests.active('r6_cork') ? 'Trocken, obwohl es auf dem Meeresgrund lag. Zurück zum Seenotretter am Westufer der Hallig.' : 'Trocken, obwohl es auf dem Meeresgrund lag. Auf dem Leder steht „Seenotrettung“.', 5); gm.persist(); } });
    // Briefe: Funkbuch auf dem Tisch (r6l1), letzter Brief je nach Entscheidung
    const T = R6.tower;
    buildItem(this, { id: 'r6l2_lamp', x: T.x - 2.6, z: T.z + 0.6, y: this.galleryY, shape: 'letter', glow: 0xffe0b0, label: 'Brief aufheben', kind: 'letter',
      taken: () => !!g.save.data.letters.r6l2, hidden: () => g.save.data.decisions.r6 !== 'keep', onTake: gm => gm.takeLetter('r6l2') });
    const gd = this.greyDoor;
    buildItem(this, { id: 'r6l2_door', x: gd.x, z: gd.z, y: gd.y, shape: 'letter', glow: 0xffe0b0, label: 'Brief aufheben', kind: 'letter',
      taken: () => !!g.save.data.letters.r6l2, hidden: () => g.save.data.decisions.r6 !== 'release', onTake: gm => gm.takeLetter('r6l2') });
    // Nachtrand-Spur auf dem Meeresgrund
    buildItem(this, { id: 'trace_r6', x: -88, z: -76, shape: 'key', glow: 0xffd8a0, label: 'Schlüssel aufheben', kind: 'trace', taken: () => !!g.save.data.traces.r6, onTake: gm => gm.takeTrace('r6') });
    // Schlafsand
    const sand = [[20, 118], [-26, 140], [12, 146], [5, 78], [-4, 65], [-14, -10], [22, -30], [-24, -48], [14, -74], [-34, -64], [-84, -40], [-118, -58], [-100, -24], [-128, -36]];
    sand.forEach(([x, z], i) => buildSand(this, { id: 's' + i, x, z, amount: 3 }));
  }

  buildSecrets() {
    const toW = this.wreckToW;
    const [sx, sz] = toW(-12.5, -2.5);
    buildSecret(this, { id: 'masttau', x: sx, z: sz, tool: 'thread', name: 'Gerissenes Tau am Heck', text: 'Ein Ende hängt noch am Wrack, das andere liegt auf der ersten Klippe. Mit einem Faden dazwischen bräuchte man keinen Blitz.' });
    const [px, pz] = R6.gullPosts[2];
    buildSecret(this, { id: 'pfahlring', x: px + 1.2, z: pz, tool: 'thread', name: 'Eisenring am Möwenpfahl', text: 'Vom Ring führt eine Kerbe im Gras nach Westen, zum Meeresgrund. Dort steckt derselbe Ring im Sand.' });
    const gs = this.mesh(new THREE.BoxGeometry(1.0, 1.2, 0.8), this.M.grey); gs.position.set(30, this.ground(30, -40) + 0.5, -40);
    buildSecret(this, { id: 'grauer_stein', x: 30, z: -38.8, tool: 'eraser', name: 'Grauer Stein', text: 'Ein Stein, grau wie ausradiert. Darunter liegt etwas, das jemand nicht mehr sehen wollte.' });
  }
  buildSurveys() {
    const T = R6.tower, ps = this.pier.end, W = R6.wreck, Bt = this.breakerTop;
    const lm = {
      turm: { name: 'Henriks Turm', x: T.x, z: T.z, y: this.galleryY + 3 },
      mast: { name: 'Wrackmast', x: this.nest.x, z: this.nest.z, y: this.nest.y + 1 },
      boje: { name: 'Leuchtboje am Steg', x: ps.x, z: ps.z, y: this.pier.deckY + 4 },
      anker: { name: 'Anker im Meeresgrund', x: R6.grund.x, z: R6.grund.z, y: 3 },
      brecher: { name: 'Großer Brecher', x: Bt.x, z: Bt.z, y: Bt.y + 1 },
      klippe: { name: 'Boje auf der Klippe', x: this.buoyPos.x, z: this.buoyPos.z, y: this.buoyPos.y + 1 },
    };
    void W;
    buildSurvey(this, { id: 'mast', name: 'Krähennest', x: this.nest.x, z: this.nest.z, y: this.nest.y, radius: 140, pillar: false, landmarks: [lm.turm, lm.boje, lm.klippe, lm.brecher] });
    buildSurvey(this, { id: 'turm', name: 'Turmgalerie', x: T.x - 2.6, z: T.z - 1.4, y: this.galleryY, radius: 140, pillar: false, landmarks: [lm.mast, lm.anker, lm.klippe, lm.brecher] });
    buildSurvey(this, { id: 'brecher', name: 'Großer Brecher', x: Bt.x, z: Bt.z, y: Bt.y, radius: 130, pillar: false, landmarks: [lm.turm, lm.mast, lm.anker, lm.klippe] });
  }

  mapOverlay(ctx, toC) {
    ctx.save();
    ctx.strokeStyle = 'rgba(120,170,230,0.75)'; ctx.lineWidth = 4;
    ctx.beginPath(); R6.route.forEach(([x, z], i) => { const [cx, cy] = toC(x, z); i ? ctx.lineTo(cx, cy) : ctx.moveTo(cx, cy); }); ctx.stroke();
    if (this.game.save.data.tools.lantern) {
      ctx.setLineDash([3, 4]); ctx.strokeStyle = 'rgba(255,216,144,0.8)'; ctx.lineWidth = 2;
      for (const p of this.lightPaths) { const [ax, ay] = toC(...p.A), [bx, by] = toC(...p.B); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); }
      ctx.setLineDash([]);
    }
    ctx.restore();
  }
  onEnter() {
    const g = this.game, p = g.player.position;
    this.live = true;
    // Auf einer Glaswelle gespeichert? Dann auf den nächsten Felsen setzen, sonst fällt man in einer Schleife in die Tinte.
    if (this.hf.height(p.x, p.z) < 0.4) {
      let best = R6.route[0], bd = 1e9;
      for (const q of R6.route) { const d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d < bd) { bd = d; best = q; } }
      g.player.place(best[0], best[1], g.player.yaw, this.ground(best[0], best[1]));
      g.player.lastSafe.copy(g.player.position);
    }
    g.audio.setTheme(this.save.calm ? 'r6calm' : 'r6');
    if (this.save.calm) this.lit = true;
    g.atmos.envHour = -99;
  }
  dispose() {
    if (this.hourBefore != null) { this.game.hour = this.hourBefore; this.game.atmos.envHour = -99; }
    super.dispose();
  }
}
