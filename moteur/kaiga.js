// KAIGA, la machine du Grand Abalone (phase 37 ; solveur/kaiga.cpp) : ce que KAAH fait de sa reponse. Elle donne la
// POSITION apres son coup ; le coup lui-meme se retrouve parmi les coups legaux de moteur/regles.js, et s'ecrit en Nacre
// comme tous les coups de KAAH (moteur/notation.js) — aucune regle ni aucune ecriture en double.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : tousLesCoupsLegaux (moteur/regles.js), appliquerCoup,
// couleursDuPlateau (moteur/partie.js), ecrirePosition, ecrireCoupNacreSansAmbiguite (moteur/notation.js) viennent de
// fichiers charges avant celui-ci.

// Son niveau : les TOURS qu'elle regarde d'avance, les siens et ceux de l'adversaire, chacun de 2 coups (saab, 2026-11-30 :
// « il faudrait compter comme 1 coup les 2 coups »). En coups : ce qui reste de son tour en cours (2, ou 1 a son 2e coup),
// puis 2 par tour de plus. Sa recherche ne s'arrete qu'en fin de tour (solveur/kaiga.cpp). Les niveaux qu'on choisit, avec leur
// elagage : moteur/niveaux-kaiga.js.
const COUPS_PAR_TOUR_KAIGA = FORME_GRAND_ABALONE.coupsParTour;
const profondeurDeKaiga = (niveau, coupsRestants) => coupsRestants + COUPS_PAR_TOUR_KAIGA * (niveau - 1);
// Une profondeur finie en coups, en tours (l'inverse) ; 0 : rien de fini.
const toursDeLaProfondeur = (coups, coupsRestants) => (coups > 0 ? (coups - coupsRestants) / COUPS_PAR_TOUR_KAIGA + 1 : 0);

// SES POIDS (saab, 2026-11-30 : « il n'y a pas les réglages de KAIGA dans Réglages/Machine ? ») : ceux de son evaluation et
// de sa recherche, dans l'ordre ou solveur/kaiga.cpp les lit (kaiga_poids) — ceux par defaut sont les siens
// (tests/kaiga.test.js le verifie). Le calme : les coups d'ejection regardes au-dela de sa profondeur, juste apres une ejection
// (calme) et ailleurs (calmePartout) ; sa largeur : combien d'ejections il essaie a chaque coup, les meilleures d'abord (0 :
// toutes) ; la compacite : la distance moyenne entre ses billes, comme KAI++ (moins, c'est mieux) ; les sumitos : chaque bille
// adverse qu'il peut pousser, dans chaque direction ; la fourchette, le bord adverse, le score et les billes hors du groupe
// principal : comme KAI++ ; l'ouverture : tant que moins de seuilOuverture billes sont sorties en tout (0 : sans), son
// centre et sa compacite sont ceux de l'ouverture ; la menace au trait : au bout de sa recherche, ce que vaut une ejection que
// le camp au trait peut jouer tout de suite ; l'elagage : comme KAI++, ses N meilleurs coups seulement a chaque position (0 : tous) ;
// la finale : les N dernieres billes avant la victoire comptent double (0 : sans) ; le piege : parmi ses coups a moins de N du meilleur,
// il prefere celui qui commence un tour qui sort une bille qu'aucune reponse adverse ne sauve (0 : sans).
const POIDS_KAIGA_PAR_DEFAUT = Object.freeze({
  ejection: 1000,
  centre: 100,
  voisine: 4,
  bord: 50,
  attaque: 0,
  lignes: 0,
  isolees: 0,
  calme: 1,
  largeurDuCalme: 0,
  calmePartout: 1,
  compacite: 1000,
  sumito: 15,
  fourchette: 0,
  bordAdverse: 0,
  gainScore: 0,
  perteScore: 0,
  horsGroupe: 0,
  seuilOuverture: 0,
  centreOuverture: 0,
  compaciteOuverture: 0,
  menaceAuTrait: 0,
  elagage: 0,
  finale: 0,
  piege: 0,
});
const CLES_DES_POIDS_KAIGA = Object.keys(POIDS_KAIGA_PAR_DEFAUT);

