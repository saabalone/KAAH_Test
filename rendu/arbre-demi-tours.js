// Les demi-tours de la Sequence (phase 37, le Grand Abalone) : les coups qu'un
// camp joue d'affilee dans un tour, ecrits ensemble sur une ligne — « 1.a1d4
// -a6d6 b6e6 2.b2e5 c3f6 -c6f6 d6g6 » (saab, 2026-11-29). En Abalone, un
// demi-tour est un seul coup : rendu/arbre-html.js dessine alors exactement la
// Sequence d'avant. Leur longueur ne se calcule pas ici : c'est le nombre de
// coups qui restent au camp au trait dans l'etat d'ou ils partent
// (moteur/partie.js, coupsRestantsAuTrait), aucune regle n'est donc recopiee.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : creerEtiquette et
// texteDuCoup viennent de rendu/arbre-ligne.js, charge avant celui-ci.

// Les demi-tours qui partent de `enfants` (les fils du noeud de chemin
// `cheminParent`, dont l'etat est `etatParent`), chacun une liste de
// { noeud, chemin, freres } du premier coup au dernier. Une branche entre
// deux coups d'un meme camp donne deux demi-tours qui commencent pareil ; un
// demi-tour s'arrete plus tot si la suite n'a pas encore ete jouee, ou si la
// partie a fini au milieu.
function demiToursDepuis(enfants, cheminParent, etatParent) {
  const longueur = etatParent.coupsRestantsAuTrait ?? 1;
  const demiTours = [];
  const prolonger = (debut, freres, cheminDuPere) => {
    freres.forEach((noeud, index) => {
      const suite = [...debut, { noeud, chemin: [...cheminDuPere, index], freres: freres.length }];
      if (suite.length < longueur && noeud.enfants.length > 0) prolonger(suite, noeud.enfants, suite.at(-1).chemin);
      else demiTours.push(suite);
    });
  };
  prolonger([], enfants, cheminParent);
  return demiTours;
}

// Les coups d'un demi-tour a ecrire sur sa ligne : pas ceux deja ecrits sur
// une ligne au-dessus (`dejaMontres`, partage par les demi-tours d'un meme
// point, et complete ici). Le « - » de Blanc devant le premier ecrit seulement.
function coupsAEcrire(demiTour, estNoir, dejaMontres) {
  const nouveaux = demiTour.filter(({ chemin }) => !dejaMontres.has(chemin.join('.')));
  for (const { chemin } of nouveaux) dejaMontres.add(chemin.join('.'));
  return nouveaux.map(({ noeud, chemin, freres }, rang) => ({
    noeud,
    chemin,
    texte: texteDuCoup(noeud, estNoir, freres > 1, rang === 0),
  }));
}

// La colonne « coup » d'une ligne : l'etiquette seule pour un coup (Abalone,
// meme element qu'avant), sinon une etiquette par coup, chacune cliquable.
function creerEtiquettesDuDemiTour(coups, arbre, rappels) {
  if (coups.length === 1) return creerEtiquette(coups[0].noeud, coups[0].chemin, coups[0].texte, arbre, rappels);
  const demiTour = document.createElement('span');
  demiTour.className = 'arbre-demi-tour';
  for (const { noeud, chemin, texte } of coups) demiTour.appendChild(creerEtiquette(noeud, chemin, texte, arbre, rappels));
  return demiTour;
}
