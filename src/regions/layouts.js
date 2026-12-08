// Baupläne der Inseln. Geometrie für den Generator plus Orte für Bauten, Rätsel und Figuren.
// Koordinaten: x = Osten, z = Süden (Norden = -z). Meeresspiegel y = 0. Inseln liegen in einer 512-m-Welt.

export const HUB = {
  id: 'hub', name: 'Leuchtturm-Insel', seed: 7, radius: 112,
  coast: { steep: 14, gentle: 46, steepAngle: -Math.PI / 2, warp: 14, lobes: 2 },
  base: { h: 2.5, amp: 4, amp2: 2 },
  cliffRise: 8, cliffRidge: 5, terrace: 0.8,
  hills: [{ x: 0, z: -24, r: 46, h: 9 }],
  flatten: [{ x: 0, z: -26, r: 11 }, { x: -26, z: 6, r: 9 }, { x: -30, z: 32, r: 8 }, { x: -46, z: -30, r: 12 }],
  meadows: [{ x: -30, z: 30, r: 30 }],
  forests: [{ x: 50, z: -40, r: 30, density: 0.6, mix: [0.3, 0.2, 0.5] }],
  trees: { groves: 0.25 },
  solitary: [[-44, -6, 0, 1.4], [-12, 26, 1, 1.2], [24, 18, 0, 1.1]],
  paths: [
    [[6, 100], [5, 76], [-4, 52], [-14, 26], [-20, 12]],
    [[-20, 12], [-8, -4], [0, -12]],
    [[5, 76], [34, 66], [62, 50]],
    [[-14, 26], [-28, 30]],
  ],
  keepClear: [[6, 96, 12], [0, -26, 13], [-26, 6, 11], [-30, 32, 10], [62, 50, 26], [-46, -30, 14], [-16, 12, 4], [12, 90, 5], [-40, 18, 4]],
  pier: { x: 6, angle: Math.PI / 2 },            // zeigt nach Süden (+z)
  tower: { x: 0, z: -26, r: 6.2, floors: 8, floorH: 3.2 },
  noGrass: [[0, -26, 7.6], [-26, 6, 4.4]],
  cottage: { x: -26, z: 6, w: 9, d: 7, yaw: 0.2 },
  garden: { x: -30, z: 32 },
  beach: { x: 62, z: 50, r: 22 },
  labels: [{ x: 0, z: -40, name: 'Leuchtturm' }, { x: -26, z: -4, name: 'Wärterhäuschen' }, { x: -30, z: 44, name: 'Garten' }, { x: 64, z: 64, name: 'Strand' }],
};

