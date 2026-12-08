// Texte: Fundstücke, Briefe, Erinnerungen, Hinweise, Strandgut der Leuchtturm-Insel.

export const R1_FINDS = [
  { id: 'r1f1', x: -30, z: 160, shape: 'button', name: 'Hosenknopf aus Horn', text: 'Er gehörte an eine Latzhose. Die Latzhose gehörte an ein Mädchen, das zu schnell rannte.' },
  { id: 'r1f2', x: -70, z: 128, shape: 'ribbon', name: 'Rotes Haarband', text: 'Zweimal geknotet, weil es einmal schon verloren ging.' },
  { id: 'r1f3', x: -118, z: 64, shape: 'feather', name: 'Krähenfeder', text: 'Federn sind Karten vom Wind, hat jemand einmal gesagt.' },
  { id: 'r1f4', x: -150, z: 6, shape: 'marble', name: 'Blaue Murmel', text: 'Darin ist ein Meer. Wenn man sie schüttelt, hört man fast nichts.' },
  { id: 'r1f5', x: -128, z: -70, shape: 'spoon', name: 'Löffel mit Gravur', text: 'Auf dem Stiel steht „Hof Hartwig 1931“.' },
  { id: 'r1f6', x: -70, z: -30, shape: 'shell', name: 'Muschel im Bachkies', text: 'Wie kommt eine Muschel an einen Bach? So wie alles hierher kommt.' },
  { id: 'r1f7', x: 58, z: 68, shape: 'paper', name: 'Mehlsack-Etikett', text: 'Mühle Ostermoor. Ein Kind hat Häuser auf die Rückseite gemalt.' },
  { id: 'r1f8', x: 106, z: 72, shape: 'bottle', name: 'Milchflasche', text: 'Leer bis auf einen Tropfen, der nicht herausfallen will.' },
  { id: 'r1f9', x: 140, z: 20, shape: 'cup', name: 'Emaillebecher', text: 'Darin klebt noch Zucker. Jemand hat hier im Weizen Pause gemacht.' },
  { id: 'r1f10', x: 52, z: -128, shape: 'key', name: 'Schlüssel zum Hühnerstall', text: 'Hing an einem Nagel neben der Tür, wo jeder ihn finden konnte.' },
  { id: 'r1f11', x: -8, z: -150, shape: 'boat', name: 'Papierschiff', text: 'Aus einem Kalenderblatt gefaltet. September.' },
  { id: 'r1f12', x: 112, z: -86, shape: 'paper', name: 'Zettel mit Pfeilen', text: 'Eine Wegbeschreibung ohne Anfang. Vom Brunnen links, dann bis zum Himmel.' },
];
// Region 2: Lage als Zelle (c, r) im Stadtraster; y nur, wenn das Fundstück erhöht liegt
export const R2_FINDS = [
  { id: 'r2f1', c: 0, r: 12, shape: 'paper', name: 'Ladeschein Nr. 404', text: 'Inhalt: „Ein Nachmittag im Juni, gut erhalten“. Empfänger unleserlich.' },
  { id: 'r2f2', c: 4, r: 9, shape: 'key', name: 'Klöppel einer Schiffsglocke', text: 'Liegt im Kanalbett, als hätte jemand das Läuten aufgegeben.' },
  { id: 'r2f3', c: 8, r: 0, shape: 'cup', name: 'Henkelbecher mit Anker', text: 'Hafenkantine, Schicht drei. Der Kaffee war immer zu stark und nie warm genug.' },
  { id: 'r2f4', c: 11, r: 8, shape: 'button', name: 'Messingknopf', text: 'Vom Mantel eines Zöllners. Auf der Rückseite ist eine Nummer eingeritzt: 7.' },
  { id: 'r2f5', c: 22, r: 17, shape: 'shell', name: 'Auster mit Stadtplan', text: 'Innen ist die Speicherstadt eingeprägt, sehr klein und sehr genau.' },
  { id: 'r2f6', c: 25, r: 23, shape: 'ribbon', name: 'Matrosenband', text: 'Schwarz, mit goldener Schrift: „S. M. S. Morgenrot“. Das Schiff hat es nie gegeben.' },
  { id: 'r2f7', c: 27, r: 13, roof: true, shape: 'feather', name: 'Mottenflügel-Schuppe', text: 'So groß wie eine Hand. Sie schimmert wie ein nasser Bürgersteig.' },
  { id: 'r2f8', c: 12, r: 18, shape: 'paper', name: 'Zollstempel', text: '„Geprüft. Nichts zu verzollen außer Erinnerungen.“' },
  { id: 'r2f9', c: 15, r: 6, shape: 'marble', name: 'Fischauge aus Glas', text: 'Es sieht aus, als wüsste es schon, wie das Wetter morgen wird.' },
  { id: 'r2f10', c: 22, r: 4, amtRoof: true, shape: 'paper', name: 'Lotkarte der Elbe', text: 'Tiefen in Faden, mit Bleistift nachgetragen. In der Ecke: I. H.' },
  { id: 'r2f11', c: 28, r: 2, shape: 'bottle', name: 'Leere Rumflasche', text: 'Etikett: „Für schlechte Tage“. Jemand hat „und gute“ dazugeschrieben.' },
  { id: 'r2f12', interior: [-18.2, 5, -6], shape: 'spoon', name: 'Reißfeder', text: 'Ein Zeichengerät für Tuschelinien. Die Spitze ist noch nass.' },
];

export const LETTERS = {
  r1l1: { region: 'r1', title: 'Erster Brief', text: 'Liebe Ilse, du hast gefragt, wie es auf der Hallig ist. Flach. Nass. Und abends, wenn ich das Feuer anzünde, so hell, dass ich mir vorstelle, du siehst es bis Hamburg. Du siehst es nicht. Ich zünde es trotzdem an. Dein H.' },
  r2l1: { region: 'r2', title: 'Dritter Brief', text: 'Ilse, ich habe dich heute im Kartenamt gesehen, durch das Fenster. Du hattest einen Bleistift hinter jedem Ohr und einen im Mund. Ich habe nicht geklopft. Ich klopfe nächsten Dienstag. H.' },
  r2l2: { region: 'r2', title: 'Vierter Brief', text: 'Du schreibst, dein Vater spricht nicht mehr mit dir, weil du in die Stadt gegangen bist. Meiner hat mit mir nie gesprochen, auch als ich geblieben bin. Bleiben ist kein Versprechen. Gehen auch nicht. Komm Sonntag an den Kran. H.' },
  r1l2: { region: 'r1', title: 'Zweiter Brief', text: 'Ilse, deine Karte von der Elbmündung hängt über meinem Bett. Du hast eine Sandbank eingezeichnet, die es gar nicht gibt. Ich fahre morgen hin und sehe nach. Wenn sie nicht da ist, schütte ich sie auf. H.' },
};

export const MEMORIES = {
  r2: { title: 'Unter dem Kran', text: 'Regen, so dicht, dass die Kräne verschwimmen. Ein junger Matrose hält einen Schirm über eine junge Frau mit Zeichenrolle. Er selbst wird nass. Sie lacht, weil er so ernst schaut. Henrik Hartwig, 22. Ilse Brandt, 20. Sonntag, halb vier.' },
  r1: { title: 'Die erste Karte', text: 'Eine Kinderzeichnung vom Hof, mit Buntstift. Jedes Huhn hat einen Namen, der Bach ist zu blau, und am Rand steht in Druckbuchstaben: KARTE VON ZUHAUSE. ILSE, 7 JAHRE.' },
};

export const TRACES = {
  r2: { name: 'Kinokarte, Reihe 7', text: 'Abgerissen. „Lichtspiele Nachtrand, Spätvorstellung“. Wer hier saß, hat den Film nicht zu Ende gesehen.' },
  r1: { name: 'Schlüsselanhänger Nr. 13', text: 'Messing, schwer, mit eingeprägtem „Hotel Nachtrand“. Er lag vor einer Tür, die nirgendwo hinführt. Irgendwo dort draußen gibt es das Hotel noch.' },
};

// Hinweise am Kartentisch: je Rätsel drei Stufen (Richtung, Prinzip, Lösung)
export const HINTS = {
  r1: [
    { id: 'crows', title: 'Die Krähen', when: q => q.at('r1_main', 'crows') || q.at('r1_main', 'scarecrow'),
      steps: ['Die Vogelscheuche hat Angst vor den Krähen. Am Feldrand liegen Laken.', 'Krähen mögen nichts, das plötzlich flattert.', 'Geh zu den drei festgebundenen Laken am Feldrand und binde jedes los (E). Jede Krähe fliegt dann weg.'] },
    { id: 'mill', title: 'Die Vermessung', when: q => q.at('r1_main', 'mill'),
      steps: ['Die Mühle ist der höchste Punkt am Bach.', 'Auf der Galerie steht ein Theodolit. Mit dem Messfernrohr kannst du Landmarken anpeilen.', 'Steig die Leiter an der Mühle hinauf, benutze den Theodoliten (E) und halte das Fadenkreuz ruhig auf jede rote Fahne, bis der Ring voll ist.'] },
    { id: 'wind', title: 'Der Weg auf den Turm', when: q => q.at('r1_main', 'wind'),
      steps: ['Laken mit Zeichen sind verbunden. Der Stern auf dem Leinenhügel und der Stern auf dem Turmdach gehören zusammen.', 'Ein Laken öffnet sich nur, wenn der Wind quer zur Leine weht. Die Stern-Leinen laufen von Westen nach Osten.', 'Stell an der Mühle (Hebel auf der Galerie) Nord- oder Südwind ein. Dann geh auf dem Leinenhügel durch das Stern-Laken.'] },
    { id: 'pins', title: 'Die Wäscheklammern', when: q => q.at('r1_main', 'pins'),
      steps: ['Der Wind hat drei Klammern weit verweht.', 'Eine liegt im Weizenmeer im Schatten einer Wolkenkuh. Eine auf einem Inselchen im Bach. Eine sehr weit oben.', 'Weizen: Warte, bis der Schatten einer Wolkenkuh über dem Pilzkreis steht. Bach: Der Treibholz-Steg wandert, solange das Gebiet nicht vermessen ist. Sieh weg und wieder hin, bis er quer liegt, oder vermiss die Gegend vom Wäschebaum aus. Oben: Das Mond-Laken am Nordhang des Leinenhügels führt bei West- oder Ostwind auf die Felsnadel.'] },
  ],
};

// Erinnerungen, über die man entscheidet (Behalten oder Loslassen)
export const DECISIONS = {
  r2: {
    title: 'Der Streit mit dem Vater',
    scene: 'Eine Küche auf dem Hof. Ein Koffer steht neben der Tür. Der Vater schaut aus dem Fenster und sagt: „Dann geh doch in deine Stadt.“ Die Tür fällt zu. Keiner von beiden hat danach angerufen.',
    keep: 'Du kartierst den Streit. Er bleibt, mit allem, was wehtut. Im Container liegt ein Brief.',
    release: 'Die Radiererin wischt ihn aus. Der Container wird leicht und leer. Sie zeigt dir dafür einen Weg, den es vorher nicht gab.',
  },
};

