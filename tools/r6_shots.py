"""Bilder von der Sturmnacht für README: Brandung im Blitz und im Dunkeln, Wrack mit Laterne, Weg aus Licht, Funkraum, Morgengrauen (Server auf Port 8000)."""
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 1280, "height": 720})
    pg.goto("http://localhost:8000/index.html?debug&test"); pg.wait_for_function("window.__ready === true", timeout=300000)
    js = pg.evaluate; w = pg.wait_for_timeout
    js("localStorage.clear(); __nr2.settings.data.autoQuality=false; __nr2.settings.data.preset='hoch'; __nr2.applySettings()")
    js("(() => { const S = __nr2.save.data; S.tools.lantern = true; S.quests.r6_main = { step: 2 }; })()")
    js("window.__l = 0; __nr2.loadRegion('r6', {silent:true}).then(() => { window.__l = 1; })"); pg.wait_for_function("window.__l === 1", timeout=300000); w(3000)
    js("(() => { const g = __nr2; g.state = 'play'; g.player.frozen = false; document.getElementById('title').classList.add('hidden'); g.hud.el.classList.add('hidden'); g.region.hold = true; })()")
    def view(name, x, z, yaw, pitch, storm=None, y=None, calm=False, dist=None, wait=5000):
        js(f"""(() => {{ const g = __nr2, R = g.region; R.save.calm = {str(calm).lower()}; if ({str(calm).lower()}) {{ R.storm.calmK = 1; R.lit = true; }} else {{ R.storm.calmK = 0; R.lit = false; }} {'' if storm is None else f'R.storm.t = {storm};'} g.atmos.envHour = -99;
          g.player.place({x}, {z}, {yaw}); {'' if y is None else f'g.player.position.y = {y};'} g.player.vel.set(0,0,0); g.cameraRig.yaw = {yaw}; g.cameraRig.pitch = {pitch}; {'' if dist is None else f'g.cameraRig.distWanted = {dist}; g.cameraRig.dist = {dist};'} }})()""")
        w(wait); pg.screenshot(path=f"test-shots/{name}.png")
    # Brandung: im Blitz (fest) und im Dunkeln (flüssig)
    view('r6s_blitz', 3, 106, 3.14, 0.12, storm=1.5 + 0.12)
    view('r6s_dunkel', 3, 106, 3.14, 0.12, storm=1.5 + 4.2 + 1.5)
    view('r6s_leuchten', 3, 106, 3.14, 0.12, storm=27.9 - 0.6)
    # Wrack innen mit Laterne und Tintenschrift
    js("(() => { const R = __nr2.region; const [x, z] = R.wreckToW(-4.5, -1.2); window.__wp = [x, z]; })()")
    wp = js("window.__wp")
    view('r6s_wrack', wp[0], wp[1], 3.14 + 0.35, 0.05, storm=1.5 + 4.2 + 1.0, y=1.85, dist=2.6)
    # Weg aus Licht zum Meeresgrund
    view('r6s_lichtweg', -50, -43, -1.62, 0.18, storm=1.5 + 4.2 + 1.0, dist=5)
    # Turm im Blitz
    view('r6s_turm', -6, -30, 2.75, 0.02, storm=1.5 + 0.25, dist=6)
    # Morgengrauen
    js("__nr2.region.hold = false")
    view('r6s_morgen', 3, 106, 3.14, 0.14, calm=True, wait=9000)
    view('r6s_morgen_hallig', -6, -30, 2.75, 0.06, calm=True, wait=6000)
    b.close()