export const R1 = {
  id: 'r1', name: 'Wäscheleinen-Weiden', seed: 1931, radius: 192,
  coast: { steep: 18, gentle: 58, steepAngle: -Math.PI / 2 - 0.4, warp: 24, lobes: 3 },
  base: { h: 4, amp: 6, amp2: 3.5 },
  cliffRise: 7, cliffRidge: 5, terrace: 0.6,
  hills: [
    { x: -92, z: 40, r: 66, h: 20 },     // Leinenhügel
    { x: -150, z: -40, r: 40, h: 12 },
    { x: 30, z: -118, r: 50, h: 8 },     // Hofhügel
    { x: 150, z: -110, r: 26, h: 26 },   // Felsnadel
  ],
  plateaus: [{ x: 28, z: -104, r: 34, h: 13, strength: 0.85 }],
  fields: [{ x: 110, z: -14, r: 62, h: 7, kind: 'wheat' }],
  meadows: [{ x: -92, z: 40, r: 70 }, { x: -20, z: 110, r: 50 }],
  forests: [{ x: -140, z: -90, r: 46, density: 0.85, mix: [0.55, 0.35, 0.1] }, { x: 120, z: 120, r: 34, density: 0.6, mix: [0.3, 0.7, 0] }],
  trees: { groves: 0.3 },
  rivers: [{ pts: [[-176, -60], [-130, -48], [-84, -30], [-40, -10], [-4, 8], [36, 30], [76, 64], [112, 104], [150, 150], [196, 196]], width: 4.2, depth: 1.5, drop: 1.4 }],
  solitary: [[-92, 40, 0, 2.2], [-40, 64, 0, 1.4], [60, 90, 1, 1.3], [-120, 100, 0, 1.2], [20, -60, 1, 1.2]],
  paths: [
    [[-14, 172], [-16, 140], [-24, 112], [-30, 84], [-26, 50], [-12, 22]],           // Steg -> Trittsteine
    [[-26, 50], [-58, 58], [-88, 46]],                                               // -> Leinenhügel
    [[-24, 112], [6, 92], [22, 66], [40, 54]],                                       // -> Mühle
    [[-4, -8], [6, -40], [18, -72], [26, -92]],                                      // Trittsteine Nord -> Hof
    [[62, 34], [76, 12], [86, -6]],                                                   // Brücke Nord -> Feld
    [[26, -92], [60, -60], [86, -6]],
    [[-88, 46], [-120, 20], [-140, -12]],
  ],
  keepClear: [
    [-14, 176, 12], [-12, 22, 10], [-6, 0, 10], [26, 58, 13], [52, 44, 10], [-92, 40, 16], [26, -104, 18], [-26, 82, 18],
    [-60, 110, 6], [150, -110, 12], [70, -48, 8], [20, -78, 10], [10, -150, 10], [-150, -100, 8], [0, 150, 6], [-40, 136, 12],
  ],
  flatten: [{ x: 26, z: 58, r: 8 }, { x: 26, z: -104, r: 15 }, { x: -26, z: 82, r: 12 }, { x: -60, z: 110, r: 4 }, { x: 20, z: -78, r: 7 }],
  pier: { x: -14, angle: Math.PI / 2 },

  // ---- Orte für Bauten und Logik ----
  mill: { x: 26, z: 58, yaw: 0.6 },
  bridge: { x: 52, z: 44 },                          // Zugbrücke über den Bach bei der Mühle
  stones: { x: -6, z: 4 },                           // Trittsteine quer zum Bach
  logRock: { x: -84, z: -30 },                       // Fels im Bach mit Treibholz-Steg
  tower: { x: 26, z: -104 },
  noGrass: [[26, -104, 5.5], [26, 58, 4.2], [-150, -100, 4], [10, -150, 5]],
  scarecrow: { x: -26, z: 82 },
  wascheBaum: { x: -92, z: 40 },                     // Vermessungspunkt in der Baumkrone
  felsnadel: { x: 150, z: -110 },
  bench: { x: -60, z: 110 },
  cow: { x: 70, z: -48 },
  hen: { x: 20, z: -78 },
  nest: { x: 0, z: 150 },
  starStone: { x: -110, z: 28 },
  greenhouse: { x: -150, z: -100 },
  grotto: { x: 66, z: 70 },
  barn: { x: 10, z: -150 },
  labels: [
    { x: -92, z: 62, name: 'Leinenhügel' }, { x: 26, z: -126, name: 'Hof-Turm' }, { x: 110, z: -14, name: 'Weizenmeer' },
    { x: 26, z: 74, name: 'Mühle' }, { x: -26, z: 98, name: 'Krähenfeld' }, { x: 150, z: -130, name: 'Felsnadel' }, { x: -140, z: -86, name: 'Birkenwald' }, { x: -40, z: -2, name: 'Bach' },
  ],
};

