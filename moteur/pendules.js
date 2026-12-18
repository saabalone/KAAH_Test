// Calcul des pendules : le temps restant de chaque camp, et comment ce
// temps evolue a chaque coup. Pur et immuable comme le reste du moteur :
// aucun acces au DOM, aucun minuteur reel ici. C'est interface/pendules.js
// qui appelle ecoulerTemps() a intervalles reguliers avec le temps
// REELLEMENT ecoule (mesure via Date.now()), pour que le passage en
// arriere-plan de l'onglet ne fasse jamais deriver les pendules — voir
// CLAUDE.md, critere de fin de cette phase.
//
// Deux modes, comme dans KAAWA :
//   - "pendule" : chaque camp a un temps qui decompte ; seul le joueur au
//     trait voit le sien decroitre, et un temps a zero fait perdre.
//   - "chrono" : pas de decompte qui fait perdre, on mesure juste le temps
//     pris sur le coup en cours ; le temps du coup joue reste affiche pendant
//     le coup de l'adversaire, dont le chrono part de zero (KAAWA).
// Phase 30 (saab, 2026-09-30) : seule la ligne reellement jouee est a la
// pendule, jusqu'a sa fin ; les branches et la suite jouee apres la fin sont en
// chrono (interface/pendules.js tient les deux). Dans les deux modes,
// `dureeCoupEnCours` mesure le coup en cours (delai compris) et
// `dureeDernierCoup` garde celle du coup qui vient d'etre joue : elle
// s'enregistre sur son noeud (moteur/sauvegarde.js, champ `time`).
//
// La sirene d'alerte sonore (fin de la phase 10 dans PLAN.md) est laissee
// a la phase 21 ("Les sons") : ce fichier n'a besoin de rien de plus qu'un
// nombre de secondes pour que l'interface decide elle-meme, a l'affichage,
// si le temps est bas — inutile d'ajouter ici un champ qu'aucun test ne
// demande.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : ce fichier se charge
// comme un script classique, dans l'ordre liste par index.html.

// Construit des pendules neuves. `reglages` : { mode, tempsInitial,
// bonusParCoup, bonusParEjection, delai, modeChoisi } — tous facultatifs
// sauf mode et tempsInitial (le mode chrono demarre a zero : il mesure un
// coup, pas un compte a rebours). `modeChoisi` (phase 22bis) : 'chrono',
// 'bonus' ou 'delai' — le nom du mode tel que choisi dans le popup
// (interface/pendules-mode.js), gardé A PART de `mode` ('pendule'/'chrono',
// ce que le CALCUL regarde) pour que Bonus et Délai, deux `mode: 'pendule'`
// aux yeux du calcul, restent distinguables pour le LABEL (libellePendule
// plus bas) meme quand leurs deux chiffres sont a zero.
// « Sans limite » (phase 36, les Dans de l'Entrainement : la machine n'a pas de
// limite de temps) : une journee, qu'aucune partie n'atteint ; reconnu tant qu'il
// en reste plus de la moitie (l'affichage ecrit alors ∞).
const TEMPS_SANS_LIMITE_S = 24 * 60 * 60;
function estUnTempsSansLimite(secondes) {
  return secondes > TEMPS_SANS_LIMITE_S / 2;
}

// Les reglages de `camp` (phase 36, l'Entrainement : la machine et le joueur
// n'ont pas le meme temps) : ceux de `reglages`, sauf ce que `reglages.camps[camp]`
// change.
const CLES_REGLAGES_DU_CAMP = ['tempsInitial', 'bonusParCoup', 'bonusParEjection', 'delai'];
function reglagesDuCamp(reglages, camp) {
  return Object.fromEntries(CLES_REGLAGES_DU_CAMP.map((cle) => [cle, reglages.camps?.[camp]?.[cle] ?? reglages[cle] ?? 0]));
}

// Les pendules que la boite Nouvelle partie propose : celles de la partie d'avant, sauf si l'Entrainement les imposait
// (`imposees`) ou si un camp etait sans limite — la boite l'ecrirait 86400 s, et la partie suivante garderait un ∞ que
// personne n'a choisi (saab, 2026-12-18).
function pendulesAProposer(dAvant, parDefaut, imposees) {
  const sansLimite = ['noir', 'blanc'].some((camp) => estUnTempsSansLimite(reglagesDuCamp(dAvant, camp).tempsInitial));
  return imposees || sansLimite ? parDefaut : dAvant;
}

