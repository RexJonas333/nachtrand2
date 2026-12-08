// Menüs mit dem Gamepad: Steuerkreuz oder linker Stick wählt, A bestätigt, links/rechts verstellt Regler und Auswahllisten.
const LAYERS = ['#bugreport', '#menu', '#journal', '#map', '#choice', '#title', '#photoPanel'];
const FOCUSABLE = 'button:not([disabled]), select, input, [data-a], [data-t], [data-i], [data-k], .entry[data-id], a[href]';

export class PadNav {
  constructor(game) { this.game = game; }
  layer() {
    for (const sel of LAYERS) { const el = document.querySelector(sel); if (el && !el.classList.contains('hidden') && el.offsetParent !== null && el.querySelector(FOCUSABLE)) return el; }
    return null;
  }
  items(root) {
    const seen = new Set();
    return [...root.querySelectorAll(FOCUSABLE)].filter(el => {
      if (el.offsetParent === null || el.closest('.hidden')) return false;
      const top = el.closest('button, select, input, [data-a], [data-t], [data-i]') || el;
      if (seen.has(top)) return false; seen.add(top); return top === el;
    });
  }
  handle(code) {
    const root = this.layer(); if (!root) return;
    const list = this.items(root); if (!list.length) return;
    let i = list.indexOf(document.activeElement);
    const cur = list[i];
    const focus = k => { const el = list[(k + list.length) % list.length]; if (!el.hasAttribute('tabindex') && !/^(BUTTON|SELECT|INPUT|A)$/.test(el.tagName)) el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: false }); el.scrollIntoView?.({ block: 'nearest' }); document.body.classList.add('pad'); };
    if (code === 'NavDown' || code === 'NavNext') return focus(i < 0 ? 0 : i + 1);
    if (code === 'NavUp' || code === 'NavPrev') return focus(i < 0 ? list.length - 1 : i - 1);
    if (!cur) return focus(0);
    if (code === 'NavLeft' || code === 'NavRight') {
      const d = code === 'NavRight' ? 1 : -1;
      if (cur.tagName === 'INPUT' && cur.type === 'range') { const st = parseFloat(cur.step) || 1; cur.value = String(Math.min(+cur.max, Math.max(+cur.min, +cur.value + d * st))); cur.dispatchEvent(new Event('input', { bubbles: true })); cur.dispatchEvent(new Event('change', { bubbles: true })); return; }
      if (cur.tagName === 'SELECT') { cur.selectedIndex = Math.min(cur.options.length - 1, Math.max(0, cur.selectedIndex + d)); cur.dispatchEvent(new Event('change', { bubbles: true })); return; }
      return focus(i + d);
    }
    if (code === 'NavOk') {
      if (cur.tagName === 'INPUT' && cur.type === 'checkbox') { cur.checked = !cur.checked; cur.dispatchEvent(new Event('change', { bubbles: true })); return; }
      cur.click();
      // Nach einem Klick baut das Menü oft neu auf: erstes Element wieder wählen
      setTimeout(() => { const r = this.layer(); if (r && !r.contains(document.activeElement)) { const l = this.items(r); if (l[0]) l[0].focus(); } }, 30);
    }
  }
}
