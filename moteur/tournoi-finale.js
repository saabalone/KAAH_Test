// La phase finale apres le suisse, le « Top Cut » (saab, 2026-12-11 : « un tournois suisse pur n'a pas de finale, on
// l'ajoute (Suisse + Top Cut) au cas où on veut la faire entre les meilleurs de la dernière ronde » ; « oui top cut ») :
// les 2, 4 ou 8 premiers du classement du suisse, en elimination directe, chaque match au format « gagner dans les 2
// camps » (moteur/tournoi-format.js). Ses tours sont des rondes marquees `finale` : tables, QR et notation marchent
// pareil, et le classement du suisse ne les compte pas (moteur/tournoi-suisse.js, rondesSuisses). Le gagnant de la
// finale gagne le tournoi.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : suisseFini (moteur/tournoi-suisse.js),
// classementDuTournoi (moteur/tournoi-classement.js), decisionDuMatch (moteur/tournoi-format.js),
// billesDeLaRonde (moteur/tournoi-marathon.js), ordreDesQualifies,
// memePoule, aDesPoules (moteur/tournoi-toutes-rondes.js) viennent de fichiers
// charges avant ; gagnantDuMatchEnVariantes (moteur/tournoi-finale-variantes.js) ne servent qu'a l'appel.

const QUALIFIES_POSSIBLES = [2, 4, 8];

// Les tetes de serie, table par table (1 contre le dernier...) : 1 et 2 ne peuvent se croiser qu'en finale.
function ordreDesTetesDeSerie(nombre) {
  if (nombre <= 2) return [1, 2];
  return ordreDesTetesDeSerie(nombre / 2).flatMap((tete) => [tete, nombre + 1 - tete]);
}

// Les joueurs (du mieux au moins bien classe) a leurs places du tableau ; null : pas d'adversaire (elimination directe).
const placesDesTetesDeSerie = (classes, nombre) => ordreDesTetesDeSerie(nombre).map((tete) => classes[tete - 1] ?? null);

// Les places d'un tour, deux a deux ; un tour d'avant ce champ n'avait que ses rencontres.
const placesDuTour = (ronde) => ronde.tableau ?? ronde.rencontres.flatMap(({ noir, blanc }) => [noir, blanc]);
const pairesDesPlaces = (places) => Array.from({ length: places.length / 2 }, (_, index) => [places[2 * index], places[2 * index + 1]]);
// Un tour a plusieurs variantes garde son format de cote (moteur/tournoi-finale-variantes.js).
const formatDuTour = (ronde) => ronde.format ?? ronde.formatDUneVariante;
const estLaFinale = (ronde) => Boolean(ronde.finale) && placesDuTour(ronde).length === 2;

// La meilleure tete de serie (`classes`) a Noir a la 1re partie (elle passe aussi a egalite parfaite, vainqueurDuMatch).
// Sans adversaire, un joueur va au tour suivant (`repos`).
function tourDeLaFinale(places, format, classes) {
  const rang = (nom) => classes.indexOf(nom);
  const paires = pairesDesPlaces(places);
  const rencontres = paires
    .filter((paire) => paire.every(Boolean))
    .map((paire) => [...paire].sort((un, autre) => rang(un) - rang(autre)))
    .map(([noir, blanc]) => ({ noir, blanc, resultats: Array(2 * format.parCamp).fill(null) }));
  const repos = paires.filter((paire) => !paire.every(Boolean)).map((paire) => paire.find(Boolean));
  return { rencontres, exempt: null, repos, tableau: places, format, finale: true };
}

// Deux joueurs de la meme poule viennent de se rencontrer : au premier tour, les adversaires des meilleures tetes de
// serie s'echangent pour l'eviter, en s'ecartant le moins possible de l'ordre. Impossible : l'ordre reste.
function sansMemePouleAuPremierTour(tournoi, qualifies) {
  const hauts = qualifies.filter((_, index) => index % 2 === 0);
  const bas = qualifies.filter((_, index) => index % 2 === 1);
  const placer = (index, restants) => {
    if (index === hauts.length) return [];
    for (const nom of [bas[index], ...restants].filter((autre, rang, liste) => restants.includes(autre) && liste.indexOf(autre) === rang)) {
      if (memePoule(tournoi, hauts[index], nom)) continue;
      const suite = placer(index + 1, restants.filter((autre) => autre !== nom));
      if (suite) return [nom, ...suite];
    }
    return null;
  };
  const places = placer(0, bas) ?? bas;
  return hauts.flatMap((haut, index) => [haut, places[index]]);
}

