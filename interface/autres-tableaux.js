// Ouvrir un TABLEAU dont l'icone n'est pas dans la colonne (saab, 2026-12-21 : « Si dans la colonne des icones on n'a pas
// mis tous les btn des tableaux, il faudrait pouvoir les ouvrir à partir d'un tableau ouvert ») : les icones de tableau
// decochees dans Choix des icônes (interface/choix-icones.js) se retrouvent, en petit, en tete du premier tableau ouvert —
// sur une ligne qui existe deja, pour ne pas prendre de hauteur. Chacune touche le vrai bouton, meme cache ; orange : son
// tableau est ouvert, la toucher le ferme.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : BOUTONS_DES_PANNEAUX_DE_DROITE (interface/panneaux-rouverts.js),
// dessinDeLIcone, CLASSES_DES_ICONES_A_PART (interface/choix-icones.js) viennent de fichiers charges avant.

// La ligne de tete de chaque tableau, par son bouton.
const TETES_DES_TABLEAUX = {
  'bouton-sequence': '#historique-navigation',
  'bouton-commentaires': '#historique-navigation',
  'bouton-conseils': '#panneau-conseils h2',
  'bouton-solveur-position': '#panneau-solveur-position h2',
  'bouton-occurrences': '#panneau-occurrences h2',
  'bouton-graphique': '#panneau-graphique-groupes h2',
};

function doubleDUneIconeDeTableau(original) {
  const double = document.createElement('button');
  double.type = 'button';
  double.className = 'bouton-autre-tableau';
  double.title = original.querySelector('.libelle-bouton').textContent.trim();
  for (const classe of CLASSES_DES_ICONES_A_PART) if (original.classList.contains(classe)) double.classList.add(classe);
  double.append(dessinDeLIcone(original));
  double.addEventListener('click', () => original.click());
  return double;
}

// Apres le demarrage de la page : les icones choisies et les tableaux branches.
function demarrerAutresTableaux() {
  const originaux = BOUTONS_DES_PANNEAUX_DE_DROITE.map((id) => document.getElementById(id)).filter(Boolean);
  const rangee = document.createElement('span');
  rangee.className = 'autres-tableaux';
  const doubles = new Map(originaux.map((original) => [original, doubleDUneIconeDeTableau(original)]));
  rangee.append(...doubles.values());

  function actualiser() {
    for (const [original, double] of doubles) {
      double.hidden = !original.classList.contains('icone-masquee');
      double.classList.toggle('bouton-actif', original.classList.contains('bouton-actif'));
    }
    const ouvert = originaux.find((original) => original.classList.contains('bouton-actif'));
    if (ouvert) document.querySelector(TETES_DES_TABLEAUX[ouvert.id]).append(rangee);
    else rangee.remove();
  }

  // Un tableau s'ouvre ou se ferme, une icone est cochee ou decochee : dans les deux cas, la classe de son bouton.
  const observateur = new MutationObserver(actualiser);
  for (const original of originaux) observateur.observe(original, { attributes: true, attributeFilter: ['class'] });
  actualiser();
}
