// Das Finale: Lampenraum, drei Enden, die echte Welt, Epilog und Abspann. Außerdem der Weg ins versunkene Hotel.
// Alle Abschnitte laufen nacheinander als Kamerafahrten. Mit fast = true laufen sie in Sekundenbruchteilen (Testläufe).
import * as THREE from 'three';
import { ENDINGS, EPILOG, DECISIONS, MEMORIES } from '../data/texts.js';
import { clamp, lerp } from '../core/math.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const REG = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8'];
const DEC = ['r2', 'r5', 'r6', 'r7'];
const ease = k => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
const CREDITS = [
  ['Nachtrand 2', 'Die Karte, die sich erinnert'],
  ['Idee und Richtung', 'Jonas'],
  ['Spiel, Code, Welt und Texte', 'Claude'],
  ['Mit', 'Ilse Brandt · Henrik · Anke · Mira'],
  ['und', 'der Radiererin, der alten Dame mit dem Stadtplan, der Vogelscheuche, dem Bleistiftstummel und allen Bewohnern der acht Inseln'],
  ['Technik', 'three.js · Web Audio · ein Browser'],
  ['Gewidmet', 'allen, die jemanden besuchen, der sie nicht mehr erkennt, und trotzdem ihren Namen sagen.'],
  ['', 'Danke fürs Spielen.'],
];

export class Finale {
  constructor(game) {
    this.g = game;
    this.stage = null;       // 'lamp' | 'ending' | 'world' | 'epilog' | 'credits' | null
    this.fast = false;
    this.look = { yaw: 0, pitch: 0 };
    this.skipFlag = false;
  }
  get S() { return this.g.save.data; }

  // ------------------------------------------------ Bedingungen
  memCount() { return REG.filter(r => this.S.memories[r]).length; }
  decisionsMade() { return DEC.every(r => !!this.S.decisions[r]); }
  canShared() { return this.memCount() >= 8 && this.decisionsMade() && !!this.S.flags.r8talk; }
  sharedMissing() {
    const m = [];
    if (this.memCount() < 8) m.push(`${this.memCount()} von 8 Kernerinnerungen`);
    if (!this.decisionsMade()) m.push(`${DEC.filter(r => this.S.decisions[r]).length} von 4 Entscheidungen`);
    if (!this.S.flags.r8talk) m.push('das Gespräch mit der Radiererin ist nicht zu Ende');
    return m;
  }

  // ------------------------------------------------ Lampenraum
  async ascend() {
    const g = this.g;
    if (Object.keys(this.S.shardsPlaced).length < 8) { g.toast('Die Treppe endet an einer Luke.', 'Sie öffnet sich erst, wenn alle acht Scherben brennen.', 5); return; }
    g.persist();
    g.audio.play('creak');
    await g.loadRegion('lampe', { spawn: { x: -1.5, z: -3.4, yaw: 0.4 } });
    this.stage = 'lamp';
    g.state = 'play';
    g.relock?.();
    if (!this.S.flags.lampSeen) {
      this.S.flags.lampSeen = true;
      g.toast('Der Lampenraum.', 'Henrik, die Radiererin und die alte Dame sind schon da. Auf dem Kartentisch liegt deine Karte.', 7);
    }
  }
  async descend() {
    const g = this.g;
    this.stage = null;
    await g.loadRegion('hub', { spawn: null });
    const T = g.region.layout.tower;
    g.player.place(T.x, T.z + T.r + 2.5, 0); g.cameraRig.yaw = 0;
    g.state = 'play'; g.relock?.();
  }
  choose() {
    const g = this.g;
    if (this.g.region?.id !== 'lampe') return;
    g.dialogue.run(async d => {
      await d.say('', '(Deine Karte. Acht Inseln, ein Leuchtturm in der Mitte. An den Rändern ist sie weich vom vielen Anfassen.)');
      const shared = this.canShared();
      const opts = [ENDINGS.licht.choice, ENDINGS.flut.choice, shared ? ENDINGS.karte.choice : `(${ENDINGS.karte.title}: Es fehlt noch etwas.)`, 'Noch nicht.'];
      const c = await d.choose(opts);
      if (c === 2 && !shared) { await d.say('', `Die alte Dame schaut auf die Karte, aber sie greift nicht nach dem Stift. Es fehlt: ${this.sharedMissing().join(', ')}.`); return; }
      if (c === 3) return;
      const e = ['licht', 'flut', 'karte'][c];
      const sure = await d.choose([`Ja: ${ENDINGS[e].title}.`, 'Doch nicht.']);
      if (sure !== 0) return;
      setTimeout(() => this.play(e), 30);
    });
  }

