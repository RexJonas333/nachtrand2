# Nachtrand II – Das Archipel Unterlid

Ein surrealistisches Traum-Spiel im Browser. Du bist eine Kartografin mit einer Kompassrose als Gesicht. Inseln aus Erinnerungen treiben auf einem Meer aus Tinte. Was du vermisst, bleibt. Was du nicht vermisst, verschiebt sich, sobald du wegsiehst.

Du vermisst acht Inseln, sprichst mit ihren Bewohnern, sammelst Lichtscherben für einen erloschenen Leuchtturm und entscheidest, welche schweren Erinnerungen bleiben dürfen. Am Ende wartet ein Lampenraum, drei mögliche Enden und ein Zimmer, das nicht mehr zum Traum gehört.

**Version 1.0.0** · vollständig durchspielbar · läuft ohne Installation im Browser · alles (Welt, Figuren, Musik, Geräusche) entsteht im Code

![Titel](docs/screenshots/titel.jpg)

| | |
|---|---|
| ![Ankunft auf den Wäscheleinen-Weiden](docs/screenshots/r1-ankunft.jpg) | ![Vermessung durch das Fernrohr](docs/screenshots/r1-vermessung.jpg) |
| ![Gezeichnete Karte](docs/screenshots/r1-karte.jpg) | ![Hafenstadt](docs/screenshots/r2-markt.jpg) |
| ![Tanzwald](docs/screenshots/r3-kapelle.jpg) | ![Papierwüste](docs/screenshots/r4-oase.jpg) |
| ![Haus am Deich](docs/screenshots/r5-jahreszeiten.jpg) | ![Sturmnacht](docs/screenshots/r6-morgen.jpg) |
| ![Wartezimmer](docs/screenshots/r7-halle.jpg) | ![Die Unterseite der Karte](docs/screenshots/r8-skizze.jpg) |
| ![Ufer der Abdrücke](docs/screenshots/r8-ufer.jpg) | ![Ende „Die Flut“](docs/screenshots/finale-flut.jpg) |
| ![Die echte Welt im Morgengrauen](docs/screenshots/finale-welt.jpg) | ![Neues Spiel+: Die zweite Karte bei Tag](docs/screenshots/zweite-karte.jpg) |
| ![Fotomodus mit Tiefenschärfe](docs/screenshots/fotomodus.jpg) | ![Ende „Das Licht“](docs/screenshots/finale-licht.jpg) |

## Spielen

**Online:** https://rexjonas333.github.io/nachtrand2/

**Lokal (Windows):**

1. Ordner entpacken, z. B. nach `C:\ClaudeChatProgram\Nachtrand2`.
2. Ein **neues** cmd-Fenster öffnen und eingeben:
   ```
   cd /d C:\ClaudeChatProgram\Nachtrand2
   python -m http.server 8000
   ```
3. Im Browser `http://localhost:8000` öffnen. Das cmd-Fenster bleibt offen, solange du spielst. Danach kannst du es schließen.

Ein Doppelklick auf `index.html` reicht nicht: Browser laden Module nur über einen Server.

Empfohlen: aktuelles Chrome, Edge oder Firefox mit WebGL 2. Ziel: 60 Bilder pro Sekunde auf der Stufe **Hoch** in 1080p mit einer Mittelklasse-Grafikkarte (z. B. Radeon RX 5700). Langsamere Rechner nehmen **Mittel** oder **Niedrig**, die automatische Anpassung ist eingeschaltet.

## Was dich erwartet

