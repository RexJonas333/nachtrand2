// Titelbild, Pausenmenü, Einstellungen, Steuerung, Tagebuch, Auswahlfenster und Fehlerbericht.
import { VERSION, DEBUG } from '../core/config.js';
import { PRESETS, PRESET_ORDER } from '../core/save.js';
import { LAYOUT } from '../world/islandLayout.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const CONTROLS = [
  ['W A S D', 'Gehen'], ['Umschalt', 'Rennen (kostet Ausdauer)'], ['Leertaste', 'Springen, in der Luft halten: Gleiten'],
  ['Gegen Steilhang laufen', 'Klettern (Ausdauer)'], ['E', 'Benutzen, aufheben, sprechen'], ['Maus', 'Umsehen, Rad: Abstand'],
  ['M', 'Karte'], ['J', 'Tagebuch'], ['H', 'Muschelhorn: zurück zum Steg'], ['V', 'Ansicht wechseln'],
  ['Esc', 'Menü'], ['F3', 'Bildrate'], ['F8', 'Fehler melden'], ['F9', 'Entwicklermenü (nur mit ?debug)'],
  ['Gamepad', 'Linker Stick gehen, rechter Stick sehen, A springen, X benutzen, B Menü, RT rennen'],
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
        <button data-a="new">${hasSave ? 'Neue Karte beginnen' : 'Beginnen'}</button>
        <button data-a="settings">Einstellungen</button>
        <button data-a="controls">Steuerung</button>
      </div></div>
      <div class="version">Probeinsel · ${VERSION}${DEBUG ? ' · debug' : ''}</div>`;
    this.title.classList.remove('hidden');
    this.title.onclick = e => {
      const a = e.target.dataset.a; if (!a) return;
      this.game.audio.start(); this.game.audio.play('ui');
      if (a === 'continue') this.game.startGame(false);
      if (a === 'new') {
        if (hasSave && !confirmInline(e.target, 'Wirklich neu? Der alte Stand wird überschrieben.')) return;
        this.game.startGame(true);
      }
      if (a === 'settings') this.showSettings(() => this.showTitle());
      if (a === 'controls') this.showControls(() => this.showTitle());
    };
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
      ],
      audio: [
        row('Gesamt', rng('master', 0, 1, 0.05)), row('Musik', rng('music', 0, 1, 0.05)),
        row('Geräusche', rng('sfx', 0, 1, 0.05)), row('Umgebung', rng('ambience', 0, 1, 0.05)),
      ],
      zugang: [
        row('Untertitel', chk('subtitles')), row('Untertitel mit Hintergrund', chk('subtitleBg')),
        row('Schriftgröße der Anzeige', rng('uiScale', 0.8, 1.6, 0.05)),
        row('Bewegung reduzieren', chk('reduceMotion'), 'Kein Kamerawackeln, kein Sichtfeld-Zoom, keine Körnung'),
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
  showJournal() {
    const S = this.game.save.data;
    const items = LAYOUT.flotsam.map(f => S.flotsam[f.id]
      ? `<div class="entry"><i class="ic"></i><div><b>${esc(f.name)}</b><br>${esc(f.text)}</div></div>`
      : `<div class="entry unknown"><i class="ic"></i><div>Noch nicht gefunden.</div></div>`).join('');
    const beacons = this.game.props.beacons.map(b => `<div class="entry ${S.beacons[b.id] ? '' : 'unknown'}"><i class="ic" style="background:${S.beacons[b.id] ? '#d06a1c' : ''}"></i><div><b>${esc(b.name)}</b> – ${S.beacons[b.id] ? 'entzündet. Von hier aus kannst du reisen.' : 'erloschen.'}</div></div>`).join('');
    const notes = [];
    if (S.flags.doorTried) notes.push('Auf der Wiese steht eine Tür ohne Haus. Sie war verschlossen. Als ich mich umdrehte, stand sie woanders.');
    if (S.surveyed.huegel) notes.push('Vom Kartenhügel aus habe ich die Insel vermessen. Was gezeichnet ist, bleibt, wo es ist.');
    if (S.flags.inkFalls) notes.push(`Ich bin ${S.flags.inkFalls}× in die Tinte gefallen. Sie hat mich jedes Mal wieder ausgespuckt.`);
    this.journal.innerHTML = `<div class="paper"><h2>Tagebuch</h2><p class="hint">Probeinsel · Tag ${1 + Math.floor((S.playTime || 0) / (this.game.settings.data.dayMinutes * 60))}</p>
      <h3>Treibgut</h3>${items}
      <h3>Leuchtfeuer</h3>${beacons}
      ${notes.length ? `<h3>Notizen</h3>${notes.map(n => `<p>${esc(n)}</p>`).join('')}` : ''}
      <div class="btnRow"><button class="btn" data-a="close">Schließen (J)</button></div></div>`;
    this.journal.classList.remove('hidden');
    this.journal.onclick = e => { if (e.target.dataset.a === 'close') this.game.closePanels(); };
    this.game.audio.play('paper');
  }
  hideJournal() { this.journal.classList.add('hidden'); }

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
