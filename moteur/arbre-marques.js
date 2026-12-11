// Ce que l'on MARQUE sur un noeud de l'arbre des coups (extrait de moteur/arbre.js, regle des 200 lignes) : la fin de partie
// et ses options, l'instantane des pendules, la fleche du dernier coup, la reflexion de la machine, le commentaire ; et le
// numero de tour d'un coup. Pur et immuable, comme moteur/arbre.js.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : noeudA, noeudCourant, remplacerNoeud, cheminsEgaux (moteur/arbre.js), formeDuPlateau
// (moteur/plateau.js) viennent d'autres fichiers du moteur, appeles seulement a l'usage.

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
// `etat.vainqueur`, pas par ce statut. Le forfait d'un tournoi ("F", saab 2026-12-11 : « Il faut aussi proposer Forfait
// dans une partie de tournoi ») : la partie ne se joue pas ; KAAWA lit tout statut autre que "_" comme une fin, et le
// fichier nomme le gagnant (Winner).
const STATUT_FORFAIT = 'F';
function estStatutDefinitif(statut) {
  return statut === 'D' || statut === 'R' || statut === STATUT_FORFAIT;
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

// Le petit 1 ou 2 du Tour sur le plateau (saab, 2026-12-09 : « pour savoir sur quel coup on est en train de jouer ») : la
// place du coup numero `rang` dans son demi-tour, quand ce demi-tour a plusieurs coups ; null en Abalone et pour un coup
// seul (Noir au premier tour du Grand Abalone).
function coupDuTourAMontrer(rang) {
  const seul = rangDansLeDemiTour(rang) === 1 && campDuCoup(rang + 1) !== campDuCoup(rang);
  return seul ? null : rangDansLeDemiTour(rang);
}

function campDuCoup(rang) {
  const forme = formeDuPlateau();
  const decalage = forme.coupsParTour - forme.coupsAuPremierTour;
  const rangDansLeTour = (rang - 1 + decalage) % (2 * forme.coupsParTour);
  return rangDansLeTour < forme.coupsParTour ? 'noir' : 'blanc';
}
