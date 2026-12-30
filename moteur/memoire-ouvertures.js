// La MEMOIRE DES OUVERTURES de KAI++ (saab, 2026-12-26 : « comme KAI joue tjs le même coup sur une position, c'est juste pour éviter de
// perdre du tps alors qu'on sait ce qu'il joue », « il faudrait que chacun de ses niveaux joue ce qu'il jouerait », « qu'un nouveau
// coup [...] soit ajouté ») : le coup trouve par UNE machine sur une position d'ouverture, pour cette machine seulement. Ce n'est pas un
// livre de bons coups (moteur/next-move.js) : elle ne joue ni mieux ni moins bien, elle repond tout de suite.
//
// Deux sources au meme format : le livre livre avec KAAH (donnees/kaa-livre-niveaux.js) et ce que l'appareil a retenu
// (interface/ouvertures-retenues.js). Une entree : cle « empreinte position camp », valeur « coup profondeur evaluation », la position
// et le coup dans l'orientation de reference (moteur/permutations.js) ; camp : 1 si le camp au trait est ecrit en premier, 2 sinon.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : positionCanonique, permuterCoupNacre, permuterCoupNacreInverse
// (moteur/permutations.js), lirePosition, lireCoupNacre (moteur/notation.js), couleursDuPlateau (moteur/partie.js), poidsEnTexte (moteur/ia.js), appliquerCoup
// (moteur/partie.js), ecrirePosition (moteur/notation.js) viennent de fichiers
// charges avant celui-ci.

// A augmenter quand la recherche de KAI++ change (solveur/kai-plus.cpp) sans que ses poids changent : les coups retenus par l'ancienne
// ne seraient plus les siens.
const GENERATION_DE_KAI_PLUS = 1;
// En dessous, elle repond assez vite (saab : « Sur les niveaux <6 KAI est assez rapide donc pas besoin de livre »).
const NIVEAU_MIN_DE_LA_MEMOIRE = 6;
const DEMI_COUPS_DE_L_OUVERTURE = 20;
const OUVERTURES_GARDEES = 2000;

const ejectionsDeLaPosition = (texte) => texte.split('_').map((camp) => Number(camp[0])).join('-');

// `historique` : les positions de la partie, du depart a celle ou elle doit jouer. Une position deja vue n'en est pas : la repetition
// (3 fois : nulle) change alors son choix, comme une bille sortie (l'ajout Ar regarde l'avance au score).
function dansLOuverture(historique) {
  const position = historique.at(-1);
  return historique.length <= DEMI_COUPS_DE_L_OUVERTURE && historique.indexOf(position) === historique.length - 1 && ejectionsDeLaPosition(position) === ejectionsDeLaPosition(historique[0]);
}

// Les poids d'une machine, en texte, pour son empreinte. Sans Ab : il ne joue qu'apres 10 tours sans bille sortie, donc jamais dans
// l'ouverture ; les coups trouves avec ou sans lui sont les memes (le livre, calcule avec le P16, sert au P17).
const poidsDesOuvertures = (poids) => poidsEnTexte({ ...poids, attaqueDuBloc: 0 });

const DEPART_FNV = 2166136261;
const FACTEUR_FNV = 16777619;
const BASE_DE_L_EMPREINTE = 36;

// Tout ce qui change son coup, en quelques lettres (hachage FNV-1a, sur 32 bits). `poids` : le texte que KAI++ recoit, phases comprises.
function empreinteDeLaMachine({ niveau, version, elagage, poids, reflexionMax, reflexionCalme }) {
  const texte = JSON.stringify([GENERATION_DE_KAI_PLUS, niveau, version, elagage, poids, reflexionMax, reflexionCalme ?? null]);
  let empreinte = DEPART_FNV;
  for (let i = 0; i < texte.length; i++) empreinte = Math.imul(empreinte ^ texte.charCodeAt(i), FACTEUR_FNV) >>> 0;
  return empreinte.toString(BASE_DE_L_EMPREINTE);
}

// L'empreinte de `machine` pour un coup : `jouee`, ses reglages a cette phase de la partie ; `phases`, le texte de l'ajout Pc.
const empreinteDeLaReflexion = (machine, jouee, phases) =>
  empreinteDeLaMachine({ niveau: jouee.niveau, version: jouee.version, elagage: jouee.elagage, poids: poidsDesOuvertures(jouee.poids) + phases, reflexionMax: machine.reflexionMax, reflexionCalme: machine.reflexionCalme });

