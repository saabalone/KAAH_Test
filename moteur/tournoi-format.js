// La rencontre « gagner dans les 2 camps » (saab, 2026-12-11 : « le cas d'un tournoi où c'est le 1er qui gagne les 2
// camp qui met fin à la table, voir si on veut aussi 2 fois 2 camps, donc réglable », « Réglable par ronde ») : les
// couleurs alternent, et la rencontre finit des qu'un joueur a gagne `parCamp` fois avec Noir et autant avec Blanc. Au
// plus `partiesMax` parties : atteint, le departage du tournoi (billes, temps, coups) decide entre les deux, encore
// egaux, nulle. La rencontre gagnee vaut 1 point (moteur/tournoi-suisse.js, bilansDesJoueurs).
//
// Le format d'une ronde : `ronde.format` = { parCamp, partiesMax } ; sans format, la ronde a ses N parties
// (tournoi.partiesParRencontre). Les cases des parties (rencontre.resultats) suivent la decision : une de plus tant
// que rien n'est decide (resultatsAuFormat).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : billesComptees, joueursDeLaPartie, partiesParRencontre
// (moteur/tournoi-suisse.js), resultatDuResume (moteur/tournoi-suisse-resultats.js) viennent de fichiers charges avant.

const PARTIES_MAX_PAR_DEFAUT = 6;
const CRITERES_DU_MATCH = ['billes', 'temps', 'coups'];
const CAMPS_DU_MATCH = ['premier', 'second']; // premier : Noir de la partie 1

// Le camp du match qui joue `couleur` a la partie d'indice `index` (a partir de 0) : les couleurs alternent.
const campDuMatch = (index, couleur) => ((index % 2 === 0) === (couleur === 'noir') ? 'premier' : 'second');

// Billes (ejectees moins perdues), temps joue et coups (tours des defaites moins tours des victoires) de chaque camp.
// `billesDeLaPartie(index)` : celles qui gagnent cette partie ; un match peut melanger Abalone et Grand Abalone.
function bilanDuMatch(joues, billesDeLaPartie) {
  const bilan = { premier: { billes: 0, temps: 0, coups: 0 }, second: { billes: 0, temps: 0, coups: 0 } };
  joues.forEach((resultat, index) => {
    const { billesNoir, billesBlanc } = billesComptees(resultat, billesDeLaPartie(index));
    const noir = campDuMatch(index, 'noir');
    const blanc = campDuMatch(index, 'blanc');
    bilan[noir].billes += billesNoir - billesBlanc;
    bilan[blanc].billes += billesBlanc - billesNoir;
    if (resultat.tempsNoir !== undefined) {
      bilan[noir].temps += resultat.tempsNoir;
      bilan[blanc].temps += resultat.tempsBlanc;
    }
    if (resultat.tours !== undefined && resultat.vainqueur) {
      bilan[campDuMatch(index, resultat.vainqueur)].coups -= resultat.tours;
      bilan[campDuMatch(index, resultat.vainqueur === 'noir' ? 'blanc' : 'noir')].coups += resultat.tours;
    }
  });
  return bilan;
}

// Le maximum atteint sans vainqueur : les criteres coches du tournoi qui ont un sens dans une rencontre (sinon les billes).
function departageDuMatch(joues, criteres, billesDeLaPartie) {
  const { premier, second } = bilanDuMatch(joues, billesDeLaPartie);
  const retenus = criteres.filter((critere) => CRITERES_DU_MATCH.includes(critere));
  for (const critere of retenus.length ? retenus : ['billes']) {
    const ecart = critere === 'temps' ? second.temps - premier.temps : premier[critere] - second[critere];
    if (ecart) return ecart > 0 ? 'premier' : 'second';
  }
  return null;
}

