// Les SOLUTIONS DISTINCTES d'un PZL (saab, 2026-12-04 : « saab style la solution qui utilise le moins de billes, celle qui en utilise plus
// s'appelle Fight style » ; « c'est du saab style tous ce qui utilise moins de billes ») : le meme coup joue avec plus ou moins de billes,
// qu'il pousse, avance ou glisse de cote, est une seule solution ; les 2 coups d'un tour du Grand Abalone dans l'autre ordre aussi.
// Le solveur du Grand Abalone compte de meme (solveur/solveur-ga.cpp, solutionsDistinctes).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : tousLesCoupsLegaux, directionsEgales (moteur/regles.js), appliquerCoup,
// couleursDuPlateau (moteur/partie.js), lirePosition, ecrirePosition (moteur/notation.js) viennent de fichiers charges avant celui-ci.

// Le coup de Noir (un PZL fait toujours commencer Noir) qui mene d'une position a l'autre, ou null.
function coupEntre(avant, apres) {
  const etat = lirePosition(avant);
  return tousLesCoupsLegaux(couleursDuPlateau(etat.plateau), 'noir').find((coup) => ecrirePosition(appliquerCoup(etat, coup).etat) === apres) ?? null;
}

// La meme direction, et les billes de l'un comprises dans celles de l'autre.
function memeCoupAuNombrePres(a, b) {
  const [petit, grand] = a.billes.length <= b.billes.length ? [a, b] : [b, a];
  return directionsEgales(a.direction, b.direction) && petit.billes.every((bille) => grand.billes.includes(bille));
}

// `a`, `b` : les coups d'un premier tour (un seul en Abalone, 2 au plus au Grand Abalone, dans un ordre ou dans l'autre).
function memeSolution(a, b) {
  if (a.length !== b.length) return false;
  const pareils = (autres) => a.every((coup, rang) => memeCoupAuNombrePres(coup, autres[rang]));
  return pareils(b) || pareils([...b].reverse());
}

// `solutions` : [{ coups, ... }]. Une par groupe de memes solutions (de proche en proche), celle qui joue le moins de billes.
function solutionsDistinctes(solutions) {
  let groupes = [];
  for (const solution of solutions) {
    const siens = groupes.filter((groupe) => groupe.some((autre) => memeSolution(autre.coups, solution.coups)));
    groupes = [...groupes.filter((groupe) => !siens.includes(groupe)), [...siens.flat(), solution]];
  }
  const billes = ({ coups }) => coups.reduce((somme, coup) => somme + coup.billes.length, 0);
  return groupes.map((groupe) => groupe.reduce((legere, autre) => (billes(autre) < billes(legere) ? autre : legere)));
}
