// Ce qui entoure le solveur (phase 28, PLAN.md) : lire ses reponses, et le
// cache `sol_starts` des puzzles au format EXACT de KAAWA. Pur, sans DOM ni
// stockage ni worker (interface/solveur.js et interface/verification-
// puzzle.js s'en chargent) ; le calcul lui-meme est le C++ de saab, compile
// tel quel (solveur/).
//
// Les fonctions sol_starts reproduisent kaa_engine_ClO_Co.py
// (_sol_branch_to_compact, _sol_parse_branch, _sol_merge_branches,
// _pzl_cache_max_tour, _check_pzl_solution etape 1, pzl_check_move_realtime),
// comparees a leur execution reelle (tests/reference-sol-starts-kaawa.json).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : COUP_NACRE et
// verifierSolutionPuzzle viennent de moteur/puzzles.js, charge avant.

// Une reponse de kaah_verifier (solveur/kaah-solveur.cpp) :
//   "VALID" | "INVALID <RAISON> [<rang> <coup>]" | "INDETERMINE" | "ERREUR ...".
// Un calcul interrompu par sa limite de temps n'est JAMAIS un echec : rien
// n'a ete prouve (test 4).
function lireReponseSolveur(texte) {
  const [mot, raison = null, rang = null, coup = null] = String(texte).trim().split(/\s+/);
  if (mot === 'VALID') return { verdict: 'valide', raison: null, rang: null, coup: null };
  if (mot === 'INDETERMINE') return { verdict: 'indetermine', raison: null, rang: null, coup: null };
  if (mot === 'INVALID') {
    return { verdict: 'invalide', raison, rang: rang === null ? null : Number(rang), coup };
  }
  return { verdict: 'erreur', raison, rang: null, coup: null };
}

// Une reponse de kaah_sequence (solveur/kaah-solveur.cpp ; saab, 2026-11-06 : « Ok ajoute ») : "SEQUENCE <demi-coups>"
// puis une ligne "<nacre> <position apres le coup>" par coup | "TIENT" puis la ligne du
// coup du perdant qui ne laisse plus aucun gain | "AUCUNE" (pas de gain) | "INDETERMINE" | "ERREUR ...".
// Renvoie { verdict, demiCoups, coups: [{ nacre, position }] }.
function lireSequenceDuSolveur(texte) {
  const [entete, ...lignes] = String(texte).trim().split('\n');
  const [mot, demiCoups] = entete.trim().split(/\s+/);
  const vide = { demiCoups: null, coups: [] };
  if (mot === 'AUCUNE') return { verdict: 'invalide', ...vide };
  if (mot === 'INDETERMINE') return { verdict: 'indetermine', ...vide };
  if (mot !== 'SEQUENCE' && mot !== 'TIENT') return { verdict: 'erreur', ...vide };
  const coups = lignes.map((ligne) => {
    const [nacre, position] = ligne.trim().split(/\s+/);
    return { nacre, position };
  });
  return mot === 'TIENT' ? { verdict: 'tient', demiCoups: null, coups } : { verdict: 'valide', demiCoups: Number(demiCoups), coups };
}

// _sol_branch_to_compact : les coups joues (gagnant et perdant alternes, Noir
// d'abord) deviennent "1.e6c6/b6a5 2.d5d7/d8e9 3.d7b5". `decalageDuGagnant` :
// 0 si Noir gagne, 1 si Blanc gagne — le coup du perdant range au tour N est
// alors celui qui PRECEDE le N-ieme coup de Blanc (KAAWA, tel quel).
// `tourMax` (null = pas de limite) : voir tourMaxEnCache. `sansPerdantJusquAuTour` :
// tours dont le coup du perdant n'a pas ete reverifie, donc pas certifie.
function brancheCompacte(coups, decalageDuGagnant, tourMax = null, sansPerdantJusquAuTour = 0) {
  const gagnant = coups.filter((_, rang) => rang % 2 === decalageDuGagnant);
  const perdant = coups.filter((_, rang) => rang % 2 !== decalageDuGagnant);
  const morceaux = [];
  for (const [rang, coup] of gagnant.entries()) {
    const tour = rang + 1;
    if (tourMax !== null && tour > tourMax) break;
    let morceau = `${tour}.${coup.toLowerCase()}`;
    if (rang < perdant.length && tour > sansPerdantJusquAuTour) morceau += `/${perdant[rang].toLowerCase()}`;
    morceaux.push(morceau);
  }
  return morceaux.join(' ');
}

