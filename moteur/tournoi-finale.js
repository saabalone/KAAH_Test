// La phase finale apres le suisse, le « Top Cut » (saab, 2026-12-11 : « un tournois suisse pur n'a pas de finale, on
// l'ajoute (Suisse + Top Cut) au cas où on veut la faire entre les meilleurs de la dernière ronde » ; « oui top cut ») :
// les 2, 4 ou 8 premiers du classement du suisse, en elimination directe, chaque match au format « gagner dans les 2
// camps » (moteur/tournoi-format.js). Ses tours sont des rondes marquees `finale` : tables, QR et notation marchent
// pareil, et le classement du suisse ne les compte pas (moteur/tournoi-suisse.js, rondesSuisses). Le gagnant de la
// finale gagne le tournoi.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : suisseFini (moteur/tournoi-suisse.js),
// classementDuTournoi (moteur/tournoi-classement.js), decisionDuMatch (moteur/tournoi-format.js) viennent de fichiers
// charges avant.

const QUALIFIES_POSSIBLES = [2, 4, 8];

// Les tetes de serie, table par table (1 contre le dernier...) : 1 et 2 ne peuvent se croiser qu'en finale.
function ordreDesTetesDeSerie(nombre) {
  if (nombre <= 2) return [1, 2];
  return ordreDesTetesDeSerie(nombre / 2).flatMap((tete) => [tete, nombre + 1 - tete]);
}

// La meilleure tete de serie a Noir a la 1re partie (elle passe aussi a egalite parfaite, vainqueurDuMatch).
function tourDeLaFinale(qualifies, format) {
  const rang = (nom) => qualifies.indexOf(nom);
  const rencontres = [];
  for (let index = 0; index < qualifies.length; index += 2) {
    const [haut, bas] = [qualifies[index], qualifies[index + 1]].sort((un, autre) => rang(un) - rang(autre));
    rencontres.push({ noir: haut, blanc: bas, resultats: Array(2 * format.parCamp).fill(null) });
  }
  return { rencontres, exempt: null, format, finale: true };
}

// `nombre` : 2, 4 ou 8 qualifies ; `format` : { parCamp, partiesMax } ; `absents` : ceux qui doivent partir, le suivant
// du classement prend leur place (saab, 2026-12-11 : « qu'un joueur doit partir, on prend le 5eme? »). null si le
// suisse n'est pas fini, si la phase finale a deja commence, ou s'il n'y a pas assez de joueurs.
function commencerLaPhaseFinale(tournoi, nombre, format, absents = []) {
  if (!QUALIFIES_POSSIBLES.includes(nombre) || !suisseFini(tournoi) || tournoi.rondes.some((ronde) => ronde.finale)) return null;
  const classes = classementDuTournoi(tournoi).map(({ nom }) => nom).filter((nom) => !absents.includes(nom)).slice(0, nombre);
  if (classes.length < nombre) return null;
  const qualifies = ordreDesTetesDeSerie(nombre).map((tete) => classes[tete - 1]);
  return { ...tournoi, qualifiesDeLaFinale: classes, rondes: [...tournoi.rondes, tourDeLaFinale(qualifies, format)] };
}

// Le gagnant d'un match de la phase finale, ou null s'il n'est pas decide. A egalite parfaite (le maximum atteint, le
// departage egal), la meilleure tete de serie passe : elle a Noir a la 1re partie.
function vainqueurDuMatch(tournoi, ronde, rencontre) {
  const { finie, gagnant } = decisionDuMatch(rencontre.resultats, ronde.format, tournoi.departage ?? [], tournoi.billesPourGagner);
  if (!finie) return null;
  return gagnant === 'second' ? rencontre.blanc : rencontre.noir;
}

const tourDecide = (tournoi, ronde) => ronde.rencontres.every((rencontre) => vainqueurDuMatch(tournoi, ronde, rencontre));

function peutApparierLeTourSuivantDeLaFinale(tournoi) {
  const dernier = tournoi.rondes.at(-1);
  return Boolean(dernier.finale) && dernier.rencontres.length > 1 && tourDecide(tournoi, dernier);
}

// Les gagnants du tour, deux a deux dans l'ordre des tables.
function apparierLeTourSuivantDeLaFinale(tournoi) {
  if (!peutApparierLeTourSuivantDeLaFinale(tournoi)) return null;
  const dernier = tournoi.rondes.at(-1);
  const gagnants = dernier.rencontres.map((rencontre) => vainqueurDuMatch(tournoi, dernier, rencontre));
  const qualifies = tournoi.qualifiesDeLaFinale ?? gagnants;
  const suivant = tourDeLaFinale(gagnants, dernier.format);
  // Les couleurs suivent le classement du suisse.
  suivant.rencontres = suivant.rencontres.map((rencontre) =>
    qualifies.indexOf(rencontre.noir) <= qualifies.indexOf(rencontre.blanc) ? rencontre : { ...rencontre, noir: rencontre.blanc, blanc: rencontre.noir }
  );
  return { ...tournoi, rondes: [...tournoi.rondes, suivant] };
}

function finaleDecidee(tournoi) {
  const dernier = tournoi.rondes.at(-1);
  return Boolean(dernier.finale) && dernier.rencontres.length === 1 && tourDecide(tournoi, dernier);
}

// Le gagnant du tournoi : celui de la finale, ou le premier du suisse fini sans phase finale ; null avant.
function vainqueurDuTournoi(tournoi) {
  if (tournoi.rondes.some((ronde) => ronde.finale)) {
    const dernier = tournoi.rondes.at(-1);
    return finaleDecidee(tournoi) ? vainqueurDuMatch(tournoi, dernier, dernier.rencontres[0]) : null;
  }
  return suisseFini(tournoi) ? classementDuTournoi(tournoi)[0].nom : null;
}

const NOMS_DES_TOURS = { 1: 'Finale', 2: 'Demi-finales', 4: 'Quarts de finale' };
const nomDuTourDeLaFinale = (ronde) => NOMS_DES_TOURS[ronde.rencontres.length];
