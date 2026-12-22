// Le dossier des exports, choisi aussi LA OU l'on exporte (saab, 2026-12-21 : « Dans boite Mes parties, il faudrait ajouter le choix
// du fichier d'export pour éviter d'aller le chercher dans Réglages (on le laisse aussi là) », « Regarde aussi si d'autres boites... ») :
// une ligne dans chaque boite qui exporte, marquee data-dossier-exports (index.html). Rien ou le navigateur ne le permet pas.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : dossierPossible (interface/dossier-exports.js).

const elementDeLaLigneDuDossier = (genre, proprietes) => Object.assign(document.createElement(genre), proprietes);

// Remplit `ligne` et renvoie ses elements, comme ceux de Reglages : { etat, nom, choisir, telechargements }. Les memes textes que
// Reglages > Dossier des fichiers exportes, donc les memes traductions.
function remplirLaLigneDuDossier(ligne) {
  const etat = elementDeLaLigneDuDossier('span', {});
  const nom = elementDeLaLigneDuDossier('b', {});
  const choisir = elementDeLaLigneDuDossier('button', {
    type: 'button',
    className: 'bouton-dialogue',
    textContent: 'Choisir un dossier',
    title: 'Choisit le dossier où KAAH range ses fichiers exportés : parties, réglages, sauvegardes, tournois…',
  });
  const telechargements = elementDeLaLigneDuDossier('button', {
    type: 'button',
    className: 'bouton-dialogue',
    textContent: 'Téléchargements',
    title: "N'utilise plus de dossier à part : les prochains exports iront dans les Téléchargements",
  });
  ligne.append(etat, nom, choisir, telechargements);
  ligne.hidden = !dossierPossible();
  return { etat, nom, choisir, telechargements };
}

const lignesDuDossierDesExports = () => [...document.querySelectorAll('[data-dossier-exports]')].map(remplirLaLigneDuDossier);
