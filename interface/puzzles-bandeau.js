// Le BANDEAU d'un PZL en cours de partie (extrait d'interface/puzzles.js, regle des 200 lignes) : l'objectif, le tour,
// puis le verdict du solveur ; et la case Solveur de la boite Puzzles. Aussi l'objectif en clair (« Noir gagne en 3
// tours »), que la liste des Puzzles ecrit a cote de chaque nom.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : SUFFIXE_VERSION_KAAH_TEST (version.js).

// "Noir gagne en 3 tours" plutot que "xtr3x1" : le marqueur de KAAWA est
// une convention de nom de fichier, pas une phrase pour un joueur.
const decrireObjectif = (puzzle) => lignesDeLObjectif(puzzle).join(' ');
// En deux lignes, pour l'ecrire en grand.
function lignesDeLObjectif(puzzle) {
  const camp = puzzle.campGagnant === 'noir' ? 'Noir' : 'Blanc';
  const tours = puzzle.toursMaximum === 1 ? '1 tour' : `${puzzle.toursMaximum} tours`;
  return [`${camp} gagne`, `en ${tours}`];
}

// Le bandeau qui suit un puzzle EN COURS de partie : l'objectif, puis le
// verdict des que la partie bascule. `element` est masque tant qu'aucun
// puzzle n'est charge — une partie ordinaire ne doit rien voir de tout ca.
// `etat` vient de moteur.etatDuPuzzle ; `verdict` (phase 28, interface/
// verification-puzzle.js) : celui du solveur pour une victoire au bon tour,
// ou null. `etiquette` (facultative) : les reglages PZL a usage unique encore
// en attente (KAAWA : "[offset:2, seuil:1s]").
// La case Solveur de la boite Puzzles (saab, 2026-10-08) : dans une version de
// travail seulement ; la version publiee verifie toujours. Retenue sur cet appareil.
const CLE_SOLVEUR_PUZZLES = 'kaah-solveur-puzzles';

function solveurDesPuzzlesActif() {
  if (SUFFIXE_VERSION_KAAH_TEST === '') return true;
  try {
    return window.localStorage.getItem(CLE_SOLVEUR_PUZZLES) !== 'non';
  } catch {
    return true;
  }
}

function choisirSolveurDesPuzzles(actif) {
  try {
    window.localStorage.setItem(CLE_SOLVEUR_PUZZLES, actif ? 'oui' : 'non');
  } catch {
    // Tant pis : le solveur reste actif a la prochaine ouverture.
  }
}

// `enDefense` : c'est la machine qui attaquait ; l'objectif manque est alors la victoire du joueur (saab, 2026-12-19).
function afficherEtatPuzzle(element, puzzle, etat, verdict = null, etiquette = '', enDefense = false) {
  if (!puzzle) {
    element.hidden = true;
    return;
  }
  element.hidden = false;
  const ton = tonDuPuzzle(etat, verdict, enDefense);
  // `bandeau-puzzle-final` : une fin de puzzle doit SE VOIR (saab : "pas assez
  // visible, le faire clignoter") — gros, fond de couleur, clignotant (styles.css).
  element.className = `bandeau-puzzle bandeau-puzzle-${ton}${etat.resultat === 'en cours' ? '' : ' bandeau-puzzle-final'}`;
  const suffixe = etiquette ? ` ${etiquette}` : '';
  if (etat.resultat !== 'en cours') {
    element.textContent = `${decrireObjectif(puzzle)} — ${enDefense ? phraseDeLaDefense(puzzle, etat) : phraseDeResultat(etat, verdict)}${suffixe}`;
    return;
  }
  // En grand, le but puis les tours qui restent (saab, 2026-12-13 : « il n'apparait qu'en petit », « afficher "plus que n tours" »).
  const ligne = (classe, texte) => Object.assign(document.createElement('div'), { className: classe, textContent: texte });
  element.replaceChildren(ligne('but-du-puzzle', decrireObjectif(puzzle)), ligne('tours-restants-du-puzzle', texteDesToursRestants(etat.toursRestants)), ...(suffixe ? [ligne('', suffixe)] : []));
}

// 0 : le gagnant a joue son dernier tour, le verdict suit.
const texteDesToursRestants = (restants) => (restants > 1 ? `Plus que ${restants} tours` : 'Dernier tour');

