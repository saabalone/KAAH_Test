// Abandonner ou proposer nulle, depuis les boutons de chaque joueur (drapeau et « = »,
// pres de son compteur d'ejections, rendu/boutons-fin-piste.js — demande de saab). Le
// DESSIN vit dans rendu/abandon-nulle.js ; ici, seulement le deroulement :
//
//   1. un appui sur un bouton ouvre une confirmation "Valider / Refuser" qui NOMME celui
//      qui demande (« Joueur 1 abandonne ? », « Joueur 1 propose nulle ? » : une erreur
//      de bouton ferait perdre le mauvais joueur). Elle recouvre la ligne de CELUI QUI
//      DOIT REPONDRE — celui qui abandonne (KAAWA, action_resign : abandonne celui qui a
//      le trait), ou l'ADVERSAIRE de celui qui propose nulle. En face-a-face sa ligne est
//      retournee vers lui, la confirmation aussi : il repond depuis son cote. Un second
//      appui sur le meme bouton annule la demande ;
//   2. "Valider" met fin a la partie (statut "R" ou "D", moteur/arbre.js) ;
//      "Refuser" referme tout, la partie continue.
// Un coup joue, ou une navigation, referme tout (`reinitialiser`, appele par
// interface/saisie.js).
//
// Aucune regle du jeu ici : qui gagne un abandon se lit sur le joueur au trait
// (moteur/sauvegarde.js, ecrireVainqueur), jamais decide par ce fichier.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : couleurAdverse
// (moteur/regles.js), afficherConfirmationFin, masquerBoutonsFin
// (rendu/abandon-nulle.js) viennent de fichiers charges avant celui-ci dans index.html.

const nomDuJoueurDuPlateau = (svg, camp) => svg.querySelector(`#nom-${camp}`).dataset.nom; // entier, meme raccourci a l'ecran

// La question, sans rien attendre (la Demo la montre aussi, interface/demo-simulee.js). Le cadre orange du tour et le bouton
// presse passent en vert (--vert-demande) tant qu'elle est la. `bouton` : le drapeau ou le « = » de celui qui demande.
function montrerLaDemandeDeFin(svg, bouton) {
  const { action, camp } = bouton.dataset;
  const nom = nomDuJoueurDuPlateau(svg, camp);
  for (const element of [svg.querySelector(`#nom-${camp}`), bouton]) element.classList.add('demande-en-cours');
  if (action === 'abandon') afficherConfirmationFin(svg, camp, `${nom} abandonne ?`);
  else afficherConfirmationFin(svg, couleurAdverse(camp), `${nom} propose nulle ?`);
}
function cacherLaDemandeDeFin(svg) {
  masquerBoutonsFin(svg);
  for (const element of svg.querySelectorAll('.demande-en-cours')) element.classList.remove('demande-en-cours');
}

// `lecture` : { peutTerminer(), terminer(statut), nulleDemandeeAilleurs(), peutDeclarerForfait(), declarerForfait(camp) } — `peutTerminer` dit si la partie
// est encore vivante sur la position regardee, `terminer` recoit 'R' (abandon) ou 'D'
// (nulle).
function demarrerAbandonNulle(svg, lecture) {
  let action = null; // 'abandon' | 'nulle' | 'forfait' tant qu'une confirmation est attendue
  let campForfait = null; // le joueur absent (rendu/bouton-forfait.js)

  function reinitialiser() {
    action = null;
    cacherLaDemandeDeFin(svg);
  }

  svg.addEventListener('click', (evenement) => {
    const cible = evenement.target;
    // Forfait (tournoi, avant le 1er coup) : la confirmation nomme l'absent, sur sa ligne.
    const forfait = cible.closest('.bouton-forfait-joueur');
    if (forfait) {
      if (!lecture.peutDeclarerForfait()) return;
      reinitialiser();
      action = 'forfait';
      campForfait = forfait.dataset.camp;
      svg.querySelector(`#nom-${campForfait}`).classList.add('demande-en-cours');
      afficherConfirmationFin(svg, campForfait, `${nomDuJoueurDuPlateau(svg, campForfait)} forfait ?`);
      return;
    }
    const bouton = cible.closest('.bouton-fin-piste');
    if (bouton) {
      if (!lecture.peutTerminer() || bouton.classList.contains('bouton-fin-piste-inactif')) return;
      const dejaDemande = bouton.classList.contains('demande-en-cours');
      reinitialiser();
      if (dejaDemande) return;
      // L'autre joueur est sur un autre appareil : c'est la-bas qu'on lui demande (interface/direct.js).
      if (bouton.dataset.action === 'nulle' && lecture.nulleDemandeeAilleurs()) return lecture.terminer('D');
      action = bouton.dataset.action;
      montrerLaDemandeDeFin(svg, bouton);
      return;
    }
    const reponse = cible.closest('.confirmation-bouton');
    if (reponse) {
      const confirmee = reponse.dataset.reponse === 'valider' && action !== null;
      const statut = action === 'abandon' ? 'R' : 'D';
      const forfaitConfirme = confirmee && action === 'forfait';
      reinitialiser();
      if (forfaitConfirme) lecture.declarerForfait(campForfait);
      else if (confirmee) lecture.terminer(statut);
    }
  });

  return { reinitialiser };
}
