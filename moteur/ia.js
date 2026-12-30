// L'adversaire artificiel (phase 29 ⚠, PLAN.md, specification amendee avec
// saab le 2026-09-27) : d'abord le LIVRE D'OUVERTURES — la base de coups
// choisie dans Reglages (la _Fus par defaut) quand la position y figure —
// sinon la recherche (moteur/ia-recherche.js) avec l'evaluation du style
// choisi (moteur/ia-evaluation.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : conseilsDuCampAuTrait
// (next-move.js), ecrirePosition, lireCoupNacre, ecrireCoupNacreSansAmbiguite
// (notation.js), couleursDuPlateau, appliquerCoup (partie.js), rechercherCoup,
// NIVEAUX_IA (ia-recherche.js), STYLES_IA, CLES_POIDS_IA, VALEUR_VICTOIRE_IA
// (ia-evaluation.js), CLES_POIDS_IA_V2, STYLES_IA_V2 (ia-evaluation-v2.js),
// CLES_POIDS_IA_V3, STYLES_IA_V3 (ia-evaluation-v3.js), CLES_POIDS_IA_V4,
// STYLES_IA_V4 (ia-evaluation-v4.js), CLES_POIDS_IA_V5, STYLES_IA_V5
// (ia-evaluation-v5.js), OPTIONS_IA, CLES_OPTIONS_IA (ia-ajouts.js) viennent de fichiers
// charges avant celui-ci.

// Parmi les coups de la base, sont "parmi les meilleurs" ceux qui ont au
// moins cette fraction des victoires du premier (tri des Conseils) : un peu de
// variete d'une partie a l'autre, jamais un coup rarement gagnant.
const FRACTION_DES_VICTOIRES_LIVRE = 0.5;
// Puis, parmi eux, au POURCENTAGE de victoires (saab, 2026-11-01 : « Ok, pour pourcentage ») : contre AP6, au 3e coup
// de Blanc, le livre tirait b4d4 (63 victoires sur 129 parties, 49 %) ou g4f5 (37 sur 105, 35 %) — tres joue, g4f5
// avait assez de victoires, et il a perdu les 3 parties. Seuls comptent les coups joues PARTIES_MINIMUM_LIVRE fois au
// moins (en dessous, le pourcentage ne dit rien) ; restent ceux a ECART_DE_POURCENTAGE_LIVRE points au plus du
// meilleur. Parmi les coups qu'il tirait seulement : sur tous, il changerait de repertoire (c6d5, 55 % sur 93 parties,
// au lieu de a5d5, 47 % sur 4902, des le 2e coup de Blanc).
const PARTIES_MINIMUM_LIVRE = 20;
const ECART_DE_POURCENTAGE_LIVRE = 2;

const partiesDuConseil = ({ victoires, defaites, nulles }) => victoires + defaites + nulles;
const pourcentageDeVictoires = (conseil) => (100 * conseil.victoires) / partiesDuConseil(conseil);

// Les conseils (tries par victoires) que le livre peut tirer. Sans resultat (le livre du Grand Abalone, moteur/next-move.js,
// conseilsSansResultat : tries par parties jouees), les plus joues : au moins la meme fraction des parties du premier.
function conseilsTiresParLeLivre(conseils) {
  if (conseils[0]?.jouees !== undefined) return conseils.filter((conseil) => conseil.jouees >= conseils[0].jouees * FRACTION_DES_VICTOIRES_LIVRE);
  const meilleur = conseils[0]?.victoires ?? 0;
  const parVictoires = conseils.filter((conseil) => conseil.victoires > 0 && conseil.victoires >= meilleur * FRACTION_DES_VICTOIRES_LIVRE);
  const assezJoues = parVictoires.filter((conseil) => partiesDuConseil(conseil) >= PARTIES_MINIMUM_LIVRE);
  if (assezJoues.length === 0) return parVictoires;
  const meilleurPourcentage = Math.max(...assezJoues.map(pourcentageDeVictoires));
  return assezJoues.filter((conseil) => pourcentageDeVictoires(conseil) >= meilleurPourcentage - ECART_DE_POURCENTAGE_LIVRE);
}

