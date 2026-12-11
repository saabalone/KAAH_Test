// L'onglet Classement d'un tournoi, et son departage a cocher et ordonner (saab, 2026-12-11 : « le tps et le nb de
// coups qu'on coche et qu'on peut prioriser dans l'ordre qu'on veut ») : moteur/tournoi-classement.js.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : classementDuTournoi, CRITERES_DE_DEPARTAGE, DEPARTAGE_PAR_DEFAUT
// (moteur/tournoi-classement.js), tournoiFini (moteur/tournoi-suisse.js), nomAffiche, avecSigne
// (interface/tournoi-affichage.js), estChezUnJoueur (interface/tournoi-joueurs.js), formaterDuree (interface/pendules.js)
// viennent de fichiers charges avant, ou ne servent qu'a l'affichage.

const LIBELLES_DES_CRITERES = { buchholz: 'Buchholz', billes: 'Billes', temps: 'Temps', coups: 'Coups' };
const EXPLICATIONS_DES_CRITERES = {
  buchholz: 'Buchholz : la somme des points des adversaires rencontrés ; celui qui a affronté les plus forts passe devant.',
  billes: 'Billes : éjectées moins perdues ; gagner en perdant peu de billes, perdre en en prenant beaucoup.',
  temps: 'Temps : le temps joué sur toutes ses parties ; le moins passe devant.',
  coups: 'Coups : gagner en peu de tours, perdre en tenant longtemps (tours des défaites moins tours des victoires).',
};

// Les criteres dans l'ordre affiche : les coches (dans leur ordre), puis les autres.
const criteresDansLOrdre = (departage) => [...departage, ...CRITERES_DE_DEPARTAGE.filter((critere) => !departage.includes(critere))];
const valeurDuCritere = { buchholz: (ligne) => ligne.buchholz, billes: (ligne) => avecSigne(ligne.billes), temps: (ligne) => formaterDuree(ligne.temps), coups: (ligne) => avecSigne(ligne.coups) };

// Chaque critere a son explication en infobulle (saab, 2026-12-11 : « ajouter infobulles sur les départages ») ; sans
// survol (telephone), les colonnes cochees ont la leur sous le tableau.
function htmlDuDepartage(departage) {
  const lignes = criteresDansLOrdre(departage).map(
    (critere, rang) =>
      `<div class="critere-departage"><label title="${EXPLICATIONS_DES_CRITERES[critere]}"><input type="checkbox" data-critere="${critere}" ${departage.includes(critere) ? 'checked' : ''}/> ${LIBELLES_DES_CRITERES[critere]}</label>` +
      `<button class="bouton-pas monter-critere" type="button" data-critere="${critere}" ${rang === 0 ? 'disabled' : ''} title="Passer avant le critère du dessus">↑</button></div>`
  );
  return `<div class="departage-tournoi"><p class="note-reglages">Départage, après les points : cochez, et montez avec ↑ (le plus haut d'abord).</p>${lignes.join('')}</div>`;
}

function htmlDuClassement(tournoi) {
  const departage = tournoi.departage ?? DEPARTAGE_PAR_DEFAUT;
  const colonnes = criteresDansLOrdre(departage).filter((critere) => departage.includes(critere));
  const lignes = classementDuTournoi(tournoi).map(
    (ligne) =>
      `<tr><td>${ligne.rang}</td><td>${nomAffiche(ligne.nom, tournoi.niveaux ?? {})}</td><td><b>${ligne.points}</b></td>${colonnes.map((critere) => `<td>${valeurDuCritere[critere](ligne)}</td>`).join('')}<td>${ligne.parties}</td></tr>`
  );
  const fin = tournoiFini(tournoi) ? '<p class="note-reglages">Tournoi fini.</p>' : '';
  const titre = aUnePhaseFinale(tournoi) ? '<p class="note-reglages">Classement du suisse (sans la phase finale) :</p>' : '';
  const reglage = estChezUnJoueur(tournoi) ? '' : htmlDuDepartage(departage);
  const explications = colonnes.map((critere) => `<p class="note-reglages">${EXPLICATIONS_DES_CRITERES[critere]}</p>`).join('');
  const sansDonnees = colonnes.some((critere) => critere === 'temps' || critere === 'coups') ? '<p class="note-reglages">Temps et coups : seulement les parties jointes (📄) ou reçues par QR ; un résultat tapé à la main n\'en a pas.</p>' : '';
  // Le vainqueur, ou la phase finale a commencer (interface/tournoi-finale.js).
  return `${htmlDeLaPhaseFinale(tournoi)}${fin}${titre}<table class="tableau-historique tableau-tournoi classement-tournoi"><tr><th title="Le rang au classement">Rang</th><th title="Le joueur et son niveau">Joueur</th><th title="1 par victoire (ou par rencontre gagnée), 1 à l’exempt">Points</th>${colonnes.map((critere) => `<th title="${EXPLICATIONS_DES_CRITERES[critere]}">${LIBELLES_DES_CRITERES[critere]}</th>`).join('')}<th title="Les parties jouées">Parties</th></tr>${lignes.join('')}</table>
${explications}${sansDonnees}${reglage}`;
}

// Le departage change (une case cochee, ou ↑) : `changer(departage)`.
function brancherLeDepartage(contenu, changer) {
  const lu = () => [...contenu.querySelectorAll('.departage-tournoi [data-critere]:checked')].map((caseACocher) => caseACocher.dataset.critere);
  contenu.addEventListener('change', (evenement) => {
    if (evenement.target.closest('.departage-tournoi')) changer(lu());
  });
  contenu.addEventListener('click', (evenement) => {
    const bouton = evenement.target.closest('.monter-critere');
    if (!bouton) return;
    const ordre = [...contenu.querySelectorAll('.departage-tournoi input[data-critere]')].map((caseACocher) => caseACocher.dataset.critere);
    const rang = ordre.indexOf(bouton.dataset.critere);
    [ordre[rang - 1], ordre[rang]] = [ordre[rang], ordre[rang - 1]];
    changer(ordre.filter((critere) => lu().includes(critere)));
  });
}
