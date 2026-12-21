// Une partie du BANC D'ESSAIS (interface/banc-essais.js) : depuis la Marguerite
// belge, la reference (avec ou sans le livre, moteur/banc-essais.js) contre
// l'essai, chaque coup cherche par KAI++ jusqu'a la fin de la partie.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : lirePosition,
// ecrirePosition (moteur/notation.js), appliquerCoup (moteur/partie.js),
// poidsEnTexte, lireReponseKaiPlus, coupsDesPositions, textesDeLaSequence
// (moteur/ia.js), hasardDuBanc, coupDeLaReferenceAuLivre, dansLeLivre,
// finDeLaPartieDuBanc, bonsCoupsDuDepart, PROFONDEUR_DES_COUPS_VARIES (moteur/banc-essais.js), coupDuLivre (moteur/ia.js), coupVarieDuLivre
// (moteur/coups-varies.js), margeDuHasard (moteur/hasard.js),
// reglageDeLaPhase (moteur/ia-phase.js), tousLesCoupsLegaux (moteur/regles.js), couleursDuPlateau (moteur/partie.js), lireCoupNacre
// (moteur/notation.js), toursDuSolveurEnFin, questionAuSolveurEnFin, coupDuSolveurEnFin (moteur/solveur-en-fin.js), cleDeSolution,
// solutionsDeLaSequence, solutionsDeLAdversaire (moteur/sequence-prevue.js), hasardQuiCompte, etatsDesCoupsDuBanc (moteur/banc-reprise.js) viennent de fichiers charges avant celui-ci ; RECHERCHE_SANS_LIMITE_MS (interface/banc-essais-puzzles.js), seulement a l'usage.

const POSITION_DEPART_BANC = '0a12b123c23g78h789i89_0a45b456c56g45h456i56'; // la Marguerite belge
const GRAINE_MAX_BANC = 1e9;
const MILLISECONDES_PAR_SECONDE_BANC = 1000;
// La reflexion d'un profil du banc, pour KAI++ : ses secondes, ou sans limite
// (TEMPS_SANS_LIMITE_BANC, interface/banc-essais-champs.js ; RECHERCHE_SANS_LIMITE_MS,
// interface/banc-essais-puzzles.js).
const dureeDeReflexionDuBancMs = (temps) => (temps === TEMPS_SANS_LIMITE_BANC ? RECHERCHE_SANS_LIMITE_MS : temps * MILLISECONDES_PAR_SECONDE_BANC);
const scoreDuBanc = (etat) => `-${etat.billesEjecteesNoires}-${etat.billesEjecteesBlanches}`;

