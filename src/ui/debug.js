// Entwicklerwerkzeuge: F3 Leistungsanzeige (immer), F9 Debug-Menü (nur mit ?debug in der Adresse).
import { DEBUG } from '../core/config.js';
import { PRESET_ORDER, PRESETS } from '../core/save.js';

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
      `${g.region?.name || ''}  ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}  ${g.player.mode}  ${g.player.groundMat}\n` +
      `Zeit ${g.clockText()}  Zustand ${g.state}`;
  }

  toggle() {
    if (!DEBUG) { this.game.hud.toast('Debug-Menü nur mit ?debug in der Adresse.'); return; }
    const on = this.el.classList.contains('hidden');
    this.el.classList.toggle('hidden', !on);
    if (on) { this.render(); this.game.input.unlock(); }
  }

  render() {
    const g = this.game, R = g.region;
    const places = [];
    if (R) {
      places.push(['Steg', R.pier.start.x, R.pier.start.z]);
      for (const b of R.beacons) places.push([b.name, b.x + 2, b.z + 2]);
      for (const sp of R.surveyPoints) places.push(['VP ' + sp.name, sp.eye.x + 0.8, sp.eye.z + 0.8, sp.eye.y - 1.5]);
      for (const l of R.layout.labels || []) places.push([l.name, l.x, l.z]);
    }
    this.el.innerHTML = `<b>Debug</b> · ${R ? R.name : ''}
      <h4>Tageszeit</h4><label><input type="range" id="dbHour" min="0" max="24" step="0.05" value="${g.hour}"> <span id="dbHourV">${g.clockText()}</span></label>
      <label>Tempo <input type="range" id="dbSpeed" min="0" max="200" step="1" value="${g.timeScale}"></label>
      <h4>Region</h4><button data-r="hub">Leuchtturm-Insel</button><button data-r="r1">Wäscheleinen-Weiden</button><button data-r="r2">Hafenstadt</button><button data-r="r3">Tanzwald</button><button data-r="r4">Papierwüste</button><button data-r="r5">Haus am Deich</button><button data-r="r6">Sturmnacht</button><button data-r="r7">Wartezimmer</button><button data-r="r8">Unterseite</button>
      <h4>Teleport</h4>${places.map((p, i) => `<button data-tp="${i}">${p[0]}</button>`).join('')}
      <h4>Qualität</h4>${PRESET_ORDER.map(k => `<button data-q="${k}">${PRESETS[k].label}</button>`).join('')}
      <h4>Figur</h4><button data-a="noclip">Flugmodus: ${g.player.noclip ? 'an' : 'aus'}</button><button data-a="stamina">Ausdauer voll</button>
      <h4>Fortschritt</h4><button data-a="scope">Messfernrohr</button><button data-a="horn">Muschelhorn</button><button data-a="survey">Vermessung fertig</button><button data-a="wind">Wind drehen</button>
      <button data-a="beacons">Feuer an</button><button data-a="reveal">Karte aufdecken</button><button data-a="pins">Klammern</button><button data-a="shard">Scherbe</button>
      ${R && R.city ? `<h4>Hafenstadt</h4><button data-a="boat">Faltboot</button><button data-a="tA">Glocke A</button><button data-a="tB">Glocke B</button><button data-a="tC">Glocke C</button><button data-a="crane">Kranglocke</button><button data-a="amt">Ins Amt</button><button data-a="drawers">Schubladen</button>` : ''}
      ${R && R.id === 'r3' ? `<h4>Tanzwald</h4><button data-a="fork">Stimmgabel</button><button data-a="bandC">Grille</button><button data-a="bandO">Eule</button><button data-a="bandW">Specht</button><button data-a="pauseNow">Zur Pause</button><button data-a="waltz">Walzer automatisch</button>` : ''}
      ${R && R.id === 'r4' ? `<h4>Papierwüste</h4><button data-a="stamp">Stempelsatz</button><button data-a="ink">Tinte voll</button><button data-a="bridgeE6">Brücke E6</button><button data-a="gate">Tor im Sand</button><button data-a="caravan">Karawane los</button><button data-a="toOasis">Zur Oase</button>` : ''}
      ${R && R.id === 'r5' ? `<h4>Haus am Deich</h4><button data-a="sail">Kartensegel</button><button data-a="s_fruehling">Frühling</button><button data-a="s_sommer">Sommer</button><button data-a="s_herbst">Herbst</button><button data-a="s_winter">Winter</button><button data-a="ingr">Alle Zutaten</button><button data-a="toAttic">Auf den First</button><button data-a="toKitchen">In die Küche</button>` : ''}
      ${R && R.id === 'r6' ? `<h4>Sturmnacht</h4><button data-a="lantern">Laterne</button><button data-a="frags">Alle Wörter</button><button data-a="calm">Sturm still</button><button data-a="flash">Blitz jetzt</button><button data-a="toWreck">Zum Wrack</button><button data-a="toHallig">Zur Hallig</button><button data-a="toHut">In den Funkraum</button><button data-a="toGallery">Auf die Galerie</button><button data-a="toGrund">Zum Meeresgrund</button>` : ''}
      ${R && R.id === 'r7' ? `<h4>Wartezimmer</h4><button data-a="thread">Faden</button><button data-a="ghost">Durchsichtig</button><button data-a="solid">Fest</button><button data-a="glyphs">I L S E</button><button data-a="board7">Tafel richtig</button><button data-a="toMaze">Ins Labyrinth</button><button data-a="toSaal">In den Speisesaal</button><button data-a="toGarden">In den Garten</button><button data-a="toRidge">Aufs Dach</button>` : ''}
      ${R && R.id === 'r8' ? `<h4>Unterseite</h4><button data-a="eraser">Radiergummi</button><button data-a="echoes">Alle Echos</button><button data-a="toShore">Zum Ufer</button><button data-a="toRanzen">In den Ranzen</button><button data-a="toEdge">Zur Papierkante</button><button data-a="talk8">Gespräch fertig</button>` : ''}
      <h4>Finale</h4><button data-a="all8">Alles für das Finale</button><button data-a="toLamp">Lampenraum</button><button data-a="endL">Ende Licht</button><button data-a="endF">Ende Flut</button><button data-a="endK">Ende Karte</button><button data-a="hotel">Hotel</button><button data-a="ngp">Neues Spiel+</button><button data-a="photo">Fotomodus</button>
      <h4>Insel</h4><button data-a="sand">Schlafsand +100</button><button data-a="allUpg">Alle Ausbauten</button>
      <h4>Spielstand</h4><button data-a="save">Speichern</button><button data-a="wipe">Stand löschen</button>
      <h4>Ansicht</h4><button data-a="hud">HUD an/aus</button>`;
    const hour = this.el.querySelector('#dbHour');
    hour.oninput = () => { g.hour = parseFloat(hour.value); g.atmos.envHour = -99; this.el.querySelector('#dbHourV').textContent = g.clockText(); };
    this.el.querySelector('#dbSpeed').oninput = e => { g.timeScale = parseFloat(e.target.value); };
    this.el.onclick = e => {
      const t = e.target;
      if (t.dataset.r) g.loadRegion(t.dataset.r).then(() => this.render());
      if (t.dataset.tp) { const p = places[+t.dataset.tp]; g.player.place(p[1], p[2], Math.PI); if (p[3] !== undefined) g.player.position.y = p[3]; }
      if (t.dataset.q) { g.settings.data.preset = t.dataset.q; g.settings.data.autoQuality = false; g.applySettings(); }
      const a = t.dataset.a, S = g.save.data;
      if (a === 'noclip') { g.player.noclip = !g.player.noclip; this.render(); }
      if (a === 'stamina') g.player.stamina = 100;
      if (a === 'scope') S.tools.scope = true;
      if (a === 'horn') S.horn = true;
      if (a === 'survey') g.carto.debugComplete();
      if (a === 'wind' && R?.windVec) g.turnWind(R);
      if (a === 'beacons') for (const b of R.beacons) R.save.beacons[b.id] = true;
      if (a === 'reveal') { g.mapView.revealAt(0, 0, 400); g.mapView.store(); }
      if (a === 'pins' && R.id === 'r1') { R.save.pins = { weizen: true, bach: true, nadel: true }; g.quests.set('r1_main', 'pins', true); }
      if (a === 'shard') { const id = R && R.id !== 'hub' ? R.id : 'r1'; S.shards[id] = true; S.memories[id] = true; g.quests.set(id + '_main', 'home', true); if (id === 'r1') g.quests.set('hub_main', 'tower', true); }
      if (a === 'boat') S.tools.boat = true;
      if (a && a[0] === 't' && a.length === 2 && R.city) R.ringBell({ q: a[1], swing: 0 });
      if (a === 'crane' && R.crane) R.ringCrane({ swing: 0 });
      if (a === 'amt' && R.enterAmt) R.enterAmt();
      if (a === 'drawers' && R.drawers) { S.flags.r2Key = true; for (const id of Object.keys(R.drawers)) R.save.drawers[id] = id !== 'd4'; }
      if (a === 'fork') { S.tools.fork = true; S.toolSel = 'fork'; }
      if (a && a.startsWith('band') && R.joinBand) { const id = { bandC: 'cricket', bandO: 'owl', bandW: 'woodpecker' }[a]; if (id === 'cricket') R.save.band.cricketFree = true; R.joinBand(id); }
      if (a === 'pauseNow') { const rh = g.rhythm; rh.jump((rh.cycle + 1) * rh.cycleBeats - 3.05); }
      if (a === 'waltz') window.__autoWaltz = !window.__autoWaltz;
      if (a === 'stamp') { S.tools.stamp = true; S.toolSel = 'stamp'; S.ink = g.stamps.max(); }
      if (a === 'ink') S.ink = g.stamps.max();
      if (a === 'bridgeE6' && R.printSpots) { const sp = R.printSpots.find(p => p.id === 'canyon_E6'); if (sp && !R.save.prints[sp.id]) g.stamps.print(R, sp, 'bridge', true); }
      if (a === 'gate' && R.openGate && !R.save.gate) R.openGate();
      if (a === 'caravan' && R.ringBell) { R.save.gate = true; R.ringBell(R.save.caravan === 1 ? 'east' : 'west'); }
      if (a === 'toOasis' && R.id === 'r4') { g.player.place(100, -80, Math.PI); }
      if (a === 'sail') { S.tools.sail = true; if (R.id === 'r5' && g.quests.at('r5_main', 'arrive')) g.quests.set('r5_main', 'kitchen', true); }
      if (a && a.startsWith('s_') && R.setSeason) R.setSeason(a.slice(2));
      if (a === 'ingr' && R.id === 'r5') { if (!g.quests.reached('r5_main', 'ingredients')) g.quests.set('r5_main', 'ingredients', true); R.save.ing = { kirschen: true, schnee: true, aepfel: true, blueten: true }; g.quests.set('r5_main', 'cake', true); }
      if (a === 'toAttic' && R.id === 'r5') g.player.place(6, -100, Math.PI / 2);
      if (a === 'toKitchen' && R.id === 'r5') g.player.place(0, 32, Math.PI);
      if (R?.id === 'r6') {
        if (a === 'lantern') { S.tools.lantern = true; if (g.quests.at('r6_main', 'arrive')) g.quests.set('r6_main', 'waves', true); }
        if (a === 'frags') { for (let i = 0; i < 5; i++) R.save.frags[i] = true; if (!g.quests.reached('r6_main', 'radio')) { if (!g.quests.reached('r6_main', 'message')) g.quests.set('r6_main', 'message', true); g.quests.set('r6_main', 'radio', true); } }
        if (a === 'calm') { R.save.calm = true; R.lit = true; g.audio.setTheme('r6calm'); }
        if (a === 'flash') { const c = R.storm; c.t = Math.ceil(c.t / 27.9) * 27.9 + 1.4; }
        if (a === 'toWreck') g.teleport(-14, 118, 0.35, '', 1.9);
        if (a === 'toHallig') g.player.place(0, -4, Math.PI);
        if (a === 'toHut') g.teleport(13, -47.4, Math.PI / 2, '', R.hutY + 0.05);
        if (a === 'toGallery') g.teleport(8 - 2.6, -54 - 1.4, 0, '', R.galleryY + 0.05);
        if (a === 'toGrund') g.player.place(-84, -46, -Math.PI / 2);
      }
      if (R?.id === 'r7') {
        if (a === 'thread') { S.tools.thread = true; S.toolSel = 'thread'; }
        if (a === 'ghost') g.setGhost(true);
        if (a === 'solid') g.setGhost(false);
        if (a === 'glyphs') { if (!g.quests.reached('r7_main', 'letters')) { if (!g.quests.active('r7_main')) g.quests.start('r7_main', true); g.quests.set('r7_main', 'letters', true); } for (const k of ['I', 'L', 'S', 'E']) if (!R.save.glyphs[k]) R.addGlyph(k); }
        if (a === 'board7' && g.quests.at('r7_main', 'board')) { R.save.board = [0, 1, 2, 3]; R.solveBoard(); }
        if (a === 'toMaze') g.teleport(-44, -10, -Math.PI / 2, '', R.gy + 0.05);
        if (a === 'toSaal') g.teleport(47, -20, Math.PI / 2, '', R.gy + 0.05);
        if (a === 'toGarden') g.player.place(44, 60, Math.PI / 2);
        if (a === 'toRidge') g.teleport(20, -10, 0, '', R.ridgeY + 0.05);
      }
      if (R?.id === 'r8') {
        if (a === 'eraser') { S.tools.eraser = true; S.toolSel = 'eraser'; }
        if (a === 'echoes') { for (const k of [0, 1, 2]) R.save.echoes[k] = true; if (g.quests.at('r8_main', 'echoes')) g.quests.set('r8_main', 'ufer', true); }
        if (a === 'toShore') g.player.place(-88, 2, -Math.PI / 2);
        if (a === 'toRanzen') g.teleport(0, -54, Math.PI, '', R.ranzen.y + 0.05);
        if (a === 'toEdge') g.player.place(108, 30, Math.PI / 2);
        if (a === 'talk8') { S.flags.r8talk = true; S.flags.r8topics = { henrik: true, anke: true, karte: true, ende: true }; }
      }
      if (a === 'all8') {
        for (const r of ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8']) { S.shards[r] = S.shardsPlaced[r] = S.memories[r] = S.memoriesPlaced[r] = S.traces[r] = S.known[r] = true; }
        for (const r of ['r2', 'r5', 'r6', 'r7']) S.decisions[r] ||= 'keep';
        S.flags.r8talk = true; S.tools.eraser = true; S.horn = true;
      }
      if (a === 'toLamp') g.finale.ascend();
      if (a === 'endL') g.finale.start('licht');
      if (a === 'endF') g.finale.start('flut');
      if (a === 'endK') g.finale.start('karte');
      if (a === 'hotel') { S.tools.eraser = true; for (const r of ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8']) S.traces[r] = true; g.finale.inkStain(); }
      if (a === 'ngp') { S.flags.finished = true; S.tools.eraser = true; g.ngp.start(); }
      if (a === 'photo') { g.state = 'play'; g.player.frozen = false; g.photo.open(); }
      if (a === 'sand') S.sand += 100;
      if (a === 'allUpg') for (const id of ['lanterns', 'rake', 'inkwell', 'resonator', 'boatyard', 'lens', 'dovecote', 'cabinet', 'cistern', 'greenhouse', 'chimes', 'signal']) { S.upgrades[id] = true; if (R?.buildUpgrade) R.buildUpgrade(id, false); }
      if (a === 'save') g.persist();
      if (a === 'wipe') { g.save.wipe(); location.reload(); }
      if (a === 'hud') g.hud.el.classList.toggle('hidden');
    };
  }
}
