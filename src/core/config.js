// Zentrale Konstanten. Alles, was Welt und Physik gemeinsam brauchen, steht hier.
const params = new URLSearchParams(globalThis.location?.search ?? '');

export const VERSION = '0.2.0-phase1';
export const DEBUG = params.has('debug');
export const TEST = params.has('test');           // Testmodus für Playwright: keine Pointer-Lock-Pflicht, feste Zeit
export const SEED = Number(params.get('seed') || 1931);

export const WORLD = {
  size: 512,          // Kantenlänge der Höhenkarte in Metern
  res: 1,             // Meter pro Höhenkarten-Zelle
  chunk: 128,          // Kantenlänge einer Geländekachel
  seaLevel: 0,
  islandRadius: 190,  // ergibt eine Insel von etwa 400 × 400 m
};
WORLD.n = WORLD.size / WORLD.res + 1; // Stützpunkte pro Kante (513)
WORLD.half = WORLD.size / 2;

export const PHYS = {
  gravity: 24,
  walk: 4.3,
  run: 7.6,
  airControl: 0.35,
  jump: 8.6,
  glideFall: 2.0,
  glideSpeed: 9.0,
  slopeLimit: 0.72,     // Normale.y darunter: zu steil zum Stehen -> klettern oder rutschen
  stepUp: 0.5,
  radius: 0.38,
  height: 1.72,
  climbSpeed: 1.9,
  staminaMax: 100,
};

export const DAY = {
  minutesPerDay: 24,    // Echtzeit-Minuten für einen ganzen Tag
  startHour: 17.2,
};

export const STORAGE = {
  save: 'nachtrand2.save.v1',
  settings: 'nachtrand2.settings.v1',
};
