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

## Nächste Phase

Phase 1:
- Leuchtturm-Insel als Heimat.
- Vollständiges Kartografie-System: Vermessen mit Zielspiel, Kartensiegel, Stempel.
- Region 1 „Wäscheleinen-Weiden“ komplett.
- Intro mit dem Fährmann.
