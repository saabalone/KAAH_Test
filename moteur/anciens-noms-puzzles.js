// Les noms des PZL du Grand Abalone disaient d'ou ils viennent : « …xtr3x1_Hollandaise GA : tiré de la partie 295 ». Saab, 2026-12-04 :
// « Il faut enlever le suffixe des PZL ». L'origine reste dans le fichier (donnees/KAA_PZL_ga.json, champ `origine`). Mais un PZL se
// retrouve par son nom : les anciens, gardes dans les parties, les ceintures ou les favoris, deviennent donc les nouveaux
// (interface/anciens-noms-puzzles.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js).

// Seulement les numeros de ces PZL-la (faits les 3 et 4 decembre 2026) : le PZL d'un joueur garde le nom qu'il lui a donne.
const ANCIEN_NOM_DE_PUZZLE_GA =
  /(PZL_[EMH]_2612(?:0315|041[2-5])\d\d_\(-\d-\d\)xtr\d[xy]\d*)_(?:[^\s_|"]+ )?GA : (?:deux éjections|punir le mauvais coup|gagner en \d tours|partie|tiré de la partie|tiré du PZL|deux côtés) \d+/g;

// `texte` : un nom, ou tout un texte enregistre qui en contient.
const sansOrigineDesPuzzlesGa = (texte) => texte.replace(ANCIEN_NOM_DE_PUZZLE_GA, '$1');