// Un coup du livre pour le camp au trait de `etat`, ou null (pas de base,
// position inconnue, aucun coup gagnant connu). Memes filtres que les Conseils
// (obtenirConseils : jamais un coup de l'adversaire ni un coup qui ne colle
// pas au plateau reel).
function coupDuLivre(base, etat, hasard) {
  if (!base) return null;
  const candidats = conseilsTiresParLeLivre(conseilsDuCampAuTrait(base, ecrirePosition(etat), etat.joueurAuTrait));
  if (candidats.length === 0) return null;
  const choisi = candidats[Math.floor(hasard() * candidats.length)];
  const coup = lireCoupNacre(couleursDuPlateau(etat.plateau), etat.joueurAuTrait, choisi.coup);
  return coup ? { coup, texte: choisi.coup } : null;
}

// Les textes Nacre d'une suite de coups joues a partir de `etat` (la sequence
// prevue par la recherche), chacun ecrit sur SA position, comme dans la partie.
function textesDeLaSequence(etat, coups) {
  const textes = [];
  let courant = etat;
  for (const coup of coups) {
    textes.push(ecrireCoupNacreSansAmbiguite(couleursDuPlateau(courant.plateau), courant.joueurAuTrait, coup));
    courant = appliquerCoup(courant, coup).etat;
  }
  return textes;
}

// Le coup de l'IA pour le camp au trait de `etat`. `options` : { niveau (1 a
// 3), poids (moteur/ia-evaluation.js), base (moteur/next-move.js,
// analyserBaseNextMove — ou null), hasard (() => [0, 1[), maintenant (() =>
// millisecondes), echeance (en millisecondes, meme horloge), suivi (facultatif,
// moteur/ia-recherche.js) }. Generatrice, comme rechercherCoup (voir son
// en-tete). Renvoie { coup, texte (Nacre, tel qu'il sera range dans la
// partie), source ('livre' | 'recherche'), profondeur, evaluation (null pour le
// livre), sequence (textes Nacre de la suite prevue), noeuds }.
function* choisirCoupIA(etat, options) {
  const livre = coupDuLivre(options.base, etat, options.hasard);
  if (livre) return { ...livre, source: 'livre', profondeur: 0, evaluation: null, sequence: [livre.texte], noeuds: 0 };
  const { coup, profondeur, evaluation, sequence, noeuds } = yield* rechercherCoup(etat, options);
  const textes = textesDeLaSequence(etat, sequence);
  return { coup, texte: textes[0], source: 'recherche', profondeur, evaluation, sequence: textes, noeuds };
}

