// Un PZL EN COURS DE PARTIE : son etat (resolu, rate, encore en jeu), les tours finis du camp qui doit gagner, et le tirage
// d'une permutation pas encore resolue (extrait de moteur/puzzles.js, regle des 200 lignes). Pur.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : EJECTIONS_POUR_GAGNER (moteur/partie.js), NOMBRE_DE_PERMUTATIONS
// (moteur/permutations.js), puzzlePerduApresCoup (moteur/puzzles.js) viennent de fichiers charges avant celui-ci.

// Ou en est un puzzle en cours ? Prend tous les coups joues depuis la
// position de depart, dans l'ordre (Noir d'abord, toujours — CLAUDE.md),
// et renvoie :
//   { resultat: 'en cours' | 'resolu' | 'perdu', tour, tropTot, verification }, avec `toursRestants`
// (ceux que le gagnant peut encore jouer) sans fin decidee.
// `verification` est celle de verifierSolutionPuzzle sur les seuls coups du
// camp qui doit gagner.
//
// `tropTot` : gagner AVANT le tour demande reste une victoire, mais ce
// n'est pas la solution du puzzle — KAAWA le dit mot pour mot ("Trop
// rapide! ... gagne au tour X/N", _check_pzl_timing).
//
// La regle de fin n'est PAS reecrite ici : elle est demandee a
// puzzlePerduApresCoup, evaluee au moment ou KAAWA l'evalue — juste apres
// le dernier coup du camp qui doit gagner, camp au trait deja passe a
// l'adversaire. C'est ce decalage d'un cran qui fait toute la difficulte
// de cette regle, et il ne doit exister qu'a un seul endroit.
// Au Grand Abalone (saab, 2026-12-02 : « Il faut faire tout GA comme Abalone »), chaque camp joue 2 coups par tour : les coups du
// gagnant sont ceux de son camp (moteur/arbre.js, campDuCoup), et la regle se juge son tour FINI (ses 2 coups). En Abalone, les
// camps alternent : le meme calcul que KAAWA.
function etatDuPuzzle(puzzle, { coupsJoues, ejectionsDuGagnant, vainqueur }) {
  const rangsDuGagnant = coupsJoues.map((_, rang) => rang + 1).filter((rang) => campDuCoup(rang) === puzzle.campGagnant);
  const coupsDuGagnant = rangsDuGagnant.map((rang) => coupsJoues[rang - 1]);
  const verification = verifierSolutionPuzzle(puzzle.branchesSolution, coupsDuGagnant);
  const tour = numeroDeTour(coupsJoues.length);

  if (vainqueur === puzzle.campGagnant) {
    return { resultat: 'resolu', tour, tropTot: tour < puzzle.toursMaximum, verification };
  }
  if (vainqueur) return { resultat: 'perdu', tour, tropTot: false, verification };

  // Nombre de coups joues au moment ou le gagnant venait de finir son
  // dernier tour : c'est LA que la regle se juge — pas avant (au Grand Abalone, apres son 1er coup seulement).
  const coupsAuDernierTourDuGagnant = rangsDuGagnant.at(-1) ?? 0;
  const tourDuGagnantFini = coupsAuDernierTourDuGagnant > 0 && campDuCoup(coupsAuDernierTourDuGagnant + 1) !== puzzle.campGagnant;
  const perdu =
    tourDuGagnantFini &&
    puzzlePerduApresCoup({
      toursMaximum: puzzle.toursMaximum,
      campGagnant: puzzle.campGagnant,
      joueurAuTrait: puzzle.campGagnant === 'noir' ? 'blanc' : 'noir',
      tourCourant: numeroDeTour(coupsAuDernierTourDuGagnant),
      ejectionsDuGagnant,
    });

  const toursRestants = puzzle.toursMaximum - toursFinisDuGagnant(coupsJoues.length, puzzle.campGagnant);
  return { resultat: perdu ? 'perdu' : 'en cours', tour, toursRestants, tropTot: false, verification };
}

