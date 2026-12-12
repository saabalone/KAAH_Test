// INVERSER LES CAMPS en cours de partie (saab, 2026-12-09 : « contre un débutant pour voir s'il arrive à gagner à la fin, et donc
// ne pas retourner le plateau mais juste inverser la corde ») : celui qui jouait Noir joue Blanc, et inversement ; la position et
// le plateau ne changent pas. Chacun garde son nom, sa machine et son temps (ils changent de camp avec lui) ; la partie compte
// pour les joueurs de la fin. On peut inverser plusieurs fois : chaque inversion se note en commentaire du coup regarde.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : reglagesDuCamp (moteur/pendules.js), noeudA (moteur/arbre.js),
// marquerCommentaire (moteur/arbre-marques.js) viennent de fichiers charges avant celui-ci.

const echangerLesCamps = (parCamp) => ({ ...parCamp, noir: parCamp.blanc, blanc: parCamp.noir });

// `metadonnees` : celles de la sauvegarde (index.html, metadonneesActuelles). `campsInverses` dit au dessin que les joueurs ne
// sont plus du cote de leur couleur d'origine : la corde et ce qui entoure le plateau changent de cote, pas le plateau.
// Le Berserk (moteur/berserk.js) suit son joueur : un camp absent n'y est pas.
const CAMP_INVERSE = { noir: 'blanc', blanc: 'noir' };
const berserkInverse = (berserk) => Object.fromEntries(Object.entries(berserk).map(([camp, laisse]) => [CAMP_INVERSE[camp], laisse]));

function metadonneesApresInversion(metadonnees) {
  const { reglagesPendules, pendulesActuelles } = metadonnees;
  return {
    ...metadonnees,
    joueurs: echangerLesCamps(metadonnees.joueurs),
    machines: metadonnees.machines ? echangerLesCamps(metadonnees.machines) : null,
    reglagesPendules: { ...reglagesPendules, camps: { noir: reglagesDuCamp(reglagesPendules, 'blanc'), blanc: reglagesDuCamp(reglagesPendules, 'noir') } },
    pendulesActuelles: { ...pendulesActuelles, tempsNoir: pendulesActuelles.tempsBlanc, tempsBlanc: pendulesActuelles.tempsNoir, ...(pendulesActuelles.berserk ? { berserk: berserkInverse(pendulesActuelles.berserk) } : {}) },
    campsInverses: !metadonnees.campsInverses,
  };
}

// Le nom des joueurs d'apres l'inversion, en commentaire du coup regarde (comme le nom d'une machine qui prend la main,
// moteur/arbre-marques.js, commentaireDuProfil) : une ligne de plus sous son commentaire.
function arbreAvecLInversion(arbre, joueurs) {
  const ligne = `Inversion : Noir = ${joueurs.noir}, Blanc = ${joueurs.blanc}`;
  const existant = noeudA(arbre, arbre.chemin).commentaire;
  return marquerCommentaire(arbre, arbre.chemin, existant ? `${existant}\n${ligne}` : ligne);
}

// La Revanche part des camps du DEPART (saab, 2026-12-09 : « A commence en bas Noir, il faut que A commence en bas Blanc ») :
// `parCamp` ({ noir, blanc } : joueurs ou machines de la fin) ; `campsInverses` vrai apres un nombre impair d'inversions.
function campsDuDepart(parCamp, campsInverses) {
  return campsInverses ? echangerLesCamps(parCamp) : parCamp;
}
