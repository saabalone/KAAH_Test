// Le FOND D'ORION (saab, 2026-11-30 : « ce qui serait bien, ce serait que le plateau arrive de l'espace avec en fond la
// constellation d'Orion ») : la constellation, ses traits, la nebuleuse d'Orion (M42) sous la ceinture, et un champ
// d'etoiles faibles, dessines une fois dans un <svg> qui couvre toute la fenetre. Dessine, ne decide rien.
//
// Les etoiles a leur vraie place (ascension droite en heures, declinaison en degres, magnitude), projetees a plat
// autour du centre de la constellation : l'est a gauche, comme dans le ciel.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

const NS_SVG_ORION = 'http://www.w3.org/2000/svg';

// [nom, ascension droite (h), declinaison (°), magnitude, couleur]
const ETOILES_D_ORION = [
  ['Betelgeuse', 5.9195, 7.407, 0.5, '#ffb46e'],
  ['Rigel', 5.2423, -8.2016, 0.13, '#cfe0ff'],
  ['Bellatrix', 5.4189, 6.3497, 1.64, '#dce6ff'],
  ['Mintaka', 5.5334, -0.2991, 2.25, '#dce6ff'],
  ['Alnilam', 5.6036, -1.2019, 1.69, '#dce6ff'],
  ['Alnitak', 5.6793, -1.9426, 1.77, '#dce6ff'],
  ['Saiph', 5.7959, -9.6696, 2.07, '#dce6ff'],
  ['Meissa', 5.5856, 9.9342, 3.39, '#e6ecff'],
  ['42 Ori', 5.5905, -4.838, 4.6, '#e6ecff'],
  ['Trapèze', 5.5881, -5.389, 4.0, '#e6ecff'],
  ['Hatysa', 5.5906, -5.9099, 2.77, '#dce6ff'],
  ['π1', 4.9084, 10.1508, 4.6, '#f4f4f4'],
  ['π2', 4.8436, 8.9002, 4.35, '#f4f4f4'],
  ['π3', 4.8305, 6.9613, 3.19, '#fff6e0'],
  ['π4', 4.8535, 5.605, 3.68, '#e6ecff'],
  ['π5', 4.9042, 2.4406, 3.72, '#e6ecff'],
  ['π6', 4.976, 1.714, 4.47, '#ffd8a8'],
  ['ο2', 4.9389, 13.5145, 4.07, '#ffd8a8'],
  ['μ', 6.0397, 9.6473, 4.12, '#f4f4f4'],
  ['ν', 6.1263, 14.7685, 4.42, '#e6ecff'],
  ['ξ', 6.1979, 14.2088, 4.45, '#e6ecff'],
  ['χ1', 5.9064, 20.2762, 4.39, '#fff6e0'],
  ['χ2', 6.0647, 20.1385, 4.63, '#e6ecff'],
];

// Le dessin habituel de la constellation : les epaules, la tete, la ceinture, les jambes, l'epee, le bouclier, la massue.
const TRAITS_D_ORION = [
  ['Betelgeuse', 'Meissa'], ['Meissa', 'Bellatrix'], ['Betelgeuse', 'Alnitak'], ['Bellatrix', 'Mintaka'],
  ['Mintaka', 'Alnilam'], ['Alnilam', 'Alnitak'], ['Alnitak', 'Saiph'], ['Mintaka', 'Rigel'],
  ['42 Ori', 'Trapèze'], ['Trapèze', 'Hatysa'],
  ['Bellatrix', 'π3'], ['π3', 'π2'], ['π2', 'π1'], ['π1', 'ο2'], ['π3', 'π4'], ['π4', 'π5'], ['π5', 'π6'],
  ['Betelgeuse', 'μ'], ['μ', 'ν'], ['ν', 'χ1'], ['ν', 'ξ'], ['ξ', 'χ2'],
];

const CENTRE_ORION = { ascensionDroite: 5.6, declinaison: 5 };
const DEGRES_PAR_HEURE = 15;
// La constellation tient toujours entiere dans ce cadre (en degres, `meet`) ; les etoiles faibles debordent bien
// au-dela (le <svg> laisse voir ce qui depasse), pour couvrir toute fenetre, couchee ou debout.
const DEMI_LARGEUR_ORION = 17;
const DEMI_HAUTEUR_ORION = 19;
const DEBORD_DU_CHAMP = 3;
const ETOILES_DU_CHAMP = 420;
// Le rayon d'une etoile : celui des plus faibles de la constellation, plus un peu par magnitude — les plus brillantes un
// peu moins grosses qu'au premier essai (saab, 2026-11-30 : « diminue un peu les grosses »).
const MAGNITUDE_LA_PLUS_FAIBLE = 5;
const RAYON_DES_PLUS_FAIBLES = 0.12;
const RAYON_PAR_MAGNITUDE = 0.07;
const RAYON_MINIMUM = 0.06;
const HALO_PAR_RAYON = 3.5;

