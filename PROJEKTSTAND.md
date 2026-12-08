# Projektstand Nachtrand II

Masterplan: https://claude.ai/artifact/D95VZqNAMEuXJ8ocdYazFJ (10 Phasen, 0–9)

## Phase 0 – Fundament und Probeinsel (erledigt, 01.12.2026)

- Three.js r187 eingebunden (vendor/three), Import-Map, keine Build-Kette nötig.
- Bildpipeline:
  - Schatten (Kamera folgt der Figur, auf Texel gerastert)
  - PMREM-Umgebungslicht aus dem eigenen Himmel
  - GTAO, wobei Gras, Blätter und Wasser ausgeblendet sind
  - Bloom, AgX, SMAA
  - Abschluss-Pass: Farbstimmung, Tintenrand, Korn
- Insel:
  - Generator im Web Worker, Seed 1931, 513² Höhenpunkte mit 1 m Abstand.
  - Wege werden eingeschnitten, Bauplätze eingeebnet.
  - 4 × 4 Kacheln zu 128 m mit 3 Detailstufen und Schürzen gegen Spalten.
- Bewuchs:
  - Gras als GPU-Instanzen, die mit der Kamera mitwandern: nahe Schicht 54 m, ferne Schicht 180 m.
  - Bäume in 3 Arten mit Blattkarten und kugeligen Normalen.
  - Büsche, Steine in 4 Varianten, Blumen.
- Meer:
  - Gerstner-Wellen, Spiegelung des Himmels mit derselben GLSL-Funktion wie der Himmel.
  - Küstenschaum, flaches Wasser durchscheinend.
  - Kartengitter und Tiefenlinien, die nachts leuchten.
- Himmel: Tag-Nacht-Zyklus mit 24 Minuten pro Tag (einstellbar), Sonne, Mond, Sterne, Wolken, Tinten-Polarlicht.
- Figur Mira:
  - Prozedurales Modell mit Kompassrosen-Gesicht und Nordnadel, Hut, Mantel, Schal als Verlet-Kette.
  - Bewegung: Laufen, Rennen, Springen mit Koyotenzeit, Gleiten, Klettern an Hängen über 44°, Ausdauer.
- Kollision: Zylinder, gedrehte Quader, Rampe; begehbare Oberseiten.
- Probeinsel:
  - Steg mit Fährmann.
  - Nordfeuer und Ostfeuer mit Schnellreise.
  - Vermessungspunkt Kartenhügel.
  - 5 Wäscheleinen mit wehenden Laken.
  - Treppe ins Nichts mit 34 Stufen bis 26 m.
  - Wandernde Tür an 4 Orten.
  - 4 schwebende Inselchen, eines mit einem Baum kopfüber.
  - Tintenteich.
  - 46 Himmelsfische bei Nacht.
  - 6 Treibgut-Stücke.
- Oberfläche:
  - Kompassband mit Markierungen, Hinweise, Untertitel, Ausdauerring, Uhrzeit.
  - Karte M: Höhenlinien aus der Höhenkarte, Aufdeckung beim Gehen.
  - Tagebuch J.
  - Pausenmenü und Einstellungen mit 4 Reitern.
  - Steuerungsübersicht.
  - Fehlerbericht F8, Leistungsanzeige F3, Debug-Menü F9 (nur mit `?debug`).
- Audio: Wind, Brandung, Vögel, Grillen, Musikflächen in d-dorisch, Spieluhr in der Nacht, Schrittgeräusche je Oberfläche, Gemurmel-Stimmen.
- Speichern:
  - localStorage `nachtrand2.save.v1`, Autosave alle 30 s.
  - Einstellungen getrennt unter `nachtrand2.settings.v1`.

### Messwerte (SwiftShader-Testbrowser, 1280 × 720, inklusive Schatten- und GTAO-Durchgang)

| Stufe | Draw Calls | Dreiecke |
|---|---|---|
| Niedrig | 110 | 0,84 Mio. |
| Mittel | 172 | 1,73 Mio. |
| Hoch | 319 | 2,98 Mio. |
| Ultra | 329 | 3,92 Mio. |

Hoch liegt im Budget (< 400 Draw Calls, < 3 Mio. Dreiecke). Echte FPS auf der RX 5700 stehen noch aus.

### Offen / Risiken

- FPS auf echter Hardware ungemessen. Die Automatik senkt die Stufe bei unter 42 FPS.
- Fels an Steilhängen wirkt noch etwas glatt.
- Die schwebenden Inseln sind noch grob.
- Mira hat noch keine Gesichtsanimation.
- Der Teich ist begehbar am Rand, aber nicht schwimmbar (gewollt: Tinte setzt zurück).

## Phase 1 – Leuchtturm-Insel und Region 1 (erledigt, 02.12.2026)

- Umbau auf Regionen:
  - Layout-Dateien steuern den Inselgenerator.
  - Jede Region baut sich selbst und räumt beim Wechsel wieder auf.
  - Spielstand v2 mit eigenem Eintrag je Region.
- Leuchtturm-Insel:
  - Leuchtturm mit Archiv: 8 Vitrinen, Lichtsockel, Briefstapel.
  - Stockwerke leuchten je eingesetzter Scherbe, drehender Strahl.
  - Wärterhäuschen mit Kartentisch, Werkzeugregal, Bett und Kamin.
  - Garten mit 8 Beeten, Strand mit nächtlichem Treibgut, Horizont mit 8 Regionen.
- Region 1 „Wäscheleinen-Weiden“:
  - Bach, Weizenfeld, Mühle mit Windhebel, Zugbrücke.
  - Hof-Turm aus 9 Zimmern mit Balkon, Dachboden und Dachterrasse.
  - Felsnadel, Wäschebaum.
  - 4 Laken-Paare als Tore, 4 Leuchtfeuer, 3 Vermessungspunkte.
  - 5 Bewohner, Hauptaufgabe mit 9 Schritten, 3 Nebenaufgaben.
  - 12 Fundstücke, 2 Briefe, 14 Schlafsand-Häufchen.
  - Sternbild, 4 Geheimnisse, wandernde Tür mit Nachtrand-Spur.
- Kartografie:
  - Vermessungsspiel mit Fernrohr.
  - Skizze und Tinte getrennt, Füllanimation mit Feder.
  - Treibende Objekte in unvermessenen Gebieten.
  - Kartensiegel, 4 Stempel.
- Rahmen:
  - Intro mit Bootsfahrt, Fährmann mit Überfahrt.
  - Muschelhorn, Gespräche mit Auswahl, Aufgaben mit Kompassziel.
  - Tagebuch mit 5 Reitern, Schlafen.
- Leistung:
  - Unbewegliche Bauteile werden beim Laden je Material und 64-m-Zelle zusammengefasst.
  - Bewohner werden ab 110 m nicht mehr gezeichnet.
  - Kleinteile und Leuchtpunkte bleiben aus dem AO-Durchgang.
- Fehler behoben:
  - Der Himmels-Shader lieferte bei manchen Mondständen ungültige Werte (NaN). Über das Umgebungslicht wurde dadurch zeitweise das ganze Bild schwarz.
  - Zusätzlich fängt ein Schutz-Pass vor dem Bloom ungültige Pixel ab.
  - Gras im Leuchtturm und in Gebäuden entfernt.
  - Innenwände wurden im AO-Durchgang nicht erfasst (Normalen-Pass zeichnete nur Vorderseiten). Dadurch schienen Bäume durch die Wände. Der Normalen-Pass zeichnet jetzt beide Seiten. Der Leuchtturm hat dazu eine Innenwand mit Mauerstärke und Türlaibung.
  - Laken-Tore setzen die Figur jetzt auf der Höhe des Ziel-Lakens ab (vorher am Boden unter dem Balkon).

### Tests

- `tools/phase1_bot.py` spielt den Hauptpfad vollständig durch, ohne Fehler und ohne Warnungen:
  Intro → Muschelhorn → Kartentisch → Überfahrt → Vogelscheuche → drei Krähen → Fernrohr → Mühle vermessen → Nordwind → Laken zum Balkon → Mutter → drei Klammern → Dachboden → Kernerinnerung und Lichtscherbe → Muschelhorn → Kuh-Aufgabe → Heimfahrt → Scherbe einsetzen → Erinnerung ins Archiv.
