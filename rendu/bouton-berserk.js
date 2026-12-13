// Le bouton Berserk de chaque joueur, des ciseaux dans le triangle vide entre le plateau, sa pendule et son ANNULER (saab,
// 2026-12-12 : « Ces btn peuvent se mettre dans l'espace vide triangulaire entre plateau/pendule/Annuler »). La regle est
// dans moteur/berserk.js, quand le montrer et ce que fait un toucher dans interface/berserk.js.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : creerElementSVG (rendu/plateau-svg.js), RAYON_PISTE
// (rendu/ejections.js), les mesures des pendules (rendu/pendule.js), bordDroitDuCadre (rendu/pendule-horizontale.js) viennent de fichiers charges avant l'appel.

const TITRE_DU_BOUTON_BERSERK = 'Berserk : laissez la moitié de votre temps et vos bonus. En tournoi : avant votre premier coup seulement, et la victoire vaut plus. Touchez de nouveau pour annuler, tant qu’aucun coup n’est joué';
const RAYON_BERSERK = RAYON_PISTE * 0.95; // saab : « il est un peu trop gros et pas bien centré »
// Un doigt est plus gros que le dessin : la zone qui repond deborde, sous la pendule (dessinee apres).
const RAYON_TOUCHER_BERSERK = RAYON_BERSERK * 1.8;

// Le centre du triangle vide : un angle droit en (`xDroite`, `yBase`), et le cote oblique du plateau en face. C'est le
// centre du cercle qui touche les trois cotes.
function centreDuTriangleVide(cadre, xDroite, yBase, enHaut) {
  const versLeMilieu = enHaut ? 1 : -1;
  const xDuBord = bordDroitDuCadre(cadre, yBase);
  const largeur = xDroite - xDuBord;
  const pente = RAYON_PISTE / (bordDroitDuCadre(cadre, yBase + versLeMilieu * RAYON_PISTE) - xDuBord);
  const hauteur = largeur * pente;
  const rayon = (largeur + hauteur - Math.hypot(largeur, hauteur)) / 2;
  return { x: xDroite - rayon, y: yBase + versLeMilieu * rayon };
}

// Pendules debout (rendu/pendule.js) : entre le plateau et le temps cumule, depuis le haut (ou le bas) du plateau.
function placeDuBerserk(cadre, limites, enHaut) {
  const gaucheDuCumul = limites.xMax - JEU_PENDULE - HAUTEUR_BOUTON_PENDULE - BANDE_LIBELLE_PENDULE - EPAISSEUR_CUMUL_PENDULE;
  const hauteurs = cadre.exterieur.map(({ y }) => y);
  return centreDuTriangleVide(cadre, gaucheDuCumul, enHaut ? Math.min(...hauteurs) : Math.max(...hauteurs), enHaut);
}

// Pendules couchees (rendu/pendule-horizontale.js, `place` : disposerPendulesHorizontales) : sous celle du haut, au-dessus
// de celle du bas, entre le plateau et son temps cumule.
function placeDuBerserkCouche(cadre, { y, enHaut, droite }) {
  return centreDuTriangleVide(cadre, droite - LONGUEUR_CUMUL_PENDULE, enHaut ? y + HAUTEUR_BOUTON_PENDULE + BANDE_LIBELLE_PENDULE : y, enHaut);
}

// Des ciseaux ouverts, pointes en haut : deux lames croisees, deux anneaux. `r` : le rayon du bouton.
function dessinDesCiseaux(x, y, r) {
  const groupe = creerElementSVG('g', { class: 'bouton-berserk-dessin' });
  const pivot = y + r * 0.1;
  for (const cote of [-1, 1]) {
    const anneau = { x: x + cote * r * 0.32, y: y + r * 0.5 };
    groupe.appendChild(creerElementSVG('line', { x1: anneau.x - cote * r * 0.1, y1: anneau.y - r * 0.17, x2: x - cote * r * 0.36, y2: pivot - r * 0.85, 'stroke-width': r * 0.16, 'stroke-linecap': 'round' }));
    groupe.appendChild(creerElementSVG('circle', { cx: anneau.x, cy: anneau.y, r: r * 0.2, 'stroke-width': r * 0.13, fill: 'none' }));
  }
  return groupe;
}

// Le meme bouton, seul dans un petit <svg> : a cote du gagnant d'une partie de tournoi (interface/tournoi-berserk.js).
function iconeDuBerserk() {
  const icone = creerElementSVG('svg', { class: 'icone-berserk', viewBox: '-1.1 -1.1 2.2 2.2', 'aria-hidden': 'true' });
  icone.append(creerElementSVG('circle', { class: 'icone-berserk-fond', cx: 0, cy: 0, r: 1, 'stroke-width': 0.14 }), dessinDesCiseaux(0, 0, 1));
  return icone.outerHTML;
}

function dessinerBoutonBerserk(svg, camp, { x, y }) {
  const bouton = creerElementSVG('g', { class: 'bouton-berserk bouton-berserk-cache', 'data-camp': camp, role: 'button', 'aria-label': TITRE_DU_BOUTON_BERSERK });
  const titre = creerElementSVG('title', {});
  titre.textContent = TITRE_DU_BOUTON_BERSERK;
  bouton.append(titre, creerElementSVG('circle', { class: 'bouton-berserk-toucher', cx: x, cy: y, r: RAYON_TOUCHER_BERSERK }), creerElementSVG('circle', { class: 'bouton-berserk-fond', cx: x, cy: y, r: RAYON_BERSERK }), dessinDesCiseaux(x, y, RAYON_BERSERK));
  svg.appendChild(bouton);
}
