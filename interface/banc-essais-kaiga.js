// LabAlone au GRAND ABALONE (saab, 2026-12-01 : « Dans LabaAlone il faut ajouter GA ») : des profils de KAIGA contre un profil
// de reference, comme les parties de KAI++ (interface/banc-essais-series.js), mais sans livre ni recolte de puzzles. Chaque
// partie part d'une variante GA puis de quelques coups tires au hasard (moteur/banc-kaiga.js) ; chaque coup est cherche par
// KAIGA (interface/kaiga.js), un worker par partie jouee en meme temps. Tout le moteur s'y appelle dans la forme du Grand
// Abalone (moteur/plateau.js, avecLaForme) : la partie a l'ecran ne change pas de plateau.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : moteur/banc-kaiga.js, partiesDuBanc, hasardDuBanc, resumeDuBanc
// (moteur/banc-essais.js), nomDuFichierDuBanc (moteur/banc-noms.js), avecLaForme, FORME_GRAND_ABALONE (moteur/plateau.js),
// lirePosition, ecrirePosition, ecrireCoupNacreSansAmbiguite (moteur/notation.js), appliquerCoup, couleursDuPlateau
// (moteur/partie.js), coupDuLivre (moteur/ia.js), profondeurDeKaiga, texteDesPoidsKaiga, lireReponseKaiga, COUPS_PAR_TOUR_KAIGA (moteur/kaiga.js),
// machineDuProfilKaiga (moteur/profils-kaiga.js), rangDuNiveauKaiga, rechercheKaigaDuBanc (moteur/niveaux-kaiga.js), nomDeLaMachine, MOTEUR_DU_GRAND_ABALONE (moteur/ia.js), margeDuHasard (moteur/hasard.js), creerKaiga (interface/kaiga.js),
// dureeDeReflexionDuBancMs, scoreDuBanc, MILLISECONDES_PAR_SECONDE_BANC, GRAINE_MAX_BANC (interface/banc-essais-partie.js), contenuDuBancKaiga
// (interface/banc-essais-kaiga-page.js), hasardQuiCompte, etatsDesCoupsDuBanc (moteur/banc-reprise.js) viennent de fichiers charges avant celui-ci ou ne servent qu'une fois la page chargee.

const enGrandAbalone = (faire) => avecLaForme(FORME_GRAND_ABALONE, faire);
// La reponse de KAIGA quand le camp au trait n'a aucun coup (solveur/kaiga.cpp, kaiga_chercher).
const REPONSE_SANS_COUP_KAIGA = 'AUCUN';

// Ce que la boite propose au Grand Abalone (interface/banc-essais-choix.js) : le niveau de la Nouvelle partie (le rang de KAIGA 3), la Marguerite
// Belge GA, et 3 coups au hasard au depart (ceux du banc en ligne de commande).
const NIVEAU_PROPOSE_BANC_KAIGA = rangDuNiveauKaiga(3, 0);
const VARIANTE_PAR_DEFAUT_BANC_KAIGA = 'Marguerite Belge GA';
const COUPS_AU_HASARD_PAR_DEFAUT_BANC_KAIGA = 3;
const COUPS_AU_HASARD_MAX_BANC_KAIGA = 20;

// La liste de la reference : les profils de KAIGA, Normal v1 d'abord choisi.
// `voulue` : celle a choisir (en revenant au Grand Abalone), sinon celle de la liste.
function remplirLaReferenceKaigaDuBanc(select, voulue = null) {
  const actuelle = voulue ?? select.value;
  const profils = listerProfilsKaiga();
  select.replaceChildren(...profils.map((profil) => Object.assign(new Option(profil.nom, profil.nom), { title: profil.description })));
  select.value = profils.some((profil) => profil.nom === actuelle) ? actuelle : NOM_PROFIL_KAIGA_PAR_DEFAUT;
  for (const option of select.options) poserCouleurIA(option, couleurDuProfilKaiga(trouverProfilKaiga(option.value)));
  poserCouleurIA(select, couleurDuProfilKaiga(trouverProfilKaiga(select.value)));
}

