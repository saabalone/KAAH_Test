// Traductions entre l'arbre KAAH (moteur/arbre.js) et le format de fichier
// de sauvegarde de KAAWA (Tree/Date/Event/Players/Winner/Eject/Term/Timer).
// PHASE DELICATE au meme titre que moteur/notation.js : verifie contre le
// vrai code source de KAAWA (kaa_engine_ClO_Co.py,
// save_game_sequence_to_file et la construction de `new_node`) et contre
// de vrais fichiers de partie (donnees/partie_kaawa_branches_temoin.json,
// copie telle quelle de game_my/Br_2609120343...json), pas devine.
//
// Champs de KAAWA volontairement OMIS DU FICHIER ici, decision documentee :
// `move_Arrows`, `expanded`. Ce sont des details d'affichage
// internes a KAAWA (replis de l'arbre pre-ouverts...) — verifie dans son
// code source que CHAQUE lecture de ces champs passe par
// `.get(cle, valeur_par_defaut)`, jamais un acces direct qui ferait
// planter le chargement d'un fichier qui ne les contient pas. Absents
// aussi de la liste des champs a verifier par PLAN.md (Phase 12) : Date,
// Event, Players, Winner, Eject, Term, Timer. Un fichier ecrit par KAAH se
// charge donc normalement dans KAAWA, juste sans replis pre-ouverts.
//
// `last_move_info` (la fleche du dernier coup, phase 19bis) suit la MEME
// philosophie que la position ou l'etat de la partie : jamais stockee telle
// quelle dans le fichier, RECALCULEE a chaque relecture par rejouerEnfants
// (moteur.informationFlecheDernierCoup, a partir du COUP rejoue, deja
// disponible a cet endroit) — jamais dupliquer une regle de jeu (CLAUDE.md).
// Un fichier ecrit par KAAH n'ecrit donc pas non plus ce champ.
//
// Le temps de chaque coup (phase 30, saab) : `clock_mode` (le mode de la
// pendule a ce coup, ecrit par KAAWA lui-meme), `time` (la duree du coup,
// arrondie au dixieme — KAAWA relit ce champ, sync_tree_to_legacy_lists, sans
// jamais l'ecrire) et `Timer.durations` (celles de la ligne reellement jouee,
// comme KAAWA). Sur un vrai fichier KAAWA, un noeud sans `clock_mode` a le mode
// que KAAWA lui donne (pendule sur l'origine, chrono sinon), et un noeud chrono
// sans `time` a pour duree le temps de celui qui a joue (KAAWA y ecrit la duree
// du coup).
//
// La fin de la partie (Term, Winner, Eject, titre) est la PREMIERE fin de la
// ligne reellement jouee (moteur/arbre.js, finDeLaPartie) : apres un temps
// ecoule, la suite prolonge cette ligne en chrono sans changer le resultat.
//
// Champ AJOUTE par KAAH, absent des vrais fichiers KAAWA : `NullesRefusees`
// (phase 17, les positions refusees par repetition — voir moteur/arbre.js,
// refuserNulle). Un vrai fichier KAAWA n'en a jamais, `donneesVersArbre`
// le lit donc avec `?? []` ; un fichier ecrit par KAAH et rouvert dans
// KAAWA verrait juste un champ racine de plus, jamais lu, sans consequence
// (meme principe que les champs KAAWA volontairement omis ci-dessus, dans
// l'autre sens).
//
// Ce fichier ECRIT le fichier ; le relire : moteur/sauvegarde-lecture.js.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : lirePosition,
// ecrirePosition, creerArbre, remplacerNoeud, jouerDansArbre,
// marquerStatutFin, marquerPendulesSnapshot, marquerCommentaire, marquerReflexionIA,
// couleurAdverse (moteur/regles.js), reglagesDuCamp (moteur/pendules.js),
// marquerFlecheDernierCoup, noeudA, cheminsEgaux,
// lireCoupNacre, ecrireCoupNacreSansAmbiguite, coupsDesignesPar
// (moteur/notation.js et moteur/arbre.js),
// appliquerCoup, couleursDuPlateau (moteur/partie.js), FORME_ABALONE,
// formeDuPlateau, formeNommee, avecLaForme (moteur/plateau.js) et
// informationFlecheDernierCoup (moteur/fleche-dernier-coup.js) viennent
// tous des fichiers charges avant celui-ci dans index.html.

// ---------------------------------------------------------------------
// Arbre KAAH -> donnees KAAWA
// ---------------------------------------------------------------------

function nomDuJoueur(camp, joueurs) {
  return camp === 'noir' ? joueurs.noir : joueurs.blanc;
}

