// Les icones du bandeau « Touchez une pendule... » font ce que font leurs boutons (saab, 2026-12-21 : « Est ce que les icones dans
// les bandeaux pourraient être actifs ? »). Seulement le bandeau : dans l'Aide et les boites, un toucher par megarde ouvrirait
// autre chose par-dessus.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

const MARQUE_ICONE_DU_BANDEAU = '[data-icone], [data-copie-de], [data-bouton-cite]';

// Une icone (data-copie-de, interface/choix-icones.js), le nom ecrit a cote (data-icone), ou ☰ (data-bouton-cite).
function boutonDeLIconeTouchee(cible) {
  const { icone, copieDe, boutonCite } = cible.closest(MARQUE_ICONE_DU_BANDEAU)?.dataset ?? {};
  return document.getElementById(icone ?? copieDe ?? boutonCite ?? '');
}

function demarrerIconesActives(bandeau) {
  bandeau.addEventListener('click', (evenement) => {
    const bouton = boutonDeLIconeTouchee(evenement.target);
    if (!bouton) return;
    // Sinon ce meme toucher, arrive ensuite a la page, refermerait ce que le bouton vient d'ouvrir.
    evenement.stopPropagation();
    bouton.click();
  });
  // L'infobulle du bouton, telle qu'elle est a ce moment (langue, etat) : jamais une copie gardee.
  bandeau.addEventListener(
    'pointerover',
    (evenement) => {
      const bouton = boutonDeLIconeTouchee(evenement.target);
      if (bouton) evenement.target.closest(MARQUE_ICONE_DU_BANDEAU).title = bouton.title;
    },
    true
  );
}