// Flaschenpost-Kette über alle drei Viertel
export const R2_BOTTLES = [
  { id: 'fp1', c: 4, r: 11, text: 'Wer das liest, hat bei Ebbe im Speicherfleet gestanden. Die nächste Flasche liegt dort, wo die Kräne ihre Füße waschen, wenn das Becken trocken ist.' },
  { id: 'fp2', c: 24, r: 16, text: 'Zweite Flasche. Die letzte schwimmt im Fleet um das Seekartenamt, auf der Seite, wo morgens die Sonne aufgeht. Ohne Boot kommt man nicht hin.' },
  { id: 'fp3', c: 27, r: 4, float: true, text: 'Dritte und letzte Flasche. Darin steckt kein Brief, nur eine Eintrittskarte.' },
];

// Strandgut der Leuchtturm-Insel: jede Nacht spülen ein paar davon an
export const BEACH_POOL = [
  { id: 'b1', shape: 'shell', name: 'Muschel mit Loch', text: 'Durch das Loch sieht man denselben Strand, nur früher.' },
  { id: 'b2', shape: 'bottle', name: 'Grünes Glas', text: 'Vom Meer rund geschliffen. Es war einmal eine Flasche Brause.' },
  { id: 'b3', shape: 'button', name: 'Uniformknopf', text: 'Ein Anker darauf. Er ist sehr blank, als hätte ihn jemand oft gerieben.' },
  { id: 'b4', shape: 'marble', name: 'Glasauge einer Puppe', text: 'Es blinzelt nicht. Es wartet.' },
  { id: 'b5', shape: 'spoon', name: 'Teelöffel', text: 'Aus einem Café am Hafen. Jemand hat ihn eingesteckt, weil er so hübsch war.' },
  { id: 'b6', shape: 'paper', name: 'Seekarten-Fetzen', text: 'Ein Stück Elbe, mit Bleistift korrigiert. Die Handschrift ist klein und ordentlich.' },
  { id: 'b7', shape: 'ribbon', name: 'Geschenkband', text: 'Gold, zerknittert. Von einem Paket, das nie geöffnet wurde.' },
  { id: 'b8', shape: 'feather', name: 'Möwenfeder', text: 'Möwen gibt es hier nicht. Die Feder ist trotzdem angekommen.' },
];
export const HINTS_R2 = [
  { id: 'bells', title: 'Drei Glocken', when: q => q.at('r2_main', 'bells'),
    steps: ['Jedes Viertel hat eine Glocke. Sie wechselt dort zwischen Ebbe und Flut. Das Seekartenamt liegt im Fleet und ist nur mit dem Boot erreichbar.', 'Vom Speicherviertel führt bei Ebbe ein Tunnel unter dem Zollhaus in den Kranhafen. Das Faltboot fährt nur durch Schleusen, wenn auf beiden Seiten gleich viel Tinte steht.', 'Läute im Speicherviertel auf Ebbe und geh durch den Tunnel (Treppe am Zollkanal). Läute im Kranhafen auf Flut und am Fischmarkt auf Flut. Dann lass das Boot an der Slipanlage im Kranhafen zu Wasser und fahr nach Norden durch die Schleuse bis zum Fleet.'] },
  { id: 'drawers', title: 'Die Schubladen', when: q => q.at('r2_main', 'desk') || q.at('r2_main', 'roof'),
    steps: ['Manche Schubladen lassen sich so weit ausziehen, dass man darauf stehen kann.', 'Zwei Schubladen hängen zusammen: Zieht man die eine heraus, rutscht die andere hinein. Eine klemmt, bis man den Schlüssel hat.', 'Westwand: vier Schubladen bis zur ersten Galerie. Von dort die Nordwand hinauf; dass die letzte Westschublade dabei hineinrutscht, ist gewollt. Der Schlüssel liegt in Ilses Schreibtisch auf der zweiten Galerie.'] },
  { id: 'crane', title: 'Der große Kran', when: q => q.at('r2_main', 'crane'),
    steps: ['Der Kran dreht seinen Arm nur, wenn seine Glocke schlägt.', 'Der Arm reicht bis über das Dach des Speichers nördlich vom Kran. An der Südseite des Speichers steht eine Leiter.', 'Läute die Kranglocke, bis der Arm nach Norden zeigt. Steig die Leiter aufs Dach und geh den Arm hinauf bis zur Kabine.'] },
];
HINTS.r2 = HINTS_R2;

// ---------------- Region 3: Der Tanzwald ----------------
// at: island | hochsitz | L1..L3 (Absätze am Mammutbaum) | crown | tower | pavilion | bandstand ; sonst x/z im Gelände
export const R3_FINDS = [
  { id: 'r3f1', x: -4, z: 150, shape: 'ribbon', name: 'Schleife vom Ballkleid', text: 'Dunkelgrüner Samt. Jemand hat sie beim Laufen verloren und ist nicht umgekehrt.' },
  { id: 'r3f2', x: 22, z: 106, shape: 'button', name: 'Manschettenknopf', text: 'Perlmutt, mit einem eingravierten Anker. Der zweite fehlt.' },
  { id: 'r3f3', at: 'bandstand', shape: 'paper', name: 'Notenblatt „Hallig-Walzer“', text: 'Handgeschrieben, ohne Komponist. Unter der letzten Zeile: „Nicht zu schnell. Sie tanzt nicht gern schnell.“' },
  { id: 'r3f4', x: -16, z: 50, shape: 'spoon', name: 'Silberlöffel aus dem Ballsaal', text: 'Eingraviert: „Fährhaus“. Er hat Kaffeeflecken und einen kleinen Knick.' },
  { id: 'r3f5', at: 'tower', shape: 'key', name: 'Schlüssel einer Spieluhr', text: 'Zum Aufziehen. Wer ihn dreht, hört drei Töne und dann nichts mehr.' },
  { id: 'r3f6', at: 'island', dx: -4, dz: 4, shape: 'feather', name: 'Eulenfeder', text: 'Weich und lautlos. Eulen fliegen so, damit niemand weiß, dass sie zuhören.' },
  { id: 'r3f7', at: 'hochsitz', shape: 'cup', name: 'Becher vom Hochsitz', text: 'Jemand hat hier gewartet, lange. Der Tee ist kalt geworden und dann zu Tinte.' },
  { id: 'r3f8', at: 'L1', shape: 'pin', name: 'Haarnadel', text: 'Mit einer kleinen Glasperle. Ilse hat beim Tanzen immer eine verloren.' },
  { id: 'r3f9', at: 'crown', shape: 'marble', name: 'Kristall aus einem Kronleuchter', text: 'Hält man ihn gegen das Mondlicht, wirft er einen kleinen Regenbogen auf die Hand.' },
  { id: 'r3f10', at: 'pavilion', shape: 'ribbon', name: 'Tanzkarten-Kordel', text: 'Rot, mit einem kleinen Bleistift daran. Die Karte selbst fehlt.' },
  { id: 'r3f11', x: 70, z: -62, shape: 'clockhand', name: 'Minutenzeiger', text: 'Er zeigt auf die Zwölf, egal wie man ihn hält. Der Ball geht nie zu Ende, solange er das tut.' },
  { id: 'r3f12', x: -62, z: -82, shape: 'paper', name: 'Garderobenmarke 31', text: 'Ein Mantel wurde abgegeben und nie abgeholt. Es regnete an dem Abend nicht.' },
];
// Spuren für die Schuhe ohne Besitzer
export const R3_CLUES = [
  { id: 'muetze', x: -24, z: -60, shape: 'cup', name: 'Matrosenmütze', text: 'Blau, mit Bändern hinten. Innen steht kein Name, nur ein Schiff: „Hallig II“.' },
  { id: 'pfeife', at: 'L3', shape: 'spoon', name: 'Tabakpfeife', text: 'Kalt, aber sie riecht noch nach Vanilletabak. Am Mundstück sind Zahnspuren von jemandem, der nervös war.' },
  { id: 'karte', at: 'island', dx: 3, dz: 6, shape: 'paper', name: 'Ansichtskarte', text: 'Ein Leuchtturm auf einer flachen Insel. Auf der Rückseite nur: „Bin bald da. Üb nicht ohne mich.“' },
];
LETTERS.r3l1 = { region: 'r3', title: 'Fünfter Brief', text: 'Ilse, ich kann nicht tanzen. Ich habe es meiner Schwester gesagt, und sie hat mich drei Abende lang in der Küche herumgeschoben. Eins, zwei, drei. Wenn ich dir am Samstag auf die Füße trete, ist das ihre Schuld. H.' };
LETTERS.r3l2 = { region: 'r3', title: 'Sechster Brief', text: 'Du hast gesagt, der Abend war schön, obwohl ich dir zweimal auf den Fuß getreten bin. Ich glaube, er war schön, weil ich dir zweimal auf den Fuß getreten bin. Darf ich wieder? H.' };
MEMORIES.r3 = { title: 'Der erste Tanz', text: 'Ein Saal mit Lampions im Fährhaus. Eine kleine Kapelle spielt einen Walzer, etwas zu langsam. Ein junger Seemann tritt einer jungen Frau auf den Fuß und entschuldigt sich auf Plattdeutsch. Sie lacht so laut, dass die Kapelle aus dem Takt kommt. Henrik Hartwig, 23. Ilse Brandt, 21.' };
TRACES.r3 = { name: 'Tanzkarte vom Hotel Nachtrand', text: '„Ball im Spiegelsaal“. Alle Tänze sind vergeben, nur der letzte nicht. Daneben, mit Bleistift: 13.' };
HINTS.r3 = [
  { id: 'flower', title: 'Die Mauerblume', when: q => q.at('r3_main', 'flower'),
    steps: ['Die Mauerblume ist schüchtern. Solange die Musik spielt, versteckt sie sich, sobald man ihr zu nahe kommt.', 'Nach vier Takten macht die Musik einen Takt Pause. In der Pause erstarrt alles, auch die Schüchternheit.', 'Warte etwa sechs Meter vor ihr, bis die Musik aussetzt. Dann geh hin und sprich sie an (E), bevor die Musik weiterspielt.'] },
  { id: 'cricket', title: 'Die Grille unter Glas', when: q => q.at('r3_main', 'cricket'),
    steps: ['Glas singt, wenn man den richtigen Ton anschlägt.', 'Die Stimmgabel wählst du mit Tab, benutzt wird sie mit F.', 'Stell dich vor den Cafétisch am Nordrand der Lichtung, wähle die Stimmgabel (Tab) und schlag sie an (F). Dann sprich mit der Grille.'] },
  { id: 'moor', title: 'Das Seerosen-Moor', when: q => q.at('r3_main', 'moor'),
    steps: ['Jede Seerose trägt einen, zwei oder drei Punkte. Auf ihrem Schlag taucht sie unter. In der Pause bleibt alles, wie es auf der Drei war.', 'Eine Bahn geht nur in eine Richtung: dorthin, wo die Zahlen steigen (1, 2, 3, 1, 2, 3). Die nördliche Bahn steigt nach Westen, die südliche nach Osten. Eine Rose pro Schlag.', 'Nimm den nördlichen Steg zur Insel, zurück den südlichen. Sobald die Rose vor dir wieder auftaucht, geh hinüber. So kommst du im Takt voran. Die Stimmgabel (F) hält eine Rose fünf Sekunden über Wasser.'] },
  { id: 'tree', title: 'Der Spiralweg', when: q => q.at('r3_main', 'tree') || q.at('r3_main', 'survey'),
    steps: ['Die Planken fahren erst aus, wenn der Kontrabass mitspielt. Sie fahren auf ihrem Schlag in den Stamm zurück.', 'Bergauf musst du mit dem Takt gehen: eine Planke pro Schlag. Auf den Absätzen kannst du ausruhen. Die Stimmgabel hält den ganzen Spiralweg fünf Sekunden an. Nach unten kommst du am schnellsten mit einem Sprung.', 'Das letzte Stück unter der Krone ist nur auf der Eins draußen. Warte auf dem obersten Absatz, bis die blauen Planken ausfahren, schlag sofort die Stimmgabel an und lauf hinauf.'] },
  { id: 'bridge', title: 'Die Kronleuchter', when: q => q.at('r3_main', 'bridge'),
    steps: ['Die Leuchter kreisen paarweise gegeneinander. Einmal pro Takt berühren sich Nachbarn.', 'Bleib auf einem Leuchter stehen, er trägt dich. Springe, wenn der nächste ganz nah ist. In der Pause steht alles still.', 'Vom Steg auf den ersten Leuchter, wenn er heranschwingt. Dann immer warten, bis der nächste fast anstößt. Die Stimmgabel hält einen Leuchter fest, wenn du mehr Zeit brauchst.'] },
  { id: 'waltz', title: 'Der Walzer', when: q => q.at('r3_main', 'waltz'),
    steps: ['Die Bodenplatten leuchten im Takt nacheinander auf.', 'Stell dich bis zum nächsten Schlag auf die hell leuchtende Platte. Die schwach leuchtende ist die übernächste.', 'Zwölf Schritte hintereinander, ohne einen auszulassen. In den Pausen kannst du stehen bleiben.'] },
];

