// Les MESSAGES pendant une partie en direct (saab, 2026-12-14 : « si je ne clic pas sur OK l'adversaire a "Coupure.." ») : la boite du
// navigateur (window.alert) arrete toute la page tant qu'on n'a pas touche OK, donc aussi les signes de vie
// (interface/direct-veille.js), et l'autre appareil croit a une coupure. Celle-ci dit la meme chose sans rien arreter.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : aucune dependance.

// `elements` : { dialogue, messages, fermer }. Renvoie ce qui remplace window.alert.
function demarrerLesMessagesSansBlocage({ dialogue, messages, fermer }) {
  fermer.addEventListener('click', () => dialogue.close());
  return (texte) => {
    // Un message pas encore lu reste au-dessus du suivant.
    if (!dialogue.open) messages.replaceChildren();
    messages.append(Object.assign(document.createElement('p'), { textContent: texte }));
    dialogue.close(); // rouverte, elle passe devant une boite ouverte entre-temps
    dialogue.showModal();
  };
}
