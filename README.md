# Nachtrand II – Das Archipel Unterlid

Ein surrealistisches Traum-Spiel im Browser. Du bist eine Kartografin mit einer Kompassrose als Gesicht. Inseln aus Erinnerungen treiben auf einem Meer aus Tinte. Was du vermisst, bleibt. Was du nicht vermisst, verschiebt sich, sobald du wegsiehst.

Stand: **Phase 8 – Region 8 und Finale** (Version 0.9.0). Das Spiel ist von Anfang bis Ende durchspielbar: Leuchtturm-Insel, acht Regionen, Lampenraum, drei Enden, echte Welt, Epilog, Abspann und das versunkene Hotel.

![Titel](docs/screenshots/titel.jpg)

| | |
|---|---|
| ![Ankunft Wäscheleinen-Weiden](docs/screenshots/r1-ankunft.jpg) | ![Mühle mit Galerie](docs/screenshots/r1-muehle.jpg) |
| ![Vermessung durch das Fernrohr](docs/screenshots/r1-vermessung.jpg) | ![Gezeichnete Karte](docs/screenshots/r1-karte.jpg) |
| ![Balkon im siebten Stock](docs/screenshots/r1-balkon.jpg) | ![Leuchtturm bei Nacht](docs/screenshots/hub-nacht.jpg) |
| ![Fischmarkt bei Flut](docs/screenshots/r2-markt.jpg) | ![Im Faltboot](docs/screenshots/r2-boot.jpg) |
| ![Seekartenamt innen](docs/screenshots/r2-amt.jpg) | ![Auf dem Kranarm](docs/screenshots/r2-kran.jpg) |
| ![Musikpavillon im Tanzwald](docs/screenshots/r3-kapelle.jpg) | ![Kronleuchter über dem See](docs/screenshots/r3-leuchter.jpg) |
| ![Atlas-Canyon mit gedruckter Brücke](docs/screenshots/r4-canyon.jpg) | ![Tintenoase](docs/screenshots/r4-oase.jpg) |
| ![Haus am Deich in vier Jahreszeiten](docs/screenshots/r5-jahreszeiten.jpg) | ![Über das Eis zur Schornsteininsel](docs/screenshots/r5-eis.jpg) |
| ![Blütenbrücke zur Kirschinsel](docs/screenshots/r5-bluete.jpg) | ![Dachfirst im Herbstwind](docs/screenshots/r5-first.jpg) |
| ![Brandung im Blitz](docs/screenshots/r6-blitz.jpg) | ![Weg aus Licht zum Meeresgrund](docs/screenshots/r6-lichtweg.jpg) |
| ![Henriks Turm im Sturm](docs/screenshots/r6-turm.jpg) | ![Morgengrauen nach dem Sturm](docs/screenshots/r6-morgen.jpg) |
| ![Wartehalle mit Gleisen ins Meer](docs/screenshots/r7-halle.jpg) | ![Durchsichtig im Dampf vor der Glaswand](docs/screenshots/r7-dampf.jpg) |
| ![Anzeigetafel mit Namen statt Zügen](docs/screenshots/r7-tafel.jpg) | ![Flurlabyrinth mit rotem Faden](docs/screenshots/r7-flur.jpg) |
| ![Die gezeichnete Treppe zum Schulranzen](docs/screenshots/r8-skizze.jpg) | ![Ufer der Abdrücke](docs/screenshots/r8-ufer.jpg) |
| ![Gestempelte Brücke über den Riss](docs/screenshots/r8-riss.jpg) | ![Glaswand im Nebel](docs/screenshots/r8-glas.jpg) |
| ![Ende „Das Licht“](docs/screenshots/finale-licht.jpg) | ![Ende „Die Flut“](docs/screenshots/finale-flut.jpg) |
| ![Ende „Die gemeinsame Karte“](docs/screenshots/finale-karte.jpg) | ![Die echte Welt im Morgengrauen](docs/screenshots/finale-welt.jpg) |
| ![Epilog](docs/screenshots/finale-epilog.jpg) | ![Das versunkene Hotel Nachtrand](docs/screenshots/hotel-nachtrand.jpg) |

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
| Leertaste | Springen. Mit dem Kartensegel (ab Region 5): in der Luft festhalten zum Gleiten |
| (keine Taste) | Henriks Laterne (ab Region 6) brennt von selbst, sobald es dunkel ist |
| E an zwei Eisenringen | Am Ariadnefaden hinüberziehen (ab Region 7) |
| F mit dem Faden | Im Flurlabyrinth am eigenen Faden zurück zum Eingang |
| F mit dem Radiergummi | Graue Flecken und Hindernisse ausradieren (ab Region 8, auch in alten Regionen) |
| Leertaste im Abspann | Abschnitt überspringen |
| Gegen Steilhang laufen | Klettern (kostet Ausdauer) |
| E | Benutzen, aufheben, sprechen, Leitern steigen |
| Maus / Mausrad | Umsehen / Kameraabstand, im Fernrohr: Zoom |
| M | Karte (Stempel setzen mit Klick, entfernen mit Rechtsklick) |
| J | Tagebuch: Aufgaben, Bewohner, Erinnerungen, Briefe, Funde |
| E im Faltboot | Anlegen, wo ein Kai, eine Treppe oder ein Steg nah genug ist |
| H | Muschelhorn: jederzeit zurück zum Steg |
| F | Gewähltes Werkzeug benutzen: Messfernrohr frei, Stimmgabel anschlagen, an einer Druckstelle stempeln |
| Tab | Werkzeug wechseln (Messfernrohr, Stimmgabel, Stempelsatz, Ariadnefaden, Radiergummi) |
| 1–4 | Antwort im Gespräch wählen |
| V | Ansicht wechseln (Schulter / Ich) |
| Esc | Menü, im Gespräch: überspringen |
| F3 | Bildrate und Leistungswerte |
| F8 | Fehler melden (Bericht kopieren oder speichern) |
| F9 | Entwicklermenü, nur mit `?debug` in der Adresse |

