// Aufgaben: Hauptpfad und Nebenaufgaben je Region, mit Schritten, Tagebuchtext und optionalem Kompassziel.
import { QUESTS } from '../data/quests.js';

export class Quests {
  constructor(game) { this.game = game; }
  get S() { return this.game.save.data.quests; }
  def(id) { return QUESTS[id]; }
  state(id) { return this.S[id]; }
  active(id) { const s = this.S[id]; return !!s && !s.done; }
  done(id) { return !!this.S[id]?.done; }
  at(id, stepId) { const s = this.S[id]; return !!s && !s.done && this.def(id).steps[s.step]?.id === stepId; }
  reached(id, stepId) {
    const s = this.S[id]; if (!s) return false; if (s.done) return true;
    return s.step >= this.def(id).steps.findIndex(x => x.id === stepId);
  }

  start(id, quiet = false) {
    if (this.S[id]) return;
    this.S[id] = { step: 0, done: false, t: Date.now() };
    if (!quiet) { const d = this.def(id); this.game.hud.toast(d.main ? `Neue Spur: ${d.title}` : `Nebenaufgabe: ${d.title}`, d.steps[0].text, 5); this.game.audio.play('paper'); }
  }
  // Auf einen Schritt springen (nur vorwärts)
  set(id, stepId, quiet = false) {
    if (!this.S[id]) this.start(id, true);
    const s = this.S[id], d = this.def(id);
    const i = d.steps.findIndex(x => x.id === stepId);
    if (i < 0 || i <= s.step || s.done) return;
    s.step = i;
    if (!quiet) this.game.hud.toast(d.title, d.steps[i].text, 5);
  }
  finish(id, quiet = false) {
    if (!this.S[id]) this.start(id, true);
    const s = this.S[id];
    if (s.done) return;
    s.done = true;
    if (!quiet) { this.game.hud.toast(`Erledigt: ${this.def(id).title}`, this.def(id).doneText || '', 5); this.game.audio.play('pickup'); }
    this.game.persist();
  }
  current(id) { const s = this.S[id]; if (!s || s.done) return null; return this.def(id).steps[s.step]; }

  // Ziel für den Kompass: aktueller Schritt der Hauptaufgabe in dieser Region
  target(regionId) {
    for (const [id, d] of Object.entries(QUESTS)) {
      if (d.region !== regionId || !d.main) continue;
      const st = this.current(id);
      if (st && st.target) return { ...st.target, name: st.short || d.title };
    }
    return null;
  }
  list() {
    return Object.entries(QUESTS).filter(([id]) => this.S[id]).map(([id, d]) => ({ id, ...d, state: this.S[id], step: d.steps[this.S[id].step] }));
  }
}
