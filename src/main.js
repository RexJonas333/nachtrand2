// Einstieg: Ladebildschirm, Fehlerbehandlung, Start.
import { Game, showError } from './game.js';
import { TEST } from './core/config.js';

const loading = document.getElementById('loading');
const bar = loading.querySelector('.bar i');
const status = loading.querySelector('.status');

addEventListener('error', e => { if (e.error) showError(e.error); });
addEventListener('unhandledrejection', e => showError(e.reason));

function progress(p, msg) {
  bar.style.width = Math.round(p * 100) + '%';
  if (msg) status.textContent = msg;
}

(async () => {
  const game = new Game();
  try {
    await game.boot(progress);
  } catch (e) {
    console.error(e);
    showError(e);
    return;
  }
  game.showTitle();
  game.start();
  loading.classList.add('done');
  setTimeout(() => loading.classList.add('hidden'), 1200);
  if (TEST) window.__ready = true;
})();
