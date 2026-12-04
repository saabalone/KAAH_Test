// Au demarrage, les anciens noms des PZL du Grand Abalone deviennent les nouveaux dans tout ce que garde cet appareil : parties,
// ceintures, profils, favoris, PZL deja vus (moteur/anciens-noms-puzzles.js dit pourquoi). Charge avant tout ce qui lit le stockage.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

(function renommerLesPuzzlesGardes() {
  try {
    for (const cle of Object.keys(window.localStorage)) {
      const avant = window.localStorage.getItem(cle);
      const apres = sansOrigineDesPuzzlesGa(avant);
      if (apres !== avant) window.localStorage.setItem(cle, apres);
    }
  } catch {
    // Sans stockage : rien a renommer.
  }
})();
