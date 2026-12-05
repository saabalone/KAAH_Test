// Les TEMPS DE REFLEXION de KAI++ et KAIGA, pour le tableau de l'Aide (saab, 2026-12-05 : « que le tableau se mette à jour en
// fonction de la machine de l'utilisateur », « seulement sur les parties de l'utilisateur », « un ordre de grandeur c'est bon ») :
// chaque coup que la machine a cherche garde son temps dans la partie enregistree (interface/ia.js, reflexionIA.duree). Ils sont
// donc ceux de CET appareil, sans rien mesurer a part.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

// Les coups ou la machine a cherche ; pas le livre, le solveur, une solution deja connue, ni les premiers coups varies.
const SOURCES_CHERCHEES = ['recherche', 'kaiga'];
const PART_MEDIANE = 0.5;
const PART_DES_COUPS_HABITUELS = 0.8;

// La REFERENCE, mesuree le 2026-12-05 sur le PC de saab, un seul coeur : la mediane d'un coup, en secondes.
// KAI++ : l'IA par defaut (Normal v5el_v27, le P16, elagage 10), puis sans elagage, sur 24 positions de 3 parties (coups 10 a 80),
// sans livre (essais/outils-banc/chrono-aide.cjs). KAIGA : ses 10 niveaux, le temps moyen d'un tour dans ses bancs du 2026-12-03
// (essais/kaiga-niveaux.html, plusieurs parties a la fois), divise par ses 2 coups.
const COUPS_PAR_TOUR_DE_REFERENCE = 2;
const TEMPS_DE_REFERENCE_DES_MACHINES = [
  ...[0.02, 0.02, 0.04, 0.05, 0.16, 0.33, 1.77, 3.47, 13.07, 28.58].map((reference, i) => ({ moteur: 'KAI++', niveau: i + 1, elagage: 10, reference })),
  // Sans elagage, jusqu'au niveau 7 : au 8, plus de 2 minutes. Le niveau 1, sous la milliseconde : 0,005 s.
  ...[0.005, 0.01, 0.03, 0.1, 1.11, 3.19, 29.63].map((reference, i) => ({ moteur: 'KAI++', niveau: i + 1, elagage: 0, reference })),
  ...[0.07, 0.09, 0.07, 0.41, 0.96, 1.5, 3, 7.5, 29, 180].map((parTour, i) => ({ moteur: 'KAIGA', niveau: NIVEAUX_KAIGA[i].tours, elagage: NIVEAUX_KAIGA[i].elagage, reference: parTour / COUPS_PAR_TOUR_DE_REFERENCE })),
];

// Le nom de la machine (moteur/ia.js, nomDeLaMachine) : « KAI++8_Nor_v5El10LaP16 », « KAIGA3El25_Nor_v1 ». KAI (JavaScript) n'y
// est pas : il est gele. null pour un autre nom.
const NOM_KAI_PLUS = /^KAI\+\+(\d+)_.*?_v\d+(?:El(\d+))?/;
const NOM_KAIGA = /^KAIGA(\d+)(?:El(\d+))?/;
function reglageDeLaMachineNommee(nom) {
  const kaiPlus = NOM_KAI_PLUS.exec(nom ?? '');
  const kaiga = kaiPlus ? null : NOM_KAIGA.exec(nom ?? '');
  const trouve = kaiPlus ?? kaiga;
  if (!trouve) return null;
  return { moteur: kaiPlus ? 'KAI++' : 'KAIGA', niveau: Number(trouve[1]), elagage: Number(trouve[2] ?? 0) };
}

// Les reflexions de la machine dans un noeud de l'arbre enregistre (moteur/sauvegarde.js) et toutes ses branches.
function reflexionsDuNoeud(noeud, trouvees = []) {
  if (SOURCES_CHERCHEES.includes(noeud?.ia?.source) && typeof noeud.ia.duree === 'number') trouvees.push(noeud.ia);
  for (const enfant of noeud?.children ?? []) reflexionsDuNoeud(enfant, trouvees);
  return trouvees;
}

const partDesTemps = (tries, part) => tries[Math.min(tries.length - 1, Math.floor(part * tries.length))];

// L'ordre du tableau : KAI++ avant KAIGA, puis par niveau ; a niveau egal, l'elagage le plus serre d'abord, sans elagage a la fin.
const ordreDuReglage = ({ moteur, niveau, elagage }) => [moteur === 'KAI++' ? 0 : 1, niveau, elagage || Infinity];
function comparerLesReglages(un, autre) {
  const [a, b] = [ordreDuReglage(un), ordreDuReglage(autre)];
  const rang = a.findIndex((valeur, i) => valeur !== b[i]);
  return rang < 0 ? 0 : a[rang] - b[rang];
}
const cleDuReglage = ({ moteur, niveau, elagage }) => `${moteur} ${niveau} ${elagage}`;

// `parties` : la liste « Mes parties » (interface/sauvegarde.js, { id, donnees }). Une ligne par reglage, dans l'ordre du
// tableau : { moteur, niveau, elagage, coups, mediane, quatreVingts, plusLong } (en secondes). `variante` : seulement ses parties
// (saab, 2026-12-06 : « l'afficher dans la boite en fonction de la variante ») ; null, toutes.
function tempsDesMachines(parties, variante = null) {
  const parReglage = new Map();
  for (const partie of parties) {
    if (variante !== null && partie?.donnees?.VariantName !== variante) continue;
    for (const reflexion of reflexionsDuNoeud(partie?.donnees?.Tree)) {
      const reglage = reglageDeLaMachineNommee(reflexion.machine);
      if (!reglage) continue;
      const cle = cleDuReglage(reglage);
      if (!parReglage.has(cle)) parReglage.set(cle, { ...reglage, durees: [] });
      parReglage.get(cle).durees.push(reflexion.duree);
    }
  }
  return [...parReglage.values()].sort(comparerLesReglages).map(({ durees, ...reglage }) => {
    const tries = [...durees].sort((a, b) => a - b);
    return { ...reglage, coups: tries.length, mediane: partDesTemps(tries, PART_MEDIANE), quatreVingts: partDesTemps(tries, PART_DES_COUPS_HABITUELS), plusLong: tries.at(-1) };
  });
}

// Le tableau de l'Aide (saab, 2026-12-05 : « tu mets le tableau que tu viens de tester, puis qd màj ça met en couleur le nouveau
// tps ou une nouvelle colonne ») : chaque ligne de `reference` ({ moteur, niveau, elagage, reference }), avec `vos` (ses temps dans
// `parties`, ou null) ; un reglage joue hors de la reference y prend sa place, avec `reference` null.
function tableauDesTemps(reference, parties) {
  const vosTemps = new Map(tempsDesMachines(parties).map(({ moteur, niveau, elagage, ...temps }) => [cleDuReglage({ moteur, niveau, elagage }), temps]));
  const lignes = reference.map((ligne) => ({ ...ligne, vos: vosTemps.get(cleDuReglage(ligne)) ?? null }));
  const dansLaReference = new Set(reference.map(cleDuReglage));
  for (const [cle, temps] of vosTemps) {
    if (dansLaReference.has(cle)) continue;
    const [moteur, niveau, elagage] = cle.split(' ');
    lignes.push({ moteur, niveau: Number(niveau), elagage: Number(elagage), reference: null, vos: temps });
  }
  return lignes.sort(comparerLesReglages);
}