// Region 2: Die Hafenstadt bei Ebbe. Die Stadt liegt als Raster aus 8-m-Zellen auf einer Warft.
// Zeichen: H Kai (hoch) · L Gasse (tief, flutet) · C Kanalbett · P Schlick im Hafenbecken · F Fleet (immer Tinte)
// X Sperrmauer (nicht begehbar) · W Speicher · A Seekartenamt · Z Zollhaus · U Tunnel unter dem Zollhaus · Y Brücke über einem Kanal · B Glocke · K Kranplatz
// Treppen steigen in Richtung N/O/S/W: n e s w (Kanal→Gasse), 1 2 3 4 (Gasse→Kai), 5 6 7 8 (Kanal→Kai)
export const R2 = {
  id: 'r2', name: 'Hafenstadt bei Ebbe', seed: 2207, radius: 200,
  coast: { steep: 14, gentle: 46, steepAngle: Math.PI / 2, warp: 20, lobes: 4 },
  base: { h: 3.2, amp: 4, amp2: 2 },
  cliffRise: 3, cliffRidge: 2, terrace: 0.4,
  hills: [{ x: -150, z: 120, r: 46, h: 6 }, { x: 150, z: 130, r: 40, h: 5 }],
  rects: [
    { x0: -140, z0: -140, x1: 140, z1: 100, h: 1.0, edge: 40, clear: false }, // Watt und Wiesen rund um die Warft
    { x0: -130, z0: 80, x1: 130, z1: 112, h: 2.0, edge: 40, clear: false },   // Vorland vor dem Stadttor
    { x0: -120, z0: -120, x1: 120, z1: 80, h: 0.3, edge: 1.5 },               // Stadtfläche (unter den Kaiplatten)
  ],
  paths: [[[-88, 176], [-80, 150], [-72, 120], [-84, 86]]],
  keepClear: [[-88, 180, 14], [-84, 96, 14]],
  trees: { groves: 0.15 },
  flowers: 0.4,
  pier: { x: -88, angle: Math.PI / 2 },
  city: {
    x0: -120, z0: -120, cell: 8,
    rows: [
      'HHHHHHHHHHXXHHHHHHHHHHHHHHHHHH',
      'HWW1C1WWHHCCHWWWWHHFFFFFFFFFHH',
      'HWWLCLWWHHCCHWWWWHHFHHHHHHHFHH',
      'HWWLsLWWHHCCHLLLLLHFHAAAAAHFHH',
      'HWWLLLWWHHCCHLLLLLHFHAAAAAHFHH',
      'HWWLnLWWHHCCH4LLLLHFHAAAAAHFHH',
      'HWW3C3WWHHCCHLLLLLHFHHHHHHHFHH',
      'HHHHYHHHHHCCHLLLL2HFFFFFFFFFHH',
      'HWW1C1WWHHCCHLLLLLHHCHHHHHHHHH',
      'HWWLCLWWHHCCHLLLLLHHC5HHHHHHHH',
      'HWWLCLWWHHCCHHH3HHHHCCHHHHHHHH',
      'HWWLCLWWHHCCHHHHHBHHCHHHHHHHHH',
      'HWW3C3WWHHCCHHHHHHHHCHHHHHHHHH',
      'HHHHYHHHHHCCHHHHHHHHCHHHHHWWWW',
      'HWW1C1WWHHCCHHHHHHHHCHHHHHWWWW',
      'HWWLsLWWHHCCHHHHPPPPPPPPPPHKKK',
      'HWWLLLWWHHCCHHHHPPPPPPPPPPHKKK',
      'HWWLnLWWHH8CZZHHPPPPPPPPPPHKKK',
      'HWW3C3WWHHCCUU6HPPPPPPPPPPHKKK',
      'HHHHYHHHHHCCZZHHPPPPPPPPPPHKKK',
      'HWW1C1HHHHCCHHHHPPPPPPPPPPHKKK',
      'HWWLCLHHBH8CHHHHPPPPPPPPPPHKKK',
      'HWW3C3HHHHCCHHBHHH7HHHHHHHHHHH',
      'HHHHHHHHHHCCHHHHHHHHHHHHHHHHHH',
      'HHHHHHHHHHXXHHHHHHHHHHHHHHHHHH',
    ],
    overrides: { '12,18': 'A', '13,18': 'A', '14,18': 'A' },
    initial: { A: 'flood', B: 'ebb', C: 'ebb' },
  },
};

