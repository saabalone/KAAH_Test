// Les AJOUTS a l'evaluation, a mettre ou non sur n'importe quelle version
// (saab, 2026-10-07 : « on devrait pouvoir ajouter ces reglages sur toutes les
// versions precedentes, donc plutot un suffixe » ; « que les reglages soient le
// plus modulables possible ... quand ca va pas on decoche »). Un profil a un
// ajout s'il a son poids (moteur/ia.js, lireMachine) ; le nom de sa machine en
// porte le suffixe, apres l'elagage (KAI++7_Nor_30s_v4el10svec).
//   - sv : le sumito vide (moteur/ia-sumito-vide.js) ;
//   - ec, ea : l'etendue, par le centre et par les cases (moteur/ia-etendue.js) ;
//   - da : l'etendue multipliee par reference / billes adverses ;
//   - er : l'elagage de la recherche (KAI++ seulement) classe les premiers coups
//     par une courte recherche de er demi-coups (2 : apres la reponse adverse ;
//     3 : et apres son coup suivant) — saab, 2026-10-08 ;
//   - es : le meme classement (apres la reponse adverse) pour les coups suivants
//     de celui qui cherche, jusqu'a cette distance de la racine (2 : son coup d'apres) ;
//   - ep : la profondeur de l'etendue, en coups (absente : 4) — saab, 2026-10-08 ;
//   - ef : l'elagage coupe en fin de partie (KAI++ seulement) : des qu'un camp a
//     ef billes ejectees, plus d'elagage — saab, 2026-10-08 (les puzzles jamais
//     resolus l'etaient presque tous sans elagage) ;
//   - fn : ef seulement jusqu'a ce niveau (0 : a tous) — saab, 2026-10-08 : au
//     niveau 8, sans elagage en fin de partie, la profondeur 8 ne finit plus en 30 s ;
//   - gf, pf : le gain et la perte selon le score, progressifs (1, 2, 3, 5, 8 fois le
//     premier terme pour les ejections 1 a 5) plutot que lineaires — saab, 2026-10-14
//     (moteur/ia-evaluation-v3.js, version 3 et plus) ;
//   - Ppa, Ppm : le piege progressif, des billes adverses et des siennes (1, 2, 3, 5, 8
//     fois le premier terme) ; Pga, Pgm : le piege gagnant, quand l'ejection suivante
//     finit la partie — saab, 2026-10-16 (moteur/ia-evaluation-v4.js, version 4 et plus) ;
//   - Eg : l'elagage garde aussi, au-dela de ses el meilleurs, les ejections (1) ou toutes
//     les poussees (2) — KAI++ seulement ; saab, 2026-10-19 (la valeur juste apres une
//     ejection perd la menace qu'elle comptait deja : el10 en jetait une sur cinq) ;
//   - Gs : les groupes separes — chaque groupe de billes voisines en plus du premier coute ce
//     poids au camp, et le rapporte quand c'est l'adversaire — saab, 2026-10-19 (contre
//     AbaPro, apres le coup 20, KAI++ se dispersait en 4 a 5 groupes, AbaPro en tenait 1) ;
//   - Sc : le sumito 3-2 contre (moteur/ia-sumito-vide.js) — saab, 2026-10-19 ;
//   - Bp, Bmp, Bpb, Be, Bme : les billes vulnerables, poussables (de plusieurs facons, au bord)
//     et ejectables (de plusieurs facons) — saab, 2026-10-20, d'apres ULA (moteur/ia-sumito-vide.js) ;
//   - Pfa, Pfm : le piege de fin de partie — autant de billes piegees que d'ejections qui manquent
//     pour gagner (moteur/ia-evaluation-v4.js) — saab, 2026-10-23 ;
//   - Bpe, Pr : ce que les poussees font vraiment — les billes poussees a effet (au bord, ou loin des siennes)
//     et les poussees qui se retournent (moteur/ia-poussees.js) — saab, 2026-10-30 ;
//   - Et : l'ejection au plus tot (KAI++ seulement) — chaque ejection de la machine qui cherche rapporte en
//     plus Et fois les demi-coups qui restaient a chercher — saab, 2026-11-01 (P5 gardait ses menaces au lieu
//     d'ejecter : « le pb du bloc qui n'éjecte plus ») ;
//   - Ech : Et, pas pour un echange (KAI++ seulement) — pas de bonus pour une ejection apres laquelle
//     l'adversaire peut aussitot ejecter — saab, 2026-11-01 (contre AP6, Et faisait des echanges qu'AP6 reprenait) ;
//   - Prj : la poussee retournable jouee (KAI++ seulement) — dans la recherche, un sumito sans ejection apres lequel
//     l'adversaire peut aussitot pousser une des billes qui viennent de pousser coute ce poids a qui le joue, des deux
//     cotes — saab, 2026-11-01 (contre AP6, KAI++ jouait des sumitos qu'AP6 retournait ; Pr ne compte que les
//     sumitos possibles, pas celui qui est joue) ;
//   - Prk : Prj pour la machine seulement (KAI++ seulement) — les sumitos retournables de l'adversaire ne lui coutent
//     plus — saab, 2026-11-01 (« Ok fais le Prj pour KAI » : contre P5, Prj des deux cotes faisait croire que P5 les
//     evitait) ;
//   - Mc : la menace de coupure — chaque sumito de l'adversaire, sans ejection, apres lequel le camp aurait un groupe
//     de plus coute ce poids, et le rapporte chez l'adversaire (moteur/ia-poussees.js) — saab, 2026-11-01 (contre AP6,
//     apres 4-4, KAI++ se laissait couper en 6 a 8 groupes) ;
//   - At : les angles des triangles — chaque triangle de cote 2 dont les 3 angles sont au camp rapporte ce poids, et le
//     coute chez l'adversaire (moteur/ia-triangles.js) — saab, 2026-11-03 (contre AP6, KAI++ en tenait 2 a 8 fois moins) ;
//   - Hp : les billes hors du groupe principal — chaque bille hors du plus grand groupe du camp coute ce poids, et le
//     rapporte chez l'adversaire (moteur/ia-groupe-principal.js) — saab, 2026-11-04 (contre AP6, son groupe isole au bord) ;
//   - Ct : le centre tenu — des que la machine a Ct billes au centre, elle joue le profil du
//     milieu copie dans le sien ; avant, et si elle le perd, le sien — saab, 2026-10-23
//     (moteur/ia-phase.js ; il choisit le profil, il ne compte pas dans l'evaluation) ;
//   - He : Hp qui grandit avec l'ecart au score (moteur/ia-groupe-principal.js) — saab, 2026-11-04 ;
//   - Ph : les phases au score — apres Ph billes sorties, la machine joue la copie du milieu, puis celle de la fin — saab, 2026-11-04
//     (moteur/ia-phase.js ; comme Ct, il choisit le profil) ;
//   - Ms : la mort subite — quand la prochaine ejection gagne pour les deux camps, la machine cherche au plus au niveau Ms, sans
//     elagage — saab, 2026-11-06 (moteur/ia-phase.js ; comme Ph, il choisit la recherche) ;
//   - Co : le coin du bloc adverse — chaque axe d'un coin du bloc adverse, le moins au bord, ou l'on a une ligne de 3 qui le vise,
//     au carre (moteur/ia-coin.js) — saab, 2026-11-06 ;
//   - Ca : le coin attaque — comme Co, mais un axe ne compte que si sa ligne peut pousser le coin tout de suite (moteur/ia-coin.js,
//     termeDuCoinAttaque) — saab, 2026-11-11 ;
//   - Ce : le centre adverse — quand l'adversaire tient e5, garder 2 axes pleins vers e5 et des billes en attente sur le 3e ;
//     Co et Ca visent alors un coin ailleurs (moteur/ia-coin.js, termeDuCentreAdverse) — saab, 2026-11-11 ;
//   - Cc : le controle du centre — quand on tient e5 face a un adversaire en bloc, sur chaque axe de e5, la ligne de ses
//     billes qui passe par e5, jusqu'a 3 (moteur/ia-coin.js, termeDuControleDuCentre) — saab, 2026-11-11 ;
//   - Ba : les billes amies d'ULA — chaque bille vaut selon le nombre de ses voisines de son camp, la table de debutsaab9
//     (moteur/ia-groupe-principal.js, termeDesBillesAmies) — saab, 2026-11-11 ;
//   - Td : les lignes 3/2 ouvertes — deux de ses billes alignees au bord sans qu'aucune des 3 cases de l'attaquant soit a soi
//     (moteur/ia-poussees.js, termeDesLignesTroisDeuxOuvertes) — saab, 2026-11-12 ;
//   - Pm : les petits morceaux seulement — Hp et He ne comptent que les billes des morceaux de moins de Pm billes
//     (moteur/ia-groupe-principal.js ; il change Hp et He, il ne compte pas seul) — saab, 2026-11-12 ;
//   - Nr : l'elagage garde les coups qui font nulle par repetition — sur le plateau ils ne valent rien de plus, il les jetait :
//     le meneur laissait le mene repeter sans le prevoir (KAI++ seulement : solveur/kai-plus.cpp, meilleurs_coups) — saab,
//     2026-11-11 ;
//   - Ed et Dp : l'elagage au debut de la recherche — sur les Dp premiers demi-coups (1 : les premiers coups), l'elagage
//     garde Ed coups au lieu de El, tous si Ed depasse leur nombre (KAI++ seulement : solveur/kai-plus.cpp,
//     elagage_a_la_distance) — saab, 2026-11-07.
// `terme` : il a sa colonne (Essai, panneaux) ; da, ep, gf, pf et ceux du piege n'en ont pas, ils changent d'autres termes.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : STYLES_IA, STYLES_IA_V2
// (ia-evaluation.js, ia-evaluation-v2.js), termeDuSumitoVide, termeDuSumitoContre, termesDesBillesVulnerables
// (ia-sumito-vide.js), termeDesBillesPousseesAEffet, termeDesPousseesRetournees, termeDeLaMenaceDeCoupure, termeDesLignesTroisDeuxOuvertes (ia-poussees.js), termeDesAnglesDeTriangles (ia-triangles.js), termeDesBillesHorsDuGroupePrincipal, termeDesBillesAmies (ia-groupe-principal.js), termeDuCoin, termeDuCoinAttaque, termeDuCentreAdverse, termeDuControleDuCentre (ia-coin.js), termesDeLEtendue, PROFONDEUR_D_ETENDUE_PAR_DEFAUT (ia-etendue.js), couleurAdverse,
// BILLES_MAX_PAR_COUP (regles.js), couleursDuPlateau (partie.js), CASES_VOISINES_IA (ia-evaluation-v2.js) viennent de fichiers
// charges avant celui-ci.

