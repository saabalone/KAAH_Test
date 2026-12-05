// Le NOM DES REGLAGES actifs (Terre, Mars...) sur le cote du plateau (saab, 2026-12-06 : « mettre sur le coté du plateau (au
// niveau de f sur Abalone, g sur GA) le nom du profil du plateau ») : dans la bande du cadre en haut a droite, qui ne porte aucune
// coordonnee (rendu/cadre-plateau.js, COINS_PLATEAU), au bout de la rangee juste au-dessus du milieu (f, ou g au Grand Abalone),
// incline comme ce cote. Un seul element, garde : il change de texte et de place, jamais recree.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : formeDuPlateau (moteur/plateau.js), positionEcran, creerElementSVG
// (rendu/plateau-svg.js), calculerCadrePlateau, positionDansLeCadre, TOLERANCE_RANGEE (rendu/cadre-plateau.js), centresCylindres,
// RAYON_BISEAU (rendu/relief-cylindres.js), axeEcran, AXE_RANGEE, centreDeLEncre (rendu/coordonnees-bord.js) viennent de fichiers
// charges avant celui-ci.

const ID_NOM_REGLAGES_PLATEAU = 'nom-reglages-plateau';
const COTE_HAUT_DROITE = 2;
// La rangee juste au-dessus du milieu (r = 0) : f a l'Abalone, g au Grand Abalone (moteur/plateau.js, lettreDeRangee).
const RANGEE_DU_NOM_DES_REGLAGES = -1;
const DEMI_TOUR_DEGRES = 180;
const DEGRES_PAR_RADIAN = DEMI_TOUR_DEGRES / Math.PI;

// Le point `auMilieu` (au milieu de la bande) glisse le long du cote jusqu'au CREUX entre les deux cylindres exterieurs qui
// l'entourent, la ou s'ecrivent les lettres (rendu/cadre-plateau.js) : au bout de la rangee, il touchait l'un d'eux (saab,
// 2026-12-06 : « il est un peu sur le rond du triangle »).
function auCreuxDuCadre(auMilieu) {
  const { normale, exterieur } = calculerCadrePlateau().cotes[COTE_HAUT_DROITE];
  const leLongDuCote = { x: -normale.y, y: normale.x };
  const sur = (point, axe) => point.x * axe.x + point.y * axe.y;
  const exterieurs = centresCylindres()
    .filter((centre) => Math.abs(sur(centre, normale) + RAYON_BISEAU - exterieur) < TOLERANCE_RANGEE)
    .map((centre) => sur(centre, leLongDuCote));
  const ici = sur(auMilieu, leLongDuCote);
  const avant = Math.max(...exterieurs.filter((position) => position <= ici));
  const apres = Math.min(...exterieurs.filter((position) => position > ici));
  if (!Number.isFinite(avant) || !Number.isFinite(apres)) return auMilieu;
  const glissement = (avant + apres) / 2 - ici;
  return { x: auMilieu.x + leLongDuCote.x * glissement, y: auMilieu.y + leLongDuCote.y * glissement };
}

function afficherNomDesReglages(svg, nom) {
  let element = svg.querySelector(`#${ID_NOM_REGLAGES_PLATEAU}`);
  if (!element) {
    element = creerElementSVG('text', { id: ID_NOM_REGLAGES_PLATEAU, class: 'coordonnee-bord nom-reglages-plateau' });
    svg.appendChild(element);
  }
  element.textContent = nom;
  // Un pas apres la derniere case de la rangee, ramene au milieu de la bande, comme une lettre (rendu/coordonnees-bord.js).
  const point = positionEcran(formeDuPlateau().rayon + 1, RANGEE_DU_NOM_DES_REGLAGES);
  const centre = auCreuxDuCadre(positionDansLeCadre(calculerCadrePlateau(), COTE_HAUT_DROITE, point, AXE_RANGEE));
  const encre = centreDeLEncre(element, nom);
  element.setAttribute('x', centre.x - encre.x);
  element.setAttribute('y', centre.y - encre.y);
  // Le long du cote (du coin i9 vers le coin e9, k11 vers f11 au Grand Abalone), lu de haut en bas : jamais la tete en bas,
  // plateau retourne compris.
  const cote = axeEcran(0, 1);
  const angle = Math.atan2(cote.y, cote.x) * DEGRES_PAR_RADIAN;
  const lisible = angle > DEMI_TOUR_DEGRES / 2 ? angle - DEMI_TOUR_DEGRES : angle < -DEMI_TOUR_DEGRES / 2 ? angle + DEMI_TOUR_DEGRES : angle;
  element.setAttribute('transform', `rotate(${lisible} ${centre.x} ${centre.y})`);
}
