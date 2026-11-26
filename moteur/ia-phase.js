// La PHASE de jeu d'une machine qui a l'ajout Ct, le centre tenu (saab, 2026-10-23 : « si il
// changeait de réglages en début et milieu, ce serait peut être une solution pour être plutôt
// défensif pour le début, et ensuite une fois qu'il contrôle le centre devenir plus agressif » ;
// « Il tient le centre », « Deux profils entiers », « lance Copie »). Au moment de chercher, la
// machine compte ses billes au centre (e5 et ses 6 voisines) : moins de Ct, le DEBUT — elle joue
// son profil ; Ct ou plus, le MILIEU — elle joue le profil du milieu, copie dans le sien
// (moteur/ia.js, lireProfilDuMilieu). Elle redevient « debut » si elle perd le centre. Toute la
// recherche d'un coup se fait avec un seul profil : une evaluation qui changerait de profil
// d'une position a l'autre pousserait la machine a franchir (ou eviter) le seuil pour lui-meme.
// Pur.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : couleurAdverse (regles.js), estEnBloc et billesHorsDuGroupePrincipal (ia-groupe-principal.js),
// EJECTIONS_FIN_DE_PARTIE (ia-evaluation.js), EJECTIONS_POUR_GAGNER (partie.js), CASES_VOISINES_IA (ia-evaluation-v2.js),
// couleursDuPlateau (partie.js), lireProfilDuMilieu (ia.js) viennent de fichiers charges avant
// celui-ci.

const CASES_DU_CENTRE_IA = ['e5', ...CASES_VOISINES_IA.e5.filter((voisine) => voisine !== null)];

function billesAuCentre(etat, camp) {
  const couleurs = couleursDuPlateau(etat.plateau);
  return CASES_DU_CENTRE_IA.filter((notation) => couleurs[notation] === camp).length;
}

// Les PHASES AU SCORE, l'ajout Ph (saab, 2026-11-04 : « un réglage unique pour toute la parties est impossible, il faut des phases
// Ouv/Mil/Fin » ; « Pour l'ouverture on peux regarder les 2 possibilités, soit tant qu'aucune bille n'est sortie et soit la 1ère
// bille sortie » ; « Fin dépend de la différence de score, si on a de l'avance on peut sacrifier des billes tant que l'adversaire ne
// peut pas arriver à 6 ») : Ph billes sorties, deux camps ensemble, finissent l'ouverture ; la fin, quand un camp a perdu 4 billes
// (EJECTIONS_FIN_DE_PARTIE, comme la phase affichee), selon que le camp qui joue mene ou non. Plus tot pour celui qui mene de 3
// billes en bonne position (saab, 2026-11-04 : « On pourrait en plus déclencher la fin si on a 3 billes d'avance et si on a une bonne
// position »), c'est-a-dire groupe face a un camp coupe : a 2 billes d'ecart, il gagne ainsi 71 % au banc et 67 % contre AbaPro.
const BILLES_D_AVANCE_POUR_LA_FIN = 3;

function enBonnePosition(etat, camp) {
  const couleurs = couleursDuPlateau(etat.plateau);
  return estEnBloc(couleurs, camp) && !estEnBloc(couleurs, couleurAdverse(camp));
}

// L'ajout Fa, la FIN EN AVANCE SELON L'AVANCE (saab, 2026-11-11 : « ok ») : avec Fa, le camp qui joue prend le profil de fin en avance
// (celui qui sacrifie) des qu'il mene de Fa billes, quelle que soit la position, et jamais en dessous. Aux essais 69 a 73, le meneur
// qui sacrifie (perte 150) perd 8 parties, toutes en sacrifiant encore quand son avance tombe a 1, puis 0.
function phaseAuScore(etat, billesPourLeMilieu, avancePourLaFinEnAvance = 0) {
  const { billesEjecteesNoires: noires, billesEjecteesBlanches: blanches, joueurAuTrait: camp } = etat;
  const [miennes, siennes] = camp === 'noir' ? [noires, blanches] : [blanches, noires];
  const unCampAPerduSesBillesDeFin = Math.max(noires, blanches) >= EJECTIONS_FIN_DE_PARTIE;
  if (avancePourLaFinEnAvance > 0) {
    if (siennes - miennes >= avancePourLaFinEnAvance) return 'fin-en-avance';
    if (unCampAPerduSesBillesDeFin) return 'fin';
  } else {
    if (unCampAPerduSesBillesDeFin) return miennes < siennes ? 'fin-en-avance' : 'fin';
    if (siennes - miennes >= BILLES_D_AVANCE_POUR_LA_FIN && enBonnePosition(etat, camp)) return 'fin-en-avance';
  }
  return noires + blanches >= billesPourLeMilieu ? 'milieu' : 'ouverture';
}