Gamepad: linker Stick gehen, rechter Stick sehen, A springen, X benutzen, B Menü, RT rennen.

## Was in Phase 8 dazukommt

**Region 8: Die Unterseite der Karte**
- Bleistiftskizze auf grauem Papier: Berge aus Radiergummikrümeln, blasse Abdrücke ausradierter Inseln, ein Schulranzen als Haus der Radiererin, am Ostrand die Papierkante. Alles wird als Skizze gezeichnet (Kanten, Schraffur, Papierkorn). Nur kräftige Farben bleiben: Erinnerungen und Farbtupfer. Kein Meer, ein Soloklavier mit den Motiven aller Regionen, Bleistiftkratzen.
- **Traumregel: Hier gilt nur, was gezeichnet ist.** Drei Skizzen-Echos verlangen Werkzeuge früherer Regionen zugleich. Echo A: eine Brücke über den Riss stempeln, im Graphitschatten zündet die Laterne. Echo B: Krümelturm hinauf, mit dem Segel auf eine schwebende Papierinsel, am Faden zurück. Echo C: im Nebel durchsichtig durch eine Glaswand, Namenskarte, durch ein Laken auf einen Vorsprung. Jedes Echo zeichnet einen Flug der Treppe zum Ranzen.
- Am Ufer der Abdrücke leuchten alle losgelassenen Erinnerungen in Farbe: nicht verloren, nur woanders.
- Langes Gespräch mit der Radiererin. Die Antworten ändern den Ton, nicht das Ergebnis. Sie gibt den **Radiergummi**: Er nimmt graue Flecken weg, auch die Radiergummi-Geheimnisse in den Regionen 1, 4, 5, 6 und 7. Unter dem grauen Fleck auf ihrem Pult liegen der letzte Brief von Henrik, die Kernerinnerung „Der erste Radiergummi“ und die letzte Lichtscherbe.
- Nebenaufgaben: ein Anspitzer für den Bleistiftstummel, die alte Dame mit dem Stadtplan zum Steg begleiten. Sammeln: 12 Fundstücke, 2 Briefe, 14 Schlafsand, Nachtrand-Spur, 4 Leuchtfeuer, 3 Vermessungspunkte, Sternbild „Der Radiergummi“.

