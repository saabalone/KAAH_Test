// REPRENDRE une partie en direct coupee (saab, 2026-12-14 : « si on coupe je n'ai pas compris comment reprendre ») : chaque appareil dit
// qui fait quoi. A distance, chacun rentre seul dans la salle du relais, sans nouveau lien ; sur le meme Wi-Fi, celui qui avait invite
// montre un nouveau QR, l'autre le photographie.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : relaisDeLaPartie (interface/direct-relais.js) vient d'un fichier charge avant
// celui-ci.

// `elements` : { texte, reprendre, renvoyer, autrement } ; `direct` : { cle, hote } ; `inviter()` : le QR ; `rejoindre()` : la salle ;
// `renvoyer()` : le meme lien ; `estEnSalle()` ; `choisir()` : les deux cadres.
function demarrerLaRepriseDuDirect(elements, direct, { nomDeLAutre, inviter, rejoindre, renvoyer, estEnSalle, choisir }) {
  elements.reprendre.addEventListener('click', () => (relaisDeLaPartie(direct.cle) ? rejoindre() : inviter()));
  elements.renvoyer.addEventListener('click', renvoyer);
  elements.autrement.addEventListener('click', choisir);

  return function preparer() {
    const garde = relaisDeLaPartie(direct.cle);
    elements.reprendre.disabled = false;
    elements.reprendre.hidden = Boolean(garde) && estEnSalle();
    elements.reprendre.classList.toggle('bouton-direct-vert', Boolean(garde) || direct.hote);
    elements.renvoyer.hidden = garde?.place !== 'a'; // le lien donne la place de l'invite
    if (garde) {
      elements.texte.textContent = estEnSalle() ? `Vous êtes prêt : ${nomDeLAutre()} n’a qu’à rouvrir cette partie dans KAAH. Pas besoin d’un nouveau lien.` : `La partie est gardée. Touchez « Reprendre » ; ${nomDeLAutre()} fait pareil. Pas besoin d’un nouveau lien.`;
      elements.reprendre.textContent = 'Reprendre';
    } else if (direct.hote) {
      elements.texte.textContent = `La partie est gardée. C’est vous qui montrez un nouveau QR à ${nomDeLAutre()}.`;
      elements.reprendre.textContent = 'Reprendre : montrer le QR';
    } else {
      elements.texte.textContent = `La partie est gardée. ${nomDeLAutre()} doit vous montrer un nouveau QR : photographiez-le, la partie reprend.`;
      elements.reprendre.textContent = 'C’est moi qui montre le QR';
    }
  };
}
