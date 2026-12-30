// Donnees KAAWA -> arbre KAAH : RELIRE un fichier de partie (extrait de moteur/sauvegarde.js, regle des 200 lignes ; le
// format, ses champs et les decisions prises sur eux y sont decrits). PHASE DELICATE, comme l'ecriture : un fichier de KAAWA
// s'ouvre dans KAAH, et reciproquement.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : lirePosition (moteur/notation.js), creerArbre, jouerDansArbre, noeudA,
// cheminsEgaux, remplacerNoeud (moteur/arbre.js), marquerStatutFin, marquerPendulesSnapshot, marquerCommentaire,
// marquerReflexionIA, marquerFlecheDernierCoup (moteur/arbre-marques.js), lireCoupNacre, coupsDesignesPar (moteur/notation.js),
// appliquerCoup (moteur/partie.js), FORME_ABALONE, formeNommee, avecLaForme (moteur/plateau.js), informationFlecheDernierCoup
// (moteur/fleche-dernier-coup.js), reglagesPendulesDuFichier (moteur/sauvegarde.js) viennent d'autres fichiers du moteur.

// Le chemin `CheminRegarde` d'une partie d'essai, s'il mene bien a un noeud
// de l'arbre relu ; sinon null.
function cheminRegardeValide(arbre, chemin) {
  if (!Array.isArray(chemin)) return null;
  let noeud = arbre.racine;
  for (const index of chemin) {
    noeud = Number.isInteger(index) ? noeud.enfants[index] : undefined;
    if (!noeud) return null;
  }
  return chemin;
}

// Remplace `estOrigine` sur le noeud designe (l'origine vient du fichier
// lui-meme, `is_origin` : jouerDansArbre la deduirait autrement de l'ordre
// de rejeu, correct dans l'immense majorite des cas mais pas garanti si
// un fichier a ete modifie a la main).
function fixerOrigine(arbre, chemin, estOrigine) {
  const racine = remplacerNoeud(arbre.racine, chemin, (noeud) => ({ ...noeud, estOrigine }));
  return { ...arbre, racine };
}

// La ligne reellement jouee du fichier jusqu'a la FIN DE LA PARTIE (premier
// `term_status`), jamais au-dela : c'est elle que compte le titre (tours,
// moteur/nom-partie.js), meme quand la suite a ete jouee apres un temps ecoule.
function cheminPartieDuFichier(donneesRacine) {
  const chemin = [];
  let noeud = donneesRacine;
  for (;;) {
    if (noeud.term_status && noeud.term_status !== '_') return chemin;
    const index = (noeud.children ?? []).findIndex((enfant) => enfant.is_origin);
    if (index === -1) return chemin;
    chemin.push(index);
    noeud = noeud.children[index];
  }
}

// Le chemin qui suit `is_origin` a chaque etage, depuis la racine —
// PAS force au premier enfant : rien ne garantit qu'un fichier range
// toujours l'origine en premiere position (voir fixerOrigine).
function cheminOrigineDuFichier(donneesRacine) {
  const chemin = [];
  let noeud = donneesRacine;
  for (;;) {
    const index = (noeud.children ?? []).findIndex((enfant) => enfant.is_origin);
    if (index === -1) return chemin;
    chemin.push(index);
    noeud = noeud.children[index];
  }
}

// Un texte Nacre peut designer deux coups (le plus petit groupe gagne, voir
// moteur/notation.js) : KAAWA, et KAAH avant ecrireCoupNacreSansAmbiguite,
// ecrivent ainsi "d3c1" un glissement a 3 billes que la relecture donne a 2.
// KAAWA ne relit jamais ce texte : il reprend la position `pos` enregistree
// avec le coup. C'est donc elle qui tranche ici entre les coups possibles —
// sans jamais remplacer le rejeu par le moteur.
function lireCoupDuFichier(etatParent, texte, positionEnregistree) {
  const plateau = couleursDuPlateau(etatParent.plateau);
  const coup = lireCoupNacre(plateau, etatParent.joueurAuTrait, texte);
  if (!coup || typeof positionEnregistree !== 'string') return coup;

  const donneLaPosition = (candidat) => ecrirePosition(appliquerCoup(etatParent, candidat).etat) === positionEnregistree;
  if (donneLaPosition(coup)) return coup;
  return coupsDesignesPar(plateau, etatParent.joueurAuTrait, texte).find(donneLaPosition) ?? coup;
}