function cleDeLOuverture(empreinte, position, camp) {
  const { positionReference, campsInverses } = positionCanonique(position);
  return `${empreinte} ${positionReference} ${(camp === 'noir') !== campsInverses ? 1 : 2}`;
}

const ouverturePourLaMemoire = (position, { texte, profondeur, evaluation }) => `${permuterCoupNacre(texte, positionCanonique(position).indexPermutation)} ${profondeur} ${Math.round(evaluation)}`;

// { texte, profondeur, evaluation }, dans l'orientation de `position`, ou null.
function coupDeLaMemoire(memoire, empreinte, position, camp) {
  const garde = memoire[cleDeLOuverture(empreinte, position, camp)];
  if (!garde) return null;
  const [coup, profondeur, evaluation] = garde.split(' ');
  if (!casesDuCoupNacre(coup)) return null;
  const texte = permuterCoupNacreInverse(coup, positionCanonique(position).indexPermutation);
  if (!lireCoupNacre(couleursDuPlateau(lirePosition(position).plateau), camp, texte)) return null;
  return { texte, profondeur: Number(profondeur), evaluation: Number(evaluation) };
}

// Pour Conseils, quand aucune partie n'est connue (saab, 2026-12-30 : « ajoute ») : `trouves`, [{ texte, dan, machine }], le coup de
// la machine de chaque Dan depuis `etat`. Le Dan le plus fort d'abord (saab, 2026-12-30 : « en Dan c'est plus court », « les classer en
// décroissant »). Meme forme qu'un conseil sans resultat (moteur/next-move.js, conseilsSansResultat) : `jouees`, combien
// de machines. Deux coups symetriques menent a la meme position de reference : un seul conseil.
function conseilsDesMachines(etat, trouves) {
  const conseils = new Map();
  for (const { texte, dan, machine } of [...trouves].sort((a, b) => b.dan - a.dan)) {
    const apres = appliquerCoup(etat, lireCoupNacre(couleursDuPlateau(etat.plateau), etat.joueurAuTrait, texte)).etat;
    const cle = positionCanonique(ecrirePosition(apres)).positionReference;
    if (!conseils.has(cle)) conseils.set(cle, { coup: texte, jouees: 0, victoires: 0, defaites: 0, nulles: 0, dans: [], machines: [] });
    const conseil = conseils.get(cle);
    conseil.jouees++;
    conseil.dans.push(dan);
    conseil.machines.push(machine);
  }
  return [...conseils.values()];
}

function garderLOuverture(memoire, cle, ouverture) {
  const gardees = Object.entries(memoire).filter(([autre]) => autre !== cle);
  return Object.fromEntries([...gardees, [cle, ouverture]].slice(-OUVERTURES_GARDEES));
}

// Le livre en texte : les empreintes en 1re ligne, puis une ligne par position et par camp, « position camp|rang coup profondeur
// evaluation|… » — les niveaux partagent leurs positions, qui font l'essentiel de la place.
function ecrireLeLivreDesNiveaux(memoire) {
  const empreintes = [];
  const lignes = new Map();
  for (const [cle, ouverture] of Object.entries(memoire)) {
    const [empreinte, ...position] = cle.split(' ');
    if (!empreintes.includes(empreinte)) empreintes.push(empreinte);
    const debut = position.join(' ');
    if (!lignes.has(debut)) lignes.set(debut, []);
    lignes.get(debut).push(`${empreintes.indexOf(empreinte)} ${ouverture}`);
  }
  return [empreintes.join(' '), ...[...lignes].map(([debut, ouvertures]) => [debut, ...ouvertures].join('|'))].join('\n');
}

function lireLeLivreDesNiveaux(texte) {
  const [tete, ...lignes] = texte.split('\n');
  const empreintes = tete.split(' ');
  const memoire = {};
  for (const ligne of lignes) {
    const [debut, ...ouvertures] = ligne.split('|');
    for (const ouverture of ouvertures) {
      const espace = ouverture.indexOf(' ');
      memoire[`${empreintes[Number(ouverture.slice(0, espace))]} ${debut}`] = ouverture.slice(espace + 1);
    }
  }
  return memoire;
}
