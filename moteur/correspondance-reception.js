// RECEVOIR un code de Correspondance (phase 24) : le jouer dans la partie, reconnaitre un code deja recu, ouvrir une
// partie depuis le premier code (extrait de moteur/correspondance.js, regle des 200 lignes ; le format du code y est decrit).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : lireCodeCorrespondance, auDernierCoupReel et les constantes du code
// (moteur/correspondance.js), l'arbre (moteur/arbre.js), lirePosition, lireCoupNacre (moteur/notation.js,
// moteur/notation-coup.js) viennent de fichiers charges avant celui-ci.

// Applique un code lu (lireCodeCorrespondance) au dernier coup reel de la partie.
// Renvoie { arbre, couleurLocale, coupRecu, propositionDeNulle } ou { erreur }. Synchronisation de KAAWA : avec un coup, le receveur doit etre
// au coup precedent ; sans coup (fin, proposition, config), deja a ce coup-la.
// `couleurLocale` : qui doit jouer maintenant chez le receveur (partie en cours).
function recevoirCode(arbrePartie, code) {
  const arbre = auDernierCoupReel(arbrePartie);
  const attendu = code.coup ? code.numeroDeCoup - 1 : code.numeroDeCoup;
  if (arbre.chemin.length !== attendu) {
    return {
      erreur:
        `Désynchronisation : ce code attend la partie au coup ${attendu}, elle est au coup ${arbre.chemin.length}. ` +
        'Demandez à votre adversaire de renvoyer son dernier code.',
    };
  }
  const noeud = noeudCourant(arbre);
  if (noeud.etat.vainqueur || estStatutDefinitif(noeud.statutFin)) return { erreur: 'Cette partie est déjà terminée.' };

  let suite = arbre;
  if (code.coup) {
    const etat = etatCourant(arbre);
    const plateau = couleursDuPlateau(etat.plateau);
    const coup = lireCoupNacre(plateau, etat.joueurAuTrait, code.coup);
    if (!coup) return { erreur: `Coup ${code.coup} impossible dans cette position.` };
    const resultat = appliquerCoup(etat, coup);
    suite = jouerDansArbre(suite, ecrireCoupNacreSansAmbiguite(plateau, etat.joueurAuTrait, coup), resultat.etat);
    suite = marquerFlecheDernierCoup(suite, suite.chemin, informationFlecheDernierCoup(coup));
    if (resultat.etat.vainqueur) suite = marquerStatutFin(suite, suite.chemin, 'N');
  }
  if (STATUTS_DE_FIN_SANS_COUP.includes(code.statut)) suite = marquerStatutFin(suite, suite.chemin, code.statut);

  return {
    arbre: suite,
    couleurLocale: etatCourant(suite).joueurAuTrait,
    coupRecu: code.coup !== '',
    propositionDeNulle: code.statut === STATUT_PROPOSITION_DE_NULLE,
  };
}

// Le code colle est-il DEJA dans cette partie ? 'mien' : c'est celui que cet
// appareil a lui-meme envoye (colle chez soi au lieu de chez l'adversaire) ;
// 'recu' : celui de l'adversaire, deja applique ; null : a appliquer. Sans cela,
// l'appliquer donnait un message trompeur (saab, les deux camps essayes sur le
// meme appareil : "l'adversaire refuse la nulle", "desynchronisation"). La
// config (premier envoi) dit qui l'a envoyee ; un code court, lui, se
// reconnait a son coup, qui est deja le dernier de la partie.
// `couleurLocale` : la couleur jouee ici ('noir', 'blanc' ou null si inconnue).
function codeDejaDansLaPartie(arbrePartie, code, couleurLocale) {
  const arbre = auDernierCoupReel(arbrePartie);
  if (code.depart) {
    if (code.depart.expediteur === couleurLocale) return 'mien';
    return arbre.chemin.length >= code.numeroDeCoup ? 'recu' : null;
  }
  if (code.coup === '' || arbre.chemin.length !== code.numeroDeCoup || noeudCourant(arbre).coup !== code.coup) return null;
  // Le dernier coup a ete joue par le camp qui n'a plus le trait.
  const auteur = etatCourant(arbre).joueurAuTrait === 'noir' ? 'blanc' : 'noir';
  return auteur === couleurLocale ? 'mien' : 'recu';
}

// Le tout premier code recu (celui qui porte la config) : cree la partie chez le
// receveur, puis y applique le coup eventuel. `correspondance` est ce que le
// receveur gardera ; sa couleur est l'inverse de celle de l'expediteur.
function partieDepuisPremierCode(code) {
  if (!code.depart) return { erreur: 'Ce code ne crée pas de partie : il faut le tout premier code de votre adversaire.' };
  const resultat = recevoirCode(creerArbre(lirePosition(code.depart.position)), code);
  if (resultat.erreur) return resultat;
  const couleurLocale = code.depart.expediteur === 'noir' ? 'blanc' : 'noir';
  return {
    ...resultat,
    couleurLocale,
    correspondance: {
      idPartie: code.idPartie,
      couleurLocale,
      nomNoir: code.depart.nomNoir,
      nomBlanc: code.depart.nomBlanc,
      evenement: code.depart.evenement,
      nomPosition: code.depart.nomPosition,
    },
  };
}
