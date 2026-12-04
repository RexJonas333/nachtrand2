"""Bilder vom Wartezimmer für README: Halle, durchsichtig im Dampf, Anzeigetafel, Flurlabyrinth mit Faden, Speisesaal, Garten, Dach (Server auf Port 8000)."""
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 1280, "height": 720})
    pg.goto("http://localhost:8000/index.html?debug&test"); pg.wait_for_function("window.__ready === true", timeout=300000)
    js = pg.evaluate; w = pg.wait_for_timeout
    js("localStorage.clear(); __nr2.settings.data.autoQuality=false; __nr2.settings.data.preset='hoch'; __nr2.applySettings()")
    js("(() => { const S = __nr2.save.data; S.tools.thread = true; S.quests.r7_main = { step: 3 }; })()")
    js("window.__l = 0; __nr2.loadRegion('r7', {silent:true}).then(() => { window.__l = 1; })"); pg.wait_for_function("window.__l === 1", timeout=300000); w(3000)
    js("(() => { const g = __nr2; g.state = 'play'; g.player.frozen = false; document.getElementById('title').classList.add('hidden'); g.hud.el.classList.add('hidden'); })()")
    def view(name, x, z, yaw, pitch, y=None, dist=None, ghost=False, wait=5000):
        js(f"""(() => {{ const g = __nr2; g.setGhost({str(ghost).lower()}, true); g.player.place({x}, {z}, {yaw}); {'' if y is None else f'g.player.position.y = {y};'} g.player.vel.set(0,0,0);
          g.cameraRig.yaw = {yaw}; g.cameraRig.pitch = {pitch}; {'' if dist is None else f'g.cameraRig.distWanted = {dist}; g.cameraRig.dist = {dist};'} }})()""")
        w(wait); pg.screenshot(path=f"test-shots/{name}.png")
    g = js("__nr2.region.gy")
    view('r7s_halle', 2, 6, 3.14, 0.18, y=g + 0.02, dist=7)
    view('r7s_dampf', 23.4, -0.5, 1.57, 0.08, ghost=True, dist=5)
    view('r7s_tafel', -24, -12, -1.57, 0.02, y=g + 0.02, dist=5)
    view('r7s_flur', -71, -10, -1.57, 0.2, y=g + 0.02, dist=3.2)
    view('r7s_saal', 52, -20, 1.57, 0.12, y=g + 0.02, dist=4)
    view('r7s_garten', 40, 58, 1.2, 0.2, dist=7)
    view('r7s_dach', 12, -10, 2.4, 0.3, y=js("__nr2.region.ridgeY") + 0.02, dist=6)
    b.close()
