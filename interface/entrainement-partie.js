// Un jeu de l'ENTRAINEMENT ou des CEINTURES (phase 36) : le lancer contre la machine,
// puis noter son resultat — en mode Ceinture, dans le parcours du joueur
// (moteur/entrainement-serie.js) ; en mode Entrainement (saab, 2026-10-10 : « on
// choisit la ceinture qu'on veut »), seulement dans l'historique.
//
// Les parcours (`kaah-entrainement`) : { joueur: { variantes, pzl } } — saab :
// « on peut avoir 2 ceintures, une en partie, une en pzl ».
// Le jeu en cours (`kaah-entrainement-en-cours`) : pose au lancement, il
// reconnait SA partie apres le rechargement (meme date de debut, meme position) ;
// le resultat se note une seule fois, puis il s'efface. Rien n'est ajoute au
// fichier de la partie : il reste celui de KAAWA.
//
// Chaque plateau a ses parcours et ses propositions (cleEntrainementDuPlateau : « …-ga » au Grand Abalone, saab,
// 2026-12-02 : « Il faut bien faire 2 tableaux distincts Abalone / GA »).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : parcoursNeuf, parcoursAJour,
// apresUnResultat, tirerPropositions, regressionApresUnePause (moteur/entrainement-serie.js),
// historiqueDEntrainement (interface/entrainement-historique.js, seulement a l'usage),
// pendulesDeLaCeinture, pendulesDuPuzzle, positionAvecHandicap (moteur/entrainement-reglages.js),
// campDuSens, campDansLePuzzle, attaqueDansLePuzzle (moteur/entrainement.js),
// reglesDeSerieDuGrade (moteur/entrainement-lecture.js), reglagesDeLEntrainement
// (interface/profils-entrainement.js),
// cleEntrainementDuPlateau, choisirPlateauDeLEntrainement (interface/profils-entrainement.js),
// machineDUnGrade, machineDUnPuzzle (interface/entrainement-machines.js), formeNommee, avecLaForme, FORME_ABALONE (moteur/plateau.js),
// toutesLesPermutations (moteur/permutations.js), definirPositionDepartSuivante,
// oublierPartieActive (interface/sauvegarde.js), NOMS_PAR_DEFAUT (moteur/revanche.js) viennent de fichiers charges avant celui-ci.

const CLE_PARCOURS_ENTRAINEMENT = 'kaah-entrainement';
const CLE_ENTRAINEMENT_EN_COURS = 'kaah-entrainement-en-cours';
// Les jeux proposes en mode Ceinture, tires une fois par ceinture (sinon, rater ferait
// changer les propositions) : { joueur: { 'sorte|ceinture': [noms] } }.
const CLE_PROPOSITIONS_CEINTURE = 'kaah-entrainement-propositions';
const PARCOURS_ENTRAINEMENT = ['variantes', 'pzl'];

function lireStockageEntrainement(cle, defaut) {
  try {
    return JSON.parse(window.localStorage.getItem(cle) ?? 'null') ?? defaut;
  } catch {
    return defaut;
  }
}
function ecrireStockageEntrainement(cle, valeur) {
  try {
    if (valeur === null) window.localStorage.removeItem(cle);
    else window.localStorage.setItem(cle, JSON.stringify(valeur));
  } catch {
    // stockage indisponible : l'entrainement ne retient rien, le jeu continue
  }
}

// Le supplement de temps de la machine de `camp` pour `joueur` (saab : « si IA
// perd au tps, ajouter 1mn sur sa partie suivante de même couleur ») : pris une
// fois, par la partie suivante de cette couleur.
function prendreSupplementDeLaMachine(joueur, camp) {
  const tous = lireStockageEntrainement(cleEntrainementDuPlateau(CLE_PARCOURS_ENTRAINEMENT), {});
  const supplement = tous[joueur]?.supplementsIA?.[camp] ?? 0;
  if (supplement) {
    tous[joueur] = { ...tous[joueur], supplementsIA: { ...tous[joueur].supplementsIA, [camp]: 0 } };
    ecrireStockageEntrainement(cleEntrainementDuPlateau(CLE_PARCOURS_ENTRAINEMENT), tous);
  }
  return supplement;
}
function ajouterSupplementDeLaMachine(joueur, camp, secondes) {
  const tous = lireStockageEntrainement(cleEntrainementDuPlateau(CLE_PARCOURS_ENTRAINEMENT), {});
  tous[joueur] = { ...tous[joueur], supplementsIA: { ...tous[joueur]?.supplementsIA, [camp]: secondes } };
  ecrireStockageEntrainement(cleEntrainementDuPlateau(CLE_PARCOURS_ENTRAINEMENT), tous);
}

