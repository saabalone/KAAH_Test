// Le Berserk en tournoi (saab, 2026-12-12 : « en tournoi avec avantage de point » ; regle : moteur/berserk.js) : les points
// en plus d'une victoire, choisis a la creation ou dans Infos ; et les ciseaux a cote du gagnant, deja allumes quand la
// partie arrive par fichier ou par QR, a toucher quand le resultat est note a la main.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : basculerLeBerserkDuResultat (moteur/berserk.js), noterResultat
// (moteur/tournoi-suisse.js), iconeDuBerserk (rendu/bouton-berserk.js) viennent de fichiers charges avant.

const POINTS_DU_BERSERK_POSSIBLES = [
  [0, 'aucun point en plus'],
  [0.5, '+½ point par victoire'],
  [1, '+1 point par victoire'],
];
const optionsDuBerserk = (points) => POINTS_DU_BERSERK_POSSIBLES.map(([valeur, texte]) => `<option value="${valeur}"${valeur === points ? ' selected' : ''}>${texte}</option>`).join('');
const libelleDuBerserk = (points) => POINTS_DU_BERSERK_POSSIBLES.find(([valeur]) => valeur === points)[1];

// En elimination directe ou tout en PZL, pas de points : pas de reglage.
const htmlDuBerserkDesInfos = (tournoi) =>
  ['elimination', SYSTEME_TOUT_EN_PZL].includes(systemeDuTournoi(tournoi))
    ? ''
    : `<label class="ligne-reglage" title="Les points en plus d’une victoire en Berserk (le bouton rond près de la pendule : la moitié du temps, sans bonus)">Berserk <select class="berserk-infos-tournoi" data-info="pointsDuBerserk">${optionsDuBerserk(tournoi.pointsDuBerserk ?? 0)}</select></label>`;

const boutonDuBerserk = (resultat, camp) =>
  `<button class="berserk-tournoi${resultat?.berserk?.includes(camp) ? ' bouton-actif' : ''}" type="button" data-camp="${camp}" title="Gagné en Berserk : des points en plus. Allumé tout seul si la partie est jointe ou reçue par QR ; touchez-le pour un résultat noté à la main">${iconeDuBerserk()}</button>`;

// Les ciseaux ne se montrent que si ce tournoi compte le Berserk, et hors de la phase finale (elle n'a pas de points).
function montrerLesBerserks(contenu, tournoi, onglet) {
  contenu.classList.toggle('avec-berserk', Boolean(tournoi.pointsDuBerserk) && !tournoi.rondes[onglet - 1]?.finale);
}

function brancherLesBerserks(contenu, lireLeTournoiAffiche, ongletActif, changer) {
  contenu.addEventListener('click', (evenement) => {
    const bouton = evenement.target.closest('.berserk-tournoi');
    if (!bouton) return;
    const { table, partie } = bouton.closest('tr').dataset;
    const tournoi = lireLeTournoiAffiche();
    const resultat = tournoi.rondes[ongletActif() - 1].rencontres[table - 1].resultats[partie - 1];
    if (!resultat) return;
    changer(noterResultat(tournoi, ongletActif(), Number(table), basculerLeBerserkDuResultat(resultat, bouton.dataset.camp), Number(partie)));
    bouton.classList.toggle('bouton-actif');
  });
}
