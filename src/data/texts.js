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