// Les profils de KAIGA a essayer (comme ceux de KAI++, interface/banc-essais-profils.js) : une ligne par profil du style choisi, sa
// coche, son nom (de la couleur de ses validations), son niveau et sa reflexion.
function dessinerLesProfilsKaigaDuBanc(elements, coches, recherches, reglagesDuProfil, surCoche) {
  const style = elements.style.value;
  elements.profils.replaceChildren(
    ...listerProfilsKaiga()
      .filter((profil) => !style || profil.style === style)
      .map((profil) => {
        const ligne = Object.assign(document.createElement('div'), { className: 'ligne-reglage banc-ligne-profil' });
        const etiquette = Object.assign(document.createElement('label'), { title: profil.description });
        const coche = Object.assign(document.createElement('input'), { type: 'checkbox', checked: coches.has(profil.nom) });
        coche.addEventListener('change', () => {
          if (coche.checked) coches.add(profil.nom);
          else coches.delete(profil.nom);
          surCoche();
        });
        etiquette.append(coche, ` ${profil.nom}`);
        poserCouleurIA(etiquette, couleurDuProfilKaiga(profil));
        const retenir = (cle) => (valeur) => recherches.set(profil.nom, { ...recherches.get(profil.nom), [cle]: valeur });
        ligne.append(etiquette, ...reglagesDuProfil(recherches.get(profil.nom) ?? {}, retenir, profil.nom));
        return ligne;
      })
  );
}

// Le profil de KAIGA tel que le banc le joue : son niveau (son rang, moteur/niveaux-kaiga.js) et sa reflexion, ses poids ; `kaiga` le distingue d'un profil
// de KAI++ (moteur/banc-essais.js, variantesDuBanc ; interface/banc-essais-kaiga-page.js).
const profilKaigaDuBanc = (profil, niveau, temps) => ({ nom: profil.nom, profil: profil.nom, kaiga: true, style: profil.style, numeroDePoids: profil.numeroDePoids, versionProfil: profil.courante, niveau, temps, poids: { ...profil.poids } });

// Sa machine, comme dans le fichier d'une partie contre KAIGA (moteur/profils-kaiga.js, machineDuProfilKaiga) : ses vrais tours et son
// vrai elagage, pas son rang.
function machineKaigaDuBanc(profil) {
  const { tours, elagage } = rechercheKaigaDuBanc(profil);
  return machineDuProfilKaiga({ ...profil, courante: profil.versionProfil }, { niveau: tours, elagage, reflexionMax: profil.temps });
}

// Le nom de sa machine, comme dans le titre d'une partie (KAIGA3El20_Nor_v1), et ce qu'on y fait varier (_Co1200 ; un niveau, son rang :
// son nom entre parentheses ne va pas dans un nom de fichier).
function nomDeMachineKaigaDuBanc(profil) {
  const machine = nomDeLaMachine(machineKaigaDuBanc(profil));
  const variation = profil.nom.includes(' · ') ? `_${profil.nom.slice(profil.nom.indexOf(' · ') + 3).replace(/\([^)]*\)/g, '').replace(/[^\p{L}\p{N},+-]+/gu, '')}` : '';
  return `${machine}${variation}`;
}

