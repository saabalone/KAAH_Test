// La SERIE du mode Ceinture (phase 36 ; regle revue avec saab le 2026-10-10) : ce
// qu'il faut gagner pour obtenir la ceinture visee. Pur : interface/entrainement*.js
// propose les jeux, lance les parties et range les parcours (un par joueur).
//
// LA REGLE :
//   - on a une ceinture (aucune au depart : la blanche se gagne aussi — saab, 2026-10-22 :
//     « change la Blanche qu'on puisse la tester ») et on en vise une plus haute — la
//     suivante, ou plus loin (« on peut sauter des niveaux ») ; une fois obtenue, la
//     blanche ne se perd plus ;
//   - une VICTOIRE = un jeu gagne a l'aller ET a la revanche (couleurs echangees,
//     ou Attaque puis Defense en PZL) ; une ceinture a un seul sens (`sensSeul` : en Variantes, saab,
//     2026-12-02, « pour Blanche ne gagner qu'avec Noir par ex. » ; en PZL, l'attaque seule) : le jeu gagne dans ce sens,
//     l'autre ne compte pas ; un jeu est REUSSI a `victoiresParJeu` victoires, et le reste (« on garde v1 comme réussie ») ; la serie est complete
//     a `jeuxParSerie` jeux reussis ;
//   - une defaite est un ESSAI RATE sur ce jeu, le reste est garde ; au bout de
//     `essaisAvantReinitialisation`, ce jeu repart de zero, les jeux reussis restent acquis (saab, 2026-12-24 : 14 jeux
//     sur 15 perdus a la Marron) ; ou, du 6e au 10e Dan (`reinitialiserTousLesJeux`), toute la serie, et la, au bout de
//     `reinitialisationsAvantLEchec` fois, c'est l'ECHEC de la ceinture visee : on garde sa ceinture (saab, 2026-11-06 :
//     « Oui, ECHEC suffit ») ;
//   - puis la CONFIRMATION : une victoire sur chaque ceinture sautee (saab : « il faut
//     valider toutes les ceintures sautées »), ou, sans saut, sur celle d'en dessous ;
//     une ceinture a confirmer qui a des jeux imposes (sautee, ou celle d'en dessous) se
//     confirme par ceux qu'on n'a pas encore reussis AU-DESSUS d'elle (saab, 2026-10-23 : « ce qui
//     est réussi au-dessus est validé en dessous » — a la visee, a une ceinture confirmee en
//     route, ou lors d'une tentative d'avant), tous (saab, 2026-10-18 :
//     « faire jouer seulement celles qui diffèrent ... donc on fait la B » ; « si on saute de
//     Blanche à Jaune, on devra confirmer tous ceux de Blanche, car Jaune fait les
//     complémentaires ») — tous deja gagnes : confirmee d'office ;
//   - apres une pause de plus de `joursAvantRegression` jours sans jouer a son grade ou
//     plus haut, on REDESCEND d'une ceinture, une seule fois pour une meme pause, et la
//     ceinture perdue devient la visee (regressionApresUnePause).
//
// Les jeux proposes (saab : « Standard/mBelg/Alien, avec mBelg imposée ... dès qu'on
// aura réussi une des 2, on aura obligatoirement mBelg ») : `regles.imposes` gardent
// leur place dans la serie (jeuxChoisissables).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : CEINTURE_LA_PLUS_HAUTE
// (moteur/entrainement.js) vient d'un fichier charge avant celui-ci ; placePourUnJeu
// (moteur/entrainement-propositions.js, charge apres) n'est appele qu'a l'usage ; un essai (suiteDUnEssai, sensGagne, MANCHE_NEUVE) :
// moteur/entrainement-essais.js ; la confirmation (resultatDeConfirmation, ceinturesAConfirmer...) : moteur/entrainement-confirmation.js.

// Une victoire par jeu au depart (saab, 2026-10-11 : « pour le moment on met tout à 1
// par défaut » ; plus, c'est un reglage).
// Le resultat d'une nulle, a cote de vrai (gagne) et faux (perdu) : un essai rate, qui
// peut valoir une partie de plus (rattrapageSurNulle, voir suiteDUnEssai).
const RESULTAT_NULLE = 'nulle';
// Une nulle faute de bille sortie (moteur/nulle.js, nulleSansBille) : la 1re d'un sens ne compte pas (suiteDUnEssai).
const RESULTAT_NULLE_SANS_BILLE = 'nulle sans bille';

