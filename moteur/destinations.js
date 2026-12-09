// Les RONDS VERTS d'arrivee (saab, 2026-12-09 : « choisir l'affichage des déplacements (rond vert), soit Nacre (c'est le
// déplacement existant) et/ou Nacre étendu ») : ou toucher pour jouer un coup.
// - Nacre : la case ou entre chaque bille du groupe, celle du coup Nacre ; sur un sumito, la bille adverse poussee.
// - Nacre etendu : sur un sumito, le trou ou arrive la derniere bille poussee ; sur une ejection il n'y a pas de trou,
//   donc la case du bord ou est la bille ejectee. Sans poussee, c'est le Nacre.
// Chaque joueur prend Nacre, etendu, ou les deux, jamais aucun (interface/destinations-joueur.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : caseDansLaDirection (moteur/plateau.js) vient d'un fichier charge
// avant celui-ci.

function destinationsNacre(coup) {
  return coup.billes
    .map((bille) => caseDansLaDirection(bille, coup.direction))
    .filter((caseArrivee) => !coup.billes.includes(caseArrivee));
}

// Regle du sumito : les billes poussees avancent d'une case ; la derniere sort du plateau s'il n'y a pas de case apres elle.
function destinationsEtendues(coup) {
  if (coup.billesPoussees.length === 0) return destinationsNacre(coup);
  const dernierePoussee = coup.billesPoussees[coup.billesPoussees.length - 1];
  return [caseDansLaDirection(dernierePoussee, coup.direction) ?? dernierePoussee];
}

// `choix` : { nacre, etendu }, au moins un des deux vrai.
function destinationsAffichees(coup, choix) {
  const cases = [...(choix.nacre ? destinationsNacre(coup) : []), ...(choix.etendu ? destinationsEtendues(coup) : [])];
  return [...new Set(cases)];
}

// Le coup d'un rond touche. Notation Nacre ambigue : le plus petit groupe gagne (CLAUDE.md, comme KAAWA).
function coupVersLaCase(coups, caseTouchee, choix) {
  return [...coups]
    .sort((un, autre) => un.billes.length - autre.billes.length)
    .find((coup) => destinationsAffichees(coup, choix).includes(caseTouchee));
}