// Region 3: Der Tanzwald. Alter Laubwald bei Mondlicht, Kronleuchter in den Ästen, Parkett zwischen den Stämmen.
// Mitte: Kronleuchter-Lichtung mit Musikpavillon. Westen: Seerosen-Moor mit Hochsitz-Insel. Osten: Mammutbaum mit Spiralweg.
// Norden: See mit dem Pavillon in der Mitte, erreichbar über kreisende Kronleuchter.
export const R3 = {
  id: 'r3', name: 'Tanzwald', seed: 3301, radius: 200,
  coast: { steep: 16, gentle: 50, steepAngle: -Math.PI / 2 + 0.5, warp: 22, lobes: 3 },
  base: { h: 4.6, amp: 4.5, amp2: 2.2 },
  cliffRise: 6, cliffRidge: 4, terrace: 0.3,
  hills: [{ x: -70, z: 112, r: 34, h: 7 }, { x: 120, z: 90, r: 40, h: 6 }, { x: -130, z: -90, r: 40, h: 8 }, { x: 70, z: -120, r: 30, h: 5 }],
  ponds: [
    { x: -112, z: 8, r: 36, level: 3.4, depth: 3.2 },        // Seerosen-Moor
    { x: 0, z: -104, r: 38, level: 3.0, depth: 6 },          // See mit dem Pavillon
  ],
  forests: [
    { x: 0, z: 0, r: 200, density: 0.62, mix: [0.86, 0.14, 0] },
    { x: 60, z: 60, r: 60, density: 0.85, mix: [0.9, 0.1, 0] },
    { x: -60, z: -50, r: 50, density: 0.8, mix: [0.8, 0.2, 0] },
    { x: 140, z: -40, r: 45, density: 0.7, mix: [0.7, 0.3, 0] },
  ],
  trees: { groves: 0.2, scale: 1.7 },
  flowers: 0.35,
  rockiness: 0.4,
  // Alte Eichen rund um die Lichtung: an ihnen hängen die Kronleuchter
  solitary: [[-30, 14, 0, 2.9], [30, 12, 0, 2.7], [-34, 66, 0, 2.6], [26, 72, 0, 2.8], [-8, 76, 0, 2.5], [44, 60, 0, 2.6], [-48, 26, 0, 2.7], [56, 30, 0, 2.4],
    [24, -50, 0, 2.6], [-26, -52, 0, 2.7], [-80, -30, 0, 2.5], [-84, 34, 0, 2.6], [86, -30, 0, 2.4], [124, 4, 0, 2.5]],
  paths: [
    [[12, 168], [8, 140], [4, 118], [2, 96], [0, 74]],                      // Steg -> Lichtung
    [[-24, 40], [-46, 28], [-66, 12]],                                         // Lichtung -> Moor-Ufer
    [[26, 30], [56, 14], [84, 2]],                                             // Lichtung -> Mammutbaum
    [[-4, 12], [-6, -20], [-4, -48]],                                          // Lichtung -> Seeufer
    [[-24, 52], [-38, 50]],                                                    // -> Spieluhrturm
  ],
  flatten: [{ x: 0, z: 40, r: 37 }, { x: 104, z: -14, r: 15 }, { x: -44, z: 48, r: 6 }],
  keepClear: [
    [12, 176, 12], [0, 40, 36], [104, -14, 20], [-44, 48, 8], [-112, 8, 46], [0, -104, 46], [3, 104, 10], [-70, 112, 6],
    [-48, -30, 5], [88, 10, 5], [-6, 126, 5], [-24, 66, 5], [30, 26, 8], [30, 39, 8], [30, 52, 8], [-150, 40, 6], [150, 20, 6], [40, -40, 5],
  ],
  noGrass: [[0, 40, 28.5], [104, -14, 9]],
  pier: { x: 12, angle: Math.PI / 2 },

  // ---- Orte für Bauten und Logik ----
  clearing: { x: 0, z: 40, r: 27 },
  bandstand: { x: -12, z: 24 },
  wall: { x: 34, z0: 22, z1: 56 },
  cafe: { x: 14, z: 58 },
  candle: { x: -24, z: 66 },
  shoes: { x: 6, z: 36 },
  dancebridge: { x: 3, z0: 112, z1: 96 },        // Tanzsteg: zeigt die Regel gefahrlos
  musicTower: { x: -44, z: 48 },
  moor: { x: -112, z: 8, r: 36, island: 8.5 },
  mammut: { x: 104, z: -14 },
  lake: { x: 0, z: -104, r: 38 },
  pavilion: { x: 0, z: -104, r: 7 },
  lady: { x: -48, z: -30 },
  starStone: { x: -70, z: 112 },
  labels: [
    { x: 0, z: 70, name: 'Kronleuchter-Lichtung' }, { x: -112, z: 52, name: 'Seerosen-Moor' }, { x: 104, z: 10, name: 'Mammutbaum' },
    { x: 0, z: -146, name: 'Pavillon im See' }, { x: -44, z: 62, name: 'Spieluhrturm' }, { x: 8, z: 150, name: 'Allee' },
  ],
};

