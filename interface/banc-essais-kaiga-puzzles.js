// LabAlone au Grand Abalone, les PUZZLES (saab, 2026-12-02 : « Il faut faire tout GA comme Abalone », « LabAlone GA : Puzzles ») :
// comme ceux d'Abalone (interface/banc-essais-puzzles.js), chaque profil KAIGA attaque chaque PZL du Grand Abalone, la reference
// defend. Noir joue ses 2 coups des le depart d'un PZL ; tout se calcule dans cette forme (moteur/plateau.js, avecLaForme). Une
// victoire peut etre verifiee par le solveur du Grand Abalone (moteur/banc-kaiga.js, questionsDeLaLigneKaiga).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : formeAvecLePremierTour, FORME_GRAND_ABALONE, avecLaForme (moteur/plateau.js),
// lirePosition, ecrirePosition (moteur/notation.js), appliquerCoup (moteur/partie.js), etatDuPuzzle (moteur/puzzles.js),
// profondeurDeKaiga, texteDesPoidsKaiga, lireReponseKaiga, COUPS_PAR_TOUR_KAIGA (moteur/kaiga.js), questionsDeLaLigneKaiga
// (moteur/banc-kaiga.js), rechercheKaigaDuBanc (moteur/niveaux-kaiga.js), resumeDesPuzzles (moteur/banc-puzzles.js), creerKaiga (interface/kaiga.js), creerSolveurGa
// (interface/solveur-ga.js), contenuDesPuzzles (interface/banc-essais-page-puzzles.js), dureeDeReflexionDuBancMs,
// MILLISECONDES_PAR_SECONDE_BANC (interface/banc-essais-partie.js), RECHERCHE_SANS_LIMITE_MS (interface/banc-essais-puzzles.js),
// REPONSE_SANS_COUP_KAIGA (interface/banc-essais-kaiga.js) ne servent qu'une fois la page chargee.

// La forme d'un PZL du Grand Abalone : Noir joue ses 2 coups des le depart.
const formeDesPuzzlesKaiga = () => formeAvecLePremierTour(FORME_GRAND_ABALONE, COUPS_PAR_TOUR_KAIGA);
// Un garde-fou : jamais plus de coups que 2 tours de chaque camp par tour du PZL, et un de plus.
const coupsMaxDuPuzzleKaiga = (puzzle) => 2 * COUPS_PAR_TOUR_KAIGA * (puzzle.toursMaximum + 1);
// La defense complete (saab, 2026-10-08 : « exacte partout, au prix du temps ») : jusqu'au bout du PZL, sans limite de temps.
const LIMITE_DU_SOLVEUR_GA_AU_BANC_S = 120;

// Un PZL : `essai` attaque, `defense` (la reference) defend, chacun a son niveau (moteur/niveaux-kaiga.js) et sa reflexion. Renvoie { ...tache,
// tours, resolu, coups, secondes (celles de l'essai) }, ou null si on l'a arrete.
async function jouerUnPuzzleKaigaDuBanc(tache, essai, defense, kaiga, controle, suivi = () => {}, defenseComplete = false) {
  const { puzzle } = tache;
  const forme = formeDesPuzzlesKaiga();
  const dansSaForme = (faire) => avecLaForme(forme, faire);
  let etat = dansSaForme(() => lirePosition(puzzle.texteBrut));
  const historique = [dansSaForme(() => ecrirePosition(etat))];
  const coups = [];
  let avantLeTour = '';
  let secondes = 0;
  const fin = (resolu) => ({ ...tache, tours: puzzle.toursMaximum, resolu, coups, secondes });
  while (coups.length < coupsMaxDuPuzzleKaiga(puzzle)) {
    if (controle.arret) return null;
    if (controle.pause) await new Promise((resoudre) => (controle.reprendre = resoudre));
    const defend = etat.joueurAuTrait !== puzzle.campGagnant;
    const reglage = defend ? defense : essai;
    const coupsRestants = etat.coupsRestantsAuTrait ?? COUPS_PAR_TOUR_KAIGA;
    // La defense complete est exacte : jusqu'au bout du PZL, et tous les coups (sans elagage).
    const recherche = defend && defenseComplete ? { tours: puzzle.toursMaximum + 1, poids: { ...reglage.poids, elagage: 0 } } : rechercheKaigaDuBanc(reglage);
    const debut = performance.now();
    suivi({ coup: coups.length + 1, camp: defend ? 'défense' : 'essai', debut, profondeur: null, evaluation: null });
    const position = dansSaForme(() => ecrirePosition(etat));
    const texte = await kaiga.chercher(
      { position, joueurNoir: etat.joueurAuTrait === 'noir', coupsRestants, profondeur: profondeurDeKaiga(recherche.tours, coupsRestants), dureeMs: defend && defenseComplete ? RECHERCHE_SANS_LIMITE_MS : dureeDeReflexionDuBancMs(reglage.temps), historique: historique.join('\n'), avantLeTour, poids: texteDesPoidsKaiga(recherche.poids) },
      (progres) => {
        const lu = dansSaForme(() => lireReponseKaiga(etat, progres));
        if (lu) suivi({ profondeur: lu.profondeur, evaluation: lu.evaluation });
      }
    );
    if (!defend) secondes += (performance.now() - debut) / MILLISECONDES_PAR_SECONDE_BANC;
    if (String(texte).startsWith(REPONSE_SANS_COUP_KAIGA)) return fin(defend); // le camp au trait ne peut plus jouer
    const lu = dansSaForme(() => lireReponseKaiga(etat, texte));
    if (!lu) return controle.arret ? null : fin(false); // interrompu, ou KAIGA en erreur
    coups.push(lu.texte);
    const apres = dansSaForme(() => appliquerCoup(etat, lu.coup).etat);
    avantLeTour = apres.joueurAuTrait === etat.joueurAuTrait ? position : '';
    etat = apres;
    historique.push(dansSaForme(() => ecrirePosition(etat)));
    const ejectionsDuGagnant = puzzle.campGagnant === 'noir' ? etat.billesEjecteesBlanches : etat.billesEjecteesNoires;
    const suite = dansSaForme(() => etatDuPuzzle(puzzle, { coupsJoues: coups, ejectionsDuGagnant, vainqueur: etat.vainqueur }));
    if (suite.resultat !== 'en cours') return fin(suite.resultat === 'resolu');
  }
  return fin(false);
}