- `tools/sackgassen.py` prüft 11 erhöhte oder abgeschlossene Orte:
  - Jeder Ort hat einen Ausweg ohne Muschelhorn (Leiter, Luke, Laken oder offene Kante zum Hinabgleiten).
  - Das Muschelhorn führt von überall zum Steg.
  - In beiden Regionen wartet der Fährmann.
  - Der Tintenbach gibt die Figur zurück.

### Messwerte (SwiftShader-Testbrowser, 1280 × 720, Stufe Hoch, inklusive Schatten- und GTAO-Durchgang)

| Ort | Draw Calls | Dreiecke |
|---|---|---|
| Region 1, Steg, Blick über die Insel | 551 | 2,89 Mio. |
| Region 1, am Hof-Turm | 342 | 2,99 Mio. |

Die Dreiecke liegen im Budget. Die Draw Calls liegen am Steg über dem Phase-0-Ziel von 400, weil Bewohner, Krähen, Wolkenkühe und Sammelsachen als einzelne bewegliche Teile gezeichnet werden. Für eine RX 5700 ist das unkritisch. Echte FPS stehen weiter aus.

### Offen / Risiken

- FPS auf echter Hardware ungemessen. Die Automatik senkt die Stufe bei unter 42 FPS.
- Das Archiv im Leuchtturm ist noch karg (weiße Wände, schlichte Vitrinen).
- Bewohner sind einfache prozedurale Figuren ohne Gesichtsanimation.
- Der Laken-Durchgang wurde im Test-Bot schrittweise ausgelöst, nicht mit echtem Laufen. Die Bildrate im Testbrowser ist dafür zu niedrig.
- Repo `nachtrand2` auf GitHub fehlt noch, deshalb ist nichts veröffentlicht.

## Phase 2 – Region 2 „Hafenstadt bei Ebbe“ (erledigt, 02.12.2026)

- Stadt aus einem Zellenraster (30 × 25 Felder zu 8 m) mit vier Höhen: Fleet, Kanalbett, Gasse, Kai.
  - Ziegel- und Kopfsteintexturen mit Normal- und Rauheitskarten, Fassaden mit zufällig erleuchteten Fenstern.
  - Treppen, Brücken, Tunnel unter Speichern, Mauern, die die Viertel abschließen.
- Gezeiten je Viertel:
  - Drei Viertel (Speicherviertel, Kranhafen, Fischmarkt) mit je einer Glocke. Jede Glocke schaltet ihr Viertel zwischen Ebbe (Tinte 1,3 m) und Flut (Tinte 4,0 m).
  - Schleusentore öffnen sich nur bei gleichem Wasserstand.
  - Bei Ebbe werden Kanäle zu Straßen, bei Flut sind sie Wasserwege.
- Faltboot:
  - Vom Bootsbauer. An Slipanlagen zu Wasser lassen, mit E anlegen, wieder falten.
  - Steuerung relativ zur Kamera, läuft bei Ebbe automatisch auf Grund.
  - Landet nur im selben Viertel an, damit das Rätsel nicht umgangen werden kann. Slipanlagen und Anleger haben immer einen trockenen Ausstieg.
- Seekartenamt auf einer Insel im Fleet:
  - Nur mit Boot und allen drei Glocken erreichbar (A auf Ebbe für den Tunnel, B und C auf Flut, Boot durch die Schleuse).
  - Innen größer als außen: Halle mit drei Galerien. Zwölf Schubladen bilden eine Treppe. Zwei sind gekoppelt, eine ist verschlossen, bis der Schlüssel aus Ilses Schreibtisch gefunden ist.
  - Dachluke aufs Dach, dort Vermessungspunkt.
- Großer Kran: Die Kranglocke dreht den Arm um 90°. Zeigt er nach Norden, liegt er über dem Speicherdach und führt zur Kranbude (höchster Punkt, Vermessungspunkt).
- System für Erinnerungs-Entscheidungen:
  - Die Radiererin auf dem Kran bietet an, „Den Streit mit dem Vater“ zu löschen.
  - Behalten: der Container leuchtet, enthält einen Brief, die Gleitfähigkeit wird besser.
  - Loslassen: der Container verblasst, im Speicherviertel öffnet sich ein grauer Hof mit Brief und Schlafsand.
  - Die Wahl wird gespeichert und steht im Tagebuch. Vorher kommt eine klare Warnung.
- Bewohner: Hafenmeister (Motte), Bootsbauer (Papiermann), Herr Klaasen (Fisch), die Kollegin im Amt, die Radiererin, die alte Dame.
- Hauptaufgabe „Die Stadt, die atmet“ in neun Schritten, vier Nebenaufgaben: zwölf Bleistifte, Zeitung von morgen (nur nach Mitternacht), drei Flaschenposten, die alte Dame zum Hafen.
- Sammeln: 12 Fundstücke, 2 Briefe, 14 Schlafsand, Nachtrand-Spur, Sternbild „Der Anker“, 4 Geheimnisse.
- Atmosphäre: Dauerregen (eigener Shader), dichter blauer Nebel, langsamere Zeit (blaue Stunde), 53 Laternen, 4 Leuchtfeuer, Hafenglocken, Nebelhorn und Kontrabass in der Musik.
- Leuchtturm-Insel: Hafenstadt am Horizont, Diorama in der Vitrine, Fährmann bietet nur freigeschaltete Regionen an (die Hafenstadt nach Region 1).
- Leistung:
  - Das Innere des Amtes wird nur gezeichnet, wenn Figur oder Kamera drinnen sind.
  - Die 53 Straßenlaternen-Lichtpunkte sind ein einziger Draw Call.
- Fehler behoben:
  - Die Kollegin startete ihre Aufgabe nie, weil das Gespräch erst nach dem Merker „getroffen“ lief.
  - Am Slip des Zollkanals konnte man bei Flut nicht aussteigen. Slipanlagen haben jetzt einen festen Ausstieg, der Anlege-Radius ist größer.
  - Ungültige Geometrie an Stadtrandzellen.

### Tests

- `tools/phase2_bot.py` spielt die Hafenstadt vollständig durch (64 Prüfungen, ohne Fehler und Warnungen):
  - Wege zu Fuß prüft eine Sonde auf Stufen, Wände und Tinte.
  - Das Boot fährt mit simulierter Eingabe durch Zollkanal, Becken, Schleuse und Fleet.
  - Schubladen-Treppe: Höhe ≤ 1,15 m und Kantenabstand ≤ 2 m zwischen allen Stufen.
  - Entscheidung, Kernerinnerung, alle Nebenaufgaben, Muschelhorn aus dem Amt, Heimfahrt, Scherbe, Vitrine.
- `tools/stadtlogik.py` durchsucht alle 243 302 Zustände der Stadt (Position, drei Glocken, Boot):
  - Amt nur mit Boot und nur mit allen drei Glocken erreichbar.
  - Kein Zustand ohne Rückweg zum Stadttor, auch ohne Muschelhorn.
- `tools/sackgassen.py` prüft jetzt 17 Orte, davon 6 in der Hafenstadt (Amt innen, obere Plattform, Dach, Glockenturm, Speicherdach, Kranbude).
- `tools/phase1_bot.py` läuft weiter fehlerfrei.

### Messwerte (SwiftShader-Testbrowser, 1280 × 720, Stufe Hoch)

| Ort | Draw Calls | Dreiecke |
|---|---|---|
| Region 2, Steg, Blick auf die Stadt | 640 | 2,59 Mio. |
| Region 2, Blick über den Kranhafen | 192 | 2,45 Mio. |

Am Steg ist fast die ganze Stadt im Bild. Die Draw Calls liegen dort über dem Ziel. Für eine RX 5700 ist das unkritisch, echte FPS stehen weiter aus.

### Offen / Risiken

- FPS auf echter Hardware ungemessen. Regen und dichter Nebel kosten auf schwacher Hardware etwas mehr.
- Bootsfahrten wurden im Test mit simulierter Eingabe geprüft, nicht mit echtem Spiel in Echtzeit.
- Fassaden sind noch Kästen mit Fenstertextur, ohne Vorsprünge oder Dachdetails.
- Bewohner bleiben einfache prozedurale Figuren.
- Repo `nachtrand2` auf GitHub fehlt noch.