// Region 4: Die Papierwüste. Dünen aus gefalteten Bögen, Sand aus Konfetti, Hitzeflimmern.
// Süden: Steg, Dünenmeer mit dem Lager des Landvermessers und dem Atlas-Turm. Quer über die Insel: der Atlas-Canyon.
// Nordwesten: Nadelfeld mit der Karawanserei. Nordosten: Tintenoase auf einem Tafelberg, rundum Konfetti-Treibsand.
// Planquadrate: Buchstaben A–H von Westen nach Osten (je 50 m ab x = -200), Zahlen 1–8 von Norden nach Süden (je 50 m ab z = -200).
export const R4 = {
  id: 'r4', name: 'Papierwüste', seed: 4401, radius: 206, desert: true,
  coast: { steep: 20, gentle: 44, steepAngle: -Math.PI / 2, warp: 18, lobes: 4 },
  base: { h: 6.2, amp: 2.6, amp2: 1.0, freq: 0.005 },
  cliffRise: 5, cliffRidge: 2, terrace: 0.15,
  dunes: [
    { x: 10, z: 112, r: 120, amp: 5.5, freq: 0.05, dir: 0.5 },
    { x: -120, z: -40, r: 80, amp: 2.4, freq: 0.07, dir: 1.0 },
    { x: 10, z: -110, r: 60, amp: 3.0, freq: 0.06, dir: 0.2 },
  ],
  basins: [{ x: 110, z: -80, r: 76, h: 3.4, inner: { r: 45, h: 7.6 } }],
  ponds: [{ x: 118, z: -88, r: 8, level: 7.0, depth: 2.2 }],
  canyons: [{ pts: [[-240, 44], [-150, 40], [-70, 36], [0, 34], [70, 30], [150, 34], [240, 30]], width: 26, floor: 1.6, wall: 1.6 }],
  forests: [], trees: { groves: 0, scale: 1 }, flowers: 0, rockiness: 0.12,
  paths: [
    [[0, 186], [4, 168], [8, 150], [0, 128], [-14, 106], [-20, 90]],          // Steg -> Lager -> Atlas-Turm
    [[8, 150], [20, 128], [24, 96], [22, 70]],                                 // Lager -> Druckstelle E6 am Canyon
    [[22, 8], [0, -10], [-40, -30], [-74, -50]],                               // Canyon Nord -> Nadelfeld / Karawanserei
  ],
  flatten: [
    { x: 6, z: 150, r: 14 }, { x: -26, z: 86, r: 26 }, { x: 52, z: 104, r: 24 }, { x: -78, z: -56, r: 14 },
    { x: -124, z: -88, r: 9 }, { x: 96, z: -98, r: 12, h: 7.6 }, { x: 134, z: -92, r: 5, h: 7.6 },
  ],
  keepClear: [[0, 186, 14], [6, 150, 16], [-34, 86, 18]],
  noGrass: [],
  pier: { x: 0, angle: Math.PI / 2 },

  // ---- Orte für Bauten und Logik ----
  camp: { x: 6, z: 150 },                     // Lager des Landvermesser-Geists
  tower: { x: -34, z: 86, ledge: { x: -15, z: 86 } },   // Atlas-Turm und Bücherstapel mit Druckstelle
  windField: { x: 52, z: 104, r: 22 },        // hier schreibt der Wind die Koordinaten in den Sand
  canyonSpots: [{ x: -130 }, { x: -70, stairs: true }, { x: 22, right: true }, { x: 76 }],
  needles: { p0: [-130, -30], dir: [0.879, -0.476], ts: [0, 10, 21, 29, 40], gateT: 54 },
  serai: { x: -76, z: -56 },                  // Karawanserei (Tor im Sand)
  route: [[-70, -56], [-40, -62], [0, -70], [38, -78], [84, -80]],
  oasis: { x: 110, z: -80, r: 45, quick: [44, 76] },
  press: { x: 96, z: -98 },
  waterTower: { x: 134, z: -92 },
  bigNeedle: { x: -124, z: -88 },
  shortcut: { from: [110, -42], to: [110, -2] },
  lady: { x: -20, z: 4 },
  camel: { x: 44, z: 0 },
  devil: { x: 20, z: 176 },
  starStone: { x: 64, z: 158 },
  labels: [
    { x: 30, z: 120, name: 'Dünenmeer' }, { x: -10, z: 34, name: 'Atlas-Canyon' }, { x: -110, z: -60, name: 'Nadelfeld' },
    { x: 110, z: -130, name: 'Tintenoase' }, { x: 40, z: -50, name: 'Konfetti-Treibsand' },
  ],
};

