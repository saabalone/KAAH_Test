// Dialogue "Puzzles" (phase 16) : parcourir les puzzles de KAAWA
// (donnees/kaa-puzzles.js, copie mecanique de KAA_PZL_kaa.json), avec un
// apercu au premier clic sur une ligne et un chargement au second — exactement
// le meme geste que les Variantes (interface/variantes.js), que saab connait
// deja.
//
// DELIBEREMENT UN FICHIER A PART, et non un "selecteur generique" partage
// avec les Variantes (CLAUDE.md : pas d'abstraction prematuree, "du code un
// peu repetitif et evident vaut mieux que du code astucieux et indirect").
// Les deux listes se ressemblent aujourd'hui mais ne disent pas la meme
// chose : un puzzle porte un objectif ("Noir gagne en 3 tours") et l'etat de
// sa solution, une variante un createur. La suite du PLAN les eloignera
// encore (phase 28, le solveur ; les puzzles resolus a marquer).
//
// Permutation aleatoire (phase 16bis, interface/puzzles-permutations.js) :
// l'apercu et le chargement montrent tous deux l'orientation CHOISIE pour ce
// puzzle (choisirPermutationPourPuzzle), jamais forcement celle ecrite dans
// donnees/kaa-puzzles.js — ce fichier-ci n'a pas besoin d'en savoir plus.
//
// Le bandeau d'un PZL en cours de partie est dans interface/puzzles-bandeau.js ; une ligne de la liste, les favoris et
// l'apercu, dans interface/puzzles-ligne.js.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : choisirPermutationPourPuzzle,
// reinitialiserChoixPermutations, brancherCasePermutation (interface/puzzles-permutations.js), lireLesJeuxVus, retenirLeJeuVu
// (interface/jeux-vus.js), rubriquesDesImports (moteur/imports-my.js), typesDuJeu, TYPES_DE_PUZZLE (moteur/entrainement.js),
// listerPuzzlesFavoris, dansLaFormeDuPuzzle, creerLigneDuPuzzle, dessinerApercuDuPuzzle (interface/puzzles-ligne.js)
// viennent tous de fichiers charges avant celui-ci dans index.html.

const RANG_DES_FAVORIS = -1; // avant la premiere rubrique

