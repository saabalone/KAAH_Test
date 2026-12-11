// La matrice d'un QR code (suite de moteur/qr-code.js, decoupe a 200 lignes) : les motifs fixes, les donnees en
// zigzag, le meilleur des 8 masques, les informations de format et de version. Norme ISO 18004.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : versionPourOctets, octetsAPlacer, bitsDuFormat, bitsDeLaVersion,
// coteDuQr, ALIGNEMENTS_QR, VERSION_AVEC_INFORMATION (moteur/qr-code.js) viennent du fichier charge avant.

const MASQUES_QR = [
  (x, y) => (x + y) % 2 === 0,
  (x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

function motifsFixes(version) {
  const cote = coteDuQr(version);
  const modules = Array.from({ length: cote }, () => new Array(cote).fill(false));
  const fixe = Array.from({ length: cote }, () => new Array(cote).fill(false));
  const poser = (y, x, noir) => {
    if (y < 0 || x < 0 || y >= cote || x >= cote) return;
    modules[y][x] = noir;
    fixe[y][x] = true;
  };
  for (let i = 0; i < cote; i += 1) {
    poser(6, i, i % 2 === 0);
    poser(i, 6, i % 2 === 0);
  }
  for (const [cy, cx] of [[3, 3], [3, cote - 4], [cote - 4, 3]]) {
    for (let dy = -4; dy <= 4; dy += 1) {
      for (let dx = -4; dx <= 4; dx += 1) {
        const distance = Math.max(Math.abs(dx), Math.abs(dy));
        poser(cy + dy, cx + dx, distance !== 2 && distance !== 4);
      }
    }
  }
  const centres = ALIGNEMENTS_QR[version];
  const dernier = centres.length - 1;
  centres.forEach((cy, i) =>
    centres.forEach((cx, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === dernier) || (i === dernier && j === 0)) return;
      for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) poser(cy + dy, cx + dx, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    })
  );
  // Les zones du format et de la version, reservees (ecrites a la fin).
  poserLeFormat(poser, cote, 0);
  if (version >= VERSION_AVEC_INFORMATION) poserLaVersion(poser, cote, version);
  return { modules, fixe, poser };
}

function poserLeFormat(poser, cote, masque) {
  const bits = bitsDuFormat(masque);
  const bit = (i) => ((bits >>> i) & 1) === 1;
  for (let i = 0; i <= 5; i += 1) poser(i, 8, bit(i));
  poser(7, 8, bit(6));
  poser(8, 8, bit(7));
  poser(8, 7, bit(8));
  for (let i = 9; i < 15; i += 1) poser(8, 14 - i, bit(i));
  for (let i = 0; i < 8; i += 1) poser(8, cote - 1 - i, bit(i));
  for (let i = 8; i < 15; i += 1) poser(cote - 15 + i, 8, bit(i));
  poser(cote - 8, 8, true);
}

function poserLaVersion(poser, cote, version) {
  const bits = bitsDeLaVersion(version);
  for (let i = 0; i < 18; i += 1) {
    const noir = ((bits >>> i) & 1) === 1;
    const a = cote - 11 + (i % 3);
    const b = Math.floor(i / 3);
    poser(b, a, noir);
    poser(a, b, noir);
  }
}

// Les octets en zigzag, deux colonnes a la fois, de droite a gauche.
function placerLesOctets(modules, fixe, octets) {
  const cote = modules.length;
  let i = 0;
  for (let droite = cote - 1; droite >= 1; droite -= 2) {
    if (droite === 6) droite = 5;
    for (let vertical = 0; vertical < cote; vertical += 1) {
      for (let j = 0; j < 2; j += 1) {
        const x = droite - j;
        const y = ((droite + 1) & 2) === 0 ? cote - 1 - vertical : vertical;
        if (fixe[y][x] || i >= octets.length * 8) continue;
        modules[y][x] = ((octets[i >>> 3] >>> (7 - (i & 7))) & 1) === 1;
        i += 1;
      }
    }
  }
}

// La penalite d'un masque, simplifiee (suites de 5 et plus, carres 2x2, equilibre) : elle ne fait que choisir le plus
// lisible des 8, tous etant justes.
function penalite(modules) {
  const cote = modules.length;
  let total = 0;
  const suites = (lire) => {
    for (let a = 0; a < cote; a += 1) {
      let longueur = 1;
      for (let b = 1; b <= cote; b += 1) {
        if (b < cote && lire(a, b) === lire(a, b - 1)) longueur += 1;
        else {
          if (longueur >= 5) total += longueur - 2;
          longueur = 1;
        }
      }
    }
  };
  suites((a, b) => modules[a][b]);
  suites((a, b) => modules[b][a]);
  let noirs = 0;
  for (let y = 0; y < cote; y += 1) {
    for (let x = 0; x < cote; x += 1) {
      if (modules[y][x]) noirs += 1;
      if (y + 1 < cote && x + 1 < cote && modules[y][x] === modules[y][x + 1] && modules[y][x] === modules[y + 1][x] && modules[y][x] === modules[y + 1][x + 1]) total += 3;
    }
  }
  return total + Math.floor(Math.abs(noirs * 20 - cote * cote * 10) / (cote * cote)) * 10;
}

// La matrice (true : noir) des octets d'un lien ; null s'ils ne tiennent pas en version 15.
function matriceDuQrCode(octets) {
  const version = versionPourOctets(octets.length);
  if (!version) return null;
  const aPlacer = octetsAPlacer(octets, version);
  let meilleure = null;
  MASQUES_QR.forEach((masque, numero) => {
    const { modules, fixe, poser } = motifsFixes(version);
    placerLesOctets(modules, fixe, aPlacer);
    for (let y = 0; y < modules.length; y += 1) for (let x = 0; x < modules.length; x += 1) if (!fixe[y][x] && masque(x, y)) modules[y][x] = !modules[y][x];
    poserLeFormat(poser, modules.length, numero);
    const score = penalite(modules);
    if (!meilleure || score < meilleure.score) meilleure = { modules, score };
  });
  return meilleure.modules;
}
