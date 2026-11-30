// KAIGA, la machine du Grand Abalone (phase 37 ; solveur/kaiga.cpp) : ce que KAAH fait de sa reponse. Elle donne la
// POSITION apres son coup ; le coup lui-meme se retrouve parmi les coups legaux de moteur/regles.js, et s'ecrit en Nacre
// comme tous les coups de KAAH (moteur/notation.js) — aucune regle ni aucune ecriture en double.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : tousLesCoupsLegaux (moteur/regles.js), appliquerCoup,
// couleursDuPlateau (moteur/partie.js), ecrirePosition, ecrireCoupNacreSansAmbiguite (moteur/notation.js) viennent de
// fichiers charges avant celui-ci.

// Son niveau : les tours qu'elle regarde, chacun de 2 coups (saab, 2026-11-30 : « Noir commence et joue un coup, puis
// Blanc joue 2 coups et ensuite chaque camp joue 2 coups »).
const COUPS_PAR_TOUR_KAIGA = FORME_GRAND_ABALONE.coupsParTour;
const profondeurDeKaiga = (niveau) => niveau * COUPS_PAR_TOUR_KAIGA;

// `texte` : « <position apres le coup> <valeur> <profondeur> <positions examinees> » (kaiga_chercher). Renvoie
// { coup, texte, evaluation, profondeur, noeuds } pour le camp au trait de `etat`, ou null (« AUCUN », une erreur, ou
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
    profondeur: Number(profondeur),
    noeuds: Number(noeuds),
  };
}