// SON NOM (saab, 2026-12-01 : « reprendre le principe des suffixes pour les changements de KAIGA sinon on ne va pas savoir ») :
// chaque poids qui differe de celui par defaut s'y ajoute, son code et sa valeur, dans l'ordre de ses poids (« Ou4OCe50OCo500 » ;
// OCe et OCo plutot que Oc et Ok, qui se confondaient : saab, 2026-12-01, 2612010041 joue avec un centre a 2000).
const CODES_DES_POIDS_KAIGA = Object.freeze({
  ejection: 'Ej', centre: 'Ce', voisine: 'Vo', bord: 'Bo', attaque: 'At', lignes: 'Li', isolees: 'Is', calme: 'Ca',
  largeurDuCalme: 'Lc', calmePartout: 'Cp', compacite: 'Co', sumito: 'Su', fourchette: 'Fo', bordAdverse: 'Ba',
  gainScore: 'Gs', perteScore: 'Ps', horsGroupe: 'Hg', seuilOuverture: 'Ou', centreOuverture: 'OCe',
  compaciteOuverture: 'OCo', menaceAuTrait: 'Mt', elagage: 'El', finale: 'Fi', piege: 'Pg',
});

// Ses LIBELLES, a l'ecran et dans l'historique de ses profils (moteur/profils-kaiga.js) : [libelle, explication, pas des boutons − et +]
const LIBELLES_DES_POIDS_KAIGA = {
  ejection: ['Éjection', 'Ce que vaut une bille éjectée (la sienne en moins, celle de l’adversaire en plus)', 50],
  centre: ['Centre', 'Par pas de ses billes vers le centre (l’opposé pour l’adversaire)', 1],
  voisine: ['Billes voisines', 'Par paire de ses billes qui se touchent : un camp groupé', 1],
  bord: ['Bord', 'Par bille au bord, menacée (l’opposé pour l’adversaire)', 1],
  attaque: ['Attaque', 'Par éjection qu’il peut jouer tout de suite (l’opposé pour l’adversaire)', 1],
  lignes: ['Lignes de poussée', 'Par ligne de 3 billes qui peut pousser', 1],
  isolees: ['Billes isolées', 'Par bille sans voisine à lui (en moins)', 1],
  calme: ['Calme après une éjection (coups)', 'Quand sa recherche s’arrête juste après une éjection, combien de coups d’éjection il regarde encore : il ne croit plus gagner une bille que l’adversaire reprend aussitôt. 0 : sans', 1],
  largeurDuCalme: ['Largeur du calme', 'Combien d’éjections le calme essaie à chaque coup, les meilleures d’abord. 0 : toutes', 1],
  calmePartout: ['Calme ailleurs (coups)', 'Au bout des autres branches, combien de coups d’éjection il regarde encore : il voit les éjections que le camp au trait peut jouer tout de suite (1 : au banc, 46-18 à 3 tours contre sans calme ; plus, la recherche peut devenir très longue). 0 : sans', 1],
  compacite: ['Compacité', 'Comme KAI++ : la distance moyenne entre deux de ses billes (moins elle est grande, mieux c’est) ; récompense le regroupement', 5],
  sumito: ['Sumitos', 'Comme KAI++ : chaque bille adverse qu’il peut pousser (sans l’éjecter), dans chaque direction ; l’opposé pour l’adversaire', 1],
  fourchette: ['Fourchette', 'Comme KAI++ : ses menaces (sumitos et éjections) au-delà de la première ; l’opposé pour l’adversaire', 1],
  bordAdverse: ['Bord adverse', 'Comme KAI++ : chaque bille adverse au bord, en plus du Bord', 1],
  gainScore: ['Gain au score', 'Comme KAI++ : la k-ième bille éjectée à l’adversaire vaut k − 1 fois ce poids de plus (les dernières comptent davantage)', 5],
  perteScore: ['Perte au score', 'Comme KAI++ : la k-ième bille perdue coûte k − 1 fois ce poids de plus', 5],
  horsGroupe: ['Hors du groupe principal', 'Comme KAI++ : chaque bille qui ne touche pas son plus grand groupe, en moins ; l’opposé pour l’adversaire', 5],
  seuilOuverture: ['Ouverture (billes sorties)', 'Tant que les deux camps ont perdu moins de billes que ce nombre, en tout, il joue avec le centre et la compacité de l’ouverture (pour arriver en bloc au centre). 0 : pas d’ouverture', 1],
  centreOuverture: ['Centre à l’ouverture', 'Le Centre, pendant l’ouverture', 1],
  compaciteOuverture: ['Compacité à l’ouverture', 'La Compacité, pendant l’ouverture', 5],
  elagage: ['Élagage', 'Comme KAI++ : à chaque position, il ne cherche que ses N meilleurs coups (et ceux de l’adversaire), selon la valeur de la position juste après ; bien plus rapide, il voit plus loin dans le même temps (au banc, KAIGA 4 El20 bat KAIGA 3 sans élagage 12-4). 0 : tous', 5],
  finale: ['Finale (billes)', 'Les dernières billes avant la victoire comptent double, pour les deux camps : il les éjecte au lieu de se regrouper, et garde les siennes (2 : la 9e). 0 : sans', 1],
  piege: ['Piège (marge)', 'Parmi ses coups à moins de cette marge du meilleur, il préfère celui qui commence un tour qui sort une bille qu’aucune réponse de l’adversaire ne sauve (ensuite, il peut encore sortir une bille, et l’adversaire n’en a pas sorti plus que lui). 0 : sans', 50],
  menaceAuTrait: ['Menace au trait', 'Au bout de sa recherche, si le camp au trait peut éjecter tout de suite, la position vaut ce poids de plus pour lui (ce que le Calme ailleurs apporte, sans chercher plus loin)', 50],
};