**Finale**
- Mit acht Scherben führt der Lichtsockel hinauf in den Lampenraum. Dort warten Henrik, die Radiererin (die junge Ilse) und die alte Dame (Ilse). Auf dem Kartentisch liegt deine Karte. Eine Luke führt wieder hinunter.
- Drei Enden: **Das Licht** (die Lampe brennt mit allem Behaltenen, Henriks Fähre fährt im Strahl heim), **Die Flut** (die Karte geht ans Meer, die Inseln treiben leuchtend davon), **Die gemeinsame Karte** (nur mit allen acht Kernerinnerungen, allen vier Entscheidungen und dem ganzen Gespräch mit der Radiererin: die alte Dame zeichnet mit dir die letzte Insel).
- Danach die echte Welt: ein Zimmer im Pflegeheim im Morgengrauen, ohne Nebel und ohne Nachbearbeitung, Uhr und Vögel. Man kann sich nur umsehen. Was geschieht, hängt vom Ende ab.
- Epilog: ein Standbild je Region, Losgelassenes grau. Abspann über dem Archipel. Danach spielt man auf der Leuchtturm-Insel weiter. Das Tagebuch zeigt erreichte Enden.
- **Geheim: das versunkene Hotel.** Mit allen acht Nachtrand-Spuren und dem Radiergummi den Tintenfleck vor dem Steg ausradieren. Darunter die Eingangshalle des Hotel Nachtrand unter Wasser, mit Uhr, Portiersglocke und einer Postkarte.

## Was in Phase 7 dazukommt

**Region 7: Das Wartezimmer**
- Eine riesige Wartehalle auf einem Strand, zugleich Bahnhof: Glasdach auf Eisenbögen, Sand auf dem Boden, Uhren ohne Zeiger, drei Gleise, die ins Meer laufen, eine dampfende Lok. Dazu das Flurlabyrinth, der Speisesaal mit Gästen aus Scherenschnitt und der Heimgarten mit Wäscheleinen (ein Echo aus Region 1), Teich und Glaszaun. Licht fast überbelichtet, Beige, Uhrticken, sehr sparsame Musik.
- **Traumregel: Wer seinen Namen vergisst, wird durchsichtig.** Im Nebel (Dampf der Lok, Küchendampf, Sprühnebel im Garten) verblasst die Kartografin. Durchsichtig geht sie durch Glaswände und an der Pflegerin aus Licht vorbei, kann aber nichts greifen. Namenskarten machen sie wieder fest. Türen, die man so erreicht, gehen von innen per Hebel auf.
- **Der Ariadnefaden**: an zwei Eisenringen festmachen und hinüberziehen (Galerie zur Anzeigetafel, Galerie aufs Hallendach, über den Gartenteich). Im Flurlabyrinth zeigt er den alten roten Faden der Strickerin, der durch die richtigen Türen führt. Falsche Flure führen unbemerkt zurück zum Eingang. F zieht am eigenen Faden zurück zum Eingang.
- Hauptweg: Wollknäuel der Strickerin aus der Gepäckaufbewahrung holen (Faden), die Buchstaben I, L, S, E finden, bis die alte Dame wieder sichtbar ist, die Anzeigetafel richtig stellen (Namen und Zeiten, Hinweise von Bewohnern), Anke kommt zu Besuch, Ilse erkennt sie nicht. Entscheidung „Der Tag, an dem Ilse Anke nicht erkannte“, Kernerinnerung „Omas Karte“, Lichtscherbe.
- Bewohner: die Strickerin, Herr Brandt (wartet seit 1962 auf den Zug um 19:62), die Uhr ohne Zeiger, die Pflegerin aus Licht, Gäste aus Papier, ein Kellner aus Papier, Anke, die Radiererin, die alte Dame.
- Nebenaufgaben: Herrn Brandts Fahrkarte, das Pendel der Uhr, den Kellner aus dem Garten zurückführen.
- Sammeln: 12 Fundstücke, 2 Briefe, 14 Schlafsand, Nachtrand-Spur, Sternbild „Die Stricknadeln“ (Deckenbild im Speisesaal), 3 Vermessungspunkte (Anzeigetafel, Hallendach, Uhrturm), 4 Leuchtfeuer, 3 Geheimnisse für den Radiergummi.
- Die Faden-Geheimnisse in den Regionen 2 bis 6 lassen sich jetzt öffnen (je 10 Schlafsand).