## Phase 3 – Region 3 „Der Tanzwald“ (erledigt, 02.12.2026)

- Alter Laubwald bei Mondlicht: größere Bäume (Faktor 1,7), alte Eichen um die Lichtung, Glühwürmchen, Kronleuchter in den Ästen, Dielenparkett zwischen den Stämmen.
- Takt-System (`src/systems/rhythm.js`):
  - Walzer im Dreivierteltakt, 84 Schläge pro Minute. Vier Takte Musik, ein Takt Pause.
  - Die Uhr läuft im Spiel, nicht im Ton: Rätsel funktionieren auch stumm, die Musik folgt der Welt.
  - Jedes bewegliche Teil gehört zu Schlag 1, 2 oder 3 (Punkte darauf) und weicht auf seinem Schlag aus. In der Pause erstarrt alles.
  - Eine Bahn ist nur in der Richtung begehbar, in der die Zahlen steigen. Eine Platte pro Schlag.
  - Takt-Anzeige oben im Bild (drei Punkte, Pausenzeichen). Bäume und Glühwürmchen pulsieren mit.
  - Barrierefreiheit: „Takt langsamer“ (etwa 30 %), Stimmgabel hält dann 7 statt 5 Sekunden.
- Musik in Schichten: Spieluhr (immer), Geige (Grille), Kontrabass (Eule), Besen und Pauke (Specht). Jede Schicht schaltet im Wald eine Bewegung frei.
- Stimmgabel (Werkzeug 3):
  - Tab wählt das Werkzeug, F schlägt sie an. Anzeige unten rechts.
  - Hält das Tanzende im Blick fünf Sekunden fest (Seerose, Kronleuchter, auf dem Spiralweg den ganzen Weg).
  - Bringt Glas zum Zerspringen. Öffnet rückwirkend das Gewächshaus in Region 1 und das Flaschenschiff in Region 2.
- Rätsel auf dem Hauptweg, in dieser Reihenfolge (zeigen, üben, verdrehen, verbinden):
  1. Tanzsteg an der Allee: Dielen sinken auf ihrem Schlag, darunter nur Gras.
  2. Mauerblume: versteckt sich, solange Musik spielt. Nur in der Pause erreichbar.
  3. Glasglocke: Grille befreien mit der Stimmgabel.
  4. Seerosen-Moor: zwei Bahnen, die nördliche geht nur nach Westen, die südliche nur nach Osten.
  5. Spiralweg am Mammutbaum: 63 Abschnitte, drei Absätze. Bergauf eine Planke pro Schlag. Die Wipfelstiege ist nur auf der Eins draußen und braucht die Stimmgabel.
  6. Kronleuchter-Brücke: fünf Leuchter kreisen paarweise gegenläufig über dem See und tragen die Figur mit.
  7. Walzer im Pavillon: zwölf Schritte auf leuchtenden Platten, dann erscheint der Tanzpartner.
- Bewohner: Eulen-Dirigent, Mauerblume, Geigen-Grille, Kontrabass-Eule, Trommel-Specht, zwei Tanzschuhe ohne Besitzer, die Kerze, die alte Dame.
- Hauptaufgabe „Der erste Tanz“ in neun Schritten. Nebenaufgaben: Schuhe (drei Spuren eines Seemanns), Kerze (darf im Pavillon ausgehen, erst nach dem Tanz), alte Dame zum Steg.
- Sammeln: 12 Fundstücke, 2 Briefe, 14 Schlafsand, Nachtrand-Spur (Tanzkarte), Sternbild „Die Geige“, 4 Geheimnisse (Stempel, Laterne, Kartensegel, Ariadnefaden).
- Drei Vermessungspunkte: Spieluhrturm, Hochsitz im Moor, Krone des Mammutbaums.
- Neu in der Technik:
  - Bewegte Körper tragen die Figur mit (Kronleuchter). Kollisionen können ausgeschaltet werden (eingefahrene Planken).
  - Kerze tragen: eigenes Licht, bleibt beim Sprung heil, kehrt beim Regionswechsel heim.
  - Leuchtturm-Insel: Tanzwald am Horizont, Diorama in der Vitrine, Freischaltung nach der zweiten Scherbe.
- Fehler behoben, die nur hier auffielen:
  - Teiche aus Tinte waren nachts fast weiß. Ursache: Die Lichtkreise im Teich waren vertauscht und lagen auf der ganzen Fläche statt als schmale Ringe. Ringe korrigiert, Tinte und Spiegelung nachts gedämpft.
  - Geheimnisse auf Dächern und Türmen hatten ihren Hinweis am Boden (Region 1, Turmdach). Höhe wird jetzt übergeben.
  - Erledigt-Meldung der alten Dame nannte in jeder Region „den Hafen“.

### Tests

- `tools/phase3_bot.py`: spielt den Tanzwald vollständig durch. Die Takträtsel laufen in einer Simulation mit festem Zeitschritt: Takt, Figurphysik und Region werden Bild für Bild weitergerechnet, eine Steuerung entscheidet wie eine Spielerin, wann sie den nächsten Schritt wagt. Geprüft wird auch, was nicht gehen darf (Nordbahn gegen die Zahlen, Wipfelstiege ohne Stimmgabel).
- `tools/sackgassen.py`: 6 weitere Orte im Tanzwald.
- `tools/phase1_bot.py` und `tools/phase2_bot.py` laufen weiter.
- Stand 02.12.2026: phase3_bot 62 von 62 Prüfungen bestanden, Sackgassen-Test bestanden, phase1_bot und phase2_bot ohne Fehler, Syntaxprüfung ok.
- `tools/r3_shots.py`: Bilder des Tanzwalds für die README.

### Leistung (Qualität hoch, Ankunft am Steg)

| Ort | Draw-Calls | Dreiecke (alle Durchgänge) |
|---|---|---|
| Steg Tanzwald | 699 | 4,2 Mio. |

Ziel waren 400 Draw-Calls. Nicht erreicht: Jede tanzende Planke, Seerose und jeder Leuchter ist ein eigenes Objekt (63 Spiralplanken, 18 Seerosen, 7 Dielen, 12 Leuchter), und Schatten- und AO-Durchgang zeichnen sie erneut. Auf dem Ziel-PC (RX 5700) unkritisch. Auf schwachen Geräten Qualität „mittel“ wählen.

### Risiken

- Draw-Calls im Tanzwald über dem Ziel (siehe oben). Abhilfe für später: tanzende Teile als InstancedMesh pro Gruppe.
- Takträtsel sind in der Simulation geprüft, nicht mit echter Tastatur und echter Bildrate. Bei Ruckeln (unter 20 Bildern pro Sekunde) kann der Walzer schwer werden. Dafür gibt es „Takt langsamer“.

## Phase 4 – Region 4 „Die Papierwüste“ (erledigt, 03.12.2026)

### Neu

