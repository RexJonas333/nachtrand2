// Die Leuchtturm-Insel: Heimat zwischen den Regionen. Turm mit 8 Stockwerken, Archiv im Sockel,
// Wärterhäuschen mit Kartentisch, Werkzeugregal, Bett und Kamin, Strand mit nächtlichem Strandgut, Garten.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Region, V3 } from './region.js';
import { HUB } from './layouts.js';
import { buildPier, buildHouse, buildItem, buildSand, updateWindows, buildBeacon } from './kit.js';
import { BEACH_POOL } from '../data/texts.js';
import { rng } from '../core/math.js';
import { skyUniforms } from '../world/sky.js';

const REGION_DIRS = [
  { id: 'r1', name: 'Wäscheleinen-Weiden', ang: 2.4 }, { id: 'r2', name: 'Hafenstadt bei Ebbe', ang: 1.6 },
  { id: 'r3', name: 'Tanzwald', ang: 0.8 }, { id: 'r4', name: 'Papierwüste', ang: 0.0 },
  { id: 'r5', name: 'Haus am Deich', ang: -0.8 }, { id: 'r6', name: 'Sturmnacht', ang: -1.6 },
  { id: 'r7', name: 'Wartezimmer', ang: -2.4 }, { id: 'r8', name: 'Unterseite der Karte', ang: 3.14 },
];

export class Hub extends Region {
  constructor(game) { super(game, HUB); }

  populate() {
    const L = HUB, g = this.game;
    buildPier(this, L.pier);
    this.buildTower();
    this.buildCottage();
    this.buildGarden();
    this.buildBeach();
    this.buildHorizon();
    buildBeacon(this, { id: 'hubfeuer', name: 'Gartenfeuer', x: -40, z: 46 });
    this.marker({ id: 'tower', x: L.tower.x, z: L.tower.z, color: '#ffe6a0', name: 'Leuchtturm' });
    this.marker({ id: 'cottage', x: L.cottage.x, z: L.cottage.z, color: '#e9dcc0', name: 'Wärterhäuschen' });
    this.updaters.push(() => updateWindows(this.mats));
    void g;
  }