// Le parcours de `joueur` dans `sorte` ('variantes' ou 'pzl').
// Un parcours enregistre avant le 2026-10-10 recoit les champs qui lui manquent (saab :
// la boite ne s'ouvrait plus avec ses parcours d'essai).
function parcoursDuJoueur(joueur, sorte) {
  // Un jeu remplace depuis garde ses essais et ses reussites (moteur/entrainement-noms.js).
  // Un parcours d'avant le 2026-10-22 encore a la blanche donnee repart sans ceinture (parcoursAJour).
  const lu = parcoursAJour(avecLesNomsActuels({ ...parcoursNeuf(), ...lireStockageEntrainement(cleEntrainementDuPlateau(CLE_PARCOURS_ENTRAINEMENT), {})[joueur]?.[sorte] }));
  // Trop de jours sans jouer a son grade ou plus haut : il redescend d'une ceinture, une seule fois pour cette pause
  // (moteur/entrainement-serie.js, regressionApresUnePause), et c'est retenu des qu'on le lit.
  const apresLaPause = regressionApresUnePause(lu, derniereDateAuGrade(joueur, sorte, lu.ceinture), Date.now(), reglagesDeLEntrainement().serie.joursAvantRegression);
  if (apresLaPause !== lu) enregistrerParcours(joueur, sorte, apresLaPause);
  return apresLaPause;
}
// Le dernier jeu de `joueur` dans `sorte` a `ceinture` ou plus haut, les deux modes (interface/entrainement-historique.js) : sa date (ms), ou null.
const derniereDateAuGrade = (joueur, sorte, ceinture) => historiqueDEntrainement(joueur).find((ligne) => ligne.sorte === sorte && ligne.ceinture >= ceinture)?.date ?? null;
function enregistrerParcours(joueur, sorte, parcours) {
  const tous = lireStockageEntrainement(cleEntrainementDuPlateau(CLE_PARCOURS_ENTRAINEMENT), {});
  tous[joueur] = { ...tous[joueur], [sorte]: parcours };
  ecrireStockageEntrainement(cleEntrainementDuPlateau(CLE_PARCOURS_ENTRAINEMENT), tous);
}

// Les jeux proposes a `joueur` pour `ceinture` en mode Ceinture : ceux deja tires
// s'ils sont toujours parmi les `candidats` (et les imposes toujours la), sinon un
// nouveau tirage ; `obligations` : { imposes, quotas, typesDe } (moteur/entrainement-serie.js, tirerPropositions).
function propositionsDeLaCeinture(joueur, sorte, ceinture, candidats, obligations, nombre) {
  const imposes = obligations.imposes ?? [];
  const tous = lireStockageEntrainement(cleEntrainementDuPlateau(CLE_PROPOSITIONS_CEINTURE), {});
  const cle = `${sorte}|${ceinture}`;
  const deja = avecLesNomsActuels(tous[joueur]?.[cle]);
  const valables = deja && deja.every((nom) => candidats.includes(nom)) && imposes.every((nom) => !candidats.includes(nom) || deja.includes(nom));
  if (valables) return deja;
  const tires = tirerPropositions(candidats, obligations, nombre);
  tous[joueur] = { ...tous[joueur], [cle]: tires };
  ecrireStockageEntrainement(cleEntrainementDuPlateau(CLE_PROPOSITIONS_CEINTURE), tous);
  return tires;
}

// L'evenement du titre de la partie (moteur/nom-partie.js, evenementDeLaPartie), et non Amical (saab, 2026-12-05 : « il ne faut
// pas mettre Amical dans le titre mais Ceinture » ; « ou training c'est plus court »).
const EVENEMENT_DU_MODE = { ceinture: 'Ceinture', entrainement: 'Training' };
const campOppose = (camp) => (camp === 'noir' ? 'blanc' : 'noir');