- **Stempelsatz** (`src/systems/stamp.js`): Werkzeug für die F-Taste. Druckstellen sind Rahmen aus Tinte im Boden mit Planquadrat. Je Druckstelle ist festgelegt, welche Form dort hält (Brücke mit Ziel, Treppe mit Ziel, Laterne mit Lichtradius). Alles andere zerfällt zu Konfetti, der Tropfen ist weg. Tinte: 3 Tropfen (+1 Tintenbrunnen, +1 Tintenzisterne), Nachfüllen an Tintenquellen, an jedem entzündeten Leuchtfeuer und mit Zisterne auch am Muschelhorn. Abdrücke werden gespeichert und beim Laden wieder aufgebaut. Abwaschen gibt den Tropfen zurück. Treppen haben oben einen Absatz, damit man sicher auf die Kante tritt.
- **Region 4** (`src/regions/r4.js`, Layout `R4`): Dünen, Atlas-Canyon mit senkrechten Wänden, Treibsand-Senke um einen Tafelberg (Generator: `dunes`, `canyons`, `basins`, `desert`). Papier ist zu glatt zum Klettern (`noClimb`). Eigene Geländetexturen (Papiersand, Atlanten-Schichten, Packpapierwege), Hitzeflimmern im Nachbearbeitungsschritt, Schreibmaschinen-Musik.
- Hauptweg mit fünf Rätseln: Übungslaterne beim Geist, Treppe auf den Atlas-Turm und vermessen (der Wind schreibt „E 6“ in den Sand), Brücke an E6 (B6, C6, F5 tragen keine Brücke), Nadelfeld (fünf Nadeln auf einer Linie zeigen auf die Figur; nur am Ende der Linie zeigen alle gleich), Karawane einholen (Glocke in der Karawanserei, Tische auf Beinen, langsamer als Rennen), Laterne auf die Seekarte in der Druckerei.
- Nebenaufgaben: fünf Druckfehler (Fehlerteufel), Kamel aus Karten (löst sich in der Sonne auf, erholt sich im Schatten von Schirmen und Palmen), alte Dame.
- **Druckstellen in früheren Regionen**: Möwenfels (Leuchtturm-Insel, Treppe), Heuschober (Region 1, Treppe), Kai-Inselchen (Region 2, Brücke), Inselchen mit Bank (Region 3, Brücke). Lohn: je ein Kartenblatt und 10 Schlafsand. Die alten Geheimnis-Schilder „Kai-Inselchen“ und „Inselchen mit Bank“ sind durch diese Druckstellen ersetzt.
- **Insel-Ausbauten** (`UPGRADES` in `texts.js`, Bau in `hub.js`): zwölf Ausbauten von 20 bis 60 Schlafsand, zusammen 475. Wirkungen: Strandlaternen (Strandgut im Kompass), Treibgut-Rechen, Tintenbrunnen, Resonanzkasten (+2 s Stimmgabel), Bootswerkstatt (+25 % Boot), Linsenschleiferei (halbes Schwanken beim Vermessen), Taubenschlag (Stand aller Inseln), Kartenschrank (Werkzeugzeichen der Geheimnisse auf der Karte), Tintenzisterne, Gewächshaus (Schlafsand je kartierter Region pro Nacht), Glockenspiel (Lieder der Sternbilder, jedes neue Lied 6 Schlafsand), Signalmast (Fährmann fährt direkt zu Leuchtfeuern).
- **Hinweissystem**: Kartentisch mit Reitern Archipel, Hinweise, Inseln, Ausbauten. Hinweise nach Region gruppiert, drei Stufen, aufgedeckte Stufen bleiben gespeichert (`save.hints`). Neue Hinweise für Nebenaufgaben in den Regionen 1 bis 3. Nach acht Minuten am selben Schritt erscheint einmal die Richtung als Gedanke.
- Karte: Druckstellen als Rahmen, Planquadrat-Gitter in Region 4.
- Hub: Horizont mit Papierdünen und Riesennadel, Vitrine mit Druckpresse und leuchtender Inselkarte.
- Kollision: Colliders mit `noPush` tragen nur und schieben nicht (kniende Tische der Karawane).

### Fehler gefunden und behoben

- Der Treibsand lag zuerst nicht tief genug, weil der Klippenanstieg im Norden danach noch Höhe dazugab. Senken werden jetzt ganz am Schluss gezogen, der Tafelberg der Oase steckt in der Senke.
- Treppen endeten in der Canyonwand, weil das Gelände dort steiler ansteigt als eine gerade Treppe. Lösung: Atlantenpfeiler in Randhöhe an den Treppenstellen.
- Rampen, die in einen Sockel hineinlaufen, wurden vom Sockel weggeschoben. Treppen enden jetzt vor dem Hindernis, ein Absatz führt hinauf.
- Die Karawane fing nur in Echtzeit an zu laufen (Zeitgeber außerhalb des Spieltakts). Start jetzt über die Spielzeit.
- Auf dem Hang der Oase blockierten die angekommenen Tische den Weg. Sie knien jetzt und schieben nicht.

### Tests

- `tools/phase4_bot.py`: spielt die Papierwüste vom Steg bis zur Lichtscherbe, prüft Fehldrucke, Abwaschen, Treibsand, Kamel, Druckfehler, alle Vermessungen, Sammeln, Hinweisstufen, Ausbauten, Glockenspiel und die Druckstellen auf der Leuchtturm-Insel und in den Regionen 1 bis 3.
- `tools/sackgassen.py`: 7 weitere Orte in der Papierwüste.
- Stand 03.12.2026: phase4_bot 73 von 73 Prüfungen bestanden, Sackgassen-Test bestanden, phase3_bot, phase2_bot und phase1_bot ohne Fehler, Syntaxprüfung ok.
- `tools/r4_shots.py`: Bilder der Papierwüste für die README.

### Leistung (Qualität hoch, Ankunft am Steg)

| Ort | Draw-Calls | Dreiecke (alle Durchgänge) |
|---|---|---|
| Steg Papierwüste | 549 | 2,1 Mio. |

### Risiken

- Draw-Calls über dem Ziel von 400 (wie im Tanzwald).
- Die Karawane und das Kamel sind in der Simulation geprüft. Mit echter Tastatur kann das Aufspringen auf die fahrenden Tische knifflig sein. Wer direkt nach dem Läuten aufsteigt, kommt noch ohne Sprung hinauf, weil die Tische erst langsam aufstehen.
- Der Canyongrund hat als Ausweg die Mündungen zum Strand und eine Treppen-Druckstelle. Ohne Tinte bleibt nur der Weg zur Mündung oder das Muschelhorn.

## Phase 5 – Region 5 „Das Haus am Deich“ (erledigt, 03.12.2026)

### Neu

- **Jahreszeiten-System** (`src/world/season.js`): vier Profile (Frühling 9:36 Uhr, Sommer 13:36, Herbst 17:15, Winter 14:36). Je Profil: Farben von Zenit, Horizont und Sonne, Sonnen- und Himmelslicht, Nebelfarbe und -dichte, Wolkendecke, Sättigung und Farbtöne im Abschluss-Pass, Belichtung, Hitzeflimmern, Wellenhöhe, Meeresspiegel, Gras- und Laubfarbe (jeder Baum etwas anders), Schnee auf Gelände, Halmen und Blättern, Blüten im Gras, Windstärke, Regen, Eis und eine Teilchenart (Blütenblätter, Pollen, Laub, Schnee; ein Draw-Call). Übergang 1,8 s weich überblendet. Andere Regionen setzen alles beim Laden auf neutral zurück (`resetSeasonLook`).
- Shader-Erweiterungen: Gelände (`terrain_v2`: Graston, Schnee nach Neigung und Höhe), Gras (`grass_v3`: Ton, Blütenspitzen, Schnee), Laub (`leaf2`: Ton je Baum, Schnee). Himmel: `atmos.mod` verschiebt Farben, Licht und Nebel.
- **Kartensegel**: Gleiten nur noch mit `tools.sail`. Segel-Modell (alte Seekarte an vier Leinen) öffnet sich beim Gleiten. Regionen können Wind und Aufwind liefern (`glideEnv`). Ausbau `sailBoost` (Behalten in Region 5): einmal pro Flug hebt das Segel beim Öffnen an.
- **Segel-Ziele in früheren Regionen** (`buildGlideTarget` in `kit.js`): Wolkenkuh-Insel (Region 1, jetzt 38 m vom Turmdach und 10 m tiefer), Felsnadel mit Notenständer (Region 3), Tafelberg aus Landkarten (Region 4). Landung oben öffnet das Geheimnis, 10 Schlafsand.
- **Region 5** (`src/regions/r5.js`, Layout `R5`): Generator kann jetzt Inselgruppen (`isles`, auch als Kapsel für den Deich) mit flachem Sockel unter Wasser (`shelf`). Acht Inseln, vier Backsteintreppen über die Tinte (Dachtreppe nach Norden mit Ziegelstufen), endlose Tafel, Wohnzimmerbach mit Sofa als Brücke.
- Jahreszeiten-Mechanik: Winter legt einen Eis-Kollider auf die Tinte (nur im Winter aktiv, Klettern kann nicht unter das Eis rutschen). Frühling hebt Regentonne und Meer, Ranken am Bauklotzturm werden zur Leiter. Sommer schaltet die Blütenbrücke ein und den Bach aus (`waterAt`). Herbst: Westwind 7 m/s schiebt beim Gleiten, halbe Sinkrate, vier Laubwirbel heben an.
- Hauptweg: Wetterhahn (Kartensegel), Anke (vier Zutaten), Torte, Radiererin radiert die Lampe aus und läuft über die Dachtreppe auf den First (wartet, wenn man zurückfällt), Wendung 1 mit Kapuze ab, Entscheidung, „Sechs Kerzen“, Lichtscherbe.
- Rätselwege der Zutaten: Kirschen nur im Sommer über die Blütenbrücke. Schnee nur im Winter auf der Schornsteininsel über das Eis. Äpfel nur im Herbst auf der Apfelinsel (glatte Wände, nur per Segel vom Dachfirst). Blüten nur im Frühling oben auf dem Bauklotzturm (Ranken).
- Nebenaufgaben: Verstecken mit Anke (5 Verstecke), Pfützenhund in den Regen bringen (trocknet im Sommer aus), drei Knicke im endlosen Gartenschlauch, alte Dame zum Steg.
- Sammeln: 12 Fundstücke, 2 Briefe (Schublade; Truhe oder grauer Schuppen je nach Entscheidung), 14 Schlafsand (+6 im Schuppen), Nachtrand-Spur am Ende der endlosen Tafel, 4 Leuchtfeuer, 3 Vermessungspunkte, Sternbild „Die Kerze“ über die Sternenlampe (geht auch am Tag), Geheimnisse für Laterne, Faden und Radiergummi.
- `game.decide()` ist allgemein: Text und Lohn kommen aus `DECISIONS`.
- Hub: Horizont mit Zimmerinseln und Treppen, Vitrine mit Küchentisch, Lampe und sechs Kerzen. Fährmann gibt Region 5 nach der vierten Scherbe frei. Klavier-Musik, je Jahreszeit anders gestimmt.

