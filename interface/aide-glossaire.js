// Le GLOSSAIRE de l'Aide (saab, 2026-12-03 : « on pourrait faire un genre de glossaire, et au clic il renvoie comme Recherche ») :
// les mots de A a Z, une ligne d'explication chacun (index.html, #glossaire-aide) ; toucher un mot le cherche, en commencant par
// le sujet qui l'explique. Le bouton Glossaire, a cote du champ de recherche, y ramene toujours.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

// `elements` : { glossaire (le chapitre), bouton, corps } ; `chercherDansLeSujet(mot, sujet)` : interface/aide-recherche.js.
function demarrerGlossaireAide({ glossaire, bouton, corps }, chercherDansLeSujet) {
  // Dans tout le texte de l'Aide : un sujet peut aussi renvoyer a un autre (« Voir La confirmation »). Sans mot a chercher
  // (saab, 2026-12-09 : « un renvoi ou Voir Mode d'affichage coup », « pour les autres Voir ») : le renvoi ouvre seulement ce
  // sujet ou ce chapitre et l'amene a l'ecran, dans toutes les langues.
  corps.addEventListener('click', (evenement) => {
    const lien = evenement.target.closest('[data-point]');
    if (!lien) return;
    const sujet = document.getElementById(lien.dataset.point);
    if (lien.dataset.mot) chercherDansLeSujet(lien.dataset.mot, sujet);
    else if (sujet) ouvrirLeSujet(sujet);
  });
  bouton.addEventListener('click', () => {
    glossaire.open = true;
    corps.scrollTo({ top: 0 });
  });
}

function ouvrirLeSujet(sujet) {
  for (let ouvert = sujet; ouvert; ouvert = ouvert.parentElement?.closest('details')) ouvert.open = true;
  setTimeout(() => sujet.scrollIntoView({ block: 'start' }));
}