const OPTIONS_IA = [
  { cle: 'sumitoVide', suffixe: 'Sv', terme: true },
  { cle: 'etendueCentre', suffixe: 'Ec', terme: true },
  { cle: 'etendueCases', suffixe: 'Ea', terme: true },
  { cle: 'etendueReference', suffixe: 'Da', terme: false },
  { cle: 'elagageReponse', suffixe: 'Er', terme: false },
  { cle: 'elagageSuite', suffixe: 'Es', terme: false },
  { cle: 'etendueProfondeur', suffixe: 'Ep', terme: false },
  { cle: 'elagageFin', suffixe: 'Ef', terme: false },
  { cle: 'elagageFinNiveau', suffixe: 'Fn', terme: false },
  { cle: 'gainFibonacci', suffixe: 'Gf', terme: false },
  { cle: 'perteFibonacci', suffixe: 'Pf', terme: false },
  { cle: 'piegeProgressifAdverse', suffixe: 'Ppa', terme: false },
  { cle: 'piegeProgressifMien', suffixe: 'Ppm', terme: false },
  { cle: 'piegeGagnantAdverse', suffixe: 'Pga', terme: false },
  { cle: 'piegeGagnantMien', suffixe: 'Pgm', terme: false },
  { cle: 'elagageGarde', suffixe: 'Eg', terme: false },
  { cle: 'groupesSepares', suffixe: 'Gs', terme: true },
  { cle: 'sumitoContre', suffixe: 'Sc', terme: true },
  { cle: 'billesPoussables', suffixe: 'Bp', terme: true },
  { cle: 'billesMultipoussables', suffixe: 'Bmp', terme: true },
  { cle: 'billesPoussablesBord', suffixe: 'Bpb', terme: true },
  { cle: 'billesEjectables', suffixe: 'Be', terme: true },
  { cle: 'billesMultiejectables', suffixe: 'Bme', terme: true },
  { cle: 'piegeFinAdverse', suffixe: 'Pfa', terme: false },
  { cle: 'piegeFinMien', suffixe: 'Pfm', terme: false },
  { cle: 'billesPousseesAEffet', suffixe: 'Bpe', terme: true },
  { cle: 'pousseesRetournees', suffixe: 'Pr', terme: true },
  { cle: 'ejectionTot', suffixe: 'Et', terme: false },
  { cle: 'ejectionTotSansEchange', suffixe: 'Ech', terme: false },
  { cle: 'pousseeRetournableJouee', suffixe: 'Prj', terme: false },
  { cle: 'pousseeRetournableJoueeMachineSeule', suffixe: 'Prk', terme: false },
  { cle: 'menaceDeCoupure', suffixe: 'Mc', terme: true },
  { cle: 'anglesDeTriangles', suffixe: 'At', terme: true },
  { cle: 'billesHorsDuGroupePrincipal', suffixe: 'Hp', terme: true },
  { cle: 'billesHorsDuGroupeSelonLEcart', suffixe: 'He', terme: true },
  { cle: 'lignesSurLeCoin', suffixe: 'Co', terme: true },
  { cle: 'elagageDebut', suffixe: 'Ed', terme: false },
  { cle: 'elagageDebutPlis', suffixe: 'Dp', terme: false },
  { cle: 'lignesQuiPoussentLeCoin', suffixe: 'Ca', terme: true },
  { cle: 'centreAdverse', suffixe: 'Ce', terme: true },
  // Nr : l'elagage garde les coups qui font nulle par repetition (KAI++ seulement : solveur/kai-plus.cpp, meilleurs_coups).
  { cle: 'repetitionsGardees', suffixe: 'Nr', terme: false },
  { cle: 'controleDuCentre', suffixe: 'Cc', terme: true },
  { cle: 'billesAmies', suffixe: 'Ba', terme: true },
  { cle: 'lignesTroisDeuxOuvertes', suffixe: 'Td', terme: true },
  { cle: 'petitsMorceaux', suffixe: 'Pm', terme: false },
  // Ra : les reponses adverses au premier coup triees par une petite recherche (KAI++ seulement : solveur/kai-plus.cpp, meilleurs_coups).
  { cle: 'elagageReponseAdverse', suffixe: 'Ra', terme: false },
  // Ej : l'ejection qui coupe le groupe de la machine (KAI++ seulement : solveur/kai-plus.cpp, malus_de_l_ejection_qui_coupe).
  { cle: 'ejectionQuiCoupe', suffixe: 'Ej', terme: false },
  // Cu : tout coup qui coupe le groupe de la machine (KAI++ seulement : solveur/kai-plus.cpp, malus_du_coup_qui_coupe).
  { cle: 'coupQuiCoupe', suffixe: 'Cu', terme: false },
  // Rc : l'ejection face a l'adversaire replie au centre (KAI++ seulement : solveur/kai-plus.cpp, malus_de_l_ejection_face_au_centre).
  { cle: 'ejectionFaceAuCentre', suffixe: 'Rc', terme: false },
  // Pl : le piege ne compte pas plus de billes piegees d'un camp qu'il ne lui en reste a perdre (KAI++ seulement : solveur/kai-plus.cpp,
  // billes_piegees_comptees).
  { cle: 'piegePlafonne', suffixe: 'Pl', terme: false },
  // Bc : la position evaluee sans les billes adverses que la machine peut ejecter tout de suite (KAI++ seulement : solveur/kai-plus.cpp,
  // sans_les_billes_condamnees).
  { cle: 'billesCondamnees', suffixe: 'Bc', terme: false },
  // Sr : chaque ejection, des deux cotes, rend ce que la bille ejectee rapportait deja a la position (KAI++ seulement : solveur/kai-plus.cpp,
  // bonus_sans_remboursement).
  { cle: 'ejectionSansRemboursement', suffixe: 'Sr', terme: false },
  // Rt : en retard sans retard de billes, la machine cherche avec ses poids de regroupement multiplies par 1 + Rt (KAI++ seulement :
  // solveur/kai-plus.cpp, regrouper_si_en_retard).
  { cle: 'enRetard', suffixe: 'Rt', terme: false },
  // Dg : la recherche continue Dg profondeurs plus loin quand la derniere decouvre un danger (KAI++ seulement : solveur/kai-plus.cpp,
  // danger_decouvert).
  { cle: 'approfondirEnDanger', suffixe: 'Dg', terme: false },
  // Ar : a la racine, un coup qui ramene les billes de la machine sur des cases qu'elle occupait dans ses derniers tours coute Ar (KAI++
  // seulement : solveur/kai-plus.cpp, malus_du_retour).
  { cle: 'retourDesBilles', suffixe: 'Ar', terme: false },
  // Am : Ar ne compte que quand la machine mene au score d'au moins Am billes (KAI++ seulement : solveur/kai-plus.cpp, malus_du_retour).
  { cle: 'retourEnMenant', suffixe: 'Am', terme: false },
  // Ad : Ar ne compte plus quand l'adversaire n'a plus qu'une bille a perdre (KAI++ seulement : solveur/kai-plus.cpp, malus_du_retour).
  { cle: 'retourSaufDerniereBille', suffixe: 'Ad', terme: false },
  // Nm : une nulle par repetition coute Nm a la machine qui mene au score (KAI++ seulement : solveur/kai-plus.cpp, valeur_de_la_nulle).
  { cle: 'nulleEnMenant', suffixe: 'Nm', terme: false },
  // Ab : la machine qui mene va au contact quand aucune bille ne sort (KAI++ seulement : solveur/kai-plus.cpp, terme_de_l_attaque).
  { cle: 'attaqueDuBloc', suffixe: 'Ab', terme: false },
  // Le centre tenu (moteur/ia-phase.js) choisit le profil qui cherche : KAI++ ne le voit jamais.
  { cle: 'centreTenu', suffixe: 'Ct', terme: false, horsDeKaiPlus: true },
  // Les phases au score, de meme (moteur/ia-phase.js).
  { cle: 'phasesAuScore', suffixe: 'Ph', terme: false, horsDeKaiPlus: true },
  // La fin en avance selon l'avance, avec Ph (moteur/ia-phase.js).
  { cle: 'avancePourLaFinEnAvance', suffixe: 'Fa', terme: false, horsDeKaiPlus: true },
  // La phase de chaque position, avec Ph et Fa : KAI++ recoit les poids des phases apres les siens (moteur/ia-phase.js, phasesPourKaiPlus).
  { cle: 'phaseDeChaquePosition', suffixe: 'Pc', terme: false, horsDeKaiPlus: true },
  // La phase selon la position, avec Ph : face au repli de l'adversaire au centre, le profil d'ouverture (moteur/ia-phase.js).
  { cle: 'phaseSelonLaPosition', suffixe: 'Pp', terme: false, horsDeKaiPlus: true },
  // Le milieu au tour Tm, avec Ph : l'ouverture finit aussi a ce tour, meme sans bille sortie (moteur/ia-phase.js).
  { cle: 'toursPourLeMilieu', suffixe: 'Tm', terme: false, horsDeKaiPlus: true },
  // La mort subite choisit le niveau et l'elagage de la recherche (moteur/ia-phase.js).
  { cle: 'niveauMortSubite', suffixe: 'Ms', terme: false, horsDeKaiPlus: true },
  // Dg jusqu'au niveau Dn : au-dela, la machine cherche sans Dg (moteur/ia-phase.js).
  { cle: 'approfondirEnDangerJusquAuNiveau', suffixe: 'Dn', terme: false, horsDeKaiPlus: true },
  // Le solveur en fin de partie : avant KAI++, un gain force en So tours (moteur/solveur-en-fin.js).
  { cle: 'solveurEnFin', suffixe: 'So', terme: false, horsDeKaiPlus: true },
];
// Chaque suffixe avec sa majuscule (saab, 2026-10-16 : « v5elecef est un peu confus, il
// vaudrait mieux repérer chaque suffixe par une majuscule, v5ElEcEf »).
const CLES_OPTIONS_IA = OPTIONS_IA.map((option) => option.cle);
// Ceux que KAI++ lit, dans son ordre (solveur/kai-plus.cpp, lire_poids ; moteur/ia.js, poidsEnTexte).
const CLES_OPTIONS_KAI_PLUS = OPTIONS_IA.filter((option) => !option.horsDeKaiPlus).map((option) => option.cle);