const REGLES_DE_SERIE_PAR_DEFAUT = Object.freeze({
  victoiresParJeu: 1,
  jeuxParSerie: 1,
  revanche: true,
  confirmation: true,
  revancheDeConfirmation: true,
  essaisAvantReinitialisation: 3,
  reinitialiserTousLesJeux: false,
  reinitialisationsAvantLEchec: 3,
  // Saab, 2026-11-06 : « on va laisser plus de temps pour la régression si pas joué, on met 90 jours » (30 avant).
  joursAvantRegression: 90,
  // Saab, 2026-12-03 : avec la nulle reussie (ci-dessous), le rattrapage ne sert plus ; decoche au depart.
  rattrapageSurNulle: false,
  // Saab, 2026-11-22 : « une nulle ne serait pas suffisant pour valider ? ... vu que Abalone doit se terminer en
  // nulle d'après moi » — « On coche partout » (suiteDUnEssai).
  nulleReussie: true,
  // Saab, 2026-12-03 : « mettre le hasard sur les 2 parties suivantes d'une variante, pas sur la 1ère » (hasardDeLEssai).
  hasardDesEssais: 10,
});
const MS_PAR_JOUR = 24 * 60 * 60 * 1000;
const SENS_DU_JEU = ['aller', 'revanche'];
// `aConfirmerCeintures` : les ceintures a confirmer, fixees quand la serie est complete ;
// `aFaireEnConfirmation` : { ceinture a confirmer : les jeux imposes a y gagner } (voir
// plus haut), fixes eux aussi ; `jeuxConfirmes` : { ceinture : ceux deja gagnes }. `serieRepartie` : elle est repartie de zero.
const SERIE_A_ZERO = Object.freeze({ enCours: {}, valides: [], reinitialisations: 0, aConfirmer: false, confirmees: [], enConfirmation: {}, aConfirmerCeintures: [], aFaireEnConfirmation: {}, jeuxConfirmes: {}, serieRepartie: false });

// Pas encore de ceinture (au depart) : la blanche est la premiere a viser.
const SANS_CEINTURE = -1;
const CEINTURE_BLANCHE = 0;

// `precedente` (le petit rond de l'icone) : la ceinture d'avant la derniere obtenue
// ou perdue, null au depart (ou sans ceinture avant).
function parcoursNeuf() {
  return { ceinture: SANS_CEINTURE, cible: CEINTURE_BLANCHE, ...SERIE_A_ZERO, gagnes: {}, precedente: null };
}

// Un parcours d'avant le 2026-10-22 partait de la blanche donnee : s'il n'a rien commence
// au-dela (la jaune visee, aucune serie, aucun jeu gagne, jamais redescendu), il repart
// sans ceinture — la blanche a gagner ; sinon il reste tel quel.
function parcoursAJour(parcours) {
  const entier = complet(parcours);
  const blancheDonnee = entier.ceinture === CEINTURE_BLANCHE && entier.cible === CEINTURE_BLANCHE + 1 && entier.precedente === null;
  const rienCommence = Object.keys(entier.enCours).length === 0 && entier.valides.length === 0 && !entier.aConfirmer && Object.keys(entier.gagnes ?? {}).length === 0;
  return blancheDonnee && rienCommence ? { ...parcours, ceinture: SANS_CEINTURE, cible: CEINTURE_BLANCHE } : parcours;
}

// Un parcours enregistre avant le 2026-10-10 n'a pas tous les champs.
const complet = (parcours) => ({ ...SERIE_A_ZERO, ...parcours });

// La serie de la ceinture visee : les champs de SERIE_A_ZERO.
const serieDuParcours = (parcours) => Object.fromEntries(Object.keys(SERIE_A_ZERO).map((cle) => [cle, parcours[cle] ?? SERIE_A_ZERO[cle]]));

// Viser `cible` (plus haute que la ceinture acquise ; saab, 2026-10-31 : « si je vise une autre ceinture alors que je
// n'ai pas terminé celle où j'étais, et que je reviens ... le compteur de visée est à 0 ... il faut tjs conserver ceux
// qu'on a fait ») : la serie de la ceinture quittee est gardee (`seriesGardees`) ; celle de `cible` revient si on
// l'avait commencee, sinon elle part de zero.
function viserCeinture(parcours, cible) {
  if (!Number.isInteger(cible) || cible <= parcours.ceinture || cible > CEINTURE_LA_PLUS_HAUTE || cible === parcours.cible) return parcours;
  const gardees = { ...parcours.seriesGardees, ...(parcours.cible === null ? {} : { [parcours.cible]: serieDuParcours(parcours) }) };
  return { ...parcours, cible, ...SERIE_A_ZERO, ...gardees[cible], seriesGardees: sansCle(gardees, String(cible)) };
}

// Les ceintures dont un jeu compte maintenant : la visee, ou celles de la confirmation.
function ceinturesJouables(parcours) {
  if (parcours.cible === null) return [];
  return parcours.aConfirmer ? ceinturesAConfirmer(parcours) : [parcours.cible];
}