// ---------------- Region 4: Die Papierwüste ----------------
// at: tent | towerTop | serai | bigNeedle | press | waterTop | canyon (x, dz relativ zur Canyonmitte) ; sonst x/z im Gelände
export const R4_FINDS = [
  { id: 'r4f1', at: 'tent', shape: 'drawing', name: 'Feldbuch des Landvermessers', text: 'Spalten voller Winkel und Entfernungen. Die letzte Seite ist leer, bis auf: „Nicht vergessen, wo ich angefangen habe.“' },
  { id: 'r4f2', at: 'towerTop', shape: 'key', name: 'Messingschlüssel zum Kartenschrank', text: 'Für einen Schrank mit sehr flachen Schubladen. Auf dem Bart steht „S. A. Hamburg“.' },
  { id: 'r4f3', x: 52, z: 116, shape: 'pin', name: 'Reißzwecke mit rotem Kopf', text: 'Damit steckt man Orte fest, an denen man gewesen ist. Diese hier ist verbogen.' },
  { id: 'r4f4', at: 'canyon', x: -110, dz: -4, shape: 'paper', name: 'Seite aus einem Atlas', text: 'Seite 214: „Unbekannte Gewässer“. Jemand hat mit Bleistift hineingeschrieben: „Nicht unbekannt. Nur nicht aufgeschrieben.“' },
  { id: 'r4f5', at: 'canyon', x: 126, dz: 3, shape: 'spoon', name: 'Reißfeder', text: 'Eine Zeichenfeder mit Stellschraube. Damit zieht man Linien, die genau so dick sind, wie sie sein sollen.' },
  { id: 'r4f6', x: -146, z: -50, shape: 'clockhand', name: 'Kompassnadel im Taschenformat', text: 'Sie zeigt nicht nach Norden. Sie zeigt auf dich. Egal, wie man sie dreht.' },
  { id: 'r4f7', at: 'serai', shape: 'cup', name: 'Tuschnäpfchen', text: 'Porzellan, mit einem eingetrockneten schwarzen Ring. Daneben ein Fingerabdruck, sehr klein.' },
  { id: 'r4f8', at: 'bigNeedle', shape: 'marble', name: 'Glaskugel einer Libelle', text: 'Aus einer Wasserwaage. Die Luftblase steht genau in der Mitte, auch wenn man die Kugel schief hält.' },
  { id: 'r4f9', x: 128, z: -98, shape: 'feather', name: 'Federkiel mit Tintenrest', text: 'Von einer der Palmen. Er schreibt noch, wenn man ihn ansetzt. Er schreibt „Ilse“.' },
  { id: 'r4f10', at: 'press', shape: 'tag', name: 'Bleiletter „Ä“', text: 'Die Druckerin sagt, das Ä geht immer als Erstes aus. Weil alle es für ihre Ängste brauchen.' },
  { id: 'r4f11', at: 'waterTop', shape: 'button', name: 'Lineal-Knopf', text: 'Ein runder Holzknopf mit Zentimeterstrichen rundherum. Er misst einmal um sich selbst: genau zehn.' },
  { id: 'r4f12', x: 104, z: 124, shape: 'ribbon', name: 'Rote Kordel vom Kartenetui', text: 'Ein Etui für Seekarten, das man um den Hals trägt. Die Kordel ist an einer Stelle zusammengeknotet.' },
];
// Fünf Druckfehler, die der Fehlerteufel in die Wüste gesetzt hat
export const R4_ERRATA = [
  { id: 'schild', x: 18, z: 136, name: 'Wegweiser', text: '„PAPIERWÜSSTE“. Ein S zu viel. Der Teufel hat es extra fett gemacht.' },
  { id: 'nadel', x: -150, z: -32, name: 'Nadel mit zwei Spitzen', text: 'Eine Kompassnadel, die an beiden Enden rot ist. Sie weiß nicht, wohin.' },
  { id: 'atlas', x: 48, z: 58, name: 'Buchrücken', text: '„ATALS“. Daneben ein kleiner Fingerabdruck in roter Tinte.' },
  { id: 'schatten', x: -58, z: 108, name: 'Schatten', text: 'Der Schatten dieses Pfahls fällt zur Sonne hin. Das ist ein Satzfehler der Welt.' },
  { id: 'palme', x: 132, z: -66, name: 'Palme', text: 'Diese Palme steht auf dem Kopf. Die Feder steckt im Sand, die Spitze zeigt nach oben.' },
];
LETTERS.r4l1 = { region: 'r4', title: 'Siebter Brief', text: 'Ilse, du hast mir eine Karte von der Elbmündung geschickt und geschrieben, ich soll sie an die Wand hängen, damit ich weiß, wo du bist. Ich habe sie an die Kojendecke genagelt. Jetzt weiß ich nachts, wo du bist, und tagsüber, wo ich bin. H.' };
LETTERS.r4l2 = { region: 'r4', title: 'Achter Brief', text: 'Auf deiner Karte ist vor Cuxhaven eine kleine Insel, die es nicht gibt. Ich bin mit dem Kapitän hingefahren, weil ich dachte, du hättest dich geirrt. Da war nur Wasser. Er hat gelacht. Ich auch. Ich weiß jetzt, für wen die Insel ist. H.' };
MEMORIES.r4 = { title: 'Die Insel, die es nicht gibt', text: 'Ein Druckerei-Keller in Hamburg, 1961. Die erste Seekarte, auf der unten rechts klein „I. Brandt“ steht. Vor Cuxhaven, wo nur Watt ist, liegt eine winzige Insel mit einem Leuchtturm. Keiner im Amt hat es bemerkt. Nur einer, der zur See fährt, hat sie gesucht. Ilse, 26.' };
TRACES.r4 = { name: 'Briefbogen vom Hotel Nachtrand', text: 'Leer, bis auf den Briefkopf mit einem kleinen Leuchtturm. Wer hier schreiben wollte, hat lange überlegt und dann nichts geschrieben.' };
HINTS.r4 = [
  { id: 'r4geist', title: 'Der Landvermesser', when: q => q.at('r4_main', 'geist'),
    steps: ['Am Lager südlich des Canyons wartet ein Geist mit einer Messlatte.', 'Er zeigt dir den Stempelsatz an der Druckstelle vor seinem dunklen Zelt.', 'Wähle den Stempelsatz (Tab), stell dich auf den Rahmen vor dem Zelt und drück F. Stempel eine Laterne.'] },
  { id: 'r4tower', title: 'Der Atlas-Turm', when: q => q.at('r4_main', 'tower') || q.at('r4_main', 'read'),
    steps: ['Neben dem Atlas-Turm steht ein niedriger Bücherstapel mit einer Druckstelle obendrauf.', 'Auf den Stapel kommt man über Bücherstufen von Osten. Von dort fehlt nur eine Treppe nach oben.', 'Spring die Bücherstufen hinauf, stempel auf dem Stapel eine Treppe und geh hinauf. Oben steht ein Theodolit: vermessen.'] },
  { id: 'r4bridge', title: 'Die Brücke über den Canyon', when: q => q.at('r4_main', 'bridge'),
    steps: ['Am Südrand des Canyons liegen vier Druckstellen. Der Wind diktiert, welche die richtige ist.', 'Die Wüste ist eine Karte: Buchstaben von West nach Ost, Zahlen von Nord nach Süd. Der Wind schreibt ein Planquadrat in den Sand im Dünental östlich des Lagers. Von oben liest man es am besten.', 'Der Wind schreibt „E 6“. Die Druckstelle E6 liegt am Ende des Wegs vom Lager nach Norden. Dort eine Brücke stempeln.'] },
  { id: 'r4needles', title: 'Das Nadelfeld', when: q => q.at('r4_main', 'needles'),
    steps: ['Die großen Kompassnadeln zeigen nicht nach Norden.', 'Sie zeigen alle auf dich. Irgendwo stehen sie so, dass sie eine einzige Linie bilden. Je näher du dem kommst, desto mehr glühen sie.', 'Die fünf Nadeln stehen selbst auf einer Linie, die von Nordwesten nach Südosten läuft. Geh hinter die letzte Nadel im Südosten, bis alle Nadeln genau in deine Richtung zeigen.'] },
  { id: 'r4caravan', title: 'Die Karawane', when: q => q.at('r4_main', 'caravan'),
    steps: ['In der Karawanserei schlafen Zeichentische auf Beinen. Über den Treibsand kommt nur, wer mit ihnen reist.', 'Die Glocke weckt sie. Sie gehen sofort los, schneller als du gehst, langsamer als du rennst.', 'Läute die Glocke an der Westwand, renn (Umschalt) hinter den Tischen her und spring auf den letzten. Bleib oben, bis sie an der Oase stehen.'] },
  { id: 'r4press', title: 'Die Seekarte', when: q => q.at('r4_main', 'press'),
    steps: ['In der Druckerei liegt Ilses erste Seekarte im Druckbett. Auf dem Meer fehlt etwas.', 'Die Insel, die es nicht gibt, hatte etwas, das man von See aus sieht.', 'Stell dich auf den Rahmen in der Druckerei und stempel eine Laterne. Tinte gibt es am Teich.'] },
  { id: 'r4camel', title: 'Das Kamel', when: q => q.active('r4_camel'),
    steps: ['Das Kamel will zur Oase. Es löst sich in der Sonne auf.', 'Im Schatten wird es wieder dick: unter den Papierschirmen und den Federpalmen. Über den Treibsand geht es nur auf einer Brücke.', 'Stempel von der Oase aus eine Brücke an der Druckstelle am Südhang (G4). Dann führ das Kamel von Schirm zu Schirm: am Canyon nach Osten, über die Brücke, in die Oase.'] },
  { id: 'r4errata', title: 'Fünf Druckfehler', when: q => q.active('r4_errata'),
    steps: ['Der Fehlerteufel hat fünf Fehler in die Wüste gesetzt. Einer ist gleich am Weg vom Steg.', 'Einer ist ein Wort, einer ein Buchrücken, einer eine Nadel, einer ein Schatten, einer eine Palme.', 'Wegweiser am Lager, Buchrücken am Canyonrand östlich von E6, Nadel mit zwei Spitzen im Westen des Nadelfelds, Pfahl westlich vom Atlas-Turm, Palme auf dem Kopf in der Oase (Nordostseite).'] },
];