// Les bonus et le delai de chaque camp, portes par les pendules.
function bonusDesCamps(reglages) {
  const deCamp = (camp) => {
    const { bonusParCoup, bonusParEjection, delai } = reglagesDuCamp(reglages, camp);
    return { bonusParCoup, bonusParEjection, delai };
  };
  return { noir: deCamp('noir'), blanc: deCamp('blanc') };
}

function creerPendules(reglages) {
  const chrono = reglages.mode === 'chrono';
  const camps = bonusDesCamps(reglages);
  return {
    mode: reglages.mode,
    modeChoisi: reglages.modeChoisi,
    tempsNoir: chrono ? 0 : reglagesDuCamp(reglages, 'noir').tempsInitial,
    tempsBlanc: chrono ? 0 : reglagesDuCamp(reglages, 'blanc').tempsInitial,
    camps,
    delai: reglages.delai ?? 0,
    delaiRestant: camps.noir.delai, // Noir joue toujours en premier
    bonusParCoup: reglages.bonusParCoup ?? 0,
    bonusParEjection: reglages.bonusParEjection ?? 0,
    perdantParTemps: null,
    dureeCoupEnCours: 0,
    dureeDernierCoup: 0,
  };
}

// Fait avancer le temps de `secondes` pour le joueur au trait. En mode
// pendule, respecte le delai (a la Fischer) : tant qu'il en reste, la
// pendule elle-meme ne bouge pas.
function ecoulerTemps(pendules, joueurAuTrait, secondes) {
  if (pendules.perdantParTemps) return pendules; // partie deja perdue au temps, plus rien ne bouge

  const cle = joueurAuTrait === 'noir' ? 'tempsNoir' : 'tempsBlanc';
  const dureeCoupEnCours = pendules.dureeCoupEnCours + secondes;

  if (pendules.mode === 'chrono') {
    return { ...pendules, [cle]: pendules[cle] + secondes, dureeCoupEnCours };
  }

  const delaiRestant = Math.max(0, pendules.delaiRestant - secondes);
  const secondesSurLaPendule = Math.max(0, secondes - pendules.delaiRestant);
  const nouveauTemps = Math.max(0, pendules[cle] - secondesSurLaPendule);

  return {
    ...pendules,
    delaiRestant,
    [cle]: nouveauTemps,
    perdantParTemps: nouveauTemps === 0 ? joueurAuTrait : null,
    dureeCoupEnCours,
  };
}

// Un camp en Berserk (moteur/berserk.js) n'a plus ni bonus ni delai.
const estEnBerserk = (pendules, camp) => pendules.berserk?.[camp] !== undefined;

// A appeler juste apres qu'un coup soit joue par `joueurQuiAJoue` : ajoute
// les bonus a son temps (mode pendule), ou, en mode chrono, laisse affiche le
// temps de son coup et fait partir de zero celui de l'adversaire (KAAWA). Le
// delai repart toujours complet pour le tour suivant : il ne s'accumule pas
// d'un tour a l'autre.
function appliquerBonusDeCoup(pendules, joueurQuiAJoue, ejection) {
  const cle = joueurQuiAJoue === 'noir' ? 'tempsNoir' : 'tempsBlanc';
  const cleAdverse = joueurQuiAJoue === 'noir' ? 'tempsBlanc' : 'tempsNoir';
  const camps = pendules.camps ?? bonusDesCamps(pendules);
  const adverse = joueurQuiAJoue === 'noir' ? 'blanc' : 'noir';
  const fin = { delaiRestant: estEnBerserk(pendules, adverse) ? 0 : camps[adverse].delai, dureeDernierCoup: pendules.dureeCoupEnCours, dureeCoupEnCours: 0 };

  if (pendules.mode === 'chrono') {
    return { ...pendules, [cleAdverse]: 0, ...fin };
  }

  if (estEnBerserk(pendules, joueurQuiAJoue)) return { ...pendules, ...fin };
  const bonus = camps[joueurQuiAJoue].bonusParCoup + (ejection ? camps[joueurQuiAJoue].bonusParEjection : 0);
  return { ...pendules, [cle]: pendules[cle] + bonus, ...fin };
}

