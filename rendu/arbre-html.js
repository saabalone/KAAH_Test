// Dessine l'arbre des coups dans la barre laterale « Sequence » (Phase 11,
// affinee pour ressembler d'avantage a KAAWA — kaa_tab_manager_ClO_Co.py,
// setup_sequence_tab / _render_tree_recursive). Pure fonction de rendu :
// ne decide jamais elle-meme de naviguer, de replier une branche ou de
// supprimer un noeud, se contente d'appeler les fonctions qu'on lui donne
// quand l'utilisateur clique. Les morceaux d'une ligne (etiquette, boutons,
// suffixes) sont construits par rendu/arbre-ligne.js ; ce fichier-ci ne
// fait que parcourir l'arbre et les assembler dans le bon ordre.
//
// Mise en page calquee sur KAAWA, avec un alignement strict en colonnes
// (signale par saab) : `.arbre-lignes` est une grille CSS a 10 colonnes
// fixes (repli, numero, coup, suffixes, suppression — deux fois, pour Noir
// puis Blanc). CHAQUE ligne fournit exactement ces 10 elements, meme
// quand un cote n'a rien a montrer (voir ajouterSegment) : c'est ce qui
// garantit que les colonnes restent alignees d'une ligne a l'autre —
// plutot que de les omettre, ce qui decalait tout (corrige dans cette
// meme phase).
//   - PAS d'indentation qui grandit avec la profondeur (un premier essai
//     imbriquait un niveau par tour, ce qui finissait par sortir de
//     l'ecran) : toutes les lignes commencent au meme bord gauche, la
//     profondeur ne se lit que dans le numero de tour ; une branche se
//     distingue par sa couleur et une icone (●/○) ;
//   - chaque camp a son PROPRE repli : celui de Noir masque toutes ses
//     reponses blanches (et tout ce qui suit), celui d'une reponse
//     blanche ne masque que SA propre suite ;
//   - le numero de tour ne s'affiche qu'une fois par ligne : sur Noir
//     quand il est present, sur Blanc SEULEMENT quand la ligne commence
//     directement par une reponse blanche (une deuxieme branche au meme
//     tour, Noir n'y est pas repete) ;
//   - le prefixe "-" devant un coup blanc, le suffixe d'ejection/fin de
//     partie et la date de creation d'une feuille (voir `datesParChemin`)
//     partagent tous la meme colonne "suffixes", geree par
//     rendu/arbre-ligne.js.
//
// Contrairement au plateau (rendu/plateau-svg.js, qui ne doit JAMAIS se
// redessiner par innerHTML — voir CLAUDE.md), reconstruire cette petite
// grille en entier a chaque appel ne pose aucun probleme : rien n'y est
// anime, et aucune identite DOM n'a besoin de survivre d'un rendu a
// l'autre.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : creerEtiquette,
// creerEtiquetteVide, creerBoutonSupprimer, creerBoutonRepli, creerNumero,
// creerSuffixes, creerSuffixesVide et texteDuCoup viennent de
// rendu/arbre-ligne.js ; nomsDesMachines, resultatDeLaMachine, campDeLaMachine,
// gardeDansLeResume et estUneBrancheDeBranche de moteur/resume-sequence.js,
// cheminsEgaux de moteur/arbre.js — tous charges avant celui-ci dans index.html.

// `arbre` : voir moteur/arbre.js. `cheminsReplies` : un Set de chemins
// (chaque chemin encode en texte, ex. "0.1") dont la branche ne doit pas
// s'afficher. `datesParChemin` : Map chemin-texte -> date deja formatee,
// pour les feuilles dont on connait l'instant de creation (voir
// interface/saisie.js). `rappels` : { surClicNoeud(chemin),
// surClicRepli(cle), surClicSupprimer(chemin) }. `options` (saab, 2026-11-10) :
// { resume : seulement les lignes qui portent un nom de machine, un debut de
// branche, une fin ou le coup regarde, et sous chacune les noms colores par le
// resultat de la machine (moteur/resume-sequence.js) ; masquerBrDeBr : sans les
// branches ouvertes a l'interieur d'une branche }.
function dessinerArbre(conteneur, arbre, cheminsReplies, datesParChemin, rappels, options = {}) {
  const grille = document.createElement('div');
  grille.className = 'arbre-lignes';
  // Le tour en cours de dessin est au bout ; il rend la main (yield) quand sa suite doit se dessiner avant le reste de ses branches.
  // Une partie de centaines de tours ferait deborder une fonction qui s'appelle elle-meme a chaque tour.
  const toursEnCours = [dessinerTour(grille, arbre.racine.enfants, arbre.racine.etat, [], 1, arbre, cheminsReplies, datesParChemin, rappels, options)];
  while (toursEnCours.length > 0) {
    const { value: suite, done: fini } = toursEnCours.at(-1).next();
    if (fini) toursEnCours.pop();
    else toursEnCours.push(suite);
  }
  conteneur.replaceChildren(grille);
}