### Fehler gefunden und behoben

- Der Steg suchte die Küste von der Inselmitte aus und hätte in der Lücke zwischen Deich und Küche angelegt. `buildPier` kennt jetzt einen Startpunkt für die Suche (`scan`).
- Die Radiererin wartete, wenn man schneller war als sie. Sie läuft jetzt auch, wenn man ihren nächsten Wegpunkt schon erreicht hat.
- Das Bücherregal war zu schmal zum Landen, und die Regentonne stand am Hang. Beides auf die Ebene verlegt, Regal 1,6 m tief.
- Inselränder waren steiler als 44°: Vom Eis kam man nur kletternd an Land und konnte dabei unter das Eis rutschen. Jetzt hat jede Insel außer der Apfelinsel einen flachen Sockel unter Wasser, die Böschung oberhalb des Eises ist begehbar, und Klettern stoppt an der Eisoberfläche.
- Laub- und Schneeteilchen wurden direkt vor der Kamera riesig. Punktgröße begrenzt, nah ausgeblendet.

### Tests

- `tools/phase5_bot.py`: spielt das Haus am Deich vom Steg bis zur Lichtscherbe. Prüft gesperrte Türen und gesperrtes Gleiten ohne Segel, alle vier Türen und Profile, Eis, Blütenbrücke, trockenen Bach, Regentonne, Ranken, Herbstflug zur Apfelinsel und die Gegenprobe im Frühling, die Verfolgung, Wendung 1, die Entscheidung, den Aufschwung, „Sechs Kerzen“, alle Nebenaufgaben, Sammeln, Vermessung, Sternbild, Speichern der Jahreszeit und die drei Segel-Ziele in den Regionen 1, 3 und 4.
- Stand 03.12.2026: phase5_bot 81 von 81 Prüfungen bestanden. phase1_bot, phase2_bot, phase3_bot, phase4_bot und Sackgassen-Test ohne Fehler. Syntaxprüfung ok.
- `tools/sackgassen.py`: 9 weitere Orte im Haus am Deich.
- `tools/r5_shots.py`: Bilder für die README (dieselbe Ansicht in vier Jahreszeiten, Eis, Blütenbrücke, Dachfirst).

### Leistung (Qualität hoch)

| Ort | Draw-Calls | Dreiecke (alle Durchgänge) |
|---|---|---|
| Steg Haus am Deich (Herbst) | 557 | 2,2 Mio. |
| Küche (Herbst) | 468 | 2,2 Mio. |
| Küche (Winter) | 431 | 2,2 Mio. |

### Risiken

- Die Wege (Treppen, Eis, Blütenbrücke, Herbstflug, Verfolgung) sind in der Simulation geprüft, nicht mit echter Tastatur. Der Herbstflug zur Apfelinsel braucht etwas Steuerung: zuerst durch den Laubwirbel, dann auf die Insel zu.
- Die Uhrzeit steht im Haus am Deich still (jede Jahreszeit hat ihre eigene). Beim Verlassen gilt wieder die Uhrzeit von vor dem Besuch.
- Das Gleiten ist jetzt an das Kartensegel gebunden. Frühere Regionen brauchen es nicht, das prüfen die Bots der Phasen 1 bis 4.

## Phase 6 – Region 6 „Die Sturmnacht“ (erledigt, 03.12.2026)

### Neu

- **Henriks Laterne** (`src/world/lantern.js`, Werkzeug `lantern`): Laterne in der linken Hand der Figur mit eigenem Punktlicht. Brennt von selbst in dunklen Regionen oder nachts. Gemeinsame Shader-Werte `uLanternPos` und `uLanternR` (9 m, mit dem Ausbau `lanternWide` 14 m). Zwei Materialien: Tintenschrift (nur im Laternenlicht lesbar) und Wege aus Licht (Planken, die nur nahe der Laterne tragen).
- **Blitz** im Himmel (`sky.js`): `atmos.mod.flash` hellt Zenit, Horizont und Nebel auf und macht das Hauptlicht für einen Moment zum Blitz aus wechselnder Richtung mit Schatten. `glow` ist das Wetterleuchten am Horizont.
- **Region 6** (`src/regions/r6.js`, Layout `R6`): Sandbank mit Wrack (Leck, Deck, Planke, Mast mit Krähennest), vier Klippen in der Brandung, Hallig mit Warft, Turm (Galerie, Lampenraum, Leiter), Funkraum, Meeresgrund mit drei Tintentümpeln und Glaswellen-Ring.
- **Blitz-Rhythmus**: fester Zyklus von 27,9 s: zweimal (1,5 s Wetterleuchten, 4,2 s fest, 3 s dunkel), dann einmal doppelt mit 6 s fest. Die Glaswellen sind Rampen-Kollider, die nur im Blitz aktiv sind. Im Shader schmilzt die Welle in die bewegte See und wird unsichtbar, im Blitz steht sie als Glas. Meer, Wolken und Gischt stehen im Blitz still (eigene Meerzeit). Blitzstrahl, Donner, Grollen beim Wetterleuchten.
- Hauptweg: Laterne im Wrack, Brandung, fünf Wörter (Wrack, Boje, Warftstein, umgedrehtes Boot, Ankerstein), Funkraum mit Spiegel (Wendung 2: der Fährmann ist Henrik), Radiererin, Entscheidung „Die Sturmnacht“ mit Ansage, dass sie das Ende verändert, Licht im Turm, Kernerinnerung „Mach das Licht an“, Lichtscherbe. Danach Stille: kein Regen, Morgengrauen (6:05 Uhr), die Wellen bleiben Glas, das Licht dreht sich.
- Behalten: Laterne leuchtet weiter (`lanternWide`), Brief auf der Galerie. Loslassen: graue Tür am Turmfuß verschwindet, Brief dahinter.
- Nebenaufgaben: Möwen rufen Uhrzeiten, die Uhr im Funkraum muss auf 2:17. Seenotretter aus Kork braucht sein Fernglas vom Meeresgrund. Alte Dame zum Turm führen.
- Sammeln: 12 Fundstücke, 2 Briefe, 14 Schlafsand, Nachtrand-Spur (Zimmerschlüssel 6), 4 Leuchtfeuer, 3 Vermessungspunkte, Sternbild „Der Turm“ (Sternkarte im Funkraum), 2 Faden- und 1 Radiergummi-Geheimnis.
- Die Laternen-Geheimnisse in den Regionen 2 bis 5 öffnen sich mit der Laterne (je 10 Schlafsand und ein Text).
- Die Schuhe aus dem Tanzwald gehören Henrik: im Gespräch im Funkraum und im letzten Brief aufgelöst.
- Hub: Horizont mit Hallig, Turm und Wetterleuchten, Vitrine mit Turm, Funkgerät und Laterne. Fährmann gibt Region 6 nach der fünften Scherbe frei. Musik: Sturmorchester (Streicher, Pauke, Blech), nach dem Licht fast Stille.
- Debug-Menü: Sturmnacht-Knöpfe (Laterne, alle Wörter, Sturm still, Blitz jetzt, Teleports).

