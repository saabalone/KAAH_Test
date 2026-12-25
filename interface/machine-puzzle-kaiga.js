// Le solveur du Grand Abalone joue la machine d'un PZL (saab, 2026-12-04 ; moteur/machine-puzzle-kaiga.js) : en Entrainement, en
// Ceinture (index.html, aideDuPuzzle) et dans les Ceintures des IA de LabAlone (banc-essais-ceintures-kaiga.js). Rien de lui (pas de
// gain force, ou trop long) : KAIGA cherche, comme avant.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : coupDeMemoireDuPuzzleKaiga, questionDeLaMachineDuPuzzleKaiga
// (moteur/machine-puzzle-kaiga.js), creerSolveurGa (interface/solveur-ga.js), etatsDeLaLigneKaiga (moteur/banc-kaiga.js),
// coupsDesPositions (moteur/ia.js), avecLaForme, ecrireCoupNacreSansAmbiguite, couleursDuPlateau ne servent qu'une fois la page chargee.

// Par coup. Le PZL en 4 tours de la Hollandaise demande 14 a 24 s par tour sur l'ordinateur de saab (mesure le 2026-12-04), un
// telephone est plus lent ; les autres, moins d'une seconde.
const LIMITE_DU_SOLVEUR_GA_QUI_JOUE_S = 60;

// Une machine, avec son solveur, cree a la premiere question et garde (sa table reste chaude). `forme` : celle du PZL.
// Renvoie { chercher(puzzle, depart, coups, limiteSecondes) -> promesse du coup en Nacre, ou null ; arreter() }.
function creerMachineDuPuzzleKaiga(forme) {
  let solveur = null;
  const dansSaForme = (faire) => avecLaForme(forme, faire);

  async function chercher(puzzle, depart, coups, limiteSecondes = LIMITE_DU_SOLVEUR_GA_QUI_JOUE_S) {
    const deMemoire = dansSaForme(() => coupDeMemoireDuPuzzleKaiga(puzzle, depart, coups));
    if (deMemoire) return deMemoire;
    solveur ??= creerSolveurGa();
    const { position } = await solveur.jouer({ ...dansSaForme(() => questionDeLaMachineDuPuzzleKaiga(puzzle, depart, coups)), limiteSecondes });
    if (!position) return null;
    return dansSaForme(() => {
      const etat = etatsDeLaLigneKaiga(depart, coups).at(-1);
      const coup = coupsDesPositions(etat, [position])[0];
      return coup ? ecrireCoupNacreSansAmbiguite(couleursDuPlateau(etat.plateau), etat.joueurAuTrait, coup) : null;
    });
  }

  return { chercher, arreter: () => solveur?.arreter() };
}
