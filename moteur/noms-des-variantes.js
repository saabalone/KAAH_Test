// Les NOMS des variantes a handicap : `_<ej. N>_<nom> _<ej. B>`, et le nombre de billes posees apres le nom, seulement quand il n'est
// pas celui d'une variante ordinaire (saab, 2026-12-28 : « (14) ... c'est le nb normal d'une variante et donc on ne l'indique que
// quand il change, non ? ») : « _4_Marguerite Belge _4 », « _2_Serment (12) _2 », « Marguerite Belge (12_14) ».
//
// KAAWA, et KAAH jusqu'a la v119, ecrivaient ces billes a la fin, des que posees + ejectees ne font pas 14 :
// « _4_Marguerite Belge _4(14_14) », « Marguerite Belge(12_14) ». Ces noms se lisent encore (nomActuelDeLaVariante), et les QR gardent
// cette ecriture : un telephone reste en v119 lit les QR d'ici, et ici on lit les siens.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : formeDuPlateau (moteur/plateau.js), handicapsDeLaPosition
// (moteur/positions-my.js) ne servent qu'a l'usage.

// Un seul nombre pour les deux camps, a partir de 10 : « (12) » se reconnait, « Ma variante (2) » reste un nom.
const PREMIER_NOMBRE_SEUL = 10;
const BILLES_DANS_LE_NOM = / \((?:(1\d|20)|(\d+)_(\d+))\)$/;
const BILLES_DE_KAAWA = /\((\d+)_(\d+)\)$/;
const EJECTIONS_DANS_LE_NOM = /^_(\d+)_(.*) _(\d+)$/;

// Les variantes livrees avec KAAH qui ont change de nom sans que l'ancien le dise.
const NOMS_D_AVANT = Object.freeze({
  Serment: 'Serment (12)',
  '_2_Serment _2': '_2_Serment (12) _2',
  Coins: 'Coins (13)',
  Etoile: 'Etoile (13_14)',
  'Café ou Lait': 'Café ou Lait (14_13)',
});

function ecrireLesBillesDuNom([noires, blanches]) {
  const completes = formeDuPlateau().billesParCamp;
  if (noires === completes && blanches === completes) return '';
  return noires === blanches && noires >= PREMIER_NOMBRE_SEUL && noires < completes ? ` (${noires})` : ` (${noires}_${blanches})`;
}

// `ejections` : [noires, blanches] ; null, ou 0 et 0 : pas de handicap au score.
function ecrireLeNomDeLaVariante({ base, ejections, posees }) {
  const billes = posees ? ecrireLesBillesDuNom(posees) : '';
  const nom = billes && base.endsWith(billes) ? base : base + billes;
  return ejections?.some((nombre) => nombre > 0) ? `_${ejections[0]}_${nom} _${ejections[1]}` : nom;
}

// { base, ejections, posees } d'un nom, l'ecriture d'ici ou celle de KAAWA ; null pour ce que le nom ne dit pas.
function decomposerLeNom(nom) {
  const deKaawa = BILLES_DANS_LE_NOM.test(nom) ? null : BILLES_DE_KAAWA.exec(nom);
  const avecScore = EJECTIONS_DANS_LE_NOM.exec(deKaawa ? nom.slice(0, deKaawa.index) : nom);
  const sansScore = avecScore ? avecScore[2] : deKaawa ? nom.slice(0, deKaawa.index) : nom;
  const dedans = BILLES_DANS_LE_NOM.exec(sansScore);
  const billes = deKaawa ? [deKaawa[1], deKaawa[2]] : dedans && (dedans[1] ? [dedans[1], dedans[1]] : [dedans[2], dedans[3]]);
  return {
    base: dedans ? sansScore.slice(0, dedans.index) : sansScore,
    ejections: avecScore ? [Number(avecScore[1]), Number(avecScore[3])] : null,
    posees: billes ? billes.map(Number) : null,
  };
}

const nomSansLesHandicaps = (nom) => decomposerLeNom(nom).base;

// `nom` avec les handicaps de `position` (la boite de creation, celle du nom : moteur/handicap.js).
function nomAvecLesHandicaps(nom, position) {
  const { noiresPosees, blanchesPosees, ejectionsNoires, ejectionsBlanches } = handicapsDeLaPosition(position);
  return ecrireLeNomDeLaVariante({ base: nom, ejections: [ejectionsNoires, ejectionsBlanches], posees: [noiresPosees, blanchesPosees] });
}

// Un nom garde par cet appareil (favoris, tournois, ceintures, variantes My) : celui d'aujourd'hui.
function nomActuelDeLaVariante(nom) {
  if (NOMS_D_AVANT[nom]) return NOMS_D_AVANT[nom];
  return BILLES_DE_KAAWA.test(nom) && !BILLES_DANS_LE_NOM.test(nom) ? ecrireLeNomDeLaVariante(decomposerLeNom(nom)) : nom;
}

// --- Les noms des QR ------------------------------------------------------------------------------------------------------------
// Le code de la variante (donnees/codes-des-variantes.js) a la place de son nom, le handicap comme KAAWA l'ecrit (saab, 2026-12-11 :
// « _3_Marguerite Belge _0 » = « _3_MBelg _0 »). A appeler avec la forme du plateau de la partie (avecLaForme).

function nomCourtDeLaVariante(nom, codes) {
  const entier = nomActuelDeLaVariante(nom);
  if (codes[entier]) return codes[entier];
  const { base, ejections, posees } = decomposerLeNom(entier);
  const variante = Object.keys(codes).find((autre) => nomSansLesHandicaps(autre) === base);
  const court = variante ? codes[variante] : base;
  if (!ejections && !posees) return court;
  const completes = formeDuPlateau().billesParCamp;
  const billes = posees ?? [completes, completes];
  const [noires, blanches] = ejections ?? [0, 0];
  const suffixe = billes[0] + noires === completes && billes[1] + blanches === completes ? '' : `(${billes[0]}_${billes[1]})`;
  return (ejections ? `_${noires}_${court} _${blanches}` : court) + suffixe;
}

function nomEntierDeLaVariante(nomCourt, codes) {
  const varianteDuCode = (code) => Object.keys(codes).find((nom) => codes[nom] === code);
  if (varianteDuCode(nomCourt)) return varianteDuCode(nomCourt);
  const { base, ejections, posees } = decomposerLeNom(nomCourt);
  if (!ejections && !posees) return nomActuelDeLaVariante(nomCourt);
  // Sans nombre, KAAWA dit que posees + ejectees font le compte.
  const completes = formeDuPlateau().billesParCamp;
  const variante = varianteDuCode(base);
  return ecrireLeNomDeLaVariante({ base: variante ? nomSansLesHandicaps(variante) : base, ejections, posees: posees ?? ejections.map((nombre) => completes - nombre) });
}
