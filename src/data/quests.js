// Aufgaben aller bisher gebauten Regionen. target: Kompassziel {x, z} in der Region.
import { R1, R2, HUB } from '../regions/layouts.js';
const C2 = (c, r) => ({ x: R2.city.x0 + (c + 0.5) * 8, z: R2.city.z0 + (r + 0.5) * 8 });

export const QUESTS = {
  hub_main: {
    region: 'hub', main: true, title: 'Der dunkle Turm',
    steps: [
      { id: 'look', text: 'Sieh dir die Leuchtturm-Insel an. Im Wärterhäuschen liegt eine Karte auf dem Tisch.', short: 'Wärterhäuschen', target: { x: HUB.cottage.x, z: HUB.cottage.z } },
      { id: 'ferry', text: 'Der Fährmann wartet am Steg. Er bringt dich zu den Wäscheleinen-Weiden.', short: 'Fährmann', target: { x: 6, z: 128 } },
      { id: 'shard', text: 'Finde in den Wäscheleinen-Weiden eine Lichtscherbe.' },
      { id: 'tower', text: 'Bring die Lichtscherbe in den Leuchtturm.', short: 'Leuchtturm', target: { x: HUB.tower.x, z: HUB.tower.z + 7 } },
      { id: 'memory', text: 'Leg die Kinderzeichnung ins Archiv im Turmsockel.', short: 'Archiv', target: { x: HUB.tower.x, z: HUB.tower.z + 7 } },
    ],
    doneText: 'Ein Stockwerk des Turms leuchtet. Der Strahl zeigt jetzt übers Meer.',
  },
  r1_main: {
    region: 'r1', main: true, title: 'Die erste Karte',
    steps: [
      { id: 'arrive', text: 'Sprich mit dem Fährmann am Steg.', short: 'Fährmann', target: { x: -14, z: 214 } },
      { id: 'scarecrow', text: 'Auf dem Feld nördlich vom Steg steht eine Vogelscheuche. Sie zittert.', short: 'Vogelscheuche', target: { x: R1.scarecrow.x, z: R1.scarecrow.z } },
      { id: 'crows', text: 'Vertreib die drei Krähen. Die festgebundenen Laken am Feldrand könnten flattern, wenn man sie losbindet.', short: 'Krähen', target: { x: R1.scarecrow.x, z: R1.scarecrow.z } },
      { id: 'scope', text: 'Die Vogelscheuche hat dir etwas versprochen.', short: 'Vogelscheuche', target: { x: R1.scarecrow.x, z: R1.scarecrow.z } },
      { id: 'mill', text: 'Vermiss die Gegend von der Galerie der Mühle aus.', short: 'Mühle', target: { x: R1.mill.x, z: R1.mill.z } },
      { id: 'wind', text: 'Der Hof-Turm hat keine Treppe nach oben. Ein Laken auf dem Leinenhügel zeigt denselben Stern wie das Laken auf dem Turmdach. Laken öffnen sich nur, wenn der Wind sie füllt. An der Mühle lässt sich der Wind drehen.', short: 'Stern-Laken', target: { x: -96, z: 22 } },
      { id: 'pins', text: 'Die Mutter im siebten Stock braucht drei verwehte Wäscheklammern.', short: 'Hof-Turm', target: { x: R1.tower.x, z: R1.tower.z } },
      { id: 'attic', text: 'Die Mutter hat den Dachboden geöffnet.', short: 'Dachboden', target: { x: R1.tower.x, z: R1.tower.z } },
      { id: 'home', text: 'Bring die Lichtscherbe zum Leuchtturm. Das Muschelhorn (H) ruft den Fährmann.', short: 'Steg', target: { x: -14, z: 196 } },
    ],
    doneText: 'Die Wäscheleinen-Weiden sind kartiert. Du kannst jederzeit zurückkehren.',
  },
  r1_cow: {
    region: 'r1', title: 'Die verlorenen fünf Minuten',
    steps: [
      { id: 'find', text: 'Die Kuh mit der Taschenuhr ist immer fünf Minuten zu spät. Ihre Uhrzeiger liegen irgendwo im Weizen.' },
      { id: 'back', text: 'Du hast beide Uhrzeiger. Bring sie der Kuh.' },
    ],
    doneText: 'Die Uhr geht wieder. Die Kuh ist jetzt pünktlich zu spät.',
  },
  r1_hen: {
    region: 'r1', title: 'Eier aus Glas',
    steps: [
      { id: 'carry', text: 'Trag das gläserne Ei zum Nest am Südufer des Bachs. Nicht springen, sonst zerbricht es.' },
    ],
    doneText: 'Das Ei liegt im Nest. Es glüht ein bisschen.',
  },
  r1_lady: {
    region: 'r1', title: 'Der Weg zum Hafen',
    steps: [
      { id: 'walk', text: 'Die alte Dame mit dem Stadtplan sucht den Hafen. Begleite sie zum Steg.' },
    ],
    doneText: 'Sie hat sich bedankt und ist mit dem Fährmann ein Stück hinausgefahren. Sie winkte.',
  },
  r2_main: {
    region: 'r2', main: true, title: 'Die Stadt, die atmet',
    steps: [
      { id: 'arrive', text: 'Am Stadttor steht der Hafenmeister. Er sieht aus, als wüsste er Bescheid.', short: 'Hafenmeister', target: C2(5, 23) },
      { id: 'boat', text: 'Am Zollkanal sitzt ein Bootsbauer aus Papier. Ohne Boot kommt man hier nicht weit.', short: 'Bootsbauer', target: C2(9, 20) },
      { id: 'bells', text: 'Das Seekartenamt liegt auf einer Insel im Fleet. Drei Viertel, drei Glocken: Jede wechselt ihr Viertel zwischen Ebbe und Flut. Finde einen Weg, halb zu Fuß, halb im Boot.', short: 'Seekartenamt', target: C2(23, 6) },
      { id: 'desk', text: 'Das Amt ist innen größer als außen. Irgendwo hier hat eine Kartografin gearbeitet, die alle nur „Fräulein Brandt“ nannten.', short: 'Arbeitsplatz' },
      { id: 'roof', text: 'Die Schubladen führen bis unters Dach. Vermiss die Stadt von oben.', short: 'Dachluke' },
      { id: 'crane', text: 'Der große Kran im Hafen ist der höchste Punkt der Stadt. Sein Arm bewegt sich nur, wenn seine Glocke schlägt.', short: 'Kranglocke', target: C2(27, 21) },
      { id: 'decision', text: 'Oben in der Kranbude hängt ein Container, der schwerer ist als die anderen. Jemand wartet dort.', short: 'Kranbude', target: C2(28, 18) },
      { id: 'memory', text: 'Unten am Kran regnet es nur an einer Stelle. Dort steht jemand unter einem Schirm.', short: 'Unter dem Kran', target: { x: C2(28, 18).x, z: C2(28, 18).z + 12 } },
      { id: 'home', text: 'Bring die Lichtscherbe zum Leuchtturm. Das Muschelhorn (H) ruft den Fährmann.', short: 'Steg', target: { x: -88, z: 196 } },
    ],
    doneText: 'Die Hafenstadt ist kartiert. Die Glocken läuten weiter, auch wenn du nicht da bist.',
  },
  r2_pencils: {
    region: 'r2', title: 'Tausend weniger zwölf',
    steps: [
      { id: 'find', text: 'Der Kollegin im Seekartenamt fehlen zwölf Bleistifte. Sie liegen überall in der Stadt, auch in Kanälen und auf Dächern.' },
      { id: 'back', text: 'Alle zwölf Bleistifte gefunden. Bring sie der Kollegin.' },
    ],
    doneText: 'Tausend Bleistifte. Sie hat sie alle gezählt, zweimal.',
  },
  r2_paper: {
    region: 'r2', title: 'Die Zeitung von morgen',
    steps: [
      { id: 'find', text: 'Herr Klaasen will das Wetter von morgen vorlesen. Die Zeitung von morgen liegt erst nach Mitternacht am Kiosk im Speicherviertel.' },
      { id: 'back', text: 'Du hast die Zeitung von morgen. Sie ist noch warm.' },
    ],
    doneText: 'Morgen: Regen. Übermorgen: Regen, aber freundlicher.',
  },
  r2_bottles: {
    region: 'r2', title: 'Flaschenpost',
    steps: [
      { id: 'one', text: 'Im Speicherfleet liegt eine Flasche mit Brief. Bei Flut ist sie unter der Tinte.' },
      { id: 'two', text: 'Die zweite Flasche liegt dort, wo die Kräne ihre Füße waschen, wenn das Becken trocken ist.' },
      { id: 'three', text: 'Die letzte schwimmt im Fleet um das Seekartenamt, auf der Ostseite.' },
    ],
    doneText: 'In der letzten Flasche steckte eine Kinokarte.',
  },
  r2_lady: {
    region: 'r2', title: 'Noch einmal zum Hafen',
    steps: [{ id: 'walk', text: 'Die alte Dame mit dem Stadtplan sucht den Weg zum Wasser. Diesmal ist sie sicher, dass es hier irgendwo ist.' }],
    doneText: 'Sie hat das Wasser gefunden. Und ein Boot.',
  },
  r3_main: {
    region: 'r3', main: true, title: 'Der erste Tanz',
    steps: [
      { id: 'arrive', text: 'Zwischen den Bäumen spielt eine Spieluhr einen Walzer. Folge der Musik zur Lichtung mit den Kronleuchtern.', short: 'Musikpavillon', target: { x: -12, z: 24 } },
      { id: 'flower', text: 'An der alten Gartenmauer östlich der Lichtung wohnt die Mauerblume. Sie hat eine Stimmgabel. Sie ist schüchtern.', short: 'Gartenmauer', target: { x: 31, z: 39 } },
      { id: 'cricket', text: 'Die Geigen-Grille sitzt unter einer Glasglocke auf dem Cafétisch am Nordrand der Lichtung. Glas singt, wenn man den richtigen Ton anschlägt.', short: 'Cafétisch', target: { x: 14, z: 58 } },
      { id: 'moor', text: 'Die Kontrabass-Eule übt draußen im Seerosen-Moor, auf der Insel mit dem Hochsitz. Seit die Geige spielt, tanzen die Seerosen.', short: 'Seerosen-Moor', target: { x: -112, z: 8 } },
      { id: 'tree', text: 'Der Trommel-Specht klopft irgendwo am Mammutbaum im Osten. Aus dem Takt, wie immer.', short: 'Mammutbaum', target: { x: 104, z: -14 } },
      { id: 'survey', text: 'Steig bis in die Krone des Mammutbaums und vermiss den Wald.', short: 'Krone', target: { x: 104, z: -14 } },
      { id: 'bridge', text: 'Die Kapelle ist vollständig. Über dem See kreisen die Kronleuchter. Sie führen zum Pavillon.', short: 'Pavillon im See', target: { x: 0, z: -62 } },
      { id: 'waltz', text: 'Im Pavillon leuchten Bodenplatten im Takt. Eins, zwei, drei.', short: 'Pavillon', target: { x: 0, z: -104 } },
      { id: 'home', text: 'Bring die Lichtscherbe zum Leuchtturm. Das Muschelhorn (H) ruft den Fährmann.', short: 'Steg', target: { x: 12, z: 176 } },
    ],
    doneText: 'Der Tanzwald ist kartiert. Die Kapelle spielt weiter, etwas zu langsam, wie es sich gehört.',
  },
  r3_shoes: {
    region: 'r3', title: 'Zwei Schuhe, kein Tänzer',
    steps: [
      { id: 'find', text: 'Ein Paar Tanzschuhe tanzt allein auf dem Parkett. Sie suchen ihren Besitzer. Drei Dinge von ihm liegen im Wald: am Seeufer, oben am Mammutbaum und auf der Moorinsel.' },
      { id: 'back', text: 'Du hast alle drei Dinge gefunden. Zeig sie den Schuhen.' },
    ],
    doneText: 'Die Schuhe wissen jetzt, wer sie getragen hat. Sie warten weiter, aber ruhiger.',
  },
  r3_candle: {
    region: 'r3', title: 'Die Kerze, die nicht ausgehen will',
    steps: [
      { id: 'carry', text: 'Die Kerze auf dem heruntergefallenen Kronleuchter brennt seit dem letzten Ball. Sie möchte endlich ausgehen, aber nur dort, wo ein Abend gut zu Ende gegangen ist.' },
      { id: 'place', text: 'Stell die Kerze auf den Tisch im Pavillon. Aber erst, wenn dort getanzt wurde.' },
    ],
    doneText: 'Die Kerze ist ausgegangen. Ein dünner Faden Rauch, dann nichts mehr. Sie hat gelächelt.',
  },
  r3_lady: {
    region: 'r3', title: 'Zum letzten Bus',
    steps: [{ id: 'walk', text: 'Die alte Dame wartet im Wald auf den letzten Bus. Es gibt hier keine Straße. Sie will trotzdem zur Haltestelle am Steg.' }],
    doneText: 'Am Steg war keine Haltestelle. Der Fährmann hat sie trotzdem mitgenommen.',
  },
  r4_main: {
    region: 'r4', main: true, title: 'Die Insel, die es nicht gibt',
    steps: [
      { id: 'arrive', text: 'Hinter den Dünen steht ein Zelt aus Packpapier. Dort wartet jemand mit einer Messlatte.', short: 'Lager', target: { x: 6, z: 150 } },
      { id: 'geist', text: 'Der Landvermesser will sehen, ob du stempeln kannst. Vor seinem dunklen Zelt liegt eine Druckstelle.', short: 'Druckstelle am Zelt', target: { x: 5, z: 144 } },
      { id: 'tower', text: 'Von oben liest man, was der Wind schreibt. Der Atlas-Turm steht westlich vom Lager. Daneben ein Bücherstapel mit einer Druckstelle.', short: 'Atlas-Turm', target: { x: -15, z: 86 } },
      { id: 'read', text: 'Oben auf dem Atlas-Turm steht ein Theodolit. Vermiss die Wüste.', short: 'Turmspitze', target: { x: -34, z: 86 } },
      { id: 'bridge', text: 'Der Wind hat ein Planquadrat in die Dünen geschrieben. Am Südrand des Canyons liegen vier Druckstellen. Nur an einer findet eine Brücke ein Ufer.', short: 'Canyonrand', target: { x: 22, z: 52 } },
      { id: 'needles', text: 'Im Nadelfeld zeigen riesige Kompassnadeln nicht nach Norden. Irgendwo zeigen alle in eine Linie.', short: 'Nadelfeld', target: { x: -110, z: -40 } },
      { id: 'caravan', text: 'Hinter dem Tor im Sand schläft die Karawane. Nur sie kommt über den Konfetti-Treibsand zur Oase.', short: 'Karawanserei', target: { x: -76, z: -56 } },
      { id: 'press', text: 'In der Druckerei der Oase liegt Ilses erste Seekarte. Auf dem Meer fehlt eine Insel.', short: 'Druckerei', target: { x: 96, z: -98 } },
      { id: 'home', text: 'Bring die Lichtscherbe zum Leuchtturm. Das Muschelhorn (H) ruft den Fährmann.', short: 'Steg', target: { x: 0, z: 186 } },
    ],
    doneText: 'Die Papierwüste ist kartiert. Die Insel, die es nicht gibt, steht jetzt auf der Karte.',
  },
  r4_errata: {
    region: 'r4', title: 'Fünf Druckfehler',
    steps: [
      { id: 'find', text: 'Der Fehlerteufel hat fünf Fehler in die Wüste gesetzt und wettet, dass du sie nicht findest. Wo etwas nicht stimmt: E drücken.' },
      { id: 'back', text: 'Alle fünf Fehler sind angestrichen. Zurück zum Fehlerteufel am Steg.' },
    ],
    doneText: 'Der Fehlerteufel hat verloren und es sofort aufgeschrieben. Mit einem Fehler.',
  },
  r4_camel: {
    region: 'r4', title: 'Ein Kamel aus Karten',
    steps: [{ id: 'walk', text: 'Ein Kamel aus gefalteten Landkarten will zur Oase. In der Sonne löst es sich auf. Im Schatten wird es wieder dick.' }],
    doneText: 'Das Kamel steht an der Tinte und trinkt. Es ist so dick wie ein Atlas.',
  },
  r4_lady: {
    region: 'r4', title: 'Die Post muss weg',
    steps: [{ id: 'walk', text: 'Die alte Dame will einen Brief zur Post bringen. Die Post ist am Steg, sagt sie. Oder war das früher?' }],
    doneText: 'Der Fährmann hat den Brief genommen. Er wusste, wohin.',
  },
  r5_main: {
    region: 'r5', main: true, title: 'Sechs Kerzen',
    steps: [
      { id: 'arrive', text: 'Auf dem Deich steht die Vorderwand eines Backsteinhauses. Oben auf dem Giebel dreht sich ein Wetterhahn.', short: 'Hauswand', target: { x: -30, z: 131 } },
      { id: 'kitchen', text: 'Hinter dem Deich, über eine Treppe aus Backstein, liegt die Küche. Dort wird ein Geburtstag gefeiert.', short: 'Küche', target: { x: 0, z: 28 } },
      { id: 'ingredients', text: 'Anke wird sechs. Für die Torte fehlen Kirschen, Schnee für den Zuckerguss, Äpfel und Blüten. Jede Zutat gibt es nur in ihrer Jahreszeit. Jede Tür führt in eine andere.', short: 'Zutaten' },
      { id: 'cake', text: 'Alle vier Zutaten sind beisammen. Leg sie auf die Geburtstagstafel in der Küche.', short: 'Geburtstagstafel', target: { x: 0, z: 28 } },
      { id: 'chase', text: 'Die Radiererin hat die Küchenlampe ausradiert. Sie läuft über die Dachtreppe nach Norden. Hinterher!', short: 'Radiererin', target: { x: 0, z: -100 } },
      { id: 'decision', text: 'Die Radiererin wartet oben auf dem Dachfirst. Sie hält etwas fest, das wehtut.', short: 'Dachfirst', target: { x: 0, z: -100 } },
      { id: 'candles', text: 'Die Küchenlampe hängt wieder. Zünde unter ihr die sechs Kerzen an.', short: 'Torte', target: { x: 0, z: 28 } },
      { id: 'home', text: 'Bring die Lichtscherbe zum Leuchtturm. Das Muschelhorn (H) ruft den Fährmann.', short: 'Steg', target: { x: 0, z: 168 } },
    ],
    doneText: 'Das Haus am Deich ist kartiert. Unter der Küchenlampe brennen sechs Kerzen.',
  },
  r5_hide: {
    region: 'r5', title: 'Verstecken',
    steps: [{ id: 'seek', text: 'Anke hat sich versteckt. Sie zählt nicht, du musst suchen. Fünfmal.' }],
    doneText: 'Anke ist fünfmal gefunden worden und findet das ungerecht. Sie will noch mal.',
  },
  r5_dog: {
    region: 'r5', title: 'Der Hund, der eine Pfütze ist',
    steps: [{ id: 'walk', text: 'Der Pfützenhund wird immer kleiner. Er will dorthin, wo es immer regnet. Im Sommer trocknet er aus.' }],
    doneText: 'Im Dachboden regnet es auf ihn. Er ist wieder groß und spiegelt die Dachbalken.',
  },
  r5_hose: {
    region: 'r5', title: 'Der Schlauch ohne Ende',
    steps: [
      { id: 'knots', text: 'Der Schlauch des Nachbarn hat drei Knicke. Er reicht vom Deich bis in die Küche, mindestens.' },
      { id: 'back', text: 'Alle drei Knicke sind raus. Zurück zum Nachbarn auf dem Deich.' },
    ],
    doneText: 'Das Wasser ist in der Küche angekommen. Der Nachbar weiß nicht, was er jetzt gießen soll.',
  },
  r5_lady: {
    region: 'r5', title: 'Die Torte vom Bäcker',
    steps: [{ id: 'walk', text: 'Die alte Dame will die Geburtstagstorte beim Bäcker abholen. Der Bäcker ist am Steg, sagt sie.' }],
    doneText: 'Am Steg war kein Bäcker. Der Fährmann hat ihr trotzdem etwas in Papier gegeben. Es roch nach Kirschen.',
  },
  r6_main: {
    region: 'r6', main: true, title: 'Mach das Licht an',
    steps: [
      { id: 'arrive', text: 'Auf der Sandbank liegt ein Wrack. Darin brennt ein schwaches Licht.', short: 'Wrack', target: { x: -12, z: 124 } },
      { id: 'waves', text: 'Du hast Henriks Laterne. Zur Hallig im Norden führt nur die erstarrte Brandung. Sie trägt, solange es blitzt.', short: 'Hallig', target: { x: 0, z: 0 } },
      { id: 'message', text: 'Henriks letzte Funknachricht ist in fünf Wörter zerfallen. Sie sind mit Tinte geschrieben, die nur im Laternenlicht erscheint.', short: 'Funknachricht' },
      { id: 'radio', text: 'Die Nachricht ist vollständig. Bring sie in den Funkraum neben dem Turm.', short: 'Funkraum', target: { x: 14, z: -48 } },
      { id: 'decision', text: 'Im Funkraum steht der Fährmann vor dem Spiegel. Und in der Tür steht die Radiererin.', short: 'Funkraum', target: { x: 14, z: -48 } },
      { id: 'light', text: 'Steig auf den Turm und mach das Licht an. Diesmal rechtzeitig.', short: 'Turm', target: { x: 8, z: -50 } },
      { id: 'home', text: 'Der Sturm ist still. Bring die Lichtscherbe zum Leuchtturm. Das Muschelhorn (H) ruft den Fährmann.', short: 'Steg', target: { x: 8, z: 170 } },
    ],
    doneText: 'Die Sturmnacht ist kartiert. Auf der Hallig dämmert es, und das Licht im Turm dreht sich.',
  },
  r6_gulls: {
    region: 'r6', title: 'Die Möwen und die Uhr',
    steps: [{ id: 'clock', text: 'Die Uhr im Funkraum ist stehen geblieben. Die Möwen rufen Uhrzeiten, jede eine andere. Welche ist die richtige?' }],
    doneText: 'Die Uhr zeigt 2 Uhr 17. Die Möwen sind still. Eine nickt.',
  },
  r6_cork: {
    region: 'r6', title: 'Der Seenotretter aus Kork',
    steps: [{ id: 'fetch', text: 'Der Seenotretter aus Kork hat sein Fernglas auf dem Meeresgrund verloren. Er kann nicht tauchen. Er schwimmt immer oben.' }],
    doneText: 'Er hat sein Fernglas wieder. Er sieht damit aufs Meer, jede Nacht, als würde noch jemand kommen.',
  },
  r6_lady: {
    region: 'r6', title: 'Am Ufer',
    steps: [{ id: 'walk', text: 'Die alte Dame wartet am Ufer. Sie möchte zum Turm, aber allein findet sie den Weg im Sturm nicht.' }],
    doneText: 'Die alte Dame steht am Turm und hält die Hand an die Tür. Sie sagt, sie wartet hier. Sie sagt, das hat sie immer.',
  },
  r7_main: {
    region: 'r7', main: true, title: 'Ilses Namen',
    steps: [
      { id: 'arrive', text: 'Eine Wartehalle, so groß wie ein Bahnhof, mit Sand auf dem Boden. Irgendwo strickt jemand.', short: 'Wartehalle', target: { x: -20, z: 3 } },
      { id: 'ball', text: 'Das Wollknäuel der Strickerin ist in die Gepäckaufbewahrung gerollt. Die Wände sind aus Glas, die Tür ist zu.', short: 'Gepäckaufbewahrung', target: { x: 30, z: -1 } },
      { id: 'letters', text: 'Die alte Dame auf der Bank ist fast durchsichtig. Sie hat ihren Namen verloren: I, L, S, E. Vier Holzbuchstaben, verstreut über Halle, Flure, Speisesaal und Garten.', short: 'I, L, S, E' },
      { id: 'board', text: 'Die alte Dame ist wieder sichtbar. Jetzt stimmt die Anzeigetafel nicht: Namen und Zeiten sind durcheinander.', short: 'Anzeigetafel', target: { x: -30, z: -10 } },
      { id: 'visit', text: 'Auf der Tafel steht: „Besuch für Ilse Hartwig“. Eine Frau ist mit dem Zug gekommen.', short: 'Besuch', target: { x: -8, z: -2 } },
      { id: 'memory', text: 'Neben der alten Dame liegt eine Kinderzeichnung.', short: 'Zeichnung', target: { x: -8, z: -2 } },
      { id: 'home', text: 'Bring die Lichtscherbe zum Leuchtturm. Das Muschelhorn (H) ruft den Fährmann.', short: 'Steg', target: { x: 6, z: 96 } },
    ],
    doneText: 'Das Wartezimmer ist kartiert. Auf der Anzeigetafel stehen jetzt vier Namen und vier richtige Zeiten.',
  },
  r7_ticket: {
    region: 'r7', title: 'Der Zug von 1962',
    steps: [{ id: 'find', text: 'Herr Brandt wartet seit 1962 auf seinen Zug. Seine Fahrkarte hat er beim Essen verloren.' }],
    doneText: 'Herr Brandt hat seine Fahrkarte wieder. Er wartet trotzdem. Aber jetzt richtig.',
  },
  r7_pendel: {
    region: 'r7', title: 'Die Uhr ohne Zeiger',
    steps: [{ id: 'find', text: 'Der Uhr ohne Zeiger fehlt auch das Pendel. Ohne Pendel, sagt sie, weiß sie nicht einmal, dass Zeit vergeht.' }],
    doneText: 'Das Pendel schwingt. Die Uhr hat immer noch keine Zeiger, aber sie tickt. Das reicht ihr.',
  },
  r7_waiter: {
    region: 'r7', title: 'Der Kellner aus Papier',
    steps: [{ id: 'lead', text: 'Ein Kellner aus Scherenschnitt ist in den Garten geweht worden. Er findet den Speisesaal nicht mehr.' }],
    doneText: 'Der Kellner steht wieder an seinem Platz. Er serviert Luft, sehr sorgfältig.',
  },
  r8_main: {
    region: 'r8', main: true, title: 'Die Unterseite der Karte',
    steps: [
      { id: 'echoes', text: 'Hier gilt nur, was gezeichnet ist. Drei farbige Tupfer in Echos früherer Regionen zeichnen die Treppe zum Schulranzen der Radiererin.', short: 'Skizzen-Echos' },
      { id: 'ufer', text: 'Am Ranzen hängt ein Zettel: „Bin am Ufer.“ Im Westen liegen die Abdrücke der Inseln.', short: 'Ufer der Abdrücke', target: { x: -96, z: 0 } },
      { id: 'talk', text: 'Die Radiererin wartet in ihrem Schulranzen oben auf dem Graphitgebirge.', short: 'Im Ranzen', target: { x: 0, z: -58 } },
      { id: 'home', text: 'Acht Lichtscherben. Bring die letzte zum Leuchtturm. Das Muschelhorn (H) ruft den Fährmann.', short: 'Steg', target: { x: 0, z: 88 } },
    ],
    doneText: 'Die Unterseite ist kartiert. Was losgelassen wurde, ist nicht verloren, nur woanders.',
  },
  r8_stub: {
    region: 'r8', title: 'Der Bleistiftstummel',
    steps: [{ id: 'find', text: 'Ein Bleistiftstummel ist so stumpf, dass er nur noch Nebel zeichnet. Sein Anspitzer liegt unter einem grauen Fleck.' }],
    doneText: 'Der Stummel ist spitz. Er zeichnet sofort eine kleine Möwe, die dir hinterherfliegt.',
  },
  r8_lady: {
    region: 'r8', title: 'Zum Steg begleiten',
    steps: [{ id: 'walk', text: 'Die alte Dame mit dem Stadtplan steht am Ufer der Abdrücke und sucht den Steg. Wie immer.' }],
    doneText: 'Die alte Dame ist am Steg. „Dieses Mal“, sagt sie, „hätte ich ihn auch allein gefunden.“',
  },
};
