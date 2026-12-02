# Nachtrand II – Das Archipel Unterlid

Ein surrealistisches Traum-Spiel im Browser. Du bist eine Kartografin mit einer Kompassrose als Gesicht. Inseln aus Erinnerungen treiben auf einem Meer aus Tinte. Was du vermisst, bleibt. Was du nicht vermisst, verschiebt sich, sobald du wegsiehst.

Stand: **Phase 2 – Region 2 „Hafenstadt bei Ebbe“** (Version 0.3.0). Leuchtturm-Insel, Region 1 und Region 2 sind vom Steg bis zur Lichtscherbe durchspielbar.

![Titel](docs/screenshots/titel.jpg)

| | |
|---|---|
| ![Ankunft Wäscheleinen-Weiden](docs/screenshots/r1-ankunft.jpg) | ![Mühle mit Galerie](docs/screenshots/r1-muehle.jpg) |
| ![Vermessung durch das Fernrohr](docs/screenshots/r1-vermessung.jpg) | ![Gezeichnete Karte](docs/screenshots/r1-karte.jpg) |
| ![Balkon im siebten Stock](docs/screenshots/r1-balkon.jpg) | ![Leuchtturm bei Nacht](docs/screenshots/hub-nacht.jpg) |
| ![Fischmarkt bei Flut](docs/screenshots/r2-markt.jpg) | ![Im Faltboot](docs/screenshots/r2-boot.jpg) |
| ![Seekartenamt innen](docs/screenshots/r2-amt.jpg) | ![Auf dem Kranarm](docs/screenshots/r2-kran.jpg) |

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
| E | Benutzen, aufheben, sprechen, Leitern steigen |
| Maus / Mausrad | Umsehen / Kameraabstand, im Fernrohr: Zoom |
| M | Karte (Stempel setzen mit Klick, entfernen mit Rechtsklick) |
| J | Tagebuch: Aufgaben, Bewohner, Erinnerungen, Briefe, Funde |
| E im Faltboot | Anlegen, wo ein Kai, eine Treppe oder ein Steg nah genug ist |
| H | Muschelhorn: jederzeit zurück zum Steg |
| F | Messfernrohr frei benutzen (sobald du es hast) |
| 1–4 | Antwort im Gespräch wählen |
| V | Ansicht wechseln (Schulter / Ich) |
| Esc | Menü, im Gespräch: überspringen |
| F3 | Bildrate und Leistungswerte |
| F8 | Fehler melden (Bericht kopieren oder speichern) |
| F9 | Entwicklermenü, nur mit `?debug` in der Adresse |

Gamepad: linker Stick gehen, rechter Stick sehen, A springen, X benutzen, B Menü, RT rennen.

## Was in Phase 2 dazukommt

**Region 2: Hafenstadt bei Ebbe** (Stadt 240 × 200 m auf einer Insel)
- Eine Backstein-Hafenstadt im Dauerregen zur blauen Stunde. Kanäle aus Tinte, Speicher, Kopfsteinpflaster, 53 Laternen.
- Gezeiten je Viertel: Speicherviertel, Kranhafen und Fischmarkt haben je eine Glocke. Jede schaltet ihr Viertel zwischen Ebbe und Flut. Bei Ebbe werden Kanäle zu Straßen, bei Flut zu Wasserwegen. Schleusen öffnen nur bei gleichem Wasserstand.
- Das Faltboot vom Bootsbauer: an Slipanlagen zu Wasser lassen, mit E anlegen, wieder falten.
- Das Seekartenamt auf einer Insel im Fleet ist nur halb zu Fuß, halb im Boot erreichbar, mit allen drei Glocken. Innen ist es größer als außen: eine Halle mit Galerien und Schubladen, die man ausziehen und als Treppe benutzen kann.
- Der große Kran dreht seinen Arm, wenn die Kranglocke schlägt. Oben in der Kranbude wartet die erste **Erinnerungs-Entscheidung**: behalten oder loslassen. Beide Wege verändern etwas, keiner ist falsch.
- Bewohner: Hafenmeister, Bootsbauer, Herr Klaasen am Fischmarkt, die Kollegin im Amt, die Radiererin, die alte Dame.
- Hauptaufgabe „Die Stadt, die atmet“ in neun Schritten, vier Nebenaufgaben (Bleistifte, Zeitung von morgen, Flaschenpost, die alte Dame).
- Sammeln: 12 Fundstücke, 2 Briefe, 14 Schlafsand, Nachtrand-Spur, Sternbild „Der Anker“, vier Geheimnisse.
- Die Hafenstadt wird beim Fährmann frei, sobald die erste Lichtscherbe im Leuchtturm steckt.

## Was in Phase 1 steckt