// Projection a plat (degres) : l'est (ascension droite croissante) a gauche, le nord en haut.
function positionDansOrion(ascensionDroite, declinaison) {
  const radians = (declinaison * Math.PI) / 180;
  return {
    x: -(ascensionDroite - CENTRE_ORION.ascensionDroite) * DEGRES_PAR_HEURE * Math.cos(radians),
    y: -(declinaison - CENTRE_ORION.declinaison),
  };
}

const rayonDeLEtoile = (magnitude) => Math.max(RAYON_MINIMUM, RAYON_DES_PLUS_FAIBLES + (MAGNITUDE_LA_PLUS_FAIBLE - magnitude) * RAYON_PAR_MAGNITUDE);

function elementOrion(nom, attributs) {
  const element = document.createElementNS(NS_SVG_ORION, nom);
  for (const [cle, valeur] of Object.entries(attributs)) element.setAttribute(cle, valeur);
  return element;
}

// Un hasard toujours le meme (le meme ciel a chaque ouverture).
function hasardFixe(graine) {
  let etat = graine;
  return () => {
    etat = (etat * 1103515245 + 12345) % 2147483648;
    return etat / 2147483648;
  };
}

// Les degrades : le halo d'une etoile, la nebuleuse.
function definitionsOrion() {
  const defs = elementOrion('defs', {});
  const halo = elementOrion('radialGradient', { id: 'orion-halo' });
  halo.append(elementOrion('stop', { offset: '0', 'stop-color': '#fff', 'stop-opacity': '0.55' }), elementOrion('stop', { offset: '1', 'stop-color': '#fff', 'stop-opacity': '0' }));
  const nebuleuse = elementOrion('radialGradient', { id: 'orion-nebuleuse' });
  nebuleuse.append(
    elementOrion('stop', { offset: '0', 'stop-color': '#ff9fc8', 'stop-opacity': '0.55' }),
    elementOrion('stop', { offset: '0.45', 'stop-color': '#c86fb8', 'stop-opacity': '0.22' }),
    elementOrion('stop', { offset: '1', 'stop-color': '#5a3a9a', 'stop-opacity': '0' })
  );
  defs.append(halo, nebuleuse);
  return defs;
}

// Le champ d'etoiles faibles, sur tout le cadre deborde.
function champDEtoiles() {
  const groupe = elementOrion('g', { class: 'orion-champ' });
  const hasard = hasardFixe(1);
  const largeur = DEMI_LARGEUR_ORION * DEBORD_DU_CHAMP;
  const hauteur = DEMI_HAUTEUR_ORION * DEBORD_DU_CHAMP;
  for (let k = 0; k < ETOILES_DU_CHAMP; k++) {
    const x = (hasard() * 2 - 1) * largeur;
    const y = (hasard() * 2 - 1) * hauteur;
    const eclat = hasard();
    groupe.append(elementOrion('circle', { cx: x, cy: y, r: RAYON_MINIMUM + eclat * 0.09, fill: '#fff', opacity: 0.25 + eclat * 0.5 }));
  }
  return groupe;
}

// Dessine le fond dans `conteneur` (vide) et renvoie le <svg>.
function dessinerFondOrion(conteneur) {
  const svg = elementOrion('svg', {
    viewBox: `${-DEMI_LARGEUR_ORION} ${-DEMI_HAUTEUR_ORION} ${DEMI_LARGEUR_ORION * 2} ${DEMI_HAUTEUR_ORION * 2}`,
    preserveAspectRatio: 'xMidYMid meet',
    overflow: 'visible',
    'aria-hidden': 'true',
  });
  svg.append(definitionsOrion(), champDEtoiles());
  const places = new Map(ETOILES_D_ORION.map(([nom, ascensionDroite, declinaison]) => [nom, positionDansOrion(ascensionDroite, declinaison)]));
  const nebuleuse = places.get('Trapèze');
  svg.append(elementOrion('ellipse', { cx: nebuleuse.x, cy: nebuleuse.y, rx: 1.6, ry: 1.2, fill: 'url(#orion-nebuleuse)' }));
  const traits = elementOrion('g', { class: 'orion-traits', stroke: '#8fb4ff', 'stroke-width': 0.06, 'stroke-opacity': 0.35 });
  for (const [de, vers] of TRAITS_D_ORION) {
    const a = places.get(de);
    const b = places.get(vers);
    traits.append(elementOrion('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y }));
  }
  svg.append(traits);
  for (const [nom, , , magnitude, couleur] of ETOILES_D_ORION) {
    const { x, y } = places.get(nom);
    const rayon = rayonDeLEtoile(magnitude);
    svg.append(elementOrion('circle', { cx: x, cy: y, r: rayon * HALO_PAR_RAYON, fill: 'url(#orion-halo)' }));
    svg.append(elementOrion('circle', { cx: x, cy: y, r: rayon, fill: couleur }));
  }
  conteneur.append(svg);
  return svg;
}
