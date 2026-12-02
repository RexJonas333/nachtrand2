// Takt der Welt (Tanzwald): ein Walzer im Dreivierteltakt. Vier Takte Musik, dann ein Takt Pause, in der alles erstarrt.
// Die Uhr läuft im Spiel, nicht im Audio: Rätsel funktionieren auch ohne Ton, und die Musik folgt der Welt.
//   pos    – Schläge seit Beginn (fortlaufend, auch in Pausen)
//   dance  – „Tanzzeit“ in Schlägen: steht in den Pausen still (alles Bewegte hängt daran)
//   beat   – Schlag im Takt 0..2 (Anzeige), group – welche Gruppe gerade „dran“ ist (0..2, in Pausen gehalten)
export const WALTZ = { bpm: 84, beatsPerBar: 3, barsPerPhrase: 4, pauseBars: 1 };

export class Rhythm {
  constructor(game, opts = {}) {
    this.game = game;
    Object.assign(this, WALTZ, opts);
    this.pos = 0;
    this.listeners = [];
    this.lastBeat = -1;
    this.flash = 0;           // 1 direkt auf dem Schlag, klingt ab (Anzeige, Wackeln)
  }
  get slow() { return !!this.game.settings.data.slowRhythm; }
  get spb() { return 60 / (this.bpm * (this.slow ? 0.72 : 1)); }        // Sekunden pro Schlag
  get cycleBeats() { return (this.barsPerPhrase + this.pauseBars) * this.beatsPerBar; }
  get musicBeats() { return this.barsPerPhrase * this.beatsPerBar; }
  get inCycle() { return this.pos % this.cycleBeats; }
  get cycle() { return Math.floor(this.pos / this.cycleBeats); }
  get pause() { return this.inCycle >= this.musicBeats; }
  get phase() { return this.pos - Math.floor(this.pos); }
  get beat() { return Math.floor(this.inCycle) % this.beatsPerBar; }
  get bar() { return Math.floor(this.inCycle / this.beatsPerBar); }          // 0..3 Musik, 4 Pause
  get dance() { return this.cycle * this.musicBeats + Math.min(this.inCycle, this.musicBeats - 0.001); }
  get group() { return Math.floor(this.dance) % 3; }
  get nextGroup() { return this.pause ? 0 : (this.group + 1) % 3; }
  // Bruchteil bis zum nächsten Schlag (0 direkt nach dem Schlag, 1 kurz davor)
  get toNext() { return this.phase; }

  onBeat(fn) { this.listeners.push(fn); return fn; }
  off(fn) { this.listeners = this.listeners.filter(l => l !== fn); }

  update(dt) {
    this.pos += dt / this.spb;
    this.flash = Math.max(0, this.flash - dt * 3.5);
    const b = Math.floor(this.pos);
    if (b !== this.lastBeat) {
      this.lastBeat = b;
      const info = { index: b, beat: this.beat, bar: this.bar, phrase: this.cycle, pause: this.pause, group: this.group };
      if (!info.pause) this.flash = info.beat === 0 ? 1 : 0.65;
      for (const l of this.listeners) l(info);
    }
  }
  // Für Tests: auf einen bestimmten Schlag springen (ohne Zwischenereignisse)
  jump(pos) { this.pos = pos; this.lastBeat = Math.floor(pos); }
}
