// LabAlone au GRAND ABALONE (saab, 2026-12-01 : « Dans LabaAlone il faut ajouter GA ») : la regle des parties du banc pour
// KAIGA, comme celle de KAI++ (moteur/banc-essais.js) mais sans livre d'ouvertures. Chaque paire de parties part d'une variante
// GA, puis de quelques coups legaux tires au hasard (la meme graine pour l'aller et la revanche : on compare sur les memes
// debuts) ; la nulle par repetition et la limite de coups. Pur ; chaque fonction s'appelle dans la forme du Grand Abalone
// (moteur/plateau.js, avecLaForme) : le plateau de la partie en cours ne change jamais.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : tousLesCoupsLegaux (moteur/regles.js), appliquerCoup, couleursDuPlateau
// (moteur/partie.js), compterOccurrences, SEUIL_NULLE_PAR_DEFAUT (moteur/nulle.js) viennent de fichiers charges avant celui-ci.

// Une partie de Grand Abalone dure plus longtemps qu'une d'Abalone (10 billes a ejecter, 2 coups par tour) : au-dela, nulle
// (celle de solveur/banc-kaiga.mjs, en ligne de commande).
const COUPS_MAX_BANC_KAIGA = 400;

// Les `nombre` premiers coups depuis `etat` : { etat (apres eux), coups, camps (le camp de chacun) }. Avec `livre(etat)` (le coup du
// livre d'ouvertures, ou null), seulement les siens, et l'ouverture s'arrete des qu'il ne connait plus la position : les machines
// cherchent ensuite (saab, 2026-12-08 : « les 1er coups sembles n'importe quoi » ; « on ne fait que des coup du livre ça fera tjs
// des parties différentes, et dès que ça sort il réfléchit »). Sans livre, des coups legaux tires par `hasard` (moteur/banc-essais.js,
// hasardDuBanc).
function ouvertureDuBancKaiga(etat, nombre, hasard, livre = null) {
  const coups = [];
  const camps = [];
  let courant = etat;
  for (let rang = 0; rang < nombre && !courant.vainqueur; rang++) {
    const legaux = tousLesCoupsLegaux(couleursDuPlateau(courant.plateau), courant.joueurAuTrait);
    if (legaux.length === 0) break;
    const coup = livre ? livre(courant) : legaux[Math.floor(hasard() * legaux.length)];
    if (!coup) break;
    coups.push(coup);
    camps.push(courant.joueurAuTrait);
    courant = appliquerCoup(courant, coup).etat;
  }
  return { etat: courant, coups, camps };
}

// La fin : 'noir' ou 'blanc' (10 ejections), la nulle par repetition (SEUIL_NULLE_PAR_DEFAUT fois la meme position, quel que
// soit le trait, comme en partie) ou celle de la limite de coups ; null si elle continue.
function finDeLaPartieKaigaDuBanc(etat, historique, nombreDeCoups) {
  if (etat.vainqueur) return etat.vainqueur;
  const derniere = historique.at(-1);
  if (derniere !== undefined && compterOccurrences(historique, derniere) >= SEUIL_NULLE_PAR_DEFAUT) return 'nulle (répétition)';
  if (nombreDeCoups >= COUPS_MAX_BANC_KAIGA) return 'nulle (limite)';
  return null;
}

// LA RECOLTE DE PZL au Grand Abalone (saab, 2026-12-02 : « il n'y a pas les PZL dans GA », « Il faut faire tout GA comme Abalone »),
// comme celle d'Abalone (moteur/banc-puzzles.js, recolteDeLaPartie) : en remontant depuis la fin d'une partie gagnee, la plus
// ancienne position d'ou le gagnant force la victoire, puis le moins de tours qui suffit. Un PZL commence toujours un tour (le camp
// au trait a ses 2 coups : Noir joue 2 coups des le depart d'un PZL) ; ses tours sont ceux du gagnant, le dernier compris meme
// s'il gagne a son premier coup. `etats` : chaque position de la ligne, la derniere comprise ; `victoireForcee(etat, tours)` :
// promesse de vrai si le solveur la prouve. Renvoie { etat, tours } ou null.
const debutDeTour = (etat) => etat.coupsRestantsAuTrait === COUPS_PAR_TOUR_KAIGA;

async function recolteDeLaPartieKaiga(etats, gagnant, victoireForcee, { toursMini, toursMaxi }) {
  let trouve = null;
  let toursDuGagnant = 0;
  for (let rang = etats.length - 2; rang >= 0; rang--) {
    const etat = etats[rang];
    if (!debutDeTour(etat)) continue;
    if (etat.joueurAuTrait === gagnant) toursDuGagnant++;
    if (toursDuGagnant < 1) continue; // le perdant au trait, le gagnant n'a plus de tour : rien a prouver
    if (toursDuGagnant > toursMaxi || !(await victoireForcee(etat, toursDuGagnant))) break;
    trouve = { etat, tours: toursDuGagnant };
  }
  if (!trouve) return null;
  while (trouve.tours > 1 && (await victoireForcee(trouve.etat, trouve.tours - 1))) trouve = { ...trouve, tours: trouve.tours - 1 };
  return trouve.tours >= toursMini ? trouve : null;
}

