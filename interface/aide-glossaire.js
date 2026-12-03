// Le GLOSSAIRE de l'Aide (saab, 2026-12-03 : « on pourrait faire un genre de glossaire, et au clic il renvoie comme Recherche ») :
// les mots de A a Z, une ligne d'explication chacun (index.html, #glossaire-aide) ; toucher un mot le cherche, en commencant par
// le sujet qui l'explique. Le bouton Glossaire, a cote du champ de recherche, y ramene toujours.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

// `elements` : { glossaire (le chapitre), bouton, corps } ; `chercherDansLeSujet(mot, sujet)` : interface/aide-recherche.js.
function demarrerGlossaireAide({ glossaire, bouton, corps }, chercherDansLeSujet) {
  // Dans tout le texte de l'Aide : un sujet peut aussi renvoyer a un autre (« Voir La confirmation »).
  corps.addEventListener('click', (evenement) => {
    const mot = evenement.target.closest('[data-mot]');
    if (mot) chercherDansLeSujet(mot.dataset.mot, document.getElementById(mot.dataset.point));
  });
  bouton.addEventListener('click', () => {
    glossaire.open = true;
    corps.scrollTo({ top: 0 });
  });
}
