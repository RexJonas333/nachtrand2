// Aufgaben aller bisher gebauten Regionen. target: Kompassziel {x, z} in der Region.
import { R1, HUB } from '../regions/layouts.js';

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
};