### Fehler gefunden und behoben

- Der Sturm lief schon im Probelauf von `mergeStatic` und hätte Aufgaben auslösen können. Die Region rechnet jetzt erst nach `onEnter`.
- Der Durchgang im Leck war 1,6 m hoch und damit für die Figur zu niedrig. Jetzt 2,3 m.
- Die Planke aufs Deck lag am Heck im Wasser. Sie liegt jetzt an der Seite zur Sandbank.
- Wer auf einer Welle speichert, wäre nach dem Laden in einer Schleife in die Tinte gefallen. Die Figur wird beim Laden auf die nächste Klippe gesetzt.
- Wellen sahen im Dunkeln wie helle Platten auf dem Meer aus. Sie werden jetzt beim Schmelzen unsichtbar.

### Tests

- `tools/phase6_bot.py`: spielt die Sturmnacht vom Steg bis zur Lichtscherbe in einer Bild-für-Bild-Simulation. Prüft den Rhythmus, die Gegenprobe im Dunkeln, die Laterne, Tintenschrift ohne und mit Laterne, Weg aus Licht ohne und mit Laterne, alle fünf Wörter, Wendung 2, beide Entscheidungen, das Morgengrauen, alle Nebenaufgaben, Sammeln, Speichern auf einer Welle und die vier Laternen-Geheimnisse.
- Stand 03.12.2026: phase6_bot 62 von 62 Prüfungen bestanden. phase1_bot bis phase5_bot, Sackgassen-Test (mit 8 Orten der Sturmnacht) und Syntaxprüfung ohne Fehler.
- phase5_bot: Der Herbstflug zur Apfelinsel scheiterte im Bot auch mit dem Stand von Phase 5. Ursache war der Bot: Er sprang ab, bevor der Wind vom Frühling (nach Süden) auf Herbst (nach Osten) gedreht hatte. Jetzt wartet er 6 Sekunden auf dem First und lässt das Segel über dem Ziel los. Am Spiel selbst war nichts falsch.
- `tools/sackgassen.py`: 8 weitere Orte in der Sturmnacht.
- `tools/r6_shots.py`: Bilder für die README (Blitz, Dunkel, Wetterleuchten, Wrack, Weg aus Licht, Turm, Morgengrauen).

### Leistung (Qualität hoch)

| Ort | Draw-Calls | Dreiecke (alle Durchgänge) |
|---|---|---|
| Steg Sturmnacht | 472 | 2,1 Mio. |
| Hallig | 364 | 2,0 Mio. |

### Risiken

- Die Brandung ist in der Simulation mit Rennen geprüft. Mit echter Tastatur braucht man das Gefühl für den Takt: beim ersten Blitz loslaufen, nicht beim Wetterleuchten.
- Die Uhrzeit steht in der Sturmnacht still (2:17 Uhr, nach dem Licht 6:05 Uhr). Beim Verlassen gilt wieder die Uhrzeit von vor dem Besuch.
- Blitze sind hell. „Weniger Bewegung“ in den Einstellungen dämpft sie auf etwa ein Drittel und schaltet das Wackeln ab. Ein eigener Schalter nur für Blitze fehlt noch.

## Phase 7 – Region 7 „Das Wartezimmer“ (erledigt, 04.12.2026)

### Neu

- **Durchsichtigkeit**: `player.ghost` und `player.fade`. Nebelzonen der Region füllen `fade` in 1,8 s, dann ist die Figur durchsichtig (Modell-Deckkraft, kein Schatten). Glaswände sind Kollider mit `glass: true`, die beim Wegschieben übersprungen werden, solange die Figur durchsichtig ist. Durchsichtig sind nur Interaktionen mit `ghostOk` erlaubt (Gespräche, Namenskarten), sonst zeigt die Anzeige „Du kannst nichts greifen“. Namenskarten (`card_*`) machen wieder fest. Beim Laden einer Region ist man immer fest.
- **Ariadnefaden** (Werkzeug `thread`, mit Tab wählbar): `buildAnchor` in `kit.js` (zwei Ringpfähle, Faden sichtbar, in beide Richtungen), `game.pullAlong()` zieht die Figur einen Punktweg entlang. Im Flurlabyrinth zeichnet die Region den eigenen Faden mit, F zieht daran zurück zum Eingang. Der alte rote Faden der Strickerin liegt durch die richtigen Türen und ist nur mit eigenem Faden sichtbar.
- Faden-Geheimnisse in Region 2 bis 6 öffnen sich (`THREAD_SECRETS`, je 10 Schlafsand).
- **Region 7** (`src/regions/r7.js`, Layout `R7`): Wartehalle mit Bögen, Glasdach, Firststeg, Galerie und Treppe, drei Gleise bis ins Meer, Lok mit Dampf, Gepäckaufbewahrung aus Glas, Anzeigetafel mit Stellpult (vier Hebel), graue Gepäckaufgabe. Flurlabyrinth aus fünf Räumen mit je drei Türen, falsche Flure setzen unbemerkt an den Eingang zurück, Endraum mit Hintertür, Leiter aufs Dach und Uhrturm. Speisesaal mit Scherenschnitt-Gästen, Küchendampf, Pflegerin im Durchgang, Personalraum mit Hintertür, Deckenbild mit Sternen. Heimgarten mit Wäscheleinen, Teich mit Insel, Glaszaun und Sprühnebel.
- Hauptweg: Strickerin, Gepäckaufbewahrung (Durchsichtigkeit lernen), Faden, I L S E (Tafel per Faden, Labyrinth, Personalraum, Teichinsel), die alte Dame wird mit jedem Buchstaben deutlicher, Anzeigetafel (Henrik 2:17, Ilse 2:31, Anke 16:00, Walter Brandt 19:62), Ankes Besuch, Entscheidung, Kinderzeichnung, Kernerinnerung „Omas Karte“, Lichtscherbe.
- Behalten: Faden zieht doppelt so schnell (`threadFast`), Brief unter der Tafel. Loslassen: graue Gepäckaufgabe öffnet sich, Brief darin.
- Nebenaufgaben: Fahrkarte für Herrn Brandt, Pendel für die Uhr ohne Zeiger, Kellner aus Papier zurück in den Speisesaal.
- Sammeln: 12 Funde, 2 Briefe, 14 Schlafsand, Nachtrand-Spur, 4 Leuchtfeuer, 3 Vermessungspunkte, Sternbild „Die Stricknadeln“, 3 Radiergummi-Geheimnisse.
- Freischaltung: Region 7 öffnet sich, wenn die Scherben aus Region 5 und 6 eingesetzt sind. Hub: Horizont mit Halle und Gleisen, Vitrine mit Bank, Tafel und rotem Faden. Musik: Uhrticken und einzelne Klaviertöne.
- Debug-Menü: Wartezimmer-Knöpfe (Faden, durchsichtig, fest, I L S E, Tafel, Teleports).

### Fehler gefunden und behoben

- Beim Laden eines Spielstands landete die Figur auf dem Dach, wenn sie unter einem Dach gespeichert hatte (Halle, Flure, Speisesaal, auch die Hütte in Region 6). Jetzt wird der Boden unter der gespeicherten Höhe gesucht.
- Der Steg suchte die Küste von der Inselmitte aus und hätte mitten in der Halle angelegt. `scan` gesetzt.
- Beim Zurückziehen vom Teich landete man vor dem Pfahl im Wasser. Der Faden setzt jetzt hinter dem Pfahl ab.
- Viele Figuren in der Halle kosteten am Steg Draw-Calls. Bewohner werden in dieser Region erst ab 60 m gezeichnet.

### Tests

