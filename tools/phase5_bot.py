"""Durchlauf-Bot Phase 5: spielt das Haus am Deich (Region 5) vom Steg bis zur Lichtscherbe.
Prüft die vier Jahreszeiten (Licht, Wetter, Eis, Ranken, Blütenbrücke, trockener Bach, Regentonne), das Kartensegel
(gesperrt ohne Segel, Herbstflug zur Apfelinsel, kein Flug dorthin im Frühling), die Verfolgung über die Dächer, Wendung 1,
die Entscheidung, die Kernerinnerung, Nebenaufgaben, Sammelsachen und die Segel-Ziele in den Regionen 1, 3 und 4.
Server auf Port 8000 muss laufen. Aufruf: python tools/phase5_bot.py [--noshots]"""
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
// Plattform-Folge: jede Plattform { x, z, r, upAt(pos) } ; Steuerung wartet, bis die nächste lange genug oben ist
window.__crossSeq = (plats, opts = {}) => {
  const g = __nr2, rh = g.rhythm, P = g.player.position, speed = 4.3;
  let i = 0, log = [];
  const res = __sim(opts.secs || 120, () => {
    if (i >= plats.length - 1) { const L = plats[plats.length - 1]; const d = Math.hypot(L.x - P.x, L.z - P.z); return d < 0.5 ? { done: true } : { wx: L.x - P.x, wz: L.z - P.z }; }
    const cur = plats[i], nx = plats[i + 1];
    const dn = Math.hypot(nx.x - P.x, nx.z - P.z);
    if (dn < (nx.reach ?? 0.7)) { i++; log.push(i); return { wx: 0, wz: 0 }; }
    if (cur.going) return { wx: nx.x - P.x, wz: nx.z - P.z };
    const travel = dn / speed / rh.spb + (opts.margin ?? 0.4);
    let ok = true;
    for (let s = 0; s <= 1; s += 0.1) if (!nx.upAt(rh.pos + travel * s)) { ok = false; break; }
    if (opts.go && !opts.go(i, nx)) ok = false;
    if (ok) { cur.going = true; return { wx: nx.x - P.x, wz: nx.z - P.z }; }
    // warten: auf der aktuellen Plattform zur Mitte (oder Richtung Kante zur nächsten)
    const wx = (cur.wait?.x ?? cur.x) - P.x, wz = (cur.wait?.z ?? cur.z) - P.z;
    return Math.hypot(wx, wz) > 0.25 ? { wx, wz } : { wx: 0, wz: 0 };
  });
  return { ...res, reached: i, of: plats.length - 1, log: log.slice(-3) };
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
    def door(season):
        d = js(f"""(() => {{ const R = __nr2.region, P = __nr2.player.position; const c = R.interactables.filter(i => i.id.startsWith('door_{season}')).sort((a, b) => a.pos.distanceTo(P) - b.pos.distanceTo(P))[0]; return c ? {{ x: c.pos.x, z: c.pos.z }} : null; }})()""")
        return d
    def kitchen_door(season):
        a = {'fruehling': 200, 'sommer': 220, 'herbst': 240, 'winter': 260}[season] * math.pi / 180
        x, z = math.cos(a) * 16, 28 + math.sin(a) * 16
        place(x - math.cos(a) * 1.6, z - math.sin(a) * 1.6, 0)
        r = use('door_' + season)
        js("__sim(2.6, () => ({ wx: 0, wz: 0 }))")
        return r
    def season(): return js("[__nr2.region.seasons.id, __nr2.region.seasons.blending]")
    def glide(tx, tz, secs=30):
        return js(f"""(() => {{ const g = __nr2, P = g.player.position; let glided = false, maxD = 0; const x0 = P.x, z0 = P.z, y0 = P.y; let jt = 0;
          const r = __sim({secs}, t => {{ if (g.player.mode === 'glide') glided = true; maxD = Math.max(maxD, Math.hypot(P.x - x0, P.z - z0));
            if (t > 0.6 && g.player.onGround && P.y < y0 - 1.0) return {{ done: true }};
            const jump = g.player.onGround && t - jt > 0.5; if (jump) jt = t;
            const near = Math.hypot({tx} - P.x, {tz} - P.z) < 3.5;   // über dem Ziel loslassen, wie man es mit der Hand tut
            return {{ wx: {tx} - P.x, wz: {tz} - P.z, jump, hold: !jump && !near }}; }});
          return {{ ...r, glided, dist: +maxD.toFixed(1), onGround: g.player.onGround }}; }})()""")
    def take(id):
        it = js(f"(() => {{ const i = __nr2.region.interactables.find(i => i.id === 'item_{id}'); return i ? {{ x: i.pos.x, y: i.pos.y, z: i.pos.z }} : null; }})()")
        if not it: return False
        place(it['x'] + 0.4, it['z'], 0, it['y'] - 0.3)
        use('item_' + id, True); settle(4000)
        return True

    pg.goto("http://localhost:8000/index.html?debug&test")
    pg.wait_for_function("window.__ready === true", timeout=300000)
    js("localStorage.clear(); __nr2.settings.data.autoQuality=false; __nr2.settings.data.preset='hoch'; __nr2.applySettings()")
    js("(() => { " + SIM + " return 1; })()")
    js("""(() => { const S = __nr2.save.data; S.horn = true; S.introDone = true; S.tools.scope = true; S.tools.boat = true; S.tools.fork = true; S.tools.stamp = true;
      for (const r of ['r1', 'r2', 'r3', 'r4']) { S.shards[r] = S.shardsPlaced[r] = S.memories[r] = S.memoriesPlaced[r] = true; S.known[r] = true; }
      S.quests.hub_main = { step: 4, done: true }; for (const r of ['r1', 'r2', 'r3', 'r4']) S.quests[r + '_main'] = { step: 8, done: true }; })()""")
    js("__nr2.save.write(); __nr2.startGame(false)")
    wait(3000); settle()
    check('Fährmann bietet das Haus am Deich an', js("(() => { const R = window.__regionsOpen; return !!__nr2.save.data.shardsPlaced.r4; })()"))
    js("__nr2.travel('r5')")
    for _ in range(200):
        if js("__nr2.region && __nr2.region.id") == 'r5' and js("__nr2.state") in ('cine', 'dialog', 'play'): break
        wait(500)
    wait(2500); shot("p5_01_arrival", clean=False)
    settle()
    check('Region 5 geladen', js("__nr2.region.id") == 'r5')
    check('Hauptaufgabe gestartet', q('r5_main') == 'arrive', q('r5_main'))
    check('Start im Herbst', season()[0] == 'herbst', season())
    print('Leistung Steg:', js("[__nr2.pipeline.stats.draws, Math.round(__nr2.pipeline.stats.tris/1000)+'k']"), flush=True)
    R = js("(() => { const R = __nr2.region; return { terrace: R.terraceY, kitchen: R.kitchenY, attic: R.atticY, ridge: R.ridgeY, block: R.blockTop, apple: R.appleTop, barrel: R.barrelY, shelf: R.shelfTop.y, chimney: R.chimneyY, table: R.table.top }; })()")
    print('Höhen:', R, flush=True)

    # ---------------- Ohne Kartensegel: Türen klemmen, kein Gleiten ----------------
    kitchen_door('sommer')
    check('Türen klemmen ohne Kartensegel', season()[0] == 'herbst', season())
    place(0, 88, 3.14, 11.0)
    r0 = glide(40, 88, 6)
    check('Ohne Kartensegel kein Gleiten', not r0['glided'], r0)

    # ---------------- Wetterhahn: Leiter, Kartensegel ----------------
    place(-21.0, 130, -1.57)
    use('ladder_up_'); climb_wait()
    p = pos()
    check('Leiter auf die Terrasse', abs(p[1] - R['terrace']) < 0.6, p)
    place(-28.5, 130, 3.14, R['terrace'])
    use('npc_wetterhahn', True); settle()
    check('Wetterhahn gibt das Kartensegel', js("!!__nr2.save.data.tools.sail"))
    check('Weiter zur Küche', q('r5_main') == 'kitchen', q('r5_main'))
    shot("p5_02_terrace")
    # Gleiten im Herbstwind: von der Terrasse nach Osten über den Deich
    place(-23.6, 129.5, 1.57, R['terrace'])
    r1 = glide(120, 118, 30)
    check('Kartensegel trägt im Herbstwind weit (über 60 m)', r1['glided'] and r1['dist'] > 60 and not r1['inked'], r1)

    # ---------------- Treppe zur Küche, Anke ----------------
    place(0, 125, 3.14)
    r2 = walk(0, 51, 40)
    p = pos()
    check('Backsteintreppe vom Deich zur Küche', abs(p[2] - 51) < 1.5 and abs(p[1] - R['kitchen']) < 0.6 and not r2['inked'], [r2, p])
    place(-1.5, 32.3, 3.14)
    use('npc_anke', True); settle()
    check('Anke wünscht sich eine Torte', q('r5_main') == 'ingredients', q('r5_main'))
    js("__nr2.menus.showMapTable('hinweise')"); wait(300)
    check('Hinweise am Kartentisch: vier Zutaten', js("['Kirschen', 'Schnee für den Zuckerguss', 'Äpfel', 'Blüten'].every(t => __nr2.menus.journal.innerHTML.includes(t))"))
    js("__nr2.closePanels()"); wait(200)
    print('Leistung Küche:', js("[__nr2.pipeline.stats.draws, Math.round(__nr2.pipeline.stats.tris/1000)+'k']"), flush=True)

    # ---------------- Sommer: Blütenbrücke, Kirschen, trockener Bach ----------------
    check('Blütenbrücke im Herbst nicht begehbar', js("__nr2.region.blossomBridge.cols.every(c => c.off)"))
    kitchen_door('sommer')
    s = season()
    prof = js("(() => { const c = __nr2.region.seasons.cur; return { hour: +c.hour.toFixed(2), cloud: c.cloud, snow: c.snow, sat: c.sat }; })()")
    check('Sommertür: Sommer', s[0] == 'sommer' and not s[1] and abs(prof['hour'] - 13.6) < 0.05, [s, prof])
    check('Sommer: Bach trocken', js("__nr2.region.waterAt(-109.5, 16) === null"))
    check('Sommer: Blütenbrücke begehbar', js("__nr2.region.blossomBridge.cols.every(c => !c.off)"))
    shot("p5_03_summer_kitchen")
    place(-19, 27.2, -1.57)
    r3 = walk(-89, 19, 40)
    p = pos()
    check('Westtreppe zum Wohnzimmergarten', abs(p[0] + 89) < 1.5 and not r3['inked'], [r3, p])
    place(-114.5, 34.5, -1.0)
    r4 = walk(-156, 74.5, 40)
    p = pos()
    check('Über die Blütenbrücke zur Kirschinsel', math.hypot(p[0] + 160, p[2] - 78) < 9 and p[1] > 3 and not r4['inked'], [r4, p])
    shot("p5_04_blossom")
    place(-158.5, 79.5, -1.57)
    use('ing_kirschen', True); settle(3000)
    check('Kirschen gepflückt', js("!!__nr2.region.save.ing.kirschen"))
    check('Gummistiefel im trockenen Bach sichtbar', js("(() => { const i = __nr2.region.interactables.find(i => i.id === 'item_r5f4'); return !!i && i.enabled(); })()"))
    take('r5f4'); take('r5f8')
    settle(3000); place(-163.0, 73.2, 0)
    use('door_back'); wait(3000); settle(3000)
    p = pos()
    check('Kleine Tür führt in die Küche', math.hypot(p[0] - 13.5, p[2] - 22.5) < 2, p)

    # ---------------- Winter: Eis, Schnee ----------------
    check('Kein Eis außerhalb des Winters', js("__nr2.collision.ground(-112, -45, 5).y < -1"))
    kitchen_door('winter')
    s = season()
    check('Wintertür: Winter', s[0] == 'winter' and not s[1], s)
    check('Winter: Tinte gefroren (begehbar)', js("Math.abs(__nr2.collision.ground(-112, -45, 5).y - 0.16) < 0.05"))
    check('Winter: Schnee auf dem Gelände', js("(() => { return __nr2.region.seasons.cur.snow > 0.99; })()"))
    shot("p5_05_winter_kitchen")
    place(-110, -2, 3.14)
    r5 = walk(-116, -88, 40)
    p = pos()
    check('Über das Eis zur Schornsteininsel', math.hypot(p[0] + 116, p[2] + 88) < 1.5 and p[1] > 2.5 and not r5['inked'], [r5, p])
    shot("p5_06_ice")
    place(-114.5, -87.6, 3.14)
    use('ing_schnee', True); settle(3000)
    check('Schnee eingesammelt', js("!!__nr2.region.save.ing.schnee"))
    take('r5f11')
    place(-121.5, -86.5, 3.14); use('door_back'); wait(1200)

    # ---------------- Frühling: Ranken, Blüten, Regentonne ----------------
    kitchen_door('fruehling')
    s = season()
    check('Frühlingstür: Frühling mit Regen', s[0] == 'fruehling' and js("__nr2.rain.enabled"), [s, js("__nr2.rain.enabled")])
    check('Frühling: Wasser steigt', js("__nr2.ocean.mesh.position.y > 0.4"))
    shot("p5_07_spring_kitchen")
    place(19, 27.2, 1.57)
    r6 = walk(89, 13, 40)
    p = pos()
    check('Osttreppe zum Kinderzimmer', abs(p[0] - 89) < 1.5 and not r6['inked'], [r6, p])
    place(104, 9.6, 3.14)
    use('vine_up', True); climb_wait()
    p = pos()
    check('An den Ranken auf den Bauklotzturm', abs(p[1] - R['block']) < 0.6, p)
    use('ing_blueten', True); settle(3000)
    check('Blüten gepflückt', js("!!__nr2.region.save.ing.blueten"))
    survey('turm')
    js("__sim(6, () => ({ wx: 0, wz: 0 }))")
    lid = js("__nr2.region.barrelCol.y1")
    check('Frühling: Regentonne voll, Deckel oben', abs(lid - R['barrel'] - 1.9) < 0.15, lid - R['barrel'])
    B = js("[__nr2.region.barrel.x, __nr2.region.barrel.z, __nr2.region.shelfTop.x]")
    place(B[0] + 0.6, B[1], -1.57, lid)
    r7 = js(f"""(() => {{ const P = __nr2.player.position; return __sim(4, t => __nr2.player.onGround && P.y > {R['shelf']} - 0.2 ? {{ done: true }} : {{ wx: {B[2]} - P.x, wz: {B[1]} - P.z, jump: t > 0.15 && t < 0.2 }}); }})()""")
    p = pos()
    check('Vom Tonnendeckel aufs Bücherregal', abs(p[1] - R['shelf']) < 0.3, [r7, p])
    take('r5f10')
    # Gegenprobe: im Frühling trägt das Segel nicht vom Dachfirst bis zur Apfelinsel
    place(9.2, -100, 1.57, R['ridge'])
    r8 = glide(128, -100, 25)
    p = pos()
    check('Frühling: Apfelinsel zu weit', not (p[1] > R['apple'] - 1 and math.hypot(p[0] - 128, p[2] + 100) < 15), [r8, p])

    # ---------------- Herbst: Dachboden, Flug zur Apfelinsel ----------------
    kitchen_door('herbst')
    check('Herbsttür: Herbst', season()[0] == 'herbst')
    shot("p5_08_autumn_kitchen")
    place(0, 10, 3.14)
    r9 = walk(0, -84, 40)
    p = pos()
    check('Dachtreppe zum Dachboden', abs(p[2] + 84) < 1.5 and abs(p[1] - R['attic']) < 0.6, [r9, p])
    r10 = js(f"""(() => {{ const P = __nr2.player.position; let i = 0; const W = [[0, -90.5], [4, -99], [9.2, -100]];
      return __sim(20, () => {{ const w = W[i]; if (Math.hypot(w[0] - P.x, w[1] - P.z) < 0.6) {{ i++; if (i >= W.length) return {{ done: true }}; }} const v = W[Math.min(i, W.length - 1)]; return {{ wx: v[0] - P.x, wz: v[1] - P.z }}; }}); }})()""")
    p = pos()
    check('Über das Dach auf den First', abs(p[1] - R['ridge']) < 0.6, [r10, p])
    shot("p5_09_ridge")
    place(9.2, -100, 1.57, R['ridge'])          # ruhig auf dem First stehen und warten, bis der Herbstwind gedreht hat, dann abspringen
    wait(6000); print('Wind vor dem Flug:', js("[+__nr2.windVec.x.toFixed(2), +__nr2.windVec.y.toFixed(2)]"), flush=True)
    r11 = glide(128, -100, 30)
    p = pos()
    check('Herbstflug zur Apfelinsel', p[1] > R['apple'] - 0.5 and math.hypot(p[0] - 128, p[2] + 100) < 15, [r11, p])
    use('ing_aepfel', True); settle(3000)
    check('Äpfel gepflückt', js("!!__nr2.region.save.ing.aepfel"))
    check('Alle Zutaten: zur Tafel', q('r5_main') == 'cake', q('r5_main'))
    take('r5f12')
    shot("p5_10_apple")
    place(125, -94.5, 3.14); use('door_back'); wait(1200)

    # ---------------- Torte, Radiererin, Verfolgung über die Dächer ----------------
    place(1.5, 31.5, 3.14)
    use('table_cake', True); settle(3000)
    check('Torte auf der Tafel', js("!!__nr2.region.save.cake"))
    js("__sim(3.2, () => ({ wx: 0, wz: 0 }))")
    check('Radiererin radiert die Küchenlampe aus', js("__nr2.region.save.lamp") == 'gone' and not js("__nr2.region.girl.hidden"), js("__nr2.region.save.lamp"))
    check('Verfolgung beginnt', q('r5_main') == 'chase', q('r5_main'))
    place(2, 21, 3.14)
    r12 = js("""(() => { const g = __nr2, R = g.region, P = g.player.position; const C = [[2, 14], [0, 8], [0, -37], [0, -82], [0, -90.5], [3, -98.6], [6, -99.8]]; let i = 0;
      return __sim(90, () => { if (g.quests.at('r5_main', 'decision') || g.state === 'cine') return { done: true };
        const w = C[Math.min(i, C.length - 1)]; if (Math.hypot(w[0] - P.x, w[1] - P.z) < 0.7 && i < C.length - 1) i++;
        return { wx: w[0] - P.x, wz: w[1] - P.z, run: true }; }); })()""")
    check('Radiererin auf dem First eingeholt', q('r5_main') == 'decision', [r12, q('r5_main'), js("[__nr2.region.chase.i, __nr2.region.girl.pos.x, __nr2.region.girl.pos.y, __nr2.region.girl.pos.z]")])
    wait(800); shot("p5_11_reveal", clean=False)
    settle()
    check('Wendung 1: Kapuze ab', js("!__nr2.region.girlModel.hood.visible"))
    check('Entscheidung getroffen (Behalten)', js("__nr2.save.data.decisions.r5") == 'keep', js("__nr2.save.data.decisions.r5"))
    check('Behalten: Segel-Ausbau Aufschwung', js("!!__nr2.save.data.upgrades.sailBoost"))
    check('Lampe zurück, Kerzen als Nächstes', q('r5_main') == 'candles' and js("__nr2.region.save.lamp") == 'back', [q('r5_main'), js("__nr2.region.save.lamp")])
    place(-5, -101.2, 0, R['attic'])
    use('trunk_letter', True); settle(4000)
    check('Brief in der Truhe (Behalten)', js("!!__nr2.save.data.letters.r5l2"))
    # Aufschwung: beim Öffnen des Segels einmal nach oben
    place(9.2, -100, 1.57, R['ridge'])
    r13 = js("""(() => { const g = __nr2, P = g.player.position; let up = false; return { ...__sim(3, t => { if (g.player.mode === 'glide' && g.player.vel.y > 2) up = true; return { wx: 1, wz: 0, jump: t < 0.05, hold: t > 0.05 }; }), up }; })()""")
    check('Aufschwung hebt beim Öffnen', r13['up'], r13)

    # ---------------- Sechs Kerzen ----------------
    place(1.5, 31.5, 3.14)
    use('table_candles', True); wait(1500); shot("p5_12_candles", clean=False); settle()
    check('Kernerinnerung „Sechs Kerzen“', js("!!__nr2.save.data.memories.r5"))
    check('Lichtscherbe', js("!!__nr2.save.data.shards.r5"))
    check('Zurück zum Steg', q('r5_main') == 'home', q('r5_main'))

    # ---------------- Nebenaufgaben ----------------
    place(-1.5, 32.3, 3.14)
    use('npc_anke', True); settle()
    check('Verstecken gestartet', q('r5_hide') == 'seek', q('r5_hide'))
    for k in range(5):
        a = js("[__nr2.region.anke.pos.x, __nr2.region.anke.pos.y, __nr2.region.anke.pos.z]")
        place(a[0] + 2.2, a[2], -1.57, a[1])
        js("__sim(1.0, () => ({ wx: 0, wz: 0 }))"); wait(200)
    check('Anke fünfmal gefunden', js("__nr2.quests.done('r5_hide')"), js("__nr2.region.save.hide"))
    # Pfützenhund: im Sommer trocknet er aus, im Herbst kommt er an
    place(-98, 6.5, 3.14)
    use('npc_hund', True); settle()
    check('Pfützenhund folgt', js("!!__nr2.region.dog.follow"))
    js("__nr2.region.setSeason('sommer')"); js("__sim(2.5, () => ({ wx: 0, wz: 0 }))"); settle(3000)
    check('Im Sommer trocknet der Hund aus', not js("__nr2.region.dog.follow") and not js("__nr2.quests.done('r5_dog')"))
    js("__nr2.region.setSeason('herbst')"); js("__sim(2.5, () => ({ wx: 0, wz: 0 }))"); settle(3000)
    place(-98, 6.5, 3.14); use('npc_hund', True); settle()
    place(-87, 19, 1.57); r14 = walk(-21, 27, 30); 
    place(0, 10, 3.14); walk(0, -82, 40); walk(2, -96, 10)
    js("__sim(4, () => ({ wx: 0, wz: 0 }))"); settle(3000)
    check('Pfützenhund im Regen auf dem Dachboden', js("__nr2.quests.done('r5_dog')"), js("[__nr2.region.dog.pos.x, __nr2.region.dog.pos.y, __nr2.region.dog.pos.z]"))
    # Gartenschlauch
    place(-138, 141, -1.57); use('npc_nachbar', True); settle()
    for k in range(3):
        kp = js(f"(() => {{ const i = __nr2.region.interactables.find(i => i.id === 'knot{k}'); return {{ x: i.pos.x, y: i.pos.y, z: i.pos.z }}; }})()")
        place(kp['x'] + 1, kp['z'], 0); use(f'knot{k}', True); wait(200)
    check('Drei Knicke raus', q('r5_hose') == 'back', q('r5_hose'))
    place(-138, 141, -1.57); use('npc_nachbar', True); settle()
    check('Wasser kommt in der Küche an', js("__nr2.quests.done('r5_hose') && __nr2.region.hoseOn"))
    # Alte Dame
    ld = js("[__nr2.region.lady.pos.x, __nr2.region.lady.pos.z]")
    place(ld[0] + 1.5, ld[1], -1.57); use('npc_dame', True); settle()
    ps = js("[__nr2.region.pier.start.x, __nr2.region.pier.start.z]")
    place(ps[0], ps[1] - 3, 0); js("__nr2.state = 'play'; __sim(8, () => __nr2.quests.done('r5_lady') ? { done: true } : { wx: 0, wz: 0 })"); wait(800); settle()
    check('Alte Dame am Steg', js("__nr2.quests.done('r5_lady')"))

    # ---------------- Sammelsachen, Briefe, Spur, Sand, Feuer, Vermessung, Sternbild ----------------
    js("__nr2.region.setSeason('sommer', true); __sim(2.5, () => ({ wx: 0, wz: 0 }))")
    for f in js("__nr2.region.finds.map(f => f.id)"):
        if not js(f"!!__nr2.region.save.finds['{f}']"): take(f)
    n = js("Object.keys(__nr2.region.save.finds).length")
    check('12 Fundstücke', n == 12, [f for f in js("__nr2.region.finds.map(f => f.id)") if not js(f"!!__nr2.region.save.finds['{f}']")])
    dr = js("(() => { const i = __nr2.region.interactables.find(i => i.id === 'drawer'); return { x: i.pos.x, z: i.pos.z, y: i.pos.y }; })()")
    place(dr['x'], dr['z'], 0); use('drawer', True); settle(4000)
    check('Brief aus der Küchenschublade', js("!!__nr2.save.data.letters.r5l1"))
    take('trace_r5')
    check('Nachtrand-Spur am Ende der endlosen Tafel', js("!!__nr2.save.data.traces.r5"))
    sand = js("__nr2.region.interactables.filter(i => i.id.startsWith('sand_')).map(i => [i.id, i.pos.x, i.pos.z, i.pos.y])")
    for sid, x, z, y in sand:
        place(x + 0.5, z, 0, y - 0.3); use(sid, True)
    check('Schlafsand eingesammelt', js("Object.keys(__nr2.region.save.sand).length") >= 14, js("Object.keys(__nr2.region.save.sand).length"))
    for bc in js("__nr2.region.beacons.map(b => [b.id, b.x, b.z])"):
        place(bc[1] + 2, bc[2] + 2, 0); use('beacon_' + bc[0], True); wait(200)
    check('Vier Leuchtfeuer', js("Object.keys(__nr2.region.save.beacons).length") == 4)
    survey('giebel'); survey('first')
    check('Drei Vermessungspunkte', js("Object.keys(__nr2.region.save.surveyed).length") >= 3, js("Object.keys(__nr2.region.save.surveyed)"))
    sl = js("(() => { const i = __nr2.region.interactables.find(i => i.id === 'starlamp'); return { x: i.pos.x, z: i.pos.z }; })()")
    place(sl['x'] + 1.5, sl['z'], -1.57); use('starlamp', True); wait(400)
    check('Sternenlampe zeigt Sterne auch am Tag', js("__nr2.state") == 'stars', js("__nr2.state"))
    js("__nr2.stars.close(true)"); wait(300); settle(3000)
    check('Sternbild „Die Kerze“', js("!!__nr2.save.data.constellations.r5"))
    check('Geheimnisse für spätere Werkzeuge', js("['lantern','thread','eraser'].every(t => __nr2.region.secrets.some(s => s.tool === t))"), js("__nr2.region.secrets.map(s => s.tool)"))

    # ---------------- Jahreszeiten: Profile unterscheiden sich, Spielstand behält die Jahreszeit ----------------
    vals = {}
    for sid in ['fruehling', 'sommer', 'herbst', 'winter']:
        js(f"__nr2.region.setSeason('{sid}', true); __sim(2.5, () => ({{ wx: 0, wz: 0 }})); __nr2.updateWorld(0.016)")
        vals[sid] = js("(() => { const g = __nr2, a = g.atmos; return { fog: '#' + a.fog.color.getHexString(), dens: +a.fog.density.toFixed(4), sun: +a.sun.intensity.toFixed(2), hemi: +a.hemi.intensity.toFixed(2), sat: g.pipeline.finish.uniforms.uSat.value, wind: +g.windStrength.toFixed(2), rain: g.rain.enabled, ice: !g.region.iceCol.off, hour: +g.hour.toFixed(2) }; })()")
    print('Profile:', vals, flush=True)
    check('Vier verschiedene Licht- und Wetterprofile', len({v['fog'] for v in vals.values()}) == 4 and len({v['hour'] for v in vals.values()}) == 4 and vals['winter']['ice'] and vals['fruehling']['rain'] and vals['herbst']['wind'] > vals['sommer']['wind'] * 2, vals)
    js("__nr2.region.setSeason('winter', true); __nr2.persist()")
    js("window.__lr = 0; __nr2.loadRegion('r5', { silent: true }).then(() => { window.__lr = 1; })")
    pg.wait_for_function("window.__lr === 1", timeout=300000)
    js("__nr2.state = 'play'"); wait(500)
    check('Jahreszeit bleibt nach dem Laden (Winter, Eis)', js("__nr2.region.seasons.id === 'winter' && !__nr2.region.iceCol.off"), js("__nr2.region.seasons.id"))
    print('Leistung Winter Küche:', (place(0, 34, 3.14), wait(1500), js("[__nr2.pipeline.stats.draws, Math.round(__nr2.pipeline.stats.tris/1000)+'k']"))[2], flush=True)

    # ---------------- Kartensegel-Ziele in früheren Regionen ----------------
    for rid, sid, tgt in [('r4', 'tafelberg', None), ('r3', 'wipfelflug', None), ('r1', 'kuhinsel', None)]:
        js(f"window.__lr = 0; __nr2.loadRegion('{rid}', {{ silent: true }}).then(() => {{ window.__lr = 1; }})")
        pg.wait_for_function("window.__lr === 1", timeout=300000)
        js("__nr2.state = 'play'"); wait(400)
        info = js(f"""(() => {{ const R = __nr2.region, s = R.secrets.find(s => s.id === '{sid}'); const t = R.colliders.filter(c => c.type === 'cyl' && c.top).sort((a, b) => 0)[0];
          return {{ x: s.x, z: s.z, y: s.y }}; }})()""")
        tg = js(f"""(() => {{ const R = __nr2.region; const s = R.secrets.find(s => s.id === '{sid}'); let best = null;
          for (const c of R.colliders) if (c.type === 'cyl' && c.top && c.y1 < s.y && c.y1 > s.y - 20 && Math.hypot(c.x - s.x, c.z - s.z) > 20 && Math.hypot(c.x - s.x, c.z - s.z) < 80) {{ if (!best || c.r > best.r) best = c; }}
          return best ? {{ x: best.x, z: best.z, y: best.y1, r: best.r, d: +Math.hypot(best.x - s.x, best.z - s.z).toFixed(1) }} : null; }})()""")
        place(info['x'], info['z'], 0, info['y'])
        rg = glide(tg['x'], tg['z'], 30) if tg else None
        js("__sim(0.5, () => ({ wx: 0, wz: 0 }))")
        check(f'Kartensegel-Ziel {rid}: {sid}', js(f"!!__nr2.region.save.secretsOpened?.['{sid}']"), [info, tg, rg, pos()])
        shot(f"p5_13_{rid}_glide")

    real = [e for e in errs if 'PAGEERROR' in e or 'error' in e.lower()]
    check('Keine Skriptfehler', not real, real[:5])
    print('\nERGEBNIS:', 'alles bestanden' if not fails else f'{len(fails)} offen: ' + ', '.join(fails), flush=True)
    b.close()
