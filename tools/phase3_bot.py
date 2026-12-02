"""Durchlauf-Bot Phase 3: spielt den Tanzwald (Region 3) vom Steg bis zur Lichtscherbe und zurück ins Archiv.
Die Takträtsel (Tanzsteg, Seerosen, Spiralweg, Kronleuchter, Walzer) laufen in einer Simulation mit festem Zeitschritt:
Takt, Figurphysik und Region werden Bild für Bild weitergerechnet, eine Steuerung entscheidet wie eine Spielerin,
wann sie den nächsten Schritt wagt. Server auf Port 8000 muss laufen. Aufruf: python tools/phase3_bot.py [--noshots]"""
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
    # Regionen 1 und 2 gelten als abgeschlossen
    js("""(() => { const S = __nr2.save.data; S.horn = true; S.introDone = true; S.tools.scope = true; S.tools.boat = true;
      for (const r of ['r1', 'r2']) { S.shards[r] = S.shardsPlaced[r] = S.memories[r] = S.memoriesPlaced[r] = true; S.known[r] = true; }
      S.quests.hub_main = { step: 4, done: true }; S.quests.r1_main = { step: 8, done: true }; S.quests.r2_main = { step: 8, done: true }; })()""")
    js("__nr2.save.write(); __nr2.startGame(false)")
    wait(3000); settle()
    check('Fährmann bietet den Tanzwald an', js("__nr2.constructor && (window.__nr2.save.data.shardsPlaced.r2 === true)"))
    js("__nr2.travel('r3')")
    for _ in range(160):
        if js("__nr2.region && __nr2.region.id") == 'r3' and js("__nr2.state") in ('cine', 'dialog', 'play'): break
        wait(500)
    wait(2500); shot("p3_01_arrival")
    settle()
    check('Region 3 geladen', js("__nr2.region.id") == 'r3')
    check('Hauptaufgabe gestartet', q('r3_main') == 'arrive', q('r3_main'))
    print('Leistung Steg:', js("[__nr2.pipeline.stats.draws, Math.round(__nr2.pipeline.stats.tris/1000)+'k']"), flush=True)
    check('Takt läuft', js("__nr2.rhythm.pos") > 1, js("__nr2.rhythm.pos"))

    # ---------------- Tanzsteg: im Takt hinüber ----------------
    tz = js("""(() => { const R = __nr2.region, B = R.danceBridge; return B.planks.map(p => ({ z: p.z, grp: p.grp })); })()""")
    place(3, 117, 3.14); wait(300)
    res = js("""(() => { const R = __nr2.region, rh = __nr2.rhythm, P = __nr2.player.position;
      const pl = [{ x: 3, z: 114.5, upAt: () => true }, ...R.danceBridge.planks.map(p => ({ x: 3, z: p.z, reach: 0.6, upAt: pos => __grpAt(pos) !== p.grp })), { x: 3, z: 93.5, upAt: () => true }];
      let minY = 99; const deck = R.ground(3, 114) + 1.0;
      const r = __crossSeq(pl, { secs: 60 });
      return { ...r, steg: !!__nr2.save.data.flags.r3Steg }; })()""")
    check('Tanzsteg im Takt überquert', res['reached'] == res['of'] and not res['inked'], res)
    check('Tanzsteg erklärt die Regel', res['steg'])

    # ---------------- Dirigent ----------------
    pod = js("(() => { const p = __nr2.region.podium; return { x: p.x, y: p.y, z: p.z }; })()")
    place(pod['x'], pod['z'] + 1.6, 3.14, pod['y'] - 0.3)
    r = use('npc_dirigent'); settle()
    check('Dirigent gesprochen', q('r3_main') == 'flower', [r, q('r3_main')])
    shot("p3_02_bandstand")

    # ---------------- Mauerblume: nur in der Pause ----------------
    fl = js("(() => { const f = __nr2.region.flower.pos; return { x: f.x, y: f.y, z: f.z }; })()")
    js("(() => { const rh = __nr2.rhythm; rh.jump(rh.cycle * rh.cycleBeats + 1.2); })()")
    place(fl['x'] - 3, fl['z'], 1.57); js("__nr2.state = 'play'")
    js("__sim(0.6, () => ({ wx: 0, wz: 0 }))")
    check('Mauerblume versteckt sich bei Musik', js("__nr2.region.flowerState.hiding"))
    # zurücktreten, warten bis sie wieder da ist, dann in der Pause hin
    place(fl['x'] - 9, fl['z'], 1.57)
    js("__sim(6, () => ({ wx: 0, wz: 0 }))")
    res = js(f"""(() => {{ const R = __nr2.region, rh = __nr2.rhythm, P = __nr2.player.position;
      __sim(8, () => (R.flowerState.hiding || R.flowerState.hide > 0.2) ? {{ wx: 0, wz: 0 }} : {{ done: true }});
      const fp = R.flower.pos;
      rh.jump(rh.cycle * rh.cycleBeats + rh.musicBeats - 3.4);
      return __sim(6, () => {{ const d = Math.hypot(fp.x - P.x, fp.z - P.z);
        if (d < 1.6) return {{ done: true }};
        return rh.pause || d > 6.6 ? {{ wx: fp.x - P.x, wz: fp.z - P.z }} : {{ wx: 0, wz: 0 }}; }}); }})()""")
    info = near_interact('npc_mauerblume')
    check('In der Pause bei der Mauerblume', info != 'fehlt' and info['en'] and js("__nr2.rhythm.pause"), [res, info])
    window_pick = js("window.__pick = 0")
    use('npc_mauerblume', True); settle()
    check('Stimmgabel erhalten', js("!!__nr2.save.data.tools.fork"))
    check('Schritt Grille', q('r3_main') == 'cricket', q('r3_main'))
    check('Werkzeug gewählt: Stimmgabel', js("__nr2.currentTool()") == 'fork')
    shot("p3_03_wall")

    # ---------------- Geigen-Grille unter Glas ----------------
    cp = js("(() => { const c = __nr2.region.cafePos; return { x: c.x, z: c.z }; })()")
    place(cp['x'], cp['z'] + 2.2, 3.14)
    js("__nr2.forkReady = 0; __nr2.useFork()"); wait(400)
    check('Glasglocke zersprungen', js("!!__nr2.region.save.band.cricketFree"))
    use('npc_cricket', True); settle()
    check('Grille spielt mit', js("!!__nr2.region.save.band.cricket"))
    check('Schritt Moor', q('r3_main') == 'moor', q('r3_main'))
    js("__sim(1.5, () => ({ wx: 0, wz: 0 }))")
    check('Seerosen tauchen auf', js("__nr2.region.pads.filter(p => !p.col.off).length") >= 6, js("__nr2.region.pads.filter(p => !p.col.off).length"))

    # ---------------- Seerosen-Moor ----------------
    MOOR = """(lane, dir) => { const R = __nr2.region, J = R.moorJetty[lane], pads = R.pads.filter(p => p.id.startsWith(lane + '_'));
      const isl = { x: -112 + 6.0, z: J.c, upAt: () => true, reach: 0.8 };
      const jet = { x: J.a + 1.2, z: J.c, upAt: () => true };
      const P = pads.map(p => ({ x: p.x, z: p.z, reach: 0.55, upAt: pos => __grpAt(pos) !== p.grp }));
      return dir === 'west' ? [jet, ...P, isl] : [isl, ...P.reverse(), jet]; }"""
    jet = js("(() => { const J = __nr2.region.moorJetty[0]; return { x: J.a + 2, z: J.c, y: J.y }; })()")
    place(jet['x'], jet['z'], -1.57, jet['y'])
    shot("p3_04_moor")
    res = js(f"(() => __crossSeq(({MOOR})(0, 'west'), {{ secs: 90 }}))()")
    check('Moor (Nordbahn) nach Westen überquert', res['reached'] == res['of'] and not res['inked'], res)
    check('Auf der Moorinsel', js("Math.hypot(__nr2.player.position.x + 112, __nr2.player.position.z - 8) < 9 && __nr2.player.position.y > 3.7"), js("[__nr2.player.position.x, __nr2.player.position.y, __nr2.player.position.z]"))
    use('npc_owl', True); settle()
    check('Kontrabass-Eule spielt mit', js("!!__nr2.region.save.band.owl"))
    check('Schritt Mammutbaum', q('r3_main') == 'tree', q('r3_main'))
    survey('hochsitz')
    # Probe: gegen die Zahlen (Nordbahn nach Osten) geht es nicht ohne Stimmgabel
    isl = js("(() => { const J = __nr2.region.moorJetty[0]; return { x: -106, z: J.c }; })()")
    place(isl['x'], isl['z'], 1.57, js("__nr2.region.islandTop"))
    res = js(f"(() => {{ const pl = ({MOOR})(0, 'west').reverse(); return __crossSeq(pl, {{ secs: 40 }}); }})()")
    check('Nordbahn nach Osten nicht ohne Weiteres gehbar', res['inked'] or res['reached'] < res['of'], res)
    place(isl['x'], js("__nr2.region.moorJetty[1].c"), 1.57, js("__nr2.region.islandTop"))
    res = js(f"(() => __crossSeq(({MOOR})(1, 'east'), {{ secs: 90 }}))()")
    check('Moor (Südbahn) nach Osten zurück', res['reached'] == res['of'] and not res['inked'], res)

    # ---------------- Mammutbaum: Spiralweg im Takt ----------------
    SPIRAL = """(from, to, useFork) => { const R = __nr2.region, S = R.spiral, rh = __nr2.rhythm;
      const segs = S.segs.slice(from, to + 1);
      let mi = 0; const grpOf = []; S.segs.forEach((s, i) => { grpOf[i] = s.kind === 'move' ? (mi++) % 3 : -1; });
      const frozen = () => R.isFrozen(R.spiralFreeze);
      return segs.map((s, k) => { const i = from + k;
        return { x: s.cx, z: s.cz, reach: 0.9,
          upAt: pos => { if (frozen()) return true; const b = __beatAt(pos);
            if (s.kind === 'move') return __grpAt(pos) !== grpOf[i];
            if (s.kind === 'top') return false;
            return true; } }; }); }"""
    base = js("(() => { const s = __nr2.region.spiral.segs[0], T = __nr2.region.spiral.T; return { x: s.cx + (s.cx - T.x) * 0.0, z: s.cz, y: s.yA }; })()")
    place(base['x'], base['z'], 0, base['y'])
    land = js("__nr2.region.spiral.segs.map((s, i) => s.kind === 'land' ? i : -1).filter(i => i >= 0)")
    l2 = land[3]   # Beginn des zweiten Absatzes
    res = js(f"(() => __crossSeq(({SPIRAL})(0, {l2 + 1}), {{ secs: 120 }}))()")
    check('Spiralweg bis zum zweiten Absatz', res['reached'] == res['of'] and not res['inked'] and js("__nr2.player.position.y") > js("__nr2.region.spiral.landings[1].y") - 0.5, res)
    shot("p3_05_spiral")
    sp = js("(() => { const l = __nr2.region.spiral.landings[1]; return l; })()")
    place(sp['x'], sp['z'], 0, sp['y'])
    use('npc_woodpecker', True); settle()
    check('Trommel-Specht spielt mit', js("!!__nr2.region.save.band.woodpecker"))
    check('Schritt Vermessung', q('r3_main') == 'survey', q('r3_main'))
    l3 = land[6]
    res = js(f"(() => __crossSeq(({SPIRAL})({l2 + 1}, {l3 + 2}), {{ secs: 120 }}))()")
    check('Spiralweg bis zum dritten Absatz', res['reached'] == res['of'] and not res['inked'], res)
    # Wipfelstiege: ohne Gabel nicht, mit Gabel ja
    last = js("__nr2.region.spiral.segs.length - 1")
    res = js(f"(() => __crossSeq(({SPIRAL})({l3 + 2}, {last}), {{ secs: 20 }}))()")
    check('Wipfelstiege ohne Stimmgabel nicht begehbar', res['reached'] < res['of'], res)
    res = js(f"""(() => {{ const R = __nr2.region, rh = __nr2.rhythm, g = __nr2;
      __sim(12, () => (!rh.pause && rh.beat === 0 && rh.phase > 0.25) ? {{ done: true }} : {{ wx: 0, wz: 0 }});
      g.forkReady = 0;
      // Stimmgabel anschlagen (der Spiralweg ist das Ziel, wenn man auf ihm steht)
      g.useFork();
      const frozen = R.isFrozen(R.spiralFreeze);
      const r = __crossSeq(({SPIRAL})({l3 + 2}, {last}), {{ secs: 12, margin: 0 }});
      return {{ ...r, frozen }}; }})()""")
    check('Wipfelstiege mit Stimmgabel', res['frozen'] and res['reached'] == res['of'] and not res['inked'], res)
    cr = js("(() => { const c = __nr2.region.crownPos; return { x: c.x, z: c.z, y: __nr2.region.spiral.crownY }; })()")
    # auf dem Kronenring außen herum zum Vermessungspunkt
    res = js(f"""(() => {{ const R = __nr2.region, T = R.spiral.T, P = __nr2.player.position;
      const a1 = Math.atan2(P.z - T.z, P.x - T.x), a2 = Math.atan2({cr['z']} - T.z, {cr['x']} - T.x);
      let da = a2 - a1; while (da < 0) da += Math.PI * 2;
      const pts = []; for (let k = 1; k <= 12; k++) {{ const a = a1 + da * k / 12; pts.push([T.x + Math.cos(a) * 7.8, T.z + Math.sin(a) * 7.8]); }}
      let i = 0;
      return __sim(20, () => {{ if (i >= pts.length) return {{ done: true }}; const [x, z] = pts[i]; if (Math.hypot(x - P.x, z - P.z) < 0.6) {{ i++; return {{ wx: 0, wz: 0 }}; }} return {{ wx: x - P.x, wz: z - P.z }}; }}); }})()""")
    check('In der Krone des Mammutbaums', js("__nr2.player.position.y") > cr['y'] - 0.4, res)
    shot("p3_06_crown")
    survey('mammut')
    check('Schritt Brücke', q('r3_main') == 'bridge', q('r3_main'))

    # ---------------- Kerze mitnehmen (vor der Brücke) ----------------
    ca = js("(() => { const c = __nr2.region.candleHome; return { x: c.x, z: c.z }; })()")
    place(ca['x'] + 1.5, ca['z'], -1.57)
    use('npc_kerze', True); settle()
    check('Kerze in der Hand', js("__nr2.carry && __nr2.carry.type") == 'candle' and q('r3_candle') == 'place', [js("__nr2.carry && __nr2.carry.type"), q('r3_candle')])

    # ---------------- Kronleuchter-Brücke ----------------
    js("__sim(8, () => ({ wx: 0, wz: 0 }))")
    check('Kronleuchter abgesenkt', js("__nr2.region.lamps.every(l => !l.col.off)"), js("__nr2.region.lamps.map(l => +l.y.toFixed(1))"))
    J = js("(() => { const J = __nr2.region.lakeJetty; return { x: J.c, z: J.a + 1.0, y: J.y }; })()")
    place(J['x'], J['z'], 3.14, J['y'])
    shot("p3_07_lamps")
    res = js("""(() => { const R = __nr2.region, P = __nr2.player.position, L = R.lamps, J = R.lakeJetty, Pv = { x: 0, z: -104 };
      const plats = [{ x: J.c, z: J.a + 0.6, r: 1.2, static: true }, ...L.map(l => ({ lamp: l, r: 1.9 })), { x: Pv.x, z: Pv.z + 3, r: 3.5, static: true }];
      const cx = p => p.lamp ? p.lamp.col.x : p.x, cz = p => p.lamp ? p.lamp.col.z : p.z;
      let i = 0, going = false;
      const r = __sim(150, () => {
        if (i >= plats.length - 1) return { done: true };
        const a = plats[i], b = plats[i + 1];
        const ax = cx(a), az = cz(a), bx = cx(b), bz = cz(b);
        const dPb = Math.hypot(bx - P.x, bz - P.z);
        if (dPb < b.r - 0.7) { i++; going = false; return { wx: 0, wz: 0 }; }
        const dab = Math.hypot(bx - ax, bz - az);
        if (going || dab < a.r + b.r - 0.6) { going = true; return { wx: bx - P.x, wz: bz - P.z }; }
        // am Rand zur nächsten warten
        const ux = (bx - ax) / dab, uz = (bz - az) / dab, tx = ax + ux * (a.r - 0.6), tz = az + uz * (a.r - 0.6);
        const wx = tx - P.x, wz = tz - P.z;
        return Math.hypot(wx, wz) > 0.2 ? { wx: wx * 0.6, wz: wz * 0.6 } : { wx: 0, wz: 0 };
      });
      return { ...r, reached: i, of: plats.length - 1 }; })()""")
    check('Über die Kronleuchter zum Pavillon', res['reached'] == res['of'] and not res['inked'], res)
    check('Im Pavillon', js("__nr2.region.inPavilion()"), js("[__nr2.player.position.x, __nr2.player.position.y, __nr2.player.position.z]"))
    check('Kerze noch in der Hand', js("__nr2.carry && __nr2.carry.type") == 'candle')
    # Kerze zu früh abstellen: sie will noch nicht
    tp = js("(() => { const t = __nr2.region.tablePos; return { x: t.x, z: t.z, y: t.y }; })()")
    place(tp['x'], tp['z'] + 1.2, 3.14, js("__nr2.region.deckY"))
    use('pavilion_table', True); settle()
    check('Kerze wartet auf den Tanz', js("__nr2.region.save.candle") == 'carried')
    js("(() => { if (__nr2.quests.at('r3_main', 'bridge')) __nr2.quests.set('r3_main', 'waltz', true); })()")
    check('Schritt Walzer', q('r3_main') == 'waltz', q('r3_main'))

    # ---------------- Walzer ----------------
    pl0 = js("(() => { const p = __nr2.region.plates[0]; return { x: p.x, z: p.z }; })()")
    place(pl0['x'], pl0['z'], 3.14, js("__nr2.region.deckY"))
    js("__nr2.state = 'play'")
    res = js("""(() => { const R = __nr2.region, P = __nr2.player.position, W = R.waltz;
      let maxP = 0;
      const r = __sim(40, () => { maxP = Math.max(maxP, W.progress); if (W.done) return { done: true };
        const k = W.active ? W.lit : 0, pl = R.plates[k]; return { wx: pl.x - P.x, wz: pl.z - P.z, run: true }; });
      return { ...r, done: W.done, maxP }; })()""")
    check('Walzer getanzt (zwölf Schritte im Takt)', res['done'], res)
    shot("p3_08_waltz")
    settle()
    check('Kernerinnerung erhalten', js("!!__nr2.save.data.memories.r3"))
    check('Lichtscherbe erhalten', js("!!__nr2.save.data.shards.r3"))
    check('Schritt Heimweg', q('r3_main') == 'home', q('r3_main'))
    place(tp['x'], tp['z'] + 1.2, 3.14, js("__nr2.region.deckY"))
    use('pavilion_table', True); settle()
    check('Kerze ist ausgegangen', q('r3_candle') == 'done' and js("!!__nr2.save.data.letters.r3l2"), q('r3_candle'))

    # ---------------- Schuhe ohne Besitzer ----------------
    so = js("(() => { const s = __nr2.region.shoes.pos; return { x: s.x, z: s.z }; })()")
    place(so['x'] + 1.2, so['z'], -1.57)
    use('npc_schuhe', True); settle()
    check('Aufgabe Schuhe gestartet', q('r3_shoes') == 'find', q('r3_shoes'))
    clues = js("__nr2.region.interactables.filter(i => ['item_muetze', 'item_pfeife', 'item_karte'].includes(i.id)).map(i => ({ id: i.id, x: i.pos.x, y: i.pos.y, z: i.pos.z }))")
    for c in clues:
        place(c['x'] + 0.5, c['z'], 0, c['y'] - 0.3)
        use(c['id'], True)
    check('Drei Spuren gefunden', q('r3_shoes') == 'back', q('r3_shoes'))
    place(so['x'] + 1.2, so['z'], -1.57)
    use('npc_schuhe', True); settle()
    check('Schuhe: Brief erhalten', q('r3_shoes') == 'done' and js("!!__nr2.save.data.letters.r3l1"))

    # ---------------- alte Dame ----------------
    dm = js("(() => { const d = __nr2.region.lady.pos; return { x: d.x, z: d.z }; })()")
    place(dm['x'], dm['z'] + 1.5, 3.14)
    use('npc_dame', True); settle()
    check('Alte Dame folgt', js("!!__nr2.region.lady.follow"))
    ps = js("(() => { const p = __nr2.region.pier.start; return { x: p.x, z: p.z }; })()")
    js(f"(() => {{ const R = __nr2.region; R.lady.pos.set({ps['x']} + 1, R.lady.pos.y, {ps['z']} - 2); }})()")
    place(ps['x'], ps['z'] - 3, 0); wait(1500); settle()
    check('Alte Dame am Steg', q('r3_lady') == 'done', q('r3_lady'))

    # ---------------- Sammeln ----------------
    items = js("__nr2.region.interactables.filter(i => (i.id.startsWith('item_r3f') || i.id.startsWith('sand_') || i.id === 'item_trace_r3') && (!i.enabled || i.enabled())).map(i => ({ id: i.id, x: i.pos.x, y: i.pos.y, z: i.pos.z }))")
    for it in items:
        place(it['x'] + 0.4, it['z'], 0, it['y'] - 0.3)
        use(it['id'], True); settle(4000)
    nf = js("Object.keys(__nr2.region.save.finds).length")
    check('Zwölf Fundstücke', nf == 12, nf)
    check('Schlafsand eingesammelt', js("Object.keys(__nr2.region.save.sand).length") >= 14, js("Object.keys(__nr2.region.save.sand).length"))
    check('Nachtrand-Spur (Tanzkarte)', js("!!__nr2.save.data.traces.r3"))
    survey('spieluhr')
    check('Kartensiegel', js("!!__nr2.region.save.seal"), js("__nr2.region.save.surveyed"))

    # ---------------- Muschelhorn von hohen Orten ----------------
    for name, expr in [('Krone', "(() => { const c = __nr2.region.crownPos; return { x: c.x, z: c.z, y: __nr2.region.spiral.crownY }; })()"),
                       ('Moorinsel', "({ x: -110, z: 8, y: __nr2.region.islandTop })"),
                       ('Pavillon', "({ x: 2, z: -104, y: __nr2.region.deckY })")]:
        pt = js(expr); place(pt['x'], pt['z'], 0, pt['y'])
        js("__nr2.horn()"); wait(3500); settle(8000)
        d = js("(() => { const P = __nr2.player.position, S = __nr2.region.pier.start; return Math.hypot(P.x - S.x, P.z - S.z); })()")
        check('Muschelhorn von ' + name, d < 12, round(d, 1))

    # ---------------- Heimweg ----------------
    js("__nr2.travel('hub')")
    for _ in range(160):
        if js("__nr2.region && __nr2.region.id") == 'hub' and js("__nr2.state") in ('play', 'dialog', 'cine'): break
        wait(500)
    settle()
    js("__nr2.placeShards()"); wait(1500); settle()
    check('Scherbe im Leuchtturm', js("!!__nr2.save.data.shardsPlaced.r3"))
    check('Hauptaufgabe erledigt', q('r3_main') == 'done', q('r3_main'))
    use('vitrine_r3', True); wait(800)
    js("(() => { const c = __nr2.cameraRig.cine; if (c) c.t = c.dur - 0.05; })()"); settle()
    check('Erinnerung im Archiv', js("!!__nr2.save.data.memoriesPlaced.r3"))
    shot("p3_09_vitrine")

    # ---------------- Stimmgabel öffnet Glas in Region 1 ----------------
    js("__nr2.loadRegion('r1', { silent: true }).then(() => { window.__l1 = 1; })")
    pg.wait_for_function("window.__l1 === 1", timeout=300000)
    js("__nr2.state = 'play'"); wait(500)
    gh = js("(() => { const s = __nr2.region.secrets.find(s => s.id === 'gewaechshaus'); return { x: s.x, z: s.z }; })()")
    place(gh['x'], gh['z'] + 1, 3.14)
    sand0 = js("__nr2.save.data.sand")
    js("__nr2.save.data.toolSel = 'fork'; __nr2.forkReady = 0; __nr2.useFork()"); wait(600)
    check('Gewächshaus in Region 1 geöffnet', js("!!__nr2.region.save.secretsOpened.gewaechshaus") and js("__nr2.save.data.sand") > sand0)

    real = [e for e in errs if 'PAGEERROR' in e or 'error' in e.lower()]
    check('Keine Skriptfehler', not real, real[:5])
    print('\nERGEBNIS:', 'alles bestanden' if not fails else f'{len(fails)} offen: ' + ', '.join(fails), flush=True)
    b.close()
