// Un ESSAI sur un jeu de la serie : gagne, rate (par sens), la partie de rattrapage d'une nulle, le hasard de la machine aux
// essais suivants (extrait de moteur/entrainement-serie.js, regle des 200 lignes ; LA REGLE y est ecrite en entier). Pur.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : RESULTAT_NULLE, RESULTAT_NULLE_SANS_BILLE (moteur/entrainement-serie.js)
// ne servent qu'une fois la page chargee.

// La suite d'un essai sur un jeu (saab, 2026-10-15 : « quand on fait Nulle, on ajoutera
// une partie en fin de tentatives si on n'a pas réussi ; si c'est encore Nulle c'est
// réussi ») : une nulle est un essai rate ; les essais finis, s'il y a eu au moins une
// nulle (regle `rattrapageSurNulle`), une partie de plus est accordee, une seule —
// gagnee ou nulle, ce sens est reussi ; perdue, le jeu repart de zero. Avec `nulleReussie`,
// une nulle vaut une victoire, et le rattrapage n'a plus lieu d'etre. Les essais se comptent par `sens` (saab, 2026-12-05 :
// « 3 essais par sens » ; « oui ecris le sens ») : `rates` = { aller, revanche }, et `echecs` / `sensRate` disent ceux du
// dernier sens rate. Renvoie { jeu, issue : 'gagne' | 'essai rate' | 'nulle a rejouer' | 'rattrapage' | 'reinitialiser' }.
// Une nulle SANS BILLE SORTIE (saab, 2026-12-28 : « la partie serait Nulle mais ne compte pas en ceinture et une autre [...] ferait
// Nulle donc gagné ») : la 1re d'un sens n'est ni reussie ni ratee, la 2e reussit — sinon il suffirait d'attendre en bloc une fois.
const ISSUES_A_REJOUER = ['essai rate', 'nulle a rejouer', 'rattrapage'];
function suiteDUnEssai(jeu, resultat, regles, sens) {
  const sansBille = resultat === RESULTAT_NULLE_SANS_BILLE;
  if (sansBille && regles.nulleReussie && !jeu.nullesSansBille?.[sens]) return { jeu: { ...jeu, nullesSansBille: { ...jeu.nullesSansBille, [sens]: 1 } }, issue: 'nulle a rejouer' };
  const gagne = sansBille ? RESULTAT_NULLE : resultat;
  if (regles.nulleReussie && gagne === RESULTAT_NULLE) return { jeu, issue: 'gagne' };
  const nulle = gagne === RESULTAT_NULLE;
  if (jeu.rattrapage === 'accorde') return gagne === true || nulle ? { jeu: { ...jeu, rattrapage: 'joue' }, issue: 'gagne' } : { jeu, issue: 'reinitialiser' };
  if (gagne === true) return { jeu, issue: 'gagne' };
  const nulles = (jeu.nulles ?? 0) + (nulle ? 1 : 0);
  // Un jeu d'avant le compte par sens : ses essais rates sont ceux du sens qu'on rejoue.
  const rates = jeu.rates ?? (jeu.echecs > 0 ? { [sens]: jeu.echecs } : {});
  const echecs = (rates[sens] ?? 0) + 1;
  const essai = { ...jeu, rates: { ...rates, [sens]: echecs }, echecs, sensRate: sens, ...(nulles > 0 ? { nulles } : {}) };
  if (essai.echecs < regles.essaisAvantReinitialisation) return { jeu: essai, issue: 'essai rate' };
  if (regles.rattrapageSurNulle && nulles > 0 && jeu.rattrapage === undefined) return { jeu: { ...essai, rattrapage: 'accorde' }, issue: 'rattrapage' };
  return { jeu: essai, issue: 'reinitialiser' };
}

// Le hasard de la machine pour un essai sur le jeu `nom` (saab, 2026-12-03 : « mettre le hasard sur les 2 parties suivantes
// d'une variante, pas sur la 1ère ») : au premier essai, elle joue son meilleur coup ; apres un essai rate ou une nulle a rejouer, elle varie ses coups
// (moteur/hasard.js), pour que l'on ne puisse pas rejouer la meme partie. En % d'une bille ejectee ; 0 sans hasard.
function hasardDeLEssai(parcours, nom, regles) {
  const { echecs = 0, nullesSansBille = {} } = parcours?.enCours?.[nom] ?? {};
  return regles.hasardDesEssais > 0 && (echecs > 0 || Object.keys(nullesSansBille).length > 0) ? regles.hasardDesEssais : 0;
}

const MANCHE_NEUVE = Object.freeze({ aller: false, revanche: false, victoires: 0, echecs: 0 });

// Un sens gagne : ses essais rates s'oublient, l'autre garde les siens (saab, 2026-12-05 : « 3 essais par sens » — la revanche
// n'avait plus que ce que l'aller avait laisse). Sans les nulles ni la partie de rattrapage (suiteDUnEssai).
function sensGagne(jeu, sens) {
  const { nulles, rattrapage, rates = {}, sensRate, nullesSansBille = {}, ...garde } = jeu;
  const autre = sens === 'aller' ? 'revanche' : 'aller';
  const reste = nullesSansBille[autre] ? { ...garde, nullesSansBille: { [autre]: nullesSansBille[autre] } } : garde;
  if (!rates[autre]) return { ...reste, [sens]: true, echecs: 0 };
  return { ...reste, [sens]: true, rates: { [autre]: rates[autre] }, echecs: rates[autre], sensRate: autre };
}

// Le sens qui joue `camp` dans une partie (Noir a l'aller, Blanc a la revanche : moteur/entrainement.js, campDuSens).
const sensDuCamp = (camp) => (camp === 'noir' ? 'aller' : 'revanche');

// Le seul sens a jouer maintenant sur `ceinture` (la visee, ou une ceinture a confirmer), ou null : l'aller puis la revanche.
const sensSeulEnCours = (parcours, ceinture, regles) => (parcours.aConfirmer ? regles.sensSeulDe?.(ceinture) : regles.sensSeul) ?? null;
