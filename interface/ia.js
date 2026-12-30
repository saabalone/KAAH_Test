// Les machines a la table (phase 29 ⚠, PLAN.md ; phase 32 : une par camp, ou
// deux, machine contre machine). Surveille la partie, et des que c'est au camp
// d'une machine EN MARCHE de jouer sur une position jouable (ni pause, ni
// historique, ni position close), cherche son coup (interface/ia-reflexion.js :
// KAI par tranches sur ce fil, KAI++ dans son worker — rien ne se fige). Puis
// elle joue par le meme chemin qu'un coup choisi dans les Conseils
// (partie.jouerCoupTexte), jamais une regle a part, en laissant sur le coup ce
// qu'elle en a pense (tableau de reflexion, interface/reflexion-ia.js).
//
// Sa pendule tourne pendant qu'elle reflechit, comme pour un joueur (saab) :
// sa reflexion est bornee par `reflexionMax` (reglable au debut de partie).
// Sa pendule clignote pendant ce temps (styles.css, .machine-reflechit).
//
// Marche / Arret (phase 32, saab, boite du nom) : Arret pendant qu'elle
// reflechit lui fait jouer le meilleur coup deja trouve (moteur/ia-recherche.js,
// suivi.arreter), puis elle ne joue plus ; Arret quand ce n'est pas son tour
// l'arrete seulement ; Marche la relance. Saab, 2026-09-30 : tant que la boite
// du nom est ouverte, la machine ET le temps sont suspendus (suspendre) — sinon
// le coup etait deja joue avant qu'on ait touche Arret ; on y change aussi la
// machine d'un camp, ou on en met une a la place d'un humain (definirMachine,
// saab 2026-10-01) : c'est pourquoi les machines demarrent dans TOUTE partie,
// meme entre humains.
//
// Sur une position DEJA JOUEE (on est revenu en arriere, et le coup qui suit
// n'est pas le sien — joue a sa place), une machine en marche cherche quand
// meme et montre dans le tableau ce qu'elle AURAIT joue, sans le jouer : on
// peut toujours naviguer. Toucher ce coup le joue (une nouvelle branche), et la
// partie repart de la (saab, 2026-09-30). Le bouton « Relancer » du tableau les
// fait rejouer depuis la position regardee (voir `relance`).
//
// Fin de partie vue jusqu'au bout (« Gagne/Perd en n », saab 2026-10-01) : la
// machine retient la suite de sa sequence (moteur/sequence-prevue.js,
// solutionsDeLaSequence) et, si l'adversaire repond comme prevu, la joue sans
// chercher (« fin déjà vue » dans le tableau).
//
// Suggestion (saab, 2026-10-01) : un humain demande a une machine choisie dans
// la boite du nom (suggerer) ce qu'elle jouerait ici, sans qu'elle prenne sa
// place ; le tableau la montre comme « Sugg. → a1b2 » (la toucher la joue), et
// le coup que l'humain joue ensuite — celui-la ou un autre — recoit la
// suggestion en commentaire.
//
// La PAUSE DE LA MACHINE (Entrainement et Ceinture ; ailleurs, la case de Pendule, interface/message-pause-machine.js ; saab, 2026-10-18 : « pas de nombre de
// pauses limité ni le gros bouton vert, ce n'est pas comme la pause du joueur, c'est juste
// pour éviter d'attendre que l'IA réponde ; l'IA continue de réfléchir ; sa pause en orange
// tant qu'elle réfléchit, en vert quand elle a fini, et on clique sa pause pour continuer ») :
// toucher sa pendule la passe en orange (un second toucher l'annule), elle cherche toujours ;
// son coup trouve n'est pas joue : le temps s'arrete, sa pendule passe au vert ; la toucher
// joue le coup et la partie reprend. Sa pendule ne met jamais la partie en pause.
// Apres un temps de reflexion reglable (30 s), elle se met en orange toute seule (saab, 2026-12-25 ; interface/message-pause-machine.js).
//
// Surveillance par un simple coup d'oeil regulier (VERIFICATION_MS) plutot
// qu'un branchement sur chaque evenement : un coup, une navigation, une pause
// levee d'un clic sur la pendule, Annuler... tous passent par des chemins
// differents, et en oublier un laisserait la machine muette. Si la position
// change PENDANT la reflexion, le coup trouve n'est pas joue (il repondait a
// une autre position) : la surveillance relance une reflexion neuve.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : textesDeLaSequence,
// nomDeLaMachine, coupDuLivre (moteur/ia.js), commentaireDeReflexion
// (moteur/sequence-prevue.js), reflechirAvecKai,
// reflechirAvecKaiPlus, MILLISECONDES_PAR_SECONDE, ATTENTE_SUSPENSION_MS
// (interface/ia-reflexion.js), creerKaiPlus (interface/kai-plus.js),
// phaseDeLaPartie (moteur/ia-evaluation.js), phaseDuReglage, reglageDeLaPhase (moteur/ia-phase.js), toursDuSolveurEnFin
// (moteur/solveur-en-fin.js), demanderAuSolveurEnFin (interface/solveur.js, a l'usage),
// etatCourant, noeudCourant
// (moteur/arbre.js), positionsDepuisLaRacine (interface/nulle.js),
// marquerNomMachine, colorerLeNom (rendu/ligne-joueur.js), morceauxColoresDuNom
// (interface/nom-machine-couleurs.js), solutionsDeLaSequence, solutionsDeLAdversaire,
// cleDeSolution (moteur/sequence-prevue.js), noeudA, cheminsEgaux (moteur/arbre.js)
// viennent de fichiers charges avant celui-ci.