## Was in Phase 6 dazukommt

**Region 6: Die Sturmnacht**
- Eine Sandbank mit einem Wrack, dahinter die erstarrte Brandung mit vier Klippen, dann eine Hallig mit Warft, Henriks kleinem rot-weißem Turm und dem Funkraum. Im Westen der Meeresgrund mit Tintentümpeln und einem Ring aus Glaswellen. Blauschwarzer Himmel, Regen, Gischt, Sturmorchester.
- **Traumregel: Die Wellen sind fest, solange es blitzt.** Der Rhythmus ist immer gleich: Wetterleuchten kündigt an, dann ein Blitz mit 4 Sekunden fester Brandung, dann Dunkelheit. Jeder dritte Blitz ist doppelt und hält 6 Sekunden. Im Blitz stehen Meer, Wolken und Gischt still, der Blitz wirft Schatten. Wer im Dunkeln auf einer Welle steht, fällt in die Tinte. „Weniger Bewegung“ in den Einstellungen dämpft die Blitze.
- **Henriks Laterne**: liegt im Wrack und brennt von selbst im Dunkeln. In ihrem Licht erscheinen Tintenschrift und Wege aus Licht. Die Wege tragen nur, solange die Laterne nah ist.
- Hauptweg: Laterne im Wrack, über die Brandung zur Hallig, fünf Wörter der letzten Funknachricht suchen (Wrack, Boje, Warftstein, umgedrehtes Boot, Ankerstein im Meeresgrund). Im Funkraum sieht sich der Fährmann im Spiegel: Er ist Henrik (Wendung 2). Entscheidung „Die Sturmnacht“, die schwerste im Spiel, mit Hinweis, dass sie das Ende verändert. Danach auf dem Turm das Licht anmachen: Kernerinnerung „Mach das Licht an“, Lichtscherbe. Der Sturm wird still, es dämmert, die Wellen bleiben Glas.
- Bewohner: Henrik, Möwen, die Uhrzeiten rufen (die Uhr im Funkraum stellen), ein Seenotretter aus Kork (Fernglas vom Meeresgrund), die alte Dame am Ufer (zum Turm führen), die Radiererin in der Tür.
- Sammeln: 12 Fundstücke, 2 Briefe, 14 Schlafsand, Nachtrand-Spur, Sternbild „Der Turm“ (Sternkarte im Funkraum), 3 Vermessungspunkte (Krähennest, Turmgalerie, großer Brecher), 4 Leuchtfeuer, drei Geheimnisse für Faden und Radiergummi.
- Die dunklen Laternen-Geheimnisse in den Regionen 2 bis 5 lassen sich jetzt mit der Laterne öffnen (je 10 Schlafsand).

## Was in Phase 5 dazukommt

**Region 5: Das Haus am Deich**
- Ein Backsteinhaus, dessen Zimmer auf eigenen Inseln stehen: Küche mit Geburtstagstafel, Wohnzimmergarten, Kinderzimmer, Dachboden im Regen, dazu ein Deich mit Schafen und der Vorderwand des Hauses. Backsteintreppen führen über die Tinte. Eine Tafel führt endlos ins Meer.
- **Jede Tür führt in eine andere Jahreszeit**, und die ganze Region wechselt mit. Vier vollständige Licht- und Wetterprofile (Himmel, Sonne, Nebel, Farbgebung, Gras, Laub, Schnee, Wind, Regen, Teilchen), weich überblendet:
  - Winter: Die Tinte gefriert, man geht darüber. Schnee auf Gelände, Gras und Bäumen.
  - Frühling: Regen hebt das Wasser (Meer und Regentonne), am Bauklotzturm wachsen Ranken zum Klettern.
  - Sommer: Eine Blütenbrücke wächst zur Kirschinsel, der Bach im Wohnzimmer trocknet aus.
  - Herbst: Starker Westwind trägt das Kartensegel weit, über der Tinte steigen Laubwirbel als Aufwind auf.
