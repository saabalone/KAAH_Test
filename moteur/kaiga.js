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
