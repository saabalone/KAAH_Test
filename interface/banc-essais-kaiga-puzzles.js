// LabAlone au Grand Abalone, les PUZZLES (saab, 2026-12-02 : « Il faut faire tout GA comme Abalone », « LabAlone GA : Puzzles ») :
// comme ceux d'Abalone (interface/banc-essais-puzzles.js), chaque profil KAIGA attaque chaque PZL du Grand Abalone, la reference
// defend. Noir joue ses 2 coups des le depart d'un PZL ; tout se calcule dans cette forme (moteur/plateau.js, avecLaForme). Une
// victoire peut etre verifiee par le solveur du Grand Abalone (moteur/banc-kaiga.js, questionsDeLaLigneKaiga).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : formeAvecLePremierTour, FORME_GRAND_ABALONE, avecLaForme (moteur/plateau.js),
// lirePosition, ecrirePosition, lireCoupNacre (moteur/notation.js), appliquerCoup, couleursDuPlateau (moteur/partie.js), etatDuPuzzle (moteur/puzzles.js), numeroDeTour (moteur/arbre.js),
// profondeurDeKaiga, texteDesPoidsKaiga, lireReponseKaiga, COUPS_PAR_TOUR_KAIGA (moteur/kaiga.js), questionsDeLaLigneKaiga
// (moteur/banc-kaiga.js), rechercheKaigaDuBanc (moteur/niveaux-kaiga.js), resumeDesPuzzles (moteur/banc-puzzles.js), creerKaiga (interface/kaiga.js), creerSolveurGa
// (interface/solveur-ga.js), contenuDesPuzzles (interface/banc-essais-page-puzzles.js), dureeDeReflexionDuBancMs,
// MILLISECONDES_PAR_SECONDE_BANC (interface/banc-essais-partie.js), TEMPS_SANS_LIMITE_BANC (interface/banc-essais-champs.js),
// REPONSE_SANS_COUP_KAIGA (interface/banc-essais-kaiga.js), etatsDesCoupsDuBanc (moteur/banc-reprise.js) ne servent qu'une fois la page chargee.

// La forme d'un PZL du Grand Abalone : Noir joue ses 2 coups des le depart.
const formeDesPuzzlesKaiga = () => formeAvecLePremierTour(FORME_GRAND_ABALONE, COUPS_PAR_TOUR_KAIGA);
// Un garde-fou : jamais plus de coups que 2 tours de chaque camp par tour du PZL, et un de plus.
const coupsMaxDuPuzzleKaiga = (puzzle) => 2 * COUPS_PAR_TOUR_KAIGA * (puzzle.toursMaximum + 1);
// La defense complete (saab, 2026-10-08 : « exacte partout, au prix du temps ») : jusqu'au bout du PZL, sans limite de temps.
const LIMITE_DU_SOLVEUR_GA_AU_BANC_S = 120;