// Le code du jeu d'ajouts d'un profil (« SvEcEf ») ; '' sans ajout. Son numero Pn :
// moteur/noms-ia.js.
const codeDesAjouts = (poids) => OPTIONS_IA.filter((option) => option.cle in poids).map((option) => option.suffixe).join('');
const CLES_TERMES_OPTIONS_IA = OPTIONS_IA.filter((option) => option.terme).map((option) => option.cle);

// Le seuil des phases dans un nom, « Ph2 » (saab, 2026-11-05 : « oui ajoute la ph dans le nom ») : ni Pn ni _v ne le disent. Jamais dans
// codeDesAjouts : Ph 1 et Ph 2 sont le meme jeu d'ajouts, donc le meme Pn.
const SUFFIXE_DES_PHASES_AU_SCORE = OPTIONS_IA.find((option) => option.cle === 'phasesAuScore').suffixe;
// Fa aussi, « Fa1 » (saab, 2026-11-14 : « Fa dans le nom », pour l'Agressif du P10 avec Fa 1), mais seulement s'il ne vaut pas sa
// valeur proposee : les noms deja donnes ne changent pas.
const SUFFIXE_DE_LA_FIN_EN_AVANCE = OPTIONS_IA.find((option) => option.cle === 'avancePourLaFinEnAvance').suffixe;
const finEnAvanceDansLeNom = (poids) =>
  'avancePourLaFinEnAvance' in poids && poids.avancePourLaFinEnAvance !== AVANCE_POUR_LA_FIN_EN_AVANCE_PROPOSEE
    ? `${SUFFIXE_DE_LA_FIN_EN_AVANCE}${poids.avancePourLaFinEnAvance}`
    : '';
