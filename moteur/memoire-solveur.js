// Les reponses du solveur dans un PZL, gardees d'une partie a l'autre (saab, 2026-12-25 : « penser à enregistrer la réponse pour éviter
// de rechercher la fois suivante »). A part des solutions du joueur (interface/verification-puzzle.js) : ce que la machine a calcule
// n'est pas une solution qu'il a trouvee. Pur : interface/solutions-du-solveur.js les range dans l'appareil.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

const REPONSES_DU_SOLVEUR_GARDEES = 500;

// `position` : celle du depart, dans l'orientation d'origine, comme `coups` : la reponse sert alors dans les 12 orientations. La position
// et non le nom du PZL : un PZL My change garde son nom.
function cleDeLaReponseDuSolveur({ position, campGagnant, toursMaximum }, coups) {
  return [position, campGagnant, toursMaximum, ...coups.map((coup) => coup.toLowerCase())].join(' ');
}

function garderLaReponseDuSolveur(memoire, cle, coup) {
  const gardees = Object.entries(memoire).filter(([autre]) => autre !== cle);
  return Object.fromEntries([...gardees, [cle, coup]].slice(-REPONSES_DU_SOLVEUR_GARDEES));
}
