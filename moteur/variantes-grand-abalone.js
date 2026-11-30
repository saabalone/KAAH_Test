// Les variantes du Grand Abalone tirees de celles d'Abalone en marguerites dans les angles (phase 37 ; saab,
// 2026-11-29 : « ajouter les variantes en marguerite qui sont dans les angles normalement », « avec GA (©Eob) »).
//
// En Abalone, ces variantes ont 4 marguerites : une paire en bas (Noir dans l'angle a1, Blanc dans l'angle a5) et la
// meme paire tournee d'un demi-tour en haut. Le Grand Abalone a 6 angles : la paire du bas y garde chaque bille a la
// meme place par rapport a son angle (a1 et a6), puis se tourne d'un tiers de tour, deux fois — la Marguerite Belge
// donne ainsi exactement le depart choisi par saab. Les variantes a handicap (compteur d'ejections deja entame) ne
// sont pas transposees : 6 et 10 ejections ne se correspondent pas.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : FORME_ABALONE, FORME_GRAND_ABALONE, avecLaForme, depuisNotation,
// versNotation (moteur/plateau.js), lirePosition, ecrirePosition (moteur/notation.js) viennent de fichiers charges avant.

const SUFFIXE_GRAND_ABALONE = ' GA';
const CREATEUR_DES_VARIANTES_GA = '©Eob';
// Une bille d'une marguerite est a 1 pas au plus de son centre.
const ECART_AU_CENTRE_DE_LA_MARGUERITE = 1;

function distanceHexagonale(a, b) {
  return Math.max(Math.abs(a.q - b.q), Math.abs(a.r - b.r), Math.abs(a.q + a.r - b.q - b.r));
}
const demiTour = ({ q, r }) => ({ q: -q, r: -r });
const tiersDeTour = ({ q, r, ...bille }) => ({ ...bille, q: r, r: -q - r });

// Les angles de la paire du bas, Noir puis Blanc (a1 et a5 en Abalone, a1 et a6 au Grand Abalone), et le centre de
// la marguerite de chacun : la case juste a l'interieur de l'angle (b2 et b5 ; b2 et b6).
function anglesDuBas(rayon) {
  return [{ q: -rayon, r: rayon }, { q: 0, r: rayon }];
}
function centreDansLAngle(angle) {
  return { q: angle.q === 0 ? 0 : angle.q + 1, r: angle.r - 1 };
}

// Les billes d'une position d'Abalone, si elle est en marguerites dans les angles, symetrique par un demi-tour, sans
// handicap ; null sinon.
function billesEnMargueritesDesAngles(texte) {
  return avecLaForme(FORME_ABALONE, () => {
    const etat = lirePosition(texte);
    if (etat.billesEjecteesNoires > 0 || etat.billesEjecteesBlanches > 0) return null;
    const billes = Object.entries(etat.plateau).map(([notation, bille]) => ({ ...depuisNotation(notation), couleur: bille.couleur }));
    const centresDuBas = anglesDuBas(FORME_ABALONE.rayon).map(centreDansLAngle);
    const centres = [...centresDuBas, ...centresDuBas.map(demiTour)];
    const dansUneMarguerite = (bille) => centres.some((centre) => distanceHexagonale(bille, centre) <= ECART_AU_CENTRE_DE_LA_MARGUERITE);
    const aSonImage = (bille) => billes.some((autre) => autre.couleur === bille.couleur && autre.q === -bille.q && autre.r === -bille.r);
    return billes.every(dansUneMarguerite) && billes.every(aSonImage) ? billes : null;
  });
}

// La position du Grand Abalone d'une variante d'Abalone en marguerites dans les angles, ou null.
function positionEnGrandAbalone(texte) {
  const billes = billesEnMargueritesDesAngles(texte);
  if (!billes) return null;
  const anglesAbalone = anglesDuBas(FORME_ABALONE.rayon);
  const anglesGrand = anglesDuBas(FORME_GRAND_ABALONE.rayon);
  const paireDuBas = [];
  for (const bille of billes) {
    const angle = anglesAbalone.findIndex((a) => distanceHexagonale(bille, centreDansLAngle(a)) <= ECART_AU_CENTRE_DE_LA_MARGUERITE);
    if (angle === -1) continue; // une bille du haut : la paire du bas, tournee, la redonne
    const { q, r } = anglesGrand[angle];
    paireDuBas.push({ q: bille.q - anglesAbalone[angle].q + q, r: bille.r - anglesAbalone[angle].r + r, couleur: bille.couleur });
  }
  const tournee = paireDuBas.map(tiersDeTour);
  const billesGrand = [...paireDuBas, ...tournee, ...tournee.map(tiersDeTour)];
  return avecLaForme(FORME_GRAND_ABALONE, () => {
    const plateau = Object.fromEntries(billesGrand.map(({ q, r, couleur }) => [versNotation(q, r), { couleur }]));
    return ecrirePosition({ plateau, billesEjecteesNoires: 0, billesEjecteesBlanches: 0 });
  });
}

// Les variantes du Grand Abalone, au format des variantes de KAAWA (moteur/variantes.js, lireVariantes), tirees de
// `donnees` (KAA_variants_kaa.json) : nom suivi de « GA », createur ©Eob, champ `plateau` propre a KAAH.
function variantesEnGrandAbalone(donnees) {
  const content = [];
  for (const entree of donnees.content ?? []) {
    const pos = positionEnGrandAbalone(entree.pos);
    if (pos === null) continue;
    content.push({
      ...entree,
      variant_name: `${entree.variant_name}${SUFFIXE_GRAND_ABALONE}`,
      pos,
      creator: CREATEUR_DES_VARIANTES_GA,
      plateau: FORME_GRAND_ABALONE.nom,
    });
  }
  return { content };
}

// Les coups de Noir a son premier tour depuis `texte` (saab, 2026-11-30 : « ok pour 1 ») : 1 depuis le depart d'une
// variante (`departs`, leurs positions), ou il compense l'avantage de commencer ; 2 depuis toute autre position (une
// position creee, un PZL : « pour les PZL Noir jouera 2 coups dès le départ »). La position est relue puis reecrite :
// l'ordre des cases dans le texte ne compte pas.
const COUPS_DU_PREMIER_TOUR_HORS_VARIANTE = FORME_GRAND_ABALONE.coupsParTour;
function coupsAuPremierTourDeLaPosition(texte, departs) {
  const voulue = ecrirePosition(lirePosition(texte));
  return departs.some((depart) => ecrirePosition(lirePosition(depart)) === voulue) ? FORME_GRAND_ABALONE.coupsAuPremierTour : COUPS_DU_PREMIER_TOUR_HORS_VARIANTE;
}