// Change de mode EN COURS DE PARTIE (phase 22bis, bouton dedie de la
// colonne de gauche) : entre deux pendules (Bonus, Delai),
// `tempsNoir`/`tempsBlanc` (le temps restant) survivent tels quels, jamais
// remis a `tempsInitial`. Un chrono, lui, repart de zero (phase 30, saab :
// « Mode Chrono est a 300 s, il faut le mettre a 0 s ») ; en sortir repart du
// `tempsInitial` choisi — un temps de coup n'est pas un temps restant. Tout le
// reste vient
// ENTIEREMENT de `nouveauxReglages`, jamais un melange avec les anciens
// (passer de Bonus a Délai ne doit garder aucune trace de bonusParCoup).
// `delaiRestant` redemarre plein : un délai a moitie ecoule n'a plus de
// sens des que son propre reglage change de valeur. Une defaite au temps
// deja actee (`perdantParTemps`) est effacee, comme passerEnChrono : changer
// de mode est une decision de saab, jamais cense rejouer un verdict deja
// rendu.
function changerModePendules(pendules, nouveauxReglages) {
  const temps =
    nouveauxReglages.mode === 'chrono'
      ? { tempsNoir: 0, tempsBlanc: 0 }
      : pendules.mode === 'chrono'
        ? { tempsNoir: nouveauxReglages.tempsInitial, tempsBlanc: nouveauxReglages.tempsInitial }
        : {};
  return {
    ...pendules,
    ...temps,
    mode: nouveauxReglages.mode,
    modeChoisi: nouveauxReglages.modeChoisi,
    camps: bonusDesCamps(nouveauxReglages),
    delai: nouveauxReglages.delai ?? 0,
    delaiRestant: nouveauxReglages.delai ?? 0,
    bonusParCoup: nouveauxReglages.bonusParCoup ?? 0,
    bonusParEjection: nouveauxReglages.bonusParEjection ?? 0,
    perdantParTemps: null,
  };
}

// Les reglages des pendules EN COURS (saab, 2026-11-03 : « Pour la Revanche, les pendules ne sont pas restées en
// Chrono ») : le mode, le delai et les bonus tels que la partie les a maintenant (un changement en cours de partie,
// changerModePendules), le temps de depart de chaque camp tel que la partie l'a commencee — les pendules ne le portent
// pas. Des reglages, jamais les compteurs du direct.
function reglagesDesPendulesEnCours(reglagesDeDepart, pendules) {
  const reglagesDuCampEnCours = (camp) => ({ tempsInitial: reglagesDuCamp(reglagesDeDepart, camp).tempsInitial, ...pendules.camps[camp] });
  return {
    ...reglagesDeDepart,
    mode: pendules.mode,
    modeChoisi: pendules.modeChoisi,
    delai: pendules.delai,
    bonusParCoup: pendules.bonusParCoup,
    bonusParEjection: pendules.bonusParEjection,
    camps: { noir: reglagesDuCampEnCours('noir'), blanc: reglagesDuCampEnCours('blanc') },
  };
}

// Le texte affiche sous chaque pendule (phase 22bis), tel que KAAWA le
// construit (kaa_board_widget_ClO_Co.py) : uniquement a partir de ce que
// `pendules` porte deja sur elle (jamais un etat separe qui pourrait
// diverger, PLAN.md, phase 22bis, test 3). Un terme a zero (Coup+0,
// Éject+0) n'est pas ecrit (correctif, saab : "ça fera moins lourd") — un
// coup ou une ejection qui n'ajoute rien n'a rien a annoncer.
// `camp` : celui dont la pendule porte ce libelle (phase 36 : chacun ses reglages).
function libellePendule(pendules, camp = 'noir') {
  if (estEnBerserk(pendules, camp)) return 'Berserk';
  const siens = pendules.camps?.[camp] ?? pendules;
  if (pendules.modeChoisi === 'delai') return `Délai | Coup+${siens.delai}s`;
  if (pendules.modeChoisi === 'bonus') {
    const termes = [];
    if (siens.bonusParCoup !== 0) termes.push(`Coup+${siens.bonusParCoup}`);
    if (siens.bonusParEjection !== 0) termes.push(`Éject+${siens.bonusParEjection}`);
    return termes.length > 0 ? `Bonus | ${termes.join(' ')}` : 'Bonus';
  }
  return 'Chrono';
}