// Kartenblätter: Lohn für die Druckstellen in früheren Regionen und auf der Leuchtturm-Insel
export const SHEETS = {
  hub: { title: 'Blatt 1: Leuchtturm-Insel', text: 'Eine Seite aus Ilses Atlas. Die Insel ist darauf winzig, der Leuchtturm riesig. So, wie man ihn von See aus sieht.' },
  r1: { title: 'Blatt 2: Der Hof', text: 'Eine Kinderkarte, mit Buntstift. Das Bachinselchen ist eingezeichnet und heißt „Meins“.' },
  r2: { title: 'Blatt 3: Hafenbecken', text: 'Eine Dienstkarte des Hafens mit einem roten Kreuz auf dem Kai-Inselchen. Daneben: „Hier wartet H. immer.“' },
  r3: { title: 'Blatt 4: Der See', text: 'Ein Lageplan des Fährhauses. Am Seeufer ist eine Bank eingezeichnet, und daneben, ganz klein, zwei Herzen.' },
};

// Insel-Ausbauten gegen Schlafsand: sichtbar auf der Leuchtturm-Insel, jeder mit spielerischer Wirkung
export const UPGRADES = [
  { id: 'lanterns', cost: 20, name: 'Strandlaternen', text: 'Laternen am Strand. Strandgut und Schlafsand dort erscheinen im Kompass.' },
  { id: 'rake', cost: 25, name: 'Treibgut-Rechen', text: 'Ein Rechen am Flutsaum. Jede Nacht spült ein Fundstück mehr an, und der Schlafsand am Strand verdoppelt sich.' },
  { id: 'inkwell', cost: 30, name: 'Tintenbrunnen', text: 'Ein Brunnen voller Tinte neben dem Häuschen. Der Stempelsatz fasst einen Tropfen mehr.' },
  { id: 'resonator', cost: 30, name: 'Resonanzkasten', text: 'Ein Kasten aus Fichtenholz am Leuchtturm. Die Stimmgabel hält zwei Sekunden länger.' },
  { id: 'boatyard', cost: 35, name: 'Bootswerkstatt', text: 'Eine Werkbank am Steg. Das Faltboot fährt ein Viertel schneller.' },
  { id: 'lens', cost: 40, name: 'Linsenschleiferei', text: 'Ein Schleifstein für Linsen auf der Turmgalerie. Beim Vermessen schwankt das Fadenkreuz nur halb so stark.' },
  { id: 'dovecote', cost: 40, name: 'Taubenschlag', text: 'Brieftauben, die über alle Inseln fliegen. Der Kartentisch zeigt für jede Region, was dort noch fehlt.' },
  { id: 'cabinet', cost: 45, name: 'Kartenschrank', text: 'Ein Schrank mit flachen Schubladen. Auf der Karte (M) erscheinen in vermessenen Gebieten die Zeichen der Geheimnisse.' },
  { id: 'cistern', cost: 45, name: 'Tintenzisterne', text: 'Eine Zisterne unter dem Steg. Noch ein Tropfen mehr im Stempelsatz, und das Muschelhorn füllt ihn auf.' },
  { id: 'greenhouse', cost: 50, name: 'Gewächshaus', text: 'Glas über dem Garten. Jede Pflanze aus einer kartierten Region gibt jede Nacht Schlafsand.' },
  { id: 'chimes', cost: 55, name: 'Glockenspiel', text: 'Ein Glockenspiel am Turm. Es spielt die Lieder der gefundenen Sternbilder, und jedes neue Lied lockt einmal einen Schwarm Glühfalter mit Schlafsand an.' },
  { id: 'signal', cost: 60, name: 'Signalmast', text: 'Ein Mast mit Flaggen am Steg. Der Fährmann fährt dich direkt zu jedem entzündeten Leuchtfeuer in jeder Region.' },
];

// Hinweise auch für Nebenaufgaben früherer Regionen
HINTS.r1.push(
  { id: 'r1hen', title: 'Das gläserne Ei', when: q => q.active('r1_hen'),
    steps: ['Das Huhn legt Eier aus Glas. Eines soll ins Nest am Südufer des Bachs.', 'Gläserne Eier überstehen alles, nur keinen Sprung.', 'Nimm das Ei beim Huhn und geh ohne zu springen bis zum Nest im Süden, nicht weit vom Steg. Leg es hinein (E).'] },
);
HINTS.r2.push(
  { id: 'r2paper', title: 'Die Zeitung von morgen', when: q => q.active('r2_paper'),
    steps: ['Herr Klaasen will das Wetter von morgen.', 'Die Zeitung von morgen gibt es erst nach Mitternacht.', 'Warte bis nach Mitternacht (oder schlaf im Leuchtturm bis 23 Uhr und komm zurück) und hol die Zeitung am Kiosk im Speicherviertel.'] },
  { id: 'r2bottles', title: 'Die Flaschenpost', when: q => q.active('r2_bottles'),
    steps: ['Drei Flaschen, jede verrät, wo die nächste liegt.', 'Manche liegen nur bei Ebbe frei, die letzte schwimmt und ist nur mit dem Boot erreichbar.', 'Erste: Speicherfleet bei Ebbe. Zweite: Kranhafen, wenn das Becken trocken ist. Dritte: im Fleet an der Ostseite des Seekartenamts, mit dem Faltboot.'] },
);
HINTS.r3.push(
  { id: 'r3shoes', title: 'Die Schuhe ohne Tänzer', when: q => q.active('r3_shoes'),
    steps: ['Drei Dinge vom Besitzer der Schuhe liegen im Wald.', 'Eines am Seeufer, eines hoch oben am Mammutbaum, eines auf der Moorinsel.', 'Mütze: am Westufer des Sees, südwestlich vom Pavillon. Pfeife: auf dem dritten Absatz des Spiralwegs. Ansichtskarte: auf der Moorinsel beim Hochsitz.'] },
  { id: 'r3candle', title: 'Die Kerze', when: q => q.active('r3_candle'),
    steps: ['Die Kerze will dort ausgehen, wo ein Abend gut zu Ende gegangen ist.', 'Erst muss im Pavillon getanzt werden.', 'Tanz den Walzer im Pavillon, hol die Kerze (sprich sie an), trag sie über die Kronleuchter und stell sie auf den Tisch im Pavillon.'] },
);