// La couleur d'une fin de puzzle, partagee par ce bandeau et le cadre de fin
// sur le plateau (index.html) : 'solution' (vert, Bravo), 'refus' (rouge, tout
// "ce n'est pas la solution" — demande de saab), 'incertain' (orange :
// verification en cours, peut-etre, solveur indisponible), 'en-cours' (partie
// pas finie).
// Au joueur qui defend (saab, 2026-12-20 : « le message n'est pas encore adressé au joueur qui défend ») : l'attaque a une solution,
// tenir jusqu'au dernier tour est donc le mieux qu'il puisse faire — les ceintures le comptent reussi (moteur/entrainement.js, issueDuPuzzle).
function phraseDeLaDefense({ campGagnant }, etat) {
  const blancDefend = campGagnant === 'noir';
  if (etat.resultat === 'perdu') return blancDefend ? 'Bravo! Blanc a tenu : il gagne!' : 'Bravo! Noir a tenu : il gagne!';
  if (etat.tropTot) return blancDefend ? 'Trop tôt! Blanc pouvait tenir plus longtemps.' : 'Trop tôt! Noir pouvait tenir plus longtemps.';
  return blancDefend ? "Bien défendu! Blanc a tenu jusqu'au dernier tour." : "Bien défendu! Noir a tenu jusqu'au dernier tour.";
}

function tonDuPuzzle(etat, verdict, enDefense = false) {
  if (etat.resultat === 'en cours') return 'en-cours';
  if (enDefense) return etat.tropTot ? 'refus' : 'solution';
  if (etat.resultat === 'perdu' || etat.tropTot) return 'refus';
  if (verdict?.verdict === 'valide') return 'solution';
  if (verdict?.verdict === 'invalide') return 'refus';
  return 'incertain';
}

// LE RANG DU COUP FAUTIF N'EST JAMAIS DIT, ni pendant, ni apres. Le dire
// pendant la partie soufflait la reponse (il suffisait d'essayer les coups
// un par un jusqu'a ce que le reproche disparaisse) — mais le dire A LA FIN
// revient exactement au meme : on relance le puzzle en sachant que c'est le
// coup 1 qu'il faut changer (signale par saab, "ca revient au meme que le
// dire sur le coup 1 !"). Le bandeau se contente donc de dire ou en est la
// partie — et, phase 28, le verdict du solveur une fois le puzzle gagne, SANS
// le coup fautif qu'il connait pourtant (moteur/solveur.js, lireReponseSolveur).
//
// Les textes de fin sont ceux de KAAWA, mot pour mot (demande de saab ;
// kaa_board_widget_ClO_Co.py, show_end_options et _apply_sol_result), accents
// en plus.
function phraseDeResultat(etat, verdict) {
  if (etat.resultat === 'resolu') {
    if (etat.tropTot) return "Trop rapide, ce n'est pas la solution! L'adversaire a mal joué!";
    return phraseDuVerdict(verdict);
  }
  return "Ce n'est pas la solution! Nombre de tours dépassé sans atteindre l'objectif.";
}

const DEMANDE_D_ENVOI = 'Copie-colle le nom du PZL et la séquence et envoie-les sur mon WhatsApp.';

// Une verification qui a pris plus que le seuil pzl.save_threshold_sec le dit
// (KAAWA : popup "Vérification lente") — la prochaine fois, le cache repondra.
function phraseDuVerdict(verdict) {
  if (!verdict || verdict.verdict === 'en cours') return 'Gagné — vérification par le solveur…';
  if (verdict.verdict === 'valide') {
    return verdict.lente ? `Bravo! C'est la solution! (vérifié en ${Math.round(verdict.duree)} s, mis en cache)` : "Bravo! C'est la solution!";
  }
  if (verdict.verdict === 'invalide') return "Ce n'est pas la solution!";
  if (verdict.verdict === 'indetermine') return `C'est peut-être la solution! Mais ça demande vérification. ${DEMANDE_D_ENVOI}`;
  if (verdict.raison === 'SOLVEUR_INDISPONIBLE') {
    return `Vérification impossible (solveur introuvable sur cet appareil). ${DEMANDE_D_ENVOI}`;
  }
  return `Erreur du solveur pendant la vérif. ${DEMANDE_D_ENVOI}`;
}