const VERIFICATION_MS = 250;
// Jamais une reponse plus rapide que ca : le coup du joueur (animation de 300
// ms, rendu/animation.js) doit avoir fini de glisser avant qu'on voie la
// reponse, meme quand elle a ete trouvee en 3 ms.
const DELAI_MINIMUM_REPONSE_MS = 600;

// Les poids des colonnes de la Recherche par 1er coup (interface/recherche-ia-lignes.js) : ceux de KAI++. KAIGA n'en a pas : ses
// termes ne sont pas ceux de KAI++, et ceux d'Abalone ne valent rien au Grand Abalone — son tableau garde les autres colonnes.
const poidsDesColonnesDeLaRecherche = (machine) => (machine.moteur === MOTEUR_DU_GRAND_ABALONE ? null : machine.poids);

// `partie` : ce que renvoie demarrerPartie (interface/saisie.js).
// `machines` : { noir, blanc }, chacune un reglage (moteur/ia.js, lireMachine)
// ou null — le MEME objet que celui que la sauvegarde ecrit (changerProfil le
// modifie sur place). `obtenirBase()` : la base de coups chargee (le livre
// d'ouvertures), Map vide tant qu'elle se charge. `svg` : #plateau (pendule qui
// clignote). `reflexion` : interface/reflexion-ia.js ; `evaluations` :
// interface/evaluations.js. Renvoie la commande de la boite du nom
// (interface/noms-joueurs.js).
//
// Entre deux machines, une nulle par repetition est acceptee toute seule (saab :
// « 3 Occ et Nulle automatique validee ») ; chacune sait qu'un coup qui fait
// revenir une position une troisieme fois mene a la nulle (moteur/ia-recherche.js,
// historique) et ne le choisit que si tout le reste est pire pour elle.
// `toujoursEnvisager` : une copie d'essai « Es_ » (index.html, creerPartieEssai)
// — ses poids ont change, elle dit donc ce qu'elle jouerait sur TOUTE position
// deja jouee, meme la ou elle avait joue.
// `aideDuPuzzle(arbre, camp)` (un PZL, index.html) : { coup, plis } — la reponse gardee
// de la defense, jouee sans chercher, et la profondeur utile (les tours qui restent) —
// ou null. `sansBerserk` : en direct, il changerait les pendules d'un seul appareil.
function demarrerMachines({ partie, machines, obtenirBase, svg, reflexion, evaluations, toujoursEnvisager = false, aideDuPuzzle = () => null, pauseDeLaMachine = () => false, messageDeLaPause = null, sansBerserk = false }) {
  const enMarche = { noir: true, blanc: true };
  let pauseDemandee = null; // le camp de la machine dont la pause est demandee (orange)
  let coupEnAttente = null; // { etat, camp, machine, jouerLeCoup } : il attend le clic sur sa pendule (vert)
  // { etat, camp, coupsJoues, suivi, debut, hypothese, arreterTout?, abandonner?, parLeSolveur?, prochaineQuestion? }, ou null
  let reflexionEnCours = null;
  let kaiPlus = null; // le worker de KAI++, cree a sa premiere reflexion
  let kaiga = null; // celui de KAIGA (phase 37, le Grand Abalone), de meme
  let arbreAffiche = null;
  // Ce qu'elle aurait joue sur des positions deja jouees (voir l'en-tete),
  // et celle de ces reponses que le tableau montre.
  let hypotheses = new WeakMap();
  let hypotheseAffichee = null;
  // Les suggestions demandees (position -> ce que la machine choisie jouerait,
  // et la ligne de commentaire a poser sur le coup joue ensuite).
  const suggestions = new Map();
  // Les coups deja connus d'une fin de partie vue jusqu'au bout (voir l'en-tete).
  let solutions = new Map();
  // L'horloge de la machine : le temps suspendu (boite du nom) n'y compte pas.
  let debutSuspension = null;
  let dureeSuspendue = 0;
  const maintenant = () => (debutSuspension ?? performance.now()) - dureeSuspendue;
  const estSuspendue = () => debutSuspension !== null;

  const pendule = (camp) => svg.querySelector(`#bouton-pendule-${camp}`);
  // `pauseDeLaMachine` : voir l'en-tete. Une machine contre un humain seulement : entre deux machines, personne n'attend.
  const pausePossible = () => pauseDeLaMachine() && Boolean(machines.noir) !== Boolean(machines.blanc);
  function demanderLaPause(camp) {
    pauseDemandee = pauseDemandee === camp ? null : camp;
    for (const unCamp of ['noir', 'blanc']) pendule(unCamp)?.classList.toggle('pause-machine-demandee', unCamp === pauseDemandee);
  }
  let tempsArretePourLeSolveur = false;
  function tempsDuSolveur(arrete) {
    if (arrete || tempsArretePourLeSolveur) partie.suspendreLeTemps(arrete);
    tempsArretePourLeSolveur = arrete;
  }
  // Le solveur d'un PZL cherche sans limite : la question revient a chaque « Continuer » ; sans reponse, il continue.
  const reporterLaQuestionDuSolveur = (enJeu) => (enJeu.prochaineQuestion = performance.now() + QUESTION_DU_SOLVEUR_TOUTES_LES_S * MILLISECONDES_PAR_SECONDE);
  const boutonsDeLaQuestion = (enJeu) => [
    { texte: 'Continuer 10 minutes', titre: 'Le solveur cherche encore la bonne réponse ; KAAH redemandera dans 10 minutes', vert: true, action: () => reporterLaQuestionDuSolveur(enJeu) },
    { texte: 'Arrêter la recherche', titre: "Le solveur s'arrête, et l'IA joue à son niveau", action: () => enJeu.arreterTout?.() },
  ];
  // La pause toute seule d'une longue reflexion, une fois par coup : annulee par le joueur, elle ne revient pas.
  function surveillerLaPause() {
    if (!pausePossible() && pauseDemandee) demanderLaPause(pauseDemandee); // la case vient d'etre decochee
    if (!pausePossible() && reflexionEnCours?.parLeSolveur) reflexionEnCours.arreterTout?.(); // le temps repartirait, sur un calcul sans limite
    const enJeu = pausePossible() && reflexionEnCours?.genre === 'jeu' ? reflexionEnCours : null;
    const duree = enJeu ? (maintenant() - enJeu.debut) / MILLISECONDES_PAR_SECONDE : 0;
    if (enJeu && !enJeu.pauseDecidee && duree >= pauseDeLaMachineApresS()) {
      enJeu.pauseDecidee = true;
      if (pauseDemandee !== enJeu.camp) demanderLaPause(enJeu.camp);
    }
    // Le solveur d'un PZL finit son calcul : le temps s'arrete, meme si le joueur annule la pause (sinon la machine perdrait au temps).
    tempsDuSolveur(Boolean(enJeu?.parLeSolveur) && duree >= Math.min(pauseDeLaMachineApresS(), LIMITE_DU_SOLVEUR_EN_CEINTURE_S));
    // Demandee aussi pendant le tour du joueur, pour le prochain coup de la machine.
    const sansCoupTrouve = pauseDemandee ? 'demandee' : duree >= MESSAGE_DE_LA_PAUSE_APRES_S ? 'possible' : null;
    if (tempsArretePourLeSolveur && performance.now() >= enJeu.prochaineQuestion) return montrerLaPauseDeLaMachine(messageDeLaPause, 'question', boutonsDeLaQuestion(enJeu));
    montrerLaPauseDeLaMachine(messageDeLaPause, coupEnAttente ? 'trouve' : tempsArretePourLeSolveur ? 'solveur' : sansCoupTrouve);
  }
  function lacherLeCoupEnAttente(leJouer) {
    const coup = coupEnAttente;
    coupEnAttente = null;
    pendule(coup.camp)?.classList.remove('coup-en-attente');
    partie.suspendreLeTemps(false);
    if (leJouer) coup.jouerLeCoup();
  }
  partie.definirClicSurPendule((camp, enPause) => {
    // En relance sur une position deja jouee, la pendule montre l'instantane fige du coup et refuse la pause
    // (interface/pendules.js) : la toucher arrete la relance (saab, 2026-11-08 : « En replay, à un moment, je ne
    // pouvais plus mettre en pause, j'ai dû passer par les boîtes Joueur pour arrêter les IA ») ; Relancer la reprend.
    if (relance !== null && partie.peutEnvisagerUnCoup()) {
      relance = null;
      return true;
    }
    if (enPause || !machines[camp]) return false;
    if (coupEnAttente?.camp === camp) lacherLeCoupEnAttente(true);
    else if (!pausePossible()) return false;
    else {
      if (reflexionEnCours) reflexionEnCours.pauseDecidee = true;
      demanderLaPause(camp);
    }
    return true;
  });
  evaluations.definirMachines(machines);
  partie.definirNulleAutomatique(() => Boolean(machines.noir && machines.blanc));
  partie.definirPauseSansRideau(() => Boolean(machines.noir || machines.blanc));
  // Le plateau refuse les clics au trait d'une machine en marche (interface/saisie.js, traitDeLaMachine) : pour jouer a sa place,
  // Arret dans la boite du nom.
  partie.definirTraitDeLaMachine(() => {
    const camp = etatCourant(partie.obtenirArbre()).joueurAuTrait;
    return Boolean(machines[camp]) && enMarche[camp];
  });


  // Les noms (cadre vert d'une machine), les ciseaux du Berserk et le tableau de reflexion, montre
  // seulement s'il y a une machine a la table.
  // Son nom en morceaux colores : ses valeurs par defaut en marron, son style dans la
  // couleur de ses reglages (interface/nom-machine-couleurs.js).
  function marquerNoms() {
    partie.definirMachinesSansBerserk((camp) => sansBerserk || Boolean(machines[camp]));
    for (const camp of ['noir', 'blanc']) {
      const machine = machines[camp];
      marquerNomMachine(svg, camp, { machine: Boolean(machine), enMarche: enMarche[camp] });
      colorerLeNom(svg, camp, machine ? morceauxColoresDuNom(machine) : []);
    }
    partie.actualiserTraitDeLaMachine(); // Marche/Arret, une autre machine : le vert grise ou revient
    montrerTableau();
  }

  // Le tableau de reflexion : avec une machine a la table, ou une suggestion.
  function montrerTableau() {
    reflexion.montrer(Boolean(machines.noir || machines.blanc || hypotheseAffichee?.suggestion || reflexionEnCours?.genre === 'suggestion'));
  }
  marquerNoms();

  // Relancer (saab, 2026-10-01 : « si je remets au debut une partie, l'IA ne
  // redemarre pas ») : depuis la position regardee, les machines jouent meme
  // sur des positions deja jouees — leur coup suit la branche existante s'il
  // est le meme, en ouvre une autre sinon. La relance tient tant que la partie
  // avance d'un coup a la fois depuis la ou elle en est (machine ou humain) ;
  // naviguer ailleurs l'arrete.
  let relance = null; // { chemin } : la position ou elle en est, ou null

  // Pas a pas (saab, 2026-10-03 : « faire avancer les parties IA contre IA au
  // coup par coup ou auto ») : la machine au trait attend « Coup IA » (un coup
  // permis), et le temps avec elle — sa pendule ne tourne pas pendant qu'on
  // regarde. Auto : comme avant.
  let pasAPas = false;
  let coupsPermis = 0;
  let tempsArretePourAttendre = false;

  function suitLaRelance(chemin) {
    if (cheminsEgaux(chemin, relance.chemin)) return true;
    const unCoupDePlus = chemin.length === relance.chemin.length + 1 && cheminsEgaux(chemin.slice(0, -1), relance.chemin);
    if (unCoupDePlus) relance.chemin = chemin;
    return unCoupDePlus;
  }

  // Une position ou la machine au trait joue : une feuille, ou, en relance, une
  // position deja jouee.
  const peutJouerIci = () => partie.peutJouerUnCoup() || (relance !== null && partie.peutEnvisagerUnCoup());

  // `genre` : 'jeu' (elle joue), 'hypothese' (ce qu'elle aurait joue sur une
  // position deja jouee) ou 'suggestion' (demandee par un humain).
  function positionInchangee(etat, genre) {
    if (etatCourant(partie.obtenirArbre()) !== etat) return false;
    if (genre === 'suggestion') return true;
    return genre === 'hypothese' ? partie.peutEnvisagerUnCoup() : peutJouerIci();
  }

  // La ligne « en cours » du tableau (ou ce qu'elle aurait joue ici), et
  // l'evaluation provisoire a cote du compte d'ejections.
  function montrerReflexion() {
    if (!reflexionEnCours) {
      evaluations.definirEnCours(null);
      return reflexion.afficherEnCours(hypotheseAffichee);
    }
    const { etat, camp, coupsJoues, suivi, debut, genre, machine, bascule } = reflexionEnCours;
    evaluations.definirEnCours({ camp, profondeur: suivi.profondeur, evaluation: suivi.evaluation, bascule });
    reflexion.afficherEnCours({
      etat,
      camp,
      coupsJoues,
      duree: (maintenant() - debut) / MILLISECONDES_PAR_SECONDE,
      profondeur: suivi.profondeur,
      noeuds: suivi.noeuds,
      evaluation: suivi.evaluation,
      sequence: suivi.sequence ? textesDeLaSequence(etat, suivi.sequence) : [],
      details: suivi.details, // KAI++ : sa recherche par premier coup, et les poids de ses colonnes
      poids: poidsDesColonnesDeLaRecherche(machine),
      version: machine.version,
      reflexionMax: machine.reflexionMax,
      hypothese: genre !== 'jeu',
      suggestion: genre === 'suggestion',
    });
  }

  // `genre` : voir positionInchangee ; `machine` : celle d'une suggestion, sinon
  // celle du camp.
  function reflechir(etat, camp, genre, machine = machines[camp]) {
    const hypothese = genre !== 'jeu';
    const suivi = {};
    const debut = maintenant();
    const arbre = partie.obtenirArbre();
    const coupsJoues = arbre.chemin.length + 1;
    const phase = phaseDeLaPartie(etat, arbre.chemin.length);
    // L'ajout Ct (moteur/ia-phase.js) : 'debut' ou 'milieu', gardee avec le coup ; null sans Ct.
    let bascule = null;
    const historique = positionsDepuisLaRacine(arbre, arbre.chemin);
    // Le livre d'ouvertures (la base de coups chargee), si la machine s'en sert
    // (saab, 2026-10-01 : case Livre, interface/choix-joueurs.js).
    const base = obtenirBase();
    const livre = machine.livre && base.size > 0 ? base : null;
    reflexionEnCours = { etat, camp, coupsJoues, suivi, debut, genre, machine };
    if (!hypothese) pendule(camp)?.classList.add('machine-reflechit');
    montrerTableau();

    function finir() {
      reflexionEnCours = null;
      hypotheseAffichee = null;
      pendule(camp)?.classList.remove('machine-reflechit');
      montrerReflexion();
    }

    // Le coup trouve, par KAI comme par KAI++ : joue (un arret demande le joue
    // tout de suite ; sinon, jamais avant la fin de l'animation du coup
    // precedent), ou retenu comme ce qu'elle aurait joue. Jamais pendant que la
    // boite du nom est ouverte.
    // `meilleurSansHasard` : le coup qu'elle aurait joue sans le hasard, quand le hasard en a tire un autre (moteur/hasard.js).
    function jouer({ texte, source, profondeur, evaluation, noeuds, sequence, meilleurSansHasard = null }) {
      // La recherche de KAI++ par premier coup, gardee a part (interface/recherche-ia.js).
      if (suivi.details) reflexion.garderRecherche({ etat, machine: nomDeLaMachine(machine), coupsJoues, camp, genre, details: suivi.details, poids: poidsDesColonnesDeLaRecherche(machine), version: machine.version, reflexionMax: machine.reflexionMax });
      const duree = (maintenant() - debut) / MILLISECONDES_PAR_SECONDE;
      const attente = suivi.arreter || hypothese ? 0 : Math.max(0, debut + DELAI_MINIMUM_REPONSE_MS - maintenant());
      function conclure() {
        if (estSuspendue()) return setTimeout(conclure, ATTENTE_SUSPENSION_MS);
        const encoreValable = positionInchangee(etat, genre);
        finir();
        tempsDuSolveur(false);
        if (!encoreValable || !texte) return;
        if (genre !== 'suggestion' && machines[camp] !== machine) return; // la boite du nom l'a remplacee entre-temps
        // `machine` : son nom, pour savoir qui a joue (moteur/arbre.js, commentaireDuProfil ; et l'analyse des parties de saab).
        // `hasard` (son pourcentage) et `meilleurSansHasard` : seulement quand le hasard a change son coup — gardes dans le fichier de
        // la partie, et dits dans les Commentaires (interface/saisie.js).
        const reflexionIA = { source, profondeur, evaluation, noeuds, duree, sequence, phase, niveau: machine.niveau, machine: nomDeLaMachine(machine), ...(bascule ? { bascule } : {}), ...(meilleurSansHasard ? { hasard: pourcentHasard, meilleurSansHasard } : {}) };
        if (genre === 'suggestion') {
          const ligne = `Suggestion ${commentaireDeReflexion(`${nomDeLaMachine(machine)} (profil ${machine.profil})`, reflexionIA)}`;
          suggestions.set(etat, { ...reflexionIA, etat, camp, coupsJoues, coup: texte, hypothese: true, suggestion: true, ligne, jouer: () => partie.jouerCoupTexte(texte) });
          hypotheseAffichee = null; // la surveillance l'affiche
          return;
        }
        // Saab, 2026-09-30 (« comme on est en test ») : la ligne du tableau aussi
        // en commentaire du coup, si la case du tableau est cochee.
        const commentaire = reflexion.enCommentaire() ? commentaireDeReflexion(nomDeLaMachine(machine), reflexionIA) : null;
        const jouerLeCoup = () => partie.jouerCoupTexte(texte, reflexionIA, commentaire);
        if (hypothese) return hypotheses.set(etat, { ...reflexionIA, etat, camp, coupsJoues, coup: texte, hypothese: true, jouer: jouerLeCoup });
        for (const solution of solutionsDeLaSequence(etat, sequence, evaluation)) solutions.set(solution.cle, { ...solution, machine });
        // La machine d'en face le sait aussi : elle joue sa part de la fin sans
        // chercher (saab, 2026-10-02 : « il faut qu'elle sache qu'elle a perdu »).
        // Pas si cette fin a ete vue en elaguant : rien ne dit qu'elle est forcee. Celle du solveur (l'ajout So) l'est toujours
        // (saab, 2026-11-12 : « dès qu'il y a une sol le meneur sait aussi et donc ne recalcule pas »).
        const adverse = machines[camp === 'noir' ? 'blanc' : 'noir'];
        if (adverse && (!machine.elagage || source === 'solveur')) {
          for (const solution of solutionsDeLAdversaire(etat, sequence, evaluation)) if (!solutions.has(solution.cle)) solutions.set(solution.cle, { ...solution, machine: adverse });
        }
        // Sa pause demandee : le coup attend le clic sur sa pendule (voir l'en-tete).
        if (pauseDemandee === camp) {
          demanderLaPause(camp);
          coupEnAttente = { etat, camp, machine, jouerLeCoup };
          pendule(camp)?.classList.add('coup-en-attente');
          return partie.suspendreLeTemps(true);
        }
        jouerLeCoup();
      }
      setTimeout(conclure, attente);
    }

    // Un PZL : la reponse gardee dans sa solution (saab, 2026-10-10), sinon une
    // recherche qui ne va pas plus loin que le dernier coup de l'attaquant.
    const aide = genre === 'jeu' ? aideDuPuzzle(arbre, camp) : null;
    // Le bouton Hasard (interface/hasard.js) : en partie seulement, jamais dans un PZL ni pour une suggestion. Avant tout `jouer`,
    // qui le garde dans le coup, et avant KAIGA.
    // Une machine d'Entrainement porte son propre hasard (interface/entrainement-partie.js) : le bouton n'y change rien.
    const pourcentHasard = genre === 'jeu' && !aide ? machine.hasard ?? pourcentDuHasardEnJeu() : 0;
    const margeHasard = margeDuHasard(machine, pourcentHasard);

    // La suite d'une fin de partie deja vue : jouee sans chercher.
    const connue = genre === 'jeu' ? solutions.get(cleDeSolution(etat)) : null;
    if (connue?.machine === machine) {
      return jouer({ texte: connue.coup, source: 'solution', profondeur: connue.sequence.length, evaluation: connue.evaluation, noeuds: 0, sequence: connue.sequence });
    }

    if (aide?.coup) return jouer({ texte: aide.coup, source: 'solution', profondeur: 0, evaluation: 0, noeuds: 0, sequence: [] });
    // Le SOLVEUR joue la machine d'un PZL, hors Entrainement aussi depuis le 2026-12-18 (saab, 2026-11-10 : « en ceinture il faut que se soit tjs le solver qui
    // joue ») : sa defense la plus resistante, ou son gain le plus court (index.html, aideDuPuzzle). Rien de lui (plus de gain
    // dans les tours, ou trop long) : la machine cherche, comme avant. Au Grand Abalone, le sien (interface/machine-puzzle-kaiga.js).
    const auGrandAbalone = machine.moteur === MOTEUR_DU_GRAND_ABALONE;
    if (aide?.solveur) {
      // La partie quittee ou le coup change : son calcul s'arrete, sinon la question suivante l'attendrait.
      if (aide.arreterLeSolveur) reflexionEnCours.abandonner = reflexionEnCours.arreterTout = aide.arreterLeSolveur;
      reflexionEnCours.parLeSolveur = pausePossible();
      reporterLaQuestionDuSolveur(reflexionEnCours);
      aide.solveur(reflexionEnCours.parLeSolveur ? SANS_LIMITE_DU_SOLVEUR_S : undefined).then((trouve) => {
        if (!positionInchangee(etat, genre)) return finir();
        if (trouve) return jouer({ texte: trouve.coup, source: 'solveur', profondeur: trouve.sequence.length, evaluation: 0, noeuds: 0, sequence: trouve.sequence });
        reflexionEnCours.parLeSolveur = false; // le temps repart
        (auGrandAbalone ? chercherAvecKaiga : chercherAvecLaMachine)();
      });
      return;
    }
    // KAIGA (phase 37) : la machine du Grand Abalone, a part — ni phases, ni solveur en fin. Ses 2 coups du tour : la
    // surveillance plus bas la relance tant que son camp a le trait. Son livre d'ouvertures d'abord, comme KAI++ (saab, 2026-12-06 :
    // « Ok fais le livre ») : `livre`, la base du plateau en cours, celle du Grand Abalone (index.html, baseDuPlateau).
    if (auGrandAbalone) {
      const duLivre = coupDuLivre(livre, etat, Math.random);
      if (duLivre) return jouer({ texte: duLivre.texte, source: 'livre', profondeur: 0, evaluation: null, noeuds: 0, sequence: [duLivre.texte] });
      return chercherAvecKaiga();
    }
    // L'ajout So (moteur/solveur-en-fin.js) : en partie, quand la derniere bille adverse est piegee, le solveur d'abord ; rien de lui
    // (pas de gain dans ses tours, ou trop long) : KAI++ cherche, comme avant.
    // Reflechir (une suggestion) : le solveur des la derniere bille adverse, piegee ou non (moteur/solveur-en-fin.js).
    const toursDuSolveur = aide ? 0 : genre === 'jeu' ? toursDuSolveurEnFin(machine, etat) : genre === 'suggestion' ? toursDuSolveurPourReflechir(machine, etat) : 0;
    if (toursDuSolveur > 0) {
      demanderAuSolveurEnFin(etat, toursDuSolveur).then((trouve) => {
        if (!positionInchangee(etat, genre)) return finir();
        if (trouve) return jouer({ texte: trouve.texte, source: 'solveur', profondeur: trouve.sequence.length, evaluation: trouve.evaluation, noeuds: 0, sequence: trouve.sequence });
        chercherAvecLaMachine();
      });
      return;
    }
    chercherAvecLaMachine();

    // Sa reponse (une position, interface/kaiga.js) devient un coup de KAAH (moteur/kaiga.js, lireReponseKaiga) ; interrompue
    // (Arret, une autre position) : rien n'est joue.
    function chercherAvecKaiga() {
      kaiga ??= creerKaiga();
      const travailleur = kaiga;
      // Arret (boite du nom) : le meilleur coup de la derniere profondeur finie, comme KAI++ (interface/ia-reflexion.js) —
      // sans limite de temps, c'est ainsi qu'on la fait jouer (saab, 2026-11-30 : « qd c'est trop long on peut tjs arrêter la
      // machine ») ; rien encore de fini : a la premiere profondeur annoncee.
      let derniere = null;
      let abandonnee = false;
      reflexionEnCours.abandonner = () => {
        abandonnee = true;
        travailleur.interrompre();
      };
      reflexionEnCours.arreterTout = () => {
        if (derniere) travailleur.interrompre();
      };
      // Son 2e coup du tour : la position d'avant le tour (le coup precedent etait le sien), qu'il ne redonnera pas.
      const parent = arbre.chemin.length > 0 ? noeudA(arbre, arbre.chemin.slice(0, -1)) : null;
      const avantLeTour = parent && parent.etat.joueurAuTrait === camp ? ecrirePosition(parent.etat) : '';
      travailleur
        .chercher({
          position: ecrirePosition(etat),
          joueurNoir: camp === 'noir',
          coupsRestants: etat.coupsRestantsAuTrait ?? COUPS_PAR_TOUR_KAIGA,
          // Un PZL : pas plus loin que le dernier tour de l'attaquant, comme KAI++ (chercherAvecLaMachine).
          profondeur: profondeurDeKaiga(aide?.plis ? Math.min(machine.niveau, aide.plis) : machine.niveau, etat.coupsRestantsAuTrait ?? COUPS_PAR_TOUR_KAIGA),
          dureeMs: reflexionPourChercher(machine.reflexionMax) * MILLISECONDES_PAR_SECONDE,
          historique: historique.join('\n'),
          avantLeTour,
          // Ses poids, partis avec la partie (sinon, pour une partie d'avant, ceux de Reglages > Machine > KAIGA).
          poids: texteDesPoidsKaiga(poidsDeRechercheKaiga(machine)),
          margeHasard,
          graine: Math.floor(Math.random() * GRAINE_MAXIMUM),
        }, (progres) => {
          // Chaque profondeur finie : le cadre de reflexion la montre pendant qu'elle cherche (montrerReflexion).
          const lu = lireReponseKaiga(etat, progres);
          if (!lu) return;
          derniere = lu;
          // Sa suite prevue et sa recherche par premier coup (saab, 2026-12-02), comme KAI++ (interface/ia-reflexion.js).
          Object.assign(suivi, { profondeur: lu.profondeur, evaluation: lu.evaluation, noeuds: lu.noeuds, sequence: lu.sequence });
          if (lu.detail) suivi.details = [...(suivi.details ?? []), detailEnTextes(etat, lu)];
          if (suivi.arreter) travailleur.interrompre();
        })
        .then((texte) => {
          const lu = lireReponseKaiga(etat, texte) ?? derniere;
          if (abandonnee || !lu || !positionInchangee(etat, genre)) return finir();
          Object.assign(suivi, { profondeur: lu.profondeur, evaluation: lu.evaluation, noeuds: lu.noeuds });
          jouer({ texte: lu.texte, source: 'kaiga', profondeur: lu.profondeur, evaluation: lu.evaluation, noeuds: lu.noeuds, sequence: textesDeLaSequence(etat, lu.sequence), meilleurSansHasard: margeHasard > 0 ? coupSansLeHasard(etat, lu) : null });
        });
    }

    function chercherAvecLaMachine() {
      // Hors PZL, une position calme (personne ne peut pousser) : quelques secondes suffisent
      // (moteur/position-calme.js ; saab, 2026-10-19 : « le bloc fait chercher trop longtemps »).
      // Sans limite (moteur/ia.js) : un temps qui ne finit jamais avant elle.
      // Dans un PZL, ef a tous les niveaux (moteur/ia.js, poidsPourUnPuzzle).
      // L'ajout Ct (moteur/ia-phase.js) : le profil du milieu des qu'elle tient le centre — jamais dans un PZL.
      // L'ajout Tm : le tour du coup compte aussi (les demi-coups deja joues : l'historique part de la racine et finit sur `etat`).
      const demiCoupsJoues = historique.length - 1;
      bascule = aide ? null : phaseDuReglage(machine, etat, demiCoupsJoues);
      reflexionEnCours.bascule = bascule; // le cadre de son evaluation le dit pendant qu'elle cherche
      const jouee = aide ? machine : reglageDeLaPhase(machine, etat, demiCoupsJoues);
      const sansLimite = { ...jouee, reflexionMax: reflexionPourChercher(machine.reflexionMax), ...(aide ? { poids: poidsPourUnPuzzle(machine.poids) } : {}) };
      const pourChercher = aide?.plis ? { ...sansLimite, niveau: Math.min(machine.niveau, aide.plis) } : aide ? sansLimite : { ...sansLimite, reflexionMax: reflexionDeLaPosition(etat, sansLimite.reflexionMax, machine.reflexionCalme) };

      // L'ajout Pc (moteur/ia-phase.js) : les poids des phases, jamais dans un PZL.
      const recherche = { etat, machine: pourChercher, phases: aide ? '' : phasesPourKaiPlus(machine, etat, demiCoupsJoues), margeHasard, suivi, historique, livre, jouer, finir };
      if (machine.moteur === 'kai++') {
        // Deja cherche par la meme machine : le meme coup, tout de suite (interface/ouvertures-retenues.js). Ni dans un PZL, ni avec
        // du hasard : elle tire alors un autre coup a chaque fois.
        if (genre === 'jeu' && !aide && margeHasard === 0 && machine.niveau >= NIVEAU_MIN_DE_LA_MEMOIRE && dansLOuverture(historique)) {
          recherche.empreinte = empreinteDeLaReflexion(machine, pourChercher, recherche.phases);
        }
        kaiPlus ??= creerKaiPlus();
        // Ses premiers coups tires parmi les meilleurs du livre (moteur/coups-varies.js) : en partie seulement, jamais dans un PZL ;
        // hors du livre, elle cherche.
        const varie = genre === 'jeu' && !aide && varierCeCoup(machine, historique) ? coupVarieDuLivre(base.size > 0 ? base : null, etat, Math.random) : null;
        if (varie) return jouer({ texte: varie.texte, source: 'varie', profondeur: 0, evaluation: null, noeuds: 0, sequence: [varie.texte] });
        reflechirAvecKaiPlus({ ...recherche, kaiPlus, enCours: reflexionEnCours });
      } else {
        reflechirAvecKai({ ...recherche, debut, maintenant, estSuspendue, encoreUtile: () => positionInchangee(etat, genre) && (genre === 'suggestion' || machines[camp] === machine) });
      }
    }
  }

  setInterval(() => {
    if (estSuspendue()) return;
    surveillerLaPause();
    const arbre = partie.obtenirArbre();
    if (arbre !== arbreAffiche) {
      arbreAffiche = arbre;
      reflexion.actualiser(arbre);
      commenterLaSuggestion(arbre);
    }
    if (relance && !suitLaRelance(arbre.chemin)) relance = null;
    if (coupEnAttente) {
      // Il attend tant que la position est la sienne (le temps reste arrete) ; sinon
      // (Annuler, une autre machine) il est oublie.
      if (positionInchangee(coupEnAttente.etat, 'jeu') && machines[coupEnAttente.camp] === coupEnAttente.machine) return partie.suspendreLeTemps(true);
      lacherLeCoupEnAttente(false);
    }
    if (reflexionEnCours) {
      // KAI++ cherche sur un autre fil : si la position a change, on l'arrete
      // (KAI, lui, le voit a sa prochaine tranche).
      if (!positionInchangee(reflexionEnCours.etat, reflexionEnCours.genre)) reflexionEnCours.abandonner?.();
      return montrerReflexion();
    }
    const etat = etatCourant(arbre);
    const camp = etat.joueurAuTrait;
    const active = Boolean(machines[camp]) && enMarche[camp];
    const attend = active && peutJouerIci() && pasAPas && coupsPermis === 0;
    // A chaque coup d'oeil : la boite du nom, refermee, relance le temps.
    if (attend) {
      tempsArretePourAttendre = true;
      partie.suspendreLeTemps(true);
      return;
    }
    if (tempsArretePourAttendre) {
      tempsArretePourAttendre = false;
      partie.suspendreLeTemps(false);
    }
    if (active && peutJouerIci()) {
      coupsPermis = Math.max(0, coupsPermis - 1);
      return reflechir(etat, camp, 'jeu');
    }
    // Deja jouee, et pas par elle : que joue-t-elle ?
    const aEnvisager = active && partie.peutEnvisagerUnCoup() && (toujoursEnvisager || !noeudCourant(arbre).enfants.some((enfant) => enfant.reflexionIA));
    if (aEnvisager && !hypotheses.has(etat)) return reflechir(etat, camp, 'hypothese');
    const voulue = suggestions.get(etat) ?? (aEnvisager ? hypotheses.get(etat) : null) ?? null;
    if (voulue !== hypotheseAffichee) {
      hypotheseAffichee = voulue;
      montrerReflexion();
      montrerTableau();
    }
  }, VERIFICATION_MS);

  // Le coup joue depuis une position ou une suggestion avait ete demandee la
  // recoit en commentaire, qu'il soit celui suggere ou non (une seule fois).
  function commenterLaSuggestion(arbre) {
    if (arbre.chemin.length === 0) return;
    const parent = noeudA(arbre, arbre.chemin.slice(0, -1));
    const suggestion = suggestions.get(parent.etat);
    if (!suggestion) return;
    suggestions.delete(parent.etat);
    partie.ajouterAuCommentaire(arbre.chemin, suggestion.ligne);
  }

  // Annuler retire aussi le coup du joueur quand le dernier coup etait celui
  // de LA machine (voir interface/saisie.js) : apres la premiere suppression,
  // c'est a elle de jouer, et elle rejouerait aussitot. Seulement contre UNE
  // machine en marche : entre deux machines (ou une machine arretee), Annuler
  // ne retire qu'un coup.
  // Le bouton « Relancer » du tableau (voir `relance` plus haut) : les machines
  // arretees repartent aussi. Une hypothese en cours finit tout de suite.
  reflexion.brancherNavigation((chemin) => partie.sauterVersNoeud(chemin));
  reflexion.brancherPasAPas(
    (oui) => {
      pasAPas = oui;
      coupsPermis = 0;
    },
    () => {
      coupsPermis = 1;
    }
  );
  reflexion.brancherRelance(() => {
    relance = { chemin: partie.obtenirArbre().chemin };
    for (const camp of ['noir', 'blanc']) if (machines[camp]) enMarche[camp] = true;
    if (reflexionEnCours?.genre === 'hypothese') {
      reflexionEnCours.abandonner?.();
      reflexionEnCours.suivi.arreter = true;
    }
    marquerNoms();
  });

  partie.definirAnnulationEnDouble((arbre) => {
    const campHumain = machines.noir && !machines.blanc ? 'blanc' : machines.blanc && !machines.noir ? 'noir' : null;
    if (!campHumain || arbre.chemin.length === 0) return false;
    const trait = etatCourant(arbre).joueurAuTrait;
    return trait !== campHumain && enMarche[trait];
  });

  return {
    estMachine: (camp) => Boolean(machines[camp]),
    estEnMarche: (camp) => enMarche[camp],
    machineDe: (camp) => machines[camp],
    basculer: (camp) => {
      enMarche[camp] = !enMarche[camp];
      if (!enMarche[camp] && reflexionEnCours?.camp === camp) {
        reflexionEnCours.suivi.arreter = true;
        reflexionEnCours.arreterTout?.();
      }
      marquerNoms();
    },
    // La machine et le temps, suspendus puis repris (boite du nom).
    suspendre: (oui) => {
      if (oui && debutSuspension === null) debutSuspension = performance.now();
      if (!oui && debutSuspension !== null) {
        dureeSuspendue += performance.now() - debutSuspension;
        debutSuspension = null;
      }
      partie.suspendreLeTemps(oui);
    },
    // Une autre machine pour la suite de la partie (moteur/ia.js, lireMachine),
    // ou null : un humain. Une reflexion en cours pour ce camp est abandonnee.
    definirMachine: (camp, machine) => {
      if (reflexionEnCours?.camp === camp) reflexionEnCours.abandonner?.();
      machines[camp] = machine;
      enMarche[camp] = true;
      evaluations.definirMachines(machines);
      hypotheses = new WeakMap(); // ce qu'elle aurait joue avec ses anciens reglages
      solutions = new Map();
      marquerNoms();
    },
    // Une suggestion de `machine` pour le camp au trait (voir l'en-tete).
    suggerer: (machine) => {
      const etat = etatCourant(partie.obtenirArbre());
      if (etat.vainqueur) return;
      suggestions.delete(etat);
      // Une hypothese en cours cede la place ; un coup de la machine, lui, finit.
      if (reflexionEnCours?.genre === 'hypothese') {
        reflexionEnCours.abandonner?.();
        reflexionEnCours.suivi.arreter = true;
      }
      const lancer = () => (reflexionEnCours ? setTimeout(lancer, VERIFICATION_MS) : reflechir(etat, etat.joueurAuTrait, 'suggestion', machine));
      lancer();
    },
  };
}
