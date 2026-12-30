// Arbre des coups joues (Phase 11). Rejouer un coup depuis un noeud passe
// cree une branche (un nouvel enfant) au lieu d'ecraser le futur, comme le
// fait vraiment KAAWA (champ "Tree" de ses fichiers de sauvegarde — voir
// game_my/Br_2608172039...json pour un exemple avec de vraies branches).
// Remplace moteur/historique.js (phase 9), dont la version lineaire ne
// pouvait pas representer ça — voir PLAN.md, note ⚑ apres la phase 10.
//
// Un noeud : { etat, coup, enfants, estOrigine }. `coup` est le texte du
// coup qui a mene a ce noeud (n'importe quel texte suffit pour l'arbre
// lui-meme, interface/saisie.js y met le coup Nacre — voir
// moteur/notation.js). Le noeud racine a `coup: null` (il represente la
// position de depart, pas un coup).
//
// `estOrigine` distingue la partie REELLEMENT jouee (comme le `is_origin`
// de KAAWA) d'une branche d'exploration : vrai seulement pour un coup joue
// alors qu'on etait deja au bout de la ligne d'origine (voir
// `cheminOrigine` ci-dessous). Rejouer un coup DIFFERENT depuis un noeud
// passe (apres etre revenu en arriere) cree donc toujours une branche
// d'exploration, jamais de l'origine — meme si c'est la premiere branche
// jouee a cet endroit.
//
// Le noeud courant est designe par un `chemin` : la suite des index
// d'enfant a suivre depuis la racine (chemin vide = a la racine). Le
// `cheminOrigine` de l'arbre suit, lui, le bout le plus profond de la
// ligne reellement jouee — il n'avance que quand un coup est joue
// EXACTEMENT a ce bout, et ne recule jamais tout seul en naviguant dans le
// passe (seule une suppression peut le faire reculer, voir
// `supprimerBranche`).
//
// Le "chemin principal" de KAAWA (son champ is_origin, au sens de
// l'affichage — premier enfant de chaque noeud) reste toujours le premier
// enfant : creer une branche ajoute donc toujours le nouvel enfant a la
// FIN de la liste, jamais au debut, pour ne jamais le deranger.
//
// Pur et immuable comme le reste du moteur : chaque fonction renvoie un
// nouvel arbre, sans jamais modifier celui qu'on lui passe. Une structure
// imbriquee ne peut pas se recopier avec un simple `[...tableau]` comme
// l'ancien historique lineaire : remplacerNoeud() ci-dessous ne recree que
// les noeuds sur le chemin concerne, les autres branches restent les memes
// objets (partage structurel).
//
// Supprimer et remonter une branche : moteur/arbre-branches.js ; ce qu'on marque sur un noeud (fin de partie, pendules,
// commentaire, tours) : moteur/arbre-marques.js.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : ce fichier n'utilise rien d'un autre.

function creerArbre(etatDepart) {
  return { racine: { etat: etatDepart, coup: null, enfants: [] }, chemin: [], cheminOrigine: [], nullesRefusees: [] };
}

function cheminsEgaux(cheminA, cheminB) {
  return cheminA.length === cheminB.length && cheminA.every((valeur, index) => valeur === cheminB[index]);
}

// Le noeud designe par `chemin`, quel qu'il soit (pas seulement le noeud
// courant — utilise par la barre laterale, qui affiche tout l'arbre).
function noeudA(arbre, chemin) {
  let noeud = arbre.racine;
  for (const index of chemin) noeud = noeud.enfants[index];
  return noeud;
}

function noeudCourant(arbre) {
  return noeudA(arbre, arbre.chemin);
}

function etatCourant(arbre) {
  return noeudCourant(arbre).etat;
}

// Reconstruit l'arbre en appliquant `transformation` au noeud designe par
// `chemin`, sans jamais modifier `noeud` ni ses descendants hors chemin.
// Une boucle : une partie de centaines de tours ferait deborder une fonction qui
// s'appelle elle-meme a chaque coup (tests/partie-tres-longue.test.js).
function remplacerNoeud(noeud, chemin, transformation) {
  const lignee = [noeud];
  for (const index of chemin) lignee.push(lignee[lignee.length - 1].enfants[index]);
  let remplacant = transformation(lignee[chemin.length]);
  for (let profondeur = chemin.length - 1; profondeur >= 0; profondeur--) {
    const enfants = [...lignee[profondeur].enfants];
    enfants[chemin[profondeur]] = remplacant;
    remplacant = { ...lignee[profondeur], enfants };
  }
  return remplacant;
}

