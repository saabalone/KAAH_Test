// Geometrie du plateau hexagonal d'Abalone.
// Une case se repere par deux nombres (q, r), les coordonnees axiales : comme
// une latitude et une longitude, mais sur une grille hexagonale.
// Aucun acces au DOM ici : ce fichier ne sait rien de l'affichage.
//
// Pas d'import ni d'export : ce fichier se charge comme un script classique
// (<script src="...">), pour que index.html s'ouvre par simple double-clic,
// sans serveur — voir CLAUDE.md, "pourquoi pas de modules ES ici".

// Le plateau d'Abalone s'etend sur 4 cases depuis le centre (e5), dans les 6
// directions de la grille hexagonale. C'est ce rayon qui donne les 61 cases
// et qui fixe les lettres et chiffres de la notation officielle. Les machines,
// le rendu en relief et les tables qu'ils calculent au chargement ne
// connaissent que ce plateau-la.
const RAYON_PLATEAU = 4;

const NOMBRE_DE_CASES = 61;

// La forme du plateau en cours (saab, 2026-11-29, phase 37 : le Grand Abalone,
// « un abalonier de 6x6 avec 21 billes par camp et 10 billes à éjecter, on peut
// déplacer jusqu'à 4 billes »). Une seule forme a la fois, reglee au lancement
// d'une partie (choix de saab : « plateau en cours » plutot que la forme passee
// a chaque fonction). Regle du Grand Abalone : Noir joue 1 coup au premier
// tour, puis chaque camp joue 2 coups.
// `nom` : celui que les fichiers de KAAH ecrivent (champ Plateau, jamais pour
// Abalone : un fichier d'Abalone reste celui de KAAWA).
const FORME_ABALONE = { nom: 'Abalone', rayon: RAYON_PLATEAU, billesParCamp: 14, billesMaxParCoup: 3, ejectionsPourGagner: 6, coupsParTour: 1, coupsAuPremierTour: 1 };
const FORME_GRAND_ABALONE = { nom: 'Grand Abalone', rayon: 5, billesParCamp: 21, billesMaxParCoup: 4, ejectionsPourGagner: 10, coupsParTour: 2, coupsAuPremierTour: 1 };
let formeEnCours = FORME_ABALONE;

function choisirFormeDuPlateau(forme) {
  formeEnCours = forme;
}
function formeDuPlateau() {
  return formeEnCours;
}

// La forme d'une partie dont Noir joue coups coups a son premier tour (saab, 2026-11-30 : « ok pour 1 » — 1 depuis le
// depart d'une variante GA, 2 depuis toute autre position) : la meme forme si c'est son nombre habituel (ou s'il n'est pas
// donne), sinon une copie. Les tours, les camps et la sequence (moteur/arbre.js, copie-sequence.js) suivent d'eux-memes.
function formeAvecLePremierTour(forme, coups) {
  return Number.isInteger(coups) && coups !== forme.coupsAuPremierTour ? { ...forme, coupsAuPremierTour: coups } : forme;
}

// La forme qui porte ce nom ; Abalone pour tout autre nom, ou aucun.
function formeNommee(nom) {
  return [FORME_ABALONE, FORME_GRAND_ABALONE].find((forme) => forme.nom === nom) ?? FORME_ABALONE;
}

// Le temps de `faire` seulement, une autre forme : un apercu, un fichier relu
// dans une liste, sans changer le plateau de la partie en cours.
function avecLaForme(forme, faire) {
  const formeDeLaPartie = formeEnCours;
  formeEnCours = forme;
  try {
    return faire();
  } finally {
    formeEnCours = formeDeLaPartie;
  }
}

// Les 6 directions possibles sur une grille hexagonale, dans l'ordre utilise
// par KAAWA (HEX_DIRECTIONS, kaa_constants_ClO_Co.py).
const DIRECTIONS = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
];

// Une case est valide si elle reste dans le losange -RAYON..+RAYON sur q et
// r, ET assez proche du centre sur la troisieme diagonale (q + r) : c'est
// cette troisieme condition qui coupe les coins du losange pour donner la
// forme hexagonale du plateau.
function estCaseValide(q, r) {
  const rayon = formeEnCours.rayon;
  return Math.abs(q) <= rayon && Math.abs(r) <= rayon && Math.abs(q + r) <= rayon;
}

// Renvoie les cases du plateau (61 en Abalone), dans un ordre stable (q
// croissant, puis r croissant).
function casesDuPlateau() {
  const rayon = formeEnCours.rayon;
  const cases = [];
  for (let q = -rayon; q <= rayon; q++) {
    for (let r = -rayon; r <= rayon; r++) {
      if (estCaseValide(q, r)) cases.push({ q, r });
    }
  }
  return cases;
}

