// Le HANDICAP dans la boite du nom (saab, 2026-12-08 : « Dans Boite nom, ajouter des btn Handicap pour Noir et Blanc, on met un
// compteur de billes éjectées qui seront mis au départ de la partie pour les camps (0 par défaut, max 5) ») : le compteur du camp
// de la boite. Seulement avant le premier coup (saab, meme jour : « Avant le 1er coup seul ») : Valider recommence alors la partie
// sur la position a handicap, comme Same (memes joueurs, machines, pendules), avec le handicap dans le nom de la variante
// (moteur/handicap.js). Apres le premier coup, le compteur est grise : il vaudra pour une partie neuve.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : handicapDuCamp, avecLeHandicap, HANDICAP_MAX (moteur/handicap.js) viennent
// de fichiers charges avant celui-ci.

// `elements` : { dialogue (la boite du nom, son camp dans data-camp), ligne, champ, note, valider, champNom } ; `lecture` : { depart() (la
// position de depart de la partie), nom() (celui de sa variante), coupsJoues(), permis() (faux dans un PZL),
// recommencer(position, nom) }.
function brancherLeHandicapDuNom(elements, lecture) {
  elements.champ.max = HANDICAP_MAX;
  let avant = null; // le handicap du camp a l'ouverture de la boite

  // La boite du nom s'ouvre (interface/noms-joueurs.js, son camp deja pose) : le compteur de ce camp.
  function montrer() {
    const camp = elements.dialogue.dataset.camp;
    elements.ligne.hidden = !lecture.permis();
    if (elements.ligne.hidden || !camp) return;
    avant = handicapDuCamp(lecture.depart(), camp);
    elements.champ.value = avant;
    const joue = lecture.coupsJoues() > 0;
    // Le compteur, et « Retirer des billes » a cote (interface/retrait-billes.js) : avant le 1er coup seulement.
    for (const commande of elements.ligne.querySelectorAll('input, button')) commande.disabled = joue;
    elements.note.hidden = !joue;
  }
  new MutationObserver(() => elements.dialogue.open && montrer()).observe(elements.dialogue, { attributes: true, attributeFilter: ['open'] });

  // Valider (ou Entree) : un handicap change, la partie recommence avec lui.
  function appliquer() {
    if (elements.ligne.hidden || elements.champ.disabled || avant === null) return;
    const voulu = Number(elements.champ.value);
    if (!Number.isFinite(voulu) || voulu === avant) return;
    const { position, nom } = avecLeHandicap(lecture.depart(), lecture.nom(), elements.dialogue.dataset.camp, voulu);
    avant = null;
    lecture.recommencer(position, nom);
  }
  elements.valider.addEventListener('click', appliquer);
  elements.dialogue.addEventListener('keydown', (evenement) => {
    if (evenement.key !== 'Enter') return;
    // Dans le champ du nom, Entree valide deja (interface/noms-joueurs.js) ; dans celui du handicap, comme Valider.
    if (evenement.target === elements.champ) elements.valider.click();
    else if (evenement.target === elements.champNom) appliquer();
  });
}
