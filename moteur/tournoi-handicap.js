// Le handicap d'une rencontre de tournoi (saab, 2026-12-10 : « on peut proposer les 2, et régler la 2 comme on veut »,
// « impossible il y trop d'écart entre Blanche et rouge [...] il faut donc mettre un compteur », « on peut modifier le
// handicap pendant le tournoi et pour chaque rencontre si besoin »). Comme les handicaps de KAAWA, le plus fort part avec
// des billes deja sorties : la victoire se lit toujours sur le compteur (CLAUDE.md, « Faits etablis »).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : gradeDuNiveau (moteur/tournoi-suisse.js), HANDICAP_MAX
// (moteur/handicap.js) viennent de fichiers charges avant celui-ci.

// Le plus fort et ses billes deja sorties : 1 toutes les `niveauxParBille` ceintures ou Dan d'ecart, au plus
// HANDICAP_MAX ; null sans handicap. Le handicap choisi a la main pour la rencontre (`rencontre.handicap`) prime.
function handicapDeLaRencontre(rencontre, niveaux, niveauxParBille) {
  if (rencontre.handicap) return rencontre.handicap.billes > 0 && rencontre.handicap.joueur ? rencontre.handicap : null;
  if (!(niveauxParBille > 0)) return null;
  const [noir, blanc] = [gradeDuNiveau(niveaux[rencontre.noir]), gradeDuNiveau(niveaux[rencontre.blanc])];
  if (noir === null || blanc === null) return null;
  const billes = Math.min(HANDICAP_MAX, Math.floor(Math.abs(noir - blanc) / niveauxParBille));
  return billes > 0 ? { joueur: noir > blanc ? rencontre.noir : rencontre.blanc, billes } : null;
}

// Le handicap choisi a la main pour la rencontre `table` (a partir de 1) de la ronde `numeroRonde` ; 0 bille : aucun,
// meme si l'ecart de niveau en donnerait un.
function changerLeHandicapDeLaRencontre(tournoi, numeroRonde, table, joueur, billes) {
  const nombre = Math.max(0, Math.min(HANDICAP_MAX, Math.round(billes)));
  const handicap = nombre > 0 && joueur ? { joueur, billes: nombre } : { joueur: null, billes: 0 };
  const rondes = tournoi.rondes.map((ronde, indexRonde) =>
    indexRonde !== numeroRonde - 1
      ? ronde
      : { ...ronde, rencontres: ronde.rencontres.map((rencontre, index) => (index === table - 1 ? { ...rencontre, handicap } : rencontre)) }
  );
  return { ...tournoi, rondes };
}