- **Das Kartensegel**: Gleiten gibt es jetzt erst mit dem Segel, dafür trägt es Wind und Aufwind. Alte Segel-Geheimnisse sind echte Flugziele geworden: Wolkenkuh-Insel (Region 1), Felsnadel mit Notenständer (Region 3), Tafelberg aus Landkarten (Region 4).
- Hauptweg: Der Wetterhahn gibt das Kartensegel. Anke wird sechs und braucht Kirschen (Sommer), Schnee (Winter), Äpfel (Herbst) und Blüten (Frühling). Danach radiert die Radiererin die Küchenlampe aus und flieht über die Dächer. Auf dem First nimmt sie die Kapuze ab (Wendung 1). Entscheidung „Der Streit an Ankes 16. Geburtstag“, Kernerinnerung „Sechs Kerzen“.
- Bewohner: Anke als Kind (Versteckspiel über die ganze Region), der Hund, der eine Pfütze ist, der Wetterhahn, der Nachbar mit dem endlosen Gartenschlauch, die alte Dame.
- Sammeln: 12 Fundstücke, 2 Briefe, 14 Schlafsand, Nachtrand-Spur, Sternbild „Die Kerze“ (über die Sternenlampe auch am Tag), drei Geheimnisse für spätere Werkzeuge. Kleine Türen auf den Außeninseln führen immer zurück in die Küche.

## Was in Phase 4 dazukommt

**Region 4: Die Papierwüste**
- Dünen aus gefalteten Bögen, Sand mit Konfetti, Hitzeflimmern über dem Horizont, ein Atlas-Canyon quer über die Insel. Die Wüste ist eine Karte mit Planquadraten (A–H, 1–8).
- **Der Stempelsatz** (Tab wählen, F an einer Druckstelle): Brücke, Treppe oder Laterne entstehen aus Tinte. Ein Abdruck kostet einen Tropfen, Tinte gibt es an Tintenquellen und an jedem entzündeten Leuchtfeuer. Abwaschen gibt den Tropfen zurück. An der falschen Stelle zerfällt der Druck zu Konfetti.
- Hauptweg: Landvermesser-Geist, Treppe auf den Atlas-Turm, den Wind lesen, Brücke an der richtigen Druckstelle, Nadelfeld (alle Nadeln zeigen auf dich, irgendwo in eine Linie), Tor im Sand, die Karawane aus Zeichentischen einholen, in der Druckerei die fehlende Insel auf Ilses erste Seekarte stempeln.
- Bewohner: Landvermesser-Geist, Fehlerteufel, Druckerin, ein Kamel aus gefalteten Karten, die alte Dame.
- Nebenaufgaben: fünf Druckfehler finden, das Kamel durch den Schatten zur Oase führen, die alte Dame zum Steg bringen.
- Sammeln: 12 Fundstücke, 2 Briefe, 14 Schlafsand, Nachtrand-Spur, Sternbild „Der Zirkel“, vier Geheimnisse für spätere Werkzeuge.

**Für alle Regionen**
- Druckstellen auch auf der Leuchtturm-Insel und in den Regionen 1 bis 3. Dahinter liegen vier Kartenblätter aus Ilses Atlas.
- **Insel-Ausbauten:** zwölf Ausbauten gegen Schlafsand am Kartentisch, jeder sichtbar auf der Insel und mit Wirkung (mehr Tinte, schnelleres Boot, ruhigeres Fernrohr, Schnellreise zu Leuchtfeuern, Glockenspiel, Gewächshaus und mehr).
- **Hinweise am Kartentisch:** drei Stufen je Rätsel (Richtung, Prinzip, Lösung), jetzt auch für Nebenaufgaben. Aufgedeckte Stufen bleiben offen. Wer acht Minuten an derselben Stelle hängt, bekommt einen kleinen Gedanken.
- Neue Reiter am Kartentisch: „Inseln“ (Stand je Region, genauer mit Taubenschlag) und „Ausbauten“.
- Die Karte zeigt Druckstellen. Mit dem Kartenschrank zeigt sie auch die Werkzeugzeichen der Geheimnisse.
- Die Papierwüste wird beim Fährmann frei, sobald die dritte Lichtscherbe im Leuchtturm steckt.