// La date d'un noeud, seulement s'il s'agit d'une feuille (aucun enfant) :
// jamais sur un coup qui a une suite, pour ne pas laisser croire qu'une
// branche entiere partage une seule date.
function dateDuNoeud(noeud, chemin, datesParChemin) {
  return noeud.enfants.length === 0 ? datesParChemin.get(chemin.join('.')) ?? '' : '';
}

// Ajoute les 5 elements d'UN camp (repli, numero, coup, suffixes,
// suppression) a la grille. `info` est `null` quand ce camp n'a rien a
// montrer sur cette ligne (le cote Blanc d'une ligne qui n'a encore aucune
// reponse, ou le cote Noir d'une deuxieme reponse blanche au meme tour) :
// on reserve alors la meme largeur avec des elements vides/invisibles,
// jamais en les omettant (voir l'en-tete du fichier).
function ajouterSegment(conteneur, info, arbre, rappels, datesParChemin) {
  if (!info) {
    conteneur.appendChild(creerBoutonRepli(null, false, false, rappels));
    conteneur.appendChild(creerNumero(''));
    conteneur.appendChild(creerEtiquetteVide());
    conteneur.appendChild(creerSuffixesVide());
    conteneur.appendChild(creerBoutonSupprimer(null, arbre, rappels));
    return;
  }

  const { cheminRepli, aDesEnfantsPourRepli, replie, numeroTexte, coups, noeud, chemin, etatParent } = info;
  conteneur.appendChild(creerBoutonRepli(cheminRepli, aDesEnfantsPourRepli, replie, rappels));
  conteneur.appendChild(creerNumero(numeroTexte));
  conteneur.appendChild(creerEtiquettesDuDemiTour(coups, arbre, rappels));
  conteneur.appendChild(creerSuffixes(noeud, etatParent, dateDuNoeud(noeud, chemin, datesParChemin)));
  conteneur.appendChild(creerBoutonSupprimer(chemin, arbre, rappels));
}

// Le resume (options.resume) : sous une ligne, les noms de machines de ses
// coups, chacun dans la couleur de son resultat dans la suite
// (moteur/resume-sequence.js) — vert gagne, rouge perd, bleu nulle, violet des
// fins differentes selon les branches. `coups` : [{ noeud, chemin }].
const LIBELLES_RESULTAT_MACHINE = { gagne: 'gagne', perd: 'perd', nulle: 'nulle', mixte: 'des fins différentes selon les branches' };
// Les noms colores des machines de `coups` dans un element `balise` de classe `classe`, ou null s'il n'y en a aucun —
// partage avec les Commentaires (rendu/commentaires-html.js).
function creerNomsDesMachines(arbre, coups, balise, classe) {
  const noms = coups.flatMap(({ noeud, chemin }) => nomsDesMachines(noeud.commentaire).map((nom) => ({ nom, noeud, chemin })));
  if (noms.length === 0) return null;
  const bloc = document.createElement(balise);
  bloc.className = classe;
  for (const { nom, noeud, chemin } of noms) {
    const resultat = resultatDeLaMachine(noeud, campDeLaMachine(arbre, chemin, nom));
    const span = document.createElement('span');
    span.className = `resume-ia resume-ia-${resultat ?? 'inconnu'}`;
    span.textContent = nom;
    span.title = resultat ? `${nom} : ${LIBELLES_RESULTAT_MACHINE[resultat]}` : `${nom} : pas encore de fin`;
    bloc.appendChild(span);
  }
  return bloc;
}
function ajouterNomsDesMachines(conteneur, arbre, coups) {
  const bloc = creerNomsDesMachines(arbre, coups, 'div', 'arbre-resume-ia');
  if (bloc) conteneur.appendChild(bloc);
}

