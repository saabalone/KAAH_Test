// La CEINTURE QU'ON JOUE, a cote du nom du joueur (saab, 2026-12-23 : « Qd on a choisi une ceinture, rien ne l'indique sur le
// plateau [...] on ne sait pas sur quelle ceinture on est ») : sa couleur, et son nom ou son Dan. Elle prend la place du cadre de
// l'evaluation de son camp (rendu/evaluation.js), toujours cache en Entrainement et en Ceinture : la bande des noms ne grandit pas.
// Un profil qui laisse l'evaluation visible garde l'evaluation (styles.css, .cacher-evaluation).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : creerElementSVG (rendu/plateau-svg.js), CEINTURES (moteur/entrainement.js),
// TITRES_DES_MODES (interface/entrainement-boite.js) viennent de fichiers charges avant celui-ci.

const MARGE_CEINTURE_JOUEE = 1.6;
const LARGEUR_CEINTURE_JOUEE = 13;
const LARGEUR_BARRETTE = 1;
const COULEUR_DES_BARRETTES = '#d9b62b';
const BANDES_BLANCHES = 3; // de la ceinture blanche et rouge

// Les traits d'une ceinture : les barrettes d'une noire (une par Dan), les bandes de la blanche et rouge.
function traitsDeLaCeinture({ motif, dan }, { x, y, width, height }) {
  const trait = (place, largeur, couleur) => creerElementSVG('rect', { x: place, y, width: largeur, height, fill: couleur });
  if (motif === 'noire') return Array.from({ length: dan }, (_, i) => trait(x + width - (i + 1) * 2 * LARGEUR_BARRETTE, LARGEUR_BARRETTE, COULEUR_DES_BARRETTES));
  if (motif !== 'blanche-rouge') return [];
  const bande = width / (BANDES_BLANCHES * 2);
  return Array.from({ length: BANDES_BLANCHES }, (_, i) => trait(x + i * 2 * bande, bande, '#f2f2f2'));
}

// `jeu` : celui de la partie affichee (interface/entrainement-partie.js, entrainementDeLaPartie), ou null.
function dessinerLaCeintureJouee(svg, jeu) {
  const ceinture = CEINTURES[jeu?.ceinture];
  const fond = svg.querySelector(`#evaluation-${jeu?.campDuJoueur} .cadre-evaluation-fond`);
  if (!ceinture || !fond) return;
  const [x, y, largeur, hauteur] = ['x', 'y', 'width', 'height'].map((nom) => Number(fond.getAttribute(nom)));
  const place = { x: x + MARGE_CEINTURE_JOUEE, y: y + MARGE_CEINTURE_JOUEE, width: LARGEUR_CEINTURE_JOUEE, height: hauteur - 2 * MARGE_CEINTURE_JOUEE };
  const [couleur, dan] = ceinture.nom.split(', ');
  const groupe = creerElementSVG('g', { id: 'ceinture-jouee', class: 'ceinture-jouee' });
  const titre = creerElementSVG('title', {});
  titre.textContent = `${TITRES_DES_MODES[jeu.mode][0]} — ceinture jouée : ${ceinture.nom}`;
  const texte = creerElementSVG('text', { x: place.x + place.width + MARGE_CEINTURE_JOUEE, y: y + hauteur / 2, 'dominant-baseline': 'middle' });
  texte.textContent = dan ?? couleur;
  groupe.append(
    titre,
    creerElementSVG('rect', { class: 'ceinture-jouee-fond', x, y, width: largeur, height: hauteur, rx: fond.getAttribute('rx') }),
    creerElementSVG('rect', { ...place, fill: ceinture.couleur, stroke: '#c8c8c8', 'stroke-width': 0.4 }),
    ...traitsDeLaCeinture(ceinture, place),
    texte
  );
  svg.appendChild(groupe);
}