const seuilDesPhasesDansLeNom = (poids) =>
  ('phasesAuScore' in poids ? `${SUFFIXE_DES_PHASES_AU_SCORE}${poids.phasesAuScore}` : '') + finEnAvanceDansLeNom(poids);
// Le code en clair dans un nom : les seuils a la place de leurs suffixes.
const codeDesAjoutsDansLeNom = (poids) =>
  codeDesAjouts(poids)
    .replace(SUFFIXE_DES_PHASES_AU_SCORE, 'phasesAuScore' in poids ? `${SUFFIXE_DES_PHASES_AU_SCORE}${poids.phasesAuScore}` : '')
    .replace(SUFFIXE_DE_LA_FIN_EN_AVANCE, finEnAvanceDansLeNom(poids) || SUFFIXE_DE_LA_FIN_EN_AVANCE);

// Le poids propose quand on coche un ajout (une base, saab : « ceux par defaut
// sont juste une base a ameliorer ») : le sumito vide annule un sumito de la
// version 2 ; une case de l'etendue vaut le Centre du style ; la moitie de la
// valeur d'une case ; 14 billes de reference (1 au debut de la partie) ; les
// premiers coups classes apres la reponse adverse et son propre coup suivant ;
// l'etendue sur 4 coups, comme sans ep ; plus d'elagage des 4 billes ejectees d'un
// camp ; jusqu'au niveau 6 (au niveau 6, la profondeur finit encore en 30 s).
const PART_DES_CASES_ETENDUE = 0.5;
const BILLES_DE_REFERENCE_ETENDUE = 14;
const DISTANCE_ELAGAGE_PAR_REPONSE = 3;
const DISTANCE_ELAGAGE_SUITE = 2;
const EJECTIONS_SANS_ELAGAGE_PROPOSEES = 4;
const NIVEAU_MAX_SANS_ELAGAGE_EN_FIN_PROPOSE = 6;
// Le premier terme du score progressif (saab : « le 1er terme Fb, +10 »).
const PREMIER_TERME_DU_SCORE_PROGRESSIF = 10;
// Le premier terme du piege progressif, et ce que vaut une bille piegee quand sa perte
// finirait la partie (une base a regler, saab : « ceux par défaut sont juste une base »).
const PREMIER_TERME_DU_PIEGE_PROGRESSIF = 20;
const PIEGE_GAGNANT_PROPOSE = 500;
// Ce que l'elagage garde en plus de ses el meilleurs (solveur/kai-plus.cpp, meilleurs_coups).
const ELAGAGE_GARDE_LES_EJECTIONS = 1;
const ELAGAGE_GARDE_LES_POUSSEES = 2;
// Un groupe en plus vaut une Compacite de plus d'une case de distance moyenne (une base a regler).
const GROUPES_SEPARES_PROPOSES = 20;
// Les billes vulnerables : les poids d'ULA (debutsaab9 : -3, -3, -4, -10, -10, Attaque a 65 %),
// a l'echelle de KAI++ (une ejection y vaut 100 et plus, chez ULA 30 a 37).
const BILLES_VULNERABLES_PROPOSEES = { billesPoussables: -5, billesMultipoussables: -5, billesPoussablesBord: -7, billesEjectables: -15, billesMultiejectables: -15 };
// Le centre tenu : 4 des 7 cases du centre (une base a regler).
const CENTRE_TENU_PROPOSE = 4;
// Une bille poussee a effet vaut une bille poussable de Bp ; une poussee qui se retourne, a peu pres un sumito
// 3-1 (une base a regler).
const BILLES_POUSSEES_A_EFFET_PROPOSEES = -5;
const POUSSEES_RETOURNEES_PROPOSEES = 3;
// Au niveau 6, une ejection tout de suite rapporte 6 fois ce poids en plus, deux demi-coups plus tard 4 fois : il
// doit couvrir ce que la menace et le bord font perdre en ejectant. 10 plutot que 20 (essai 38, au niveau 6 contre
// P5 : Et 10 gagne 28, perd 0 ; Et 20 perd 12, Et 40 14 — trop fort, il ejecte en se decouvrant).
const EJECTION_TOT_PROPOSEE = 10;
// Ech coche : pas de bonus Et pour une ejection que l'adversaire peut aussitot echanger (solveur/kai-plus.cpp).
const EJECTION_TOT_SANS_ECHANGE_PROPOSEE = 1;
// 50 plutot que 20 (une base a regler ; saab : « ceux par défaut sont juste une base ») : contre AP6 (2611011613), au
// niveau 6, Prj 20 ne change aucun des sumitos qu'AP6 a retournes ; 50 en evite 3 sur 4 (tours 44, 57, 62).
const POUSSEE_RETOURNABLE_JOUEE_PROPOSEE = 50;
// Prk coche : Prj pour les seuls coups de la machine qui cherche (solveur/kai-plus.cpp).
const POUSSEE_RETOURNABLE_JOUEE_MACHINE_SEULE_PROPOSEE = 1;
// Une menace de coupure, un peu moins qu'un groupe separe de plus (Gs 20) : elle n'arrive pas toujours. Contre AP6,
// AP6 pouvait couper KAI++ 0,2 fois par position dans la victoire 6-4, 1 et 1,8 fois dans la nulle 4-4 et la
// defaite 3-6 (une base a regler).
const MENACE_DE_COUPURE_PROPOSEE = -15;
// Un triangle de plus vaut un groupe separe de moins (Gs 20) : une base a regler.
const ANGLES_DE_TRIANGLES_PROPOSES = 20;
// Une bille ramenee au groupe principal vaut la moitie d'un groupe separe de moins (Gs 20) : une base a regler.
const BILLES_HORS_DU_GROUPE_PRINCIPAL_PROPOSEES = -10;
// Avec Hp -20 : -40 a 1 bille d'ecart, -60 a 2, -80 a 3. Dans 2611040956, les coups changent a 4-1 a partir de -60 a -80
// (tours 36, 40, 43, 44). Une base a regler.
const BILLES_HORS_DU_GROUPE_SELON_L_ECART_PROPOSEES = -20;
// Co : un axe vaut 15, deux 60, trois 135 (plus que Gs 20 pour un groupe coupe). Une base a regler.
const LIGNES_SUR_LE_COIN_PROPOSEES = 15;
// Ed : 20 premiers coups au lieu de 10 (mesure, JOURNAL.md, 2026-11-07), sur les premiers coups seulement (Dp 1).
const ELAGAGE_DEBUT_PROPOSE = 20;
const ELAGAGE_DEBUT_PLIS_PROPOSES = 1;
// Ca : comme Co, un axe qui pousse vaut 15, deux 60, trois 135. Une base a regler (essai 69).
const LIGNES_QUI_POUSSENT_LE_COIN_PROPOSEES = 15;
// Ce : par bille ; 2 axes pleins vers e5 valent 60, comme 2 axes de Co 15, et chaque bille en attente 10. Une base a regler.
const CENTRE_ADVERSE_PROPOSE = 10;
// Nr : 1, l'elagage garde les nulles par repetition (0 : il peut les jeter, comme avant).
const REPETITIONS_GARDEES_PROPOSEES = 1;
// Cc : par bille ; e5 imprenable (3 axes pleins) vaut 90, moins qu'une bille gagnee (saab : « les 2 billes gagnées pèsent lourd »).
const CONTROLE_DU_CENTRE_PROPOSE = 10;
// Ba : chez ULA (debutsaab9), une bille ejectee vaut 30 a 37 et la compacite compte a 80 % ; chez KAI++, 300 au milieu.
const BILLES_AMIES_PROPOSEES = 6;
// Td : par ligne ouverte, comme une bille ejectable de Be (-15) mais avant la menace, donc moins.
const LIGNES_TROIS_DEUX_OUVERTES_PROPOSEES = -10;
// Pm : un morceau de BILLES_MAX_PAR_COUP billes peut pousser et se defendre ; plus petit, il est dehors.
const PETITS_MORCEAUX_PROPOSES = BILLES_MAX_PAR_COUP;
// Ra : comme er 3, une recherche de 2 demi-coups (saab, 2026-11-13) — au tour 21 de boulet_2611130819, il fallait 2 demi-coups
// pour voir ce que b3a2 preparait.
const ELAGAGE_REPONSE_ADVERSE_PROPOSE = 3;
// Ej : 40 par bille coupee (saab, 2026-11-18 : « ok, prépare ») — une bille hors du groupe en coute 20 (Hp), et une ejection en rapporte 300.
const EJECTION_QUI_COUPE_PROPOSEE = 40;
// Cu : 40 par bille retiree du groupe, comme Ej (saab, 2026-11-19 : « Ok, prépare »).
const COUP_QUI_COUPE_PROPOSE = 40;
// Rc : 40 par ejection, comme Ej et Cu (saab, 2026-11-20 : « ok »).
const EJECTION_FACE_AU_CENTRE_PROPOSEE = 40;
// Pl : 1, coche ; c'est un interrupteur (saab, 2026-11-21 : « Oui le piege n'est pas bien defini ou mal evalue »).
const PIEGE_PLAFONNE_PROPOSE = 1;
// Bc : 1, coche ; un interrupteur aussi (saab, 2026-11-21 : « ok »).
const BILLES_CONDAMNEES_PROPOSEES = 1;
// Sr : 1, tout le remboursement rendu (saab, 2026-11-22 : « ok ») ; 0,5 : la moitie.
const EJECTION_SANS_REMBOURSEMENT_PROPOSEE = 1;
// Rt : 1, les poids de regroupement doubles quand la machine glisse (saab, 2026-11-22 : « prepare RT »).
const EN_RETARD_PROPOSE = 1;
// Dg : 2, la meme parite que le niveau demande — le dernier demi-coup reste a l'adversaire (saab, 2026-11-23 : « OK fais »).
const APPROFONDIR_EN_DANGER_PROPOSE = 2;
// Ar : 50, environ ce que coute un retour selon AP (0,5 de moins qu'un autre coup ; 100 points de position de KAI valent environ 0,65
// pour AP) — saab, 2026-11-24 : « OK, ».
const RETOUR_DES_BILLES_PROPOSE = 50;
// Am : 1, des la premiere bille d'avance (saab, 2026-11-25 : « ok ») — dans 2611252318, KAI menait 3-2 et tournait en rond 79 tours.
const RETOUR_EN_MENANT_PROPOSE = 1;
// Ad : 1, l'ajout mis (saab, 2026-11-26 : « ok ») — 0 : Ar compte jusqu'au bout.
const RETOUR_SAUF_DERNIERE_BILLE_PROPOSE = 1;
// Nm : 150, une demi-bille (une bille ejectee vaut 300 ; saab, 2026-12-27 : « 2. et 3. Ok »). Une base a regler.
const NULLE_EN_MENANT_PROPOSEE = 150;
// Ab : 20 par poussee possible, 60 au bout de 30 tours sans bille (saab, 2026-12-28). Une base a regler.
const ATTAQUE_DU_BLOC_PROPOSEE = 20;
// La 1re bille sortie finit l'ouverture ; 2 la laisse encore dans l'ouverture (saab : « les 2 possibilités »).
const PHASES_AU_SCORE_PROPOSEES = 1;
// Fa : il sacrifie tant qu'il mene de 2 billes, plus a 1 (aux essais 69 a 73, c'est de 1 bille d'avance a l'egalite que tout bascule).
const AVANCE_POUR_LA_FIN_EN_AVANCE_PROPOSEE = 2;
// Pc : 1, chaque position de la recherche evaluee avec les poids de sa phase ; 0, comme avant.
const PHASE_DE_CHAQUE_POSITION_PROPOSEE = 1;
// Pp : 4 billes hors de son groupe, comme Rc (a la 5e ejection, KAI en a 5,4 dans les parties qu'il ne gagne pas, 4,4 dans les gagnees).
const PHASE_SELON_LA_POSITION_PROPOSEE = 4;
// Tm : le tour 30 (dans 2611210115, l'evaluation de KAI, +422 au tour 18, passe sous 0 au tour 31, sans aucune bille sortie).
const TOURS_POUR_LE_MILIEU_PROPOSES = 30;
// La mort subite au niveau de la machine marron, qui a battu KAI++8 6 fois sur 6 (1 a 9 s par coup).
const NIVEAU_DE_LA_MORT_SUBITE_PROPOSE = 6;
// Dn : 7 (saab, 2026-11-23 : « on ne mets pas le niveau 8 ») — au niveau 8, Dg 2 ne gagnait rien de net pour un tiers de temps en plus.
const APPROFONDIR_EN_DANGER_JUSQU_AU_NIVEAU_PROPOSE = 7;
// So : 4 tours (saab : « on peut mettre 4 ou 5 tours pour la dernière billes ») ; a 4 tours, le solveur repond en quelques secondes.
const TOURS_DU_SOLVEUR_EN_FIN_PROPOSES = 4;
const POIDS_PROPOSES_OPTIONS_IA = Object.fromEntries(
  Object.keys(STYLES_IA).map((style) => [
    style,
    { sumitoVide: -STYLES_IA_V2[style].sumito, etendueCentre: STYLES_IA[style].centre, etendueCases: PART_DES_CASES_ETENDUE, etendueReference: BILLES_DE_REFERENCE_ETENDUE, elagageReponse: DISTANCE_ELAGAGE_PAR_REPONSE, elagageSuite: DISTANCE_ELAGAGE_SUITE, etendueProfondeur: PROFONDEUR_D_ETENDUE_PAR_DEFAUT, elagageFin: EJECTIONS_SANS_ELAGAGE_PROPOSEES, elagageFinNiveau: NIVEAU_MAX_SANS_ELAGAGE_EN_FIN_PROPOSE, gainFibonacci: PREMIER_TERME_DU_SCORE_PROGRESSIF, perteFibonacci: PREMIER_TERME_DU_SCORE_PROGRESSIF, piegeProgressifAdverse: PREMIER_TERME_DU_PIEGE_PROGRESSIF, piegeProgressifMien: PREMIER_TERME_DU_PIEGE_PROGRESSIF, piegeGagnantAdverse: PIEGE_GAGNANT_PROPOSE, piegeGagnantMien: PIEGE_GAGNANT_PROPOSE, piegeFinAdverse: PIEGE_GAGNANT_PROPOSE, piegeFinMien: PIEGE_GAGNANT_PROPOSE, elagageGarde: ELAGAGE_GARDE_LES_EJECTIONS, groupesSepares: GROUPES_SEPARES_PROPOSES, sumitoContre: -STYLES_IA_V2[style].sumito, ...BILLES_VULNERABLES_PROPOSEES, billesPousseesAEffet: BILLES_POUSSEES_A_EFFET_PROPOSEES, pousseesRetournees: POUSSEES_RETOURNEES_PROPOSEES, ejectionTot: EJECTION_TOT_PROPOSEE, ejectionTotSansEchange: EJECTION_TOT_SANS_ECHANGE_PROPOSEE, pousseeRetournableJouee: POUSSEE_RETOURNABLE_JOUEE_PROPOSEE, pousseeRetournableJoueeMachineSeule: POUSSEE_RETOURNABLE_JOUEE_MACHINE_SEULE_PROPOSEE, menaceDeCoupure: MENACE_DE_COUPURE_PROPOSEE, anglesDeTriangles: ANGLES_DE_TRIANGLES_PROPOSES, billesHorsDuGroupePrincipal: BILLES_HORS_DU_GROUPE_PRINCIPAL_PROPOSEES, billesHorsDuGroupeSelonLEcart: BILLES_HORS_DU_GROUPE_SELON_L_ECART_PROPOSEES, lignesSurLeCoin: LIGNES_SUR_LE_COIN_PROPOSEES, elagageDebut: ELAGAGE_DEBUT_PROPOSE, elagageDebutPlis: ELAGAGE_DEBUT_PLIS_PROPOSES, lignesQuiPoussentLeCoin: LIGNES_QUI_POUSSENT_LE_COIN_PROPOSEES, centreAdverse: CENTRE_ADVERSE_PROPOSE, repetitionsGardees: REPETITIONS_GARDEES_PROPOSEES, controleDuCentre: CONTROLE_DU_CENTRE_PROPOSE, billesAmies: BILLES_AMIES_PROPOSEES, lignesTroisDeuxOuvertes: LIGNES_TROIS_DEUX_OUVERTES_PROPOSEES, petitsMorceaux: PETITS_MORCEAUX_PROPOSES, elagageReponseAdverse: ELAGAGE_REPONSE_ADVERSE_PROPOSE, ejectionQuiCoupe: EJECTION_QUI_COUPE_PROPOSEE, coupQuiCoupe: COUP_QUI_COUPE_PROPOSE, ejectionFaceAuCentre: EJECTION_FACE_AU_CENTRE_PROPOSEE, piegePlafonne: PIEGE_PLAFONNE_PROPOSE, billesCondamnees: BILLES_CONDAMNEES_PROPOSEES, ejectionSansRemboursement: EJECTION_SANS_REMBOURSEMENT_PROPOSEE, enRetard: EN_RETARD_PROPOSE, approfondirEnDanger: APPROFONDIR_EN_DANGER_PROPOSE, retourDesBilles: RETOUR_DES_BILLES_PROPOSE, retourEnMenant: RETOUR_EN_MENANT_PROPOSE, retourSaufDerniereBille: RETOUR_SAUF_DERNIERE_BILLE_PROPOSE, nulleEnMenant: NULLE_EN_MENANT_PROPOSEE, attaqueDuBloc: ATTAQUE_DU_BLOC_PROPOSEE, centreTenu: CENTRE_TENU_PROPOSE, phasesAuScore: PHASES_AU_SCORE_PROPOSEES, avancePourLaFinEnAvance: AVANCE_POUR_LA_FIN_EN_AVANCE_PROPOSEE, phaseDeChaquePosition: PHASE_DE_CHAQUE_POSITION_PROPOSEE, phaseSelonLaPosition: PHASE_SELON_LA_POSITION_PROPOSEE, toursPourLeMilieu: TOURS_POUR_LE_MILIEU_PROPOSES, niveauMortSubite: NIVEAU_DE_LA_MORT_SUBITE_PROPOSE, approfondirEnDangerJusquAuNiveau: APPROFONDIR_EN_DANGER_JUSQU_AU_NIVEAU_PROPOSE, solveurEnFin: TOURS_DU_SOLVEUR_EN_FIN_PROPOSES },
  ])
);

