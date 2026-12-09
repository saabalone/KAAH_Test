// Les PANNEAUX DE DROITE restent ouverts quand la partie se rouvre d'elle-meme (saab, 2026-12-09 : « Qd j'inverse camps ou
// plateau, les tableaux ouverts à droite se ferment ») : Tourner le plateau et Inverser les camps rechargent la page
// (index.html). Juste avant, on retient les boutons des panneaux ouverts (orange, .bouton-actif) ; au chargement suivant,
// on les touche de nouveau, une seule fois.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

const CLE_PANNEAUX_A_ROUVRIR = 'kaah_panneaux_a_rouvrir';
// Les boutons de la colonne d'icones qui ouvrent un panneau a droite.
const BOUTONS_DES_PANNEAUX_DE_DROITE = ['bouton-sequence', 'bouton-commentaires', 'bouton-conseils', 'bouton-solveur-position', 'bouton-occurrences', 'bouton-graphique'];

function retenirLesPanneauxOuverts() {
  const ouverts = BOUTONS_DES_PANNEAUX_DE_DROITE.filter((id) => document.getElementById(id)?.classList.contains('bouton-actif'));
  try {
    window.sessionStorage.setItem(CLE_PANNEAUX_A_ROUVRIR, JSON.stringify(ouverts));
  } catch {
    // Sans stockage : les panneaux se ferment, comme avant.
  }
}

// Apres le demarrage complet de la page (tous les panneaux branches).
function rouvrirLesPanneauxRetenus() {
  let ouverts = [];
  try {
    ouverts = JSON.parse(window.sessionStorage.getItem(CLE_PANNEAUX_A_ROUVRIR) ?? '[]');
    window.sessionStorage.removeItem(CLE_PANNEAUX_A_ROUVRIR);
  } catch {
    return;
  }
  for (const id of ouverts) {
    const bouton = document.getElementById(id);
    if (bouton && !bouton.classList.contains('bouton-actif')) bouton.click();
  }
}