// Region 5: Das Haus am Deich. Die Zimmer eines Backsteinhauses stehen auf eigenen kleinen Inseln, verbunden durch Treppen über die Tinte.
// Süden: der Deich mit Schafen, der Vorderwand des Hauses und dem Wetterhahn. Mitte: die Küche mit der Geburtstagstafel.
// Westen: Wohnzimmergarten. Osten: Kinderzimmer. Norden: Dachboden im Regen. Draußen: Kirschinsel, Schornsteininsel, Apfelinsel.
export const R5 = {
  id: 'r5', name: 'Haus am Deich', seed: 5517, radius: 200,
  coast: { steep: 20, gentle: 30, warp: 6, lobes: 2 },
  base: { h: 0, amp: 0.7, amp2: 0, freq: 0.03 },
  cliffRise: 0, cliffRidge: 0, terrace: 0,
  isles: [
    { id: 'deich', x: -165, z: 143, p1: [155, 117], r: 15, h: 4.6, shore: 7, warp: 2, shelf: { w: 9, h: -1.3 } },
    { id: 'kueche', x: 0, z: 28, r: 30, h: 7, shore: 8, shelf: { w: 10, h: -1.3 } },
    { id: 'wohn', x: -108, z: 18, r: 28, h: 5.5, shore: 9, shelf: { w: 10, h: -1.3 } },
    { id: 'kind', x: 106, z: 12, r: 26, h: 6.5, shore: 9, shelf: { w: 10, h: -1.3 } },
    { id: 'dach', x: 0, z: -100, r: 26, h: 12, shore: 8 },
    { id: 'kirsch', x: -160, z: 78, r: 12, h: 4, shore: 7, shelf: { w: 9, h: -1.3 } },
    { id: 'schnee', x: -118, z: -92, r: 12, h: 3, shore: 7, shelf: { w: 10, h: -1.3 } },
    { id: 'apfel', x: 128, z: -100, r: 15, h: 12, shore: 4, warp: 1.5 },
  ],
  rivers: [{ pts: [[-112, 2], [-111, 12], [-109, 24], [-107, 34], [-104, 48]], width: 2.8, depth: 1.2, drop: 0.7 }],
  bowls: [{ x: -126, z: 2, r: 4.5, level: 4.6, depth: 2.4 }],
  meadows: [{ x: -10, z: 130, r: 90 }, { x: -108, z: 18, r: 30 }],
  forests: [{ x: -112, z: 10, r: 24, density: 0.32, mix: [0.2, 0.6, 0.2] }],
  trees: { groves: 0 }, flowers: 1, rockiness: 0.2,
  solitary: [[-90, 40, 1, 1.1], [-128, 34, 0, 1.0], [118, 30, 1, 0.9], [-12, -88, 0, 0.9]],
  paths: [
    [[0, 140], [0, 126], [-30, 132], [-80, 136], [-130, 139]],
    [[0, 126], [50, 121], [110, 117]],
  ],
  flatten: [
    { x: 0, z: 28, r: 19, h: 7 }, { x: 0, z: -100, r: 16, h: 12 }, { x: 106, z: 12, r: 15, h: 6.5 }, { x: -30, z: 130, r: 8 },
    { x: -160, z: 78, r: 6, h: 4 }, { x: -118, z: -92, r: 5, h: 3 }, { x: 128, z: -100, r: 9, h: 12 },
  ],
  keepClear: [[0, 28, 26], [0, -100, 22], [106, 12, 22], [-30, 130, 14], [0, 140, 10], [-160, 78, 10], [-118, -92, 10], [128, -100, 14], [-88, 19, 6], [-120, 9, 7], [-110, 22, 5]],
  noGrass: [[0, 28, 17.8], [0, -100, 13]],
  pier: { x: 0, angle: Math.PI / 2, scan: 126 },

  // ---- Orte für Bauten und Logik ----
  kitchen: { x: 0, z: 28, y: 7 },
  living: { x: -108, z: 18 },
  nursery: { x: 106, z: 12 },
  attic: { x: 0, z: -100, y: 12 },
  facade: { x: -30, z: 128 },              // Vorderwand des Hauses mit Wetterhahn und Wintertür
  cherry: { x: -160, z: 78 },
  chimney: { x: -118, z: -92 },
  apple: { x: 128, z: -100 },
  stairs: [
    { id: 'sued', a: [0, 124], b: [0, 50], apex: 4.5 },
    { id: 'west', a: [-21, 27], b: [-87, 19], apex: 4 },
    { id: 'ost', a: [21, 27], b: [87, 13], apex: 4 },
    { id: 'nord', a: [0, 8], b: [0, -82], apex: 3, roof: true },
  ],
  table: { from: [10, 38], to: [74, 82] },  // die endlose Tafel
  blossom: { from: [-116, 36], to: [-154, 72] },
  updrafts: [{ x: 62, z: -104, r: 9, lift: 9 }, { x: 0, z: 92, r: 8, lift: 7 }, { x: -58, z: 22, r: 8, lift: 7 }, { x: 60, z: 70, r: 8, lift: 6 }],
  hose: [[-138, 141], [-110, 138], [-82, 135], [-96, 70], [-100, 44], [-114, 10], [-96, -6], [-50, 2], [-8, 10], [6, 16]],
  lady: { x: 112, z: 116 },
  neighbour: { x: -140, z: 141 },
  starLamp: { x: 112, z: 22 },
  labels: [
    { x: 0, z: 150, name: 'Deich' }, { x: 0, z: 10, name: 'Küche' }, { x: -108, z: 52, name: 'Wohnzimmergarten' },
    { x: 106, z: 44, name: 'Kinderzimmer' }, { x: 0, z: -132, name: 'Dachboden' }, { x: 60, z: 96, name: 'Endlose Tafel' },
  ],
};

