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
  // ================================================ Region 2: Hafenstadt bei Ebbe
  async faehrmann_r2_arrive(d, g) {
    await d.say('Fährmann', 'Die Hafenstadt. Hör mal. Die Glocken.', { voice: 'low' });
    await d.say('Fährmann', 'Hier atmet die Stadt. Ebbe, Flut, Ebbe. Aber nicht überall zugleich. Jedes Viertel für sich.', { voice: 'low' });
    const c = await d.choose(['Wer läutet die Glocken?', 'Riecht nach Regen.', 'Ich komme zurecht.']);
    if (c === 0) await d.say('Fährmann', 'Wer davorsteht. Heute du.', { voice: 'low' });
    if (c === 1) await d.say('Fährmann', 'Es regnet hier immer. Nur nicht über allem.', { voice: 'low' });
    if (c === 2) await d.say('Fährmann', 'Weiß ich. Trotzdem: Der Hafenmeister am Tor kennt jede Pfütze.', { voice: 'low' });
    g.quests.start('r2_main', true);
  },
  async hafenmeister(d, g, R) {
    const q = g.quests;
    if (q.at('r2_main', 'arrive') || !q.active('r2_main') && !q.done('r2_main')) {
      q.start('r2_main', true);
      await d.say('Hafenmeister', 'Halt. Name? Ach, egal. Namen verzollen wir nicht.', { voice: 'mid' });
      await d.say('Hafenmeister', '(Die Motte in Uniform faltet ihre Flügel enger um sich.) Sie suchen das Kartenamt, ja? Alle mit so einem Gesicht suchen das Kartenamt.');
      const c = await d.choose(['Woher wissen Sie das?', 'Ist es weit?', 'Warum sind Sie eine Motte?']);
      if (c === 0) await d.say('Hafenmeister', 'Ihre Nase zeigt nach Norden. Das Amt liegt im Norden. Sehen Sie.');
      if (c === 1) await d.say('Hafenmeister', 'Weit nicht. Nur nass. Es liegt im Fleet, auf seiner eigenen Insel. Zu Fuß kommt da niemand hin.');
      if (c === 2) await d.say('Hafenmeister', 'Wegen der Laternen. Wer im Hafen arbeitet, fliegt aufs Licht. Das ist Berufskrankheit.');
      await d.say('Hafenmeister', 'Die Stadt hat drei Viertel. Speicher, Kranhafen, Fischmarkt. Jedes hat eine Glocke. Einmal läuten: Ebbe. Noch einmal: Flut. Oder andersherum.');
      await d.say('Hafenmeister', 'Bei Ebbe sind die Kanäle Straßen. Bei Flut sind die Gassen Kanäle. Und wer in die Tinte fällt, steht wieder da, wo er trocken war. Keine Sorge.');
      await d.say('Hafenmeister', 'Ein Boot brauchen Sie. Der Papiermann am Zollkanal faltet eins. Gleich hinter dem Glockenturm.');
      q.set('r2_main', 'boat', true);
      return;
    }
    const lines = [
      'Die Schleusen öffnen nur, wenn auf beiden Seiten gleich viel Tinte steht. Das ist kein Gesetz. Das ist Physik.',
      'Unter dem Zollhaus führt ein Tunnel in den Kranhafen. Bei Flut steht er voll bis unter die Decke.',
      'Wenn Sie die Kollegin im Amt sehen: Sie soll mir den Bleistift zurückgeben. Den roten.',
      'Der große Kran? Der dreht sich nur, wenn seine Glocke schlägt. Er ist alt. Er braucht einen Grund.',
    ];
    await d.say('Hafenmeister', lines[(g.save.data.flags.hmIdx = ((g.save.data.flags.hmIdx || 0) + 1)) % lines.length]);
  },
  async bootsbauer(d, g) {
    if (g.save.data.tools.boat) {
      await d.say('Bootsbauer', 'Es hält. Papier hält mehr aus, als man denkt. Nur Feuer nicht. Und Tränen auch nicht so gut.', { voice: 'high' });
      await d.say('Bootsbauer', 'An der Slipanlage hier und an der im Kranhafen kannst du es zu Wasser lassen. Und am Anleger vom Amt. Falten kannst du es überall, wo es auf dem Trockenen liegt.', { voice: 'high' });
      return;
    }
    await d.say('Bootsbauer', '(Ein Mann aus Papier faltet an einem Werktisch. Jede Bewegung knistert.)', { voice: 'high' });
    await d.say('Bootsbauer', 'Ein Boot? Für dich? Du bist ja schwer. Du bist voller Wege.', { voice: 'high' });
    const c = await d.choose(['Geht das trotzdem?', 'Aus welchem Papier?', 'Ich kann es selbst falten.']);
    if (c === 0) await d.say('Bootsbauer', 'Alles geht. Ich nehme eine Seekarte. Die ist gewohnt, dass man auf ihr fährt.', { voice: 'high' });
    if (c === 1) await d.say('Bootsbauer', 'Elbe, Blatt 3. Da ist schon jemand gefahren, mit Bleistift. Saubere Linien.', { voice: 'high' });
    if (c === 2) await d.say('Bootsbauer', 'Sicher. Aber dann knickt es falsch, und du stehst im Fleet. Lass mich.', { voice: 'high' });
    await d.say('Bootsbauer', '(Er faltet. Einmal, zweimal, dreizehnmal. Dann ist es ein Schiff, so groß wie ein Ruderboot, und gleichzeitig passt es in deine Tasche.)', { voice: 'high' });
    g.giveTool('boat');
    await d.say('Bootsbauer', 'Es fährt nur auf Tinte, die tief genug ist. Und nur durch offene Schleusen. Die Slipanlage ist gleich hier. Probier es im Zollkanal, solange Flut ist.', { voice: 'high' });
    g.quests.set('r2_main', 'bells', true);
  },
  async klaasen(d, g) {
    const q = g.quests;
    if (q.done('r2_paper')) { await d.say('Herr Klaasen', 'Morgen Regen. Übermorgen Regen, aber freundlicher. Das ist eine gute Nachricht, wenn man sie richtig betont.', { voice: 'low' }); return; }
    if (g.save.data.flags.r2Paper) {
      await d.say('Herr Klaasen', 'Die Zeitung von morgen! Sie ist ja noch warm.', { voice: 'low' });
      await d.say('Herr Klaasen', '(Er räuspert sich und liest, mit sehr tiefer Stimme.) „Wetterbericht für Unterlid. Morgen: Regen. Übermorgen: Regen, aber freundlicher. Nachts zwischen den Wolken: ein Anker aus sieben Sternen über dem Deich.“', { voice: 'low' });
      await d.say('Herr Klaasen', 'Ein Anker! Den hat man vom Sternstein am Deich aus gesehen, früher. Gehen Sie mal hin, wenn es dunkel ist.', { voice: 'low' });
      q.finish('r2_paper', true);
      g.save.data.sand += 15;
      g.toast('Erledigt: Die Zeitung von morgen', 'Schlafsand +15. Der Sternstein liegt vor dem Stadttor am Deich.', 6);
      return;
    }
    await d.say('Herr Klaasen', '(Ein Fisch im gelben Ölzeug hält eine Zeitung. Er blättert, findet nichts und seufzt.)', { voice: 'low' });
    await d.say('Herr Klaasen', 'Ich lese den Leuten das Wetter vor. Das von heute ist aber schon passiert. Das interessiert keinen.', { voice: 'low' });
    const c = await d.choose(['Und das von morgen?', 'Woher kommt die Zeitung?', 'Ich mag das Wetter von heute.']);
    if (c === 0) await d.say('Herr Klaasen', 'Genau! Die Zeitung von morgen liegt ab Mitternacht am Kiosk im Speicherviertel. Aber ich darf da nicht hin, ich trockne aus.', { voice: 'low' });
    if (c === 1) await d.say('Herr Klaasen', 'Vom Kiosk am Speicherviertel. Die von morgen liefern sie erst nach Mitternacht. Logisch, oder?', { voice: 'low' });
    if (c === 2) await d.say('Herr Klaasen', 'Wie lieb. Trotzdem. Holen Sie mir die von morgen? Kiosk im Speicherviertel, nach Mitternacht.', { voice: 'low' });
    q.start('r2_paper');
  },
  async kollegin(d, g, R) {
    const q = g.quests, n = Object.keys(R.save.pencils || {}).length;
    if (q.done('r2_pencils')) { await d.say('Kollegin', 'Neunhundertneunundneunzig, tausend. Alle da. Sie war die Einzige, die je einen zurückgebracht hat. Und jetzt Sie.', { voice: 'high' }); return; }
    if (q.active('r2_pencils') && n >= 12) {
      await d.say('Kollegin', 'Zwölf! Und alle gespitzt. Wer macht denn so etwas.', { voice: 'high' });
      await d.say('Kollegin', 'Hier. Den hat jemand für sie hinterlegt, vor sehr langer Zeit. Für Fräulein Brandt. Ich hab ihn nie aufgemacht. Fast nie.', { voice: 'high' });
      q.finish('r2_pencils', true);
      g.takeLetter('r2l1');
      return;
    }
    if (!g.save.data.quests.r2_pencils) {
      await d.say('Kollegin', '(Eine Frau mit einem Dutt voller Bleistifte sieht nicht von ihrer Zeichnung auf.)', { voice: 'high' });
      await d.say('Kollegin', 'Sie sind neu. Und Sie haben kein Lot. Und Ihre Nase zeigt nach Norden. Sie sind Kartografin.', { voice: 'high' });
      const c = await d.choose(['Wer hat hier gearbeitet?', 'Warum ist es innen so groß?', 'Was zeichnen Sie?']);
      if (c === 0) await d.say('Kollegin', 'Fräulein Brandt. Zweite Galerie, am Fenster. Ihr Tisch ist noch da. Keiner traut sich, ihn aufzuräumen.', { voice: 'high' });
      if (c === 1) await d.say('Kollegin', 'Ein Amt ist innen immer größer. Es hat mehr Vorgänge als Platz. Die Schubladen helfen. Man zieht sie aus und steigt drauf.', { voice: 'high' });
      if (c === 2) await d.say('Kollegin', 'Die Elbe. Seit dreißig Jahren. Sie bewegt sich immer, wenn ich nicht hinsehe.', { voice: 'high' });
      await d.say('Kollegin', 'Fräulein Brandts Tisch ist oben. Die Schubladen an der Westwand lassen sich ausziehen. Steigen Sie. Und falls Sie Bleistifte finden: Mir fehlen zwölf. Von tausend.', { voice: 'high' });
      q.set('r2_main', 'desk', true);
      q.start('r2_pencils');
      return;
    }
    await d.say('Kollegin', n ? `${n} von zwölf. Ich zähle mit. Ich zähle immer mit.` : 'Zwölf Bleistifte. In der Stadt verstreut. Manche liegen in den Kanälen, wenn die Tinte weg ist.', { voice: 'high' });
  },
  async radiererin(d, g, R) {
    const S = g.save.data;
    if (S.decisions.r2) { await d.say('Radiererin', S.decisions.r2 === 'keep' ? 'Du hast ihn behalten. Das ist mutig. Oder dumm. Ich weiß das nie so genau.' : 'Siehst du? Jetzt ist es leichter. Ich gehe jetzt. Ich hab noch viel zu tun.', { voice: 'high' }); return; }
    const D = R.decision;
    await d.say('Radiererin', '(Ein Mädchen im gelben Regenmantel sitzt auf dem Container und baumelt mit den Beinen. Sie hält einen Radiergummi, so groß wie ein Brotlaib.)', { voice: 'high' });
    await d.say('Radiererin', 'Den hier mag keiner. Er ist schwer. Er knarrt, wenn der Kran sich dreht.', { voice: 'high' });
    await d.say('Radiererin', `(Durch einen Spalt im Container siehst du: ${D.scene})`, { voice: 'high' });
    const a = await d.choose(['Wer bist du?', 'Was ist das?', 'Warum radierst du?']);
    if (a === 0) await d.say('Radiererin', 'Ich mache sauber. Manche Sachen gehören nicht auf eine Karte.', { voice: 'high' });
    if (a === 1) await d.say('Radiererin', '„Der Streit mit dem Vater.“ Steht drauf. In ihrer Schrift.', { voice: 'high' });
    if (a === 2) await d.say('Radiererin', 'Weil es wehtut. Wenn es weg ist, tut es nicht mehr weh. Ist doch klar.', { voice: 'high' });
    await d.say('', 'Diese Entscheidung verändert das Ende der Geschichte. Beide Wege sind gleich viel wert. Es gibt kein Richtig und kein Falsch.', { voice: 'low' });
    const c = await d.choose(['Behalten. Ich kartiere ihn, mit allem, was dazugehört.', 'Loslassen. Radier ihn aus.']);
    if (c === 0) {
      await d.say('Radiererin', 'Hm. Na gut. Dann trag ihn. Er ist deiner jetzt. Und ihrer.', { voice: 'high' });
      g.decide('r2', 'keep');
    } else {
      await d.say('Radiererin', 'Gut. Halt still.', { voice: 'high' });
      g.decide('r2', 'release');
      await d.say('Radiererin', 'Fertig. Siehst du, ganz leicht. Zum Dank: Im Speicherviertel, beim Glockenturm, war eine graue Mauer. Die ist jetzt auch weg.', { voice: 'high' });
    }
    g.quests.set('r2_main', 'memory', true);
  },
  async dame_r2(d, g, R, npc) {
    const q = g.quests;
    if (q.active('r2_lady')) { await d.say('Alte Dame', 'Ich folge Ihnen. Die Pfützen sind tiefer als sie aussehen, nicht wahr?', { voice: 'high' }); return; }
    if (q.done('r2_lady')) return;
    await d.say('Alte Dame', 'Sie schon wieder! Oder ich? Ich verlaufe mich in jeder Stadt.', { voice: 'high' });
    await d.say('Alte Dame', 'Diesmal ist es aber Hamburg. Sehen Sie die Speicher? Und die Kräne. Ich hab hier gearbeitet. Glaube ich.', { voice: 'high' });
    const c = await d.choose(['Wo haben Sie gearbeitet?', 'Ich bringe Sie zum Steg.', 'Woher kennen Sie die Kräne?']);
    if (c === 0) await d.say('Alte Dame', 'Im Kartenamt. Zweite Galerie. Man sah aufs Wasser, und das Wasser sah zurück.', { voice: 'high' });
    if (c === 2) await d.say('Alte Dame', 'Unter einem habe ich mal sehr lange gestanden. Im Regen. Ich weiß nicht mehr, warum. Es war schön.', { voice: 'high' });
    await d.say('Alte Dame', 'Gehen Sie vor. Zum Steg, vor dem Tor. Ich komme nach.', { voice: 'high' });
    q.start('r2_lady');
    npc.follow = true; npc.trail = [];
  },
};