// ================================================================ Region 5: Das Haus am Deich
export const R5_FINDS = [
  { id: 'r5f1', at: 'table', shape: 'ribbon', name: 'Papierkrone mit sechs Zacken', text: 'Eine Zacke ist wieder angeklebt. Innen steht in Kinderschrift: ANKE KÖNIGIN.' },
  { id: 'r5f2', at: 'dresser', shape: 'cup', name: 'Backform mit Delle', text: 'Eine Springform mit einer Delle an der Seite. Als wäre sie einmal sehr laut auf den Boden gefallen.' },
  { id: 'r5f3', at: 'bed', shape: 'marble', name: 'Glasmurmel mit Wirbel', text: 'Darin dreht sich ein kleiner blauer Wirbel. Am Ohr hört man Wind.' },
  { id: 'r5f4', at: 'riverbed', shape: 'button', name: 'Kleiner Gummistiefel', text: 'Rot, Größe 26. Der andere fehlt. Er steht wahrscheinlich irgendwo im Regen und wartet.' },
  { id: 'r5f5', x: 72, z: 126, shape: 'key', name: 'Schafglocke', text: 'Sie bimmelt nicht. Sie blökt, ganz leise, wenn man sie schüttelt.' },
  { id: 'r5f6', at: 'album', shape: 'drawing', name: 'Foto mit gezacktem Rand', text: 'Ein Mädchen im gelben Regenmantel auf dem Deich, die Kapuze tief im Gesicht. Hinten steht: „Ilse, 7 Jahre, Husum.“' },
  { id: 'r5f7', at: 'terrace', shape: 'feather', name: 'Blechfeder vom Wetterhahn', text: 'Abgefallen im Sturm von 1962. Er sagt, sie wächst nach. Sie wächst nicht nach.' },
  { id: 'r5f8', at: 'cherry', shape: 'tag', name: 'Strickmütze mit Bommel', text: 'Für einen sehr kleinen Kopf. Sie ist warm, als hätte sie jemand gerade abgenommen.' },
  { id: 'r5f9', at: 'shed', shape: 'spoon', name: 'Brause einer Gießkanne', text: 'Messing, hundert Löcher. Der Nachbar sagt, er hat sie nie benutzt. Er gießt lieber mit dem Schlauch, der hat kein Ende.' },
  { id: 'r5f10', at: 'shelf', shape: 'paper', name: 'Bilderbuch „Der Leuchtturm und die Möwe“', text: 'Auf der letzten Seite hat jemand mit Buntstift eine Lampe in den Turm gemalt. Daneben: „Für Papa“.' },
  { id: 'r5f11', at: 'chimney', shape: 'clockhand', name: 'Kinderschlittschuh', text: 'Mit Riemen zum Anschnallen. Auf gefrorener Tinte fährt er von allein.' },
  { id: 'r5f12', at: 'apple', shape: 'pin', name: 'Kerzenhalter in Form einer 6', text: 'Aus rotem Wachs, halb abgebrannt. Er riecht nach Apfelkuchen und nach Streichholz.' },
];
LETTERS.r5l1 = { region: 'r5', title: 'Neunter Brief', text: 'Ilse, du schreibst, Anke hat zum ersten Mal „Papa“ gesagt, und zwar zum Wetterhahn. Ich nehme es ihm nicht übel. Er dreht sich wenigstens nach mir um, wenn der Wind von der Hallig kommt. Sag ihr, ich bin der, der die Lampe anmacht. H.' };
LETTERS.r5l2 = { region: 'r5', title: 'Zehnter Brief', text: 'Ich habe ihren Geburtstag wieder verpasst. Der Sturm hat kein Boot rausgelassen. Ich habe sechs Kerzen ins Fenster vom Turm gestellt. Vielleicht hat sie es gesehen. Vielleicht hast du ihr gesagt, dass es von mir ist. H.' };
MEMORIES.r5 = { title: 'Sechs Kerzen', text: 'Die Küche am Deich, ein Abend im März 1966. Die Lampe über dem Tisch brummt. Auf der Torte stehen sechs Kerzen, eine davon schief. Anke pustet und trifft keine. Ilse pustet mit, ganz leise, damit Anke es nicht merkt. Am Fenster steht ein Stuhl, auf dem keiner sitzt. Anke Hartwig, 6. Ilse Hartwig, 31.' };
TRACES.r5 = { name: 'Zuckerwürfel im Papier', text: 'Eingewickelt, bedruckt mit „Hotel Nachtrand, Café im Wintergarten“. Er lag am Ende einer Tafel, die kein Ende hat.' };
DECISIONS.r5 = {
  title: 'Der Streit an Ankes 16. Geburtstag',
  scene: 'Dieselbe Küche, zehn Jahre später. Anke, sechzehn, mit gepacktem Rucksack. Sie will über Nacht zu einem Konzert nach Hamburg. Ilse sagt Nein. Anke sagt: „Du bist nie da, wenn es zählt. Papa auch nicht. Papa ist gar nicht mehr da.“ Ilse sagt etwas, das man nicht zurücknehmen kann. Die Torte bleibt unangeschnitten.',
  keep: 'Du kartierst den Streit. Er bleibt, mit allem, was wehtut. Im Dachboden liegt ein Brief in der Truhe.',
  release: 'Die Radiererin wischt ihn aus. Die Küche wird still und leicht. Sie öffnet dir dafür den grauen Schuppen am Deich.',
  keepUp: 'sailBoost',
  keepToast: 'Die Erinnerung bleibt auf der Karte. Das Kartensegel trägt sie mit: Einmal pro Flug hebt es dich beim Öffnen ein Stück an. In der Truhe auf dem Dachboden liegt ein Brief.',
  releaseToast: 'Die Radiererin hat sie ausgewischt. Am Deich, neben dem Steg, ist die graue Wand vor dem Schuppen verschwunden.',
};
HINTS.r5 = [
  { id: 'r5hahn', title: 'Der Wetterhahn', when: q => q.at('r5_main', 'arrive'),
    steps: ['Auf dem Deich steht die Vorderwand eines Hauses. Oben auf dem Giebel dreht sich ein Wetterhahn.', 'Hinter der Wand liegt eine Terrasse. An ihrer Ostseite lehnt eine Leiter.', 'Geh vom Steg nach Westen zur Hauswand, steig die Leiter an der Ostseite hinauf und sprich mit dem Wetterhahn.'] },
  { id: 'r5kitchen', title: 'Die Küche', when: q => q.at('r5_main', 'kitchen'),
    steps: ['Die Küche liegt nördlich vom Deich auf einer eigenen Insel.', 'Eine Backsteintreppe führt über die Tinte. Mit dem Kartensegel geht es auch: vom Giebel gleiten.', 'Nimm die Treppe gegenüber vom Steg nach Norden. Anke wartet an der Geburtstagstafel.'] },
  { id: 'r5kirschen', title: 'Kirschen', when: q => q.at('r5_main', 'ingredients') && !q.game.save.region('r5').ing?.kirschen,
    steps: ['Kirschen wachsen auf einer kleinen Insel südwestlich vom Wohnzimmergarten.', 'Nur im Sommer tragen sie Früchte. Und nur im Sommer blüht ein Weg dorthin.', 'Geh durch eine Sommertür (Küche oder Wohnzimmergarten). Am Südrand des Wohnzimmergartens beginnt dann eine Blütenbrücke zur Kirschinsel.'] },
  { id: 'r5schnee', title: 'Schnee für den Zuckerguss', when: q => q.at('r5_main', 'ingredients') && !q.game.save.region('r5').ing?.schnee,
    steps: ['Sauberer Schnee liegt dort, wo keiner hingeht: auf der Schornsteininsel im Nordwesten.', 'Im Winter gefriert die Tinte. Dann kann man über sie gehen.', 'Geh durch eine Wintertür (Küche oder Haustür am Deich) und lauf über das Eis zur Schornsteininsel nordwestlich vom Wohnzimmergarten. Der Schnee liegt auf der Bank am Schornstein.'] },
  { id: 'r5aepfel', title: 'Äpfel', when: q => q.at('r5_main', 'ingredients') && !q.game.save.region('r5').ing?.aepfel,
    steps: ['Die Äpfel hängen auf der hohen Apfelinsel im Nordosten. Ihre Wände sind zu steil zum Klettern.', 'Hin kommt man nur von oben, mit dem Kartensegel. Im Herbst trägt der Wind weit, und über der Tinte steigen Laubwirbel auf.', 'Geh durch eine Herbsttür. Steig auf den Dachfirst des Dachbodens, lauf ans Ostende, spring und halt die Leertaste. Flieg durch den Laubwirbel nach Osten.'] },
  { id: 'r5blueten', title: 'Blüten', when: q => q.at('r5_main', 'ingredients') && !q.game.save.region('r5').ing?.blueten,
    steps: ['Im Kinderzimmer steht ein Turm aus Bauklötzen. Oben wächst etwas.', 'Nur im Frühling wachsen Ranken, an denen man hinaufklettern kann. Und nur dann blüht es oben.', 'Geh durch eine Frühlingstür (Küche oder Kinderzimmer). Klettere an den Ranken an der Südseite des Bauklotzturms hinauf und pflück die Blüten.'] },
  { id: 'r5cake', title: 'Die Torte', when: q => q.at('r5_main', 'cake'),
    steps: ['Alle vier Zutaten sind beisammen.', 'Die Torte entsteht dort, wo gefeiert wird.', 'Geh in die Küche zur langen Tafel unter der Lampe und leg die Zutaten hin (E).'] },
  { id: 'r5chase', title: 'Über die Dächer', when: q => q.at('r5_main', 'chase'),
    steps: ['Die Radiererin läuft nach Norden.', 'Sie wartet immer ein Stück voraus, wenn du zurückfällst.', 'Folge ihr über die Dachtreppe im Norden der Küche zum Dachboden und dort das Dach hinauf bis zum First.'] },
  { id: 'r5decision', title: 'Auf dem First', when: q => q.at('r5_main', 'decision'),
    steps: ['Die Radiererin steht oben auf dem Dach des Dachbodens.', 'Sie will mit dir reden.', 'Steig das Dach des Dachbodens hinauf und sprich sie an (E).'] },
  { id: 'r5candles', title: 'Sechs Kerzen', when: q => q.at('r5_main', 'candles'),
    steps: ['Die Küchenlampe hängt wieder.', 'Die Torte wartet unter ihr.', 'Geh zur Geburtstagstafel in der Küche und zünde die Kerzen an (E).'] },
  { id: 'r5hide', title: 'Verstecken', when: q => q.active('r5_hide'),
    steps: ['Anke versteckt sich immer in einem Zimmer, nie draußen auf der Tinte.', 'Fünf Verstecke: eins in jedem Zimmer und eins auf dem Deich.', 'Wohnzimmergarten hinter dem Sofa, Kinderzimmer neben dem großen Bett, Deich zwischen den Schafen, Dachboden hinter der Truhe, Küche unter der Tafel.'] },
  { id: 'r5dog', title: 'Der Pfützenhund', when: q => q.active('r5_dog'),
    steps: ['Der Pfützenhund will dorthin, wo es immer regnet.', 'Im Sommer trocknet er aus. In jeder anderen Jahreszeit hält er durch.', 'Nicht im Sommer: Führ ihn über die Westtreppe in die Küche und die Dachtreppe hinauf in den Dachboden.'] },
  { id: 'r5hose', title: 'Der endlose Schlauch', when: q => q.active('r5_hose'),
    steps: ['Der Schlauch des Nachbarn hat drei Knicke.', 'Folge dem Schlauch vom Deich durch den Wohnzimmergarten bis in die Küche.', 'Knick 1: auf dem Deich westlich der Hauswand. Knick 2: im Wohnzimmergarten am Bach. Knick 3: in der Küche nordwestlich der Tafel. Danach zurück zum Nachbarn.'] },
];

