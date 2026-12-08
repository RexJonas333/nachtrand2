// Die Leuchtturm-Insel: Heimat zwischen den Regionen. Turm mit 8 Stockwerken, Archiv im Sockel,
// Wärterhäuschen mit Kartentisch, Werkzeugregal, Bett und Kamin, Strand mit nächtlichem Strandgut, Garten.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Region, V3 } from './region.js';
import { HUB } from './layouts.js';
import { buildPier, buildHouse, buildItem, buildSand, updateWindows, buildBeacon, buildPerch } from './kit.js';
import { BEACH_POOL, UPGRADES } from '../data/texts.js';
import { PATTERNS } from '../ui/stars.js';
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
    this.buildInkStain();
    buildBeacon(this, { id: 'hubfeuer', name: 'Gartenfeuer', x: -40, z: 46 });
    buildPerch(this, { id: 'moewenfels', x: -54, z: -30, h: 9, r: 3.2, dx: 15, label: 'Fels', hint: 'Ein Fels, auf dem nie eine Möwe sitzt. Oben liegt ein Blatt Papier und flattert nicht.',
      top: y => { const b = this.mesh(new THREE.BoxGeometry(1.4, 0.1, 0.45), this.mats.wood); b.position.set(-54.6, y + 0.45, -31.2); } });
    this.buildUpgrades();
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
      label: () => g.pendingShards().length ? 'Lichtscherbe einsetzen' : this.shardCount() >= 8 ? 'Zum Lampenraum hinaufsteigen' : `Lichtsockel (${this.shardCount()} / 8 Scherben)`,
      action: gm => (!gm.pendingShards().length && this.shardCount() >= 8) ? gm.finale.ascend() : gm.placeShards(),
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
    if (v.id === 'r4') {
      // Diorama: Druckpresse, davor die Seekarte, darauf eine winzige Insel mit Leuchtturm, der leuchtet
      const c = v.content, M = (col, e = 0) => new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: e, roughness: 0.6 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.02, 0.44), M(0xe8dcbc)); c.add(base);
      const sea = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.005, 0.3), M(0x6a8aa8)); sea.position.set(0, 0.014, 0.04); c.add(sea);
      const isl = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.02, 10), M(0xc8b888)); isl.position.set(0.08, 0.025, 0.06); c.add(isl);
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.009, 0.06, 6), M(0xf0f0f0)); tw.position.set(0.08, 0.065, 0.06); c.add(tw);
      const lt = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 4), M(0xffd890, 4)); lt.position.set(0.08, 0.1, 0.06); c.add(lt);
      const press = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.08), M(0x2a2624)); press.position.set(0, 0.1, -0.16); c.add(press);
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.006, 4, 14), M(0xc89a52)); wheel.position.set(0.17, 0.11, -0.16); wheel.rotation.y = Math.PI / 2; c.add(wheel);
      this.updaters.push((dt, t) => { wheel.rotation.x = t * 0.8; lt.material.emissiveIntensity = 2 + Math.sin(t * 3) * 1.5; });
    }
    if (v.id === 'r5') {
      // Diorama: Küchentisch unter einer grünen Lampe, Torte mit sechs Kerzen, zwei Figuren, ein leerer Stuhl
      const c = v.content, M = (col, e = 0) => new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: e, roughness: 0.6 });
      const floor = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.02, 0.44), M(0xa8503a)); c.add(floor);
      const tbl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.015, 0.18), M(0xf4f0e6)); tbl.position.y = 0.1; c.add(tbl);
      for (const [x, z] of [[-0.15, -0.07], [0.15, -0.07], [-0.15, 0.07], [0.15, 0.07]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.1, 0.01), M(0x6a4a2a)); l.position.set(x, 0.05, z); c.add(l); }
      const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 14), M(0xf6ece0)); cake.position.y = 0.123; c.add(cake);
      const flames = [];
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; const f = new THREE.Mesh(new THREE.SphereGeometry(0.004, 5, 4), M(0xffd080, 4)); f.position.set(Math.cos(a) * 0.018, 0.152, Math.sin(a) * 0.018); c.add(f); flames.push(f); }
      for (const [x, col, h] of [[-0.06, 0xc8402e, 0.05], [0.06, 0x5a5a7a, 0.08]]) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.018, h, 8), M(col)); b.position.set(x, 0.1 + h / 2, 0.12); c.add(b); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), M(0xf0d0b0)); hd.position.set(x, 0.11 + h, 0.12); c.add(hd); }
      const chair = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.05), M(0x8a5a3a)); chair.position.set(0.22, 0.05, -0.1); c.add(chair);
      const lamp = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.035, 14, 1, true), M(0x2a5a4a)); lamp.position.y = 0.3; c.add(lamp);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), M(0xffd890, 3)); bulb.position.y = 0.29; c.add(bulb);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.2, 4), M(0x1a1a1a)); cord.position.y = 0.42; c.add(cord);
      this.updaters.push((dt, t) => { flames.forEach((f, k) => f.scale.setScalar(0.8 + 0.4 * Math.sin(t * 11 + k))); lamp.rotation.z = Math.sin(t * 0.8) * 0.05; });
    }
    if (v.id === 'r7') {
      // Diorama: Bank in einer Halle, darauf zwei Figuren, eine davon fast durchsichtig; eine Tafel mit Lichtpunkten, ein roter Faden
      const c = v.content, M = (col, e = 0, op = 1) => new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: e, roughness: 0.7, transparent: op < 1, opacity: op });
      const floor = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.02, 0.44), M(0xe0d0b0)); c.add(floor);
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.07), M(0x8a6a48)); bench.position.set(-0.05, 0.06, 0.05); c.add(bench);
      for (const [x, col, op] of [[-0.1, 0x6a7a8a, 0.35], [0.0, 0x7a6248, 1]]) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.07, 8), M(col, 0, op)); b.position.set(x, 0.1, 0.05); c.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), M(0xe0c0a0, 0, op)); h.position.set(x, 0.145, 0.05); c.add(h); }
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.01), M(0x111111)); board.position.set(0, 0.24, -0.18); c.add(board);
      const dots = []; for (let k = 0; k < 4; k++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.008, 0.002), M(0xf0d060, 2)); d.position.set(0, 0.27 - k * 0.02, -0.174); c.add(d); dots.push(d); }
      const pts = []; for (let k = 0; k <= 20; k++) pts.push(new THREE.Vector3(-0.25 + k * 0.025, 0.012, 0.15 - Math.sin(k * 0.6) * 0.05));
      const th = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.003, 4), M(0xc8302a, 0.6)); c.add(th);
      this.updaters.push((dt, t) => { dots.forEach((d, k) => { d.visible = Math.sin(t * 1.3 + k) > -0.6; }); });
    }
        if (v.id === 'r6') {
      // Diorama: Hallig mit kleinem rot-weißem Turm, ein Funkgerät mit glimmender Skala, daneben die Laterne; ab und zu ein Blitz
      const c = v.content, M = (col, e = 0) => new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: e, roughness: 0.6 });
      const sea = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 24), M(0x1a2438, 0.1)); c.add(sea);
      const hal = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.04, 16), M(0x5a6a4a)); hal.position.set(-0.06, 0.03, 0); c.add(hal);
      for (let k = 0; k < 4; k++) { const sg = new THREE.Mesh(new THREE.CylinderGeometry(0.024 - k * 0.002, 0.026 - k * 0.002, 0.045, 10), M(k % 2 ? 0xe8e4da : 0xa8322a)); sg.position.set(-0.06, 0.07 + k * 0.045, 0); c.add(sg); }
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), M(0xffe0a0, 3)); lamp.position.set(-0.06, 0.26, 0); c.add(lamp);
      const radio = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.06), M(0x2a2e2a)); radio.position.set(0.17, 0.045, 0.08); c.add(radio);
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.005, 10), M(0xffb050, 2)); dial.rotation.x = Math.PI / 2; dial.position.set(0.17, 0.05, 0.112); c.add(dial);
      const lan = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.04, 6), M(0xffc070, 2)); lan.position.set(0.17, 0.03, -0.1); c.add(lan);
      const wave = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 16, Math.PI), M(0xb8d0e8, 0.2)); wave.position.set(0.1, 0.01, -0.02); wave.rotation.y = 0.6; c.add(wave);
      this.updaters.push((dt, t) => { const f = Math.max(0, Math.sin(t * 0.9) - 0.94) * 16; wave.material.emissiveIntensity = 0.2 + f * 2; lamp.material.emissiveIntensity = 2.5 + Math.sin(t * 2) * 0.8; });
    }
    if (v.id === 'r8') {
      // Diorama: graues Papier mit einem Schulranzen, davor ein Mädchen im gelben Regenmantel mit einem Radiergummi; ein Abdruck, der farbig leuchtet
      const c = v.content, M = (col, e = 0) => new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: e, roughness: 0.8 });
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.01, 0.42), M(0xd8d4cc)); c.add(sheet);
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.08), M(0x7a5a3a)); bag.position.set(-0.12, 0.07, -0.08); c.add(bag);
      const flap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.15, 12, 1, false, 0, Math.PI), M(0x5a4028)); flap.rotation.z = Math.PI / 2; flap.position.set(-0.12, 0.13, -0.08); c.add(flap);
      const girl = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.07, 8), M(0xf0c020, 0.3)); girl.position.set(0.04, 0.045, 0.04); c.add(girl);
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), M(0xe8c8a8)); hd.position.set(0.04, 0.088, 0.04); c.add(hd);
      const er = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.016, 0.014), M(0xe88a9a)); er.position.set(0.065, 0.05, 0.05); c.add(er);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.003, 4, 24), M(0x2a2a2a)); ring.rotation.x = Math.PI / 2; ring.position.set(0.16, 0.007, 0.08); c.add(ring);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), M(0xff7a20, 2.5)); orb.position.set(0.16, 0.03, 0.08); c.add(orb);
      this.updaters.push((dt, t) => { orb.position.y = 0.03 + Math.sin(t * 1.4) * 0.008; er.rotation.z = Math.sin(t * 2) * 0.3; });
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
    this.cottageLocal = L;
    void g;
  }

  // ---------------- Insel-Ausbauten (gegen Schlafsand am Kartentisch) ----------------
  buildUpgrades() {
    this.upg = {};
    for (const u of UPGRADES) if (this.G.upgrades[u.id]) this.buildUpgrade(u.id, false);
  }
  buildUpgrade(id, animate) {
    if (this.upg[id]) return;
    const grp = this.dyn(new THREE.Group()); this.add(grp);
    const M = this.mats, gy = (x, z) => this.ground(x, z);
    const box = (w, h, d, mat, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; grp.add(m); return m; };
    const cyl = (r0, r1, h, mat, x, y, z, seg = 10) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat); m.position.set(x, y, z); m.castShadow = true; grp.add(m); return m; };
    const lights = [];
    if (id === 'lanterns') {
      const B = HUB.beach;
      for (let k = 0; k < 6; k++) { const a = -0.9 + k * 0.42, x = B.x + Math.cos(a) * 18 - 8, z = B.z + Math.sin(a) * 14 - 4, y = gy(x, z); cyl(0.06, 0.08, 2.6, M.iron, x, y + 1.3, z, 6); cyl(0.16, 0.16, 0.3, M.glowWarm, x, y + 2.7, z, 8); this.glowLate(V3(x, y + 2.7, z), 1.6, 0xffc070, 0.8, grp); }
    }
    if (id === 'rake') { const x = 70, z = 38, y = gy(x, z); const h = box(0.07, 3, 0.07, M.woodDark, x, y + 1.4, z); h.rotation.z = 0.35; const hd = box(1.4, 0.08, 0.1, M.woodDark, x - 0.5, y + 0.1, z); void hd; for (let k = 0; k < 8; k++) box(0.03, 0.2, 0.03, M.woodDark, x - 1.1 + k * 0.17, y + 0.05, z + 0.06); }
    if (id === 'inkwell') { const x = -16, z = 12, y = gy(x, z); cyl(0.9, 1.1, 0.8, M.stone, x, y + 0.4, z, 14); const ink = cyl(0.8, 0.8, 0.05, new THREE.MeshStandardMaterial({ color: 0x15132a, roughness: 0.1, emissive: 0x201c40, emissiveIntensity: 0.5 }), x, y + 0.78, z, 14); void ink; this.interactLate({ id: 'inkwell', pos: V3(x, y + 1, z), radius: 2.2, label: () => this.G.tools.stamp ? 'Tinte nachfüllen' : 'Ein Brunnen voller Tinte', action: g => { if (!g.stamps.refill('Tintenbrunnen')) g.toast('Tintenbrunnen', g.save.data.tools.stamp ? 'Der Stempelsatz ist voll.' : 'Eines Tages brauchst du das.', 3); } }); }
    if (id === 'resonator') { const x = 5, z = -16, y = gy(x, z); box(1.2, 0.8, 0.6, M.wood, x, y + 0.4, z, 0.3); for (let k = 0; k < 4; k++) cyl(0.01, 0.01, 1.0, M.brass, x - 0.3 + k * 0.2, y + 0.81, z, 4).rotation.z = Math.PI / 2; }
    if (id === 'boatyard') { const x = 14, z = 88, y = gy(x, z); box(2.4, 0.1, 0.9, M.wood, x, y + 0.9, z); for (const [dx, dz] of [[-1.1, -0.4], [1.1, -0.4], [-1.1, 0.4], [1.1, 0.4]]) box(0.08, 0.9, 0.08, M.woodDark, x + dx, y + 0.45, z + dz); const hull = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.2, 4), M.paper); hull.rotation.z = Math.PI / 2; hull.scale.set(1, 1, 0.5); hull.position.set(x, y + 1.2, z); grp.add(hull); }
    if (id === 'lens') { const x = -7, z = -17, y = gy(x, z); cyl(0.6, 0.6, 0.15, M.stone, x, y + 0.9, z, 16).rotation.x = Math.PI / 2; box(0.8, 0.8, 0.5, M.wood, x, y + 0.4, z); cyl(0.12, 0.12, 0.4, M.brass, x + 0.5, y + 1.0, z, 8); }
    if (id === 'dovecote') { const x = -40, z = 18, y = gy(x, z); cyl(0.1, 0.12, 4, M.woodDark, x, y + 2, z, 6); box(1.4, 1.0, 1.2, M.plaster, x, y + 4.5, z); const rf = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.8, 4), M.roof); rf.rotation.y = Math.PI / 4; rf.position.set(x, y + 5.4, z); grp.add(rf); for (let k = 0; k < 3; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: 0xe8e8ec })); d.position.set(x - 0.5 + k * 0.5, y + 5.05, z + 0.7); grp.add(d); } }
    if (id === 'cabinet') { const L = this.cottageLocal; const p = L(2.4, -2.7, 0); box(1.6, 1.0, 0.9, M.woodDark, p.x, p.y + 0.5, p.z, HUB.cottage.yaw); for (let k = 0; k < 5; k++) box(1.5, 0.02, 0.02, M.brass, p.x, p.y + 0.15 + k * 0.18, p.z + 0.46, HUB.cottage.yaw); }
    if (id === 'cistern') { const x = 1, z = 84, y = gy(x, z); cyl(1.2, 1.2, 0.3, M.stone, x, y + 0.15, z, 16); cyl(0.08, 0.1, 1.2, M.iron, x + 0.9, y + 0.6, z, 6); box(0.5, 0.06, 0.06, M.iron, x + 1.1, y + 1.2, z); }
    if (id === 'greenhouse') { const G = HUB.garden, y = gy(G.x, G.z); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI; const arc = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.06, 6, 24, Math.PI), M.iron); arc.position.set(G.x, y, G.z); arc.rotation.y = a; grp.add(arc); } const dome = new THREE.Mesh(new THREE.SphereGeometry(5.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.glass); dome.position.set(G.x, y, G.z); grp.add(dome); }
    if (id === 'chimes') { const x = 8, z = -14, y = gy(x, z); box(0.1, 2.4, 0.1, M.woodDark, x - 1, y + 1.2, z); box(0.1, 2.4, 0.1, M.woodDark, x + 1, y + 1.2, z); box(2.2, 0.1, 0.1, M.woodDark, x, y + 2.4, z); for (let k = 0; k < 8; k++) cyl(0.04, 0.04, 1.4 - k * 0.12, M.brass, x - 0.85 + k * 0.24, y + 2.35 - (1.4 - k * 0.12) / 2, z, 6); this.interactLate({ id: 'chimes', pos: V3(x, y + 1.2, z), radius: 2.4, label: () => 'Glockenspiel spielen', action: g => this.playChimes() }); }
    if (id === 'signal') { const x = 13, z = 94, y = gy(x, z); cyl(0.12, 0.16, 8, M.woodDark, x, y + 4, z, 6); for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), new THREE.MeshStandardMaterial({ color: [0xc03030, 0xf0e0a0, 0x3050a0, 0xf0f0f0][k], side: THREE.DoubleSide })); f.position.set(x + 0.5, y + 7.4 - k * 0.7, z); grp.add(f); } }
    void lights;
    this.upg[id] = grp;
    if (animate) { grp.scale.setScalar(0.01); const t0 = this.game.time; const grow = () => { const k = Math.min(1, (this.game.time - t0) / 1.2); grp.scale.setScalar(Math.max(0.01, 1 - Math.pow(1 - k, 3))); if (k >= 1) { const i = this.updaters.indexOf(grow); if (i >= 0) this.updaters.splice(i, 1); } }; this.updaters.push(grow); }
  }
  // Leuchtpunkte und Interaktionen, die nach dem Aufbau dazukommen (gebündelte Glows gibt es dann schon)
  glowLate(pos, size, color, op, grp) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); s.position.copy(pos); s.scale.setScalar(size); grp.add(s); }
  interactLate(def) { if (!this.interactables.some(i => i.id === def.id)) this.interact(def); }
  playChimes() {
    const g = this.game, S = g.save.data, found = Object.keys(S.constellations || {});
    if (!found.length) { g.audio.play('bell', { f: 523 }); g.toast('Das Glockenspiel klingt.', 'Es kennt noch kein Lied. Jedes Sternbild, das du nachts verbindest, bringt ihm eines bei.', 5); return; }
    const songs = (S.flags.songs ||= {});
    let i = 0, fresh = 0;
    for (const rid of found) {
      const P = PATTERNS[rid]; if (!P) continue;
      P.stars.forEach((st, k) => setTimeout(() => g.audio.play('chime', { n: (k * 3 + rid.charCodeAt(1)) % 8 }), (i++) * 260));
      i += 2;
      if (!songs[rid]) { songs[rid] = true; fresh++; }
    }
    if (fresh) { S.sand += 6 * fresh; setTimeout(() => g.toast('Ein Schwarm Glühfalter', `Er kreist um den Turm und lässt Schlafsand fallen (+${6 * fresh}).`, 6), i * 260); }
    else g.toast('Das Glockenspiel spielt.', `${found.length} ${found.length === 1 ? 'Lied' : 'Lieder'} aus den Sternbildern.`, 4);
    g.persist();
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
      this.marker({ id: 'beach_' + it.n, x: it.x, z: it.z, color: '#f0e6c8', name: def.name, when: () => !!this.G.upgrades.lanterns && !it.taken });
    }
    for (const sd of S.sand || []) { if (this.beachBuilt.has(sd.id)) continue; this.beachBuilt.add(sd.id); buildSand(this, { id: sd.id, x: sd.x, z: sd.z, amount: this.G.upgrades.rake ? 4 : 2 }); this.marker({ id: 'bs_' + sd.id, x: sd.x, z: sd.z, color: '#b0a0ff', name: 'Schlafsand', when: () => !!this.G.upgrades.lanterns && !this.save.sand?.[sd.id] }); }
  }

  // ---------------- Versunkenes Hotel: ein Tintenfleck im Meer, nahe dem Stegende ----------------
  buildInkStain() {
    const pe = this.pier.end, d = this.pier.dir, p = V3(pe.x + d.x * 4.5, 0, pe.z + d.z * 4.5);
    const mat = new THREE.MeshBasicMaterial({ color: 0x05060c, transparent: true, opacity: 0.85, depthWrite: false });
    const stain = this.dyn(this.mesh(new THREE.CircleGeometry(2.6, 24), mat, { shadow: false })); stain.rotation.x = -Math.PI / 2; stain.position.set(p.x, 0.12, p.z); stain.renderOrder = 4;
    this.updaters.push((dt, t) => { stain.position.y = this.game.ocean.heightAt(p.x, p.z, this.game.time) + 0.06; stain.scale.setScalar(1 + Math.sin(t * 0.7) * 0.04); mat.color.setHex(this.G.flags.hotel ? 0x2a6a8a : 0x05060c); });
    this.interact({ id: 'tintenfleck', pos: V3(p.x, 0.9, p.z), radius: 5.5, label: () => this.G.flags.hotel ? 'Zum versunkenen Hotel tauchen' : 'Ein Tintenfleck im Meer',
      action: gm => gm.finale.inkStain() });
    this.inkStain = p;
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
      if (rg.id === 'r4') {
        // Papierdünen und eine riesige Kompassnadel, weiß im Gegenlicht
        const pap = new THREE.MeshStandardMaterial({ color: 0x9a948a, roughness: 1, flatShading: true });
        for (let k = 0; k < 6; k++) { const d = new THREE.Mesh(new THREE.ConeGeometry(28 + (k % 3) * 8, 14 + (k % 2) * 6, 4), pap); d.position.set(x - 60 + k * 24, 10, z + (k % 2) * 10); d.rotation.y = k * 0.4; this.add(d); }
        const nd = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0).scale(3, 1.4, 30), new THREE.MeshStandardMaterial({ color: 0x8a3a2a, roughness: 0.6 })); nd.position.set(x + 20, 36, z); nd.rotation.y = 0.6; this.add(nd);
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(3, 5, 30, 8), pap); ped.position.set(x + 20, 18, z); this.add(ped);
      }
      if (rg.id === 'r5') {
        // Zimmer auf Inseln: Blöcke mit Dächern, dazwischen Treppen, darüber ein Wetterhahn
        const brick = new THREE.MeshStandardMaterial({ color: 0x4a3a40, roughness: 1 });
        for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(16, 12 + (k % 2) * 6, 12), brick); b.position.set(x - 60 + k * 30, 18 + (k % 2) * 5, z + (k % 2) * 12); this.add(b); const rf = new THREE.Mesh(new THREE.ConeGeometry(12, 8, 4), brick); rf.position.set(x - 60 + k * 30, 28 + (k % 2) * 8, z + (k % 2) * 12); rf.rotation.y = Math.PI / 4; this.add(rf); }
        for (let k = 0; k < 4; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(14, 1.5, 2), brick); st.position.set(x - 45 + k * 30, 22, z + 6); st.rotation.z = (k % 2 ? 0.25 : -0.25); this.add(st); }
        this.sprite(V3(x, 26, z + 12), 6, 0xffd890, 0.7);
      }
      if (rg.id === 'r7') {
        // eine lange Halle mit gewölbtem Glasdach, Gleise ins Meer, eine helle Tafel
        const pale = new THREE.MeshStandardMaterial({ color: 0x6a6458, roughness: 1 });
        const hall = new THREE.Mesh(new THREE.CylinderGeometry(22, 22, 90, 16, 1, false, 0, Math.PI), pale); hall.rotation.z = Math.PI / 2; hall.scale.set(1, 1, 0.55); hall.position.set(x, 14, z); this.add(hall);
        for (let k = 0; k < 3; k++) { const r = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 70), pale); r.position.set(x - 20 + k * 20, 2, z + 40); this.add(r); }
        this.sprite(V3(x - 40, 26, z), 6, 0xf0d060, 0.6);
      }
      if (rg.id === 'r8') {
        // ein riesiges, an einer Ecke umgeschlagenes Blatt Papier, darauf ein Berg aus Krümeln
        const pap = new THREE.MeshStandardMaterial({ color: 0x8a8880, roughness: 1, side: THREE.DoubleSide });
        const sh = new THREE.Mesh(new THREE.PlaneGeometry(160, 110), pap); sh.position.set(x, 30, z); sh.lookAt(0, 30, 0); sh.rotateX(-0.25); this.add(sh);
        const corner = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([V3(0, 0, 0), V3(40, 0, 0), V3(0, 40, 0)]), pap); corner.geometry.computeVertexNormals(); corner.position.set(x, 62, z); corner.lookAt(0, 70, 0); corner.rotateY(0.9); this.add(corner);
        const pile = new THREE.Mesh(new THREE.ConeGeometry(26, 30, 8), new THREE.MeshStandardMaterial({ color: 0x5a5450, roughness: 1, flatShading: true })); pile.position.set(x * 0.98, 18, z * 0.98); this.add(pile);
        this.sprite(V3(x * 0.97, 36, z * 0.97), 6, 0xffc040, 0.6);
      }
      if (rg.id === 'r6') {
        // flache Hallig mit kleinem Turm, darüber eine dunkle Wolkenbank, in der es wetterleuchtet
        const dark = new THREE.MeshStandardMaterial({ color: 0x2a3040, roughness: 1 });
        const tw = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.2, 26, 10), dark); tw.position.set(x + 8, 22, z); this.add(tw);
        const cl = new THREE.MeshStandardMaterial({ color: 0x1c2030, roughness: 1, emissive: 0x8090c0, emissiveIntensity: 0 });
        for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(22 + (k % 3) * 6, 0), cl); c.position.set(x - 60 + k * 24, 92 + (k % 2) * 10, z + (k % 3) * 8); c.scale.y = 0.45; this.add(c); }
        const beacon = this.sprite(V3(x + 8, 37, z), 7, 0xffe0a0, 0.0);
        this.updaters.push((dt, t) => { const f = Math.max(0, Math.sin(t * 0.7 + 1.3) - 0.95) * 20; cl.emissiveIntensity = f; beacon.material.opacity = this.G.shardsPlaced.r6 ? 0.7 : 0.15 + f * 0.04; });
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
    const n = Math.min(free.length, 2 + (nightIndex % 2) + (this.G.upgrades.rake ? 1 : 0));
    for (let k = 0; k < n && S.items.length < 4; k++) {
      const def = free.splice(Math.floor(r() * free.length), 1)[0];
      const [x, z] = this.beachSpots[(nightIndex + k) % this.beachSpots.length];
      S.items.push({ id: def.id, n: nightIndex * 10 + k, x: x + r.range(-1, 1), z: z + r.range(-1, 1) });
    }
    S.sand = [{ id: 'hs' + nightIndex, x: this.beachSpots[2][0] + 3, z: this.beachSpots[2][1] - 2 }];
    if (this.G.upgrades.greenhouse) { const plants = Object.values(this.G.regions).filter(r => r.seal).length; if (plants) { this.G.sand += plants * 3; this.greenToast = plants * 3; } }
    if (this.beachSpots && this.beachBuilt) this.refreshBeach();
    return true;
  }
}

export { REGION_DIRS };
