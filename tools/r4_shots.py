"""Saubere Bilder der Papierwüste für README (Server auf Port 8000)."""
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 1280, "height": 720})
    pg.goto("http://localhost:8000/index.html?debug&test"); pg.wait_for_function("window.__ready === true", timeout=300000)
    js = pg.evaluate; w = pg.wait_for_timeout
    js("localStorage.clear(); __nr2.settings.data.autoQuality=false; __nr2.settings.data.preset='hoch'; __nr2.applySettings()")
    js("(() => { const S = __nr2.save.data; S.tools.stamp = true; S.toolSel = 'stamp'; S.ink = 3; const r = S.regions.r4 = S.regions.r4 || {}; r.prints = { canyon_E6: 'bridge', lager: 'lantern' }; r.caravan = 1; r.gate = true; })()")
    js("window.__l = 0; __nr2.loadRegion('r4', {silent:true}).then(() => { window.__l = 1; })"); pg.wait_for_function("window.__l === 1", timeout=300000); w(4000)
    js("(() => { const g = __nr2; g.state = 'play'; g.player.frozen = false; document.getElementById('title').classList.add('hidden'); g.dialogue.active && g.dialogue.next(); })()")
    def view(name, x, z, yaw, y=None, hour=16.2, pitch=None):
        js(f"(() => {{ const g = __nr2; g.state = 'play'; g.hour = {hour}; g.atmos.envHour = -99; g.player.place({x}, {z}, {yaw}); {'' if y is None else f'g.player.position.y = {y};'} g.player.vel.set(0,0,0); g.cameraRig.yaw = {yaw}; {'' if pitch is None else f'g.cameraRig.pitch = {pitch};'} }})()")
        w(4500); pg.screenshot(path=f"test-shots/{name}.png")
    view('r4s_canyon', -6, 52, 2.3, None, 16.6, 0.35)
    view('r4s_oase', 66, -70, 2.0, None, 16.8, 0.12)
    b.close()