// Une partie : la reference contre l'essai. `parametres.coupsAuHasard` : les coups tires au depart (du livre `parametres.livreGa` s'il les connait). Renvoie la partie
// (`tache` et { fin, coups (Nacre), camps (le camp de chaque coup), coupsAuHasard (les premiers, tires au hasard), occurrences, tours, score,
// secondesEssai }) ou null si elle a ete arretee. `suivi` : comme celui des parties de KAI++ (interface/banc-essais-suivi.js).
// `reprise` : comme une partie de KAI++ (interface/banc-essais-partie.js, jouerUnePartieDuBanc) ; le point : { coups, coupsAuHasard,
// secondesEssai, tirages } (l'ouverture tiree au hasard est dans ses coups).
async function jouerUnePartieKaigaDuBanc(tache, reference, essai, parametres, kaiga, controle, suivi = () => {}, { depart: point = null, garder = () => {} } = {}) {
  const depart = enGrandAbalone(() => lirePosition(tache.position));
  const rejoues = point ? enGrandAbalone(() => etatsDesCoupsDuBanc(depart, point.coups)) : null;
  const hasard = hasardQuiCompte(hasardDuBanc(tache.graine), rejoues ? point.tirages : 0);
  // Ses premiers coups : ceux du livre du Grand Abalone tant qu'il les connait (`parametres.livreGa`, la base ; moteur/ia.js, coupDuLivre).
  const duLivre = (etat) => coupDuLivre(parametres.livreGa, etat, hasard)?.coup ?? null;
  const debut = rejoues ? null : enGrandAbalone(() => ouvertureDuBancKaiga(depart, parametres.coupsAuHasard, hasard, duLivre));
  const coupsAuHasard = rejoues ? point.coupsAuHasard : debut.coups.length;
  const coups = rejoues ? [...point.coups] : enGrandAbalone(() => {
    let courant = depart;
    return debut.coups.map((coup) => {
      const texte = ecrireCoupNacreSansAmbiguite(couleursDuPlateau(courant.plateau), courant.joueurAuTrait, coup);
      courant = appliquerCoup(courant, coup).etat;
      return texte;
    });
  });
  // Chaque position de la partie, la derniere comprise : la recolte de PZL la remonte (moteur/banc-kaiga.js).
  const etats = rejoues ?? enGrandAbalone(() => etatsDeLOuverture(depart, debut.coups));
  const camps = rejoues ? rejoues.slice(0, -1).map((etat) => etat.joueurAuTrait) : [...debut.camps];
  let etat = etats.at(-1);
  const historique = enGrandAbalone(() => etats.map(ecrirePosition));
  // A son 2e coup du tour : la position d'avant le tour, qu'il ne redonne jamais (apres l'ouverture : aucune, comme avant).
  let avantLeTour = rejoues && etats.length > 1 && etat.joueurAuTrait === etats.at(-2).joueurAuTrait ? historique.at(-2) : '';
  let secondesEssai = rejoues ? point.secondesEssai : 0;
  if (rejoues) suivi({ coupsJoues: [...coups] });
  let fin = enGrandAbalone(() => finDeLaPartieKaigaDuBanc(etat, historique, coups.length));

  while (!fin) {
    if (controle.arret) return null;
    if (controle.pause) await new Promise((resoudre) => (controle.reprendre = resoudre));
    const reglage = (etat.joueurAuTrait === 'noir') === tache.referenceNoir ? reference : essai;
    const recherche = rechercheKaigaDuBanc(reglage);
    const coupsRestants = etat.coupsRestantsAuTrait ?? COUPS_PAR_TOUR_KAIGA;
    const pourcentDuHasard = reglage === essai ? parametres.margeHasard : parametres.margeHasardReference ?? 0;
    const avant = performance.now();
    suivi({ coup: coups.length + 1, tour: toursDuBancKaiga([...camps, etat.joueurAuTrait]), camp: reglage === reference ? 'référence' : 'essai', debut: avant, score: scoreDuBanc(etat), profondeur: null, evaluation: null });
    const position = enGrandAbalone(() => ecrirePosition(etat));
    const texte = await kaiga.chercher(
      { position, joueurNoir: etat.joueurAuTrait === 'noir', coupsRestants, profondeur: profondeurDeKaiga(recherche.tours, coupsRestants), dureeMs: dureeDeReflexionDuBancMs(reglage.temps), historique: historique.join('\n'), avantLeTour, poids: texteDesPoidsKaiga(recherche.poids),
        // Le hasard (moteur/hasard.js), tire avec la graine du banc : reproductible.
        // Des essais seulement : la reference reste le repere (saab, 2026-12-02), sauf la machine d'une ceinture (margeHasardReference,
        // interface/banc-essais-ceintures-kaiga.js). Sans hasard, le tirage du banc reste celui d'avant.
        margeHasard: margeDuHasard({ moteur: MOTEUR_DU_GRAND_ABALONE, poidsKaiga: reglage.poids }, pourcentDuHasard),
        graine: pourcentDuHasard > 0 ? Math.floor(hasard() * GRAINE_MAX_BANC) : 0 },
      (progres) => {
        const lu = enGrandAbalone(() => lireReponseKaiga(etat, progres));
        if (lu) suivi({ profondeur: lu.profondeur, evaluation: lu.evaluation });
      }
    );
    if (reglage === essai) secondesEssai += (performance.now() - avant) / MILLISECONDES_PAR_SECONDE_BANC;
    // Aucun coup (toutes ses billes bloquees) : il perd, comme au banc en ligne de commande (essais/outils-banc/banc-kaiga.mjs).
    if (String(texte).startsWith(REPONSE_SANS_COUP_KAIGA)) {
      fin = etat.joueurAuTrait === 'noir' ? 'blanc' : 'noir';
      break;
    }
    const lu = enGrandAbalone(() => lireReponseKaiga(etat, texte));
    if (!lu) return null; // interrompu
    coups.push(lu.texte);
    camps.push(etat.joueurAuTrait);
    suivi({ coupsJoues: [...coups] });
    const apres = enGrandAbalone(() => appliquerCoup(etat, lu.coup).etat);
    avantLeTour = apres.joueurAuTrait === etat.joueurAuTrait ? position : '';
    etat = apres;
    etats.push(etat);
    historique.push(enGrandAbalone(() => ecrirePosition(etat)));
    fin = enGrandAbalone(() => finDeLaPartieKaigaDuBanc(etat, historique, coups.length));
    if (!fin) garder({ coups: [...coups], coupsAuHasard, secondesEssai, tirages: hasard.tirages });
  }
  return { ...tache, fin, coups, camps, etats, coupsAuHasard, occurrences: enGrandAbalone(() => occurrencesDesCoups(historique)), tours: toursDuBancKaiga(camps), score: scoreDuBanc(etat), secondesEssai };
}

