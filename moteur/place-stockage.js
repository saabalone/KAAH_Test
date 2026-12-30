// La PLACE que KAAH prend dans le stockage du navigateur, zone par zone (saab, 2026-10-24 : une partie
// finie contre AP6 « n'est pas notée » — le stockage, environ 5 Mo pour tout le site, etait plein, et
// rien ne disait ce qui le remplissait). Les parties s'y ecrivent toutes ensemble a chaque coup : une
// seule zone trop grosse, et plus rien ne s'enregistre. Pur : les tailles viennent de
// interface/sauvegarde.js (taillesDuStockage), en caracteres (un caractere, environ un octet ici).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : texteJson (moteur/json-profond.js) vient d'un fichier charge avant celui-ci.

// Les zones qui peuvent grossir, et ce qu'on y fait pour liberer de la place.
const ZONES_DU_STOCKAGE = [
  { cle: 'kaah-mes-parties', nom: 'Mes parties' },
  { cle: 'kaah-corbeille', nom: 'Corbeille' },
  { cle: 'kaah-recherches-ia', nom: 'Recherches gardées' },
  { cle: 'kaah-puzzles-sol-starts', nom: 'Solutions des puzzles' },
  { cle: 'kaah-reponses-du-solveur', nom: 'Réponses du solveur' },
  { cle: 'kaah-ouvertures-ia', nom: "Ouvertures de l'IA" },
];
const NOM_DU_RESTE = 'Le reste';
const CARACTERES_PAR_MO = 1e6;
// Une zone plus petite ne se cite pas dans le texte (elle compte dans le total).
const PLACE_MINIMALE_CITEE = 0.1 * CARACTERES_PAR_MO;

const enMo = (caracteres) => (caracteres / CARACTERES_PAR_MO).toFixed(1).replace('.', ',');

// `tailles` : { cle: caracteres }. Renvoie { total, zones: [{ nom, taille }] } — les zones connues
// presentes, puis le reste, de la plus grosse a la plus petite.
function placeParZone(tailles) {
  const connues = ZONES_DU_STOCKAGE.filter((zone) => tailles[zone.cle] > 0).map((zone) => ({ nom: zone.nom, taille: tailles[zone.cle] }));
  const reste = Object.entries(tailles)
    .filter(([cle]) => !ZONES_DU_STOCKAGE.some((zone) => zone.cle === cle))
    .reduce((somme, [, taille]) => somme + taille, 0);
  const zones = [...connues, ...(reste > 0 ? [{ nom: NOM_DU_RESTE, taille: reste }] : [])].sort((a, b) => b.taille - a.taille);
  return { total: Object.values(tailles).reduce((somme, taille) => somme + taille, 0), zones };
}

// « 4,8 Mo : Mes parties 3,1 · Corbeille 1,2 · Recherches gardées 0,5 ».
function texteDeLaPlace({ total, zones }) {
  const citees = zones.filter((zone) => zone.taille >= PLACE_MINIMALE_CITEE).map((zone) => `${zone.nom} ${enMo(zone.taille)}`);
  return citees.length ? `${enMo(total)} Mo : ${citees.join(' · ')}` : `${enMo(total)} Mo`;
}

// Le tableau « Place utilisée » (Reglages ; saab, 2026-12-18 : « Comment savoir tout ce qui est stocké dans le navigateur pour savoir
// quoi supprimer en cas de besoin? ») : les cles rangees par sujet, avec quoi faire. `endroit` : ce que ses boutons ouvrent
// (interface/tableau-stockage.js) ; null : a garder.
const SUJETS_DU_STOCKAGE = [
  { nom: 'Mes parties', cles: ['kaah-mes-parties'], endroit: 'parties', conseil: 'Exportez celles à garder, puis supprimez : elles vont dans la Corbeille.' },
  { nom: 'Corbeille', cles: ['kaah-corbeille'], endroit: 'corbeille', conseil: 'Ce que vous avez supprimé. La place se libère quand vous la videz.' },
  { nom: 'Recherches gardées', cles: ['kaah-recherches-ia'], endroit: 'recherches', conseil: 'Les recherches de KAI++ et KAIGA par 1er coup. Exportez, puis videz.' },
  { nom: 'Tournois', cles: ['kaah-tournoi', 'kaah-tournois', 'kaah-tournois-prepares'], endroit: 'tournois', conseil: 'Exportez, puis supprimez les anciens.' },
  { nom: 'Solutions des PZL', cles: ['kaah-puzzles-sol-starts', 'kaah-reponses-du-solveur'], endroit: null, conseil: 'À garder : évite de les recalculer.' },
  { nom: 'Variantes et PZL My', cles: ['kaah-variantes-my', 'kaah-puzzles-my'], endroit: null, conseil: 'À garder : vos créations.' },
  { nom: 'Ceintures et historique', cles: ['kaah-entrainement', 'kaah-entrainement-ga', 'kaah-entrainement-historique', 'kaah-entrainement-historique-ga', 'kaah-historique-joueurs'], endroit: null, conseil: 'À garder : vos ceintures et vos résultats.' },
  { nom: 'Profils IA et Entraînement', cles: ['kaah-profils-ia', 'kaah-profils-kaiga', 'kaah-profils-entrainement', 'kaah-profils-entrainement-ga'], endroit: null, conseil: 'À garder : vos profils.' },
];
const SUJET_DU_RESTE = { nom: 'Réglages et divers', endroit: null, conseil: 'À garder.' };

// [{ nom, endroit, conseil, taille }], la plus grosse d'abord ; une cle sans sujet va dans « Réglages et divers ».
function lignesDeLaPlace(tailles) {
  const rangees = new Set(SUJETS_DU_STOCKAGE.flatMap(({ cles }) => cles));
  const duReste = Object.keys(tailles).filter((cle) => !rangees.has(cle));
  return [...SUJETS_DU_STOCKAGE, { ...SUJET_DU_RESTE, cles: duReste }]
    .map(({ nom, cles, endroit, conseil }) => ({ nom, endroit, conseil, taille: cles.reduce((somme, cle) => somme + (tailles[cle] ?? 0), 0) }))
    .filter(({ taille }) => taille > 0)
    .sort((a, b) => b.taille - a.taille);
}

// La boite Corbeille ne montre qu'un genre a la fois : celui ou vider libere le plus. Vide : les parties.
function genreLePlusLourd(corbeille) {
  const poids = { parties: 0 };
  for (const entree of corbeille) poids[entree.genre] = (poids[entree.genre] ?? 0) + texteJson(entree).length;
  return Object.keys(poids).reduce((meilleur, genre) => (poids[genre] > poids[meilleur] ? genre : meilleur), 'parties');
}

// Prevenir avant que rien ne s'enregistre plus (saab, 2026-12-18) : il reste alors de quoi garder plusieurs parties.
const PLACE_DU_NAVIGATEUR = 5 * CARACTERES_PAR_MO;
const PART_OU_ALERTER = 0.8;
const bientotPlein = (tailles) => placeParZone(tailles).total >= PLACE_DU_NAVIGATEUR * PART_OU_ALERTER;
