// Les variantes d'un tour de la phase finale (saab, 2026-12-13 : « plusieurs variantes dans le même match ? Ou seulement choisir
// d'avance une variante par tour [...] possibilité de choisir l'un ou l'autre »).
// - Une : le match garde son format, « gagner dans chaque camp » (moteur/tournoi-format.js).
// - Plusieurs : toutes dans le match, deux parties chacune, une fois Noir et une fois Blanc. Les memes champs qu'une ronde qui
//   joue toutes les variantes (moteur/tournoi-marathon.js) : `suite`, `partiesParVariante`, et pas de `format` — il attend dans
//   `formatDUneVariante`, pour le tour suivant ou un changement d'avis.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : rondeSansResultat, aSaVariante, avecLeChoix, plateauDeLaRonde, billesDeLaRonde
// (moteur/tournoi-marathon.js), campDuMatch, departageDuMatch (moteur/tournoi-format.js), placesDuTour, formatDuTour (moteur/tournoi-finale.js),
// avecLesPzlPrevus (moteur/tournoi-pzl.js) ne servent qu'a l'appel.

const PARTIES_PAR_VARIANTE_EN_FINALE = 2;

// La liste choisie pour ce tour : [{ plateau, variante, depart }] ; vide : celle du tournoi.
function variantesDuTour(ronde) {
  if (ronde.suite) return ronde.suite;
  if (!aSaVariante(ronde)) return [];
  return [{ plateau: ronde.plateau, variante: ronde.variante ?? '', ...(ronde.depart ? { depart: ronde.depart } : {}) }];
}

// null : pas un tour de la phase finale, ou deja un resultat.
function changerLesVariantesDuTour(tournoi, numeroRonde, liste) {
  const ronde = tournoi.rondes[numeroRonde - 1];
  if (!ronde?.finale || !rondeSansResultat(ronde)) return null;
  const { plateau, variante, depart, suite, partiesParVariante, format, formatDUneVariante, ...nue } = ronde;
  const duMatch = formatDuTour(ronde);
  const plusieurs = liste.length > 1;
  const nouvelle = plusieurs ? { ...nue, formatDUneVariante: duMatch, suite: liste, partiesParVariante: PARTIES_PAR_VARIANTE_EN_FINALE } : avecLeChoix({ ...nue, format: duMatch }, liste[0] ?? {});
  const parties = plusieurs ? liste.length * PARTIES_PAR_VARIANTE_EN_FINALE : 2 * duMatch.parCamp;
  const rencontres = ronde.rencontres.map((rencontre) => ({ ...rencontre, resultats: Array(parties).fill(null) }));
  return { ...tournoi, rondes: tournoi.rondes.map((autre, index) => (index === numeroRonde - 1 ? { ...nouvelle, rencontres } : autre)) };
}

// Le gagnant d'un match a plusieurs variantes ('premier', 'second'), une fois toutes ses parties notees : le plus de parties
// gagnees, puis le departage du tournoi, puis la meilleure tete de serie (Noir a la 1re partie). null : pas encore.
function gagnantDuMatchEnVariantes(tournoi, numeroRonde, resultats) {
  if (!resultats.every(Boolean)) return null;
  const ecart = resultats.reduce((somme, { vainqueur }, index) => somme + (vainqueur ? (campDuMatch(index, vainqueur) === 'premier' ? 1 : -1) : 0), 0);
  if (ecart) return ecart > 0 ? 'premier' : 'second';
  return departageDuMatch(resultats, tournoi.departage ?? [], (index) => billesDeLaRonde(tournoi, numeroRonde, index + 1)) ?? 'premier';
}

// Celles choisies d'avance (tournoi.variantesPrevues : { nombre de places du tour: liste }), au tour qui vient d'etre apparie.
function avecLesVariantesPrevues(tournoi) {
  const ronde = tournoi.rondes.at(-1);
  const prevues = ronde.finale ? tournoi.variantesPrevues?.[placesDuTour(ronde).length] : null;
  return (prevues?.length && changerLesVariantesDuTour(tournoi, tournoi.rondes.length, prevues)) || tournoi;
}
const avecLesToursPrevus = (tournoi) => avecLesPzlPrevus(avecLesVariantesPrevues(tournoi));
