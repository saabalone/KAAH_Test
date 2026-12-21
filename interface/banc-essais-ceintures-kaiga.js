// Les CEINTURES DES IA au GRAND ABALONE (saab, 2026-12-04 : « Je n'ai pas Ceintures GA dans Labalone travail ») : les memes
// passages qu'en Abalone (interface/banc-essais-ceintures-passage.js), avec les regles et les jeux des ceintures GA. Ici, les JEUX :
// une variante ou un PZL, un profil de KAIGA contre la machine du grade — la meme qu'un joueur y rencontre
// (interface/entrainement-machines.js) : KAIGA, son profil par defaut.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : avecLaForme, FORME_GRAND_ABALONE (moteur/plateau.js), positionAvecHandicap
// (moteur/entrainement-reglages.js), CEINTURES, campDansLePuzzle, attaqueDansLePuzzle, plisUtilesDuPuzzle, issueDuPuzzle
// (moteur/entrainement.js), toursFinisDuGagnant (moteur/puzzles.js), RESULTAT_NULLE (moteur/entrainement-serie.js),
// trouverProfilKaiga (interface/profils-kaiga.js), NOM_PROFIL_KAIGA_PAR_DEFAUT (moteur/profils-kaiga.js), profilKaigaDuBanc,
// jouerUnePartieKaigaDuBanc (interface/banc-essais-kaiga.js), deroulerLePuzzleKaiga, formeDesPuzzlesKaiga
// (interface/banc-essais-kaiga-puzzles.js), rechercheKaigaDuBanc (moteur/niveaux-kaiga.js), creerMachineDuPuzzleKaiga (interface/machine-puzzle-kaiga.js), nomDuRangKaiga
// (interface/niveaux-kaiga.js), NIVEAU_MAX_DES_PUZZLES, ELAGAGE_DES_PUZZLES_AVEC_ELAGAGE (interface/entrainement-machines.js),
// DEBUT_D_UNE_NULLE_DU_BANC (interface/banc-essais-ceintures.js) ne servent qu'une fois la page chargee.

// La machine d'un grade, en profil du banc : `rang` est son niveau dans l'echelle de KAIGA.
const machineKaigaDuPassage = (rang, reflexion) => profilKaigaDuBanc(trouverProfilKaiga(NOM_PROFIL_KAIGA_PAR_DEFAUT), rang, reflexion);

// Une variante du grade, comme jouerLaVarianteDuPassage (interface/banc-essais-ceintures.js), mais KAIGA n'a pas de livre pour
// varier ses debuts : `hasard` (moteur/entrainement-serie.js, hasardDeLEssai), celui que la serie donne a la machine d'un joueur
// apres un essai rate — sans lui, les essais d'un meme jeu rejoueraient la meme partie.
// `reprise` : comme jouerLaVarianteDuPassage.
async function jouerLaVarianteKaigaDuPassage(jeu, variante, candidat, grade, hasard, kaiga, controle, suivi, { depart = null, garder = () => {} } = {}) {
  const campDeLIA = jeu.sens === 'aller' ? 'noir' : 'blanc';
  const machine = machineKaigaDuPassage(grade.niveau, grade.ia.reflexion);
  const position = avecLaForme(FORME_GRAND_ABALONE, () => positionAvecHandicap(variante.texteBrut, campDeLIA, grade.handicap));
  const tache = { referenceNoir: campDeLIA === 'blanc', graine: depart?.graine ?? Math.floor(Math.random() * GRAINE_MAX_BANC), position };
  suivi({ partie: { position, forme: FORME_GRAND_ABALONE, essaiNoir: campDeLIA === 'noir', adversaire: `machine ${CEINTURES[jeu.ceinture].nom.toLowerCase()} (niv. ${nomDuRangKaiga(grade.niveau)})`, titre: `${CEINTURES[jeu.ceinture].nom}, ${variante.nom} (${jeu.sens})` } });
  const partie = await jouerUnePartieKaigaDuBanc(tache, machine, candidat, { coupsAuHasard: 0, margeHasard: 0, margeHasardReference: Math.max(grade.ia.hasard, hasard) }, kaiga, controle, suivi, { depart, garder: (point) => garder({ ...point, graine: tache.graine }) });
  if (!partie) return null;
  const reussi = partie.fin.startsWith(DEBUT_D_UNE_NULLE_DU_BANC) ? RESULTAT_NULLE : partie.fin === campDeLIA;
  return { reussi, issue: `${partie.fin} ${partie.score}, ${partie.tours} tours` };
}

// Un PZL du grade, comme jouerLePuzzleDuPassage (interface/banc-essais-ceintures.js) : l'IA attaque a l'aller et defend a la
// revanche ; chacune ne cherche que les tours qui restent, l'IA sans elagage. La machine est le solveur,
// comme contre un joueur ; KAIGA, selon l'option des PZL, s'il ne trouve rien.
async function jouerLePuzzleKaigaDuPassage(jeu, puzzle, candidat, options, kaiga, controle, suivi, reprise = {}) {
  const forme = formeDesPuzzlesKaiga();
  const campDeLIA = campDansLePuzzle(jeu.sens, puzzle.campGagnant);
  const machine = machineKaigaDuPassage(1, options.reflexionPzl); // ses tours viennent du PZL, pas de son niveau
  suivi({ partie: { position: puzzle.texteBrut, forme, essaiNoir: campDeLIA === 'noir', adversaire: 'machine du PZL', titre: `${CEINTURES[jeu.ceinture].nom}, ${puzzle.nom} (${jeu.sens})` } });
  const solveur = creerMachineDuPuzzleKaiga(forme);
  const puzzleAvecSesFins = { ...puzzle, finsDuPremierTour: puzzle.entree?.finsDuPremierTour };
  const reglageDe = (camp, coupsJoues) => {
    const toursFinis = avecLaForme(forme, () => toursFinisDuGagnant(coupsJoues, puzzle.campGagnant));
    const toursUtiles = Math.min(NIVEAU_MAX_DES_PUZZLES, plisUtilesDuPuzzle(puzzle.toursMaximum, toursFinis, camp === puzzle.campGagnant));
    if (camp !== campDeLIA) return { nom: 'machine', solveur, temps: machine.temps, tours: toursUtiles, poids: { ...machine.poids, elagage: options.pzlSansElagage ? 0 : ELAGAGE_DES_PUZZLES_AVEC_ELAGAGE } };
    return { nom: 'essai', temps: candidat.temps, tours: Math.min(rechercheKaigaDuBanc(candidat).tours, toursUtiles), poids: { ...candidat.poids, elagage: 0 } };
  };
  const ligne = await deroulerLePuzzleKaiga(puzzleAvecSesFins, reglageDe, kaiga, controle, suivi, reprise);
  solveur.arreter();
  if (!ligne) return null;
  if (!ligne.suite) return { reussi: ligne.campBloque !== null && ligne.campBloque !== campDeLIA, issue: 'plus de coup' };
  return { reussi: issueDuPuzzle(attaqueDansLePuzzle(jeu.sens, puzzle.campGagnant), ligne.suite, options.pzlDernierTour), issue: `${ligne.coups.length} coups` };
}