- `tools/phase7_bot.py`: spielt das Wartezimmer vom Steg bis zur Lichtscherbe. Prüft Glaswand fest und durchsichtig, nichts greifen, Namenskarten, Hebeltüren, alle drei Faden-Anker, falsche Flure, den Weg nach dem alten Faden, Heimweg-Faden, die Pflegerin, den Glaszaun, die vier Buchstaben, die Anzeigetafel, Ankes Besuch, beide Entscheidungen, Kernerinnerung, Nebenaufgaben, Sammeln, Laden und die Faden-Geheimnisse in Region 2 bis 6.
- Stand 04.12.2026: phase7_bot 71 von 71 Prüfungen bestanden. phase1_bot bis phase6_bot, Sackgassen-Test (mit 9 Orten im Wartezimmer) und Syntaxprüfung ohne Fehler.
- `tools/sackgassen.py`: 9 weitere Orte im Wartezimmer.
- `tools/r7_shots.py`: Bilder für die README.

### Leistung (Qualität hoch)

| Ort | Draw-Calls | Dreiecke (alle Durchgänge) |
|---|---|---|
| Steg Wartezimmer | 565 | 2,0 Mio. |

### Risiken

- Durchsichtigkeit, Faden und Labyrinth sind in der Simulation geprüft, nicht mit echter Tastatur.
- Am Steg sind es etwa 565 Draw-Calls (Planziel 400). Wie bei Region 5 liegt das an vielen Einzelteilen. Am echten PC mit F3 prüfen.
- Die Uhrzeit steht im Wartezimmer still (15:24 Uhr). Beim Verlassen gilt wieder die Uhrzeit von vorher.

## Phase 8 – Region 8 und Finale (erledigt, 08.12.2026)

### Neu

- **Skizzenbild**: neuer Abschnitt im Abschluss-Shader (`uSketch`): Kanten aus der Helligkeit (Sobel), diagonale Schraffur je nach Helligkeit, Papierfarbe mit Korn. Kräftige Farben (Sättigung über etwa 0,3) bleiben farbig. Wird beim Verlassen zurückgesetzt.
- **Region 8** (`src/regions/r8.js`, Layout `R8`): Papierblatt ohne Meer, Riss im Osten und Graben im Westen als Leere, Krümelberge, Hochebene mit Schulranzen (offene Vorderseite, Pult, Fernrohr), Ufer der Abdrücke mit sieben Inselumrissen, Papierkante mit Rissstreifen.
- **Skizzen-Echos**: A = Druckstelle `riss` (Brücke) plus Graphitschatten, in dem die Laterne auch am Tag zündet (`region.darkAt`). B = Krümelturm mit Leiter, Segelflug zur schwebenden Papierinsel, Faden-Anker zurück. C = Glasring mit Nebel, Namenskarte, Laken-Durchgang auf den Krümelvorsprung. Jedes gelöste Echo zeichnet einen Treppenflug (Kollider erst aktiv, wenn fertig gewachsen).
- **Radiergummi** (`eraser`, Tab/F): graue Blöcke (`greyBlock`, gespeichert in `erased`) und Radiergummi-Geheimnisse in Region 1, 4, 5, 6, 7 (`ERASER_SECRETS`, je 10 Schlafsand). Nicht benutzbar, solange man durchsichtig ist.
- Hauptweg: drei Echos, Ufer (losgelassene Entscheidungen leuchten farbig, behaltene zeigen „hier ist nichts“), Gespräch am Ufer, langes Gespräch im Ranzen (drei Antwortrunden, nur der Ton ändert sich), Radiergummi, grauer Fleck auf dem Pult, Brief „Der letzte Brief von Henrik“, Kernerinnerung „Der erste Radiergummi“, Lichtscherbe. Danach vier freie Themen (Henrik, Anke, Karte, Ende). Erst wenn alle gefragt sind, gilt das Gespräch als vollständig (`flags.r8talk`).
- Nebenaufgaben: Anspitzer unter grauem Block für den Bleistiftstummel, die alte Dame mit dem Stadtplan zum Steg. Sammeln: 12 Funde, 2 Briefe, 14 Schlafsand, Nachtrand-Spur „Portiersglocke aus Papier“, 4 Leuchtfeuer, 3 Vermessungspunkte, Sternbild „Der Radiergummi“.
- **Finale** (`src/systems/finale.js`): Lichtsockel mit acht Scherben führt in den Lampenraum (Szene `lampe`), dort Henrik, Radiererin, alte Dame, Kartentisch, Luke zurück. Drei Enden als Kamerafahrten: Licht (Linse zündet, Strahl, Henriks Fähre fährt heim, behaltene Inseln glühen), Flut (Karte sinkt, Inseln treiben leuchtend davon), Gemeinsame Karte (die letzte Insel wird auf die Karte gezeichnet, eine neue Insel steigt auf). Gesperrt mit genauer Angabe, was fehlt.
- **Echte Welt** (Szene `welt`): Zimmer im Pflegeheim bei Morgengrauen. Kein Bloom, kein Korn, keine Vignette, keine Farbtönung, kein Nebel. Nur Umsehen mit der Maus. Pro Ende ein eigener Ablauf (Ilse sagt „Mira.“ / Mira faltet die Karte ein / Ilse zeichnet eine Insel und schreibt „Mira“).
- Epilog als Bildfolge (ein Standbild je Region, Losgelassenes grau) und Abspann über dem Archipel. Danach weiterspielen auf der Leuchtturm-Insel, `endings` und `flags.finished` im Spielstand, Enden im Tagebuch. Leertaste überspringt.
- **Versunkenes Hotel** (Szene `hotel`): Tintenfleck vor dem Steg der Leuchtturm-Insel. Mit Radiergummi und acht Nachtrand-Spuren. Eingangshalle unter Wasser mit Uhr, Portiersglocke, Schlüsselbrett, Postkarte „Für Mira, vom Hotel Nachtrand.“ und Ausgang „Auftauchen“.
- Szenen-Regionen werden nie als Spielstand-Ort gespeichert. Ein Spielstand in einer Szene startet auf der Leuchtturm-Insel. Das Muschelhorn bleibt dort still.
- Hub: Vitrine mit Ranzen und Radiererin, Horizont mit umgeschlagenem Papierblatt. Klang: Soloklavier mit Motiven aller Regionen (r8), Akkord (Lampenraum), Uhr, Vögel und Auto in der Ferne (echte Welt), Spieluhr und Blasen (Hotel). Debug-Menü: Unterseite-Knöpfe, „Alles für das Finale“, Lampenraum, alle drei Enden, Hotel.

### Fehler gefunden und behoben

- Szenen ohne Gelände-Boden: Die Figur landete auf dem Dach von Zimmer und Hotel. Sie wird jetzt auf den Boden innen gesetzt.
- Gelände und Fußboden flimmerten im Zimmer und im Hotel. Fußboden liegt jetzt etwas höher.
- Lampenraum hatte keinen Ausgang, wenn man „Noch nicht“ wählt. Luke ergänzt.
- Lampenlicht war im Ende „Das Licht“ stark überstrahlt. Helligkeit gesenkt, Strahl zeigt jetzt in Fahrtrichtung der Fähre.

### Tests

- `tools/phase8_bot.py`: spielt die Unterseite vom Steg bis zur Scherbe (Riss ohne und mit Brücke, Laterne am Tag nur im Schatten, Segel, Faden, Glaswand fest und durchsichtig, Laken, Treppe, Ufer, Gespräche, Radiergummi, Nebenaufgaben, Sammeln), dann Hotel, Lampenraum und alle drei Enden im schnellen Ablauf. Prüft die Sperre des dritten Endes und die Radiergummi-Geheimnisse in Region 1, 4, 5, 6 und 7.
- Stand 08.12.2026: phase8_bot 73 von 73 Prüfungen bestanden, alle drei Enden automatisch erreicht. phase1_bot bis phase7_bot und Sackgassen-Test ohne Fehler (phase5_bot hatte im ersten Lauf einen Zeitfehler an der kleinen Tür, im zweiten Lauf bestanden; die Tür selbst funktioniert, einzeln geprüft).
- `tools/sackgassen.py`: 7 Orte in Region 8, Ausgänge von Lampenraum und Hotel.
- `tools/r8_shots.py`: Bilder für README und Epilog (`docs/screenshots/r8-skizze.jpg` wird im Epilog gebraucht).

### Leistung (Qualität hoch)

| Ort | Draw-Calls | Dreiecke (alle Durchgänge) |
|---|---|---|
| Steg Unterseite | 389 | 1,9 Mio. |

