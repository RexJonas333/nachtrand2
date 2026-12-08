// Spielablauf: lädt Regionen, verbindet alle Systeme und führt die Hauptschleife.
import * as THREE from 'three';
import { DAY, TEST, VERSION, WORLD, PHYS, STORAGE } from './core/config.js';
import { clamp, smoothstep, lerp, dampAngle, damp } from './core/math.js';
import { Input } from './core/input.js';
import { SaveStore, Settings, PRESETS, PRESET_ORDER, defaultSettings } from './core/save.js';
import { Pipeline } from './render/pipeline.js';
import { Atmosphere, skyUniforms } from './world/sky.js';
import { GrassLayer, grassUniforms } from './world/grass.js';
import { Ocean, oceanUniforms } from './world/ocean.js';
import * as TX from './world/textures.js';
import { Player } from './actors/player.js';
import { CameraRig } from './actors/cameraRig.js';
import { Audio } from './audio/audio.js';
import { Hud } from './ui/hud.js';
import { MapView } from './ui/map.js';
import { Menus } from './ui/menus.js';
import { Debug } from './ui/debug.js';
import { Stars, PATTERNS } from './ui/stars.js';
import { Dialogue } from './systems/dialogue.js';
import { Quests } from './systems/quests.js';
import { Cartography } from './systems/cartography.js';
import { WINDS } from './systems/sheets.js';
import { Hub } from './regions/hub.js';
import { Wascheleinen } from './regions/r1.js';
import { Hafenstadt } from './regions/r2.js';
import { Tanzwald } from './regions/r3.js';
import { Rhythm } from './systems/rhythm.js';
import { Stamps } from './systems/stamp.js';
import { Papierwueste } from './regions/r4.js';
import { HausAmDeich } from './regions/r5.js';
import { Sturmnacht } from './regions/r6.js';
import { Wartezimmer } from './regions/r7.js';
import { Unterseite } from './regions/r8.js';
import { Lampenraum, EchteWelt, Hotel } from './regions/scenes.js';
import { Finale } from './systems/finale.js';
import { PadNav } from './ui/padnav.js';
import { PhotoMode } from './systems/photo.js';
import { NewGamePlus } from './systems/ngplus.js';
import { resetSeasonLook } from './world/season.js';
import { lanternUniforms } from './world/lantern.js';
import { Boat } from './systems/boat.js';
import { Rain } from './world/rain.js';
import { makeFerry } from './regions/kit.js';
import { DIALOGUES } from './data/dialogues.js';
import { LETTERS, MEMORIES, TRACES, DECISIONS, HINTS, SHEETS, UPGRADES, LANTERN_SECRETS, THREAD_SECRETS, ERASER_SECRETS } from './data/texts.js';

const $ = id => document.getElementById(id);
// Namen der Leuchtfeuer je Region (für den Signalmast, ohne die Region zu laden)
const BEACON_NAMES = {
  hub: { hubfeuer: 'Gartenfeuer' },
  r1: { huegel: 'Hügelfeuer', muehle: 'Mühlenfeuer', hof: 'Hoffeuer', feld: 'Feldfeuer' }, r2: { tor: 'Torfeuer', speicher: 'Speicherfeuer', kran: 'Kranfeuer', markt: 'Marktfeuer' }, r3: { allee: 'Alleefeuer', lichtung: 'Lichtungsfeuer', moor: 'Moorfeuer', mammut: 'Mammutfeuer' },
  r4: { lager: 'Lagerfeuer', canyon: 'Canyonfeuer', nadel: 'Nadelfeuer', oase: 'Oasenfeuer' },
  r5: { deich: 'Deichfeuer', herd: 'Herdfeuer', kamin: 'Kaminfeuer', dach: 'Dachfeuer' },
  r6: { wrack: 'Wrackfeuer', ufer: 'Uferfeuer', warft: 'Warftfeuer', grund: 'Grundfeuer' },
  r7: { halle: 'Hallenfeuer', flur: 'Flurfeuer', saal: 'Saalfeuer', garten: 'Gartenfeuer' },
  r8: { steg: 'Stegfeuer', riss: 'Rissfeuer', ufer: 'Uferfeuer', kante: 'Kantenfeuer' },
};
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const REGIONS = {
  hub: { name: 'Leuchtturm-Insel', make: g => new Hub(g) },
  r1: { name: 'Wäscheleinen-Weiden', make: g => new Wascheleinen(g) },
  r2: { name: 'Hafenstadt bei Ebbe', make: g => new Hafenstadt(g), open: g => !!g.save.data.shardsPlaced.r1, atmos: { fogMul: 1.9, timeScale: 0.35, rain: true } },
  r3: { name: 'Tanzwald', make: g => new Tanzwald(g), open: g => !!g.save.data.shardsPlaced.r2, atmos: { fogMul: 1.25, timeScale: 0.25 } },
  r4: { name: 'Papierwüste', make: g => new Papierwueste(g), open: g => !!g.save.data.shardsPlaced.r3, atmos: { fogMul: 0.45, timeScale: 0.2, heat: 1 } },
  r5: { name: 'Haus am Deich', make: g => new HausAmDeich(g), open: g => !!g.save.data.shardsPlaced.r4, atmos: { fogMul: 0.9, timeScale: 0 } },
  r6: { name: 'Sturmnacht', make: g => new Sturmnacht(g), open: g => !!g.save.data.shardsPlaced.r5, atmos: { fogMul: 1.0, timeScale: 0, rain: true } },
  r7: { name: 'Wartezimmer', make: g => new Wartezimmer(g), open: g => !!g.save.data.shardsPlaced.r5 && !!g.save.data.shardsPlaced.r6, atmos: { fogMul: 0.8, timeScale: 0 } },
  r8: { name: 'Unterseite der Karte', make: g => new Unterseite(g), open: g => !!g.save.data.shardsPlaced.r7, atmos: { fogMul: 0.7, timeScale: 0 } },
  // Szenen des Finales: nicht über die Fähre erreichbar, nie als Spielstand-Ort gespeichert
  lampe: { name: 'Lampenraum', make: g => new Lampenraum(g), open: () => false, scene: true, atmos: { fogMul: 0.6, timeScale: 0 } },
  welt: { name: 'Haus Abendrot, Zimmer 12', make: g => new EchteWelt(g), open: () => false, scene: true, atmos: { fogMul: 0, timeScale: 0 } },
  hotel: { name: 'Hotel Nachtrand', make: g => new Hotel(g), open: () => false, scene: true, atmos: { fogMul: 2.2, timeScale: 0 } },
};

export class Game {
  constructor() {
    this.canvas = $('c');
    this.settings = new Settings();
    this.save = new SaveStore();
    this.input = new Input(this.canvas);
    this.audio = new Audio(this.settings);
    this.rhythm = new Rhythm(this);
    this.stamps = new Stamps(this);
    this.rhythm.onBeat(info => { if (this.region?.id === 'r3') this.audio.waltzBeat(info, this.region.save.band, this.rhythm.spb); });
    this.state = 'loading';
    this.time = 0;
    this.hour = DAY.startHour;
    this.timeScale = 1;
    this.windVec = new THREE.Vector2(1, 0.3);
    this.windDir = new THREE.Vector2(1, 0);
    this.windStrength = 1;
    this.autoQ = { acc: 0, slow: 0, cooldown: 10 };
    this.saveTimer = 0; this.revealTimer = 0;
    this.region = null;
    this.carry = null;
  }

