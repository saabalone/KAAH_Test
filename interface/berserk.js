// Les boutons Berserk (dessin : rendu/bouton-berserk.js ; regle : moteur/berserk.js) : montres a une pendule qui decompte,
// oranges en Berserk. Jamais pour une machine. En tournoi, plus rien ne change apres le premier coup du joueur : grises
// s'il ne l'a pas pris (saab, 2026-12-12 : « ensuite grisé si pas activé, par contre en partie libre on pourrait
// l'activer qd on veut »). Pris, il ne s'annule plus une fois la partie commencee.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : berserkPossible, peutChangerLeBerserk (moteur/berserk.js), estEnBerserk
// (moteur/pendules.js) viennent de fichiers charges avant.

// `partie` : { obtenirArbre, pendules (interface/pendules.js), auBoutDeLaPartie(), surChangement(), demanderConfirmation
// (interface/confirmation.js) }.
function demarrerLesBoutonsBerserk(svg, partie) {
  let estUneMachine = () => false;
  const aSaPlace = (camp) => !estUneMachine(camp) && berserkPossible(partie.pendules.penduleDeLaPartie(), camp);
  const peutChanger = (camp) =>
    partie.auBoutDeLaPartie() && aSaPlace(camp) && peutChangerLeBerserk(partie.pendules.penduleDeLaPartie(), partie.obtenirArbre(), camp, document.body.classList.contains('mode-tournoi'));

  function actualiser() {
    for (const bouton of svg.querySelectorAll('.bouton-berserk')) {
      const { camp } = bouton.dataset;
      const actif = estEnBerserk(partie.pendules.penduleDeLaPartie(), camp);
      const changeable = peutChanger(camp);
      bouton.classList.toggle('bouton-berserk-cache', !actif && !aSaPlace(camp));
      bouton.classList.toggle('bouton-berserk-actif', actif);
      bouton.classList.toggle('bouton-berserk-fige', !changeable);
    }
  }

  function basculer(camp) {
    partie.pendules.basculerBerserk(camp);
    actualiser();
    partie.surChangement();
  }

  svg.addEventListener('click', (evenement) => {
    const camp = evenement.target.closest('.bouton-berserk')?.dataset.camp;
    if (!camp || !peutChanger(camp)) return;
    // Partie commencee, il est definitif : on confirme (saab, 2026-12-12 : « en cas de fausse manœuvre durant une partie
    // [...] ça peut arriver surtout sur tél »). Avant, un second toucher l'annule.
    if (partie.obtenirArbre().cheminOrigine.length === 0) return basculer(camp);
    partie.demanderConfirmation(
      `Berserk pour ${camp === 'noir' ? 'Noir' : 'Blanc'} ? La moitié de son temps en moins, et plus de bonus, jusqu'à la fin de la partie. C'est définitif.`,
      // La pendule tourne pendant la question : la partie a pu finir au temps.
      () => peutChanger(camp) && basculer(camp),
      'Berserk',
      { titre: 'Garde son temps et ses bonus' },
      { titreConfirmer: 'Prend le Berserk : on ne pourra plus l’annuler', versLeHaut: svg.querySelector(`#nom-${camp}`).classList.contains('nom-joueur-en-haut') }
    );
  });

  return {
    actualiser,
    definirMachines(predicat) {
      estUneMachine = predicat;
      actualiser();
    },
  };
}