// L'ajout Pp, la PHASE SELON LA POSITION (saab, 2026-11-20 : « Pour les phases, si il s'adaptait à la position plutôt qu'au score » ;
// « ok ») : a la 5e ejection, dans les parties que KAI ne gagne pas, l'adversaire est groupe au centre et KAI disperse (5,4 billes
// hors de son groupe) ; ULA contre AP10 aussi, et il y perd des billes. Le milieu et la fin y poussent a ejecter : face a ce repli,
// la machine qui a Pp billes ou plus hors de son groupe reprend son profil d'ouverture, celui qui se regroupe, quel que soit le score.
const BILLES_ADVERSES_AU_CENTRE_DU_REPLI = 4;

function faceAuRepli(etat, billesDehors) {
  const camp = etat.joueurAuTrait;
  const adverse = couleurAdverse(camp);
  const couleurs = couleursDuPlateau(etat.plateau);
  return billesAuCentre(etat, adverse) >= BILLES_ADVERSES_AU_CENTRE_DU_REPLI && estEnBloc(couleurs, adverse) && billesHorsDuGroupePrincipal(couleurs, camp) >= billesDehors;
}

// L'ajout Tm, le MILIEU AU TOUR Tm (saab, 2026-11-21 : « Pourquoi il n'attaque pas? », puis « ok ») : dans 2611210115, personne
// n'ejecte avant le tour 53 ; avec Ph 2, KAI y joue son profil d'ouverture, celui qui se regroupe, jusqu'au tour 55, sans attaquer, et
// son evaluation glisse de +422 a -400. Avec Tm, l'ouverture finit aussi au tour Tm, meme sans bille sortie. Le tour du coup a jouer :
// les demi-coups deja joues divises par 2, plus 1.
const tourDuCoup = (demiCoupsJoues) => Math.floor(demiCoupsJoues / 2) + 1;

// La phase pour le camp au trait de `etat` : avec Ph, celle du score (ou l'ouverture face au repli, avec Pp ; le milieu au tour Tm,
// avec Tm) ; avec Ct, 'debut' ou 'milieu' ; null sans l'un ni l'autre (ou, pour Ct, sans profil du milieu). `reglage` : une machine
// (moteur/ia.js) ou un reglage du banc — { poids, milieu, fin, finEnAvance }. `demiCoupsJoues` : depuis le debut de la partie (Tm).
function phaseDuReglage(reglage, etat, demiCoupsJoues = 0) {
  const { phasesAuScore, avancePourLaFinEnAvance, phaseSelonLaPosition, toursPourLeMilieu } = reglage.poids;
  if ('phasesAuScore' in reglage.poids) {
    if (phaseSelonLaPosition > 0 && faceAuRepli(etat, phaseSelonLaPosition)) return 'ouverture';
    const phase = phaseAuScore(etat, phasesAuScore, avancePourLaFinEnAvance);
    return phase === 'ouverture' && toursPourLeMilieu > 0 && tourDuCoup(demiCoupsJoues) >= toursPourLeMilieu ? 'milieu' : phase;
  }
  if (!reglage.milieu || !('centreTenu' in reglage.poids)) return null;
  return billesAuCentre(etat, etat.joueurAuTrait) >= reglage.poids.centreTenu ? 'milieu' : 'debut';
}

// La copie que joue une phase : sans copie pour elle, celle de la phase d'avant ; rien : le profil de la machine.
function copieDeLaPhase(reglage, phase) {
  if (phase === 'fin-en-avance') return reglage.finEnAvance ?? reglage.fin ?? reglage.milieu;
  if (phase === 'fin') return reglage.fin ?? reglage.milieu;
  return phase === 'milieu' ? reglage.milieu : undefined;
}

// L'ajout Pc, la PHASE DE CHAQUE POSITION (saab, 2026-11-15 : « ok ») : dans 2611151432 et 2611151719, KAI++10 menait de 2 billes en
// fin en avance (une bille perdue y vaut 150), voyait dans sa suite la bille qu'il allait perdre et la jugeait peu chere ; apres
// elle, il repassait au milieu (300) et son evaluation sautait de +400 a +45. Avec Pc, KAI++ evalue chaque position de sa recherche
// avec les poids de SA phase. Contre le risque que dit l'en-tete (franchir un seuil pour lui-meme), jamais depuis l'ouverture, ou la
// compacite change aussi : seulement entre le milieu, la fin et la fin en avance, et avec Fa (la phase ne depend que du score).
// Le texte que KAI++ lit apres ses poids (solveur/kai-plus.cpp, lire_les_phases) : « |Ph,Fa|v;poids du milieu|v;fin|v;fin en
// avance » ; '' sinon.
const PHASES_POUR_KAI_PLUS = ['milieu', 'fin', 'fin-en-avance'];
function phasesPourKaiPlus(reglage, etat, demiCoupsJoues = 0) {
  const { phaseDeChaquePosition, phasesAuScore, avancePourLaFinEnAvance } = reglage.poids;
  if (!(phaseDeChaquePosition > 0) || !(phasesAuScore > 0) || !(avancePourLaFinEnAvance > 0)) return '';
  if (phaseDuReglage(reglage, etat, demiCoupsJoues) === 'ouverture') return '';
  const copies = PHASES_POUR_KAI_PLUS.map((phase) => copieDeLaPhase(reglage, phase));
  if (copies.some((copie) => !copie)) return '';
  return ['', `${phasesAuScore},${avancePourLaFinEnAvance}`, ...copies.map((copie) => `${copie.version};${poidsEnTexte(copie.poids)}`)].join('|');
}