  // ------------------------------------------------ ganzer Ablauf eines Endes
  async start(e, { fast = false } = {}) {
    // für Tests: direkt vom aktuellen Ort ins Ende
    this.fast = fast;
    if (this.g.region?.id !== 'lampe') await this.g.loadRegion('lampe', { spawn: { x: -1.5, z: -3.4, yaw: 0.4 }, silent: fast });
    return this.play(e, { fast });
  }
  async play(e, { fast = this.fast } = {}) {
    const g = this.g, S = this.S;
    this.fast = fast; this.ending = e;
    g.player.frozen = true; g.state = 'cine'; g.hud.show(false);
    this.bindSkip();
    this.stage = 'ending';
    await this.endingCine(e);
    await this.paper(ENDINGS[e].title, ENDINGS[e].text, 9);
    this.stage = 'world';
    await g.loadRegion('welt', { spawn: { x: -1.4, z: 1.8, yaw: -2.2 }, silent: fast });
    g.player.position.y = g.region.floorY + 0.02;
    g.state = 'cine'; g.player.frozen = true; g.hud.show(false);
    await this.worldScene(e);
    if (S.ngPlus) { await this.miraTalk(); g.state = 'cine'; g.player.frozen = true; g.hud.show(false); }
    this.stage = 'epilog';
    await this.epilog();
    this.stage = 'credits';
    await g.loadRegion('hub', { spawn: null, silent: true });
    g.state = 'cine'; g.player.frozen = true; g.hud.show(false);
    await this.credits();
    // fertig
    (S.endings ||= {})[e] = true;
    S.flags.finished = true; S.flags.lastEnding = e;
    this.stage = null; this.unbindSkip();
    const ps = g.region.pier.start;
    g.player.place(ps.x, ps.z + 0, g.region.pier.yaw + Math.PI);
    g.cameraRig.yaw = g.region.pier.yaw + Math.PI; g.cameraRig.target.copy(g.player.position).y += 1.5;
    g.player.frozen = false; g.state = 'play'; g.hud.show(true);
    const n = Object.keys(S.endings).length;
    g.toast(`Ende erreicht: ${ENDINGS[e].title}`, `${n} von 3 Enden. Die Inseln bleiben. Du kannst weiterspielen.`, 8);
    g.persist();
    return e;
  }