// { finie, gagnant ('premier', 'second', ou null : nulle ou pas encore), parties (le nombre de cases a avoir) }.
function decisionDuMatch(resultats, format, criteres = [], billesPourGagner = FORME_ABALONE.ejectionsPourGagner) {
  const victoires = { premier: { noir: 0, blanc: 0 }, second: { noir: 0, blanc: 0 } };
  const joues = [];
  for (const resultat of resultats) {
    if (!resultat) break;
    joues.push(resultat);
    if (!resultat.vainqueur) continue;
    const gagnant = campDuMatch(joues.length - 1, resultat.vainqueur);
    victoires[gagnant][resultat.vainqueur] += 1;
    if (victoires[gagnant].noir >= format.parCamp && victoires[gagnant].blanc >= format.parCamp) return { finie: true, gagnant, parties: joues.length };
  }
  if (joues.length >= format.partiesMax) return { finie: true, gagnant: departageDuMatch(joues, criteres, () => billesPourGagner), parties: format.partiesMax };
  const dernierNote = resultats.reduce((dernier, resultat, index) => (resultat ? index + 1 : dernier), 0);
  return { finie: false, gagnant: null, parties: Math.min(format.partiesMax, Math.max(2 * format.parCamp, joues.length + 1, dernierNote)) };
}

// Les cases de la rencontre ajustees a la decision : les vides en trop s'en vont, celles qui manquent s'ajoutent.
function resultatsAuFormat(resultats, format) {
  const { parties } = decisionDuMatch(resultats, format);
  const dernierNote = resultats.reduce((dernier, resultat, index) => (resultat ? index + 1 : dernier), 0);
  const longueur = Math.max(parties, dernierNote);
  return Array.from({ length: longueur }, (_, index) => resultats[index] ?? null);
}

// Les points d'une rencontre au format (`ajouter(nom, points)`) : 1 au gagnant, la moitie chacun pour une nulle.
// `pointsDuBerserk` s'y ajoutent une seule fois, si le gagnant de la rencontre y a gagne une partie en Berserk.
function pointsDuMatch(rencontre, format, criteres, billesPourGagner, ajouter, pointsDuBerserk = 0) {
  const { finie, gagnant } = decisionDuMatch(rencontre.resultats, format, criteres, billesPourGagner);
  if (!finie) return;
  const noms = { premier: rencontre.noir, second: rencontre.blanc };
  const enBerserk = rencontre.resultats.some((resultat, index) => victoireEnBerserk(resultat) && campDuMatch(index, resultat.vainqueur) === gagnant);
  if (gagnant) ajouter(noms[gagnant], POINTS_PAR_VICTOIRE + (enBerserk ? pointsDuBerserk : 0));
  else CAMPS_DU_MATCH.forEach((camp) => ajouter(noms[camp], POINTS_DE_LA_NULLE));
}

// Le format de la ronde `numeroRonde` change (null : N parties) ; seulement sans aucun resultat note. null : refuse.
function changerLeFormatDeLaRonde(tournoi, numeroRonde, format) {
  const ronde = tournoi.rondes[numeroRonde - 1];
  if (!ronde || ronde.rencontres.some((rencontre) => rencontre.resultats.some(Boolean))) return null;
  const parties = format ? 2 * format.parCamp : partiesParRencontre(tournoi);
  const { format: ancien, ...sansFormat } = ronde;
  const nouvelle = { ...sansFormat, ...(format ? { format } : {}), rencontres: ronde.rencontres.map((rencontre) => ({ ...rencontre, resultats: Array(parties).fill(null) })) };
  return { ...tournoi, rondes: tournoi.rondes.map((autre, index) => (index === numeroRonde - 1 ? nouvelle : autre)) };
}

// Les parties finies d'une rencontre (`resumes`, moteur/historique-joueurs.js, dans l'ordre ou elles ont ete jouees)
// en resultats : le telephone d'un joueur sait ainsi si la rencontre continue (interface/rencontre-recue.js).
const resultatsDesResumes = (resumes) => resumes.map(resultatDuResume);

// Reste-t-il une partie a jouer apres `resultats` (ceux deja joues, dans l'ordre) ? Au format, tant que rien n'est
// decide ; sans format, tant que les `partiesClassiques` ne sont pas jouees : Partie suivante (interface/tournoi-table.js).
const encoreUnePartie = (resultats, format, partiesClassiques) => (format ? !decisionDuMatch(resultats, format).finie : resultats.length < partiesClassiques);
