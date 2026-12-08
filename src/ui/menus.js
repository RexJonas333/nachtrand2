// Titelbild, Pausenmenü, Einstellungen, Steuerung, Tagebuch, Auswahlfenster und Fehlerbericht.
import { VERSION, DEBUG } from '../core/config.js';
import { PRESETS, PRESET_ORDER } from '../core/save.js';
import { ACTIONS, FIXED, keyName, PAD_HELP } from '../core/input.js';
import { LETTERS, MEMORIES, TRACES, HINTS, R1_FINDS, R2_FINDS, R3_FINDS, R4_FINDS, R5_FINDS, R6_FINDS, R7_FINDS, R8_FINDS, ENDINGS, DAY_FINDS, BEACH_POOL, DECISIONS, SHEETS, UPGRADES } from '../data/texts.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const CONTROLS = [
  ['W A S D', 'Gehen'], ['Umschalt', 'Rennen (kostet Ausdauer)'], ['Leertaste', 'Springen, mit dem Kartensegel in der Luft halten: Gleiten'],
  ['Gegen Steilhang laufen', 'Klettern (Ausdauer)'], ['E', 'Benutzen, aufheben, sprechen'], ['Maus', 'Umsehen, Rad: Abstand'],
  ['F', 'Werkzeug einsetzen'], ['Tab / 1–5', 'Werkzeug wählen'], ['M', 'Karte, Klick: Stempel setzen'], ['J', 'Tagebuch'], ['H', 'Muschelhorn: zurück zum Steg'],
  ['V', 'Ansicht wechseln'], ['P', 'Fotomodus'], ['1–4', 'Antwort im Gespräch wählen'],
  ['Esc', 'Menü'], ['F3', 'Bildrate'], ['F8', 'Fehler melden'], ['F9', 'Entwicklermenü (nur mit ?debug)'],
  ['Gamepad', 'Xbox-Belegung, siehe Einstellungen > Steuerung'], ['Belegung', 'Alle Tasten außer Esc und Zahlen sind unter Einstellungen > Steuerung frei belegbar'],
];

export class Menus {
  constructor(game) {
    this.game = game;
    this.title = $('title'); this.menu = $('menu'); this.journal = $('journal'); this.choiceEl = $('choice'); this.bug = $('bugreport');
    this.stack = [];
  }
  get anyOpen() { return !this.title.classList.contains('hidden') || !this.menu.classList.contains('hidden') || !this.journal.classList.contains('hidden') || !this.choiceEl.classList.contains('hidden') || !this.bug.classList.contains('hidden'); }