function victoiresAttendues(regles = REGLES_DE_SERIE_PAR_DEFAUT) {
  return regles.victoiresParJeu * regles.jeuxParSerie;
}

// Ou en est la serie : les victoires des jeux reussis et commences, sur victoiresAttendues.
function victoiresDeLaSerie(parcours, regles = REGLES_DE_SERIE_PAR_DEFAUT) {
  const { aConfirmer, valides, enCours } = complet(parcours);
  if (aConfirmer) return victoiresAttendues(regles);
  const commencees = Object.values(enCours).reduce((somme, jeu) => somme + Math.min(jeu.victoires ?? 0, regles.victoiresParJeu), 0);
  return Math.min(victoiresAttendues(regles), valides.length * regles.victoiresParJeu + commencees);
}

function ajouterGagne(gagnes, ceinture, nom) {
  return { ...gagnes, [ceinture]: [...(gagnes[ceinture] ?? []).filter((autre) => autre !== nom), nom] };
}

// La ceinture visee obtenue. `precedente` : la plus haute confirmee, sinon l'acquise. La serie gardee de la suivante
// (viserCeinture) revient ; celles d'en dessous ne servent plus.
function ceintureObtenue(parcours, gagnes, confirmee) {
  const obtenue = parcours.cible;
  const cible = obtenue === CEINTURE_LA_PLUS_HAUTE ? null : obtenue + 1;
  const gardees = Object.fromEntries(Object.entries(parcours.seriesGardees ?? {}).filter(([autre]) => Number(autre) > obtenue));
  return {
    parcours: { ...parcours, ceinture: obtenue, cible, ...SERIE_A_ZERO, ...gardees[cible], seriesGardees: sansCle(gardees, String(cible)), gagnes, precedente: confirmee ? obtenue - 1 : parcours.ceinture === SANS_CEINTURE ? null : parcours.ceinture },
    evenement: 'ceinture',
  };
}

// Un essai rate de trop : le jeu (ou toute la serie) repart de zero ; toute la serie trop de fois, c'est l'ECHEC de la
// ceinture visee (saab, 2026-11-06 : « ce n'est pas vraiment une régression c'est juste un ECHEC car je dois juste retenter
// la Noire 4 ») : la ceinture acquise reste. `regles.echecSurUnJeu` : l'echec aussi pour un seul
// jeu recommence trop de fois — le passage de ceintures d'une IA doit s'arreter (interface/banc-essais-ceintures-passage.js).
function reinitialiser(parcours, garde, regles) {
  const reinitialisations = parcours.reinitialisations + 1;
  const toute = regles.reinitialiserTousLesJeux;
  const serieRepartie = { ...parcours, ...SERIE_A_ZERO, serieRepartie: true };
  if ((toute || regles.echecSurUnJeu) && reinitialisations >= regles.reinitialisationsAvantLEchec) return { parcours: serieRepartie, evenement: 'echec' };
  const suite = toute ? serieRepartie : { ...parcours, ...garde };
  return { parcours: { ...suite, reinitialisations }, evenement: 'jeu reinitialise' };
}

// La REGRESSION apres une pause (saab, 2026-11-06 : « on met 90 jours et on ne régresse qu'une fois, si le joueur a duré
// trop longtemps (180 jours ou plus) sans jouer il n'aura à refaire que celle où il a régressé pour retenter celle qu'il a
// perdue ») : plus de `jours` jours depuis son dernier jeu a son grade ou plus haut (`derniereDate`, ms), on redescend d'une
// ceinture et la perdue devient la visee ; la serie qu'on visait est gardee pour plus tard (viserCeinture). Une seule fois
// pour une meme pause (`pauseRegressee` : la date de ce dernier jeu), et la blanche ne se perd pas.
function regressionApresUnePause(parcours, derniereDate, maintenant, jours) {
  if (!(parcours.ceinture > CEINTURE_BLANCHE) || !Number.isFinite(derniereDate) || !Number.isFinite(jours)) return parcours;
  if (maintenant - derniereDate <= jours * MS_PAR_JOUR || parcours.pauseRegressee === derniereDate) return parcours;
  const perdue = parcours.ceinture;
  const gardees = { ...parcours.seriesGardees, ...(parcours.cible === null ? {} : { [parcours.cible]: serieDuParcours(parcours) }) };
  return { ...parcours, ceinture: perdue - 1, cible: perdue, ...SERIE_A_ZERO, ...gardees[perdue], seriesGardees: sansCle(gardees, String(perdue)), precedente: perdue, pauseRegressee: derniereDate };
}

const sansCle = (objet, cle) => Object.fromEntries(Object.entries(objet).filter(([autre]) => autre !== cle));