// SES GROUPES (saab, 2026-12-01 : « organiser les poids de KAIGA comme KAI++, càd Attaque/Compacité/Cohésion/Matériel/Recherche
// avec le code couleur partout ») : ceux de KAI++ (moteur/ia-groupes.js), avec ses rattachements — les ejections et le score avec
// l'Attaque, les billes hors du groupe avec la Compacite, le bord et les voisines avec la Cohesion, le centre avec le Materiel ; le
// calme et le seuil de l'ouverture reglent la recherche. L'ordre des listes a l'ecran ; celui que lit kaiga_poids ne change pas.
const POIDS_KAIGA_DES_GROUPES = Object.freeze({
  attaque: ['ejection', 'gainScore', 'perteScore', 'attaque', 'sumito', 'fourchette', 'lignes', 'menaceAuTrait', 'finale', 'piege'],
  compacite: ['compacite', 'compaciteOuverture', 'horsGroupe'],
  cohesion: ['voisine', 'isolees', 'bord', 'bordAdverse'],
  materiel: ['centre', 'centreOuverture'],
  recherche: ['elagage', 'calme', 'calmePartout', 'largeurDuCalme', 'seuilOuverture'],
});
const CLES_DES_POIDS_KAIGA_PAR_GROUPE = Object.values(POIDS_KAIGA_DES_GROUPES).flat();
// Le groupe d'un poids (GROUPES_DE_L_EVALUATION_IA, REGLAGE_DE_RECHERCHE_IA : moteur/ia-groupes.js, lu a l'appel), ou null.
const groupeDuPoidsKaiga = (cle) =>
  [...GROUPES_DE_L_EVALUATION_IA, REGLAGE_DE_RECHERCHE_IA].find((groupe) => POIDS_KAIGA_DES_GROUPES[groupe.cle]?.includes(cle)) ?? null;

// LES TERMES de son evaluation (solveur/kaiga.cpp, kaiga_termes ; saab, 2026-12-02 : le Graphique des groupes au Grand Abalone,
// « fais tout comme KAI++ ») : ce qu'apporte chacun, dans l'ordre du C++. Ils portent le nom de leur poids : leur groupe est le
// sien (groupeDuPoidsKaiga) ; le centre et la compacite de l'ouverture comptent dans le centre et la compacite.
const TERMES_KAIGA = ['ejection', 'centre', 'voisine', 'bord', 'attaque', 'lignes', 'isolees', 'compacite', 'horsGroupe', 'sumito', 'fourchette', 'bordAdverse', 'gainScore', 'perteScore', 'finale'];

// `texte` : une ligne par position (kaiga_termes). Renvoie, par position, { <terme> : ce qu'il apporte, valeur : leur somme (ce que
// la recherche lui donne) }, ou null (illisible).
const lireTermesKaiga = (texte) =>
  String(texte)
    .split('\n')
    .map((ligne) => {
      const nombres = ligne.trim().split(' ').map(Number);
      return nombres.length === TERMES_KAIGA.length + 1 && nombres.every(Number.isFinite) ? { ...Object.fromEntries(TERMES_KAIGA.map((terme, rang) => [terme, nombres[rang]])), valeur: nombres[TERMES_KAIGA.length] } : null;
    });

// La part de chaque groupe (moteur/ia-groupes.js, partsDesGroupes, pour KAI++) : { attaque, compacite, cohesion, materiel } —
// la Recherche n'a pas de terme.
const partsDesGroupesKaiga = (detail) =>
  Object.fromEntries(GROUPES_DE_L_EVALUATION_IA.map((groupe) => [groupe.cle, TERMES_KAIGA.filter((terme) => groupeDuPoidsKaiga(terme) === groupe).reduce((somme, terme) => somme + (detail[terme] ?? 0), 0)]));