## Was in Phase 3 dazukommt

**Region 3: Der Tanzwald**
- Ein alter Laubwald bei Mondlicht. In den Ästen hängen Kronleuchter, zwischen den Stämmen liegt Parkett, Glühwürmchen blinken im Takt.
- **Der Wald tanzt.** Ein Walzer im Dreivierteltakt: Dielen, Seerosen und Planken tragen einen, zwei oder drei Punkte und weichen auf ihrem Schlag aus. Wer im Takt geht, bleibt auf dem Weg. Nach vier Takten holt die Musik Luft, dann erstarrt alles.
- **Die Stimmgabel** (Tab wählen, F anschlagen): hält fünf Sekunden fest, was tanzt, und bringt Glas zum Zerspringen. Damit öffnen sich auch das Gewächshaus in den Wäscheleinen-Weiden und das Flaschenschiff in der Hafenstadt.
- **Die Eulenkapelle**: Der Dirigent hat seine Musiker verloren. Jeder gefundene Musiker spielt eine Spur mehr und weckt eine neue Bewegung im Wald: Die Geige lässt die Seerosen im Moor tanzen, der Kontrabass den Spiralweg am Mammutbaum, die Trommel senkt die Kronleuchter über dem See.
- Sieben Takträtsel auf dem Hauptweg, vom harmlosen Tanzsteg bis zum Walzer im Pavillon.
- Bewohner: Eulen-Dirigent, eine schüchterne Mauerblume, Geigen-Grille, Kontrabass-Eule, Trommel-Specht, zwei Tanzschuhe ohne Besitzer, eine Kerze, die endlich ausgehen will, die alte Dame.
- Sammeln: 12 Fundstücke, 2 Briefe, 14 Schlafsand, Nachtrand-Spur, Sternbild „Die Geige“, vier Geheimnisse.
- Einstellung „Takt langsamer“ unter Barrierefreiheit.
- Der Tanzwald wird beim Fährmann frei, sobald die zweite Lichtscherbe im Leuchtturm steckt.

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
src/world/            Höhenkarte, Gelände, Gras, Bäume, Meer, Bach, Himmel, Jahreszeiten, Laterne, Kollision, Texturen
src/regions/          Region-Basis, Baukasten, Leuchtturm-Insel, Region 1, Hafenstadt mit Stadtraster, Tanzwald, Papierwüste, Haus am Deich, Sturmnacht, Wartezimmer, Unterseite der Karte, Szenen des Finales (Lampenraum, echte Welt, Hotel), Layouts
src/systems/          Gespräche, Aufgaben, Kartografie, Laken-Tore, Faltboot, Takt, Stempelsatz, Finale (Enden, echte Welt, Epilog, Abspann, Hotel)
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
python tools/phase3_bot.py           # Playwright: spielt den Tanzwald durch, Takträtsel in einer Bild-für-Bild-Simulation
python tools/phase4_bot.py           # Playwright: Papierwüste, Stempelsatz, Druckstellen in allen Regionen, Ausbauten, Hinweise
python tools/phase5_bot.py           # Playwright: Haus am Deich, vier Jahreszeiten, Kartensegel, Verfolgung, Segel-Ziele in Region 1, 3, 4
python tools/phase6_bot.py           # Playwright: Sturmnacht, Blitz-Rhythmus, Laterne, Brandung, beide Entscheidungen, Laternen-Geheimnisse in Region 2 bis 5
python tools/phase7_bot.py           # Playwright: Wartezimmer, Durchsichtigkeit, Ariadnefaden, Labyrinth, Anzeigetafel, beide Entscheidungen, Faden-Geheimnisse
python tools/phase8_bot.py           # Playwright: Unterseite der Karte, Skizzen-Echos, Radiererin, Radiergummi überall, Hotel, alle drei Enden
python tools/stadtlogik.py           # durchsucht alle Gezeiten-Zustände der Hafenstadt auf Sackgassen
python tools/sackgassen.py           # prüft jeden erhöhten oder abgeschlossenen Ort auf einen Ausweg
```

## Lizenz

Spielcode: © 2026 RexJonas333. Three.js: MIT-Lizenz, siehe `vendor/three/LICENSE`.
