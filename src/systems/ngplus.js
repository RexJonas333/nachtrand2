// Neues Spiel+: „Die zweite Karte“. Das Archipel bei Tag: hellerer Himmel, andere Farben, kurze Nächte.
// Werkzeuge, Ausbauten und das Muschelhorn bleiben, die Karte beginnt leer. Je Region zwei Tagesfunde,
// die Vermessungspunkte stehen woanders, der alte Vermessungspunkt wird zur neuen Peilmarke.
import { freshSave } from '../core/save.js';
import { DAY_FINDS } from '../data/texts.js';
import { buildItem, buildSurvey } from '../regions/kit.js';

export class NewGamePlus {
  constructor(game) { this.g = game; }
  get on() { return !!this.g.save.data.ngPlus; }
  available() { const S = this.g.save.data; return !!S.flags?.finished; }

  // neuen Durchgang anlegen
  async start() {
    const g = this.g, old = g.save.data;
    const S = freshSave();
    S.ngPlus = (old.ngPlus || 0) + 1;
    S.tools = { ...old.tools }; S.upgrades = { ...old.upgrades }; S.horn = !!old.horn; S.toolSel = old.toolSel;
    S.endings = { ...(old.endings || {}) }; S.constellations = { ...old.constellations };
    S.dayFinds = { ...(old.dayFinds || {}) };
    S.introDone = true; S.hour = 9;
    S.quests.hub_main = { step: 4, done: true };
    S.flags.ngStart = true;
    g.save.data = S; g.save.write();
    g.menus.hideTitle(); g.menus.close?.(); g.closePanels?.();
    g.hour = 9; g.atmos.envHour = -99;
    g.state = 'play';
    await g.loadRegion('hub', { silent: false });
    // die alte Region schreibt beim Verlassen noch ihre Position: im neuen Durchgang verwerfen
    for (const k of Object.keys(S.regions)) if (k !== 'hub') delete S.regions[k];
    g.hour = 9; g.atmos.envHour = -99;
    g.state = 'play'; g.hud.show(true);
    g.regionCard('Die zweite Karte', 'Bei Tag sieht das Archipel anders aus. Die Karte ist leer, die Werkzeuge sind noch da.');
    setTimeout(() => g.toast('Neues Spiel+', 'Je Region zwei Tagesfunde. Die Vermessungspunkte stehen woanders. Die Nächte sind kurz.', 8), 4200);
    g.relock?.(); g.persist();
  }

  // Zeit: Nächte vergehen viermal so schnell
  timeScale(hour) { return this.on && (hour < 6 || hour > 20.5) ? 4 : 1; }
  // Farbe: hellerer, klarerer Taghimmel
  look() { return this.on ? 1 : 0; }

  // nach dem Aufbau einer Region: Vermessungspunkte versetzen, Tagesfunde legen
  decorate(R) {
    if (!this.on || R.scene) return;
    const S = this.g.save.data;
    const req = R._ngSurveys || [];
    R._ngSurveys = null;
    const used = [];
    const spot = (cx, cz, prefer = 0) => {
      const gy0 = R.ground(cx, cz);
      for (let k = 0; k < 16; k++) {
        const a = (prefer + k * 0.39) * Math.PI * 2 / 2.51, d = k < 8 ? 4.2 : 6.5;
        const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, y = R.ground(x, z);
        if (Math.abs(y - gy0) > 1.1 || y < 0.8) continue;
        if (used.some(u => Math.hypot(u[0] - x, u[1] - z) < 3)) continue;
        if (R.colliders.some(c => c.type === 'box' && !c.off && Math.abs(c.x - x) < c.hx + 0.8 && Math.abs(c.z - z) < c.hz + 0.8 && c.y1 > y + 0.3 && c.y0 < y + 2)) continue;
        if (R.colliders.some(c => c.type === 'cyl' && Math.hypot(c.x - x, c.z - z) < c.r + 0.8 && c.y1 > y + 0.3)) continue;
        used.push([x, z]); return { x, z, y };
      }
      return null;
    };
    const B = R.beacons || [];
    // Vermessungspunkte: neben einem anderen Leuchtfeuer, der alte Ort wird Peilmarke
    req.forEach((o, i) => {
      const b = B.length ? B[(i + 1) % B.length] : null;
      const p = b && spot(b.x, b.z, i * 2 + 1);
      if (!p) return buildSurvey(R, { ...o, ng: true });
      const oy = o.y ?? R.ground(o.x, o.z);
      const lms = [...(o.landmarks || [])];
      const old = { name: 'Alter Vermessungspunkt ' + o.name, x: o.x, z: o.z, y: oy + 1.4 };
      if (lms.length) lms[lms.length - 1] = old; else lms.push(old);
      buildSurvey(R, { ...o, x: p.x, z: p.z, y: undefined, pillar: true, landmarks: lms, ng: true });
    });
    // Tagesfunde
    DAY_FINDS.filter(f => f.region === R.id).forEach((f, i) => {
      const b = B.length ? B[(i * 2) % B.length] : null;
      const p = (b && spot(b.x, b.z, 5 + i * 3)) || (R.pier && spot(R.pier.start.x, R.pier.start.z, 9 + i));
      if (!p) return;
      buildItem(R, { id: 'day_' + f.id, x: p.x, z: p.z, y: p.y, shape: f.shape, glow: 0xfff4c8, label: f.name + ' aufheben', taken: () => !!S.dayFinds?.[f.id],
        onTake: g => { (S.dayFinds ||= {})[f.id] = true; g.audio.play('pickup'); const n = Object.keys(S.dayFinds).length; g.toast(f.name, `${f.text}  (Tagesfund ${n} / ${DAY_FINDS.length})`, 7); g.persist(); } });
      R.marker({ id: 'dayf_' + f.id, x: p.x, z: p.z, color: '#fff0b0', name: 'Tagesfund', when: () => !S.dayFinds?.[f.id] && R.save.beacons && Object.keys(R.save.beacons).length > 0, dim: () => true });
      (R.dayFinds ||= []).push({ id: f.id, x: p.x, z: p.z, y: p.y });
    });
  }
}