// ================================================================ Region 6: Die Sturmnacht
export const R6_FINDS = [
  { id: 'r6f1', at: 'deck', shape: 'button', name: 'Kompass ohne Nadel', text: 'Das Gehäuse ist voll Wasser. Wenn man es schüttelt, zeigt das Wasser nach Norden.' },
  { id: 'r6f2', at: 'k1', shape: 'button', name: 'Knopf von einem Ölzeug', text: 'Gelb, aus Horn. Der Faden hängt noch dran, als wäre er gerade abgerissen.' },
  { id: 'r6f3', at: 'grund1', shape: 'clockhand', name: 'Taschenuhr, stehen geblieben', text: 'Glas gesprungen, Zeiger auf 2 Uhr 17. Hinten eingraviert: „H. H., zur Hochzeit“.' },
  { id: 'r6f4', at: 'grund2', shape: 'shell', name: 'Muschel mit Funkrauschen', text: 'Am Ohr rauscht sie nicht wie das Meer, sondern wie ein Funkgerät zwischen zwei Sendern.' },
  { id: 'r6f5', at: 'shore', shape: 'tag', name: 'Bootsname aus Messing', text: 'Fünf Buchstaben, abgeschraubt: A N K E. Das Rettungsboot hieß wie seine Tochter.' },
  { id: 'r6f6', at: 'gallery', shape: 'paper', name: 'Nasse Seekarte', text: 'Die Hallig ist mit Bleistift eingekreist, und daneben, ganz klein: „hier wohnen wir“.' },
  { id: 'r6f7', at: 'post', shape: 'feather', name: 'Möwenfeder mit Uhrzeit', text: 'Auf dem Kiel steht winzig geschrieben: „gleich“. Möwen haben keine Uhren, nur Ungeduld.' },
  { id: 'r6f8', at: 'corkboat', shape: 'button', name: 'Stück Kork', text: 'Vom Seenotretter. Er sagt, das wächst nach. Er sagt das sehr überzeugt.' },
  { id: 'r6f9', at: 'k3', shape: 'marble', name: 'Perle aus Gischt', text: 'Ein Tropfen, der im Blitz stehen geblieben ist und nicht mehr wusste, wie man fällt.' },
  { id: 'r6f10', at: 'desk', shape: 'pin', name: 'Funkerbleistift', text: 'Bis auf zwei Zentimeter abgekaut. Am Ende Zahnabdrücke, kleine. Ankes.' },
  { id: 'r6f11', at: 'bench', shape: 'ribbon', name: 'Ein Strickhandschuh', text: 'Nur der linke. Der rechte war immer an der Hand, die das Funkgerät hielt.' },
  { id: 'r6f12', at: 'nest', shape: 'tag', name: 'Mützenabzeichen der Seenotretter', text: 'Ein kleines Rettungskreuz aus Blech. Es hat jemand geputzt, oft, bis die Farbe ab war.' },
];
LETTERS.r6l1 = { region: 'r6', title: 'Funkbuch der Hallig, 13. November 1972', text: '23:40 Seenotruf Kutter „Greta“, vier Mann, einer davon ein Junge. 00:15 H. fährt mit dem Rettungsboot „Anke“ raus. 01:50 Strom weg, Feuer aus. 02:17 letzter Spruch von H.: „Mach das Licht an, ich finde heim.“ Danach nichts. Handschrift von Ilse, ab 01:50 sehr groß.' };
LETTERS.r6l2 = { region: 'r6', title: 'Letzter Brief', text: 'Ilse. Wenn du das liest, bin ich draußen. Die Greta hat vier Mann an Bord, einer ist noch ein Kind. Ich komme zurück. Lass das Licht an. Sag Anke, der Wetterhahn soll auf mich aufpassen, bis ich wieder da bin. Meine Sonntagsschuhe stehen geputzt im Flur. Tanz nicht ohne mich, auch wenn du mir immer auf die Füße trittst. H.' };
MEMORIES.r6 = { title: 'Mach das Licht an', text: 'Die Hallig im Sturm, Nacht zum 14. November 1972. Der Strom ist weg. Ilse kurbelt am Notaggregat, bis ihre Hände bluten. Aus dem Funkgerät: „Mach das Licht an, ich finde heim.“ Um 2 Uhr 31 geht das Licht an. Es dreht sich bis zum Morgen. Die Greta kam heim, mit allen vier. Henrik Hartwig nicht. Ilse Hartwig, 37.' };
TRACES.r6 = { name: 'Zimmerschlüssel Nummer 6', text: 'Messing, mit Holzanhänger: „Hotel Nachtrand, Zimmer 6, Blick aufs Meer“. Er lag auf dem Meeresgrund und war trocken.' };
DECISIONS.r6 = {
  title: 'Die Sturmnacht',
  scene: 'Die Nacht, in der Henrik nicht heimkam. Das Kurbeln, das Rauschen, das Licht, das vierzehn Minuten zu spät anging. Und alles danach: die Beerdigung ohne Sarg, Anke, die nie wieder in den Turm wollte, die Jahre, in denen Ilse jede Nacht das Licht anließ.',
  keep: 'Die Sturmnacht bleibt auf der Karte, und mit ihr Henrik.',
  release: 'Die Radiererin wischt die Sturmnacht aus. Was bleibt, ist ein Leuchtturm, in dem nachts Licht brennt, ohne dass jemand weiß, warum.',
  keepUp: 'lanternWide',
  keepToast: 'Die Sturmnacht bleibt auf der Karte. Henriks Laterne leuchtet jetzt weiter. Im Lampenraum des Turms liegt sein letzter Brief.',
  releaseToast: 'Die Radiererin hat die Sturmnacht ausgewischt. Am Fuß des Turms ist die graue Tür verschwunden.',
};
// Was die Laterne in den dunklen Ecken früherer Regionen zeigt
export const LANTERN_SECRETS = {
  speicherboden: 'Im Laternenlicht: ein Seesack mit „H. H.“ auf dem Stoff. Darin eine Fahrkarte nach Husum, nie benutzt.',
  hohleiche: 'Im Laternenlicht: In die Rinde innen ist ein Herz geschnitzt, darin „I + H“ und darunter, frischer, „+ A“.',
  tintenschrift: 'Im Laternenlicht erscheint Schrift: „Wer die Karte zeichnet, muss sich selbst nicht einzeichnen.“',
  kellerluke: 'Im Laternenlicht: Regale voll Einmachgläser. Auf einem steht „Sommer 1966“. Darin ist es hell.',
};
HINTS.r6 = [
  { id: 'r6wreck', title: 'Das Wrack', when: q => q.at('r6_main', 'arrive'),
    steps: ['Auf der Sandbank liegt ein Wrack. Darin brennt ein schwaches Licht.', 'In den Rumpf kommt man durch ein Loch an der Seite.', 'Geh vom Steg nach Westen zum Wrack, kriech durch das Leck in der Bordwand und nimm die Laterne vom Haken.'] },
  { id: 'r6waves', title: 'Die Glaswellen', when: q => q.at('r6_main', 'waves'),
    steps: ['Die Brandung trägt nur, solange es blitzt.', 'Vor jedem Blitz leuchtet der Horizont auf. Jeder dritte Blitz ist doppelt und hält länger. Warte auf den Klippen.', 'Stell dich an den Rand der Sandbank. Wenn der Horizont aufleuchtet, renn los (Umschalt), von Klippe zu Klippe nach Norden bis zur Hallig.'] },
  { id: 'r6msg', title: 'Die letzte Funknachricht', when: q => q.at('r6_main', 'message'),
    steps: ['Fünf Wörter, mit Tinte geschrieben. Man sieht sie nur im Licht der Laterne.', 'Eins liegt im Wrack, eins auf den Klippen, drei auf der Hallig oder daneben. Zum Meeresgrund im Westen führt ein Weg aus Licht.', 'Wrack (Innenwand), Boje auf der dritten Klippe, Warftstein am Fuß des Turms, umgedrehtes Boot am Südostufer der Hallig, Ankerstein in der Mitte des Meeresgrunds.'] },
  { id: 'r6radio', title: 'Der Funkraum', when: q => q.at('r6_main', 'radio') || q.at('r6_main', 'decision'),
    steps: ['Die Nachricht ist vollständig.', 'Der Funkraum ist die Hütte neben dem Turm auf der Warft.', 'Geh in die Hütte neben Henriks Turm. Dort wartet jemand vor dem Spiegel.'] },
  { id: 'r6light', title: 'Das Licht', when: q => q.at('r6_main', 'light'),
    steps: ['Oben im Turm ist die Lampe.', 'An der Südseite des Turms führt eine Leiter auf die Galerie.', 'Steig die Leiter am Turm hinauf und mach an der Lampe das Licht an (E).'] },
  { id: 'r6gulls', title: 'Die Uhr im Funkraum', when: q => q.active('r6_gulls'),
    steps: ['Jede Möwe ruft eine andere Uhrzeit. Nur eine stimmt.', 'Die richtige Zeit steht im Funkbuch auf dem Tisch. Und eine Taschenuhr auf dem Meeresgrund ist um diese Zeit stehen geblieben.', 'Stell die Uhr im Funkraum auf 2 Uhr 17.'] },
  { id: 'r6cork', title: 'Das Fernglas', when: q => q.active('r6_cork'),
    steps: ['Das Fernglas liegt auf dem Meeresgrund.', 'Auf dem Meeresgrund führen Wege aus Licht über die Tintentümpel.', 'Im Südwesten des Meeresgrunds liegt ein Tümpel mit einer kleinen Insel. Der Lichtweg führt hin.'] },
  { id: 'r6lady', title: 'Die alte Dame', when: q => q.active('r6_lady'),
    steps: ['Sie will zum Turm.', 'Sie geht langsam, aber sie folgt dir.', 'Geh mit ihr die Warft hinauf zur Tür von Henriks Turm.'] },
];

