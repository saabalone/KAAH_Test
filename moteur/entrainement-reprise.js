// Les jeux gagnes a la ceinture JUSTE AU-DESSUS comptent dans la serie de la ceinture visee (saab, 2026-12-21 : « pour éviter
// qu'un débutant saute directement plusieurs ceintures, on va valider seulement pour la ceinture précédente, s'il la rate
// aussi il devra repasser les PZL car il aura sauté 2 ceintures sans réussir »). Ceux d'une ceinture plus basse ne comptent
// jamais plus haut. Il reste toujours un jeu a jouer : la serie se finit par une partie (moteur/entrainement-serie.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : placePourUnJeu (moteur/entrainement-propositions.js) vient d'un
// fichier charge avant celui-ci ; complet (moteur/entrainement-serie.js) aussi.

// `regles` : celles de la serie visee (moteur/entrainement-lecture.js, reglesDeSerieDuGrade) ; `jeuxDeLaCible` : les noms
// de ses jeux. Renvoie le parcours avec ces jeux reussis, ou le meme s'il n'y a rien a reprendre.
function reprendreLesJeuxDuDessus(parcours, regles, jeuxDeLaCible) {
  if (parcours.cible === null || parcours.aConfirmer) return parcours;
  const gagnesAuDessus = parcours.gagnes?.[parcours.cible + 1] ?? [];
  let suite = complet(parcours);
  for (const nom of gagnesAuDessus) {
    if (suite.valides.length >= regles.jeuxParSerie - 1) break;
    if (!jeuxDeLaCible.includes(nom) || !placePourUnJeu(suite, nom, regles)) continue;
    const enCours = Object.fromEntries(Object.entries(suite.enCours).filter(([autre]) => autre !== nom));
    suite = { ...suite, enCours, valides: [...suite.valides, nom] };
  }
  return suite.valides.length === complet(parcours).valides.length ? parcours : suite;
}