// La position de depart, puis celle apres chaque coup de l'ouverture.
function etatsDeLOuverture(depart, coups) {
  const etats = [depart];
  for (const coup of coups) etats.push(appliquerCoup(etats.at(-1), coup).etat);
  return etats;
}

// LA RECOLTE de PZL d'une partie gagnee (saab, 2026-12-02 : « Il faut faire tout GA comme Abalone » ; comme interface/
// banc-essais-puzzles.js, puzzleDeLaPartie) : le solveur du Grand Abalone (interface/solveur-ga.js) prouve chaque position, Noir
// au trait (camps inverses sinon) ; une fois trouvee, ses premiers tours gagnants comptes. Renvoie { entree, tours } ou null.
const LIMITE_DU_SOLVEUR_GA_PAR_POSITION_S = 60;
// `limiteS` et `createur` : ceux de Chercher des PZL dans Mes parties (interface/banc-essais-mes-parties.js), sinon ceux du banc.
async function puzzleDeLaPartieKaiga(partie, solveurGa, { toursMini, toursMaxi, limiteS = LIMITE_DU_SOLVEUR_GA_PAR_POSITION_S, createur = CREATEUR_DES_RECOLTES_KAIGA }, suivi, date) {
  if (partie.fin !== 'noir' && partie.fin !== 'blanc') return null;
  suivi({ etape: 'récolte du puzzle (solveur du Grand Abalone)…' });
  const entreeDe = (etat, tours, solutions = '') => entreeDuPuzzleRecolteKaiga({ etat, gagnant: partie.fin, tours, numero: partie.numero, date, createur, solutions });
  const prouver = (etat, tours) => {
    const entree = entreeDe(etat, tours);
    return solveurGa.verifier({ position: entree.pos, noirGagne: entree.winner === 'Noir', tours, limiteSecondes: limiteS });
  };
  const trouve = await recolteDeLaPartieKaiga(partie.etats, partie.fin, async (etat, tours) => (await prouver(etat, tours)).verdict === 'valide', { toursMini, toursMaxi });
  if (!trouve) return null;
  // Le nombre de premiers tours gagnants : seulement quand Noir (celui qui commence le PZL) gagne.
  const { nombreDeSolutions } = await prouver(trouve.etat, trouve.tours);
  const gagnantCommence = entreeDe(trouve.etat, trouve.tours).winner === 'Noir';
  return { entree: entreeDe(trouve.etat, trouve.tours, gagnantCommence && nombreDeSolutions > 0 ? String(nombreDeSolutions) : ''), tours: trouve.tours };
}
const CREATEUR_DES_RECOLTES_KAIGA = "KAIGA (banc d'essais)";