// Un PZL joue jusqu'au bout. `reglageDe(camp, nombreDeCoupsJoues)` : comment `camp` cherche son coup, { nom (dans le suivi), temps (s),
// tours, poids, solveur (facultatif : interface/machine-puzzle-kaiga.js, qui joue avant KAIGA) }. Renvoie { coups, suite (moteur/puzzles.js, etatDuPuzzle ; null si la partie s'est arretee avant), campBloque (le camp
// qui ne pouvait plus jouer, ou null), secondes ({ noir, blanc }) }, ou null si on l'a arrete. `reprise` : comme une partie
// (interface/banc-essais-partie.js, jouerUnePartieDuBanc) ; le point : { coups, secondes }.
async function deroulerLePuzzleKaiga(puzzle, reglageDe, kaiga, controle, suivi, reprise = {}) {
  const { garder = () => {} } = reprise;
  const forme = formeDesPuzzlesKaiga();
  const dansSaForme = (faire) => avecLaForme(forme, faire);
  const depart = dansSaForme(() => lirePosition(puzzle.texteBrut));
  const rejoues = reprise.depart ? dansSaForme(() => etatsDesCoupsDuBanc(depart, reprise.depart.coups)) : null;
  let etat = rejoues?.at(-1) ?? depart;
  const historique = dansSaForme(() => (rejoues ?? [depart]).map(ecrirePosition));
  const coups = rejoues ? [...reprise.depart.coups] : [];
  const secondes = rejoues ? { ...reprise.depart.secondes } : { noir: 0, blanc: 0 };
  // Au 2e coup d'un tour : la position d'avant le tour, qu'il ne redonne jamais.
  let avantLeTour = rejoues && rejoues.length > 1 && rejoues.at(-1).joueurAuTrait === rejoues.at(-2).joueurAuTrait ? historique.at(-2) : '';
  if (coups.length > 0) suivi({ coupsJoues: [...coups] });
  const arreteeAvantLaFin = (campBloque) => ({ coups, suite: null, campBloque, secondes });
  while (coups.length < coupsMaxDuPuzzleKaiga(puzzle)) {
    if (controle.arret) return null;
    if (controle.pause) await new Promise((resoudre) => (controle.reprendre = resoudre));
    const camp = etat.joueurAuTrait;
    const { nom, temps, tours, poids, solveur } = reglageDe(camp, coups.length);
    const coupsRestants = etat.coupsRestantsAuTrait ?? COUPS_PAR_TOUR_KAIGA;
    const debut = performance.now();
    suivi({ coup: coups.length + 1, tour: dansSaForme(() => numeroDeTour(coups.length + 1)), camp: nom, debut, profondeur: null, evaluation: null });
    const position = dansSaForme(() => ecrirePosition(etat));
    const duSolveur = solveur ? await solveur.chercher(puzzle, depart, coups) : null;
    if (controle.arret) return null;
    const texte = duSolveur ? null : await kaiga.chercher(
      { position, joueurNoir: camp === 'noir', coupsRestants, profondeur: profondeurDeKaiga(tours, coupsRestants), dureeMs: dureeDeReflexionDuBancMs(temps), historique: historique.join('\n'), avantLeTour, poids: texteDesPoidsKaiga(poids) },
      (progres) => {
        const lu = dansSaForme(() => lireReponseKaiga(etat, progres));
        if (lu) suivi({ profondeur: lu.profondeur, evaluation: lu.evaluation });
      }
    );
    secondes[camp] += (performance.now() - debut) / MILLISECONDES_PAR_SECONDE_BANC;
    if (String(texte).startsWith(REPONSE_SANS_COUP_KAIGA)) return arreteeAvantLaFin(camp);
    const lu = duSolveur
      ? { texte: duSolveur, coup: dansSaForme(() => lireCoupNacre(couleursDuPlateau(etat.plateau), camp, duSolveur)) }
      : dansSaForme(() => lireReponseKaiga(etat, texte));
    if (!lu) return controle.arret ? null : arreteeAvantLaFin(null); // interrompu, ou KAIGA en erreur
    coups.push(lu.texte);
    suivi({ coupsJoues: [...coups] }); // pour la regarder en cours
    const apres = dansSaForme(() => appliquerCoup(etat, lu.coup).etat);
    avantLeTour = apres.joueurAuTrait === camp ? position : '';
    etat = apres;
    historique.push(dansSaForme(() => ecrirePosition(etat)));
    const ejectionsDuGagnant = puzzle.campGagnant === 'noir' ? etat.billesEjecteesBlanches : etat.billesEjecteesNoires;
    const suite = dansSaForme(() => etatDuPuzzle(puzzle, { coupsJoues: coups, ejectionsDuGagnant, vainqueur: etat.vainqueur }));
    if (suite.resultat !== 'en cours') return { coups, suite, campBloque: null, secondes };
    garder({ coups: [...coups], secondes: { ...secondes } });
  }
  return arreteeAvantLaFin(null);
}

