// L'ESSAI SUR LA POSITION pour KAIGA (saab, 2026-12-02 : « Essai sur la position pour KAIGA », apres « Il faut faire tout GA
// comme Abalone ») : comme celui de KAI++ (moteur/essai-ia.js), chaque coup de la position du plateau, ce qu'il change a chaque
// terme de l'evaluation de KAIGA, et ce que sa recherche en pense. Les termes viennent du C++ (solveur/kaiga.cpp, kaiga_termes) :
// l'evaluation de KAIGA n'est ecrite qu'a un endroit. L'affichage : interface/essai-kaiga.js.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : tousLesCoupsLegaux (moteur/regles.js), appliquerCoup (moteur/partie.js),
// couleursDuPlateau, ecrirePosition, ecrireCoupNacreSansAmbiguite (moteur/notation.js), TERMES_KAIGA (moteur/kaiga.js)
// viennent de fichiers charges avant celui-ci.

// Les coups du camp au trait de `etat` : [{ texte (Nacre), position (celle qu'il donne, ecrite) }], dans l'ordre des regles.
function coupsDeLEssaiKaiga(etat) {
  const couleurs = couleursDuPlateau(etat.plateau);
  return tousLesCoupsLegaux(couleurs, etat.joueurAuTrait).map((coup) => ({
    texte: ecrireCoupNacreSansAmbiguite(couleurs, etat.joueurAuTrait, coup),
    position: ecrirePosition(appliquerCoup(etat, coup).etat),
  }));
}

// `coups` : ceux de coupsDeLEssaiKaiga ; `termes` : ceux de la position actuelle puis de chaque coup, dans le meme ordre
// (moteur/kaiga.js, lireTermesKaiga) ; `detail` : la recherche par premier coup de KAIGA (lireReponseKaiga), ou null.
// Renvoie, du meilleur au moins bon selon l'evaluation juste apres le coup : [{ texte, valeur, ecarts (ce que le coup change a
// chaque terme), recherche (la valeur que la recherche lui donne, ou null), exacte (cette valeur est exacte, pas une borne) }].
function lignesDeLEssaiKaiga(coups, termes, detail) {
  const actuels = termes[0] ?? {};
  const parPosition = new Map((detail?.lignes ?? []).map((ligne) => [ligne.positions[0], ligne]));
  return coups
    .map((coup, rang) => {
      const apres = termes[rang + 1] ?? {};
      const recherche = parPosition.get(coup.position) ?? null;
      return {
        texte: coup.texte,
        valeur: apres.valeur ?? 0,
        ecarts: Object.fromEntries(TERMES_KAIGA.map((terme) => [terme, (apres[terme] ?? 0) - (actuels[terme] ?? 0)])),
        recherche: recherche ? recherche.valeur : null,
        exacte: recherche?.exacte ?? false,
      };
    })
    .sort((a, b) => b.valeur - a.valeur);
}
