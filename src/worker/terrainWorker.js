// Web Worker: erzeugt die Insel abseits des Hauptthreads, damit der Ladebildschirm flüssig bleibt.
import { generateIsland } from './islandGen.js';

self.onmessage = e => {
  const { seed } = e.data;
  try {
    const t0 = performance.now();
    const r = generateIsland(seed, (p, msg) => self.postMessage({ type: 'progress', p, msg }));
    const transfer = [r.heights.buffer, r.splat.buffer, r.grass.buffer, r.slope.buffer, r.trees.buffer, r.rocks.buffer, r.bushes.buffer, r.flowers.buffer];
    self.postMessage({ type: 'done', data: r, ms: performance.now() - t0 }, transfer);
  } catch (err) {
    self.postMessage({ type: 'error', message: String(err && err.stack || err) });
  }
};
