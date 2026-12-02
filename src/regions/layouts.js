// Baupläne der Inseln. Geometrie für den Generator plus Orte für Bauten, Rätsel und Figuren.
// Koordinaten: x = Osten, z = Süden (Norden = -z). Meeresspiegel y = 0. Inseln liegen in einer 512-m-Welt.

export const HUB = {
  id: 'hub', name: 'Leuchtturm-Insel', seed: 7, radius: 112,
  coast: { steep: 14, gentle: 46, steepAngle: -Math.PI / 2, warp: 14, lobes: 2 },
  base: { h: 2.5, amp: 4, amp2: 2 },
  cliffRise: 8, cliffRidge: 5, terrace: 0.8,
  hills: [{ x: 0, z: -24, r: 46, h: 9 }],
  flatten: [{ x: 0, z: -26, r: 11 }, { x: -26, z: 6, r: 9 }, { x: -30, z: 32, r: 8 }],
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
  keepClear: [[6, 96, 12], [0, -26, 13], [-26, 6, 11], [-30, 32, 10], [62, 50, 26]],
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
    [-60, 110, 6], [150, -110, 12], [70, -48, 8], [20, -78, 10], [10, -150, 10], [-150, -100, 8], [0, 150, 6],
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
