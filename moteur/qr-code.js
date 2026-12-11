// Le QR code d'un lien (saab, 2026-12-11 : « avec le QR chaque joueur vient chez l'organisateur qui choisi la table
// donnant le QR de cette table pour ce joueur, ce qui permet de controler directement que c'est bon »). Le lien ouvre
// KAAH, que l'appareil photo de n'importe quel telephone sait lire : pas de scanner a ecrire. Norme ISO 18004, mode
// octets, correction L (la plus faible : le QR reste petit, il se lit sur un ecran), versions 1 a 15.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : aucune dependance.

// Les blocs de correction L de chaque version : [[nombre de blocs, octets de donnees par bloc], ...] et la correction
// par bloc (norme, table 9).
const BLOCS_QR_NIVEAU_L = [
  null,
  { blocs: [[1, 19]], correction: 7 },
  { blocs: [[1, 34]], correction: 10 },
  { blocs: [[1, 55]], correction: 15 },
  { blocs: [[1, 80]], correction: 20 },
  { blocs: [[1, 108]], correction: 26 },
  { blocs: [[2, 68]], correction: 18 },
  { blocs: [[2, 78]], correction: 20 },
  { blocs: [[2, 97]], correction: 24 },
  { blocs: [[2, 116]], correction: 30 },
  { blocs: [[2, 68], [2, 69]], correction: 18 },
  { blocs: [[4, 81]], correction: 20 },
  { blocs: [[2, 92], [2, 93]], correction: 24 },
  { blocs: [[4, 107]], correction: 26 },
  { blocs: [[3, 115], [1, 116]], correction: 30 },
  { blocs: [[5, 87], [1, 88]], correction: 22 },
];
const VERSION_QR_MAX = BLOCS_QR_NIVEAU_L.length - 1;
// Les centres des motifs d'alignement (norme, annexe E).
const ALIGNEMENTS_QR = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54], [6, 32, 58], [6, 34, 62], [6, 26, 46, 66], [6, 26, 48, 70]];
const MODE_OCTETS_QR = 0b0100;
const BITS_DU_MODE_QR = 4;
const BITS_DU_NIVEAU_L = 0b01;
const POLYNOME_DU_FORMAT = 0x537;
const MASQUE_DU_FORMAT = 0x5412;
const POLYNOME_DE_LA_VERSION = 0x1f25;
const OCTETS_DE_REMPLISSAGE = [0xec, 0x11];
const POLYNOME_DU_CORPS = 0x11d; // GF(256) de la norme
const VERSION_AVEC_INFORMATION = 7;

const octetsDeDonnees = (version) => BLOCS_QR_NIVEAU_L[version].blocs.reduce((total, [nombre, taille]) => total + nombre * taille, 0);
const bitsDuCompte = (version) => (version < 10 ? 8 : 16);
const coteDuQr = (version) => 17 + 4 * version;

function versionPourOctets(nombre) {
  for (let version = 1; version <= VERSION_QR_MAX; version += 1) {
    if (octetsDeDonnees(version) * 8 >= BITS_DU_MODE_QR + bitsDuCompte(version) + nombre * 8) return version;
  }
  return null;
}

// Produit dans GF(256).
function multiplierQr(a, b) {
  let produit = 0;
  for (let bit = 7; bit >= 0; bit -= 1) {
    produit = (produit << 1) ^ ((produit >>> 7) * POLYNOME_DU_CORPS);
    produit ^= ((b >>> bit) & 1) * a;
  }
  return produit;
}

// Les `nombre` octets de correction Reed-Solomon de `donnees`.
function codesDeCorrection(donnees, nombre) {
  const generateur = new Array(nombre).fill(0);
  generateur[nombre - 1] = 1;
  let racine = 1;
  for (let i = 0; i < nombre; i += 1) {
    for (let j = 0; j < nombre; j += 1) {
      generateur[j] = multiplierQr(generateur[j], racine) ^ (generateur[j + 1] ?? 0);
    }
    racine = multiplierQr(racine, 2);
  }
  const reste = new Array(nombre).fill(0);
  for (const octet of donnees) {
    const facteur = octet ^ reste.shift();
    reste.push(0);
    generateur.forEach((coefficient, i) => (reste[i] ^= multiplierQr(coefficient, facteur)));
  }
  return reste;
}

function avecLeReste(valeur, bitsDuReste, polynome) {
  let reste = valeur;
  for (let i = 0; i < bitsDuReste; i += 1) reste = (reste << 1) ^ ((reste >>> (bitsDuReste - 1)) * polynome);
  return (valeur << bitsDuReste) | reste;
}
const bitsDuFormat = (masque) => avecLeReste((BITS_DU_NIVEAU_L << 3) | masque, 10, POLYNOME_DU_FORMAT) ^ MASQUE_DU_FORMAT;
const bitsDeLaVersion = (version) => avecLeReste(version, 12, POLYNOME_DE_LA_VERSION);

// Les octets a placer : mode, compte, donnees, fin, remplissage ; puis blocs et corrections entrelaces.
function octetsAPlacer(octets, version) {
  const bits = [];
  const ajouter = (valeur, longueur) => {
    for (let bit = longueur - 1; bit >= 0; bit -= 1) bits.push((valeur >>> bit) & 1);
  };
  ajouter(MODE_OCTETS_QR, BITS_DU_MODE_QR);
  ajouter(octets.length, bitsDuCompte(version));
  octets.forEach((octet) => ajouter(octet, 8));
  const capacite = octetsDeDonnees(version) * 8;
  ajouter(0, Math.min(4, capacite - bits.length));
  ajouter(0, (8 - (bits.length % 8)) % 8);
  const donnees = [];
  for (let i = 0; i < bits.length; i += 8) donnees.push(bits.slice(i, i + 8).reduce((octet, bit) => (octet << 1) | bit, 0));
  for (let i = 0; donnees.length < capacite / 8; i += 1) donnees.push(OCTETS_DE_REMPLISSAGE[i % 2]);
  const { blocs, correction } = BLOCS_QR_NIVEAU_L[version];
  const morceaux = [];
  let debut = 0;
  for (const [nombre, taille] of blocs) {
    for (let i = 0; i < nombre; i += 1, debut += taille) morceaux.push(donnees.slice(debut, debut + taille));
  }
  const corrections = morceaux.map((morceau) => codesDeCorrection(morceau, correction));
  const entrelaces = [];
  const plusLong = Math.max(...morceaux.map((morceau) => morceau.length));
  for (let i = 0; i < plusLong; i += 1) morceaux.forEach((morceau) => i < morceau.length && entrelaces.push(morceau[i]));
  for (let i = 0; i < correction; i += 1) corrections.forEach((code) => entrelaces.push(code[i]));
  return entrelaces;
}