// _sol_parse_branch : [tour, coupDuGagnant, coupDuPerdant | null] par tour.
// Deux ecritures acceptees (voir moteur/puzzles.js, coupsDuGagnantDansUneBranche).
function lireBrancheSolution(texte, decalageDuGagnant) {
  const branche = String(texte).trim().toLowerCase();
  if (!branche) return [];
  const nacre = COUP_NACRE.source;
  if (new RegExp(`\\d+\\.${nacre}`).test(branche)) {
    return [...branche.matchAll(new RegExp(`(\\d+)\\.(${nacre})(?:/(${nacre}))?`, 'g'))].map(
      ([, tour, gagnant, perdant]) => [Number(tour), gagnant, perdant ?? null]
    );
  }
  const coups = [...branche.matchAll(new RegExp(nacre, 'g'))].map(([coup]) => coup);
  const gagnant = coups.filter((_, rang) => rang % 2 === decalageDuGagnant);
  const perdant = coups.filter((_, rang) => rang % 2 !== decalageDuGagnant);
  return gagnant.map((coup, rang) => [rang + 1, coup, rang < perdant.length ? perdant[rang] : null]);
}

// _sol_merge_branches : ajoute les nouvelles branches au cache existant (sans
// doublon), puis retire toute branche ENGLOBEE par une autre au moins aussi
// longue (meme coup du gagnant a chaque tour, perdant en plus ou identique).
function fusionnerBranchesSolution(existant, nouvelles) {
  const deja = new Set();
  const toutes = [];
  for (const branche of [...String(existant).split('|'), ...nouvelles]) {
    const propre = branche.trim();
    if (propre && !deja.has(propre)) {
      deja.add(propre);
      toutes.push(propre);
    }
  }
  const englobe = (court, long) => long === court || long.startsWith(`${court}/`);
  const morceaux = toutes.map((branche) => branche.split(' '));
  return toutes
    .filter((_, i) =>
      !morceaux.some(
        (autres, j) =>
          i !== j &&
          autres.length >= morceaux[i].length &&
          morceaux[i].every((morceau, k) => k >= autres.length || englobe(morceau, autres[k]))
      )
    )
    .join(' | ');
}

// _pzl_cache_max_tour : on ne met en cache que les premiers tours — le
// solveur est rapide sur les derniers. `decalage` = pzl.cache_offset_tours.
function tourMaxEnCache(toursMaximum, decalage) {
  return Math.max(1, toursMaximum - decalage);
}

// _check_pzl_solution, etape 1 : la sequence jouee (coups en minuscules, Noir
// d'abord) est-elle DEJA prouvee par le cache ? 'complete' seulement si une
// branche en accord sur TOUS ses coups (gagnant et perdant connus) couvre
// jusqu'a l'avant-dernier tour du gagnant, sans aucun coup de perdant manquant
// avant — un cache tronque ne prouve rien sur la suite. 'partielle' : branche
// en accord mais partie encore trop courte. 'aucune' sinon.
function correspondanceAuCache(solStarts, coupsJoues, campGagnant, toursMaximum) {
  const decalage = campGagnant === 'blanc' ? 1 : 0;
  const gagnant = coupsJoues.filter((_, rang) => rang % 2 === decalage);
  const perdant = coupsJoues.filter((_, rang) => rang % 2 !== decalage);
  const avantDernierDemiCoup = decalage === 0 ? Math.max(1, 2 * toursMaximum - 3) : Math.max(1, 2 * (toursMaximum - 1));
  const tourExige = toursMaximum - 1;
  let meilleure = 'aucune';
  for (const texte of String(solStarts).split('|')) {
    const tours = lireBrancheSolution(texte, decalage);
    if (tours.length === 0) continue;
    const enAccord = tours.every(
      ([tour, coupGagnant, coupPerdant]) =>
        tour <= gagnant.length &&
        gagnant[tour - 1] === coupGagnant &&
        (coupPerdant === null || (tour <= perdant.length && perdant[tour - 1] === coupPerdant))
    );
    if (!enAccord) continue;
    const dernierTour = Math.max(...tours.map(([tour]) => tour));
    const trouPerdant = tours.some(([tour, , coupPerdant]) => tour <= tourExige && coupPerdant === null);
    if (dernierTour < tourExige || trouPerdant) continue;
    if (coupsJoues.length >= avantDernierDemiCoup) return 'complete';
    meilleure = 'partielle';
  }
  return meilleure;
}

// LE DEBUT EN CACHE (saab, 2026-11-28 : « rajouter les début de séquences pour toutes les solutions des PZL longs pour avoir des
// résultat rapides ») : combien de tours de la partie (Noir d'abord) une branche du cache couvre DEJA, coup du gagnant ET coup du
// perdant de chaque tour — un tour sans le coup du perdant ne prouve rien. Jamais le dernier tour : il reste toujours une fin a
// verifier. Le solveur ne prouve alors que la fin (questionDeLaFin), au lieu de tout le PZL depuis le debut.
function toursDuDebutEnCache(solStarts, coupsJoues, campGagnant, toursMaximum) {
  const decalage = campGagnant === 'blanc' ? 1 : 0;
  const gagnant = coupsJoues.filter((_, rang) => rang % 2 === decalage);
  const perdant = coupsJoues.filter((_, rang) => rang % 2 !== decalage);
  let meilleur = 0;
  for (const texte of String(solStarts).split('|')) {
    let tours = 0;
    for (const [tour, coupGagnant, coupPerdant] of lireBrancheSolution(texte, decalage)) {
      if (tour !== tours + 1 || coupPerdant === null || gagnant[tour - 1] !== coupGagnant || perdant[tour - 1] !== coupPerdant) break;
      tours = tour;
    }
    meilleur = Math.max(meilleur, tours);
  }
  return Math.min(meilleur, toursMaximum - 1);
}

