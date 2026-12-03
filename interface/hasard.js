// LE BOUTON HASARD (saab, 2026-12-02 : « un btn Hasard pour varier légèrement si on veut les parties Abalone et GA », « mettre ce
// btn visible pendant la partie pour l'activer/désactiver qd on veut ») : dans le titre de Réflexion IA, a cote de Auto. Actif
// (orange), chaque machine en partie tire son coup parmi ceux qui valent presque autant que le meilleur (moteur/hasard.js), a
// moins de la marge de Reglages > Machine (random_margin_pct). Chaque coup garde son hasard (interface/ia.js), et les
// Commentaires le disent a chaque changement (interface/saisie.js) : « on pourra faire des br où il y a du hasard ».
// Retenu sur cet appareil, comme la case « en commentaire » ; coupe par defaut.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : bornerReglages (moteur/reglages.js) et lireReglagesActifs
// (interface/reglages-profils.js) ne servent qu'une fois la page chargee.

const CLE_HASARD_ACTIF = 'kaah-hasard-actif';

let hasardEstActif = (() => {
  try {
    return window.localStorage.getItem(CLE_HASARD_ACTIF) === 'oui';
  } catch {
    return false;
  }
})();

// Le pourcentage d'une bille que la machine peut laisser au hasard, ou 0 quand le bouton est coupe.
function pourcentDuHasardEnJeu() {
  return hasardEstActif ? bornerReglages(lireReglagesActifs()).kaah.random_margin_pct : 0;
}

function demarrerBoutonHasard(bouton) {
  const montrer = () => {
    bouton.classList.toggle('bouton-actif', hasardEstActif);
    bouton.setAttribute('aria-pressed', String(hasardEstActif));
  };
  montrer();
  // Dans le titre du tableau : le toucher ne doit pas le replier.
  bouton.addEventListener('click', (evenement) => {
    evenement.preventDefault();
    hasardEstActif = !hasardEstActif;
    try {
      window.localStorage.setItem(CLE_HASARD_ACTIF, hasardEstActif ? 'oui' : 'non');
    } catch {
      // Stockage indisponible : le choix vaut pour cette page seulement.
    }
    montrer();
  });
}
