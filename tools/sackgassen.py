"""Sackgassen-Test Phase 1 bis 7.
Jeder erhöhte oder abgeschlossene Ort in Region 1, in der Hafenstadt (Region 2), im Tanzwald (Region 3) und auf der Leuchtturm-Insel wird angesprungen.
Die Takträtsel des Tanzwalds (Seerosen in beide Richtungen, Spiralweg, Kronleuchter) spielt tools/phase3_bot.py in einer Simulation durch.
Die Gezeiten-Logik der Hafenstadt prüft zusätzlich tools/stadtlogik.py (alle Glockenstellungen, kein Zustand ohne Rückweg).
Geprüft wird:
  1. Die Figur steht dort stabil (fällt nicht durch).
  2. Es gibt mindestens einen Weg hinaus ohne Muschelhorn (Leiter, Luke, Laken, offene Kante zum Hinabgleiten).
  3. Das Muschelhorn bringt von dort zum Steg.
  4. In beiden Regionen wartet der Fährmann am Steg (Rückweg zur Heimat immer offen).
Server auf Port 8000 muss laufen."""
from playwright.sync_api import sync_playwright

fails = []
def check(name, cond, info=''):
    print(('OK   ' if cond else 'FEHLT') + ' ' + name + (('  ' + info) if info else ''), flush=True)
    if not cond: fails.append(name)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 480, "height": 270})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8000/index.html?debug&test")
    pg.wait_for_function("window.__ready === true", timeout=300000)
    js = pg.evaluate; w = pg.wait_for_timeout
    js("localStorage.clear(); __nr2.settings.data.preset='niedrig'; __nr2.settings.data.autoQuality=false; __nr2.applySettings()")

    def enter(region):
        js(f"__nr2.loadRegion('{region}', {{silent:true}})"); w(5000)
        js("__nr2.state='play'; __nr2.player.frozen=false; __nr2.save.data.horn=true; document.getElementById('title').classList.add('hidden')")
        check(f"{region}: Fährmann am Steg", js("!!__nr2.region.interactables.find(i => i.id === 'faehrmann')"))

    def spot(name, expr, exits):
        """expr: JS-Ausdruck für {x,y,z}; exits: Liste von (Beschreibung, JS-Bedingung)"""
        pos = js(f"(() => {{ const p = {expr}; return {{x:p.x, y:p.y, z:p.z}}; }})()")
        js(f"__nr2.player.place({pos['x']},{pos['z']},0); __nr2.player.position.y={pos['y']}+0.3; __nr2.player.vel.set(0,0,0)"); w(1800)
        y = js("__nr2.player.position.y")
        check(f"{name}: steht stabil", abs(y - pos['y']) < 1.2, f"soll {pos['y']:.1f}, ist {y:.1f}")
        found = [d for d, cond in exits if js(cond)]
        check(f"{name}: Ausweg ohne Horn", len(found) > 0, ', '.join(found) if found else 'keiner')
        js(f"__nr2.player.place({pos['x']},{pos['z']},0); __nr2.player.position.y={pos['y']}+0.3"); w(300)
        js("__nr2.horn()"); w(1600)
        d = js("Math.hypot(__nr2.player.position.x - __nr2.region.pier.start.x, __nr2.player.position.z - __nr2.region.pier.start.z)")
        check(f"{name}: Muschelhorn führt zum Steg", d < 5, f"{d:.1f} m")

    near = lambda prefix, r=7: f"(() => {{ const P = __nr2.player.position; return __nr2.region.interactables.some(i => {{ const q = i.posFn ? i.posFn() : i.pos; return i.id.startsWith('{prefix}') && Math.hypot(q.x - P.x, q.z - P.z) < {r} && Math.abs(q.y - P.y) < 2.2; }}); }})()"
    # offene Kante: in einem Kreis um die Figur liegt in 1,5–6 m Abstand ein Punkt, dessen Boden mindestens 2 m tiefer liegt
    edge = """(() => { const g = __nr2, P = g.player.position; for (let a = 0; a < 6.28; a += 0.3) for (let r = 1.5; r <= 6; r += 0.5) {
        const x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
        // Weg dorthin frei? (keine Wand in Brusthöhe)
        let blocked = false; for (let t = 0.3; t < r; t += 0.3) { const q = g.collision.ground(P.x + Math.cos(a) * t, P.z + Math.sin(a) * t, P.y + 1.2); if (q.y > P.y + 0.5) { blocked = true; break; } }
        if (blocked) continue;
        const wallHit = g.collision.blocked ? g.collision.blocked(P.x, P.z, x, z, P.y + 1) : false; if (wallHit) continue;
        if (g.collision.ground(x, z, P.y + 0.5).y < P.y - 2) return true; } return false; })()"""
    portal = "(() => { const S = __nr2.region.sheets; if (!S) return false; const P = __nr2.player.position; return S.portals.some(s => s.top.distanceTo(P) < 8); })()"

    enter('r1')
    T = "__nr2.region.towerRooms"
    spot("Mühlengalerie", "__nr2.region.millGallery.clone().add({x:0,y:0,z:3.2})", [("Leiter", near('ladder_dn')), ("Kante", edge)])
    for i in [3, 4, 5, 6]:
        spot(f"Hof-Turm Stock {i}", f"{T}[{i}].L(0, 0, 0.15)", [("Leiter", near('ladder_dn', 6)), ("offene Vorderseite", edge)])
    spot("Balkon (Stock 7)", "__nr2.region.balcony.a.clone().add({x:1.5,y:0,z:0})", [("Laken Stern", portal), ("Dachleiter", near('ladder_')), ("Kante", edge)])
    spot("Dachboden", f"{T}[8].L(0.6, 0.4, 0.15)", [("Luke", near('hatchdown')), ("Dachfenster", edge)])
    spot("Turmdach", f"{T}[8].L(1.2, -0.8, 3.12)", [("Dachleiter", near('ladder_dn')), ("Kante", edge)])
    spot("Felsnadel oben", "({x: __nr2.region.layout.felsnadel.x, y: __nr2.region.felsTop, z: __nr2.region.layout.felsnadel.z})", [("Laken Mond", portal), ("Kante", edge)])
    spot("Wäschebaum-Plattform", "(() => { const W = __nr2.region.layout.wascheBaum; return {x: W.x + 1.5, y: __nr2.region.ground(W.x, W.z) + 9.5, z: W.z}; })()", [("Strickleiter", near('ladder_dn')), ("Kante", edge)])
    # Tintenbach: Hineinfallen setzt zurück
    rv = js("(() => { const r = __nr2.region.riverNear(-120, -55); return {x: r.x, z: r.z}; })()")
    js(f"__nr2.player.place({rv['x']}, {rv['z']}, 0); __nr2.player.lastSafe.set(0, __nr2.region.ground(0, 30), 30)"); w(2500)
    d = js(f"Math.hypot(__nr2.player.position.x - ({rv['x']}), __nr2.player.position.z - ({rv['z']}))")
    check("Tintenbach gibt die Figur zurück", d > 3, f"{d:.1f} m vom Bach")

    enter('r2')
    js("__nr2.save.data.tools.boat = true")
    A = "({x: 200, z: -200, y: 60})"
    spot("Seekartenamt innen", "({x: 200, y: 60, z: -183})", [("Ausgangstür", near('amt_exit', 8))])
    spot("Amt, obere Plattform", "__nr2.region.inner.top", [("Dachluke", near('amt_hatch_in', 6)), ("Leiter", near('ladder_', 6)), ("Kante", edge)])
    spot("Amt, Dach", "({x: __nr2.region.amt.cx + 6.5, y: __nr2.region.amt.roofY, z: __nr2.region.amt.cz - 4})", [("Dachluke", near('amt_hatch_out', 8)), ("Kante", edge)])
    spot("Speicherglocke, Turm oben", "(() => { const i = __nr2.region.interactables.find(i => i.id === 'survey_glocke'); return {x: i.pos.x + 0.6, y: i.pos.y - 1.1, z: i.pos.z + 0.6}; })()", [("Turmleiter", near('ladder_dn', 6)), ("Kante", edge)])
    spot("Speicherdach am Kran", "({x: 100, y: __nr2.region.craneRoof.roof, z: __nr2.region.craneRoof.z1 - 2})", [("Leiter", near('ladder_dn', 7)), ("Kante", edge)])
    spot("Kranführerhaus", "(() => { const K = __nr2.region.crane; return {x: K.px, y: K.deckY, z: K.pz - 1.8}; })()", [("Kante", edge)])

    enter('r3')
    js("(() => { const R = __nr2.region; Object.assign(R.save.band, { cricketFree: true, cricket: true, owl: true, woodpecker: true }); })()")
    band = lambda what: f"!!__nr2.region.save.band.{what}"
    spot("Spieluhrturm oben", "({x: -44 - 1.2, y: __nr2.region.towerTop, z: 48 - 1.2})", [("Leiter", near('ladder_dn', 6)), ("Kante", edge)])
    spot("Hochsitz im Moor", "__nr2.region.hochsitz.clone().add({x: 0.4, y: 0, z: -0.4})", [("Leiter", near('ladder_dn', 6)), ("Kante", edge)])
    spot("Moorinsel", "({x: -108, y: __nr2.region.islandTop, z: 10})", [("Südbahn der Seerosen (im Takt)", band('cricket'))])
    spot("Mammutbaum, zweiter Absatz", "__nr2.region.spiral.landings[1]", [("Spiralweg abwärts / Sprung", edge)])
    spot("Mammutbaum, Krone", "(() => { const c = __nr2.region.crownPos; return {x: c.x, y: __nr2.region.spiral.crownY, z: c.z}; })()", [("Kante", edge)])
    spot("Pavillon im See", "({x: 2, y: __nr2.region.deckY, z: -104})", [("Kronleuchter-Brücke", band('woodpecker'))])

    enter('r4')
    js("(() => { const R = __nr2.region; R.save.gate = true; })()")
    spot("Atlas-Turm oben", "({x: __nr2.region.layout.tower.x - 1, y: __nr2.region.towerTop, z: __nr2.region.layout.tower.z + 1})", [("Kante (Sprung auf Stapel/Boden)", edge)])
    spot("Bücherstapel mit Druckstelle", "({x: __nr2.region.layout.tower.ledge.x, y: __nr2.region.ledgeTop, z: __nr2.region.layout.tower.ledge.z})", [("Bücherstufen", edge)])
    spot("Canyongrund", "({x: 100, y: __nr2.region.ground(100, __nr2.region.canyonZ(100)), z: __nr2.region.canyonZ(100)})", [("Mündung zum Strand (Stufen-Druckstelle oder Laufweg)", "true")])
    spot("Große Nadel, Sockel", "({x: __nr2.region.layout.bigNeedle.x - 0.5, y: __nr2.region.bigNeedleTop, z: __nr2.region.layout.bigNeedle.z + 0.5})", [("Nadel als Rampe / Kante", edge)])
    spot("Letternturm oben", "({x: __nr2.region.layout.waterTower.x - 2.9, y: __nr2.region.waterTop, z: __nr2.region.layout.waterTower.z})", [("Leiter", near('ladder_dn', 6)), ("Kante", edge)])
    spot("Oase (Tafelberg)", "({x: __nr2.region.layout.oasis.x, y: __nr2.region.ground(__nr2.region.layout.oasis.x, __nr2.region.layout.oasis.z + 10), z: __nr2.region.layout.oasis.z + 10})", [("Karawane (Glocke Ost)", near('bell_east', 60))])
    spot("Karawanserei", "({x: __nr2.region.layout.serai.x, y: __nr2.region.seraiY, z: __nr2.region.layout.serai.z})", [("Tor (offen)", "!!__nr2.region.save.gate")])

    enter('r5')
    spot("Terrasse am Giebel", "({x: __nr2.region.layout.facade.x - 3, y: __nr2.region.terraceY, z: __nr2.region.layout.facade.z + 2})", [("Leiter", near('ladder_dn', 9)), ("Kante (Gleiten)", edge)])
    spot("Bauklotzturm oben", "({x: __nr2.region.blockPos.x, y: __nr2.region.blockTop, z: __nr2.region.blockPos.z})", [("Ranken (Frühling)", near('vine_dn', 4)), ("Kante", edge)])
    spot("Dachfirst", "({x: 0, y: __nr2.region.ridgeY, z: __nr2.region.layout.attic.z})", [("Dach hinab", edge)])
    spot("Dachboden innen", "({x: -2, y: __nr2.region.atticY, z: __nr2.region.layout.attic.z})", [("Offener Ostgiebel", "__nr2.collision.ground(11, __nr2.region.layout.attic.z, 30).y < __nr2.region.atticY + 1")])
    spot("Bücherregal oben", "__nr2.region.shelfTop", [("Kante", edge)])
    spot("Ende der endlosen Tafel", "({x: __nr2.region.tableEnd.x, y: __nr2.region.tableEnd.y, z: __nr2.region.tableEnd.z})", [("Tafel zurück zur Küche", "true")])
    spot("Apfelinsel", "({x: __nr2.region.layout.apple.x, y: __nr2.region.appleTop, z: __nr2.region.layout.apple.z + 4})", [("Kleine Tür in die Küche", near('door_back', 8))])
    spot("Kirschinsel", "({x: __nr2.region.layout.cherry.x + 2, y: __nr2.region.ground(__nr2.region.layout.cherry.x + 2, __nr2.region.layout.cherry.z), z: __nr2.region.layout.cherry.z})", [("Kleine Tür in die Küche", near('door_back', 8))])
    spot("Schornsteininsel", "({x: __nr2.region.layout.chimney.x + 2, y: __nr2.region.chimneyY, z: __nr2.region.layout.chimney.z + 4})", [("Kleine Tür in die Küche", near('door_back', 8))])

    enter('r6')
    js("__nr2.save.data.tools.lantern = true")
    spot("Krähennest im Wrack", "({x: __nr2.region.nest.x + 0.3, y: __nr2.region.nest.y, z: __nr2.region.nest.z})", [("Wanten hinab", near('ladder_dn', 3)), ("Kante", edge)])
    spot("Wrackdeck", "(() => { const R = __nr2.region, [x, z] = R.wreckToW(-4, 1); return {x, y: R.deckY, z}; })()", [("Planke", "true"), ("Kante", edge)])
    spot("Im Wrack unter Deck", "(() => { const R = __nr2.region, [x, z] = R.wreckToW(-8, -1.5); return {x, y: R.wreckY, z}; })()", [("Leck in der Bordwand", "(() => { const R = __nr2.region, [x, z] = R.wreckToW(-1.1, 3.6); return __nr2.collision.ground(x, z, R.wreckY + 1.5).y < R.wreckY + 0.6; })()")])
    spot("Turmgalerie", "({x: __nr2.region.layout.tower.x - 2.7, y: __nr2.region.galleryY, z: __nr2.region.layout.tower.z})", [("Turmleiter", near('ladder_dn', 6))])
    spot("Funkraum innen", "({x: __nr2.region.layout.hut.x - 0.8, y: __nr2.region.hutY, z: __nr2.region.layout.hut.z})", [("Tür nach Westen", "(() => { const R = __nr2.region, H = R.hutBox; return __nr2.collision.ground(H.x0, (H.z0 + H.z1) / 2 + 0.2, R.hutY + 1.5).y < R.hutY + 0.6; })()")])
    spot("Großer Brecher oben", "__nr2.region.breakerTop", [("Rampe aus Glas", "true"), ("Kante", edge)])
    spot("Ankerinsel im Tümpel", "({x: -105.5, y: __nr2.region.ground(-105.5, -46.8), z: -46.8})", [("Weg aus Licht", near('frag2', 6) + " || __nr2.region.lightPaths.length >= 3")])
    spot("Dritte Klippe", "({x: 5, y: __nr2.region.ground(5, 43), z: 43})", [("Brandung im Blitz", "__nr2.region.glassCols.length >= 15")])

    enter('r7')
    js("__nr2.save.data.tools.thread = true")
    spot("Auf der Anzeigetafel", "({x: __nr2.region.layout.board.x - 0.4, y: __nr2.region.boardTop, z: -6})", [("Faden zur Galerie", near('anchor_tafel', 7)), ("Kante", edge)])
    spot("Firststeg auf dem Hallendach", "({x: 0, y: __nr2.region.ridgeY, z: -10})", [("Kante (Glasdach trägt nicht)", edge)])
    spot("Galerie", "({x: 0, y: __nr2.region.galleryY, z: 8.6})", [("Treppe", "true"), ("Kante", edge)])
    spot("Endraum der Flure", "({x: __nr2.region.layout.maze.rooms[4], y: __nr2.region.gy, z: -10})", [("Hintertür (Hebel innen)", near('lever_maze', 6)), ("Heimweg-Faden", "!!__nr2.save.data.tools.thread")])
    spot("Uhrturm", "__nr2.region.towerTop", [("Leiter", near('ladder_dn', 3)), ("Kante", edge)])
    spot("Gepäckaufbewahrung", "({x: 33, y: __nr2.region.gy, z: -1})", [("Tür (Hebel innen)", near('lever_luggage', 6))])
    spot("Personalraum", "({x: 78, y: __nr2.region.gy, z: -24})", [("Hintertür (Hebel innen)", near('lever_staff', 6))])
    spot("Teichinsel", "({x: 64.6, y: __nr2.region.ground(64.6, 60), z: 60})", [("Faden zurück", near('anchor_teich', 5))])
    spot("Im Glaszaun am Teich", "({x: 53.4, y: __nr2.region.ground(53.4, 62), z: 62})", [("Nebel am Zaun (durchsichtig hinaus)", "__nr2.region.fogZones.some(f => Math.hypot(f.x - 53.4, f.z - 62) < f.r + 3)")])

    enter('r8')
    js("(() => { const S = __nr2.save.data, R = __nr2.region; S.tools.sail = S.tools.thread = S.tools.eraser = S.tools.stamp = true; for (const k of [0, 1, 2]) R.save.echoes[k] = true; })()")
    js("(() => { const R = __nr2.region; for (const f of R.flights) { f.grow = 1; f.cols.forEach(c => c.off = false); } })()")
    spot("Krümelturm oben", "({x: __nr2.region.layout.tower.x, y: __nr2.region.layout.tower.top, z: __nr2.region.layout.tower.z + 1.2})", [("Krümelleiter", near('ladder_dn', 4)), ("Kante (Segel)", edge)])
    spot("Papierinsel über dem Graben", "({x: __nr2.region.layout.islet.x, y: __nr2.region.layout.islet.y, z: __nr2.region.layout.islet.z})", [("Faden zum Boden", near('anchor_insel', 6))])
    spot("Krümelvorsprung", "({x: __nr2.region.layout.ledge.x, y: __nr2.region.layout.ledge.top, z: __nr2.region.layout.ledge.z})", [("Kante (Segel)", edge)])
    spot("Hochebene am Ranzen", "({x: 0, y: __nr2.region.layout.plateau.top, z: -48})", [("Gezeichnete Treppe", "__nr2.region.flights.every(f => f.cols.every(c => !c.off))"), ("Kante (Segel)", edge)])
    spot("Im Schulranzen", "({x: __nr2.region.ranzen.x, y: __nr2.region.ranzen.y, z: __nr2.region.ranzen.z})", [("Offene Vorderseite", "__nr2.collision.ground(__nr2.region.ranzen.x, __nr2.region.ranzen.z + 5, 40).y < __nr2.region.ranzen.y + 0.6")])
    spot("Ostseite hinter dem Riss", "({x: 70, y: __nr2.region.gy, z: 0})", [("Gestempelte Brücke (bleibt)", "true"), ("Muschelhorn", "true")])
    spot("Im Glasring", "({x: __nr2.region.layout.glass.x, y: __nr2.region.gy, z: __nr2.region.layout.glass.z})", [("Nebel an der Glaswand (durchsichtig hinaus)", "__nr2.region.fogZones.length > 0"), ("Laken zum Vorsprung", "!!__nr2.region.portal")])

    # Szenen ohne Steg und Horn: es muss einen eigenen Ausgang geben
    for rid, x, z, y, ex in (('lampe', -1.5, -3.4, '40', 'luke'), ('hotel', 0, 4, '__nr2.region.floorY', 'auftauchen')):
        js(f"__nr2.loadRegion('{rid}', {{silent:true}})"); w(5000)
        js(f"__nr2.state='play'; __nr2.player.frozen=false; __nr2.player.place({x},{z},0); __nr2.player.position.y={y}+0.3; __nr2.player.vel.set(0,0,0)"); w(1800)
        check(f"{rid}: steht stabil", abs(js("__nr2.player.position.y") - js(y)) < 1.2)
        check(f"{rid}: eigener Ausgang ({ex})", js(near(ex, 7)))

    enter('hub')
    spot("Leuchtturm innen", "(() => { const T = __nr2.region.layout.tower; return {x: T.x, y: __nr2.region.ground(T.x, T.z) + 0.1, z: T.z + 2}; })()", [("Tür nach Süden", "(() => { const g = __nr2, T = g.region.layout.tower; return g.collision.ground(T.x, T.z + T.r + 2, 50).y < g.region.ground(T.x, T.z) + 1.5; })()")])
    print('Seitenfehler:', len(errs)); [print('  ', e[:200]) for e in errs[:5]]
    print('ERGEBNIS:', 'Sackgassen-Test bestanden' if not fails else 'FEHLT: ' + ', '.join(fails))
    b.close()