// Le reglage d'UNE machine (phase 32) : ce que la partie retient, ecrit dans
// son fichier (champ Machines, propre a KAAH) pour pouvoir comparer les
// reglages ensuite (saab). `version` : celle de l'IA (la 1 est celle de la
// phase 29, gardee telle quelle pour comparer aux suivantes) ; `style` : le
// style de base (nom de la machine) ; `profil` : le nom du profil IA
// (moteur/profils-ia.js) ; `poids` : ceux de l'evaluation ; `reflexionMax` : en
// secondes, SA pendule tourne pendant ce temps.
// Les versions jouables (la 1 gardee pour comparer, saab) ; la 1 par defaut.
const VERSION_IA = 1;
// L'elagage propose (saab, 2026-10-02 : « par ex. Elag = 10 ») : celui des
// profils integres « … v2el » et le premier propose dans Reglages.
const ELAGAGE_PAR_DEFAUT_IA = 10;
// « el » pour elaguer (saab, 2026-10-03 : remplace le « b » de « v2b ») : le nom des
// profils integres (Normal v5el) et la liste des versions de Reglages ; « El » dans les
// noms affiches et ceux des machines (saab, 2026-10-16 : une majuscule par suffixe).
const SUFFIXE_ELAGAGE_IA = 'el';
const SUFFIXE_ELAGAGE_NOM_IA = 'El';
// Le livre, toujours dit, juste apres l'elagage (saab, 2026-10-28 : « les anciens profils dans les essais n'ont
// rien alors que la plupart sont avec livre ... ls, la ok après El, mais ... Ls, La, car on commence par une
// majuscule »).
const SUFFIXE_AVEC_LIVRE_NOM_IA = 'La';
const SUFFIXE_SANS_LIVRE_NOM_IA = 'Ls';
// Le jeu de poids (_k2, _v3) : _k pour un profil de KAAH, _v pour un profil perso (saab, 2026-10-28 : « pour
// éviter toute ambiguité du nom de version, pour les machines perso on garde _v, et pour KAAH, on met _k ») —
// chacun ses numeros, jamais deux poids sous le meme nom.
const LETTRE_POIDS_KAAH_NOM_IA = 'k';
const LETTRE_POIDS_PERSO_NOM_IA = 'v';
const lettreDuJeuDePoids = (personnel) => (personnel ? LETTRE_POIDS_PERSO_NOM_IA : LETTRE_POIDS_KAAH_NOM_IA);
// Pareil pour le jeu d'ajouts (saab, 2026-10-31) : « 5M1 », la 1re modification a soi du P5 de KAAH (moteur/noms-ia.js).
const LETTRE_MODIFICATION_DES_AJOUTS = 'M';
const FORME_JEU_D_AJOUTS_MODIFIE = /^(\d+)M(\d+)$/;
const estUnJeuDAjoutsModifie = (numero) => typeof numero === 'string' && FORME_JEU_D_AJOUTS_MODIFIE.test(numero);
const VERSIONS_IA = [1, 2, 3, 4, 5];
// Les poids de chaque version, et ceux par defaut de chaque style.
const POIDS_DES_VERSIONS_IA = {
  1: { cles: CLES_POIDS_IA, styles: STYLES_IA },
  2: { cles: [...CLES_POIDS_IA, ...CLES_POIDS_IA_V2], styles: STYLES_IA_V2 },
  // La 3 (moteur/ia-evaluation-v3.js) : cases, compacite, gain et perte selon le score.
  3: { cles: [...CLES_POIDS_IA, ...CLES_POIDS_IA_V2, ...CLES_POIDS_IA_V3], styles: STYLES_IA_V3 },
  // La 4 (moteur/ia-evaluation-v4.js) : le piege.
  4: { cles: [...CLES_POIDS_IA, ...CLES_POIDS_IA_V2, ...CLES_POIDS_IA_V3, ...CLES_POIDS_IA_V4], styles: STYLES_IA_V4 },
  // La 5 (moteur/ia-evaluation-v5.js) : un poids par sorte de sumito, a la place du Sumito unique.
  5: {
    cles: [...CLES_POIDS_IA, ...CLES_POIDS_IA_V2.flatMap((cle) => (cle === 'sumito' ? CLES_POIDS_IA_V5 : [cle])), ...CLES_POIDS_IA_V3, ...CLES_POIDS_IA_V4],
    styles: STYLES_IA_V5,
  },
};
const NOMS_STYLES_IA = { agressif: 'Agressif', normal: 'Normal', defensif: 'Défensif' };
const ABREVIATIONS_STYLES_IA = { agressif: 'Agr', normal: 'Nor', defensif: 'Def' };
// `moteur` (saab, 2026-09-30) : 'kai', la recherche en JavaScript de ce fichier,
// ou 'kai++', la meme en C++ (solveur/kai-plus.cpp), pour les comparer.
// 'kaiga' (phase 37, solveur/kaiga.cpp) : la machine du Grand Abalone — seulement son niveau et son temps.
const MOTEURS_IA = ['kai', 'kai++', 'kaiga'];
const PREFIXES_MOTEURS_IA = { kai: 'KAI', 'kai++': 'KAI++', kaiga: 'KAIGA' };
const MOTEUR_DU_GRAND_ABALONE = 'kaiga';
const MACHINE_PAR_DEFAUT = { moteur: 'kai', version: VERSION_IA, niveau: 2, style: 'normal', profil: NOMS_STYLES_IA.normal, poids: STYLES_IA.normal, reflexionMax: 5, livre: true, elagage: 0 };
// Jusqu'a 5 minutes (saab, 2026-10-22 : « il manque des paliers et infini » — sans elagage,
// le niveau 7 demande jusqu'a 70 s par coup) ; 0 : sans limite, comme au banc d'essais.
const REFLEXION_MAX_BORNES_S = { min: 0.5, max: 300 };
const REFLEXION_SANS_LIMITE_S = 0;
// Pour chercher sans limite : un temps qui ne finit jamais avant elle (le meme qu'au banc).
const REFLEXION_SANS_LIMITE_EN_RECHERCHE_S = 1e6;
const reflexionPourChercher = (reflexionMax) => (reflexionMax === REFLEXION_SANS_LIMITE_S ? REFLEXION_SANS_LIMITE_EN_RECHERCHE_S : reflexionMax);