// Rejoue tous les coups d'un fichier (`enfantsDonnees`, donnees KAAWA) depuis
// la racine, dans l'ordre ou une branche finit avant la suivante : chaque
// coup passe par le moteur (lireCoupNacre + appliquerCoup), exactement
// comme le ferait un vrai joueur — jamais de position ou de compteur
// d'ejection lus directement dans le fichier, pour ne jamais dupliquer de
// regle de jeu (voir CLAUDE.md).
function rejouerEnfants(arbre, enfantsDonnees) {
  // Le prochain coup a rejouer est au bout.
  const aRejouer = enfantsDonnees.map((enfantDonnees) => ({ chemin: [], enfantDonnees })).reverse();
  while (aRejouer.length > 0) {
    const { chemin, enfantDonnees } = aRejouer.pop();
    arbre = { ...arbre, chemin };
    const etatParent = etatCourant(arbre);
    const coup = lireCoupDuFichier(etatParent, enfantDonnees.nacre, enfantDonnees.pos);
    if (!coup) throw new Error(`Coup illisible dans le fichier : "${enfantDonnees.nacre}"`);

    const resultat = appliquerCoup(etatParent, coup);
    const texte = ecrireCoupNacreSansAmbiguite(couleursDuPlateau(etatParent.plateau), etatParent.joueurAuTrait, coup);
    arbre = jouerDansArbre(arbre, texte, resultat.etat);
    const cheminEnfant = arbre.chemin;

    // Ses marques se posent sur lui seul, puis il reprend sa place en une fois : refaire toute la lignee a chaque marque prenait de
    // longues secondes sur une partie de centaines de tours.
    let seul = { racine: noeudA(arbre, cheminEnfant) };
    seul = fixerOrigine(seul, [], Boolean(enfantDonnees.is_origin));
    // Phase 19bis : jamais lue dans le fichier, voir l'en-tete du fichier.
    seul = marquerFlecheDernierCoup(seul, [], informationFlecheDernierCoup(coup));

    if (typeof enfantDonnees.p1_time === 'number') {
      // Voir l'en-tete du fichier pour un vrai fichier KAAWA (sans clock_mode ni time).
      const mode = enfantDonnees.clock_mode ?? (enfantDonnees.is_origin ? 'pendule' : 'chrono');
      const tempsDuJoueur = etatParent.joueurAuTrait === 'noir' ? enfantDonnees.p1_time : enfantDonnees.p2_time;
      seul = marquerPendulesSnapshot(seul, [], {
        tempsNoir: enfantDonnees.p1_time,
        tempsBlanc: enfantDonnees.p2_time,
        mode,
        dureeDernierCoup: typeof enfantDonnees.time === 'number' ? enfantDonnees.time : mode === 'chrono' ? tempsDuJoueur : 0,
      });
    }

    // Phase 18 : un commentaire non vide seulement — jamais ecraser un
    // noeud par une chaine vide qui ne veut rien dire de plus que son
    // absence (meme discipline que term_status juste en dessous).
    if (enfantDonnees.comment) {
      seul = marquerCommentaire(seul, [], enfantDonnees.comment);
    }
    if (enfantDonnees.ia && typeof enfantDonnees.ia === 'object') {
      seul = marquerReflexionIA(seul, [], enfantDonnees.ia);
    }

    if (enfantDonnees.term_status) {
      seul = marquerStatutFin(seul, [], enfantDonnees.term_status);
      // Voir ecrireVainqueur : conserve le nom tel quel, pour un statut
      // ("R", abandon...) que KAAH ne sait pas re-deriver lui-meme.
      seul = { racine: { ...seul.racine, vainqueurConnu: enfantDonnees.winner ?? 'None' } };
    }
    arbre = { ...arbre, racine: remplacerNoeud(arbre.racine, cheminEnfant, () => seul.racine) };

    for (const suivant of [...(enfantDonnees.children ?? [])].reverse()) aRejouer.push({ chemin: cheminEnfant, enfantDonnees: suivant });
  }
  return arbre;
}

