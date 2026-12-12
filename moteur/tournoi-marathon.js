// Le MARATHON (saab, 2026-12-12 : « Les participants enchaînent plusieurs manches ou plusieurs jeux différents ») : une
// ronde peut avoir sa variante, au lieu de celle du tournoi — quel que soit le systeme (suisse, toutes rondes,
// elimination, phase finale). Comme son format (moteur/tournoi-format.js), elle se change tant que rien n'y est note.
//
// Dans la ronde, comme dans le tournoi : `variante` (son nom) et `depart` ({ position, nom }, avec un handicap).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : aucune dependance.

const rondeSansResultat = (ronde) => !ronde.rencontres.some((rencontre) => rencontre.resultats.some(Boolean));

// { variante, depart } d'une ronde : les siens, sinon ceux du tournoi.
function varianteDeLaRonde(tournoi, numeroRonde) {
  const ronde = tournoi.rondes[numeroRonde - 1];
  const { variante, depart } = ronde?.variante ? ronde : tournoi;
  return { variante, depart };
}

// `choix` : { variante, depart } ; variante vide : de nouveau celle du tournoi. null : la ronde a deja un resultat.
function changerLaVarianteDeLaRonde(tournoi, numeroRonde, choix) {
  const ronde = tournoi.rondes[numeroRonde - 1];
  if (!ronde || !rondeSansResultat(ronde)) return null;
  const { variante, depart, ...sansVariante } = ronde;
  const nouvelle = { ...sansVariante, ...(choix.variante ? { variante: choix.variante } : {}), ...(choix.variante && choix.depart ? { depart: choix.depart } : {}) };
  return { ...tournoi, rondes: tournoi.rondes.map((autre, index) => (index === numeroRonde - 1 ? nouvelle : autre)) };
}