// Les poids d'une machine qui joue un PZL (saab, 2026-10-23 : « adapter fn seulement pour les PZL ») :
// ef (plus d'elagage des qu'un camp a tant de billes ejectees) vaut a tous les niveaux — fn 0. Un PZL
// de 4 tours se cherche a 7 demi-coups, au-dela du fn des profils (6) : l'elagage y jetait la solution.
const poidsPourUnPuzzle = (poids) => (poids.elagageFin !== undefined && poids.elagageFinNiveau !== undefined ? { ...poids, elagageFinNiveau: 0 } : poids);
const PREMIERE_VERSION_DU_PROFIL_IA = 1;

// Le nom du profil integre d'un style et d'une version : « Normal », « Normal
// v2 », et « Normal v2el » s'il elague.
function nomDuProfilIntegre(style, version, elagage = 0) {
  if (version === VERSION_IA && !elagage) return NOMS_STYLES_IA[style];
  return `${NOMS_STYLES_IA[style]} v${version}${elagage ? SUFFIXE_ELAGAGE_IA : ''}`;
}

// Un reglage relu (fichier, stockage) : null pour un joueur humain, sinon
// chaque valeur valide gardee, les autres ramenees a leur defaut — un poids
// manquant ou faux prend celui du style : jamais une machine qui ne saurait pas
// jouer.
function lireMachine(brut) {
  if (!brut || typeof brut !== 'object') return null;
  const style = brut.style in STYLES_IA ? brut.style : MACHINE_PAR_DEFAUT.style;
  const version = VERSIONS_IA.includes(brut.version) ? brut.version : VERSION_IA;
  // L'elagage (moteur/ia-recherche.js, meilleursCoupsIA) : 0, aucun.
  const elagage = Number.isInteger(brut.elagage) && brut.elagage > 0 ? brut.elagage : 0;
  const { cles, styles } = POIDS_DES_VERSIONS_IA[version];
  const poids = Object.fromEntries(cles.map((cle) => [cle, Number.isFinite(brut.poids?.[cle]) ? brut.poids[cle] : styles[style][cle]]));
  // Les ajouts (le sumito vide, moteur/ia-sumito-vide.js) : seulement s'il a leur poids.
  for (const cle of CLES_OPTIONS_IA) if (Number.isFinite(brut.poids?.[cle])) poids[cle] = brut.poids[cle];
  const reflexion = Number(brut.reflexionMax);
  return {
    moteur: MOTEURS_IA.includes(brut.moteur) ? brut.moteur : MACHINE_PAR_DEFAUT.moteur,
    version,
    niveau: brut.niveau in NIVEAUX_IA ? Number(brut.niveau) : MACHINE_PAR_DEFAUT.niveau,
    style,
    profil: typeof brut.profil === 'string' && brut.profil !== '' ? brut.profil : nomDuProfilIntegre(style, version, elagage),
    poids,
    reflexionMax:
      brut.reflexionMax === REFLEXION_SANS_LIMITE_S
        ? REFLEXION_SANS_LIMITE_S
        : Number.isFinite(reflexion) && reflexion > 0
          ? Math.min(REFLEXION_MAX_BORNES_S.max, Math.max(REFLEXION_MAX_BORNES_S.min, reflexion))
          : MACHINE_PAR_DEFAUT.reflexionMax,
    // Le livre d'ouvertures (la base de coups, saab 2026-10-01) : oui, sauf s'il
    // est explicitement refuse — un fichier d'avant ce reglage le garde.
    livre: brut.livre !== false,
    elagage,
    // Ses premiers coups tires parmi les bons (moteur/coups-varies.js) : seulement si le fichier le dit.
    ...(brut.premiersCoupsVaries === true ? { premiersCoupsVaries: true } : {}),
    // Les copies des phases (les ajouts Ct et Ph, moteur/ia-phase.js) : le milieu avec l'un ou l'autre, la fin seulement avec Ph.
    ...(('centreTenu' in poids || 'phasesAuScore' in poids) && brut.milieu && typeof brut.milieu === 'object' ? { milieu: lireProfilDuMilieu(brut.milieu) } : {}),
    ...('phasesAuScore' in poids && brut.fin && typeof brut.fin === 'object' ? { fin: lireProfilDuMilieu(brut.fin) } : {}),
    ...('phasesAuScore' in poids && brut.finEnAvance && typeof brut.finEnAvance === 'object' ? { finEnAvance: lireProfilDuMilieu(brut.finEnAvance) } : {}),
    // KAIGA : ses poids, partis avec la partie (moteur/kaiga.js ; saab, 2026-12-01 : « sinon on ne va pas savoir »).
    ...(brut.moteur === MOTEUR_DU_GRAND_ABALONE && brut.poidsKaiga && typeof brut.poidsKaiga === 'object' ? { poidsKaiga: poidsKaigaComplets(brut.poidsKaiga) } : {}),
    // Le hasard d'une machine d'Entrainement (interface/entrainement-partie.js), 0 compris : le bouton Hasard n'y change rien.
    // Aussi celui choisi pour une partie ordinaire (interface/choix-niveau-ceinture.js).
    ...(Number.isFinite(brut.hasard) && brut.hasard >= 0 ? { hasard: brut.hasard } : {}),
    // Son temps en position calme, si ce n'est pas celui de tous (interface/entrainement-machines.js).
    ...(Number.isFinite(brut.reflexionCalme) && brut.reflexionCalme > 0 ? { reflexionCalme: brut.reflexionCalme } : {}),
    // L'indice de son profil (moteur/profils-ia.js), s'il en a un.
    ...(Number.isInteger(brut.indiceProfil) && brut.indiceProfil > 0 ? { indiceProfil: brut.indiceProfil } : {}),
    // La version de son profil (moteur/historique-profil-ia.js), au-dela de la 1re.
    ...(Number.isInteger(brut.versionProfil) && brut.versionProfil > PREMIERE_VERSION_DU_PROFIL_IA ? { versionProfil: brut.versionProfil } : {}),
    // Les numeros de son nom (saab, 2026-10-16, moteur/noms-ia.js) : Pn (ou PnMm), _v, _h.
    ...Object.fromEntries(['numeroDesAjouts', 'numeroDePoids', 'versionHistorique'].filter((cle) => Number.isInteger(brut[cle]) && brut[cle] > 0).map((cle) => [cle, brut[cle]])),
    ...(estUnJeuDAjoutsModifie(brut.numeroDesAjouts) ? { numeroDesAjouts: brut.numeroDesAjouts } : {}),
  };
}

