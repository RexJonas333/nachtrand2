"""Bilder von Region 8 und dem Finale für README und Epilog: Skizze, Ufer der Abdrücke, Riss, Glaswand, Lampenraum,
die drei Enden, das Zimmer in der echten Welt, eine Epilog-Karte und das versunkene Hotel (Server auf Port 8000)."""
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 1280, "height": 720})
    pg.goto("http://localhost:8000/index.html?debug&test"); pg.wait_for_function("window.__ready === true", timeout=300000)
    js = pg.evaluate; w = pg.wait_for_timeout
    js("localStorage.clear(); __nr2.settings.data.autoQuality=false; __nr2.settings.data.preset='hoch'; __nr2.applySettings()")
    js("""(() => { const S = __nr2.save.data; for (const t of ['scope', 'lantern', 'thread', 'stamp', 'sail', 'eraser']) S.tools[t] = true;
      for (const r of ['r1','r2','r3','r4','r5','r6','r7','r8']) { S.memories[r] = S.shards[r] = S.shardsPlaced[r] = S.traces[r] = S.known[r] = true; }
      Object.assign(S.decisions, { r2: 'release', r5: 'keep', r6: 'release', r7: 'keep' }); S.flags.r8talk = true;
      S.quests.r8_main = { step: 1 }; })()""")
    def load(rid, spawn='null'):
        print('lade', rid, flush=True)
        js(f"window.__l = 0; __nr2.loadRegion('{rid}', {{silent:true, spawn: {spawn}}}).then(() => {{ window.__l = 1; }})"); pg.wait_for_function("window.__l === 1", timeout=300000); w(2500)
        js("(() => { const g = __nr2; g.state = 'play'; g.player.frozen = false; document.getElementById('title').classList.add('hidden'); g.hud.el.classList.add('hidden'); })()")
    def view(name, x, z, yaw, pitch, y=None, dist=None, wait=4500):
        js(f"""(() => {{ const g = __nr2; g.player.place({x}, {z}, {yaw}); {'' if y is None else f'g.player.position.y = {y};'} g.player.vel.set(0,0,0);
          g.cameraRig.yaw = {yaw}; g.cameraRig.pitch = {pitch}; {'' if dist is None else f'g.cameraRig.distWanted = {dist}; g.cameraRig.dist = {dist};'} }})()""")
        w(wait); pg.screenshot(path=f"test-shots/{name}.png")
    def cam(name, px, py, pz, lx, ly, lz, wait=3500):
        js(f"(() => {{ const g = __nr2; g.state = 'cine'; g.cameraRig.play(9999, () => ({{ pos: new g.camera.position.constructor({px},{py},{pz}), look: new g.camera.position.constructor({lx},{ly},{lz}) }}), null); g.player.model.root.visible = false; }})()")
        w(wait); pg.screenshot(path=f"test-shots/{name}.png")
        js("(() => { const g = __nr2; g.cameraRig.cine = null; g.state = 'play'; })()")

    import sys
    PART = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if PART in ('all', 'r8'):
        load('r8')
        js("(() => { const R = __nr2.region; for (const k of [0,1,2]) R.save.echoes[k] = true; const s = R.printSpots.find(s => s.id === 'riss'); __nr2.save.data.ink = 9; __nr2.stamps.stampWith(R, s, 'bridge'); })()")
        w(3000)
        g = js("__nr2.region.gy")
        view('r8s_skizze', 4, -2, 3.14, 0.12, y=g + 0.02, dist=8)
        view('r8s_ufer', -86, -28, -2.52, 0.2, y=g + 0.02, dist=7)
        view('r8s_riss', 30, 4, 1.9, 0.15, y=g + 0.02, dist=7)
        view('r8s_glas', -24, 58, 3.14, 0.18, y=g + 0.02, dist=7)
        view('r8s_schatten', 66, -22, 2.1, 0.12, y=g + 0.02, dist=6)
        view('r8s_ranzen', 0, -48, 3.14, 0.1, y=18.02, dist=6)

    # ---------------- Lampenraum und Enden ----------------
    def ending(e, cdur, tmin, name):
        # Kamerafahrt mit Dauer cdur bei Zeit tmin anhalten (der Software-Renderer läuft zu ungleichmäßig für feste Wartezeiten)
        js("__nr2.region.reset(); __nr2.state = 'play'")
        js(f"""(() => {{ const rig = __nr2.cameraRig; rig.__play ||= rig.play.bind(rig); rig.__upd ||= rig.update.bind(rig); window.__frozen = null;
          rig.update = (dt, pl) => {{ const c = rig.cine; if (c && c.hold) c.t = Math.max(0, c.t - dt); return rig.__upd(dt, pl); }};
          rig.play = (dur, fn, done) => {{ rig.__play(dur, fn, done); if (Math.abs(dur - {cdur}) < 0.01 && !window.__frozen) {{ rig.cine.t = {tmin}; rig.cine.hold = true; window.__frozen = 1; }} }}; return 1; }})()""")
        js(f"(() => {{ window.__e = 0; __nr2.state = 'cine'; __nr2.finale.endingCine('{e}').then(() => {{ window.__e = 1; }}); return 1; }})()")
        print(name, "gestartet", flush=True); pg.wait_for_function("!!window.__frozen", timeout=120000); w(3500)
        pg.screenshot(path=f"test-shots/{name}.png"); print(name, "Bild", flush=True)
        js("(() => { const c = __nr2.cameraRig.cine; window.__frozen = 2; if (c) { c.hold = false; c.t = c.dur; } return 1; })()")
        for _ in range(400):
            if js("window.__e") == 1: break
            js("(() => { const c = __nr2.cameraRig.cine; if (c) c.t = c.dur; })()"); w(150)
        js("(() => { const r = __nr2.cameraRig; r.play = r.__play; r.update = r.__upd; return 1; })()")
    if PART in ('all', 'fin'):
        load('lampe', "{ x: -1.5, z: -3.4, yaw: 0.4 }")
        view('fin_lampe', -1.5, -3.4, 0.9, 0.12, y=40.02, dist=4)
        ending('licht', 9, 4.5, 'fin_licht')
        ending('flut', 12, 6, 'fin_flut')
        ending('karte', 8, 6.5, 'fin_karte')
        ending('karte', 9, 6, 'fin_karte_insel')

    # ---------------- Echte Welt ----------------
    load('welt', "{ x: -1.4, z: 1.8, yaw: -2.2 }")
    js("(() => { const g = __nr2, R = g.region; g.player.model.root.visible = false; g.player.position.y = R.floorY; R.drawMap(1); })()")
    fy = js("__nr2.region.floorY")
    cam('fin_welt', -1.4, fy + 1.55, 1.8, 2.0, fy + 0.6, -1.6)

    # ---------------- Epilog-Karte ----------------
    js("(() => { const f = __nr2.finale; f.fast = false; f.epilog(); return 1; })()"); w(4500); pg.screenshot(path="test-shots/fin_epilog.png")
    js("__nr2.finale.skipFlag = true"); w(300)
    js("(() => { const el = document.getElementById('finaleOverlay'); if (el) { el.style.opacity = 0; el.innerHTML = ''; } __nr2.finale.fast = true; })()"); w(1500)

    # ---------------- Hotel ----------------
    load('hotel', "{ x: 0, z: 4, yaw: 3.14 }")
    fy = js("__nr2.region.floorY")
    view('fin_hotel', 0, 4.4, 3.14, 0.1, y=fy + 0.02, dist=4)
    b.close()
