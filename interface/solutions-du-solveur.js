// La memoire du solveur (moteur/memoire-solveur.js) rangee dans l'appareil : une reponse longue a trouver ne se cherche qu'une fois.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : garderLaReponseDuSolveur (moteur/memoire-solveur.js) ne sert qu'une fois la page
// chargee.

const CLE_REPONSES_DU_SOLVEUR = 'kaah-reponses-du-solveur';
// Plus vite trouvee, une reponse ne prend pas de place dans l'appareil.
const DUREE_QUI_MERITE_D_ETRE_GARDEE_S = 1;

function lireLesReponsesDuSolveur() {
  try {
    return JSON.parse(window.localStorage.getItem(CLE_REPONSES_DU_SOLVEUR) ?? '{}');
  } catch {
    return {};
  }
}

// `coup` : dans l'orientation d'origine du PZL, comme la cle.
function retenirLaReponseDuSolveur(cle, coup, dureeS) {
  if (dureeS < DUREE_QUI_MERITE_D_ETRE_GARDEE_S) return;
  try {
    window.localStorage.setItem(CLE_REPONSES_DU_SOLVEUR, JSON.stringify(garderLaReponseDuSolveur(lireLesReponsesDuSolveur(), cle, coup)));
  } catch {
    // Stockage refuse ou plein : il cherchera de nouveau.
  }
}
