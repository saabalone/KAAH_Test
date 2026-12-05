// Traductions entre le monde interne et les textes de KAAWA :
//   - la position compressee : "0a12b123..._0a45b456..."
//   - le coup Nacre : "a2b4"
//
// PHASE DELICATE (voir PLAN.md). Tout ce fichier existe pour rester
// compatible, au caractere pres, avec les fichiers de KAAWA. Les
// conventions reproduites ici viennent de kaa_utils_ClO_Co.py
// (convert_game_state_to_variant_string et convert_move_to_nacre).

// Pas d'import ni d'export (voir plateau.js) : depuisNotation,
// caseDansLaDirection et DIRECTIONS viennent de plateau.js, coupsDepuis de
// regles.js — tous deux charges avant celui-ci dans index.html.
//
// Le coup Nacre (l'ecrire, le relire) : moteur/notation-coup.js.

// L'ordre des cases : par lettre, puis par rangee en nombre (f2 avant f10). En
// Abalone, ou chaque rangee tient en un chiffre, c'est l'ordre alphabetique de
// toujours, donc les memes identifiants de billes et les memes textes.
function ordreDesCases(notationA, notationB) {
  return notationA[0].localeCompare(notationB[0]) || Number(notationA.slice(1)) - Number(notationB.slice(1));
}

// Les rangees d'une lettre dans une position compressee (saab, 2026-11-29 :
// « si je mets f11011, ça ne peut être que f1 f10 f11 ») : la seule lecture ou
// elles vont en croissant, chacune sur le plateau en cours (1 a 11 au Grand
// Abalone, 1 a 9 en Abalone, ou « a11 » reste donc a1 a1). Un chiffre seul est
// essaye d'abord : en Abalone, c'est la lecture de toujours.
function rangeesCroissantes(chiffres, precedente = 0) {
  if (chiffres === '') return [];
  const derniereRangee = 2 * formeDuPlateau().rayon + 1;
  for (const longueur of [1, 2]) {
    const rangee = Number(chiffres.slice(0, longueur));
    if (chiffres.length < longueur || chiffres[0] === '0' || rangee <= precedente || rangee > derniereRangee) continue;
    const suite = rangeesCroissantes(chiffres.slice(longueur), rangee);
    if (suite !== null) return [rangee, ...suite];
  }
  return null;
}

// ---------------------------------------------------------------------
// Position compressee
// ---------------------------------------------------------------------

// Chaque moitie commence par le nombre de billes de cette couleur qui ont ete
// ejectees : UN chiffre en Abalone, jusqu'a « 10 » au Grand Abalone (la
// premiere lettre le termine). Dans les variantes a handicap, ce compteur
// demarre a 3, 4 ou 5 alors que les 14 billes sont toujours sur le
// plateau : le handicap porte sur le score, pas sur le materiel.
const SEPARATEUR_DES_CAMPS = '_';

function lireDemiPosition(demi, couleur, plateau) {
  const [ejectees] = demi.match(/^\d+/);
  const notations = [];
  for (const [, lettre, chiffres] of demi.slice(ejectees.length).matchAll(/([a-k])(\d+)/g)) {
    // Des rangees ecrites dans le desordre (« a21 », a la main) se lisaient
    // chiffre par chiffre avant le Grand Abalone : elles le restent.
    const rangees = rangeesCroissantes(chiffres) ?? [...chiffres];
    for (const rangee of rangees) notations.push(`${lettre}${rangee}`);
  }

  // Les identifiants sont attribues dans l'ordre des cases, pour qu'une meme
  // position relue deux fois donne toujours les memes.
  // Ce sont des etiquettes opaques, pas du texte a lire.
  notations.sort(ordreDesCases);
  notations.forEach((notation, index) => {
    plateau[notation] = { couleur, id: `bille-${couleur}-${index + 1}` };
  });

  return Number(ejectees);
}

// L'ancienne ecriture de saab (2026-11-28 : « sur des anciennes notations j'ai remplacé des - par des _ ») : un tiret devant chaque
// camp, « -5a3c235d5e24f23-5a2b34c4d34e135 ». Elle se lit comme « 5a3c235d5e24f23_5a2b34c4d34e135 » ; on ne l'ecrit jamais.
const ANCIENNE_ECRITURE_DE_POSITION = /^\s*-(\d[a-k\d]*)-(\d[a-k\d]*)\s*$/;
function positionNormalisee(texte) {
  const ancienne = ANCIENNE_ECRITURE_DE_POSITION.exec(String(texte));
  return ancienne ? `${ancienne[1]}${SEPARATEUR_DES_CAMPS}${ancienne[2]}` : String(texte);
}

// `coupsAuPremierTour` (Grand Abalone, phase 37) : les coups de Noir a son premier tour — 1 depuis le depart d'une
// variante, 2 depuis toute autre position (moteur/variantes-grand-abalone.js, coupsAuPremierTourDeLaPosition).
function lirePosition(texte, coupsAuPremierTour = formeDuPlateau().coupsAuPremierTour) {
  const moities = positionNormalisee(texte).split(SEPARATEUR_DES_CAMPS);
  if (moities.length !== 2 || !/^\d/.test(moities[0]) || !/^\d/.test(moities[1])) {
    throw new Error(`Position illisible : ${texte}`);
  }

  const plateau = {};
  const billesEjecteesNoires = lireDemiPosition(moities[0], 'noir', plateau);
  const billesEjecteesBlanches = lireDemiPosition(moities[1], 'blanc', plateau);

  // Une position compressee ne dit pas a qui est le trait : par convention
  // KAAWA, Noir joue toujours le premier coup (voir CLAUDE.md) — au Grand
  // Abalone, un seul coup a ce premier tour.
  const forme = formeDuPlateau();
  return {
    plateau,
    joueurAuTrait: 'noir',
    ...(forme.coupsParTour > 1 ? { coupsRestantsAuTrait: coupsAuPremierTour } : {}),
    billesEjecteesNoires,
    billesEjecteesBlanches,
    vainqueur: null,
  };
}

// Regroupe les cases par lettre : a1, a2, b3 -> "a12b3" (f1, f10, f11 ->
// "f11011", que rangeesCroissantes relit).
function comprimer(notations) {
  const triees = [...notations].sort(ordreDesCases);

  let texte = '';
  let lettrePrecedente = '';
  for (const notation of triees) {
    if (notation[0] !== lettrePrecedente) {
      texte += notation[0];
      lettrePrecedente = notation[0];
    }
    texte += notation.slice(1);
  }
  return texte;
}

function ecrirePosition(etat) {
  const casesDe = (couleur) =>
    Object.keys(etat.plateau).filter((notation) => etat.plateau[notation].couleur === couleur);

  const noir = `${etat.billesEjecteesNoires}${comprimer(casesDe('noir'))}`;
  const blanc = `${etat.billesEjecteesBlanches}${comprimer(casesDe('blanc'))}`;
  return `${noir}${SEPARATEUR_DES_CAMPS}${blanc}`;
}