// Renvoie les cases voisines valides d'une case du plateau : 6 au centre,
// 3 dans un coin, 4 sur un bord.
function voisins(q, r) {
  return DIRECTIONS
    .map((direction) => ({ q: q + direction.q, r: r + direction.r }))
    .filter((voisin) => estCaseValide(voisin.q, voisin.r));
}

// Notation officielle Abalone : une lettre de colonne (a..i) suivie d'un
// chiffre de ligne (1..9), ex. e5 = le centre.
// Regle observee dans KAAWA (table ABALONE_NOTATION, kaa_constants_ClO_Co.py) :
// la lettre depend de r et le chiffre depend de q, tous deux decales du
// rayon du plateau pour que la notation reste toujours positive.
// Au Grand Abalone, les lettres vont jusqu'a k et les rangees jusqu'a 11 :
// une rangee s'ecrit alors en 1 ou 2 chiffres, jamais avec un 0 en tete.
const CODE_LETTRE_A = 'a'.charCodeAt(0);
const NOTATION_VALIDE = /^[a-k](?:[1-9]|1[01])$/;

// Isolees de versNotation (au lieu d'y rester en ligne) : casesBordDuPlateau
// (plus bas) a besoin exactement de la meme regle "lettre depuis r" / "chiffre
// depuis q" — CLAUDE.md, une regle n'est jamais ecrite a deux endroits.
function lettreDeRangee(r) {
  return String.fromCharCode(CODE_LETTRE_A + (formeEnCours.rayon - r));
}
function chiffreDeColonne(q) {
  return String(q + formeEnCours.rayon + 1);
}

function versNotation(q, r) {
  if (!estCaseValide(q, r)) return null;
  return `${lettreDeRangee(r)}${chiffreDeColonne(q)}`;
}

function depuisNotation(notation) {
  if (!NOTATION_VALIDE.test(notation)) return null;
  const rayon = formeEnCours.rayon;
  const r = rayon - (notation.charCodeAt(0) - CODE_LETTRE_A);
  const q = Number(notation.slice(1)) - rayon - 1;
  // Le format peut etre syntaxiquement valide (ex. 'a6') sans designer une
  // case reelle du plateau : en Abalone, la colonne 'a' ne va que jusqu'a 'a5'.
  return estCaseValide(q, r) ? { q, r } : null;
}

// Case voisine d'une notation, dans une direction donnee (un element de
// DIRECTIONS), ou null si elle sort du plateau. Utilisee par regles.js et
// partie.js : pure geometrie, aucune regle du jeu ici.
function caseDansLaDirection(notation, direction) {
  const { q, r } = depuisNotation(notation);
  const q2 = q + direction.q;
  const r2 = r + direction.r;
  return estCaseValide(q2, r2) ? versNotation(q2, r2) : null;
}

// Premiere colonne (q le plus petit) d'une rangee r, derniere rangee (r le
// plus grand) d'une colonne q : les memes bornes que estCaseValide, isolees
// ici parce que casesBordDuPlateau (juste apres) et elle en ont besoin
// toutes les deux.
function premiereColonneDeRangee(r) {
  return Math.max(-formeEnCours.rayon, -formeEnCours.rayon - r);
}
function derniereRangeeDeColonne(q) {
  return Math.min(formeEnCours.rayon, formeEnCours.rayon - q);
}

// Position des 18 "cases" fictives de la bordure du plateau (phase 19bis) :
// les lettres a-i, une par rangee, sur le cote GAUCHE ; les chiffres 1-9, un
// par colonne, sur le cote BAS (et bas-droit, ou les rangees se raccourcissent).
// JAMAIS de vraies cases (estCaseValide les rejette toutes, voir le test) :
// juste des positions, calculees avec LA MEME fonction que les vraies cases
// (rendu/plateau-svg.js, positionEcran) pour l'affichage permanent des
// coordonnees autour du plateau (PLAN.md, phase 19bis).
//
// Reproduit KAAWA (kaa_constants_ClO_Co.py, SIDE_NOTATION_COORDS) : une
// lettre se place une case a GAUCHE de la premiere case reelle de sa rangee
// (meme r, q-1) ; un chiffre se place une case en-dessous de la case reelle
// la plus BASSE de sa colonne (meme q, r+1). Verifie point par point contre
// cette vraie table dans tests/plateau.test.js — aucune lettre ni aucun
// chiffre des DEUX autres cotes (droit, haut) : KAAWA n'en affiche pas non
// plus, la notation d'une case se lit deja entierement depuis la gauche et
// le bas.
function casesBordDuPlateau() {
  const bord = [];
  const rayon = formeEnCours.rayon;
  for (let r = -rayon; r <= rayon; r++) {
    bord.push({ q: premiereColonneDeRangee(r) - 1, r, texte: lettreDeRangee(r) });
  }
  for (let q = -rayon; q <= rayon; q++) {
    bord.push({ q, r: derniereRangeeDeColonne(q) + 1, texte: chiffreDeColonne(q) });
  }
  return bord;
}
