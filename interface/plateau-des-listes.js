// Le choix Abalone / Grand Abalone des boites Variantes et Puzzles (saab, 2026-11-29 : « séparer les variantes/PZL
// de abalone et Grand Abalone, càd mettre un btn Abalone/Grand Abalone qui affichera leurs variantes/PZL relatifs »).
// A chaque ouverture d'une boite, le plateau de la partie en cours ; le bouton orange est celui affiche.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : FORME_ABALONE, FORME_GRAND_ABALONE, formeDuPlateau
// (moteur/plateau.js) viennent de fichiers charges avant celui-ci dans index.html.

// `conteneur` : l'element vide de la boite qui recoit les deux boutons ; `surChangement()` : apres un clic qui change
// de plateau. Renvoie { nom() : le plateau affiche, auPlateauDeLaPartie() : a appeler a chaque ouverture }.
function creerChoixDuPlateau(conteneur, surChangement) {
  let nomAffiche = formeDuPlateau().nom;
  const boutons = [FORME_ABALONE, FORME_GRAND_ABALONE].map((forme) => {
    const bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.textContent = forme.nom;
    bouton.addEventListener('click', () => {
      if (nomAffiche === forme.nom) return;
      nomAffiche = forme.nom;
      actualiser();
      surChangement();
    });
    conteneur.appendChild(bouton);
    return { bouton, nom: forme.nom };
  });
  const actualiser = () => {
    for (const { bouton, nom } of boutons) bouton.classList.toggle('bouton-actif', nom === nomAffiche);
  };
  actualiser();
  return {
    nom: () => nomAffiche,
    auPlateauDeLaPartie: () => {
      nomAffiche = formeDuPlateau().nom;
      actualiser();
    },
    // Un plateau donne (Créer une partie, ouverte depuis une variante du Grand Abalone).
    choisir: (nom) => {
      nomAffiche = nom;
      actualiser();
    },
  };
}