// `nombre` : 2, 4 ou 8 qualifies ; `format` : { parCamp, partiesMax } ; `absents` : ceux qui doivent partir, le suivant
// du classement prend leur place (saab, 2026-12-11 : « qu'un joueur doit partir, on prend le 5eme? »). null si le
// suisse n'est pas fini, si la phase finale a deja commence, ou s'il n'y a pas assez de joueurs.
function commencerLaPhaseFinale(tournoi, nombre, format, absents = []) {
  if (!QUALIFIES_POSSIBLES.includes(nombre) || !suisseFini(tournoi) || tournoi.rondes.some((ronde) => ronde.finale)) return null;
  const classes = ordreDesQualifies(tournoi).filter((nom) => !absents.includes(nom)).slice(0, nombre);
  if (classes.length < nombre) return null;
  const qualifies = sansMemePouleAuPremierTour(tournoi, placesDesTetesDeSerie(classes, nombre));
  return { ...tournoi, qualifiesDeLaFinale: classes, rondes: [...tournoi.rondes, tourDeLaFinale(qualifies, format, classes)] };
}

// Le gagnant d'un match de la phase finale, ou null s'il n'est pas decide. A egalite parfaite (le maximum atteint, le
// departage egal), la meilleure tete de serie passe : elle a Noir a la 1re partie.
function vainqueurDuMatch(tournoi, ronde, rencontre) {
  // Un tour en PZL (moteur/tournoi-pzl.js) : le gagnant est deja dans sa case.
  if (ronde.pzl) return rencontre[rencontre.resultats[0]?.vainqueur] ?? null;
  // Plusieurs variantes dans le match (moteur/tournoi-finale-variantes.js).
  if (ronde.suite) {
    const camp = gagnantDuMatchEnVariantes(tournoi, tournoi.rondes.indexOf(ronde) + 1, rencontre.resultats);
    return camp && (camp === 'second' ? rencontre.blanc : rencontre.noir);
  }
  const { finie, gagnant } = decisionDuMatch(rencontre.resultats, ronde.format, tournoi.departage ?? [], billesDeLaRonde(tournoi, tournoi.rondes.indexOf(ronde) + 1));
  if (!finie) return null;
  return gagnant === 'second' ? rencontre.blanc : rencontre.noir;
}

const tourDecide = (tournoi, ronde) => ronde.rencontres.every((rencontre) => vainqueurDuMatch(tournoi, ronde, rencontre));

function peutApparierLeTourSuivantDeLaFinale(tournoi) {
  const dernier = tournoi.rondes.at(-1);
  return Boolean(dernier.finale) && !estLaFinale(dernier) && tourDecide(tournoi, dernier);
}

// Les gagnants du tour (et ceux qui n'avaient pas d'adversaire), deux a deux dans l'ordre du tableau.
function apparierLeTourSuivantDeLaFinale(tournoi) {
  if (!peutApparierLeTourSuivantDeLaFinale(tournoi)) return null;
  const dernier = tournoi.rondes.at(-1);
  const gagnants = pairesDesPlaces(placesDuTour(dernier)).map((paire) => {
    const rencontre = dernier.rencontres.find(({ noir }) => paire.includes(noir));
    return rencontre ? vainqueurDuMatch(tournoi, dernier, rencontre) : paire.find(Boolean);
  });
  return { ...tournoi, rondes: [...tournoi.rondes, tourDeLaFinale(gagnants, formatDuTour(dernier), tournoi.qualifiesDeLaFinale ?? gagnants)] };
}

function finaleDecidee(tournoi) {
  const dernier = tournoi.rondes.at(-1);
  return estLaFinale(dernier) && tourDecide(tournoi, dernier);
}

// Le gagnant du tournoi : celui de la finale, ou le premier du suisse fini sans phase finale ; null avant.
function vainqueurDuTournoi(tournoi) {
  if (tournoi.rondes.some((ronde) => ronde.finale)) {
    const dernier = tournoi.rondes.at(-1);
    return finaleDecidee(tournoi) ? vainqueurDuMatch(tournoi, dernier, dernier.rencontres[0]) : null;
  }
  // Plusieurs poules : chacune a son premier, seule une phase finale les departage.
  return suisseFini(tournoi) && !aDesPoules(tournoi) ? classementDuTournoi(tournoi)[0].nom : null;
}

// Par nombre de places ; au-dela (plus de 32 joueurs), le nombre de places.
const NOMS_DES_TOURS = { 2: 'Finale', 4: 'Demi-finales', 8: 'Quarts de finale', 16: 'Huitièmes de finale', 32: 'Seizièmes de finale' };
const nomDuTourDeLaFinale = (ronde) => NOMS_DES_TOURS[placesDuTour(ronde).length] ?? `Tour de ${placesDuTour(ronde).length}`;