  // ---------- Titel ----------
  showTitle() {
    const hasSave = this.game.save.exists();
    this.title.innerHTML = `<div class="tbox">
      <h1>Nachtrand <span>II</span></h1>
      <p class="sub">Das Archipel Unterlid</p>
      <div class="menuList">
        ${hasSave ? '<button data-a="continue">Fortsetzen</button>' : ''}
        ${hasSave && this.game.ngpAvailable() ? '<button data-a="ngplus">Die zweite Karte (Neues Spiel+)</button>' : ''}
        <button data-a="new">${hasSave ? 'Neue Karte beginnen' : 'Beginnen'}</button>
        <button data-a="import">Spielstand aus Datei laden</button>
        <button data-a="settings">Einstellungen</button>
        <button data-a="controls">Steuerung</button>
      </div><p class="importMsg"></p></div>
      <div class="version">${VERSION}${DEBUG ? ' · debug' : ''}</div>`;
    this.title.classList.remove('hidden');
    this.title.onclick = e => {
      const a = e.target.dataset.a; if (!a) return;
      this.game.audio.start(); this.game.audio.play('ui');
      if (a === 'continue') this.game.startGame(false);
      if (a === 'new') {
        if (hasSave && !confirmInline(e.target, 'Wirklich neu? Der alte Stand wird überschrieben.')) return;
        this.game.startGame(true);
      }
      if (a === 'ngplus') {
        if (!confirmInline(e.target, 'Neuer Durchgang bei Tag. Werkzeuge und Ausbauten bleiben, alles andere beginnt neu. Sicher?')) return;
        this.game.ngp.start();
      }
      if (a === 'import') this.importSave(msg => { const m = this.title.querySelector('.importMsg'); if (m) m.textContent = msg; else this.showTitle(); });
      if (a === 'settings') this.showSettings(() => this.showTitle());
      if (a === 'controls') this.showControls(() => this.showTitle());
    };
  }
  // Spielstand als Datei: sichern und laden
  exportSave() {
    const S = this.game.save.data;
    const blob = new Blob([JSON.stringify({ game: 'nachtrand2', version: VERSION, saved: new Date().toISOString(), data: S }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `nachtrand2-spielstand-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  importSave(done) {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = async () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      const r = this.game.save.importText(await f.text());
      done(r === true ? 'Spielstand geladen. „Fortsetzen“ startet ihn.' : r);
      if (r === true) setTimeout(() => this.showTitle(), 1200);
    };
    inp.click();
  }
  hideTitle() { this.title.classList.add('hidden'); }

  // ---------- Pause ----------
  showPause() {
    this.menu.innerHTML = `<div class="sheet"><h2>Pause</h2><div class="menuList">
      <button data-a="resume">Weiter</button>
      <button data-a="map">Karte</button>
      <button data-a="journal">Tagebuch</button>
      <button data-a="settings">Einstellungen</button>
      <button data-a="controls">Steuerung</button>
      <button data-a="save">Speichern</button>
      <button data-a="export">Spielstand als Datei sichern</button>
      <button data-a="title">Zum Titel</button>
    </div></div>`;
    this.menu.classList.remove('hidden');
    this.menu.onclick = e => {
      const a = e.target.dataset.a; if (!a) return;
      this.game.audio.play('ui');
      if (a === 'resume') this.game.resume();
      if (a === 'map') { this.close(); this.game.toggleMap(true); }
      if (a === 'journal') { this.close(); this.showJournal(); }
      if (a === 'settings') this.showSettings(() => this.showPause());
      if (a === 'controls') this.showControls(() => this.showPause());
      if (a === 'save') { this.game.persist(); e.target.textContent = 'Gespeichert'; }
      if (a === 'export') { this.game.persist(); this.exportSave(); e.target.textContent = 'Datei gespeichert'; }
      if (a === 'title') { this.game.persist(); this.game.toTitle(); }
    };
  }
  close() { this.menu.classList.add('hidden'); this.menu.innerHTML = ''; }

  // ---------- Einstellungen ----------
  showSettings(back, tab = 'grafik') {
    const s = this.game.settings.data;
    const sel = (key, opts) => `<select data-k="${key}">${opts.map(([v, l]) => `<option value="${v}" ${String(s[key]) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
    const rng = (key, min, max, step) => `<input type="range" data-k="${key}" min="${min}" max="${max}" step="${step}" value="${s[key]}">`;
    const chk = key => `<input type="checkbox" data-k="${key}" ${s[key] ? 'checked' : ''}>`;
    const row = (label, ctl, hint = '') => `<div class="row"><label>${label}${hint ? `<small>${hint}</small>` : ''}</label>${ctl}</div>`;
    const tabs = {
      grafik: [
        row('Qualität', sel('preset', PRESET_ORDER.map(k => [k, PRESETS[k].label])), 'Schatten, Gras, Verdeckung, Kantenglättung'),
        row('Automatisch anpassen', chk('autoQuality'), 'Senkt die Stufe, wenn die Bildrate dauerhaft fällt'),
        row('Auflösung', rng('resScale', 0.5, 1.25, 0.05), 'Anteil der Bildschirmauflösung'),
        row('Sichtfeld', rng('fov', 50, 90, 1)),
        row('Filmkorn', chk('grain')),
        row('Bildrate anzeigen', chk('showFps'), 'auch mit F3'),
        row('Tageslänge (Minuten)', rng('dayMinutes', 6, 60, 1), 'Echtzeit für einen ganzen Tag'),
      ],
      steuerung: [
        row('Mausempfindlichkeit', rng('sensitivity', 0.3, 2.5, 0.05)),
        row('Y-Achse umkehren', chk('invertY')),
        `<h3 class="sec">Tastenbelegung <small>Klicken, dann neue Taste drücken. Esc bricht ab.</small></h3>`,
        ...ACTIONS.map(([id, def, label]) => row(label, `<button class="btn keyBtn" data-bind="${id}">${keyName(s.binds[id] || def)}</button>`)),
        `<div class="btnRow"><button class="btn" data-a="binddefault">Tasten zurücksetzen</button></div>`,
        `<h3 class="sec">Gamepad (Xbox-Belegung)</h3><div class="keys">${PAD_HELP.map(([k, d]) => `<kbd>${k}</kbd><span>${d}</span>`).join('')}</div>`,
      ],
      audio: [
        row('Gesamt', rng('master', 0, 1, 0.05)), row('Musik', rng('music', 0, 1, 0.05)),
        row('Geräusche', rng('sfx', 0, 1, 0.05)), row('Umgebung', rng('ambience', 0, 1, 0.05)),
      ],
      zugang: [
        row('Untertitel', chk('subtitles')),
        row('Untertitelgröße', sel('subtitleSize', [['klein', 'Klein'], ['mittel', 'Mittel'], ['gross', 'Groß']])),
        row('Untertitel-Hintergrund', sel('subtitleBg', [['0', 'Kein'], ['1', 'Halbtransparent'], ['2', 'Deckend']])),
        row('Formen zusätzlich zur Farbe', chk('shapeMarkers'), 'Kompass: Ziel ▲, Leuchtfeuer ■, Vermessung ◆, Steg ○, Strand ✦'),
        row('Schriftgröße der Anzeige', rng('uiScale', 0.8, 1.6, 0.05)),
        row('Bewegung reduzieren', chk('reduceMotion'), 'Kein Kamerawackeln, kein Sichtfeld-Zoom, keine Körnung'),
        row('Zeitkritische Rätsel langsamer', chk('slowRhythm'), 'Tanzwald-Takt und Blitz-Rhythmus der Sturmnacht laufen etwa 30 % langsamer'),
        row('Keine Blitze', chk('noFlash'), 'Sturmnacht: statt greller Blitze ein ruhiges, helles Leuchten. Für Menschen mit Lichtempfindlichkeit.'),
      ],
    };
    const names = { grafik: 'Grafik', steuerung: 'Steuerung', audio: 'Audio', zugang: 'Barrierefreiheit' };
    this.menu.innerHTML = `<div class="sheet"><h2>Einstellungen</h2>
      <div class="tabs">${Object.keys(tabs).map(k => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${names[k]}</button>`).join('')}</div>
      ${tabs[tab].join('')}
      <div class="btnRow"><button class="btn primary" data-a="back">Zurück</button><button class="btn" data-a="reset">Standard</button></div></div>`;
    this.menu.classList.remove('hidden');
    const apply = el => {
      const k = el.dataset.k; if (!k) return;
      let v = el.type === 'checkbox' ? el.checked : el.type === 'range' ? parseFloat(el.value) : el.value;
      if (k === 'subtitleBg') v = +v;
      s[k] = v;
      if (k === 'preset') s.autoQuality = s.autoQuality; // Benutzerwahl gilt
      this.game.applySettings();
    };
    this.menu.oninput = e => apply(e.target);
    this.menu.onchange = e => apply(e.target);
    this.menu.onclick = e => {
      if (e.target.dataset.t) { this.game.audio.play('ui'); this.showSettings(back, e.target.dataset.t); return; }
      const a = e.target.dataset.a;
      if (a === 'back') { this.game.settings.write(); this.close(); back && back(); }
      if (a === 'reset') { this.game.resetSettings(); this.showSettings(back, tab); }
      if (a === 'binddefault') { s.binds = {}; this.game.applySettings(); this.showSettings(back, tab); }
      const bid = e.target.dataset.bind;
      if (bid) {
        e.target.textContent = 'Taste drücken …'; e.target.classList.add('wait');
        this.game.input.capture = code => {
          if (code !== 'Escape' && !FIXED.has(code)) {
            const cur = this.game.input.bindOf(bid);
            const other = ACTIONS.find(([id]) => id !== bid && this.game.input.bindOf(id) === code);
            const nb = { ...s.binds, [bid]: code };
            if (other) nb[other[0]] = cur;          // Tausch, damit keine Taste doppelt belegt ist
            for (const [id, def] of ACTIONS) if (nb[id] === def) delete nb[id];
            s.binds = nb; this.game.applySettings();
          }
          this.showSettings(back, tab);
        };
      }
    };
  }

  showControls(back) {
    this.menu.innerHTML = `<div class="sheet"><h2>Steuerung</h2><div class="keys">
      ${CONTROLS.map(([k, d]) => `<kbd>${k}</kbd><span>${d}</span>`).join('')}</div>
      <div class="btnRow"><button class="btn primary" data-a="back">Zurück</button></div></div>`;
    this.menu.classList.remove('hidden');
    this.menu.onclick = e => { if (e.target.dataset.a === 'back') { this.close(); back && back(); } };
  }

  // ---------- Tagebuch ----------
  get journalOpen() { return !this.journal.classList.contains('hidden'); }
  showJournal(tab = 'aufgaben') {
    const g = this.game, S = g.save.data;
    const tabs = { aufgaben: 'Aufgaben', bewohner: 'Bewohner', erinnerungen: 'Erinnerungen', briefe: 'Briefe', funde: 'Fundstücke' };
    let body = '';
    if (tab === 'aufgaben') {
      const list = g.quests.list();
      const act = list.filter(q => !q.state.done), done = list.filter(q => q.state.done);
      body = (act.length ? act.map(q => `<div class="entry"><i class="ic" style="background:${q.main ? '#9b1c1c' : '#8a6d45'}"></i><div><b>${esc(q.title)}</b>${q.main ? '' : ' <small>(Nebenaufgabe)</small>'}<br>${esc(q.step.text)}</div></div>`).join('') : '<p class="hint">Keine offenen Aufgaben.</p>') +
        (done.length ? `<h3>Erledigt</h3>${done.map(q => `<div class="entry unknown"><i class="ic"></i><div><b>${esc(q.title)}</b>${q.doneText ? ' – ' + esc(q.doneText) : ''}</div></div>`).join('')}` : '');
    }
    if (tab === 'bewohner') {
      const P = [['vogelscheuche', 'Die Vogelscheuche', 'Hat Angst vor Vögeln. Trägt Stroh und ein schlechtes Gewissen.'], ['kuh', 'Die Kuh mit der Taschenuhr', 'Immer fünf Minuten zu spät. Darauf ist Verlass.'], ['mutter', 'Die Mutter', 'Ohne Gesicht. Hängt im siebten Stock Wäsche auf und summt.'], ['dame', 'Die alte Dame mit dem Stadtplan', 'Sucht den Hafen. Ihr Plan ist von Hamburg.'], ['huhn', 'Das Huhn', 'Legt Eier aus Glas.'],
        ['hafenmeister', 'Der Hafenmeister', 'Eine Motte in Uniform. Fliegt aufs Licht, das ist Berufskrankheit.'], ['bootsbauer', 'Der Bootsbauer aus Papier', 'Knistert bei jeder Bewegung. Faltet Boote aus Seekarten.'],
        ['klaasen', 'Herr Klaasen', 'Ein Fisch im Ölzeug. Liest Wetterberichte vor, am liebsten die von morgen.'], ['kollegin', 'Die Kollegin', 'Tausend Bleistifte im Dutt. Zählt immer mit.'],
        ['radiererin', 'Die Radiererin', 'Ein Mädchen im gelben Regenmantel. Radiert aus, was wehtut.'],
        ['dirigent', 'Der Eulen-Dirigent', 'Im Frack, mit Zylinder. Dirigiert auch, wenn keiner spielt.'], ['mauerblume', 'Die Mauerblume', 'Wächst an der alten Gartenmauer. Wird rot bis in die Wurzeln.'],
        ['cricket', 'Die Geigen-Grille', 'Saß unter Glas, weil sie zu schön gespielt hat.'], ['owl', 'Die Kontrabass-Eule', 'Übt am liebsten im Moor, dort klingt es so schön dumpf.'], ['woodpecker', 'Der Trommel-Specht', 'Klopfte jahrelang an einen Baum, der nicht antwortete.'],
        ['schuhe', 'Zwei Tanzschuhe', 'Schwarz, blank, Schnürsenkel aus Tauwerk. Warten auf jemanden.'], ['kerze', 'Die Kerze', 'Brannte seit dem letzten Ball und wollte endlich ausgehen.'],
        ['geist', 'Der Landvermesser', 'Ein Geist aus Nebel und Messing. Zählt, damit er nicht verschwindet.'], ['fehlerteufel', 'Der Fehlerteufel', 'Wohnt in jedem Buch. Versteckt sich im Komma, wenn jemand korrekturliest.'],
        ['druckerin', 'Die Druckerin', 'Schwarze Hände, grüner Augenschirm. Druckt seit Jahren dieselbe Seekarte.'], ['kamel', 'Das Kamel aus Karten', 'Höcker mit Gebirge, Hals mit Fluss. Wird in der Sonne dünn wie Pauspapier.']];
      body = `<div class="entry"><i class="ic" style="background:#1b1a22"></i><div><b>Der Fährmann</b><br>Rudert. Weiß nicht, von wo.</div></div>` + P.map(([id, n, t]) => S.met[id] ? `<div class="entry"><i class="ic"></i><div><b>${n}</b><br>${t}</div></div>` : `<div class="entry unknown"><i class="ic"></i><div>Noch nicht getroffen.</div></div>`).join('');
    }
    if (tab === 'erinnerungen') {
      const M = MEMORIES;
      body = Object.entries(M).map(([id, m]) => S.memories[id] ? `<div class="entry"><i class="ic" style="background:#d0a040"></i><div><b>${esc(m.title)}</b>${S.memoriesPlaced[id] ? ' <small>(im Archiv)</small>' : ''}<br>${esc(m.text)}</div></div>` : '<div class="entry unknown"><i class="ic"></i><div>Eine Erinnerung fehlt noch.</div></div>').join('') + '<p class="hint">8 Kernerinnerungen, eine pro Region.</p>';
      const dec = Object.entries(S.decisions || {});
      if (dec.length) body += '<h3>Entscheidungen</h3>' + dec.map(([id, c]) => `<div class="entry"><i class="ic" style="background:${c === 'keep' ? '#b07a3a' : '#c8c8c8'}"></i><div><b>${esc(DECISIONS[id].title)}</b> <small>(${c === 'keep' ? 'behalten' : 'losgelassen'})</small><br>${esc(c === 'keep' ? DECISIONS[id].scene : 'Ausradiert. Wo die Erinnerung war, ist jetzt ein heller Fleck auf der Karte.')}</div></div>`).join('');
      const tr = Object.entries(TRACES).filter(([id]) => S.traces[id]);
      if (tr.length) body += '<h3>Nachtrand-Spuren</h3>' + tr.map(([, t]) => `<div class="entry"><i class="ic" style="background:#c89a52"></i><div><b>${esc(t.name)}</b><br>${esc(t.text)}</div></div>`).join('');
      const CON = { r1: ['Die Wäscheklammer', 'Sechs Sterne über dem Leinenhügel.'], r2: ['Der Anker', 'Sieben Sterne über dem Hafen, sichtbar nur, wenn der Regen eine Lücke lässt.'], r3: ['Die Geige', 'Acht Sterne über dem Tanzwald. Der Bogen liegt quer über dem Mammutbaum.'], r4: ['Der Zirkel', 'Sieben Sterne über der Papierwüste. Eine Spitze steht immer still, die andere zieht den Kreis.'], r5: ['Die Kerze', 'Acht Sterne über dem Haus am Deich. Die Flamme flackert, auch wenn kein Wind geht.'], r6: ['Der Turm', 'Sieben Sterne über der Hallig. Im Sturm sieht man sie nur, wenn es blitzt.'], r7: ['Die Stricknadeln', 'Sieben Sterne an der Decke des Speisesaals. Zwei Nadeln über Kreuz und ein Knäuel.'] , r8: ['Der Radiergummi', 'Fünf Sterne im Skizzenhimmel über dem Graphitgebirge. Sie sind nur gezeichnet, aber sie leuchten.']};
      const got = Object.keys(CON).filter(k => S.constellations[k]);
      const ends = Object.keys(S.endings || {});
      if (ends.length) body += '<h3>Enden</h3>' + ends.map(k => `<div class="entry"><i class="ic" style="background:#f0d080"></i><div><b>${esc(ENDINGS[k].title)}</b><br>${esc(ENDINGS[k].text)}</div></div>`).join('');
      if (got.length) body += '<h3>Sternbilder</h3>' + got.map(k => `<div class="entry"><i class="ic" style="background:#6080c0"></i><div><b>${CON[k][0]}</b><br>${CON[k][1]}</div></div>`).join('');
    }
    if (tab === 'briefe') {
      body = Object.entries(LETTERS).map(([id, l]) => S.letters[id] ? `<div class="entry"><i class="ic" style="background:#e9dcc0;border:1px solid #8a6d45"></i><div><b>${esc(l.title)}</b><br><i>${esc(l.text)}</i></div></div>` : '<div class="entry unknown"><i class="ic"></i><div>Ein Brief fehlt.</div></div>').join('') + '<p class="hint">2 Briefe pro Region.</p>';
    }
    if (tab === 'funde') {
      const R = g.region;
      const rf = { r1: R1_FINDS, r2: R2_FINDS, r3: R3_FINDS, r4: R4_FINDS, r5: R5_FINDS, r6: R6_FINDS, r7: R7_FINDS, r8: R8_FINDS }[R?.id] || [];
      body = rf.length ? `<h3>${R.name}</h3>` + rf.map(f => g.save.region(R.id).finds[f.id] ? `<div class="entry"><i class="ic"></i><div><b>${esc(f.name)}</b><br>${esc(f.text)}</div></div>` : '<div class="entry unknown"><i class="ic"></i><div>Noch nicht gefunden.</div></div>').join('') : '';
      const beach = BEACH_POOL.filter(b => S.beachFound[b.id]);
      body += `<h3>Strandgut der Leuchtturm-Insel</h3>` + (beach.length ? beach.map(b => `<div class="entry"><i class="ic" style="background:#7fb6e0"></i><div><b>${esc(b.name)}</b><br>${esc(b.text)}</div></div>`).join('') : '<p class="hint">Jede Nacht spült das Meer etwas an.</p>');
      const sh = Object.entries(SHEETS).filter(([id]) => S.sheets?.[id]);
      body += `<h3>Kartenblätter (${sh.length} / ${Object.keys(SHEETS).length})</h3>` + (sh.length ? sh.map(([, t]) => `<div class="entry"><i class="ic" style="background:#8a80ff"></i><div><b>${esc(t.title)}</b><br>${esc(t.text)}</div></div>`).join('') : '<p class="hint">Druckstellen gibt es auch in früheren Regionen und auf der Leuchtturm-Insel. Dahinter liegen Seiten aus Ilses Atlas.</p>');
      if (S.ngPlus) { const df = DAY_FINDS.filter(f => S.dayFinds?.[f.id]); body += `<h3>Tagesfunde (Die zweite Karte) · ${df.length} / ${DAY_FINDS.length}</h3>` + (df.length ? df.map(f => `<div class="entry"><i class="ic" style="background:#f0e0a0"></i><div><b>${esc(f.name)}</b><br>${esc(f.text)}</div></div>`).join('') : '<p class="hint">Noch keiner. Sie liegen bei Tag in der Nähe der Leuchtfeuer.</p>'); }
      body += `<p class="hint">Schlafsand: ${S.sand}</p>`;
    }
    this.journal.innerHTML = `<div class="paper"><h2>Tagebuch</h2><p class="hint">Tag ${1 + (S.day || 0)} · ${g.region ? g.region.name : ''}</p>
      <div class="tabs">${Object.entries(tabs).map(([k, v]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${v}</button>`).join('')}</div>
      ${body}
      <div class="btnRow"><button class="btn" data-a="close">Schließen (J)</button></div></div>`;
    this.journal.classList.remove('hidden');
    this.journal.onclick = e => { if (e.target.dataset.t) { this.game.audio.play('paper'); this.showJournal(e.target.dataset.t); } if (e.target.dataset.a === 'close') this.game.closePanels(); };
    this.game.audio.play('paper');
  }
  hideJournal() { this.journal.classList.add('hidden'); }

  // Einzelnes Blatt (Brief, Erinnerung)
  showPaper(title, text, hint = '') {
    this.journal.innerHTML = `<div class="paper"><h2>${esc(title)}</h2><p class="hint">${esc(hint)}</p><p style="font-size:18px;line-height:1.6">${esc(text)}</p><div class="btnRow"><button class="btn" data-a="close">Weiter</button></div></div>`;
    this.journal.classList.remove('hidden');
    this.journal.onclick = e => { if (e.target.dataset.a === 'close') this.game.closePanels(); };
  }
  hidePaper() { this.journal.classList.add('hidden'); }

  // Kartentisch im Wärterhäuschen: Archipel-Übersicht, Hinweise (drei Stufen je Rätsel), Inseln und Ausbauten
  showMapTable(tab = 'archipel') {
    const g = this.game, S = g.save.data;
    let body = '';
    const RN = { hub: 'Leuchtturm-Insel', r1: 'Wäscheleinen-Weiden', r2: 'Hafenstadt bei Ebbe', r3: 'Tanzwald', r4: 'Papierwüste', r5: 'Haus am Deich', r6: 'Sturmnacht', r7: 'Wartezimmer', r8: 'Unterseite der Karte' };
    if (tab === 'archipel') {
      body = `<canvas id="archCanvas" width="640" height="420" style="width:100%;margin-top:8px"></canvas><p class="hint">Die Leuchtturm-Insel liegt in der Mitte. Bekannte Inseln sind gezeichnet, die anderen noch Nebel.</p>`;
    } else if (tab === 'hinweise') {
      const lvl = id => S.hints?.[id] ?? 0;
      const groups = Object.entries(HINTS).map(([rid, list]) => [rid, list.filter(h => h.when(g.quests))]).filter(([, l]) => l.length);
      body = groups.length ? '<p class="hint">Jede Stufe verrät mehr: erst die Richtung, dann das Prinzip, zuletzt die Lösung. Aufgedeckte Stufen bleiben offen.</p>' + groups.map(([rid, list]) => `<h3>${RN[rid] || rid}</h3>` + list.map(h => {
        const n = lvl(h.id);
        const shown = h.steps.slice(0, n).map((st, i) => `<p class="hintStep"><b>${['Richtung', 'Prinzip', 'Lösung'][i]}:</b> ${esc(st)}</p>`).join('');
        const next = n < h.steps.length ? `<button class="hintBtn" data-h="${h.id}">${['Richtung', 'Prinzip', 'Lösung'][n]} zeigen</button>` : '';
        return `<div class="hintBox"><b>${esc(h.title)}</b>${shown}${next}</div>`;
      }).join('')).join('') : '<p class="hint">Gerade gibt es kein Rätsel, an dem du festhängst. Oder du hast es noch nicht gefunden.</p>';
    } else if (tab === 'inseln') {
      if (!S.upgrades.dovecote) body = '<p class="hint">Ohne Brieftauben weißt du nur, was du selbst gesehen hast. Mit einem Taubenschlag (Ausbau) bringen sie dir Nachricht von allen Inseln.</p>';
      body += ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8'].filter(id => S.known[id]).map(id => {
        const R = S.regions[id] || {}, n = o => Object.keys(o || {}).length;
        const letters = Object.entries(LETTERS).filter(([, l]) => l.region === id), gotL = letters.filter(([k]) => S.letters[k]).length;
        const fin = n(R.finds), sur = n(R.surveyed), bea = n(R.beacons);
        const dv = !!S.upgrades.dovecote;
        const line = (a, b, label) => `${label}: ${a}${dv ? ' / ' + b : ''}`;
        return `<div class="entry"><i class="ic" style="background:${S.shardsPlaced[id] ? '#ffd890' : '#8a6d45'}"></i><div><b>${RN[id]}</b><br><small>${[line(fin, 12, 'Fundstücke'), line(gotL, 2, 'Briefe'), line(sur, 3, 'Vermessen'), line(bea, 4, 'Leuchtfeuer'), `Erinnerung ${S.memories[id] ? '✓' : dv ? 'fehlt' : '–'}`, `Sternbild ${S.constellations[id] ? '✓' : dv ? 'fehlt' : '–'}`, `Spur ${S.traces[id] ? '✓' : dv ? 'fehlt' : '–'}`, `Kartenblatt ${S.sheets?.[id] ? '✓' : dv ? 'fehlt' : '–'}`].join(' · ')}</small></div></div>`;
      }).join('');
    } else if (tab === 'ausbau') {
      body = `<p class="hint">Schlafsand: <b>${S.sand}</b>. Jeder Ausbau steht danach sichtbar auf der Insel.</p>` + UPGRADES.map(u => {
        const has = !!S.upgrades[u.id], can = S.sand >= u.cost;
        return `<div class="entry ${has ? '' : can ? '' : 'unknown'}"><i class="ic" style="background:${has ? '#d0a040' : '#8a6d45'}"></i><div><b>${esc(u.name)}</b> <small>${has ? '(gebaut)' : u.cost + ' Schlafsand'}</small><br>${esc(u.text)}${has ? '' : `<br><button class="hintBtn" data-u="${u.id}" ${can ? '' : 'disabled style="opacity:.5"'}>Bauen</button>`}</div></div>`;
      }).join('');
    }
    const tabs = { archipel: 'Archipel', hinweise: 'Hinweise', inseln: 'Inseln', ausbau: 'Ausbauten' };
    this.journal.innerHTML = `<div class="paper"><h2>Kartentisch</h2>
      <div class="tabs">${Object.entries(tabs).map(([k, v]) => `<button data-t="${k}" class="${tab === k ? 'on' : ''}">${v}</button>`).join('')}</div>
      ${body}<div class="btnRow"><button class="btn" data-a="close">Schließen</button></div></div>`;
    this.journal.classList.remove('hidden');
    this.journal.onclick = e => {
      const d = e.target.dataset;
      if (d.t) this.showMapTable(d.t);
      if (d.h) { (S.hints ||= {})[d.h] = (S.hints[d.h] || 0) + 1; this.game.audio.play('paper'); this.game.persist(); this.showMapTable('hinweise'); }
      if (d.u) { if (this.game.buyUpgrade(d.u)) this.showMapTable('ausbau'); }
      if (d.a === 'close') this.game.closePanels();
    };
    if (tab === 'archipel') this.drawArchipelago(this.journal.querySelector('#archCanvas'), S);
  }
  drawArchipelago(cv, S) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, cx = W / 2, cy = H / 2;
    g.fillStyle = 'rgba(60,80,110,0.12)'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(60,80,110,0.25)';
    for (let r = 40; r < 260; r += 40) { g.beginPath(); g.ellipse(cx, cy, r * 1.4, r, 0, 0, 6.28); g.stroke(); }
    const names = [['r1', 'Wäscheleinen-Weiden', 2.4], ['r2', 'Hafenstadt bei Ebbe', 1.6], ['r3', 'Tanzwald', 0.8], ['r4', 'Papierwüste', 0], ['r5', 'Haus am Deich', -0.8], ['r6', 'Sturmnacht', -1.6], ['r7', 'Wartezimmer', -2.4], ['r8', 'Unterseite der Karte', 3.14]];
    g.font = 'italic 14px Georgia'; g.textAlign = 'center';
    for (const [id, n, a] of names) {
      const x = cx + Math.cos(a) * 230, y = cy + Math.sin(a) * 150;
      const known = S.known[id];
      g.fillStyle = known ? 'rgba(110,90,50,0.8)' : 'rgba(120,110,100,0.25)';
      g.beginPath(); g.ellipse(x, y, 34, 20, a, 0, 6.28); g.fill();
      if (S.shardsPlaced[id]) { g.fillStyle = '#ffd890'; g.beginPath(); g.arc(x, y, 6, 0, 6.28); g.fill(); }
      g.fillStyle = known ? '#2b2116' : 'rgba(80,70,60,0.5)'; g.fillText(known ? n : '?', x, y + 36);
    }
    g.fillStyle = '#3a2412'; g.beginPath(); g.arc(cx, cy, 14, 0, 6.28); g.fill();
    const lit = Object.keys(S.shardsPlaced).length;
    if (lit) { g.strokeStyle = 'rgba(255,200,100,0.6)'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(1.6) * 180, cy + Math.sin(1.6) * 120); g.stroke(); }
    g.fillStyle = '#2b2116'; g.fillText('Leuchtturm', cx, cy + 32);
  }

  // Werkzeugregal
  showToolShelf() {
    const S = this.game.save.data;
    const T = [['scope', 'Messfernrohr', '◎', 'Vermessen, weit sehen (F).'], ['boat', 'Faltboot', '⛵', ''], ['fork', 'Stimmgabel', '♪', ''], ['stamp', 'Stempelsatz', '✦', ''], ['sail', 'Kartensegel', '◭', ''], ['lantern', 'Henriks Laterne', '☀', ''], ['thread', 'Ariadnefaden', '∞', ''], ['eraser', 'Radiergummi', '▭', '']];
    this.journal.innerHTML = `<div class="paper"><h2>Werkzeugregal</h2><p class="hint">Acht Plätze. Jedes Werkzeug öffnet später etwas in den Regionen, an denen du schon warst.</p>
      <div class="toolSlots">${T.map(([id, n, sym, d]) => S.tools[id] ? `<div><b>${sym}</b>${n}<br><small>${d}</small></div>` : `<div class="off"><b>·</b>leer</div>`).join('')}</div>
      <p class="hint" style="margin-top:14px">Muschelhorn: ${S.horn ? 'immer dabei (H)' : 'noch nicht'}</p>
      <div class="btnRow"><button class="btn" data-a="close">Schließen</button></div></div>`;
    this.journal.classList.remove('hidden');
    this.journal.onclick = e => { if (e.target.dataset.a === 'close') this.game.closePanels(); };
  }

  // ---------- Auswahl (z. B. Schnellreise) ----------
  choice(title, hint, options) {
    return new Promise(resolve => {
      this.choiceEl.innerHTML = `<div class="paper"><h2>${esc(title)}</h2><p class="hint">${esc(hint)}</p>
        <div class="choiceList">${options.map((o, i) => `<button data-i="${i}" ${o.disabled ? 'disabled style="opacity:.5"' : ''}>${esc(o.label)}</button>`).join('')}
        <button data-i="-1">Abbrechen</button></div></div>`;
      this.choiceEl.classList.remove('hidden');
      this.choiceResolve = resolve;
      this.choiceEl.onclick = e => {
        const i = e.target.dataset.i; if (i == null) return;
        this.game.audio.play('ui');
        this.choiceEl.classList.add('hidden');
        this.choiceResolve = null;
        resolve(+i >= 0 ? options[+i] : null);
      };
      const first = this.choiceEl.querySelector('button'); if (first) first.focus();
    });
  }
  cancelChoice() { if (this.choiceResolve) { this.choiceEl.classList.add('hidden'); const r = this.choiceResolve; this.choiceResolve = null; r(null); } }

  // ---------- Fehlerbericht (F8) ----------
  showBugReport(report) {
    this.bug.innerHTML = `<div class="paper"><h2>Fehler melden</h2>
      <p class="hint">Was ist passiert? Der Bericht enthält Ort, Einstellungen, Bildrate und Grafikkarte. Keine persönlichen Daten.</p>
      <textarea id="bugText" placeholder="Was hast du gemacht, was ist passiert, was hättest du erwartet?"></textarea>
      <div class="btnRow"><button class="btn primary" data-a="copy">In die Zwischenablage</button><button class="btn" data-a="file">Als Datei speichern</button><button class="btn" data-a="close">Schließen</button></div>
      <p class="hint" id="bugMsg"></p></div>`;
    this.bug.classList.remove('hidden');
    const ta = this.bug.querySelector('#bugText'); ta.focus();
    const full = () => `Beschreibung:\n${ta.value}\n\n--- Technischer Bericht ---\n${report}`;
    this.bug.onclick = async e => {
      const a = e.target.dataset.a;
      const msg = this.bug.querySelector('#bugMsg');
      if (a === 'copy') { try { await navigator.clipboard.writeText(full()); msg.textContent = 'Kopiert. Du kannst ihn jetzt einfügen und an mich schicken.'; } catch { msg.textContent = 'Kopieren nicht erlaubt – nimm „Als Datei speichern“.'; } }
      if (a === 'file') {
        const blob = new Blob([full()], { type: 'text/plain' });
        const link = document.createElement('a'); link.href = URL.createObjectURL(blob);
        link.download = `nachtrand2-fehler-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.txt`; link.click();
        msg.textContent = 'Gespeichert im Download-Ordner.';
      }
      if (a === 'close') this.game.closePanels();
    };
  }
  hideBugReport() { this.bug.classList.add('hidden'); }
}

// Kleine Rückfrage ohne Browser-Dialog: Knopf muss zweimal gedrückt werden
function confirmInline(btn, text) {
  if (btn.dataset.armed) return true;
  btn.dataset.armed = '1';
  const old = btn.textContent;
  btn.textContent = text + ' Nochmal klicken.';
  setTimeout(() => { if (btn.isConnected) { btn.textContent = old; delete btn.dataset.armed; } }, 4000);
  return false;
}
