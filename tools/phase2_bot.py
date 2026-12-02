"""Durchlauf-Bot Phase 2: spielt die Hafenstadt (Region 2) vom Steg bis zur Lichtscherbe und zurück ins Archiv.
Wege zu Fuß werden mit einer Begehbarkeits-Sonde geprüft (Bodenhöhe, Wände, Tinte), das Faltboot fährt echt
über die Bootssteuerung. Server auf Port 8000 muss laufen. Aufruf: python tools/phase2_bot.py [--noshots]"""
import sys
from playwright.sync_api import sync_playwright

SHOTS = '--noshots' not in sys.argv
IGN = ("GL Driver Message", "KHR_parallel")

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
            elif st[0] == 'cine': pg.keyboard.press('Escape'); quiet = 0
            elif st[0] == 'play': quiet += 1
            if quiet >= 5: return True
            wait(300)
        return False
    def P(c, r): return (-120 + 8 * c + 4, -120 + 8 * r + 4)
    def place(x, z, yaw=0, y=None):
        js(f"(() => {{ const g = __nr2; g.player.place({x},{z},{yaw}); g.player.position.y = {y if y is not None else f'g.region.ground({x},{z})'} + 0.05; g.player.vel.set(0,0,0); g.player.lastSafe.copy(g.player.position); g.cameraRig.yaw = {yaw}; }})()")
        wait(250)
    def use(prefix, exact=False):
        flt = f"i.id === '{prefix}'" if exact else f"i.id.startsWith('{prefix}')"
        r = js(f"""(() => {{ const P = __nr2.player.position; const ip = i => (i.posFn ? i.posFn() : i.pos);
          const c = __nr2.region.interactables.filter(i => {flt} && (!i.enabled || i.enabled())).sort((a, b) => ip(a).distanceTo(P) - ip(b).distanceTo(P));
          if (!c[0]) return 'nicht gefunden'; c[0].action(__nr2); return c[0].id; }})()""")
        wait(250)
        return r
    def q(id): return js(f"(() => {{ const s = __nr2.save.data.quests['{id}']; return s ? (s.done ? 'done' : __nr2.quests.def('{id}').steps[s.step].id) : null; }})()")
    # Begehbarkeits-Sonde: läuft eine Linie ab und meldet Wand, zu hohe Stufe oder Tinte
    js_probe = """window.__probe = (pts, y0) => {
      const g = __nr2, C = g.collision, R = g.region;
      let y = y0 !== undefined ? y0 : R.ground(pts[0][0], pts[0][1]);
      for (let k = 1; k < pts.length; k++) {
        const [ax, az] = pts[k - 1], [bx, bz] = pts[k], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 0.25));
        for (let i = 1; i <= n; i++) {
          const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
          const gy = C.ground(x, z, y + 0.55).y;
          if (gy < y - 0.01) y = gy; else if (gy > y + 0.56) return { ok: false, why: 'Stufe', x, z, y, gy };
          else y = gy;
          const pos = { x, y, z }, ox = x, oz = z;
          C.push(pos, 0.3, 1.6, 0.5);
          if (Math.hypot(pos.x - ox, pos.z - oz) > 0.08) return { ok: false, why: 'Wand', x, z, y };
          const w = R.waterAt(x, z);
          if (w !== null && y < w - 0.5) return { ok: false, why: 'Tinte', x, z, y, w };
        }
      }
      return { ok: true, y };
    };"""
    def probe(name, cells, offsets=None):
        pts = [list(P(c, r)) for c, r in cells]
        if offsets: pts = [[x + dx, z + dz] for (x, z), (dx, dz) in zip(pts, offsets)]
        res = js(f"window.__probe({pts})")
        check('Weg begehbar: ' + name, res['ok'], '' if res['ok'] else res)
        return res['ok']
    # Boot fahren: Wegpunkte (Weltkoordinaten), echte Bootssteuerung mit simulierter Eingabe
    def drive(name, cells):
        pts = [list(P(c, r)) for c, r in cells]
        res = js(f"""(() => {{ const g = __nr2, B = g.boat, pts = {pts}; let steps = 0;
          for (const [tx, tz] of pts) {{
            for (let k = 0; k < 900; k++) {{
              const dx = tx - B.pos.x, dz = tz - B.pos.z, d = Math.hypot(dx, dz);
              if (d < 2.5) break;
              B.update(0.05, {{ move: {{ x: -dx / d, y: dz / d }}, run: false }}, 0); steps++;
              if (B.state !== 'driving') return {{ ok: false, why: 'Boot verlassen', at: [B.pos.x, B.pos.z] }};
            }}
            if (Math.hypot(tx - B.pos.x, tz - B.pos.z) > 3) return {{ ok: false, why: 'steckt fest', at: [+B.pos.x.toFixed(1), +B.pos.z.toFixed(1)], ziel: [tx, tz] }};
          }}
          return {{ ok: true, steps }}; }})()""")
        check('Bootsfahrt: ' + name, res['ok'], res)
        return res['ok']
    def wait_until(expr, ms=8000):
        try: pg.wait_for_function(expr, timeout=ms); return True
        except Exception: return False
    def tide_settle():
        js("(() => { const C = __nr2.region.city; for (let i = 0; i < 200 && C.moving(); i++) C.update(0.1, 0); })()")
        wait(300)

    pg.goto("http://localhost:8000/index.html?debug&test")
    pg.wait_for_function("window.__ready === true", timeout=300000)
    js("localStorage.clear(); __nr2.settings.data.autoQuality=false; __nr2.settings.data.preset='hoch'; __nr2.applySettings()")
    js("(() => { " + js_probe + " return 1; })()")
    # Region 1 gilt als abgeschlossen
    js("""(() => { const S = __nr2.save.data; S.horn = true; S.introDone = true; S.tools.scope = true; S.shards.r1 = true; S.shardsPlaced.r1 = true; S.memories.r1 = true; S.memoriesPlaced.r1 = true;
      S.quests.hub_main = { step: 4, done: true }; S.quests.r1_main = { step: 8, done: true }; S.known.r1 = true; })()""")
    js("__nr2.save.write(); __nr2.startGame(false)")
    wait(3000); settle()
    js("__nr2.travel('r2')")
    for _ in range(120):
        if js("__nr2.region && __nr2.region.id") == 'r2' and js("__nr2.state") in ('cine', 'dialog', 'play'): break
        wait(500)
    wait(2500); shot("p2_01_arrival")
    settle()
    check('Region 2 geladen', js("__nr2.region.id") == 'r2')
    check('Hauptaufgabe gestartet', q('r2_main') == 'arrive', q('r2_main'))
    print('Leistung Steg:', js("[__nr2.pipeline.stats.draws, Math.round(__nr2.pipeline.stats.tris/1000)+'k']"))
    nan = js("(() => { let bad = 0; __nr2.region.group.traverse(o => { const a = o.geometry && o.geometry.attributes.position; if (a && Array.prototype.some.call(a.array, v => !isFinite(v))) bad++; }); return bad; })()")
    check('Keine ungültige Geometrie', nan == 0, nan)
    # Vom Steg zum Tor
    ps = js("({x: __nr2.region.pier.start.x, z: __nr2.region.pier.start.z})")
    res = js(f"window.__probe([[{ps['x']}, {ps['z']}], [-88, 112], [-88, 93], [-88, 82], [-86, 74]])")
    check('Weg begehbar: Steg bis Stadttor', res['ok'], res)
    # Hafenmeister, Bootsbauer
    hx, hz = P(5, 23); place(hx, hz - 3.5, 0); use('npc_hafenmeister'); talk_through()
    check('Schritt Boot', q('r2_main') == 'boat', q('r2_main'))
    shot("p2_02_hafenmeister")
    probe('Tor bis Bootsbauer', [(4, 23), (4, 24), (8, 24), (8, 22), (9, 21)], [(0, 0), (0, 0), (0, 0), (0, 0), (-1, 0)])
    bx, bz = P(9, 20); place(bx - 1.5, bz + 3, 3.14); use('npc_bootsbauer'); talk_through()
    check('Faltboot erhalten', js("!!__nr2.save.data.tools.boat"))
    check('Schritt Glocken', q('r2_main') == 'bells', q('r2_main'))
    # Bootstest im Zollkanal (Speicherviertel steht bei Ankunft auf Flut)
    sx, sz = P(10, 21); place(sx - 3, sz, 1.57); r = use('slip_A')
    check('Boot an Slipanlage A zu Wasser', js("__nr2.boat.state") == 'driving', r)
    wait(1500); shot("p2_03_boat_zollkanal")
    drive('Zollkanal nach Norden', [(11, 18), (11, 12), (11, 5)])
    drive('Zollkanal zurück', [(11, 12), (11, 21)])
    js("__nr2.boat.leave()"); wait(300)
    check('Anlegen am Zollkanal', js("__nr2.boat.state") == 'moored' and not js("!!__nr2.vehicle"))
    js("__nr2.boat.fold()")
    check('Boot gefaltet', js("__nr2.boat.state") == 'pocket')
    # Glocke A auf Ebbe
    ax, az = P(8, 21); place(ax + 2.1, az + 1.2, 3.14); r = use('bell_A'); tide_settle()
    check('Speicherviertel bei Ebbe', js("__nr2.region.city.tide.A") == 'ebb', r)
    # Vermessungspunkt auf dem Glockenturm A
    gl = js("(() => { const i = __nr2.region.interactables.find(i => i.id === 'survey_glocke'); return i ? {x: i.pos.x, y: i.pos.y, z: i.pos.z} : null; })()")
    if gl:
        js(f"(() => {{ const g = __nr2; g.player.place({gl['x']} + 0.6, {gl['z']} + 0.6, 0); g.player.position.y = {gl['y']} - 0.9; g.player.vel.set(0,0,0); }})()"); wait(300)
        use('survey_glocke'); wait(800); js("__nr2.carto.debugComplete()"); wait(2000); js("__nr2.closePanels()")
    check('Glockenturm vermessen', js("!!__nr2.region.save.surveyed.glocke"), gl)
    shot("p2_04_bell_ebb")
    # Zu Fuß durch den Tunnel in den Kranhafen
    probe('Glocke A bis Zollkanal-Treppe', [(9, 22), (9, 19), (9, 17)], [(2.5, 0), (2.5, 0), (0, 0)])
    probe('Treppe, Kanalbett, Tunnel, Kranhafen', [(9, 17), (10, 17), (11, 17), (11, 18), (12, 18), (13, 18), (14, 18), (15, 18)])
    tx, tz = P(12, 18); place(tx, tz, -1.57); wait(1200); shot("p2_05_tunnel")
    # Glocke B auf Flut, Glocke C auf Flut
    probe('Kranhafen bis Glocke B', [(15, 18), (15, 22), (14, 23)], [(0, 0), (0, 0), (3, 0)])
    gx, gz = P(14, 22); place(gx + 2.1, gz + 1.2, 3.14); use('bell_B'); tide_settle()
    check('Kranhafen bei Flut', js("__nr2.region.city.tide.B") == 'flood')
    probe('Kranhafen bis Glocke C', [(15, 18), (15, 13), (15, 12), (16, 11)], [(0, 0), (0, 0), (0, 0), (4, 2)])
    cx, cz = P(17, 11); place(cx + 2.1, cz + 1.2, 3.14); use('bell_C'); tide_settle()
    check('Fischmarkt bei Flut', js("__nr2.region.city.tide.C") == 'flood')
    js("__nr2.hour = 19.4; __nr2.atmos.envHour = -99"); place(P(16, 12)[0], P(16, 12)[1], 3.14); wait(2500); shot("p2_06_market_flood")
    # Das Amt ist zu Fuß nicht erreichbar
    res = js(f"window.__probe([[{P(23, 8)[0]}, {P(23, 8)[1]}], [{P(23, 6)[0]}, {P(23, 6)[1]}]])")
    check('Amt zu Fuß gesperrt', not res['ok'], res.get('why'))
    # Boot an Slipanlage B, durch die Schleuse in den Fleet
    sbx, sbz = P(18, 22); place(sbx, sbz + 3.5, 0); r = use('slip_B')
    check('Boot an Slipanlage B zu Wasser', js("__nr2.boat.state") == 'driving', r)
    drive('Becken bis Schleuse', [(19, 19), (20, 16), (20, 14)])
    wait(800); shot("p2_07_lock")
    drive('Schleuse, Kanal, Fleet, Anleger', [(20, 12), (20, 9), (20, 7), (22, 7), (23, 7)])
    js("(() => { const B = __nr2.boat; for (let i = 0; i < 60; i++) B.update(0.05, { move: { x: 0, y: -1 }, run: false }, 0); })()")
    wait(1000); shot("p2_08_fleet_boat")
    js("__nr2.boat.leave()"); wait(400)
    check('An der Amtsinsel angelegt', not js("!!__nr2.vehicle") and js("__nr2.player.position.y") > 4.3, js("__nr2.player.position.toArray().map(v=>+v.toFixed(1))"))
    # Ins Amt
    amt = js("({x: __nr2.region.amt.door.x, z: __nr2.region.amt.door.z})"); place(amt['x'], amt['z'] + 0.5, 3.14)
    use('amt_door'); wait_until("__nr2.player.position.y > 55 && !__nr2.player.frozen"); wait(500)
    check('Im Seekartenamt', js("__nr2.player.position.y") > 55, js("__nr2.player.position.toArray().map(v=>+v.toFixed(1))"))
    check('Schritt Arbeitsplatz', q('r2_main') == 'desk', q('r2_main'))
    wait(1500); shot("p2_09_amt_inside")
    kp = js("__nr2.region.kolleginPos"); place(kp['x'], kp['z'] + 2.5, 3.14, kp['y']); use('npc_kollegin'); talk_through()
    check('Bleistift-Aufgabe gestartet', q('r2_pencils') == 'find')
    # Schubladen: Folge, Kopplung, Schloss
    js("['d1','d2','d3','d4'].forEach(id => __nr2.region.toggleDrawer(id))"); wait(200)
    check('Schubladen Westwand draußen', js("['d1','d2','d3','d4'].every(id => __nr2.region.save.drawers[id])"))
    js("__nr2.region.toggleDrawer('d5')")
    check('Kopplung: d5 zieht d4 hinein', js("__nr2.region.save.drawers.d5 && !__nr2.region.save.drawers.d4"))
    js("__nr2.region.toggleDrawer('d10')")
    check('d10 klemmt ohne Schlüssel', not js("!!__nr2.region.save.drawers.d10"))
    # Sprungbarkeit der Schubladen-Treppe: Höhe ≤ 1,15 m, Kantenabstand ≤ 2,0 m (Sprung: Scheitel 1,5 m, 2,4 m weit im Gehen)
    chain = js("""(() => { const R = __nr2.region, D = R.drawers, A = %s;
      const rect = id => { if (id === 'G1') return [A.x - 20, A.z - 14, A.x - 16, A.z + 14, A.y + 5]; if (id === 'G2') return [A.x - 14, A.z - 20, A.x + 14, A.z - 16, A.y + 10];
        if (id === 'T') return [A.x + 15, A.z - 20, A.x + 20, A.z - 14, A.y + 15]; if (id === 'F') return [A.x - 16, A.z - 14, A.x + 15, A.z + 20, A.y];
        const d = D[id], w = d.inPos.x !== d.outPos.x, hx = w ? 0.8 : 0.6, hz = w ? 0.6 : 0.8; return [d.outPos.x - hx, d.outPos.z - hz, d.outPos.x + hx, d.outPos.z + hz, d.top]; };
      const gap = (a, b) => Math.hypot(Math.max(0, a[0] - b[2], b[0] - a[2]), Math.max(0, a[1] - b[3], b[1] - a[3]));
      const ids = ['F', 'd1','d2','d3','d4','G1','d5','d6','d7','d8','G2','d9','d10','d11','d12','T'], bad = [];
      for (let k = 1; k < ids.length; k++) { const a = rect(ids[k - 1]), b = rect(ids[k]); const dy = b[4] - a[4], gh = gap(a, b); if (dy > 1.15 || gh > 2.0) bad.push(ids[k] + ':' + dy.toFixed(2) + '/' + gh.toFixed(2)); }
      return bad.join(' '); })()""" % "{x: 200, z: -200, y: 60}")
    check('Schubladen-Treppe springbar', chain == '', chain)
    use('ilse_desk'); wait(300); js("__nr2.closePanels()")
    check('Schlüssel gefunden', js("!!__nr2.save.data.flags.r2Key"))
    check('Schritt Dach', q('r2_main') == 'roof', q('r2_main'))
    js("['d10'].forEach(id => __nr2.region.toggleDrawer(id))")
    check('d10 nach Schlüssel offen', js("!!__nr2.region.save.drawers.d10"))
    js("__nr2.region.teleport(__nr2.region.amt.cx + 6.5, __nr2.region.amt.cz - 4, __nr2.region.amt.roofY, 0)"); wait_until("__nr2.player.position.y < 40 && !__nr2.player.frozen"); wait(500)
    check('Auf dem Dach des Amtes', js("__nr2.player.position.y") > 22, js("__nr2.player.position.y"))
    use('survey_amt'); wait(800); js("__nr2.carto.debugComplete()"); wait(2000); js("__nr2.closePanels()")
    check('Amt vermessen', js("!!__nr2.region.save.surveyed.amt"))
    check('Schritt Kran', q('r2_main') == 'crane', q('r2_main'))
    shot("p2_10_amt_roof")
    # Kran: Glocke, Arm nach Norden, Dach, Arm hinauf
    kx, kz = P(27, 21); place(kx, kz + 1.6, 3.14); use('bell_K'); js("__nr2.region.updateCrane(7)"); wait(300)
    check('Kranarm zeigt nach Norden', js("__nr2.region.crane.dir") == 1)
    wh = js("({z1: __nr2.region.craneRoof.z1, roof: __nr2.region.craneRoof.roof})")
    place(96, wh['z1'] + 1.0, 3.14); r = use('ladder_up'); wait(500)
    for _ in range(80):
        if not js("!!__nr2.climbTick"): break
        wait(250)
    check('Auf dem Speicherdach', abs(js("__nr2.player.position.y") - wh['roof']) < 0.6, (js("__nr2.player.position.y"), wh['roof'], r))
    res = js(f"window.__probe([[100, -10], [108, -9], [108, -5], [108, 10], [108, 24.5], [108, 26.5]], {wh['roof']})")
    check('Weg begehbar: Speicherdach über den Kranarm zur Bude', res['ok'], res)
    js("(() => { const K = __nr2.region.crane; __nr2.player.place(K.px, K.pz - 1.8, 3.14); __nr2.player.position.y = K.deckY + 0.05; })()"); wait(1500)
    shot("p2_11_crane_top")
    use('survey_kran'); wait(800); js("__nr2.carto.debugComplete()"); wait(2000); js("__nr2.closePanels()")
    check('Kran vermessen', js("!!__nr2.region.save.surveyed.kran"))
    check('Schritt Entscheidung', q('r2_main') == 'decision', q('r2_main'))
    check('Kartensiegel', js("!!__nr2.region.save.seal"))
    # Entscheidung: Behalten
    js("window.__pick = 0"); use('npc_radiererin'); talk_through(); js("window.__pick = 0")
    check('Entscheidung gespeichert', js("__nr2.save.data.decisions.r2") == 'keep')
    check('Gleit-Verbesserung', js("!!__nr2.save.data.upgrades.glide"))
    use('decision_box'); wait(300); js("__nr2.closePanels()")
    check('Brief im Container', js("!!__nr2.save.data.letters.r2l2"))
    check('Schritt Kernerinnerung', q('r2_main') == 'memory', q('r2_main'))
    # Kernerinnerung unter dem Kran
    mx, mz = js("[__nr2.region.crane.px, __nr2.region.crane.pz + 12]"); place(mx, mz + 2.5, 3.14); wait(2000); shot("p2_12_memory_scene")
    use('memory_r2'); wait(500); js("__nr2.closePanels()")
    check('Kernerinnerung', js("!!__nr2.save.data.memories.r2"))
    check('Lichtscherbe', js("!!__nr2.save.data.shards.r2"))
    check('Schritt Heimweg', q('r2_main') == 'home', q('r2_main'))
    # Nebenaufgaben: Bleistifte
    pens = js("__nr2.region.interactables.filter(i => i.id.startsWith('item_pen')).map(i => [i.pos.x, i.pos.y, i.pos.z])")
    for x, y, z in pens:
        js(f"(() => {{ const g = __nr2; g.player.place({x}, {z}, 0); g.player.position.y = {y} - 0.3; }})()"); wait(80)
        use('item_pen')
    check('Zwölf Bleistifte', q('r2_pencils') == 'back', js("Object.keys(__nr2.region.save.pencils).length"))
    use('amt_door') if False else None
    js("(() => { const g = __nr2, k = g.region.kolleginPos; g.player.place(k.x, k.z + 2.5, 3.14); g.player.position.y = k.y; })()"); wait(200)
    use('npc_kollegin'); talk_through(); wait(400); js("__nr2.closePanels()")
    check('Bleistifte erledigt, Brief 3', q('r2_pencils') == 'done' and js("!!__nr2.save.data.letters.r2l1"))
    # Zeitung von morgen
    klx, klz = P(18, 8); place(klx - 2.5, klz, 1.57); use('npc_klaasen'); talk_through()
    check('Zeitungs-Aufgabe gestartet', q('r2_paper') == 'find')
    js("__nr2.hour = 0.5; __nr2.atmos.envHour = -99"); kk = P(9, 23); place(kk[0] + 1, kk[1] + 2.6, 3.14); r = use('item_paper')
    check('Zeitung genommen', js("!!__nr2.save.data.flags.r2Paper"), r)
    place(klx - 2.5, klz, 1.57); use('npc_klaasen'); talk_through()
    check('Zeitung erledigt', q('r2_paper') == 'done')
    # Flaschenpost (Speicher und Kranhafen auf Ebbe nötig)
    js("(() => { const C = __nr2.region.city; if (C.tide.B !== 'ebb') C.ring('B'); if (C.tide.A !== 'ebb') C.ring('A'); })()"); tide_settle()
    for c, r_ in [(4, 11), (24, 16)]:
        x, z = P(c, r_); place(x + 0.8, z, 0); use('item_fp')
    js("(() => { const C = __nr2.region.city; if (C.tide.C !== 'flood') C.ring('C'); })()"); tide_settle()
    x, z = P(27, 4); js(f"(() => {{ const g = __nr2; g.player.place({x} + 0.8, {z}, 0); g.player.position.y = g.region.city.level('C'); }})()"); wait(100); use('item_fp3'); wait(300); js("__nr2.closePanels()")
    check('Flaschenpost erledigt, Spur', q('r2_bottles') == 'done' and js("!!__nr2.save.data.traces.r2"), q('r2_bottles'))
    # Nacht-Bild
    js("__nr2.hour = 22.8; __nr2.atmos.envHour = -99"); place(P(9, 14)[0], P(9, 14)[1], 3.14); wait(2500); shot("p2_13_night_speicher")
    js("__nr2.hour = 19.5; __nr2.atmos.envHour = -99"); place(P(20, 23)[0], P(20, 23)[1], 0.4); wait(2500); shot("p2_14_crane_view")
    print('Leistung Kran-Blick:', js("[__nr2.pipeline.stats.draws, Math.round(__nr2.pipeline.stats.tris/1000)+'k']"))
    js("__nr2.toggleMap(true)"); wait(1800); shot("p2_15_map", False); js("__nr2.closePanels()")
    # Alte Dame
    dx, dz = P(8, 10); place(dx + 3.5, dz, -1.57); use('npc_dame'); talk_through()
    check('Dame folgt', js("!!__nr2.region.lady.follow"))
    js("(() => { const R = __nr2.region, ps = R.pier.start; R.lady.pos.set(ps.x + 2, ps.y || 1.6, ps.z + 2); __nr2.player.place(ps.x, ps.z, 0); })()"); wait(1500); talk_through()
    check('Dame am Steg', q('r2_lady') == 'done')
    # Muschelhorn aus dem Amt, Heimfahrt, Scherbe und Erinnerung
    js("__nr2.region.enterAmt()"); wait_until("__nr2.player.position.y > 55 && !__nr2.player.frozen"); wait(300); js("__nr2.horn()"); wait_until("__nr2.player.position.y < 40", 10000); wait(800)
    ps = js("({x: __nr2.region.pier.start.x, z: __nr2.region.pier.start.z})")
    check('Muschelhorn aus dem Amt zum Steg', js(f"Math.hypot(__nr2.player.position.x-({ps['x']}), __nr2.player.position.z-({ps['z']}))") < 5)
    js("__nr2.travel('hub')")
    for _ in range(120):
        if js("__nr2.region.id") == 'hub' and js("__nr2.state") in ('cine', 'play'): break
        wait(500)
    settle()
    t = js("__nr2.region.layout.tower"); place(t['x'], t['z'] + 1.6, 3.14); use('socket'); wait(500)
    check('Scherbe eingesetzt', js("!!__nr2.save.data.shardsPlaced.r2"))
    check('Hafenstadt abgeschlossen', q('r2_main') == 'done', q('r2_main'))
    use('vitrine_r2'); wait(1500); shot('p2_16_vitrine'); js("(() => { const c = __nr2.cameraRig.cine; if (c) c.t = c.dur - 0.05; })()"); settle()
    check('Erinnerung im Archiv', js("!!__nr2.save.data.memoriesPlaced.r2"))
    js("__nr2.persist()")
    print("FEHLER/WARNUNGEN:", len(errs))
    for e in errs[:25]: print("  ", e[:300])
    print("ERGEBNIS:", "alles bestanden" if not fails else "FEHLT: " + ", ".join(fails))
    b.close()
