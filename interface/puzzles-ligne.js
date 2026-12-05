// Une LIGNE de la liste des Puzzles, ses favoris, et l'APERCU du PZL regarde (extrait d'interface/puzzles.js, regle des
// 200 lignes). La boite elle-meme (ses rubriques, l'apercu puis le chargement) reste dans interface/puzzles.js.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : dessinerPlateau, dessinerNoirEnBas, poserBille
// (rendu/plateau-svg.js), dessinerEjectionsApercu (rendu/ejections-apercu.js), depuisNotation, avecLaForme, formeNommee
// (moteur/plateau.js), lirePosition (moteur/notation.js), choisirPermutationPourPuzzle (interface/puzzles-permutations.js),
// colorerLeJeu (interface/jeux-vus.js), decrireObjectif (interface/puzzles-bandeau.js) viennent d'autres fichiers du jeu.

const CLE_FAVORIS_PUZZLES = 'kaah-puzzles-favoris';

function listerPuzzlesFavoris() {
  try {
    const texte = window.localStorage.getItem(CLE_FAVORIS_PUZZLES);
    return texte ? JSON.parse(texte) : [];
  } catch {
    return [];
  }
}

function basculerPuzzleFavori(nom) {
  const favoris = listerPuzzlesFavoris();
  const index = favoris.indexOf(nom);
  if (index === -1) favoris.push(nom);
  else favoris.splice(index, 1);
  try {
    window.localStorage.setItem(CLE_FAVORIS_PUZZLES, JSON.stringify(favoris));
  } catch {
    // Tant pis : jamais de plantage pour un favori qui n'a pas pu
    // s'enregistrer (meme philosophie qu'interface/sauvegarde.js).
  }
}

// Un PZL du Grand Abalone (son champ `plateau`) : sa permutation et son apercu dans sa forme (moteur/plateau.js, avecLaForme).
const dansLaFormeDuPuzzle = (puzzle, faire) => avecLaForme(formeNommee(puzzle.plateau), faire);

// `choix` : { estFavori, regarde (le nom du PZL regarde, ou undefined), vus, surFavori(), surClic() }.
function creerLigneDuPuzzle(puzzle, { estFavori, regarde, vus, surFavori, surClic }) {
  const ligne = document.createElement('div');
  ligne.className = puzzle.nom === regarde ? 'ligne-liste ligne-variante-previsualisee' : 'ligne-liste';

  const boutonFavori = document.createElement('button');
  boutonFavori.type = 'button';
  boutonFavori.className = estFavori ? 'bouton-favori bouton-favori-actif' : 'bouton-favori';
  boutonFavori.textContent = estFavori ? '★' : '☆';
  boutonFavori.title = estFavori ? 'Retirer des favoris' : 'Ajouter aux favoris';
  boutonFavori.addEventListener('click', (evenement) => {
    evenement.stopPropagation(); // ne doit pas aussi previsualiser/charger la ligne
    basculerPuzzleFavori(puzzle.nom);
    surFavori();
  });
  ligne.appendChild(boutonFavori);

  const texte = document.createElement('span');
  texte.className = 'ligne-liste-texte';
  // Le nom complet, score et tours compris (saab, 2026-11-28 : « il manque tous les scores et tours, par ex. Mini_PZL_E_0001,
  // (-5-5)xtr2x1, on le voit seulement au survol mais ce serait mieux directement ») ; l'objectif s'ecrit aussi en clair a cote.
  // "(my) " : le prefixe de KAAWA pour les puzzles crees soi-meme.
  texte.textContent = `${puzzle.my ? '(my) ' : ''}${puzzle.nom}`;
  const { modifieDe } = puzzle.entree;
  texte.title = modifieDe ? `${puzzle.nom}\nModifié de : ${modifieDe}` : puzzle.nom;
  colorerLeJeu(texte, puzzle.nom, regarde, vus);
  ligne.appendChild(texte);

  const objectif = document.createElement('span');
  // Le jaune est ici, pas sur le nom : le nom dit deja s'il est vu (saab, 2026-12-04 : « coloré le texte de droite en jaune »).
  objectif.className = modifieDe ? 'objectif-puzzle puzzle-modifie' : 'objectif-puzzle';
  objectif.textContent = decrireObjectif(puzzle);
  ligne.appendChild(objectif);

  ligne.addEventListener('click', surClic);
  return ligne;
}

// Dessine la position CHOISIE du puzzle (l'orientation tiree au hasard, interface/puzzles-permutations.js) dans le
// <svg> d'apercu, independant du plateau principal — identifiants prefixes pour ne jamais entrer en collision avec ceux
// des vraies billes en jeu.
function dessinerApercuDuPuzzle(svg, puzzle) {
  const position = dansLaFormeDuPuzzle(puzzle, () => lirePosition(choisirPermutationPourPuzzle(puzzle).texteBrut));
  svg.innerHTML = '';
  // Noir en bas, comme la partie que le puzzle ouvrira (rendu/plateau-svg.js, dessinerNoirEnBas).
  dessinerNoirEnBas(() => dansLaFormeDuPuzzle(puzzle, () => {
    dessinerPlateau(svg);
    for (const [notation, bille] of Object.entries(position.plateau)) {
      const { q, r } = depuisNotation(notation);
      poserBille(svg, { id: `apercu-puzzle-${bille.id}`, q, r, couleur: bille.couleur });
    }
    // Utile surtout ici : une position a handicap (CLAUDE.md) demarre deja
    // avec un compteur a 3, 4 ou 5 — sans ces colonnes, l'apercu d'un tel
    // puzzle semblait commencer a zero.
    dessinerEjectionsApercu(svg, position.billesEjecteesNoires, position.billesEjecteesBlanches);
  }));
}