// Region 6: Die Sturmnacht. Süden: Sandbank mit Wrack und Steg. Dazwischen erstarrte Brandung über fünf Klippen.
// Norden: die Hallig mit Warft, Henriks Turm und Funkraum. Westen: der Meeresgrund, trocken, mit Tintentümpeln und Wegen aus Licht.
export const R6 = {
  id: 'r6', name: 'Sturmnacht', seed: 6613, radius: 205,
  coast: { steep: 20, gentle: 30, warp: 6, lobes: 2 },
  base: { h: 0, amp: 0.35, amp2: 0, freq: 0.04 },
  cliffRise: 0, cliffRidge: 0, terrace: 0,
  isles: [
    { id: 'bank', x: 0, z: 126, r: 34, h: 1.8, shore: 8, warp: 3 },
    { id: 'k1', x: 5, z: 81, r: 4.6, h: 1.7, shore: 3, warp: 0.6 },
    { id: 'k2', x: -4, z: 62, r: 4.6, h: 1.7, shore: 3, warp: 0.6 },
    { id: 'k3', x: 5, z: 43, r: 4.6, h: 1.7, shore: 3, warp: 0.6 },
    { id: 'k4', x: -3, z: 24, r: 4.6, h: 1.7, shore: 3, warp: 0.6 },
    { id: 'hallig', x: 0, z: -36, r: 48, h: 2.2, shore: 7, warp: 4 },
    { id: 'grund', x: -106, z: -46, r: 38, h: 0.8, shore: 5, warp: 3 },
  ],
  bowls: [{ x: -106, z: -46, r: 9, level: 0.25, depth: 1.6 }, { x: -122, z: -20, r: 6.5, level: 0.25, depth: 1.6 }, { x: -92, z: -70, r: 5, level: 0.25, depth: 1.6 }],
  meadows: [{ x: 0, z: -36, r: 46 }],
  forests: [], trees: { groves: 0 }, flowers: 0.3, rockiness: 0.6,
  solitary: [],
  paths: [[[8, 158], [4, 140], [0, 104]], [[0, 4], [4, -20], [6, -40], [8, -46]]],
  flatten: [
    { x: 8, z: -52, r: 12, h: 6.2, edge: 11 },
    { x: -106, z: -46, r: 2.6, h: 1.2, edge: 1.5 }, { x: -122, z: -20, r: 2.0, h: 1.2, edge: 1.2 },
    { x: 5, z: 81, r: 2.2, h: 1.7, edge: 2 }, { x: -4, z: 62, r: 2.2, h: 1.7, edge: 2 }, { x: 5, z: 43, r: 2.2, h: 1.7, edge: 2 }, { x: -3, z: 24, r: 2.2, h: 1.7, edge: 2 },
    { x: -12, z: 124, r: 16, h: 1.8 },
  ],
  keepClear: [[8, -52, 20], [-12, 124, 20], [-106, -46, 14], [-122, -20, 9], [6, 4, 8]],
  noGrass: [],
  pier: { x: 8, angle: Math.PI / 2, scan: 132 },
  // ---- Orte ----
  wreck: { x: -12, z: 124, yaw: 0.35 },
  route: [[0, 101], [5, 81], [-4, 62], [5, 43], [-3, 24], [0, 4]],
  hallig: { x: 0, z: -36 },
  tower: { x: 8, z: -54 },
  hut: { x: 14, z: -48 },
  grund: { x: -106, z: -46 },
  lightBridge: { from: [-39, -42], to: [-74, -45] },
  grundPaths: [{ from: [-96, -46], to: [-103.6, -46] }, { from: [-122, -11], to: [-122, -18.2] }],
  breaker: { x: -139, z: -40 },
  boatF: { x: 24, z: -6 }, warftStone: { x: 2, z: -49 },
  gullPosts: [[-22, -18, 'Halb zwei!', '1:30'], [26, -24, 'Zwei Uhr siebzehn!', '2:17'], [-12, -70, 'Viertel vor drei!', '2:45'], [28, -62, 'Zehn nach vier!', '4:10']],
  cork: { x: -39, z: -26 }, lady: { x: 6, z: 3 },
  labels: [{ x: 0, z: 165, name: 'Sandbank' }, { x: 0, z: 60, name: 'Erstarrte Brandung' }, { x: 0, z: -95, name: 'Hallig' }, { x: -106, z: -90, name: 'Meeresgrund' }],
};