// Une partie : la reference contre l'essai, jouee par KAI++ (`kai`,
// interface/kai-plus.js), chacun a son niveau et sa reflexion (`reglage.niveau`,
// `reglage.temps` en secondes). `base` : le livre d'ouvertures charge ; `controle` :
// { arret, pause, reprendre } (la boite : Pause, Arreter) ; `suivi` (saab,
// 2026-10-08 : « il faudrait voir qu'il cherche, sinon on croit que c'est
// bloque ») recoit a chaque coup cherche { coup, camp ('référence' | 'essai'),
// debut (ms), score (« -2-3 », saab 2026-10-14 : « ajouter le score en cours ») },
// puis a chaque profondeur finie { profondeur, evaluation }.
// Renvoie la partie (`tache` et { fin, etats (chaque position, la derniere
// comprise), coups, livre, occurrences (l'Occ de chaque coup, moteur/banc-essais.js),
// tours, score, secondesEssai }) ou null si elle a ete arretee.
// `reprise` (un banc repris, interface/banc-essais-reprise.js) : { depart (le point de reprise d'une partie coupee par l'export, ou
// null), garder(point) (appele apres chaque coup) } ; le point : { coups, livre, coupsDeLaReference, secondesEssai, tirages }.
async function jouerUnePartieDuBanc(tache, reference, essai, parametres, kai, base, controle, suivi = () => {}, { depart = null, garder = () => {} } = {}) {
  const livre = base?.size > 0 ? base : null;
  // `tache.position` : une autre position de depart (les variantes des ceintures des IA).
  const premier = { ...lirePosition(tache.position ?? POSITION_DEPART_BANC), joueurAuTrait: 'noir' };
  // Reprise : ses coups rejoues (un coup illisible : la partie recommence).
  const rejoues = depart ? etatsDesCoupsDuBanc(premier, depart.coups) : null;
  const avant = rejoues ? depart : { coups: [], livre: [], coupsDeLaReference: 0, secondesEssai: 0, tirages: 0 };
  const hasard = hasardQuiCompte(hasardDuBanc(tache.graine), avant.tirages);
  const etats = rejoues ?? [premier]; // pour la recolte des puzzles (interface/banc-essais-puzzles.js)
  let etat = etats.at(-1);
  const historique = etats.map(ecrirePosition);
  const coups = [...avant.coups];
  const dansLivre = [...avant.livre];
  let coupsDeLaReference = avant.coupsDeLaReference;
  let secondesEssai = avant.secondesEssai;
  let fin = null;
  if (coups.length > 0) suivi({ coupsJoues: [...coups] });
  const suiteDuSolveur = new Map(); // cleDeSolution -> texte du coup, pour les deux camps

  while (!fin) {
    if (controle.arret) return null;
    if (controle.pause) await new Promise((resoudre) => (controle.reprendre = resoudre));
    const reglage = (etat.joueurAuTrait === 'noir') === tache.referenceNoir ? reference : essai;
    // L'essai aussi dans le livre (saab, 2026-10-19 : « la recherche avec le livre pour les 2,
    // ce sera plus juste ») : ses coups du livre, jamais les coups au hasard de la reference.
    let coup = null;
    if (reglage === reference && coupsDeLaReference < (parametres.premiersCoupsVaries ?? 0)) {
      suivi({ coup: coups.length + 1, camp: 'référence', debut: performance.now(), score: scoreDuBanc(etat), profondeur: null, evaluation: null });
      // Un des meilleurs coups du livre (moteur/coups-varies.js ; saab, 2026-11-16 : « ok, fais les ceintures ») ; une position qu'il ne
      // connait pas (la plupart des variantes des ceintures) : un des bons coups cherches, sinon la meme partie se rejouerait.
      coup = coupVarieDuLivre(livre, etat, hasard)?.coup ?? (await unBonCoupAuHasard(etat, reglage, kai, hasard, historique))?.coup;
      if (!coup) return null; // interrompu
    } else {
      coup = reglage === reference ? coupDeLaReferenceAuLivre(livre, etat, hasard, coupsDeLaReference, parametres.hasard, parametres.livre) : parametres.livreEssai ? coupDuLivre(livre, etat, hasard)?.coup ?? null : null;
    }
    if (reglage === reference) coupsDeLaReference++;
    // L'ajout So (moteur/solveur-en-fin.js) : une suite du solveur deja trouvee, jouee par les deux camps ; sinon, quand la derniere
    // bille adverse est piegee, le solveur d'abord (`kai.solveur`, le banc en ligne de commande seulement).
    if (!coup) coup = await coupDeLaFinParLeSolveur(etat, reglage, kai, suiteDuSolveur);
    if (!coup) {
      const debut = performance.now();
      suivi({ coup: coups.length + 1, camp: reglage === reference ? 'référence' : 'essai', debut, score: scoreDuBanc(etat), profondeur: null, evaluation: null });
      // L'ajout Ct (moteur/ia-phase.js) : le profil du milieu des qu'il tient le centre.
      // L'ajout Tm : le tour du coup compte aussi (les demi-coups deja joues).
      const jouee = reglageDeLaPhase(reglage, etat, coups.length);
      const texte = await kai.chercher({
        position: ecrirePosition(etat),
        joueurNoir: etat.joueurAuTrait === 'noir',
        profondeur: jouee.niveau, // l'ajout Ms le baisse en mort subite (moteur/ia-phase.js)
        poids: poidsEnTexte(jouee.poids) + phasesPourKaiPlus(reglage, etat, coups.length), // l'ajout Pc (moteur/ia-phase.js)
        version: jouee.version,
        graine: Math.floor(hasard() * GRAINE_MAX_BANC),
        dureeMs: dureeDeReflexionDuBancMs(reglage.temps),
        historique: historique.join('\n'),
        elagage: jouee.elagage,
        // Le hasard (moteur/hasard.js), des essais seulement : la reference reste le repere (saab, 2026-12-02), sauf la machine
        // d'une ceinture (margeHasardReference, interface/banc-essais-ceintures.js).
        margeHasard: margeDuHasard(jouee, reglage === essai ? parametres.margeHasard : parametres.margeHasardReference ?? 0),
      }, (progres) => {
        const reponse = lireReponseKaiPlus(progres);
        if (reponse) suivi({ profondeur: reponse.profondeur, evaluation: reponse.evaluation });
      });
      if (reglage === essai) secondesEssai += (performance.now() - debut) / MILLISECONDES_PAR_SECONDE_BANC;
      const reponse = lireReponseKaiPlus(texte);
      coup = reponse ? coupsDesPositions(etat, reponse.positions)[0] : null;
      if (!coup) return null; // interrompu
    }
    dansLivre.push(dansLeLivre(livre, etat, coup));
    coups.push(textesDeLaSequence(etat, [coup])[0]);
    suivi({ coupsJoues: [...coups] }); // pour la regarder en cours (interface/banc-essais-regarder.js)
    etat = appliquerCoup(etat, coup).etat;
    historique.push(ecrirePosition(etat));
    etats.push(etat);
    fin = finDeLaPartieDuBanc(etat, historique, coups.length);
    if (!fin) garder({ coups: [...coups], livre: [...dansLivre], coupsDeLaReference, secondesEssai, tirages: hasard.tirages });
  }
  return { ...tache, fin, etats, coups, livre: dansLivre, occurrences: occurrencesDesCoups(historique), tours: Math.ceil(coups.length / 2), score: scoreDuBanc(etat), secondesEssai };
}

