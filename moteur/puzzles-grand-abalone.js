// Les MINI-PZL du Grand Abalone tires de ceux d'Abalone (saab, 2026-12-02 : « Est ce que tu peux faire des mini PZL en
// t'inspirant de ceux d'abalone ? »). Un Mini-PZL d'Abalone se joue pres d'un bord : sa forme est gardee telle quelle, decalee
// d'une case vers les bords du grand plateau ou il se joue, pour que les billes a sortir y restent au bord. Comme 6 et 10
// ejections ne se correspondent pas (moteur/variantes-grand-abalone.js), le perdant recoit un compteur choisi : il ne lui reste
// que les billes a sortir. Avec 2 coups par tour, il en faut plus d'une : c'est le solveur du Grand Abalone qui dit ensuite en
// combien de tours le gagnant les force (generer-puzzles-grand-abalone.js), jamais ce fichier.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : FORME_ABALONE, FORME_GRAND_ABALONE, DIRECTIONS, avecLaForme,
// depuisNotation, versNotation (moteur/plateau.js), lirePosition, ecrirePosition (moteur/notation.js), distanceHexagonale
// (moteur/variantes-grand-abalone.js) viennent de fichiers charges avant celui-ci.

const SUFFIXE_MINI_GRAND_ABALONE = ' GA';
// Une bille joue un role dans le PZL si une bille de l'autre camp est a 2 pas au plus : une poussee la touche alors en un coup.
const PORTEE_DU_JEU = 2;

const estAuBord = ({ q, r }, rayon) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) === rayon;

// Le decalage (une des 6 directions) qui laisse au bord du grand plateau le plus de billes du jeu qui etaient au bord
// d'Abalone ; a egalite, le premier dans l'ordre des directions. Un decalage d'une case n'approche jamais une bille d'un bord.
function decalageVersLesBords(billes) {
  const duJeu = billes.filter((bille) => billes.some((autre) => autre.couleur !== bille.couleur && distanceHexagonale(bille, autre) <= PORTEE_DU_JEU));
  const restantAuBord = ({ q, r }) => duJeu.filter((bille) => estAuBord(bille, FORME_ABALONE.rayon) && estAuBord({ q: bille.q + q, r: bille.r + r }, FORME_GRAND_ABALONE.rayon)).length;
  return DIRECTIONS.reduce((meilleur, direction) => (restantAuBord(direction) > restantAuBord(meilleur) ? direction : meilleur));
}

// La position du Grand Abalone d'un Mini-PZL d'Abalone (`texte`) que `gagnant` gagne en sortant `ejectionsAFaire` billes : le
// gagnant garde ses pertes, ramenees de 6 a 10 ejections pour perdre.
function positionDuMiniEnGrandAbalone(texte, gagnant, ejectionsAFaire) {
  const etat = avecLaForme(FORME_ABALONE, () => lirePosition(texte));
  const billes = avecLaForme(FORME_ABALONE, () => Object.entries(etat.plateau).map(([notation, { couleur }]) => ({ ...depuisNotation(notation), couleur })));
  const decalage = decalageVersLesBords(billes);
  const ecartDesCompteurs = FORME_GRAND_ABALONE.ejectionsPourGagner - FORME_ABALONE.ejectionsPourGagner;
  const pertesDuPerdant = FORME_GRAND_ABALONE.ejectionsPourGagner - ejectionsAFaire;
  return avecLaForme(FORME_GRAND_ABALONE, () =>
    ecrirePosition({
      plateau: Object.fromEntries(billes.map(({ q, r, couleur }) => [versNotation(q + decalage.q, r + decalage.r), { couleur }])),
      billesEjecteesNoires: gagnant === 'noir' ? etat.billesEjecteesNoires + ecartDesCompteurs : pertesDuPerdant,
      billesEjecteesBlanches: gagnant === 'blanc' ? etat.billesEjecteesBlanches + ecartDesCompteurs : pertesDuPerdant,
    })
  );
}

// L'entree au format des PZL de KAAWA d'un Mini-PZL ainsi transpose : le nom de l'original (avant sa description) suivi de
// « GA », puis la description `(-n-b)xtr<tours><x|y><solutions>` de la nouvelle position, avec le champ `plateau` propre a
// KAAH (moteur/puzzles.js, lirePuzzles). `original` : l'entree d'Abalone ; `tours`, `solutions` : ce que le solveur en dit.
function entreeDuMiniEnGrandAbalone(original, { pos, tours, solutions }) {
  const etat = avecLaForme(FORME_GRAND_ABALONE, () => lirePosition(pos));
  const nom = String(original.PZL_name).split(',')[0].trim();
  const camp = original.winner === 'Noir' ? 'x' : 'y';
  return {
    PZL_name: `${nom}${SUFFIXE_MINI_GRAND_ABALONE}, (-${etat.billesEjecteesNoires}-${etat.billesEjecteesBlanches})xtr${tours}${camp}${solutions}`,
    date: original.date ?? '',
    pos,
    creator: original.creator ?? '',
    type: original.type,
    winner: original.winner,
    'nb tour': String(tours),
    'move1 sol ': String(solutions),
    sol: '',
    sol_starts: '',
    original_type: original.original_type ?? 'pzl',
    plateau: FORME_GRAND_ABALONE.nom,
  };
}
