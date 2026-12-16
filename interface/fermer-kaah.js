// Le bouton « Fermer KAAH » de la colonne de gauche (saab, 2026-12-16 : « il n'y a pas un btn pour fermer KAAH ? »).
// La partie est deja enregistree a chaque coup : fermer ne perd rien, d'ou une seule question.

// Le navigateur refuse parfois, sans rien dire, qu'une page se ferme elle-meme (onglet ordinaire) :
// passe ce delai, la page est toujours la, elle explique quoi faire.
const DELAI_AVANT_D_EXPLIQUER_MS = 500;

function brancherFermerKAAH(bouton) {
  bouton.addEventListener('click', () => {
    if (!window.confirm('Fermer KAAH ? La partie est déjà enregistrée.')) return;
    window.top.close();
    setTimeout(() => {
      window.alert('Ce navigateur ne laisse pas KAAH se fermer tout seul : fermez sa fenêtre ou son onglet.');
    }, DELAI_AVANT_D_EXPLIQUER_MS);
  });
}
