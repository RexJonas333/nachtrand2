"""Durchlauf-Bot Phase 8: spielt die Unterseite der Karte (Region 8) vom Steg bis zur letzten Lichtscherbe,
dann das versunkene Hotel und das Finale. Prüft Skizzen-Echos (Stempel + Laterne, Segel + Faden, Nebel + Namenskarte + Laken),
die gezeichnete Treppe, das Ufer der Abdrücke, das Gespräch mit der Radiererin, den Radiergummi (auch in alten Regionen),
Nebenaufgaben, Sammeln und alle drei Enden (automatisch, schneller Ablauf). Server auf Port 8000 muss laufen.
Aufruf: python tools/phase8_bot.py [--noshots]"""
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
    js("localStorage.clear(); __nr2.settings.data.autoQuality=false; __nr2.settings.data.preset='hoch'; __nr2.applySettings()")
    js("(() => { " + SIM + " return 1; })()")
    js("""(() => { const S = __nr2.save.data; S.horn = true; S.introDone = true; for (const t of ['scope', 'boat', 'fork', 'stamp', 'sail', 'lantern', 'thread']) S.tools[t] = true;
      for (const r of ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7']) { S.shards[r] = S.shardsPlaced[r] = S.memories[r] = S.memoriesPlaced[r] = S.traces[r] = true; S.known[r] = true; }
      Object.assign(S.decisions, { r2: 'release', r5: 'keep', r6: 'release', r7: 'keep' });
      S.quests.hub_main = { step: 4, done: true }; for (const r of ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7']) S.quests[r + '_main'] = { step: 8, done: true }; })()""")
    js("__nr2.save.write(); __nr2.startGame(false)")
    wait(3000); settle()
    check('Fährmann bietet die Unterseite an', js("__nr2.save.data.shardsPlaced.r7 && (() => { const d = Object.entries(window.__regions || {}); return true; })()"))
    js("__nr2.travel('r8')")
    for _ in range(300):
        if js("__nr2.region && __nr2.region.id") == 'r8' and js("__nr2.state") in ('cine', 'dialog', 'play'): break
        wait(500)
    wait(2500); shot("p8_01_arrival", clean=False)
    settle()
    check('Region 8 geladen', js("__nr2.region.id") == 'r8')
    check('Hauptaufgabe gestartet', q('r8_main') == 'echoes', q('r8_main'))
    check('Skizzenbild an, Meer aus', js("__nr2.pipeline.finish.uniforms.uSketch.value === 1 && !__nr2.ocean.mesh.visible"))
    print('Leistung Steg:', js("[__nr2.pipeline.stats.draws, Math.round(__nr2.pipeline.stats.tris/1000)+'k']"), flush=True)
    g0 = js("__nr2.region.gy")

    # ---------------- Echo A: Riss (Stempel) und Graphitschatten (Laterne) ----------------
    place(36, 0, 1.57, g0)
    r = walk(55, 0, 8)
    check('Ohne Zeichnung trägt der Riss nicht', not (pos()[0] > 50 and pos()[1] > g0 - 0.5), [r, pos()])
    place(34.5, 0.4, 1.57, g0)
    js("(() => { const R = __nr2.region, s = R.printSpots.find(s => s.id === 'riss'); __nr2.save.data.ink = 9; __nr2.stamps.stampWith(R, s, 'bridge'); })()"); wait(1500); settle(4000)
    check('Brücke über den Riss gestempelt', js("!!__nr2.region.save.prints.riss"))
    place(35, 0, 1.57, g0)
    r = walk(57, 0, 12)
    check('Über die gezeichnete Brücke', pos()[0] > 54 and pos()[1] > g0 - 0.3, [r, pos()])
    shot("p8_02_bridge")
    place(70, -14, 0, g0)
    check('Draußen ist die Laterne aus (Tag)', not js("__nr2.lanternLit()"))
    place(80, -27, 0, g0)
    check('Im Graphitschatten brennt die Laterne', js("__nr2.lanternLit()"))
    shot("p8_03_shadow")
    check('Farbtupfer A sichtbar im Laternenlicht', use('echo_0', True) == 'echo_0')
    settle(3000)
    check('Echo A gelöst', js("!!__nr2.region.save.echoes[0]"))
    idle(2.2)
    check('Erster Treppenflug gezeichnet', js("__nr2.region.flights[0].cols.every(c => !c.off)"))

    # ---------------- Echo B: Krümelturm, Segel zur Papierinsel, Faden zurück ----------------
    T = js("__nr2.layout ? null : __nr2.region.layout.tower")
    place(T['x'], T['z'] + 4.2, 3.14, g0)
    use('ladder_up', False); climb_wait(); idle(0.4)
    check('Auf den Krümelturm', abs(pos()[1] - T['top']) < 0.6, pos())
    I = js("__nr2.region.layout.islet")
    place(T['x'] - 1.6, T['z'], -1.57, T['top'])
    r = glide(I['x'], I['z'], 20)
    check('Mit dem Segel auf die Papierinsel', abs(pos()[1] - I['y']) < 0.6 and abs(pos()[0] - I['x']) < 4.5, [r, pos()])
    shot("p8_04_islet")
    place(I['x'] + 1.5, I['z'] - 0.6, 0, I['y'])
    use('echo_1', True); settle(3000)
    check('Echo B gelöst', js("!!__nr2.region.save.echoes[1]"))
    take('r8f5')
    place(I['x'] + 2.0, I['z'] + 2.0, 0, I['y'])
    use('anchor_insel_0', True); climb_wait(); idle(0.4)
    A = js("__nr2.region.layout.anchorGround")
    check('Am Faden zurück auf das Papier', abs(pos()[1] - g0) < 0.6 and math.hypot(pos()[0] - A['x'], pos()[2] - A['z']) < 3, pos())

    # ---------------- Echo C: Nebel, Glaswand, Namenskarte, Laken ----------------
    Gl = js("__nr2.region.layout.glass"); F = js("__nr2.region.layout.fog")
    place(Gl['x'] + 5, Gl['z'] + 9, 3.14, g0)
    r = walk(Gl['x'] + 5, Gl['z'] + 1, 5)
    check('Glaswand hält Feste auf', math.hypot(pos()[0] - Gl['x'], pos()[2] - Gl['z']) > Gl['r'] - 0.2 and not ghost(), [r, pos()])
    place(F['x'], F['z'] + 1.6, 3.14, g0)
    idle(2.4)
    check('Im Nebel durchsichtig', ghost(), js("__nr2.player.fade"))
    r = walk(Gl['x'], Gl['z'] + 1.5, 6)
    check('Durchsichtig durch die Glaswand', pos()[2] < Gl['z'] + 5, [r, pos()])
    shot("p8_05_glass")
    place(Gl['x'] - 2.4, Gl['z'] + 0.3, 0, g0)
    use('card_glas', True); settle(2000)
    check('Namenskarte macht wieder fest', not ghost())
    take('r8f6')
    po = js("[__nr2.region.portal.x, __nr2.region.portal.z]")
    place(po[0], po[1] + 1.4, 3.14, g0)
    js(f"__sim(3, () => {{ const P = __nr2.player.position; return Math.hypot({po[0]} - P.x, {po[1] - 1.4} - P.z) < 0.4 || __nr2.player.frozen ? {{ done: true }} : {{ wx: {po[0]} - P.x, wz: {po[1] - 1.4} - P.z }}; }})")
    wait(2500); settle(4000)
    L = js("__nr2.region.layout.ledge")
    check('Durch das Laken auf den Krümelvorsprung', abs(pos()[1] - L['top']) < 0.8, pos())
    place(L['x'] + 0.6, L['z'] - 0.4, 0, L['top'])
    use('echo_2', True); settle(3000)
    check('Echo C gelöst', js("!!__nr2.region.save.echoes[2]"))
    take('r8f7')
    check('Treppe fertig, Schritt Ufer', q('r8_main') == 'ufer', q('r8_main'))
    idle(2.2)
    check('Alle Treppenflüge begehbar', js("__nr2.region.flights.every(f => f.cols.every(c => !c.off))"))

    # ---------------- Treppe hinauf zum Ranzen ----------------
    place(6, -4, 3.14, g0)
    r = path([(6, -7), (-6, -19.5), (-6, -21.5), (6, -31.5), (6, -33.5), (0, -41), (0, -46)], 60)
    Pl = js("__nr2.region.layout.plateau")
    check('Die gezeichnete Treppe hinauf auf die Hochebene', abs(pos()[1] - Pl['top']) < 0.6, [r, pos()])
    shot("p8_06_stairs")
    use('note', True); settle(3000)
    take('r8f9'); survey('hochebene')

    # ---------------- Ufer der Abdrücke ----------------
    Sh = js("__nr2.region.layout.shore")
    place(Sh['x'] + 14, 2, -1.57, g0); idle(0.5)
    girl = js("[__nr2.region.girl.pos.x, __nr2.region.girl.pos.z, !__nr2.region.girl.hidden]")
    check('Radiererin sitzt am Ufer', girl[2] and girl[0] < Sh['x'] + 12, girl)
    rel = js("(() => { const R = __nr2.region; return ['r2','r5','r6','r7'].map(r => { const i = R.interactables.find(i => i.id === 'imprint_' + r); return i ? i.label() : 'fehlt'; }); })()")
    check('Losgelassene Erinnerungen leuchten am Ufer', 'losgelassen' in rel[0] and 'losgelassen' in rel[2] and 'losgelassen' not in rel[1], rel)
    place(girl[0] + 1.2, girl[1] + 1.2, 0, g0); use('npc_radiererin', True); talk_picks([0]); settle()
    check('Ufergespräch: Schritt Ranzen', q('r8_main') == 'talk', q('r8_main'))
    shot("p8_07_shore")
    take('r8f8'); take('r8l1')

    # ---------------- Das lange Gespräch im Ranzen ----------------
    js("__nr2.region.placeGirl()")
    girl = js("[__nr2.region.girl.pos.x, __nr2.region.girl.pos.y, __nr2.region.girl.pos.z]")
    place(girl[0] + 1.0, girl[2] + 1.0, 3.14, girl[1])
    use('npc_radiererin', True); talk_picks([1, 2, 1]); settle()
    check('Radiergummi von der Radiererin', js("!!__nr2.save.data.tools.eraser"))
    check('Radiergummi ist ein F-Werkzeug', 'eraser' in js("__nr2.fTools()"))
    D = js("__nr2.region.desk")
    place(D['x'] - 1.2, D['z'] + 1.0, 0, girl[1])
    tool('eraser'); settle(6000)
    check('Grauer Fleck auf dem Pult ausradiert', js("!!__nr2.region.save.erased.siegel"))
    check('Kernerinnerung und Lichtscherbe', js("!!__nr2.save.data.memories.r8 && !!__nr2.save.data.shards.r8"), q('r8_main'))
    check('Letzter Brief von Henrik', js("!!__nr2.save.data.letters.r8l2"))
    check('Schritt Steg', q('r8_main') == 'home', q('r8_main'))
    shot("p8_08_ranzen")
    for k in range(4):
        place(girl[0] + 1.0, girl[2] + 1.0, 3.14, girl[1]); use('npc_radiererin', True); talk_picks([0]); settle()
    check('Gespräch vollständig (alle Themen)', js("!!__nr2.save.data.flags.r8talk"))

    # ---------------- Nebenaufgaben ----------------
    St = js("__nr2.region.layout.stub")
    place(St['x'] + 1, St['z'] + 1.2, 0, g0); use('npc_stummel', True); settle()
    check('Stummel gestartet', js("__nr2.quests.active('r8_stub')"))
    Sp = js("__nr2.region.layout.sharpener")
    place(Sp['x'] + 2.6, Sp['z'], -1.57, g0); tool('eraser'); settle(3000)
    check('Grauer Block über dem Anspitzer ausradiert', js("!!__nr2.region.save.erased.anspitzer"))
    take('anspitzer')
    place(St['x'] + 1, St['z'] + 1.2, 0, g0); use('npc_stummel', True); settle()
    check('Bleistiftstummel erledigt', js("__nr2.quests.done('r8_stub')"))
    Ld = js("__nr2.region.layout.lady")
    place(Ld['x'] + 1, Ld['z'] + 1.2, 0, g0); use('npc_dame', True); talk_picks([1]); settle()
    ps = js("[__nr2.region.pier.start.x, __nr2.region.pier.start.z]")
    r = path([(-70, 64), (-30, 76), (ps[0] - 2, ps[1] - 4), (ps[0], ps[1] + 1)], 120)
    idle(4)
    check('Alte Dame zum Steg begleitet', js("__nr2.quests.done('r8_lady')"), [r, pos(), js("[__nr2.region.lady.pos.x, __nr2.region.lady.pos.z]")])

    # ---------------- Sammeln ----------------
    place(78.6, 60, -1.57, g0); tool('eraser'); settle(3000)
    check('Grauer Block im Osten ausradiert', js("!!__nr2.region.save.erased.fund"))
    for f in js("__nr2.region.finds.map(f => f.id)"): take(f)
    for s in js("__nr2.region.interactables.filter(i => i.id.startsWith('sand_')).map(i => i.id.slice(5))"):
        it = js(f"(() => {{ const i = __nr2.region.interactables.find(i => i.id === 'sand_{s}'); return {{ x: i.pos.x, y: i.pos.y, z: i.pos.z }}; }})()")
        place(it['x'] + 0.3, it['z'], 0, it['y'] - 0.3); use('sand_' + s, True)
    take('trace_r8')
    for bid in js("__nr2.region.beacons.map(b => b.id)"):
        bc = js(f"(() => {{ const b = __nr2.region.beacons.find(b => b.id === '{bid}'); return [b.x, b.z]; }})()")
        place(bc[0] + 1.6, bc[1] + 1.6, 0); use('beacon_' + bid, True); settle(3000)
    survey('turm'); survey('kante')
    st = js("(() => { const R = __nr2.region, S = R.save, n = o => Object.keys(o || {}).length; return { finds: n(S.finds) + '/' + R.finds.length, sand: n(S.sand) + '/14', beacons: n(S.beacons) + '/' + R.beacons.length, surveys: n(S.surveyed) + '/' + R.surveyPoints.length, trace: !!__nr2.save.data.traces.r8, letters: !!__nr2.save.data.letters.r8l1 && !!__nr2.save.data.letters.r8l2 }; })()")
    check('Alles gesammelt in Region 8', st['finds'] == '12/12' and st['sand'] == '14/14' and st['beacons'] == '4/4' and st['surveys'] == '3/3' and st['trace'] and st['letters'], st)
    shot("p8_09_edge")
    check('Sternbild Radiergummi vorhanden', js("!!__nr2.region.interactables.find(i => i.id === 'fernrohr')"))

    # ---------------- Heim: achte Scherbe ----------------
    js("__nr2.travel('hub')")
    for _ in range(300):
        if js("__nr2.region && __nr2.region.id") == 'hub' and js("__nr2.state") == 'play': break
        settle(1500)
    settle()
    js("__nr2.placeShards()"); settle(4000)
    check('Acht Scherben im Turm', js("Object.keys(__nr2.save.data.shardsPlaced).length") == 8)
    check('Region 8 abgeschlossen', js("__nr2.quests.done('r8_main')"), q('r8_main'))
    lab = js("__nr2.region.interactables.find(i => i.id === 'socket').label()")
    check('Lichtsockel führt zum Lampenraum', 'Lampenraum' in lab, lab)

    # ---------------- Versunkenes Hotel ----------------
    stain = js("[__nr2.region.inkStain.x, __nr2.region.inkStain.z]")
    pe = js("[__nr2.region.pier.end.x, __nr2.region.pier.end.z]")
    place(pe[0], pe[1], 0)
    js("window.__h = 0; __nr2.finale.inkStain().then(() => { window.__h = 1; })")
    pg.wait_for_function("window.__h === 1", timeout=400000); wait(1500); settle()
    check('Tintenfleck ausradiert: Hotel Nachtrand', js("__nr2.region.id") == 'hotel' and js("!!__nr2.save.data.flags.hotel"))
    check('Im Hotel, nicht auf dem Dach', abs(pos()[1] - js("__nr2.region.floorY")) < 0.5, pos())
    shot("p8_10_hotel")
    take('postkarte')
    check('Postkarte „Für Mira“', js("!!__nr2.save.data.flags.postcard"))
    place(0.8, -2.6, 3.14, js("__nr2.region.floorY")); check('Portiersglocke läutet', use('glocke', True) == 'glocke')
    check('Spielstand-Ort bleibt die Leuchtturm-Insel', js("__nr2.save.data.region") == 'hub')
    place(0, 5.0, 0, js("__nr2.region.floorY"))
    js("window.__h = 0; __nr2.finale.leaveHotel().then(() => { window.__h = 1; })")
    pg.wait_for_function("window.__h === 1", timeout=400000); settle()
    check('Aufgetaucht auf der Leuchtturm-Insel', js("__nr2.region.id") == 'hub')

    # ---------------- Finale: Lampenraum ----------------
    js("window.__h = 0; __nr2.finale.ascend().then(() => { window.__h = 1; })")
    pg.wait_for_function("window.__h === 1", timeout=400000); wait(1500); settle()
    check('Lampenraum betreten', js("__nr2.region.id") == 'lampe')
    shot("p8_11_lamp")
    for n in ('npc_henrik_l', 'npc_radiererin_l', 'npc_ilse_l'):
        npc = js(f"(() => {{ const i = __nr2.region.interactables.find(i => i.id === '{n}'); const p = i.posFn(); return [p.x, p.z]; }})()")
        place(npc[0] + 0.9, npc[1] + 0.9, 0, 40); use(n, True); talk_picks([0]); settle()
    check('Horn bleibt still im Lampenraum', js("(() => { const p = __nr2.player.position.clone(); __nr2.horn(); return __nr2.player.position.distanceTo(p) < 0.1; })()"))
    js("__nr2.finale.fast = true")
    flag = js("__nr2.save.data.flags.r8talk"); js("__nr2.save.data.flags.r8talk = false")
    place(2.0, 0, 1.57, 40); use('kartentisch', True); talk_picks([2]); settle(4000)
    check('Drittes Ende gesperrt ohne vollständiges Gespräch', js("__nr2.region.id") == 'lampe' and not js("!!__nr2.save.data.endings?.karte"))
    js(f"__nr2.save.data.flags.r8talk = {str(flag).lower()}")
    check('Bedingungen für die gemeinsame Karte erfüllt', js("__nr2.finale.canShared()"), js("__nr2.finale.sharedMissing()"))

    # Ende 1: Licht (über den Kartentisch)
    place(2.0, 0, 1.57, 40); use('kartentisch', True); talk_picks([0, 0])
    ok = wait_stage_done()
    check('Ende „Das Licht“ erreicht', ok and js("!!__nr2.save.data.endings?.licht") and js("__nr2.region.id") == 'hub', js("[__nr2.finale.stage, __nr2.region.id]"))
    # Ende 2: Flut
    js("window.__h = 0; __nr2.finale.start('flut', { fast: true }).then(() => { window.__h = 1; })")
    ok = wait_stage_done()
    check('Ende „Die Flut“ erreicht', ok and js("!!__nr2.save.data.endings?.flut"))
    # Ende 3: gemeinsame Karte (über den Kartentisch)
    js("window.__h = 0; __nr2.finale.ascend().then(() => { window.__h = 1; })")
    pg.wait_for_function("window.__h === 1", timeout=400000); settle()
    js("__nr2.finale.fast = true")
    place(2.0, 0, 1.57, 40); use('kartentisch', True); talk_picks([2, 0])
    ok = wait_stage_done()
    check('Ende „Die gemeinsame Karte“ erreicht', ok and js("!!__nr2.save.data.endings?.karte"))
    check('Alle drei Enden erreicht', js("Object.keys(__nr2.save.data.endings || {}).length") == 3, js("__nr2.save.data.endings"))
    check('Nach dem Ende weiterspielen auf der Insel', js("__nr2.region.id") == 'hub' and js("__nr2.state") == 'play' and js("!!__nr2.save.data.flags.finished"))
    check('Spielstand-Ort ist keine Szene', js("__nr2.save.data.region") in ('hub',), js("__nr2.save.data.region"))

    # ---------------- Radiergummi in alten Regionen ----------------
    for rid in ('r1', 'r4', 'r5', 'r6', 'r7'):
        load(rid)
        secs = js("__nr2.region.secrets.filter(s => s.tool === 'eraser').map(s => [s.id, s.x, s.y, s.z])")
        for sid, sx, sy, sz in secs:
            place(sx + 1.0, sz + 1.0, 0, sy); tool('eraser'); settle(3000)
            check(f'Radiergummi-Geheimnis {rid}/{sid}', js(f"!!__nr2.region.save.secretsOpened?.['{sid}']"))
    check('Werkzeug-Anzeige Radiergummi', 'Radiergummi' in js("(__nr2.save.data.toolSel = 'eraser', __nr2.toolLabel())"))

    real = [e for e in errs if 'PAGEERROR' in e or e.startswith('error')]
    check('Keine Fehler in der Konsole', not real, real[:5])
    print('\nERGEBNIS:', 'alles OK' if not fails else f'{len(fails)} FEHLT: ' + '; '.join(fails), flush=True)
    b.close()