// La verification d'un PZL gagne par le solveur du Grand Abalone : 'valide' (« Bravo »), 'invalide', 'indetermine' ou 'erreur'.
async function verifierParLeSolveurGa(solveurGa, resultat) {
  const { puzzle } = resultat;
  const questions = avecLaForme(formeDesPuzzlesKaiga(), () => questionsDeLaLigneKaiga(lirePosition(puzzle.texteBrut), resultat.coups, puzzle.campGagnant, puzzle.toursMaximum, puzzle.entree?.finsDuPremierTour));
  let indecis = false;
  for (const question of questions) {
    const { verdict } = await solveurGa.verifier({ ...question, limiteSecondes: LIMITE_DU_SOLVEUR_GA_AU_BANC_S });
    if (verdict === 'invalide' || verdict === 'erreur') return verdict;
    if (verdict === 'indetermine') indecis = true;
  }
  return indecis ? 'indetermine' : 'valide';
}

// Une serie de PZL du Grand Abalone (interface/banc-essais.js la lance), comme serieDePuzzlesDuBanc (interface/banc-essais-series.js).
function serieDePuzzlesKaigaDuBanc(essais, reference, parametres, banc, puzzles) {
  if (puzzles.length === 0) {
    window.alert('Aucun PZL du Grand Abalone entre ces tours : récoltez-en dans les parties (Récolter des puzzles), ou changez les tours mini et maxi.');
    return null;
  }
  const taches = essais.flatMap((_, essai) => puzzles.map((puzzle) => ({ essai, puzzle })));
  const resultats = [];
  const solveurGa = parametres.solveur ? creerSolveurGa() : null;
  const jouer = async (tache, kaiga, suivi) => {
    const resultat = await jouerUnPuzzleKaigaDuBanc(tache, essais[tache.essai], reference, kaiga, banc.controle(), suivi, parametres.defenseComplete);
    if (!resultat) return;
    if (solveurGa && resultat.resolu) {
      suivi({ etape: 'vérification par le solveur du Grand Abalone…' });
      resultat.verdict = await verifierParLeSolveurGa(solveurGa, resultat);
      resultat.resolu = resultat.verdict === 'valide';
    }
    resultats.push(resultat);
  };
  const rendu = () => contenuDesPuzzles({ reference, essais, resultats, resume: resumeDesPuzzles(resultats, essais.length), parametres: { ...parametres, nombreDePuzzles: puzzles.length } });
  const libelle = (tache, numero) => `Puzzle ${numero}/${taches.length} — ${tache.essai + 1}. ${essais[tache.essai].nom} : ${tache.puzzle.nom}`;
  return { taches, jouer, rendu, fait: () => resultats.length, unite: 'puzzles', libelle, creerMachine: creerKaiga };
}
