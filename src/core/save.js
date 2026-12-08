// Spielstand und Einstellungen in localStorage. Versioniert, mit sauberem Rückfall bei kaputten Daten.
import { STORAGE } from './config.js';

const SAVE_VERSION = 2;

export function freshRegion() {
  return { visited: false, reveal: null, ink: null, beacons: {}, surveyed: {}, finds: {}, stamps: [], seal: false, secretsSeen: {}, sand: {}, wind: 0, crows: {}, pins: {}, hands: {}, pos: null, pencils: {}, bottles: {}, drawers: {}, crane: 0, band: {}, clues: {}, candle: null, waltz: false, secretsOpened: {}, prints: {}, errata: {}, camel: null, caravan: 0, hintsShown: {}, season: null, ing: {}, cake: false, lamp: null, hide: 0, knots: {}, dog: null, frags: {}, gulls: {}, binos: false, calm: false, doors: {}, glyphs: {}, board: null, visit: false, ball: false, ticket: false, pendel: false, echoes: {}, erased: {}, sharpener: false };
}

export function freshSave() {
  return {
    v: SAVE_VERSION,
    created: Date.now(),
    playTime: 0,
    hour: null,
    day: 0,
    region: 'hub',
    introDone: false,
    known: { hub: true },
    tools: {},              // scope, boat, fork, stamp, sail, lantern, thread, eraser
    horn: false,
    shards: {},             // gefunden
    shardsPlaced: {},       // im Turm eingesetzt
    memories: {},           // gefunden
    memoriesPlaced: {},     // im Archiv
    letters: {},
    traces: {},
    constellations: {},
    sand: 0,
    quests: {},
    met: {},
    flags: {},
    beach: { night: 0, items: [], sand: [] },
    beachFound: {},
    decisions: {},          // Erinnerungs-Entscheidungen: Region -> 'keep' | 'release'
    upgrades: {},           // Werkzeug-Verbesserungen (z. B. glide) und Insel-Ausbauten
    ink: null,              // Tinte im Stempelsatz (Tropfen)
    hints: {},              // aufgedeckte Hinweisstufen am Kartentisch: id -> Stufe
    sheets: {},             // Kartenblätter aus den Druckstellen früherer Regionen
    boat: { state: 'pocket' },
    regions: {},
  };
}

export class SaveStore {
  constructor() { this.data = freshSave(); }
  exists() { try { return !!localStorage.getItem(STORAGE.save); } catch { return false; } }
  load() {
    try {
      const raw = localStorage.getItem(STORAGE.save);
      if (!raw) return false;
      const d = JSON.parse(raw);
      if (!d || d.v !== SAVE_VERSION) return false;
      this.data = Object.assign(freshSave(), d);
      return true;
    } catch (e) { console.warn('Spielstand unlesbar', e); return false; }
  }
  write() {
    try { localStorage.setItem(STORAGE.save, JSON.stringify(this.data)); return true; } catch (e) { console.warn('Speichern fehlgeschlagen', e); return false; }
  }
  reset() { this.data = freshSave(); }
  region(id) {
    const r = this.data.regions[id];
    if (!r) return (this.data.regions[id] = freshRegion());
    if (Object.prototype.propertyIsEnumerable.call(r, '_ok')) delete r._ok;   // alte Spielstände
    if (!r._ok) { for (const [k, v] of Object.entries(freshRegion())) if (!(k in r)) r[k] = v; Object.defineProperty(r, '_ok', { value: true, enumerable: false }); }   // nicht mitgespeichert
    return r;
  }
  // Datei-Import: prüft Format und Version, alte Fassungen werden ergänzt
  importText(text) {
    let o; try { o = JSON.parse(text); } catch { return 'Die Datei ist kein gültiger Spielstand.'; }
    const d = o && o.game === 'nachtrand2' ? o.data : o;
    if (!d || typeof d !== 'object' || !d.regions || !d.tools) return 'Die Datei ist kein Spielstand von Nachtrand 2.';
    if (d.v > SAVE_VERSION) return 'Der Spielstand stammt aus einer neueren Fassung des Spiels.';
    this.data = Object.assign(freshSave(), d, { v: SAVE_VERSION });
    return this.write() ? true : 'Speichern im Browser ist fehlgeschlagen.';
  }
  wipe() { try { localStorage.removeItem(STORAGE.save); } catch { /* egal */ } this.reset(); }
}

// Qualitätsstufen: alles, was die Grafikkarte belastet, an einer Stelle
export const PRESETS = {
  niedrig: { label: 'Niedrig', pixelRatio: 0.75, shadows: false, shadowSize: 1024, ao: false, bloom: false, smaa: false, grass: 22000, grassFar: 0, env: false, lod: 0.7, water: 0.7 },
  mittel: { label: 'Mittel', pixelRatio: 1.0, shadows: true, shadowSize: 1024, ao: false, bloom: true, smaa: true, grass: 60000, grassFar: 14000, env: true, lod: 1.0, water: 1.0 },
  hoch: { label: 'Hoch', pixelRatio: 1.0, shadows: true, shadowSize: 2048, ao: true, bloom: true, smaa: true, grass: 100000, grassFar: 24000, env: true, lod: 1.25, water: 1.0 },
  ultra: { label: 'Ultra', pixelRatio: 1.0, shadows: true, shadowSize: 4096, ao: true, bloom: true, smaa: true, grass: 180000, grassFar: 50000, env: true, lod: 1.6, water: 1.0 },
};
export const PRESET_ORDER = ['niedrig', 'mittel', 'hoch', 'ultra'];

export function defaultSettings() {
  return {
    preset: 'hoch', autoQuality: true, resScale: 1.0,
    fov: 62, sensitivity: 1.0, invertY: false,
    master: 0.8, music: 0.6, sfx: 0.8, ambience: 0.8,
    subtitles: true, subtitleBg: 0, subtitleSize: 'mittel', uiScale: 1.0,
    reduceMotion: false, grain: true, showFps: false, slowRhythm: false, noFlash: false, flashWarned: false, shapeMarkers: false,
    binds: {},
    dayMinutes: 24,
  };
}

export class Settings {
  constructor() { this.data = defaultSettings(); this.load(); }
  load() {
    try { const raw = localStorage.getItem(STORAGE.settings); if (raw) Object.assign(this.data, JSON.parse(raw)); } catch { /* Standard */ }
    if (!PRESETS[this.data.preset]) this.data.preset = 'hoch';
    if (typeof this.data.subtitleBg === 'boolean') this.data.subtitleBg = this.data.subtitleBg ? 1 : 0;
    if (!this.data.binds || typeof this.data.binds !== 'object') this.data.binds = {};
  }
  write() { try { localStorage.setItem(STORAGE.settings, JSON.stringify(this.data)); } catch { /* egal */ } }
  get preset() { return PRESETS[this.data.preset]; }
}