// Le coup de la fin par le SOLVEUR (l'ajout So), ou null : la suite deja trouvee, sinon sa reponse si la derniere bille adverse est
// piegee ; une suite trouvee est gardee pour les deux camps (saab, 2026-11-12 : « dès qu'il y a une sol le meneur sait aussi et donc ne
// recalcule pas »).
async function coupDeLaFinParLeSolveur(etat, reglage, kai, suiteDuSolveur) {
  const connu = suiteDuSolveur.get(cleDeSolution(etat));
  if (connu) return lireCoupNacre(couleursDuPlateau(etat.plateau), etat.joueurAuTrait, connu);
  const tours = kai.solveur ? toursDuSolveurEnFin(reglage, etat) : 0;
  if (tours === 0) return null;
  const trouve = coupDuSolveurEnFin(etat, await kai.solveur(questionAuSolveurEnFin(etat), tours));
  if (!trouve) return null;
  for (const solution of [...solutionsDeLaSequence(etat, trouve.sequence, trouve.evaluation), ...solutionsDeLAdversaire(etat, trouve.sequence, trouve.evaluation)]) suiteDuSolveur.set(solution.cle, solution.coup);
  return trouve.coup;
}

// Un des premiers coups varies de la reference, quand le livre ne connait pas la position (`parametres.premiersCoupsVaries` : les
// ceintures des IA, moteur/banc-essais.js, bonsCoupsDuDepart) : chaque coup legal, la position d'apres cherchee par KAI++ a PROFONDEUR_DES_COUPS_VARIES avec les poids de sa
// phase, sans elagage ; un coup tire au hasard parmi les bons : { coup, valeur } (les premiers coups varies d'une partie, eux,
// se tirent dans le livre : moteur/coups-varies.js). Un coup qui gagne est joue tout de suite. null : interrompu.
async function unBonCoupAuHasard(etat, reglage, kai, hasard, historique) {
  const jouee = reglageDeLaPhase(reglage, etat);
  const valeurs = [];
  for (const coup of tousLesCoupsLegaux(couleursDuPlateau(etat.plateau), etat.joueurAuTrait)) {
    const apres = appliquerCoup(etat, coup).etat;
    if (apres.vainqueur) return { coup, valeur: VALEUR_VICTOIRE_IA };
    const position = ecrirePosition(apres);
    const sansSuivi = () => {}; // chaque profondeur finie : rien a montrer, la ligne dit deja « cherche… »
    const texte = await kai.chercher({ position, joueurNoir: apres.joueurAuTrait === 'noir', profondeur: PROFONDEUR_DES_COUPS_VARIES, poids: poidsEnTexte(jouee.poids), version: jouee.version, graine: 0, dureeMs: RECHERCHE_SANS_LIMITE_MS, historique: [...historique, position].join('\n'), elagage: 0 }, sansSuivi);
    const reponse = lireReponseKaiPlus(texte);
    if (!reponse) return null;
    valeurs.push({ coup, valeur: -reponse.evaluation });
  }
  const bons = bonsCoupsDuDepart(valeurs);
  return bons[Math.floor(hasard() * bons.length)];
}