// Les groupes de billes voisines de `camp` sur `couleurs` (notation -> couleur), moins le
// premier : une bille seule est un groupe ; aucune bille, rien en plus.
function groupesEnPlus(couleurs, camp) {
  const restantes = new Set(Object.keys(couleurs).filter((notation) => couleurs[notation] === camp));
  let groupes = 0;
  while (restantes.size > 0) {
    groupes++;
    const aVoir = [restantes.values().next().value];
    restantes.delete(aVoir[0]);
    while (aVoir.length > 0) {
      for (const voisine of CASES_VOISINES_IA[aVoir.pop()]) if (voisine !== null && restantes.delete(voisine)) aVoir.push(voisine);
    }
  }
  return Math.max(0, groupes - 1);
}

// Le terme des groupes separes pour `camp` (l'ajout Gs).
function termeDesGroupesSepares(etat, camp, poids) {
  const couleurs = couleursDuPlateau(etat.plateau);
  return poids.groupesSepares * (groupesEnPlus(couleurs, couleurAdverse(camp)) - groupesEnPlus(couleurs, camp));
}

// Les termes des ajouts que `poids` porte, pour `camp` : { cle: valeur } ;
// rien pour une partie finie.
function termesDesAjouts(etat, camp, poids) {
  if (etat.vainqueur) return {};
  const termes = {};
  if ('sumitoVide' in poids) termes.sumitoVide = termeDuSumitoVide(etat, camp, poids);
  if ('etendueCentre' in poids || 'etendueCases' in poids) {
    const etendue = termesDeLEtendue(etat, camp, poids);
    if ('etendueCentre' in poids) termes.etendueCentre = etendue.etendueCentre;
    if ('etendueCases' in poids) termes.etendueCases = etendue.etendueCases;
  }
  if ('groupesSepares' in poids) termes.groupesSepares = termeDesGroupesSepares(etat, camp, poids);
  if ('sumitoContre' in poids) termes.sumitoContre = termeDuSumitoContre(etat, camp, poids);
  const vulnerables = termesDesBillesVulnerables(etat, camp, poids);
  if ('billesPousseesAEffet' in poids) vulnerables.billesPousseesAEffet = termeDesBillesPousseesAEffet(etat, camp, poids);
  if ('pousseesRetournees' in poids) vulnerables.pousseesRetournees = termeDesPousseesRetournees(etat, camp, poids);
  if ('menaceDeCoupure' in poids) vulnerables.menaceDeCoupure = termeDeLaMenaceDeCoupure(etat, camp, poids);
  if ('anglesDeTriangles' in poids) vulnerables.anglesDeTriangles = termeDesAnglesDeTriangles(etat, camp, poids);
  if ('billesHorsDuGroupePrincipal' in poids) vulnerables.billesHorsDuGroupePrincipal = termeDesBillesHorsDuGroupePrincipal(etat, camp, poids);
  if ('billesHorsDuGroupeSelonLEcart' in poids) vulnerables.billesHorsDuGroupeSelonLEcart = termeDesBillesHorsDuGroupeSelonLEcart(etat, camp, poids);
  if ('lignesSurLeCoin' in poids) vulnerables.lignesSurLeCoin = termeDuCoin(etat, camp, poids);
  if ('lignesQuiPoussentLeCoin' in poids) vulnerables.lignesQuiPoussentLeCoin = termeDuCoinAttaque(etat, camp, poids);
  if ('centreAdverse' in poids) vulnerables.centreAdverse = termeDuCentreAdverse(etat, camp, poids);
  if ('controleDuCentre' in poids) vulnerables.controleDuCentre = termeDuControleDuCentre(etat, camp, poids);
  if ('billesAmies' in poids) vulnerables.billesAmies = termeDesBillesAmies(etat, camp, poids);
  if ('lignesTroisDeuxOuvertes' in poids) vulnerables.lignesTroisDeuxOuvertes = termeDesLignesTroisDeuxOuvertes(etat, camp, poids);
  return { ...termes, ...vulnerables };
}