// Le profil du milieu d'une machine qui a l'ajout Ct (moteur/ia-phase.js) : une COPIE de ses
// reglages (saab, 2026-10-23 : « lance Copie » — le changer ou le supprimer ensuite ne touche plus
// la machine), sans son propre Ct : jamais de bascule en chaine.
function lireProfilDuMilieu(brut) {
  const { profil, version, elagage, style, poids } = lireMachine({ ...brut, milieu: undefined, fin: undefined, finEnAvance: undefined });
  const { centreTenu, phasesAuScore, avancePourLaFinEnAvance, phaseDeChaquePosition, phaseSelonLaPosition, toursPourLeMilieu, niveauMortSubite, approfondirEnDangerJusquAuNiveau, solveurEnFin, ...sansBascule } = poids;
  return { profil, version, elagage, style, poids: sansBascule };
}

// Les machines d'une partie : { noir, blanc }, chacune un reglage ou null (un
// humain) ; null s'il n'y en a aucune. `machines` : le champ Machines du
// fichier ; `ancienAdversaire` : l'ancien champ Adversaire (phase 29, une
// seule machine et son camp), relu pour les parties d'avant la phase 32.
function lireMachines(machines, ancienAdversaire) {
  const source =
    machines && typeof machines === 'object'
      ? machines
      : ancienAdversaire && typeof ancienAdversaire === 'object'
        ? { [ancienAdversaire.camp === 'noir' ? 'noir' : 'blanc']: ancienAdversaire }
        : {};
  const lues = { noir: lireMachine(source.noir), blanc: lireMachine(source.blanc) };
  return lues.noir || lues.blanc ? lues : null;
}

// « 1s2 » pour 1,2 s (saab : « 1,2 n'est pas possible » dans un nom), « 5s ». Sans limite, le nom ne dit
// aucun temps (morceauxDuNomDeLaMachine).
const DIXIEMES_PAR_SECONDE_IA = 10;
function formaterTempsReflexion(secondes) {
  const dixiemes = Math.round(secondes * DIXIEMES_PAR_SECONDE_IA);
  const entier = Math.floor(dixiemes / DIXIEMES_PAR_SECONDE_IA);
  const reste = dixiemes % DIXIEMES_PAR_SECONDE_IA;
  return reste === 0 ? `${entier}s` : `${entier}s${reste}`;
}

