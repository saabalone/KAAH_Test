// LE DOIGT de la Demo (saab, 2026-12-16 : « montre qq chose qui remplace le doigt/souris ») : un rond blanc qui s'enfonce
// la ou il touche, son numero dedans. Il touche le fond (l'arrivee du plateau, interface/arrivee-plateau.js) ou un vrai
// bouton de KAAH, pour faire semblant (interface/demo-simulee.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js).

const DUREE_D_UN_TOUCHER_MS = 700;
const HAUTEUR_DU_TOUCHER = 0.3; // du haut de l'ecran : au-dessus de la fenetre de la Demo, posee en bas

// `doigt` : son element (index.html, #doigt-visite-demo). Chaque toucher renvoie la minuterie qui le cache ensuite.
function creerDoigt(doigt) {
  // Le doigt se pose en (x, y), son numero dedans (rien sans numero).
  function poserLeDoigt(x, y, numero = '') {
    Object.assign(doigt.style, { left: `${x}px`, top: `${y}px` });
    doigt.textContent = String(numero);
    doigt.hidden = false;
    doigt.classList.remove('doigt-qui-touche');
    void doigt.offsetWidth; // l'animation repart a chaque toucher
    doigt.classList.add('doigt-qui-touche');
    return setTimeout(() => (doigt.hidden = true), DUREE_D_UN_TOUCHER_MS);
  }

  // Le doigt touche le fond, et le plateau avance comme sous un vrai doigt.
  function toucherLeFond(numero) {
    const minuterie = poserLeDoigt(window.innerWidth / 2, window.innerHeight * HAUTEUR_DU_TOUCHER, numero);
    avancerLePlateau(); // interface/arrivee-plateau.js
    return minuterie;
  }

  // Le doigt se pose sur un bouton de KAAH (saab, 2026-12-17 : « faire changer les btn Tous vers un autre, et afficher dans
  // le petit plateau qd on appui sur une ligne ») ; il ne le touche pas vraiment (interface/demo-simulee.js).
  function toucherLElement(element) {
    const cadre = element.getBoundingClientRect();
    return poserLeDoigt(cadre.left + cadre.width / 2, cadre.top + cadre.height / 2);
  }

  return { toucherLeFond, toucherLElement };
}
