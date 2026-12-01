// Entwicklerwerkzeuge: F3 Leistungsanzeige (immer), F9 Debug-Menü (nur mit ?debug in der Adresse).
import { DEBUG } from '../core/config.js';
import { PRESET_ORDER, PRESETS } from '../core/save.js';
import { LAYOUT } from '../world/islandLayout.js';

export class Debug {
  constructor(game) {
    this.game = game;
    this.perfEl = document.getElementById('perf');
    this.el = document.getElementById('debug');
    this.frames = []; this.acc = 0;
    this.fps = 60; this.ms = 16;
  }
  togglePerf(on = this.perfEl.classList.contains('hidden')) { this.perfEl.classList.toggle('hidden', !on); }

  tick(dt) {
    this.frames.push(dt);
    if (this.frames.length > 120) this.frames.shift();
    this.acc += dt;
    if (this.acc < 0.25) return;
    this.acc = 0;
    const avg = this.frames.reduce((a, b) => a + b, 0) / this.frames.length;
    const worst = Math.max(...this.frames);
    this.fps = 1 / avg; this.ms = avg * 1000;
    if (this.perfEl.classList.contains('hidden')) return;
    const g = this.game, st = g.pipeline.stats, p = g.player.position, mem = g.pipeline.renderer.info.memory;
    this.perfEl.textContent =
      `${this.fps.toFixed(0)} fps  ${this.ms.toFixed(1)} ms  (schlechtestes ${(worst * 1000).toFixed(0)} ms)\n` +
      `Draw Calls ${st.draws}   Dreiecke ${(st.tris / 1000).toFixed(0)} k\n` +
      `Geometrien ${mem.geometries}   Texturen ${mem.textures}\n` +
      `Qualität ${g.settings.preset.label}${g.settings.data.autoQuality ? ' (auto)' : ''}  Pixel ${g.pipeline.pixelRatio.toFixed(2)}\n` +
      `Ort ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}  ${g.player.mode}  ${g.player.groundMat}\n` +
      `Zeit ${g.clockText()}`;
  }

  toggle() {
    if (!DEBUG) { this.game.hud.toast('Debug-Menü nur mit ?debug in der Adresse.'); return; }
    const on = this.el.classList.contains('hidden');
    this.el.classList.toggle('hidden', !on);
    if (on) { this.render(); this.game.input.unlock(); }
  }

  render() {
    const g = this.game;
    this.el.innerHTML = `<b>Debug</b>
      <h4>Tageszeit</h4><label><input type="range" id="dbHour" min="0" max="24" step="0.05" value="${g.hour}"> <span id="dbHourV">${g.clockText()}</span></label>
      <label>Tempo <input type="range" id="dbSpeed" min="0" max="200" step="1" value="${g.timeScale}"></label>
      <h4>Teleport</h4>${LAYOUT.places.map(p => `<button data-tp="${p.id}">${p.name}</button>`).join('')}<button data-tp="top">Treppe oben</button>
      <h4>Qualität</h4>${PRESET_ORDER.map(k => `<button data-q="${k}">${PRESETS[k].label}</button>`).join('')}
      <h4>Figur</h4><button data-a="noclip">Flugmodus: ${g.player.noclip ? 'an' : 'aus'}</button><button data-a="stamina">Ausdauer voll</button>
      <h4>Spielstand</h4><button data-a="beacons">Feuer an</button><button data-a="reveal">Karte aufdecken</button><button data-a="flotsam">Treibgut holen</button><button data-a="wipe">Stand löschen</button>
      <h4>Ansicht</h4><button data-a="cine">Kamerafahrt</button><button data-a="hud">HUD an/aus</button>`;
    const hour = this.el.querySelector('#dbHour');
    hour.oninput = () => { g.hour = parseFloat(hour.value); this.el.querySelector('#dbHourV').textContent = g.clockText(); };
    this.el.querySelector('#dbSpeed').oninput = e => { g.timeScale = parseFloat(e.target.value); };
    this.el.onclick = e => {
      const t = e.target;
      if (t.dataset.tp) {
        if (t.dataset.tp === 'top') { const s = g.props.stairsTop; g.player.place(s.x + 0.6, s.z, 0); g.player.position.y = s.y + 0.1; }
        else { const p = LAYOUT.places.find(p => p.id === t.dataset.tp); g.player.place(p.x + 3, p.z + 3, Math.PI); }
      }
      if (t.dataset.q) { g.settings.data.preset = t.dataset.q; g.settings.data.autoQuality = false; g.applySettings(); }
      const a = t.dataset.a;
      if (a === 'noclip') { g.player.noclip = !g.player.noclip; this.render(); }
      if (a === 'stamina') g.player.stamina = 100;
      if (a === 'beacons') for (const b of g.props.beacons) g.lightBeacon(b.id, true);
      if (a === 'reveal') { g.map.revealAt(0, 0, 400); g.save.data.reveal = g.map.serialize(); }
      if (a === 'flotsam') for (const f of LAYOUT.flotsam) g.collectFlotsam(f.id, true);
      if (a === 'wipe') { g.save.wipe(); location.reload(); }
      if (a === 'cine') g.introFlight(() => {});
      if (a === 'hud') g.hud.el.classList.toggle('hidden');
    };
  }
}