  // ------------------------------------------------ Hilfen für die Abfolge
  dur(s) { return this.fast ? Math.min(0.05, s) : s; }
  cine(dur, fn) { return new Promise(res => this.g.cameraRig.play(this.dur(dur), fn, res)); }
  wait(s) { return new Promise(res => { if (this.fast) return res(); const t0 = performance.now(); const tick = () => (this.skipFlag || performance.now() - t0 > s * 1000) ? (this.skipFlag = false, res()) : requestAnimationFrame(tick); tick(); }); }
  bindSkip() {
    if (this._skip) return;
    this._skip = c => { if (c === 'Space' || c === 'Escape' || c === 'Enter' || c === 'KeyE') { this.skipFlag = true; const cn = this.g.cameraRig.cine; if (cn) cn.t = Math.max(cn.t, cn.dur * 0.999); } };
    this.g.input.onKey(this._skip);
  }
  unbindSkip() { if (!this._skip) return; this.g.input.listeners = this.g.input.listeners.filter(l => l !== this._skip); this._skip = null; }
  overlay() {
    let el = document.getElementById('finaleOverlay');
    if (!el) {
      el = document.createElement('div'); el.id = 'finaleOverlay';
      el.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:40;opacity:0;transition:opacity .9s;font-family:Georgia,serif;color:#f4ecd8;text-align:center';
      (document.getElementById('app') || document.body).appendChild(el);
    }
    return el;
  }
  async paper(title, text, secs) {
    const el = this.overlay();
    el.style.background = 'rgba(6,8,14,0.78)';
    el.innerHTML = `<div style="max-width:640px;padding:28px 34px;line-height:1.6"><div style="font-size:30px;letter-spacing:.06em;margin-bottom:18px">${title}</div><div style="font-size:19px;font-style:italic;opacity:.92">${text}</div><div style="font-size:12px;opacity:.5;margin-top:26px">Leertaste: weiter</div></div>`;
    el.style.opacity = 1;
    await this.wait(secs);
    el.style.opacity = 0;
    await this.wait(0.9);
  }

  // ------------------------------------------------ die drei Enden im Lampenraum
  async endingCine(e) {
    const g = this.g, R = g.region, L = R.lampPos, S = this.S;
    if (!R || R.id !== 'lampe') return;
    const kept = REG.filter(r => S.memories[r] && S.decisions[r] !== 'release');
    if (e === 'licht') {
      g.audio.play('beacon'); g.audio.play('chime');
      // die Lampe zündet: Funken für jede behaltene Erinnerung, dann der Strahl
      await this.cine(5, k => { R.lensMat.emissiveIntensity = 0.3 + k * 2; R.beamMat.opacity = Math.max(0, k - 0.5) * 0.36; R.beam.rotation.y = k * 1.2; return { pos: V3(4 * Math.cos(1 + k), L.y + 1.2 - k * 0.4, 4 * Math.sin(1 + k)), look: L }; });
      // Henriks Fähre fährt im Strahl heim
      R.henrik.hidden = true;
      const f = R.ferry; f.group.visible = true; f.glow.visible = true;
      const a = 2.6, from = V3(Math.cos(a) * 20, 0.2, Math.sin(a) * 20), to = V3(Math.cos(a) * 260, 0.2, Math.sin(a) * 260);
      await this.cine(9, k => {
        R.beam.rotation.y = -a; R.beamMat.opacity = 0.18;
        const p = from.clone().lerp(to, ease(k)); p.y = g.ocean.heightAt(p.x, p.z, g.time) + 0.15;
        f.group.position.copy(p); f.group.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
        f.lantern.getWorldPosition(f.glow.position);
        for (const is of R.islands) is.mat.emissiveIntensity = kept.includes(is.rid) ? 0.35 * k : 0;
        return { pos: V3(Math.cos(a - 0.4) * 30, 26 - k * 10, Math.sin(a - 0.4) * 30), look: p.clone().add(V3(0, 1, 0)) };
      });
    } else if (e === 'flut') {
      g.audio.play('tide'); g.audio.play('whoosh');
      R.mapMesh.visible = true;
      await this.cine(3.5, k => { R.mapMesh.position.y = L.y - 1.1 + 0.97 - k * 2; R.mapMesh.rotation.z = Math.PI / 2 + k; return { pos: V3(5.2, L.y + 1.8, 2.2), look: V3(3.4, L.y - 0.5, 0) }; });
      R.mapMesh.visible = false;
      await this.cine(12, k => {
        for (const [i, is] of R.islands.entries()) {
          const r = is.r + ease(k) * (180 + i * 30);
          is.m.position.set(Math.cos(is.a + k * 0.2) * r, 2 - k * 3, Math.sin(is.a + k * 0.2) * r);
          is.mat.emissiveIntensity = clamp(k * 3 - i * 0.25, 0, 1.4) * (1 - Math.max(0, k - 0.85) * 4);
        }
        return { pos: V3(0, 70 + k * 40, 30 + k * 20), look: V3(0, 0, -40) };
      });
    } else {
      g.audio.play('quill');
      R.ilse.fixedYaw = true; R.ilse.pos.x = 3.4; R.ilse.pos.z = 1.75; R.ilse.yaw = Math.PI;
      await this.cine(8, k => { R.drawMap(k); if (Math.random() < 0.08) g.audio.play('quill'); return { pos: V3(3.4, L.y + 0.4, 1.4), look: V3(3.4, L.y - 1.1, 0) }; });
      R.newIsle.visible = true;
      await this.cine(9, k => {
        R.newIsle.position.y = lerp(-14, 3, ease(k)); R.newIsle.material.emissiveIntensity = 0.6 + Math.sin(k * 9) * 0.1;
        for (const is of R.islands) is.mat.emissiveIntensity = 0.2 * k;
        R.lensMat.emissiveIntensity = 0.3 + k * 2.5;
        return { pos: V3(-8 - k * 6, L.y + 2 + k * 6, -12 - k * 8), look: R.newIsle.position.clone() };
      });
    }
  }

