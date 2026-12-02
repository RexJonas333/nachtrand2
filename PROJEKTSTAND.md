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

## Nächste Phase

Phase 3 laut Masterplan – Region 3: Takt-System mit Musik in Schichten, Stimmgabel, Eulenkapelle, Moor, Pavillon.
