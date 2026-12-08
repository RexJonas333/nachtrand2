"""Leistungs- und Balancing-Durchgang: lädt Leuchtturm-Insel und Regionen 1 bis 8, misst je Qualitätsstufe Draw-Calls,
Dreiecke und Ladezeit an Steg und Vermessungspunkt, und zählt Schlafsand, Funde und Geheimnisse.
Schreibt docs/leistung.md (Tabelle). Server auf Port 8000 muss laufen. Aufruf: python tools/durchgang.py"""
from playwright.sync_api import sync_playwright
import json, time
REG = ['hub', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8']
PRE = ['niedrig', 'mittel', 'hoch', 'ultra']
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 1280, "height": 720})
    pg.goto("http://localhost:8000/index.html?debug&test"); pg.wait_for_function("window.__ready === true", timeout=300000)
    js = pg.evaluate; w = pg.wait_for_timeout
    js("localStorage.clear(); __nr2.settings.data.autoQuality=false; __nr2.settings.data.preset='hoch'; __nr2.applySettings(); 1")
    js("(() => { const S = __nr2.save.data; for (const t of ['scope','boat','fork','stamp','sail','lantern','thread','eraser']) S.tools[t] = true; return 1; })()")
    rows, eco = [], []
    for rid in REG:
        t0 = time.time()
        js(f"window.__l = 0; __nr2.loadRegion('{rid}', {{silent:true}}).then(() => {{ window.__l = 1; }}); 1")
        pg.wait_for_function("window.__l === 1", timeout=400000)
        lt = time.time() - t0
        js("(() => { const g = __nr2; g.state = 'play'; g.player.frozen = false; document.getElementById('title').classList.add('hidden'); return 1; })()")
        spots = js("(() => { const R = __nr2.region, ps = R.pier.start, sp = R.surveyPoints[0]; const o = [['Steg', ps.x, ps.z, R.pier.yaw + Math.PI]]; if (sp) o.push(['Vermessung', sp.eye.x + 0.8, sp.eye.z + 0.8, 0.5]); return o; })()")
        for pre in PRE:
            js(f"__nr2.settings.data.preset = '{pre}'; __nr2.applySettings(); 1")
            for name, x, z, yaw in spots:
                js(f"__nr2.player.place({x}, {z}, {yaw}); __nr2.cameraRig.yaw = {yaw}; 1"); w(2600)
                st = js("[__nr2.pipeline.stats.draws, __nr2.pipeline.stats.tris]")
                rows.append((rid, pre, name, st[0], st[1], lt))
                print(rid, pre, name, st, round(lt), flush=True)
        e = js("""(() => { const R = __nr2.region; return { sand: R.sandTotal || 0, finds: R.finds.length, secrets: R.secrets.length, beacons: R.beacons.length, surveys: R.surveyPoints.length }; })()""")
        eco.append((rid, e)); print(rid, e, flush=True)
    b.close()
names = {'hub': 'Leuchtturm-Insel', 'r1': 'Weiden', 'r2': 'Hafenstadt', 'r3': 'Tanzwald', 'r4': 'Papierwüste', 'r5': 'Haus am Deich', 'r6': 'Sturmnacht', 'r7': 'Wartezimmer', 'r8': 'Unterseite'}
out = ['# Leistungsdurchgang', '', 'Gemessen im Software-Renderer (ohne Grafikkarte), 1280 × 720. Bildraten sind hier nicht aussagekräftig, Draw-Calls und Dreiecke schon.', '',
       '| Region | Ort | ' + ' | '.join(f'{p} Draws / Dreiecke' for p in PRE) + ' | Ladezeit |', '|' + '---|' * (3 + len(PRE))]
for rid in REG:
    for spot in ('Steg', 'Vermessung'):
        cells = [r for r in rows if r[0] == rid and r[2] == spot]
        if not cells: continue
        out.append(f'| {names[rid]} | {spot} | ' + ' | '.join(f'{c[3]} / {c[4] / 1e6:.2f} Mio.' for c in cells) + f' | {cells[0][5]:.0f} s |')
out += ['', '## Sammelbares je Region', '', '| Region | Schlafsand (Häufchen) | Funde | Geheimnisse | Leuchtfeuer | Vermessungspunkte |', '|---|---|---|---|---|---|']
for rid, e in eco: out.append(f"| {names[rid]} | {e['sand']} | {e['finds']} | {e['secrets']} | {e['beacons']} | {e['surveys']} |")
open('docs/leistung.md', 'w').write('\n'.join(out) + '\n')
json.dump({'rows': rows, 'eco': eco}, open('/tmp/durchgang.json', 'w'))
print('geschrieben: docs/leistung.md')