- **Kartografie als Kern:** Leuchtfeuer anzünden, von Vermessungspunkten aus anpeilen, die Karte füllt sich Strich für Strich. Eigene Stempel auf der Karte, Schnellreise zwischen Leuchtfeuern.
- **Acht Regionen mit eigener Traumregel:** Wäscheleinen-Weiden, eine Hafenstadt mit Gezeiten in jedem Viertel, ein Wald, der im Takt tanzt, eine Wüste aus Papier, ein Haus, in dem jedes Zimmer eine andere Jahreszeit hat, eine Sturmnacht, in der die Wellen nur im Blitz fest sind, ein Wartezimmer, in dem man durchsichtig wird, und die Unterseite der Karte, wo nur gilt, was gezeichnet ist.
- **Acht Werkzeuge:** Messfernrohr, Faltboot, Stimmgabel, Stempelsatz, Kartensegel, Henriks Laterne, Ariadnefaden, Radiergummi. Jedes öffnet Neues, auch in alten Regionen.
- **Bewohner und Entscheidungen:** gesprochene Murmelsprache mit Untertiteln, Nebenaufgaben, vier schwere Erinnerungen, die du behältst oder loslässt.
- **Leuchtturm-Insel als Heimat:** zwölf Ausbauten für Schlafsand, Archiv der Erinnerungen, Strandgut jede Nacht, Sternbilder.
- **Finale:** drei Enden, eine Szene in der echten Welt, Epilog und Abspann. Und für Neugierige ein versunkenes Hotel.
- **Neues Spiel+ „Die zweite Karte“:** nach dem ersten Ende im Titelmenü. Das Archipel bei Tag mit klarerem Himmel und kurzen Nächten. Werkzeuge und Ausbauten bleiben, die Karte beginnt leer. Die Vermessungspunkte stehen woanders, der alte Ort wird zur Peilmarke. 16 Tagesfunde und am Ende ein Gespräch mit Mira.
- **Fotomodus (P):** freie Kamera, Tageszeit, sechs Filter, Tiefenschärfe, Belichtung, Brennweite, Neigung, Bild als PNG.

## Steuerung

Alle Tasten außer Esc und den Zahlen sind unter **Einstellungen > Steuerung** frei belegbar.

| Taste | Aktion |
|---|---|
| W A S D | Gehen |
| Umschalt | Rennen (kostet Ausdauer) |
| Leertaste | Springen. Mit dem Kartensegel in der Luft festhalten: Gleiten |
| Gegen Steilhang laufen | Klettern (kostet Ausdauer) |
| E | Benutzen, aufheben, sprechen, Leitern steigen, anlegen |
| F | Gewähltes Werkzeug einsetzen |
| Tab / 1–5 | Werkzeug wählen |
| M | Karte (Klick: Stempel setzen, Rechtsklick: entfernen) |
| J | Tagebuch: Aufgaben, Bewohner, Erinnerungen, Briefe, Funde, Enden |
| H | Muschelhorn: jederzeit zurück zum Steg |
| V | Ansicht wechseln (Schulter / Ich) |
| P | Fotomodus (darin: WASD, Q/E heben und senken, Maus ziehen, Enter für das Foto, U blendet die Leiste aus) |
| 1–4 | Antwort im Gespräch wählen |
| Esc | Menü, im Gespräch: überspringen |
| F3 | Bildrate und Leistungswerte |
| F8 | Fehler melden (Bericht kopieren oder speichern) |

**Gamepad (Xbox-Belegung):** linker Stick gehen, rechter Stick sehen, A springen und im Gespräch weiter, X benutzen, Y Werkzeug, LB/RB Werkzeug wechseln, LT oder Stick drücken rennen, B zurück, Menü-Taste Pause, Ansicht-Taste Karte, Steuerkreuz ↑ Tagebuch, ↓ Muschelhorn, ← Fotomodus. Im Gespräch wählt das Steuerkreuz die Antwort, in Menüs bewegt es die Auswahl, A bestätigt, links/rechts verstellt Regler.

## Barrierefreiheit

Unter **Einstellungen > Barrierefreiheit**:

- Untertitel ein/aus, drei Größen, Hintergrund keiner, halbtransparent oder deckend.
- Schriftgröße der ganzen Anzeige.
- Bewegung reduzieren: kein Kamerawackeln, kein Sichtfeld-Zoom, keine Körnung, sofortiger Text.
- Formen zusätzlich zur Farbe im Kompass (Ziel ▲, Leuchtfeuer ■, Vermessung ◆, Steg ○, Strand ✦).
- Zeitkritische Rätsel langsamer: Takt im Tanzwald und Blitz-Rhythmus der Sturmnacht etwa 30 % langsamer.
- Keine Blitze: Die Sturmnacht zeigt statt greller Blitze ein ruhiges Leuchten. Vor der ersten Fahrt dorthin fragt das Spiel nach.
- Sichtfeld, Mausempfindlichkeit, Y-Achse umkehren, Tastenbelegung, Gamepad.

