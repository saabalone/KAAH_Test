// Lire un coup en notation ABAPRO (« a1b2 » en ligne, « a1c3b2 » en lateral) dans une sequence collee (extrait de
// moteur/creation-partie.js, regle des 200 lignes ; la detection de la notation y reste).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : LONGUEUR_COUP_ABAPRO_EN_LIGNE, LONGUEUR_COUP_ABAPRO_LATERAL
// (moteur/creation-partie.js), depuisNotation, DIRECTIONS (moteur/plateau.js), coupsDepuis, directionsEgales (moteur/regles.js)
// viennent de fichiers charges avant celui-ci.

// Les cases alignees de `premiere` a `derniere` incluses (un groupe possible,
// au plus BILLES_MAX_PAR_COUP) et le pas d'une case a la suivante, ou null.
function alignement(premiere, derniere) {
  const pas = distanceEntreCases(premiere, derniere);
  if (pas === null || pas < 1 || pas >= BILLES_MAX_PAR_COUP) return null;
  const vecteur = vecteurEntre(premiere, derniere);
  const direction = { q: vecteur.q / pas, r: vecteur.r / pas };
  if (!estUneDirection(direction)) return null;
  const cases = [premiere];
  while (cases.length <= pas) cases.push(caseDansLaDirection(cases[cases.length - 1], direction));
  return { cases, direction };
}

// Le coup legal (regles.js) qui deplace exactement `billes` dans `direction`,
// ou null s'il n'y en a aucun.
function coupDesignant(plateau, joueurAuTrait, billes, direction) {
  const attendues = [...billes].sort().join();
  for (const depart of billes) {
    const coup = coupsDepuis(plateau, joueurAuTrait, depart).find(
      (candidat) => directionsEgales(candidat.direction, direction) && [...candidat.billes].sort().join() === attendues
    );
    if (coup) return coup;
  }
  return null;
}

// Relit un coup AbaPro (voir l'en-tete). `plateau` au format de
// regles.coupsDepuis ({ case: 'noir' | 'blanc' }). null si le texte ne
// designe aucun coup legal : jamais devine.
function lireCoupAbaPro(plateau, joueurAuTrait, texte) {
  const coup = String(texte).toLowerCase();
  if (coup.length === LONGUEUR_COUP_ABAPRO_EN_LIGNE) {
    const premierPas = alignement(coup.slice(0, 2), coup.slice(2, 4));
    if (premierPas === null || premierPas.cases.length !== 2) return null; // deux cases voisines
    const queue = premierPas.cases[0];
    if (plateau[queue] !== joueurAuTrait) return null;
    const groupe = [queue];
    let suivante = caseDansLaDirection(queue, premierPas.direction);
    while (suivante !== null && plateau[suivante] === joueurAuTrait) {
      groupe.push(suivante);
      suivante = caseDansLaDirection(suivante, premierPas.direction);
    }
    return coupDesignant(plateau, joueurAuTrait, groupe, premierPas.direction);
  }
  if (coup.length === LONGUEUR_COUP_ABAPRO_LATERAL) {
    const groupe = alignement(coup.slice(0, 2), coup.slice(2, 4));
    const deplacement = alignement(coup.slice(0, 2), coup.slice(4, 6));
    if (groupe === null || deplacement === null || deplacement.cases.length !== 2) return null;
    return coupDesignant(plateau, joueurAuTrait, groupe.cases, deplacement.direction);
  }
  return null;
}