// Lance un jeu : `jeu` = { joueur, sorte, ceinture, sens, mode } et la variante ou le
// puzzle (`position` : moteur.lireVariantes / lirePuzzles). Le PZL est pris dans
// une des 12 permutations (« chaque fois une permut différente »), jamais
// celle de son dernier passage. `recharger` : demarrerRechargement (index.html).
function lancerJeuDEntrainement({ joueur, sorte, ceinture, sens, mode = 'ceinture' }, position, recharger) {
  // Le Grand Abalone : ses cases et ses coups dans sa forme (moteur/plateau.js), pas celle de la partie affichee ; ses reglages
  // et ses ceintures aussi, meme si la boite Entrainement s'est fermee avant une confirmation (la page se recharge ensuite).
  const forme = formeNommee(position.plateau);
  choisirPlateauDeLEntrainement(forme.nom);
  const reglages = reglagesDeLEntrainement();
  const permutationsDuPuzzle = () => avecLaForme(forme, () => toutesLesPermutations(position.texteBrut));
  let texteBrut = position.texteBrut;
  let campDuJoueur;
  let machine;
  let reglagesPendules; // en PZL : ceux par defaut de la partie
  // En partie, Noir a l'aller, Blanc a la revanche (moteur/entrainement.js, campDuSens) ; en PZL, l'aller attaque avec le
  // camp gagnant, la revanche defend (campDansLePuzzle).
  campDuJoueur = sorte === 'pzl' ? campDansLePuzzle(sens, position.campGagnant) : campDuSens(sens);
  if (sorte === 'variantes') {
    const grade = reglages.ceintures[ceinture];
    machine = machineDUnGrade(grade);
    // Le hasard de la machine, jamais celui du bouton Hasard (interface/hasard.js) : le plus grand de celui du grade et de celui
    // de la serie, a partir du 2e essai sur une variante (moteur/entrainement-essais.js, hasardDeLEssai).
    const hasardDeLaSerie = mode === 'ceinture' ? hasardDeLEssai(parcoursDuJoueur(joueur, sorte), position.nom, reglages.serie) : 0;
    machine = { ...machine, hasard: Math.max(grade.ia.hasard, hasardDeLaSerie) };
    reglagesPendules = pendulesDeLaCeinture(reglages, ceinture, campDuJoueur, prendreSupplementDeLaMachine(joueur, campOppose(campDuJoueur)));
    // Les ceintures rouges : le joueur part avec des billes deja ejectees.
    texteBrut = avecLaForme(forme, () => positionAvecHandicap(texteBrut, campDuJoueur, grade.handicap));
  } else {
    // Une autre orientation a chaque fois (case « pzlPermutation »), sinon celle du fichier.
    if (reglages.options.pzlPermutation) {
      const permutations = permutationsDuPuzzle();
      const derniere = lireStockageEntrainement(CLE_ENTRAINEMENT_EN_COURS, null)?.permutation;
      const possibles = permutations.filter((permutation) => permutation.index !== derniere);
      texteBrut = possibles[Math.floor(Math.random() * possibles.length)].normale;
    }
    // On attaque si son camp est celui qui gagne, sinon on defend (saab, 2026-10-17).
    const attaque = attaqueDansLePuzzle(sens, position.campGagnant);
    // A partir du 4e Dan : un temps pour tout le puzzle (null : les pendules ordinaires).
    reglagesPendules = pendulesDuPuzzle(reglages, ceinture, campDuJoueur) ?? undefined;
    machine = machineDUnPuzzle(position, attaque, reglages.options);
  }
  ecrireStockageEntrainement(CLE_ENTRAINEMENT_EN_COURS, {
    joueur,
    mode,
    sorte,
    ceinture,
    sens,
    nom: position.nom,
    plateau: forme.nom,
    campDuJoueur,
    annuler: reglages.ceintures[ceinture].annuler,
    permutation: sorte === 'pzl' ? permutationsDuPuzzle().find((p) => p.normale === texteBrut)?.index : null,
    date: null, // la date de debut, posee au chargement (marquerDebutDEntrainement)
  });
  oublierPartieActive();
  definirPositionDepartSuivante(texteBrut, position.nom, {
    // Lance sans nom (en Entrainement) : le nom par defaut de son camp, demande a la fin (index.html, nommerLeJoueurDEntrainement).
    joueurs: { [campDuJoueur]: joueur || NOMS_PAR_DEFAUT[campDuJoueur], [campOppose(campDuJoueur)]: '' },
    machines: { [campDuJoueur]: null, [campOppose(campDuJoueur)]: machine },
    // La machine toujours en haut, le joueur en bas (saab, 2026-10-14) : avec les Blancs,
    // le plateau se retourne, comme a une Revanche (moteur/revanche.js).
    plateauRetourne: campDuJoueur === 'blanc',
    ...(reglagesPendules ? { reglagesPendules } : {}),
    plateau: forme.nom,
    evenement: EVENEMENT_DU_MODE[mode],
    // Une variante du Grand Abalone : 1 coup de Noir au premier tour, meme avec un handicap, que son depart ne reconnaitrait pas.
    ...(sorte === 'variantes' && forme !== FORME_ABALONE ? { coupsAuPremierTour: forme.coupsAuPremierTour } : {}),
  });
  recharger();
}

