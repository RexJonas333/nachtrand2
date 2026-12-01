// Spielablauf: lädt die Welt, verbindet alle Systeme und führt die Hauptschleife.
import * as THREE from 'three';
import { DAY, DEBUG, TEST, SEED, VERSION, WORLD, PHYS } from './core/config.js';
import { clamp, smoothstep, lerp } from './core/math.js';
import { Input } from './core/input.js';
import { SaveStore, Settings, PRESETS, PRESET_ORDER, defaultSettings } from './core/save.js';
import { Pipeline } from './render/pipeline.js';
import { Atmosphere, skyUniforms } from './world/sky.js';
import { Heightfield } from './world/heightfield.js';
import { Terrain } from './world/terrain.js';
import { GrassLayer, makeFlowers, grassUniforms } from './world/grass.js';
import { Vegetation } from './world/vegetation.js';
import { Ocean, makePond, oceanUniforms } from './world/ocean.js';
import { Props } from './world/props.js';
import { Collision } from './world/collision.js';
import { LAYOUT } from './world/islandLayout.js';
import * as TX from './world/textures.js';
import { Player } from './actors/player.js';
import { CameraRig } from './actors/cameraRig.js';
import { Audio } from './audio/audio.js';
import { Hud } from './ui/hud.js';
import { MapView } from './ui/map.js';
import { Menus } from './ui/menus.js';
import { Debug } from './ui/debug.js';
import { generateIsland } from './worker/islandGen.js';

const $ = id => document.getElementById(id);

export class Game {
  constructor() {
    this.canvas = $('c');
    this.settings = new Settings();
    this.save = new SaveStore();
    this.input = new Input(this.canvas);
    this.audio = new Audio(this.settings);
    this.state = 'loading';
    this.time = 0;
    this.hour = DAY.startHour;
    this.timeScale = 1;
    this.windVec = new THREE.Vector2(1, 0.3);
    this.autoQ = { acc: 0, slow: 0, cooldown: 10 };
    this.saveTimer = 0;
    this.revealTimer = 0;
  }

  // ---------------------------------------------------------------- Laden
  async boot(progress) {
    progress(0.02, 'Leinwand wird gespannt …');
    this.pipeline = new Pipeline(this.canvas);
    const r = this.pipeline.renderer;
    if (!r.capabilities.isWebGL2) throw new Error('WebGL 2 wird benötigt.');
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 5000);
    this.camera.position.set(0, 60, 260);
    this.pipeline.init(this.scene, this.camera);

    // Insel im Worker erzeugen (Rückfall: Hauptthread)
    const data = await this.generate(progress);
    this.islandData = data;
    progress(0.52, 'Texturen werden gemalt …');
    await frame();
    const terr = TX.makeTerrainTextures(SEED);
    this.tex = {
      ...terr, leaves: TX.makeLeafAtlas(), flowers: TX.makeFlowerAtlas(), bark: TX.makeBarkTexture(), birch: TX.makeBarkTexture(43, true),
      water: TX.makeWaterNormals(), linen: TX.makeLinenTexture(), face: TX.makeCompassFace(), wood: TX.makeWoodTexture(),
    };
    TX.applyAnisotropy([terr.grass, terr.rock, terr.sand, terr.path, this.tex.wood], r);
    this.hf = new Heightfield(data);
    this.hfUniforms = { uHeightTex: { value: this.hf.texture }, uWorldHalf: { value: WORLD.half } };

    progress(0.58, 'Himmel wird aufgehängt …');
    await frame();
    this.atmos = new Atmosphere(this.scene, r);
    this.ocean = new Ocean(this.scene, this.hfUniforms, this.tex.water);
    this.pond = makePond(this.scene, LAYOUT.pond.x, LAYOUT.pond.z, LAYOUT.pond.level, LAYOUT.pond.r, this.hfUniforms);

    this.terrain = new Terrain(this.scene, this.hf, terr);
    let k = 0;
    for (const _ of this.terrain.buildAll()) { if (++k % 6 === 0) { progress(0.6 + 0.2 * k / this.terrain.chunks.length, 'Gelände wird modelliert …'); await frame(); } }