// Le camp qui defendait et a gagne, quand l'objectif est manque (tours epuises, ou l'attaquant battu) ; null sinon.
function campQuiATenuLePuzzle(puzzle, etat) {
  if (etat.resultat !== 'perdu') return null;
  return puzzle.campGagnant === 'noir' ? 'blanc' : 'noir';
}

// Le camp qui a defendu jusqu'au dernier tour demande, l'attaquant n'ayant gagne qu'a celui-la ; null sinon. Un PZL a toujours une
// solution : la defense ne peut pas mieux faire, c'est elle qu'on felicite (saab, 2026-12-20 : « il faut mettre Gagné pour le
// défenseur, et Perdu pour l'Attaquant »). Le plateau seulement : la partie, elle, garde son vainqueur, celui des ejections.
function campQuiABienDefendu(puzzle, etat) {
  if (etat.resultat !== 'resolu' || etat.tropTot) return null;
  return puzzle.campGagnant === 'noir' ? 'blanc' : 'noir';
}

// Les tours que `campGagnant` a finis apres `nombreDeCoups` coups d'un PZL (moteur/entrainement.js, plisUtilesDuPuzzle) : au Grand
// Abalone, un tour est fait de 2 coups ; celui qu'il n'a joue qu'a moitie n'est pas fini.
function toursFinisDuGagnant(nombreDeCoups, campGagnant) {
  const siens = Array.from({ length: nombreDeCoups }, (_, i) => i + 1).filter((rang) => campDuCoup(rang) === campGagnant).length;
  return Math.floor(siens / formeDuPlateau().coupsParTour);
}

// Phase 16bis (KAA_aide.txt, chapitre 12, « PERMUTATIONS ALEATOIRES DES PZL » ;
// kaa_engine_ClO_Co.py, _pzl_pick_unsolved_permutation) : quelle orientation
// proposer a l'ouverture d'un puzzle. Tire un index NON ENCORE RESOLU parmi
// les 12 permutations « normales » de moteur/permutations.js — jamais les 12
// « Camp », qui inversent noir et blanc et changeraient donc qui doit gagner.
// Une fois les 12 resolues, KAAWA recommence a toutes les proposer : `resolues`
// compte alors comme si elle etait vide, plutot que de ne plus rien pouvoir
// tirer. `hasard` (0 inclus a 1 exclu, comme Math.random) est injectable pour
// les tests : ce n'est jamais une regle du jeu qui se decide ici, seulement
// QUELLE ORIENTATION du plateau on regarde.
function tirerPermutationNonResolue(resolues, hasard = Math.random) {
  const disponibles = [];
  for (let index = 0; index < NOMBRE_DE_PERMUTATIONS; index++) {
    if (!resolues.includes(index)) disponibles.push(index);
  }
  const choix = disponibles.length > 0 ? disponibles : Array.from({ length: NOMBRE_DE_PERMUTATIONS }, (_, i) => i);
  return choix[Math.floor(hasard() * choix.length)];
}

// Refaire le meme PZL (Same, Revanche) : une AUTRE orientation (saab, 2026-10-28 : « En PZL, si je fais 'Same'
// le PZL doit permuter qd même si la case est cochée, là j'ai tjs le même »). `exclues` : celle qu'on vient de
// jouer et celles qui donnent la meme position ; parmi les autres, les non resolues d'abord, comme
// tirerPermutationNonResolue. Toutes exclues (un PZL que rien ne change) : n'importe laquelle.
function tirerUneAutrePermutation(resolues, exclues, hasard = Math.random) {
  const toutes = Array.from({ length: NOMBRE_DE_PERMUTATIONS }, (_, i) => i);
  const autres = toutes.filter((index) => !exclues.includes(index));
  const nonResolues = autres.filter((index) => !resolues.includes(index));
  const choix = nonResolues.length > 0 ? nonResolues : autres.length > 0 ? autres : toutes;
  return choix[Math.floor(hasard() * choix.length)];
}