// Dessine un tour complet : chaque demi-tour NOIR partant de `enfantsNoirs`
// (plusieurs s'il y a une branche a ce point), avec, pour chacun, son ou ses
// demi-tours BLANCS sur la meme ligne (ou une ligne chacun s'il y en a
// plusieurs). Rend ensuite le tour suivant a dessiner. Un demi-tour : les coups d'un
// camp dans un tour (rendu/arbre-demi-tours.js) — un seul en Abalone, ou la
// Sequence reste donc celle d'avant ; 2 au Grand Abalone.
// `etatParentDesNoirs` sert a detecter une ejection sur le coup noir
// lui-meme (voir rendu/arbre-ligne.js, suffixeEjection). En resume, une
// ligne sans rien a garder n'est pas dessinee, mais sa suite l'est ; un coup
// replie l'est toujours (son triangle reste a portee).
function* dessinerTour(conteneur, enfantsNoirs, etatParentDesNoirs, cheminParent, numeroTour, arbre, cheminsReplies, datesParChemin, rappels, options) {
  // Commentes seulement (options.commentes, saab 2026-12-09) : un coup du demi-tour a un commentaire, ou c'est le coup regarde.
  const commente = (demiTour, chemin) => demiTour.some(({ noeud }) => noeud.commentaire?.trim()) || cheminsEgaux(chemin, arbre.chemin);
  const garde = (demiTour, freres, chemin, replie) =>
    replie || ((!options.resume || gardeDansLeResume(demiTour.at(-1).noeud, freres, chemin, arbre.chemin)) && (!options.commentes || commente(demiTour, chemin)));
  const dejaMontres = new Set(); // les coups noirs deja ecrits, quand deux demi-tours commencent par le meme
  for (const demiTourNoir of demiToursDepuis(enfantsNoirs, cheminParent, etatParentDesNoirs)) {
    const dernierNoir = demiTourNoir.at(-1);
    const { noeud: noeudNoir, chemin: cheminNoir } = dernierNoir;
    if (options.masquerBrDeBr && estUneBrancheDeBranche(cheminNoir)) continue;
    const cleNoir = cheminNoir.join('.');
    const enfantsBlancs = noeudNoir.enfants;
    // Le repli de Noir masque TOUTES ses reponses blanches (et tout ce
    // qui suit) : independant du repli de chaque reponse blanche, qui ne
    // masque que sa propre suite (voir plus bas).
    const replieNoir = enfantsBlancs.length > 0 && cheminsReplies.has(cleNoir);
    const gardeNoir = garde(demiTourNoir, dernierNoir.freres, cheminNoir, replieNoir);
    const segmentNoir = {
      cheminRepli: cleNoir,
      aDesEnfantsPourRepli: enfantsBlancs.length > 0,
      replie: replieNoir,
      numeroTexte: numeroTour,
      coups: coupsAEcrire(demiTourNoir, true, dejaMontres),
      noeud: noeudNoir,
      chemin: cheminNoir,
      etatParent: etatParentDesNoirs,
    };

    // Une feuille, ou Noir replie : la ligne n'a que Noir.
    if (enfantsBlancs.length === 0 || replieNoir) {
      if (!gardeNoir) continue;
      ajouterSegment(conteneur, segmentNoir, arbre, rappels, datesParChemin);
      ajouterSegment(conteneur, null, arbre, rappels, datesParChemin);
      if (options.resume) ajouterNomsDesMachines(conteneur, arbre, demiTourNoir);
      continue;
    }

    const blancsMontres = new Set();
    for (const [indexBlanc, demiTourBlanc] of demiToursDepuis(enfantsBlancs, cheminNoir, noeudNoir.etat).entries()) {
      const { noeud: noeudBlanc, chemin: cheminBlanc, freres } = demiTourBlanc.at(-1);
      if (options.masquerBrDeBr && estUneBrancheDeBranche(cheminBlanc)) continue;
      const replieeBlanc = noeudBlanc.enfants.length > 0 && cheminsReplies.has(cheminBlanc.join('.'));
      const noirSurLaLigne = indexBlanc === 0;

      if (garde(demiTourBlanc, freres, cheminBlanc, replieeBlanc) || (noirSurLaLigne && gardeNoir)) {
        ajouterSegment(conteneur, noirSurLaLigne ? segmentNoir : null, arbre, rappels, datesParChemin);
        ajouterSegment(
          conteneur,
          {
            cheminRepli: cheminBlanc.join('.'),
            aDesEnfantsPourRepli: noeudBlanc.enfants.length > 0,
            replie: replieeBlanc,
            // Le numero n'est repete sur Blanc QUE quand Noir n'est pas
            // affiche sur cette ligne (une deuxieme branche au meme tour) —
            // sinon Noir l'a deja montre juste a cote (voir l'en-tete du
            // fichier).
            numeroTexte: noirSurLaLigne ? '' : numeroTour,
            coups: coupsAEcrire(demiTourBlanc, false, blancsMontres),
            noeud: noeudBlanc,
            chemin: cheminBlanc,
            etatParent: noeudNoir.etat,
          },
          arbre,
          rappels,
          datesParChemin
        );
        if (options.resume) ajouterNomsDesMachines(conteneur, arbre, [...(noirSurLaLigne ? demiTourNoir : []), ...demiTourBlanc]);
      }

      if (!replieeBlanc && noeudBlanc.enfants.length > 0) {
        yield dessinerTour(conteneur, noeudBlanc.enfants, noeudBlanc.etat, cheminBlanc, numeroTour + 1, arbre, cheminsReplies, datesParChemin, rappels, options);
      }
    }
  }
}
