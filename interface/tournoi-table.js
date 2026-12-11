// Jouer la partie de sa table sur son telephone (saab, 2026-12-11 : « l'organisateur envoie la table à chaque tél et
// tout se met en place ») : chaque ligne de la ronde a son ▶ ; le joueur touche celle ou il voit son nom. La partie part
// avec le type du tournoi, les joueurs dans leurs couleurs, le depart et le handicap de la table (moteur/tournoi-table.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : partieDeLaTable (moteur/tournoi-table.js), plateauDuTournoi
// (moteur/tournois-liste.js), formeNommee (moteur/plateau.js), variantesDuTournoi (interface/tournoi-variante.js),
// NOM_MARGUERITE_BELGE (interface/variantes.js), evenementDuTournoiEnCours (interface/tournoi-affichage.js) viennent de
// fichiers charges avant ou ne servent qu'au clic.

// Le depart du tournoi : celui choisi sous la variante (Infos), sinon la variante, sinon la Marguerite belge.
function departDuTournoi(tournoi) {
  if (tournoi.depart?.position) return { position: tournoi.depart.position, nom: tournoi.depart.nom };
  const variantes = variantesDuTournoi(formeNommee(plateauDuTournoi(tournoi)));
  const variante = variantes.find((autre) => autre.variant_name === (tournoi.variante || NOM_MARGUERITE_BELGE)) ?? variantes[0];
  return { position: variante.pos, nom: variante.variant_name };
}

// { position, nom, joueurs, evenement, plateau } pour la ligne touchee, ou null.
function partieDeLaTableAJouer(tournoi, numeroRonde, table, numeroPartie) {
  const partie = partieDeLaTable(tournoi, numeroRonde, table, numeroPartie, departDuTournoi(tournoi));
  return partie && { ...partie, evenement: evenementDuTournoiEnCours(tournoi), plateau: plateauDuTournoi(tournoi) };
}

// `contenu` : celui de la boite du tournoi ; `ongletActif()` : le numero de la ronde affichee ; `jouer(partie)` : la demarre.
function brancherJouerLaTable(contenu, ongletActif, jouer) {
  contenu.addEventListener('click', (evenement) => {
    const bouton = evenement.target.closest('.jouer-la-table');
    if (!bouton) return;
    const ligne = bouton.closest('tr');
    const partie = partieDeLaTableAJouer(lireLeTournoi(), ongletActif(), Number(ligne.dataset.table), Number(ligne.dataset.partie));
    if (partie) jouer(partie);
  });
}
