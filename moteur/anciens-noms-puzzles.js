// Les noms des PZL du Grand Abalone disaient d'ou ils viennent : « …xtr3x1_Hollandaise GA : tiré de la partie 295 ». Saab, 2026-12-04 :
// « Il faut enlever le suffixe des PZL ». L'origine reste dans le fichier (donnees/KAA_PZL_ga.json, champ `origine`). Mais un PZL se
// retrouve par son nom : les anciens, gardes dans les parties, les ceintures ou les favoris, deviennent donc les nouveaux
// (interface/anciens-noms-puzzles.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js).

// Seulement les numeros de ces PZL-la (faits les 3 et 4 decembre 2026) : le PZL d'un joueur garde le nom qu'il lui a donne.
const ANCIEN_NOM_DE_PUZZLE_GA =
  /(PZL_[EMH]_2612(?:0315|041[2-5])\d\d_\(-\d-\d\)xtr\d[xy]\d*)_(?:[^\s_|"]+ )?GA : (?:deux éjections|punir le mauvais coup|gagner en \d tours|partie|tiré de la partie|tiré du PZL|deux côtés) \d+/g;

// Saab, 2026-12-04 : le meme coup joue avec moins de billes n'est pas une autre solution. Ces deux Mini en ont donc moins que ne le
// disait leur nom. `(?!\d)` : « x2 » ne doit pas changer dans « x25 ».
const MINIS_GA_RECOMPTES = [
  [/(Mini_PZL_E_0011 GA, \(-9-8\)xtr2x)2(?!\d)/g, '$11'],
  [/(Mini_Pzl_E_0019 GA, \(-9-8\)xtr3x)11(?!\d)/g, '$13'],
];

// `texte` : un nom, ou tout un texte enregistre qui en contient.
const sansOrigineDesPuzzlesGa = (texte) =>
  MINIS_GA_RECOMPTES.reduce((lu, [ancien, nouveau]) => lu.replace(ancien, nouveau), texte.replace(ANCIEN_NOM_DE_PUZZLE_GA, '$1'));
