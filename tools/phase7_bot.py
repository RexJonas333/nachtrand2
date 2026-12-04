"""Durchlauf-Bot Phase 7: spielt das Wartezimmer (Region 7) vom Steg bis zur Lichtscherbe.
Prüft Durchsichtigkeit (Nebel, Glaswände, nichts greifen, Namenskarten), den Ariadnefaden (Ankerpunkte, Flurlabyrinth,
Heimweg-Faden), die Buchstaben I L S E, die Anzeigetafel, Ankes Besuch, beide Entscheidungen, Nebenaufgaben, Sammeln
und die Faden-Geheimnisse in den Regionen 2 bis 6. Server auf Port 8000 muss laufen. Aufruf: python tools/phase7_bot.py [--noshots]"""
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

    pg.goto("http://localhost:8000/index.html?debug&test")
    pg.wait_for_function("window.__ready === true", timeout=300000)
    js("localStorage.clear(); __nr2.settings.data.autoQuality=false; __nr2.settings.data.preset='hoch'; __nr2.applySettings()")
    js("(() => { " + SIM + " return 1; })()")
    js("""(() => { const S = __nr2.save.data; S.horn = true; S.introDone = true; for (const t of ['scope', 'boat', 'fork', 'stamp', 'sail', 'lantern']) S.tools[t] = true;
      for (const r of ['r1', 'r2', 'r3', 'r4', 'r5', 'r6']) { S.shards[r] = S.shardsPlaced[r] = S.memories[r] = S.memoriesPlaced[r] = true; S.known[r] = true; }
      S.quests.hub_main = { step: 4, done: true }; for (const r of ['r1', 'r2', 'r3', 'r4', 'r5', 'r6']) S.quests[r + '_main'] = { step: 8, done: true }; })()""")
    js("__nr2.save.write(); __nr2.startGame(false)")
    wait(3000); settle()
    js("__nr2.travel('r7')")
    for _ in range(200):
        if js("__nr2.region && __nr2.region.id") == 'r7' and js("__nr2.state") in ('cine', 'dialog', 'play'): break
        wait(500)
    wait(2500); shot("p7_01_arrival", clean=False)
    settle()
    check('Region 7 geladen', js("__nr2.region.id") == 'r7')
    check('Hauptaufgabe gestartet', q('r7_main') == 'arrive', q('r7_main'))
    check('Licht: Nachmittag, hell, kein Regen', js("Math.abs(__nr2.hour - 15.4) < 0.1 && !__nr2.rain.enabled && __nr2.atmos.mod && __nr2.atmos.mod.exposure > 0.2"))
    print('Leistung Steg:', js("[__nr2.pipeline.stats.draws, Math.round(__nr2.pipeline.stats.tris/1000)+'k']"), flush=True)
    H = js("(() => { const R = __nr2.region; return { g: R.gy, gallery: R.galleryY, board: R.boardTop, ridge: R.ridgeY, roof: R.mazeRoof, tower: R.towerTop.y }; })()")
    print('Höhen:', H, flush=True)
    g0 = H['g']

    # ---------------- Strickerin, Gepäckaufbewahrung (Durchsichtigkeit lernen) ----------------
    kn = js("[__nr2.region.knitter.pos.x, __nr2.region.knitter.pos.z]")
    place(kn[0] + 1.2, kn[1] + 1.2, 0); use('npc_strickerin', True); settle()
    check('Strickerin vermisst ihr Knäuel', q('r7_main') == 'ball', q('r7_main'))
    place(24.3, 3.4, 1.57)
    r = walk(30, 3.4, 1.4)
    check('Glaswand hält Feste auf', pos()[0] < 26, [r, pos()])
    place(21.5, -1, 1.57)
    idle(2.6)
    check('Im Dampf der Lok durchsichtig', ghost(), js("__nr2.player.fade"))
    shot("p7_02_ghost")
    r = walk(31, -1, 8)
    check('Durchsichtig durch die Glaswand', pos()[0] > 28 and not r['inked'], [r, pos()])
    place(34.4 - 0.6, 0.6, 1.57, g0)
    f = focus()
    check('Durchsichtig kann man nichts greifen', f != 'item_wool', f)
    use('card_luggage', True); settle(2000)
    check('Namenskarte macht wieder fest', not ghost())
    take('wool')
    check('Wollknäuel genommen', js("__nr2.region.save.ball"))
    place(32.2, 2.8, 0, g0); use('lever_luggage', True)
    r = walk(31, 7, 6)
    check('Tür der Gepäckaufbewahrung geht von innen auf', pos()[2] > 5 and not r['inked'], [r, pos()])
    place(kn[0] + 1.2, kn[1] + 1.2, 0); use('npc_strickerin', True); settle()
    check('Ariadnefaden von der Strickerin', js("!!__nr2.save.data.tools.thread") and q('r7_main') == 'letters', q('r7_main'))
    dm = js("[__nr2.region.lady.pos.x, __nr2.region.lady.pos.z]")
    place(dm[0] + 0.5, dm[1] + 1.6, 3.14); use('npc_dame', True); settle()

    # ---------------- I: Galerie, Faden zur Anzeigetafel ----------------
    place(40.5, 8.5, -1.57)
    r = walk(23, 8.5, 10)
    check('Treppe zur Galerie', abs(pos()[1] - H['gallery']) < 0.5, [r, pos()])
    place(-30.5, 8.6, -1.57, H['gallery'])
    use('anchor_tafel_0', True); climb_wait(); idle(0.3)
    check('Am Faden auf die Anzeigetafel', abs(pos()[1] - H['board']) < 0.5, pos())
    shot("p7_03_board_top")
    take('glyph_I')
    check('Buchstabe I', js("!!__nr2.region.save.glyphs.I"))
    survey('tafel')
    place(-37.4, -2.2, 0, H['board']); use('anchor_tafel_1', True); climb_wait(); idle(0.3)
    check('Am Faden zurück zur Galerie', abs(pos()[1] - H['gallery']) < 0.5, pos())
    place(22.5, 7.8, 0, H['gallery']); use('anchor_dach_0', True); climb_wait(); idle(0.3)
    check('Am Faden aufs Hallendach', abs(pos()[1] - H['ridge']) < 0.5, pos())
    survey('dach')
    shot("p7_04_ridge")

    # ---------------- L: Flurlabyrinth ----------------
    Mz = js("__nr2.region.layout.maze")
    rooms, zc, hz, Z, sol = Mz['rooms'], Mz['z'], Mz['half'], Mz['doors'], Mz['sol']
    place(rooms[0], zc, -1.57, g0)
    wrongk = [k for k in range(3) if k != sol[0]][0]
    l0 = js("__nr2.region.loops || 0")
    r = js(f"""(() => {{ const R = __nr2.region, P = __nr2.player.position, W = [[{rooms[0] - 2}, {Z[wrongk]}], [{rooms[1] + hz - 0.6}, {Z[wrongk]}]]; let i = 0; const l0 = R.loops || 0;
      return __sim(12, () => {{ if ((R.loops || 0) > l0) return {{ done: true }}; const w = W[i]; if (Math.hypot(w[0] - P.x, w[1] - P.z) < 0.6) i = Math.min(i + 1, 1); return {{ wx: W[i][0] - P.x, wz: W[i][1] - P.z }}; }}); }})()""")
    check('Falscher Flur führt zurück zum Eingang', js("__nr2.region.loops || 0") > l0 and pos()[0] > rooms[0] + hz, [r, pos()])
    place(Mz['x0'] - 1.5, zc, -1.57, g0)
    pts = [(rooms[0], zc)]
    for i in range(len(rooms) - 1):
        zs = Z[sol[i]]
        pts += [(rooms[i] - 2.5, zs), (rooms[i] - hz - 1, zs), (rooms[i + 1] + hz + 1, zs), (rooms[i + 1] + 2.5, zs), (rooms[i + 1], zc)]
    r = path(pts, 80)
    check('Dem alten Faden nach durch die Flure', pos()[0] < rooms[-1] + 2 and abs(pos()[1] - g0) < 0.5, [r, pos()])
    shot("p7_05_maze")
    take('glyph_L')
    check('Buchstabe L', js("!!__nr2.region.save.glyphs.L"))
    n = js("__nr2.region.crumbs.length")
    place(rooms[-1] + 3, Mz['z'] - hz + 1.2, 3.14, g0)
    use('ladder_up_'); climb_wait()
    check('Leiter aufs Dach der Flure', abs(pos()[1] - H['roof']) < 0.5, pos())
    place(rooms[-1] + 2.4, zc + 0.8, -1.57, H['roof'])
    use('ladder_up_'); climb_wait()
    check('Leiter auf den Uhrturm', abs(pos()[1] - H['tower']) < 0.5, pos())
    survey('uhrturm')
    place(rooms[-1], zc, 1.57, g0)
    js("(() => { const g = __nr2; g.save.data.toolSel = 'thread'; })()")
    r = js("(() => { __nr2.useTool(); return !!__nr2.climbTick; })()")
    climb_wait(); idle(0.3)
    check('Heimweg-Faden zieht zum Eingang zurück', r and pos()[0] > Mz['x0'] and n > 10, [r, pos(), n])
    place(rooms[-1] + 1.8, zc + hz - 1.2, 0, g0); use('lever_maze', True)
    r = walk(rooms[-1], zc + hz + 2, 6)
    check('Hintertür der Flure geht von innen auf', pos()[2] > zc + hz and not r['inked'], [r, pos()])

    # ---------------- S: Speisesaal, an der Pflegerin vorbei ----------------
    Sa = js("__nr2.region.layout.saal")
    place(66.2, Sa['door'], 1.57, g0)
    r = walk(76, Sa['door'], 1.9)
    check('Pflegerin lässt Sichtbare nicht vorbei', pos()[0] < Sa['part'], [r, pos()])
    place(69.4, Sa['door'], 1.57, g0)
    idle(2.6)
    check('Im Küchendampf durchsichtig', ghost())
    r = walk(76, Sa['door'], 8)
    check('Durchsichtig an der Pflegerin vorbei', pos()[0] > Sa['part'] + 1, [r, pos()])
    use('card_staff', True); settle(2000)
    take('glyph_S')
    check('Buchstabe S', js("!!__nr2.region.save.glyphs.S"))
    place(Sa['x1'] - 0.8, Sa['door'] - 1.6, 1.57, g0); use('lever_staff', True)
    r = walk(Sa['x1'] + 3, Sa['door'], 6)
    check('Hintertür des Personalraums', pos()[0] > Sa['x1'] and not r['inked'], [r, pos()])
    shot("p7_06_saal", True)

    # ---------------- E: Garten, Glaszaun, Faden zur Insel ----------------
    Gd = js("__nr2.region.layout.garden")
    place(44.5, 60.6, 1.57)
    r = walk(53, 60.6, 1.5)
    check('Glaszaun hält Feste auf', pos()[0] < 49.2, [r, pos()])
    place(Gd['fog']['x'] - 0.8, Gd['fog']['z'] + 0.6, 1.57)
    idle(2.6)
    check('Im Sprühnebel durchsichtig', ghost())
    r = walk(53.4, 62.5, 6)
    check('Durchsichtig durch den Glaszaun', pos()[0] > 50 and not r['inked'], [r, pos()])
    r = walk(Gd['card']['x'] - 1.0, Gd['card']['z'], 4)
    use('card_garden', True); settle(2000)
    check('Namenskarte im Garten', not ghost())
    place(Gd['anchorA']['x'] - 1.0, Gd['anchorA']['z'], 1.57)
    use('anchor_teich_0', True); climb_wait(); idle(0.4)
    check('Am Faden auf die Teichinsel', math.hypot(pos()[0] - Gd['x'], pos()[2] - Gd['z']) < 2.8 and not js("__nr2.region.waterAt(__nr2.player.position.x, __nr2.player.position.z)"), pos())
    shot("p7_07_islet")
    take('glyph_E')
    check('Buchstabe E', js("!!__nr2.region.save.glyphs.E"))
    settle()
    check('Ilse ist wieder sichtbar: zur Anzeigetafel', q('r7_main') == 'board', q('r7_main'))
    take('r7f10')
    place(Gd['anchorB']['x'] + 0.9, Gd['anchorB']['z'], -1.57)
    use('anchor_teich_1', True); climb_wait(); idle(0.4)
    r = idle(0.5)
    check('Zurück vom Teich ans Ufer, nicht in die Tinte', not r['inked'] and math.hypot(pos()[0] - Gd['x'], pos()[2] - Gd['z']) > 10, [r, pos()])
    place(Gd['fog']['x'] + 2.0, Gd['fog']['z'], -1.57)
    idle(2.6)
    r = walk(44, 60.6, 6)
    check('Durchsichtig wieder hinaus', pos()[0] < 47 and not r['inked'], [r, pos()])

    # ---------------- Anzeigetafel ----------------
    P = js("__nr2.region.layout.panel")
    place(P['x'] + 1.2, P['z'], -1.57, g0)
    for i in range(4):
        for _ in range(8):
            if js(f"__nr2.region.save.board[{i}]") == i: break
            js(f"__nr2.region.interactables.find(x => x.id === 'board_{i}').action(__nr2)"); wait(100)
    settle()
    check('Anzeigetafel richtig: Besuch kommt', q('r7_main') == 'visit' and js("__nr2.region.save.board.every((v, k) => v === k)"), [q('r7_main'), js("__nr2.region.save.board")])
    wait(1500); shot("p7_08_board", True)
    js("(() => { const a = __nr2.region.anke; let n = 0; while (a.walkTo && n++ < 3000) a.updateWalk(1 / 30); })()")
    check('Anke kommt zur Bank', js("!__nr2.region.anke.walkTo && !__nr2.region.anke.hidden"), js("[__nr2.region.anke.pos.x, __nr2.region.anke.pos.z]"))
    js("window.__pick = 0")
    place(dm[0] + 1.6, dm[1] + 2.6, 3.14); use('npc_anke7', True); settle()
    check('Entscheidung „Der Tag, an dem Ilse Anke nicht erkannte“: behalten', js("__nr2.save.data.decisions.r7") == 'keep' and js("!!__nr2.save.data.upgrades.threadFast"), js("__nr2.save.data.decisions.r7"))
    check('Radiererin auf der Bank', js("!__nr2.region.girl.hidden"))
    check('Weiter: Kinderzeichnung', q('r7_main') == 'memory', q('r7_main'))
    shot("p7_09_visit")
    place(dm[0] - 1.2, dm[1] + 1.4, 3.14); use('drawing', True); settle()
    check('Kernerinnerung „Omas Karte“', js("!!__nr2.save.data.memories.r7"))
    check('Lichtscherbe', js("!!__nr2.save.data.shards.r7") and q('r7_main') == 'home', q('r7_main'))

    # ---------------- Nebenaufgaben ----------------
    br = js("[__nr2.region.brandt.pos.x, __nr2.region.brandt.pos.z]")
    place(br[0] + 1.2, br[1], 0); use('npc_brandt', True); settle()
    check('Herr Brandt sucht seine Fahrkarte', q('r7_ticket') == 'find', q('r7_ticket'))
    take('ticket')
    place(br[0] + 1.2, br[1], 0); use('npc_brandt', True); settle()
    check('Nebenaufgabe Herr Brandt', q('r7_ticket') == 'done', q('r7_ticket'))
    ck = js("[__nr2.region.clockNpc.pos.x, __nr2.region.clockNpc.pos.z]")
    js("window.__pick = 2"); place(ck[0], ck[1] + 1.6, 3.14); use('npc_uhr', True); settle(); js("window.__pick = 0")
    check('Uhr ohne Zeiger vermisst ihr Pendel', q('r7_pendel') == 'find', q('r7_pendel'))
    take('pendel')
    place(ck[0], ck[1] + 1.6, 3.14); use('npc_uhr', True); settle()
    check('Nebenaufgabe Pendel', q('r7_pendel') == 'done', q('r7_pendel'))
    wk = js("[__nr2.region.waiter.pos.x, __nr2.region.waiter.pos.z]")
    place(wk[0] + 1.2, wk[1], 0); use('npc_kellner', True); settle()
    check('Kellner folgt', q('r7_waiter') == 'lead' and js("!!__nr2.region.waiter.follow"), q('r7_waiter'))
    r = path([(44, 40), (46, 10), (46, -20), (Sa['x0'] - 2.5, Sa['door'])], 90)
    idle(3)
    check('Kellner zurück im Speisesaal', q('r7_waiter') == 'done', [q('r7_waiter'), r, js("[__nr2.region.waiter.pos.x, __nr2.region.waiter.pos.z]")])

    # ---------------- Sammeln ----------------
    place(61, -18, 0, g0); use('deckenbild', True); wait(400)
    if js("__nr2.state") == 'stars': js("__nr2.stars.close(true)"); wait(300)
    settle(3000)
    check('Sternbild „Die Stricknadeln“', js("!!__nr2.save.data.constellations.r7"))
    for f in js("__nr2.region.finds.map(f => f.id)"):
        if not js(f"!!__nr2.region.save.finds['{f}']"): take(f)
    check('Zwölf Fundstücke', js("Object.keys(__nr2.region.save.finds).length") == 12, js("Object.keys(__nr2.region.save.finds)"))
    take('r7l1'); take('r7l2_keep')
    check('Zwei Briefe (Galerie, unter der Tafel)', js("!!__nr2.save.data.letters.r7l1 && !!__nr2.save.data.letters.r7l2"))
    take('trace_r7')
    check('Nachtrand-Spur', js("!!__nr2.save.data.traces.r7"))
    sand = js("__nr2.region.interactables.filter(i => i.id.startsWith('sand_')).map(i => [i.id, i.pos.x, i.pos.z, i.pos.y])")
    for sid, x, z, y in sand:
        place(x + 0.5, z, 0, y - 0.3); use(sid, True)
    check('Schlafsand: 14 Stellen', js("Object.keys(__nr2.region.save.sand).length") == 14, js("Object.keys(__nr2.region.save.sand).length"))
    for bc in js("__nr2.region.beacons.map(b => [b.id, b.x, b.z])"):
        place(bc[1] + 2, bc[2] + 2, 0); use('beacon_' + bc[0], True); wait(200)
    check('Vier Leuchtfeuer', js("Object.keys(__nr2.region.save.beacons).length") == 4)
    check('Drei Vermessungspunkte', js("Object.keys(__nr2.region.save.surveyed).length") >= 3, js("Object.keys(__nr2.region.save.surveyed)"))
    check('Drei Geheimnisse für den Radiergummi', js("__nr2.region.secrets.filter(s => s.tool === 'eraser').length") >= 3)

    # ---------------- Loslassen (zweiter Weg) ----------------
    js("""(() => { const S = __nr2.save.data; delete S.decisions.r7; delete S.letters.r7l2; S.quests.r7_main.step = 4; S.quests.r7_main.done = false; })()""")
    js("window.__pick = 1")
    place(dm[0] + 1.6, dm[1] + 2.6, 3.14); use('npc_anke7', True); settle()
    check('Loslassen: Radiererin nimmt den Tag', js("__nr2.save.data.decisions.r7") == 'release')
    js("__sim(0.3, () => ({ wx: 0, wz: 0 }))")
    take('r7l2_booth')
    check('Graue Gepäckaufgabe offen, Brief darin', js("!!__nr2.save.data.letters.r7l2"))
    js("window.__pick = 0")

    # ---------------- Neu laden: Zustand bleibt ----------------
    js("__nr2.setGhost(true); __nr2.persist()")
    js("window.__lr = 0; __nr2.loadRegion('r7', { silent: true }).then(() => { window.__lr = 1; })")
    pg.wait_for_function("window.__lr === 1", timeout=300000)
    js("__nr2.state = 'play'"); wait(500)
    check('Nach dem Laden fest, Tafel und Tür bleiben', not ghost() and js("__nr2.region.save.board.every((v, k) => v === k) && __nr2.region.save.doors.luggage && !__nr2.region.anke.hidden"))

    # ---------------- Faden-Geheimnisse in früheren Regionen ----------------
    for rid in ['r2', 'r3', 'r4', 'r5', 'r6']:
        js(f"window.__lr = 0; __nr2.loadRegion('{rid}', {{ silent: true }}).then(() => {{ window.__lr = 1; }})")
        pg.wait_for_function("window.__lr === 1", timeout=300000)
        js("__nr2.state = 'play'"); wait(300)
        res = js("""(() => { const g = __nr2, R = g.region, s = R.secrets.filter(s => s.tool === 'thread'); const sand = g.save.data.sand; s.forEach(x => g.inspectSecret(R, x)); return { n: s.length, opened: s.filter(x => R.save.secretsOpened?.[x.id]).length, sand: g.save.data.sand - sand }; })()""")
        check(f'Faden-Geheimnisse in {rid} öffnen sich', res['n'] >= 1 and res['opened'] == res['n'] and res['sand'] >= 10 * res['n'], res)

    real = [e for e in errs if 'PAGEERROR' in e or 'error' in e.lower()]
    check('Keine Skriptfehler', not real, real[:5])
    print('\nERGEBNIS:', 'alles bestanden' if not fails else f'{len(fails)} offen: ' + ', '.join(fails), flush=True)
    b.close()
