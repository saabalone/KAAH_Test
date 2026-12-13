// L'onglet Classement d'un tournoi, et son departage a cocher et ordonner (saab, 2026-12-11 : « le tps et le nb de
// coups qu'on coche et qu'on peut prioriser dans l'ordre qu'on veut ») : moteur/tournoi-classement.js.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : classementDuTournoi, criteresDuTournoi, criteresPossibles,
// systemeDuTournoi (moteur/tournoi-classement.js), aDesPoules, classementsDesPoules (moteur/tournoi-toutes-rondes.js),
// classementDeLElimination (moteur/tournoi-elimination.js), tournoiFini (moteur/tournoi-suisse.js), nomAffiche, avecSigne
// (interface/tournoi-affichage.js), estChezUnJoueur (interface/tournoi-joueurs.js), formaterDuree (interface/pendules.js)
// viennent de fichiers charges avant, ou ne servent qu'a l'affichage.

const LIBELLES_DES_CRITERES = { buchholz: 'Buchholz', sonneborn: 'Sonneborn', billes: 'Billes', temps: 'Temps', coups: 'Coups' };
const EXPLICATIONS_DES_CRITERES = {
  buchholz: 'Buchholz : la somme des points des adversaires rencontrés ; celui qui a affronté les plus forts passe devant.',
  sonneborn: 'Sonneborn (Sonneborn-Berger) : la somme des points des adversaires battus, la moitié de ceux des nulles ; battre les mieux classés passe devant.',
  billes: 'Billes : éjectées moins perdues ; gagner en perdant peu de billes, perdre en en prenant beaucoup.',
  temps: 'Temps : le temps joué sur toutes ses parties ; le moins passe devant.',
  coups: 'Coups : gagner en peu de tours, perdre en tenant longtemps (tours des défaites moins tours des victoires).',
};

// Les criteres dans l'ordre affiche : les coches (dans leur ordre), puis les autres.
const criteresDansLOrdre = (tournoi, departage) => [...departage, ...criteresPossibles(tournoi).filter((critere) => !departage.includes(critere))];
const valeurDuCritere = { buchholz: (ligne) => ligne.buchholz, sonneborn: (ligne) => ligne.sonneborn, billes: (ligne) => avecSigne(ligne.billes), temps: (ligne) => formaterDuree(ligne.temps), coups: (ligne) => avecSigne(ligne.coups) };

// Chaque critere a son explication en infobulle (saab, 2026-12-11 : « ajouter infobulles sur les départages ») ; sans
// survol (telephone), les colonnes cochees ont la leur sous le tableau.
function htmlDuDepartage(tournoi, departage) {
  const lignes = criteresDansLOrdre(tournoi, departage).map(
    (critere, rang) =>
      `<div class="critere-departage"><label title="${EXPLICATIONS_DES_CRITERES[critere]}"><input type="checkbox" data-critere="${critere}" ${departage.includes(critere) ? 'checked' : ''}/> ${LIBELLES_DES_CRITERES[critere]}</label>` +
      `<button class="bouton-pas monter-critere" type="button" data-critere="${critere}" ${rang === 0 ? 'disabled' : ''} title="Passer avant le critère du dessus">↑</button></div>`
  );
  const note =
    systemeDuTournoi(tournoi) === 'elimination'
      ? 'Départage d’une rencontre arrivée au maximum de parties : cochez, et montez avec ↑ (le plus haut d’abord).'
      : "Départage, après les points : cochez, et montez avec ↑ (le plus haut d'abord).";
  return `<div class="departage-tournoi"><p class="note-reglages">${note}</p>${lignes.join('')}</div>`;
}

const CELLULES_DE_TITRE = '<th title="Le rang au classement">Rang</th><th title="Le joueur et son niveau">Joueur</th>';

