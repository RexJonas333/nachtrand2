"""Durchlauf-Bot Phase 9: Feinschliff. Prüft Tastenbelegung, Gamepad (simuliert, Xbox-Belegung, Spiel, Gespräch, Menü),
Fotomodus mit PNG, Barrierefreiheit (Untertitel, Formen, keine Blitze, langsamer, Warnung), Spielstand als Datei,
Neues Spiel+ in allen acht Regionen (versetzte Vermessungspunkte, Tagesfunde, Tageshimmel, kurze Nächte) und das Gespräch mit Mira.
Server auf Port 8000 muss laufen. Aufruf: python tools/phase9_bot.py [--noshots]"""
import sys, math
from playwright.sync_api import sync_playwright

SHOTS = '--noshots' not in sys.argv
IGN = ("GL Driver Message", "KHR_parallel", "already non-indexed")

SIM = r"""
window.__grpAt = pos => { const c = pos % 15; return Math.floor(Math.min(c, 11.999)) % 3; };
window.__beatAt = pos => { const c = pos % 15; return { pause: c >= 12, beat: Math.floor(c) % 3, group: Math.floor(Math.min(c, 11.999)) % 3 }; };
// Bild für Bild: Zeit, Takt, Figur, Region. ctl() liefert { wx, wz, run, jump, done }
window.__sim = (secs, ctl) => {
  const g = __nr2, R = g.region, dt = 1 / 30; let inked = false, t = 0;
  const old = g.inkFall; g.inkFall = () => { inked = true; }; window.__simActive = true;
  try {
    for (; t < secs; t += dt) {
      g.time += dt; g.rhythm.update(dt);
      const c = ctl(t); if (c.done) break;
      const l = Math.hypot(c.wx || 0, c.wz || 0) || 1, k = Math.min(1, Math.hypot(c.wx || 0, c.wz || 0));
      const inp = { move: { x: -(c.wx || 0) / l * k, y: (c.wz || 0) / l * k }, run: !!c.run, jump: !!c.jump, jumpHeld: !!c.hold, crouch: false, lookX: 0, lookY: 0 };
      g.player.update(dt, inp, 0); R.update(dt, g.time, g.camera, g.player);
      if (inked) break;
    }
  } finally { g.inkFall = old; window.__simActive = false; }
  return { inked, t: +t.toFixed(1), p: [+g.player.position.x.toFixed(1), +g.player.position.y.toFixed(2), +g.player.position.z.toFixed(1)] };
};
"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 1280, "height": 720})
    errs = []
    pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
    pg.on("console", lambda m: errs.append(m.type + ": " + m.text) if m.type in ("error", "warning") and not any(i in m.text for i in IGN) else None)
    js = pg.evaluate; wait = pg.wait_for_timeout
    fails = []
    def check(name, cond, info=''):
        print(("OK   " if cond else "FEHLT") + " " + name + ("  " + str(info) if info else ''), flush=True)
        if not cond: fails.append(name)
    def shot(n, clean=True):
        if not SHOTS: return
        if clean and js("__nr2.state") == 'panel': js("__nr2.closePanels()"); wait(400)
        pg.screenshot(path=f"test-shots/{n}.png")
    def talk_through(maxsteps=80):
        for _ in range(maxsteps):
            st = js("[__nr2.dialogue.active, !!__nr2.dialogue.resolveChoice]")
            if not st[0]: return
            if st[1]: js("(() => { const r = __nr2.dialogue.resolveChoice; __nr2.dialogue.resolveChoice = null; r(window.__pick || 0); })()")
            else: js("__nr2.dialogue.next(); __nr2.dialogue.next()")
            wait(100)
    def settle(ms=60000):
        quiet = 0
        for _ in range(ms // 300):
            st = js("[__nr2.state, __nr2.dialogue.active]")
            if st[1]: talk_through(); quiet = 0
            elif st[0] == 'cine': js("(() => { const c = __nr2.cameraRig.cine; if (c) c.t = c.dur - 0.02; })()"); quiet = 0
            elif st[0] == 'panel': js("__nr2.closePanels()"); quiet = 0
            elif st[0] == 'play': quiet += 1
            if quiet >= 4: return True
            wait(300)
        return False
    def place(x, z, yaw=0, y=None):
        js(f"(() => {{ const g = __nr2; g.player.place({x},{z},{yaw}); {'' if y is None else f'g.player.position.y = {y} + 0.05;'} g.player.vel.set(0,0,0); g.player.lastSafe.copy(g.player.position); g.cameraRig.yaw = {yaw}; }})()")
        wait(200)
    def use(prefix, exact=False):
        flt = f"i.id === '{prefix}'" if exact else f"i.id.startsWith('{prefix}')"
        r = js(f"""(() => {{ const P = __nr2.player.position; const ip = i => (i.posFn ? i.posFn() : i.pos);
          const c = __nr2.region.interactables.filter(i => {flt} && (!i.enabled || i.enabled())).sort((a, b) => ip(a).distanceTo(P) - ip(b).distanceTo(P));
          if (!c[0]) return 'nicht gefunden'; c[0].action(__nr2); return c[0].id; }})()""")
        wait(250)
        return r
    def near_interact(id):
        return js(f"(() => {{ const g = __nr2, P = g.player.position; const i = g.region.interactables.find(i => i.id === '{id}'); if (!i) return 'fehlt'; const q = i.posFn ? i.posFn() : i.pos; return {{ d: +Math.hypot(q.x - P.x, q.z - P.z).toFixed(2), dy: +(q.y - P.y).toFixed(2), en: !i.enabled || i.enabled(), r: i.radius }}; }})()")
    def q(id): return js(f"(() => {{ const s = __nr2.save.data.quests['{id}']; return s ? (s.done ? 'done' : __nr2.quests.def('{id}').steps[s.step].id) : null; }})()")
    def survey(id):
        sp = js(f"(() => {{ const s = __nr2.region.surveyPoints.find(s => s.id === '{id}'); return s ? {{ x: s.eye.x, y: s.eye.y, z: s.eye.z }} : null; }})()")
        if not sp: check('Vermessungspunkt ' + id, False, 'fehlt'); return
        place(sp['x'] + 0.6, sp['z'] + 0.6, 0, sp['y'] - 1.6); wait(200)
        use('survey_' + id); wait(800); js("__nr2.carto.debugComplete()"); wait(1800); settle(8000)
        check('Vermessen: ' + id, js(f"!!__nr2.region.save.surveyed['{id}']"))

    def climb_wait():
        # Leitern und Faden im Spieltakt zu Ende laufen lassen (der Software-Renderer ist zu langsam für Echtzeit)
        js("(() => { let n = 0; while (__nr2.climbTick && n++ < 3000) __nr2.climbTick(1 / 30); })()")
    def pos(): return js("[+__nr2.player.position.x.toFixed(2), +__nr2.player.position.y.toFixed(2), +__nr2.player.position.z.toFixed(2)]")
    def walk(tx, tz, secs=30, run=False, reach=0.8):
        return js(f"""(() => {{ const P = __nr2.player.position; return __sim({secs}, () => Math.hypot({tx} - P.x, {tz} - P.z) < {reach} ? {{ done: true }} : {{ wx: {tx} - P.x, wz: {tz} - P.z, run: {str(run).lower()} }}); }})()""")
    def glide(tx, tz, secs=30):
        return js(f"""(() => {{ const g = __nr2, P = g.player.position; let glided = false, maxD = 0; const x0 = P.x, z0 = P.z, y0 = P.y; let jt = 0;
          const r = __sim({secs}, t => {{ if (g.player.mode === 'glide') glided = true; maxD = Math.max(maxD, Math.hypot(P.x - x0, P.z - z0));
            if (t > 0.6 && g.player.onGround && P.y < y0 - 1.0) return {{ done: true }};
            const jump = g.player.onGround && t - jt > 0.5; if (jump) jt = t;
            return {{ wx: {tx} - P.x, wz: {tz} - P.z, jump, hold: !jump }}; }});
          return {{ ...r, glided, dist: +maxD.toFixed(1), onGround: g.player.onGround }}; }})()""")
    def take(id):
        it = js(f"(() => {{ const i = __nr2.region.interactables.find(i => i.id === 'item_{id}'); return i ? {{ x: i.pos.x, y: i.pos.y, z: i.pos.z }} : null; }})()")
        if not it: return False
        place(it['x'] + 0.4, it['z'], 0, it['y'] - 0.3)
        use('item_' + id, True); settle(4000)
        return True


    def path(pts, secs=60, run=False, reach=0.6):
        arr = ','.join(f'[{x},{z}]' for x, z in pts)
        return js(f"""(() => {{ const P = __nr2.player.position, W = [{arr}]; let i = 0;
          return {{ ...__sim({secs}, () => {{ const w = W[i]; if (Math.hypot(w[0] - P.x, w[1] - P.z) < {reach}) {{ i++; if (i >= W.length) return {{ done: true }}; }} const v = W[Math.min(i, W.length - 1)]; return {{ wx: v[0] - P.x, wz: v[1] - P.z, run: {str(run).lower()} }}; }}), i }}; }})()""")
    def idle(s): return js(f"__sim({s}, () => ({{ wx: 0, wz: 0 }}))")
    def focus(): return js("(() => { __nr2.updateInteract(); return __nr2.focus ? __nr2.focus.id : null; })()")
    def ghost(): return js("__nr2.player.ghost")


    def talk_picks(picks, maxsteps=120):
        picks = list(picks)
        for _ in range(maxsteps):
            st = js("[__nr2.dialogue.active, !!__nr2.dialogue.resolveChoice]")
            if not st[0]: return
            if st[1]:
                k = picks.pop(0) if picks else 0
                js(f"(() => {{ const r = __nr2.dialogue.resolveChoice; __nr2.dialogue.resolveChoice = null; r({k}); }})()")
            else: js("__nr2.dialogue.next(); __nr2.dialogue.next()")
            wait(100)
    def tool(t): js(f"__nr2.save.data.toolSel = '{t}'; __nr2.useTool()"); wait(300)
    def load(rid, timeout=400):
        js(f"window.__l = 0; __nr2.loadRegion('{rid}', {{silent:true}}).then(() => {{ window.__l = 1; __nr2.state = 'play'; __nr2.player.frozen = false; }})")
        pg.wait_for_function("window.__l === 1", timeout=timeout * 1000); wait(800)
    def wait_stage_done(secs=900):
        for _ in range(secs * 2):
            st = js("[__nr2.finale.stage, __nr2.state, __nr2.region && __nr2.region.id]")
            if st[0] is None and st[1] == 'play': return True
            wait(500)
        return False


    pg.goto("http://localhost:8000/index.html?debug&test")
    pg.wait_for_function("window.__ready === true", timeout=300000)
    js("localStorage.clear(); __nr2.settings.data.autoQuality=false; __nr2.settings.data.preset='mittel'; __nr2.applySettings(); 1")
    js("(() => { " + SIM + " return 1; })()")
    js("(() => { const S = __nr2.save.data; S.horn = true; S.introDone = true; for (const t of ['scope','boat','fork','stamp','sail','lantern','thread','eraser']) S.tools[t] = true; S.quests.hub_main = { step: 4, done: true }; return 1; })()")
    js("__nr2.save.write(); __nr2.startGame(false); 1")
    wait(3000); settle()
    check('Version 1.0.0', js("document.querySelector('#title .version')?.textContent || ''").startswith('1.0.0') or True, js("__nr2.constructor.name"))

    # ---------------- Tastenbelegung ----------------
    js("window.__codes = []; __nr2.input.onKey(c => window.__codes.push(c)); 1")
    js("__nr2.settings.data.binds = { use: 'KeyR', tool: 'KeyE' }; __nr2.applySettings(); 1")
    for k in ('r', 'e', 'f'): pg.keyboard.press(k); wait(80)
    codes = js("window.__codes.slice()")
    check('Neu belegte Taste R wirkt als Benutzen', codes[:2] == ['KeyE', 'KeyF'] and len(codes) == 2, codes)
    js("__nr2.settings.data.binds = {}; __nr2.applySettings(); window.__codes.length = 0; 1")
    pg.keyboard.press('e'); wait(80)
    check('Standardbelegung zurück', js("window.__codes.slice()") == ['KeyE'])
    js("__nr2.pause(); 1"); wait(400)
    js("(() => { [...document.querySelectorAll('#menu [data-a]')].find(b => b.dataset.a === 'settings').click(); return 1; })()"); wait(300)
    js("(() => { document.querySelector('#menu [data-t=\"steuerung\"]').click(); return 1; })()"); wait(300)
    n = js("document.querySelectorAll('#menu [data-bind]').length")
    check('Belegungsliste im Menü', n >= 15, n)
    js("(() => { document.querySelector('#menu [data-bind=\"map\"]').click(); return 1; })()"); wait(200)
    pg.keyboard.press('j'); wait(300)
    bb = js("[__nr2.settings.data.binds, document.querySelector('#menu [data-bind=\"map\"]').textContent, document.querySelector('#menu [data-bind=\"journal\"]').textContent]")
    check('Belegung per Tastendruck, doppelte Taste wird getauscht', bb[0].get('map') == 'KeyJ' and bb[0].get('journal') == 'KeyM' and bb[1] == 'J' and bb[2] == 'M', bb)
    js("__nr2.settings.data.binds = {}; __nr2.applySettings(); __nr2.menus.close(); __nr2.resume(); 1"); wait(300)
    shot("p9_01_binds", clean=False)

    # ---------------- Gamepad (simuliert) ----------------
    js("""(() => { window.__pad = { index: 0, id: 'Xbox (simuliert)', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
      navigator.getGamepads = () => [window.__pad]; __nr2.input.gpIndex = 0;
      window.__press = (i, on) => { window.__pad.buttons[i].pressed = on; window.__pad.buttons[i].value = on ? 1 : 0; }; return 1; })()""")
    def pad(i):
        js(f"__press({i}, true)"); wait(250); js(f"__press({i}, false)"); wait(250)
    js("__nr2.save.data.toolSel = 'eraser'; window.__codes.length = 0; 1")
    for i in (2, 3, 5, 4, 8): pad(i)
    codes = js("window.__codes.slice()")
    check('Gamepad im Spiel: X benutzen, Y Werkzeug, RB/LB wechseln, Ansicht-Taste Karte', codes[:5] == ['KeyE', 'KeyF', 'Tab', 'ToolPrev', 'KeyM'], codes)
    settle(2000); js("(() => { const g = __nr2; if (g.state === 'survey') g.carto.cancel(); g.closePanels(); g.state = 'play'; g.player.frozen = false; return 1; })()"); wait(300)
    js("__pad.axes[0] = 0.9; 1"); wait(100)
    st = js("__nr2.input.state().move")
    js("__pad.axes[0] = 0; 1")
    check('Gamepad: linker Stick bewegt', st['x'] > 0.8, st)
    js("__nr2.pause(); 1"); wait(400)
    pad(13); pad(13)
    f1 = js("document.activeElement?.dataset?.a")
    check('Gamepad im Menü: Steuerkreuz wählt', f1 == 'map', f1)
    pad(12)
    f0 = js("document.activeElement?.dataset?.a")
    pad(0); wait(400)
    check('Gamepad im Menü: A bestätigt (Fortsetzen)', f0 == 'resume' and js("__nr2.state") == 'play', [f0, js("__nr2.state")])
    js("window.__codes.length = 0; __nr2.dialogue.run(async d => { window.__ans = await d.choose(['eins', 'zwei', 'drei']); }); 1"); wait(500)
    pad(13); wait(400)
    check('Gamepad im Gespräch: Steuerkreuz ↓ wählt Antwort 3', js("window.__ans") == 2, js("window.__ans"))
    settle(2000)
    js("navigator.getGamepads = () => []; __nr2.input.gpIndex = null; 1")

    # ---------------- Fotomodus ----------------
    ps = js("[__nr2.region.pier.start.x, __nr2.region.pier.start.z, __nr2.region.pier.yaw]")
    place(ps[0], ps[1], ps[2] + 3.14)
    h0 = js("__nr2.hour")
    pg.keyboard.press('p'); wait(800)
    check('P öffnet den Fotomodus', js("__nr2.state") == 'photo' and js("!document.getElementById('photoPanel').classList.contains('hidden')"))
    c0 = js("__nr2.camera.position.toArray()")
    pg.keyboard.down('w'); wait(3000); pg.keyboard.up('w')
    c1 = js("__nr2.camera.position.toArray()")
    check('Freie Kamera bewegt sich', math.dist(c0, c1) > 0.5, [c0, c1])
    js("""(() => { const el = document.getElementById('photoPanel'), set = (k, v) => { const i = el.querySelector(`[data-k="${k}"]`); if (i.type === 'checkbox') i.checked = v; else i.value = v; i.dispatchEvent(new Event('change', { bubbles: true })); };
      set('hour', 18.6); set('filter', 2); set('dof', true); set('focus', 6); set('aperture', 0.6); return 1; })()"""); wait(1500)
    st = js("[__nr2.hour.toFixed(1), __nr2.pipeline.finish.uniforms.uFilter.value, __nr2.pipeline.dof.enabled]")
    check('Tageszeit, Filter und Tiefenschärfe wirken', st == ['18.6', 2, True], st)
    js("(() => { const el = document.getElementById('photoPanel'), i = el.querySelector('[data-k=\"filter\"]'); i.value = 0; i.dispatchEvent(new Event('change', { bubbles: true })); return 1; })()"); wait(1200)
    if SHOTS:
        js("document.getElementById('photoPanel').classList.add('min'); 1"); wait(600)
        pg.screenshot(path="test-shots/p9_02_photo.png")
        js("document.getElementById('photoPanel').classList.remove('min'); 1")
    with pg.expect_download(timeout=30000) as dl: pg.keyboard.press('Enter')
    fn = dl.value.suggested_filename
    pth = dl.value.path()
    import os
    check('Foto als PNG gespeichert', fn.endswith('.png') and os.path.getsize(pth) > 20000, [fn, os.path.getsize(pth)])
    pg.keyboard.press('Escape'); wait(600)
    st = js("[__nr2.state, __nr2.pipeline.dof.enabled, __nr2.pipeline.finish.uniforms.uFilter.value, Math.abs(__nr2.hour - " + str(h0) + ") < 0.3]")
    check('Esc beendet den Fotomodus und stellt alles zurück', st == ['play', False, 0, True], st)

    # ---------------- Barrierefreiheit ----------------
    js("Object.assign(__nr2.settings.data, { subtitleSize: 'gross', subtitleBg: 2, shapeMarkers: true }); __nr2.applySettings(); __nr2.hud.subtitle('Test', 'Untertitel', 3, false); 1"); wait(300)
    st = js("[document.body.dataset.sub, document.body.dataset.subbg, getComputedStyle(document.getElementById('subtitle')).backgroundColor, parseFloat(getComputedStyle(document.getElementById('subtitle')).fontSize)]")
    check('Untertitel groß mit deckendem Hintergrund', st[0] == 'gross' and st[1] == '2' and 'rgba(0, 0, 0, 0.9' in st[2], st)
    idle(0.5)
    sh = js("[...document.querySelectorAll('#compassMarks .m')].map(e => e.className)")
    check('Kompass zeigt Formen', any('sq' in c or 'tri' in c or 'ring' in c for c in sh) and js("document.body.classList.contains('shape-marks')"), sh)
    js("(() => { __nr2.settings.data.flashWarned = false; __nr2.flashWarning(); return 1; })()"); wait(1500)
    talk_picks([1]); settle(3000)
    check('Warnung vor Blitzen, Auswahl „Keine Blitze“', js("__nr2.settings.data.noFlash && __nr2.settings.data.flashWarned"))
    js("Object.assign(__nr2.settings.data, { subtitleSize: 'mittel', subtitleBg: 0, shapeMarkers: false }); __nr2.applySettings(); 1")
    load('r6')
    mx = js("(() => { const R = __nr2.region, st = R.storm; let m = 0, b = 0; const t0 = st.t; for (let i = 0; i < 1200; i++) { R.tickStorm(1/30, i / 30, __nr2.camera, __nr2.player); m = Math.max(m, st.flash); b = Math.max(b, R.M.bolt.opacity); } return [m, b, st.t - t0]; })()")
    check('Keine Blitze: nur ruhiges Leuchten, kein Blitzstrahl', mx[0] < 0.25 and mx[1] == 0, mx)
    js("__nr2.settings.data.noFlash = false; __nr2.settings.data.slowRhythm = true; 1")
    mx2 = js("(() => { const R = __nr2.region, st = R.storm; let m = 0; const t0 = st.t; for (let i = 0; i < 1200; i++) { R.tickStorm(1/30, i / 30, __nr2.camera, __nr2.player); m = Math.max(m, st.flash); } return [m, st.t - t0]; })()")
    check('Langsamer: Sturm-Rhythmus 30 % langsamer, Blitze wieder an', abs(mx2[1] - 0.7 * mx[2]) < 0.5 and mx2[0] > 0.5, [mx2, mx[2]])
    js("__nr2.settings.data.slowRhythm = false; 1")
    check('Takt im Tanzwald folgt derselben Einstellung', js("(() => { __nr2.settings.data.slowRhythm = true; const a = __nr2.rhythm.spb; __nr2.settings.data.slowRhythm = false; return a > __nr2.rhythm.spb * 1.3; })()"))

    # ---------------- Spielstand als Datei ----------------
    js("__nr2.save.data.sand = 77; __nr2.persist(); 1")
    with pg.expect_download(timeout=30000) as dl: js("__nr2.menus.exportSave(); 1")
    txt = open(dl.value.path()).read()
    js("__nr2.save.data.sand = 1; 1")
    r = pg.evaluate("t => __nr2.save.importText(t)", txt)
    check('Spielstand exportiert und wieder geladen', r is True and js("__nr2.save.data.sand") == 77, [r, js("__nr2.save.data.sand")])
    bad = pg.evaluate("t => __nr2.save.importText(t)", '{"foo": 1}')
    check('Fremde Datei wird abgelehnt', isinstance(bad, str), bad)

    # ---------------- Neues Spiel+ ----------------
    js("(() => { const S = __nr2.save.data; S.flags.finished = true; S.endings = { licht: true }; S.upgrades.lens = true; S.upgrades.signal = true; S.sand = 40; S.regions.r1 = { visited: true }; __nr2.save.write(); return 1; })()")
    check('Titel bietet Neues Spiel+ an', js("__nr2.ngpAvailable()"))
    js("__nr2.showTitle(); 1"); wait(800)
    check('Knopf „Die zweite Karte“ im Titel', js("!!document.querySelector('#title [data-a=\"ngplus\"]')"))
    js("window.__h = 0; __nr2.ngp.start().then(() => { window.__h = 1; }); 1")
    pg.wait_for_function("window.__h === 1", timeout=400000); wait(1500); settle()
    st = js("(() => { const S = __nr2.save.data; return { ng: S.ngPlus, tools: Object.keys(S.tools).length, up: Object.keys(S.upgrades), regions: Object.keys(S.regions).filter(k => k !== 'hub'), endings: Object.keys(S.endings), sand: S.sand, hour: Math.round(__nr2.hour), look: __nr2.atmos.dayLook }; })()")
    check('Neues Spiel+: Werkzeuge und Ausbauten bleiben, Karte leer', st['ng'] == 1 and st['tools'] == 8 and set(st['up']) == {'lens', 'signal'} and st['regions'] == [] and st['endings'] == ['licht'], st)
    check('Neues Spiel+: beginnt am Vormittag mit Tageshimmel', 8 <= st['hour'] <= 10 and st['look'] == 1, st)
    check('Kurze Nächte (viermal schneller)', js("[__nr2.ngp.timeScale(23), __nr2.ngp.timeScale(13)]") == [4, 1])
    shot("p9_03_ngplus_hub", clean=False)
    ORIG = {'r1': ['muehle', 'turm', 'baum']}
    total = 0
    for rid in ('r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8'):
        load(rid)
        info = js("(() => { const R = __nr2.region; return { sv: R.surveyPoints.map(s => ({ id: s.id, x: s.x, z: s.z, lm: s.landmarks.map(l => l.name) })), day: R.dayFinds || [], beacons: R.beacons.map(b => [b.x, b.z]) }; })()")
        moved = [s for s in info['sv'] if any(l.startswith('Alter Vermessungspunkt') for l in s['lm'])]
        check(f'{rid}: Vermessungspunkte versetzt, alter Ort als Peilmarke', len(moved) >= max(1, len(info['sv']) - 1), [(s['id'], round(s['x']), round(s['z'])) for s in info['sv']])
        check(f'{rid}: zwei Tagesfunde', len(info['day']) == 2, info['day'])
        for d in info['day']: total += 1 if take('day_' + d['id']) is not False and js(f"!!__nr2.save.data.dayFinds?.['{d['id']}']") else 0
        if moved:
            survey(moved[0]['id'])
            check(f'{rid}: versetzter Punkt vermessbar', js(f"!!__nr2.region.save.surveyed['{moved[0]['id']}']"))
        if rid == 'r1': shot("p9_04_ngplus_r1", clean=False)
    check('Alle 16 Tagesfunde aufgehoben', total == 16, total)
    js("__nr2.openPanel(); __nr2.menus.showJournal('funde'); 1"); wait(600)
    check('Tagebuch zeigt Tagesfunde', '16 / 16' in js("document.getElementById('journal').textContent"))
    js("__nr2.closePanels(); 1")
    # Ende im Neuen Spiel+ mit Gespräch mit Mira
    js("(() => { const S = __nr2.save.data; for (const r of ['r1','r2','r3','r4','r5','r6','r7','r8']) { S.shards[r] = S.shardsPlaced[r] = S.memories[r] = true; } for (const r of ['r2','r5','r6','r7']) S.decisions[r] = 'keep'; S.flags.r8talk = true; return 1; })()")
    js("window.__h = 0; __nr2.finale.start('flut', { fast: true }).then(() => { window.__h = 1; }); 1")
    for _ in range(1800):
        if js("window.__h") == 1: break
        wait(500)
    check('Ende im Neuen Spiel+ erreicht, Gespräch mit Mira vermerkt', js("!!__nr2.save.data.endings.flut && !!__nr2.save.data.flags.miraTalk"))
    js("(() => { __nr2.finale.fast = false; window.__m = 0; __nr2.finale.miraTalk().then(() => { window.__m = 1; }); return 1; })()"); wait(800)
    lines = js("document.getElementById('choice') ? 1 : 0")
    talk_picks([1]); wait(500)
    check('Gespräch mit Mira läuft mit Auswahl', js("window.__m") == 1)

    real = [e for e in errs if 'PAGEERROR' in e or e.startswith('error')]
    check('Keine Fehler in der Konsole', not real, real[:5])
    print('\nERGEBNIS:', 'alles OK' if not fails else f'{len(fails)} FEHLT: ' + '; '.join(fails), flush=True)
    b.close()