  // ------------------------------------------------ die echte Welt: nur umsehen
  async worldScene(e) {
    const g = this.g, R = g.region;
    if (!R || R.id !== 'welt') return;
    g.player.model.root.visible = false;
    const eye = R.eye.clone().setY(R.floorY + 1.55);
    this.look.yaw = -2.25; this.look.pitch = 0.12;
    this.freeLook = true;
    g.audio.play('tick');
    const view = () => {
      g.player.model.root.visible = false;
      const cp = Math.cos(this.look.pitch);
      return { pos: eye, look: eye.clone().add(V3(Math.sin(this.look.yaw) * cp, -Math.sin(this.look.pitch), Math.cos(this.look.yaw) * cp)) };
    };
    const sub = (who, text, s) => g.hud.subtitle(who, text, this.fast ? 0.05 : s, true);
    // Morgengrauen. Nur umsehen.
    sub('', '(Ein Zimmer. Morgengrauen. Draußen Vögel. Eine Uhr tickt.)', 5);
    await this.cine(7, view);
    const il = R.ilseModel, mi = R.miraModel;
    if (e === 'licht') {
      sub('', '(Die alte Frau im Bett öffnet die Augen. Sie dreht den Kopf zum Sessel.)', 5);
      await this.cine(5, k => { il.head.rotation.x = -k * 0.6; return view(); });
      sub('Ilse', 'Mira.', 4);
      await this.cine(4, view);
      sub('', '(Dann schläft sie wieder ein. Ihr Atem ist ruhig.)', 5);
      await this.cine(5, k => { il.head.rotation.x = -(1 - k) * 0.6; return view(); });
    } else if (e === 'flut') {
      sub('', '(Die alte Frau schläft, ruhig und tief. Im Sessel wacht die junge Frau auf.)', 5);
      await this.cine(5, k => { mi.head.rotation.x = 0.45 * (1 - k); return view(); });
      sub('', '(Sie nimmt die Karte von der Decke, faltet sie zweimal und steckt sie in die Jackentasche.)', 6);
      const home = R.mapHome.clone(), to = mi.root.position.clone().add(V3(0, 1.0, -0.1));
      await this.cine(6, k => { R.mapMesh.position.copy(home).lerp(to, ease(k)); R.mapMesh.scale.set(1 - k * 0.6, 1 - k * 0.5, 1); R.mapMesh.rotation.z = k * 0.5; if (k > 0.95) R.mapMesh.visible = false; return view(); });
    } else {
      sub('', '(Die alte Frau öffnet die Augen. Sie schaut auf die Karte auf ihrer Decke. Dann auf die Hand der jungen Frau im Sessel.)', 6);
      await this.cine(5, k => { il.head.rotation.x = -k * 0.5; mi.head.rotation.x = 0.45 * (1 - k); return view(); });
      sub('', '(Sie nimmt ihr behutsam den Bleistift aus den Fingern.)', 4);
      const pen = R.pen, pw = new THREE.Vector3(); pen.getWorldPosition(pw); pen.parent.remove(pen); R.add(pen); pen.position.copy(pw);
      const tip = R.mapHome.clone().add(V3(0.15, 0.06, 0.1));
      await this.cine(4, k => { pen.position.copy(pw).lerp(tip, ease(k)); pen.rotation.set(0.6, 0, 0.3); return view(); });
      sub('', '(Sie zeichnet eine kleine Insel. Darunter, in zittriger Schrift: Mira.)', 7);
      await this.cine(8, k => { R.drawMap(k); pen.position.copy(tip).add(V3(Math.cos(k * 18) * 0.05, 0, Math.sin(k * 18) * 0.035)); if (Math.random() < 0.06) g.audio.play('quill'); return view(); });
      sub('Ilse', 'Da. Jetzt bist du auch drauf.', 5);
      await this.cine(5, view);
    }
    await this.cine(4, view);
    this.freeLook = false;
  }
  // Neues Spiel+: am Ende ein kurzes Gespräch mit Mira
  async miraTalk() {
    const g = this.g, S = this.S, R = g.region;
    if (this.fast) { S.flags.miraTalk = true; return; }
    if (R?.miraModel) R.miraModel.head.rotation.x = 0;
    await g.dialogue.run(async d => {
      await d.say('', '(Die junge Frau im Sessel ist wach. Sie sieht nicht zum Bett. Sie sieht dich an, als wärst du schon die ganze Zeit da gewesen.)');
      await d.say('Mira', 'Du bist noch da.', { voice: 'high' });
      await d.say('Mira', 'Ich hab die Karte zweimal gezeichnet. Einmal nachts, einmal bei Tag. Bei Tag sieht man mehr. Nachts sieht man, was leuchtet.', { voice: 'high' });
      const c = await d.choose(['Was davon war echt?', 'Kommst du wieder her?', 'Danke.']);
      if (c === 0) await d.say('Mira', 'Die Inseln nicht. Aber dass sie meinen Namen gesagt hat, das schon. Manchmal reicht ein Name.', { voice: 'high' });
      if (c === 1) await d.say('Mira', 'Jeden Sonntag. Sie erkennt mich nicht immer. Ich bring trotzdem den Bleistift mit.', { voice: 'high' });
      if (c === 2) await d.say('Mira', 'Wofür? Du hast doch die ganze Arbeit gemacht. (Sie lacht leise.) Na gut. Gern.', { voice: 'high' });
      await d.say('Mira', 'Ich glaube, sie hat die Karte gar nicht für sich gezeichnet. Sondern damit jemand den Weg zurück findet.', { voice: 'high' });
      await d.say('', '(Sie steckt den Bleistift ein. Draußen singt eine Amsel.)');
    });
    S.flags.miraTalk = true;
  }
  // freie Kopfbewegung in der echten Welt (vom Spiel jedes Bild aufgerufen)
  update(dt) {
    if (!this.freeLook) return;
    const inp = this.g.input;
    this.look.yaw -= inp.mouseDX * 0.0022; this.look.pitch = clamp(this.look.pitch + inp.mouseDY * 0.002, -0.9, 0.9);
  }

