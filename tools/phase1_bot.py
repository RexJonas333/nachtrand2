"""Durchlauf-Bot Phase 1: spielt Leuchtturm-Insel und Region 1 vom Intro bis zur Erinnerung im Archiv.
Prüft dabei Sackgassen (Muschelhorn, Rückwege) und macht Bilder. Server auf Port 8000 muss laufen."""
import sys, json
from playwright.sync_api import sync_playwright

SHOTS = '--noshots' not in sys.argv
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 1280, "height": 720})
    errs = []
    IGN = ("GL Driver Message", "KHR_parallel")
    pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
    pg.on("console", lambda m: errs.append(m.type + ": " + m.text) if m.type in ("error", "warning") and not any(i in m.text for i in IGN) else None)
    js = pg.evaluate; wait = pg.wait_for_timeout
    fails = []
    def check(name, cond):
        print(("OK   " if cond else "FEHLT") + " " + name)
        if not cond: fails.append(name)
    def diag():
        return js("""(() => { const g = __nr2, bad = [];
          g.scene.traverse(o => { const e = o.matrixWorld.elements; if (e.some(v => !isFinite(v))) bad.push('M:' + (o.name || o.type)); const ga = o.geometry && o.geometry.attributes && o.geometry.attributes.position; if (ga && o.visible && ga.array.length < 5000 && Array.prototype.some.call(ga.array, v => !isFinite(v))) bad.push('G:' + (o.name || o.type)); if (o.isLight && !isFinite(o.intensity)) bad.push('L:' + o.name); });
          const c = g.camera.position; if (![c.x, c.y, c.z].every(isFinite)) bad.push('camera');
          const r = g.pipeline.renderer; if (!isFinite(r.toneMappingExposure)) bad.push('exposure');
          for (const [k, u] of Object.entries(g.atmos && g.atmos.uniforms || {})) { const v = u.value; if (typeof v === 'number' && !isFinite(v)) bad.push('U:' + k); else if (v && v.toArray && v.toArray().some(x => !isFinite(x))) bad.push('U:' + k); }
          return bad.slice(0, 15).join(' '); })()""")
    def lum():
        from PIL import Image
        pg.screenshot(path="/tmp/hunt.png"); im = Image.open("/tmp/hunt.png").convert('L').resize((64, 36)); d = list(im.getdata()); return round(sum(d) / len(d), 1)
    def hunt():
        print("  SUCHE", js("""(() => { const g = __nr2, r = g.pipeline.renderer, gl = r.getContext();
          const black = () => { g.pipeline.render(0.016, g.time); const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight; const px = new Uint8Array(4 * 64);
            gl.readPixels(Math.floor(W / 2) - 32, Math.floor(H / 2), 64, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); let s = 0; for (let i = 0; i < px.length; i += 4) s += px[i] + px[i + 1] + px[i + 2]; return s / (64 * 3) < 6; };
          if (!black()) return 'nicht reproduzierbar';
          const all = []; g.scene.traverse(o => { if ((o.isMesh || o.isSprite || o.isPoints || o.isLine) && o.visible) all.push(o); });
          const lights = []; g.scene.traverse(o => { if (o.isLight) lights.push(o); });
          const setVis = (list, v) => list.forEach(o => (o.visible = v));
          setVis(all, false); const base = black(); setVis(all, true);
          if (base) return 'schwarz auch ohne Objekte (Himmel/Pässe/Licht)';
          let cand = all.slice();
          while (cand.length > 1) {
            const h = cand.slice(0, cand.length >> 1), t = cand.slice(cand.length >> 1);
            setVis(all, false); setVis(h, true); const bh = black();
            setVis(all, false); setVis(t, true); const bt = black(); setVis(all, true);
            if (bh) cand = h; else if (bt) cand = t; else return 'Kombination, ' + cand.length + ' Kandidaten: ' + cand.slice(0, 8).map(o => (o.name || o.type) + '/' + (o.parent && (o.parent.name || o.parent.type))).join(', ');
          }
          const o = cand[0]; const path = []; for (let p = o; p; p = p.parent) path.push(p.name || p.type);
          const m = o.material; const wp = new o.position.constructor(); o.getWorldPosition(wp);
          return 'Schuldig: ' + path.join(' < ') + ' | Material ' + (m && (m.type + ' ' + (m.name || ''))) + ' | pos ' + wp.toArray().map(v => v.toFixed(1)).join(',') + ' | lights ' + lights.map(l => l.type + ':' + l.intensity.toFixed(2) + '@' + l.position.toArray().map(v => v.toFixed(1)).join(',')).join(' ');
        })()"""), flush=True)
        if '--stop' in sys.argv: raise SystemExit
    def shot(n):
        if SHOTS:
            pg.screenshot(path=f"test-shots/{n}.png")
            from PIL import Image
            im = Image.open(f"test-shots/{n}.png").convert('L').resize((64, 36)); d = list(im.getdata()); l = sum(d) / len(d)
            if l < 3:
                print("  DUNKEL", n, round(l, 1), diag())
                if '--nosan' in sys.argv: hunt()
    def talk_through(maxsteps=60):
        for _ in range(maxsteps):
            st = js("[__nr2.dialogue.active, !!__nr2.dialogue.resolveChoice]")
            if not st[0]: return
            if st[1]: js("(() => { const r = __nr2.dialogue.resolveChoice; __nr2.dialogue.resolveChoice = null; r(0); })()")
            else: js("__nr2.dialogue.next(); __nr2.dialogue.next()")
            wait(120)
    def settle(ms=60000):
        quiet = 0
        for _ in range(ms // 300):
            st = js("[__nr2.state, __nr2.dialogue.active]")
            if st[1]: talk_through(); quiet = 0
            elif st[0] == 'cine': pg.keyboard.press('Escape'); quiet = 0
            elif st[0] == 'play': quiet += 1
            if quiet >= 6: return True
            wait(300)
        return False
    def wait_state(s, ms=20000):
        for _ in range(ms // 250):
            if js("__nr2.state") == s: return True
            wait(250)
        return False
    def place(x, z, yaw=0, y=None):
        js(f"__nr2.player.place({x},{z},{yaw}); __nr2.cameraRig.yaw={yaw}" + (f"; __nr2.player.position.y={y}" if y is not None else ""))
        wait(400)
    def use(prefix, exact=False):
        flt = f"i.id === '{prefix}'" if exact else f"i.id.startsWith('{prefix}')"
        r = js(f"""(() => {{ const P = __nr2.player.position; const ip = i => (i.posFn ? i.posFn() : i.pos); const c = __nr2.region.interactables.filter(i => {flt} && (!i.enabled || i.enabled())).sort((a, b) => ip(a).distanceTo(P) - ip(b).distanceTo(P)); const it = c[0]; if (!it) return 'nicht gefunden'; it.action(__nr2); return 'ok'; }})()""")
        wait(300)
        return r
    def q(id): return js(f"(() => {{ const s = __nr2.save.data.quests['{id}']; return s ? (s.done ? 'done' : __nr2.quests.def('{id}').steps[s.step].id) : null; }})()")

    pg.goto("http://localhost:8000/index.html?debug&test")
    pg.wait_for_function("window.__ready === true", timeout=300000)
    js("localStorage.clear(); __nr2.settings.data.autoQuality=false; __nr2.settings.data.preset='hoch'; __nr2.applySettings()"); js("__nr2.pipeline.sanitize.enabled = " + ('false' if '--nosan' in sys.argv else 'true'))
    wait(2500); shot("p1_00_title")
    pg.click("#title button[data-a=new]")
    wait(4000); shot("p1_01_intro_boat")
    for _ in range(200):
        if js("__nr2.dialogue.active"): break
        if js("__nr2.state") == 'cine': pg.keyboard.press('Escape')
        wait(300)
    check("Intro-Dialog läuft", js("__nr2.dialogue.active"))
    wait(1500); shot("p1_02_dialog")
    settle()
    check("Muschelhorn erhalten", js("__nr2.save.data.horn"))
    check("Aufgabe Der dunkle Turm", q("hub_main") == "look")
    # Leuchtturm-Insel ansehen
    js("__nr2.hour = 17.5")
    place(-6, 30, 3.0); wait(1500); shot("p1_03_hub_tower")
    use("maptable"); wait(800); shot("p1_04_maptable"); js("__nr2.closePanels()")
    check("Kartentisch -> Fährmann", q("hub_main") == "ferry")
    use("toolshelf"); wait(400); js("__nr2.closePanels()")
    # Turm von innen
    t = js("__nr2.region.layout.tower")
    place(t['x'], t['z'] + 3.0, 3.14); wait(1200); shot("p1_05_archive")
    print("Sockel:", js("document.getElementById('prompt').textContent"))
    # Fahrt zur Region 1
    js("__nr2.travel('r1')")
    wait(3000)
    for _ in range(40):
        if js("__nr2.region && __nr2.region.id") == 'r1' and js("__nr2.state") in ('cine', 'dialog', 'play'): break
        wait(500)
    wait(2500); shot("p1_06_r1_arrival")
    settle()
    check("Region 1 geladen", js("__nr2.region.id") == 'r1')
    check("Hauptpfad: Vogelscheuche", q("r1_main") == "scarecrow")
    print("Leistung R1:", js("[__nr2.pipeline.stats.draws, Math.round(__nr2.pipeline.stats.tris/1000)+'k']"))
    # Vogelscheuche
    sc = js("({x: __nr2.region.layout.scarecrow.x, z: __nr2.region.layout.scarecrow.z})")
    place(sc['x'], sc['z'] + 3, 3.14); wait(800)
    use("npc_vogelscheuche"); wait(300); talk_through()
    check("Hauptpfad: Krähen", q("r1_main") == "crows")
    shot("p1_07_scarecrow")
    for i in range(3): use(f"crowsheet_{i}")
    check("Krähen weg", js("Object.keys(__nr2.region.save.crows).length") == 3)
    use("npc_vogelscheuche"); wait(300); talk_through()
    check("Messfernrohr erhalten", js("!!__nr2.save.data.tools.scope"))
    check("Hauptpfad: Mühle", q("r1_main") == "mill")
    # Mühle: Leiter, Vermessung
    m = js("({x: __nr2.region.layout.mill.x, z: __nr2.region.layout.mill.z})")
    place(m['x'], m['z'] + 6.2, 3.14); wait(600)
    print("Hinweis Leiter:", js("document.getElementById('prompt').textContent"))
    use("ladder_up"); wait(500)
    for _ in range(80):
        if not js("!!__nr2.climbTick"): break
        wait(250)
    check("Auf der Galerie", js("__nr2.player.position.y") > js(f"__nr2.region.ground({m['x']},{m['z']})") + 6)
    use("survey_muehle"); wait(1200)
    check("Vermessungsmodus", js("__nr2.state") == 'survey')
    js("__nr2.hour = 18.2"); wait(1500); shot("p1_08_scope")
    js("__nr2.carto.debugComplete()"); wait(2500)
    check("Mühle vermessen", js("!!__nr2.region.save.surveyed.muehle"))
    check("Hauptpfad: Wind", q("r1_main") == "wind")
    wait(2500); shot("p1_09_map_ink"); js("__nr2.closePanels()")
    # Wind auf Nord drehen (West -> Süd -> Ost -> Nord)
    for _ in range(3): use("windlever")
    check("Nordwind", js("__nr2.region.wind") == 3)
    shot("p1_10_mill_gallery")
    # Stern-Laken auf dem Leinenhügel durchqueren: von Norden nach Süden gehen
    wait(2500)
    place(-96, 18.5, 0); wait(800)
    shot("p1_11_star_sheet")
    # Laken-Durchgang deterministisch: Figur in kleinen Schritten durch das Hügel-Laken mit dem Stern schieben
    js("""(() => { const S = __nr2.region.sheets, B = __nr2.region.balcony.a;
      const s = S.portals.filter(o => o.sym === 2).sort((a, b) => b.top.distanceTo(B) - a.top.distanceTo(B))[0];
      const P = __nr2.player.position; S.cool = 0;
      for (let k = -8; k <= 8; k++) { const d = k * 0.15; P.set(s.top.x + s.nrm.x * d, s.top.y - s.h + 0.1, s.top.z + s.nrm.z * d); if (S.update(0.016, __nr2.player, __nr2.region.windVec())) break; }
    })()""")
    wait(1500)
    bal = js("__nr2.region.balcony.a")
    d = js(f"__nr2.player.position.distanceTo(new __nr2.player.position.constructor({bal['x']},{bal['y']},{bal['z']}))")
    print("Abstand zum Balkon:", round(d, 1), js("__nr2.player.position.toArray().map(v=>+v.toFixed(1))"))
    if d > 15:
        js(f"__nr2.sheetJump({{x:{bal['x']}+2,y:{bal['y']},z:{bal['z']}-1.0}}, 0)"); wait(1200)
        print("Portal über Debug ausgelöst")
    check("Auf dem Balkon", js(f"__nr2.player.position.y") > bal['y'] - 1)
    shot("p1_12_balcony")
    use("npc_mutter"); wait(300); talk_through()
    check("Hauptpfad: Klammern", q("r1_main") == "pins")
    # Klammern: Bach (Holz-Steg), Felsnadel, Weizen (Schatten)
    spots = js("({b: __nr2.region.pinSpots.bach, n: __nr2.region.pinSpots.nadel, w: __nr2.region.pinSpots.weizen})")
    place(spots['n']['x'] + 1, spots['n']['z'], 0, spots['n']['y'] + 0.1); wait(600); use("item_pin_nadel")
    place(spots['b']['x'] + 0.5, spots['b']['z'], 0, spots['b']['y'] + 0.1); wait(600); use("item_pin_bach")
    js("__nr2.region.cloudCows[0].shaded = 1"); place(spots['w']['x'] + 1, spots['w']['z'], 0); wait(400); js("__nr2.region.cloudCows[0].shaded = 1"); use("item_pin_weizen")
    check("Drei Klammern", js("Object.keys(__nr2.region.save.pins).length") == 3)
    # zurück zur Mutter (über Portal Stern, Nordwind steht noch)
    place(bal['x'] + 2, bal['z'] + 0.4, 3.14, bal['y'] + 0.1); wait(600)
    use("npc_mutter"); wait(300); talk_through()
    check("Dachboden offen", js("!!__nr2.save.data.flags.r1Attic"))
    use("hatch", True); wait(500)
    for _ in range(80):
        if not js("!!__nr2.climbTick"): break
        wait(250)
    check("Im Dachboden", js("__nr2.player.position.y") > bal['y'] + 2)
    shot("p1_13_attic")
    use("item_memory_r1"); wait(500); js("__nr2.closePanels()")
    use("item_shard_r1"); wait(500)
    check("Kernerinnerung", js("!!__nr2.save.data.memories.r1"))
    check("Lichtscherbe", js("!!__nr2.save.data.shards.r1"))
    check("Hauptpfad: Heimweg", q("r1_main") == "home")
    # Sackgassen: vom Dachboden aus Muschelhorn
    js("__nr2.horn()"); wait(1500)
    ps = js("({x: __nr2.region.pier.start.x, z: __nr2.region.pier.start.z})")
    check("Muschelhorn bringt zum Steg", js(f"Math.hypot(__nr2.player.position.x-({ps['x']}), __nr2.player.position.z-({ps['z']}))") < 5)
    # Nebenaufgaben kurz
    cw = js("__nr2.region.layout.cow"); place(cw['x'] + 3, cw['z'], -1.5); use("npc_kuh"); talk_through()
    check("Kuh-Aufgabe gestartet", q("r1_cow") == "find")
    for i in range(2):
        h = js(f"__nr2.region.interactables.find(i => i.id === 'item_hand{i}').pos")
        place(h['x'] + 0.6, h['z'], 0); use(f"item_hand{i}")
    place(cw['x'] + 3, cw['z'], -1.5); use("npc_kuh"); talk_through(); js("__nr2.closePanels()")
    check("Kuh fertig, Brief 1", q("r1_cow") == "done" and js("!!__nr2.save.data.letters.r1l1"))
    # Nacht-Bild und Wiese
    js("__nr2.hour = 22.5; __nr2.atmos.envHour=-99"); place(-70, 96, 2.6); wait(2500); shot("p1_14_r1_night")
    js("__nr2.hour = 17.8; __nr2.atmos.envHour=-99"); place(-60, 60, -2.4); wait(2500); shot("p1_15_r1_hill")
    place(96, 14, 2.0); wait(2500); shot("p1_16_wheat")
    t2 = js("__nr2.region.layout.tower"); place(t2['x'] - 6, t2['z'] + 30, 3.4); wait(2500); shot("p1_17_tower")
    print("Leistung Turm:", js("[__nr2.pipeline.stats.draws, Math.round(__nr2.pipeline.stats.tris/1000)+'k']"))
    js("__nr2.toggleMap(true)"); wait(1800); shot("p1_18_map"); js("__nr2.closePanels()")
    # Heimfahrt, Scherbe einsetzen, Erinnerung ins Archiv
    js("__nr2.travel('hub')"); wait(4000)
    for _ in range(40):
        if js("__nr2.region.id") == 'hub' and js("__nr2.state") in ('cine', 'play'): break
        wait(500)
    settle()
    check("Zurück auf der Leuchtturm-Insel", js("__nr2.region.id") == 'hub')
    place(t['x'], t['z'] + 1.6, 3.14); use("socket"); wait(500)
    check("Scherbe eingesetzt", js("!!__nr2.save.data.shardsPlaced.r1"))
    check("Region 1 abgeschlossen", q("r1_main") == "done")
    use("vitrine_r1"); wait(1500); shot("p1_19_memory")
    settle()
    check("Erinnerung im Archiv", js("!!__nr2.save.data.memoriesPlaced.r1"))
    check("Der dunkle Turm erledigt", q("hub_main") == "done")
    js("__nr2.hour = 21.8; __nr2.atmos.envHour=-99"); place(30, 60, -2.2); wait(3000); shot("p1_20_hub_beam")
    js("__nr2.persist()")
    print("Spielstand:", js("JSON.stringify(__nr2.save.data).length"), "Zeichen")
    print("FEHLER/WARNUNGEN:", len(errs))
    for e in errs[:25]: print("  ", e[:300])
    print("ERGEBNIS:", "alles bestanden" if not fails else "FEHLT: " + ", ".join(fails))
    b.close()
