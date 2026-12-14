// Garder seulement les n dernieres parties FINIES de « Mes parties » (saab, 2026-12-07 : « supprimer automatiquement les
// parties (sauf celles en cours) pour ceux qui ne veulent rien garder (ni dans Téléchargement) [...] un compteur de 0 à n
// qui garde seulement les parties de 0 à n (mais garde tjs les en cours) » ; « Effacées pour de bon » ; « par défaut on
// ne vide rien »). Pur : interface/parties-a-garder.js lit le reglage et efface.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : STATUT_EN_COURS, STATUT_PROPOSITION_DE_NULLE (moteur/correspondance.js)
// viennent d'un fichier charge avant celui-ci.

// Une partie en cours, ou dont une nulle est proposee par correspondance, n'est pas finie.
const estPartieFinie = (donnees) => ![STATUT_EN_COURS, STATUT_PROPOSITION_DE_NULLE].includes(donnees?.Term);
// Une partie en direct a reprendre avec l'autre joueur (saab, 2026-12-14) : en couleur dans « Mes parties », jamais effacee toute seule.
const estEnLigneAReprendre = (donnees) => Boolean(donnees?.Direct) && !estPartieFinie(donnees);

// Les identifiants des parties finies a effacer pour n'en garder que `garder` (null : tout garder), les plus anciennes d'abord.
// `entrees` : « Mes parties », la plus ancienne d'abord ; `idActif` : la partie affichee, jamais effacee ni comptee.
function partiesFiniesEnTrop(entrees, garder, idActif) {
  if (garder === null) return [];
  const finies = entrees.filter((entree) => entree.id !== idActif && estPartieFinie(entree.donnees));
  return finies.slice(0, Math.max(0, finies.length - garder)).map((entree) => entree.id);
}
