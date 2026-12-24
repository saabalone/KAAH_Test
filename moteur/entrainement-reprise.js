// Les jeux gagnes a la ceinture JUSTE AU-DESSUS comptent dans la serie de la ceinture visee (saab, 2026-12-21 : « pour éviter
// qu'un débutant saute directement plusieurs ceintures, on va valider seulement pour la ceinture précédente, s'il la rate
// aussi il devra repasser les PZL car il aura sauté 2 ceintures sans réussir »). Ceux d'une ceinture plus basse ne comptent
// jamais plus haut. Il reste toujours un jeu a jouer : la serie se finit par une partie (moteur/entrainement-serie.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : placePourUnJeu (moteur/entrainement-propositions.js) vient d'un
// fichier charge avant celui-ci ; complet, serieComplete (moteur/entrainement-serie.js) aussi.

// `regles` : celles de la serie visee (moteur/entrainement-lecture.js, reglesDeSerieDuGrade) ; `jeuxDeLaCible` : les noms
// de ses jeux. Renvoie le parcours avec ces jeux reussis, ou le meme s'il n'y a rien a reprendre.
function reprendreLesJeuxDuDessus(parcours, regles, jeuxDeLaCible) {
  if (parcours.cible === null || parcours.aConfirmer) return parcours;
  const gagnesAuDessus = parcours.gagnes?.[parcours.cible + 1] ?? [];
  const suite = avecDesJeuxReussis(complet(parcours), gagnesAuDessus, regles, jeuxDeLaCible, regles.jeuxParSerie - 1);
  return suite.valides.length === complet(parcours).valides.length ? parcours : suite;
}

// Les `noms` qui ont leur place dans la serie (jusqu'a `nombreMax` jeux) y sont reussis.
function avecDesJeuxReussis(parcours, noms, regles, jeuxDeLaCible, nombreMax) {
  let suite = parcours;
  for (const nom of noms) {
    if (suite.valides.length >= nombreMax) break;
    if (!jeuxDeLaCible.includes(nom) || !placePourUnJeu(suite, nom, regles)) continue;
    const enCours = Object.fromEntries(Object.entries(suite.enCours).filter(([autre]) => autre !== nom));
    suite = { ...suite, enCours, valides: [...suite.valides, nom] };
  }
  return suite;
}

// Les jeux perdus a un ANCIEN echec (saab, 2026-12-24 : 14 jeux reussis sur 15 a la Marron, effaces au 3e jeu recommence ;
// depuis, un jeu reussi reste acquis) : la liste `gagnes` de la ceinture visee les a gardes, ils reviennent dans sa serie.
// Rien n'est rendu la ou toute la serie repart de zero (6e au 10e Dan), a une ceinture perdue apres une pause (a repasser),
// ni a plusieurs victoires par jeu (`gagnes` n'en dit pas le nombre). Renvoie { parcours, rendus (combien) }.
function rendreLesJeuxPerdus(parcours, regles, jeuxDeLaCible) {
  const inchange = { parcours, rendus: 0 };
  const { cible, ceinture, precedente } = parcours;
  const ceinturePerdue = precedente !== null && precedente > ceinture;
  if (cible === null || parcours.aConfirmer || regles.reinitialiserTousLesJeux || regles.victoiresParJeu > 1 || ceinturePerdue) return inchange;
  const avant = complet(parcours);
  const suite = avecDesJeuxReussis(avant, parcours.gagnes?.[cible] ?? [], regles, jeuxDeLaCible, regles.jeuxParSerie);
  const rendus = suite.valides.length - avant.valides.length;
  if (rendus === 0) return inchange;
  return { parcours: suite.valides.length < regles.jeuxParSerie ? suite : serieComplete(suite, suite.gagnes, regles).parcours, rendus };
}
