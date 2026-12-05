// « Modifier » une Variante ou un PZL My : le formulaire pre-rempli depuis un original, son nom libre et son createur
// (extrait de moteur/positions-my.js, regle des 200 lignes). Pur.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : PREFIXE_CREATEUR, texteBooleen (moteur/positions-my.js), lireNomPuzzle
// (moteur/puzzles.js), formeDuPlateau (moteur/plateau.js) viennent de fichiers charges avant celui-ci.

function createurSaisi(entree) {
  return (entree.creator ?? '').replaceAll(PREFIXE_CREATEUR, '');
}

// Ce que la boite ajoute au nom d'un puzzle (entreePuzzleMy) : le type, le niveau
// et la date en tete, et la description `(-5-5)xtr3x1` — qu'on retrouve aussi au
// milieu d'un nom deja copie une fois dans KAAWA, ou apres une virgule dans les
// puzzles officiels (« Pzl_M_0018, (-5-3)xtr4y1 »).
const EN_TETE_NOM_PUZZLE = /^(Mini_)?PZL_[EMH]_\d{10}_/i;

const DESCRIPTION_NOM_PUZZLE = /\(-\d+-\d+\)xtr\d+[xy]\d*/g;

const SEPARATEURS_EN_BORDURE = /^[\s,_]+|[\s,_]+$/g;

// Decide avec saab : « Modifier » ne reprend que la partie LIBRE du nom (ce qui
// avait ete tape), jamais ce que la boite y a ajoute — sinon le nouveau nom
// l'empilerait une seconde fois, comme dans KAAWA. Une variante nommee par sa
// seule date n'avait pas de nom : elle redonne un champ vide.
function nomLibreDeVariante(entree) {
  const nom = entree.variant_name
    .replace(/^_\d+_/, '') // `_<ej. N>_` (handi score)
    .replace(/\(\d+_\d+\)$/, '') // `(<N posees>_<B posees>)` (handi billes)
    .replace(/ _\d+$/, ''); // ` _<ej. B>` (handi score)
  return nom === entree.date ? '' : nom;
}

function nomLibreDePuzzle(nom) {
  return nom
    .replace(EN_TETE_NOM_PUZZLE, '')
    .split(DESCRIPTION_NOM_PUZZLE)
    .map((morceau) => morceau.replace(SEPARATEURS_EN_BORDURE, ''))
    .filter((morceau) => morceau !== '')
    .join(', ');
}

function formulaireVarianteDepuisEntree(entree) {
  return {
    nomSaisi: nomLibreDeVariante(entree),
    createur: createurSaisi(entree),
    position: entree.pos,
    types: Object.entries(entree.Type ?? {}).filter(([, valeur]) => valeur === 'True').map(([cle]) => cle),
    source: entree,
  };
}

// Ecart assume avec KAAWA, qui remet type, niveau et gagnant a leurs valeurs par
// defaut : ici ils sont relus. Tours et gagnant viennent du NOM (il fait
// autorite, voir moteur/puzzles.js) ; le type et le niveau, du champ `type`.
function formulairePuzzleDepuisEntree(entree) {
  const objectif = lireNomPuzzle(entree.PZL_name);
  const categorie = entree.type ?? '';
  const separation = categorie.lastIndexOf('_');
  return {
    nomSaisi: nomLibreDePuzzle(entree.PZL_name),
    createur: createurSaisi(entree),
    position: entree.pos,
    premierJoueur: 'noir',
    gagnant: objectif?.campGagnant ?? 'noir',
    typeDePuzzle: separation > 0 ? categorie.slice(0, separation) : 'PZL',
    niveau: separation > 0 ? categorie.slice(separation + 1) : 'E',
    toursMaximum: objectif ? String(objectif.toursMaximum) : entree['nb tour'] ?? '',
    solutionsAuPremierCoup: entree['move1 sol '] ?? '',
    debutsDeSolution: entree.sol_starts ?? '',
  };
}
