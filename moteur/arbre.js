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
// Pas d'import ni d'export (voir moteur/plateau.js) : formeDuPlateau
// (moteur/plateau.js), pour compter les tours, vient d'un fichier charge avant.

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
function remplacerNoeud(noeud, chemin, transformation) {
  if (chemin.length === 0) return transformation(noeud);
  const [index, ...reste] = chemin;
  const enfants = noeud.enfants.map((enfant, i) =>
    i === index ? remplacerNoeud(enfant, reste, transformation) : enfant
  );
  return { ...noeud, enfants };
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

// Le noeud designe par `chemin` peut-il etre supprime ? Une branche
// d'exploration (estOrigine faux) se supprime toujours ; la ligne
// REELLEMENT jouee (estOrigine vrai) ne peut perdre que son propre bout
// actuel — le droit a l'erreur sur le tout dernier coup vraiment joue,
// jamais un coup plus ancien deja depasse. Regle calquee sur
// action_annule_move de KAAWA (sa securite « le droit a l'erreur est
// epuise pour ce tour »).
// Une partie Test (moteur/nom-partie.js, lignePrincipaleLibre ; saab, 2026-10-30 : « seulement sur ce type, pouvoir
// supprimer la Br principale car parfois je fais une erreur de copie ») : tout coup de la ligne jouee se supprime.
function peutSupprimerNoeud(arbre, chemin) {
  if (chemin.length === 0) return false; // jamais la position de depart
  if (arbre.lignePrincipaleLibre) return true;
  if (!noeudA(arbre, chemin).estOrigine) return true;
  return cheminsEgaux(chemin, arbre.cheminOrigine);
}

// Le noeud designe par `chemin` peut-il "remonter" (echanger sa place avec
// son frere immediatement precedent) ? Calque sur le bouton "Remonter" du
// popup "Controle de Branche" de KAAWA (kaa_app_ClO_Co.py) : toujours
// possible, SAUF le cas precis ou ce remontee deloguerait l'origine (la
// ligne REELLEMENT jouee) de sa place de premier enfant — elle doit
// toujours rester affichee en premier, meme si saab reordonne le reste.
// Une partie Test (voir peutSupprimerNoeud) : comme les fichiers ANALYSE de KAAWA, rien n'est protege — la
// branche passe au-dessus de la ligne jouee et devient la partie (voir remonterNoeud).
function peutRemonterNoeud(arbre, chemin) {
  if (chemin.length === 0) return false; // la racine n'a pas de frere
  const index = chemin[chemin.length - 1];
  if (index === 0) return false; // rien au-dessus pour echanger
  if (arbre.lignePrincipaleLibre) return true;
  return !remonteAuDessusDeLOrigine(arbre, chemin);
}

function remonteAuDessusDeLOrigine(arbre, chemin) {
  return chemin[chemin.length - 1] === 1 && noeudA(arbre, chemin.slice(0, -1)).enfants[0].estOrigine;
}

// La ligne jouee passe a une autre branche (saab, 2026-10-30 : une partie recopiee dont la vraie suite est partie
// en branche apres une erreur de copie) : le noeud et ses premiers enfants jusqu'au bout en deviennent, l'ancienne
// ligne n'en est plus.
function sansOrigine(noeud) {
  return { ...noeud, estOrigine: false, enfants: noeud.enfants.map(sansOrigine) };
}
function enOrigine(noeud) {
  return { ...noeud, estOrigine: true, enfants: noeud.enfants.map((enfant, index) => (index === 0 ? enOrigine(enfant) : enfant)) };
}
function cheminJusquAuBout(noeud, chemin) {
  return noeud.enfants.length === 0 ? chemin : cheminJusquAuBout(noeud.enfants[0], [...chemin, 0]);
}

// Echange deux enfants adjacents (`indexA`/`indexB`) du noeud designe par
// `chemin`. Ne verifie AUCUNE securite elle-meme (voir `peutRemonterNoeud`) :
// comme `appliquerCoup` fait confiance a `coupsDepuis`, c'est a l'appelant
// de ne demander cet echange que pour un index autorise.
function remonterNoeud(arbre, chemin) {
  const index = chemin[chemin.length - 1];
  const cheminParent = chemin.slice(0, -1);
  if (remonteAuDessusDeLOrigine(arbre, chemin)) {
    const racine = remplacerNoeud(arbre.racine, cheminParent, (noeud) => ({
      ...noeud,
      enfants: [enOrigine(noeud.enfants[1]), sansOrigine(noeud.enfants[0]), ...noeud.enfants.slice(2)],
    }));
    const cheminOrigine = cheminJusquAuBout(noeudA({ racine }, [...cheminParent, 0]), [...cheminParent, 0]);
    return { ...arbre, racine, chemin: echangerIndexDansChemin(arbre.chemin, cheminParent, index, index - 1), cheminOrigine };
  }
  const racine = remplacerNoeud(arbre.racine, cheminParent, (noeud) => {
    const enfants = [...noeud.enfants];
    [enfants[index - 1], enfants[index]] = [enfants[index], enfants[index - 1]];
    return { ...noeud, enfants };
  });
  // `chemin`/`cheminOrigine` : meme raisonnement que
  // `ajusterCheminApresSuppression`, mais un ECHANGE plutot qu'un decalage —
  // seuls les deux index concernes bougent, tous les autres restent
  // inchanges (contrairement a une suppression, qui decale tout ce qui suit).
  return {
    ...arbre,
    racine,
    chemin: echangerIndexDansChemin(arbre.chemin, cheminParent, index, index - 1),
    cheminOrigine: echangerIndexDansChemin(arbre.cheminOrigine, cheminParent, index, index - 1),
  };
}

function echangerIndexDansChemin(chemin, cheminParent, indexA, indexB) {
  const profondeur = cheminParent.length;
  if (chemin.length <= profondeur) return chemin; // ne descend pas jusque-la : rien a ajuster
  for (let i = 0; i < profondeur; i++) {
    if (chemin[i] !== cheminParent[i]) return chemin; // branche differente : rien a ajuster
  }
  const indexActuel = chemin[profondeur];
  if (indexActuel === indexA) return [...cheminParent, indexB, ...chemin.slice(profondeur + 1)];
  if (indexActuel === indexB) return [...cheminParent, indexA, ...chemin.slice(profondeur + 1)];
  return chemin;
}

// Le noeud courant, apres suppression, reste le meme noeud logique s'il
// n'a pas ete supprime lui-meme : comme retirer un enfant decale les index
// des enfants suivants (filter comble le trou), il faut ajuster `chemin`
// en consequence pour continuer a designer le meme noeud. Sert aussi bien
// pour `chemin` que pour `cheminOrigine` : si l'origine perd son propre
// bout, elle recule d'un cran vers son parent, exactement comme le ferait
// `chemin` dans le meme cas.
function ajusterCheminApresSuppression(chemin, cheminParent, indexSupprime) {
  const profondeur = cheminParent.length;
  if (chemin.length <= profondeur) return chemin; // ne descend pas jusque-la : rien a ajuster
  for (let i = 0; i < profondeur; i++) {
    if (chemin[i] !== cheminParent[i]) return chemin; // branche differente : rien a ajuster
  }

  const indexActuel = chemin[profondeur];
  if (indexActuel === indexSupprime) return cheminParent; // etait dans la branche supprimee : on remonte
  const indexAjuste = indexActuel > indexSupprime ? indexActuel - 1 : indexActuel;
  return [...cheminParent, indexAjuste, ...chemin.slice(profondeur + 1)];
}

// Marque le noeud designe par `chemin` d'un code de fin de partie — "N"
// (normal, 6 ejections), "T" (temps ecoule) ou "D" (nulle acceptee, phase
// 17) — comme le champ `term_status` de KAAWA. Purement informatif pour
// l'affichage (voir rendu/arbre-ligne.js) : ne change ni `etat` ni la
// suite de l'arbre. NE COUVRE PAS l'echec d'un puzzle (phase 16, code "M"
// chez KAAWA) : la encore contrairement a KAAWA, KAAH ne le stocke nulle
// part — un puzzle rate se RECALCULE a chaque affichage depuis la position
// et les coups joues (moteur.etatDuPuzzle), rien a memoriser sur le noeud
// lui-meme (voir index.html, definirPositionSansSuite).
function marquerStatutFin(arbre, chemin, statut) {
  const racine = remplacerNoeud(arbre.racine, chemin, (noeud) => ({ ...noeud, statutFin: statut }));
  return { ...arbre, racine };
}

// Ce statut de fin interdit-il tout coup de plus sur ce noeud ? Oui pour une
// nulle acceptee ("D") et un abandon ("R") : la partie est finie d'un commun
// accord ou par renoncement. Non pour un temps ecoule ("T", on peut encore
// analyser) ; la victoire par ejections ("N") est deja definitive par
// `etat.vainqueur`, pas par ce statut.
function estStatutDefinitif(statut) {
  return statut === 'D' || statut === 'R';
}

// « Fin de partie : Options » (phase 20bis) est-elle disponible ? Regle de KAAWA
// (show_end_options) : quand la partie est TERMINEE sur le noeud regarde (6
// ejections, temps ecoule, nulle ou abandon) ET que ce noeud est le noeud FINAL de
// la sequence d'ORIGINE. Elargie par saab (2026-10-02 : « un Nulle entre IA et pas
// d'Option ») : aussi toute fin au BOUT d'une ligne — une branche (Relancer), ou
// la suite jouee apres un temps ecoule. Jamais en cours de partie ni un coup plus tot.
function optionsDeFinDisponibles(arbre) {
  const noeud = noeudCourant(arbre);
  const finie = Boolean(noeud.etat.vainqueur) || ['N', 'T', 'D', 'R'].includes(noeud.statutFin);
  if (!finie) return false;
  const fin = finDeLaPartie(arbre);
  return (fin !== null && cheminsEgaux(arbre.chemin, fin)) || noeud.enfants.length === 0;
}

// Le chemin du noeud ou la partie REELLE s'est terminee, ou null si elle est en
// cours : la PREMIERE fin de la ligne reellement jouee. Apres un temps ecoule
// (T, qui laisse jouer), la suite prolonge cette ligne en chrono, mais la
// partie reste finie a ce T — titre, Term et Winner du fichier (saab,
// 2026-09-30). Une fin sur une branche n'est jamais celle de la partie.
function finDeLaPartie(arbre) {
  let noeud = arbre.racine;
  // Le temps peut s'ecouler avant le premier coup : le T est alors sur la racine.
  if (noeud.statutFin) return [];
  for (let profondeur = 0; profondeur < arbre.cheminOrigine.length; profondeur++) {
    noeud = noeud.enfants[arbre.cheminOrigine[profondeur]];
    if (noeud.statutFin || noeud.etat?.vainqueur) return arbre.cheminOrigine.slice(0, profondeur + 1);
  }
  return null;
}

// Associe un instantane des pendules (voir interface/pendules.js) au
// noeud designe par `chemin`, sans toucher a son etat ni au reste de
// l'arbre. KAAWA fait la meme chose (`p1_time`/`p2_time` par noeud de son
// Tree) : naviguer dans l'historique doit reafficher le temps TEL QU'IL
// ETAIT a ce moment-la, pas un temps qui continuerait de s'ecouler
// pendant qu'on regarde ailleurs. `instantane` est une donnee opaque pour
// ce fichier — moteur/pendules.js seul en connait la forme.
function marquerPendulesSnapshot(arbre, chemin, instantane) {
  const racine = remplacerNoeud(arbre.racine, chemin, (noeud) => ({ ...noeud, pendulesSnapshot: instantane }));
  return { ...arbre, racine };
}

// Supprime le noeud designe par `chemin`, et donc tous ses descendants. On
// ne supprime jamais la racine (chemin vide) : elle represente la position
// de depart, pas un coup joue. N'applique aucune regle de securite elle-
// meme (voir `peutSupprimerNoeud`) : comme `appliquerCoup` fait confiance
// a `coupsDepuis`, c'est a l'appelant de ne demander une suppression que
// pour un noeud autorise.
// Une partie Test (voir peutSupprimerNoeud ; saab, 2026-11-03 : « si je supprime la Br principale, la Br qui est juste
// devrait passer en Br principale, alors que là, la Br reste au lieu de fusionner et le titre reste en Br ») : un coup de
// la ligne jouee supprime, sa premiere voisine devient la ligne jouee, jusqu'a son bout (comme remonterNoeud).
function supprimerBranche(arbre, chemin) {
  if (chemin.length === 0) return arbre;

  const cheminParent = chemin.slice(0, -1);
  const indexASupprimer = chemin[chemin.length - 1];
  const voisineReprendLaLigne = arbre.lignePrincipaleLibre && noeudA(arbre, chemin).estOrigine && noeudA(arbre, cheminParent).enfants.length > 1;
  const racine = remplacerNoeud(arbre.racine, cheminParent, (n) => {
    const enfants = n.enfants.filter((_, i) => i !== indexASupprimer);
    return { ...n, enfants: voisineReprendLaLigne ? [enOrigine(enfants[0]), ...enfants.slice(1)] : enfants };
  });
  const cheminDeLaVoisine = [...cheminParent, 0];
  // `{ ...arbre, ... }` : voir jouerDansArbre plus haut, meme raison
  // (ne jamais reconstruire l'objet a la main, sous peine d'y oublier un
  // champ). "Annuler" un coup ne doit JAMAIS effacer `nullesRefusees` —
  // une position refusee le reste, meme si le coup qui l'a fait apparaitre
  // est ensuite annule et rejoue.
  return {
    ...arbre,
    racine,
    chemin: ajusterCheminApresSuppression(arbre.chemin, cheminParent, indexASupprimer),
    cheminOrigine: voisineReprendLaLigne
      ? cheminJusquAuBout(noeudA({ racine }, cheminDeLaVoisine), cheminDeLaVoisine)
      : ajusterCheminApresSuppression(arbre.cheminOrigine, cheminParent, indexASupprimer),
  };
}

// Retient qu'une proposition de nulle par repetition a ete REFUSEE pour
// `position` (le texte compresse exact — phase 17, moteur/nulle.js).
// Vit sur L'ARBRE ENTIER, pas sur un noeud precis (contrairement a
// `statutFin`/`pendulesSnapshot`) : une position refusee ne doit plus
// jamais reproposer, meme si elle revient plus tard par un AUTRE chemin,
// meme apres avoir annule le coup qui l'a fait apparaitre puis rejoue la
// meme chose (signale par saab : suivre le NOEUD plutot que la POSITION
// laissait la question revenir des le coup suivant). Persiste dans la
// sauvegarde comme le reste de l'arbre (voir moteur/sauvegarde.js).
function refuserNulle(arbre, position) {
  if (arbre.nullesRefusees.includes(position)) return arbre; // deja present, rien a dupliquer
  return { ...arbre, nullesRefusees: [...arbre.nullesRefusees, position] };
}

// Attache la fleche du dernier coup (phase 19bis) au noeud designe par
// `chemin` — `info` vient de moteur.informationFlecheDernierCoup, jamais
// recalculee ici. Meme moule que marquerStatutFin/marquerPendulesSnapshot :
// un noeud precis, jamais une variable globale, pour que naviguer dans
// l'historique affiche toujours la fleche du coup qui a MENE a ce noeud, et
// jamais celle d'un autre. La racine (avant le tout premier coup) n'en
// recoit jamais : elle ne represente aucun coup a fleche.
function marquerFlecheDernierCoup(arbre, chemin, info) {
  const racine = remplacerNoeud(arbre.racine, chemin, (noeud) => ({ ...noeud, flecheDernierCoup: info }));
  return { ...arbre, racine };
}

// Attache au noeud d'un coup de la machine ce qu'elle en a pense (phase 32,
// saab : le tableau de reflexion) — { source, profondeur, evaluation, noeuds,
// duree, sequence }, venu de moteur/ia.js ; purement informatif, comme un
// commentaire, et garde dans le fichier (moteur/sauvegarde.js, champ `ia`)
// pour se relire en rejouant la partie.
function marquerReflexionIA(arbre, chemin, reflexion) {
  const racine = remplacerNoeud(arbre.racine, chemin, (noeud) => ({ ...noeud, reflexionIA: reflexion }));
  return { ...arbre, racine };
}

// Attache un commentaire au noeud designe par `chemin` (phase 18) — le
// champ `comment` de KAAWA, un texte libre par coup, ecrase a chaque appel
// (jamais fusionne ni complete). Meme moule que `marquerStatutFin` : ne
// change ni `etat` ni le reste de l'arbre, purement informatif pour
// l'affichage (voir interface/commentaires.js) et persiste dans la
// sauvegarde comme lui (voir moteur/sauvegarde.js).
function marquerCommentaire(arbre, chemin, texte) {
  const racine = remplacerNoeud(arbre.racine, chemin, (noeud) => ({ ...noeud, commentaire: texte }));
  return { ...arbre, racine };
}

// Le nom du profil qui joue, en commentaire de son coup, en partie Test (saab, 2026-11-08 : « pour voir qui jouait comme j'ai
// changé de KAI, il faudrait mettre en commentaire sur sa 1ère Br le nom du profil qui joue, ajouter une autre ligne si un coup
// est joué par plusieurs profils »). `commentaire` : celui du coup ; `machine` : le nom de celle qui le joue ; `precedente` : celle
// qui a joue le coup precedent du meme camp sur la ligne (null : un humain, ou aucun) ; `dejaLa` : celle dont le coup garde la
// reflexion (le coup existait deja : celle qui l'a joue la premiere). Renvoie le commentaire a poser, ou null s'il ne change pas.
// Le chemin du coup precedent du MEME CAMP sur la ligne de `chemin`, ou null s'il n'en a pas joue avant. En Abalone, 2 coups
// avant ; au Grand Abalone, ou chaque camp joue 2 coups par tour, celui juste avant (son 2e coup) ou 3 coups avant (son 1er) —
// saab, 2026-12-02 : le nom de KAIGA revenait a chaque coup dans les Commentaires. Le camp d'un coup : celui au trait avant lui.
function cheminDuCoupPrecedentDuMemeCamp(arbre, chemin) {
  const campDuCoup = (longueur) => noeudA(arbre, chemin.slice(0, longueur - 1)).etat.joueurAuTrait;
  const camp = campDuCoup(chemin.length);
  for (let longueur = chemin.length - 1; longueur >= 1; longueur--) {
    if (campDuCoup(longueur) === camp) return chemin.slice(0, longueur);
  }
  return null;
}

function commentaireDuProfil(commentaire, machine, precedente, dejaLa) {
  if (commentaire.split('\n').includes(machine)) return null;
  if (precedente === machine && dejaLa === machine) return null;
  return commentaire ? `${commentaire}\n${machine}` : machine;
}

// Numero de tour a partir du nombre de coups deja joues depuis la racine —
// meme formule que KAAWA (display_turn = (history_index+1)//2, jamais sous
// 1). Vit ICI, et pas dans l'interface qui l'affiche : c'est une regle de
// comptage des coups, et la regle de fin des puzzles s'en sert aussi
// (moteur/puzzles.js) — elle ne doit surtout pas etre ecrite a deux
// endroits (CLAUDE.md).
//
// Grand Abalone (saab, 2026-11-29 : « Noir commence et joue un coup, puis
// Blanc joue 2 coups et ensuite chaque camp joue 2 coups ») : le tour 1 compte
// les coups 1 a 3, puis chaque tour 4 coups (2 de Noir, 2 de Blanc).
function numeroDeTour(nombreDeCoupsJoues) {
  const forme = formeDuPlateau();
  if (forme.coupsParTour === 1) return Math.max(1, Math.floor((nombreDeCoupsJoues + 1) / 2));
  const coupsDUnTour = 2 * forme.coupsParTour;
  const decalage = forme.coupsParTour - forme.coupsAuPremierTour;
  return Math.max(1, Math.floor((nombreDeCoupsJoues - 1 + decalage) / coupsDUnTour) + 1);
}

// Le camp qui joue le coup numero `rang` (1 : le premier coup de la partie).
// Noir joue toujours le premier coup (CLAUDE.md) ; en Abalone, les camps
// alternent a chaque coup.
// La place du coup numero `rang` dans le demi-tour de son camp : 1 pour son
// premier coup, 2 pour le second au Grand Abalone ; toujours 1 en Abalone.
// C'est le nombre de coups qu'Annuler peut retirer juste apres lui (saab,
// 2026-11-29 : « Annuler doit pouvoir retirer le 1er coup si on n'a pas joué
// le 2eme, et on peut retirer le 2eme et aussi si on veut retirer le 1er, puis
// on bloque comme d'habitude »).
function rangDansLeDemiTour(rang) {
  let place = 1;
  while (rang - place >= 1 && campDuCoup(rang - place) === campDuCoup(rang)) place++;
  return place;
}

function campDuCoup(rang) {
  const forme = formeDuPlateau();
  const decalage = forme.coupsParTour - forme.coupsAuPremierTour;
  const rangDansLeTour = (rang - 1 + decalage) % (2 * forme.coupsParTour);
  return rangDansLeTour < forme.coupsParTour ? 'noir' : 'blanc';
}