// La forme du plateau d'un fichier (champ Plateau, phase 37) : Abalone sans lui ; au Grand Abalone, avec les coups de Noir
// a son premier tour (champ CoupsAuPremierTour ; 1 sans lui).
function formeDuFichier(donnees) {
  return formeAvecLePremierTour(formeNommee(donnees?.Plateau), donnees?.CoupsAuPremierTour);
}

// Reconstruit un arbre KAAH complet a partir de `donnees` (l'objet lu
// depuis un fichier JSON, KAAWA comme KAAH). Lance une erreur explicite
// si un coup du fichier est illisible, plutot que de construire un arbre
// a moitie faux en silence. Se relit toujours sur la forme du fichier,
// quelle que soit celle de la partie en cours (Mes parties relit des parties
// des deux formes).
function donneesVersArbre(donnees) {
  return avecLaForme(formeDuFichier(donnees), () => arbreDuFichier(donnees));
}

function arbreDuFichier(donnees) {
  const etatDepart = lirePosition(donnees.Tree.pos);
  let arbre = creerArbre(etatDepart);

  // Phase 18 : le commentaire de la racine (le champ START, voir
  // kaa_engine_ClO_Co.py) n'est pas un ENFANT rejoue par rejouerEnfants
  // plus bas — a lire ici, a part, une seule fois.
  if (donnees.Tree.comment) {
    arbre = marquerCommentaire(arbre, [], donnees.Tree.comment);
  }

  if (typeof donnees.Tree.clock?.[0] === 'number') {
    arbre = marquerPendulesSnapshot(arbre, [], {
      tempsNoir: donnees.Tree.clock[0],
      tempsBlanc: donnees.Tree.clock[1],
      mode: 'pendule',
    });
  }

  // Un temps ecoule avant le premier coup : la fin de la partie est la racine.
  if (donnees.Tree.term_status && donnees.Tree.term_status !== '_') {
    arbre = marquerStatutFin(arbre, [], donnees.Tree.term_status);
  }

  arbre = rejouerEnfants(arbre, donnees.Tree.children ?? []);
  // KAAWA saute au bout de l'origine en chargeant un fichier
  // (_get_last_origin_node), pas a la racine : meme comportement ici — sauf
  // une partie d'essai, qui reprend la position regardee (arbreVersDonnees).
  const cheminOrigine = cheminOrigineDuFichier(donnees.Tree);
  arbre = {
    ...arbre,
    chemin: cheminRegardeValide(arbre, donnees.CheminRegarde) ?? cheminOrigine,
    cheminOrigine,
    // Absent d'un vrai fichier KAAWA (voir l'en-tete du fichier) : []
    // dans ce cas, jamais une erreur de chargement pour autant.
    nullesRefusees: Array.isArray(donnees.NullesRefusees) ? donnees.NullesRefusees : [],
  };
  return arbre;
}

// Le temps joue par chaque camp sur la ligne de la partie, jusqu'a sa fin, en secondes : un critere de departage des
// tournois (saab, 2026-12-11 : « le tps et le nb de coups qu'on coche » ; moins de temps passe devant). Le camp de chaque
// coup vient de la position d'avant (au Grand Abalone, un camp joue 2 coups de suite).
function tempsJoueParCamp(donnees) {
  const arbre = donneesVersArbre(donnees);
  const temps = { noir: 0, blanc: 0 };
  let noeud = arbre.racine;
  for (const index of finDeLaPartie(arbre) ?? arbre.cheminOrigine) {
    const camp = noeud.etat.joueurAuTrait;
    noeud = noeud.enfants[index];
    temps[camp] += noeud.pendulesSnapshot?.dureeDernierCoup ?? 0;
  }
  return { noir: Math.round(temps.noir), blanc: Math.round(temps.blanc) };
}