## Spielstand

Das Spiel speichert automatisch im Browser (localStorage). Im Pausenmenü sichert **Spielstand als Datei sichern** eine JSON-Datei, im Titelmenü lädt **Spielstand aus Datei laden** sie wieder. So lässt sich ein Stand auf einen anderen Rechner oder Browser mitnehmen.

## Technik

- Three.js r187 (WebGL 2) ohne Build-Schritt, als ES-Module direkt im Browser.
- Inseln aus einem Generator im Web Worker, Gelände-Kacheln mit Detailstufen, Gras und Bäume als Instanzen, Meer mit Wellen, Himmel mit Tag und Nacht.
- Bildpipeline: Schatten, Umgebungsverdeckung (GTAO), Bloom, Tonwertabbildung (AgX), SMAA, eigener Abschluss mit Farbstimmung, Skizzenbild und Fotofiltern, Tiefenschärfe im Fotomodus.
- Klang komplett generativ mit Web Audio: Musik in Schichten je Region, Raumklang, Murmelstimmen.
- Vier Qualitätsstufen mit automatischer Anpassung. Messwerte je Region und Stufe: [docs/leistung.md](docs/leistung.md).

## Projektaufbau

```
index.html            Einstieg, Import-Map für Three.js
vendor/three/         Three.js r187 (MIT-Lizenz) mit benötigten Zusatzmodulen
src/core/             Konfiguration, Mathe/Rauschen, Eingabe mit Tastenbelegung und Gamepad, Speichern, Einstellungen
src/worker/           Inselgenerator (Web Worker), gesteuert über Regions-Layouts
src/world/            Höhenkarte, Gelände, Gras, Bäume, Meer, Himmel, Jahreszeiten, Laterne, Kollision, Texturen
src/regions/          Region-Basis, Baukasten, Leuchtturm-Insel, Regionen 1 bis 8, Szenen des Finales, Layouts
src/systems/          Gespräche, Aufgaben, Kartografie, Laken-Tore, Faltboot, Takt, Stempelsatz, Finale, Fotomodus, Neues Spiel+
src/actors/           Spielfigur, Bewohner, Kamera
src/data/             Texte, Gespräche, Aufgaben
src/render/           Bildpipeline und Nachbearbeitung
src/audio/            Generativer Klang
src/ui/               Anzeige, Karte, Menüs, Sternbilder, Gamepad-Menüführung, Debug
tools/                Syntaxprüfung, Durchlauf-Bots je Phase, Sackgassen-Test, Leistungsdurchgang, Bilder
docs/                 Bilder, Leistungstabelle, Entwicklungsgeschichte
```

Die Entwicklung Phase für Phase steht in [docs/ENTWICKLUNG.md](docs/ENTWICKLUNG.md), der genaue Stand mit Testergebnissen in [PROJEKTSTAND.md](PROJEKTSTAND.md).

## Tests

```
sh tools/checkall.sh                 # Syntax aller Module
python -m http.server 8000           # in einem zweiten Fenster
python tools/phase1_bot.py           # … bis phase9_bot.py: spielt jede Region und das Finale automatisch durch (Playwright)
python tools/sackgassen.py           # prüft jeden erhöhten oder abgeschlossenen Ort auf einen Ausweg
python tools/stadtlogik.py           # durchsucht alle Gezeiten-Zustände der Hafenstadt
python tools/durchgang.py            # misst Draw-Calls und Dreiecke je Region und Stufe, schreibt docs/leistung.md
```

Mit `?debug` in der Adresse öffnet F9 ein Entwicklermenü (Teleport, Werkzeuge, Enden, Neues Spiel+).

## Lizenz

Spielcode: © 2026 RexJonas333. Three.js: MIT-Lizenz, siehe `vendor/three/LICENSE`.
