"""Durchlauf-Bot Phase 6: spielt die Sturmnacht (Region 6) vom Steg bis zur Lichtscherbe.
Prüft den Blitz-Rhythmus (Wetterleuchten, feste Wellen, doppelter Blitz), Henriks Laterne (Tintenschrift, Wege aus Licht),
die Überquerung der Brandung, die fünf Wörter, Wendung 2 im Spiegel, beide Wege der Entscheidung, die Kernerinnerung,
das Morgengrauen danach, Nebenaufgaben, Sammelsachen und die Laternen-Geheimnisse in den Regionen 2 bis 5.
Server auf Port 8000 muss laufen. Aufruf: python tools/phase6_bot.py [--noshots]"""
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
  const old = g.inkFall; g.inkFall = () => { inked = true; };
  try {
    for (; t < secs; t += dt) {
      g.time += dt; g.rhythm.update(dt);
      const c = ctl(t); if (c.done) break;
      const l = Math.hypot(c.wx || 0, c.wz || 0) || 1, k = Math.min(1, Math.hypot(c.wx || 0, c.wz || 0));
      const inp = { move: { x: -(c.wx || 0) / l * k, y: (c.wz || 0) / l * k }, run: !!c.run, jump: !!c.jump, jumpHeld: !!c.hold, crouch: false, lookX: 0, lookY: 0 };
      g.player.update(dt, inp, 0); R.update(dt, g.time, g.camera, g.player);
      if (inked) break;
    }
  } finally { g.inkFall = old; }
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
        for _ in range(60):
            if not js("!!__nr2.climbTick"): break
            wait(300)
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


    def phase(): return js("(() => { const R = __nr2.region; return { ...R.stormPhase(R.storm.t), solidK: +R.storm.solidK.toFixed(2), off: R.glassCols[0].off }; })()")
    # Über die Brandung: auf jedem Felsen warten, bis es blitzt und die feste Zeit noch reicht
    def cross(points, run=True, margin=0.5, secs=200, patient=True):
        pts = ','.join(f'[{x},{z}]' for x, z in points)
        return js(f"""(() => {{ const g = __nr2, R = g.region, P = g.player.position, pts = [{pts}], sp = {7.2 if run else 4.1};
          let i = 0, going = false, log = [];
          const r = __sim({secs}, () => {{
            const nx = pts[i + 1]; if (!nx) return {{ done: true }};
            const dn = Math.hypot(nx[0] - P.x, nx[1] - P.z);
            if (dn < 1.2) {{ i++; going = false; log.push(i); return {{ wx: 0, wz: 0 }}; }}
            if (going) return {{ wx: nx[0] - P.x, wz: nx[1] - P.z, run: {str(run).lower()} }};
            const ph = R.stormPhase(R.storm.t), need = (dn - 3.5) / sp + {margin};
            if ({str(patient).lower()} && !(ph.phase === 'solid' && ph.dur - ph.u > need && ph.u > 0.15)) {{ const c = pts[i]; const wx = c[0] - P.x, wz = c[1] - P.z; return Math.hypot(wx, wz) > 0.4 ? {{ wx, wz }} : {{ wx: 0, wz: 0 }}; }}
            going = true; return {{ wx: nx[0] - P.x, wz: nx[1] - P.z, run: {str(run).lower()} }};
          }});
          return {{ ...r, reached: i, of: pts.length - 1 }}; }})()""")
    def frag(i):
        f = js(f"(() => {{ const s = __nr2.region.fragSpots[{i}]; return {{ x: s.x, z: s.z, y: s.y }}; }})()")
        best = js(f"""(() => {{ const R = __nr2.region, s = R.fragSpots[{i}]; let b = null;
          for (let a = 0; a < 6.28; a += 0.4) for (const d of [1.4, 2.0, 2.6]) {{ const x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d; const y = R.collision.ground(x, z, s.y + 0.5).y; if (y > 0.4 && R.hf.height(x, z) > 0.4 && R.waterAt(x, z) === null && Math.abs(s.y - 0.4 - (y + 1)) < 2 && (!b || Math.abs(y + 1.2 - s.y) < Math.abs(b.y + 1.2 - s.y))) b = {{ x, z, y }}; }}
          return b; }})()""")
        if not best: return 'kein Standort'
        place(best['x'], best['z'], 0, best['y'])
        return use('frag' + str(i), True)

    pg.goto("http://localhost:8000/index.html?debug&test")
    pg.wait_for_function("window.__ready === true", timeout=300000)
    js("localStorage.clear(); __nr2.settings.data.autoQuality=false; __nr2.settings.data.preset='hoch'; __nr2.applySettings()")
    js("(() => { " + SIM + " return 1; })()")
    js("""(() => { const S = __nr2.save.data; S.horn = true; S.introDone = true; S.tools.scope = true; S.tools.boat = true; S.tools.fork = true; S.tools.stamp = true; S.tools.sail = true;
      for (const r of ['r1', 'r2', 'r3', 'r4', 'r5']) { S.shards[r] = S.shardsPlaced[r] = S.memories[r] = S.memoriesPlaced[r] = true; S.known[r] = true; }
      S.quests.hub_main = { step: 4, done: true }; for (const r of ['r1', 'r2', 'r3', 'r4', 'r5']) S.quests[r + '_main'] = { step: 8, done: true }; })()""")
    js("__nr2.save.write(); __nr2.startGame(false)")
    wait(3000); settle()
    js("__nr2.travel('r6')")
    for _ in range(200):
        if js("__nr2.region && __nr2.region.id") == 'r6' and js("__nr2.state") in ('cine', 'dialog', 'play'): break
        wait(500)
    wait(2500); shot("p6_01_arrival", clean=False)
    settle()
    check('Region 6 geladen', js("__nr2.region.id") == 'r6')
    check('Hauptaufgabe gestartet', q('r6_main') == 'arrive', q('r6_main'))
    check('Sturm: Regen, Nacht, dunkle Region', js("__nr2.rain.enabled && __nr2.region.dark && __nr2.hour > 2 && __nr2.hour < 2.6"), js("[__nr2.rain.enabled, __nr2.hour]"))
    print('Leistung Steg:', js("[__nr2.pipeline.stats.draws, Math.round(__nr2.pipeline.stats.tris/1000)+'k']"), flush=True)
    H = js("(() => { const R = __nr2.region; return { deck: R.deckY, nest: R.nest.y, tower: R.towerY, gallery: R.galleryY, hut: R.hutY, breaker: R.breakerTop.y, wreck: R.wreckY }; })()")
    print('Höhen:', H, flush=True)

    # ---------------- Blitz-Rhythmus ----------------
    js("__nr2.region.storm.t = 0")
    log = js("""(() => { const R = __nr2.region, out = []; let last = null, solidT = 0, flashes = 0, prevF = 0, offWhenLiquid = true;
      __sim(56, t => { const ph = R.stormPhase(R.storm.t); if (ph.phase !== last) { out.push(ph.phase[0] + (ph.dbl ? 'D' : '')); last = ph.phase; }
        if (R.storm.flash > 0.6 && prevF <= 0.6) flashes++; prevF = R.storm.flash;
        if (ph.phase === 'solid') solidT += 1 / 30; else if (ph.phase === 'dark' && ph.u > 0.2 && !R.glassCols.every(c => c.off)) offWhenLiquid = false;
        return { wx: 0, wz: 0 }; });
      return { seq: out.join(' '), solidT: +solidT.toFixed(1), flashes, offWhenLiquid }; })()""")
    print('Rhythmus:', log, flush=True)
    check('Fester Rhythmus: Wetterleuchten, fest, dunkel; jeder dritte doppelt', 'w s d w s d wD sD dD' in log['seq'], log['seq'])
    check('Wellen im Dunkeln nicht begehbar', log['offWhenLiquid'])
    check('Blitze (auch Doppelblitz)', log['flashes'] >= 7, log)

    # ---------------- Ohne Laterne ----------------
    place(-6, 112, 0)
    check('Tintenschrift ohne Laterne unsichtbar', not js("__nr2.lanternLit()") and js("__nr2.region.interactables.find(i => i.id === 'frag0').enabled()") is False)

    # ---------------- Wrack: durch das Leck hinein, Laterne vom Haken ----------------
    br = js("(() => { const R = __nr2.region; const [x, z] = R.wreckToW(-1.1, 7); const [x2, z2] = R.wreckToW(-1.1, 1.5); return [x, z, x2, z2]; })()")
    place(br[0], br[1], 0)
    r = walk(br[2], br[3], 12)
    hk = js("[__nr2.region.lanternHook.x, __nr2.region.lanternHook.z]")
    r2 = walk(hk[0] + 0.6, hk[1] + 0.9, 15, reach=1.0)
    check('Durch das Leck ins Wrack', not r['inked'] and pos()[1] < H['wreck'] + 0.6, [r, r2, pos()])
    print('Laterne:', near_interact('lantern_hook'), flush=True)
    use('lantern_hook', True); settle()
    check('Henriks Laterne', js("!!__nr2.save.data.tools.lantern") and q('r6_main') == 'waves', q('r6_main'))
    check('Laterne brennt im Dunkeln', js("__nr2.lanternLit() && __nr2.player.model.lantern.visible"))
    shot("p6_02_wreck")
    r = frag(0)
    check('Wort 1 im Wrack („Mach“)', js("!!__nr2.region.save.frags[0]"), r)

    # ---------------- Planke aufs Deck, Wanten ins Krähennest ----------------
    pl = js("(() => { const R = __nr2.region; return [...R.wreckToW(-8, 14), ...R.wreckToW(-8, 1.5)]; })()")
    place(pl[0], pl[1], 0)
    r = walk(pl[2], pl[3], 20)
    check('Planke hinauf aufs Deck', abs(pos()[1] - H['deck']) < 0.5, [r, pos()])
    lad = js("(() => { const i = __nr2.region.interactables.filter(i => i.id.startsWith('ladder_up_')).sort((a, b) => a.pos.distanceTo(__nr2.player.position) - b.pos.distanceTo(__nr2.player.position))[0]; return [i.pos.x, i.pos.z]; })()")
    r = walk(lad[0], lad[1], 10, reach=0.5)
    use('ladder_up_'); climb_wait()
    check('Wanten hinauf ins Krähennest', abs(pos()[1] - H['nest']) < 0.6, pos())
    survey('mast')

    # ---------------- Über die erstarrte Brandung ----------------
    route = js("__nr2.region.layout.route")
    place(route[0][0], route[0][1] + 6, 3.14)
    # Ungeduldig: im Dunkeln losrennen fällt in die Tinte
    js("(() => { const R = __nr2.region; R.storm.t = 27.9 * 3 + 1.5 + 4.2 + 0.3; })()")
    r = cross([(route[0][0], route[0][1] + 6), route[1]], patient=False, secs=8)
    check('Im Dunkeln trägt die Brandung nicht', r['inked'], r)
    place(route[0][0], route[0][1] + 6, 3.14)
    r = cross([(route[0][0], route[0][1] + 6)] + [tuple(p) for p in route[1:]] + [(0, -2)])
    check('Mit dem Blitz über fünf Wellen zur Hallig', not r['inked'] and r['reached'] == r['of'], r)
    js("__sim(1, () => ({ wx: 0, wz: 0 }))")
    check('Auf der Hallig: Funknachricht gesucht', q('r6_main') == 'message', q('r6_main'))
    shot("p6_03_hallig")
    print('Leistung Hallig:', js("[__nr2.pipeline.stats.draws, Math.round(__nr2.pipeline.stats.tris/1000)+'k']"), flush=True)

    # ---------------- Die anderen Wörter ----------------
    for i in (1, 3, 4):
        r = frag(i)
        check(f'Wort {i + 1}: „{["Mach","das","Licht","an,","ich finde heim."][i]}“', js(f"!!__nr2.region.save.frags[{i}]"), r)

    # ---------------- Weg aus Licht zum Meeresgrund ----------------
    LB = js("__nr2.region.layout.lightBridge")
    js("__nr2.save.data.tools.lantern = false")
    place(LB['from'][0] + 1, LB['from'][1], -1.57)
    r = walk(LB['to'][0], LB['to'][1], 15)
    check('Ohne Laterne kein Weg aus Licht', r['inked'], r)
    js("__nr2.save.data.tools.lantern = true")
    place(LB['from'][0] + 1, LB['from'][1], -1.57)
    r = walk(LB['to'][0], LB['to'][1], 20)
    check('Mit Laterne über den Weg aus Licht', not r['inked'] and abs(pos()[0] - LB['to'][0]) < 1.5, [r, pos()])
    shot("p6_04_lightpath")
    for gp in js("__nr2.region.layout.grundPaths"):
        place(gp['from'][0], gp['from'][1], 0)
        r = walk(gp['to'][0], gp['to'][1], 12, reach=0.6)
        check('Lichtsteg über den Tintentümpel', not r['inked'], [r, pos()])
    r = frag(2)
    check('Wort 3 auf dem Ankerstein („Licht“)', js("!!__nr2.region.save.frags[2]"), r)
    check('Nachricht vollständig: zum Funkraum', q('r6_main') == 'radio', q('r6_main'))
    survey('brecher')

    # ---------------- Möwen, Seenotretter, Fernglas ----------------
    for i in range(4):
        gp = js(f"(() => {{ const n = __nr2.region.gulls[{i}]; return [n.pos.x, n.pos.z]; }})()")
        place(gp[0] + 1.6, gp[1], 0); r = use(f'npc_moewe{i}', True); settle()
    check('Vier Möwen gehört', js("Object.keys(__nr2.region.save.gulls).length") == 4 and q('r6_gulls') == 'clock', [js("__nr2.region.save.gulls"), q('r6_gulls')])
    cm = js("[__nr2.region.corkman.pos.x, __nr2.region.corkman.pos.z]")
    place(cm[0] + 1.4, cm[1], 0); use('npc_korkretter', True); settle()
    check('Seenotretter vermisst sein Fernglas', q('r6_cork') == 'fetch', q('r6_cork'))
    take('binos')
    check('Fernglas gefunden', js("!!__nr2.region.save.binos"))
    place(cm[0] + 1.4, cm[1], 0); use('npc_korkretter', True); settle()
    check('Nebenaufgabe Seenotretter erledigt', q('r6_cork') == 'done', q('r6_cork'))

    # ---------------- Funkraum: Uhr, Funkbuch, Spiegel, Wendung 2 ----------------
    hb = js("__nr2.region.hutBox")
    hz = (hb['z0'] + hb['z1']) / 2 + 0.2
    place(hb['x0'] - 4, hz, 1.57)
    js("(() => { const R = __nr2.region; R.henrik.hidden = false; })()")
    times = js("__nr2.region.layout.gullPosts.map(p => p[3])")
    heard = [t for t in times if js(f"!!__nr2.region.save.gulls['{t}']")]
    r = walk(hb['x0'] + 1.2, hz, 10, reach=0.4)
    check('Ankunft am Funkraum löst die Spiegelszene aus', q('r6_main') in ('radio', 'decision'), q('r6_main'))
    # Erst die Uhr (vor der Entscheidung, damit der Dialog nicht stört)
    js("window.__pick = 0")
    st = js("__nr2.state")
    if q('r6_main') == 'decision' or st != 'play':
        js("window.__pick = 0"); settle()
    check('Wendung 2: der Fährmann ist Henrik (Spiegel)', js("__nr2.region.revealed === true") and q('r6_main') in ('light', 'decision'), q('r6_main'))
    check('Entscheidung „Die Sturmnacht“: behalten', js("__nr2.save.data.decisions.r6") == 'keep' and js("!!__nr2.save.data.upgrades.lanternWide"), js("__nr2.save.data.decisions.r6"))
    check('Radiererin in der Tür', js("!__nr2.region.girl.hidden"))
    check('Weiter: Licht anmachen', q('r6_main') == 'light', q('r6_main'))
    shot("p6_05_mirror")
    place(hb['x1'] - 1.2, hb['z1'] - 1.4, 1.57, H['hut'])
    use('logbook', True); settle()
    check('Brief 1: Funkbuch', js("!!__nr2.save.data.letters.r6l1"))
    js(f"window.__pick = {heard.index('1:30') if '1:30' in heard else 0}")
    place((hb['x0'] + hb['x1']) / 2 - 1.0, hb['z0'] + 0.9, 3.14, H['hut'])
    use('clock', True); settle()
    check('Falsche Zeit hält die Uhr nicht an', q('r6_gulls') == 'clock', q('r6_gulls'))
    js(f"window.__pick = {heard.index('2:17')}")
    use('clock', True); settle()
    check('Uhr auf 2:17: Möwen-Aufgabe erledigt', q('r6_gulls') == 'done', q('r6_gulls'))
    js("window.__pick = 0")
    place((hb['x0'] + hb['x1']) / 2 - 0.8, hb['z1'] - 0.9, 0, H['hut'])
    use('starchart', True); wait(400)
    if js("__nr2.state") == 'stars': js("__nr2.stars.close(true)"); wait(300)
    settle(3000)
    check('Sternbild „Der Turm“', js("!!__nr2.save.data.constellations.r6"))

    # ---------------- Die alte Dame zum Turm ----------------
    ld = js("[__nr2.region.lady.pos.x, __nr2.region.lady.pos.z]")
    place(ld[0] + 1.2, ld[1] + 1.2, 0); use('npc_dame', True); settle()
    check('Alte Dame folgt', q('r6_lady') == 'walk' and js("!!__nr2.region.lady.follow"), q('r6_lady'))
    T = js("__nr2.region.layout.tower")
    r = js(f"""(() => {{ const P = __nr2.player.position, pts = [[4, -20], [6, -40], [{T['x']}, {T['z']} + 4.2]]; let i = 0;
      return __sim(120, () => {{ if (__nr2.quests.done('r6_lady')) return {{ done: true }}; const p = pts[Math.min(i, 2)]; if (Math.hypot(p[0] - P.x, p[1] - P.z) < 0.8) {{ i++; return {{ wx: 0, wz: 0 }}; }} return {{ wx: p[0] - P.x, wz: p[1] - P.z }}; }}); }})()""")
    settle()
    check('Alte Dame am Turm: erledigt', q('r6_lady') == 'done', [q('r6_lady'), r])

    # ---------------- Turm hinauf, Licht an ----------------
    place(T['x'], T['z'] + 4.2, 3.14)
    use('ladder_up_'); climb_wait()
    check('Turmleiter zur Galerie', abs(pos()[1] - H['gallery']) < 0.6, pos())
    take('r6l2_lamp')
    check('Brief 2 auf der Galerie (Behalten)', js("!!__nr2.save.data.letters.r6l2"))
    survey('turm')
    place(T['x'] - 2.4, T['z'] + 1.2, 0, H['gallery'])
    use('lamp', True); settle()
    js("__sim(12, () => ({ wx: 0, wz: 0 }))"); js("__nr2.updateWorld(0.016)")
    check('Kernerinnerung „Mach das Licht an“', js("!!__nr2.save.data.memories.r6"))
    check('Lichtscherbe', js("!!__nr2.save.data.shards.r6") and q('r6_main') == 'home', q('r6_main'))
    check('Danach Stille: kein Regen, Morgengrauen, Wellen bleiben fest', js("__nr2.region.save.calm && !__nr2.rain.enabled && __nr2.hour > 5.5 && __nr2.region.glassCols.every(c => !c.off)"), js("[__nr2.region.save.calm, __nr2.rain.enabled, __nr2.hour]"))
    shot("p6_06_dawn")

    # ---------------- Sammeln ----------------
    for f in js("__nr2.region.finds.map(f => f.id)"):
        if not js(f"!!__nr2.region.save.finds['{f}']"): take(f)
    check('Zwölf Fundstücke', js("Object.keys(__nr2.region.save.finds).length") == 12, js("Object.keys(__nr2.region.save.finds)"))
    take('trace_r6')
    check('Nachtrand-Spur', js("!!__nr2.save.data.traces.r6"))
    sand = js("__nr2.region.interactables.filter(i => i.id.startsWith('sand_')).map(i => [i.id, i.pos.x, i.pos.z, i.pos.y])")
    for sid, x, z, y in sand:
        place(x + 0.5, z, 0, y - 0.3); use(sid, True)
    check('Schlafsand: 14 Stellen', js("Object.keys(__nr2.region.save.sand).length") == 14, js("Object.keys(__nr2.region.save.sand).length"))
    for bc in js("__nr2.region.beacons.map(b => [b.id, b.x, b.z])"):
        place(bc[1] + 2, bc[2] + 2, 0); use('beacon_' + bc[0], True); wait(200)
    check('Vier Leuchtfeuer', js("Object.keys(__nr2.region.save.beacons).length") == 4)
    check('Drei Vermessungspunkte', js("Object.keys(__nr2.region.save.surveyed).length") >= 3, js("Object.keys(__nr2.region.save.surveyed)"))
    check('Geheimnisse für spätere Werkzeuge', js("__nr2.region.secrets.filter(s => s.tool === 'thread').length >= 2 && __nr2.region.secrets.some(s => s.tool === 'eraser')"), js("__nr2.region.secrets.map(s => s.tool)"))

    # ---------------- Loslassen (zweiter Weg) ----------------
    js("""(() => { const S = __nr2.save.data; delete S.decisions.r6; delete S.letters.r6l2; S.quests.r6_main.step = 4; })()""")
    js("window.__pick = 1")
    place(hb['x0'] + 1.0, hz, 1.57, H['hut'])
    use('npc_henrik', True); settle()
    check('Loslassen: Radiererin nimmt die Sturmnacht', js("__nr2.save.data.decisions.r6") == 'release')
    gd = js("[__nr2.region.greyDoor.x, __nr2.region.greyDoor.z]")
    js("__sim(0.3, () => ({ wx: 0, wz: 0 }))")
    take('r6l2_door')
    check('Graue Tür am Turmfuß offen, Brief dahinter', js("!!__nr2.save.data.letters.r6l2"))
    js("window.__pick = 0")

    # ---------------- Speichern auf einer Welle, Neu laden ----------------
    js("(() => { const R = __nr2.region; R.save.calm = false; })()")
    place(2.5, 91, 3.14)
    js("(() => { const g = __nr2; g.player.onGround = true; g.persist(); })()")
    js("window.__lr = 0; __nr2.loadRegion('r6', { silent: true }).then(() => { window.__lr = 1; })")
    pg.wait_for_function("window.__lr === 1", timeout=300000)
    js("__nr2.state = 'play'")
    r = js("__sim(30, () => ({ wx: 0, wz: 0 }))")
    check('Auf einer Welle gespeichert: nach dem Laden sicher auf dem Felsen', not r['inked'], [r, pos()])
    js("(() => { const R = __nr2.region; R.save.calm = true; })()")

    # ---------------- Laternen-Geheimnisse in früheren Regionen ----------------
    for rid in ['r2', 'r3', 'r4', 'r5']:
        js(f"window.__lr = 0; __nr2.loadRegion('{rid}', {{ silent: true }}).then(() => {{ window.__lr = 1; }})")
        pg.wait_for_function("window.__lr === 1", timeout=300000)
        js("__nr2.state = 'play'"); wait(300)
        res = js("""(() => { const g = __nr2, R = g.region, s = R.secrets.filter(s => s.tool === 'lantern'); const sand = g.save.data.sand; s.forEach(x => g.inspectSecret(R, x)); return { n: s.length, opened: s.filter(x => R.save.secretsOpened?.[x.id]).length, sand: g.save.data.sand - sand }; })()""")
        check(f'Laternen-Geheimnis in {rid} öffnet sich', res['n'] >= 1 and res['opened'] == res['n'] and res['sand'] >= 10, res)

    real = [e for e in errs if 'PAGEERROR' in e or 'error' in e.lower()]
    check('Keine Skriptfehler', not real, real[:5])
    print('\nERGEBNIS:', 'alles bestanden' if not fails else f'{len(fails)} offen: ' + ', '.join(fails), flush=True)
    b.close()
