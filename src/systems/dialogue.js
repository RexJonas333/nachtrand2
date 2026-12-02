// Dialoge: Zeile für Zeile mit Murmelstimme, Antworten zur Auswahl (ändern den Ton, nicht den Ausgang).
// Skripte sind async-Funktionen: await d.say('Name', 'Text'); const i = await d.choose(['A', 'B']);
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

export class Dialogue {
  constructor(game) {
    this.game = game;
    this.el = document.createElement('div');
    this.el.id = 'dialogue';
    this.el.className = 'hidden';
    document.getElementById('app').appendChild(this.el);
    this.active = false;
    this.resolveNext = null;
    this.el.addEventListener('click', e => {
      const i = e.target.closest('[data-i]');
      if (i && this.resolveChoice) { const r = this.resolveChoice; this.resolveChoice = null; r(+i.dataset.i); return; }
      this.next();
    });
    game.input.onKey(code => {
      if (!this.active) return;
      if (this.resolveChoice && /^Digit[1-4]$/.test(code)) { const n = +code.slice(5) - 1; if (n < this.choiceCount) { const r = this.resolveChoice; this.resolveChoice = null; r(n); } return; }
      if (['KeyE', 'Space', 'Enter', 'NumpadEnter'].includes(code)) this.next();
      if (code === 'Escape') this.skipAll = true, this.next();
    });
  }

  async run(script) {
    if (this.active) return;
    const g = this.game;
    this.active = true; this.skipAll = false;
    const prevState = g.state;
    g.state = 'dialog';
    g.player.frozen = true;
    g.hud.prompt('');
    this.el.classList.remove('hidden');
    try { await script(this); }
    catch (e) { console.error(e); }
    finally {
      this.el.classList.add('hidden');
      this.el.innerHTML = '';
      this.active = false;
      g.player.frozen = false;
      if (g.state === 'dialog') g.state = prevState === 'dialog' ? 'play' : prevState;
      if (g.state === 'play') g.relock();
    }
  }

  say(speaker, text, { voice = 'mid', auto = 0 } = {}) {
    const g = this.game;
    if (this.skipAll && !this.mustRead) return Promise.resolve();
    this.el.innerHTML = `<div class="dlgBox">${speaker ? `<div class="dlgName">${esc(speaker)}</div>` : ''}<div class="dlgText">${esc(text)}</div><div class="dlgMore">weiter ▸</div></div>`;
    const t = this.el.querySelector('.dlgText');
    // Schreibmaschine
    const full = text; let i = 0;
    this.lastText = full;
    t.textContent = '';
    const speed = g.settings.data.reduceMotion ? 1e6 : 55;
    this.typing = setInterval(() => { i = Math.min(full.length, i + Math.max(1, Math.round(speed / 60))); t.textContent = full.slice(0, i); if (i >= full.length) { clearInterval(this.typing); this.typing = null; } }, 16);
    if (speaker) g.audio.play('voice', { text, voice });
    return new Promise(res => {
      this.resolveNext = () => { res(); };
      if (auto) setTimeout(() => this.resolveNext && this.next(), auto * 1000);
    });
  }

  next() {
    if (this.typing) { clearInterval(this.typing); this.typing = null; this.finishTyping(); return; }
    const r = this.resolveNext; this.resolveNext = null; if (r) r();
  }
  finishTyping() {
    // vollen Text anzeigen (letzte say-Zeile)
    const box = this.el.querySelector('.dlgText');
    if (box && this.lastText) box.textContent = this.lastText;
  }

  choose(options) {
    this.skipAll = false;
    this.choiceCount = options.length;
    const box = this.el.querySelector('.dlgBox') || this.el;
    const list = document.createElement('div');
    list.className = 'dlgChoices';
    list.innerHTML = options.map((o, i) => `<button data-i="${i}"><b>${i + 1}</b> ${esc(o)}</button>`).join('');
    box.querySelector('.dlgMore')?.remove();
    box.appendChild(list);
    this.game.input.unlock();
    return new Promise(res => { this.resolveChoice = i => { list.remove(); this.game.audio.play('ui'); res(i); }; });
  }
}
