"""Saubere Bilder des Tanzwalds für README (Server auf Port 8000)."""
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 1280, "height": 720})
    pg.goto("http://localhost:8000/index.html?debug&test"); pg.wait_for_function("window.__ready === true", timeout=300000)
    js = pg.evaluate; w = pg.wait_for_timeout
    js("localStorage.clear(); __nr2.settings.data.autoQuality=false; __nr2.settings.data.preset='hoch'; __nr2.applySettings()")
    js("""(() => { const S = __nr2.save.data.regions.r3 = __nr2.save.data.regions.r3 || {};
      S.band = { cricketFree: true, cricket: true, owl: true, woodpecker: true }; })()""")
    js("__nr2.loadRegion('r3', {silent:true})"); w(12000)
    js("(() => { const g = __nr2; g.state = 'play'; g.player.frozen = false; document.getElementById('title').classList.add('hidden'); g.dialogue.active && g.dialogue.next(); })()")
    def view(name, x, z, y, yaw, hour=22.4, pitch=None):
        js(f"(() => {{ const g = __nr2; g.closePanels && g.state === 'panel' && g.closePanels(); g.state = 'play'; g.hour = {hour}; g.atmos.envHour = -99; g.player.place({x}, {z}, {yaw}); g.player.position.y = {y}; g.player.vel.set(0,0,0); g.cameraRig.yaw = {yaw}; {'' if pitch is None else f'g.cameraRig.pitch = {pitch};'} }})()")
        w(4000); pg.screenshot(path=f"test-shots/{name}.png")
    B = js("(() => { const p = __nr2.region.podium; return { x: p.x, y: p.y, z: p.z }; })()")
    view('r3s_kapelle', B['x'] + 1.5, B['z'] + 9, B['y'] - 0.3, 3.0, 22.4, 0.05)
    J = js("(() => { const R = __nr2.region; return { y: R.deckY }; })()")
    view('r3s_leuchter', 0, -104 + 38 - 1.5, J['y'] + 0.05, 3.14, 22.4, 0.02)
    view('r3s_moor', -82, 12, 3.95, -1.57, 22.4, 0.1)
    b.close()