// Region 7: Das Wartezimmer. Eine riesige Wartehalle auf einem Strand, Gleise laufen ins Meer.
// Westlich das Flurlabyrinth, östlich der Speisesaal, im Südosten der Heimgarten mit Teich und Glaszaun.
export const R7 = {
  id: 'r7', name: 'Wartezimmer', seed: 7717, radius: 210,
  coast: { steep: 20, gentle: 30, warp: 6, lobes: 2 },
  base: { h: 0, amp: 0.25, amp2: 0, freq: 0.03 },
  cliffRise: 0, cliffRidge: 0, terrace: 0,
  isles: [
    { id: 'garten', x: 58, z: 56, r: 30, h: 2.9, shore: 10, warp: 2 },
    { id: 'strand', x: -8, z: -6, r: 128, h: 1.3, shore: 16, warp: 4 },
  ],
  bowls: [{ x: 64, z: 60, r: 10, level: 1.7, depth: 2.2 }],
  meadows: [{ x: 58, z: 56, r: 26 }],
  forests: [], trees: { groves: 0 }, flowers: 0.6, rockiness: 0.2,
  solitary: [[80, 44, 0, 1.3], [40, 76, 0, 1.2], [80, 74, 1, 1.2]],
  paths: [[[6, 118], [4, 60], [0, 12]], [[30, 14], [44, 40], [50, 56]]],
  rects: [
    { x0: -42, z0: -32, x1: 42, z1: 12, h: 1.3, edge: 6, clear: true },        // Hallenboden
    { x0: -136, z0: -17, x1: -44, z1: -3, h: 1.3, edge: 6, clear: true },      // Flurlabyrinth
    { x0: 48, z0: -34, x1: 84, z1: -6, h: 1.3, edge: 6, clear: true },         // Speisesaal
  ],
  flatten: [{ x: 64, z: 60, r: 2.4, h: 2.9, edge: 1.2 }],
  keepClear: [[64, 60, 18], [40, 45, 14], [0, 60, 8]],
  noGrass: [],
  pier: { x: 6, angle: Math.PI / 2, scan: 100 },
  // ---- Orte ----
  hall: { x0: -40, x1: 40, z0: -30, z1: 10 },
  tracks: [-14, 0, 14],
  loco: { x: 14, z: -12 },
  steam: { x: 22, z: -1, r: 4.2 },
  luggage: { x0: 26, x1: 36, z0: -6, z1: 4 },
  board: { x: -37, z0: -20, z1: 0 },
  panel: { x: -30, z: -10 },
  gallery: { x0: -34, x1: 25, z0: 7, z1: 10, h: 7 },
  stairs: { x0: 39, x1: 25, z: 8.5 },
  lady: { x: -8, z: -2 },
  knitter: { x: -20, z: 3 },
  brandt: { x: -6, z: -22 },
  clock: { x: 6, z: -26 },
  maze: { x0: -46, rooms: [-56, -74, -92, -110, -128], z: -10, half: 4.5, doors: [-13, -10, -7], sol: [0, 2, 1, 0] },
  saal: { x0: 50, x1: 82, z0: -32, z1: -8, part: 72, door: -20 },
  garden: { x: 64, z: 60, fence: 15, fog: { x: 48.6, z: 60, r: 3.4 }, card: { x: 53.6, z: 64 }, anchorA: { x: 54.2, z: 58 }, anchorB: { x: 62.4, z: 60 } },
  lines: { x0: 28, x1: 48, z0: 32, z1: 50 },
  labels: [{ x: 0, z: -40, name: 'Wartehalle' }, { x: -92, z: -24, name: 'Flure' }, { x: 66, z: -40, name: 'Speisesaal' }, { x: 58, z: 86, name: 'Heimgarten' }],
};

// Region 8: Die Unterseite der Karte. Ein Blatt graues Papier über dem Nichts, Berge aus Radiergummikrümeln,
// ein Riss im Osten, ein Graben im Westen, das Ufer der Abdrücke, der Schulranzen der Radiererin, die Papierkante.
export const R8 = {
  id: 'r8', name: 'Unterseite der Karte', seed: 8808, radius: 30,
  coast: { steep: 6, gentle: 6, warp: 2, lobes: 1 },
  base: { h: 0, amp: 0.05, amp2: 0, freq: 0.03 },
  cliffRise: 0, cliffRidge: 0, terrace: 0,
  isles: [],
  rects: [{ x0: -120, z0: -90, x1: 120, z1: 92, h: 4, edge: 1.2, clear: true }],
  canyons: [
    { pts: [[44, -100], [40, -50], [46, -10], [42, 30], [48, 100]], width: 8, floor: -14, wall: 0.4 },   // Riss im Osten
    { pts: [[-60, -36], [-58, -10], [-60, 16]], width: 16, floor: -14, wall: 0.4 },                       // Graben im Westen
  ],
  forests: [], trees: { groves: 0 }, flowers: 0, rockiness: 0, solitary: [],
  keepClear: [], noGrass: [], paths: [],
  pier: { x: 0, angle: Math.PI / 2, scan: 80, deckY: 4.05 },
  // ---- Orte ----
  paperY: 4,
  print: { x: 34.5, z: 0, to: [55, 0] },
  shadow: { x: 82, z: -30, r: 15 },
  tower: { x: -30, z: -10, top: 18 },
  islet: { x: -59, z: -12, y: 8 },
  anchorGround: { x: -44, z: 14 },
  glass: { x: -24, z: 46, r: 6.5 },
  fog: { x: -24, z: 54.2, r: 3.4 },
  ledge: { x: 26, z: -30, top: 16 },
  stairs: [[[6, -8], [-6, -19]], [[-6, -22], [6, -31]], [[6, -34], [0, -40.5]]],
  plateau: { x: 0, z: -58, r: 17, top: 18 },
  shore: { x: -100, z0: -70, z1: 70 },
  edgeX: 118,
  stub: { x: 18, z: 66 },
  sharpener: { x: -46, z: 70 },
  lady: { x: -92, z: 58 },
  labels: [{ x: 0, z: -60, name: 'Graphitgebirge' }, { x: -100, z: 0, name: 'Ufer der Abdrücke' }, { x: 112, z: 0, name: 'Papierkante' }],
};
