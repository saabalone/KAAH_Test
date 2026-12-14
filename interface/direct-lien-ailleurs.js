// UN LIEN OUVERT DANS LE MAUVAIS NAVIGATEUR (saab, 2026-12-14 : « m'ouvre sur Opéra, une alerte me dit d'ouvrir par Chrome mais ne fait
// rien [...] Il faut voir si ces alerte peuvent faire ce qu'elles disent ») : une page ne peut pas lancer Chrome sur un ordinateur ;
// elle peut donner le lien a copier, et dire ou le coller. Sur Android, elle peut demander Chrome.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : lienDirect (interface/direct-boite.js) vient d'un fichier charge apres,
// appele seulement a l'usage.

const versChromeSurAndroid = (lien) => `${lien.replace(/^https?:/, 'intent:')}#Intent;scheme=https;package=com.android.chrome;end`;
const ETAPES_DU_LIEN_AILLEURS = {
  // L'invitation : ce navigateur ne donne pas d'adresse.
  direct: ['Ce navigateur ne sait pas relier deux appareils.', '1) Touchez « Copier le lien ».', '2) Ouvrez vous-même Chrome, Edge ou Safari.', '3) Collez le lien dans la barre d’adresse, en haut.'],
  // La reponse : la partie attend dans une autre page, souvent un autre navigateur.
  'direct-retour': ['La partie qui attend ce lien n’est pas dans ce navigateur.', '1) Touchez « Copier le lien ».', '2) Revenez à la page de KAAH où vous avez préparé votre lien.', '3) Collez-le dans la case du bas, puis touchez « Connecter ».'],
};

// `elements` : { dialogue, etapes, lien, copier, chrome, fermer }. Renvoie montrer(cle, texte).
function demarrerLeLienAilleurs(elements) {
  elements.copier.addEventListener('click', () => {
    elements.lien.select();
    elements.copier.textContent = document.execCommand('copy') ? 'Copié !' : 'Copie impossible';
  });
  elements.chrome.addEventListener('click', () => {
    window.location.href = versChromeSurAndroid(elements.lien.value);
  });
  elements.fermer.addEventListener('click', () => elements.dialogue.close());

  return function montrer(cle, texte) {
    elements.etapes.replaceChildren(...ETAPES_DU_LIEN_AILLEURS[cle].map((etape) => Object.assign(document.createElement('p'), { textContent: etape })));
    elements.lien.value = lienDirect(cle, texte);
    elements.copier.textContent = 'Copier le lien';
    // La reponse, elle, doit revenir a la page qui attend : une page neuve de Chrome ne l'est pas toujours.
    elements.chrome.hidden = cle !== 'direct' || !/Android/.test(navigator.userAgent);
    elements.dialogue.showModal();
  };
}
