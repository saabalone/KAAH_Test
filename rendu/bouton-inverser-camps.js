// Le bouton INVERSER LES CAMPS (saab, 2026-12-09 : « En cours de partie il faudrait pouvoir inverser les camps, par ex. contre
// un débutant » ; « Mettre ce btn en face de h de GA (comme le btn en face de d de GA avec comme icone par ex. 2 flèches haut
// noir/ bas blanc) ») : le reflet, en haut, du bouton Tourner le plateau (rendu/bouton-tourner-plateau.js) — le plateau est
// symetrique haut/bas autour de y = 0 (rendu/corde.js). Ce fichier ne fait que le dessiner ; l'inversion (moteur/inversion-camps.js)
// est dans index.html, qui le cache hors d'une partie ordinaire (puzzle, Entrainement, correspondance).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : creerElementSVG (rendu/plateau-svg.js), placeDuBoutonTournerPlateau,
// COTE_BOUTON_TOURNER_PLATEAU, TAILLE_DESSIN_TOURNER_PLATEAU (rendu/bouton-tourner-plateau.js), RAYON_COIN_BOUTON_FIN_PISTE
// (rendu/boutons-fin-piste.js) viennent de fichiers charges avant celui-ci.

// Son utilite aussi (saab, 2026-12-09 : « Donner l'opportunité à un débutant de gagner » ; « aussi au survole »).
const TITRE_BOUTON_INVERSER_CAMPS = 'Inverser les camps : Noir joue Blanc et Blanc joue Noir, le plateau ne tourne pas. Par ex. donner à un débutant l’occasion de gagner';
// Les deux fleches cote a cote, chacune au quart du carre.
const QUART_DU_BOUTON_INVERSER_CAMPS = COTE_BOUTON_TOURNER_PLATEAU / 4;
// Un peu au-dessus du milieu (saab : « remonte les un peu ») : leur dessin tombe sous le milieu de la ligne de texte.
const REMONTEE_DES_FLECHES_INVERSER_CAMPS = COTE_BOUTON_TOURNER_PLATEAU * 0.08;

// Memes parametres que dessinerBoutonTournerPlateau : `casesDuBas` (la piste du bas), `limites`, `cote`.
function dessinerBoutonInverserCamps(svg, casesDuBas, limites, cote) {
  const place = placeDuBoutonTournerPlateau(casesDuBas, limites, cote);
  const xGauche = place.xGauche;
  const yHaut = -(place.yHaut + COTE_BOUTON_TOURNER_PLATEAU);
  const bouton = creerElementSVG('g', { class: 'bouton-inverser-camps', role: 'button', 'aria-label': TITRE_BOUTON_INVERSER_CAMPS });
  const titre = creerElementSVG('title', {});
  titre.textContent = TITRE_BOUTON_INVERSER_CAMPS;
  const fleche = (texte, camp, x) => {
    const dessin = creerElementSVG('text', {
      class: `bouton-inverser-camps-fleche bouton-inverser-camps-${camp}`,
      x,
      y: yHaut + COTE_BOUTON_TOURNER_PLATEAU / 2 - REMONTEE_DES_FLECHES_INVERSER_CAMPS,
      'text-anchor': 'middle',
      'dominant-baseline': 'central',
      'font-size': TAILLE_DESSIN_TOURNER_PLATEAU,
    });
    dessin.textContent = texte;
    return dessin;
  };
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
    fleche('↑', 'noir', xGauche + QUART_DU_BOUTON_INVERSER_CAMPS),
    fleche('↓', 'blanc', xGauche + 3 * QUART_DU_BOUTON_INVERSER_CAMPS)
  );
  svg.appendChild(bouton);
}