// « v4El10Sv » : la version, l'elagage et les ajouts en clair (saab, 2026-10-07 : les
// ajouts en suffixe, apres l'elagage) — l'infobulle d'un profil montre ce que son Pn cache.
function suffixeDeVersionIA({ version, elagage, poids }) {
  return `v${version}${elagage ? `${SUFFIXE_ELAGAGE_NOM_IA}${elagage}` : ''}${codeDesAjoutsDansLeNom(poids)}`;
}

// Le nom que prend le camp d'une machine (saab) : KAI, son niveau, son style en
// trois lettres, son temps de reflexion — ex. KAI2_Nor_5s, KAI3_Agr_1s2 ; la
// version 2 et les suivantes l'ajoutent (KAI2_Nor_5s_v2), la 1 garde son nom ; un
// elagage, « El » et le nombre de coups gardes (KAI2_Nor_5s_v2El10). Saab, 2026-10-16 :
// les ajouts par leur numero Pn (moteur/noms-ia.js) — en clair s'il n'en a pas
// (SvEc) — puis le numero du jeu de poids de sa famille (_v3) et, pour un profil retouche, son numero dans
// l'historique (_h4) : KAI++8_Nor_30s_v5El10P2_v3_h4.
// Lettres, chiffres et « _ » seulement (moteur/nom-partie.js, nomJoueurAutorise).
function nomDeLaMachine(machine) {
  return morceauxDuNomDeLaMachine(machine).map(({ texte }) => texte).join('');
}

// `nom` est-il celui que cette machine prend d'elle-meme, ou un nom tape a la main ? Une partie lancee avant que le nom dise le seuil des
// phases (2026-11-05) porte encore le nom sans lui : il doit continuer a suivre le choix (interface/noms-joueurs.js).
function estLeNomDeLaMachine(nom, machine) {
  const { phasesAuScore, ...sansLeSeuil } = machine.poids;
  // Et une partie de ceinture d'avant le 2026-12-20, le nom sans le hasard.
  return nom === nomDeLaMachine(machine) || nom === nomDeLaMachine({ ...machine, hasard: 0 }) || nom === nomDeLaMachine({ ...machine, poids: sansLeSeuil });
}

// La version du profil dans le nom : une ancienne version choisie (versionHistorique), sinon la version courante d'un
// profil retouche (saab, 2026-11-03 : « Oui la 1, c'est logique » — deux parties « P5M8_v2 » n'avaient pas les memes
// poids, ni Pn ni _v ne changeant avec la valeur d'un poids) ; rien pour un profil jamais retouche.
const SUFFIXE_VERSION_DU_PROFIL_NOM_IA = '_h';
function suffixeDeLaVersionDuProfil({ versionHistorique, versionProfil }) {
  if (versionHistorique) return `${SUFFIXE_VERSION_DU_PROFIL_NOM_IA}${versionHistorique}`;
  return versionProfil > PREMIERE_VERSION_DU_PROFIL_IA ? `${SUFFIXE_VERSION_DU_PROFIL_NOM_IA}${versionProfil}` : '';
}

// Le hasard, juste apres le niveau ; a la fin du nom, « _h » est la version du profil (SUFFIXE_VERSION_DU_PROFIL_NOM_IA).
const SUFFIXE_HASARD_NOM_IA = '_h';

