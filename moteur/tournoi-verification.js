// Un resultat de tournoi coherent, et ceux qui manquent (saab, 2026-12-11 : « je n'ai pas tjs rempli tous les
// résultats, rien ne m'indique qu'il en manque, il faut aussi interdire de mettre Temps etc... si une partie a un score
// final correcte [...] on ne sait pas qui gagne si on met autre chose que score »).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : FINS_DE_PARTIE, FIN_NULLE (moteur/tournoi-suisse-resultats.js) vient d'un
// fichier charge avant celui-ci.

const FIN_AU_SCORE = 'billes';

// Regle d'Abalone : gagne celui qui ejecte le premier les billes d'une victoire (6, 10 au Grand Abalone). `billesNoir` :
// celles que Noir a ejectees. null : la partie ne s'est pas finie au score.
function vainqueurDuScore(billesNoir, billesBlanc, billesPourGagner) {
  if (billesNoir >= billesPourGagner) return 'noir';
  if (billesBlanc >= billesPourGagner) return 'blanc';
  return null;
}

// Un score final ne laisse qu'une fin : Score. Abandon, Temps ou Forfait n'ont lieu qu'avant.
function finsPermises(billesNoir, billesBlanc, billesPourGagner) {
  return vainqueurDuScore(billesNoir, billesBlanc, billesPourGagner) ? [FIN_AU_SCORE] : FINS_DE_PARTIE;
}

// Le resultat a noter pour une ligne de la ronde, ou null s'il est incomplet. `vainqueur` : le nom touche, ou null.
// Le score final decide seul ; Score sans billes d'une victoire attend la suite ; une nulle n'a pas de vainqueur ;
// Abandon, Temps, Forfait attendent le nom touche (saab : « indiquer qu'il faut toucher le gagnant si autre que score »).
function resultatDeLaLigne({ billesNoir, billesBlanc, billesPourGagner, fin, vainqueur }) {
  const auScore = vainqueurDuScore(billesNoir, billesBlanc, billesPourGagner);
  if (auScore) return { vainqueur: auScore, billesNoir, billesBlanc, fin: FIN_AU_SCORE };
  if (fin === FIN_AU_SCORE) return null;
  if (fin === FIN_NULLE) return { vainqueur: null, billesNoir, billesBlanc, fin };
  return vainqueur ? { vainqueur, billesNoir, billesBlanc, fin } : null;
}

// Les parties de la ronde sans resultat : { table, partie }, a partir de 1.
function partiesANoter(ronde) {
  const desTables = ronde.rencontres.flatMap((rencontre, index) =>
    rencontre.resultats.flatMap((resultat, partie) => (resultat ? [] : [{ table: index + 1, partie: partie + 1 }]))
  );
  // Un tournoi tout en PZL (moteur/tournoi-tout-pzl.js) : chaque joueur a sa ligne.
  const desSeuls = (ronde.seuls ?? []).flatMap(({ score }, index) => (score ? [] : [{ table: index + 1, partie: 1 }]));
  return [...desTables, ...desSeuls];
}
