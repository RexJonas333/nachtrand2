// Gespräche. Jede Figur hat ein Skript, das je nach Spielstand andere Zeilen spricht.
// Antworten ändern den Ton, nie den Ausgang.

export const DIALOGUES = {
  // ------------------------------------------------ Fährmann
  async faehrmann_intro(d, g) {
    await d.say('Fährmann', 'Da bist du ja. Ich dachte schon, du schläfst durch.', { voice: 'low' });
    const c = await d.choose(['Wo bin ich?', 'Wer bist du?', '…']);
    if (c === 0) await d.say('Fährmann', 'Unterlid. Ein Archipel. Inseln, die sich jemand gemerkt hat, auf einem Meer aus Tinte.', { voice: 'low' });
    if (c === 1) await d.say('Fährmann', 'Der, der rudert. Mehr weiß ich nicht. Mehr muss ich nicht wissen.', { voice: 'low' });
    if (c === 2) await d.say('Fährmann', 'Gut. Wer schweigt, hört mehr.', { voice: 'low' });
    await d.say('Fährmann', 'Du bist die Kartografin. Das sieht man am Gesicht. Die Nadel zeigt nach Norden, auch wenn du es nicht tust.', { voice: 'low' });
    await d.say('Fährmann', 'Der Turm hier ist dunkel. Jede Insel da draußen hat ein Stück Licht. Bring es her, Stück für Stück.', { voice: 'low' });
    await d.say('Fährmann', 'Nimm das.', { voice: 'low' });
    g.giveHorn();
    await d.say('Fährmann', 'Ein Muschelhorn. Blas hinein, wo immer du bist, und ich warte am Steg. Niemand bleibt hier verloren.', { voice: 'low' });
    await d.say('Fährmann', 'Sieh dich um. Im Häuschen liegt die Karte. Wenn du bereit bist, fahre ich dich rüber.', { voice: 'low' });
  },
  async faehrmann_r1_arrive(d, g) {
    await d.say('Fährmann', 'Die Wäscheleinen-Weiden. Riech mal. Seife und Heu.', { voice: 'low' });
    await d.say('Fährmann', 'Drei Dinge, dann lasse ich dich allein.', { voice: 'low' });
    await d.say('Fährmann', 'Erstens: Dieser Steg. Hier kommst du an, hier fährst du ab. Die blaue Boje siehst du von überall.', { voice: 'low' });
    await d.say('Fährmann', 'Zweitens: Das Muschelhorn. Taste H. Es bringt dich zurück zum Steg, egal wo du feststeckst.', { voice: 'low' });
    await d.say('Fährmann', 'Drittens: Die Leuchtfeuer. Zünde sie an. Dann kannst du zwischen ihnen reisen, und sie merken sich, wo du warst.', { voice: 'low' });
    const c = await d.choose(['Und das Licht?', 'Was ist mit den Laken?', 'Verstanden.']);
    if (c === 0) await d.say('Fährmann', 'Irgendwo ganz oben. Bei der, die Wäsche aufhängt. Mehr weiß ich nicht.', { voice: 'low' });
    if (c === 1) await d.say('Fährmann', 'Die? Die wehen. Manche wehen woanders hin. Das merkst du schon.', { voice: 'low' });
    if (c === 2) await d.say('Fährmann', 'Gut. Die Vogelscheuche nördlich vom Steg zittert seit Tagen. Vielleicht fängst du da an.', { voice: 'low' });
    g.quests.set('r1_main', 'scarecrow', true);
  },
  async faehrmann_small(d, g) {
    const lines = ['Die Tinte steigt nachts. Halt dich an die Stege.', 'Der Turm wartet. Er hat Zeit. Ich auch.', 'Manchmal rudere ich und weiß nicht mehr, von wo.', 'Es gibt Inseln, auf die ich niemanden bringe. Noch nicht.'];
    await d.say('Fährmann', lines[Math.floor(Math.random() * lines.length)], { voice: 'low' });
  },

  // ------------------------------------------------ Vogelscheuche
  async vogelscheuche(d, g, R) {
    const crowsGone = [0, 1, 2].every(i => R.save.crows?.[i]);
    if (g.save.data.tools.scope) {
      await d.say('Vogelscheuche', 'Es ist so ruhig ohne sie. Fast zu ruhig. Ich übe jetzt, gruselig zu gucken.');
      return;
    }
    if (crowsGone) {
      await d.say('Vogelscheuche', 'Sie sind weg! Alle drei! Ich habe gesehen, wie die Laken sie angefaucht haben.');
      await d.say('Vogelscheuche', 'Hier. Das hat mir ein Mädchen in die Jackentasche gesteckt, vor langer Zeit. Ich sehe damit nur Vögel. Du siehst damit vielleicht mehr.');
      g.giveTool('scope');
      await d.say('Vogelscheuche', 'Auf der Mühle steht so ein Messding auf drei Beinen. Das Mädchen ist immer da hochgeklettert.');
      g.quests.set('r1_main', 'mill');
      return;
    }
    await d.say('Vogelscheuche', 'Pssst. Nicht so laut. Sie sehen mich an.');
    const c = await d.choose(['Wer?', 'Du bist eine Vogelscheuche.', 'Kann ich helfen?']);
    if (c === 0) await d.say('Vogelscheuche', 'Die Krähen! Drei Stück. Auf den Pfählen. Sie warten, dass ich etwas Falsches mache.');
    if (c === 1) await d.say('Vogelscheuche', 'Ich weiß! Das ist ja das Schlimme. Alle erwarten etwas von mir.');
    if (c === 2) await d.say('Vogelscheuche', 'Du würdest das tun? Für eine Vogelscheuche? Ich werde ganz weich im Stroh.');
    await d.say('Vogelscheuche', 'Krähen mögen nichts, das plötzlich flattert. Da liegen Laken am Feldrand. Jemand hat sie festgebunden, damit sie nicht wegfliegen.');
    await d.say('Vogelscheuche', 'Wenn sie weg sind, gebe ich dir etwas. Ich habe etwas. Ich bin nicht nur Stroh.');
    g.quests.set('r1_main', 'crows');
  },

  // ------------------------------------------------ Kuh mit Taschenuhr
  async kuh(d, g, R) {
    const q = g.quests;
    if (q.done('r1_cow')) { await d.say('Kuh', 'Es ist genau fünf Minuten zu spät. Herrlich. Alles ist, wie es sein soll.', { voice: 'low' }); return; }
    const hands = Object.keys(R.save.hands || {}).length;
    if (q.active('r1_cow') && hands >= 2) {
      await d.say('Kuh', 'Meine Zeiger! Der große und der kleine. Ich dachte, die Zeit wäre einfach gegangen.', { voice: 'low' });
      await d.say('Kuh', 'Hier, das lag in meiner Uhr, hinter dem Zifferblatt. Ich kann nicht lesen. Ich bin eine Kuh.', { voice: 'low' });
      g.takeLetter('r1l1');
      q.finish('r1_cow');
      return;
    }
    if (q.active('r1_cow')) { await d.say('Kuh', `Im Weizen. Irgendwo. ${hands ? 'Einer fehlt noch.' : 'Sie glänzen, wenn die Sonne sie findet.'}`, { voice: 'low' }); return; }
    await d.say('Kuh', 'Muh. Ich bin zu spät.', { voice: 'low' });
    const c = await d.choose(['Wofür?', 'Wie spät ist es?', 'Hübsche Uhr.']);
    if (c === 0) await d.say('Kuh', 'Weiß ich nicht. Aber ich bin es. Immer fünf Minuten. Das ist das Einzige, worauf ich mich verlassen kann.', { voice: 'low' });
    if (c === 1) await d.say('Kuh', 'Das ist ja das Problem. Die Zeiger sind weg. Ohne Zeiger bin ich gar nicht zu spät. Ich bin einfach irgendwann.', { voice: 'low' });
    if (c === 2) await d.say('Kuh', 'Danke. Sie gehört eigentlich dem Bauern. Er hat sie mir umgehängt, damit ich zum Melken komme.', { voice: 'low' });
    await d.say('Kuh', 'Die Zeiger sind im Weizen verloren gegangen. Würdest du suchen? Ich darf da nicht rein. Ich fresse sonst alles.', { voice: 'low' });
    q.start('r1_cow');
  },

  // ------------------------------------------------ Huhn mit Glaseiern
  async huhn(d, g) {
    const q = g.quests;
    if (q.done('r1_hen')) { await d.say('Huhn', 'Gock. Gock-gock. (Es sieht stolz aus.)'); return; }
    if (g.carry?.type === 'egg') { await d.say('Huhn', 'Gock? (Es sieht dich vorwurfsvoll an. Das Ei ist noch nicht im Nest.)'); return; }
    await d.say('Huhn', 'Gock. (Neben ihm liegt ein Ei aus klarem Glas. Darin schwimmt ein kleines Licht.)');
    await d.say('Huhn', 'Gock-gock. (Es schaut nach Süden, über den Bach. Dort drüben hat es ein Nest gebaut, weit weg vom Fuchs.)');
    const c = await d.choose(['Ich trag es rüber.', 'Ich trag es rüber. Ganz vorsichtig.', 'Warum legst du Eier aus Glas?']);
    if (c === 2) await d.say('Huhn', 'Gock. (Es zuckt mit den Flügeln. Manche Fragen sind zu groß für ein Huhn.)');
    await d.say('', 'Das Ei ist zerbrechlich. Wenn du springst, zerspringt es.');
    g.carryEgg();
    q.start('r1_hen', true);
    g.toast('Nebenaufgabe: Eier aus Glas', 'Zum Nest am Südufer tragen. Nicht springen.');
  },

  // ------------------------------------------------ Die Mutter (gesichtslos)
  async mutter(d, g, R) {
    const q = g.quests;
    const pins = Object.keys(R.save.pins || {}).length;
    if (g.save.data.flags.r1Attic) { await d.say('Mutter', 'Oben ist es staubig. Pass auf die Zeichnungen auf. Sie sind älter als du denkst.', { voice: 'high' }); return; }
    if (q.reached('r1_main', 'pins') && pins >= 3) {
      await d.say('Mutter', 'Drei Klammern. Wie warm sie sind. Du hast sie in der Hand gehalten.', { voice: 'high' });
      await d.say('Mutter', '(Sie hängt das letzte Laken auf. Es hat ein Muster aus Häusern und Wegen.)', { voice: 'high' });
      await d.say('Mutter', 'Die Luke. Ich habe sie verriegelt, als sie anfing, Karten an die Wände zu malen. Geh nur.', { voice: 'high' });
      g.save.data.flags.r1Attic = true;
      g.quests.set('r1_main', 'attic');
      g.audio.play('beacon');
      return;
    }
    if (q.reached('r1_main', 'pins')) { await d.say('Mutter', `${3 - pins} fehlen noch. Der Wind trägt sie dahin, wo man nicht hinkommt. Aber du kommst überall hin, oder?`, { voice: 'high' }); return; }
    await d.say('Mutter', '(Sie summt. Ein Wiegenlied, das du kennst, aber nicht zu Ende weißt.)', { voice: 'high' });
    await d.say('Mutter', 'Ach. Du kommst durch die Wäsche. So kam sie auch immer, die Kleine. Durch die Wäsche, nie durch die Tür.', { voice: 'high' });
    const c = await d.choose(['Wer ist die Kleine?', 'Du hast kein Gesicht.', 'Kann ich helfen?']);
    if (c === 0) await d.say('Mutter', 'Sie malt. Alles. Den Hof, die Hühner, den Bach. Sie sagt, wenn etwas auf Papier ist, kann es nicht weg.', { voice: 'high' });
    if (c === 1) await d.say('Mutter', 'Hab ich nicht? Das ist schon lange so. Man vergisst Gesichter zuerst. Stimmen bleiben länger.', { voice: 'high' });
    if (c === 2) await d.say('Mutter', 'Das ist lieb. Die Kleine hat das auch immer gefragt, und dann ist sie weggelaufen.', { voice: 'high' });
    await d.say('Mutter', 'Der Wind hat meine Klammern genommen. Drei Stück. Ohne Klammern fliegt alles weg.', { voice: 'high' });
    await d.say('Mutter', 'Bring sie mir, dann zeige ich dir, wo sie ihre Karten versteckt.', { voice: 'high' });
    g.quests.set('r1_main', 'pins');
  },

  // ------------------------------------------------ Die alte Dame mit dem Stadtplan
  async dame(d, g, R, npc) {
    const q = g.quests;
    if (q.active('r1_lady')) { await d.say('Alte Dame', 'Gehen Sie ruhig vor. Ich bin langsam, aber ich bin da.', { voice: 'high' }); return; }
    await d.say('Alte Dame', 'Entschuldigen Sie. Wissen Sie, wo der Hafen ist?', { voice: 'high' });
    await d.say('Alte Dame', 'Ich habe einen Plan, sehen Sie. Aber er ist von Hamburg. Und das hier ist nicht Hamburg, oder?', { voice: 'high' });
    const c = await d.choose(['Nein, das ist es nicht.', 'Ich bringe Sie zum Steg.', 'Woher kommen Sie?']);
    if (c === 0) await d.say('Alte Dame', 'Hab ich mir gedacht. Hamburg riecht nach Kaffee und Diesel. Hier riecht es nach Seife.', { voice: 'high' });
    if (c === 2) await d.say('Alte Dame', 'Von einem Bett. Glaube ich. Ich bin aufgestanden, um jemanden abzuholen.', { voice: 'high' });
    await d.say('Alte Dame', 'Wären Sie so nett und bringen mich zum Wasser? Zu dem mit dem Boot. Ich gehe hinter Ihnen her.', { voice: 'high' });
    q.start('r1_lady');
    npc.follow = true; npc.trail = [];
    npc.anim = 'idle';
  },
};