// Un PZL des Puzzles : `essai` attaque, `defense` (la reference) defend, chacun a son niveau (moteur/niveaux-kaiga.js) et sa reflexion.
// Renvoie { ...tache, tours, resolu, coups, secondes (celles de l'essai) }, ou null si on l'a arrete. `reprise` : deroulerLePuzzleKaiga.
async function jouerUnPuzzleKaigaDuBanc(tache, essai, defense, kaiga, controle, suivi = () => {}, defenseComplete = false, reprise = {}) {
  const { puzzle } = tache;
  const reglageDe = (camp) => {
    if (camp === puzzle.campGagnant) return { nom: 'essai', temps: essai.temps, ...rechercheKaigaDuBanc(essai) };
    // La defense complete est exacte : jusqu'au bout du PZL, tous les coups (sans elagage), sans limite de temps.
    if (defenseComplete) return { nom: 'défense', temps: TEMPS_SANS_LIMITE_BANC, tours: puzzle.toursMaximum + 1, poids: { ...defense.poids, elagage: 0 } };
    return { nom: 'défense', temps: defense.temps, ...rechercheKaigaDuBanc(defense) };
  };
  const ligne = await deroulerLePuzzleKaiga(puzzle, reglageDe, kaiga, controle, suivi, reprise);
  if (!ligne) return null;
  const { coups, suite, campBloque, secondes } = ligne;
  // Le defenseur qui ne peut plus jouer a perdu.
  const resolu = suite ? suite.resultat === 'resolu' : campBloque !== null && campBloque !== puzzle.campGagnant;
  return { ...tache, tours: puzzle.toursMaximum, resolu, coups, secondes: secondes[puzzle.campGagnant] };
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
// `reprise` : un banc exporte a reprendre, comme la-bas.
function serieDePuzzlesKaigaDuBanc(essais, reference, parametres, banc, puzzles, reprise = null) {
  if (puzzles.length === 0) {
    window.alert('Aucun PZL du Grand Abalone entre ces tours : récoltez-en dans les parties (Récolter des puzzles), ou changez les tours mini et maxi.');
    return null;
  }
  const taches = reprise?.taches ?? essais.flatMap((_, essai) => puzzles.map((puzzle) => ({ essai, puzzle })));
  const resultats = [...(reprise?.resultats ?? [])];
  const faites = tachesDejaFaites(resultats);
  const points = pointsDeReprise(reprise);
  const solveurGa = parametres.solveur ? creerSolveurGa() : null;
  const jouer = async (tache, kaiga, suivi) => {
    const resultat = await jouerUnPuzzleKaigaDuBanc(tache, essais[tache.essai], reference, kaiga, banc.controle(), suivi, parametres.defenseComplete, points.de(tache));
    if (!resultat) return;
    if (solveurGa && resultat.resolu) {
      suivi({ etape: 'vérification par le solveur du Grand Abalone…' });
      resultat.verdict = await verifierParLeSolveurGa(solveurGa, resultat);
      resultat.resolu = resultat.verdict === 'valide';
    }
    resultats.push(resultat);
    points.oublier(tache);
  };
  const rendu = () => contenuDesPuzzles({ reference, essais, resultats, resume: resumeDesPuzzles(resultats, essais.length), parametres: { ...parametres, nombreDePuzzles: puzzles.length } });
  const libelle = (tache, numero) => `Puzzle ${numero}/${taches.length} — ${tache.essai + 1}. ${essais[tache.essai].nom} : ${tache.puzzle.nom}`;
  const reprendre = () => ({ sorte: 'puzzles', essais, reference, parametres, taches, resultats, enCours: points.liste() });
  return { taches, jouer, rendu, fait: () => resultats.length, unite: 'puzzles', libelle, creerMachine: creerKaiga, reprise: reprendre, dejaFaite: (tache) => faites.has(cleDeTacheDuBanc(tache)) };
}
