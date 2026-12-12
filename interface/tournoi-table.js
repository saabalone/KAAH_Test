// Jouer la partie de sa table sur son telephone (saab, 2026-12-11 : « l'organisateur envoie la table à chaque tél et
// tout se met en place ») : chaque ligne de la ronde a son ▶ ; le joueur touche celle ou il voit son nom. La partie part
// avec le type du tournoi, les joueurs dans leurs couleurs, le depart et le handicap de la table (moteur/tournoi-table.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : partieDeLaTable (moteur/tournoi-table.js), plateauDuTournoi
// (moteur/tournois-liste.js), formeNommee (moteur/plateau.js), variantesDuTournoi (interface/tournoi-variante.js),
// NOM_MARGUERITE_BELGE (interface/variantes.js), evenementDuTournoiEnCours (interface/tournoi-affichage.js) viennent de
// fichiers charges avant ou ne servent qu'au clic ; estDeLaRencontreRecue (interface/rencontre-recue.js) aussi.

// Le depart d'une ronde (sa variante, ou celle du tournoi : moteur/tournoi-marathon.js) : celui choisi sous la variante,
// sinon la variante, sinon la Marguerite belge.
function departDeLaRonde(tournoi, numeroRonde) {
  const { variante: nomDeLaVariante, depart } = varianteDeLaRonde(tournoi, numeroRonde);
  if (depart?.position) return { position: depart.position, nom: depart.nom };
  const variantes = variantesDuTournoi(formeNommee(plateauDuTournoi(tournoi)));
  const variante = variantes.find((autre) => autre.variant_name === (nomDeLaVariante || NOM_MARGUERITE_BELGE)) ?? variantes[0];
  return { position: variante.pos, nom: variante.variant_name };
}

// { position, nom, joueurs, evenement, plateau } pour la ligne touchee, ou null.
function partieDeLaTableAJouer(tournoi, numeroRonde, table, numeroPartie) {
  const partie = partieDeLaTable(tournoi, numeroRonde, table, numeroPartie, departDeLaRonde(tournoi, numeroRonde));
  return partie && { ...partie, evenement: evenementDuTournoiEnCours(tournoi), plateau: plateauDuTournoi(tournoi) };
}

// `contenu` : celui de la boite du tournoi ; `ongletActif()` : le numero de la ronde affichee ; `jouer(partie)` : la demarre ;
// `montrerLeQr(parties, table)` : le QR code de toute la rencontre, pour le telephone du joueur (interface/qr-lien.js).
function brancherJouerLaTable(contenu, ongletActif, jouer, montrerLeQr) {
  contenu.addEventListener('click', (evenement) => {
    const bouton = evenement.target.closest('.jouer-la-table, .qr-de-la-table');
    if (!bouton) return;
    const ligne = bouton.closest('tr');
    const table = Number(ligne.dataset.table);
    const tournoi = lireLeTournoi();
    // Au format « gagner dans les 2 camps », toutes les parties possibles (moteur/tournoi-format.js).
    const format = tournoi.rondes[ongletActif() - 1]?.format;
    const numeros = Array.from({ length: format ? format.partiesMax : (tournoi.partiesParRencontre ?? 1) }, (_, rang) => rang + 1);
    if (bouton.classList.contains('qr-de-la-table')) montrerLeQr(numeros.map((numero) => partieDeLaTableAJouer(tournoi, ongletActif(), table, numero)).filter(Boolean), table);
    else {
      const partie = partieDeLaTableAJouer(tournoi, ongletActif(), table, Number(ligne.dataset.partie));
      if (partie) jouer(partie);
    }
  });
}

// La partie suivante de la rencontre d'une partie finie (saab : « la boite Fin de partie doit [...] ne proposer que ce qui
// doit suivre, càd soit la partie suivante, soit Envoyer à l'organisateur ») : la revanche, si la rencontre en compte
// encore une, d'apres les parties finies de Mes parties (interface/tournoi-envoi.js). Sinon null.
function partieSuivanteDeLaRencontre(tournoi, resume) {
  if (resume && estDeLaRencontreRecue(resume)) return partieSuivanteDeLaRencontreRecue(resume);
  if (!tournoi || !resume || evenementDuTournoiEnCours(tournoi) !== resume.evenement) return null;
  const jouees = resultatsJouesDeLaRencontre(resume);
  const memes = (rencontre) => new Set([rencontre.noir, rencontre.blanc, resume.noir, resume.blanc]).size === 2;
  for (let ronde = tournoi.rondes.length; ronde >= 1; ronde -= 1) {
    if (resume.ronde && resume.ronde !== ronde) continue;
    const table = tournoi.rondes[ronde - 1].rencontres.findIndex(memes) + 1;
    if (!table) continue;
    // moteur/tournoi-format.js : au format, tant que la rencontre n'est pas decidee.
    if (!encoreUnePartie(jouees, tournoi.rondes[ronde - 1].format, tournoi.partiesParRencontre ?? 1)) return null;
    return partieDeLaTableAJouer(tournoi, ronde, table, jouees.length + 1);
  }
  return null;
}