    progress(0.82, 'Wald wächst …');
    await frame();
    this.vegetation = new Vegetation(this.scene, data, this.tex);
    this.grass = new GrassLayer(this.scene, this.hfUniforms, { count: 180000, size: 54, name: 'grass_near' });
    this.grassFar = new GrassLayer(this.scene, this.hfUniforms, { count: 50000, size: 180, minDist: 24, bladeW: 0.13, bladeH: 0.5, segments: 3, name: 'grass_far' });
    this.flowers = makeFlowers(this.scene, data.flowers, this.tex.flowers);
    this.pipeline.noAO.push(this.grass.mesh, this.grassFar.mesh, this.flowers, this.ocean.mesh, this.pond, this.atmos.dome, ...this.vegetation.meshes.filter(m => m.name.includes('leaves') || m.name === 'bushes'));

    progress(0.9, 'Treibgut wird angespült …');
    await frame();
    this.collision = new Collision(this.hf);
    this.props = new Props(this);
    this.collision.add(this.vegetation.colliders);
    this.collision.add(this.props.colliders);
    this.player = new Player(this);
    this.cameraRig = new CameraRig(this, this.camera);
    this.hud = new Hud();
    this.map = new MapView(this);
    this.menus = new Menus(this);
    this.debug = new Debug(this);
    this.applySettings();