// Les BARRES d'une position (moteur/ia-groupes.js, barresDesGroupes, pour KAI++) : par groupe, { groupe, total, rang, termes :
// [{ terme, valeur, part }] }, du plus lourd au plus leger, sans ceux qui valent 0.
function barresDesGroupesKaiga(detail) {
  const poidsTotal = TERMES_KAIGA.reduce((somme, terme) => somme + Math.abs(detail[terme] ?? 0), 0) || 1;
  const parts = pourcentagesDesGroupes(partsDesGroupesKaiga(detail));
  const ordre = [...GROUPES_DE_L_EVALUATION_IA].sort((a, b) => parts[b.cle] - parts[a.cle]);
  return GROUPES_DE_L_EVALUATION_IA.map((groupe) => {
    const termes = TERMES_KAIGA.filter((terme) => groupeDuPoidsKaiga(terme) === groupe && (detail[terme] ?? 0) !== 0)
      .map((terme) => ({ terme, libelle: LIBELLES_DES_POIDS_KAIGA[terme][0], valeur: detail[terme], part: (100 * Math.abs(detail[terme])) / poidsTotal }))
      .sort((a, b) => Math.abs(b.valeur) - Math.abs(a.valeur));
    return { groupe, total: termes.reduce((somme, { valeur }) => somme + valeur, 0), rang: ordre.indexOf(groupe), termes };
  });
}

// Tous ses poids : ceux de poids, et ceux par defaut pour un poids absent ou illisible.
function poidsKaigaComplets(poids) {
  return Object.fromEntries(
    CLES_DES_POIDS_KAIGA.map((cle) => {
      const valeur = Number(poids?.[cle]);
      return [cle, poids?.[cle] !== undefined && poids?.[cle] !== '' && Number.isFinite(valeur) ? valeur : POIDS_KAIGA_PAR_DEFAUT[cle]];
    })
  );
}

const codeDesPoidsKaiga = (poids) => {
  const complets = poidsKaigaComplets(poids);
  return CLES_DES_POIDS_KAIGA.filter((cle) => complets[cle] !== POIDS_KAIGA_PAR_DEFAUT[cle]).map((cle) => `${CODES_DES_POIDS_KAIGA[cle]}${complets[cle]}`).join('');
};

// Le texte que lit kaiga_poids ; un poids absent ou illisible reprend sa valeur par defaut.
function texteDesPoidsKaiga(poids) {
  const complets = poidsKaigaComplets(poids);
  return CLES_DES_POIDS_KAIGA.map((cle) => complets[cle]).join(' ');
}

// `texte` : « <position apres le coup> <valeur> <profondeur> <positions examinees> » (kaiga_chercher). Renvoie
// { coup, texte, evaluation, profondeur (en tours), noeuds } pour le camp au trait de `etat`, ou null (« AUCUN », une erreur, ou
// une position qu'aucun coup ne donne).
// Saab, 2026-12-02 (« la séquence prévue ne met pas la séquence », « Recherche par 1er coup vide pour GA ») : apres ces 4 nombres,
// la suite prevue, une position apres chaque coup ; a la ligne, le detail de la profondeur par premier coup, au format de KAI++
// (moteur/ia.js, lireDetailKaiPlus). `sequence` : les coups de la suite, le coup joue d'abord (moteur/ia.js, coupsDesPositions) ;
// `detail` : null s'il n'y en a pas.
function lireReponseKaiga(etat, texte) {
  const [premiere, resume, ...lignes] = String(texte).trim().split('\n');
  const [apres, valeur, profondeur, noeuds, ...suite] = premiere.split(' ');
  if (!apres || !apres.includes('_')) return null;
  const couleurs = couleursDuPlateau(etat.plateau);
  const coup = tousLesCoupsLegaux(couleurs, etat.joueurAuTrait).find((candidat) => ecrirePosition(appliquerCoup(etat, candidat).etat) === apres);
  if (!coup) return null;
  return {
    coup,
    texte: ecrireCoupNacreSansAmbiguite(couleurs, etat.joueurAuTrait, coup),
    evaluation: Number(valeur),
    profondeur: toursDeLaProfondeur(Number(profondeur), etat.coupsRestantsAuTrait ?? COUPS_PAR_TOUR_KAIGA),
    noeuds: Number(noeuds),
    sequence: coupsDesPositions(etat, [apres, ...suite.filter(Boolean)]),
    detail: resume ? lireDetailKaiPlus(resume, lignes) : null,
  };
}