// La valeur des ajouts, dans l'ordre de solveur/kai-plus.cpp (evaluer) : un
// ajout a 0 ne compte pas.
function valeurAvecLesAjouts(valeur, etat, camp, poids) {
  if (etat.vainqueur) return valeur;
  let total = valeur;
  if (poids.sumitoVide) total += termeDuSumitoVide(etat, camp, poids);
  if (poids.etendueCentre || poids.etendueCases) {
    const etendue = termesDeLEtendue(etat, camp, poids);
    total += etendue.etendueCentre;
    total += etendue.etendueCases;
  }
  if (poids.groupesSepares) total += termeDesGroupesSepares(etat, camp, poids);
  if (poids.sumitoContre) total += termeDuSumitoContre(etat, camp, poids);
  for (const valeur of Object.values(termesDesBillesVulnerables(etat, camp, poids))) total += valeur;
  if (poids.billesPousseesAEffet) total += termeDesBillesPousseesAEffet(etat, camp, poids);
  if (poids.pousseesRetournees) total += termeDesPousseesRetournees(etat, camp, poids);
  if (poids.menaceDeCoupure) total += termeDeLaMenaceDeCoupure(etat, camp, poids);
  if (poids.anglesDeTriangles) total += termeDesAnglesDeTriangles(etat, camp, poids);
  if (poids.billesHorsDuGroupePrincipal) total += termeDesBillesHorsDuGroupePrincipal(etat, camp, poids);
  if (poids.billesHorsDuGroupeSelonLEcart) total += termeDesBillesHorsDuGroupeSelonLEcart(etat, camp, poids);
  if (poids.lignesSurLeCoin) total += termeDuCoin(etat, camp, poids);
  if (poids.lignesQuiPoussentLeCoin) total += termeDuCoinAttaque(etat, camp, poids);
  if (poids.centreAdverse) total += termeDuCentreAdverse(etat, camp, poids);
  if (poids.controleDuCentre) total += termeDuControleDuCentre(etat, camp, poids);
  if (poids.billesAmies) total += termeDesBillesAmies(etat, camp, poids);
  if (poids.lignesTroisDeuxOuvertes) total += termeDesLignesTroisDeuxOuvertes(etat, camp, poids);
  return total;
}