**Leuchtturm-Insel (Heimat)**
- Der dunkle Leuchtturm. Innen das Archiv mit acht Vitrinen für die Kernerinnerungen und dem Lichtsockel für die Scherben.
- Jede eingesetzte Lichtscherbe lässt ein Stockwerk leuchten. Der Strahl dreht sich über das Meer.
- Wärterhäuschen mit Kartentisch (Archipel-Übersicht, Hinweise in drei Stufen), Werkzeugregal, Bett zum Schlafen bis Morgen, Abend oder tiefe Nacht und Kamin.
- Garten mit acht Beeten. Für jede vollständig vermessene Region wächst eine Pflanze.
- Strand mit Treibgut, das jede Nacht neu angespült wird.
- Am Horizont liegen die acht Regionen als ferne Inseln.

**Region 1: Wäscheleinen-Weiden** (384 × 384 m)
- Eine Hügellandschaft mit Bach, Weizenfeld, Wäldchen, Hof und Mühle.
- Laken als Tore: Laken mit demselben gestickten Zeichen sind verbunden, solange der Wind sie füllt. Den Wind stellst du am Hebel der Mühle (West, Süd, Ost, Nord).
- Hof-Turm aus neun schiefen Zimmern übereinander. Im siebten Stock ein Balkon, oben der Dachboden mit der Lichtscherbe.
- Die Felsnadel, der Wäschebaum mit Plattform, eine Zugbrücke, Trittsteine und ein Baumstamm, die wandern, solange das Gebiet nicht vermessen ist.
- Kopfüber schwebende Wolkenkühe, deren Schatten Dinge sichtbar machen.
- Bewohner: Vogelscheuche, Kuh mit Taschenuhr, Huhn, die gesichtslose Mutter auf dem Balkon, eine alte Dame mit Stadtplan.
- Hauptaufgabe „Die erste Karte“ in neun Schritten, dazu drei Nebenaufgaben.
- Sammeln: 12 Fundstücke, 2 Briefe, 14 Häufchen Schlafsand, eine Nachtrand-Spur, ein Sternbild am Sternstein, vier Geheimnisse für spätere Werkzeuge.

**Kartografie**
- Vermessung mit dem Messfernrohr von hohen Punkten: Fadenkreuz ruhig auf jede Landmarke halten.
- Vermessene Gebiete werden mit Tinte gezeichnet und stehen still. Unvermessene Gebiete sind nur skizziert, und Dinge darin verschieben sich, wenn niemand hinsieht.
- Wer alle Vermessungspunkte einer Region schafft, bekommt das Kartensiegel.
- Stempel für die eigene Karte: Frage, Schatz, Gefahr, Notiz.

**Rahmen**
- Intro mit Überfahrt beim Fährmann. Der Fährmann bringt dich zwischen Heimat und Region hin und her.
- Leuchtfeuer anzünden, danach Schnellreise zwischen ihnen.
- Gesprächssystem mit Auswahl und Stimmen, Aufgabensystem mit Kompassziel.
- Logik-Regeln: Der Steg ist fester Ein- und Ausgang. Das Muschelhorn funktioniert immer. Wer in die Tinte fällt, landet ohne Strafe an der letzten sicheren Stelle. Kein Ort ist eine Sackgasse.

Grafik, Bewuchs, Meer, Himmel und Figur stammen aus Phase 0 und wurden für mehrere Regionen umgebaut.

## Projektaufbau

```
index.html            Einstieg, Import-Map für Three.js
vendor/three/         Three.js r187 (MIT-Lizenz) mit benötigten Zusatzmodulen
src/core/             Konfiguration, Mathe/Rauschen, Eingabe, Speichern, Einstellungen
src/worker/           Inselgenerator (Web Worker), gesteuert über Regions-Layouts
src/world/            Höhenkarte, Gelände, Gras, Bäume, Meer, Bach, Himmel, Kollision, Texturen
src/regions/          Region-Basis, Baukasten, Leuchtturm-Insel, Region 1, Hafenstadt mit Stadtraster, Layouts
src/systems/          Gespräche, Aufgaben, Kartografie, Laken-Tore, Faltboot
src/actors/           Spielfigur, Bewohner, Kamera
src/data/             Texte, Gespräche, Aufgaben
src/render/           Bildpipeline und Nachbearbeitung
src/audio/            Generativer Klang
src/ui/               Anzeige, Karte, Menüs, Sternbild, Debug
tools/                Syntaxprüfung, Durchlauf-Bot, Sackgassen-Test
docs/screenshots/     Bilder für diese Seite
```

## Tests

```
sh tools/checkall.sh                 # Syntax aller Module
python -m http.server 8000           # in einem zweiten Fenster
python tools/phase1_bot.py           # Playwright: spielt Intro, Region 1 und Heimweg vollständig durch
python tools/phase2_bot.py           # Playwright: spielt die Hafenstadt vollständig durch (ca. 25 Minuten im Software-Renderer)
python tools/stadtlogik.py           # durchsucht alle Gezeiten-Zustände der Hafenstadt auf Sackgassen
python tools/sackgassen.py           # prüft jeden erhöhten oder abgeschlossenen Ort auf einen Ausweg
```

## Lizenz

Spielcode: © 2026 RexJonas333. Three.js: MIT-Lizenz, siehe `vendor/three/LICENSE`.
