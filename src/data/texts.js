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

export const LETTERS = {
  r1l1: { region: 'r1', title: 'Erster Brief', text: 'Liebe Ilse, du hast gefragt, wie es auf der Hallig ist. Flach. Nass. Und abends, wenn ich das Feuer anzünde, so hell, dass ich mir vorstelle, du siehst es bis Hamburg. Du siehst es nicht. Ich zünde es trotzdem an. Dein H.' },
  r1l2: { region: 'r1', title: 'Zweiter Brief', text: 'Ilse, deine Karte von der Elbmündung hängt über meinem Bett. Du hast eine Sandbank eingezeichnet, die es gar nicht gibt. Ich fahre morgen hin und sehe nach. Wenn sie nicht da ist, schütte ich sie auf. H.' },
};

export const MEMORIES = {
  r1: { title: 'Die erste Karte', text: 'Eine Kinderzeichnung vom Hof, mit Buntstift. Jedes Huhn hat einen Namen, der Bach ist zu blau, und am Rand steht in Druckbuchstaben: KARTE VON ZUHAUSE. ILSE, 7 JAHRE.' },
};

export const TRACES = {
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