// L'ajout Ms, la MORT SUBITE (saab, 2026-11-06, a « à 5-5 au niveau 8, chercher sans élagage mais au niveau 6 ? » : « Oui, bonne
// idée ») : quand les deux camps ont perdu toutes leurs billes sauf une ejection (la prochaine gagne), la machine cherche au plus au
// niveau Ms, sans elagage. En mort subite, la machine marron (niveau 6, plus d'elagage des 5 billes sorties) a battu KAI++8 elague
// 6 fois sur 6 ; KAI++8 sans elagage y mettait de 32 s a plus de 3 min par coup. Comme Ph, il vit dans le profil, jamais dans une copie.
const enMortSubite = ({ billesEjecteesNoires, billesEjecteesBlanches }) => Math.min(billesEjecteesNoires, billesEjecteesBlanches) >= EJECTIONS_POUR_GAGNER - 1;

// L'ajout Dn (saab, 2026-11-23 : « on ne mets pas le niveau 8 ») : Dg 2 gagne aux niveaux 4 et 6 (essais 122 et 124), rien de net au
// niveau 8 pour un tiers de temps en plus (essai 123). Au-dela du niveau Dn de la machine, sa recherche se fait sans Dg. Comme Ms, il vit
// dans le profil, jamais dans une copie.
function sansDgAuDelaDeDn(joue, reglage) {
  const { approfondirEnDangerJusquAuNiveau: niveauMax } = reglage.poids;
  if (!(niveauMax > 0) || reglage.niveau <= niveauMax || !(joue.poids.approfondirEnDanger > 0)) return joue;
  return { ...joue, poids: { ...joue.poids, approfondirEnDanger: 0 } };
}

// Le reglage qui cherche le coup : la version, l'elagage, le style et les poids de la copie de sa
// phase — le niveau, la reflexion, le livre et le nom restent ceux de la machine (sauf Ms, plus haut).
function reglageDeLaPhase(reglage, etat, demiCoupsJoues = 0) {
  const copie = copieDeLaPhase(reglage, phaseDuReglage(reglage, etat, demiCoupsJoues));
  const joue = sansDgAuDelaDeDn(copie ? { ...reglage, version: copie.version, elagage: copie.elagage, style: copie.style, poids: copie.poids } : reglage, reglage);
  if (!('niveauMortSubite' in reglage.poids) || !enMortSubite(etat)) return joue;
  return { ...joue, niveau: Math.min(joue.niveau, reglage.poids.niveauMortSubite), elagage: 0 };
}

// Les COLONNES d'un reglage, une par phase, avec les poids qu'elle joue vraiment (saab, 2026-11-04 : « le profil n'a qu'une colonne il en
// faudrait autant que de phase, non ? ») : Ph, ses quatre ; Ct avec son profil du milieu, ses deux ; sinon une, sans titre.
const MARQUES_DES_PHASES_AU_SCORE = { ouverture: 'Ouv', milieu: 'Mil', fin: 'Fin', 'fin-en-avance': 'Fin+' };

// La phase a dire d'une reflexion (saab, 2026-11-19 : « Mil est au tour 9 [...] c'est donc trop tôt, non ? ») : celle que KAI joue avec Ph
// (`bascule`), sinon celle de la partie (moteur/ia-evaluation.js, phaseDeLaPartie : le milieu des la premiere bille) ; '' sans l'une ni l'autre.
const phaseADire = ({ phase, bascule }) => MARQUES_DES_PHASES_AU_SCORE[bascule] ?? ABREVIATIONS_PHASES[phase] ?? '';

function colonnesDesPhases(reglage) {
  const { poids } = reglage;
  if ('phasesAuScore' in poids) return Object.entries(MARQUES_DES_PHASES_AU_SCORE).map(([phase, titre]) => ({ titre, poids: copieDeLaPhase(reglage, phase)?.poids ?? poids }));
  if (reglage.milieu && 'centreTenu' in poids) return [{ titre: 'Début', poids }, { titre: 'Milieu', poids: reglage.milieu.poids }];
  return [{ titre: '', poids }];
}

// La copie d'un profil IA (moteur/profils-ia.js) pour en faire le profil du milieu d'un autre.
const copieDuProfilDuMilieu = (profil) => lireProfilDuMilieu({ ...profil, profil: profil.nom });