// Le meme nom en morceaux { cle, texte } — moteur, niveau, style, temps, profil (la version,
// l'elagage, les ajouts, le jeu de poids, l'historique), et les « _ » entre eux : l'affichage
// colore chacun (saab, 2026-10-22 : sa valeur par defaut en marron).
function morceauxDuNomDeLaMachine(machine) {
  // KAIGA : son niveau, son temps et ses poids changes, rien du profil de KAI++ qu'elle n'a pas (« KAIGA3_5s »).
  if (machine.moteur === MOTEUR_DU_GRAND_ABALONE) {
    const temps = machine.reflexionMax === REFLEXION_SANS_LIMITE_S ? [] : [{ cle: 'separateur', texte: '_' }, { cle: 'temps', texte: formaterTempsReflexion(machine.reflexionMax) }];
    // L'elagage de son niveau (moteur/niveaux-kaiga.js ; saab, 2026-12-03) : « KAIGA3El20 ».
    const niveau = { cle: 'niveau', texte: `${machine.niveau}${machine.elagage ? `${SUFFIXE_ELAGAGE_NOM_IA}${machine.elagage}` : ''}` };
    // Avec un profil (moteur/profils-kaiga.js ; saab, 2026-12-01 : « remplacer les poids par ex. v1 et ajouter Nor ») : son style,
    // son temps, son jeu de poids et sa version d'historique, comme KAI++ — « KAIGA3_Nor_20s_v2_h3 ».
    if (machine.numeroDePoids) {
      return [
        { cle: 'moteur', texte: PREFIXES_MOTEURS_IA[machine.moteur] },
        niveau,
        { cle: 'separateur', texte: '_' },
        { cle: 'style', texte: ABREVIATIONS_STYLES_IA[machine.style] },
        ...temps,
        { cle: 'separateur', texte: '_' },
        { cle: 'profil', texte: `v${machine.numeroDePoids}${suffixeDeLaVersionDuProfil(machine)}` },
      ];
    }
    // Une partie d'avant ses profils : ses poids changes en clair.
    // Ses poids qui different de ceux par defaut (moteur/kaiga.js, codeDesPoidsKaiga) : « KAIGA3_20s_Ou4OCe50OCo500 ».
    const code = machine.poidsKaiga ? codeDesPoidsKaiga(machine.poidsKaiga) : '';
    const poids = code ? [{ cle: 'separateur', texte: '_' }, { cle: 'profil', texte: code }] : [];
    return [{ cle: 'moteur', texte: PREFIXES_MOTEURS_IA[machine.moteur] }, niveau, ...temps, ...poids];
  }
  const ajouts = codeDesAjouts(machine.poids) && machine.numeroDesAjouts ? `P${machine.numeroDesAjouts}${seuilDesPhasesDansLeNom(machine.poids)}` : codeDesAjoutsDansLeNom(machine.poids);
  const livre = machine.livre === false ? SUFFIXE_SANS_LIVRE_NOM_IA : SUFFIXE_AVEC_LIVRE_NOM_IA;
  const tete = `v${machine.version}${machine.elagage ? `${SUFFIXE_ELAGAGE_NOM_IA}${machine.elagage}` : ''}${livre}${ajouts}`;
  // La version 1 sans elagage ni ajout, avec le livre : le nom la tait.
  const version = tete !== `v${VERSION_IA}${SUFFIXE_AVEC_LIVRE_NOM_IA}` ? `_${tete}` : '';
  // Le profil d'une machine perso a un indice (moteur/profils-ia.js, machineDuProfil) ; un profil de KAAH, non.
  const poids = machine.numeroDePoids > 1 ? `_${lettreDuJeuDePoids(Boolean(machine.indiceProfil))}${machine.numeroDePoids}` : '';
  const profil = `${version}${poids}${suffixeDeLaVersionDuProfil(machine)}`;
  // Sans limite, la reflexion par defaut : rien (saab, 2026-11-15 : « au lieu de mettre inf dans le titre on ne met rien et ça
  // réduit le titre ») ; un temps choisi, toujours.
  const temps = machine.reflexionMax === REFLEXION_SANS_LIMITE_S ? [] : [{ cle: 'separateur', texte: '_' }, { cle: 'temps', texte: formaterTempsReflexion(machine.reflexionMax) }];
  // Son hasard apres son niveau (saab, 2026-12-20 : « KAI++1_h'hasard'_Nor… », « rien si 0 ») : KAI++1_h60_Nor.
  return [
    { cle: 'moteur', texte: PREFIXES_MOTEURS_IA[machine.moteur ?? 'kai'] },
    { cle: 'niveau', texte: `${machine.niveau}${machine.hasard > 0 ? `${SUFFIXE_HASARD_NOM_IA}${machine.hasard}` : ''}` },
    { cle: 'separateur', texte: '_' },
    { cle: 'style', texte: ABREVIATIONS_STYLES_IA[machine.style] },
    ...temps,
    ...(profil ? [{ cle: 'profil', texte: profil }] : []),
  ];
}

