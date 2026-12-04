// Les JEUX DEJA VUS (saab, 2026-12-04 : « Il faudrait passer en orange le PZL qu'on affiche en mini plateau, et en violet qd vu
// (comme dans Revoir un fichier LabAl) ») : un PZL dont on a montre la position, dans la boite Puzzles (interface/puzzles.js) ou dans
// Ceintures × PZL et × Variantes (interface/entrainement-ceintures-jeux.js). Retenus sur cet appareil, par leur nom.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

const CLE_JEUX_VUS = 'kaah-jeux-vus';

function lireLesJeuxVus() {
  try {
    const noms = JSON.parse(window.localStorage.getItem(CLE_JEUX_VUS) ?? '[]');
    return Array.isArray(noms) ? noms : [];
  } catch {
    return [];
  }
}

function retenirLeJeuVu(nom) {
  const vus = lireLesJeuxVus();
  if (vus.includes(nom)) return;
  try {
    window.localStorage.setItem(CLE_JEUX_VUS, JSON.stringify([...vus, nom]));
  } catch {
    // Tant pis : il ne restera pas en violet.
  }
}

// `element` : le nom du jeu, dans sa liste. Orange : celui qu'on regarde ; violet : deja vu (styles.css).
function colorerLeJeu(element, nom, regarde, vus) {
  element.classList.toggle('jeu-regarde', nom === regarde);
  element.classList.toggle('jeu-vu', nom !== regarde && vus.includes(nom));
}