  // ------------------------------------------------ Epilog: ein Standbild je Region
  async epilog() {
    const S = this.S, el = this.overlay();
    el.style.background = '#05060a'; el.style.opacity = 1;
    for (const r of REG) {
      const E = EPILOG[r], dec = DEC.includes(r) ? S.decisions[r] : null;
      const rel = dec === 'release';
      const text = dec ? (rel ? E.release : E.keep) : E.text;
      const filter = rel ? 'grayscale(1) brightness(.75)' : 'none';
      el.innerHTML = `<div style="max-width:820px"><img src="${E.img}" alt="" style="width:min(780px,80vw);max-height:56vh;object-fit:cover;border-radius:3px;filter:${filter};opacity:${rel ? 0.6 : 1};box-shadow:0 0 60px rgba(0,0,0,.6)" onerror="this.style.display='none'">
        <div style="font-size:19px;font-style:italic;margin-top:22px;line-height:1.55;opacity:.95">${text}</div>
        <div style="font-size:12px;letter-spacing:.12em;margin-top:12px;opacity:.55">${MEMORIES[r]?.title || ''}${dec ? rel ? ' · losgelassen' : ' · behalten' : ''}</div></div>`;
      await this.wait(5.5);
    }
    el.style.opacity = 0;
    await this.wait(1);
  }

