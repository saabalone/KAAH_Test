// LA MACHINE D'UN PZL DU GRAND ABALONE, jouee par le solveur (saab, 2026-12-04 : « Oui » a « Faire jouer la machine des PZL GA par le
// solveur, avec les premiers tours gardes en memoire ») : KAIGA, au temps d'une ceinture, ne voyait pas les gains en 3 tours (il faut
// en regarder 5). Son premier tour d'attaque vient de la memoire du PZL (`finsDuPremierTour`, donnees/KAA_PZL_ga.json) : c'est le plus
// long a prouver. Le reste se demande au solveur (solveur/solveur-ga.cpp, ga_jouer). Chaque fonction s'appelle dans la forme du PZL.
//
// `puzzle` : { campGagnant, toursMaximum, finsDuPremierTour } ; `depart` : son etat de depart, tel qu'il est joue ; `coups` : ceux de la
// partie, en Nacre.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : etatsDeLaLigneKaiga, premierTourProuveKaiga (banc-kaiga.js), toursFinisDuGagnant
// (puzzles.js), toutesLesPermutations (permutations.js), tousLesCoupsLegaux (regles.js), appliquerCoup, couleursDuPlateau (partie.js),
// ecrirePosition, ecrireCoupNacreSansAmbiguite (notation.js), COUPS_PAR_TOUR_KAIGA (kaiga.js) viennent de fichiers charges avant
// celui-ci.

// Le coup du premier tour de l'attaque qui mene a un premier tour garde, en Nacre ; null s'il n'y en a pas (la defense au trait, rien
// en memoire, un autre premier coup deja joue). Une position et ses permutations ont la meme valeur : toute orientation convient.
function coupDeMemoireDuPuzzleKaiga(puzzle, depart, coups) {
  const etat = etatsDeLaLigneKaiga(depart, coups).at(-1);
  if (!puzzle.finsDuPremierTour?.length || coups.length >= COUPS_PAR_TOUR_KAIGA || etat.joueurAuTrait !== puzzle.campGagnant) return null;
  const fins = new Set(puzzle.finsDuPremierTour.flatMap((fin) => toutesLesPermutations(fin).map(({ normale }) => normale)));
  const meneAUneFin = (courant, coupsQuiRestent) => {
    if (coupsQuiRestent === 0) return fins.has(ecrirePosition(courant));
    return tousLesCoupsLegaux(couleursDuPlateau(courant.plateau), puzzle.campGagnant).some((coup) => meneAUneFin(appliquerCoup(courant, coup).etat, coupsQuiRestent - 1));
  };
  const couleurs = couleursDuPlateau(etat.plateau);
  const coup = tousLesCoupsLegaux(couleurs, puzzle.campGagnant).find((candidat) => meneAUneFin(appliquerCoup(etat, candidat).etat, COUPS_PAR_TOUR_KAIGA - coups.length - 1));
  return coup ? ecrireCoupNacreSansAmbiguite(couleurs, puzzle.campGagnant, coup) : null;
}

// La question au solveur pour le coup a jouer : { position, noirGagne, traitAuGagnant, coupsRestants, tours (ceux qui restent au
// gagnant, celui en cours compris) }. Apres un premier tour deja prouve gagnant, la defense est perdue : il ne lui reste qu'a perdre le
// plus tard possible, donc a tenir un tour de moins.
function questionDeLaMachineDuPuzzleKaiga(puzzle, depart, coups) {
  const etats = etatsDeLaLigneKaiga(depart, coups);
  const etat = etats.at(-1);
  const traitAuGagnant = etat.joueurAuTrait === puzzle.campGagnant;
  const toursFinis = toursFinisDuGagnant(coups.length, puzzle.campGagnant);
  const defensePerdue = !traitAuGagnant && toursFinis === 1 && premierTourProuveKaiga(etats, puzzle.campGagnant, puzzle.finsDuPremierTour);
  return {
    position: ecrirePosition(etat),
    noirGagne: puzzle.campGagnant === 'noir',
    traitAuGagnant,
    coupsRestants: etat.coupsRestantsAuTrait ?? COUPS_PAR_TOUR_KAIGA,
    tours: Math.max(1, puzzle.toursMaximum - toursFinis - (defensePerdue ? 1 : 0)),
  };
}