### Risiken

- Die Enden sind im schnellen Ablauf geprüft und einzeln als Bilder angesehen, nicht in voller Länge mit echter Maus (Umsehen in der echten Welt).
- Das Skizzenbild hängt von Helligkeit und Kanten ab. Auf sehr hellen Bildschirmen kann die Hochebene sehr weiß wirken.
- Die Figuren im Zimmer sind einfache Modelle. Die echte Welt wirkt dadurch eher wie ein Modellzimmer als fotorealistisch.
- Die Epilog-Bilder sind Screenshots aus den Tests. Eines davon (Hafenstadt) zeigt noch Reste der Anzeige.

## Phase 9 – Feinschliff und Veröffentlichung (erledigt, 08.12.2026)

### Neu

- **Tastenbelegung**: 15 Aktionen frei belegbar (Einstellungen > Steuerung). Die Eingabe übersetzt die gedrückte Taste in den Standard-Code, deshalb funktioniert die Belegung überall (Spiel, Gespräch, Werkzeuge). Doppelte Tasten werden getauscht. Esc, F-Tasten und Zahlen bleiben fest. Zahlen 1–5 wählen Werkzeuge direkt.
- **Gamepad komplett (Xbox-Belegung)**: Belegung je Lage (Spiel, Gespräch, Menü, Kamerafahrt, Fotomodus). Im Gespräch wählt das Steuerkreuz die Antwort. In allen Menüs (Titel, Pause, Einstellungen, Tagebuch, Karte, Fotomodus) bewegt Steuerkreuz oder Stick die Auswahl, A bestätigt, links/rechts verstellt Regler und Listen (`src/ui/padnav.js`). LB/RB wechseln Werkzeuge. Hilfe-Tabelle in den Einstellungen.
- **Fotomodus (P)** (`src/systems/photo.js`): freie Kamera bis 30 m um die Figur, nie unter Boden oder Wasser. Tageszeit, sechs Filter (Schwarzweiß, Sepia, Cyanotypie, Abendlicht, Tuschezeichnung), Tiefenschärfe mit Fokus und Blende (eigener Tiefen-Durchgang, nur im Fotomodus aktiv), Belichtung, Brennweite, Neigung, Figur ein/aus. Enter speichert ein PNG. Beim Verlassen wird alles zurückgesetzt.
- **Barrierefreiheit komplett**: Untertitel in drei Größen und mit drei Hintergründen, Formen zusätzlich zur Farbe im Kompass, „Keine Blitze“ (ruhiges Leuchten statt Blitz, kein Blitzstrahl, kein Wackeln), Warnung vor der ersten Fahrt in die Sturmnacht, „Zeitkritische Rätsel langsamer“ gilt jetzt auch für den Blitz-Rhythmus (vorher nur Tanzwald).
- **Neues Spiel+ „Die zweite Karte“** (`src/systems/ngplus.js`): im Titel, sobald ein Ende erreicht ist. Werkzeuge, Ausbauten, Muschelhorn, Enden und Sternbilder bleiben, alles andere beginnt neu. Tageshimmel (blauer, klarer, weniger Dunst), Nächte vergehen viermal so schnell. In jeder Region stehen die Vermessungspunkte neben einem anderen Leuchtfeuer, der alte Ort wird zur neuen Peilmarke. 16 Tagesfunde (zwei je Region), im Tagebuch unter Funde. Am Ende ein kurzes Gespräch mit Mira mit drei Antworten.
- **Spielstand als Datei**: sichern im Pausenmenü, laden im Titel. Prüft Format und Version.
- **Leistung**: kleine Einzelteile (Bewohner, Sammelsachen, Leuchtpunkte, bewegliche Kleinteile unter 6 m) werden ab etwa 110 m (je nach Stufe 77 bis 176 m, größere Teile weiter) nicht mehr gezeichnet, auch nicht im Schatten. Beim Vermessen, im Fotomodus und bei Sternbildern gilt die vierfache Weite. Umsetzung über Render-Ebenen, die Spiellogik merkt davon nichts.
- **Balancing**: Schlafsand-Rechnung geprüft (siehe unten). Keine Preisänderung nötig.
- Epilog-Bilder ohne Anzeige-Reste (Region 1 neu aufgenommen, Region 2 anderes Bild).
- README neu als Spielseite mit Bildern, Entwicklungsgeschichte nach `docs/ENTWICKLUNG.md`, Leistungstabelle `docs/leistung.md`, `.nojekyll` für GitHub Pages. Version 1.0.0.

### Leistung (Draw-Calls am Steg, Stufe Hoch)

| Region | vorher | nachher |
|---|---|---|
| Leuchtturm-Insel | 392 | 364 |
| Weiden | 580 | 396 |
| Hafenstadt | 554 | 486 |
| Tanzwald | 700 | 571 |
| Papierwüste | 505 | 434 |
| Haus am Deich | 516 | 384 |
| Sturmnacht | 445 | 353 |
| Wartezimmer | 505 | 491 |
| Unterseite | 364 | 326 |

Stufe Niedrig: jetzt 127 bis 168 Draw-Calls (vorher bis 469). Alle Werte in `docs/leistung.md`.

### Balancing: Schlafsand

- Häufchen je Region: 39 bis 54, zusammen 353.
- Geheimnisse für Laterne, Faden und Radiergummi: je 10, dazu Nebenaufgaben (8 bis 15), Kartenblätter (je 10), Strandgut jede Nacht.
- Grob kumuliert: nach Region 1 etwa 70, nach Region 4 etwa 290, nach Region 6 etwa 440, am Ende über 570.
- Alle zwölf Ausbauten kosten zusammen 475. Die teuersten (Glockenspiel 55, Signalmast 60) werden damit etwa ab Region 6 bis 7 bezahlbar. Das passt zum Zweck (Schnellreise kurz vor dem Finale). Keine Änderung.

### Tests

- `tools/phase9_bot.py`: 65 von 65 Prüfungen bestanden. Tastenbelegung (auch per Menü), simuliertes Gamepad in Spiel, Menü und Gespräch, Fotomodus mit echtem PNG-Download, Barrierefreiheit (Untertitel, Formen, Blitz-Warnung, keine Blitze, langsamer), Spielstand-Datei hin und zurück, Neues Spiel+ in allen acht Regionen (versetzte Punkte vermessbar, alle 16 Tagesfunde), Ende im Neuen Spiel+ und Gespräch mit Mira.
- `tools/durchgang.py`: Leistung aller Regionen auf allen vier Stufen.
- phase1_bot bis phase8_bot und Sackgassen-Test (jetzt mit Lampenraum und Hotel): alle bestanden. phase5_bot hatte wieder den Zeitfehler an der kleinen Tür; die Prüfung wartet jetzt länger, im zweiten Lauf bestanden.

### Risiken

- Draw-Calls auf Hoch liegen in Tanzwald, Hafenstadt, Wartezimmer und Papierwüste über dem Ziel 400 (434 bis 571). Im Tanzwald liegen auch die Dreiecke über 3 Mio. (4,2 Mio.). Für eine RX 5700 unkritisch, echte Bildraten fehlen weiter.
- Das Gamepad ist nur simuliert getestet, nicht mit einem echten Xbox-Controller.
- Versetzte Vermessungspunkte im Neuen Spiel+ stehen auf ebenem, freiem Boden neben einem Leuchtfeuer. Ob jeder davon zu Fuß bequem erreichbar ist, prüft der Bot nicht (er setzt die Figur hin).
- Die Tiefenschärfe im Fotomodus zeichnet die Szene ein zweites Mal. Auf schwachen Rechnern ruckelt der Fotomodus mit Tiefenschärfe.
- GitHub Pages muss noch einmal in den Repo-Einstellungen eingeschaltet werden.

## Veröffentlichung

- 08.12.2026: Repo https://github.com/RexJonas333/nachtrand2 angelegt (von Jonas), kompletter Verlauf hochgeladen (Branch `main`).
- GitHub Pages: muss einmal in den Repo-Einstellungen eingeschaltet werden (Settings > Pages > Source: Deploy from a branch, Branch `main`, Ordner `/ (root)`). Die Schnittstelle dafür ist von hier aus gesperrt.
- Adresse danach: https://rexjonas333.github.io/nachtrand2/