    progress(0.95, 'Shader werden vorbereitet …');
    await frame();
    // Einmal alles kompilieren, damit es im Spiel nicht ruckelt
    this.player.place(LAYOUT.pier.x, this.props.pierEnd.z - 3, Math.PI);
    this.updateWorld(0.016);
    try { await r.compileAsync(this.scene, this.camera); } catch { r.compile(this.scene, this.camera); }
    this.pipeline.render(0.016, 0);
    this.bindInput();
    addEventListener('resize', () => this.pipeline.resize());
    progress(1, 'Bereit.');
    window.__nr2 = this;
  }

  generate(progress) {
    return new Promise((resolve, reject) => {
      let worker;
      try { worker = new Worker(new URL('./worker/terrainWorker.js', import.meta.url), { type: 'module' }); }
      catch (e) { console.warn('Worker nicht möglich, erzeuge im Hauptthread', e); resolve(generateIsland(SEED, progress)); return; }
      const t0 = performance.now();
      worker.onmessage = e => {
        const m = e.data;
        if (m.type === 'progress') progress(0.05 + m.p * 0.45, m.msg);
        if (m.type === 'done') { worker.terminate(); console.info(`Insel erzeugt in ${Math.round(performance.now() - t0)} ms`); resolve(m.data); }
        if (m.type === 'error') { worker.terminate(); reject(new Error(m.message)); }
      };
      worker.onerror = e => { worker.terminate(); console.warn('Worker-Fehler, Rückfall', e.message); resolve(generateIsland(SEED, progress)); };
      worker.postMessage({ seed: SEED });
    });
  }

  // ---------------------------------------------------------------- Einstellungen
  applySettings() {
    const s = this.settings.data, p = this.settings.preset;
    this.pipeline.apply(p, s);
    this.atmos.shadowsOn = p.shadows;
    this.atmos.setShadowQuality(p.shadowSize, p.shadowSize >= 4096 ? 90 : 70);
    this.atmos.envEnabled = p.env;
    if (p.env) this.atmos.envHour = -99;
    this.vegetation.setShadows(p.shadows);
    this.grass.setCount(p.grass);
    this.grassFar.setCount(p.grassFar);
    this.terrain.setLodScale(p.lod);
    this.cameraRig.fovBase = s.fov;
    this.cameraRig.sens = s.sensitivity;
    this.cameraRig.invertY = s.invertY;
    this.audio.applyVolumes();
    document.documentElement.style.setProperty('--ui-scale', s.uiScale);
    document.body.classList.toggle('reduce-motion', !!s.reduceMotion);
    this.debug.togglePerf(!!s.showFps);
    this.settings.write();
  }
  resetSettings() { this.settings.data = defaultSettings(); this.applySettings(); }

  // ---------------------------------------------------------------- Ablauf
  showTitle() {
    this.state = 'title';
    this.hud.show(false);
    this.menus.showTitle();
    this.input.unlock();
    // Kamerafahrt um die Insel als Hintergrund
    this.titleT = 0;
  }

  startGame(fresh) {
    if (fresh || !this.save.load()) this.save.reset();
    const S = this.save.data;
    this.menus.hideTitle();
    this.map.load(S.reveal);
    for (const id of Object.keys(S.beacons)) this.props.setBeaconLit(id, true);
    for (const id of Object.keys(S.flotsam)) this.props.setFlotsamTaken(id);
    if (S.hour != null) this.hour = S.hour;
    this.state = 'play';
    this.hud.show(true);
    if (S.pos) {
      this.player.place(S.pos[0], S.pos[2], S.pos[3]);
      this.cameraRig.yaw = S.pos[3] + 0; this.cameraRig.target.copy(this.player.position);
      this.hud.toast('Probeinsel', 'Die Karte liegt noch da, wo du sie gelassen hast.');
    } else {
      // Neues Spiel: Ankunft am Steg, Blick zur Insel
      this.hour = DAY.startHour;
      this.player.place(LAYOUT.pier.x, this.props.pierEnd.z - 4, Math.PI);
      this.cameraRig.yaw = Math.PI; this.cameraRig.pitch = 0.12;
      this.player.frozen = true;
      this.introFlight(() => {
        this.player.frozen = false;
        this.say('', ['Ein Archipel aus Erinnerungen, auf einem Meer aus Tinte.', 'Was du vermisst, bleibt. Was du nicht vermisst, verschiebt sich, sobald du wegsiehst.', 'Dies ist die Probeinsel. Zeichne sie.'], { gap: 4.2 });
        setTimeout(() => this.hud.toast('W A S D gehen · Leertaste springen · E benutzen · M Karte', 'Esc für Menü und Steuerung', 7), 13500);
      });
      this.persist();
    }
    if (!TEST) this.input.lock();
  }

  toTitle() { this.menus.close(); this.closePanels(); this.showTitle(); }
  pause() { if (this.state !== 'play') return; this.state = 'paused'; this.input.unlock(); this.menus.showPause(); }
  resume() { this.menus.close(); this.closePanels(); this.state = 'play'; if (!TEST) this.input.lock(); }

  closePanels() {
    this.map.show(false); this.menus.hideJournal(); this.menus.hideBugReport(); this.menus.cancelChoice();
    if (this.state === 'panel') { this.state = 'play'; if (!TEST) this.input.lock(); }
  }
  openPanel() { this.state = 'panel'; this.input.unlock(); }
  toggleMap(force) {
    const on = force ?? !this.map.open;
    if (on) { this.openPanel(); this.save.data.reveal = this.map.serialize(); this.map.show(true); this.audio.play('paper'); }
    else this.closePanels();
  }

  bindInput() {
    this.input.onKey(code => {
      if (code === 'F3') { this.settings.data.showFps = !this.settings.data.showFps; this.debug.togglePerf(this.settings.data.showFps); this.settings.write(); return; }
      if (code === 'F9') { this.debug.toggle(); return; }
      if (this.state === 'loading' || this.state === 'title') return;
      if (code === 'F8') { this.openPanel(); this.menus.showBugReport(this.bugReport()); return; }
      if (code === 'Escape') {
        if (this.state === 'panel') return this.closePanels();
        if (this.state === 'paused') return this.resume();
        if (this.state === 'play') return this.pause();
        return;
      }
      if (this.state === 'panel') {
        if (code === 'KeyM' && this.map.open) this.closePanels();
        if (code === 'KeyJ' && !this.menus.journal.classList.contains('hidden')) this.closePanels();
        return;
      }
      if (this.state !== 'play' || this.player.frozen) return;
      if (code === 'KeyM') this.toggleMap(true);
      if (code === 'KeyJ') { this.openPanel(); this.menus.showJournal(); }
      if (code === 'KeyH') this.horn();
      if (code === 'KeyV') { this.cameraRig.toggleView(); this.hud.setFP(this.cameraRig.fp); }
      if (code === 'KeyE') this.interact();
      if (code === 'KeyF') this.hud.toast('Noch kein Werkzeug.', 'Das erste Werkzeug, das Messfernrohr, gibt es auf der Leuchtturm-Insel.');
    });
    this.canvas.addEventListener('click', () => { if (this.state === 'play') this.input.lock(); this.audio.start(); });
    document.addEventListener('pointerlockchange', () => {
      // Lock verloren (z. B. Esc im Browser) -> Pause anbieten
      if (!this.input.locked && this.state === 'play' && !TEST && !this.player.frozen) this.pause();
    });
  }

  // ---------------------------------------------------------------- Hauptschleife
  start() {
    let last = performance.now();
    const loop = now => {
      requestAnimationFrame(loop);
      let dt = (now - last) / 1000; last = now;
      if (dt > 0.1) dt = 0.1;
      try { this.tick(dt); } catch (e) { showError(e); throw e; }
    };
    requestAnimationFrame(loop);
  }

  tick(dt) {
    this.time += dt;
    const playing = this.state === 'play';
    if (this.state !== 'paused' && this.state !== 'panel') {
      this.hour = (this.hour + dt * 24 / (this.settings.data.dayMinutes * 60) * this.timeScale) % 24;
    }
    const inp = this.input.state();
    if (playing) {
      if (this.input.locked || TEST) {
        this.cameraRig.look(this.input.mouseDX, this.input.mouseDY);
        if (this.input.wheel) this.cameraRig.zoom(this.input.wheel * 0.8);
      }
      if (inp.lookX || inp.lookY) this.cameraRig.look(inp.lookX * 900 * dt, inp.lookY * 700 * dt);
      this.player.update(dt, inp, this.cameraRig.yaw);
      this.save.data.playTime += dt;
      this.revealTimer += dt;
      if (this.revealTimer > 0.5) { this.revealTimer = 0; this.map.revealAt(this.player.position.x, this.player.position.z, 30); }
      this.saveTimer += dt;
      if (this.saveTimer > 30) { this.saveTimer = 0; this.persist(); }
      this.updateInteract();
    }
    if (this.state === 'title') this.titleCamera(dt);
    else this.cameraRig.update(dt, this.player);
    this.updateWorld(dt);
    this.hud.update(dt, {
      camYaw: this.cameraRig.yaw, markers: this.compassMarkers(), stamina: this.player.stamina, staminaMax: PHYS.staminaMax,
      climbing: this.player.mode === 'climb', clock: this.clockText(),
    });
    this.pipeline.render(dt, this.time);
    this.debug.tick(dt);
    this.autoQuality(dt);
    this.input.endFrame();
  }

  updateWorld(dt) {
    const cam = this.camera.position, p = this.player.position;
    // Wind dreht langsam, Böen
    const wa = this.time * 0.02;
    const gust = 0.7 + 0.3 * Math.sin(this.time * 0.37) * Math.sin(this.time * 0.11);
    this.windVec.set(Math.cos(wa) * gust, Math.sin(wa) * 0.6 * gust);
    grassUniforms.uTime.value = this.time;
    grassUniforms.uWindDir.value.set(Math.cos(wa), Math.sin(wa) * 0.6).normalize();
    grassUniforms.uWindStrength.value = gust * 1.3;
    grassUniforms.uCenter.value.set(cam.x, cam.z);
    grassUniforms.uPlayer.value.copy(p);
    skyUniforms.uWind.value.set(Math.cos(wa), Math.sin(wa));
    this.atmos.update(this.hour, dt, this.time, this.state === 'title' ? cam : p);
    this.atmos.dome.position.copy(cam);
    this.ocean.update(this.time, cam);
    this.terrain.update(cam);
    this.props.update(dt, this.time, this.camera, this.player);
    oceanUniforms.uInkGlow.value = 0.04 * (Object.keys(this.save.data.beacons).length);
    // Belichtung: nachts heller (das Auge gewöhnt sich), mittags etwas zurück
    const st = this.atmos.state;
    this.pipeline.renderer.toneMappingExposure = lerp(1.0, 2.4, st.night) - 0.12 * st.day;
    this.pipeline.finish.uniforms.uInk.value = 0.18 + st.night * 0.25;
    this.pipeline.finish.uniforms.uVignette.value = 0.28 + st.night * 0.2;
    this.pipeline.bloom.strength = 0.28 + st.night * 0.35;
    // Klang
    const r = Math.hypot(p.x, p.z);
    const fr = Math.hypot(p.x - LAYOUT.forest.x, p.z - LAYOUT.forest.z);
    this.audio.update(dt, { wind: gust, sea: clamp(1 - Math.max(0, WORLD.islandRadius - r) / 90, 0.08, 1), night: st.night, forest: smoothstep(LAYOUT.forest.r, 20, fr), height: p.y });
  }

  // Titelbild: langsamer Flug um die Insel
  titleCamera(dt) {
    this.titleT += dt;
    const a = this.titleT * 0.03 + 2.2;
    const R = 230, cam = this.camera;
    cam.position.set(Math.cos(a) * R, 46 + Math.sin(this.titleT * 0.1) * 6, Math.sin(a) * R);
    cam.lookAt(Math.cos(a + 0.6) * 40, 14, Math.sin(a + 0.6) * 40);
    if (cam.fov !== 55) { cam.fov = 55; cam.updateProjectionMatrix(); }
  }

  introFlight(done) {
    const p = this.player.position.clone();
    const from = new THREE.Vector3(p.x + 40, 26, p.z + 70), to = new THREE.Vector3(p.x + 2.5, p.y + 2.4, p.z + 6);
    this.cameraRig.play(7, k => {
      const e = k * k * (3 - 2 * k);
      return { pos: from.clone().lerp(to, e), look: new THREE.Vector3(p.x, p.y + 1.5 + (1 - e) * 6, p.z - 30 * (1 - e)) };
    }, () => { this.cameraRig.target.set(p.x, p.y + 1.5, p.z); this.cameraRig.curDist = 5; done && done(); });
  }

  // ---------------------------------------------------------------- Interaktion
  updateInteract() {
    const p = this.player.position;
    const fwd = new THREE.Vector3(Math.sin(this.player.yaw), 0, Math.cos(this.player.yaw));
    const cf = this.cameraRig.forward();
    let best = null, bestScore = 1e9;
    for (const it of this.props.interactables) {
      if (it.enabled && !it.enabled()) continue;
      const pos = it.posFn ? it.posFn() : it.pos;
      const d = Math.hypot(pos.x - p.x, pos.z - p.z);
      if (d > it.radius || Math.abs(pos.y - (p.y + 1)) > 3) continue;
      const dir = new THREE.Vector3(pos.x - p.x, 0, pos.z - p.z).normalize();
      const facing = Math.max(dir.dot(fwd), dir.dot(cf));
      if (facing < -0.2 && d > 1.2) continue;
      const score = d - facing * 1.5;
      if (score < bestScore) { bestScore = score; best = it; }
    }
    this.focus = best;
    this.hud.prompt(best && !this.player.frozen ? best.label() : '');
  }
  interact() { if (this.focus && !this.player.frozen) this.focus.action(this); }

  say(speaker, lines, { voice = 'mid', gap = 3.4 } = {}) {
    lines.forEach((l, i) => setTimeout(() => {
      if (this.settings.data.subtitles || !speaker) this.hud.subtitle(speaker, l, gap - 0.2, this.settings.data.subtitleBg);
      if (speaker) this.audio.play('voice', { text: l, voice });
    }, i * gap * 1000));
  }
  toast(a, b) { this.hud.toast(a, b); }

  lightBeacon(id, silent = false) {
    const b = this.props.beacons.find(b => b.id === id);
    if (!b || b.lit) return;
    this.props.setBeaconLit(id, true);
    this.save.data.beacons[id] = true;
    this.map.revealAt(b.x, b.z, 45);
    if (!silent) {
      this.audio.play('beacon');
      this.hud.toast(`${b.name} brennt`, 'Von jedem entzündeten Feuer aus kannst du hierher reisen.');
      this.cameraRig.shake(0.15);
    }
    this.persist();
  }

  async fastTravelMenu(fromId) {
    const S = this.save.data;
    const opts = [{ label: 'Steg', id: 'steg' }, ...this.props.beacons.filter(b => b.id !== fromId).map(b => ({ label: b.name + (S.beacons[b.id] ? '' : ' (noch nicht entzündet)'), id: b.id, disabled: !S.beacons[b.id] }))];
    this.openPanel();
    const pick = await this.menus.choice('Schnellreise', 'Ein entzündetes Feuer kennt den Weg zu allen anderen.', opts);
    this.closePanels();
    if (!pick || pick.disabled) return;
    this.audio.play('travel');
    if (pick.id === 'steg') this.teleport(this.props.pierStart.x, this.props.pierStart.z + 2, 0, 'Steg');
    else { const b = this.props.beacons.find(b => b.id === pick.id); this.teleport(b.x + 2.2, b.z + 2.2, Math.PI * 0.75, b.name); }
  }

  teleport(x, z, yaw, name) {
    const fade = $('fade');
    fade.classList.add('on');
    this.player.frozen = true;
    setTimeout(() => {
      this.player.place(x, z, yaw);
      this.cameraRig.yaw = yaw; this.cameraRig.target.copy(this.player.position).y += 1.5;
      fade.classList.remove('on');
      this.player.frozen = false;
      if (name) this.hud.toast(name);
    }, 700);
  }

  horn() {
    this.audio.play('travel');
    const first = !this.save.data.flags.hornUsed;
    this.save.data.flags.hornUsed = true;
    this.teleport(this.props.pierStart.x, this.props.pierStart.z + 4, 0, first ? 'Das Muschelhorn ruft dich zum Steg zurück.' : 'Steg');
  }

  inkFall() {
    if (this.player.frozen) return;
    this.audio.play('ink');
    this.save.data.flags.inkFalls = (this.save.data.flags.inkFalls || 0) + 1;
    const s = this.player.lastSafe;
    const first = this.save.data.flags.inkFalls === 1;
    this.teleport(s.x, s.z, this.player.yaw, first ? 'Die Tinte gibt dich zurück.' : '');
  }

  collectFlotsam(id, silent = false) {
    const f = LAYOUT.flotsam.find(f => f.id === id);
    if (!f || this.save.data.flotsam[id]) return;
    this.save.data.flotsam[id] = Math.round(this.save.data.playTime);
    this.props.setFlotsamTaken(id);
    if (!silent) {
      this.audio.play('pickup');
      const n = Object.keys(this.save.data.flotsam).length;
      this.hud.toast(f.name, `${f.text}  (${n} / ${LAYOUT.flotsam.length})`, 6);
      if (n === LAYOUT.flotsam.length) setTimeout(() => this.hud.toast('Alles Treibgut gefunden.', 'Auf der Leuchtturm-Insel wird es einen Strand geben, an dem jede Nacht Neues anlandet.', 7), 6500);
    }
    this.persist();
  }

  survey(id, pos) {
    const S = this.save.data;
    const first = !S.surveyed[id];
    this.player.frozen = true;
    this.hud.prompt('');
    this.audio.play('survey');
    const c = pos.clone().add(new THREE.Vector3(0, 2, 0));
    let revealR = 30;
    this.cameraRig.play(first ? 8 : 5, (k) => {
      const a = this.cameraRig.yaw + k * Math.PI * 2;
      const height = 2.2 + Math.sin(k * Math.PI) * 26;
      const rad = 4 + Math.sin(k * Math.PI) * 30;
      if (first) { const r = 30 + k * 190; if (r > revealR + 6) { revealR = r; this.map.revealAt(pos.x, pos.z, r); } }
      return { pos: new THREE.Vector3(c.x - Math.sin(a) * rad, c.y + height, c.z - Math.cos(a) * rad), look: new THREE.Vector3(c.x + Math.sin(a) * 60, c.y - 10 - Math.sin(k * Math.PI) * 10, c.z + Math.cos(a) * 60) };
    }, () => {
      this.player.frozen = false;
      if (first) {
        S.surveyed[id] = true;
        S.reveal = this.map.serialize();
        this.persist();
        this.hud.toast('Die Insel ist vermessen.', 'Öffne die Karte mit M. Was gezeichnet ist, bleibt, wo es ist.', 6);
      }
    });
  }

  compassMarkers() {
    const p = this.player.position, S = this.save.data, out = [];
    const add = (id, x, z, color, name, dim) => out.push({ id, bearing: Hud_bearing(x - p.x, z - p.z), color, name, dim });
    const ps = this.props.pierStart;
    add('steg', ps.x, ps.z, '#7fb6e0', 'Steg');
    for (const b of this.props.beacons) if (S.beacons[b.id] || this.map.isRevealed(b.x, b.z)) add(b.id, b.x, b.z, S.beacons[b.id] ? '#ff9a40' : '#a89f8c', b.name, !S.beacons[b.id]);
    const sp = this.props.surveyPos;
    if (!S.surveyed.huegel) add('survey', sp.x, sp.z, '#d8b97a', 'Vermessungspunkt');
    return out;
  }

  clockText() {
    const h = Math.floor(this.hour), m = Math.floor((this.hour - h) * 60);
    const part = this.hour < 5 ? 'Nacht' : this.hour < 8 ? 'Morgen' : this.hour < 12 ? 'Vormittag' : this.hour < 17 ? 'Nachmittag' : this.hour < 21 ? 'Abend' : 'Nacht';
    return `${part} · ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  persist() {
    if (this.state === 'title' || !this.player) return;
    const S = this.save.data, p = this.player;
    const pos = p.onGround ? p.position : p.lastSafe;
    S.pos = [pos.x, pos.y, pos.z, p.yaw];
    S.hour = this.hour;
    S.reveal = this.map.serialize();
    this.save.write();
  }

  // Leistung: Stufe automatisch senken, wenn es dauerhaft ruckelt
  autoQuality(dt) {
    const s = this.settings.data, A = this.autoQ;
    if (!s.autoQuality || this.state !== 'play' || TEST) return;
    A.cooldown -= dt;
    if (A.cooldown > 0) return;
    if (this.debug.fps < 42) A.slow += dt; else A.slow = Math.max(0, A.slow - dt * 2);
    if (A.slow > 6) {
      const i = PRESET_ORDER.indexOf(s.preset);
      if (i > 0) {
        s.preset = PRESET_ORDER[i - 1];
        this.applySettings();
        this.hud.toast(`Qualität angepasst: ${PRESETS[s.preset].label}`, 'Abschalten in den Einstellungen unter Grafik.');
      }
      A.slow = 0; A.cooldown = 20;
    }
  }

  bugReport() {
    const r = this.pipeline.renderer, gl = r.getContext();
    let gpu = 'unbekannt';
    try { const ext = gl.getExtension('WEBGL_debug_renderer_info'); if (ext) gpu = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL); } catch { /* egal */ }
    const p = this.player.position;
    return [
      `Version: ${VERSION}`, `Zeit: ${new Date().toISOString()}`, `Browser: ${navigator.userAgent}`, `Grafik: ${gpu}`,
      `Auflösung: ${innerWidth}×${innerHeight} @ ${this.pipeline.pixelRatio.toFixed(2)}`,
      `Qualität: ${this.settings.data.preset} (auto ${this.settings.data.autoQuality})`,
      `Bildrate: ${this.debug.fps.toFixed(0)} fps, ${this.debug.ms.toFixed(1)} ms, Draw Calls ${this.pipeline.stats.draws}, Dreiecke ${this.pipeline.stats.tris}`,
      `Ort: ${p.x.toFixed(2)} ${p.y.toFixed(2)} ${p.z.toFixed(2)} Blick ${this.player.yaw.toFixed(2)} Modus ${this.player.mode}`,
      `Uhrzeit im Spiel: ${this.clockText()}`,
      `Spielstand: ${JSON.stringify({ ...this.save.data, reveal: '…' })}`,
    ].join('\n');
  }
}

function Hud_bearing(dx, dz) { let b = Math.atan2(dx, -dz) * 180 / Math.PI; return (b + 360) % 360; }
const frame = () => new Promise(r => requestAnimationFrame(() => r()));

export function showError(e) {
  const el = $('error');
  el.classList.remove('hidden');
  el.innerHTML = `<div>Die Tinte ist ausgelaufen. Ein Fehler hat das Spiel angehalten.<br>Drücke F5 zum Neuladen. Wenn es wieder passiert, schick mir bitte diesen Text:<pre>${String(e && e.stack || e).replace(/</g, '&lt;')}</pre></div>`;
}