// L'evaluation telle qu'on l'affiche : un nombre signe arrondi, ou, quand la
// recherche a vu la fin de la partie, « Gagne en n » / « Perd en n » (n coups,
// les siens et ceux de l'adversaire — moteur/ia-recherche.js, qui retire la
// distance de la valeur d'une victoire).
function libelleEvaluation(valeur) {
  if (Math.abs(valeur) > VALEUR_VICTOIRE_IA / 2) {
    const coups = VALEUR_VICTOIRE_IA - Math.abs(valeur);
    return valeur > 0 ? `Gagne en ${coups}` : `Perd en ${coups}`;
  }
  const arrondi = Math.round(valeur);
  return arrondi > 0 ? `+${arrondi}` : `${arrondi === 0 ? 0 : arrondi}`;
}

// KAI++ (phase 33bis, solveur/kai-plus.cpp) : ses poids en texte (CSV, dans
// l'ordre des cles ; 0 pour ceux des versions 2 a 5 absents — ceux de la 5 a
// la fin, pour que les anciens restent a leur place)...
// Les ajouts d'apres le livre des niveaux (Ab, 2026-12-28) ne s'ecrivent que s'ils servent (KAI++ lit 0 sans eux) : le livre reconnait
// une machine a ce texte (moteur/memoire-ouvertures.js, empreinteDeLaMachine), qui changerait sinon a chaque ajout nouveau.
const POIDS_TOUJOURS_ECRITS = 83;
function poidsEnTexte(poids) {
  const valeurs = [...CLES_POIDS_IA, ...CLES_POIDS_IA_V2, ...CLES_POIDS_IA_V3, ...CLES_POIDS_IA_V4, ...CLES_POIDS_IA_V5, ...CLES_OPTIONS_KAI_PLUS].map((cle) => poids[cle] ?? 0);
  while (valeurs.length > POIDS_TOUJOURS_ECRITS && Number(valeurs.at(-1)) === 0) valeurs.pop();
  return valeurs.join(',');
}

// ... sa reponse relue — « profondeur, evaluation, positions examinees, puis la
// sequence prevue en positions » —, ou null si elle n'en est pas une...
function lireReponseKaiPlus(texte) {
  const [profondeur, evaluation, noeuds, sequence = '', resume, ...lignes] = String(texte).split('\n');
  if (!Number.isFinite(Number(profondeur)) || noeuds === undefined) return null;
  return {
    profondeur: Number(profondeur),
    evaluation: Number(evaluation),
    noeuds: Number(noeuds),
    positions: sequence.split(' ').filter(Boolean),
    detail: resume ? lireDetailKaiPlus(resume, lignes) : null,
  };
}

// Le detail de la profondeur (saab, 2026-10-02) : « nombre de premiers coups
// <tab> positions examinees <tab> duree (ms) <tab> fin (ms depuis le debut de
// la reflexion) », puis un meilleur premier coup par ligne : « valeur <tab> E
// (exacte) ou H (au plus) <tab> positions sous lui <tab> sa duree (ms) <tab>
// quand il a ete trouve (ms) <tab> sa sequence en positions ».
function lireDetailKaiPlus(resume, lignes) {
  const [coups, noeuds, ms, fin] = resume.split('\t').map(Number);
  return {
    coups,
    noeuds,
    ms,
    fin,
    lignes: lignes.map((ligne) => {
      const [valeur, borne, sous, duree, trouve, positions = ''] = ligne.split('\t');
      return { valeur: Number(valeur), exacte: borne === 'E', noeuds: Number(sous), ms: Number(duree), fin: Number(trouve), positions: positions.split(' ').filter(Boolean) };
    }),
  };
}

// ... et les coups de KAI qui menent, position apres position, de `etat` a
// chacune de ses `positions` : KAI++ n'ecrit jamais de coup, seulement les
// positions, que les regles de moteur/regles.js retraduisent. S'arrete a la
// premiere position qu'aucun coup legal ne donne.
function coupsDesPositions(etat, positions) {
  const coups = [];
  let courant = etat;
  for (const position of positions) {
    const coup = tousLesCoupsLegaux(couleursDuPlateau(courant.plateau), courant.joueurAuTrait).find(
      (candidat) => ecrirePosition(appliquerCoup(courant, candidat).etat) === position
    );
    if (!coup) break;
    coups.push(coup);
    courant = appliquerCoup(courant, coup).etat;
  }
  return coups;
}
