# Nachtrand II – Das Archipel Unterlid

Ein surrealistisches Traum-Spiel im Browser. Du bist eine Kartografin mit einer Kompassrose als Gesicht. Inseln aus Erinnerungen treiben auf einem Meer aus Tinte. Was du vermisst, bleibt. Was du nicht vermisst, verschiebt sich, sobald du wegsiehst.

Stand: **Phase 0 – Fundament und Probeinsel** (Version 0.1.0). Die Probeinsel ist 400 × 400 m groß und zeigt, wie das Spiel aussehen und sich anfühlen wird.

![Titel](docs/screenshots/titel.jpg)

| | |
|---|---|
| ![Steg am Abend](docs/screenshots/steg-abend.jpg) | ![Westwald](docs/screenshots/westwald.jpg) |
| ![Vermessung](docs/screenshots/vermessung.jpg) | ![Karte](docs/screenshots/karte.jpg) |
| ![Gleiten bei Nacht](docs/screenshots/gleiten-nacht.jpg) | ![Klippen am Morgen](docs/screenshots/klippen-morgen.jpg) |

## Spielen

Online: `https://rexjonas333.github.io/nachtrand2/` (sobald GitHub Pages eingeschaltet ist).

Lokal (Windows):

1. Ordner entpacken, z. B. nach `C:\ClaudeChatProgram\Nachtrand2`.
2. **Neues** cmd-Fenster öffnen und eingeben:
   ```
   cd /d C:\ClaudeChatProgram\Nachtrand2
   python -m http.server 8000
   ```
3. Im Browser `http://localhost:8000` öffnen. Das cmd-Fenster muss offen bleiben, solange du spielst. Danach kannst du es schließen.

Empfohlen: Chrome, Edge oder Firefox (aktuell) mit WebGL 2. Ziel ist 60 FPS auf der Stufe **Hoch** bei 1080p mit einer Radeon RX 5700.

## Steuerung

| Taste | Aktion |
|---|---|
| W A S D | Gehen |
| Umschalt | Rennen (kostet Ausdauer) |
| Leertaste | Springen, in der Luft halten: Gleiten |
| Gegen Steilhang laufen | Klettern (kostet Ausdauer) |
| E | Benutzen, aufheben, sprechen |
| Maus / Mausrad | Umsehen / Kameraabstand |
| M | Karte |
| J | Tagebuch |
| H | Muschelhorn: jederzeit zurück zum Steg |
| V | Ansicht wechseln (Schulter / Ich) |
| Esc | Menü |
| F3 | Bildrate und Leistungswerte |
| F8 | Fehler melden (Bericht kopieren oder speichern) |
| F9 | Entwicklermenü, nur mit `?debug` in der Adresse |

Gamepad: linker Stick gehen, rechter Stick sehen, A springen, X benutzen, B Menü, RT rennen.

## Was in Phase 0 steckt

- **Grafik:** Three.js r187, physikalisch beleuchtet, Schatten, Umgebungslicht aus dem eigenen Himmel, Umgebungsverdeckung (GTAO), Bloom, AgX-Tonwerte, SMAA, Farbstimmung mit Vignette und Filmkorn.
- **Welt:** Gelände aus einer im Web Worker erzeugten Höhenkarte, Kacheln mit drei Detailstufen, gemischte Oberflächen (Wiese, Fels mit Dreifachprojektion, Sand, Weg).
- **Bewuchs:** bis zu 230 000 Grashalme mit Wind, die die Figur beiseitedrückt. Dazu Bäume (Laub, Birke, Kiefer), Büsche, Steine und Blumen, alles als Instanzen.
- **Meer und Himmel:** Tintenmeer mit Gerstner-Wellen, Schaum und schwimmendem Kartengitter. Eigener Himmel mit Tag-Nacht-Zyklus, Sonne, Mond, Sternen, Wolken und Tinten-Polarlicht.
- **Figur:** Mira, prozedural animiert. Laufen, Rennen, Springen, Gleiten, Klettern mit Ausdauer. Die Kompassnadel im Gesicht zeigt immer nach Norden.
- **Probeinsel:**
  - Steg mit Fährmann.
  - Zwei Leuchtfeuer mit Schnellreise.
  - Vermessungspunkt, der die Karte aufdeckt.
  - Wäscheleinen-Wiese.
  - Treppe ins Nichts.
  - Eine Tür, die wandert, wenn niemand hinsieht.
  - Schwebende Inselchen, Tintenteich, Himmelsfische bei Nacht.
  - Sechs Stück Treibgut.
- **Systeme:**
  - Karte aus echten Höhenlinien, die sich beim Erkunden zeichnet.
  - Tagebuch.
  - Spielstand im Browser mit Autosave.
  - Einstellungen: vier Qualitätsstufen mit Automatik, Audio, Steuerung, Barrierefreiheit.
  - Generativer Klang ohne Audiodateien.
  - Fehlerbericht und Debug-Menü.
- **Logik-Regeln:**
  - Fester Steg als Ein- und Ausgang.
  - Das Muschelhorn funktioniert immer.
  - Wer in die Tinte fällt, landet ohne Strafe an der letzten sicheren Stelle.

## Projektaufbau

```
index.html            Einstieg, Import-Map für Three.js
vendor/three/         Three.js r187 (MIT-Lizenz) mit benötigten Zusatzmodulen
src/core/             Konfiguration, Mathe/Rauschen, Eingabe, Speichern, Einstellungen
src/worker/           Inselgenerator (Web Worker)
src/world/            Höhenkarte, Gelände, Gras, Bäume, Meer, Himmel, Bauten, Kollision, Texturen
src/actors/           Spielfigur und Kamera
src/render/           Bildpipeline und Nachbearbeitung
src/audio/            Generativer Klang
src/ui/               Anzeige, Karte, Menüs, Debug
tools/                Syntaxprüfung und Browser-Rauchtest
docs/screenshots/     Bilder für diese Seite
```

## Tests

```
sh tools/checkall.sh                 # Syntax aller Module
python -m http.server 8000           # in einem zweiten Fenster
python tools/smoke_test.py           # Playwright: Laden, Bewegung, Interaktionen, Tageszeiten, Qualitätsstufen
```

## Lizenz

Spielcode: © 2026 RexJonas333. Three.js: MIT-Lizenz, siehe `vendor/three/LICENSE`.