// Rejoue `coup` (deja applique par appliquerCoup, donnant `nouvelEtat`)
// depuis le noeud courant. Si ce texte de coup a deja ete joue a cet
// endroit, on navigue simplement vers la branche existante au lieu d'en
// creer une deuxieme identique (comportement de KAAWA).
function jouerDansArbre(arbre, coup, nouvelEtat) {
  const noeud = noeudCourant(arbre);
  const indexExistant = noeud.enfants.findIndex((enfant) => enfant.coup === coup);
  if (indexExistant !== -1) {
    return { ...arbre, chemin: [...arbre.chemin, indexExistant] };
  }

  // On n'etend l'origine que si on jouait deja a son bout : revenir en
  // arriere puis jouer AUTRE CHOSE cree une branche d'exploration, meme
  // si c'est la toute premiere fois qu'on s'ecarte a cet endroit.
  const auBoutDeLOrigine = cheminsEgaux(arbre.chemin, arbre.cheminOrigine);
  const nouveauNoeud = { etat: nouvelEtat, coup, enfants: [], estOrigine: auBoutDeLOrigine };
  const nouvelIndex = noeud.enfants.length;
  const nouveauChemin = [...arbre.chemin, nouvelIndex];

  const racine = remplacerNoeud(arbre.racine, arbre.chemin, (n) => ({
    ...n,
    enfants: [...n.enfants, nouveauNoeud],
  }));
  // `{ ...arbre, ... }` et non un objet reconstruit a la main : un champ
  // qui ne serait pas explicitement recopie ICI disparaitrait a chaque
  // coup qui cree un noeud — exactement le bug trouve sur `nullesRefusees`
  // (phase 17, moteur/nulle.js) : une position refusee "revenait" des le
  // coup suivant, l'ancien code de cette fonction ne recopiant que
  // racine/chemin/cheminOrigine. Le spread rend cet oubli impossible pour
  // tout champ futur.
  return {
    ...arbre,
    racine,
    chemin: nouveauChemin,
    cheminOrigine: auBoutDeLOrigine ? nouveauChemin : arbre.cheminOrigine,
  };
}

function reculerDansArbre(arbre) {
  if (arbre.chemin.length === 0) return arbre;
  return { ...arbre, chemin: arbre.chemin.slice(0, -1) };
}

// Avance vers le premier enfant (le chemin principal, cf. is_origin de
// KAAWA) du noeud courant, s'il en a un.
function avancerDansArbre(arbre) {
  if (noeudCourant(arbre).enfants.length === 0) return arbre;
  return { ...arbre, chemin: [...arbre.chemin, 0] };
}

// Avance vers l'enfant `index` (n'importe lequel, pas seulement le premier)
// du noeud courant. Sert au choix d'embranchement (voir
// avancerJusquauProchainChoix ci-dessous et interface/saisie.js) : une fois
// que l'utilisateur a choisi UNE branche parmi plusieurs, on y avance
// exactement comme avancerDansArbre le ferait pour un enfant unique. Ne
// fait rien si `index` ne designe aucun enfant (garde defensive, comme
// avancerDansArbre sans enfant).
function avancerVersEnfant(arbre, index) {
  if (index < 0 || index >= noeudCourant(arbre).enfants.length) return arbre;
  return { ...arbre, chemin: [...arbre.chemin, index] };
}

function allerALaRacine(arbre) {
  return { ...arbre, chemin: [] };
}

// Saute directement a un chemin quelconque de l'arbre (utilise par la barre
// laterale, phase 11 : cliquer n'importe quel noeud y navigue directement,
// pas seulement un pas avant ou arriere). Le chemin est suppose valide
// (obtenu en parcourant ce meme arbre, voir rendu/arbre-html.js).
function allerAuNoeud(arbre, chemin) {
  return { ...arbre, chemin };
}

// Suit le chemin principal (premier enfant a chaque noeud) depuis la
// racine jusqu'a une feuille.
function allerAuBoutDuCheminPrincipal(arbre) {
  const chemin = [];
  let noeud = arbre.racine;
  while (noeud.enfants.length > 0) {
    chemin.push(0);
    noeud = noeud.enfants[0];
  }
  return { ...arbre, chemin };
}

// Avance depuis le noeud courant tant que le chemin est SANS AMBIGUITE (un
// seul enfant), et s'arrete des qu'un embranchement se presente (plusieurs
// enfants) ou qu'une feuille est atteinte — sans jamais choisir a la place
// de l'utilisateur. Calque sur action_end_to_Nacre de KAAWA ("avance a la
// fin, s'arrete a chaque bifurcation avec popup, puis continue") : c'est a
// l'appelant (interface/saisie.js) de proposer le choix des qu'il trouve
// plusieurs enfants sur le noeud renvoye, puis de rappeler cette fonction
// depuis avancerVersEnfant pour continuer plus loin s'il y a d'autres
// embranchements ensuite. Ne fait rien si on est deja sur un embranchement
// ou une feuille.
function avancerJusquauProchainChoix(arbre) {
  let chemin = arbre.chemin;
  while (noeudA(arbre, chemin).enfants.length === 1) {
    chemin = [...chemin, 0];
  }
  return { ...arbre, chemin };
}