  // ------------------------------------------------ Abspann über dem Archipel
  async credits() {
    const g = this.g, el = this.overlay();
    el.style.background = 'transparent';
    const lines = CREDITS.map(([a, b]) => `<div style="margin:0 0 46px"><div style="font-size:13px;letter-spacing:.2em;opacity:.6;text-transform:uppercase">${a}</div><div style="font-size:24px;margin-top:6px;text-shadow:0 2px 12px #000">${b}</div></div>`).join('');
    el.innerHTML = `<div id="creditRoll" style="position:absolute;left:0;right:0;top:100%;max-width:640px;margin:auto">${lines}</div>`;
    el.style.opacity = 1;
    const roll = el.querySelector('#creditRoll');
    const H = 46 * CREDITS.length + 400;
    g.audio.setTheme?.('hub');
    await this.cine(this.fast ? 0.05 : 34, k => {
      roll.style.transform = `translateY(${-k * (innerHeight + H)}px)`;
      const a = 0.6 + k * 1.4, r = 340 - k * 60;
      return { pos: V3(Math.cos(a) * r, 230 - k * 40, Math.sin(a) * r), look: V3(Math.cos(a + 2.4) * 300, 0, Math.sin(a + 2.4) * 300).multiplyScalar(0.25) };
    });
    el.style.opacity = 0; el.innerHTML = '';
    await this.wait(0.6);
  }

  // ------------------------------------------------ Versunkenes Hotel
  async inkStain() {
    const g = this.g, S = this.S;
    const traces = Object.keys(S.traces || {}).length;
    if (!S.flags.hotel) {
      if (!S.tools.eraser) { g.toast('Ein Tintenfleck im Meer.', 'Er bewegt sich nicht mit den Wellen. Wie ein Fehler auf der Karte. Mit einem Radiergummi ginge er vielleicht weg.', 6); return; }
      if (traces < 8) { g.toast('Der Fleck ist zu tief.', `Der Radiergummi reibt, aber darunter ist noch mehr Tinte. Vielleicht hilft, was du über das Hotel Nachtrand weißt (${traces} / 8 Spuren).`, 7); return; }
      S.flags.hotel = true;
      g.audio.play('erase');
      g.toast('Die Tinte wird blass.', 'Darunter ist kein Meeresboden. Darunter ist ein Dach. Und darunter ein Licht.', 5);
    }
    g.persist();
    await g.loadRegion('hotel', { spawn: { x: 0, z: 4, yaw: Math.PI } });
    g.player.position.y = g.region.floorY + 0.02; g.player.lastSafe.copy(g.player.position); g.cameraRig.target.copy(g.player.position).y += 1.5;
    g.state = 'play'; g.relock?.();
    if (!S.flags.hotelSeen) { S.flags.hotelSeen = true; setTimeout(() => g.toast('Hotel Nachtrand', 'Die Eingangshalle, unter Wasser. Die Uhr geht noch.', 6), 600); }
  }
  async leaveHotel() {
    const g = this.g;
    await g.loadRegion('hub', { spawn: null });
    const H = g.region, p = H.inkStain, pe = H.pier.end;
    if (p) { g.player.place(pe.x, pe.z, H.pier.yaw); g.cameraRig.yaw = H.pier.yaw; }
    g.state = 'play'; g.relock?.();
    g.toast('Aufgetaucht.', 'Der Fleck im Meer ist jetzt hell. Du kannst jederzeit wieder hinab.', 5);
    g.persist();
  }
}