// La question au solveur pour la fin d'une partie dont les `tours` premiers tours sont deja prouves : la position apres leurs
// 2 x tours demi-coups (Noir y est de nouveau au trait), les tours et les coups qui restent. `coups` : textes Nacre, Noir d'abord.
function questionDeLaFin(position, coups, tours, toursMaximum) {
  const demiCoups = 2 * tours;
  let etat = { ...lirePosition(position), joueurAuTrait: 'noir' };
  for (const nacre of coups.slice(0, demiCoups)) {
    etat = appliquerCoup(etat, lireCoupNacre(couleursDuPlateau(etat.plateau), etat.joueurAuTrait, nacre)).etat;
  }
  return { position: tours === 0 ? position : ecrirePosition(etat), toursMaximum: toursMaximum - tours, coups: coups.slice(demiCoups) };
}

// pzl_check_move_realtime : faut-il deja lancer le solveur, sans attendre la
// fin ? Des qu'un coup du gagnant sort de toutes les branches connues
// (`branches` : coups du gagnant seuls, voir lireBranchesSolution) — pour que
// le verdict soit pret, ou presque, a la fin du puzzle. Sans aucune branche,
// KAAWA laisse passer le tout premier coup (une sequence d'un coup ne prouve
// rien) et lance au coup suivant du gagnant.
function verificationAnticipeeDue(branches, coupsJoues, decalageDuGagnant) {
  const coupsDuGagnant = coupsJoues.filter((_, rang) => rang % 2 === decalageDuGagnant);
  if (branches.length === 0) return coupsDuGagnant.length >= (decalageDuGagnant === 0 ? 2 : 1);
  return verifierSolutionPuzzle(branches, coupsDuGagnant).ecartAuCoup !== null;
}

// Le coup du GAGNANT garde dans le cache, quand c'est a lui de jouer : la machine qui attaque un PZL le joue sans chercher (saab,
// 2026-12-18 : « les PZL sont lent sur le 1er coup »). La branche doit porter TOUS les coups deja joues, ceux de la defense
// compris : une defense qui n'y est pas gardee ne prouve rien sur la suite. null sinon.
function coupDuGagnantEnCache(solStarts, coupsJoues, campGagnant) {
  const decalage = campGagnant === 'blanc' ? 1 : 0;
  if (coupsJoues.length % 2 !== decalage) return null; // a la defense de jouer
  const gagnant = coupsJoues.filter((_, rang) => rang % 2 === decalage);
  const perdant = coupsJoues.filter((_, rang) => rang % 2 !== decalage);
  for (const texte of String(solStarts).split('|')) {
    const tours = new Map(lireBrancheSolution(texte, decalage).map(([tour, coupGagnant, coupPerdant]) => [tour, { coupGagnant, coupPerdant }]));
    const enAccord = gagnant.every((coup, rang) => tours.get(rang + 1)?.coupGagnant === coup) && perdant.every((coup, rang) => tours.get(rang + 1)?.coupPerdant === coup);
    const coup = tours.get(gagnant.length + 1)?.coupGagnant ?? null;
    if (enAccord && coup) return coup;
  }
  return null;
}

// La reponse du PERDANT gardee dans le cache, quand tous les coups joues (Noir
// d'abord) suivent une de ses branches et que c'est a lui de jouer — la machine qui
// defend un PZL la joue sans chercher (saab, 2026-10-10 : « si je reste dans la
// solution ... il doit avoir la sol en mémoire »). null sinon : hors de toute branche,
// reponse pas gardee a ce tour, ou defense deja sortie de la branche.
function reponseDuPerdantEnCache(solStarts, coupsJoues, campGagnant) {
  const decalage = campGagnant === 'blanc' ? 1 : 0;
  if (coupsJoues.length % 2 === decalage) return null; // au gagnant de jouer
  const gagnant = coupsJoues.filter((_, rang) => rang % 2 === decalage);
  const perdant = coupsJoues.filter((_, rang) => rang % 2 !== decalage);
  for (const texte of String(solStarts).split('|')) {
    const tours = lireBrancheSolution(texte, decalage);
    const enAccord = tours.every(
      ([tour, coupGagnant, coupPerdant]) => (tour > gagnant.length || gagnant[tour - 1] === coupGagnant) && (tour > perdant.length || perdant[tour - 1] === coupPerdant)
    );
    const reponse = tours.find(([tour]) => tour === perdant.length + 1)?.[2] ?? null;
    if (enAccord && reponse) return reponse;
  }
  return null;
}
