// Klang ohne Dateien: Wind, Brandung, Grillen, Vögel, Musik-Flächen und Geräusche entstehen per Web Audio.
import { clamp, rng } from '../core/math.js';

export class Audio {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.ready = false;
    this.r = rng(99);
    this.state = { wind: 0.5, sea: 0.5, night: 0, forest: 0, height: 0, underwater: 0 };
    this.nextChord = 0; this.nextBox = 0; this.nextBird = 0; this.nextCricket = 0;
    this.chordIdx = 0;
    this.theme = 'hub'; this.nextAcc = 0; this.accIdx = 0;
  }
  setTheme(id) { this.theme = id; }
  // Akkordeon: zwei verstimmte Sägezähne mit Tremolo
  accordion(f, dur) {
    if (!this.ready) return;
    const c = this.ctx, t = c.currentTime;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.022, t + 0.12); g.gain.setValueAtTime(0.022, t + dur - 0.3); g.gain.linearRampToValueAtTime(0, t + dur);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
    const trem = c.createOscillator(); trem.frequency.value = 5.5; const tg = c.createGain(); tg.gain.value = 0.006; trem.connect(tg); tg.connect(g.gain);
    for (const d of [-8, 7]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + dur + 0.1); }
    lp.connect(g); g.connect(this.bus.music); trem.start(t); trem.stop(t + dur + 0.1);
    const rg = c.createGain(); rg.gain.value = 0.5; g.connect(rg); rg.connect(this.reverb);
  }

  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain();
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3;
    this.master.connect(comp); comp.connect(c.destination);
    this.bus = {};
    for (const k of ['music', 'sfx', 'ambience']) { this.bus[k] = c.createGain(); this.bus[k].connect(this.master); }
    // Hall für Musik und Stimmen
    this.reverb = c.createConvolver(); this.reverb.buffer = this.impulse(3.2, 2.4);
    const rv = c.createGain(); rv.gain.value = 0.55; this.reverb.connect(rv); rv.connect(this.master);
    this.noiseBuf = this.makeNoise(2);
    // Wind
    this.wind = this.loopNoise(); this.windF = c.createBiquadFilter(); this.windF.type = 'bandpass'; this.windF.Q.value = 0.7;
    this.windG = c.createGain(); this.windG.gain.value = 0;
    this.wind.connect(this.windF); this.windF.connect(this.windG); this.windG.connect(this.bus.ambience);
    // Brandung
    this.sea = this.loopNoise(); this.seaF = c.createBiquadFilter(); this.seaF.type = 'lowpass'; this.seaF.frequency.value = 520;
    this.seaG = c.createGain(); this.seaG.gain.value = 0;
    this.sea.connect(this.seaF); this.seaF.connect(this.seaG); this.seaG.connect(this.bus.ambience);
    this.applyVolumes();
    this.ready = true;
  }

  applyVolumes() {
    if (!this.ctx) return;
    const s = this.settings.data, t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(s.master, t, 0.1);
    this.bus.music.gain.setTargetAtTime(s.music * 0.5, t, 0.1);
    this.bus.sfx.gain.setTargetAtTime(s.sfx, t, 0.1);
    this.bus.ambience.gain.setTargetAtTime(s.ambience, t, 0.1);
  }

  makeNoise(sec) {
    const c = this.ctx, b = c.createBuffer(1, c.sampleRate * sec, c.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = w * 0.6 + last * 3; }
    return b;
  }
  impulse(sec, decay) {
    const c = this.ctx, len = c.sampleRate * sec, b = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
    return b;
  }
  loopNoise() { const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; s.start(); return s; }

  // Kurzer Rauschstoß durch Filter
  burst({ type = 'bandpass', f = 1000, q = 1, dur = 0.08, gain = 0.3, attack = 0.004, bus = 'sfx', delay = 0, rate = 1 }) {
    const c = this.ctx, t = c.currentTime + delay;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.playbackRate.value = rate;
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(fl); fl.connect(g); g.connect(this.bus[bus]);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
    return fl;
  }
  tone({ f = 440, type = 'sine', dur = 0.3, gain = 0.2, attack = 0.005, bus = 'sfx', delay = 0, slide = 0, rev = 0 }) {
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(this.bus[bus]);
    if (rev) { const rg = this.ctx.createGain(); rg.gain.value = rev; g.connect(rg); rg.connect(this.reverb); }
    o.start(t); o.stop(t + dur + 0.05);
  }

  play(name, o = {}) {
    if (!this.ready) return;
    const r = this.r;
    switch (name) {
      case 'step': {
        const s = o.surface, k = o.run ? 1.3 : 1;
        if (s === 'wood') { this.tone({ f: 150 + r() * 30, dur: 0.12, gain: 0.18 * k, type: 'triangle', slide: 0.6 }); this.burst({ type: 'lowpass', f: 700, dur: 0.07, gain: 0.12 * k }); }
        else if (s === 'sand') this.burst({ type: 'highpass', f: 2600 + r() * 800, dur: 0.12, gain: 0.07 * k, attack: 0.02 });
        else if (s === 'rock') { this.burst({ type: 'bandpass', f: 1100 + r() * 400, q: 2, dur: 0.06, gain: 0.16 * k }); this.burst({ type: 'highpass', f: 4000, dur: 0.03, gain: 0.05 }); }
        else if (s === 'path') this.burst({ type: 'bandpass', f: 1500 + r() * 500, q: 0.8, dur: 0.09, gain: 0.12 * k });
        else this.burst({ type: 'bandpass', f: 2400 + r() * 1200, q: 0.6, dur: 0.11, gain: 0.08 * k, attack: 0.015 });
        break;
      }
      case 'jump': this.burst({ type: 'bandpass', f: 600, q: 0.7, dur: 0.25, gain: 0.08, attack: 0.05 }); break;
      case 'land': { const st = o.strength || 0.4; this.tone({ f: 90, type: 'sine', dur: 0.18, gain: 0.25 * st, slide: 0.5 }); this.play('step', { surface: o.surface, run: true }); break; }
      case 'glide': this.burst({ type: 'bandpass', f: 420, q: 0.5, dur: 0.9, gain: 0.12, attack: 0.25 }); break;
      case 'grab': this.burst({ type: 'bandpass', f: 1800, q: 1.2, dur: 0.1, gain: 0.12 }); break;
      case 'pickup': [0, 4, 7, 12].forEach((s, i) => this.tone({ f: 523 * Math.pow(2, s / 12), dur: 0.9, gain: 0.08, delay: i * 0.08, rev: 0.6 })); break;
      case 'beacon': this.burst({ type: 'lowpass', f: 900, dur: 1.6, gain: 0.35, attack: 0.3 }); this.tone({ f: 82, type: 'triangle', dur: 3.5, gain: 0.25, attack: 0.05, rev: 0.8 }); this.tone({ f: 164.5, dur: 3, gain: 0.1, delay: 0.05, rev: 0.8 }); break;
      case 'locked': for (let i = 0; i < 3; i++) this.burst({ type: 'bandpass', f: 2200, q: 4, dur: 0.05, gain: 0.2, delay: i * 0.09 }); break;
      case 'ui': this.tone({ f: 880, dur: 0.06, gain: 0.05, type: 'triangle' }); break;
      case 'paper': this.burst({ type: 'highpass', f: 2000, dur: 0.35, gain: 0.08, attack: 0.08, rate: 0.7 }); break;
      case 'survey': this.tone({ f: 330, dur: 2.5, gain: 0.08, slide: 2, rev: 0.7 }); [0, 7, 12, 19].forEach((s, i) => this.tone({ f: 392 * Math.pow(2, s / 12), dur: 1.4, gain: 0.06, delay: 1.2 + i * 0.18, rev: 0.9 })); break;
      case 'ink': this.burst({ type: 'lowpass', f: 300, dur: 1.2, gain: 0.4, attack: 0.05 }); for (let i = 0; i < 6; i++) this.tone({ f: 200 + r() * 300, dur: 0.15, gain: 0.06, delay: 0.1 + i * 0.1, slide: 1.8 }); break;
      case 'travel': this.tone({ f: 220, dur: 1.8, gain: 0.1, slide: 3, rev: 0.9 }); this.burst({ type: 'bandpass', f: 800, dur: 1.5, gain: 0.1, attack: 0.5 }); break;
      case 'voice': this.voice(o.text || '', o.voice); break;
      case 'sheet': this.burst({ type: 'bandpass', f: 900, q: 0.6, dur: 0.35, gain: 0.25, attack: 0.01 }); this.burst({ type: 'highpass', f: 2500, dur: 0.2, gain: 0.08, delay: 0.05 }); break;
      case 'crow': for (let i = 0; i < 3; i++) this.tone({ f: 520 + r() * 80, type: 'sawtooth', dur: 0.16, gain: 0.05, delay: i * 0.22, slide: 0.7 }); break;
      case 'wind': this.burst({ type: 'bandpass', f: 500, q: 0.4, dur: 1.6, gain: 0.18, attack: 0.5 }); this.tone({ f: 160, type: 'triangle', dur: 0.4, gain: 0.08 }); break;
      case 'hum': { const notes = [62, 64, 66, 67, 69, 67, 66, 64]; notes.forEach((m, i) => this.tone({ f: 440 * Math.pow(2, (m - 69) / 12), dur: 0.5, gain: 0.025, delay: i * 0.45, attack: 0.1, rev: 0.6 })); break; }
      case 'glass': for (let i = 0; i < 6; i++) this.tone({ f: 2400 + r() * 2400, dur: 0.25, gain: 0.05, delay: i * 0.03 }); break;
      case 'sand': [0, 5, 9].forEach((s, i) => this.tone({ f: 880 * Math.pow(2, s / 12), dur: 0.5, gain: 0.03, delay: i * 0.05, rev: 0.6 })); break;
      case 'horn': this.tone({ f: 196, type: 'sawtooth', dur: 1.6, gain: 0.06, attack: 0.25, rev: 0.9 }); this.tone({ f: 294, type: 'triangle', dur: 1.4, gain: 0.05, attack: 0.3, delay: 0.1, rev: 0.9 }); break;
      case 'shard': [0, 4, 7, 11, 14].forEach((s, i) => this.tone({ f: 660 * Math.pow(2, s / 12), dur: 2.2, gain: 0.05, delay: i * 0.12, rev: 1 })); break;
      case 'memory': [0, 7, 12, 16, 19, 24].forEach((s, i) => this.tone({ f: 330 * Math.pow(2, s / 12), dur: 3, gain: 0.04, delay: i * 0.35, attack: 0.05, bus: 'music', rev: 1 })); break;
      case 'stamp': this.tone({ f: 120, type: 'triangle', dur: 0.12, gain: 0.2, slide: 0.5 }); this.burst({ type: 'lowpass', f: 600, dur: 0.08, gain: 0.15 }); break;
      case 'bell': { const base = o.f || 196; [1, 2.0, 2.76, 4.07, 5.4].forEach((k, i) => this.tone({ f: base * k, dur: 5 - i * 0.7, gain: 0.09 / (i + 1), attack: 0.005, rev: 1.0 })); this.tone({ f: base / 2, type: 'triangle', dur: 4, gain: 0.05, rev: 0.8 }); break; }
      case 'tide': this.burst({ type: 'lowpass', f: 260, dur: 4.2, gain: 0.32, attack: 1.2 }); this.tone({ f: 55, dur: 4, gain: 0.12, attack: 1, slide: o.up ? 1.3 : 0.75 }); break;
      case 'bump': this.tone({ f: 70, type: 'triangle', dur: 0.25, gain: 0.25, slide: 0.6 }); this.burst({ type: 'lowpass', f: 500, dur: 0.15, gain: 0.15 }); break;
      case 'crane': this.tone({ f: 48, type: 'sawtooth', dur: 5.5, gain: 0.05, attack: 0.8, slide: 1.12 }); for (let i = 0; i < 6; i++) this.burst({ type: 'bandpass', f: 900 + r() * 500, q: 8, dur: 0.2, gain: 0.04, delay: 0.5 + i * 0.8 }); break;
      case 'foghorn': this.tone({ f: 73, type: 'sawtooth', dur: 3.2, gain: 0.05, attack: 0.6, rev: 1 }); this.tone({ f: 110, type: 'triangle', dur: 3, gain: 0.03, attack: 0.7, rev: 1 }); break;
      case 'erase': for (let i = 0; i < 10; i++) this.burst({ type: 'bandpass', f: 1400 + r() * 600, q: 1.5, dur: 0.18, gain: 0.08, delay: i * 0.14 }); break;
      case 'drawer': this.burst({ type: 'bandpass', f: 320, q: 1.2, dur: 0.5, gain: 0.25, attack: 0.02 }); this.tone({ f: 140, type: 'triangle', dur: 0.15, gain: 0.12, delay: 0.45 }); break;
      case 'fork': [440, 880, 1320].forEach((f, i) => this.tone({ f, dur: 3.2 - i, gain: 0.09 / (i + 1), attack: 0.003, rev: 0.9 })); this.tone({ f: 443, dur: 3, gain: 0.04, rev: 0.6 }); break;
      case 'shatter': for (let i = 0; i < 14; i++) this.tone({ f: 1800 + r() * 4000, dur: 0.3 + r() * 0.4, gain: 0.05, delay: i * 0.025, rev: 0.5 }); this.burst({ type: 'highpass', f: 3000, dur: 0.6, gain: 0.25, attack: 0.002 }); break;
      case 'rustle': for (let i = 0; i < 5; i++) this.burst({ type: 'bandpass', f: 2500 + r() * 1500, q: 0.8, dur: 0.15, gain: 0.06, delay: i * 0.07 }); break;
      case 'bandJoin': [0, 4, 7, 12, 16].forEach((s2, i) => this.tone({ f: 293.7 * Math.pow(2, s2 / 12), type: 'triangle', dur: 1.6, gain: 0.05, delay: i * 0.1, rev: 0.8, bus: 'music' })); break;
      case 'waltzStep': this.tone({ f: 587 * Math.pow(2, ([0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17, 19][(o.n - 1) % 12] || 0) / 12), dur: 0.9, gain: 0.05, rev: 0.8, bus: 'music' }); break;
      case 'waltzMiss': this.tone({ f: 196, type: 'triangle', dur: 0.4, gain: 0.05, slide: 0.8 }); break;
      case 'laugh': for (let i = 0; i < 6; i++) this.tone({ f: 330 + (i % 2) * 60 - i * 8, type: 'triangle', dur: 0.12, gain: 0.035, delay: 0.15 + i * 0.13, attack: 0.02, rev: 0.4 }); break;
      case 'tick': this.tone({ f: 1320, dur: 0.05, gain: 0.04, type: 'triangle' }); break;
      case 'shutter': this.burst({ type: 'highpass', f: 2400, dur: 0.035, gain: 0.08 }); this.burst({ type: 'bandpass', f: 1400, q: 2, dur: 0.05, gain: 0.06, delay: 0.07 }); break;
      case 'print': this.tone({ f: 70, type: 'triangle', dur: 0.3, gain: 0.3, slide: 0.6 }); this.burst({ type: 'lowpass', f: 500, dur: 0.25, gain: 0.25 }); for (let i = 0; i < 5; i++) this.burst({ type: 'bandpass', f: 2600 + r() * 900, q: 6, dur: 0.04, gain: 0.07, delay: 0.25 + i * 0.07 }); this.tone({ f: 1760, dur: 0.6, gain: 0.03, delay: 0.65, rev: 0.6 }); break;
      case 'inkFill': for (let i = 0; i < 4; i++) this.tone({ f: 220 + i * 60, dur: 0.25, gain: 0.05, delay: i * 0.08, slide: 1.5 }); this.burst({ type: 'lowpass', f: 400, dur: 0.5, gain: 0.12 }); break;
      case 'typeRun': for (let i = 0; i < 14; i++) this.burst({ type: 'bandpass', f: 2200 + r() * 1200, q: 5, dur: 0.035, gain: 0.06, delay: i * 0.09 + r() * 0.03 }); this.tone({ f: 1975, dur: 0.8, gain: 0.03, delay: 1.35, rev: 0.6 }); break;
      case 'chime': { const sc = [72, 74, 76, 79, 81, 84, 86, 88]; this.tone({ f: 440 * Math.pow(2, (sc[(o.n || 0) % 8] - 69) / 12), dur: 2.2, gain: 0.06, bus: 'music', rev: 1 }); break; }
      case 'whoosh': this.burst({ type: 'bandpass', f: 700, q: 0.6, dur: 0.7, gain: 0.22, attack: 0.08 }); this.tone({ f: 180, type: 'triangle', dur: 0.5, gain: 0.05, slide: 1.8 }); break;
      case 'season': {
        // Tür in eine andere Jahreszeit: ein Luftzug und ein Akkord, der zur Jahreszeit passt
        const ch = { fruehling: [64, 68, 71, 76], sommer: [67, 71, 74, 79], herbst: [57, 60, 64, 69], winter: [74, 78, 81, 86] }[o.id] || [62, 65, 69, 74];
        this.burst({ type: 'bandpass', f: 600, q: 0.4, dur: 1.6, gain: 0.2, attack: 0.4 });
        ch.forEach((m, i) => this.tone({ f: 440 * Math.pow(2, (m - 69) / 12), type: o.id === 'winter' ? 'sine' : 'triangle', dur: 2.6, gain: 0.045, delay: 0.25 + i * 0.09, rev: 1, bus: 'music' }));
        break;
      }
      case 'bark': for (let i = 0; i < 2; i++) { this.tone({ f: 420 - i * 40, type: 'triangle', dur: 0.12, gain: 0.08, delay: i * 0.22, slide: 0.6 }); for (let k = 0; k < 3; k++) this.tone({ f: 900 + r() * 900, dur: 0.06, gain: 0.025, delay: i * 0.22 + 0.05 + k * 0.03, slide: 1.6 }); } break;
      case 'baa': this.tone({ f: 260 + r() * 60, type: 'sawtooth', dur: 0.7, gain: 0.03, attack: 0.05, slide: 0.9, rev: 0.6 }); break;
      case 'creak': this.tone({ f: 140, type: 'sawtooth', dur: 0.6, gain: 0.03, slide: 1.4 }); this.burst({ type: 'bandpass', f: 1600, q: 8, dur: 0.5, gain: 0.04 }); break;
      case 'crack': this.burst({ type: 'highpass', f: 1800, dur: 0.12, gain: 0.25, attack: 0.002 }); this.tone({ f: 90, type: 'triangle', dur: 0.4, gain: 0.12, slide: 0.5, delay: 0.02 }); break;
      case 'giggle': for (let i = 0; i < 5; i++) this.tone({ f: 620 + (i % 2) * 110 - i * 12, type: 'triangle', dur: 0.09, gain: 0.03, delay: i * 0.1, attack: 0.01, rev: 0.4 }); break;
      case 'candle': this.burst({ type: 'lowpass', f: 900, dur: 0.5, gain: 0.08, attack: 0.03 }); this.tone({ f: 1046, dur: 1.6, gain: 0.03, delay: 0.1, rev: 1 }); break;
      case 'thunder': {
        const k = o.k ?? 1;
        this.burst({ type: 'highpass', f: 1500, dur: 0.18, gain: 0.35 * k, attack: 0.002 });
        this.burst({ type: 'lowpass', f: 420, dur: 3.2, gain: 0.55 * k, attack: 0.02, delay: 0.05, rate: 0.5 });
        this.burst({ type: 'lowpass', f: 160, dur: 4.5, gain: 0.5 * k, attack: 0.3, delay: 0.4, rate: 0.35 });
        this.tone({ f: 41, type: 'triangle', dur: 3.5, gain: 0.25 * k, attack: 0.05, slide: 0.8, delay: 0.05 });
        break;
      }
      case 'rumble': this.burst({ type: 'lowpass', f: 140, dur: 2.2, gain: 0.25, attack: 0.6, rate: 0.4 }); this.tone({ f: 36, type: 'triangle', dur: 2, gain: 0.1, attack: 0.6 }); break;
      case 'gull': for (let i = 0; i < 3 + Math.floor(r() * 3); i++) this.tone({ f: 1500 + r() * 300, type: 'triangle', dur: 0.22, gain: 0.035, delay: i * 0.26, attack: 0.02, slide: 0.62, rev: 0.5 }); break;
      case 'quill': for (let i = 0; i < 12; i++) this.burst({ type: 'highpass', f: 3000 + r() * 2000, dur: 0.08, gain: 0.03, delay: i * 0.12 }); break;
    }
  }

  // Gemurmel statt Sprachaufnahmen: Silben aus gefilterten Tönen
  voice(text, kind = 'mid') {
    const base = kind === 'low' ? 95 : kind === 'high' ? 240 : 150;
    const syl = Math.min(14, Math.max(2, Math.round(text.length / 5)));
    for (let i = 0; i < syl; i++) {
      const f = base * (1 + (this.r() - 0.5) * 0.25);
      this.tone({ f, type: 'sawtooth', dur: 0.12, gain: 0.025, delay: i * 0.11, attack: 0.02, rev: 0.4 });
      this.burst({ type: 'bandpass', f: 700 + this.r() * 900, q: 6, dur: 0.1, gain: 0.04, delay: i * 0.11 });
    }
  }

  // Musik und Atmosphäre fortlaufend
  update(dt, s) {
    if (!this.ready) return;
    Object.assign(this.state, s);
    const c = this.ctx, t = c.currentTime, st = this.state;
    const windAmt = clamp(0.25 + st.wind * 0.35 + st.height / 60, 0, 1);
    this.windG.gain.setTargetAtTime(windAmt * 0.16, t, 0.5);
    this.windF.frequency.setTargetAtTime(350 + windAmt * 500 + Math.sin(t * 0.3) * 120, t, 0.5);
    const wave = 0.55 + 0.45 * Math.sin(t * 0.7) * Math.sin(t * 0.23);
    this.seaG.gain.setTargetAtTime(st.sea * 0.22 * wave, t, 0.3);
    this.seaF.frequency.setTargetAtTime(380 + wave * 400, t, 0.3);

    // Musik: langsame Flächen in d-dorisch, nachts mit Spieluhr; Region 1 mit Akkordeon
    if (this.theme === 'r1' && t > this.nextAcc) {
      const mel = [69, 71, 72, 74, 72, 71, 69, 67, 69, 64];
      const m = mel[this.accIdx++ % mel.length];
      this.accordion(440 * Math.pow(2, (m - 69) / 12), 1.4);
      this.nextAcc = t + (this.accIdx % 5 === 0 ? 4 + this.r() * 3 : 0.9);
    }
    // Region 2: Kontrabass in langsamen Schritten, ferne Hafenglocken, Regen auf dem Pflaster
    if (this.theme === 'r2') {
      if (t > this.nextAcc) {
        const bass = [38, 41, 43, 45, 43, 41, 38, 36];
        const m = bass[this.accIdx++ % bass.length];
        this.bassNote(440 * Math.pow(2, (m - 69) / 12));
        this.nextAcc = t + (this.accIdx % 8 === 0 ? 5 + this.r() * 3 : 1.6);
      }
      if (t > (this.nextHarbor || 0)) { this.play(this.r() < 0.7 ? 'bell' : 'foghorn', { f: 150 + this.r() * 120 }); this.nextHarbor = t + 14 + this.r() * 18; }
      this.rainG && this.rainG.gain.setTargetAtTime(st.rain ? 0.11 : 0, t, 1.2);
    } else if (this.theme === 'r6') this.rainG && this.rainG.gain.setTargetAtTime(st.rain ? 0.16 : 0, t, 1.2);
    else if (this.rainG) this.rainG.gain.setTargetAtTime(0, t, 0.8);
    // Region 6: Sturmorchester – tiefe Streicher schwellen an, Pauke grollt, Blech ruft. Nach dem Licht: Stille, nur ein Ton.
    if (this.theme === 'r6' && t > (this.nextStorm || 0)) {
      const k = (this.stormIdx = (this.stormIdx || 0) + 1);
      const ch = [[38, 45, 50, 53], [36, 43, 48, 51], [34, 41, 46, 50], [33, 40, 45, 49]][k % 4];
      ch.forEach((m, i) => { const f = 440 * Math.pow(2, (m - 69) / 12); this.tone({ f, type: 'sawtooth', dur: 5.5, gain: i ? 0.018 : 0.03, attack: 2.2, bus: 'music', rev: 0.9 }); this.tone({ f: f * 1.004, type: 'sawtooth', dur: 5.5, gain: 0.012, attack: 2.4, bus: 'music', rev: 0.9 }); });
      for (let i = 0; i < 10; i++) this.tone({ f: 55, type: 'triangle', dur: 0.2, gain: 0.02 + i * 0.006, delay: 3.6 + i * 0.07, bus: 'music' });
      if (k % 2 === 0) [62, 65, 69].forEach((m, i) => this.tone({ f: 440 * Math.pow(2, (m - 69) / 12), type: 'sawtooth', dur: 1.6, gain: 0.014, attack: 0.25, delay: 1.2 + i * 0.5, bus: 'music', rev: 1 }));
      this.nextStorm = t + 5.2;
    }
    if (this.theme === 'r6calm' && t > (this.nextStorm || 0)) { this.tone({ f: 587.3, dur: 6, gain: 0.025, attack: 2, bus: 'music', rev: 1 }); this.nextStorm = t + 14 + this.r() * 6; }
    // Region 4: Schreibmaschinen-Rhythmus, Wagenrücklauf-Glocke, heller Ton
    if (this.theme === 'r4' && t > (this.nextType || 0)) {
      const pat = [1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1];
      const k = (this.typeIdx = (this.typeIdx || 0) + 1);
      if (pat[k % 12]) this.burst({ type: 'bandpass', f: 2400 + this.r() * 900, q: 5, dur: 0.035, gain: 0.03, bus: 'music' });
      if (k % 48 === 47) this.tone({ f: 1975, dur: 1.0, gain: 0.025, bus: 'music', rev: 0.7 });
      if (k % 12 === 0) { const m = [74, 77, 79, 81, 84, 81, 79, 77][Math.floor(k / 12) % 8]; this.tone({ f: 440 * Math.pow(2, (m - 69) / 12), type: 'triangle', dur: 1.4, gain: 0.035, bus: 'music', rev: 0.7 }); }
      this.nextType = t + 0.16;
    }
    // Region 5: ein Klavier im Nachbarzimmer, je nach Jahreszeit anders gestimmt
    if (this.theme === 'r5' && t > (this.nextPiano || 0)) {
      const S = { fruehling: [[64, 66, 68, 71, 73, 71, 68, 66], 'triangle', 0.55], sommer: [[67, 71, 74, 76, 74, 71, 72, 69], 'triangle', 0.5], herbst: [[57, 60, 64, 62, 60, 59, 57, 55], 'triangle', 0.75], winter: [[76, 79, 83, 81, 79, 76, 74, 79], 'sine', 0.65] }[this.season || 'herbst'];
      const k = (this.pianoIdx = (this.pianoIdx || 0) + 1);
      const m = S[0][k % 8];
      this.tone({ f: 440 * Math.pow(2, (m - 69) / 12), type: S[1], dur: 1.8, gain: 0.04, bus: 'music', rev: 0.9 });
      if (k % 4 === 0) this.tone({ f: 440 * Math.pow(2, (m - 81) / 12), type: 'sine', dur: 2.4, gain: 0.04, bus: 'music', rev: 0.9 });
      this.nextPiano = t + S[2] * (k % 8 === 7 ? 3.5 : 1);
    }
    // Region 7: Uhrticken (ohne Zeiger), selten ein einzelner Klavierton, sehr viel Stille
    if (this.theme === 'r7') {
      if (t > (this.nextTick7 || 0)) { this.tone({ f: (this.tock = !this.tock) ? 1760 : 1480, type: 'triangle', dur: 0.04, gain: 0.012, bus: 'ambience' }); this.nextTick7 = t + 1; }
      if (t > (this.nextPiano7 || 0)) { const m = [64, 67, 71, 72, 69, 67][(this.p7 = ((this.p7 || 0) + 1)) % 6]; this.tone({ f: 440 * Math.pow(2, (m - 69) / 12), dur: 3.5, gain: 0.03, bus: 'music', rev: 1 }); if (this.p7 % 3 === 0) this.tone({ f: 440 * Math.pow(2, (m - 81) / 12), dur: 4, gain: 0.025, bus: 'music', rev: 1, delay: 0.4 }); this.nextPiano7 = t + 6 + this.r() * 5; }
    }
    // Region 8: Soloklavier mit den Motiven aller Regionen, dazwischen Bleistiftkratzen
    if (this.theme === 'r8') {
      if (t > (this.nextPiano8 || 0)) {
        const MOT = [[69, 71, 72, 74], [50, 53, 55, 57], [74, 77, 81, 79], [74, 77, 79, 81], [64, 66, 68, 71], [62, 65, 69, 65], [64, 67, 71, 72], [72, 71, 69, 67]];
        const k = (this.p8 = (this.p8 || 0) + 1), mot = MOT[Math.floor(k / 4) % 8], m = mot[k % 4] + (mot[0] < 60 ? 12 : 0);
        this.tone({ f: 440 * Math.pow(2, (m - 69) / 12), type: 'triangle', dur: 2.6, gain: 0.04, bus: 'music', rev: 1 });
        if (k % 4 === 0) this.tone({ f: 440 * Math.pow(2, (m - 81) / 12), type: 'sine', dur: 3.2, gain: 0.035, bus: 'music', rev: 1 });
        this.nextPiano8 = t + (k % 4 === 3 ? 3.4 + this.r() * 2 : 0.85);
      }
      if (t > (this.nextScratch || 0)) { for (let i = 0; i < 3; i++) this.burst({ type: 'highpass', f: 3200 + this.r() * 1500, dur: 0.14, gain: 0.012, delay: i * 0.18, attack: 0.03, bus: 'ambience' }); this.nextScratch = t + 5 + this.r() * 7; }
    }
    // Lampenraum: ein einzelner warmer Akkord, sehr langsam
    if (this.theme === 'lampe' && t > (this.nextLamp || 0)) { [50, 57, 62, 66].forEach((m, i) => this.tone({ f: 440 * Math.pow(2, (m - 69) / 12), dur: 9, gain: i ? 0.018 : 0.028, attack: 3, bus: 'music', rev: 1 })); this.nextLamp = t + 8; }
    // Echte Welt: keine Musik. Uhr, Vögel vor dem Fenster, ab und zu ein Auto in der Ferne.
    if (this.theme === 'welt') {
      if (t > (this.nextTickW || 0)) { this.tone({ f: (this.tockW = !this.tockW) ? 2100 : 1900, type: 'square', dur: 0.015, gain: 0.006, bus: 'ambience' }); this.nextTickW = t + 1; }
      if (t > (this.nextBirdW || 0)) { const f = 2600 + this.r() * 1400; for (let i = 0; i < 2 + this.r() * 5; i++) this.tone({ f: f * (1 + (this.r() - 0.5) * 0.25), dur: 0.07, gain: 0.018, delay: i * 0.11, slide: 1.25, bus: 'ambience' }); this.nextBirdW = t + 1.5 + this.r() * 4; }
      if (t > (this.nextCar || 0)) { this.burst({ type: 'lowpass', f: 300, dur: 3, gain: 0.01, attack: 1.4, bus: 'ambience' }); this.nextCar = t + 25 + this.r() * 30; }
    }
    // Versunkenes Hotel: gedämpft, Blasen, eine Spieluhr unter Wasser
    if (this.theme === 'hotel' && t > (this.nextHotel || 0)) {
      const m = [67, 71, 74, 79, 78, 74, 71, 72][(this.ph = (this.ph || 0) + 1) % 8];
      this.tone({ f: 440 * Math.pow(2, (m - 69) / 12), type: 'sine', dur: 2.2, gain: 0.03, bus: 'music', rev: 1, detune: 12 });
      if (this.r() < 0.4) this.burst({ type: 'bandpass', f: 600 + this.r() * 900, q: 6, dur: 0.06, gain: 0.02, bus: 'ambience' });
      this.nextHotel = t + 0.95;
    }
    const quiet = this.theme === 'r6' || this.theme === 'r6calm' || this.theme === 'r7' || this.theme === 'r8' || this.theme === 'lampe' || this.theme === 'welt' || this.theme === 'hotel';
    if (this.theme !== 'r3' && !quiet && t > this.nextChord) {
      const chords = [[50, 57, 62, 65], [48, 55, 60, 64], [53, 57, 60, 65], [45, 52, 57, 60], [50, 53, 57, 64]];
      const ch = chords[this.chordIdx++ % chords.length];
      const dur = 10;
      ch.forEach((m, i) => {
        const f = 440 * Math.pow(2, (m - 69) / 12);
        this.pad(f, dur, i === 0 ? 0.05 : 0.03);
      });
      this.nextChord = t + 8.5 + this.r() * 2;
    }
    if (this.theme !== 'r3' && !quiet && st.night > 0.4 && t > this.nextBox) {
      const scale = [62, 64, 65, 69, 72, 74, 76, 81];
      const m = scale[Math.floor(this.r() * scale.length)];
      this.tone({ f: 440 * Math.pow(2, (m - 69) / 12), dur: 2.2, gain: 0.05, bus: 'music', rev: 1.0 });
      this.nextBox = t + 0.8 + this.r() * 3;
    }
    // Vögel am Tag (im Wald mehr), Grillen in der Nacht
    if (st.night < 0.3 && !quiet && t > this.nextBird) {
      const f = 2200 + this.r() * 1600;
      for (let i = 0; i < 3 + this.r() * 4; i++) this.tone({ f: f * (1 + (this.r() - 0.5) * 0.2), dur: 0.08, gain: 0.02 + st.forest * 0.03, delay: i * 0.12, slide: 1.3, bus: 'ambience' });
      this.nextBird = t + 3 + this.r() * (8 - st.forest * 5);
    }
    if (st.night > 0.5 && !quiet && t > this.nextCricket) {
      for (let i = 0; i < 4; i++) this.tone({ f: 4300, type: 'square', dur: 0.03, gain: 0.006, delay: i * 0.05, bus: 'ambience' });
      this.nextCricket = t + 0.6 + this.r() * 1.2;
    }
  }

  // ---------------- Region 3: der Hallig-Walzer, Schlag für Schlag aus dem Spieltakt ----------------
  // Grundschicht: Spieluhr (Melodie + leise Begleitung). Grille: Geige. Eule: Kontrabass auf der Eins. Specht: Besen auf zwei und drei.
  waltzBeat(info, band = {}, spb = 0.7) {
    if (!this.ready || this.theme !== 'r3' || info.pause) return;
    const ph = info.phrase % 4, bar = info.bar, b = info.beat, mf = m => 440 * Math.pow(2, (m - 69) / 12);
    const CH = [
      [[38, 62, 65, 69], [43, 62, 67, 70], [45, 61, 64, 67], [38, 62, 65, 69]],
      [[41, 60, 65, 69], [48, 60, 64, 70], [41, 60, 65, 69], [45, 61, 64, 67]],
      [[46, 62, 65, 70], [41, 60, 65, 69], [43, 62, 67, 70], [45, 61, 64, 67]],
      [[38, 62, 65, 69], [43, 62, 67, 70], [45, 61, 64, 67], [38, 62, 65, 69]],
    ];
    const MEL = [
      [[74, 77, 81], [79, 77, 74], [73, 76, 79], [77, 74, 0]],
      [[77, 81, 84], [84, 82, 79], [81, 77, 72], [76, 79, 81]],
      [[82, 81, 77], [81, 77, 72], [79, 77, 74], [76, 73, 69]],
      [[74, 77, 81], [79, 82, 79], [76, 73, 76], [74, 0, 0]],
    ];
    const VIO = [[69, 70, 67, 69], [72, 70, 69, 73], [70, 72, 70, 69], [69, 70, 73, 74]];
    const ch = CH[ph][bar], mel = MEL[ph][bar][b];
    // Spieluhr: Melodie hell, mit Glockenobertönen
    if (mel) { const f = mf(mel); this.tone({ f, dur: 1.6, gain: 0.05, bus: 'music', rev: 0.8 }); this.tone({ f: f * 3, dur: 0.5, gain: 0.008, bus: 'music', rev: 0.5 }); }
    // Begleitung der Spieluhr: Grundton auf eins, Akkord auf zwei und drei, ganz leise
    if (b === 0) this.tone({ f: mf(ch[0] + 24), dur: 1.2, gain: 0.022, bus: 'music', rev: 0.6 });
    else ch.slice(1).forEach(m => this.tone({ f: mf(m), type: 'triangle', dur: 0.35, gain: 0.012, bus: 'music', rev: 0.4 }));
    if (band.cricket && b === 0) this.violin(mf(VIO[ph][bar]), spb * 2.9);
    if (band.owl && b === 0) this.pizz(mf(ch[0]));
    if (band.woodpecker) {
      if (b === 0) this.tone({ f: 70, dur: 0.25, gain: 0.12, slide: 0.5, bus: 'music' });
      else { this.burst({ type: 'bandpass', f: 3200, q: 0.7, dur: 0.16, gain: 0.07, attack: 0.01, bus: 'music' }); this.burst({ type: 'highpass', f: 6000, dur: 0.06, gain: 0.03, bus: 'music', delay: 0.02 }); }
    }
  }
  violin(f, dur) {
    const c = this.ctx, t = c.currentTime;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.03, t + 0.18); g.gain.setValueAtTime(0.03, t + dur * 0.7); g.gain.linearRampToValueAtTime(0, t + dur);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; lp.Q.value = 2;
    const vib = c.createOscillator(); vib.frequency.value = 5.6; const vg = c.createGain(); vg.gain.value = f * 0.006; vib.connect(vg);
    for (const det of [-4, 3]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; vg.connect(o.frequency); o.connect(lp); o.start(t); o.stop(t + dur + 0.05); }
    lp.connect(g); g.connect(this.bus.music); vib.start(t); vib.stop(t + dur + 0.05);
    const rg = c.createGain(); rg.gain.value = 0.6; g.connect(rg); rg.connect(this.reverb);
  }
  pizz(f) {
    const c = this.ctx, t = c.currentTime;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.13, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(200, t + 0.5);
    const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(lp);
    lp.connect(g); g.connect(this.bus.music); o.start(t); o.stop(t + 1);
  }

  bassNote(f) {
    const c = this.ctx, t = c.currentTime;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11, t + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + 2.2);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(lp);
    const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 2; const g2 = c.createGain(); g2.gain.value = 0.3; o2.connect(g2); g2.connect(lp);
    lp.connect(g); g.connect(this.bus.music); o.start(t); o2.start(t); o.stop(t + 2.3); o2.stop(t + 2.3);
    if (!this.rainG) {   // Regenrauschen einmalig anlegen
      const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.002 ? 3 : 0.6);
      const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1200;
      this.rainG = c.createGain(); this.rainG.gain.value = 0;
      src.connect(hp); hp.connect(this.rainG); this.rainG.connect(this.bus.ambience || c.destination); src.start();
    }
  }

  pad(f, dur, gain) {
    const c = this.ctx, t = c.currentTime;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 3); g.gain.setValueAtTime(gain, t + dur - 4); g.gain.linearRampToValueAtTime(0, t + dur);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900 + this.state.night * -400;
    for (const det of [-6, 5]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + dur + 0.1); }
    const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = f / 2; o2.connect(g); o2.start(t); o2.stop(t + dur + 0.1);
    lp.connect(g); g.connect(this.bus.music);
    const rg = c.createGain(); rg.gain.value = 0.7; g.connect(rg); rg.connect(this.reverb);
  }
}
