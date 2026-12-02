"""Saubere Bilder der Hafenstadt für README (Server auf Port 8000)."""
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 1280, "height": 720})
    pg.goto("http://localhost:8000/index.html?debug&test"); pg.wait_for_function("window.__ready === true", timeout=300000)
    js = pg.evaluate; w = pg.wait_for_timeout
    js("localStorage.clear(); __nr2.settings.data.autoQuality=false; __nr2.settings.data.preset='hoch'; __nr2.applySettings()")
    js("__nr2.loadRegion('r2', {silent:true})"); w(9000)
    js("(() => { const g = __nr2; g.state = 'play'; g.player.frozen = false; document.getElementById('title').classList.add('hidden'); g.dialogue.active && g.dialogue.next(); })()")
    def view(name, x, z, y, yaw, hour=19.4, pitch=None):
        js(f"(() => {{ const g = __nr2; g.closePanels && g.state === 'panel' && g.closePanels(); g.hour = {hour}; g.atmos.envHour = -99; g.player.place({x}, {z}, {yaw}); g.player.position.y = {y}; g.player.vel.set(0,0,0); g.cameraRig.yaw = {yaw}; {'' if pitch is None else f'g.cameraRig.pitch = {pitch};'} }})()")
        w(3500); pg.screenshot(path=f"test-shots/{name}.png")
    K = js("({x: __nr2.region.crane.px, z: __nr2.region.crane.pz, y: __nr2.region.crane.deckY})")
    view('r2s_kran', K['x'], K['z'] - 1.8, K['y'] + 0.05, 3.4, 19.4, 0.25)
    view('r2s_speicher_nacht', -60, 20, 5.25, 3.14, 22.6)
    b.close()
