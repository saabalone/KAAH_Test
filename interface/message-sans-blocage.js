// Les MESSAGES pendant une partie en direct (saab, 2026-12-14 : « si je ne clic pas sur OK l'adversaire a "Coupure.." ») : la boite du
// navigateur (window.alert) arrete toute la page tant qu'on n'a pas touche OK, donc aussi les signes de vie
// (interface/direct-veille.js), et l'autre appareil croit a une coupure. Celle-ci dit la meme chose sans rien arreter.
//
// Aussi, hors d'une partie en direct, les reponses du bouton Nouvelle version : la boite du navigateur ne peut ni encadrer un bouton
// nomme, ni mener a l'Aide (saab, 2026-12-31).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : traduire (interface/langue.js), illustrerLesBoutonsCites (interface/boutons-cites.js),
// boutonVersLAide (interface/renvois-aide.js).

// `elements` : { dialogue, messages, fermer }. Renvoie ce qui remplace window.alert.
function demarrerLesMessagesSansBlocage({ dialogue, messages, fermer }) {
  fermer.addEventListener('click', () => dialogue.close());
  let sujetDeLAide = null;
  const versLAide = boutonVersLAide(() => sujetDeLAide);
  dialogue.append(versLAide);
  // `sujetDAide` : ou mene le « ? » ; sans lui, pas de « ? ».
  return (texte, sujetDAide = null) => {
    sujetDeLAide = sujetDAide;
    versLAide.hidden = !sujetDAide;
    // Un message pas encore lu reste au-dessus du suivant.
    if (!dialogue.open) messages.replaceChildren();
    const message = Object.assign(document.createElement('p'), { textContent: traduire(texte) ?? texte });
    illustrerLesBoutonsCites(message);
    messages.append(message);
    dialogue.close(); // rouverte, elle passe devant une boite ouverte entre-temps
    dialogue.showModal();
  };
}
