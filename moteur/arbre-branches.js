// Supprimer et REMONTER une branche de l'arbre des coups (extrait de moteur/arbre.js, regle des 200 lignes ; l'arbre lui-meme,
// ses noeuds et ses chemins, y sont decrits). Pur et immuable, comme moteur/arbre.js.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : noeudA, remplacerNoeud, cheminsEgaux (moteur/arbre.js),
// lignePrincipaleLibre (moteur/nom-partie.js) viennent d'autres fichiers du moteur, appeles seulement a l'usage.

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
