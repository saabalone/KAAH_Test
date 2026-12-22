// Les boutons ⚙ des boites et des tableaux (saab, 2026-12-21 : « Regarde aussi si d'autres boites peuvent éviter d'aller dans
// Réglages » — « pas que pour export, pour d'autres fonctions ») : chacun ouvre Reglages droit sur ce qui le concerne, par-dessus la
// boite ; en fermant Reglages, on y revient. data-ouvre-reglages (index.html) : les rubriques a ouvrir, la premiere en haut.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

function ouvrirLesReglagesSur(noms) {
  document.getElementById('bouton-reglages').click();
  const dialogue = document.getElementById('dialogue-reglages');
  if (!dialogue.open) return; // grises : une ceinture, un tournoi
  const rubriques = noms.map((nom) => dialogue.querySelector(`details[data-rubrique="${nom}"]`));
  for (const rubrique of rubriques) rubrique.open = true;
  rubriques[0].scrollIntoView({ block: 'start' });
}

function demarrerRaccourcisReglages() {
  for (const bouton of document.querySelectorAll('[data-ouvre-reglages]')) {
    bouton.addEventListener('click', () => ouvrirLesReglagesSur(bouton.dataset.ouvreReglages.split(' ')));
  }
}
