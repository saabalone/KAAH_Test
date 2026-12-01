// KAIGA, la machine du Grand Abalone (phase 37 ; solveur/kaiga.cpp) : ce que KAAH fait de sa reponse. Elle donne la
// POSITION apres son coup ; le coup lui-meme se retrouve parmi les coups legaux de moteur/regles.js, et s'ecrit en Nacre
// comme tous les coups de KAAH (moteur/notation.js) — aucune regle ni aucune ecriture en double.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : tousLesCoupsLegaux (moteur/regles.js), appliquerCoup,
// couleursDuPlateau (moteur/partie.js), ecrirePosition, ecrireCoupNacreSansAmbiguite (moteur/notation.js) viennent de
// fichiers charges avant celui-ci.

// Son niveau : les TOURS qu'elle regarde d'avance, les siens et ceux de l'adversaire, chacun de 2 coups (saab, 2026-11-30 :
// « il faudrait compter comme 1 coup les 2 coups »). En coups : ce qui reste de son tour en cours (2, ou 1 a son 2e coup),
// puis 2 par tour de plus. Sa recherche ne s'arrete qu'en fin de tour (solveur/kaiga.cpp).
const COUPS_PAR_TOUR_KAIGA = FORME_GRAND_ABALONE.coupsParTour;
const profondeurDeKaiga = (niveau, coupsRestants) => coupsRestants + COUPS_PAR_TOUR_KAIGA * (niveau - 1);
// Une profondeur finie en coups, en tours (l'inverse) ; 0 : rien de fini.
const toursDeLaProfondeur = (coups, coupsRestants) => (coups > 0 ? (coups - coupsRestants) / COUPS_PAR_TOUR_KAIGA + 1 : 0);

// SES POIDS (saab, 2026-11-30 : « il n'y a pas les réglages de KAIGA dans Réglages/Machine ? ») : ceux de son evaluation et
// de sa recherche, dans l'ordre ou solveur/kaiga.cpp les lit (kaiga_poids) — ceux par defaut sont les siens
// (tests/kaiga.test.js le verifie). Le calme : les coups d'ejection regardes au-dela de sa profondeur, juste apres une ejection
// (calme) et ailleurs (calmePartout) ; sa largeur : combien d'ejections il essaie a chaque coup, les meilleures d'abord (0 :
// toutes) ; la compacite : la distance moyenne entre ses billes, comme KAI++ (moins, c'est mieux) ; les sumitos : chaque bille
// adverse qu'il peut pousser, dans chaque direction ; la fourchette, le bord adverse, le score et les billes hors du groupe
// principal : comme KAI++ ; l'ouverture : tant que moins de seuilOuverture billes sont sorties en tout (0 : sans), son
// centre et sa compacite sont ceux de l'ouverture ; la menace au trait : au bout de sa recherche, ce que vaut une ejection que
// le camp au trait peut jouer tout de suite.
const POIDS_KAIGA_PAR_DEFAUT = Object.freeze({
  ejection: 1000,
  centre: 100,
  voisine: 4,
  bord: 50,
  attaque: 0,
  lignes: 0,
  isolees: 0,
  calme: 1,
  largeurDuCalme: 0,
  calmePartout: 1,
  compacite: 1000,
  sumito: 15,
  fourchette: 0,
  bordAdverse: 0,
  gainScore: 0,
  perteScore: 0,
  horsGroupe: 0,
  seuilOuverture: 0,
  centreOuverture: 0,
  compaciteOuverture: 0,
  menaceAuTrait: 0,
});
const CLES_DES_POIDS_KAIGA = Object.keys(POIDS_KAIGA_PAR_DEFAUT);

// SON NOM (saab, 2026-12-01 : « reprendre le principe des suffixes pour les changements de KAIGA sinon on ne va pas savoir ») :
// chaque poids qui differe de celui par defaut s'y ajoute, son code et sa valeur, dans l'ordre de ses poids (« Ou4OCe50OCo500 » ;
// OCe et OCo plutot que Oc et Ok, qui se confondaient : saab, 2026-12-01, 2612010041 joue avec un centre a 2000).
const CODES_DES_POIDS_KAIGA = Object.freeze({
  ejection: 'Ej', centre: 'Ce', voisine: 'Vo', bord: 'Bo', attaque: 'At', lignes: 'Li', isolees: 'Is', calme: 'Ca',
  largeurDuCalme: 'Lc', calmePartout: 'Cp', compacite: 'Co', sumito: 'Su', fourchette: 'Fo', bordAdverse: 'Ba',
  gainScore: 'Gs', perteScore: 'Ps', horsGroupe: 'Hg', seuilOuverture: 'Ou', centreOuverture: 'OCe',
  compaciteOuverture: 'OCo', menaceAuTrait: 'Mt',
});

// Tous ses poids : ceux de poids, et ceux par defaut pour un poids absent ou illisible.
function poidsKaigaComplets(poids) {
  return Object.fromEntries(
    CLES_DES_POIDS_KAIGA.map((cle) => {
      const valeur = Number(poids?.[cle]);
      return [cle, poids?.[cle] !== undefined && poids?.[cle] !== '' && Number.isFinite(valeur) ? valeur : POIDS_KAIGA_PAR_DEFAUT[cle]];
    })
  );
}

const codeDesPoidsKaiga = (poids) => {
  const complets = poidsKaigaComplets(poids);
  return CLES_DES_POIDS_KAIGA.filter((cle) => complets[cle] !== POIDS_KAIGA_PAR_DEFAUT[cle]).map((cle) => `${CODES_DES_POIDS_KAIGA[cle]}${complets[cle]}`).join('');
};

// Le texte que lit kaiga_poids ; un poids absent ou illisible reprend sa valeur par defaut.
function texteDesPoidsKaiga(poids) {
  const complets = poidsKaigaComplets(poids);
  return CLES_DES_POIDS_KAIGA.map((cle) => complets[cle]).join(' ');
}

// `texte` : « <position apres le coup> <valeur> <profondeur> <positions examinees> » (kaiga_chercher). Renvoie
// { coup, texte, evaluation, profondeur (en tours), noeuds } pour le camp au trait de `etat`, ou null (« AUCUN », une erreur, ou
// une position qu'aucun coup ne donne).
function lireReponseKaiga(etat, texte) {
  const [apres, valeur, profondeur, noeuds] = String(texte).trim().split(' ');
  if (!apres || !apres.includes('_')) return null;
  const couleurs = couleursDuPlateau(etat.plateau);
  const coup = tousLesCoupsLegaux(couleurs, etat.joueurAuTrait).find((candidat) => ecrirePosition(appliquerCoup(etat, candidat).etat) === apres);
  if (!coup) return null;
  return {
    coup,
    texte: ecrireCoupNacreSansAmbiguite(couleurs, etat.joueurAuTrait, coup),
    evaluation: Number(valeur),
    profondeur: toursDeLaProfondeur(Number(profondeur), etat.coupsRestantsAuTrait ?? COUPS_PAR_TOUR_KAIGA),
    noeuds: Number(noeuds),
  };
}
