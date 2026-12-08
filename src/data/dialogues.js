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

  // ================================================================ Region 3: Der Tanzwald
  async faehrmann_r3_arrive(d, g) {
    await d.say('Fährmann', 'Der Tanzwald. Hörst du? Irgendwo spielt eine Spieluhr.', { voice: 'low' });
    await d.say('Fährmann', 'Hier bewegt sich alles im Takt. Die Bäume, die Dielen, sogar das Moor. Und wenn die Musik Luft holt, halten alle still.', { voice: 'low' });
    const c = await d.choose(['Ich kann nicht tanzen.', 'Wer spielt die Musik?', 'Ist das gefährlich?']);
    if (c === 0) await d.say('Fährmann', 'Musst du auch nicht. Nur zählen. Eins, zwei, drei.', { voice: 'low' });
    if (c === 1) await d.say('Fährmann', 'Früher eine ganze Kapelle. Heute nur noch der Dirigent. Die anderen haben sich verlaufen.', { voice: 'low' });
    if (c === 2) await d.say('Fährmann', 'Wer aus dem Takt kommt, wird nass. Mehr nicht. Die Lichtung ist geradeaus, die Allee hoch.', { voice: 'low' });
    g.quests.start('r3_main', true);
  },
  async dirigent(d, g, R) {
    const q = g.quests;
    if (q.at('r3_main', 'arrive')) {
      await d.say('Dirigent', '(Eine Eule im Frack steht auf dem Pult und dirigiert eine Kapelle, die nicht da ist.)', { voice: 'low' });
      await d.say('Dirigent', 'Pst. Wir sind mitten im zweiten Satz. Ach. Es ist ja keiner da, der stören könnte.', { voice: 'low' });
      const c = await d.choose(['Wo ist Ihre Kapelle?', 'Was ist das für ein Lied?', 'Warum tanzt der Wald?']);
      if (c === 0) await d.say('Dirigent', 'Verstreut. Die Grille sitzt unter Glas, weil sie zu schön gespielt hat. Die Bassistin übt im Moor, weil es dort so schön dumpf klingt. Und der Specht klopft an einen Baum, der nicht antwortet.', { voice: 'low' });
      if (c === 1) await d.say('Dirigent', 'Der Hallig-Walzer. Ein Seemann hat ihn bestellt, vor langer Zeit. Er wollte, dass er nicht zu schnell ist. Seine Tänzerin tanzte nicht gern schnell.', { voice: 'low' });
      if (c === 2) await d.say('Dirigent', 'Weil Musik spielt. Was soll er sonst tun? Jedes Ding hier gehört zu einem Schlag: eins, zwei oder drei. Auf seinem Schlag weicht es aus.', { voice: 'low' });
      await d.say('Dirigent', 'Nach vier Takten holt die Musik einen Takt lang Luft. Dann steht alles still. Merken Sie sich das.', { voice: 'low' });
      await d.say('Dirigent', 'Ohne Kapelle bekommen Sie hier nichts zum Tanzen. Und Sie wollen doch tanzen, man sieht es an Ihren Schultern.', { voice: 'low' });
      await d.say('Dirigent', 'Die Mauerblume an der alten Mauer hat meine Stimmgabel. Sie ist schüchtern. Bitten Sie sie um einen Tanz. Aber nicht, solange die Musik spielt, da läuft sie weg.', { voice: 'low' });
      q.set('r3_main', 'flower', true);
      return;
    }
    const n = R.bandCount();
    if (n >= 3) {
      await d.say('Dirigent', '(Er klopft mit dem Taktstock auf das Pult. Alle drei sehen ihn an.) Meine Damen, mein Herr. Der Hallig-Walzer. Nicht zu schnell.', { voice: 'low' });
      if (!R.save.surveyed.mammut) await d.say('Dirigent', 'Sie wollten noch auf den Mammutbaum, nicht wahr? Von oben sieht man, wohin die Leuchter zeigen.', { voice: 'low' });
      else await d.say('Dirigent', 'Über dem See tanzen jetzt die Kronleuchter. Sie führen zum Pavillon. Gehen Sie. Wir spielen, solange Sie tanzen.', { voice: 'low' });
      return;
    }
    const lines = {
      flower: 'Die Mauerblume. Ostseite der Lichtung. Warten Sie auf die Pause.',
      cricket: 'Mit der Stimmgabel bekommen Sie jedes Glas zum Singen. Die Grille sitzt am Cafétisch im Norden.',
      moor: 'Hören Sie die Geige? Jetzt tanzen draußen im Moor die Seerosen. Achten Sie auf die Punkte. Eins, zwei, drei.',
      tree: 'Der Specht klopft am Mammutbaum. Der Kontrabass weckt den Spiralweg. Gehen Sie mit dem Takt hinauf, nicht gegen ihn.',
      survey: 'Ganz oben in der Krone sehen Sie den ganzen Wald. Das oberste Stück ist nur auf der Eins draußen. Halten Sie es fest.',
    };
    const step = q.current('r3_main')?.id;
    await d.say('Dirigent', lines[step] || 'Eins, zwei, drei. Eins, zwei, drei. Sehen Sie, schon besser.', { voice: 'low' });
  },
  async mauerblume(d, g, R) {
    if (g.save.data.tools.fork) {
      const lines = ['Danke für den Tanz. Ich habe nur zweimal hingeschaut, ob jemand guckt.', 'Die Stimmgabel klingt am schönsten, wenn alles still ist.', 'Ich bleibe an der Mauer. Aber jetzt, weil ich will.'];
      await d.say('Mauerblume', lines[(g.save.data.flags.mbIdx = ((g.save.data.flags.mbIdx || 0) + 1)) % lines.length], { voice: 'high' });
      return;
    }
    await d.say('Mauerblume', '(Die Blume an der Mauer erschrickt, kann aber nicht weg. Die Musik steht still.)', { voice: 'high' });
    await d.say('Mauerblume', 'Oh. Du hast gewartet, bis keiner spielt. Das ist gemein. Und nett.', { voice: 'high' });
    const c = await d.choose(['Darf ich bitten?', 'Warum versteckst du dich?', 'Du hast eine Stimmgabel?']);
    if (c === 1) await d.say('Mauerblume', 'Weil alle tanzen und ich an der Mauer festgewachsen bin. Wenn man mich ansieht, werde ich rot. Bis in die Wurzeln.', { voice: 'high' });
    if (c === 2) await d.say('Mauerblume', 'Der Dirigent hat sie mir geliehen, damit ich den richtigen Ton finde. Ich habe noch nie einen Ton gesungen.', { voice: 'high' });
    if (c !== 0) await d.say('', '(Du streckst ihr die Hand hin.)', { voice: 'low' });
    await d.say('Mauerblume', 'Nur einmal herum. Und du schaust auf deine Füße, nicht auf mich.', { voice: 'high' });
    await d.say('', '(Sie legt ein Blatt in deine Hand. Ihr dreht euch einmal, langsam, auf der Stelle. Sie wird rot. Dann lacht sie.)', { voice: 'low' });
    await d.say('Mauerblume', 'Hier. Die Stimmgabel. Wenn du sie anschlägst, bleibt alles, was tanzt, kurz stehen und hört zu. Und Glas singt, bis es springt.', { voice: 'high' });
    g.giveTool('fork');
    g.quests.set('r3_main', 'cricket', true);
  },
  async grille(d, g, R) {
    const S = R.save.band;
    if (S.cricket) { await d.say('Geigen-Grille', ['Endlich Luft unter dem Bogen.', 'Die Geige ist kleiner als ich, aber lauter.', 'Wenn der Specht kommt, spielen wir den zweiten Teil.'][Math.floor(Math.random() * 3)], { voice: 'high' }); return; }
    await d.say('Geigen-Grille', '(Die Grille schüttelt Glassplitter aus den Fühlern und richtet ihre Geige.)', { voice: 'high' });
    await d.say('Geigen-Grille', 'Jemand hat mich unter Glas gestellt, weil ich zu schön gespielt habe. Man wollte mich aufheben. Für später.', { voice: 'high' });
    const c = await d.choose(['Spielst du wieder mit?', 'Wer hat das getan?', 'Du bist winzig.']);
    if (c === 1) await d.say('Geigen-Grille', 'Ein Mädchen. Sie hat mich angeschaut, als wäre ich ein Andenken. Dann hat sie die Glocke vergessen.', { voice: 'high' });
    if (c === 2) await d.say('Geigen-Grille', 'Unter Glas wird man klein. Im Orchester wachse ich wieder.', { voice: 'high' });
    await d.say('Geigen-Grille', 'Natürlich spiele ich mit. Sag dem Moor, es soll sich festhalten.', { voice: 'high' });
    R.joinBand('cricket');
  },
  async eule(d, g, R) {
    if (R.save.band.owl) { await d.say('Kontrabass-Eule', 'Bumm. (Pause.) Bumm. Mehr braucht ein Walzer nicht von mir.', { voice: 'low' }); return; }
    await d.say('Kontrabass-Eule', '(Eine Eule umarmt einen Kontrabass, größer als sie selbst. Sie zupft eine Saite. Das Moor antwortet mit Blasen.)', { voice: 'low' });
    await d.say('Kontrabass-Eule', 'Im Moor klingt der Bass so schön dumpf. Und keiner beschwert sich.', { voice: 'low' });
    const c = await d.choose(['Der Dirigent wartet.', 'Wie bist du hergekommen?', 'Spiel was.']);
    if (c === 1) await d.say('Kontrabass-Eule', 'Über die Seerosen. Im Takt, wie alle. Zurück geht es auf der anderen Bahn, die Zahlen steigen ja nur in eine Richtung.', { voice: 'low' });
    if (c === 2) await d.say('Kontrabass-Eule', '(Sie zupft drei Töne. Irgendwo im Osten knarrt ein sehr großer Baum.)', { voice: 'low' });
    await d.say('Kontrabass-Eule', 'Wartet er? Er wartet immer. Na gut. Ich fliege. Den Bass trage ich, der Bass trägt mich.', { voice: 'low' });
    R.joinBand('owl');
  },
  async specht(d, g, R) {
    if (R.save.band.woodpecker) { await d.say('Trommel-Specht', 'Zwei, drei! Zwei, drei! Die Eins macht der Bass. Ich bin für das Dazwischen zuständig.', { voice: 'mid' }); return; }
    await d.say('Trommel-Specht', '(Ein Specht mit Trommel hackt gegen den Stamm. Tock. Tock-tock. Tock. Völlig aus dem Takt.)', { voice: 'mid' });
    await d.say('Trommel-Specht', 'Der Baum antwortet nicht! Ich klopfe seit Jahren. Er ist so groß und so still.', { voice: 'mid' });
    const c = await d.choose(['Vielleicht klopfst du zu schnell.', 'Die Kapelle braucht dich.', 'Was soll er antworten?']);
    if (c === 0) await d.say('Trommel-Specht', 'Zu schnell? Ich? (Er hält inne.) Hm. Bäume sind langsam. Vielleicht hört er erst nächstes Jahr.', { voice: 'mid' });
    if (c === 2) await d.say('Trommel-Specht', 'Irgendwas. Tock. Dass er mich gehört hat.', { voice: 'mid' });
    await d.say('Trommel-Specht', 'Die Kapelle? Alle wieder da? Dann trommle ich lieber für die. Die antworten wenigstens.', { voice: 'mid' });
    R.joinBand('woodpecker');
  },
  async schuhe(d, g, R) {
    const q = g.quests, n = Object.keys(R.save.clues || {}).length;
    if (q.done('r3_shoes')) { await d.say('', '(Die Schuhe tanzen ruhig ihren Grundschritt. Einer tippt zweimal auf, als würde er auf jemanden warten, der sich verspätet.)', { voice: 'mid' }); return; }
    if (q.active('r3_shoes') && n >= 3) {
      await d.say('', '(Du legst die Mütze, die Pfeife und die Ansichtskarte vor die Schuhe. Sie stehen ganz still. Dann tippt der linke dreimal auf die Karte.)', { voice: 'mid' });
      await d.say('', '(Ein Seemann. Einer, der auf einer flachen Insel ein Feuer anzündet. Einer, der nervös war, als er tanzen sollte.)', { voice: 'mid' });
      await d.say('', '(Im rechten Schuh steckt ein gefalteter Zettel, als hätte er ihn dort vergessen. Oder versteckt, damit nur sie ihn findet.)', { voice: 'mid' });
      q.finish('r3_shoes', true);
      g.takeLetter('r3l1');
      return;
    }
    if (q.active('r3_shoes')) { await d.say('', n ? `(Die Schuhe tappen ${n}-mal auf. Dann warten sie.)` : '(Die Schuhe drehen sich zum See, zum Mammutbaum und zum Moor. Dann tappen sie ungeduldig.)', { voice: 'mid' }); return; }
    await d.say('', '(Ein Paar Tanzschuhe tanzt allein. Schwarz, frisch geputzt, mit Schnürsenkeln aus Tauwerk. Als du näher kommst, bleiben sie stehen und zeigen mit den Spitzen auf dich.)', { voice: 'mid' });
    const c = await d.choose(['Wem gehört ihr?', 'Soll ich jemanden suchen?', 'Ihr tanzt gut.']);
    if (c === 2) await d.say('', '(Der rechte Schuh tritt dem linken auf die Spitze. Sie hören kurz auf. Dann tanzen sie weiter, etwas stolz.)', { voice: 'mid' });
    await d.say('', '(Die Schuhe tappen: einmal zum See. Einmal zum Mammutbaum. Einmal zum Moor. Dann zeigen sie auf sich selbst und warten.)', { voice: 'mid' });
    q.start('r3_shoes');
  },
  async kerze(d, g, R) {
    const q = g.quests, S = R.save;
    if (S.candle === 'out') return;
    if (q.active('r3_candle') && S.candle !== 'carried') {
      await d.say('Kerze', 'Nimmst du mich jetzt mit? Vorsichtig, ich tropfe.', { voice: 'high' });
      g.carryCandle(R);
      return;
    }
    await d.say('Kerze', '(Auf einem heruntergefallenen Kronleuchter brennt noch eine einzige Kerze. Sie hat ein sehr müdes Gesicht.)', { voice: 'high' });
    await d.say('Kerze', 'Ich brenne seit dem letzten Ball. Alle sind gegangen. Ich habe vergessen, wie man ausgeht.', { voice: 'high' });
    const c = await d.choose(['Soll ich dich auspusten?', 'Warum gehst du nicht einfach aus?', 'Wo willst du hin?']);
    if (c === 0) await d.say('Kerze', 'Bloß nicht. Ausgepustet werden ist, wie wenn jemand mitten im Satz geht.', { voice: 'high' });
    if (c === 1) await d.say('Kerze', 'Weil der Abend nicht zu Ende gegangen ist. Er hat einfach aufgehört.', { voice: 'high' });
    await d.say('Kerze', 'Bring mich dorthin, wo ein Abend gut geendet hat. Draußen im Pavillon auf dem See. Aber erst, wenn dort jemand getanzt hat.', { voice: 'high' });
    q.start('r3_candle');
    g.carryCandle(R);
  },
  async kerze_tisch(d, g, R) {
    if (!R.save.waltz) { await d.say('Kerze', 'Noch nicht. Hier hat noch niemand getanzt. Ich warte in deiner Hand.', { voice: 'high' }); return; }
    g.dropCarry(true);
    R.save.candle = 'out';
    await d.say('Kerze', '(Du stellst die Kerze auf den Tisch. Sie sieht sich um, zum leeren Parkett, zu den Leuchtern über dem See.)', { voice: 'high' });
    await d.say('Kerze', 'Hier war es schön. Das reicht. (Sie gähnt.) Gute Nacht.', { voice: 'high' });
    await d.say('', '(Ein dünner Faden Rauch. Unter dem Wachs liegt ein Brief, ganz flach gedrückt.)', { voice: 'low' });
    g.quests.finish('r3_candle', true);
    g.takeLetter('r3l2');
    g.save.data.sand += 10;
  },
  async dame_r3(d, g, R, npc) {
    const q = g.quests;
    if (q.active('r3_lady')) { await d.say('Alte Dame', 'Nicht so schnell. Ich bin keine zwanzig mehr. Obwohl ich heute Abend fast so tanze.', { voice: 'high' }); return; }
    if (q.done('r3_lady')) return;
    await d.say('Alte Dame', 'Da sind Sie ja. Ich warte auf den letzten Bus. Er hat Verspätung, glaube ich. Seit ungefähr sechzig Jahren.', { voice: 'high' });
    const c = await d.choose(['Hier fährt kein Bus.', 'Wohin wollen Sie?', 'Haben Sie hier getanzt?']);
    if (c === 0) await d.say('Alte Dame', 'Doch, doch. Vom Steg aus. Dort hat er mich abgeholt, nach dem Ball. Mit einem Boot. Ein Bus war das nicht, da haben Sie recht.', { voice: 'high' });
    if (c === 1) await d.say('Alte Dame', 'Nach Hause. Wo das ist, weiß ich nicht mehr so genau. Aber der Steg weiß es.', { voice: 'high' });
    if (c === 2) await d.say('Alte Dame', 'Einmal. Er ist mir auf den Fuß getreten. Zweimal. Ich habe so gelacht, dass die Kapelle aufgehört hat.', { voice: 'high' });
    await d.say('Alte Dame', 'Bringen Sie mich zum Steg? Langsam, bitte. Im Dreivierteltakt, wenn es geht.', { voice: 'high' });
    q.start('r3_lady');
    npc.follow = true; npc.trail = [];
  },

  // ------------------------------------------------ Region 4: Die Papierwüste
  async faehrmann_r4_arrive(d, g) {
    await d.say('Fährmann', 'Die Papierwüste. Pass auf, wo du hintrittst. Hier ist alles schon einmal gezeichnet worden.', { voice: 'low' });
    await d.say('Fährmann', 'Die Wüste ist eine Karte. Wer hier etwas stempelt, dem glaubt sie es.', { voice: 'low' });
    const c = await d.choose(['Wer hat sie gezeichnet?', 'Warum ist es so hell?', 'Was soll ich hier?']);
    if (c === 0) await d.say('Fährmann', 'Jemand, der ihr ganzes Arbeitsleben lang Küsten nachgezogen hat. Mit einer sehr ruhigen Hand.', { voice: 'low' });
    if (c === 1) await d.say('Fährmann', 'Papier wirft das Licht zurück. Und es ist Mittag. Hier ist immer Mittag. Mittagspause gab es nie.', { voice: 'low' });
    if (c === 2) await d.say('Fährmann', 'Am Lager hinter den Dünen wartet ein Landvermesser. Er wartet schon lange. Er wartet gern.', { voice: 'low' });
    g.quests.start('r4_main', true);
  },
  async geist(d, g, R) {
    const q = g.quests;
    if (q.at('r4_main', 'arrive') || !g.save.data.tools.stamp) {
      await d.say('Landvermesser', '(Ein Mann aus Nebel und Messing. Er hält eine rot-weiße Messlatte und zählt leise. Als er dich sieht, hört er bei 213 auf.)', { voice: 'low' });
      await d.say('Landvermesser', 'Ah. Die Kartografin. Ich habe die Wüste fertig vermessen, aber keiner hat sie gezeichnet. Also hat sie sich selbst gezeichnet. Schlampig.', { voice: 'low' });
      const c = await d.choose(['Wer bist du?', 'Was ist hier passiert?', 'Kann ich helfen?']);
      if (c === 0) await d.say('Landvermesser', 'Einer, der Linien gezogen hat, bis er selbst eine wurde. Man nennt mich nicht mehr. Man vermisst mich.', { voice: 'low' });
      if (c === 1) await d.say('Landvermesser', 'Die Karte ist hier wörtlich genommen worden. Was auf ihr steht, steht auch hier. Was fehlt, fehlt.', { voice: 'low' });
      if (c === 2) await d.say('Landvermesser', 'Deshalb bist du hier. Ich kann nur messen. Du kannst drucken.', { voice: 'low' });
      await d.say('Landvermesser', 'Nimm meinen Stempelsatz. Brücke, Treppe, Laterne. Wo ein Rahmen aus Tinte im Boden ist, entsteht, was du stempelst.', { voice: 'low' });
      g.giveTool('stamp');
      q.set('r4_main', 'geist', true);
      await d.say('Landvermesser', 'Mein Zelt ist dunkel. Vor dem Eingang liegt eine Druckstelle. Zeig mir, dass du es kannst. Tab für den Stempelsatz, dann F.', { voice: 'low' });
      return;
    }
    if (q.at('r4_main', 'geist')) { await d.say('Landvermesser', 'Die Druckstelle vor dem Zelt. Eine Laterne, bitte. Ich sehe so schlecht, seit ich durchsichtig bin.', { voice: 'low' }); return; }
    if (q.at('r4_main', 'tower') || q.at('r4_main', 'read')) { await d.say('Landvermesser', 'Der Atlas-Turm, westlich. Auf den Bücherstapel daneben kommst du über die Stufen. Von dort fehlt nur eine Treppe. Oben liest man den Wind.', { voice: 'low' }); return; }
    if (q.at('r4_main', 'bridge')) {
      await d.say('Landvermesser', 'Die Wüste ist eine Karte. Buchstaben von West nach Ost, A bis H. Zahlen von Nord nach Süd, eins bis acht. Je fünfzig Schritte.', { voice: 'low' });
      await d.say('Landvermesser', 'Der Wind diktiert die Stelle in den Sand. Wer falsch stempelt, bekommt Konfetti. Tinte gibt es bei mir im Fass und an jedem Feuer.', { voice: 'low' });
      return;
    }
    const lines = ['Zweihundertvierzehn. Zweihundertfünfzehn. Entschuldige. Ich zähle, damit ich nicht verschwinde.', 'Eine gute Karte lügt nur an einer Stelle. Und zwar mit Absicht.', 'Wenn du Tinte brauchst: das Fass. Es wird nie leer. Ich habe es so eingezeichnet.'];
    await d.say('Landvermesser', lines[(g.save.data.flags.geistIdx = ((g.save.data.flags.geistIdx || 0) + 1)) % lines.length], { voice: 'low' });
  },
  async geist_lantern(d, g) {
    await d.say('Landvermesser', '(Die Laterne leuchtet ins Zelt. Der Geist wird einen Moment lang fast fest.)', { voice: 'low' });
    await d.say('Landvermesser', 'Sauber gedruckt. Im Zelt liegt mein Feldbuch, falls du es willst. Ich brauche es nicht mehr, ich bin es.', { voice: 'low' });
    await d.say('Landvermesser', 'Jetzt der Wind. Er schreibt dir, wo die Brücke über den Canyon hingehört. Aber lesen kann man ihn nur von oben. Geh auf den Atlas-Turm, westlich von hier.', { voice: 'low' });
    await d.say('Landvermesser', 'Jeder Abdruck kostet einen Tropfen. Das Fass hier füllt dich auf, und jedes Feuer auch. Abwaschen gibt die Tinte zurück.', { voice: 'low' });
    g.quests.set('r4_main', 'tower', true);
  },
  async fehlerteufel(d, g, R) {
    const q = g.quests, n = Object.keys(R.save.errata || {}).length;
    if (q.done('r4_errata')) { await d.say('Fehlerteufel', 'Ich habe einen neuen Fehler gemacht. Aber ich verrate nicht, wo. (Er hat ihn auf seinen eigenen Arm geschrieben.)', { voice: 'high' }); return; }
    if (n >= 5) {
      await d.say('Fehlerteufel', 'Alle fünf?! Sogar den Schatten? Den hat noch nie jemand gefunden. Die meisten schauen nur auf ihre Füße.', { voice: 'high' });
      await d.say('Fehlerteufel', 'Na gut. Gewettet ist gewettet. Hier, das lag in meinem Setzkasten. Ein Brief. Ohne einen einzigen Fehler. Langweilig.', { voice: 'high' });
      q.finish('r4_errata', true);
      g.save.data.sand += 12;
      g.toast('Erledigt: Fünf Druckfehler', 'Schlafsand +12', 5);
      g.takeLetter('r4l2');
      return;
    }
    if (q.active('r4_errata')) { await d.say('Fehlerteufel', n ? `${n} von fünf. Hihi. Die anderen sind viel besser versteckt. Einer ist so groß, dass ihn keiner sieht.` : 'Noch keinen? Einer steht direkt an deinem Weg. Mit Buchstaben drauf. Hihi.', { voice: 'high' }); return; }
    await d.say('Fehlerteufel', '(Ein kleiner roter Teufel sitzt in einem Setzkasten zwischen den Bleilettern. Sein Schwanz ist ein Bleistift.)', { voice: 'high' });
    await d.say('Fehlerteufel', 'Ich bin der Fehlerteufel. Ich wohne in jedem Buch und in jeder Karte. Wenn jemand korrekturliest, verstecke ich mich im Komma.', { voice: 'high' });
    const c = await d.choose(['Du machst die Fehler?', 'Wetten, dass ich sie finde?', 'Fehler sind nicht schlimm.']);
    if (c === 0) await d.say('Fehlerteufel', 'Nicht alle. Manche macht man selbst. Die schönsten sogar.', { voice: 'high' });
    if (c === 2) await d.say('Fehlerteufel', 'Das sagt ihr immer. Und dann sucht ihr sie doch. Hihi.', { voice: 'high' });
    await d.say('Fehlerteufel', 'Fünf Fehler habe ich in die Wüste gesetzt. Findest du alle, kriegst du was. Findest du sie nicht, gehört mir dein Komma.', { voice: 'high' });
    q.start('r4_errata');
  },
  async druckerin(d, g, R) {
    const q = g.quests;
    if (R.save.chart) { await d.say('Druckerin', 'Die Auflage ist raus. Mit Insel. Im Amt wird es keiner merken. Und der, für den sie ist, merkt es sofort.', { voice: 'mid' }); return; }
    if (g.save.data.met.druckerin) { await d.say('Druckerin', 'Die leere Stelle auf dem Meer. Stempel hinein, was dort hingehört. Etwas, das man nachts von See aus sieht.', { voice: 'mid' }); return; }
    await d.say('Druckerin', '(Eine Frau mit Augenschirm und schwarzen Händen schaut von der Presse auf. Auf dem Boden liegt eine riesige Seekarte im Druckbett.)', { voice: 'mid' });
    await d.say('Druckerin', 'Ilses erste Seekarte. Elbmündung, Wattenmeer, alle Tiefen eingetragen. Wir drucken sie seit Jahren. Und jedes Mal fehlt etwas.', { voice: 'mid' });
    const c = await d.choose(['Was fehlt?', 'Wer ist Ilse?', 'Kann ich helfen?']);
    if (c === 0) await d.say('Druckerin', 'Eine Insel. Vor Cuxhaven. Im Original war sie da. Winzig. Mit etwas darauf, das leuchtet.', { voice: 'mid' });
    if (c === 1) await d.say('Druckerin', 'Die Kartografin vom Seekartenamt. Sie hat jede Küste so gezeichnet, wie sie ist. Bis auf eine Stelle.', { voice: 'mid' });
    if (c === 2) await d.say('Druckerin', 'Du hast einen Stempelsatz. Dann weißt du ja, wie man etwas auf eine Karte bringt, das es nicht gibt.', { voice: 'mid' });
    await d.say('Druckerin', 'Auf dem Meer der Karte ist ein Rahmen. Brücke und Treppe gehen da nicht. Stempel, was eine Insel braucht, damit man sie im Dunkeln findet.', { voice: 'mid' });
  },
  async kamel(d, g, R, npc) {
    const q = g.quests;
    if (R.save.camel === 'home') { await d.say('', '(Das Kamel trinkt Tinte. Auf seinem Rücken sind die Höhenlinien wieder ganz dunkel.)', { voice: 'low' }); return; }
    if (npc.follow) { await d.say('', '(Das Kamel raschelt. Es wird dünn. Schatten wäre gut.)', { voice: 'low' }); return; }
    if (q.active('r4_camel')) {
      if (R.save.prints?.abkuerzung !== 'bridge') { await d.say('', '(Das Kamel schaut zum Treibsand. Ohne Brücke geht es nicht los. Die Oase muss man erst anders erreichen.)', { voice: 'low' }); return; }
      await d.say('', '(Das Kamel hat sich wieder zusammengefaltet. Es stupst dich an. Noch einmal?)', { voice: 'low' });
      npc.follow = true; npc.trail = []; R.camelState.fold = Math.max(R.camelState.fold, 0.8);
      return;
    }
    await d.say('', '(Ein Kamel aus gefalteten Landkarten. Auf seinem Höcker ist ein Gebirge eingezeichnet, auf seinem Hals ein Fluss.)', { voice: 'low' });
    await d.say('', '(Es sieht nach Nordosten, wo hinter dem Treibsand Palmen stehen. Dann schaut es dich an. Die Ränder seiner Ohren sind schon ganz blass.)', { voice: 'low' });
    const c = await d.choose(['Willst du zur Oase?', 'Du verblasst ja.', 'Komm mit.']);
    if (c === 0) await d.say('', '(Es nickt so heftig, dass ein Kartenblatt am Hals knistert.)', { voice: 'low' });
    if (c === 1) await d.say('', '(Es stellt sich in deinen Schatten. Das hilft ein bisschen.)', { voice: 'low' });
    await d.say('', '(Über den Treibsand kommt es nicht ohne Brücke. Und in der Sonne hält es nicht lange. Schatten gibt es unter den Papierschirmen am Canyon und unter den Palmen.)', { voice: 'low' });
    q.start('r4_camel');
    if (g.save.data.regions.r4?.prints?.abkuerzung === 'bridge') { npc.follow = true; npc.trail = []; }
    else await d.say('', '(Es legt sich wieder hin. Erst wenn es eine Brücke über den Treibsand gibt, geht es los.)', { voice: 'low' });
  },
  async dame_r4(d, g, R, npc) {
    const q = g.quests;
    if (q.active('r4_lady')) { await d.say('Alte Dame', 'Die Post macht um sechs zu. Oder war das früher? Früher war alles früher.', { voice: 'high' }); return; }
    if (q.done('r4_lady')) return;
    await d.say('Alte Dame', 'Ach, Sie schickt der Himmel. Ich muss einen Brief zur Post bringen. Die Post ist am Steg. Glaube ich.', { voice: 'high' });
    const c = await d.choose(['An wen ist der Brief?', 'Hier gibt es keine Post.', 'Ich bringe Sie hin.']);
    if (c === 0) await d.say('Alte Dame', 'An einen Seemann. Die Adresse ist ein Schiff, das ist das Schwierige. Schiffe ziehen immer um.', { voice: 'high' });
    if (c === 1) await d.say('Alte Dame', 'Dann eben zum Fährmann. Der nimmt alles mit. Sogar mich.', { voice: 'high' });
    await d.say('Alte Dame', 'Über die Brücke? Gut. Ich gehe nicht gern über Brücken, die gestern noch nicht da waren. Aber heute schon.', { voice: 'high' });
    q.start('r4_lady');
    npc.follow = true; npc.trail = [];
  },

  // ================================================================ Region 5: Das Haus am Deich
  async faehrmann_r5_arrive(d, g) {
    await d.say('Fährmann', 'Das Haus am Deich. Die Zimmer haben sich ein bisschen voneinander entfernt. Wie Leute, die zu lange in einem Haus gewohnt haben.', { voice: 'low' });
    await d.say('Fährmann', 'Hier ist jede Tür eine Jahreszeit. Geh durch eine, und das ganze Haus geht mit.', { voice: 'low' });
    const c = await d.choose(['Wer hat hier gewohnt?', 'Warum dreht sich der Hahn so?', 'Wohin zuerst?']);
    if (c === 0) await d.say('Fährmann', 'Eine Frau mit einem Kind. Und einer, der oft weg war. Ich kenne ihn nicht. Glaube ich.', { voice: 'low' });
    if (c === 1) await d.say('Fährmann', 'Er sucht den Wind. Er findet ihn immer, aber er sagt es keinem. Frag ihn. Er wohnt oben auf der Hauswand.', { voice: 'low' });
    if (c === 2) await d.say('Fährmann', 'Zum Wetterhahn. Westlich vom Steg steht die Vorderwand vom Haus. Hinten führt eine Leiter hinauf.', { voice: 'low' });
    g.quests.start('r5_main', true);
  },
  async wetterhahn(d, g, R) {
    const q = g.quests;
    if (g.save.data.tools.sail) {
      const id = R.seasons.id;
      await d.say('Wetterhahn', { fruehling: 'Südwind, lau, mit Regen drin. Gut für Ranken. Schlecht für Frisuren.', sommer: 'Kaum Wind. Ich steh hier rum wie ein Huhn. Peinlich.', herbst: 'Westwind! Endlich! Spring irgendwo runter, er trägt dich nach Osten bis ans Ende der Karte.', winter: 'Nordwind. Mir frieren die Federn fest. Die eine, die ich noch habe.' }[id] || 'Wind.', { voice: 'high' });
      return;
    }
    await d.say('Wetterhahn', '(Ein Hahn aus Blech auf einem Pfeil. Er quietscht, dreht sich zu dir und bleibt stehen, obwohl der Wind weiterweht.)', { voice: 'high' });
    await d.say('Wetterhahn', 'Endlich jemand, der nicht nur unten vorbeiläuft. Hundert Jahre zeige ich, woher der Wind kommt, und keiner fragt, wohin er geht.', { voice: 'high' });
    const c = await d.choose(['Wohin geht er denn?', 'Ich suche die Küche.', 'Du hast nur noch eine Feder.']);
    if (c === 0) await d.say('Wetterhahn', 'Überallhin. Man muss sich nur hineinlegen. Mit einer Karte geht das besonders gut. Karten wollen sowieso immer irgendwohin.', { voice: 'high' });
    if (c === 1) await d.say('Wetterhahn', 'Die Küche ist da drüben. Die Zimmer stehen nicht mehr beieinander. Seit dem Streit, sagen die Schafe. Schafe reden viel.', { voice: 'high' });
    if (c === 2) await d.say('Wetterhahn', 'Die andere hat der Sturm von zweiundsechzig. Sie wächst nach. Sag nichts.', { voice: 'high' });
    await d.say('Wetterhahn', 'Hier. Die alte Seekarte hat mir die Frau vom Haus mal ans Bein gebunden, damit ich weiß, wo der Mann ist. Ich weiß es nicht. Nimm du sie.', { voice: 'high' });
    g.giveTool('sail');
    await d.say('Wetterhahn', 'Spring von hier oben und halt die Leertaste fest. Dann ist die Karte ein Segel. Im Herbst trägt dich der Wind am weitesten. Jetzt ist Herbst.', { voice: 'high' });
    await d.say('Wetterhahn', 'Und die Türen! Jede führt in eine andere Jahreszeit. Die Haustür hier unten führt in den Winter. Die Kinder haben das immer gemocht. Die Großen nicht.', { voice: 'high' });
    q.set('r5_main', 'kitchen', true);
  },
  async anke(d, g, R) {
    const q = g.quests, S = R.save;
    if (q.active('r5_hide')) return R.foundAnke();
    if (q.at('r5_main', 'kitchen') || (!q.reached('r5_main', 'ingredients') && q.active('r5_main'))) {
      await d.say('Anke', '(Ein Mädchen mit Papierkrone sitzt auf der Tafel und baumelt mit den Beinen. Die Tafel ist für sehr viele Gäste gedeckt. Es ist keiner da.)', { voice: 'high' });
      await d.say('Anke', 'Ich werde heute sechs. Mama backt eine Torte, aber Mama ist nicht da. Und die Zutaten sind alle in den falschen Jahreszeiten.', { voice: 'high' });
      const c = await d.choose(['Welche Zutaten?', 'Wo ist deine Mama?', 'Und dein Papa?']);
      if (c === 1) await d.say('Anke', 'Im Dachboden, glaube ich. Da regnet es immer. Sie sagt, sie räumt auf. Sie räumt ganz lange auf.', { voice: 'high' });
      if (c === 2) await d.say('Anke', 'Auf dem Leuchtturm. Der macht die Lampe an. Er kommt, wenn der Sturm aufhört. Der Sturm hört gleich auf.', { voice: 'high' });
      await d.say('Anke', 'Kirschen, die gibt es nur im Sommer. Schnee für den Zuckerguss, nur im Winter. Äpfel im Herbst. Und Blüten zum Verzieren, die gibt es im Frühling.', { voice: 'high' });
      await d.say('Anke', 'Die Türen da drüben gehen in die Jahreszeiten. Ich darf da nicht alleine durch. Du schon, du bist groß.', { voice: 'high' });
      q.set('r5_main', 'ingredients', true);
      return;
    }
    if (q.at('r5_main', 'ingredients')) {
      const have = ['kirschen', 'schnee', 'aepfel', 'blueten'].filter(k => S.ing[k]).length;
      await d.say('Anke', have ? `Du hast schon ${have} von 4! Ich zähle mit. Ich kann bis sechs.` : 'Kirschen, Schnee, Äpfel, Blüten. Kirschen, Schnee, Äpfel, Blüten. Das ist ein Gedicht.', { voice: 'high' });
    } else if (q.at('r5_main', 'cake')) {
      await d.say('Anke', 'Alles da! Leg es auf die Tafel. Unter die Lampe, da ist es am hellsten.', { voice: 'high' });
      return;
    } else if (q.reached('r5_main', 'chase') && !q.reached('r5_main', 'candles')) {
      await d.say('Anke', 'Die Lampe ist weg. Das Mädchen im gelben Mantel hat sie mitgenommen. Sie hat gesagt, sie bringt sie wieder. Bestimmt.', { voice: 'high' });
      return;
    } else if (q.at('r5_main', 'candles')) {
      await d.say('Anke', 'Die Lampe ist wieder da! Jetzt die Kerzen. Ich puste. Du darfst nicht helfen.', { voice: 'high' });
      return;
    } else if (q.done('r5_main')) {
      await d.say('Anke', 'Ich bin jetzt sechs. Das ist fast schon groß.', { voice: 'high' });
    }
    if (!q.active('r5_hide') && !q.done('r5_hide') && q.reached('r5_main', 'ingredients')) {
      const c2 = await d.choose(['Spielen wir Verstecken?', 'Bis gleich.']);
      if (c2 === 0) {
        await d.say('Anke', 'Ja! Du zählst bis zwanzig. Nicht schummeln. Ich verstecke mich nur in Zimmern, nicht draußen.', { voice: 'high' });
        R.startHide();
      }
    }
  },
  async hund(d, g, R, npc) {
    const q = g.quests;
    if (q.done('r5_dog')) { await d.say('', '(Der Pfützenhund liegt unter dem Loch im Dach und lässt sich beregnen. Er wedelt. Es spritzt.)', { voice: 'low' }); return; }
    if (npc.follow) { await d.say('', '(Der Pfützenhund spritzt dir auf die Stiefel. Weiter, zum Regen.)', { voice: 'low' }); return; }
    await d.say('', '(Eine Pfütze mit Ohren. Sie wedelt mit einem Schwanz aus Wasser. Wenn du dich bückst, siehst du dein Gesicht darin, und dahinter einen Hund.)', { voice: 'low' });
    const c = await d.choose(['Braver Hund.', 'Du wirst ja immer kleiner.', 'Komm mit.']);
    if (c === 0) await d.say('', '(Er bellt. Es klingt wie ein Tropfen, der in einen Eimer fällt.)', { voice: 'low' });
    if (c === 1) await d.say('', '(Er schaut nach Norden, wo über dem Dachboden eine Regenwolke hängt. Dann wieder zu dir.)', { voice: 'low' });
    await d.say('', '(Er will zum Dachboden, wo es immer regnet. Allein schafft er es nicht über die Treppen. Und im Sommer trocknet er unterwegs aus.)', { voice: 'low' });
    q.start('r5_dog');
    if (R.seasons.id === 'sommer') { await d.say('', '(Jetzt ist Sommer. Er bleibt lieber im Schatten liegen. Komm in einer anderen Jahreszeit wieder.)', { voice: 'low' }); return; }
    npc.follow = true; npc.trail = [];
  },
  async nachbar(d, g, R) {
    const q = g.quests, S = R.save;
    if (q.done('r5_hose')) { await d.say('Nachbar', 'Es läuft! Bis in die Küche! Jetzt weiß ich nicht, was ich gießen soll. Vielleicht die Tinte.', { voice: 'mid' }); return; }
    if (q.at('r5_hose', 'back')) {
      await d.say('Nachbar', '(Er dreht am Hahn. Der Schlauch zuckt, schlängelt sich, und irgendwo sehr weit weg zischt es.)', { voice: 'mid' });
      await d.say('Nachbar', 'Hören Sie das? Das ist Wasser in der Küche. Die Frau vom Haus hat immer gesagt, mein Schlauch reicht bis zu ihr. Hat er.', { voice: 'mid' });
      R.hoseFlow(true);
      q.finish('r5_hose', true);
      g.save.data.sand += 10;
      g.toast(`Erledigt: ${q.def('r5_hose').title}`, 'Schlafsand +10. In der Küche sprüht es auf das Kräuterbeet.', 6);
      g.persist();
      return;
    }
    if (q.active('r5_hose')) { await d.say('Nachbar', `Noch ${3 - Object.keys(S.knots).length} Knicke. Ich fühle das. Ich fühle jeden Knick im Schlauch wie im Rücken.`, { voice: 'mid' }); return; }
    await d.say('Nachbar', '(Ein Mann in Gummistiefeln hält einen Gartenschlauch. Der Schlauch läuft über den Deich, ins Wasser, und weiter, als man sehen kann.)', { voice: 'mid' });
    await d.say('Nachbar', 'Moin. Ich gieße seit dem Krieg. Aber es kommt nichts an. Irgendwo ist ein Knick drin. Drei, schätze ich.', { voice: 'mid' });
    const c = await d.choose(['Wie lang ist der Schlauch?', 'Was gießen Sie denn?', 'Ich suche die Knicke.']);
    if (c === 0) await d.say('Nachbar', 'Er hat kein Ende. Das ist praktisch, man kann ihn nicht verlieren. Er geht bis in die Küche drüben, mindestens.', { voice: 'mid' });
    if (c === 1) await d.say('Nachbar', 'Das Kräuterbeet in der Küche. Die Frau vom Haus wollte Schnittlauch. Ich hab gesagt, ich kümmere mich drum.', { voice: 'mid' });
    await d.say('Nachbar', 'Folgen Sie dem Schlauch. Wo er abknickt, ziehen Sie ihn gerade. Ich bleib hier und dreh auf, wenn Sie wiederkommen.', { voice: 'mid' });
    q.start('r5_hose');
  },
  async radiererin_r5(d, g, R) {
    const S = g.save.data;
    if (S.decisions.r5) { await d.say('Radiererin', S.decisions.r5 === 'keep' ? 'Du trägst ihn jetzt mit. Er ist schwer, oder? Dafür fliegst du besser.' : 'Leichter, oder? Die Lampe ist wieder da. Die hat nie wehgetan.', { voice: 'high' }); return; }
    const D = R.decision;
    await d.say('Radiererin', 'Du gibst nie auf. Das hab ich auch nie.', { voice: 'high' });
    if (!R.revealed) R.revealHood();
    await d.say('', '(Sie zieht die Kapuze vom Kopf. Darunter: das Gesicht des Mädchens vom Foto aus dem Dachboden. Sieben Jahre. Husum. Dieselbe Falte zwischen den Augen.)', { voice: 'low' });
    await d.say('Radiererin', 'Ich nehme nur, was wehtut. Das hab ich mir vorgenommen, als ich so alt war wie jetzt. Ich hab nur nicht gewusst, wie viel das wird.', { voice: 'high' });
    const a = await d.choose(['Du bist Ilse.', 'Warum die Lampe?', 'Was hältst du da?']);
    if (a === 0) await d.say('Radiererin', 'Ich war Ilse. Die alte Ilse sucht den Hafen. Die junge Ilse tanzt. Ich bin die, die aufräumt.', { voice: 'high' });
    if (a === 1) await d.say('Radiererin', 'Die Lampe nicht. Die war im Weg. Unter der Lampe liegt das, was ich eigentlich wollte.', { voice: 'high' });
    if (a === 2) await d.say('Radiererin', '„Der Streit an Ankes 16. Geburtstag.“ Steht drauf. In meiner Schrift. Später.', { voice: 'high' });
    await d.say('Radiererin', `(Im Radiergummi, wie in einer Murmel, siehst du: ${D.scene})`, { voice: 'high' });
    await d.say('', 'Diese Entscheidung verändert das Ende der Geschichte. Beide Wege sind gleich viel wert. Es gibt kein Richtig und kein Falsch.', { voice: 'low' });
    const c = await d.choose(['Behalten. Ich kartiere den Streit, mit allem, was dazugehört.', 'Loslassen. Radier ihn aus.']);
    if (c === 0) {
      await d.say('Radiererin', 'Dann gehört er jetzt auf die Karte. Neben die Kerzen. Das passt eigentlich, oder?', { voice: 'high' });
      g.decide('r5', 'keep');
    } else {
      await d.say('Radiererin', 'Halt still. Es geht ganz schnell.', { voice: 'high' });
      g.decide('r5', 'release');
      await d.say('Radiererin', 'So. Ist doch leichter. Am Deich, beim Steg, war eine graue Wand. Die hab ich gleich mit weggemacht.', { voice: 'high' });
    }
    await d.say('Radiererin', 'Die Lampe kannst du wiederhaben. Die hat nie wehgetan. Geh in die Küche. Die Kerzen warten.', { voice: 'high' });
    R.lampBack();
    g.quests.set('r5_main', 'candles', true);
  },
  async dame_r5(d, g, R, npc) {
    const q = g.quests;
    if (q.active('r5_lady')) { await d.say('Alte Dame', 'Der Bäcker macht gleich zu. Bäcker machen immer gleich zu.', { voice: 'high' }); return; }
    if (q.done('r5_lady')) return;
    await d.say('Alte Dame', 'Guten Tag! Haben Sie die Schafe gezählt? Ich auch. Es sind immer eins zu wenig.', { voice: 'high' });
    await d.say('Alte Dame', 'Ich muss die Torte abholen. Meine Tochter hat Geburtstag. Oder hatte. Der Bäcker ist am Steg.', { voice: 'high' });
    const c = await d.choose(['Wie heißt Ihre Tochter?', 'Ich bringe Sie zum Steg.', 'Welche Torte?']);
    if (c === 0) await d.say('Alte Dame', 'Sie heißt … sie hat einen sehr kurzen Namen. Mit A. Er liegt mir auf der Zunge wie ein Kirschkern.', { voice: 'high' });
    if (c === 2) await d.say('Alte Dame', 'Kirsch. Mit Zuckerguss. Und Äpfeln, weil sie Äpfel mag. Und Blüten obendrauf, weil ich Blüten mag.', { voice: 'high' });
    await d.say('Alte Dame', 'Gehen Sie vor. Ich komme nach. Der Deich ist lang, aber ich kenne ihn.', { voice: 'high' });
    q.start('r5_lady');
    npc.follow = true; npc.trail = [];
  },

  // ================================================================ Region 6: Die Sturmnacht
  async faehrmann_r6_arrive(d, g) {
    await d.say('Fährmann', '(Er hält das Boot länger fest als sonst. Die Laterne an seinem Stab flackert.)', { voice: 'low' });
    await d.say('Fährmann', 'Die Sturmnacht. Weiter als bis zur Sandbank fahre ich nicht. Ich mag diese Hallig nicht. Ich weiß nicht, warum.', { voice: 'low' });
    const c = await d.choose(['Was ist da drüben?', 'Wie komme ich hinüber?', 'Du zitterst.']);
    if (c === 0) await d.say('Fährmann', 'Ein Turm. Ein kleiner. Er war mal hell. Auf der Sandbank liegt ein Wrack, darin brennt noch etwas.', { voice: 'low' });
    if (c === 1) await d.say('Fährmann', 'Die Brandung wird fest, wenn es blitzt. Wie Glas. Lauf, solange es hell ist, und warte, wenn es dunkel wird.', { voice: 'low' });
    if (c === 2) await d.say('Fährmann', 'Ich bin aus Holz und Mantel. Holz zittert nicht. Es ist nur der Wind.', { voice: 'low' });
    g.quests.start('r6_main', true);
  },
  async henrik(d, g, R) {
    const S = g.save.data, q = g.quests;
    if (q.reached('r6_main', 'light')) {
      await d.say('Henrik', S.decisions.r6 === 'keep' ? 'Du trägst sie mit. Danke. Ich hätte sie auch nicht hergeben können.' : 'Es ist leichter hier drin. Ich weiß nicht mehr genau, warum ich so lange gewartet habe. Aber das Licht, das lasse ich an.', { voice: 'low' });
      if (!q.done('r6_main')) await d.say('Henrik', 'Geh rauf. Mach das Licht an.', { voice: 'low' });
      return;
    }
    await d.say('Fährmann', 'Du hast sie gefunden. Alle fünf Wörter. „Mach das Licht an, ich finde heim.“', { voice: 'low' });
    await d.say('Fährmann', '(Er dreht sich zum Spiegel. Im Licht der Laterne steht darin kein Mann mit Kapuze. Da steht ein Seemann mit Mütze und nassem Bart, vielleicht vierzig.)', { voice: 'low' });
    await d.say('Henrik', 'Das … bin ja ich.', { voice: 'low' });
    await d.say('Henrik', 'Henrik. Ich heiße Henrik. Ich habe dich über das Wasser gefahren, jedes Mal, von Insel zu Insel. Ich wollte nur das Licht anlassen.', { voice: 'low' });
    const a = await d.choose(['Du bist nicht heimgekommen.', 'Warum der Fährmann?', 'Die Schuhe im Tanzwald …']);
    if (a === 0) await d.say('Henrik', 'Die Greta ist heimgekommen. Alle vier, auch der Junge. Ich habe sie rübergeschoben, an die Hallig. Dann war das Boot leer. Dann war ich es auch.', { voice: 'low' });
    if (a === 1) await d.say('Henrik', 'Irgendwer muss die Leute fahren. Ilse war immer auf irgendeiner Insel, und ich war immer auf dem Wasser. Da habe ich einfach weitergemacht.', { voice: 'low' });
    if (a === 2) await d.say('Henrik', 'Meine. Ilse hat mir beim Tanzen immer auf die Füße getreten. Ich habe sie trotzdem jeden Sonntag geputzt. Grüß sie von mir, die Schuhe.', { voice: 'low' });
    if (!R.eraserIn) R.eraserEnters();
    await d.say('Radiererin', '(In der Tür steht das Mädchen im gelben Regenmantel, die Kapuze in der Hand.) Die hier tut am meisten weh. Ich nehme sie, wenn du willst.', { voice: 'high' });
    await d.say('Henrik', 'Lass sie entscheiden. Ich bin nur der, der das Licht anlässt.', { voice: 'low' });
    await d.say('', `(${DECISIONS_TEXT(g, 'r6')})`, { voice: 'low' });
    await d.say('', 'Diese Entscheidung verändert das Ende der Geschichte. Es ist die schwerste im ganzen Spiel. Beide Wege sind gleich viel wert. Es gibt kein Richtig und kein Falsch.', { voice: 'low' });
    const c = await d.choose(['Behalten. Die Sturmnacht gehört auf die Karte, mit Henrik.', 'Loslassen. Radier sie aus.']);
    if (c === 0) {
      await d.say('Henrik', 'Dann bleibe ich drauf. Ganz am Rand, wo das Papier anfängt zu wellen. Das passt.', { voice: 'low' });
      g.decide('r6', 'keep');
    } else {
      await d.say('Radiererin', 'Halt still. Es geht nicht schnell. Das hier nicht.', { voice: 'high' });
      g.decide('r6', 'release');
      await d.say('Henrik', 'Hm. Ich weiß gar nicht mehr, warum ich so traurig war. Komisch. Das Licht lasse ich trotzdem an.', { voice: 'low' });
    }
    await d.say('Henrik', 'Geh rauf. Mach das Licht an. Diesmal rechtzeitig.', { voice: 'low' });
    q.set('r6_main', 'light', true);
  },
  async radiererin_r6(d, g) {
    const S = g.save.data;
    await d.say('Radiererin', S.decisions.r6 === 'release' ? 'Das war die letzte große. Danach bleibt nicht mehr viel, was ich nehmen kann. Nur noch eins.' : 'Du hast sie behalten. Die schwerste. Dann kannst du auch das Letzte tragen. Glaube ich.', { voice: 'high' });
  },
  async moewe(d, g, R, npc) {
    const S = R.save;
    S.gulls[npc.def.time] = true;
    await d.say('Möwe', `${npc.def.call}`, { voice: 'high' });
    if (!g.quests.active('r6_gulls') && !g.quests.done('r6_gulls')) {
      await d.say('', '(Alle Möwen auf der Hallig rufen Uhrzeiten. Jede eine andere. Im Funkraum hängt eine Uhr, die stehen geblieben ist.)', { voice: 'low' });
      g.quests.start('r6_gulls');
    }
  },
  async korkretter(d, g, R) {
    const q = g.quests, S = R.save;
    if (q.done('r6_cork')) { await d.say('Seenotretter', 'Nichts in Sicht. Das ist gut. Das heißt, alle sind da, wo sie hingehören.', { voice: 'mid' }); return; }
    if (q.active('r6_cork')) {
      if (S.binos) {
        await d.say('Seenotretter', 'Mein Fernglas! Ganz trocken. Auf dem Meeresgrund ist es immer trocken, das weiß keiner.', { voice: 'mid' });
        await d.say('Seenotretter', 'In der Nacht habe ich hier gestanden und geguckt. Ich habe das Boot gesehen, bis es hinter der Greta verschwunden ist. Danach nur noch Wasser. Ich gucke trotzdem weiter.', { voice: 'mid' });
        q.finish('r6_cork', true); g.save.data.sand += 10;
        g.toast(`Erledigt: ${q.def('r6_cork').title}`, 'Schlafsand +10', 5); g.persist();
        return;
      }
      await d.say('Seenotretter', 'Auf dem Meeresgrund, im Südwesten. Da, wo der Weg aus Licht aufhört. Ich kann nicht hin, ich schwimme immer oben.', { voice: 'mid' });
      return;
    }
    await d.say('Seenotretter', '(Ein Mann aus Kork in einer orangen Schwimmweste. Er sitzt im Ruderboot auf dem Trockenen und hält die Hand über die Augen.)', { voice: 'mid' });
    await d.say('Seenotretter', 'Moin. Ich bin Seenotretter. Ich kann nicht untergehen, das ist der Vorteil. Ich kann aber auch nicht tauchen, das ist der Nachteil.', { voice: 'mid' });
    const c = await d.choose(['Was suchen Sie?', 'Waren Sie in der Nacht dabei?', 'Kann ich helfen?']);
    if (c === 1) await d.say('Seenotretter', 'Ich war hier am Ufer. Einer muss gucken. Henrik ist rausgefahren. Ich habe gewinkt. Er hat zurückgewinkt, glaube ich. Es war dunkel.', { voice: 'mid' });
    await d.say('Seenotretter', 'Mein Fernglas ist mir runtergefallen, als die Welle kam, und das Wasser hat es auf den Meeresgrund getragen. Im Westen. Da führen Wege aus Licht, aber nur, wenn man eine Laterne hat.', { voice: 'mid' });
    q.start('r6_cork');
  },
  async dame_r6(d, g, R, npc) {
    const q = g.quests;
    if (q.active('r6_lady')) { await d.say('Alte Dame', 'Langsam. Der Boden schwankt. Oder ich.', { voice: 'high' }); return; }
    if (q.done('r6_lady')) { await d.say('Alte Dame', 'Ich warte hier. Er hat gesagt, wenn das Licht an ist, findet er heim.', { voice: 'high' }); return; }
    await d.say('Alte Dame', '(Sie sitzt auf einer Bank am Ufer, den Mantel über dem Kopf, und schaut aufs Meer.)', { voice: 'high' });
    await d.say('Alte Dame', 'Er ist nur kurz raus. Er kommt gleich wieder. Ich soll das Licht anmachen, aber ich finde den Turm nicht. Es ist so dunkel.', { voice: 'high' });
    const c = await d.choose(['Wer ist rausgefahren?', 'Ich bringe Sie zum Turm.', 'Ihnen ist kalt.']);
    if (c === 0) await d.say('Alte Dame', 'Mein Mann. Er hat einen sehr kurzen Namen. Er passt auf einen Knopf. Ich habe ihn auf einen Knopf gestickt, damals.', { voice: 'high' });
    if (c === 2) await d.say('Alte Dame', 'Mir ist seit fünfzig Jahren kalt. Man gewöhnt sich. Den einen Handschuh habe ich hier irgendwo verloren.', { voice: 'high' });
    await d.say('Alte Dame', 'Gehen Sie vor. Ich halte mich an Ihrem Licht fest.', { voice: 'high' });
    q.start('r6_lady');
    npc.follow = true; npc.trail = [];
  },

  // ================================================================ Region 7: Das Wartezimmer
  async faehrmann_r7_arrive(d, g) {
    await d.say('Henrik', '(Er hat die Kapuze nicht mehr auf. Die Mütze sitzt schief, die Laterne am Stab brennt ruhig.)', { voice: 'low' });
    await d.say('Henrik', 'Das Wartezimmer. Hier sitzt sie jetzt. Ich war nie drin. Ich fahre nur bis zum Steg und warte draußen.', { voice: 'low' });
    const c = await d.choose(['Wer sitzt hier?', 'Warum gehst du nicht rein?', 'Was ist das für ein Ort?']);
    if (c === 0) await d.say('Henrik', 'Ilse. Sie wartet. Sie weiß nur nicht mehr, worauf.', { voice: 'low' });
    if (c === 1) await d.say('Henrik', 'Wer drinnen seinen Namen vergisst, wird durchsichtig. Ich habe meinen gerade erst wiedergefunden. Den gebe ich nicht so schnell her.', { voice: 'low' });
    if (c === 2) await d.say('Henrik', 'Ein Bahnhof, ein Strand und ein Flur, alles auf einmal. Die Uhren haben keine Zeiger. Du wirst sehen.', { voice: 'low' });
    g.quests.start('r7_main', true);
  },
  async strickerin(d, g, R) {
    const q = g.quests, S = R.save;
    if (q.at('r7_main', 'arrive') || (q.at('r7_main', 'ball') && !S.ball)) {
      if (q.at('r7_main', 'arrive')) {
        await d.say('Strickerin', '(Eine Frau mit grauem Dutt und drei Paar Stricknadeln. Sie strickt einen Schal, der schon bis zum Gleis reicht.)', { voice: 'mid' });
        await d.say('Strickerin', 'Ach, Kind, gut, dass Sie kommen. Mein Knäuel ist weggerollt. In die Gepäckaufbewahrung, da drüben hinter der Lok. Die ist zu, und die Wände sind aus Glas.', { voice: 'mid' });
        const c = await d.choose(['Wie komme ich da rein?', 'Was stricken Sie?', 'Wer ist die Frau auf der Bank?']);
        if (c === 0) await d.say('Strickerin', 'Im Dampf von der Lok wird man durchsichtig. Dann geht man durch Glas wie durch Luft. Nur greifen kann man nichts. Dafür gibt es die Namenskarten. Eine Karte, und man ist wieder wer.', { voice: 'mid' });
        if (c === 1) await d.say('Strickerin', 'Einen Faden, der nach Hause führt. Mehr stricke ich nicht. Aber der wird lang.', { voice: 'mid' });
        if (c === 2) await d.say('Strickerin', 'Die sitzt schon so lange hier, dass man sie kaum noch sieht. Sie hat ihren Namen verlegt. Buchstabe für Buchstabe.', { voice: 'mid' });
        q.set('r7_main', 'ball', true);
        return;
      }
      await d.say('Strickerin', 'Hinter der Lok, in der Gepäckaufbewahrung. Erst in den Dampf, dann durch die Scheibe, dann eine Namenskarte. Sonst rutscht Ihnen das Knäuel durch die Finger.', { voice: 'mid' });
      return;
    }
    if (q.at('r7_main', 'ball') && S.ball) {
      await d.say('Strickerin', 'Da ist es ja. Danke, Kind.', { voice: 'mid' });
      await d.say('Strickerin', '(Sie bricht den roten Faden vom Knäuel ab, ein Ende wickelt sie Ihnen ums Handgelenk.) Den nehmen Sie mit. Das ist ein Ariadnefaden. In den Fluren hier verläuft man sich, die wiederholen sich. Mit dem Faden sehen Sie, wo schon einmal jemand durchgegangen ist.', { voice: 'mid' });
      await d.say('Strickerin', 'Und wo zwei Ringe sind, machen Sie ihn fest und ziehen sich hinüber. Auch auf den anderen Inseln.', { voice: 'mid' });
      g.giveTool('thread');
      q.set('r7_main', 'letters', true);
      g.persist();
      return;
    }
    const c = await d.choose(['Wie geht es dem Schal?', 'Kennen Sie Henrik?', 'Danke für den Faden.']);
    if (c === 0) await d.say('Strickerin', 'Er reicht jetzt bis zum Meer. Wenn er drüben ankommt, höre ich auf.', { voice: 'mid' });
    if (c === 1) await d.say('Strickerin', 'Der Leuchtturmmann? Für den habe ich mal einen Pullover gestrickt. Mit Zopfmuster. Den hat er in der Nacht angehabt, als um zwei Uhr siebzehn der Funk abriss.', { voice: 'mid' });
    if (c === 2) await d.say('Strickerin', 'Ziehen Sie nicht zu fest. Ein Faden, der reißt, ist schwer wieder anzuknoten.', { voice: 'mid' });
  },
  async dame_r7(d, g, R, npc) {
    const q = g.quests, n = Object.keys(R.save.glyphs).length;
    if (q.at('r7_main', 'arrive') || q.at('r7_main', 'ball')) {
      await d.say('Alte Dame', '(Sie ist so blass, dass man die Bank durch sie hindurch sieht.) Ist das hier der Hafen? Ich warte auf jemanden. Ich weiß nur gerade nicht mehr, auf wen. Und wie ich heiße, weiß ich auch nicht.', { voice: 'high' });
      return;
    }
    if (q.at('r7_main', 'letters')) {
      const have = ['I', 'L', 'S', 'E'].filter(k => R.save.glyphs[k]).join(' ');
      await d.say('Alte Dame', n ? `Sie haben schon etwas gefunden. ${have}. Das klingt vertraut. Wie ein Lied, von dem man nur den Anfang weiß.` : 'Mein Name. Er war kurz. Vier Buchstaben, glaube ich. Einer hing ganz oben, einer lag in einem langen Flur, einer beim Essen, einer im Garten.', { voice: 'high' });
      return;
    }
    if (q.reached('r7_main', 'memory') && !q.done('r7_main')) { await d.say('Ilse', 'Die Frau war nett. Sie hat Blumen gebracht. Ich glaube, sie war traurig. Wissen Sie, warum?', { voice: 'high' }); return; }
    await d.say('Ilse', 'Ilse. Ich heiße Ilse. Hartwig. Ich habe Karten gemacht. Von Häfen. Und Sie? Sie haben einen Kompass im Gesicht. Wie praktisch.', { voice: 'high' });
  },
  async brandt(d, g, R) {
    const q = g.quests, S = R.save;
    if (q.done('r7_ticket')) { await d.say('Herr Brandt', 'Neunzehn Uhr zweiundsechzig. Ich weiß, die Uhr hat keine zweiundsechzig. Deshalb warte ich ja.', { voice: 'low' }); return; }
    if (q.active('r7_ticket') && S.ticket) {
      await d.say('Herr Brandt', 'Meine Fahrkarte! Hin und zurück, zweite Klasse, Gleis 3. Dann ist ja alles in Ordnung.', { voice: 'low' });
      q.finish('r7_ticket', true); g.save.data.sand += 10;
      g.toast(`Erledigt: ${q.def('r7_ticket').title}`, 'Schlafsand +10', 5); g.persist();
      return;
    }
    if (q.active('r7_ticket')) { await d.say('Herr Brandt', 'Im Speisesaal, glaube ich. Ich habe dort zu Mittag gegessen, 1962. Die Suppe war gut.', { voice: 'low' }); return; }
    await d.say('Herr Brandt', '(Ein Mann in Mantel und Hut, den Koffer zwischen den Füßen. Der Hut ist sehr gerade.) Walter Brandt. Ich warte auf meinen Zug. Seit 1962. Neunzehn Uhr zweiundsechzig, Gleis 3.', { voice: 'low' });
    const c = await d.choose(['Neunzehn Uhr zweiundsechzig gibt es nicht.', 'Wohin fahren Sie?', 'Kann ich helfen?']);
    if (c === 0) await d.say('Herr Brandt', 'Eben. Deshalb ist der Zug auch nie zu spät. Er kommt nur nicht.', { voice: 'low' });
    if (c === 1) await d.say('Herr Brandt', 'Nach Hause. Ich wüsste gern, wo das ist. Auf der Fahrkarte steht es. Aber die habe ich verloren.', { voice: 'low' });
    if (c === 2) await d.say('Herr Brandt', 'Meine Fahrkarte. Beim Essen verloren, im Speisesaal. Ohne Fahrkarte darf man nicht einsteigen, selbst wenn der Zug kommt.', { voice: 'low' });
    q.start('r7_ticket');
  },
  async uhr(d, g, R) {
    const q = g.quests, S = R.save;
    if (q.active('r7_pendel') && S.pendel) {
      await d.say('Uhr ohne Zeiger', 'Mein Pendel! Tick. Tack. Hören Sie das? So klingt es, wenn Zeit vergeht. Ich hatte es fast vergessen.', { voice: 'mid' });
      q.finish('r7_pendel', true); g.save.data.sand += 8;
      g.toast(`Erledigt: ${q.def('r7_pendel').title}`, 'Schlafsand +8', 5); g.persist();
      return;
    }
    await d.say('Uhr ohne Zeiger', '(Eine Standuhr mit leerem Zifferblatt. Sie spricht, wenn man nah genug steht.) Ich habe keine Zeiger. Ich zeige trotzdem. Nur nicht auf Zahlen, sondern auf Menschen.', { voice: 'mid' });
    const c = await d.choose(['Welche Zeit hat die alte Dame?', 'Wo sind Ihre Zeiger?', 'Fehlt Ihnen etwas?']);
    if (c === 0) await d.say('Uhr ohne Zeiger', 'Zwei Uhr einunddreißig. In einer Sturmnacht hat sie da ein Licht angemacht. Vierzehn Minuten nach ihm. Seitdem ist das ihre Zeit.', { voice: 'mid' });
    if (c === 1) await d.say('Uhr ohne Zeiger', 'Weggegeben. Hier will keiner wissen, wie spät es ist. Es ist immer gleich spät.', { voice: 'mid' });
    if (c === 2 || !q.active('r7_pendel') && !q.done('r7_pendel')) {
      if (!q.active('r7_pendel') && !q.done('r7_pendel')) {
        await d.say('Uhr ohne Zeiger', 'Mein Pendel. Jemand hat es in den Garten getragen und an eine Wäscheleine gehängt, als Gewicht. Ohne Pendel weiß ich nicht einmal, dass Zeit vergeht.', { voice: 'mid' });
        q.start('r7_pendel');
      }
    }
  },
  async pflegerin(d, g, R) {
    await d.say('Pflegerin', '(Eine Frau aus Licht, man kann nicht genau sagen, wo sie aufhört.) Hier ist nur für Personal. Wer sichtbar ist, muss draußen warten.', { voice: 'high' });
    const c = await d.choose(['Wann kommt Besuch?', 'Und wer nicht sichtbar ist?', 'Wer sind Sie?']);
    if (c === 0) await d.say('Pflegerin', 'Für Frau Hartwig? Sonntags um vier. Sechzehn Uhr, pünktlich. Die Tochter. Sie bringt Kuchen und sagt jedes Mal ihren Namen, gleich an der Tür.', { voice: 'high' });
    if (c === 1) await d.say('Pflegerin', 'Die sehe ich ja nicht. Ich kann niemanden aufhalten, den ich nicht sehe.', { voice: 'high' });
    if (c === 2) await d.say('Pflegerin', 'Ich mache das Licht morgens an und abends aus. Dazwischen bin ich da. Mehr muss man über mich nicht wissen.', { voice: 'high' });
  },
  async kellner(d, g, R, npc) {
    const q = g.quests;
    if (q.done('r7_waiter')) { await d.say('Kellner', '(Er verbeugt sich, ein kleines Rascheln.) Der Herr wünscht? Wir hätten Luft. Mit oder ohne Zucker.', { voice: 'mid' }); return; }
    if (q.active('r7_waiter')) { await d.say('Kellner', 'Nicht so schnell, bitte. Ich bin nur aus Papier.', { voice: 'mid' }); return; }
    await d.say('Kellner', '(Ein Kellner aus schwarzem Scherenschnitt. Er flattert ein wenig, als wäre ihm kalt.) Verzeihung. Der Wind hat mich hergetragen. Ich müsste eigentlich servieren. Im Speisesaal.', { voice: 'mid' });
    await d.say('Kellner', 'Würden Sie vorausgehen? Ich folge. Ich bin sehr leicht, das ist mein Problem.', { voice: 'mid' });
    q.start('r7_waiter');
    npc.follow = true; npc.trail = [];
  },
  async scherenschnitt(d, g, R, npc) {
    const lines = ['(Ein Herr aus Papier hebt die Tasse.) Sie ist leer. Aber sie war voll, als ich mich hingesetzt habe. 1958.', '(Eine Dame aus Papier.) Hier gibt es jeden Tag dasselbe. Das ist das Schöne. Man muss sich nichts merken.', '(Ein Kind aus Papier.) Wenn ich mich zur Seite drehe, sieht man mich nicht. Guck! … Siehst du?'];
    await d.say('Gast', lines[(npc.def?.i || 0) % lines.length], { voice: 'mid' });
  },
  async anke_r7(d, g, R) {
    const q = g.quests;
    if (!q.at('r7_main', 'visit')) {
      await d.say('Anke', q.reached('r7_main', 'memory') ? 'Ich komme nächsten Sonntag wieder. Um vier. Ich sage ihr dann wieder meinen Namen. Gleich an der Tür.' : 'Ich bin gleich wieder da.', { voice: 'mid' });
      return;
    }
    await d.say('Anke', '(Eine Frau um die vierzig, im Regenmantel, mit Blumen und einer Kuchenschachtel. Sie hat Ilses Augen.) Hallo, Mama. Ich bin es.', { voice: 'mid' });
    await d.say('Ilse', 'Ach, wie nett. Sind Sie die Neue von der Station? Die Blumen sind schön. Stellen Sie die ruhig ins Wasser.', { voice: 'high' });
    await d.say('Anke', '(Sie lächelt. Es dauert einen Moment.) Ja. Ich stelle sie ins Wasser.', { voice: 'mid' });
    const a = await d.choose(['Sie ist Ihre Tochter, Ilse.', '(Nichts sagen.)', 'Anke, alles in Ordnung?']);
    if (a === 0) await d.say('Ilse', 'Eine Tochter? Ich? Wie schön. Die hätte ich gern kennengelernt.', { voice: 'high' });
    if (a === 1) await d.say('', '(Anke schneidet den Kuchen. Zwei Stücke. Ilse isst ihres mit der Gabel verkehrt herum und lacht darüber.)', { voice: 'low' });
    if (a === 2) await d.say('Anke', 'Nein. Aber so ist es eben jetzt. Sie ist trotzdem meine Mutter. Auch wenn sie es nicht weiß.', { voice: 'mid' });
    if (!R.eraserIn) R.eraserEnters();
    await d.say('Radiererin', '(Das Mädchen im gelben Regenmantel sitzt plötzlich auf der Rückenlehne der Bank.) Das hier war der Tag, an dem sie es zum ersten Mal nicht wusste. Den kann ich wegmachen. Dann hat es ihn nie gegeben. Für sie.', { voice: 'high' });
    await d.say('', `(${g.decisionScene('r7')})`, { voice: 'low' });
    await d.say('', 'Diese Entscheidung verändert das Ende der Geschichte. Beide Wege sind gleich viel wert.', { voice: 'low' });
    const c = await d.choose(['Behalten. Auch dieser Tag gehört zu ihr.', 'Loslassen. Radier ihn aus.']);
    if (c === 0) {
      await d.say('Anke', 'Ich komme nächsten Sonntag wieder. Um vier. Ich sage ihr dann wieder meinen Namen.', { voice: 'mid' });
      g.decide('r7', 'keep');
    } else {
      await d.say('Radiererin', 'Halt still. Das geht schnell. Bei ihr ist schon so viel weg, da fällt einer mehr nicht auf.', { voice: 'high' });
      g.decide('r7', 'release');
      await d.say('Anke', 'Komisch. Ich wollte gerade etwas sagen. Ach, egal. Bis Sonntag, Mama.', { voice: 'mid' });
    }
    await d.say('', '(Auf der Bank neben Ilse liegt jetzt ein Blatt Papier. Eine Kinderzeichnung.)', { voice: 'low' });
    q.set('r7_main', 'memory', true);
  },
  async radiererin_r7(d, g) {
    const S = g.save.data;
    await d.say('Radiererin', S.decisions.r7 === 'release' ? 'Jetzt ist nur noch eins übrig. Unten. Auf der Rückseite von allem. Da komme ich her.' : 'Du behältst auch die schlimmen Tage. Dann bist du bald so schwer wie die Karte. Komm mich unten besuchen, auf der Rückseite.', { voice: 'high' });
  },

  // ================================================================ Region 8: Die Unterseite der Karte
  async faehrmann_r8_arrive(d, g) {
    await d.say('Henrik', '(Das Boot ist hier nur eine Bleistiftlinie. Henrik selbst ist farbig geblieben, nur ein bisschen blasser.)', { voice: 'low' });
    await d.say('Henrik', 'Die Unterseite. Hier liegt alles, was sie umgedreht hat. Hier gilt nur, was gezeichnet ist. Was nicht gezeichnet ist, trägt nicht.', { voice: 'low' });
    const c = await d.choose(['Wer wohnt hier?', 'Kommst du mit?', 'Wie komme ich weiter?']);
    if (c === 0) await d.say('Henrik', 'Die Kleine im gelben Regenmantel. Sie wohnt in einem Schulranzen, oben auf dem Berg aus Krümeln.', { voice: 'low' });
    if (c === 1) await d.say('Henrik', 'Nein. Auf die Unterseite fahre ich nur bis zum Rand. Ich habe genug Sachen umgedreht.', { voice: 'low' });
    if (c === 2) await d.say('Henrik', 'Die Treppe zum Ranzen ist nicht fertig gezeichnet. Drei Farbtupfer fehlen. Sie liegen in Echos von allem, was du schon kennst.', { voice: 'low' });
    g.quests.start('r8_main', true);
  },
  async radiererin_r8(d, g, R) {
    const q = g.quests, S = g.save.data, F = (S.flags.r8topics ||= {});
    if (q.at('r8_main', 'echoes')) { await d.say('Radiererin', 'Du bist zu früh. Die Treppe ist noch nicht fertig. Ich zeichne nur, wenn du mir zeigst, dass du alles andere kannst.', { voice: 'high' }); return; }
    if (q.at('r8_main', 'ufer')) {
      await d.say('Radiererin', '(Sie sitzt im Sand aus Radiergummikrümeln und schaut auf die blassen Abdrücke.) Hier liegt alles, was ich weggemacht habe. Siehst du? Es ist nicht weg. Es ist nur woanders.', { voice: 'high' });
      const rel = ['r2', 'r5', 'r6', 'r7'].filter(r => S.decisions[r] === 'release').length;
      await d.say('Radiererin', rel ? `${rel} davon hast du mir gegeben. Die leuchten hier unten. Ich passe darauf auf.` : 'Du hast mir nichts gegeben. Alles ist oben geblieben. Das ist schwer zu tragen. Und trotzdem in Ordnung.', { voice: 'high' });
      await d.say('Radiererin', 'Komm in meinen Ranzen. Oben auf dem Berg. Da kann man besser reden.', { voice: 'high' });
      q.set('r8_main', 'talk', true);
      return;
    }
    if (q.at('r8_main', 'talk') && !S.tools.eraser) {
      await d.say('Radiererin', '(Im Ranzen riecht es nach Holz, Gummi und Kakao. Überall liegen Zeichnungen, auf allen ist dieselbe Küste, immer ein bisschen anders.) Du bist also bis hier unten gekommen.', { voice: 'high' });
      let c = await d.choose(['Wer bist du wirklich?', 'Was ist das hier?', '(Sich hinsetzen und warten.)']);
      if (c === 0) await d.say('Radiererin', 'Das weißt du doch schon. Ich bin sie. Ilse, sechs Jahre, erster Schultag, gelber Regenmantel.', { voice: 'high' });
      if (c === 1) await d.say('Radiererin', 'Die Rückseite ihrer Karte. Jeder Mensch hat eine. Ihre ist nur sehr groß, weil sie so viel gezeichnet hat.', { voice: 'high' });
      if (c === 2) await d.say('Radiererin', '(Sie wartet auch. Dann lacht sie.) Du bist geduldiger als ich. Ich bin sie, weißt du. Die Kleine. Die, die zuerst da war.', { voice: 'high' });
      await d.say('Radiererin', 'Als sie alt wurde, ist ihr zu viel auf einmal eingefallen. Alles gleichzeitig, und alles laut. Da bin ich gekommen und habe angefangen wegzumachen. Ganz vorsichtig. Nur die Ränder.', { voice: 'high' });
      c = await d.choose(['Warum radierst du?', 'Tut ihr das nicht weh?', 'Das war gut von dir.']);
      if (c === 0) await d.say('Radiererin', 'Weil eine Karte, auf der alles steht, keine Karte mehr ist. Dann ist sie nur noch schwarz.', { voice: 'high' });
      if (c === 1) await d.say('Radiererin', 'Doch. Manchmal. Aber weniger, als wenn alles bleibt. Glaube ich. Ich bin erst sechs.', { voice: 'high' });
      if (c === 2) await d.say('Radiererin', '(Sie wird rot, das einzige Rot weit und breit.) Das hat noch keiner gesagt. Henrik sagt immer, ich soll aufhören.', { voice: 'high' });
      await d.say('Radiererin', 'Und du? Du hast einen Kompass im Gesicht. Weißt du, wer du bist?', { voice: 'high' });
      c = await d.choose(['Ich bin die Kartografin.', 'Ich weiß es nicht.', 'Ist das wichtig?']);
      if (c === 0) await d.say('Radiererin', 'Das ist dein Beruf. Ich meine, wer du bist. Ach, du merkst es schon. Bald.', { voice: 'high' });
      if (c === 1) await d.say('Radiererin', 'Gut. Dann bist du ehrlich. Du merkst es bald. Wenn du aufwachst.', { voice: 'high' });
      if (c === 2) await d.say('Radiererin', 'Für dich nicht. Für sie schon. Sie wird deinen Namen sagen wollen, ganz am Ende.', { voice: 'high' });
      await d.say('Radiererin', '(Sie kramt in ihrem Ranzen und gibt dir etwas Weiches, Graues, mit abgeriebenen Ecken.) Hier. Für Fehler. Nicht für alles. Das hat ihr Vater gesagt, als er ihn ihr geschenkt hat.', { voice: 'high' });
      g.giveTool('eraser');
      await d.say('Radiererin', 'Auf meinem Pult ist ein grauer Fleck. Probier ihn aus. Radiergummi wählen und F. Darunter liegt etwas für dich.', { voice: 'high' });
      g.persist();
      return;
    }
    // Weitere Themen (Gespräch vollständig für das dritte Ende)
    const topics = [['henrik', 'Und Henrik?'], ['anke', 'Und Anke?'], ['karte', 'Was wird aus der Karte?'], ['ende', 'Was passiert am Ende?']].filter(([k]) => !F[k]);
    if (!topics.length) { await d.say('Radiererin', 'Wir haben über alles geredet. Geh hoch. Die Lampe wartet. Und wenn du die alte Dame triffst: Gib ihr den Stift, wenn sie danach fragt.', { voice: 'high' }); return; }
    await d.say('Radiererin', q.reached('r8_main', 'home') ? 'Noch etwas?' : 'Erst der graue Fleck auf dem Pult. Aber frag ruhig.', { voice: 'high' });
    const c = await d.choose([...topics.map(t => t[1]), 'Nichts mehr.']);
    if (c >= topics.length) return;
    const k = topics[c][0];
    const T = {
      henrik: 'Henrik hat das Licht angelassen, und dann ist er hinausgefahren, weil es draußen jemanden gab, der es nicht sah. Er ist nie heimgekommen. Er fährt jetzt die Fähre. Ich glaube, er wartet darauf, dass ihn jemand heimfahren lässt.',
      anke: 'Anke hat ihr Leben lang ihren Namen gesagt. An der Tür, am Telefon, auf Karten. Sie ist müde. Aber sie hört nicht auf. Sie ist wie Henrik, nur an Land.',
      karte: 'Das entscheidest du. Oben, im Lampenraum. Du kannst sie anzünden, du kannst sie dem Meer geben. Oder du fragst die alte Dame, ob sie noch einmal zeichnen will.',
      ende: 'Am Ende wachst du auf. Das ist nicht schlimm. Du wirst dich wundern, wie hell es ist.',
    };
    await d.say('Radiererin', T[k], { voice: 'high' });
    F[k] = true;
    if (['henrik', 'anke', 'karte', 'ende'].every(x => F[x]) && !S.flags.r8talk) { S.flags.r8talk = true; g.toast('Das Gespräch ist vollständig.', 'Die Radiererin hat dir alles gesagt, was sie weiß.', 5); }
    g.persist();
  },
  async stummel(d, g, R) {
    const q = g.quests, S = R.save;
    if (q.done('r8_stub')) { await d.say('Bleistiftstummel', '(Er zeichnet dir eine kleine Möwe auf den Ärmel.) Spitz wie am ersten Tag!', { voice: 'high' }); return; }
    if (q.active('r8_stub') && S.sharpener) {
      await d.say('Bleistiftstummel', 'Mein Anspitzer! (Er dreht sich hinein, es knirscht, Späne fliegen.) Ah. Jetzt sehe ich wieder scharf.', { voice: 'high' });
      q.finish('r8_stub', true); g.save.data.sand += 10;
      g.toast(`Erledigt: ${q.def('r8_stub').title}`, 'Schlafsand +10', 5); g.persist();
      return;
    }
    if (q.active('r8_stub')) { await d.say('Bleistiftstummel', 'Im Südwesten, unter dem grauen Fleck. Ohne Radiergummi kommst du nicht dran. Ich auch nicht, ich bin ja nur ein Stummel.', { voice: 'high' }); return; }
    await d.say('Bleistiftstummel', '(Ein Bleistift, kaum länger als ein Daumen, mit Augen aus Graphit.) Ich bin so stumpf, ich zeichne nur noch Nebel. Mein Anspitzer ist unter einen grauen Fleck gerollt.', { voice: 'high' });
    q.start('r8_stub');
  },
  async dame_r8(d, g, R, npc) {
    const q = g.quests;
    if (q.done('r8_lady')) { await d.say('Alte Dame', 'Der Steg. Natürlich. Er war die ganze Zeit hier.', { voice: 'high' }); return; }
    if (q.active('r8_lady')) { await d.say('Alte Dame', 'Gehen Sie ruhig voraus. Ich bin gezeichnet, ich kann nicht so schnell.', { voice: 'high' }); return; }
    await d.say('Alte Dame', '(Sie ist nur aus Bleistiftstrichen, nur der Stadtplan in ihrer Hand ist farbig.) Junge Frau! Wissen Sie, wo der Steg ist? Auf meinem Plan ist er eingezeichnet. Aber der Plan ist von oben, und wir sind unten.', { voice: 'high' });
    const c = await d.choose(['Kommen Sie mit.', 'Wir kennen uns, oder?']);
    if (c === 1) await d.say('Alte Dame', 'Ja. Von jeder Insel einmal. Sie haben mich immer hingebracht. Dieses Mal ist es das letzte Mal, glaube ich.', { voice: 'high' });
    q.start('r8_lady');
    npc.follow = true; npc.trail = [];
  },
  // ================================================================ Finale: der Lampenraum
  async henrik_lampe(d, g) {
    await d.say('Henrik', 'Da bist du. Acht Scherben, die ganze Karte. Ich habe hier oben nie gestanden, weißt du. Ich war immer unten, auf dem Wasser, und habe hochgeschaut.', { voice: 'low' });
    const c = await d.choose(['Was soll ich tun?', 'Willst du nach Hause?', 'Danke fürs Fahren.']);
    if (c === 0) await d.say('Henrik', 'Das sagt dir keiner. Der Tisch da. Die Karte. Du weißt schon, was du kannst.', { voice: 'low' });
    if (c === 1) await d.say('Henrik', 'Seit dreiundfünfzig Jahren. Aber ich fahre nicht ohne Licht.', { voice: 'low' });
    if (c === 2) await d.say('Henrik', '(Er tippt an die Mütze.) Gern geschehen. Für dich bin ich jede Strecke zweimal gefahren.', { voice: 'low' });
  },
  async radiererin_lampe(d, g) {
    await d.say('Radiererin', '(Sie sitzt auf dem Kartentisch und baumelt mit den Beinen.) Ich habe nichts mehr zu radieren. Das ist ein komisches Gefühl. Wie Ferien.', { voice: 'high' });
  },
  async ilse_lampe(d, g) {
    const S = g.save.data, all = g.finale ? g.finale.canShared() : false;
    await d.say('Alte Dame', '(Sie hält den Stadtplan, aber sie schaut nicht hinein.) So hoch war ich lange nicht. Von hier sieht man alles, was man gezeichnet hat.', { voice: 'high' });
    if (all) await d.say('Alte Dame', 'Haben Sie einen Stift? Ich glaube, ich könnte noch etwas zeichnen. Eine kleine Insel. Nur eine.', { voice: 'high' });
    else await d.say('Alte Dame', 'Was immer Sie mit der Karte machen, Kind: Machen Sie es mit ruhiger Hand.', { voice: 'high' });
    void S;
  },
};
function DECISIONS_TEXT(g, id) { return g.decisionScene(id); }
