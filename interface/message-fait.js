// Le message vert qui dit qu'un geste est fait : un export dans le dossier (un telechargement se voit dans le navigateur, un fichier
// ecrit dans un dossier non ; saab, 2026-12-18 : « rien ne le dit et on ne sait pas si c'est parti »), une suppression, une
// restauration. En « popover » (index.html, #message-export), pour passer devant une boite ouverte.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

const DUREE_DU_MESSAGE_MS = 5000;
let effacerLeMessage = null;
let fichiersAnnonces = 0;

// `enGras` : le dossier ; `fichier` : son nom, ou leur nombre quand plusieurs se suivent.
function annoncerCEstFait(texte, enGras = '', fichier = '') {
  const message = document.getElementById('message-export');
  const ouvert = message.matches(':popover-open');
  if (!fichier) fichiersAnnonces = 0;
  else fichiersAnnonces = ouvert ? fichiersAnnonces + 1 : 1;
  message.querySelector('.texte-export').textContent = texte;
  message.querySelector('.chemin-export').textContent = enGras;
  message.querySelector('.fichiers-exportes').textContent = fichiersAnnonces > 1 ? `${fichiersAnnonces} fichiers` : fichier;
  if (ouvert) message.hidePopover(); // remis devant une boite ouverte entre-temps
  message.showPopover();
  clearTimeout(effacerLeMessage);
  effacerLeMessage = setTimeout(() => message.hidePopover(), DUREE_DU_MESSAGE_MS);
}