// Tout en PZL (moteur/tournoi-tout-pzl.js) : un point par PZL reussi, et son temps ; rien d'autre a departager.
const EXPLICATION_DU_TEMPS_DES_PZL = 'À égalité de PZL réussis : le moins de temps, celui de la pendule au dernier PZL réussi, ajouté de ronde en ronde.';
function htmlDuClassementToutEnPzl(tournoi) {
  const lignes = classementDuTournoi(tournoi).map((ligne) => `<tr><td>${ligne.rang}</td><td>${nomAffiche(ligne.nom, tournoi.niveaux ?? {})}</td><td><b>${ligne.points}</b></td><td>${ecrireLeTemps(ligne.temps)}</td></tr>`);
  return `<table class="tableau-historique tableau-tournoi classement-tournoi"><tr>${CELLULES_DE_TITRE}<th title="Les PZL réussis, toutes rondes comprises">Réussis</th><th title="${EXPLICATION_DU_TEMPS_DES_PZL}">Temps</th></tr>${lignes.join('')}</table>
<p class="note-reglages">${EXPLICATION_DU_TEMPS_DES_PZL}</p>`;
}

function htmlDuTableauDuClassement(tournoi, classement, colonnes) {
  const lignes = classement.map(
    (ligne) =>
      `<tr><td>${ligne.rang}</td><td>${nomAffiche(ligne.nom, tournoi.niveaux ?? {})}</td><td><b>${ligne.points}</b></td>${colonnes.map((critere) => `<td>${valeurDuCritere[critere](ligne)}</td>`).join('')}<td>${ligne.parties}</td></tr>`
  );
  return `<table class="tableau-historique tableau-tournoi classement-tournoi"><tr>${CELLULES_DE_TITRE}<th title="1 par victoire (ou par rencontre gagnée), 1 à l’exempt">Points</th>${colonnes.map((critere) => `<th title="${EXPLICATIONS_DES_CRITERES[critere]}">${LIBELLES_DES_CRITERES[critere]}</th>`).join('')}<th title="Les parties jouées">Parties</th></tr>${lignes.join('')}</table>`;
}

// En elimination directe, pas de points : le tour ou chacun est tombe (moteur/tournoi-elimination.js).
function htmlDuClassementDeLElimination(tournoi) {
  const etape = ({ rang, tour }) => (rang === null ? 'En course' : (tour ?? 'Vainqueur'));
  const lignes = classementDeLElimination(tournoi).map((ligne) => `<tr><td>${ligne.rang ?? ''}</td><td>${nomAffiche(ligne.nom, tournoi.niveaux ?? {})}</td><td>${etape(ligne)}</td></tr>`);
  return `<table class="tableau-historique tableau-tournoi classement-tournoi"><tr>${CELLULES_DE_TITRE}<th title="Le tour où il a perdu">Éliminé en</th></tr>${lignes.join('')}</table>`;
}

function htmlDuClassement(tournoi) {
  const departage = criteresDuTournoi(tournoi);
  const elimination = systemeDuTournoi(tournoi) === 'elimination';
  const colonnes = departage;
  const fin = tournoiFini(tournoi) ? '<p class="note-reglages">Tournoi fini.</p>' : '';
  const titre = aUnePhaseFinale(tournoi) && !elimination ? '<p class="note-reglages">Classement des rondes (sans la phase finale) :</p>' : '';
  if (systemeDuTournoi(tournoi) === SYSTEME_TOUT_EN_PZL) return `${htmlDeLaPhaseFinale(tournoi)}${fin}${titre}${htmlDuClassementToutEnPzl(tournoi)}`;
  const reglage = estChezUnJoueur(tournoi) ? '' : htmlDuDepartage(tournoi, departage);
  const explications = colonnes.map((critere) => `<p class="note-reglages">${EXPLICATIONS_DES_CRITERES[critere]}</p>`).join('');
  const sansDonnees = colonnes.some((critere) => critere === 'temps' || critere === 'coups') ? '<p class="note-reglages">Temps et coups : seulement les parties jointes (📄) ou reçues par QR ; un résultat tapé à la main n\'en a pas.</p>' : '';
  const tableaux = () =>
    aDesPoules(tournoi)
      ? classementsDesPoules(tournoi).map(({ nom, lignes }) => `<h3 class="titre-de-la-poule">Poule ${nom}</h3>${htmlDuTableauDuClassement(tournoi, lignes, colonnes)}`).join('')
      : htmlDuTableauDuClassement(tournoi, classementDuTournoi(tournoi), colonnes);
  // Le vainqueur, ou la phase finale a commencer (interface/tournoi-finale.js).
  return `${htmlDeLaPhaseFinale(tournoi)}${fin}${titre}${elimination ? htmlDuClassementDeLElimination(tournoi) : tableaux()}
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
