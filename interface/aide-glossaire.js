// Le GLOSSAIRE de l'Aide (saab, 2026-12-03 : « on pourrait faire un genre de glossaire, et au clic il renvoie comme Recherche ») :
// les mots de A a Z, une ligne d'explication chacun (index.html, #glossaire-aide) ; toucher un mot le cherche, en commencant par
// le sujet qui l'explique. Le bouton Glossaire, a cote du champ de recherche, y ramene toujours.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

// `elements` : { glossaire (le chapitre), bouton, corps } ; `chercherDansLeSujet(mot, sujet)` : interface/aide-recherche.js.
function demarrerGlossaireAide({ glossaire, bouton, corps }, chercherDansLeSujet) {
  // L'explication en un seul morceau : un mot en couleur (« Noir gagne ») y faisait une case de plus dans la ligne, et la suite
  // passait sous la colonne des termes (saab, 2026-12-20).
  for (const terme of glossaire.querySelectorAll(':scope > p > button')) {
    const explication = document.createElement('span');
    while (terme.nextSibling) explication.append(terme.nextSibling);
    terme.after(explication);
  }
  // Dans tout le texte de l'Aide : un sujet peut aussi renvoyer a un autre (« Voir La confirmation »). Sans mot a chercher
  // (saab, 2026-12-09 : « un renvoi ou Voir Mode d'affichage coup », « pour les autres Voir ») : le renvoi ouvre seulement ce
  // sujet ou ce chapitre et l'amene a l'ecran, dans toutes les langues.
  corps.addEventListener('click', (evenement) => {
    for (const surligne of corps.querySelectorAll('.aide-arrivee')) surligne.classList.remove('aide-arrivee');
    const lien = evenement.target.closest('[data-point]');
    if (!lien) return;
    const sujet = document.getElementById(lien.dataset.point);
    if (lien.dataset.mot) chercherDansLeSujet(lien.dataset.mot, sujet);
    else if (sujet) ouvrirLeSujet(sujet, lien.dataset.terme ?? lien.textContent.trim());
  });
  bouton.addEventListener('click', () => {
    glossaire.open = true;
    corps.scrollTo({ top: 0 });
  });
}

// Le titre ou l'on arrive est surligne jusqu'au prochain toucher (saab, 2026-12-20 : « comme c'est sur la même page on croit que
// rien ne se passe, il faudrait mettre en surbrillance tous les renvois »).
// `terme` : ce qu'on venait y chercher, surligne aussi s'il y est en gras (« M » dans « Le titre d'une partie » ; saab, 2026-12-20).
function ouvrirLeSujet(sujet, terme) {
  const autour = [];
  for (let details = sujet.parentElement.closest('details'); details; details = details.parentElement.closest('details')) autour.push(details);
  // Marque lue par interface/aide.js : sans elle, le chapitre qui s'ouvre defilait jusqu'a son propre titre, loin du sujet.
  for (const details of autour.filter((chapitre) => !chapitre.open)) {
    details.dataset.ouvertParRecherche = '1';
    details.open = true;
  }
  sujet.open = true;
  sujet.querySelector(':scope > summary')?.classList.add('aide-arrivee');
  const endroit = [...sujet.querySelectorAll('b')].find((gras) => gras.textContent.trim() === terme);
  endroit?.classList.add('aide-arrivee');
  setTimeout(() => {
    for (const details of autour) delete details.dataset.ouvertParRecherche;
    sujet.scrollIntoView({ block: 'start' });
    // Un sujet plus long que la fenetre : le mot au milieu, plutot que le titre en haut et le mot hors de vue.
    const basDeLaFenetre = sujet.closest('.aide-corps').getBoundingClientRect().bottom;
    if (endroit?.getBoundingClientRect().bottom > basDeLaFenetre) endroit.scrollIntoView({ block: 'center' });
  });
}
