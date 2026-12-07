// TAILLE NORMALE (saab, 2026-12-07 : « Qd on zoom sur tél, il faudrait pouvoir revenir à la taille d'origine » ; « Bouton qui
// apparaît zoomé ») : apres un zoom a deux doigts, un bouton en haut de l'ecran remet la page a sa taille d'origine. Il ne se
// montre que zoome, et ne touche jamais au jeu.
//
// Une page ne peut pas regler le zoom du navigateur directement : on borne un instant la balise viewport a la taille 1
// (maximum-scale=1), ce qui l'y ramene, puis on lui rend sa liberte pour qu'on puisse zoomer de nouveau.
//
// Le bouton suit la partie VISIBLE de l'ecran (window.visualViewport) : `position: fixed` le poserait sur la page entiere,
// hors de vue des qu'on zoome ; il garde sa taille a l'ecran quel que soit le zoom.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

// Au-dela de ce zoom, la page est zoomee (un navigateur peut s'arreter un rien au-dessus de 1).
const ZOOM_MINIMUM_TAILLE_NORMALE = 1.05;
// Le temps laisse au navigateur pour revenir a la taille 1 avant de lui rendre le zoom.
const DELAI_RETOUR_DU_ZOOM_MS = 300;

function demarrerTailleNormale(bouton) {
  const vue = window.visualViewport;
  const balise = document.querySelector('meta[name="viewport"]');
  if (!vue || !balise) return;
  const contenuDOrigine = balise.getAttribute('content');

  function placer() {
    const zoome = vue.scale > ZOOM_MINIMUM_TAILLE_NORMALE;
    bouton.hidden = !zoome;
    if (zoome) bouton.style.transform = `translate(${vue.offsetLeft}px, ${vue.offsetTop}px) scale(${1 / vue.scale})`;
  }

  bouton.addEventListener('click', () => {
    balise.setAttribute('content', `${contenuDOrigine}, maximum-scale=1`);
    setTimeout(() => {
      balise.setAttribute('content', contenuDOrigine);
      placer();
    }, DELAI_RETOUR_DU_ZOOM_MS);
  });
  vue.addEventListener('resize', placer);
  vue.addEventListener('scroll', placer);
  placer();
}
