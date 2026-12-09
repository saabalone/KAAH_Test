// RETIRER DES BILLES au depart (saab, 2026-12-08 : « un autre btn qui permet d'enlever des billes du plateau » ; « penser à mettre
// Annuler si on se trompe de bille ») : « Retirer des billes », dans la boite du nom a cote du Handicap (interface/handicap-nom.js),
// ferme la boite ; on touche alors sur le plateau les billes a retirer (de l'un ou l'autre camp), retouchee une bille revient.
// Terminer recommence la partie sans elles, comme le Handicap, et les compte ejectees si la case est cochee (par defaut : saab, meme
// jour, « mettre une coche par défaut pour éjecter en m tps qu'on enlève ») ; Annuler laisse tout comme avant. Le nom de la variante dit les
// billes posees (moteur/handicap.js, sansLesBilles). Avant le 1er coup seulement.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : sansLesBilles (moteur/handicap.js) vient d'un fichier charge avant celui-ci.

// `elements` : { svg, bouton, dialogue (la boite du nom), barre, terminer, annuler, ejecter (la case : les compter ejectees) } ; `lecture` : celle du Handicap
// (interface/handicap-nom.js) : { depart(), nom(), coupsJoues(), recommencer(position, nom) }.
function brancherLeRetraitDesBilles(elements, lecture) {
  const retirees = new Set(); // les cases des billes touchees
  let actif = false;

  function sortir() {
    actif = false;
    for (const bille of elements.svg.querySelectorAll('.bille-a-retirer')) bille.classList.remove('bille-a-retirer');
    retirees.clear();
    elements.barre.hidden = true;
    document.body.classList.remove('retrait-billes');
  }

  elements.bouton.addEventListener('click', () => {
    elements.dialogue.close();
    actif = true;
    elements.ejecter.checked = true;
    elements.barre.hidden = false;
    document.body.classList.add('retrait-billes');
  });

  // Pendant le retrait, le plateau ne sert qu'a lui : aucun coup ne part (avant interface/saisie.js, phase de capture).
  elements.svg.addEventListener(
    'click',
    (evenement) => {
      if (!actif) return;
      evenement.stopPropagation();
      const bille = evenement.target.closest('.bille[data-notation]');
      if (!bille) return;
      const notation = bille.dataset.notation;
      if (retirees.has(notation)) retirees.delete(notation);
      else retirees.add(notation);
      bille.classList.toggle('bille-a-retirer', retirees.has(notation));
    },
    true
  );

  elements.terminer.addEventListener('click', () => {
    const cases = [...retirees];
    sortir();
    // Une machine a pu jouer le 1er coup entre-temps : le depart n'est plus a changer.
    if (cases.length === 0 || lecture.coupsJoues() > 0) return;
    const { position, nom } = sansLesBilles(lecture.depart(), lecture.nom(), cases, { ejectees: elements.ejecter.checked });
    lecture.recommencer(position, nom);
  });
  elements.annuler.addEventListener('click', sortir);
}