// Le nom du vainqueur pour CE noeud precis, ou "None" si la partie n'y
// est pas terminee.
// `noeud.vainqueurConnu` (pose par donneesVersArbre, voir plus bas)
// l'emporte sur tout le reste : un noeud importe avec un statut que KAAH
// ne sait pas produire lui-meme (d'une autre application) n'a aucun
// moyen de RE-deriver son vainqueur depuis l'etat ou depuis une defaite
// au temps suivie en direct : le nom lu dans le fichier est alors la
// SEULE source de verite, a restituer tel quel plutot qu'a deviner.
// (L'abandon "R" se re-derive, lui, depuis le joueur au trait : voir plus bas.)
// Sinon (un noeud que KAAH a lui-meme fait naitre), deux cas : une
// victoire par ejections se lit directement sur l'etat (etat.vainqueur) ;
// une defaite au temps n'y laisse aucune trace (ce n'est pas une regle du
// moteur, voir interface/saisie.js), d'ou `finDePartie` : le seul
// renseignement que l'interface doit fournir en plus de l'arbre lui-meme.
function ecrireVainqueur(noeud, chemin, finDePartie, joueurs) {
  if (noeud.vainqueurConnu !== undefined) return noeud.vainqueurConnu;
  if (noeud.etat.vainqueur) return nomDuJoueur(noeud.etat.vainqueur, joueurs);
  // Abandon (statut "R") ou temps ecoule ("T") : perd celui qui a le trait sur
  // ce noeud (KAAWA, action_resign ; sa pendule tournait), l'autre camp gagne.
  if (noeud.statutFin === 'R' || noeud.statutFin === 'T') return nomDuJoueur(couleurAdverse(noeud.etat.joueurAuTrait), joueurs);
  if (noeud.statutFin === STATUT_PUZZLE_MANQUE) return nomDuJoueur(noeud.etat.joueurAuTrait, joueurs);
  if (finDePartie && cheminsEgaux(finDePartie.chemin, chemin)) {
    const gagnant = finDePartie.camp === 'noir' ? 'blanc' : 'noir';
    return nomDuJoueur(gagnant, joueurs);
  }
  return 'None';
}

// La duree d'un coup telle que KAAWA l'ecrit : arrondie au dixieme de seconde.
const DIXIEMES_PAR_SECONDE = 10;
function dureeArrondie(secondes) {
  return Math.round(secondes * DIXIEMES_PAR_SECONDE) / DIXIEMES_PAR_SECONDE;
}

// Une boucle : voir remplacerNoeud (moteur/arbre.js).
function noeudVersDonnees(racine, chemin, metadonnees) {
  const donneesRacine = donneesDuNoeud(racine, chemin, metadonnees);
  const aRemplir = [{ noeud: racine, chemin, donnees: donneesRacine }];
  while (aRemplir.length > 0) {
    const parent = aRemplir.pop();
    parent.noeud.enfants.forEach((noeud, index) => {
      const cheminEnfant = [...parent.chemin, index];
      const donnees = donneesDuNoeud(noeud, cheminEnfant, metadonnees);
      parent.donnees.children.push(donnees);
      aRemplir.push({ noeud, chemin: cheminEnfant, donnees });
    });
  }
  return donneesRacine;
}

// Un seul noeud, `children` encore vide.
function donneesDuNoeud(noeud, chemin, metadonnees) {
  const estRacine = chemin.length === 0;
  const donnees = {
    nacre: estRacine ? 'START' : noeud.coup,
    index: chemin.length,
    children: [],
    // La racine est toujours is_origin (elle represente la position de
    // depart, jamais un coup joue) — verifie sur un vrai fichier KAAWA,
    // dont la racine porte toujours "is_origin":true elle aussi.
    is_origin: estRacine ? true : Boolean(noeud.estOrigine),
    pos: ecrirePosition(noeud.etat),
    eject_b: noeud.etat.billesEjecteesNoires,
    eject_w: noeud.etat.billesEjecteesBlanches,
    // Phase 18 : un commentaire libre par coup (moteur.marquerCommentaire).
    // KAAWA ecrit toujours ce champ, meme vide — jamais absent.
    comment: noeud.commentaire ?? '',
    date: '',
  };

  if (estRacine) {
    // KAAWA appelle ce champ "clock" seulement sur la racine (le temps de
    // depart), jamais "p1_time"/"p2_time" comme sur les autres noeuds.
    donnees.clock = noeud.pendulesSnapshot
      ? [noeud.pendulesSnapshot.tempsNoir, noeud.pendulesSnapshot.tempsBlanc]
      : [metadonnees.reglagesPendules.tempsInitial, metadonnees.reglagesPendules.tempsInitial];
  } else if (noeud.pendulesSnapshot) {
    donnees.p1_time = noeud.pendulesSnapshot.tempsNoir;
    donnees.p2_time = noeud.pendulesSnapshot.tempsBlanc;
    if (noeud.pendulesSnapshot.mode) donnees.clock_mode = noeud.pendulesSnapshot.mode;
    if (typeof noeud.pendulesSnapshot.dureeDernierCoup === 'number') donnees.time = dureeArrondie(noeud.pendulesSnapshot.dureeDernierCoup);
  }

  // Phase 32 : ce que la machine a pense de ce coup (champ propre a KAAH).
  if (noeud.reflexionIA) donnees.ia = noeud.reflexionIA;

  if (noeud.statutFin) {
    donnees.term_status = noeud.statutFin;
    donnees.winner = ecrireVainqueur(noeud, chemin, metadonnees.finDePartie, metadonnees.joueurs);
  }

  return donnees;
}