// Le dernier jeu lance (la boite rouvre son mode et sa sorte), ou null.
function dernierJeuDEntrainement() {
  return lireStockageEntrainement(CLE_ENTRAINEMENT_EN_COURS, null);
}

// Au chargement d'une partie NEUVE lancee par l'Entrainement : retient sa date de
// debut, qui la reconnaitra ensuite.
function marquerDebutDEntrainement(positionChoisie, dateDebut) {
  const enCours = lireStockageEntrainement(CLE_ENTRAINEMENT_EN_COURS, null);
  if (!enCours || enCours.date !== null || positionChoisie?.nom !== enCours.nom) return;
  ecrireStockageEntrainement(CLE_ENTRAINEMENT_EN_COURS, { ...enCours, date: dateDebut });
}

// Le jeu d'entrainement de la partie affichee, ou null.
function entrainementDeLaPartie(dateDebut, variantName) {
  const enCours = lireStockageEntrainement(CLE_ENTRAINEMENT_EN_COURS, null);
  return enCours && enCours.date === dateDebut && enCours.nom === variantName ? enCours : null;
}

// Le jeu en cours est fini sans compter (une partie non jouee).
function oublierJeuDEntrainement(enCours) {
  ecrireStockageEntrainement(CLE_ENTRAINEMENT_EN_COURS, { ...enCours, date: 'fini' });
}

// Note `reussi` (vrai ou faux) pour le jeu en cours, une seule fois : renvoie
// { evenement, parcours, avant, regles } (moteur/entrainement-serie.js, apresUnResultat) ;
// en mode Entrainement, l'evenement est 'reussi' ou 'rate', sans parcours.
// `typesDe(nom)` : les types d'un jeu (pour les quotas par type) ; `proposablesDe(grade)` : les jeux
// que l'appareil peut proposer (un impose absent est ignore, moteur/entrainement-lecture.js).
// `resultat` : vrai (reussi), faux, RESULTAT_NULLE ou RESULTAT_NULLE_SANS_BILLE (moteur/entrainement-serie.js).
// `reglages` : ceux du profil actif, lus une fois par l'appelant (les relire coute cher).
function noterResultatDEntrainement(enCours, resultat, typesDe, proposablesDe = null, reglages = reglagesDeLEntrainement()) {
  ecrireStockageEntrainement(CLE_ENTRAINEMENT_EN_COURS, { ...enCours, date: 'fini' });
  // Un nouveau PZL gagne est valide (interface/entrainement-nouveaux.js).
  if (resultat === true) validerUnNouveauPzl(enCours.joueur, enCours.sorte, enCours.nom);
  // Une nulle reussit aussi en Entrainement si la serie le dit (moteur/entrainement-serie.js, nulleReussie).
  const nulleReussie = [RESULTAT_NULLE, RESULTAT_NULLE_SANS_BILLE].includes(resultat) && reglages.serie.nulleReussie;
  if (enCours.mode === 'entrainement') return { evenement: resultat === true || nulleReussie ? 'reussi' : 'rate', parcours: null, avant: null, regles: null };
  const avant = parcoursDuJoueur(enCours.joueur, enCours.sorte);
  const regles = reglesDeSerieDuGrade(reglages, avant.cible ?? enCours.ceinture, enCours.sorte, typesDe, proposablesDe);
  const { parcours, evenement } = apresUnResultat(avant, enCours.ceinture, nomActuelDuJeu(enCours.nom), enCours.sens, resultat, regles);
  enregistrerParcours(enCours.joueur, enCours.sorte, parcours);
  return { evenement, parcours, avant, regles };
}

