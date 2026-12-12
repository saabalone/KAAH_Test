// L'ELIMINATION DIRECTE des le debut (saab, 2026-12-12 : « Élimination directe (simple KO) : Chaque défaite élimine le
// joueur [...], jusqu'à une finale entre les derniers qualifiés ») : les tours de la phase finale
// (moteur/tournoi-finale.js), sans suisse avant. Les tetes de serie : l'ordre de la liste (Ranger par niveau, ou Tirer au
// sort). Le nombre de joueurs n'est pas 4, 8, 16... : les premieres tetes de serie n'ont pas d'adversaire au premier tour.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : placesDesTetesDeSerie, tourDeLaFinale, vainqueurDuMatch, finaleDecidee,
// nomDuTourDeLaFinale, placesDuTour (moteur/tournoi-finale.js) viennent de fichiers charges avant.

const nombreDeToursDeLElimination = (nombreDeJoueurs) => Math.max(1, Math.ceil(Math.log2(nombreDeJoueurs)));

// `format` : { parCamp, partiesMax } (moteur/tournoi-format.js) : un match a toujours un gagnant.
function commencerLElimination(nom, joueurs, niveaux = {}, billesPourGagner = FORME_ABALONE.ejectionsPourGagner, format = { parCamp: 1, partiesMax: PARTIES_MAX_PAR_DEFAUT }) {
  const rondesPrevues = nombreDeToursDeLElimination(joueurs.length);
  const places = placesDesTetesDeSerie(joueurs, 2 ** rondesPrevues);
  return {
    nom,
    systeme: 'elimination',
    rondesPrevues,
    partiesParRencontre: 1,
    billesPourGagner,
    joueurs: [...joueurs],
    niveaux: { ...niveaux },
    qualifiesDeLaFinale: [...joueurs],
    rondes: [tourDeLaFinale(places, format, joueurs)],
  };
}

// [{ nom, rang, tour }] : `tour`, celui ou il est tombe ; rang null et tour null : encore en course. Les elimines d'un meme
// tour ont le meme rang (3 pour les deux demi-finalistes battus) ; l'ordre de la liste departage l'affichage.
function classementDeLElimination(tournoi) {
  const chutes = {};
  for (const ronde of tournoi.rondes) {
    for (const rencontre of ronde.rencontres) {
      const vainqueur = vainqueurDuMatch(tournoi, ronde, rencontre);
      if (!vainqueur) continue;
      const battu = vainqueur === rencontre.noir ? rencontre.blanc : rencontre.noir;
      chutes[battu] = { rang: placesDuTour(ronde).length / 2 + 1, tour: nomDuTourDeLaFinale(ronde) };
    }
  }
  const premier = finaleDecidee(tournoi) ? { rang: 1, tour: null } : { rang: null, tour: null };
  const lignes = tournoi.joueurs.map((nom) => ({ nom, ...(chutes[nom] ?? premier) }));
  return lignes.sort((a, b) => (a.rang ?? 0) - (b.rang ?? 0));
}
