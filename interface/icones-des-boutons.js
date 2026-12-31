// Dans les boites, un bouton qui fait ce que fait une icone de la colonne la porte devant son nom (saab, 2026-12-21 : « ajouter les
// icones de Variantes et PZL dans leur btn [...] Regarder aussi si d'autres btn pourraient avoir aussi leur icone partout »).
// Pas « Créer partie » : ce n'est pas l'icone Nouvelle partie. Ni Entraînement et Ceinture : leur icone est la ceinture du moment.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : dessinDeLIcone (interface/choix-icones.js).

// L'icone de la colonne -> les boutons.
const BOUTONS_AVEC_ICONE = {
  'bouton-variantes': ['#bouton-np-variantes', '#bouton-change', '.onglet-entrainement[data-sorte="variantes"]'],
  'bouton-puzzles': ['#bouton-np-puzzles', '#bouton-nouveau-pzl', '.onglet-entrainement[data-sorte="pzl"]', '#bouton-pzl-solveur-position'],
  'bouton-correspondance': ['#bouton-np-correspondance'],
  'bouton-reglages': ['#bouton-reglages-machine-nom'],
  'bouton-banc-essais': ['#bouton-banc-essais-reglages', '#bouton-banc-essais-kaiga', '#bouton-icones-labalone'],
  'bouton-fermer-kaah': ['#bouton-direct-quitter'],
  'bouton-exporter': [
    '#bouton-exporter-parties', '#bouton-exporter-tournoi', '#bouton-exporter-tournoi-sans-parties', '#bouton-tables-tournoi', '#bouton-exporter-tournois', '.exporter-tournois-prepares',
    '#bouton-exporter-variantes-my', '#bouton-exporter-puzzles-my', '#bouton-exporter-tout', '#bouton-exporter-ceintures', '#bouton-exporter-reglages', '#bouton-exporter-profil-ia', '#bouton-exporter-profil-kaiga',
  ],
  'bouton-importer': [
    '#bouton-importer-cochees', '#bouton-importer-tournoi', '#bouton-resultats-tournoi', '#bouton-importer-tournois', '.importer-tournois-prepares', '#bouton-importer-variantes-cochees',
    '#bouton-importer-variantes-my', '#bouton-importer-puzzles-my', '#bouton-importer-tout', '#bouton-importer-ceintures', '#bouton-importer-reglages', '#bouton-importer-profil-ia', '#bouton-importer-profil-kaiga', '#bouton-importer-base-coups',
  ],
};

function mettreLesIconesDesBoutons() {
  for (const [icone, boutons] of Object.entries(BOUTONS_AVEC_ICONE)) {
    for (const bouton of document.querySelectorAll(boutons.join(', '))) bouton.prepend(dessinDeLIcone(document.getElementById(icone)));
  }
}

// Un nom qui change (« Exporter (3) ») : ecrit a cote de l'icone, jamais a sa place.
function ecrireLeNomDuBouton(bouton, nom) {
  const icone = bouton.querySelector(':scope > .dessin-icone');
  bouton.replaceChildren(...(icone ? [icone] : []), nom);
}