// Construit l'objet JS a ecrire tel quel en JSON (voir interface/, qui
// s'occupe seul de JSON.stringify et du telechargement — ce fichier ne
// touche jamais au DOM ni aux fichiers).
// `metadonnees` : { date, event, variantName, joueurs: { noir, blanc },
// reglagesPendules (voir moteur.creerPendules), finDePartie: null |
// { chemin, camp } (le camp qui a perdu au temps, voir l'en-tete du
// fichier), pendulesActuelles (l'instantane en direct, pour Chrono) }.
// Les reglages de pendule relus dans `Timer` (le format de KAAWA) : ceux de Noir
// (p1_), et ceux de Blanc (p2_) a part — phase 36, chacun les siens. Le mode
// choisi n'est pas dans le fichier, meme chez KAAWA : Bonus pour une pendule ; une
// partie en Chrono reste en Chrono (saab, 2026-11-03 : elle s'affichait Bonus) ; un Delai a son champ, `delais`.
function reglagesPendulesDuFichier(timer) {
  const s = timer.settings;
  return {
    mode: timer.mode,
    modeChoisi: timer.mode === 'chrono' ? 'chrono' : timer.delais ? 'delai' : 'bonus',
    delai: timer.delais?.noir ?? 0,
    tempsInitial: s.p1_initial,
    bonusParCoup: s.p1_bonus,
    bonusParEjection: s.p1_bonus_eject,
    camps: { blanc: { tempsInitial: s.p2_initial ?? s.p1_initial, bonusParCoup: s.p2_bonus ?? s.p1_bonus, bonusParEjection: s.p2_bonus_eject ?? s.p1_bonus_eject, ...(timer.delais ? { delai: timer.delais.blanc } : {}) } },
  };
}

