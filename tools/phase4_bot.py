"""Durchlauf-Bot Phase 4: spielt die Papierwüste (Region 4) vom Steg bis zur Lichtscherbe, prüft den Stempelsatz,
die Druckstellen in früheren Regionen, Insel-Ausbauten und Hinweise am Kartentisch.
Bewegungen (Bücherstufen, Treppe, Brücke, Karawane einholen, Kamel führen) laufen in einer Simulation mit festem Zeitschritt.
Server auf Port 8000 muss laufen. Aufruf: python tools/phase4_bot.py [--noshots]"""
import sys
from playwright.sync_api import sync_playwright

SHOTS = '--noshots' not in sys.argv
IGN = ("GL Driver Message", "KHR_parallel", "already non-indexed")

SIM = r"""
window.__grpAt = pos => { const c = pos % 15; return Math.floor(Math.min(c, 11.999)) % 3; };
window.__beatAt = pos => { const c = pos % 15; return { pause: c >= 12, beat: Math.floor(c) % 3, group: Math.floor(Math.min(c, 11.999)) % 3 }; };
// Bild für Bild: Zeit, Takt, Figur, Region. ctl() liefert { wx, wz, run, jump, done }
window.__sim = (secs, ctl) => {
  const g = __nr2, R = g.region, dt = 1 / 30; let inked = false, t = 0;
  const old = g.inkFall; g.inkFall = () => { inked = true; };
  try {
    for (; t < secs; t += dt) {
      g.time += dt; g.rhythm.update(dt);
      const c = ctl(t); if (c.done) break;
      const l = Math.hypot(c.wx || 0, c.wz || 0) || 1, k = Math.min(1, Math.hypot(c.wx || 0, c.wz || 0));
      const inp = { move: { x: -(c.wx || 0) / l * k, y: (c.wz || 0) / l * k }, run: !!c.run, jump: !!c.jump, jumpHeld: false, crouch: false, lookX: 0, lookY: 0 };
      g.player.update(dt, inp, 0); R.update(dt, g.time, g.camera, g.player);
      if (inked) break;
    }
  } finally { g.inkFall = old; }
  return { inked, t: +t.toFixed(1), p: [+g.player.position.x.toFixed(1), +g.player.position.y.toFixed(2), +g.player.position.z.toFixed(1)] };
};
// Plattform-Folge: jede Plattform { x, z, r, upAt(pos) } ; Steuerung wartet, bis die nächste lange genug oben ist
window.__crossSeq = (plats, opts = {}) => {
  const g = __nr2, rh = g.rhythm, P = g.player.position, speed = 4.3;
  let i = 0, log = [];
  const res = __sim(opts.secs || 120, () => {
    if (i >= plats.length - 1) { const L = plats[plats.length - 1]; const d = Math.hypot(L.x - P.x, L.z - P.z); return d < 0.5 ? { done: true } : { wx: L.x - P.x, wz: L.z - P.z }; }
    const cur = plats[i], nx = plats[i + 1];
    const dn = Math.hypot(nx.x - P.x, nx.z - P.z);
    if (dn < (nx.reach ?? 0.7)) { i++; log.push(i); return { wx: 0, wz: 0 }; }
    if (cur.going) return { wx: nx.x - P.x, wz: nx.z - P.z };
    const travel = dn / speed / rh.spb + (opts.margin ?? 0.4);
    let ok = true;
    for (let s = 0; s <= 1; s += 0.1) if (!nx.upAt(rh.pos + travel * s)) { ok = false; break; }
    if (opts.go && !opts.go(i, nx)) ok = false;
    if (ok) { cur.going = true; return { wx: nx.x - P.x, wz: nx.z - P.z }; }
    // warten: auf der aktuellen Plattform zur Mitte (oder Richtung Kante zur nächsten)
    const wx = (cur.wait?.x ?? cur.x) - P.x, wz = (cur.wait?.z ?? cur.z) - P.z;
    return Math.hypot(wx, wz) > 0.25 ? { wx, wz } : { wx: 0, wz: 0 };
  });
  return { ...res, reached: i, of: plats.length - 1, log: log.slice(-3) };
};
"""

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 1280, "height": 720})
    errs = []
    pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
    pg.on("console", lambda m: errs.append(m.type + ": " + m.text) if m.type in ("error", "warning") and not any(i in m.text for i in IGN) else None)
    js = pg.evaluate; wait = pg.wait_for_timeout
    fails = []
    def check(name, cond, info=''):
        print(("OK   " if cond else "FEHLT") + " " + name + ("  " + str(info) if info else ''), flush=True)
        if not cond: fails.append(name)
    def shot(n, clean=True):
        if not SHOTS: return
        if clean and js("__nr2.state") == 'panel': js("__nr2.closePanels()"); wait(400)
        pg.screenshot(path=f"test-shots/{n}.png")
    def talk_through(maxsteps=80):
        for _ in range(maxsteps):
            st = js("[__nr2.dialogue.active, !!__nr2.dialogue.resolveChoice]")
            if not st[0]: return
            if st[1]: js("(() => { const r = __nr2.dialogue.resolveChoice; __nr2.dialogue.resolveChoice = null; r(window.__pick || 0); })()")
            else: js("__nr2.dialogue.next(); __nr2.dialogue.next()")
            wait(100)
    def settle(ms=60000):
        quiet = 0
        for _ in range(ms // 300):
            st = js("[__nr2.state, __nr2.dialogue.active]")
            if st[1]: talk_through(); quiet = 0
            elif st[0] == 'cine': js("(() => { const c = __nr2.cameraRig.cine; if (c) c.t = c.dur - 0.02; })()"); quiet = 0
            elif st[0] == 'panel': js("__nr2.closePanels()"); quiet = 0
            elif st[0] == 'play': quiet += 1
            if quiet >= 4: return True
            wait(300)
        return False
    def place(x, z, yaw=0, y=None):
        js(f"(() => {{ const g = __nr2; g.player.place({x},{z},{yaw}); {'' if y is None else f'g.player.position.y = {y} + 0.05;'} g.player.vel.set(0,0,0); g.player.lastSafe.copy(g.player.position); g.cameraRig.yaw = {yaw}; }})()")
        wait(200)
    def use(prefix, exact=False):
        flt = f"i.id === '{prefix}'" if exact else f"i.id.startsWith('{prefix}')"
        r = js(f"""(() => {{ const P = __nr2.player.position; const ip = i => (i.posFn ? i.posFn() : i.pos);
          const c = __nr2.region.interactables.filter(i => {flt} && (!i.enabled || i.enabled())).sort((a, b) => ip(a).distanceTo(P) - ip(b).distanceTo(P));
          if (!c[0]) return 'nicht gefunden'; c[0].action(__nr2); return c[0].id; }})()""")
        wait(250)
        return r
    def near_interact(id):
        return js(f"(() => {{ const g = __nr2, P = g.player.position; const i = g.region.interactables.find(i => i.id === '{id}'); if (!i) return 'fehlt'; const q = i.posFn ? i.posFn() : i.pos; return {{ d: +Math.hypot(q.x - P.x, q.z - P.z).toFixed(2), dy: +(q.y - P.y).toFixed(2), en: !i.enabled || i.enabled(), r: i.radius }}; }})()")
    def q(id): return js(f"(() => {{ const s = __nr2.save.data.quests['{id}']; return s ? (s.done ? 'done' : __nr2.quests.def('{id}').steps[s.step].id) : null; }})()")
    def survey(id):
        sp = js(f"(() => {{ const s = __nr2.region.surveyPoints.find(s => s.id === '{id}'); return s ? {{ x: s.eye.x, y: s.eye.y, z: s.eye.z }} : null; }})()")
        if not sp: check('Vermessungspunkt ' + id, False, 'fehlt'); return
        place(sp['x'] + 0.6, sp['z'] + 0.6, 0, sp['y'] - 1.6); wait(200)
        use('survey_' + id); wait(800); js("__nr2.carto.debugComplete()"); wait(1800); settle(8000)
        check('Vermessen: ' + id, js(f"!!__nr2.region.save.surveyed['{id}']"))

    pg.goto("http://localhost:8000/index.html?debug&test")
    pg.wait_for_function("window.__ready === true", timeout=300000)
    js("localStorage.clear(); __nr2.settings.data.autoQuality=false; __nr2.settings.data.preset='hoch'; __nr2.applySettings()")
    js("(() => { " + SIM + " return 1; })()")
    # Regionen 1 bis 3 gelten als abgeschlossen
    js("""(() => { const S = __nr2.save.data; S.horn = true; S.introDone = true; S.tools.scope = true; S.tools.boat = true; S.tools.fork = true;
      for (const r of ['r1', 'r2', 'r3']) { S.shards[r] = S.shardsPlaced[r] = S.memories[r] = S.memoriesPlaced[r] = true; S.known[r] = true; }
      S.quests.hub_main = { step: 4, done: true }; for (const r of ['r1', 'r2', 'r3']) S.quests[r + '_main'] = { step: 8, done: true }; })()""")
    js("__nr2.save.write(); __nr2.startGame(false)")
    wait(3000); settle()
    check('Fährmann bietet die Papierwüste an', js("!!__nr2.save.data.shardsPlaced.r3"))
    js("__nr2.travel('r4')")
    for _ in range(160):
        if js("__nr2.region && __nr2.region.id") == 'r4' and js("__nr2.state") in ('cine', 'dialog', 'play'): break
        wait(500)
    wait(2500); shot("p4_01_arrival")
    settle()
    check('Region 4 geladen', js("__nr2.region.id") == 'r4')
    check('Hauptaufgabe gestartet', q('r4_main') == 'arrive', q('r4_main'))
    print('Leistung Steg:', js("[__nr2.pipeline.stats.draws, Math.round(__nr2.pipeline.stats.tris/1000)+'k']"), flush=True)
    SP = "(id => __nr2.region.printSpots.find(s => s.id === id))"
    def stamp(id, kind):
        return js(f"(() => {{ const R = __nr2.region; return __nr2.stamps.stampWith(R, {SP}('{id}'), '{kind}'); }})()")
    def finish_anim(): js("__sim(1.8, () => ({ wx: 0, wz: 0 }))")

    # ---------------- Landvermesser: Stempelsatz und Übungslaterne ----------------
    gp = js("(() => { const p = __nr2.region.geist.pos; return { x: p.x, z: p.z }; })()")
    place(gp['x'], gp['z'] - 1.8, 0)
    use('npc_geist', True); settle()
    check('Stempelsatz erhalten', js("!!__nr2.save.data.tools.stamp"))
    check('Tinte voll (3)', js("__nr2.stamps.ink()") == 3, js("__nr2.stamps.ink()"))
    check('Werkzeug gewählt: Stempelsatz', js("__nr2.currentTool()") == 'stamp')
    check('Schritt Übungslaterne', q('r4_main') == 'geist', q('r4_main'))
    sp = js(f"(() => {{ const s = {SP}('lager'); return {{ x: s.x, z: s.z, y: s.y }}; }})()")
    place(sp['x'], sp['z'] + 0.5, 3.14)
    check('Druckstelle in Reichweite', js("(() => { const s = __nr2.stamps.spotNear(__nr2.region, __nr2.player.position); return s && s.id; })()") == 'lager')
    stamp('lager', 'lantern'); finish_anim(); settle()
    check('Laterne gedruckt', js("__nr2.region.save.prints.lager") == 'lantern')
    check('Tinte 2 nach dem Druck', js("__nr2.stamps.ink()") == 2, js("__nr2.stamps.ink()"))
    check('Schritt Atlas-Turm', q('r4_main') == 'tower', q('r4_main'))
    check('Feldbuch im Zelt sichtbar', js("(() => { const i = __nr2.region.interactables.find(i => i.id === 'item_r4f1'); return !i.enabled || i.enabled(); })()"))
    shot("p4_02_camp")
    # Fehldruck: Brücke an falscher Stelle
    stamp('canyon_B6', 'bridge'); wait(300)
    check('Fehldruck an B6 zerfällt', not js("__nr2.region.save.prints.canyon_B6") and js("__nr2.stamps.ink()") == 1, js("__nr2.stamps.ink()"))
    use('ink_camp', True) if False else None
    ip = js("(() => { const i = __nr2.region.interactables.find(i => i.id === 'ink_camp'); return { x: i.pos.x, z: i.pos.z }; })()")
    place(ip['x'] + 1.2, ip['z'], 0); use('ink_camp', True); wait(300)
    check('Tinte am Fass aufgefüllt', js("__nr2.stamps.ink()") == 3, js("__nr2.stamps.ink()"))

    # ---------------- Atlas-Turm: Bücherstufen hinauf, Treppe stempeln, vermessen ----------------
    L = js("(() => { const R = __nr2.region, T = R.layout.tower; return { lx: T.ledge.x, lz: T.ledge.z, tx: T.x, tz: T.z, ledge: R.ledgeTop, top: R.towerTop }; })()")
    place(L['lx'] + 11, L['lz'], -1.57)
    res = js(f"""(() => {{ const P = __nr2.player.position; let lastX = P.x, still = 0;
      return __sim(14, () => {{ if (__nr2.player.onGround && P.y > {L['ledge']} - 0.2 && Math.abs(P.x - {L['lx']}) < 1.5) return {{ done: true }};
        const mv = Math.abs(P.x - lastX) < 0.02; still = mv ? still + 1 : 0; lastX = P.x;
        return {{ wx: {L['lx']} - P.x, wz: {L['lz']} - P.z, jump: still > 2 }}; }}); }})()""")
    check('Bücherstufen hinauf auf den Stapel', abs(js("__nr2.player.position.y") - L['ledge']) < 0.4, [res, js("__nr2.player.position.y"), L['ledge']])
    place(L['lx'], L['lz'], -1.57, L['ledge'])
    stamp('turm', 'stairs'); finish_anim(); settle()
    check('Treppe gedruckt', js("__nr2.region.save.prints.turm") == 'stairs')
    check('Schritt Vermessen', q('r4_main') == 'read', q('r4_main'))
    res = js(f"""(() => {{ const P = __nr2.player.position;
      return __sim(12, () => P.y > {L['top']} - 0.2 && Math.abs(P.x - {L['tx']}) < 2 ? {{ done: true }} : {{ wx: {L['tx']} - P.x, wz: {L['tz']} - P.z }}); }})()""")
    check('Über die Treppe auf den Atlas-Turm', abs(js("__nr2.player.position.y") - L['top']) < 0.4 and not res['inked'], [res, L['top']])
    shot("p4_03_tower")
    survey('atlas')
    check('Schritt Brücke', q('r4_main') == 'bridge', q('r4_main'))
    js("__nr2.horn()"); wait(3500); settle(8000)
    check('Muschelhorn vom Turm', js("(() => { const P = __nr2.player.position, S = __nr2.region.pier.start; return Math.hypot(P.x - S.x, P.z - S.z); })()") < 12)

    # ---------------- Brücke an E6 und hinüber ----------------
    e6 = js(f"(() => {{ const s = {SP}('canyon_E6'); return {{ x: s.x, z: s.z, y: s.y, tz: s.allow.bridge.to[2] }}; }})()")
    place(e6['x'], e6['z'] + 1, 3.14)
    stamp('canyon_E6', 'bridge'); finish_anim(); settle()
    check('Brücke an E6 gedruckt', js("__nr2.region.save.prints.canyon_E6") == 'bridge')
    check('Schritt Nadelfeld', q('r4_main') == 'needles', q('r4_main'))
    res = js(f"""(() => {{ const P = __nr2.player.position;
      return __sim(16, () => P.z < {e6['tz']} - 2 ? {{ done: true }} : {{ wx: {e6['x']} - P.x, wz: -1 }}); }})()""")
    check('Über die Brücke auf die Nordseite', js("__nr2.player.position.z") < e6['tz'] and not res['inked'], res)
    shot("p4_04_bridge")
    # Lady starten (Nordseite) – führen wir später zum Steg
    ld = js("(() => { const p = __nr2.region.lady.pos; return { x: p.x, z: p.z }; })()")
    place(ld['x'] + 1.5, ld['z'], -1.57); use('npc_dame', True); settle()
    check('Alte Dame folgt', js("!!__nr2.region.lady.follow"))
    js("__nr2.region.lady.follow = null; __nr2.region.lady.trail = []")    # erst einmal stehen lassen

    # ---------------- Nadelfeld: alle Nadeln in einer Linie ----------------
    N = js("(() => { const N = __nr2.region.layout.needles; return N; })()")
    import math
    dx, dz = N['dir']; l = math.hypot(dx, dz); dx /= l; dz /= l
    mid = [N['p0'][0] + dx * 20 + 18 * dz, N['p0'][1] + dz * 20 - 18 * dx]
    place(mid[0], mid[1], 0)
    js("__sim(3, () => ({ wx: 0, wz: 0 }))")
    check('Abseits der Linie: kein Tor', not js("!!__nr2.region.save.gate"), js("__nr2.region.needleInfo.dev"))
    gx, gz = N['p0'][0] + dx * 46, N['p0'][1] + dz * 46
    place(gx, gz, 0)
    js("__sim(4, () => ({ wx: 0, wz: 0 }))")
    check('Nadeln in einer Linie: Tor im Sand offen', js("!!__nr2.region.save.gate"), js("__nr2.region.needleInfo.dev"))
    check('Schritt Karawane', q('r4_main') == 'caravan', q('r4_main'))
    shot("p4_05_needles")

    # ---------------- Karawane einholen ----------------
    bw = js("(() => { const i = __nr2.region.interactables.find(i => i.id === 'bell_west'); return { x: i.pos.x, z: i.pos.z }; })()")
    place(bw['x'] + 1.5, bw['z'] + 0.5, 1.57)
    use('bell_west', True); wait(200)
    res = js("""(() => { const R = __nr2.region, C = R.caravan, P = __nr2.player.position, pl = __nr2.player; let on = 0;
      return __sim(70, () => {
        const rear = C.tables[0];
        if (pl.groundCol === rear.col || C.tables.some(t => t.col === pl.groundCol)) { on++; if (C.dir === 0 && R.save.caravan === 1) return { done: true }; return { wx: 0, wz: 0 }; }
        const tx = rear.col.x, tz = rear.col.z, d = Math.hypot(tx - P.x, tz - P.z);
        return { wx: tx - P.x, wz: tz - P.z, run: true, jump: d < 1.6 && pl.onGround };
      }); })()""")
    check('Auf die Karawane gesprungen und mitgereist', js("__nr2.region.save.caravan") == 1 and not res['inked'], res)
    shot("p4_06_caravan")
    O = js("(() => __nr2.region.layout.oasis)()")
    res = js(f"""(() => {{ const P = __nr2.player.position; return __sim(12, () => Math.hypot(P.x - {O['x']}, P.z - {O['z']}) < 22 ? {{ done: true }} : {{ wx: {O['x']} - P.x, wz: {O['z']} - P.z }}); }})()""")
    check('In der Oase angekommen', js(f"Math.hypot(__nr2.player.position.x - {O['x']}, __nr2.player.position.z - {O['z']})") < 25 and not res['inked'], res)
    settle()
    check('Schritt Druckerei', q('r4_main') == 'press', q('r4_main'))

    # ---------------- Druckerei: die Insel, die es nicht gibt ----------------
    pr = js("(() => { const p = __nr2.region.printer.pos; return { x: p.x, z: p.z, y: p.y }; })()")
    place(pr['x'] - 1.4, pr['z'] + 0.8, 1.57, pr['y'])
    use('npc_druckerin', True); settle()
    check('Druckerin gesprochen', js("!!__nr2.save.data.met.druckerin"))
    js("__nr2.save.data.ink = 0")
    pond = js("(() => { const i = __nr2.region.interactables.find(i => i.id === 'ink_pond'); return { x: i.pos.x, z: i.pos.z }; })()")
    place(pond['x'] - 1.2, pond['z'], 1.57); use('ink_pond', True); wait(300)
    check('Tinte am Teich geschöpft', js("__nr2.stamps.ink()") == 3)
    ms = js(f"(() => {{ const s = {SP}('seekarte'); return {{ x: s.x, z: s.z, y: s.y }}; }})()")
    place(ms['x'], ms['z'] + 0.6, 3.14, ms['y'])
    stamp('seekarte', 'bridge'); wait(300)
    check('Brücke auf der Seekarte: Fehldruck', not js("__nr2.region.save.prints.seekarte"))
    stamp('seekarte', 'lantern'); wait(500)
    js("(() => { const c = __nr2.cameraRig.cine; if (c) c.t = c.dur - 0.05; })()"); wait(800); settle()
    check('Kernerinnerung erhalten', js("!!__nr2.save.data.memories.r4"))
    check('Lichtscherbe erhalten', js("!!__nr2.save.data.shards.r4"))
    check('Schritt Heimweg', q('r4_main') == 'home', q('r4_main'))
    shot("p4_07_press")

    # ---------------- Abkürzung über den Treibsand, Treibsand-Test ----------------
    js("__nr2.save.data.ink = 3")
    ab = js(f"(() => {{ const s = {SP}('abkuerzung'); return {{ x: s.x, z: s.z, y: s.y, tz: s.allow.bridge.to[2] }}; }})()")
    place(ab['x'], ab['z'] - 1, 0)
    stamp('abkuerzung', 'bridge'); finish_anim()
    check('Abkürzung gedruckt', js("__nr2.region.save.prints.abkuerzung") == 'bridge')
    res = js(f"""(() => {{ const P = __nr2.player.position; return __sim(16, () => P.z > {ab['tz']} + 1 ? {{ done: true }} : {{ wx: {ab['x']} - P.x, wz: 1 }}); }})()""")
    check('Über die Abkürzung, ohne einzusinken', js("__nr2.player.position.z") > ab['tz'] and not js("__nr2.player.frozen"), [res, js("[__nr2.player.position.x, __nr2.player.position.y, __nr2.player.position.z]")])
    # absichtlich in den Treibsand
    place(O['x'] - 60, O['z'], 0)
    js("__sim(2, () => ({ wx: 0, wz: 0 }))"); wait(2500)
    pz = js("(() => { const P = __nr2.player.position; return [P.x, P.z, __nr2.region.inBand(P.x, P.z)]; })()")
    check('Treibsand setzt zurück an festen Boden', not pz[2], pz)

    # ---------------- Kamel zur Oase führen ----------------
    cm = js("(() => { const p = __nr2.region.camel.pos; return { x: p.x, z: p.z }; })()")
    place(cm['x'] + 2, cm['z'], -1.57); use('npc_kamel', True); settle()
    check('Kamel folgt', js("!!__nr2.region.camel.follow"))
    route = js("(() => { const R = __nr2.region; return [...R.shades.slice(0, 3).map(s => [s.x, s.z]), [R.layout.oasis.x - 4, R.layout.oasis.z + 10]]; })()")
    route = [[route[0][0], route[0][1]], [route[1][0], route[1][1]], [110, 0], [110, -36], [route[2][0], route[2][1]], route[3]]
    res = js(f"""(() => {{ const R = __nr2.region, P = __nr2.player.position, pts = {route}; let i = 0, wait = 0;
      return __sim(160, () => {{
        if (__nr2.quests.done('r4_camel')) return {{ done: true }};
        if (!R.camel.follow) return {{ done: true }};
        const c = R.camel.pos, dc = Math.hypot(c.x - P.x, c.z - P.z);
        if (wait > 0) {{ wait -= 1 / 30; return {{ wx: 0, wz: 0 }}; }}
        if (dc > 5) return {{ wx: 0, wz: 0 }};
        const t = pts[Math.min(i, pts.length - 1)], d = Math.hypot(t[0] - P.x, t[1] - P.z);
        if (d < 1.5) {{ if (i < pts.length - 1 && i !== 2 && i !== 3) wait = 4.5; i++; return {{ wx: 0, wz: 0 }}; }}
        return {{ wx: t[0] - P.x, wz: t[1] - P.z }};
      }}); }})()""")
    settle()
    check('Kamel an der Oase', q('r4_camel') == 'done', [res, js("__nr2.region.camelState.fold"), js("[__nr2.region.camel.pos.x, __nr2.region.camel.pos.z]")])

    # ---------------- Druckfehler, Fehlerteufel ----------------
    er = js("__nr2.region.errata.map(e => ({ id: e.id, x: e.x, z: e.z, y: e.y }))")
    for e in er:
        place(e['x'] + 1.8, e['z'], 0); use('errata_' + e['id'], True); wait(150)
    check('Fünf Druckfehler angestrichen', js("Object.keys(__nr2.region.save.errata).length") == 5)
    dv = js("(() => { const p = __nr2.region.devil.pos; return { x: p.x, z: p.z }; })()")
    place(dv['x'], dv['z'] - 1.8, 0); use('npc_fehlerteufel', True); settle()
    check('Fehlerteufel: Aufgabe erledigt', q('r4_errata') == 'done', q('r4_errata'))
    check('Achter Brief', js("!!__nr2.save.data.letters.r4l2"))

    # ---------------- Alte Dame zum Steg ----------------
    js("__nr2.closePanels(); __nr2.state = 'play'; __nr2.region.lady.follow = true; __nr2.region.lady.trail = []")
    ps = js("(() => { const s = __nr2.region.pier.start; return { x: s.x, z: s.z }; })()")
    place(ps['x'], ps['z'] - 3, 0); js("__nr2.state = 'play'; __sim(8, () => __nr2.quests.done('r4_lady') ? { done: true } : { wx: 0, wz: 0 })"); wait(800); settle()
    check('Alte Dame am Steg', q('r4_lady') == 'done', [q('r4_lady'), js("(() => { const R = __nr2.region, l = R.lady; return [l.pos.x, l.pos.z, !!l.follow, l.hidden, __nr2.state, R.pier.start.x, R.pier.start.z, __nr2.player.position.x, __nr2.player.position.z]; })()")])

    # ---------------- Nische im Canyon: Laterne, Spur; Abstieg-Treppe ----------------
    ni = js(f"(() => {{ const s = {SP}('nische'); return {{ x: s.x, z: s.z, y: s.y }}; }})()")
    place(ni['x'], ni['z'] + 0.6, 3.14, ni['y'])
    js("__nr2.save.data.ink = 3"); stamp('nische', 'lantern'); finish_anim()
    check('Laterne in der Nische', js("__nr2.region.save.prints.nische") == 'lantern')
    ab = js(f"(() => {{ const s = {SP}('abstieg'); return {{ x: s.x, z: s.z, y: s.y, to: s.allow.stairs.to }}; }})()")
    place(ab['x'], ab['z'] - 0.6, 0, ab['y'])
    stamp('abstieg', 'stairs'); finish_anim()
    res = js(f"""(() => {{ const P = __nr2.player.position, t = {ab['to']}; return __sim(14, () => P.y > t[1] - 0.3 && __nr2.player.onGround ? {{ done: true }} : {{ wx: t[0] - P.x, wz: t[2] + 2 - P.z }}); }})()""")
    check('Treppe aus dem Canyon hinauf', js("__nr2.player.position.y") > ab['to'][1] - 0.4, res)
    ink0 = js("__nr2.stamps.ink()")
    js(f"__nr2.stamps.wash(__nr2.region, {SP}('abstieg'))"); wait(300)
    check('Abdruck abgewaschen, Tinte zurück', js("__nr2.stamps.ink()") == ink0 + 1 and not js("__nr2.region.save.prints.abstieg"))

    # ---------------- Vermessung: Große Nadel (Rampe), Letternturm (Leiter) ----------------
    bn = js("(() => { const B = __nr2.region.layout.bigNeedle; return { x: B.x, z: B.z, top: __nr2.region.bigNeedleTop }; })()")
    place(bn['x'] + 15.5, bn['z'], -1.57)
    res = js(f"""(() => {{ const P = __nr2.player.position; return __sim(12, () => P.y > {bn['top']} - 0.3 ? {{ done: true }} : {{ wx: {bn['x']} - P.x, wz: {bn['z']} - P.z }}); }})()""")
    check('Über die gefallene Nadel auf den Sockel', js("__nr2.player.position.y") > bn['top'] - 0.4, res)
    survey('nadel')
    wt = js("(() => { const W = __nr2.region.layout.waterTower; return { x: W.x, z: W.z }; })()")
    place(wt['x'], wt['z'] + 4.2, 3.14)
    use('ladder_up_', False)
    for _ in range(80):
        wait(500)
        if not js("!!__nr2.climbTick"): break
    settle()
    check('Leiter auf den Letternturm', js("__nr2.player.position.y") > js("__nr2.region.waterTop") - 0.5, js("__nr2.player.position.y"))
    survey('lettern')
    check('Kartensiegel', js("!!__nr2.region.save.seal"), js("__nr2.region.save.surveyed"))

    # ---------------- Sammeln ----------------
    items = js("__nr2.region.interactables.filter(i => (i.id.startsWith('item_r4f') || i.id.startsWith('sand_') || i.id === 'item_trace_r4' || i.id === 'item_r4l1') && (!i.enabled || i.enabled())).map(i => ({ id: i.id, x: i.pos.x, y: i.pos.y, z: i.pos.z }))")
    for it in items:
        place(it['x'] + 0.4, it['z'], 0, it['y'] - 0.3)
        use(it['id'], True); settle(4000)
    nf = js("Object.keys(__nr2.region.save.finds).length")
    check('Zwölf Fundstücke', nf == 12, [nf, [i['id'] for i in items]])
    check('Schlafsand eingesammelt', js("Object.keys(__nr2.region.save.sand).length") >= 14, js("Object.keys(__nr2.region.save.sand).length"))
    check('Nachtrand-Spur (Briefbogen)', js("!!__nr2.save.data.traces.r4"))
    check('Siebter Brief', js("!!__nr2.save.data.letters.r4l1"))

    # ---------------- Muschelhorn aus der Oase, Heimweg ----------------
    place(O['x'], O['z'] + 10, 0)
    js("__nr2.horn()"); wait(3500); settle(8000)
    check('Muschelhorn aus der Oase', js("(() => { const P = __nr2.player.position, S = __nr2.region.pier.start; return Math.hypot(P.x - S.x, P.z - S.z); })()") < 12)
    js("__nr2.travel('hub')")
    for _ in range(160):
        if js("__nr2.region && __nr2.region.id") == 'hub' and js("__nr2.state") in ('play', 'dialog', 'cine'): break
        wait(500)
    settle()
    js("__nr2.placeShards()"); wait(1500); settle()
    check('Scherbe im Leuchtturm', js("!!__nr2.save.data.shardsPlaced.r4"))
    check('Hauptaufgabe erledigt', q('r4_main') == 'done', q('r4_main'))
    use('vitrine_r4', True); wait(800)
    js("(() => { const c = __nr2.cameraRig.cine; if (c) c.t = c.dur - 0.05; })()"); settle()
    check('Erinnerung im Archiv', js("!!__nr2.save.data.memoriesPlaced.r4"))
    shot("p4_08_vitrine")

    # ---------------- Leuchtturm-Insel: Druckstelle am Fels, Ausbauten, Hinweise ----------------
    js("__nr2.save.data.ink = 3")
    mf = js(f"(() => {{ const s = {SP}('moewenfels'); return {{ x: s.x, z: s.z, y: s.y, to: s.allow.stairs.to }}; }})()")
    place(mf['x'], mf['z'], -1.57, mf['y'])
    stamp('moewenfels', 'stairs'); finish_anim()
    res = js(f"""(() => {{ const P = __nr2.player.position, t = {mf['to']}; return __sim(14, () => P.y > t[1] - 0.3 ? {{ done: true }} : {{ wx: t[0] - P.x - 0.6, wz: t[2] - P.z }}); }})()""")
    check('Treppe auf den Möwenfels', js("__nr2.player.position.y") > mf['to'][1] - 0.4, res)
    shh = js("(() => { const i = __nr2.region.interactables.find(i => i.id === 'item_sheet_hub'); return { x: i.pos.x, z: i.pos.z }; })()")
    js(f"""__sim(4, () => {{ const P = __nr2.player.position; return Math.hypot({shh['x']} - P.x, {shh['z']} - P.z) < 0.8 ? {{ done: true }} : {{ wx: {shh['x']} - P.x, wz: {shh['z']} - P.z }}; }})""")
    if js(f"Math.hypot({shh['x']} - __nr2.player.position.x, {shh['z']} - __nr2.player.position.z)") < 1.6: use('item_sheet_hub', True); settle(3000)
    check('Kartenblatt der Leuchtturm-Insel', js("!!__nr2.save.data.sheets.hub"))
    sand0 = js("__nr2.save.data.sand")
    js("__nr2.save.data.sand += 200")
    ok = js("__nr2.buyUpgrade('inkwell')") and js("__nr2.buyUpgrade('lens')") and js("__nr2.buyUpgrade('chimes')")
    check('Ausbauten gekauft und gebaut', ok and js("!!__nr2.region.upg.inkwell && !!__nr2.region.upg.chimes"))
    check('Tintenbrunnen: vier Tropfen', js("__nr2.stamps.max()") == 4)
    check('Ausbau zu teuer wird abgelehnt', not js("(() => { __nr2.save.data.sand = 0; return __nr2.buyUpgrade('signal'); })()"))
    js(f"__nr2.save.data.sand = {sand0}")
    js("__nr2.save.data.constellations.r3 = true")
    s1 = js("__nr2.save.data.sand")
    ch = js("(() => { const i = __nr2.region.interactables.find(i => i.id === 'chimes'); return { x: i.pos.x, z: i.pos.z }; })()")
    place(ch['x'], ch['z'] + 1.6, 3.14); use('chimes', True); wait(400)
    check('Glockenspiel: neues Lied bringt Schlafsand', js("__nr2.save.data.sand") > s1)
    js("__nr2.openMapTable()"); wait(300)
    js("__nr2.menus.showMapTable('hinweise')"); wait(200)
    js("__nr2.menus.showMapTable('ausbau')"); wait(200)
    js("__nr2.menus.showMapTable('inseln')"); wait(200)
    shot("p4_09_maptable", clean=False)
    js("__nr2.closePanels()")
    # Hinweise: eine Stufe aufdecken und gespeichert behalten
    js("__nr2.quests.start('r4_camel', true); __nr2.save.data.quests.r4_camel.done = false")
    js("__nr2.menus.showMapTable('hinweise')"); wait(200)
    js("(() => { const b = __nr2.menus.journal.querySelector('[data-h]'); if (b) b.click(); })()"); wait(200)
    check('Hinweisstufe bleibt aufgedeckt', js("Object.values(__nr2.save.data.hints || {}).some(v => v >= 1)"), js("__nr2.save.data.hints"))
    js("__nr2.closePanels()")

    # ---------------- Druckstellen in früheren Regionen ----------------
    for rid, sid, kind in [('r1', 'heuschober', 'stairs'), ('r2', 'kaiinsel', 'bridge'), ('r3', 'seeinsel', 'bridge')]:
        js(f"window.__lr = 0; __nr2.loadRegion('{rid}', {{ silent: true }}).then(() => {{ window.__lr = 1; }})")
        pg.wait_for_function("window.__lr === 1", timeout=300000)
        js("__nr2.state = 'play'"); wait(400)
        js("__nr2.save.data.ink = 3")
        p0 = js(f"(() => {{ const s = {SP}('{sid}'); return s ? {{ x: s.x, z: s.z, y: s.y, to: s.allow['{kind}'].to }} : null; }})()")
        if not p0: check(f'Druckstelle {rid}', False, 'fehlt'); continue
        place(p0['x'], p0['z'], 0, p0['y'])
        stamp(sid, kind); finish_anim()
        t = p0['to']
        res = js(f"""(() => {{ const P = __nr2.player.position, t = {t}; let n = 0;
          return __sim(18, () => {{ const d = Math.hypot(t[0] - P.x, t[2] - P.z); if (d < 0.5) n++; if (n > 10) return {{ done: true }}; return {{ wx: t[0] - P.x, wz: t[2] - P.z }}; }}); }})()""")
        sh = js(f"(() => {{ const i = __nr2.region.interactables.find(i => i.id === 'item_sheet_{rid}'); return {{ x: i.pos.x, y: i.pos.y, z: i.pos.z }}; }})()")
        res2 = js(f"""(() => {{ const P = __nr2.player.position; return __sim(6, () => Math.hypot({sh['x']} - P.x, {sh['z']} - P.z) < 0.9 ? {{ done: true }} : {{ wx: {sh['x']} - P.x, wz: {sh['z']} - P.z }}); }})()""")
        dist = js(f"Math.hypot({sh['x']} - __nr2.player.position.x, {sh['z']} - __nr2.player.position.z)")
        if dist < 1.6: use(f'item_sheet_{rid}', True); settle(3000)
        check(f'Kartenblatt in {rid} über die gedruckte {kind}', dist < 1.6 and js(f"!!__nr2.save.data.sheets.{rid}"), [res, res2, js("[__nr2.player.position.x, __nr2.player.position.y, __nr2.player.position.z]"), sh])
        shot(f"p4_10_{rid}")

    real = [e for e in errs if 'PAGEERROR' in e or 'error' in e.lower()]
    check('Keine Skriptfehler', not real, real[:5])
    print('\nERGEBNIS:', 'alles bestanden' if not fails else f'{len(fails)} offen: ' + ', '.join(fails), flush=True)
    b.close()