  // ---------------- Leuchtturm ----------------
  buildTower() {
    const T = HUB.tower, y0 = this.ground(T.x, T.z), H = T.floors * T.floorH;
    this.towerBase = y0;
    const grp = new THREE.Group(); grp.position.set(T.x, y0, T.z); this.add(grp);
    const white = new THREE.MeshStandardMaterial({ color: 0xeae4d8, roughness: 0.85 });
    const red = new THREE.MeshStandardMaterial({ color: 0x9a3a2c, roughness: 0.85 });
    // Sockel mit Tür (Öffnung nach Süden), innen begehbar bis 4,2 m
    const doorAng = 0.42;
    const baseH = 4.2;
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(T.r, T.r + 0.3, baseH, 40, 1, true, doorAng, Math.PI * 2 - doorAng * 2), white);
    shell.position.y = baseH / 2; shell.castShadow = shell.receiveShadow = true; grp.add(shell);
    // Innenwand mit Mauerstärke: verschattet das Archiv gegen Sonne und Baumschatten von außen
    const innerMat = new THREE.MeshStandardMaterial({ color: 0xd9cdb6, roughness: 0.95, map: this.game.tex.plaster || null, side: THREE.BackSide });
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(T.r - 0.28, T.r - 0.2, baseH, 40, 1, true, doorAng, Math.PI * 2 - doorAng * 2), innerMat);
    inner.position.y = baseH / 2; inner.castShadow = inner.receiveShadow = true; grp.add(inner);
    // Laibungen der Tür schließen die Lücke zwischen innen und außen
    for (const sgn of [-1, 1]) {
      const a = sgn * doorAng, jamb = new THREE.Mesh(new THREE.BoxGeometry(0.06, baseH, 0.42), white);
      jamb.position.set(Math.sin(a) * (T.r - 0.08), baseH / 2, Math.cos(a) * (T.r - 0.08)); jamb.rotation.y = a; jamb.castShadow = true; grp.add(jamb);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(2 * Math.sin(doorAng) * T.r, 1.5, 0.42), white); lintel.castShadow = true; lintel.position.set(0, 3.45, Math.cos(doorAng) * (T.r - 0.08)); grp.add(lintel);
    // Turmschaft in Bändern (rot-weiß), oben schmaler
    const shaftH = H - baseH;
    const bands = 8;
    for (let b = 0; b < bands; b++) {
      const t0 = b / bands, t1 = (b + 1) / bands;
      const r0 = T.r - t0 * 1.8, r1 = T.r - t1 * 1.8;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, shaftH / bands, 32), b % 2 ? red : white);
      m.position.y = baseH + shaftH * (t0 + t1) / 2; m.castShadow = true; m.receiveShadow = true; grp.add(m);
    }
    // Decke des Archivs
    const ceil = new THREE.Mesh(new THREE.CircleGeometry(T.r, 32), innerMat.clone()); ceil.material.side = THREE.DoubleSide; ceil.castShadow = true; ceil.rotation.x = Math.PI / 2; ceil.position.y = baseH - 0.05; grp.add(ceil);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(T.r - 0.1, 32), this.mats.wood); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.06; floor.receiveShadow = true; grp.add(floor);
    // Wandkollision: Ring aus Quadern mit Lücke an der Tür (Süden = +z = Winkel π/2)
    for (let k = 0; k < 20; k++) {
      const a = k / 20 * Math.PI * 2;
      const diff = Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2));
      if (Math.abs(diff) < doorAng) continue;
      const cx = T.x + Math.cos(a) * (T.r + 0.1), cz = T.z + Math.sin(a) * (T.r + 0.1);
      this.box(cx, cz, 1.05, 0.25, y0 - 1, y0 + H, a + Math.PI / 2, 'stone');
    }
    this.box(T.x, T.z, T.r, T.r, y0 - 3, y0 + 0.1, 0, 'wood');
    // Fenster je Stockwerk (leuchten, wenn das Stockwerk eine Scherbe hat)
    this.floorMats = [];
    for (let f = 0; f < T.floors; f++) {
      const fm = new THREE.MeshStandardMaterial({ color: 0x15151a, emissive: 0xffd890, emissiveIntensity: 0 });
      this.floorMats.push(fm);
      const y = (f + 0.5) * T.floorH + 0.6;
      const r = T.r - (y / H) * 1.8 + 0.05;
      for (let w = 0; w < 4; w++) {
        const a = w / 4 * Math.PI * 2 + f * 0.6 + 0.3;
        const wn = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.1), fm);
        wn.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
        wn.lookAt(Math.cos(a) * r * 2, y, Math.sin(a) * r * 2);
        grp.add(wn);
      }
    }
    // Laternenhaus
    const topY = H;
    const gallery = new THREE.Mesh(new THREE.CylinderGeometry(T.r - 0.9, T.r - 1.6, 0.35, 32), this.mats.iron); gallery.position.y = topY; grp.add(gallery);
    const glassC = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 3.0, 16, 1, true), this.mats.glass); glassC.position.y = topY + 1.7; grp.add(glassC);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.7, 1.8, 16), red); cap.position.y = topY + 4.1; cap.castShadow = true; grp.add(cap);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), this.mats.brass); ball.position.y = topY + 5.1; grp.add(ball);
    this.lampMat = new THREE.MeshStandardMaterial({ color: 0x202020, emissive: 0xfff2c8, emissiveIntensity: 0 });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 12), this.lampMat); lamp.position.y = topY + 1.6; grp.add(lamp);
    this.lampGlow = this.sprite(V3(T.x, y0 + topY + 1.6, T.z), 0.01, 0xfff0c0, 0.9);
    // Lichtstrahl (zwei Kegel, drehend)
    const beamMat = new THREE.ShaderMaterial({
      uniforms: { uLen: { value: 1 }, uOn: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying float vT; varying vec3 vN; varying vec3 vV; void main(){ vT = uv.y; vec4 wp = modelMatrix*vec4(position,1.0); vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition-wp.xyz); gl_Position = projectionMatrix*viewMatrix*wp; }',
      fragmentShader: 'uniform float uOn; varying float vT; varying vec3 vN; varying vec3 vV; void main(){ float edge = pow(abs(dot(vN, vV)), 1.5); float a = vT * vT * edge * 0.35 * uOn; gl_FragColor = vec4(vec3(1.0, 0.93, 0.75) * a, a); }',
    });
    this.beamMat = beamMat;
    const beamGeo = new THREE.ConeGeometry(14, 260, 24, 1, true); beamGeo.translate(0, -130, 0); beamGeo.rotateZ(Math.PI / 2);
    this.beam = new THREE.Group(); this.beam.position.set(T.x, y0 + topY + 1.6, T.z); this.add(this.beam);
    for (const s of [0, Math.PI]) { const b = new THREE.Mesh(beamGeo, beamMat); b.rotation.y = s; b.frustumCulled = false; this.beam.add(b); }
    this.light(V3(T.x, y0 + topY + 1.6, T.z), 0xfff0c0, () => this.shardCount() ? 30 : 0, 60);
    // Archiv: 8 Vitrinen an der Wand, Lichtsockel in der Mitte
    this.buildArchive(y0);
    this.updaters.push((dt, t) => {
      const n = this.shardCount();
      for (let f = 0; f < T.floors; f++) this.floorMats[f].emissiveIntensity = f < n ? 2.2 + Math.sin(t * 2 + f) * 0.2 : 0;
      this.lampMat.emissiveIntensity = n ? 4 : 0;
      this.lampGlow.scale.setScalar(n ? 7 + n * 1.5 : 0.01);
      beamMat.uniforms.uOn.value = n ? Math.min(1, 0.4 + n * 0.15) * (0.5 + skyUniforms.uNight.value * 0.7) : 0;
      this.beam.scale.setScalar(0.6 + n * 0.18);
      this.beam.rotation.y = t * 0.35;
    });
  }
  shardCount() { return Object.keys(this.G.shardsPlaced || {}).length; }

  buildArchive(y0) {
    const T = HUB.tower, g = this.game;
    const regions = REGION_DIRS;
    const vitMat = new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 0.7, map: g.tex.wood });
    this.vitrines = [];
    regions.forEach((rg, i) => {
      const a = Math.PI / 2 + 0.75 + i * ((Math.PI * 2 - 1.5) / 7);   // um die Tür herum verteilt
      const r = T.r - 0.9;
      const x = T.x + Math.cos(a) * r, z = T.z + Math.sin(a) * r;
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 0.7), vitMat); ped.position.set(x, y0 + 0.5, z); ped.rotation.y = -a + Math.PI / 2; ped.castShadow = true; this.add(ped);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.7, 0.65), this.mats.glass); glass.position.set(x, y0 + 1.36, z); glass.rotation.y = ped.rotation.y; this.add(glass);
      const content = this.dyn(new THREE.Group()); content.position.set(x, y0 + 1.02, z); content.rotation.y = ped.rotation.y; this.add(content);
      this.box(x, z, 0.45, 0.35, y0, y0 + 1.7, -a + Math.PI / 2, 'wood');
      const v = { id: rg.id, name: rg.name, x, z, content, filled: false };
      this.vitrines.push(v);
      this.interact({
        id: 'vitrine_' + rg.id, pos: V3(x, y0 + 1.2, z), radius: 1.7,
        label: () => this.G.memoriesPlaced[rg.id] ? `Vitrine: ${g.memoryTitle(rg.id)}` : this.G.memories[rg.id] ? 'Erinnerung hineinlegen' : `Vitrine (${rg.name}) – leer`,
        action: gm => gm.placeMemory(rg.id, v),
      });
    });
    // Lichtsockel in der Mitte: hier kommen die Scherben hinein
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 1.0, 12), this.mats.stone); sock.position.set(T.x, y0 + 0.5, T.z); sock.castShadow = true; this.add(sock);
    this.cyl(T.x, T.z, 0.6, y0, y0 + 1.0, 'stone');
    this.shardMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0b0, emissiveIntensity: 3 }));
    this.shardMesh.position.set(T.x, y0 + 1.35, T.z); this.add(this.shardMesh);
    this.light(V3(T.x, y0 + 2.6, T.z), 0xffe8b0, () => 3 + this.shardCount() * 2, 9);
    this.interact({
      id: 'socket', pos: V3(T.x, y0 + 1.1, T.z), radius: 1.9,
      label: () => g.pendingShards().length ? 'Lichtscherbe einsetzen' : `Lichtsockel (${this.shardCount()} / 8 Scherben)`,
      action: gm => gm.placeShards(),
    });
    // Regale für Briefe und Fundstücke
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.4), vitMat); shelf.position.set(T.x - T.r + 0.6, y0 + 1.6, T.z - 1.6); shelf.rotation.y = Math.PI / 2; this.add(shelf);
    this.letterStack = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.22), this.mats.paper); this.letterStack.position.set(T.x - T.r + 0.6, y0 + 1.65, T.z - 1.6); this.dyn(this.letterStack); this.add(this.letterStack);
    this.interact({ id: 'shelf', pos: V3(T.x - T.r + 1.2, y0 + 1.4, T.z - 1.6), radius: 1.8, label: () => 'Regal mit Briefen und Fundstücken', action: gm => { gm.openPanel(); gm.menus.showJournal('briefe'); } });
    this.updaters.push((dt, t) => {
      const n = this.shardCount();
      this.shardMesh.visible = n > 0;
      this.shardMesh.rotation.y = t; this.shardMesh.position.y = y0 + 1.35 + Math.sin(t * 1.5) * 0.05;
      const letters = Object.keys(this.G.letters).length;
      this.letterStack.scale.y = 1 + letters * 3; this.letterStack.visible = letters > 0;
    });
    // gespeicherte Erinnerungen wieder aufstellen
    for (const v of this.vitrines) if (this.G.memoriesPlaced[v.id]) this.fillVitrine(v, false);
  }

  // Diorama in einer Vitrine
  fillVitrine(v, animate) {
    if (v.filled) return;
    v.filled = true;
    if (v.id === 'r1') {
      const c = v.content;
      const ground = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 16), new THREE.MeshStandardMaterial({ color: 0x6a8a3a })); c.add(ground);
      const tw = new THREE.Group(); tw.position.set(-0.12, 0.02, -0.05); c.add(tw);
      for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.09), new THREE.MeshStandardMaterial({ color: k % 2 ? 0xe6ddc9 : 0xb0624a })); b.position.set(Math.sin(k) * 0.01, 0.03 + k * 0.06, 0); b.rotation.y = k * 0.2; tw.add(b); }
      const girl = new THREE.Group(); girl.position.set(0.12, 0.02, 0.06); c.add(girl);
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.09, 8), new THREE.MeshStandardMaterial({ color: 0xc23a5a })); body.position.y = 0.045; girl.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshStandardMaterial({ color: 0xe0c0a0 })); head.position.y = 0.1; girl.add(head);
      const paper = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.002, 0.05), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe0a0, emissiveIntensity: 1.5 })); paper.position.set(0.12, 0.025, 0.13); c.add(paper);
      for (let k = 0; k < 5; k++) { const line = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.08, 0.004), this.mats.woodDark); line.position.set(-0.2 + k * 0.05, 0.05, 0.18); c.add(line); }
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.05), this.mats.cloth); sheet.position.set(-0.12, 0.07, 0.18); c.add(sheet);
      this.updaters.push((dt, t) => { sheet.rotation.x = Math.sin(t * 3) * 0.3; head.position.y = 0.1 + Math.abs(Math.sin(t * 2)) * 0.004; });
    }
    if (v.id === 'r2') {
      // Diorama: kleiner Kran, darunter zwei Figuren unter einem Schirm, ein Regenvorhang aus Glasfäden
      const c = v.content, M = (col, e = 0) => new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: e, roughness: 0.7 });
      const ground = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 16), M(0x5a5a62)); c.add(ground);
      const mast = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.36, 0.025), M(0x8a3a2a)); mast.position.set(-0.14, 0.19, -0.08); c.add(mast);
      const jib = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.015, 0.02), M(0x8a3a2a)); jib.position.set(0.0, 0.35, -0.08); jib.rotation.z = -0.25; c.add(jib);
      for (const [x, col] of [[0.06, 0x1a2a4a], [0.13, 0x8a5a4a]]) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.09, 8), M(col)); b.position.set(x, 0.06, 0.06); c.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), M(0xe0c0a0)); h.position.set(x, 0.115, 0.06); c.add(h); }
      const umb = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.03, 10), M(0x141418)); umb.position.set(0.095, 0.16, 0.06); c.add(umb);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 4), M(0xffa040, 2.5)); lamp.position.set(-0.2, 0.12, 0.12); c.add(lamp);
      const drops = [];
      for (let k = 0; k < 40; k++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.04, 0.002), M(0xc8d8f0, 0.6)); d.position.set(-0.25 + (k * 37 % 50) / 100, 0.1 + (k * 13 % 30) / 100, -0.2 + (k * 23 % 40) / 100); c.add(d); drops.push(d); }
      this.updaters.push((dt, t) => { for (const d of drops) { d.position.y -= dt * 0.25; if (d.position.y < 0.03) d.position.y = 0.4; } });
    }
    if (v.id === 'r3') {
      // Diorama: Pavillon mit Kuppel auf einem Spiegelsee, zwei Figuren drehen sich im Walzer, ein Kronleuchter darüber
      const c = v.content, M = (col, e = 0) => new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: e, roughness: 0.5 });
      const lake = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 24), M(0x1a2030, 0.1)); c.add(lake);
      const floor = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 16), M(0xe8e4dc)); floor.position.y = 0.03; c.add(floor);
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; const col = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 5), M(0xe8e4dc)); col.position.set(Math.cos(a) * 0.14, 0.1, Math.sin(a) * 0.14); c.add(col); }
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0x5f9a86)); dome.position.y = 0.16; dome.scale.y = 0.55; c.add(dome);
      const pair = new THREE.Group(); pair.position.y = 0.045; c.add(pair);
      for (const [dx, col] of [[-0.025, 0x1a2a4a], [0.025, 0x6a3a5a]]) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.07, 8), M(col)); b.position.set(dx, 0.035, 0); pair.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), M(0xe0c0a0)); h.position.set(dx, 0.078, 0); pair.add(h); }
      const ch = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.006, 6, 16), M(0xffc070, 2)); ch.rotation.x = Math.PI / 2; ch.position.set(0.2, 0.3, -0.1); c.add(ch);
      this.updaters.push((dt, t) => { pair.rotation.y = t * 1.3; pair.position.x = Math.sin(t * 0.43) * 0.03; ch.position.y = 0.3 + Math.sin(t * 1.1) * 0.01; });
    }
    if (animate) v.content.scale.setScalar(0.01);
    if (animate) this.updaters.push(dt => { if (v.content.scale.x < 1) v.content.scale.setScalar(Math.min(1, v.content.scale.x + dt * 0.4)); });
  }

  // ---------------- Wärterhäuschen ----------------
  buildCottage() {
    const C = HUB.cottage, g = this.game;
    const h = buildHouse(this, { x: C.x, z: C.z, w: C.w, d: C.d, yaw: C.yaw, h: 3, mat: this.mats.plaster, roofMat: this.mats.thatch });
    const L = h.local;
    // Kartentisch
    const tbl = new THREE.Group(); const tp = L(0, -0.6, 0); tbl.position.copy(tp); tbl.rotation.y = C.yaw; this.add(tbl);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 1.4), this.mats.wood); top.position.y = 0.9; top.castShadow = true; tbl.add(top);
    for (const [x, z] of [[-1, -0.6], [1, -0.6], [-1, 0.6], [1, 0.6]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), this.mats.woodDark); l.position.set(x, 0.45, z); tbl.add(l); }
    this.tableMap = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.2), new THREE.MeshStandardMaterial({ color: 0xe8d8b0, roughness: 0.95 }));
    this.tableMap.rotation.x = -Math.PI / 2; this.tableMap.position.y = 0.95; tbl.add(this.tableMap);
    const inkwell = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.08, 10), new THREE.MeshStandardMaterial({ color: 0x101018, roughness: 0.2 })); inkwell.position.set(0.85, 0.98, 0.45); tbl.add(inkwell);
    this.box(tp.x, tp.z, 1.1, 0.7, tp.y, tp.y + 0.95, C.yaw, 'wood');
    this.interact({ id: 'maptable', pos: tp.clone().setY(tp.y + 1), radius: 2.2, label: () => 'Kartentisch', action: gm => gm.openMapTable() });
    // Werkzeugregal an der Nordwand
    const sp = L(-2.6, -3.2, 0);
    const shelf = new THREE.Group(); shelf.position.copy(sp); shelf.rotation.y = C.yaw; this.add(shelf);
    for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 0.4), this.mats.wood); b.position.set(0, 0.6 + k * 0.55, 0); shelf.add(b); }
    this.scopeOnShelf = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.5, 10), this.mats.brass); this.scopeOnShelf.rotation.z = Math.PI / 2; this.scopeOnShelf.position.set(-0.6, 0.68, 0); shelf.add(this.scopeOnShelf);
    this.interact({ id: 'toolshelf', pos: sp.clone().setY(sp.y + 1.2), radius: 2.0, label: () => 'Werkzeugregal', action: gm => gm.openToolShelf() });
    // Bett an der Westwand
    const bp = L(-3.3, 1.2, 0);
    const bed = new THREE.Group(); bed.position.copy(bp); bed.rotation.y = C.yaw; this.add(bed);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.4, 2.0), this.mats.woodDark); frame.position.y = 0.2; bed.add(frame);
    const matt = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.15, 1.9), new THREE.MeshStandardMaterial({ color: 0xd8d0c0 })); matt.position.y = 0.47; bed.add(matt);
    const quilt = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.08, 1.3), new THREE.MeshStandardMaterial({ color: 0x5a6a8a, roughness: 0.95 })); quilt.position.set(0, 0.56, 0.3); bed.add(quilt);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.35), new THREE.MeshStandardMaterial({ color: 0xf0ece0 })); pillow.position.set(0, 0.6, -0.72); bed.add(pillow);
    this.box(bp.x, bp.z, 0.5, 1.0, bp.y, bp.y + 0.6, C.yaw, 'wood');
    this.interact({ id: 'bed', pos: bp.clone().setY(bp.y + 0.8), radius: 1.9, label: () => 'Bett (schlafen und speichern)', action: gm => gm.sleepMenu() });
    // Kamin an der Ostwand
    const fp = L(3.6, 0.6, 0);
    const fire = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.3, 0.7), this.mats.brick); fire.position.set(fp.x, fp.y + 0.65, fp.z); fire.rotation.y = C.yaw; fire.castShadow = true; this.add(fire);
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.6, 0.6), this.mats.brick); chim.position.set(fp.x, fp.y + 3.0, fp.z); chim.rotation.y = C.yaw; chim.castShadow = true; this.add(chim);
    const flame = this.sprite(V3(fp.x - Math.cos(C.yaw) * 0.38, fp.y + 0.45, fp.z + Math.sin(C.yaw) * 0.38), 0.9, 0xff9040, 0.9);
    this.light(V3(fp.x - Math.cos(C.yaw) * 0.9, fp.y + 1.0, fp.z + Math.sin(C.yaw) * 0.9), 0xff9a50, () => 5.5, 10);
    this.updaters.push((dt, t) => { flame.scale.setScalar(0.8 + 0.15 * Math.sin(t * 11) * Math.sin(t * 7)); });
    // Lampe über dem Tisch
    this.light(L(0, -0.6, 2.6), 0xffd8a0, () => 3.5, 9);
    this.cottageCenter = L(0, 0, 0);
    void g;
  }

  // ---------------- Garten ----------------
  buildGarden() {
    const G = HUB.garden;
    const y = this.ground(G.x, G.z);
    this.gardenBeds = [];
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      const x = G.x + Math.cos(a) * 3.4, z = G.z + Math.sin(a) * 3.4;
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.25, 1.3), new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 1 }));
      bed.position.set(x, this.ground(x, z) + 0.1, z); bed.rotation.y = -a; bed.receiveShadow = true; this.add(bed);
      this.gardenBeds.push({ x, z, y: this.ground(x, z) + 0.22, region: REGION_DIRS[i].id, plant: null });
    }
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 0.05), this.mats.wood); sign.position.set(G.x, y + 1.0, G.z); this.add(sign);
    this.interact({ id: 'garden', pos: V3(G.x, y + 1, G.z), radius: 4, label: () => 'Garten der Regionen', action: gm => gm.toast('Garten', 'Für jede kartierte Region wächst hier eine Pflanze aus ihr.') });
    this.updaters.push((dt, t) => {
      for (const b of this.gardenBeds) {
        if (!b.plant && this.G.regions[b.region]?.seal) b.plant = this.makePlant(b);
        if (b.plant) b.plant.children.forEach((c, k) => { if (c.userData.petal) c.rotation.z = Math.sin(t * 2 + k) * 0.25; });
      }
    });
  }
  makePlant(b) {
    // Lakenlilie: weiße Stoffblütenblätter, die wie Wäsche flattern
    const p = this.dyn(new THREE.Group()); p.position.set(b.x, b.y, b.z);
    for (let k = 0; k < 5; k++) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.7 + k * 0.08, 5), new THREE.MeshStandardMaterial({ color: 0x4a6a2a }));
      const a = k / 5 * 6.28; stem.position.set(Math.cos(a) * 0.3, 0.35, Math.sin(a) * 0.3); p.add(stem);
      for (let q = 0; q < 3; q++) { const pet = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.2), this.mats.cloth); pet.position.set(Math.cos(a) * 0.3, 0.75 + k * 0.08, Math.sin(a) * 0.3); pet.rotation.y = q * 2.1; pet.userData.petal = true; p.add(pet); }
    }
    this.add(p);
    return p;
  }

  // ---------------- Strand: jede Nacht neues Strandgut ----------------
  buildBeach() {
    const B = HUB.beach;
    this.beachSpots = [];
    const r = rng(17);
    for (let i = 0; i < 5; i++) {
      const a = -0.4 + i * 0.4, x = B.x + Math.cos(a) * B.r * 0.7 + r.range(-3, 3), z = B.z + Math.sin(a) * B.r * 0.6 + r.range(-3, 3);
      this.beachSpots.push([x, z]);
    }
    this.beachBuilt = new Set();
    this.refreshBeach();
  }
  refreshBeach() {
    const S = this.G.beach;
    for (const it of S.items) {
      if (this.beachBuilt.has('i' + it.n)) continue;
      this.beachBuilt.add('i' + it.n);
      const def = BEACH_POOL.find(b => b.id === it.id); if (!def) continue;
      buildItem(this, { id: 'beach_' + it.n, x: it.x, z: it.z, shape: def.shape, label: 'Aufheben: ' + def.name, taken: () => !!it.taken, onTake: g => g.takeBeachItem(it, def) });
    }
    for (const sd of S.sand || []) { if (this.beachBuilt.has(sd.id)) continue; this.beachBuilt.add(sd.id); buildSand(this, { id: sd.id, x: sd.x, z: sd.z, amount: 2 }); }
  }

  // ---------------- Horizont: die acht Regionen als ferne Inseln ----------------
  buildHorizon() {
    const known = this.G.known;
    REGION_DIRS.forEach((rg, i) => {
      const d = 760 + (i % 3) * 90;
      const x = Math.cos(rg.ang) * d, z = Math.sin(rg.ang) * d;
      const r = rng(30 + i);
      const geo = new THREE.ConeGeometry(70 + r() * 50, 30 + r() * 30, 9, 1);
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: known[rg.id] ? 0x3a4458 : 0x22283a, roughness: 1 }));
      m.position.set(x, 4, z); m.scale.set(1, 0.6, 0.8); m.rotation.y = r() * 3; m.castShadow = false;
      this.add(m);
      if (rg.id === 'r1') {
        // kleiner Turm aus Zimmern als Erkennungszeichen
        for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(6, 4, 5), new THREE.MeshStandardMaterial({ color: 0x4a4a58 })); b.position.set(x, 22 + k * 4, z); b.rotation.y = k * 0.2; this.add(b); }
      }
      if (rg.id === 'r2') {
        // Kran und Speicher als Silhouette, mit einem einzelnen Licht
        const dark = new THREE.MeshStandardMaterial({ color: 0x3a3e50 });
        for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(14, 10 + (k % 3) * 4, 10), dark); b.position.set(x - 30 + k * 15, 20 + (k % 3) * 2, z); this.add(b); }
        const mast = new THREE.Mesh(new THREE.BoxGeometry(3, 44, 3), dark); mast.position.set(x + 30, 40, z + 6); this.add(mast);
        const jib = new THREE.Mesh(new THREE.BoxGeometry(46, 2, 2), dark); jib.position.set(x + 12, 60, z + 6); jib.rotation.z = 0.18; this.add(jib);
        this.sprite(V3(x + 30, 62, z + 6), 8, 0xffa040, 0.7);
      }
      if (rg.id === 'r3') {
        // ein riesiger Baum, darunter warme Lichtpunkte von Kronleuchtern
        const dark = new THREE.MeshStandardMaterial({ color: 0x2c3a34 });
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(4, 6, 60, 10), dark); trunk.position.set(x + 10, 40, z); this.add(trunk);
        for (let k = 0; k < 7; k++) { const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(14 + (k % 3) * 4, 0), dark); cr.position.set(x + 10 + Math.cos(k * 1.7) * 14, 70 + (k % 3) * 8, z + Math.sin(k * 1.7) * 10); this.add(cr); }
        for (let k = 0; k < 8; k++) { const ct = new THREE.Mesh(new THREE.IcosahedronGeometry(9 + (k % 3) * 3, 0), dark); ct.position.set(x - 50 + k * 14, 26 + (k % 2) * 5, z + (k % 3) * 6); this.add(ct); }
        for (let k = 0; k < 5; k++) this.sprite(V3(x - 40 + k * 18, 22 + (k % 2) * 4, z + 8), 5, 0xffc070, 0.75);
      }
    });
  }

  onNight(nightIndex) {
    // neues Strandgut: 2-3 Dinge und etwas Schlafsand
    const S = this.G.beach;
    if (S.night >= nightIndex) return false;
    S.night = nightIndex;
    const r = rng(1000 + nightIndex);
    const free = BEACH_POOL.filter(b => !this.G.beachFound[b.id]);
    S.items = S.items.filter(i => !i.taken);
    const n = Math.min(free.length, 2 + (nightIndex % 2));
    for (let k = 0; k < n && S.items.length < 4; k++) {
      const def = free.splice(Math.floor(r() * free.length), 1)[0];
      const [x, z] = this.beachSpots[(nightIndex + k) % this.beachSpots.length];
      S.items.push({ id: def.id, n: nightIndex * 10 + k, x: x + r.range(-1, 1), z: z + r.range(-1, 1) });
    }
    S.sand = [{ id: 'hs' + nightIndex, x: this.beachSpots[2][0] + 3, z: this.beachSpots[2][1] - 2 }];
    if (this.beachSpots && this.beachBuilt) this.refreshBeach();
    return true;
  }
}

export { REGION_DIRS };
