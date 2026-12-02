// Web Worker: erzeugt eine Insel abseits des Hauptthreads, damit Lade- und Überfahrtsbilder flüssig bleiben.
import { generateIsland } from './islandGen.js';

self.onmessage = e => {
  const { layout } = e.data;
  try {
    const t0 = performance.now();
    const r = generateIsland(layout, (p, msg) => self.postMessage({ type: 'progress', p, msg }));
    const transfer = [r.heights.buffer, r.splat.buffer, r.grass.buffer, r.wheat.buffer, r.slope.buffer, r.trees.buffer, r.rocks.buffer, r.bushes.buffer, r.flowers.buffer];
    self.postMessage({ type: 'done', data: r, ms: performance.now() - t0 }, transfer);
  } catch (err) {
    self.postMessage({ type: 'error', message: String(err && err.stack || err) });
  }
};