// L'entree KAAWA d'un PZL recolte au Grand Abalone (moteur/banc-puzzles.js, entreeDuPuzzleRecolte : camps inverses si Blanc est au
// trait, Noir commence), avec son plateau (moteur/variantes.js, duPlateau) ; `solutions` : le nombre de premiers tours gagnants
// (Noir gagne), ou ''.
function entreeDuPuzzleRecolteKaiga({ etat, gagnant, tours, numero, date, createur, solutions }) {
  return avecLaForme(FORME_GRAND_ABALONE, () => ({
    ...entreePuzzleMy({
      position: ecrirePosition(etat),
      premierJoueur: etat.joueurAuTrait,
      gagnant,
      typeDePuzzle: 'PZL',
      niveau: niveauDuPuzzle(tours),
      toursMaximum: String(tours),
      solutionsAuPremierCoup: solutions,
      date,
      nomSaisi: `p${numero}`,
      createur,
      debutsDeSolution: '',
    }),
    plateau: FORME_GRAND_ABALONE.nom,
  }));
}

// Chaque position d'une ligne, celle de depart comprise ; elle s'arrete au premier coup illisible.
function etatsDeLaLigneKaiga(depart, coups) {
  const etats = [depart];
  for (const texte of coups) {
    const etat = etats.at(-1);
    const coup = lireCoupNacre(couleursDuPlateau(etat.plateau), etat.joueurAuTrait, texte);
    if (!coup) break;
    etats.push(appliquerCoup(etat, coup).etat);
  }
  return etats;
}

// Le gagnant a-t-il fini son premier tour sur une position deja prouvee gagnante, dans n'importe quelle orientation ?
function premierTourProuveKaiga(etats, campGagnant, finsDuPremierTour = []) {
  if (finsDuPremierTour.length === 0) return false;
  const fin = etats.find((etat, rang) => rang > 0 && etat.joueurAuTrait !== campGagnant && etats[rang - 1].joueurAuTrait === campGagnant);
  return Boolean(fin) && toutesLesPermutations(ecrirePosition(fin)).some(({ normale }) => finsDuPremierTour.includes(normale));
}

// VERIFIER LA SOLUTION JOUEE d'un PZL du Grand Abalone (le « Bravo » des PZL d'Abalone, interface/verification-puzzle.js) : au
// debut de chacun de ses tours apres le premier, le gagnant doit encore forcer la victoire dans les tours qui lui restent — la
// reponse du perdant ne peut pas la lui enlever, seul son tour d'avant l'a pu. Les questions au solveur du Grand Abalone
// (solveur/solveur-ga.cpp, ga_verifier : Noir au trait, camps echanges si c'est Blanc) : [{ position, noirGagne, tours, rang (le
// nombre de coups joues avant elle) }]. `depart` : la position du PZL, dans la forme de la partie ; `coups` : ses coups en Nacre ;
// `finsDuPremierTour` : les positions apres ses premiers tours deja prouves gagnants (champ du meme nom dans KAA_PZL_ga.json, saab,
// 2026-12-03 : « Il n'y a pas les sol en mémoire? ») ; la partie y passe, dans n'importe quelle orientation : la question du
// 2e tour est deja resolue, elle ne se pose pas.
function questionsDeLaLigneKaiga(depart, coups, campGagnant, toursMaximum, finsDuPremierTour = []) {
  const etats = etatsDeLaLigneKaiga(depart, coups);
  const questions = [];
  const premierTourProuve = premierTourProuveKaiga(etats, campGagnant, finsDuPremierTour);
  let toursDuGagnant = 0;
  etats.forEach((etat, rang) => {
    if (etat.vainqueur || etat.joueurAuTrait !== campGagnant || !debutDeTour(etat)) return;
    toursDuGagnant++;
    if (toursDuGagnant < 2) return; // le premier : le PZL lui-meme, deja prouve
    if (toursDuGagnant === 2 && premierTourProuve) return;
    const position = ecrirePosition(etat);
    questions.push({ position: etat.joueurAuTrait === 'blanc' ? inverserLesCamps(position) : position, noirGagne: true, tours: toursMaximum - toursDuGagnant + 1, rang });
  });
  return questions;
}

// Les tours d'une partie : chaque fois que Noir reprend la main, un tour commence. `camps` : le camp de chaque coup.
const toursDuBancKaiga = (camps) => camps.filter((camp, rang) => camp === 'noir' && camps[rang - 1] !== 'noir').length + (camps[0] === 'blanc' ? 1 : 0);