  // ================================================================ Laden
  async boot(progress) {
    progress(0.02, 'Leinwand wird gespannt …');
    this.pipeline = new Pipeline(this.canvas);
    const r = this.pipeline.renderer;
    if (!r.capabilities.isWebGL2) throw new Error('WebGL 2 wird benötigt.');
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 5000);
    this.camera.position.set(0, 60, 260);
    this.pipeline.init(this.scene, this.camera);
    progress(0.05, 'Texturen werden gemalt …');
    await frame();
    const terr = TX.makeTerrainTextures(1931);
    this.tex = {
      ...terr, leaves: TX.makeLeafAtlas(), flowers: TX.makeFlowerAtlas(), bark: TX.makeBarkTexture(), birch: TX.makeBarkTexture(43, true),
      water: TX.makeWaterNormals(), linen: TX.makeLinenTexture(), face: TX.makeCompassFace(), wood: TX.makeWoodTexture(),
    };
    TX.applyAnisotropy([terr.grass, terr.rock, terr.sand, terr.path, this.tex.wood], r);
    this.hfUniforms = { uHeightTex: { value: null }, uWorldHalf: { value: WORLD.half } };
    this.atmos = new Atmosphere(this.scene, r);
    this.ocean = new Ocean(this.scene, this.hfUniforms, this.tex.water);
    this.grass = new GrassLayer(this.scene, this.hfUniforms, { count: 180000, size: 54, name: 'grass_near' });
    this.grassFar = new GrassLayer(this.scene, this.hfUniforms, { count: 50000, size: 180, minDist: 24, bladeW: 0.13, bladeH: 0.5, segments: 3, name: 'grass_far' });
    this.wheat = new GrassLayer(this.scene, this.hfUniforms, { count: 70000, size: 70, bladeW: 0.035, bladeH: 1.05, segments: 4, name: 'wheat', wheat: true });
    this.lights = [];
    for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffa050, 0, 20, 1.6); l.position.set(0, -50, 0); this.scene.add(l); this.lights.push(l); }
    // Henriks Laterne: eigenes Punktlicht, folgt der Hand
    this.lanternLight = new THREE.PointLight(0xffc070, 0, 16, 1.4); this.lanternLight.position.set(0, -50, 0); this.scene.add(this.lanternLight);
    this.player = new Player(this);
    this.cameraRig = new CameraRig(this, this.camera);
    this.hud = new Hud();
    this.mapView = new MapView(this);
    this.menus = new Menus(this);
    this.debug = new Debug(this);
    this.dialogue = new Dialogue(this);
    this.quests = new Quests(this);
    this.carto = new Cartography(this);
    this.stars = new Stars(this);
    this.rain = new Rain(this.scene);
    this.boat = new Boat(this);
    this.finale = new Finale(this);
    this.padNav = new PadNav(this);
    this.photo = new PhotoMode(this);
    this.ngp = new NewGamePlus(this);
    this.vehicle = null;
    if (this.save.exists()) this.save.load();
    await this.loadRegion(this.homeRegion(), { progress: (p, m) => progress(0.1 + p * 0.85, m), silent: true });
    this.applySettings();
    progress(0.97, 'Shader werden vorbereitet …');
    await frame();
    try { await r.compileAsync(this.scene, this.camera); } catch { r.compile(this.scene, this.camera); }
    this.pipeline.render(0.016, 0);
    this.bindInput();
    addEventListener('resize', () => this.pipeline.resize());
    progress(1, 'Bereit.');
    window.__nr2 = this;
  }

  // ================================================================ Regionen
  homeRegion() { const r = this.save.data.region; return REGIONS[r] && !REGIONS[r].scene ? r : 'hub'; }
  async loadRegion(id, { progress = () => {}, silent = false, spawn } = {}) {
    const prevState = this.state;
    this.state = 'loading';
    const fade = $('fade');
    if (!silent) { fade.classList.add('on'); await wait(650); }
    this.carto.cancel();
    if (this.region) { this.boat.store(); this.region.dispose(); this.region = null; }
    this.vehicle = null; this.boat.R = null; this.boat.mesh = null;
    const R = REGIONS[id].make(this);
    this.setGhost(false, true);
    const A = REGIONS[id].atmos || {};
    this.atmos.fogMul = A.fogMul ?? 1; this.timeScale = A.timeScale ?? 1; this.rain.set(!!A.rain);
    resetSeasonLook(this);
    this.pipeline.finish.uniforms.uHeat.value = A.heat && !this.settings.data.reduceMotion ? A.heat : 0;
    await R.build(progress);
    this.region = R;
    if (!REGIONS[id].scene) { this.save.data.region = id; this.save.data.known[id] = true; }
    const RS = this.save.region(id);
    const first = !RS.visited;
    RS.visited = true;
    this.mapView.setRegion(R);
    const sp = spawn || (RS.pos ? { x: RS.pos[0], z: RS.pos[2], yaw: RS.pos[3] } : null) || { x: R.pier.start.x, z: R.pier.start.z, yaw: R.pier.yaw + Math.PI };
    this.player.place(sp.x, sp.z, sp.yaw);
    // gespeicherte Höhe: der Boden unter der Figur, nicht das Dach darüber (Hallen, Flure, Hütten)
    if (RS.pos && !spawn) { this.player.position.y = this.collision.ground(sp.x, sp.z, RS.pos[1] + 0.6).y + 0.02; this.player.lastSafe.copy(this.player.position); }
    this.cameraRig.yaw = sp.yaw; this.cameraRig.target.copy(this.player.position).y += 1.5;
    if (this.carry && this.carry.region !== id) this.dropCarry(true);
    if (this.region.terrain) this.region.terrain.setLodScale(this.settings.preset.lod);
    this.region.vegetation.setShadows(this.settings.preset.shadows);
    this.updateWorld(0.016);
    if (id === 'hub') R.onNight(this.save.data.day);
    this.audio.setTheme(id);
    R.onEnter(first);
    this.state = prevState === 'loading' ? 'play' : prevState;
    if (!silent) {
      this.regionCard(R.name, first ? 'Zum ersten Mal hier.' : '');
      fade.classList.remove('on');
    }
    return R;
  }

  regionCard(name, sub) {
    let el = $('regionCard');
    if (!el) { el = document.createElement('div'); el.id = 'regionCard'; $('app').appendChild(el); }
    el.innerHTML = `<h2>${name}</h2><p>${sub || ''}</p>`;
    el.classList.add('on');
    clearTimeout(this.cardT); this.cardT = setTimeout(() => el.classList.remove('on'), 3200);
  }

  // Boot gleitet an den Steg (Überfahrt-Ende und Intro). Überspringbar mit Leertaste/Esc.
  boatArrival(dur, fromLocal, camFn) {
    const R = this.region, pier = R.pier, boat = makeFerry(R);
    R.add(boat.group);
    const end = pier.toW(-2.2, pier.len - 2), from = pier.toW(fromLocal[0], pier.len + fromLocal[1]);
    const yaw = pier.yaw + Math.PI;
    let skip = false;
    const onKey = c => { if (c === 'Escape' || c === 'Space' || c === 'KeyE') skip = true; };
    this.input.onKey(onKey);
    this.state = 'cine';
    return new Promise(res => this.cameraRig.play(dur, k => {
      const e = skip ? 1 : 1 - Math.pow(1 - k, 2.2);
      const p = from.clone().lerp(end, e);
      p.y = R.boatY ?? this.ocean.heightAt(p.x, p.z, this.time) + 0.15;
      boat.group.position.copy(p); boat.group.rotation.y = yaw;
      this.player.position.set(p.x, p.y + 0.15, p.z); this.player.yaw = yaw + Math.PI;
      this.player.model.root.position.copy(this.player.position); this.player.model.root.rotation.y = this.player.yaw;
      boat.lantern.getWorldPosition(boat.glow.position);
      if (skip && this.cameraRig.cine) this.cameraRig.cine.t = this.cameraRig.cine.dur;
      return camFn(p, e, pier);
    }, () => {
      this.input.listeners = this.input.listeners.filter(l => l !== onKey);
      R.group.remove(boat.group); R.group.remove(boat.glow);
      this.player.place(pier.end.x, pier.end.z, pier.yaw + Math.PI);
      this.cameraRig.yaw = pier.yaw + Math.PI; this.cameraRig.pitch = 0.12;
      this.cameraRig.target.copy(this.player.position).y += 1.5;
      res();
    }));
  }

  async travel(id, beaconId) {
    if (!REGIONS[id]) return;
    this.persist();
    this.player.frozen = true;
    this.audio.play('travel');
    await this.loadRegion(id, { spawn: null });
    const bc = beaconId && this.region.beacons.find(b => b.id === beaconId);
    if (bc) { this.player.place(bc.x + 2.2, bc.z + 2.2, Math.PI * 0.75); this.cameraRig.yaw = Math.PI * 0.75; this.cameraRig.target.copy(this.player.position).y += 1.5; this.hud.toast(bc.name, 'Der Fährmann hat dich direkt hergebracht.'); }
    else await this.boatArrival(5.5, [-6, 60], (p, e, pier) => ({
      pos: p.clone().addScaledVector(pier.dir, 9).add(V3(Math.cos(pier.yaw) * 8, 4 - e * 1.5, -Math.sin(pier.yaw) * 8)), look: p.clone().add(V3(0, 1.5, 0)),
    }));
    this.player.frozen = false;
    this.state = 'play';
    this.relock();
    if (id === 'r1' && this.quests.at('hub_main', 'ferry')) this.quests.set('hub_main', 'shard', true);
    if (id === 'r1' && !this.quests.reached('r1_main', 'scarecrow')) { this.quests.start('r1_main', true); this.dialogue.run(d => DIALOGUES.faehrmann_r1_arrive(d, this)); }
    if (id === 'r2' && !this.quests.active('r2_main') && !this.quests.done('r2_main')) this.dialogue.run(d => DIALOGUES.faehrmann_r2_arrive(d, this));
    if (id === 'r3' && !this.quests.active('r3_main') && !this.quests.done('r3_main')) this.dialogue.run(d => DIALOGUES.faehrmann_r3_arrive(d, this));
    if (id === 'r4' && !this.quests.active('r4_main') && !this.quests.done('r4_main')) this.dialogue.run(d => DIALOGUES.faehrmann_r4_arrive(d, this));
    if (id === 'r5' && !this.quests.active('r5_main') && !this.quests.done('r5_main')) this.dialogue.run(d => DIALOGUES.faehrmann_r5_arrive(d, this));
    if (id === 'r6' && !this.quests.active('r6_main') && !this.quests.done('r6_main')) this.dialogue.run(d => DIALOGUES.faehrmann_r6_arrive(d, this));
    if (id === 'r7' && !this.quests.active('r7_main') && !this.quests.done('r7_main')) this.dialogue.run(d => DIALOGUES.faehrmann_r7_arrive(d, this));
    if (id === 'r8' && !this.quests.active('r8_main') && !this.quests.done('r8_main')) this.dialogue.run(d => DIALOGUES.faehrmann_r8_arrive(d, this));
    if (id === 'r6' && !this.settings.data.flashWarned && !TEST) this.flashWarning();
    this.persist();
  }

  // ================================================================ Einstellungen
  applySettings() {
    const s = this.settings.data, p = this.settings.preset;
    this.pipeline.apply(p, s);
    this.atmos.shadowsOn = p.shadows;
    this.atmos.setShadowQuality(p.shadowSize, p.shadowSize >= 4096 ? 90 : 70);
    this.atmos.envEnabled = p.env;
    if (p.env) this.atmos.envHour = -99;
    if (this.region) { this.region.vegetation.setShadows(p.shadows); this.region.terrain.setLodScale(p.lod); }
    this.grass.setCount(p.grass);
    this.grassFar.setCount(p.grassFar);
    this.wheat.setCount(Math.round(p.grass * 0.6));
    this.cameraRig.fovBase = s.fov;
    this.cameraRig.sens = s.sensitivity;
    this.cameraRig.invertY = s.invertY;
    this.audio.applyVolumes();
    document.documentElement.style.setProperty('--ui-scale', s.uiScale);
    document.body.classList.toggle('reduce-motion', !!s.reduceMotion);
    document.body.dataset.sub = s.subtitleSize || 'mittel';
    document.body.dataset.subbg = String(s.subtitleBg === true ? 1 : s.subtitleBg || 0);
    document.body.classList.toggle('shape-marks', !!s.shapeMarkers);
    this.input.setBinds(s.binds || {});
    this.debug.togglePerf(!!s.showFps);
    this.settings.write();
  }
  resetSettings() { this.settings.data = defaultSettings(); this.applySettings(); }

  // ================================================================ Ablauf
  ngpAvailable() { try { const raw = localStorage.getItem(STORAGE.save); return !!raw && !!JSON.parse(raw).flags?.finished; } catch { return false; } }
  showTitle() {
    this.state = 'title';
    this.hud.show(false);
    this.menus.showTitle();
    this.input.unlock();
    this.titleT = 0;
  }

  async startGame(fresh) {
    this.menus.hideTitle();
    if (fresh) this.save.reset(); else if (!this.save.load()) this.save.reset();
    const S = this.save.data;
    if (S.hour != null) this.hour = S.hour;
    this.state = 'play';
    const target = this.homeRegion();
    if (fresh || !this.region || this.region.id !== target) await this.loadRegion(target, { silent: false });
    else { const RS = this.save.region(target); if (RS.pos) { this.player.place(RS.pos[0], RS.pos[2], RS.pos[3]); this.cameraRig.yaw = RS.pos[3]; } }
    this.hud.show(true);
    if (!S.introDone) return this.intro();
    this.regionCard(this.region.name, 'Die Karte liegt noch da, wo du sie gelassen hast.');
    this.relock();
  }

  // Intro: Ankunft im Boot an der dunklen Leuchtturm-Insel
  async intro() {
    this.player.frozen = true;
    this.hour = 19.4; this.atmos.envHour = -99;
    this.hud.show(false);
    this.hud.subtitle('', 'Du bist eingeschlafen. Irgendwo tickt eine Uhr.', 4, true);
    setTimeout(() => this.hud.subtitle('', 'Unter dir Tinte. Vor dir ein Leuchtturm, der nicht leuchtet.', 4, true), 4300);
    await this.boatArrival(9, [-30, 140], (p, e, pier) => {
      const side = V3(Math.cos(pier.yaw), 0, -Math.sin(pier.yaw));
      return { pos: p.clone().addScaledVector(side, 7 + (1 - e) * 20).addScaledVector(pier.dir, 6 + (1 - e) * 10).add(V3(0, 3 + (1 - e) * 8, 0)), look: p.clone().add(V3(0, 1.2 + (1 - e) * 10, 0)).addScaledVector(pier.dir, -20 * (1 - e)) };
    });
    this.player.frozen = false;
    this.state = 'play';
    this.hud.show(true);
    await this.dialogue.run(d => DIALOGUES.faehrmann_intro(d, this));
    this.save.data.introDone = true;
    this.quests.start('hub_main');
    this.regionCard('Leuchtturm-Insel', '');
    setTimeout(() => { if (this.state === 'play') this.hud.toast('W A S D gehen · Leertaste springen · E benutzen', 'M Karte · J Tagebuch · H Muschelhorn · Esc Menü', 7); }, 3800);
    this.persist();
  }

  toTitle() { this.menus.close(); this.closePanels(); this.showTitle(); }
  pause() { if (this.state !== 'play') return; this.state = 'paused'; this.input.unlock(); this.menus.showPause(); }
  resume() { this.menus.close(); this.closePanels(); this.state = 'play'; this.relock(); }
  relock() { if (!TEST && this.state === 'play') this.input.lock(); }

  closePanels() {
    this.mapView.show(false); this.menus.hideJournal(); this.menus.hideBugReport(); this.menus.cancelChoice(); this.menus.hidePaper();
    if (this.state === 'panel') { this.state = 'play'; this.relock(); }
  }
  openPanel() { this.state = 'panel'; this.input.unlock(); }
  toggleMap(force) {
    const on = force ?? !this.mapView.open;
    if (on) { this.openPanel(); this.mapView.show(true); this.audio.play('paper'); }
    else this.closePanels();
  }

  bindInput() {
    this.input.onKey(code => {
      if (code === 'F3') { this.settings.data.showFps = !this.settings.data.showFps; this.debug.togglePerf(this.settings.data.showFps); this.settings.write(); return; }
      if (code === 'F9') { this.debug.toggle(); return; }
      if (code.startsWith('Nav')) { this.padNav.handle(code); return; }
      if (this.state === 'photo') { this.photo.key(code); return; }
      if (['loading', 'title', 'cine', 'dialog'].includes(this.state)) return;
      if (this.state === 'survey') { if (code === 'Escape' || code === 'KeyE' || code === 'KeyF') this.carto.cancel(); return; }
      if (this.state === 'stars') { if (code === 'Escape') this.stars.close(); return; }
      if (code === 'F8') { this.openPanel(); this.menus.showBugReport(this.bugReport()); return; }
      if (code === 'Escape') {
        if (this.state === 'panel') return this.closePanels();
        if (this.state === 'paused') return this.resume();
        if (this.state === 'play') return this.pause();
        return;
      }
      if (this.state === 'panel') {
        if (code === 'KeyM' && this.mapView.open) this.closePanels();
        if (code === 'KeyJ' && this.menus.journalOpen) this.closePanels();
        return;
      }
      if (this.state !== 'play' || this.player.frozen) return;
      if (code === 'KeyM') this.toggleMap(true);
      if (code === 'KeyJ') { this.openPanel(); this.menus.showJournal(); }
      if (code === 'KeyH') this.horn();
      if (code === 'KeyV') { this.cameraRig.toggleView(); this.hud.setFP(this.cameraRig.fp); }
      if (code === 'KeyE') this.interact();
      if (code === 'KeyF') this.useTool();
      if (code === 'Tab') this.nextTool();
      if (code === 'ToolPrev') this.nextTool(-1);
      if (/^Digit[1-8]$/.test(code)) this.selectTool(+code.slice(5) - 1);
      if (code === 'KeyP') this.photo.open();
    });
    this.canvas.addEventListener('click', () => { if (this.state === 'play') this.input.lock(); this.audio.start(); });
    document.addEventListener('pointerlockchange', () => {
      if (!this.input.locked && this.state === 'play' && !TEST && !this.player.frozen) this.pause();
    });
  }

  // ================================================================ Hauptschleife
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
    const playing = this.state === 'play' || this.state === 'dialog';
    if (!['paused', 'panel', 'loading'].includes(this.state)) {
      const prev = this.hour;
      this.hour = (this.hour + dt * 24 / (this.settings.data.dayMinutes * 60) * this.timeScale * this.ngp.timeScale(this.hour)) % 24;
      if (prev > 23 && this.hour < 1) this.newDay();
    }
    const st = this.state;
    this.input.context = st === 'dialog' ? 'dialog' : ['paused', 'panel', 'title'].includes(st) ? 'menu' : st === 'cine' ? 'cine' : st === 'photo' ? 'photo' : 'play';
    this.input.pollGamepad(dt);
    const inp = this.input.state();
    if (this.state === 'play') {
      if (this.input.locked || TEST) {
        this.cameraRig.look(this.input.mouseDX, this.input.mouseDY);
        if (this.input.wheel) this.cameraRig.zoom(this.input.wheel * 0.8);
      }
      if (inp.lookX || inp.lookY) this.cameraRig.look(inp.lookX * 900 * dt, inp.lookY * 700 * dt);
    }
    if (this.region?.id === 'r3' && ['play', 'dialog', 'cine'].includes(this.state)) this.rhythm.update(dt);
    if (this.climbTick) this.climbTick(dt);
    if (this.boat.R && this.boat.R === this.region) this.boat.update(dt, this.vehicle && playing && this.state === 'play' ? inp : { move: { x: 0, y: 0 }, run: false }, this.cameraRig.yaw);
    if (playing && !this.climbTick) {
      if (!this.vehicle) this.player.update(dt, inp, this.cameraRig.yaw);
      this.save.data.playTime += dt;
      this.revealTimer += dt;
      if (this.revealTimer > 0.5 && this.region) { this.revealTimer = 0; this.mapView.revealAt(this.player.position.x, this.player.position.z, 30); }
      this.saveTimer += dt;
      if (this.saveTimer > 30 && this.state === 'play') { this.saveTimer = 0; this.persist(); }
      this.stuckCheck(dt);
    }
    if (this.state === 'play' && this.region) this.updateInteract();
    if (this.state === 'survey') this.carto.update(dt);
    else if (this.state === 'title') this.titleCamera(dt);
    else if (this.state === 'photo') this.photo.update(dt);
    else if (this.state !== 'stars') { this.finale.update(dt); this.cameraRig.update(dt, this.player); }
    if (this.region && this.state !== 'loading') this.updateWorld(dt);
    if (this.state === 'stars') this.stars.update(dt);
    this.hud.update(dt, {
      camYaw: this.cameraRig.yaw, markers: this.compassMarkers(), stamina: this.player.stamina, staminaMax: PHYS.staminaMax,
      climbing: this.player.mode === 'climb', clock: this.clockText(), wind: this.region?.windVec ? WINDS[this.region.wind].name : '',
      beat: this.region?.id === 'r3' ? this.rhythm : null, tool: this.toolLabel(),
    });
    this.pipeline.render(dt, this.time);
    this.debug.tick(dt);
    this.autoQuality(dt);
    this.input.endFrame();
  }

  updateWorld(dt) {
    const R = this.region, cam = this.camera.position, p = this.player.position;
    const gust = 0.75 + 0.25 * Math.sin(this.time * 0.37) * Math.sin(this.time * 0.11);
    let tx, tz;
    if (R && (R.windVec || R.windAim)) { const w = R.windVec ? R.windVec() : R.windAim(); const wob = Math.sin(this.time * 0.13) * 0.12; tx = w.x * Math.cos(wob) - w.y * Math.sin(wob); tz = w.x * Math.sin(wob) + w.y * Math.cos(wob); }
    else { const wa = this.time * 0.02; tx = Math.cos(wa); tz = Math.sin(wa) * 0.6; }
    const cur = Math.atan2(this.windDir.y, this.windDir.x), want = Math.atan2(tz, tx);
    const na = dampAngle(cur, want, 0.8, dt);
    this.windDir.set(Math.cos(na), Math.sin(na));
    this.windStrength = gust * 1.3;
    if (R?.id === 'r3') this.windStrength = gust * (0.55 + 0.9 * this.rhythm.flash);   // der Wald wiegt sich im Takt
    const wm = R?.seasons ? R.seasons.cur.wind : (R?.windMul ?? 1);                                     // Jahreszeit: Herbststurm, Sommerflaute
    this.windStrength *= wm;
    this.windVec.set(this.windDir.x * gust * wm, this.windDir.y * gust * wm);
    grassUniforms.uTime.value = this.time;
    grassUniforms.uWindDir.value.copy(this.windDir);
    grassUniforms.uWindStrength.value = this.windStrength;
    grassUniforms.uCenter.value.set(cam.x, cam.z);
    grassUniforms.uPlayer.value.copy(p);
    skyUniforms.uWind.value.copy(this.windDir);
    this.atmos.update(this.hour, dt, this.time, this.state === 'title' ? cam : p);
    this.atmos.dome.position.copy(cam);
    this.ocean.update(this.time, cam);
    if (R) {
      R.terrain.update(cam);
      R.update(dt, this.time, this.camera, this.player);
      // Kleinteile in der Ferne ausblenden; beim Vermessen, im Fotomodus und bei Sternbildern weiter sehen
      const far = ['survey', 'stars', 'photo'].includes(this.state) ? 4 : 1;
      R.updateCull?.(this.camera, 110 * (this.settings.preset.lod || 1) * far);
      this.carto.updateDrift(R, dt, this.camera, this.player);
      this.assignLights(R);
    }
    oceanUniforms.uInkGlow.value = 0.03 * Object.keys(this.save.data.shardsPlaced).length;
    const st = this.atmos.state;
    this.atmos.dayLook = this.region?.scene ? 0 : this.ngp.look();
    this.pipeline.renderer.toneMappingExposure = lerp(1.0, 2.4, st.night) - 0.12 * st.day + (this.atmos.mod?.exposure || 0) + this.photo.exposure();
    this.pipeline.finish.uniforms.uInk.value = 0.18 + st.night * 0.25;
    this.pipeline.finish.uniforms.uVignette.value = 0.28 + st.night * 0.2;
    this.pipeline.bloom.strength = 0.28 + st.night * 0.35;
    if (this.carry && this.carry.mesh) { this.player.model.arms[1].hand.getWorldPosition(this.carry.mesh.position); this.carry.mesh.position.y += 0.08; }
    this.updateLantern(dt);
    const r = Math.hypot(p.x, p.z);
    this.rain.update(dt, this.time, cam, this.windVec);
    this.audio.update(dt, { wind: R?.noSea ? 0 : gust, sea: R?.noSea ? 0 : clamp(1 - Math.max(0, (R?.layout.radius || 190) - r) / 80, 0.08, 1), night: st.night, forest: 0.3, height: p.y, rain: this.rain.enabled && !this.rain.indoor });
  }

  // Laterne brennt, wenn man sie hat und es dunkel ist (Nacht oder dunkle Region)
  lanternLit() {
    const S = this.save.data;
    return !!S.tools.lantern && this.state !== 'title' && !this.vehicle && (this.region?.dark || this.atmos.state.night > 0.35 || !!this.region?.darkAt?.(this.player.position));
  }
  updateLantern(dt) {
    const lit = this.lanternLit(), L = this.player.model.lantern;
    L.visible = lit;
    const R = lit ? (this.save.data.upgrades.lanternWide ? 14 : 9) : 0;
    lanternUniforms.uLanternR.value = damp(lanternUniforms.uLanternR.value, R, 6, dt);
    if (lanternUniforms.uLanternR.value < 0.3 && !lit) lanternUniforms.uLanternR.value = 0;
    if (lit) L.getWorldPosition(lanternUniforms.uLanternPos.value);
    this.lanternLight.position.copy(lanternUniforms.uLanternPos.value);
    this.lanternLight.intensity = lit ? 2.4 * (0.92 + 0.08 * Math.sin(this.time * 13) * Math.sin(this.time * 7.3)) : 0;
    this.lanternLight.distance = R * 1.6;
  }

  // Feste Zahl Punktlichter, verteilt auf die nächsten Lichtquellen der Region
  assignLights(R) {
    const p = this.player.position;
    const list = R.lightSources.map(l => ({ l, i: l.intensity(), d: l.pos.distanceTo(p) })).filter(o => o.i > 0.01 && o.d < 70).sort((a, b) => a.d - b.d);
    for (let k = 0; k < this.lights.length; k++) {
      const L = this.lights[k], o = list[k];
      if (!o) { L.intensity = 0; continue; }
      L.position.copy(o.l.pos); L.color.copy(o.l.color); L.distance = o.l.range;
      L.intensity = o.i * (0.6 + 0.6 * smoothstep(0.0, 0.6, this.atmos.state.night + 0.25));
    }
  }

  titleCamera(dt) {
    this.titleT += dt;
    const a = this.titleT * 0.03 + 2.2;
    const R = (this.region?.layout.radius || 190) * 1.25, cam = this.camera;
    cam.position.set(Math.cos(a) * R, 36 + Math.sin(this.titleT * 0.1) * 6, Math.sin(a) * R);
    cam.lookAt(Math.cos(a + 0.6) * 30, 10, Math.sin(a + 0.6) * 30);
    if (cam.fov !== 55) { cam.fov = 55; cam.updateProjectionMatrix(); }
  }

  newDay() {
    this.save.data.day++;
    if (this.region?.id === 'hub') this.region.onNight(this.save.data.day);
  }

  // ================================================================ Interaktion
  updateInteract() {
    const p = this.player.position;
    const fwd = V3(Math.sin(this.player.yaw), 0, Math.cos(this.player.yaw));
    const cf = this.cameraRig.forward();
    let best = null, bestScore = 1e9;
    let ghostBlocked = false;
    for (const it of this.region.interactables) {
      if (it.enabled && !it.enabled()) continue;
      const pos = it.posFn ? it.posFn() : it.pos;
      const d = Math.hypot(pos.x - p.x, pos.z - p.z);
      if (d > it.radius || Math.abs(pos.y - (p.y + 1)) > 2.2) continue;
      if (this.player.ghost && !it.ghostOk) { ghostBlocked = true; continue; }   // durchsichtig: nichts greifen
      const dir = V3(pos.x - p.x, 0, pos.z - p.z).normalize();
      const facing = Math.max(dir.dot(fwd), dir.dot(cf));
      if (facing < -0.2 && d > 1.2) continue;
      const score = d - facing * 1.5;
      if (score < bestScore) { bestScore = score; best = it; }
    }
    this.focus = best;
    if (this.vehicle) {
      this.landT = (this.landT || 0) - 1;
      if (this.landT <= 0) { this.landT = 8; this.canLand = !!this.vehicle.landing(); }
      this.hud.prompt(best ? best.label() : this.canLand ? 'Anlegen' : '');
      return;
    }
    this.hud.prompt(best && !this.player.frozen ? best.label() : ghostBlocked && !this.player.frozen ? 'Durchsichtig: Du kannst nichts greifen. Eine Namenskarte macht dich wieder fest.' : '');
  }
  interact() {
    if (this.player.frozen) return;
    if (this.vehicle) { if (this.focus) this.focus.action(this); else this.vehicle.leave(); return; }
    if (this.focus) this.focus.action(this);
  }
  // Erinnerungs-Entscheidung: Behalten oder Loslassen (beeinflusst das Ende)
  decisionScene(id) { return DECISIONS[id]?.scene || ''; }
  decide(id, choice) {
    const S = this.save.data, D = DECISIONS[id];
    if (S.decisions[id]) return;
    S.decisions[id] = choice;
    if (choice === 'keep') {
      S.upgrades[D.keepUp || 'glide'] = true;
      this.audio.play('memory');
      this.toast(`Behalten: ${D.title}`, D.keepToast || 'Die Erinnerung bleibt auf der Karte. Dafür trägst du sie leichter: Mit dem Kartensegel, das du später findest, gleitest du länger. Im Container liegt ein Brief.', 8);
    } else {
      this.audio.play('erase');
      this.toast(`Losgelassen: ${D.title}`, D.releaseToast || 'Die Radiererin hat sie ausgewischt. Im Speicherviertel beim Glockenturm hat sich ein Hinterhof geöffnet.', 8);
    }
    this.persist();
  }
  toast(a, b, d) { this.hud.toast(a, b, d); }

  talk(id, npc) { const s = DIALOGUES[id]; if (s) this.dialogue.run(d => s(d, this, this.region, npc)); }
  talkFerryman() {
    const R = this.region;
    if (R.id === 'r1' && !this.quests.reached('r1_main', 'scarecrow')) { this.quests.start('r1_main', true); return this.dialogue.run(d => DIALOGUES.faehrmann_r1_arrive(d, this)); }
    this.dialogue.run(async d => {
      await DIALOGUES.faehrmann_small(d, this);
      const opts = Object.entries(REGIONS).filter(([id, def]) => id !== R.id && (!def.open || def.open(this))).map(([id, def]) => ({ id, label: def.name }));
      const c = await d.choose([...opts.map(o => `Fahr mich: ${o.label}`), 'Noch nicht.']);
      if (c < opts.length) {
        if (opts[c].id === 'r1' && this.quests.at('hub_main', 'look')) this.quests.set('hub_main', 'ferry', true);
        // Signalmast: direkt zu einem entzündeten Leuchtfeuer
        let beacon = null;
        const lit = Object.keys(this.save.data.regions[opts[c].id]?.beacons || {});
        if (this.save.data.upgrades.signal && lit.length) {
          const names = BEACON_NAMES[opts[c].id] || {};
          const bc = await d.choose(['Zum Steg.', ...lit.map(b => `Zum ${names[b] || 'Leuchtfeuer'}.`)]);
          if (bc > 0) beacon = lit[bc - 1];
        }
        await d.say('Fährmann', 'Steig ein.', { voice: 'low' });
        setTimeout(() => this.travel(opts[c].id, beacon), 50);
      } else await d.say('Fährmann', this.save.data.shardsPlaced.r1 ? 'Ich warte. Die Hafenstadt liegt im Nebel, aber ich finde sie. Ich finde immer alles, was jemand vermisst.' : 'Ich warte. Weiter draußen liegen noch mehr Inseln. Hafenstadt, Tanzwald, Papierwüste. Aber erst braucht der Turm Licht.', { voice: 'low' });
    });
  }

  lightBeacon(id) {
    const R = this.region, b = R.beacons.find(b => b.id === id);
    if (!b || b.lit) return;
    R.save.beacons[id] = true;
    this.mapView.revealAt(b.x, b.z, 45);
    this.audio.play('beacon');
    this.hud.toast(`${b.name} brennt`, 'Von jedem entzündeten Feuer aus kannst du reisen. Hier wird auch gespeichert.');
    this.stamps.refill(b.name, true);
    this.cameraRig.shake(0.15);
    this.persist();
  }

  async fastTravelMenu(fromId) {
    const R = this.region, S = R.save;
    this.stamps.refill('Am Feuer');
    const opts = [{ label: 'Steg', id: 'steg' }, ...R.beacons.filter(b => b.id !== fromId).map(b => ({ label: b.name + (S.beacons[b.id] ? '' : ' (noch nicht entzündet)'), id: b.id, disabled: !S.beacons[b.id] }))];
    this.persist();
    this.openPanel();
    const pick = await this.menus.choice('Schnellreise', 'Gespeichert. Ein entzündetes Feuer kennt den Weg zu allen anderen.', opts);
    this.closePanels();
    if (!pick || pick.disabled) return;
    this.audio.play('travel');
    if (pick.id === 'steg') this.teleport(R.pier.start.x, R.pier.start.z, R.pier.yaw + Math.PI, 'Steg');
    else { const b = R.beacons.find(b => b.id === pick.id); this.teleport(b.x + 2.2, b.z + 2.2, Math.PI * 0.75, b.name); }
  }

  teleport(x, z, yaw, name, y) {
    const fade = $('fade');
    fade.classList.add('on');
    this.player.frozen = true;
    setTimeout(() => {
      this.player.place(x, z, yaw);
      if (y !== undefined) this.player.position.y = y;
      this.cameraRig.yaw = yaw; this.cameraRig.target.copy(this.player.position).y += 1.5;
      fade.classList.remove('on');
      this.player.frozen = false;
      if (name) this.hud.toast(name);
    }, 700);
  }

  giveHorn() { this.save.data.horn = true; this.audio.play('pickup'); }
  horn() {
    if (!this.save.data.horn) { this.toast('Du hast kein Muschelhorn.', 'Der Fährmann gibt dir eines.'); return; }
    if (this.region?.noHorn) { this.toast('Das Muschelhorn bleibt still.', 'Hier gibt es keinen Steg, zu dem es dich rufen könnte.', 4); return; }
    this.audio.play('horn');
    const first = !this.save.data.flags.hornUsed;
    this.save.data.flags.hornUsed = true;
    const ps = this.region.pier.start;
    if (this.vehicle) { this.vehicle.state = 'moored'; this.vehicle = null; this.boat.store(); }
    if (this.carry?.type === 'egg') this.dropCarry(false, 'Das Ei bleibt zurück. Das Huhn hat schon ein neues.');
    if (this.save.data.upgrades.cistern) this.stamps.refill('Muschelhorn', true);
    this.teleport(ps.x, ps.z, this.region.pier.yaw + Math.PI, first ? 'Das Muschelhorn ruft dich zum Steg zurück.' : 'Steg');
  }

  inkFall() {
    if (this.player.frozen) return;
    this.audio.play('ink');
    this.save.data.flags.inkFalls = (this.save.data.flags.inkFalls || 0) + 1;
    if (this.carry?.type === 'egg') this.dropCarry(false, 'Das Ei ist in der Tinte versunken. Das Huhn legt ein neues.');
    const s = this.player.lastSafe;
    this.teleport(s.x, s.z, this.player.yaw, this.save.data.flags.inkFalls === 1 ? 'Die Tinte gibt dich zurück.' : '', s.y);
  }

  // Leiter: Figur wird auf- oder abgeführt (läuft im Spieltakt über climbTick)
  climbLadder(from, to, yaw) {
    if (this.player.frozen || this.climbTick) return;
    const P = this.player;
    P.frozen = true;
    this.hud.prompt('');
    this.audio.play('grab');
    const dur = Math.max(1.0, Math.abs(to.y - from.y) * 0.22);
    let t = 0;
    const start = P.position.clone();
    this.climbTick = dt => {
      t += dt;
      const k = clamp(t / dur, 0, 1);
      if (k < 0.15) P.position.lerpVectors(start, from, k / 0.15);
      else {
        const e = (k - 0.15) / 0.85, side = e > 0.85 ? (e - 0.85) / 0.15 : 0;
        P.position.set(lerp(from.x, to.x, side), lerp(from.y, to.y, Math.min(1, e / 0.85)), lerp(from.z, to.z, side));
      }
      P.yaw = yaw;
      P.model.root.position.copy(P.position); P.model.root.rotation.y = yaw;
      P.model.animate(dt, { speed: 0, mode: 'climb', yaw, vy: 0, lean: 0, time: this.time, climbMove: 1 });
      if (k >= 1) {
        this.climbTick = null;
        P.place(to.x, to.z, yaw); P.position.y = Math.max(P.position.y, to.y + 0.02);
        const g = this.region.collision.ground(to.x, to.z, to.y + 0.5); P.position.y = g.y + 0.02;
        P.mode = 'walk'; P.frozen = false; P.vel.set(0, 0, 0); P.onGround = true; P.lastSafe.copy(P.position);
      }
    };
  }

  // Durchsichtig (Wartezimmer): Nebel macht durchsichtig, Namenskarten machen fest
  setGhost(on, quiet = false) {
    const P = this.player;
    P.ghost = !!on; P.fade = on ? 1 : 0;
    P.model.setGhost(on ? 1 : 0);
    if (quiet) return;
    if (on) {
      this.audio.play('glide');
      if (!this.save.data.flags.ghost) { this.save.data.flags.ghost = true; this.toast('Du bist durchsichtig.', 'Durch Glas gehst du jetzt hindurch, aber greifen kannst du nichts. Eine Namenskarte macht dich wieder fest.', 7); }
    } else this.audio.play('paper');
  }
  // Am Faden entlang ziehen: Punkte (Füße) nacheinander, danach normal auf dem Boden
  pullAlong(pts, { speed } = {}) {
    if (this.player.frozen || this.climbTick || pts.length < 2) return;
    if (this.player.ghost) { this.toast('Durchsichtig.', 'Den Faden kann man nur festhalten, wenn man fest ist.', 4); return; }
    const P = this.player, v = (speed || 9) * (this.save.data.upgrades.threadFast ? 2 : 1);
    const segs = []; let total = 0;
    for (let i = 1; i < pts.length; i++) { const l = pts[i].distanceTo(pts[i - 1]); segs.push(l); total += l; }
    P.frozen = true; P.vel.set(0, 0, 0); P.mode = 'climb';
    this.audio.play('whoosh');
    let d = 0;
    const end = pts[pts.length - 1];
    this.climbTick = dt => {
      d = Math.min(total, d + v * dt * Math.min(1, 0.35 + d / 3));
      let k = 0, acc = 0; while (k < segs.length - 1 && acc + segs[k] < d) { acc += segs[k]; k++; }
      const t = segs[k] ? (d - acc) / segs[k] : 1;
      P.position.lerpVectors(pts[k], pts[k + 1], t);
      const dir = pts[k + 1].clone().sub(pts[k]);
      if (dir.x * dir.x + dir.z * dir.z > 1e-4) P.yaw = Math.atan2(dir.x, dir.z);
      P.model.root.position.copy(P.position); P.model.root.rotation.y = P.yaw;
      P.model.animate(dt, { speed: 0, mode: 'climb', yaw: P.yaw, vy: 0, lean: 0, time: this.time, climbMove: 1 });
      if (d >= total) {
        this.climbTick = null;
        const g = this.region.collision.ground(end.x, end.z, end.y + 0.6);
        P.position.set(end.x, g.y + 0.02, end.z);
        P.mode = 'walk'; P.frozen = false; P.vel.set(0, 0, 0); P.onGround = true; P.lastSafe.copy(P.position);
        this.audio.play('land', { strength: 0.3 });
      }
    };
  }
  // Lichtempfindlichkeit: einmal vor der Sturmnacht fragen
  flashWarning() {
    const s = this.settings.data;
    const ask = () => this.dialogue.run(async d => {
      await d.say('', 'Hinweis: In der Sturmnacht gibt es helle, schnelle Blitze. Sie können bei Lichtempfindlichkeit Anfälle auslösen.');
      const c = await d.choose(['Blitze zeigen', 'Keine Blitze (ruhiges Leuchten)']);
      s.noFlash = c === 1; s.flashWarned = true; this.settings.write();
      await d.say('', 'Das lässt sich jederzeit ändern: Einstellungen > Barrierefreiheit > Keine Blitze.');
    });
    const wait = () => (this.dialogue.active || this.state !== 'play') ? setTimeout(wait, 400) : ask();
    setTimeout(wait, 400);
  }

  // Radiergummi (F): nächster grauer Fleck oder ein Geheimnis für den Radiergummi
  useEraser() {
    const R = this.region, P = this.player.position;
    if (this.player.ghost) { this.toast('Durchsichtig.', 'Den Radiergummi kann man nur festhalten, wenn man fest ist.', 4); return; }
    const near = i => Math.hypot(i.pos.x - P.x, i.pos.z - P.z) < (i.radius || 3) + 0.5 && Math.abs(i.pos.y - (P.y + 1)) < 3;
    const grey = R.interactables.find(i => i.id.startsWith('grey_') && (!i.enabled || i.enabled()) && near(i));
    if (grey) return grey.action(this);
    const sec = R.secrets.find(s => s.tool === 'eraser' && !R.save.secretsOpened?.[s.id] && Math.hypot(s.x - P.x, s.z - P.z) < 4);
    if (sec) return this.inspectSecret(R, sec);
    if (R.id === 'hub' && R.inkStain && Math.hypot(R.inkStain.x - P.x, R.inkStain.z - P.z) < 8) return this.finale.inkStain();
    this.toast('Radiergummi', 'Hier ist nichts Graues. Er ist für Fehler, nicht für alles.', 4);
  }
  useThread() {
    const R = this.region;
    if (this.player.ghost) { this.toast('Durchsichtig.', 'Den Faden kann man nur festhalten, wenn man fest ist.', 4); return; }
    if (R.threadHome && R.threadHome()) return;
    const P = this.player.position;
    const a = R.interactables.find(i => i.id.startsWith('anchor_') && Math.hypot(i.pos.x - P.x, i.pos.z - P.z) < 3);
    if (a) return a.action(this);
    this.toast('Ariadnefaden', 'Hier ist kein Ring, an dem man ihn festmachen kann. Im Flurlabyrinth zieht dich F am eigenen Faden zurück zum Eingang.', 5);
  }

  // Durch ein Laken in ein anderes
  sheetJump(out, yawDelta) {
    const P = this.player;
    this.audio.play('sheet');
    const fade = $('fade');
    fade.style.background = '#f4f1ea'; fade.style.transition = 'opacity .12s';
    fade.classList.add('on');
    if (this.carry?.type === 'egg') { /* Laken sind sanft: das Ei bleibt heil */ }
    setTimeout(() => {
      const g = this.region.collision.ground(out.x, out.z, out.y !== undefined ? out.y + 2 : 999);
      P.position.set(out.x, g.y + 0.05, out.z);
      P.yaw += yawDelta; this.cameraRig.yaw += yawDelta;
      const v = P.vel.clone(), c = Math.cos(yawDelta), s = Math.sin(yawDelta);
      P.vel.set(v.x * c + v.z * s, 0, -v.x * s + v.z * c);
      P.lastSafe.copy(P.position);
      this.cameraRig.target.copy(P.position).y += 1.5;
      fade.classList.remove('on');
      setTimeout(() => { fade.style.background = ''; fade.style.transition = ''; }, 400);
      if (!this.save.data.flags.firstSheet) { this.save.data.flags.firstSheet = true; this.toast('Durch das Laken.', 'Laken mit demselben Zeichen sind verbunden, solange der Wind sie füllt.', 6); }
      if (this.region.id === 'r1' && this.region.balcony && P.position.distanceTo(this.region.balcony.a) < 12 && !this.save.data.flags.r1Balcony) {
        this.save.data.flags.r1Balcony = true;
        this.toast('Der Balkon im siebten Stock.', 'Jemand hängt hier Wäsche auf und summt.');
      }
    }, 130);
  }

  turnWind(R) {
    R.save.wind = (R.wind + 1) % 4;
    this.audio.play('wind');
    const w = WINDS[R.wind];
    this.toast(w.name, R.wind % 2 === 0 ? 'Leinen, die von Norden nach Süden laufen, füllen sich.' : 'Leinen, die von Westen nach Osten laufen, füllen sich.');
    this.persist();
  }

  untieSheet(R, c) {
    R.save.crows[c.i] = true;
    this.audio.play('sheet'); this.audio.play('crow');
    const n = Object.keys(R.save.crows).length;
    this.toast(n < 3 ? 'Das Laken knallt im Wind. Die Krähe flieht.' : 'Alle drei Krähen sind weg.', n < 3 ? `${n} von 3` : 'Die Vogelscheuche hört auf zu zittern.');
    if (!this.quests.reached('r1_main', 'crows')) this.quests.set('r1_main', 'crows', true);
    if (n >= 3) { this.quests.set('r1_main', 'scope', true); R.scarecrow.anim = 'idle'; }
    this.persist();
  }

  giveTool(id) {
    this.save.data.tools[id] = true;
    this.audio.play('pickup');
    const names = { scope: 'Messfernrohr', boat: 'Faltboot', fork: 'Stimmgabel', stamp: 'Stempelsatz', sail: 'Kartensegel', lantern: 'Henriks Laterne', thread: 'Ariadnefaden', eraser: 'Radiergummi' };
    const info = { eraser: 'Für Fehler, nicht für alles. Nimmt graue Flecken und Hindernisse weg, auch alte auf früheren Inseln. Tab wählt das Werkzeug, F radiert.', scope: 'Damit kannst du an Vermessungspunkten Landmarken anpeilen. F: freier Blick durchs Fernrohr.', boat: 'Fährt auf Tinte, die tief genug steht. Zu Wasser lassen an Slipanlagen und Anlegern, anlegen mit E.', fork: 'Tab wählt das Werkzeug, F schlägt sie an. Hält fünf Sekunden fest, was tanzt, und bringt Glas zum Zerspringen. Öffnet auch Glas in früheren Regionen.', stamp: 'An Druckstellen (Rahmen aus Tinte im Boden) entsteht, was du stempelst: Brücke, Treppe oder Laterne. Jeder Abdruck kostet einen Tropfen Tinte. Tinte gibt es an Tintenquellen und an jedem entzündeten Leuchtfeuer. Druckstellen gibt es auch in früheren Regionen.', sail: 'Spring ab und halt in der Luft die Leertaste: Die alte Seekarte wird zum Segel. Rückenwind und Aufwinde tragen weiter. Es funktioniert in allen Regionen, auch dort, wo vorher etwas zu weit weg war.', lantern: 'Sie brennt von selbst, sobald es dunkel ist. In ihrem Licht erscheinen Tintenschrift und Wege aus Licht, die sonst unsichtbar sind. Dunkle Stellen in früheren Regionen kann man jetzt ausleuchten.', thread: 'An zwei Eisenringen (E) ziehst du dich am Faden hinüber, auch in früheren Regionen. Im Flurlabyrinth zeigt er, wo schon jemand durchgegangen ist, und F zieht dich am eigenen Faden zurück zum Eingang. Tab wählt das Werkzeug.' };
    if (id === 'fork') this.save.data.toolSel = 'fork';
    if (id === 'stamp') { this.save.data.toolSel = 'stamp'; this.save.data.ink = this.stamps.max(); }
    if (id === 'thread') this.save.data.toolSel = 'thread';
    if (id === 'eraser') this.save.data.toolSel = 'eraser';
    this.toast(`Werkzeug: ${names[id] || id}`, info[id] || '', 7);
    this.persist();
  }
  // Werkzeuge, die man mit F benutzt; Tab schaltet weiter
  fTools() { return ['scope', 'fork', 'stamp', 'thread', 'eraser'].filter(t => this.save.data.tools[t]); }
  currentTool() { const l = this.fTools(); const s = this.save.data.toolSel; return l.includes(s) ? s : l[0] || null; }
  toolLabel() { const t = this.currentTool(); return t ? t === 'stamp' ? `✦ Stempelsatz <span class="ink">${this.stamps.dots()}</span>` : { scope: '◎ Messfernrohr', fork: '♪ Stimmgabel', thread: '∞ Ariadnefaden', eraser: '▭ Radiergummi' }[t] : ''; }
  selectTool(i) {
    const l = this.fTools(); if (!l[i] || l[i] === this.currentTool()) return;
    this.save.data.toolSel = l[i]; this.audio.play('tick'); this.hud.flashTool?.();
  }
  nextTool(dir = 1) {
    const l = this.fTools(); if (l.length < 2) return;
    this.save.data.toolSel = l[(l.indexOf(this.currentTool()) + dir + l.length) % l.length];
    this.audio.play('tick');
    this.hud.flashTool?.();
  }
  useTool() {
    if (!this.save.data.tools.scope) { this.toast('Noch kein Werkzeug.', 'Das erste Werkzeug bekommst du in den Wäscheleinen-Weiden.'); return; }
    if (this.currentTool() === 'fork') return this.useFork();
    if (this.currentTool() === 'stamp') return this.stamps.use();
    if (this.currentTool() === 'thread') return this.useThread();
    if (this.currentTool() === 'eraser') return this.useEraser();
    this.carto.startSurvey(this.region, { id: '_frei', name: 'Messfernrohr', x: this.player.position.x, z: this.player.position.z, eye: this.player.headPos, radius: 0, landmarks: [] }, true);
  }

  takeSand(R, id, amount) {
    R.save.sand[id] = true;
    this.save.data.sand += amount;
    this.audio.play('sand');
    this.toast(`Schlafsand +${amount}`, `Zusammen ${this.save.data.sand}. Er wird später auf der Leuchtturm-Insel gebraucht.`, 3);
  }
  takeFind(R, f) {
    R.save.finds[f.id] = true;
    this.audio.play('pickup');
    const n = Object.keys(R.save.finds).length, total = R.finds.filter(x => !x.id.startsWith('pin_')).length;
    this.toast(f.name, `${f.text}  (${n} / ${total})`, 6);
    this.persist();
  }
  takeBeachItem(it, def) {
    it.taken = true; this.save.data.beachFound[def.id] = true;
    this.audio.play('pickup');
    this.toast(def.name, def.text, 6);
    this.persist();
  }
  takeLetter(id) {
    if (this.save.data.letters[id]) return;
    this.save.data.letters[id] = true;
    this.audio.play('paper');
    const L = LETTERS[id];
    setTimeout(() => { if (this.state === 'play') { this.openPanel(); this.menus.showPaper(L.title, L.text, 'Briefe stehen im Tagebuch unter „Briefe“.'); } else this.toast(`Brief: ${L.title}`, 'Im Tagebuch unter „Briefe“.'); }, 200);
    this.persist();
  }
  takeTrace(id) {
    this.save.data.traces[id] = true;
    this.audio.play('pickup');
    const T = TRACES[id];
    this.toast(`Nachtrand-Spur: ${T.name}`, T.text, 8);
    this.persist();
  }
  takePin(R, id) {
    R.save.pins[id] = true;
    this.audio.play('pickup');
    const n = Object.keys(R.save.pins).length;
    this.toast('Wäscheklammer', n < 3 ? `${n} von 3.` : 'Alle drei. Bring sie der Mutter im siebten Stock.', 5);
    this.persist();
  }
  takeHand(R, i) {
    R.save.hands[i] = true;
    this.audio.play('pickup');
    const n = Object.keys(R.save.hands).length;
    this.toast('Ein Uhrzeiger', n < 2 ? 'Einer fehlt noch.' : 'Beide gefunden. Zurück zur Kuh.');
    if (n >= 2) this.quests.set('r1_cow', 'back', true);
    this.persist();
  }
  takeMemory(id) {
    this.save.data.memories[id] = true;
    this.audio.play('memory');
    const M = MEMORIES[id];
    this.openPanel();
    this.menus.showPaper(`Kernerinnerung: ${M.title}`, M.text, 'Bring sie ins Archiv im Leuchtturm.');
    this.persist();
  }
  takeShard(id) {
    this.save.data.shards[id] = true;
    this.audio.play('shard');
    this.cameraRig.shake(0.2);
    this.toast('Eine Lichtscherbe', 'Sie ist warm und summt. Der Turm auf der Leuchtturm-Insel wartet darauf.', 7);
    this.quests.set(id + '_main', 'home', true);
    if (id === 'r1') this.quests.set('hub_main', 'tower', true);
    this.persist();
  }
  memoryTitle(id) { return MEMORIES[id]?.title || id; }
  pendingShards() { return Object.keys(this.save.data.shards).filter(id => !this.save.data.shardsPlaced[id]); }

  placeShards() {
    const pend = this.pendingShards();
    if (!pend.length) { this.toast('Der Lichtsockel ist kalt.', `${Object.keys(this.save.data.shardsPlaced).length} von 8 Scherben. Jede Region hat eine.`); return; }
    for (const id of pend) this.save.data.shardsPlaced[id] = true;
    this.audio.play('beacon'); this.audio.play('shard');
    this.cameraRig.shake(0.3);
    const n = Object.keys(this.save.data.shardsPlaced).length;
    this.toast(`Ein Stockwerk leuchtet (${n} / 8)`, 'Der Lichtstrahl reicht jetzt weiter über das Meer.', 7);
    for (const id of pend) if (this.quests.active(id + '_main')) this.quests.finish(id + '_main');
    if (pend.includes('r1')) this.quests.set('hub_main', 'memory', true);
    if (pend.includes('r1') && !this.save.data.shardsPlaced.r2) setTimeout(() => this.toast('Der Fährmann kennt einen neuen Weg.', 'Am Steg wartet er: Die Hafenstadt bei Ebbe ist jetzt erreichbar.', 7), 7500);
    else if (pend.includes('r2') && !this.save.data.shardsPlaced.r3) setTimeout(() => this.toast('Der Fährmann kennt einen neuen Weg.', 'Am Steg wartet er: Der Tanzwald ist jetzt erreichbar. Man hört von dort eine Spieluhr.', 7), 7500);
    else if (pend.includes('r3') && !this.save.data.shardsPlaced.r4) setTimeout(() => this.toast('Der Fährmann kennt einen neuen Weg.', 'Am Steg wartet er: Die Papierwüste ist jetzt erreichbar. Von dort weht Papier herüber.', 7), 7500);
    if (n >= 8) setTimeout(() => this.toast('Alle acht Stockwerke brennen.', 'Über dem Archiv öffnet sich eine Luke. Am Lichtsockel geht es hinauf in den Lampenraum.', 8), 7500);
    else if (pend.includes('r7') && !this.save.data.shardsPlaced.r8) setTimeout(() => this.toast('Der Fährmann kennt einen neuen Weg.', 'Am Steg wartet Henrik: Die Unterseite der Karte ist jetzt erreichbar. Er sagt, dort gilt nur, was gezeichnet ist.', 7), 7500);
    else if ((pend.includes('r5') || pend.includes('r6')) && this.save.data.shardsPlaced.r5 && this.save.data.shardsPlaced.r6 && !this.save.data.shardsPlaced.r7) setTimeout(() => this.toast('Der Fährmann kennt einen neuen Weg.', 'Am Steg wartet Henrik: Das Wartezimmer ist jetzt erreichbar. Von dort hört man Uhren ticken, die keine Zeiger haben.', 7), 7500);
    else if (pend.includes('r5') && !this.save.data.shardsPlaced.r6) setTimeout(() => this.toast('Der Fährmann kennt einen neuen Weg.', 'Am Steg wartet er, aber er schaut nicht hin: Die Sturmnacht ist jetzt erreichbar. Von dort hört man Donner.', 7), 7500);
    else if (pend.includes('r4') && !this.save.data.shardsPlaced.r5) setTimeout(() => this.toast('Der Fährmann kennt einen neuen Weg.', 'Am Steg wartet er: Das Haus am Deich ist jetzt erreichbar. Von dort hört man ein Klavier, mal hell, mal dunkel.', 7), 7500);
    this.persist();
  }

  placeMemory(id, v) {
    const S = this.save.data;
    if (S.memoriesPlaced[id]) { const M = MEMORIES[id]; this.openPanel(); this.menus.showPaper(M.title, M.text, 'Kernerinnerung im Archiv'); return; }
    if (!S.memories[id]) { this.toast('Die Vitrine ist leer.', 'Jede Region hat eine Kernerinnerung.'); return; }
    S.memoriesPlaced[id] = true;
    this.region.fillVitrine(v, true);
    this.audio.play('memory');
    this.player.frozen = true; this.state = 'cine'; this.hud.show(false);
    const c = V3(v.x, v.content.position.y + 0.2, v.z);
    const T = this.region.layout.tower;
    const dir = V3(v.x - T.x, 0, v.z - T.z).normalize();
    this.cameraRig.play(7, k => ({ pos: c.clone().addScaledVector(dir, -1.6 + k * 0.8).add(V3(0, 0.5 - k * 0.2, 0)), look: c }), () => {
      this.player.frozen = false; this.state = 'play'; this.hud.show(true);
      this.cameraRig.target.copy(this.player.position).y += 1.5;
      this.toast(`Erinnerung: ${MEMORIES[id].title}`, 'Sie steht jetzt im Archiv.', 6);
      if (id === 'r1') this.quests.finish('hub_main');
      this.persist();
    });
  }

  // ---- Stimmgabel: hält Tanzendes fest, bringt Glas zum Zerspringen ----
  useFork() {
    const now = this.time;
    if (now < (this.forkReady || 0)) return;
    this.forkReady = now + 1.0;
    this.audio.play('fork');
    const R = this.region, p = this.player.position;
    this.forkRing(p.clone().add(V3(0, 1.2, 0)));
    // 1. Glas in Reichweite (Glasglocken, Gewächshäuser, Geheimnisse mit Glas)
    for (const sec of R.secrets || []) if (sec.tool === 'fork' && sec.open && !R.save.secretsOpened?.[sec.id] && Math.hypot(p.x - sec.x, p.z - sec.z) < 8) return this.openSecret(R, sec);
    const fs = (R.freezables || []);
    const glass = fs.find(f => f.glass && !f.broken && f.pos().distanceTo(p) < 6);
    if (glass) return glass.shatter(this);
    // 2. Das Tanzende im Blick (oder der Spiralweg, wenn man darauf steht)
    const cam = this.camera, fwd = V3(0, 0, -1).applyQuaternion(cam.quaternion);
    let best = null, bestScore = -1;
    for (const f of fs) {
      if (f.glass) continue;
      if (f.near && f.near(p)) { best = f; break; }
      const q = f.pos(), d = q.distanceTo(p); if (d > 30) continue;
      const dir = q.clone().sub(cam.position).normalize(), dot = dir.dot(fwd);
      const score = dot - d * 0.004 + (d < 3 ? 0.2 : 0);
      if (dot > 0.9 && score > bestScore) { best = f; bestScore = score; }
    }
    if (!best) { this.toast('Die Stimmgabel summt.', 'Nichts in deinem Blick tanzt gerade.', 2.5); return; }
    best.until = now + (this.settings.data.slowRhythm ? 7 : 5) + (this.save.data.upgrades.resonator ? 2 : 0);
    this.forkRing(best.pos());
    this.hud.subtitle('', `${best.name}: hält still.`, 2, true);
  }
  forkRing(pos) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.5, 40), new THREE.MeshBasicMaterial({ color: 0xa8d8ff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.copy(pos); m.lookAt(this.camera.position); this.scene.add(m);
    const t0 = this.time;
    const step = () => { const k = (this.time - t0) / 0.7; if (k >= 1 || !m.parent) { this.scene.remove(m); m.geometry.dispose(); m.material.dispose(); return; } m.scale.setScalar(1 + k * 6); m.material.opacity = 0.9 * (1 - k); requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  openSecret(R, sec) {
    (R.save.secretsOpened ||= {})[sec.id] = true;
    R.save.secretsSeen[sec.id] = true;
    sec.open(this);
    this.persist();
  }

  inspectSecret(R, sec) {
    if (sec.open && this.save.data.tools[sec.tool] && !R.save.secretsOpened?.[sec.id]) {
      if (sec.tool === 'fork') { this.toast(sec.name, 'Schlag die Stimmgabel an (Tab, dann F).', 4); return; }
      return this.openSecret(R, sec);
    }
    if (R.save.secretsOpened?.[sec.id]) { this.toast(sec.name, sec.openedText || 'Hier ist nichts mehr verborgen.', 4); return; }
    if (sec.tool === 'lantern' && this.save.data.tools.lantern) {
      (R.save.secretsOpened ||= {})[sec.id] = true; R.save.secretsSeen[sec.id] = true;
      this.save.data.sand += 10; this.audio.play('shard');
      this.toast(sec.name, `${LANTERN_SECRETS[sec.id] || 'Im Laternenlicht zeigt sich, was im Dunkeln lag.'} Schlafsand +10`, 8);
      this.persist(); return;
    }
    if (sec.tool === 'thread' && this.save.data.tools.thread) {
      if (this.player.ghost) { this.toast(sec.name, 'Durchsichtig kann man keinen Faden festmachen.', 4); return; }
      (R.save.secretsOpened ||= {})[sec.id] = true; R.save.secretsSeen[sec.id] = true;
      this.save.data.sand += 10; this.audio.play('whoosh');
      this.toast(sec.name, `${THREAD_SECRETS[sec.id] || 'Der Faden spannt sich, und du ziehst dich hinüber.'} Schlafsand +10`, 8);
      this.persist(); return;
    }
    if (sec.tool === 'eraser' && this.save.data.tools.eraser) {
      if (this.player.ghost) { this.toast(sec.name, 'Den Radiergummi kann man nur festhalten, wenn man fest ist.', 4); return; }
      (R.save.secretsOpened ||= {})[sec.id] = true; R.save.secretsSeen[sec.id] = true;
      this.save.data.sand += 10; this.audio.play('erase');
      this.toast(sec.name, `${ERASER_SECRETS[sec.id] || 'Der graue Fleck verschwindet. Darunter war etwas.'} Schlafsand +10`, 8);
      this.persist(); return;
    }
    if (sec.tool === 'sail' && this.save.data.tools.sail) { R.save.secretsSeen[sec.id] = true; this.toast(sec.name, `${sec.text} Mit dem Kartensegel: Hier abspringen und die Leertaste halten.`, 7); this.audio.play('paper'); return; }
    R.save.secretsSeen[sec.id] = true;
    const tool = { boat: 'Faltboot', fork: 'Stimmgabel', sail: 'Kartensegel', eraser: 'Radiergummi', lantern: 'Henriks Laterne', thread: 'Ariadnefaden', stamp: 'Stempelsatz' }[sec.tool];
    this.toast(sec.name, `${sec.text} (Später mit: ${tool})`, 7);
    this.audio.play('paper');
    this.persist();
  }

  // ---- Tragen: das gläserne Ei ----
  carryEgg() {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), new THREE.MeshStandardMaterial({ color: 0xe0f4ff, roughness: 0.18, transparent: true, opacity: 0.75, emissive: 0x80c0ff, emissiveIntensity: 0.8 }));
    m.scale.y = 1.3;
    this.scene.add(m);
    this.carry = { type: 'egg', mesh: m, region: this.region.id };
  }
  // ---- Tragen: die Kerze aus dem Tanzwald (geht nicht kaputt, kehrt bei Regionswechsel heim) ----
  carryCandle(R) {
    const g = new THREE.Group();
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.28, 10), new THREE.MeshStandardMaterial({ color: 0xf2e8d2, emissive: 0x6a4010, emissiveIntensity: 0.3 })); wax.position.y = 0.14; g.add(wax);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.07, 6), new THREE.MeshBasicMaterial({ color: 0xffd080 })); fl.position.y = 0.33; g.add(fl);
    this.scene.add(g);
    this.carry = { type: 'candle', mesh: g, region: R.id };
    R.save.candle = 'carried';
    if (this.quests.at('r3_candle', 'carry')) this.quests.set('r3_candle', 'place', true);
    this.toast('Du trägst die Kerze.', 'Sie leuchtet dir den Weg. Stell sie auf den Tisch im Pavillon, wenn dort getanzt wurde.', 6);
  }
  dropCarry(silent, msg) {
    if (!this.carry) return;
    if (this.carry.type === 'candle') { const rs = this.save.region('r3'); if (rs.candle === 'carried') rs.candle = null; }
    this.scene.remove(this.carry.mesh);
    this.carry = null;
    if (!silent) { this.audio.play('glass'); this.toast(msg || 'Das Ei ist zersprungen.', 'Beim Huhn liegt schon ein neues.'); }
  }
  onPlayerJump() { if (this.carry?.type === 'egg') this.dropCarry(false, 'Klirr. Das Ei ist beim Springen zersprungen.'); }
  deliverEgg() {
    if (this.carry?.type !== 'egg') { this.toast('Ein Nest aus Stroh.', this.quests.done('r1_hen') ? 'Darin glüht ein gläsernes Ei.' : 'Leer. Es wartet auf etwas.'); return; }
    this.dropCarry(true);
    this.quests.finish('r1_hen');
    this.save.data.sand += 6;
    this.toast('Das Ei liegt im Nest.', 'Es glüht. Schlafsand +6', 6);
  }
  ladyArrived(R) {
    const qid = R.id + '_lady';
    if (this.quests.done(qid) || this.state !== 'play') return;
    R.lady.follow = null;
    this.quests.finish(qid, true);
    this.save.data.sand += 8;
    this.dialogue.run(async d => {
      await d.say('Alte Dame', 'Da ist das Wasser. Und ein Boot. Dann ist alles gut.', { voice: 'high' });
      await d.say('Alte Dame', 'Wissen Sie, ich habe früher Karten gemacht. Von Häfen. Man zeichnet das Wasser zuletzt, weil es sich bewegt.', { voice: 'high' });
      await d.say('Alte Dame', 'Danke, Kind. Sie haben ein gutes Gesicht. Es zeigt nach Norden.', { voice: 'high' });
      this.toast(`Erledigt: ${this.quests.def(qid).title}`, 'Schlafsand +8. Du wirst ihr wieder begegnen.', 6);
      R.lady.hidden = true;
    });
  }

  starStone(R) {
    const P = PATTERNS[R.id] || PATTERNS.r1, n = P.stars.length;
    if (this.save.data.constellations[R.id]) { this.toast(P.name, `Ein Sternbild aus ${n} Sternen. Am Leuchtturm gibt es später ein Lied dafür.`); return; }
    if (skyUniforms.uNight.value < 0.4 && !R.alwaysStars) { this.toast('Eingeritzte Punkte im Stein.', `${n} Punkte, verbunden wie ${P.name.replace(/^Die /, 'eine ').replace(/^Der /, 'ein ')}. Nachts zeigt der Himmel dasselbe.`); return; }
    this.stars.open(R);
  }

  sleepMenu() {
    this.persist();
    this.openPanel();
    this.menus.choice('Schlafen', 'Gespeichert. Wie lange willst du schlafen? Jede Nacht spült Neues an den Strand.', [
      { label: 'Bis zum Abend (18 Uhr)', h: 18 }, { label: 'Bis tief in die Nacht (23 Uhr)', h: 23 }, { label: 'Bis zum Morgen (7 Uhr)', h: 7 },
    ]).then(pick => {
      this.closePanels();
      if (!pick) return;
      const fade = $('fade'); fade.classList.add('on'); this.player.frozen = true;
      setTimeout(() => {
        if (pick.h <= this.hour || pick.h === 7) this.newDay();
        this.hour = pick.h; this.atmos.envHour = -99;
        fade.classList.remove('on'); this.player.frozen = false;
        this.toast('Ausgeschlafen.', this.region.id === 'hub' ? 'Am Strand liegt vielleicht etwas Neues.' : '');
        this.persist();
      }, 900);
    });
  }

  // Wer lange am selben Schritt hängt, bekommt einen kleinen Gedanken (Stufe Richtung) und den Weg zum Kartentisch
  stuckCheck(dt) {
    this.stuck ||= { key: '', t: 0, acc: 0 };
    const st = this.stuck; st.acc += dt;
    if (st.acc < 5) return; st.acc = 0;
    const rid = this.region?.id, list = HINTS[rid];
    if (!list) return;
    const h = list.find(x => x.when(this.quests));
    const key = h ? h.id : '';
    if (key !== st.key) { st.key = key; st.t = 0; return; }
    if (!h) return;
    st.t += 5;
    const F = (this.save.data.flags.stuck ||= {});
    if (st.t >= 480 && !F[h.id] && this.state === 'play') {
      F[h.id] = true;
      this.toast(`Ein Gedanke: ${h.title}`, `${h.steps[0]} Mehr verrät der Kartentisch im Wärterhäuschen.`, 9);
      this.audio.play('paper');
    }
  }

  // Kartenblatt aus einer Druckstelle früherer Regionen
  takeSheet(rid) {
    const S = this.save.data;
    (S.sheets ||= {})[rid] = true;
    S.sand += 10;
    this.audio.play('paper'); this.audio.play('pickup');
    const T = SHEETS[rid], n = Object.keys(S.sheets).length;
    this.toast(T.title, `${T.text} (${n} / ${Object.keys(SHEETS).length}, Schlafsand +10)`, 7);
    this.persist();
  }

  // Insel-Ausbau gegen Schlafsand
  buyUpgrade(id) {
    const S = this.save.data, u = UPGRADES.find(x => x.id === id);
    if (!u || S.upgrades[id] || S.sand < u.cost) return false;
    S.sand -= u.cost;
    S.upgrades[id] = true;
    if ((id === 'inkwell' || id === 'cistern') && S.tools.stamp) S.ink = this.stamps.ink() + 1;
    this.audio.play('beacon');
    if (this.region?.buildUpgrade) this.region.buildUpgrade(id, true);
    this.toast(`Gebaut: ${u.name}`, u.text, 7);
    this.persist();
    return true;
  }

  openMapTable() { this.openPanel(); this.menus.showMapTable(); this.audio.play('paper'); if (this.quests.at('hub_main', 'look')) this.quests.set('hub_main', 'ferry'); }
  openToolShelf() { this.openPanel(); this.menus.showToolShelf(); }

  compassMarkers() {
    const R = this.region; if (!R) return [];
    const p = this.player.position, out = [];
    const add = (id, x, z, color, name, dim) => out.push({ id, bearing: bearing(x - p.x, z - p.z), color, name, dim });
    for (const m of R.markers) if (!m.when || m.when()) add(m.id, m.x, m.z, m.color, m.name, m.dim ? m.dim() : false);
    const t = this.quests.target(R.id);
    if (t) add('quest', t.x, t.z, '#f4ecd8', t.name, false);
    return out;
  }

  clockText() {
    const h = Math.floor(this.hour), m = Math.floor((this.hour - h) * 60);
    const part = this.hour < 5 ? 'Nacht' : this.hour < 8 ? 'Morgen' : this.hour < 12 ? 'Vormittag' : this.hour < 17 ? 'Nachmittag' : this.hour < 21 ? 'Abend' : 'Nacht';
    return `${part} · ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  persist() {
    if (this.state === 'title' || !this.player || !this.region) return;
    const S = this.save.data, p = this.player;
    const pos = p.onGround && !p.frozen && !this.vehicle ? p.position : p.lastSafe;
    this.boat.store();
    if (!this.region.scene) { this.save.region(this.region.id).pos = [pos.x, pos.y, pos.z, p.yaw]; S.region = this.region.id; }
    S.hour = this.hour;
    this.mapView.store();
    this.save.write();
  }

  autoQuality(dt) {
    const s = this.settings.data, A = this.autoQ;
    if (!s.autoQuality || this.state !== 'play' || TEST) return;
    A.cooldown -= dt;
    if (A.cooldown > 0) return;
    if (this.debug.fps < 42) A.slow += dt; else A.slow = Math.max(0, A.slow - dt * 2);
    if (A.slow > 6) {
      const i = PRESET_ORDER.indexOf(s.preset);
      if (i > 0) { s.preset = PRESET_ORDER[i - 1]; this.applySettings(); this.hud.toast(`Qualität angepasst: ${PRESETS[s.preset].label}`, 'Abschalten in den Einstellungen unter Grafik.'); }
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
      `Region: ${this.region?.id}  Ort: ${p.x.toFixed(2)} ${p.y.toFixed(2)} ${p.z.toFixed(2)} Blick ${this.player.yaw.toFixed(2)} Modus ${this.player.mode}`,
      `Uhrzeit im Spiel: ${this.clockText()}  Zustand: ${this.state}`,
      `Spielstand: ${JSON.stringify(this.save.data, (k, v) => (k === 'reveal' || k === 'ink' ? '…' : v))}`,
    ].join('\n');
  }
}

function bearing(dx, dz) { const b = Math.atan2(dx, -dz) * 180 / Math.PI; return (b + 360) % 360; }
const frame = () => new Promise(r => requestAnimationFrame(() => r()));
const wait = ms => new Promise(r => setTimeout(r, ms));

export function showError(e) {
  const el = $('error');
  el.classList.remove('hidden');
  el.innerHTML = `<div>Die Tinte ist ausgelaufen. Ein Fehler hat das Spiel angehalten.<br>Drücke F5 zum Neuladen. Wenn es wieder passiert, schick mir bitte diesen Text:<pre>${String(e && e.stack || e).replace(/</g, '&lt;')}</pre></div>`;
}
