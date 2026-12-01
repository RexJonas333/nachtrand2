// Bauplan der Probeinsel. Wird vom Generator (Worker) und von der Spielwelt gemeinsam benutzt,
// damit Wege, Stege und Orte im Gelände und in der Logik an derselben Stelle liegen.
// Koordinaten: x = Osten, z = Süden, Norden ist -z. Meeresspiegel y = 0.

export const LAYOUT = {
  name: 'Probeinsel',
  hill: { x: -5, z: -12, r: 66, h: 34 },           // Kartenhügel mit dem Vermessungspunkt
  pond: { x: 62, z: -62, r: 19, level: 11.2 },     // Tintenteich
  meadow: { x: 108, z: 22, r: 62, h: 11.5 },       // Wäscheleinen-Wiese, flaches Plateau
  forest: { x: -112, z: 18, r: 78 },               // Westwald
  pier: { x: 8, z: 176, dir: 0 },                  // Steg, zeigt nach Süden ins Tintenmeer

  places: [
    { id: 'steg', name: 'Steg', x: 8, z: 168, kind: 'pier' },
    { id: 'huegel', name: 'Kartenhügel', x: -5, z: -12, kind: 'survey' },
    { id: 'nordfeuer', name: 'Nordfeuer', x: 26, z: -150, kind: 'beacon' },
    { id: 'ostfeuer', name: 'Ostfeuer', x: 158, z: -26, kind: 'beacon' },
    { id: 'wiese', name: 'Wäscheleinen-Wiese', x: 108, z: 22, kind: 'area' },
    { id: 'wald', name: 'Westwald', x: -112, z: 18, kind: 'area' },
    { id: 'teich', name: 'Tintenteich', x: 62, z: -62, kind: 'area' },
    { id: 'treppe', name: 'Treppe ins Nichts', x: 132, z: 64, kind: 'area' },
  ],

  // Wege als grobe Wegpunkte [x, z]; werden geglättet und ins Gelände eingeschnitten
  paths: [
    [[8, 170], [6, 150], [-12, 122], [-14, 92], [8, 62], [16, 32], [6, 8], [-5, -8]],
    [[8, 62], [44, 50], [80, 36], [110, 20], [138, -6], [158, -22]],
    [[-5, -12], [8, -46], [30, -82], [40, -112], [28, -146]],
    [[-14, 92], [-48, 74], [-84, 50], [-112, 22], [-128, -12]],
    [[30, -82], [48, -70]],
  ],

  // Freihalten für Bauten (kein Baum, kein Stein): [x, z, Radius]
  keepClear: [
    [8, 172, 14], [-5, -12, 9], [26, -150, 8], [158, -26, 8], [62, -62, 24],
    [132, 64, 12], [92, 6, 7], [118, 40, 7], [74, 46, 7], [98, 30, 30],
  ],

  // Wäscheleinen: Pfahl A, Pfahl B
  lines: [
    [[86, 12], [104, 4]], [[96, 30], [116, 26]], [[106, 46], [124, 38]], [[78, 32], [88, 48]], [[120, 8], [134, 22]],
  ],
  stairs: { x: 132, z: 64, steps: 34, rise: 0.62, radius: 5.2 },
  doorSpots: [[92, 6, 0.4], [118, 40, 2.2], [74, 46, -1.1], [-62, 70, 0.9]],

  // Treibgut: kleine Fundstücke, eines je Ort
  flotsam: [
    { id: 'kompass', x: 34, z: 158, name: 'Kompass ohne Nadel', text: 'Er zeigt trotzdem in eine Richtung. Nach Hause, vielleicht.' },
    { id: 'flasche', x: -26, z: 150, name: 'Flaschenpost', text: 'Der Zettel ist leer. Die Tinte ist ausgelaufen, ins Meer.' },
    { id: 'tasse', x: 101, z: 18, name: 'Teetasse mit Sprung', text: 'Noch warm. Auf dem Boden steht: „Für Ilse“.' },
    { id: 'schluessel', x: -104, z: 28, name: 'Kleiner Messingschlüssel', text: 'Er passt in kein Schloss, das es hier gibt. Noch nicht.' },
    { id: 'boot', x: 70, z: -46, name: 'Papierschiffchen', text: 'Aus einer Seekarte gefaltet. Hamburg, 1962.' },
    { id: 'brief', x: 24, z: -140, name: 'Brief ohne Umschlag', text: '„Mach das Licht an, wenn du rausfährst.“ – H.' },
  ],
  islets: [
    { x: 40, z: 96, y: 26, r: 7, tree: false },
    { x: -40, z: -64, y: 44, r: 9, tree: true },
    { x: 150, z: 110, y: 22, r: 6, tree: false },
    { x: -150, z: -90, y: 34, r: 8, tree: false },
  ],
};