function arbreVersDonnees(arbre, metadonnees) {
  const cheminResultat = finDeLaPartie(arbre) ?? arbre.cheminOrigine;
  const origine = noeudA(arbre, cheminResultat);
  const statutOrigine = origine.statutFin ?? '_';
  const durees = [];
  let noeudOrigine = arbre.racine;
  for (const index of arbre.cheminOrigine) {
    noeudOrigine = noeudOrigine.enfants[index];
    durees.push(dureeArrondie(noeudOrigine.pendulesSnapshot?.dureeDernierCoup ?? 0));
  }
  const pendulesActuelles = metadonnees.pendulesActuelles ?? { tempsNoir: 0, tempsBlanc: 0 };
  const noir = reglagesDuCamp(metadonnees.reglagesPendules, 'noir');
  const blanc = reglagesDuCamp(metadonnees.reglagesPendules, 'blanc');

  return {
    Date: metadonnees.date,
    Event: metadonnees.event,
    VariantName: metadonnees.variantName,
    Players: { P1_black: metadonnees.joueurs.noir, P2_white: metadonnees.joueurs.blanc },
    History: [ecrirePosition(arbre.racine.etat)],
    Tree: noeudVersDonnees(arbre.racine, [], metadonnees),
    Winner: statutOrigine === '_' ? 'None' : ecrireVainqueur(origine, cheminResultat, metadonnees.finDePartie, metadonnees.joueurs),
    Eject: { P1: origine.etat.billesEjecteesNoires, P2: origine.etat.billesEjecteesBlanches },
    Term: statutOrigine,
    Timer: {
      mode: metadonnees.reglagesPendules.mode,
      // Jamais relu par le chargeur de KAAWA (verifie : seul Timer.settings
      // l'est) ; la duree de chaque coup de la ligne reellement jouee, comme
      // KAAWA l'ecrit (phase 30).
      durations: durees,
      // Chaque camp les siens (phase 36, moteur/pendules.js, reglagesDuCamp) : p1_ Noir, p2_ Blanc.
      settings: {
        p1_initial: noir.tempsInitial,
        p2_initial: blanc.tempsInitial,
        p1_bonus: noir.bonusParCoup,
        p2_bonus: blanc.bonusParCoup,
        p1_bonus_eject: noir.bonusParEjection,
        p2_bonus_eject: blanc.bonusParEjection,
      },
      // Champ propre a KAAH (KAAWA n'a pas de Delai et l'ignore), ecrit seulement en Pendule (Delai).
      ...(metadonnees.reglagesPendules.modeChoisi === 'delai' ? { delais: { noir: noir.delai, blanc: blanc.delai } } : {}),
    },
    Chrono: { total_p1_remaining: pendulesActuelles.tempsNoir, total_p2_remaining: pendulesActuelles.tempsBlanc },
    NullesRefusees: arbre.nullesRefusees,
    // Champ propre a KAAH (comme NullesRefusees, KAAWA l'ignore) : la Revanche en
    // face-a-face retourne le plateau de 180 degres (moteur/revanche.js).
    PlateauRetourne: metadonnees.plateauRetourne ?? false,
    // Champ propre a KAAH, ecrit seulement s'il est vrai : les camps inverses en cours de partie (moteur/inversion-camps.js) —
    // la corde et ce qui entoure le plateau changent de cote, pas le plateau.
    ...(metadonnees.campsInverses ? { CampsInverses: true } : {}),
    // Champ propre a KAAH, partie d'une table de tournoi seulement : sa ronde (moteur/tournoi-table.js), car deux
    // joueurs du suisse ou d'une poule peuvent se retrouver en phase finale.
    ...(metadonnees.rondeDuTournoi ? { RondeDuTournoi: metadonnees.rondeDuTournoi } : {}),
    // Champ propre a KAAH, ecrit seulement s'il y en a un : les camps en Berserk et le temps que chacun a laisse
    // (moteur/berserk.js). Les bonus de Timer.settings restent ceux choisis.
    ...(campsEnBerserk(pendulesActuelles).length ? { Berserk: pendulesActuelles.berserk } : {}),
    // Grand Abalone (phase 37) : champ propre a KAAH, ecrit seulement pour une
    // autre forme qu'Abalone — un fichier d'Abalone reste celui d'avant.
    ...(formeDuPlateau() !== FORME_ABALONE ? { Plateau: formeDuPlateau().nom, CoupsAuPremierTour: arbre.racine.etat.coupsRestantsAuTrait } : {}),
    // Partie de correspondance (phase 24, moteur/correspondance.js) : les trois
    // champs que KAAWA ajoute lui-meme a ses fichiers (save_game_sequence_to_file),
    // pour qu'une telle partie se reconnaisse dans les deux applications.
    ...(metadonnees.correspondance
      ? {
          corr_mode: true,
          corr_black_name: metadonnees.correspondance.nomNoir,
          corr_white_name: metadonnees.correspondance.nomBlanc,
        }
      : {}),
    // Partie contre la machine (phases 29 et 32, moteur/ia.js) : champ propre a
    // KAAH (KAAWA l'ignore), tous les reglages de chaque machine { noir, blanc }
    // (saab : pour comparer ensuite), ecrit seulement dans ce cas — une partie
    // entre humains garde exactement le fichier d'avant. L'ancien champ
    // Adversaire (phase 29) se relit toujours (moteur/ia.js, lireMachines).
    ...(metadonnees.machines ? { Machines: metadonnees.machines } : {}),
    // Copie d'essai des poids IA (saab, 2026-10-01) : champ propre a KAAH, qui
    // donne le prefixe Es_ du titre (moteur/nom-partie.js).
    // Elle se rouvre sur la position regardee, pas au bout de la ligne jouee
    // comme KAAWA (saab : le coup essaye est souvent dans une branche, et la
    // copie semblait une autre partie).
    ...(metadonnees.essai ? { Essai: true, CheminRegarde: arbre.chemin } : {}),
    // Partie en direct (saab, 2026-12-13) : champ propre a KAAH, { cle, camp, hote } — la partie commune aux deux appareils, et le
    // camp que tient celui-ci (moteur/partie-en-direct.js) : elle se reprend apres une coupure.
    ...(metadonnees.direct ? { Direct: metadonnees.direct } : {}),
    // Partie recue (saab, 2026-10-06) : champ propre a KAAH, le prefixe de son
    // expediteur, tout devant le titre (moteur/nom-partie.js).
    ...(metadonnees.prefixe ? { Prefixe: metadonnees.prefixe } : {}),
  };
}