// Une serie de parties de KAIGA (interface/banc-essais.js la lance) : `creerMachine` donne a chaque partie jouee en meme temps son
// worker KAIGA, a la place de KAI++.
// `reprise` : un banc exporte a reprendre, comme serieDePartiesDuBanc (interface/banc-essais-series.js).
function serieDePartiesKaigaDuBanc(essais, reference, parametres, banc, reprise = null) {
  // Dans sa forme : le handicap relit et recrit les positions (moteur/banc-essais.js, varianteAvecLeHandicapDuBanc).
  const taches = reprise?.taches ?? enGrandAbalone(() => partiesDuBanc(essais.length, parametres));
  const parties = [...(reprise?.resultats ?? [])];
  const faites = tachesDejaFaites(parties);
  const points = pointsDeReprise(reprise);
  // La recolte de PZL, si demandee : un seul solveur pour tout le banc, comme en Abalone.
  const { active } = parametres.recolte;
  const recolte = banc.viderLaRecolte();
  recolte.entrees.push(...(reprise?.recolte ?? []));
  const solveurGa = active ? creerSolveurGa() : null;
  const jouer = async (tache, kaiga, suivi) => {
    const partie = await jouerUnePartieKaigaDuBanc(tache, reference, essais[tache.essai], { ...parametres, livreGa: banc.base(true) }, kaiga, banc.controle(), suivi, points.de(tache));
    if (!partie) return;
    const trouve = active ? await puzzleDeLaPartieKaiga(partie, solveurGa, parametres.recolte, suivi, recolte.date) : null;
    // Arretee pendant la recolte : sa reponse n'est pas sure. Une position deja recoltee : une fois.
    if (trouve && !banc.controle()?.arret && !recolte.entrees.some((deja) => deja.entree.pos === trouve.entree.pos)) recolte.entrees.push({ ...trouve, numero: partie.numero });
    delete partie.etats; // les positions ne servaient qu'a la recolte
    parties.push(partie);
    points.oublier(tache);
  };
  const rendu = () => contenuDuBancKaiga({ reference, essais, parties, resume: resumeDuBanc(parties, essais.length), parametres }) + (active ? recolteHtml(recolte.entrees, parametres.recolte) : '');
  const libelle = (tache) => `Partie ${tache.numero}/${taches.length} — ${tache.essai + 1}. ${nomDeMachineKaigaDuBanc(essais[tache.essai])} en ${tache.referenceNoir ? 'Blanc' : 'Noir'}, ${tache.variante ?? ''} ouverture ${tache.ouverture}`;
  const nomDuFichier = (date) => {
    const resume = resumeDuBanc(parties, essais.length);
    return nomDuFichierDuBanc({ date, reference: nomDeMachineKaigaDuBanc(reference), partiesParEssai: taches.length / essais.length, essais: essais.map((essai, rang) => ({ machine: nomDeMachineKaigaDuBanc(essai), ...resume[rang] })), recolte: active });
  };
  // Les parties, pour les revoir depuis le fichier exporte (interface/banc-essais-revoir.js) : leur plateau et le camp de chaque coup.
  const donnees = () => ({
    parties: parties.map((p) => {
      const [essai, adverse] = [machineKaigaDuBanc(essais[p.essai]), machineKaigaDuBanc(reference)];
      return {
        numero: p.numero, variante: p.variante ?? null, position: p.position, plateau: FORME_GRAND_ABALONE.nom,
        essai: nomDeMachineKaigaDuBanc(essais[p.essai]), reference: nomDeMachineKaigaDuBanc(reference), essaiNoir: !p.referenceNoir,
        coups: p.coups, camps: p.camps, coupsAuHasard: p.coupsAuHasard, occurrences: p.occurrences, fin: p.fin, score: p.score,
        machines: p.referenceNoir ? { noir: adverse, blanc: essai } : { noir: essai, blanc: adverse },
      };
    }),
  });
  // Une partie finie, pour la regarder sur le petit plateau, dans sa forme (interface/banc-essais-regarder.js).
  const partieARegarder = (numero) => {
    const p = parties.find((partie) => partie.numero === numero);
    if (!p) return p;
    // Le nom de chaque machine (KAIGA7_Nor_v2), pas seulement son profil (saab, 2026-12-08 : « tu n'indiques pas KAIGA7 ni KAIGA10 »).
    const [essai, adverse] = [nomDeMachineKaigaDuBanc(essais[p.essai]), nomDeMachineKaigaDuBanc(reference)];
    return { numero, position: p.position, coups: p.coups, forme: FORME_GRAND_ABALONE, titre: `Partie ${numero} — ${p.essai + 1}. ${essai} en ${p.referenceNoir ? 'Blanc' : 'Noir'}, ${p.fin}, ${p.score}`, joueurs: p.referenceNoir ? { noir: adverse, blanc: essai } : { noir: essai, blanc: adverse } };
  };
  const reprendre = () => ({ sorte: 'parties', essais, reference, parametres, taches, resultats: parties, recolte: recolte.entrees, enCours: points.liste() });
  return { taches, jouer, rendu, fait: () => parties.length, unite: 'parties', libelle, nomDuFichier, donnees, partieARegarder, nomDeLEssai: (tache) => nomDeMachineKaigaDuBanc(essais[tache.essai]), nomDeLAdversaire: () => nomDeMachineKaigaDuBanc(reference), forme: FORME_GRAND_ABALONE, creerMachine: creerKaiga, reprise: reprendre, dejaFaite: (tache) => faites.has(cleDeTacheDuBanc(tache)) };
}
