// Les ouvertures que les machines de cet appareil ont deja cherchees (moteur/memoire-ouvertures.js), avec le livre livre avec KAAH
// (donnees/kaa-livre-niveaux.js) : la meme machine y rejoue aussitot le meme coup. Le bouton de Reglages > Sauvegarde complete les
// exporte : generer-livre-niveaux.js les ajoute au livre de la version suivante (saab, 2026-12-26 : « qd on publie on ajoute mes coups,
// et si un testeur m'envoie les siens on les ajoute »).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : telechargerTexte (interface/fichiers.js), formaterDateKAAWA (moteur/sauvegarde-
// partie.js), SOUS_DOSSIERS_DES_EXPORTS (interface/dossier-exports.js) ne servent qu'une fois la page chargee.

const CLE_OUVERTURES_RETENUES = 'kaah-ouvertures-ia';
// Plus vite trouve, un coup ne prend pas de place dans l'appareil.
const DUREE_QUI_MERITE_D_ETRE_RETENUE_S = 1;
let livreDesNiveaux = null; // lu une fois, au premier coup d'une machine qui s'en sert

function lireLesOuverturesRetenues() {
  try {
    return JSON.parse(window.localStorage.getItem(CLE_OUVERTURES_RETENUES) ?? '{}');
  } catch {
    return {};
  }
}

// Le livre d'abord : le meme pour tous. Il se charge a part (FICHIERS_SECONDAIRES, service-worker.js) : s'il n'est pas arrive, la
// machine cherche, sans erreur.
function coupDejaCherche(empreinte, position, camp) {
  livreDesNiveaux ??= lireLeLivreDesNiveaux(typeof KAA_LIVRE_NIVEAUX === 'undefined' ? '' : KAA_LIVRE_NIVEAUX);
  return coupDeLaMemoire(livreDesNiveaux, empreinte, position, camp) ?? coupDeLaMemoire(lireLesOuverturesRetenues(), empreinte, position, camp);
}

// `trouve` : { texte, profondeur, evaluation }.
function retenirLOuverture(empreinte, position, camp, trouve, dureeS) {
  if (dureeS < DUREE_QUI_MERITE_D_ETRE_RETENUE_S) return;
  try {
    window.localStorage.setItem(CLE_OUVERTURES_RETENUES, JSON.stringify(garderLOuverture(lireLesOuverturesRetenues(), cleDeLOuverture(empreinte, position, camp), ouverturePourLaMemoire(position, trouve))));
  } catch {
    // Stockage refuse ou plein : elle cherchera de nouveau.
  }
}

function demarrerExportDesOuvertures(bouton, note) {
  bouton.addEventListener('click', async () => {
    const ouvertures = lireLesOuverturesRetenues();
    const nombre = Object.keys(ouvertures).length;
    if (nombre === 0) {
      note.textContent = 'Aucune ouverture à exporter : les machines de niveau 6 et plus n’ont encore rien retenu ici.';
      return;
    }
    const nom = `KAAH_ouvertures_IA_${formaterDateKAAWA(new Date())}.json`;
    if (!(await telechargerTexte(JSON.stringify({ type: CLE_OUVERTURES_RETENUES, ouvertures }), nom, 'application/json', SOUS_DOSSIERS_DES_EXPORTS.sauvegardes))) return;
    note.textContent = `${nombre} coups exportés dans ${nom}.`;
  });
}