// `elements` : { bouton, dialogue, liste, apercu, fermer, permutation }. `apercu` est un
// <svg> vide, dedie a l'apercu : les billes ejectees
// (rendu/ejections-apercu.js) s'y dessinent aussi, en 2 colonnes dans son
// coin bas-gauche, comme KAAWA. `puzzles` : le tableau renvoye par
// moteur.lirePuzzles. `surChargement(puzzle)` est appele quand
// l'utilisateur confirme (voir index.html, qui sait demarrer une partie
// neuve sur cette position). `surPrevisualisation(puzzle ou null)` : comme dans
// interface/variantes.js. `permutation` : la case de la permutation aleatoire, qui dit l'etat du PZL regarde,
// a defaut de celui en jeu (`nomDuPuzzleEnJeu()`, null hors PZL ; interface/puzzles-permutations.js). `puzzleEnJeuFini()` : la liste s'ouvre sur le suivant.
function demarrerSelectionPuzzles(elements, puzzles, surChargement, surPrevisualisation, nomDuPuzzleEnJeu, puzzleEnJeuFini = () => false) {
  let previsualise = null;
  let affiches = []; // les PZL de la liste, dans son ordre
  const actualiserCasePermutation = brancherCasePermutation(
    elements.permutation,
    () => previsualise?.nom ?? nomDuPuzzleEnJeu(),
    () => previsualise && afficherApercu(previsualise)
  );
  // Abalone ou Grand Abalone (phase 37, interface/plateau-des-listes.js) : aucun PZL de Grand Abalone pour l'instant.
  const plateau = creerChoixDuPlateau(elements.plateau, () => {
    construireFiltres();
    previsualiser(null);
    rafraichir();
  });
  // Rangee de classement (phase 20ter) : toutes les categories, comptees sur le plateau affiche, meme a 0 (saab, 2026-12-02 : « mets
  // tous les btn de chaque catégories »).
  let filtre;
  function construireFiltres() {
    elements.filtres.replaceChildren();
    const duPlateauAffiche = duPlateau(puzzles, plateau.nom());
    filtre = creerBarreFiltres(
      elements.filtres,
      categoriesComptees(CATEGORIES_PUZZLES, (cle) => filtrerPuzzles(duPlateauAffiche, cle)),
      'kaah-filtre-puzzles',
      () => {
        previsualiser(null);
        rafraichir();
      }
    );
  }
  construireFiltres();

  elements.bouton.addEventListener('click', () => {
    plateau.auPlateauDeLaPartie();
    construireFiltres();
    previsualiser(null);
    // Nouvelle visite de la boite : un nouveau tirage a chaque fois, plutot
    // que de proposer indefiniment la meme orientation deja vue.
    reinitialiserChoixPermutations();
    actualiserCasePermutation();
    rafraichir();
    proposerLeSuivant();
    elements.dialogue.showModal();
    centrerLaLigneChoisie(); // apres showModal : fermee, la boite n'a pas de hauteur
  });

  // Le PZL en jeu, ou celui d'apres s'il est fini (saab, 2026-12-20 : « mettre le focus sur le suivant au lieu de scroller pour en
  // trouver un »). Pas encore « vu » : c'est la boite qui le montre, personne ne l'a touche.
  function proposerLeSuivant() {
    const rang = affiches.findIndex((puzzle) => puzzle.nom === nomDuPuzzleEnJeu());
    if (rang < 0) return;
    previsualiser(affiches[rang + (puzzleEnJeuFini() ? 1 : 0)] ?? affiches[rang], false);
    rafraichir();
  }

  // La position CHOISIE pour ce puzzle (l'orientation tiree au hasard, ou
  // celle du fichier si l'interrupteur est desactive) : celle que l'apercu
  // dessine, et celle que le chargement doit reellement utiliser — jamais
  // deux choix differents pour le meme puzzle (interface/puzzles-permutations.js).
  function puzzleAJouer(puzzle) {
    return { ...puzzle, texteBrut: dansLaFormeDuPuzzle(puzzle, () => choisirPermutationPourPuzzle(puzzle).texteBrut) };
  }

  function previsualiser(puzzle, touche = true) {
    previsualise = puzzle;
    if (puzzle) {
      if (touche) retenirLeJeuVu(puzzle.nom);
      afficherApercu(puzzle);
    } else elements.apercu.innerHTML = '';
    actualiserCasePermutation();
    surPrevisualisation(puzzle);
  }

  elements.fermer.addEventListener('click', () => elements.dialogue.close());

  // Cliquer l'APERCU vaut confirmation, comme dans les Variantes (idee de
  // saab) : c'est ce qu'on regarde au moment de decider.
  elements.apercu.addEventListener('click', () => {
    if (!previsualise) return;
    surChargement(puzzleAJouer(previsualise));
    elements.dialogue.close();
  });

  function rafraichir() {
    elements.liste.innerHTML = '';
    const favoris = listerPuzzlesFavoris();
    const vus = lireLesJeuxVus();
    // Les rubriques des ceintures, Mini ou non et ses tours (saab, 2026-12-04 : « Tu peux mettre aussi les rubriques dans la boîte
    // PZL » ; moteur/entrainement.js, TYPES_DE_PUZZLE) ; ceux en « Vrac », entre eux, se rangent aussi par leurs tours.
    const entreVrac = CATEGORIES_A_PART.includes(filtre.cle());
    const duFiltre = filtrerPuzzles(duPlateau(puzzles, plateau.nom()), filtre.cle());
    // « My » : une rubrique par import (saab, 2026-12-04 : « classe les par import »), et les tours dans chacune.
    const imports = filtre.cle() === 'my' ? rubriquesDesImports(duFiltre.map((puzzle) => puzzle.entree)) : null;
    const rangDuType = (puzzle) => {
      const [type] = typesDuJeu('pzl', entreVrac ? { ...puzzle, categorie: null } : puzzle);
      return TYPES_DE_PUZZLE.findIndex(({ cle }) => cle === type);
    };
    const rangDe = (puzzle) => {
      if (favoris.includes(puzzle.nom)) return RANG_DES_FAVORIS;
      return imports ? imports.indexOf(puzzle.entree.importDe) : rangDuType(puzzle);
    };
    const titreDuRang = (leRang) => {
      if (leRang === RANG_DES_FAVORIS) return 'Favoris';
      return imports ? (imports[leRang] ?? 'Sans import noté') : TYPES_DE_PUZZLE[leRang].libelle;
    };
    // Les favoris d'abord, puis les rubriques, et dans chacune l'ordre du fichier — qui n'est PAS
    // alphabetique comme pour les variantes, et c'est voulu : les puzzles y
    // sont ranges du plus facile au plus difficile.
    const triees = [...duFiltre].sort((premier, second) => rangDe(premier) - rangDe(second) || rangDuType(premier) - rangDuType(second));
    affiches = triees;
    let rang = null;
    for (const puzzle of triees) {
      if (rangDe(puzzle) !== rang) {
        rang = rangDe(puzzle);
        const titre = document.createElement('div');
        titre.className = 'titre-type-jeux';
        titre.textContent = `${titreDuRang(rang)} (${triees.filter((autre) => rangDe(autre) === rang).length})`;
        elements.liste.appendChild(titre);
      }
      elements.liste.appendChild(creerLigne(puzzle, favoris.includes(puzzle.nom), vus));
    }
    afficherCompteDansTitre(elements.dialogue.querySelector('h2'), triees);
    garderLaLigneChoisieEnVue();
  }

  // Meme raison et meme methode que dans interface/variantes.js : la liste
  // est reconstruite a chaque clic, et la ligne qu'on vient de choisir doit
  // rester sous les yeux pour pouvoir la confirmer. Defilement calcule a la
  // main sur la liste, jamais `scrollIntoView`.
  function garderLaLigneChoisieEnVue() {
    const ligne = elements.liste.querySelector('.ligne-variante-previsualisee');
    if (!ligne) return;
    const cadreListe = elements.liste.getBoundingClientRect();
    const cadreLigne = ligne.getBoundingClientRect();
    if (cadreLigne.top < cadreListe.top) {
      elements.liste.scrollTop -= cadreListe.top - cadreLigne.top;
    } else if (cadreLigne.bottom > cadreListe.bottom) {
      elements.liste.scrollTop += cadreLigne.bottom - cadreListe.bottom;
    }
  }

  // A l'ouverture. Par offsetTop : getBoundingClientRect serait faux pendant que la boite arrive a l'ecran (son animation).
  function centrerLaLigneChoisie() {
    const ligne = elements.liste.querySelector('.ligne-variante-previsualisee');
    if (!ligne) return;
    const haut = ligne.offsetTop - (ligne.offsetParent === elements.liste ? 0 : elements.liste.offsetTop);
    elements.liste.scrollTop = haut - (elements.liste.clientHeight - ligne.offsetHeight) / 2;
  }

  function creerLigne(puzzle, estFavori, vus) {
    return creerLigneDuPuzzle(puzzle, {
      estFavori,
      regarde: previsualise?.nom,
      vus,
      surFavori: rafraichir,
      surClic: () => {
        if (previsualise === puzzle) {
          surChargement(puzzleAJouer(puzzle));
          elements.dialogue.close();
          return;
        }
        previsualiser(puzzle);
        rafraichir(); // remet en evidence la ligne previsualisee
      },
    });
  }

  function afficherApercu(puzzle) {
    dessinerApercuDuPuzzle(elements.apercu, puzzle);
  }
}