// ================================================================ Region 7: Das Wartezimmer
export const R7_FINDS = [
  { id: 'r7f1', at: 'bench', shape: 'ticket', name: 'Bahnsteigkarte', text: 'Zehn Pfennig, gelocht. Auf der Rückseite mit Bleistift: „Besuch bis 18 Uhr“.' },
  { id: 'r7f2', at: 'rail', shape: 'clockhand', name: 'Zeiger ohne Uhr', text: 'Er zeigt auf nichts. Wenn man ihn hinlegt, dreht er sich langsam nach Süden, zum Steg.' },
  { id: 'r7f3', at: 'loco', shape: 'button', name: 'Schaffnerknopf', text: 'Messing, mit Flügelrad. Er ist noch warm vom Dampf.' },
  { id: 'r7f4', at: 'gallery', shape: 'paper', name: 'Fahrplan von 1962', text: 'Alle Züge sind durchgestrichen, bis auf einen. Der hat keine Uhrzeit, nur ein Fragezeichen.' },
  { id: 'r7f5', at: 'maze', shape: 'ribbon', name: 'Rote Wollfaser', text: 'Sie hing an einer Türklinke. Jemand ist hier schon einmal durchgegangen und wollte zurückfinden.' },
  { id: 'r7f6', at: 'tower', shape: 'drawing', name: 'Kinderzeichnung: ein Leuchtturm', text: 'Mit Wachsmalstiften. Der Strahl geht über das ganze Blatt und noch ein Stück über den Rand.' },
  { id: 'r7f7', at: 'saal', shape: 'spoon', name: 'Teelöffel aus Papier', text: 'Er biegt sich, wenn man umrührt. Auf dem Stiel steht „Haus Abendrot“.' },
  { id: 'r7f8', at: 'staff', shape: 'pin', name: 'Namensschild „Schwester“', text: 'Der Name ist abgerieben. Man liest nur noch, dass sie freundlich war.' },
  { id: 'r7f9', at: 'garden', shape: 'shell', name: 'Muschel aus dem Sandkasten', text: 'Sie gehört nicht hierher. Das macht ihr nichts aus.' },
  { id: 'r7f10', at: 'islet', shape: 'button', name: 'Hemdknopf mit Anker', text: 'Der passt zum Manschettenknopf aus dem Tanzwald. Jetzt sind es zwei.' },
  { id: 'r7f11', at: 'ridge', shape: 'feather', name: 'Taubenfeder', text: 'Vom Dach. Wer hier oben sitzt, sieht alle Inseln auf einmal und wird trotzdem nicht klüger.' },
  { id: 'r7f12', at: 'beach', shape: 'cup', name: 'Schnabeltasse', text: 'Pfefferminztee, kalt. Jemand hat zwei Stück Zucker hineingetan, obwohl es verboten war.' },
];
LETTERS.r7l1 = { region: 'r7', title: 'Brief für später (1969)', text: 'Ilse, dieser Brief ist für, wenn du siebzig bist. Ich habe ihn in die Schublade mit den Stempelkissen gelegt, da guckst du nie rein. Wenn du ihn findest, bin ich hoffentlich daneben und lache. Falls nicht: Du warst die schönste Kartografin von Hamburg bis Husum. Das gilt auch mit siebzig. H.' };
LETTERS.r7l2 = { region: 'r7', title: 'Brief für später (1971)', text: 'Ilse, falls du eines Tages vergisst, wer ich bin: Das ist nicht schlimm. Ich war der Mann, der das Licht angemacht hat. Du warst die Frau, die wusste, wo es hinscheint. Wenn du meinen Namen nicht mehr weißt, nimm einfach deinen. Wir haben ja denselben. H.' };
MEMORIES.r7 = { title: 'Omas Karte', text: 'Ein Zimmer im Haus Abendrot, Sonntag, 16 Uhr. Ein Mädchen, vielleicht sieben, legt der alten Frau im Sessel ein Blatt auf die Decke: eine Karte mit Inseln, einem Leuchtturm in der Mitte und einem Schiff. „Das ist deine Karte, Oma. Ich hab sie für dich gemacht.“ Die alte Frau weiß nicht, wer das Kind ist. Aber sie nimmt den Bleistift und zeichnet eine Kompassrose in die Ecke. Ganz genau. Wie früher.' };
TRACES.r7 = { name: 'Gepäckschein vom Hotel Nachtrand', text: 'Nummer 13, ein Koffer, „abzuholen bei Abreise“. Der Koffer wurde nie abgeholt. Die Abreise auch nicht.' };
DECISIONS.r7 = {
  title: 'Der Tag, an dem Ilse Anke nicht erkannte',
  scene: 'Ein Sonntag im Haus Abendrot. Anke kommt mit Blumen und Kuchen. Ilse fragt freundlich: „Sind Sie die Neue von der Station?“ Anke lächelt, stellt die Blumen ins Wasser und geht danach lange im Auto sitzen, bevor sie losfährt.',
  keep: 'Der Tag bleibt auf der Karte. Und mit ihm, dass Anke trotzdem jeden Sonntag wiederkam.',
  release: 'Die Radiererin nimmt den Tag. Ilse weiß nicht mehr, dass sie ihre Tochter einmal nicht erkannt hat. Anke weiß es noch.',
  keepUp: 'threadFast',
  keepToast: 'Der Tag bleibt auf der Karte. Der Ariadnefaden zieht dich jetzt doppelt so schnell. Unter der Anzeigetafel liegt ein Brief.',
  releaseToast: 'Die Radiererin hat den Tag ausgewischt. In der Halle hat sich die graue Tür der Gepäckaufgabe geöffnet.',
};
// Was der Ariadnefaden an alten Ankerpunkten früherer Regionen öffnet
export const THREAD_SECRETS = {
  kranseil: 'Du knotest den Faden an den Haken und ziehst dich zum zweiten Kran. Oben im Führerhaus liegt eine Thermoskanne, noch warm, und ein Zettel: „Für den Mann vom Leuchtturm“.',
  moorringe: 'Der Faden spannt sich zwischen den Ringen. Am anderen Ende, im Schilf, liegt ein Taktstock aus Bernstein.',
  treibanker: 'Du ziehst dich über den Treibsand. Drüben liegt ein Kompass, dessen Nadel auf das Haus am Deich zeigt, egal wo man steht.',
  deichpfahl: 'Über den Faden auf die Kirschinsel, ohne Jahreszeit. Unter dem Baum steht ein Puppenstuhl. Er ist Anke zu klein geworden, sie hat ihn trotzdem behalten.',
  masttau: 'Der Faden hält, wo das Tau gerissen ist. Du ziehst dich zur Klippe. Dort klemmt eine Blechdose mit trockenen Streichhölzern.',
  pfahlring: 'Vom Möwenpfahl spannt sich der Faden zum Meeresgrund. Unten im Sand steckt ein Paddel mit eingeschnitzten Strichen: einer für jede Nacht, die jemand gewartet hat.',
};
HINTS.r7 = [
  { id: 'r7ball', title: 'Die Strickerin', when: q => q.at('r7_main', 'arrive') || q.at('r7_main', 'ball'),
    steps: ['Ihr Wollknäuel ist in die Gepäckaufbewahrung gerollt. Die ist verschlossen, die Wände sind aus Glas.', 'Im Dampf der Lokomotive wirst du durchsichtig. Durchsichtig gehst du durch Glas, kannst aber nichts greifen. Namenskarten machen dich wieder fest.', 'Stell dich in den Dampf neben der Lok, bis du durchsichtig bist, geh durch die Glaswand in die Gepäckaufbewahrung, nimm dort eine Namenskarte, dann das Knäuel. Der Hebel an der Tür öffnet sie von innen.'] },
  { id: 'r7letters', title: 'I, L, S, E', when: q => q.at('r7_main', 'letters'),
    steps: ['Vier Holzbuchstaben, jeder an einem anderen Ort: Halle, Flure, Speisesaal, Garten.', 'Oben auf der Anzeigetafel, am Ende des Flurlabyrinths, im Personalraum hinter der Pflegerin, auf der Insel im Gartenteich.', 'I: Von der Galerie mit dem Faden auf die Tafel. L: Im Labyrinth dem alten roten Faden folgen (nur mit eigenem Faden sichtbar). S: Im Küchendampf durchsichtig werden, an der Pflegerin vorbei, drinnen Namenskarte. E: Im Nebel am Gartenzaun durch das Glas, Namenskarte, mit dem Faden zur Insel.'] },
  { id: 'r7board', title: 'Die Anzeigetafel', when: q => q.at('r7_main', 'board'),
    steps: ['Vier Namen, vier Zeiten. Jede Zeit gehört zu genau einem Menschen.', 'Die Pflegerin weiß, wann Besuch kommt. Der Mann am Gleis weiß, wann sein Zug fährt. Die Uhr ohne Zeiger kennt Ilses Zeit. Henriks Zeit kennst du aus der Sturmnacht.', 'Henrik 2:17, Ilse 2:31, Anke 16:00, Walter Brandt 19:62. Die Hebel am Stellpult vor der Tafel schalten die Zeiten weiter.'] },
  { id: 'r7visit', title: 'Besuch', when: q => q.at('r7_main', 'visit'),
    steps: ['Jemand ist mit dem Zug gekommen.', 'Die Besucherin geht zur alten Dame auf der Bank.', 'Sprich mit der Besucherin bei der alten Dame in der Mitte der Halle.'] },
  { id: 'r7mem', title: 'Die Zeichnung', when: q => q.at('r7_main', 'memory'),
    steps: ['Auf der Bank liegt jetzt etwas.', 'Ein Blatt Papier, neben der alten Dame.', 'Sieh dir die Kinderzeichnung auf der Bank der alten Dame an (E).'] },
  { id: 'r7ticket', title: 'Die Fahrkarte', when: q => q.active('r7_ticket'),
    steps: ['Herr Brandt hat seine Fahrkarte beim Essen verloren.', 'Im Speisesaal, unter einem der Tische.', 'Im Speisesaal unter dem vorderen Tisch auf der Nordseite.'] },
  { id: 'r7pendel', title: 'Das Pendel', when: q => q.active('r7_pendel'),
    steps: ['Das Pendel der Uhr hängt woanders.', 'Jemand hat es im Garten als Gewicht für eine Wäscheleine benutzt.', 'An den Wäscheleinen im Garten, am mittleren Pfosten.'] },
  { id: 'r7waiter', title: 'Der Kellner aus Papier', when: q => q.active('r7_waiter'),
    steps: ['Der Wind hat ihn in den Garten geweht.', 'Er folgt dir, aber er reißt bei Wind leicht. Geh nicht zu schnell.', 'Führ ihn vom Garten zur Tür des Speisesaals östlich der Halle.'] },
];

