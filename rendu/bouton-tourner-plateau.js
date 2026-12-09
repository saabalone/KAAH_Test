// Le bouton TOURNER LE PLATEAU (saab, 2026-12-07 : « Il faudrait pouvoir tourner le plateau qd on veut, car qd j'ai testé
// contre Bot PS les plateau étaient inversés et donc compliqué de faire le report de coup » ; « un btn au dessus de la zone
// des billes éjectées, à gauche de d de GA et donc à droite de la barre Occ ») : un carre comme Abandonner et Nulle
// (rendu/boutons-fin-piste.js), au-dessus de la piste d'ejection du bas, entre la barre Occ et la corde. Ce fichier ne fait
// que le dessiner ; le retournement (la partie s'en souvient : PlateauRetourne) est dans index.html.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : creerElementSVG (rendu/plateau-svg.js), MARGE_VIEWBOX_CADRE
// (rendu/cadre-plateau.js), RAYON_PISTE, JEU_PISTE (rendu/ejections.js, rendu/pistes-triangle.js), COTE_BOUTON_FIN_PISTE,
// RAYON_COIN_BOUTON_FIN_PISTE (rendu/boutons-fin-piste.js) viennent de fichiers charges avant celui-ci, ou seulement appeles au demarrage reel.

const TITRE_BOUTON_TOURNER_PLATEAU = 'Tourner le plateau (180°) : la partie s’en souvient';
// Un peu plus petit qu'Abandonner et Nulle : l'espace entre la barre Occ et la corde est a peine plus large qu'eux.
const COTE_BOUTON_TOURNER_PLATEAU = COTE_BOUTON_FIN_PISTE * (5 / 6);
// La fleche ⟲, en unites du plateau : elle tient dans le carre.
const TAILLE_DESSIN_TOURNER_PLATEAU = COTE_BOUTON_TOURNER_PLATEAU * 0.7;
// La moitie du trait de la corde (styles.css, .fond-corde : stroke-width 1.6), qui deborde de son cote exterieur.
const DEBORD_DU_TRAIT_DE_LA_CORDE = 0.8;
// Son ecart vers le haut avec la piste (saab : « le monter un peu pour ne pas toucher en bas »).
const DECALAGE_HAUT_TOURNER_PLATEAU = RAYON_PISTE;

// `casesDuBas` : les cases de la piste du bas (disposerPisteTriangle) ; le bouton se pose au-dessus de la plus haute.
// `limites` : celles du plateau avant la barre Occ (agrandirViewBoxPourNoms) — la barre se loge a leur gauche, a une marge
// pres (rendu/compteur-occurrences.js). `cote` : le cote haut-gauche de l'hexagone (coteHautGauche), dont le cote bas-gauche,
// celui de la corde ici, est le reflet. Centre entre la barre et la corde, a la hauteur de son haut, la ou elles sont le
// plus proches (saab : « il touche Occ donc décale qu'il soit bien centré dans cet espace vide »).
// Renvoie le coin haut-gauche du carre : { xGauche, yHaut }. Inverser les camps (rendu/bouton-inverser-camps.js) en prend le reflet.
function placeDuBoutonTournerPlateau(casesDuBas, limites, cote) {
  const yHaut = Math.min(...casesDuBas.map(({ y }) => y)) - RAYON_PISTE - JEU_PISTE - DECALAGE_HAUT_TOURNER_PLATEAU - COTE_BOUTON_TOURNER_PLATEAU;
  const xBarreOcc = limites.xMin - MARGE_VIEWBOX_CADRE;
  const xCorde = (cote.exterieur + DEBORD_DU_TRAIT_DE_LA_CORDE + cote.normale.y * yHaut) / cote.normale.x;
  return { xGauche: (xBarreOcc + xCorde - COTE_BOUTON_TOURNER_PLATEAU) / 2, yHaut };
}

function dessinerBoutonTournerPlateau(svg, casesDuBas, limites, cote) {
  const { xGauche, yHaut } = placeDuBoutonTournerPlateau(casesDuBas, limites, cote);
  const bouton = creerElementSVG('g', { class: 'bouton-tourner-plateau', role: 'button', 'aria-label': TITRE_BOUTON_TOURNER_PLATEAU });
  const titre = creerElementSVG('title', {});
  titre.textContent = TITRE_BOUTON_TOURNER_PLATEAU;
  const dessin = creerElementSVG('text', {
    class: 'bouton-tourner-plateau-dessin',
    x: xGauche + COTE_BOUTON_TOURNER_PLATEAU / 2,
    y: yHaut + COTE_BOUTON_TOURNER_PLATEAU / 2,
    'text-anchor': 'middle',
    'dominant-baseline': 'central',
    'font-size': TAILLE_DESSIN_TOURNER_PLATEAU,
  });
  dessin.textContent = '⟲';
  bouton.append(
    titre,
    creerElementSVG('rect', {
      class: 'bouton-tourner-plateau-fond',
      x: xGauche,
      y: yHaut,
      width: COTE_BOUTON_TOURNER_PLATEAU,
      height: COTE_BOUTON_TOURNER_PLATEAU,
      rx: RAYON_COIN_BOUTON_FIN_PISTE,
    }),
    dessin
  );
  svg.appendChild(bouton);
}
