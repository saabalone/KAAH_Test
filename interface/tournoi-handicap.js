// Le handicap de chaque rencontre, sous le tableau de la ronde (saab, 2026-12-10 : « après avoir apparié une ronde on doit
// voir les handicap proposés et pouvoir les modifier pour chaque table indépendamment ») : le plus fort et ses billes
// deja sorties, proposes selon l'ecart de niveau (moteur/tournoi-handicap.js), a changer table par table.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : handicapDeLaRencontre, changerLeHandicapDeLaRencontre
// (moteur/tournoi-handicap.js), HANDICAP_MAX (moteur/handicap.js), echapperTournoi, nomAffiche
// (interface/tournoi-affichage.js) viennent de fichiers charges avant.

// Le « −2 » a cote du nom, dans le tableau de la ronde.
function marqueDuHandicap(rencontre, joueur, niveaux, niveauxParBille) {
  const handicap = handicapDeLaRencontre(rencontre, niveaux, niveauxParBille);
  return handicap?.joueur === joueur ? ` <span class="handicap-tournoi" title="Handicap : ce joueur part avec ces billes déjà sorties">−${handicap.billes}</span>` : '';
}

// Infobulles (saab, 2026-12-11 : « aussi sur les handicap »).
function htmlDesHandicapsDeLaRonde(ronde, niveaux, niveauxParBille) {
  const lignes = ronde.rencontres.map((rencontre, index) => {
    const handicap = handicapDeLaRencontre(rencontre, niveaux, niveauxParBille);
    const option = (joueur, texte) => `<option value="${echapperTournoi(joueur)}"${(handicap?.joueur ?? '') === joueur ? ' selected' : ''}>${echapperTournoi(texte)}</option>`;
    return `<div class="handicap-rencontre" data-table="${index + 1}"><span>${index + 1}</span><select class="joueur-handicap" aria-label="Joueur" title="Le joueur qui part avec le handicap (Aucun : partie égale)">${option('', 'Aucun')}${option(rencontre.noir, rencontre.noir)}${option(rencontre.blanc, rencontre.blanc)}</select>` +
      `<span class="nombre-avec-boutons" title="Ses billes déjà sorties au départ, 5 au plus"><button class="bouton-pas pas-handicap" type="button" data-pas="-1" aria-label="Moins">−</button><input class="billes-handicap" type="number" min="0" max="${HANDICAP_MAX}" step="1" inputmode="numeric" value="${handicap?.billes ?? 0}" aria-label="Billes" /><button class="bouton-pas pas-handicap" type="button" data-pas="1" aria-label="Plus">+</button></span></div>`;
  });
  return `<div class="handicaps-tournoi"><p class="note-reglages">Handicap : le joueur part avec ces billes déjà sorties (−2 à côté de son nom). Proposé selon l'écart de niveau, à changer table par table.</p>${lignes.join('')}
<p class="note-reglages">Sur chaque appareil, réglez-le avec les boutons Handicap de la boîte du nom, pour la couleur de ce joueur.</p></div>`;
}

// Le tournoi apres un changement de la ligne `ligne` (ronde `numeroRonde`). Un joueur choisi sans billes : 1 ; des
// billes sans joueur : le plus fort, ou Noir.
function tournoiAvecLeHandicapChange(tournoi, numeroRonde, ligne, champ) {
  const table = Number(ligne.dataset.table);
  const rencontre = tournoi.rondes[numeroRonde - 1].rencontres[table - 1];
  let joueur = ligne.querySelector('.joueur-handicap').value;
  let billes = Number(ligne.querySelector('.billes-handicap').value) || 0;
  if (champ.matches('.joueur-handicap')) billes = joueur ? Math.max(1, billes) : 0;
  else if (!joueur && billes > 0) joueur = handicapDeLaRencontre({ ...rencontre, handicap: undefined }, tournoi.niveaux ?? {}, 1)?.joueur ?? rencontre.noir;
  return changerLeHandicapDeLaRencontre(tournoi, numeroRonde, table, joueur, billes);
}

// `lire()` : { tournoi, onglet } ; `remplacer(tournoi)` l'enregistre et redessine.
function brancherLesHandicaps(contenu, lire, remplacer) {
  contenu.addEventListener('click', (evenement) => {
    const pas = evenement.target.closest('.pas-handicap');
    if (!pas) return;
    const champ = pas.parentElement.querySelector('input');
    if (Number(pas.dataset.pas) > 0) champ.stepUp();
    else champ.stepDown();
    champ.dispatchEvent(new Event('change', { bubbles: true }));
  });
  contenu.addEventListener('change', (evenement) => {
    const ligne = evenement.target.closest('.handicap-rencontre');
    if (!ligne) return;
    const { tournoi, onglet } = lire();
    remplacer(tournoiAvecLeHandicapChange(tournoi, onglet, ligne, evenement.target));
  });
}
