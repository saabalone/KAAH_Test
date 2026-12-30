// Les MACHINES de l'Entrainement et des Ceintures (extrait d'interface/entrainement-partie.js, regle des 200 lignes) : en
// Variantes au niveau de la ceinture ; en PZL SANS elagage (la meilleure defense, ou la meilleure attaque quand le joueur
// defend), assez profond pour voir la fin du puzzle. En Abalone, l'IA par defaut ; au Grand Abalone, KAIGA.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : REFLEXION_SANS_LIMITE_S (moteur/ia.js), REFLEXION_CALME_EN_CEINTURE_S
// (moteur/position-calme.js), machineDuProfil (moteur/profils-ia.js), avecLElagageForce
// (interface/choix-joueurs.js), nomDuProfilIAParDefaut (interface/profils-ia.js), profilDuChoix (interface/liste-profils-choix.js),
// machineDuProfilKaiga, NOM_PROFIL_KAIGA_PAR_DEFAUT (moteur/profils-kaiga.js), trouverProfilKaiga (interface/profils-kaiga.js),
// niveauKaigaDuRang (moteur/niveaux-kaiga.js), entrainementAuGrandAbalone (interface/profils-entrainement.js),
// plisUtilesDuPuzzle (moteur/entrainement.js) viennent de fichiers charges avant celui-ci.

const NIVEAU_MAX_DES_PUZZLES = 8; // NIVEAU_MAX_IA (moteur/ia-recherche.js)
const ELAGAGE_DES_PUZZLES_AVEC_ELAGAGE = 10; // la case « sans elagage » decochee

// La machine des ceintures : l'IA par defaut (saab, 2026-10-18 : « l'IA par défaut sera
// toujours celle utilisée pour les ceintures ») — son style, sa version et ses poids ; le
// niveau, l'elagage et la reflexion viennent de la ceinture (ou des options des PZL). Le
// livre : en Variantes, pas en PZL. L'elagage du grade vaut a toutes ses phases (avecLElagageForce,
// interface/choix-joueurs.js) : la copie du milieu ou de la fin gardait celui du profil (10), si bien
// qu'une machine des Dans, sans elagage, elaguait des la 2e bille sortie (constate le 2026-11-05).
function machineDesCeintures({ niveau, reflexionMax, elagage, livre }) {
  return avecLElagageForce(machineDuProfil(profilDuChoix(nomDuProfilIAParDefaut()), { niveau, reflexionMax, moteur: 'kai++', livre }), elagage);
}

// Celle du Grand Abalone : KAIGA, son profil par defaut. `tours` : ceux qu'elle regarde d'avance (un tour = 2 coups d'un camp).
function machineDesCeinturesKaiga({ tours, elagage, reflexionMax }) {
  return machineDuProfilKaiga(trouverProfilKaiga(NOM_PROFIL_KAIGA_PAR_DEFAUT), { niveau: tours, elagage, reflexionMax });
}

// En Variantes, la machine d'un `grade` (moteur/entrainement-lecture.js, ceintures). Au Grand Abalone, son niveau est le rang de
// l'echelle de KAIGA, 1 a 10 (moteur/niveaux-kaiga.js), qui porte deja son elagage.
function machineDUnGrade(grade) {
  if (!entrainementAuGrandAbalone()) {
    const machine = machineDesCeintures({ niveau: grade.niveau, reflexionMax: grade.ia.reflexion, elagage: grade.ia.elagage, livre: true });
    return grade.ia.reflexion === REFLEXION_SANS_LIMITE_S ? { ...machine, reflexionCalme: REFLEXION_CALME_EN_CEINTURE_S } : machine;
  }
  const { tours, elagage } = niveauKaigaDuRang(grade.niveau);
  return machineDesCeinturesKaiga({ tours, elagage, reflexionMax: grade.ia.reflexion });
}

// Contre un joueur qui attaque (`attaque`) ou defend le PZL `puzzle` ; `options` : celles du profil (moteur/entrainement-lecture.js).
// Assez profond pour son premier coup (moteur/entrainement.js) ; ensuite, chaque coup ne cherche que les tours qui restent
// (index.html, aideDuPuzzle). Noir joue toujours le premier : en defense d'un PZL ou Noir gagne, elle repond a son coup.
function machineDUnPuzzle(puzzle, attaque, options) {
  const attaquantDejaJoue = attaque && puzzle.campGagnant === 'noir' ? 1 : 0;
  const plis = plisUtilesDuPuzzle(puzzle.toursMaximum, attaquantDejaJoue, !attaque);
  const niveau = Math.max(1, Math.min(NIVEAU_MAX_DES_PUZZLES, plis));
  const elagage = options.pzlSansElagage ? 0 : ELAGAGE_DES_PUZZLES_AVEC_ELAGAGE;
  return entrainementAuGrandAbalone()
    ? machineDesCeinturesKaiga({ tours: niveau, elagage, reflexionMax: options.reflexionPzl })
    : machineDesCeintures({ niveau, reflexionMax: options.reflexionPzl, elagage, livre: false });
}
