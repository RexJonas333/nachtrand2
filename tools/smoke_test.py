"""Rauchtest Phase 0: Laden, Titel, Start, Bewegung, Interaktionen, Tageszeiten, Leistung.
Aufruf: python tools/smoke_test.py [quick]   (lokaler Server auf Port 8000 muss laufen)"""
import sys, json
from playwright.sync_api import sync_playwright

QUICK = len(sys.argv) > 1 and sys.argv[1] == 'quick'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    pg = b.new_page(viewport={"width": 1280, "height": 720})
    errs = []
    pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
    IGN = ("GL Driver Message", "KHR_parallel_shader_compile")
    pg.on("console", lambda m: errs.append(m.type + ": " + m.text) if m.type in ("error", "warning") and not any(i in m.text for i in IGN) else None)
    js = pg.evaluate; wait = pg.wait_for_timeout
    shot = lambda n: pg.screenshot(path=f"test-shots/{n}.png")
    pg.goto("http://localhost:8000/index.html?debug&test")
    pg.wait_for_function("window.__ready === true", timeout=240000)
    print("geladen")
    wait(5000); shot("00_title")
    js("localStorage.clear()")
    pg.click("#title button[data-a=new]"); wait(500)
    js("__nr2.cameraRig.cine = null; __nr2.player.frozen = false")
    wait(800)
    print("Start:", js("[__nr2.state, __nr2.player.position.toArray().map(v=>+v.toFixed(1))]"))
    def setq(q): js(f"__nr2.settings.data.preset='{q}'; __nr2.settings.data.autoQuality=false; __nr2.applySettings()")
    setq('hoch')
    def look(yaw, pitch=0.15): js(f"__nr2.cameraRig.yaw={yaw}; __nr2.cameraRig.pitch={pitch}")
    def at(x, z, yaw, camYaw=None, pitch=0.15, hour=None):
        if hour is not None: js(f"__nr2.hour={hour}")
        js(f"__nr2.player.place({x},{z},{yaw})"); look(camYaw if camYaw is not None else yaw, pitch); wait(1200)
    at(8, 200, 3.14159, 3.14159, 0.1, 17.4); shot("01_pier_dusk")
    print("Leistung Steg:", js("[__nr2.pipeline.stats.draws, Math.round(__nr2.pipeline.stats.tris/1000)+'k']"))
    # laufen
    pg.keyboard.down("KeyW"); wait(1500); pg.keyboard.up("KeyW"); wait(300)
    print("Nach Laufen:", js("__nr2.player.position.toArray().map(v=>+v.toFixed(1))"), js("__nr2.player.mode"))
    pg.keyboard.press("Space"); wait(150); print("Sprung y-vel:", js("__nr2.player.vel.y.toFixed(2)")); wait(800)
    at(-4, 30, 3.14159, 3.3, 0.05, 10.0); shot("02_hill_day")
    print("Leistung Hügel:", js("[__nr2.pipeline.stats.draws, Math.round(__nr2.pipeline.stats.tris/1000)+'k']"))
    at(-90, 40, -1.2, -0.9, 0.1, 9.0); shot("03_forest")
    at(96, 62, 3.0, 2.9, 0.12, 16.5); shot("04_meadow")
    at(120, 75, 0.0, -0.6, -0.25, 16.5); shot("05_stairs")
    at(40, 0, 2.6, 2.4, 0.05, 23.5); shot("06_night_pond")
    at(30, -120, 3.14, 3.4, 0.0, 6.2); shot("07_dawn_cliffs")
    # Interaktionen
    js("__nr2.hour=12")
    at(-5, -10.3, 3.14159, 3.14159)
    print("Hinweis Vermessung:", js("document.getElementById('prompt').textContent"))
    pg.keyboard.press("KeyE"); wait(500); print("Vermessung läuft:", js("!!__nr2.cameraRig.cine")); shot("08_survey")
    js("__nr2.cameraRig.cine.t = 999"); wait(400)
    print("vermessen:", js("__nr2.save.data.surveyed"), "Anteil:", js("__nr2.map.revealedFraction().toFixed(2)"))
    b0 = js("__nr2.props.beacons[0]")
    js("const b=__nr2.props.beacons[0]; __nr2.player.place(b.x, b.z+2.4, 3.14159)"); wait(500)
    print("Hinweis Feuer:", js("document.getElementById('prompt').textContent")); pg.keyboard.press("KeyE"); wait(600)
    print("Feuer:", js("__nr2.save.data.beacons"))
    js("__nr2.hour=21.5; const b=__nr2.props.beacons[0]; __nr2.player.place(b.x+6, b.z+8, 2.5); __nr2.cameraRig.yaw=2.6; __nr2.cameraRig.pitch=0.05"); wait(1500); shot("09_beacon_night")
    f = "__nr2.props.flotsam[0]"
    js(f"const f={f}; __nr2.player.place(f.x, f.z+1.0, 3.14159)"); wait(400)
    print("Hinweis Treibgut:", js("document.getElementById('prompt').textContent")); pg.keyboard.press("KeyE"); wait(400)
    print("Treibgut:", js("Object.keys(__nr2.save.data.flotsam)"))
    pg.keyboard.press("KeyM"); wait(1500); shot("10_map"); print("Karte offen:", js("__nr2.map.open")); pg.keyboard.press("KeyM"); wait(300)
    pg.keyboard.press("KeyJ"); wait(600); shot("11_journal"); pg.keyboard.press("Escape"); wait(300)
    # Tinte
    js("__nr2.player.place(8, 205, 0); __nr2.player.position.x = 30"); wait(7000)
    print("Nach Tintensturz:", js("__nr2.player.position.toArray().map(v=>+v.toFixed(1))"), js("__nr2.save.data.flags.inkFalls"))
    # Klettern: Steilhang suchen
    print("Klettertest:", js("""(() => { const hf=__nr2.hf; for (let z=-140; z<-100; z+=1) for (let x=-60; x<80; x+=2) { const n=hf.normal(x,z); if (n.y<0.6 && n.y>0.3) return [x,z,n.x.toFixed(2),n.z.toFixed(2)]; } return null; })()"""))
    js("""(() => { const hf=__nr2.hf; for (let z=-140; z<-100; z+=1) for (let x=-60; x<80; x+=2) { const n=hf.normal(x,z); if (n.y<0.6 && n.y>0.3) { __nr2.player.place(x+n.x*2.5, z+n.z*2.5, Math.atan2(-n.x,-n.z)); __nr2.cameraRig.yaw=Math.atan2(-n.x,-n.z); return; } } })()""")
    wait(300); pg.keyboard.down("KeyW"); wait(1800); print("Modus beim Hang:", js("__nr2.player.mode"), js("__nr2.player.stamina.toFixed(0)")); shot("12_climb"); pg.keyboard.up("KeyW")
    # Treppe hinauf
    js("const s=__nr2.props.stairsTop; __nr2.player.place(s.x, s.z, 0); __nr2.player.position.y=s.y+0.5"); wait(800)
    print("Oben auf Treppe:", js("[__nr2.player.position.y.toFixed(1), __nr2.player.onGround]"))
    js("__nr2.player.vel.y=-3; __nr2.player.onGround=false; __nr2.player.mode='air'; __nr2.player.airTime=1; __nr2.player.position.y+=2"); pg.keyboard.down("Space"); pg.keyboard.down("KeyW"); wait(2500)
    print("Gleiten:", js("__nr2.player.mode")); shot("13_glide"); wait(1500); pg.keyboard.up("Space"); pg.keyboard.up("KeyW"); wait(1500)
    # Qualitätsstufen
    js("__nr2.hour=17.3"); at(20, 120, 3.14159, 3.0, 0.08)
    for q in ['niedrig', 'mittel', 'hoch', 'ultra']:
        setq(q); wait(1500)
        print("Qualität", q, js("[__nr2.pipeline.stats.draws, Math.round(__nr2.pipeline.stats.tris/1000)+'k']"))
        if q in ('niedrig', 'ultra'): shot("14_q_" + q)
    setq('hoch')
    # Speichern / Laden
    js("__nr2.persist()"); print("Spielstand Größe:", js("localStorage.getItem('nachtrand2.save.v1').length"))
    pg.keyboard.press("F8"); wait(400); print("Fehlerbericht offen:", js("!document.getElementById('bugreport').classList.contains('hidden')")); pg.keyboard.press("Escape")
    print("FEHLER/WARNUNGEN:", len(errs))
    for e in errs[:30]: print("  ", e[:300])
    b.close()
