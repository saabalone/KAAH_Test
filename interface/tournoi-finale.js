// La phase finale apres le suisse, le « Top Cut » (saab, 2026-12-11 : « oui top cut ») : moteur/tournoi-finale.js. Le
// suisse fini, l'onglet Classement propose de la commencer ; ses tours ont leurs onglets (Demi-finales, Finale), et
// « Tour suivant » apparie les gagnants.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : QUALIFIES_POSSIBLES, commencerLaPhaseFinale, vainqueurDuTournoi,
// peutApparierLeTourSuivantDeLaFinale, nomDuTourDeLaFinale (moteur/tournoi-finale.js), suisseFini (moteur/tournoi-suisse.js),
// PARTIES_MAX_PAR_DEFAUT (moteur/tournoi-format.js), formatDuChoix, optionsDuFormat (interface/tournoi-format.js),
// ordreDesQualifies (moteur/tournoi-toutes-rondes.js), echapperTournoi (interface/tournoi-affichage.js), estChezUnJoueur (interface/tournoi-joueurs.js) viennent de
// fichiers charges avant, ou ne servent qu'a l'affichage.

const aUnePhaseFinale = (tournoi) => tournoi.rondes.some((ronde) => ronde.finale);

// En tete du Classement : le vainqueur, ou le choix de la phase finale une fois le suisse fini.
function htmlDeLaPhaseFinale(tournoi) {
  const vainqueur = vainqueurDuTournoi(tournoi);
  const annonce = vainqueur ? `<p class="vainqueur-tournoi"><b>Vainqueur du tournoi : ${echapperTournoi(vainqueur)}</b></p>` : '';
  if (aUnePhaseFinale(tournoi) || estChezUnJoueur(tournoi)) return annonce;
  // Annoncee des le debut (saab, 2026-12-11 : « oui ajoute »), pour qu'on sache qu'elle existe.
  if (!suisseFini(tournoi)) return '<p class="note-reglages phase-finale-a-venir">Phase finale : possible une fois toutes les rondes notées.</p>';
  const qualifies = QUALIFIES_POSSIBLES.filter((nombre) => nombre <= tournoi.joueurs.length)
    .map((nombre) => `<option value="${nombre}">${nombre} premiers</option>`)
    .join('');
  const format = tournoi.rondes.at(-1).format;
  // Saab, 2026-12-11 : « qu'un joueur doit partir, on prend le 5eme? ».
  const absents = ordreDesQualifies(tournoi)
    .map((nom, index) => `<label class="absent-finale"><input type="checkbox" data-joueur="${echapperTournoi(nom)}" /> ${index + 1}. ${echapperTournoi(nom)}</label>`)
    .join('');
  return `${annonce}<div class="phase-finale-tournoi"><p class="note-reglages">Phase finale (facultative) : les premiers du classement, en élimination directe ; le 1er contre le dernier qualifié, le mieux classé avec Noir.</p>
<label class="ligne-reglage" title="Combien de premiers du classement vont en phase finale">Qualifiés <select class="qualifies-finale">${qualifies}</select></label>
<label class="ligne-reglage" title="Le format de chaque match de la phase finale">Rencontre <select class="format-finale">${optionsDuFormat(format?.parCamp ?? 1).replace(/<option value="0"[^>]*>[^<]*<\/option>/, '')}</select></label>
<label class="ligne-reglage" title="Le plus de parties par rencontre ; atteint sans vainqueur, le départage décide">Parties au plus <input class="parties-max-finale" type="number" min="2" max="20" step="1" value="${format?.partiesMax ?? PARTIES_MAX_PAR_DEFAUT}" /></label>
<p class="note-reglages">Absent ? Cochez-le : le suivant du classement prend sa place.</p>
<div class="absents-finale" title="Cochez un joueur qui doit partir : le suivant du classement prend sa place">${absents}</div>
<button class="bouton-dialogue bouton-a-faire bouton-commencer-finale" type="button" title="Apparie les qualifiés : 1er contre dernier, le mieux classé avec Noir">Commencer la phase finale</button></div>`;
}

// `changer(tournoi)` : la phase finale commencee.
function brancherLaPhaseFinale(contenu, lireLeTournoiAffiche, changer) {
  contenu.addEventListener('click', (evenement) => {
    if (!evenement.target.closest('.bouton-commencer-finale')) return;
    const zone = evenement.target.closest('.phase-finale-tournoi');
    const format = formatDuChoix(zone.querySelector('.format-finale').value, zone.querySelector('.parties-max-finale').value);
    const absents = [...zone.querySelectorAll('.absents-finale input:checked')].map((caseACocher) => caseACocher.dataset.joueur);
    const commence = commencerLaPhaseFinale(lireLeTournoiAffiche(), Number(zone.querySelector('.qualifies-finale').value), format, absents);
    if (commence) changer(commence);
    else window.alert('Pas assez de joueurs présents pour ces qualifiés.');
  });
}

// Le nom de l'onglet d'une ronde : Ronde n, ou le tour de la phase finale.
const nomDeLOngletDeLaRonde = (ronde, numero) => (ronde.finale ? nomDuTourDeLaFinale(ronde) : `Ronde ${numero}`);