// Un jeu de la serie (ceinture visee).
function resultatDeSerie(parcours, nom, sens, gagne, regles) {
  const avant = { ...MANCHE_NEUVE, ...parcours.enCours[nom] };
  const unSeulSens = Boolean(regles.sensSeul);
  if (unSeulSens && sens !== regles.sensSeul) return null;
  if (!placePourUnJeu(parcours, nom, regles) || (regles.revanche && !unSeulSens && avant[sens])) return null;
  const { jeu, issue } = suiteDUnEssai(avant, gagne, regles, sens);
  if (ISSUES_A_REJOUER.includes(issue)) return { parcours: { ...parcours, enCours: { ...parcours.enCours, [nom]: jeu } }, evenement: issue };
  if (issue === 'reinitialiser') return reinitialiser(parcours, { enCours: sansCle(parcours.enCours, nom) }, regles);
  const manche = sensGagne(jeu, sens);
  if (regles.revanche && !unSeulSens && !(manche.aller && manche.revanche)) return { parcours: { ...parcours, enCours: { ...parcours.enCours, [nom]: manche } }, evenement: 'reste la revanche' };
  const gagnes = ajouterGagne(parcours.gagnes, parcours.cible, nom);
  const victoires = jeu.victoires + 1;
  if (victoires < regles.victoiresParJeu) {
    return { parcours: { ...parcours, gagnes, enCours: { ...parcours.enCours, [nom]: { ...MANCHE_NEUVE, victoires } } }, evenement: 'victoire' };
  }
  const suite = { ...parcours, gagnes, enCours: sansCle(parcours.enCours, nom), valides: [...parcours.valides, nom] };
  if (suite.valides.length < regles.jeuxParSerie) return { parcours: suite, evenement: 'jeu reussi' };
  return serieComplete(suite, gagnes, regles);
}

// La serie complete : les ceintures a confirmer, ou la ceinture obtenue tout de suite s'il n'y en a pas.
function serieComplete(suite, gagnes, regles) {
  const aConfirmer = regles.confirmation === false ? [] : ceinturesSauteesOuDessous(suite);
  if (aConfirmer.length === 0) return ceintureObtenue(suite, gagnes, false);
  const aFaireEnConfirmation = jeuxDesCeinturesAConfirmer(suite, aConfirmer, gagnes, regles);
  const confirmation = { ...suite, enCours: {}, aConfirmer: true, aConfirmerCeintures: aConfirmer, aFaireEnConfirmation, confirmees: confirmeesDOffice(aFaireEnConfirmation) };
  if (ceinturesAConfirmer(confirmation).length === 0) return ceintureObtenue(confirmation, gagnes, true);
  return { parcours: confirmation, evenement: 'confirmation' };
}

// Le resultat d'un jeu de `ceinture` (`nom` : la variante ou le puzzle ; `sens` :
// 'aller' ou 'revanche') : { parcours, evenement } — evenement : 'refuse' (ce jeu
// ne compte pas maintenant), 'reste la revanche' (ou l'aller), 'victoire', 'jeu
// reussi', 'confirmation' (place aux confirmations), 'ceinture confirmee', 'ceinture'
// (obtenue), 'essai rate', 'nulle a rejouer', 'rattrapage' (une partie de plus, suiteDUnEssai), 'jeu
// reinitialise', 'echec' (la serie visee repart de zero). `gagne` : vrai, faux, RESULTAT_NULLE ou RESULTAT_NULLE_SANS_BILLE.
function apresUnResultat(parcours, ceinture, nom, sens, gagne, regles = REGLES_DE_SERIE_PAR_DEFAUT) {
  const refuse = { parcours, evenement: 'refuse' };
  if (!ceinturesJouables(parcours).includes(ceinture) || !SENS_DU_JEU.includes(sens)) return refuse;
  const entier = complet(parcours);
  const issue = entier.aConfirmer ? resultatDeConfirmation(entier, ceinture, nom, sens, gagne, regles) : resultatDeSerie(entier, nom, sens, gagne, regles);
  return issue ?? refuse;
}

// Les JOURS RESTANTS avant de redescendre (saab, 2026-10-17 : « une alerte pour le temps
// restant sur ceinture ») : la regle « Jours sans jouer » (`jours`), depuis le dernier jeu a
// ce grade ou plus haut (`derniereDate`, en ms) ; 0 si c'est deja depasse ; null s'il n'y a
// rien a perdre (la blanche ou pas de ceinture, deja redescendu pour cette pause, jamais
// joue, ou regle decochee).
function joursAvantLaRegression(parcours, derniereDate, maintenant, jours) {
  if (!(parcours.ceinture > CEINTURE_BLANCHE) || !Number.isFinite(derniereDate) || !Number.isFinite(jours) || parcours.pauseRegressee === derniereDate) return null;
  return Math.max(0, Math.ceil(jours - (maintenant - derniereDate) / MS_PAR_JOUR));
}
