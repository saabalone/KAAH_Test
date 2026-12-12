// Le BERSERK (saab, 2026-12-12, d'apres PlayStrategy : « Quand un joueur clique sur le bouton Berserk au début de la
// partie, il perd la moitié de son temps, mais la victoire vaudra un point de tournoi supplémentaire ») : un joueur a la pendule laisse la moitie de son temps, et ses bonus (ou son delai). En tournoi, sa victoire vaut
// plus (tournoi.pointsDuBerserk), si la partie a au moins 7 coups. En tournoi, seulement avant son premier coup ; en partie
// libre, a tout moment (saab : « si on voit qu'on a du tps contre un débutant »). Des le premier coup de la partie, il est
// definitif (saab : « doit pouvoir s'activer qu'une fois qd la partie est commencée »).
//
// Sur les pendules : `berserk` = { noir: secondes laissees } ; un camp absent n'est pas en Berserk. Sur un resultat de
// tournoi et dans un resume : la liste des camps, ['noir'].
//
// Pas d'import ni d'export (voir moteur/plateau.js) : estUnTempsSansLimite (moteur/pendules.js) vient d'un fichier charge avant
// celui-ci ; estEnBerserk y est.

const COUPS_MIN_DU_BERSERK = 7;
// « 1+2 est une exception, cela donne 1+0 » : le bonus perdu suffit.
const CADENCE_QUI_GARDE_SON_TEMPS = { temps: 60, bonusParCoup: 2 };

// A une pendule qui decompte (ni Chrono, ni sans limite).
function berserkPossible(pendules, camp) {
  const temps = camp === 'noir' ? pendules.tempsNoir : pendules.tempsBlanc;
  return pendules.mode === 'pendule' && temps > 0 && !estUnTempsSansLimite(temps);
}

// Le camp se met en Berserk ou, touche de nouveau, en sort et reprend le temps laisse. `tempsInitial` : celui de
// la partie ; `auTrait` : son delai court, il s'arrete.
function basculerLeBerserk(pendules, camp, { tempsInitial, auTrait = false } = {}) {
  const cle = camp === 'noir' ? 'tempsNoir' : 'tempsBlanc';
  const { [camp]: laisse, ...autres } = pendules.berserk ?? {};
  if (laisse !== undefined) return { ...pendules, [cle]: pendules[cle] + laisse, berserk: autres };
  const { temps, bonusParCoup } = CADENCE_QUI_GARDE_SON_TEMPS;
  const gardeSonTemps = tempsInitial === temps && pendules.camps[camp].bonusParCoup === bonusParCoup;
  const perdu = gardeSonTemps ? 0 : pendules[cle] / 2;
  const delai = auTrait ? { delaiRestant: 0 } : {};
  return { ...pendules, ...delai, [cle]: pendules[cle] - perdu, berserk: { ...autres, [camp]: perdu } };
}

const campsEnBerserk = (pendules) => Object.keys(pendules?.berserk ?? {});

// Le camp a-t-il deja joue sur la ligne reellement jouee (moteur/arbre.js, cheminOrigine) ? Trop tard alors.
function campADejaJoue(arbre, camp) {
  let noeud = arbre.racine;
  for (const index of arbre.cheminOrigine) {
    if (noeud.etat.joueurAuTrait === camp) return true;
    noeud = noeud.enfants[index];
  }
  return false;
}

// Le prendre, ou l'annuler : pris, seulement tant qu'aucun coup n'est joue.
function peutChangerLeBerserk(pendules, arbre, camp, enTournoi) {
  if (estEnBerserk(pendules, camp)) return arbre.cheminOrigine.length === 0;
  return !(enTournoi && campADejaJoue(arbre, camp));
}

// Le vainqueur de la partie y etait-il en Berserk ? Une partie trop courte ne compte pas ; note a la main, le nombre de
// coups n'est pas connu.
const victoireEnBerserk = (resultat) => Boolean(resultat?.vainqueur && resultat.berserk?.includes(resultat.vainqueur) && (resultat.tours ?? COUPS_MIN_DU_BERSERK) >= COUPS_MIN_DU_BERSERK);

// Coche ou decoche a la main, sur un resultat note.
function basculerLeBerserkDuResultat(resultat, camp) {
  const { berserk = [], ...sans } = resultat;
  const camps = berserk.includes(camp) ? berserk.filter((autre) => autre !== camp) : [...berserk, camp];
  return camps.length ? { ...sans, berserk: camps } : sans;
}