// ================================================================ Region 8: Die Unterseite der Karte
export const R8_FINDS = [
  { id: 'r8f1', at: 'pier', shape: 'pin', name: 'Bleistiftspitze', text: 'Abgebrochen, sehr spitz. Mit ihr wurde die Küste gezeichnet, an der du gerade stehst.' },
  { id: 'r8f2', at: 'crack', shape: 'paper', name: 'Papierschnipsel mit Küstenlinie', text: 'Er passt in keine der Karten, die du kennst. Vielleicht in eine, die es noch nicht gibt.' },
  { id: 'r8f3', at: 'shadow', shape: 'marble', name: 'Graphitkugel', text: 'Schwer und weich zugleich. Sie färbt die Finger grau, die Gedanken nicht.' },
  { id: 'r8f4', at: 'tower', shape: 'feather', name: 'Gezeichnete Feder', text: 'Mit drei Strichen. Sie fliegt trotzdem ein Stück, wenn man pustet.' },
  { id: 'r8f5', at: 'islet', shape: 'shell', name: 'Muschel aus Bleistift', text: 'Innen schraffiert. Hält man sie ans Ohr, hört man jemanden radieren.' },
  { id: 'r8f6', at: 'glass', shape: 'button', name: 'Knopf eines gelben Regenmantels', text: 'Gelb, das einzig Farbige weit und breit. Die Radiererin vermisst ihn nicht, sagt sie.' },
  { id: 'r8f7', at: 'ledge', shape: 'drawing', name: 'Skizze einer Fähre', text: 'Ein Boot mit einer Laterne am Stab. Jemand hat das Licht dreimal nachgezogen.' },
  { id: 'r8f8', at: 'shore', shape: 'ribbon', name: 'Haarband, verblasst', text: 'Es lag zwischen zwei Abdrücken. Einmal war es rot. Jetzt erinnert es sich nur noch daran.' },
  { id: 'r8f9', at: 'plateau', shape: 'spoon', name: 'Anspitzer-Späne', text: 'Eine Locke aus Holz mit einem schwarzen Rand. Sie riecht nach erstem Schultag.' },
  { id: 'r8f10', at: 'edge', shape: 'tag', name: 'Seitenzahl', text: 'Eine einzelne Zahl, von der Papierkante abgerissen: 8. Dahinter kommt keine Seite mehr.' },
  { id: 'r8f11', at: 'grey', shape: 'key', name: 'Schlüssel zur Kartenschublade', text: 'Er lag unter einem grauen Fleck. Die Schublade gehört zu einem Tisch ganz oben im Leuchtturm.' },
  { id: 'r8f12', at: 'beach', shape: 'cup', name: 'Kakaobecher mit Namen', text: '„Ilse“, in Kinderschrift. Der Kakao ist kalt, die Haut obenauf ist gezeichnet.' },
];
LETTERS.r8l1 = { region: 'r8', title: 'Brief an die Kleine (1941)', text: 'Liebe Ilse, zum ersten Schultag bekommst du von mir einen Radiergummi. Er ist für Fehler, nicht für alles. Wenn du etwas falsch gezeichnet hast, darfst du es wegmachen. Wenn du etwas richtig gezeichnet hast, das nur wehtut, lass es lieber stehen. Dein Vater.' };
LETTERS.r8l2 = { region: 'r8', title: 'Der letzte Brief von Henrik', text: 'Ilse, ich habe dir siebzehn Briefe geschrieben und nie einen abgeschickt, weil du ja immer da warst. Dieser ist der letzte. Ich schreibe ihn auf die Rückseite einer deiner Karten, weil das Papier hier so gut ist. Wenn du ihn findest, dreh die Karte wieder um. Vorne ist alles, was wir hatten. H.' };
MEMORIES.r8 = { title: 'Der erste Radiergummi', text: 'Ein Klassenzimmer in Husum, August 1941. Ein Mädchen im gelben Regenmantel zeichnet die Küste ab, die an der Tafel hängt. Sie macht die Halbinsel zu lang und radiert so fest, dass ein Loch ins Papier kommt. Die Lehrerin sieht es und sagt: „Eine Karte darf sich irren. Sie muss nur merken, wo.“ Ilse Brandt, 6 Jahre.' };
TRACES.r8 = { name: 'Portiersglocke aus Papier', text: 'Klein, gefaltet, mit einem Stempel: „Hotel Nachtrand, bitte läuten“. Wenn man sie drückt, klingelt sie leise, irgendwo unter dem Meer.' };
export const ERASER_SECRETS = {
  scheune: 'Die graue Scheune wird blass und dann zu Luft. Wo sie stand, liegt ein Kinderfahrrad mit einem Korb voller Buntstifte.',
  klecks: 'Der Klecks geht ab wie Bleistift. Dahinter ist die Wand hohl, und in der Höhlung steckt ein gerollter Zirkel, ganz neu.',
  grauer_giebel: 'Der graue Fleck verschwindet. Im Giebel sitzt ein Schwalbennest aus Zeitungspapier, und darin liegt ein Ehering, ein bisschen zu groß für einen Finger.',
  grauer_stein: 'Du radierst den grauen Stein weg. Darunter liegt ein Kompass, dessen Nadel nicht nach Norden zeigt, sondern auf die Hallig.',
  grauer_koffer: 'Der Koffer wird blass und verschwindet. Was darin war, bleibt liegen: ein Strickmuster für einen Pullover mit Zopfmuster.',
  grauer_fahrplan: 'Unter dem grauen Fahrplan steht mit Bleistift: „Ilse, 2:31“. Sonst nichts.',
  graue_mauer: 'Die Mauer verschwindet, der Flur dahinter auch. Übrig bleibt eine Türklinke, die warm ist.',
};
export const ENDINGS = {
  licht: { title: 'Das Licht', choice: 'Das Licht anzünden (mit allen behaltenen Erinnerungen)', text: 'Du zündest die Lampe an. Jede behaltene Erinnerung ist ein Funke darin. Der Strahl legt sich über das Tintenmeer, und Henriks Fähre fährt auf ihm nach Hause.' },
  flut: { title: 'Die Flut', choice: 'Die Karte der Flut geben', text: 'Du legst die Karte ins Wasser. Die Inseln lösen sich sanft vom Papier und treiben davon. Von unten leuchten sie, eine nach der anderen, bis sie hinter dem Horizont sind.' },
  karte: { title: 'Die gemeinsame Karte', choice: 'Gemeinsam die letzte Insel zeichnen', text: 'Die alte Dame nimmt dir den Stift aus der Hand. Ihre Hand zittert, deine nicht. Zusammen zeichnet ihr eine kleine Insel, die noch auf keiner Karte war.' },
};
// Epilog: stilles Bild je Region
export const EPILOG = {
  r1: { img: 'docs/screenshots/r1-epilog.jpg', text: 'Die Wäscheleinen-Weiden. Die erste Karte hängt noch immer am Kühlschrank.' },
  r2: { img: 'docs/screenshots/r2-kran.jpg', keep: 'Die Hafenstadt. Der Streit mit dem Vater bleibt auf der Karte. Der Koffer steht noch neben der Tür, aber die Tür ist offen.', release: 'Die Hafenstadt. Wo der Streit war, liegt jetzt ein blasser Abdruck. Er tut nicht mehr weh, aber er fehlt.' },
  r3: { img: 'docs/screenshots/r3-kapelle.jpg', text: 'Der Tanzwald. Irgendwo tritt jemand jemandem auf den Fuß, und beide lachen.' },
  r4: { img: 'docs/screenshots/r4-oase.jpg', text: 'Die Papierwüste. Die Insel, die es nicht gibt, steht noch immer auf der Seekarte.' },
  r5: { img: 'docs/screenshots/r5-jahreszeiten.jpg', keep: 'Das Haus am Deich. Der leere Stuhl am Fenster bleibt stehen. Man darf ihn ansehen.', release: 'Das Haus am Deich. Am Fenster steht kein Stuhl mehr. Die Küche ist ein bisschen größer geworden.' },
  r6: { img: 'docs/screenshots/r6-morgen.jpg', keep: 'Die Sturmnacht. Das Licht dreht sich bis zum Morgen. Die Nacht bleibt, und mit ihr, dass sie es geschafft hat.', release: 'Die Sturmnacht. Über der Hallig ist der Himmel still. Was in jener Nacht war, liegt jetzt auf der Unterseite.' },
  r7: { img: 'docs/screenshots/r7-halle.jpg', keep: 'Das Wartezimmer. Anke kommt jeden Sonntag um vier und sagt ihren Namen, gleich an der Tür.', release: 'Das Wartezimmer. Ilse weiß nicht, dass sie ihre Tochter einmal nicht erkannt hat. Anke weiß es noch.' },
  r8: { img: 'docs/screenshots/r8-skizze.jpg', text: 'Die Unterseite der Karte. Nichts ist verloren, nur woanders.' },
};
HINTS.r8 = [
  { id: 'r8echo', title: 'Skizzen-Echos', when: q => q.at('r8_main', 'echoes'),
    steps: ['Drei farbige Tupfer liegen in Echos früherer Regionen. Jeder zeichnet einen Abschnitt der Treppe zum Ranzen.', 'Ein Echo hinter dem Riss im Osten (Stempel und Laterne). Eins auf einer schwebenden Papierinsel im Westen (Segel und Faden). Eins hinter einer Glaswand im Süden (Nebel und Laken).', 'Osten: an der Druckstelle eine Brücke stempeln, im Graphitschatten die Laterne nutzen. Westen: auf den Krümelturm, zur Papierinsel gleiten, mit dem Faden zurück. Süden: im Nebel durchsichtig durch das Glas, Namenskarte, durch das Laken.'] },
  { id: 'r8ufer', title: 'Das Ufer der Abdrücke', when: q => q.at('r8_main', 'ufer'),
    steps: ['Oben am Ranzen hängt ein Zettel.', 'Die Radiererin ist am Ufer im Westen, bei den blassen Abdrücken der Inseln.', 'Geh an den Westrand des Papiers zu den Inselabdrücken und sprich mit der Radiererin.'] },
  { id: 'r8talk', title: 'Im Ranzen', when: q => q.at('r8_main', 'talk'),
    steps: ['Die Radiererin wartet in ihrem Schulranzen.', 'Der Ranzen steht oben auf dem Graphitgebirge, über die gezeichnete Treppe.', 'Sprich mit der Radiererin im Ranzen. Danach liegt ein grauer Fleck auf ihrem Pult: Radiergummi wählen (Tab) und F drücken.'] },
  { id: 'r8stub', title: 'Der Bleistiftstummel', when: q => q.active('r8_stub'),
    steps: ['Er braucht seinen Anspitzer.', 'Der liegt unter einem grauen Fleck im Südwesten.', 'Mit dem Radiergummi den grauen Block im Südwesten wegradieren, dann den Anspitzer zum Stummel bringen.'] },
  { id: 'r8lady', title: 'Die alte Dame mit dem Stadtplan', when: q => q.active('r8_lady'),
    steps: ['Sie sucht den Steg.', 'Sie folgt dir, wenn du nicht zu schnell gehst.', 'Führ sie vom Ufer im Westen zum Steg im Süden.'] },
];

// ---------------- Neues Spiel+: Die zweite Karte (Tagesfunde, je zwei pro Region) ----------------
export const DAY_FINDS = [
  { id: 'd1a', region: 'r1', shape: 'cup', name: 'Emaillebecher mit Sprung', text: 'Für Buttermilch beim Heuen. Der Sprung ist älter als der Becher alt aussieht.' },
  { id: 'd1b', region: 'r1', shape: 'ribbon', name: 'Wäscheklammer mit Kreuzstich', text: 'Jemand hat ein I eingeritzt. Damit sie beim Nachbarn nicht verloren geht.' },
  { id: 'd2a', region: 'r2', shape: 'key', name: 'Schlüssel zum Kontor', text: 'Messing, blank gegriffen. Das Kontor gibt es nicht mehr, den Schlüssel schon.' },
  { id: 'd2b', region: 'r2', shape: 'paper', name: 'Fahrkarte Husum–Hamburg', text: 'Einfache Fahrt, 2. Klasse, nie entwertet. Sie ist dann doch geblieben.' },
  { id: 'd3a', region: 'r3', shape: 'feather', name: 'Eichelhäherfeder', text: 'Blau gestreift wie ein Sonntagskleid. Am Tag tanzt der Wald nicht, er hört nur zu.' },
  { id: 'd3b', region: 'r3', shape: 'button', name: 'Notenblatt-Klammer', text: 'Hielt im Pavillon die Noten fest, wenn der Wind das Lied umblättern wollte.' },
  { id: 'd4a', region: 'r4', shape: 'shell', name: 'Glatter Kiesel aus Papier', text: 'Er ist warm von der Sonne. Papier kann sich das merken.' },
  { id: 'd4b', region: 'r4', shape: 'spoon', name: 'Löffel aus dem Feldkessel', text: 'Für Tee in der Wüste. Die Karawane hat ihn vergessen, oder ihn dagelassen.' },
  { id: 'd5a', region: 'r5', shape: 'drawing', name: 'Kinderzeichnung vom Deich', text: 'Ein Haus, ein Deich, drei Strichmännchen. Eins ist kleiner und hält eine Karte.' },
  { id: 'd5b', region: 'r5', shape: 'marble', name: 'Einmachglas-Deckel', text: 'Mit Schrift: „Stachelbeere 1971“. Das letzte Jahr, in dem alle am Tisch saßen.' },
  { id: 'd6a', region: 'r6', shape: 'pin', name: 'Abzeichen der Seenotretter', text: 'Bei Tag ist die Sturmnacht nur ein Ort, an dem es einmal gestürmt hat.' },
  { id: 'd6b', region: 'r6', shape: 'tag', name: 'Handschuh aus Ölzeug', text: 'Nur der linke. Der rechte ist mit hinausgefahren.' },
  { id: 'd7a', region: 'r7', shape: 'paper', name: 'Besuchsplan, Sonntag', text: 'In Kinderschrift eingetragen: „M., 15 Uhr“. Jede Woche, die ganze Seite voll.' },
  { id: 'd7b', region: 'r7', shape: 'cup', name: 'Pappbecher mit Lippenstift', text: 'Kaffee aus dem Automaten im Flur. Kalt geworden, während jemand erzählt hat.' },
  { id: 'd8a', region: 'r8', shape: 'drawing', name: 'Radierkrümel in Herzform', text: 'Beim Radieren entstanden, aus Versehen. Manche Fehler sehen hinterher aus wie Absicht.' },
  { id: 'd8b', region: 'r8', shape: 'key', name: 'Spitzer aus Messing', text: 'Der gute. Den hat sie nur Mira ausgeliehen, und nur für schöne Karten.' },
];
