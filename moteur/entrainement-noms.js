// Les jeux REMPLACES dans les ceintures. Serment et Atomouche (12) n'ont que 12 billes par camp : en sortir 6 n'en laisse que 6 au
// perdant, contre 8 ailleurs. A 2-2 au depart, il en reste a sortir 4, et le perdant finit avec 8 billes comme dans une variante
// de 14 (saab, 2026-12-28 : « il faudrait la passer en -2 billes éjectées au départ ce qui reviendrait à une variante de 14 billes
// et donc plus jouable, non ? »). Les deux d'origine restent dans les Variantes, telles que KAAWA les a.
//
// Les listes des profils et les parcours des joueurs gardent des NOMS : un ancien nom se lit comme le nouveau, sinon une reussite
// d'avant ne compterait plus.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

const JEUX_REMPLACES_EN_CEINTURE = Object.freeze({
  'Serment (12)': '_2_Serment (12) _2',
  'Atomouche (12)': '_2_Atomouche (12) _2',
});

function nomActuelDuJeu(nom) {
  const actuel = nomActuelDeLaVariante(nom); // moteur/noms-des-variantes.js : une variante qui a change de nom
  return JEUX_REMPLACES_EN_CEINTURE[actuel] ?? actuel;
}

// Un parcours (moteur/entrainement-serie.js, parcoursNeuf) range ses jeux par nom, tantot en cle (enCours), tantot en liste (valides,
// gagnes, seriesGardees...) : partout, l'ancien nom devient le nouveau. Rien a changer : le parcours meme.
function avecLesNomsActuels(valeur) {
  if (typeof valeur === 'string') return nomActuelDuJeu(valeur);
  if (valeur === null || typeof valeur !== 'object') return valeur;
  if (Array.isArray(valeur)) {
    const noms = valeur.map(avecLesNomsActuels);
    return noms.every((nom, rang) => nom === valeur[rang]) ? valeur : noms;
  }
  const entrees = Object.entries(valeur);
  const lues = entrees.map(([cle, contenu]) => [nomActuelDuJeu(cle), avecLesNomsActuels(contenu)]);
  return lues.every(([cle, contenu], rang) => cle === entrees[rang][0] && contenu === entrees[rang][1]) ? valeur : Object.fromEntries(lues);
}
