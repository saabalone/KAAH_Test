// Fermer une boite en cliquant en dehors (demande de saab), pour TOUTES les
// boites de KAAH d'un coup — chacune garde aussi son bouton de fermeture.
//
// Un clic dehors fait exactement ce que fait Echap : il leve l'evenement
// `cancel` du <dialog>, puis le ferme. Les boites qui reagissent deja a leur
// fermeture (confirmation : rien n'est confirme ; mode des pendules : vaut
// Annuler) se comportent donc comme avec Echap, sans rien changer chez elles.
//
// Sur un <dialog> ouvert par showModal(), un clic sur le fond (::backdrop) arrive
// sur le <dialog> lui-meme : on le reconnait a ce qu'il tombe HORS du cadre de
// la boite. Il faut aussi que le geste ait COMMENCE dehors : sinon glisser la
// boite Reglages (interface/deplacable.js), ou selectionner un texte en
// relachant hors de la boite, la fermerait par surprise.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

function estHorsDuCadre(dialogue, evenement) {
  if (evenement.target !== dialogue) return false;
  const cadre = dialogue.getBoundingClientRect();
  return (
    evenement.clientX < cadre.left ||
    evenement.clientX > cadre.right ||
    evenement.clientY < cadre.top ||
    evenement.clientY > cadre.bottom
  );
}

// Le clavier d'un telephone ouvert (interface/clavier-ecran.js) : toucher dehors, ou le bouton Retour, le range seulement, la
// boite reste (saab, 2026-12-05 : « si je supprime le clavier, la boite est bien visible mais se ferme tout de suite »).
const clavierOuvert = () => document.body.classList.contains('clavier-ouvert');
function rangerLeClavier() {
  document.activeElement?.blur();
}

function fermerLesBoitesParClicExterieur() {
  for (const dialogue of document.querySelectorAll('dialog')) {
    let commenceDehors = false;
    let clavierAuDebut = false;
    dialogue.addEventListener('pointerdown', (evenement) => {
      commenceDehors = estHorsDuCadre(dialogue, evenement);
      clavierAuDebut = clavierOuvert();
    });
    dialogue.addEventListener('click', (evenement) => {
      if (!commenceDehors || !estHorsDuCadre(dialogue, evenement) || !dialogue.open) return;
      commenceDehors = false;
      if (clavierAuDebut) return rangerLeClavier();
      if (dialogue.dispatchEvent(new Event('cancel', { cancelable: true }))) dialogue.close();
    });
    dialogue.addEventListener('cancel', (evenement) => {
      if (!clavierOuvert()) return;
      evenement.preventDefault();
      rangerLeClavier();
    });
  }
}
