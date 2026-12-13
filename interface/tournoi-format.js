// Le format des rencontres d'une ronde (saab, 2026-12-11 : « le 1er qui gagne les 2 camp qui met fin à la table, voir
// si on veut aussi 2 fois 2 camps, donc réglable », « Réglable par ronde ») : moteur/tournoi-format.js. Choisi a la
// creation pour la 1re ronde ; chaque ronde garde celui de la precedente, a changer en tete de la ronde tant que rien
// n'y est note.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : PARTIES_MAX_PAR_DEFAUT, decisionDuMatch, changerLeFormatDeLaRonde
// (moteur/tournoi-format.js), billesDeLaRonde (moteur/tournoi-marathon.js), vainqueurDuMatch (moteur/tournoi-finale.js), echapperTournoi (interface/tournoi-affichage.js), estChezUnJoueur (interface/tournoi-joueurs.js)
// viennent de fichiers charges avant, ou ne servent qu'a l'affichage.

// `parCamp` : 0 (N parties), 1 ou 2 fois dans chaque camp.
const formatDuChoix = (parCamp, partiesMax) =>
  Number(parCamp) > 0 ? { parCamp: Number(parCamp), partiesMax: Math.max(2 * Number(parCamp), Number(partiesMax) || PARTIES_MAX_PAR_DEFAUT) } : null;

const optionsDuFormat = (parCamp) =>
  [
    [0, 'Nombre de parties fixe'],
    [1, 'Gagner 1 fois dans chaque camp'],
    [2, 'Gagner 2 fois dans chaque camp'],
  ]
    .map(([valeur, texte]) => `<option value="${valeur}" ${valeur === parCamp ? 'selected' : ''}>${texte}</option>`)
    .join('');

// En tete d'une ronde : son format, a changer tant que rien n'y est note ; et les rencontres deja decidees.
function htmlDuFormatDeLaRonde(tournoi, numeroRonde) {
  const ronde = tournoi.rondes[numeroRonde - 1];
  if (ronde.finale && ronde.suite) return htmlDuMatchEnVariantes(tournoi, numeroRonde); // interface/tournoi-finale-variantes.js
  const format = ronde.format ?? null;
  const modifiable = !estChezUnJoueur(tournoi) && !ronde.rencontres.some((rencontre) => rencontre.resultats.some(Boolean));
  const maximum = format
    ? `<label class="ligne-reglage" title="Le plus de parties par rencontre ; atteint sans vainqueur, le départage décide">Parties au plus <input class="parties-max-ronde" type="number" min="${2 * format.parCamp}" max="20" step="1" value="${format.partiesMax}" ${modifiable ? '' : 'disabled'}/></label>`
    : '';
  const decidees = format
    ? ronde.rencontres
        .map((rencontre, index) => {
          const { finie, gagnant } = decisionDuMatch(rencontre.resultats, format, tournoi.departage ?? [], billesDeLaRonde(tournoi, numeroRonde));
          if (!finie) return '';
          const noms = { premier: rencontre.noir, second: rencontre.blanc };
          // En phase finale, une egalite parfaite qualifie la meilleure tete de serie (moteur/tournoi-finale.js).
          if (ronde.finale) return `Table ${index + 1} : ${echapperTournoi(vainqueurDuMatch(tournoi, ronde, rencontre))} se qualifie.<br>`;
          return gagnant ? `Table ${index + 1} : ${echapperTournoi(noms[gagnant])} gagne la rencontre.<br>` : `Table ${index + 1} : rencontre nulle.<br>`;
        })
        .join('')
    : '';
  return `<div class="format-de-la-ronde"><label class="ligne-reglage" title="Le format de cette ronde ; modifiable tant qu’aucun résultat n’est noté">Rencontre <select class="format-ronde" ${modifiable ? '' : 'disabled'}>${ronde.finale ? optionsDuFormat(format?.parCamp ?? 1).replace(/<option value="0"[^>]*>[^<]*<\/option>/, '') : optionsDuFormat(format?.parCamp ?? 0)}</select></label>${maximum}
${format ? '<p class="note-reglages">Les couleurs alternent ; la rencontre finit dès qu’un joueur a gagné avec Noir et avec Blanc (1 point). Au maximum : le départage du Classement décide.</p>' : ''}${decidees ? `<p class="note-reglages">${decidees}</p>` : ''}</div>`;
}

// Le format d'une ronde change : `changer(tournoi)`, ou un message si la ronde a deja un resultat.
function brancherLeFormatDesRondes(contenu, lireLeTournoiAffiche, ongletActif, changer) {
  contenu.addEventListener('change', (evenement) => {
    const zone = evenement.target.closest('.format-de-la-ronde');
    if (!zone) return;
    const maximum = zone.querySelector('.parties-max-ronde')?.value;
    const format = formatDuChoix(zone.querySelector('.format-ronde').value, maximum);
    const change = changerLeFormatDeLaRonde(lireLeTournoiAffiche(), ongletActif(), format);
    if (change) changer(change);
  });
}
