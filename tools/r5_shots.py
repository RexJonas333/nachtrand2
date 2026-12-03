"""Saubere Bilder vom Haus am Deich für README: dieselbe Ansicht in vier Jahreszeiten, Eis, Blütenbrücke, Dachfirst (Server auf Port 8000)."""
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 1280, "height": 720})
    pg.goto("http://localhost:8000/index.html?debug&test"); pg.wait_for_function("window.__ready === true", timeout=300000)
    js = pg.evaluate; w = pg.wait_for_timeout
    js("localStorage.clear(); __nr2.settings.data.autoQuality=false; __nr2.settings.data.preset='hoch'; __nr2.applySettings()")
    js("(() => { const S = __nr2.save.data; S.tools.sail = true; S.quests.r5_main = { step: 2 }; })()")
    js("window.__l = 0; __nr2.loadRegion('r5', {silent:true}).then(() => { window.__l = 1; })"); pg.wait_for_function("window.__l === 1", timeout=300000); w(4000)
    js("(() => { const g = __nr2; g.state = 'play'; g.player.frozen = false; document.getElementById('title').classList.add('hidden'); })()")
    def view(name, season, x, z, yaw, y=None, pitch=None, hud=False):
        js(f"(() => {{ const R = __nr2.region; R.save.season = '{season}'; R.seasons.set('{season}', true); for (const k of Object.keys(R.sw)) R.sw[k] = k === '{season}' ? 1 : 0; __nr2.atmos.envHour = -99; }})()")
        js(f"(() => {{ const g = __nr2; g.state = 'play'; g.player.place({x}, {z}, {yaw}); {'' if y is None else f'g.player.position.y = {y};'} g.player.vel.set(0,0,0); g.cameraRig.yaw = {yaw}; {'' if pitch is None else f'g.cameraRig.pitch = {pitch};'} g.hud.el.classList.toggle('hidden', {str(not hud).lower()}); }})()")
        w(6000); pg.screenshot(path=f"test-shots/{name}.png")
    for s in ['herbst', 'winter', 'fruehling', 'sommer']:
        view(f'r5s_{s}', s, 0, 70, 3.14, None, 0.16)
    view('r5s_eis', 'winter', -110, -6, 3.2, None, 0.12)
    view('r5s_bluete', 'sommer', -113, 33, -0.75, None, 0.2)
    b.close()
