// La verification d'un PZL du GRAND ABALONE (saab, 2026-12-02 : « Il faut faire tout GA comme Abalone ») : le « Bravo » d'un PZL
// d'Abalone (interface/verification-puzzle.js) — une victoire au bon tour n'est la solution que si chaque tour du gagnant gardait
// la victoire forcee. Le solveur du Grand Abalone (interface/solveur-ga.js) prouve, une a une, les positions du debut de ses tours
// (moteur/banc-kaiga.js, questionsDeLaLigneKaiga). Meme facon de rendre compte au bandeau : suivre(...) -> verdict ou null.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : questionsDeLaLigneKaiga (moteur/banc-kaiga.js), lirePosition
// (moteur/notation.js), creerSolveurGa (interface/solveur-ga.js) ne servent qu'une fois la page chargee.

// Au-dela, « indetermine ». Trois minutes : apres le premier tour d'un PZL de la Hollandaise en 3 tours, « gagne en 2 » se prouve
// en 23 a 60 s (mesure le 2026-12-03), et un telephone est plus lent.
const LIMITE_DU_SOLVEUR_GA_PAR_TOUR_S = 180;

// `puzzle` : { toursMaximum, campGagnant, finsDuPremierTour } ; `positionJouee` : sa position de depart, telle qu'elle est jouee ; `rappels` :
// { surVerdict() — reafficher le bandeau ; marquerResolue() — l'orientation resolue }. Renvoie { suivre(coupsAffiches,
// coupsCanoniques, etat) }.
function demarrerVerificationPuzzleKaiga(puzzle, positionJouee, rappels) {
  const resultats = new Map(); // la suite de coups -> son verdict
  let solveurGa = null;
  let resolueMarquee = false;

  async function verifier(coups) {
    solveurGa ??= creerSolveurGa();
    const debut = performance.now();
    const questions = questionsDeLaLigneKaiga(lirePosition(positionJouee), coups, puzzle.campGagnant, puzzle.toursMaximum, puzzle.finsDuPremierTour);
    let indecis = false;
    for (const question of questions) {
      const { verdict } = await solveurGa.verifier({ ...question, limiteSecondes: LIMITE_DU_SOLVEUR_GA_PAR_TOUR_S });
      if (verdict === 'invalide' || verdict === 'erreur') return { verdict, duree: (performance.now() - debut) / 1000, finale: true };
      if (verdict === 'indetermine') indecis = true;
    }
    return { verdict: indecis ? 'indetermine' : 'valide', duree: (performance.now() - debut) / 1000, finale: true };
  }

  // A chaque changement de la partie ; `etat` : moteur/puzzles.js, etatDuPuzzle. Seulement une victoire au bon tour se verifie.
  function suivre(coupsAffiches, coupsCanoniques, etat) {
    if (etat.resultat !== 'resolu' || etat.tropTot) return null;
    const cle = coupsAffiches.join(' ');
    if (resultats.has(cle)) return resultats.get(cle);
    resultats.set(cle, { verdict: 'en cours', finale: true });
    verifier(coupsAffiches).then((lu) => {
      resultats.set(cle, lu);
      if (lu.verdict === 'valide' && !resolueMarquee) {
        resolueMarquee = true;
        rappels.marquerResolue();
      }
      rappels.surVerdict();
    });
    return resultats.get(cle);
  }

  return { suivre };
}
