// Le classement des variantes et des puzzles (phase 20ter), calque sur les menus de
// KAAWA (kaa_menus_ClO_Co.py : populate_type_variants, populate_handi_variants,
// populate_other_puz). Pur, sans DOM.
//
// Les etiquettes viennent des fichiers de KAAWA : `equilibre`, `handi_score`,
// `handi_bille` et le dictionnaire `Type` pour les variantes ; le champ `type` pour
// les puzzles. Leurs valeurs sont des CHAINES "True" / "False" (moteur/variantes.js,
// lireVariantes, les convertit une fois pour toutes) : "False" ne doit jamais passer
// pour vrai.
//
// « My » : les positions creees soi-meme (phase 23bis, moteur/positions-my.js),
// marquees `my` a la lecture. Comme toute categorie, son bouton n'apparait que s'il y
// en a au moins une (categoriesNonVides).
//
// Pas d'import ni d'export (voir moteur/plateau.js).

// Les huit « Type » de variante de KAAWA, dans son ordre (« 1. bloc defensif »...) :
// categories de classement ici, cases a cocher dans la boite de creation
// (interface/formulaire-position-my.js) — une seule liste pour les deux.
const TYPES_DE_VARIANTE = [
  { cle: 'bloc_def', libelle: 'Bloc défensif' },
  { cle: 'bloc_emp', libelle: 'Bloc emprisonnant' },
  { cle: 'espace_def', libelle: 'Espace défensif' },
  { cle: 'espace_emp', libelle: 'Espace emprisonnant' },
  { cle: 'sub_group_off', libelle: 'Sous-groupes offensifs' },
  { cle: 'sub_group_emp', libelle: 'Sous-groupes emprisonnants' },
  { cle: 'entrecrois', libelle: 'Entrecroisement' },
  { cle: 'eclate', libelle: 'Éclatement' },
];

// Les categories de variantes, dans l'ordre d'affichage : `cle`, `libelle`.
const CATEGORIES_VARIANTES = [
  { cle: 'tous', libelle: 'Toutes' },
  { cle: 'my', libelle: 'My' },
  { cle: 'equilibre', libelle: 'Équilibrées' },
  { cle: 'handi', libelle: 'Handi' },
  ...TYPES_DE_VARIANTE,
];

// Les categories de puzzles : « My », puis la valeur du champ `type` de KAAWA.
// Les Mini-PZL d'abord (saab, 2026-10-19 : « logique, c'est pour apprendre les bases »).
const CATEGORIES_PUZZLES = [
  { cle: 'tous', libelle: 'Tous' },
  { cle: 'my', libelle: 'My' },
  { cle: 'Mini_PZL_E', libelle: 'Mini Easy' },
  { cle: 'Mini_PZL_M', libelle: 'Mini Medium' },
  { cle: 'Mini_PZL_H', libelle: 'Mini Hard' },
  { cle: 'PZL_E', libelle: 'Easy' },
  { cle: 'PZL_M', libelle: 'Medium' },
  { cle: 'PZL_H', libelle: 'Hard' },
  // Recoltes en nombre, en plus de ceux choisis pour les ceintures (saab, 2026-12-04 : « remplacer les 'A trier' par 'Vrac' »).
  { cle: 'Vrac', libelle: 'Vrac', cacheeSiVide: true },
  // Ceux de la mort subite Belge, tires des parties de saab (saab, 2026-12-22 : « mets les à part car c'est des MSB »).
  { cle: 'MSB', libelle: 'MSB', cacheeSiVide: true },
];
// A part : apres les autres dans Tous, et les ceintures ne les proposent pas (moteur/entrainement.js).
const CATEGORIES_A_PART = ['Vrac', 'MSB'];
const estUnPuzzleEnVrac = (puzzle) => CATEGORIES_A_PART.includes(puzzle.categorie);

// Les variantes de la categorie `cle`. « handi » : handi_score OU handi_bille (KAAWA,
// populate_handi_variants). Une variante a plusieurs types apparait dans chacun.
function filtrerVariantes(variantes, cle) {
  if (cle === 'tous') return variantes;
  if (cle === 'my') return variantes.filter((variante) => variante.my);
  if (cle === 'equilibre') return variantes.filter((variante) => variante.equilibre);
  if (cle === 'handi') return variantes.filter((variante) => variante.handi);
  return variantes.filter((variante) => variante.types.includes(cle));
}

const estUnMiniPuzzle = (puzzle) => String(puzzle.categorie ?? '').startsWith('Mini');
function filtrerPuzzles(puzzles, cle) {
  // Tous : les Mini-PZL d'abord, ceux a part en dernier (Vrac, puis MSB), chacun gardant son ordre.
  if (cle === 'tous') {
    const choisis = puzzles.filter((puzzle) => !estUnPuzzleEnVrac(puzzle));
    return [...choisis.filter(estUnMiniPuzzle), ...choisis.filter((puzzle) => !estUnMiniPuzzle(puzzle)), ...CATEGORIES_A_PART.flatMap((cle) => puzzles.filter((puzzle) => puzzle.categorie === cle))];
  }
  if (cle === 'my') return puzzles.filter((puzzle) => puzzle.my);
  return puzzles.filter((puzzle) => puzzle.categorie === cle);
}

// Les categories qui ont au moins un element : une categorie vide (Hard, Mini Hard
// aujourd'hui) n'a pas de bouton. `contenu(cle)` renvoie les elements de la categorie.
// Chaque categorie porte aussi son `nombre` d'elements (saab : l'afficher sur son
// bouton, "PZL Easy (32)") — calcule ici, jamais recompte une seconde fois ailleurs.
function categoriesNonVides(categories, contenu) {
  return categoriesComptees(categories, contenu).filter((categorie) => categorie.nombre > 0);
}

// Toutes les categories, chacune avec son nombre, meme a 0 (saab, 2026-12-02 : « Pour les PZL, mets tous les btn de chaque
// catégories, Easy/Medium/Hard, Mini... » — au Grand Abalone, ou les PZL ne font que commencer) ; sauf `cacheeSiVide`.
function categoriesComptees(categories, contenu) {
  return categories.map((categorie) => ({ ...categorie, nombre: contenu(categorie.cle).length })).filter(({ cacheeSiVide, nombre }) => !cacheeSiVide || nombre > 0);
}
