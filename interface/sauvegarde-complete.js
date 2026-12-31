// La SAUVEGARDE COMPLETE dans Reglages (saab, 2026-10-09 : « comment faire qd on
// change d'appareil pour ne pas perdre toutes nos données ? ») : Exporter tout
// telecharge un fichier KAAH_sauvegarde_<date>.json ; sur l'autre appareil,
// Importer tout le relit (moteur/sauvegarde-complete.js), remplace les donnees de
// KAAH de cet appareil, puis recharge la page.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : sauvegardeComplete,
// lireSauvegardeComplete, estUneSauvegardeDesCeintures, stockageAvecLaPartie, PREFIXE_DES_DONNEES_KAAH (moteur/sauvegarde-complete.js),
// telechargerTexte, demarrerImportation (interface/fichiers.js), formaterDateKAAWA, obtenirIdPartieActive,
// CLE_MES_PARTIES (interface/sauvegarde.js) viennent d'autres fichiers du jeu, appeles seulement a l'usage.

function lireToutLeStockage() {
  const stockage = {};
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const cle = window.localStorage.key(i);
      stockage[cle] = window.localStorage.getItem(cle);
    }
  } catch {
    // stockage indisponible : un fichier vide
  }
  return stockage;
}

// `elements` : { exporter, importer, note } ; `confirmer(message, action)` : la
// boite verte habituelle ; `recharger` : demarrerRechargement (index.html).
function demarrerSauvegardeComplete(elements, confirmer, recharger) {
  for (const element of elements.ouTrouverLesFichiers) element.textContent = OU_TROUVER_LES_FICHIERS_EXPORTES;
  elements.exportAutomatique.checked = exportAutomatiqueActif();
  elements.exportAutomatique.addEventListener('change', () => definirExportAutomatique(elements.exportAutomatique.checked));
  elements.exporter.addEventListener('click', async () => {
    const date = formaterDateKAAWA(new Date());
    const fichier = sauvegardeComplete(lireToutLeStockage(), date);
    if (!(await telechargerTexte(JSON.stringify(fichier), `KAAH_sauvegarde_${date}.json`, 'application/json', SOUS_DOSSIERS_DES_EXPORTS.sauvegardes))) return;
    elements.note.textContent = `${Object.keys(fichier.donnees).length} sortes de données exportées dans KAAH_sauvegarde_${date}.json. Copiez ce fichier sur l’autre appareil (câble, mail, cloud…), puis Importer tout.`;
  });
  elements.importer.addEventListener('click', () => {
    demarrerImportation(
      (brut) => {
        const donnees = lireSauvegardeComplete(brut);
        if (!donnees) {
          elements.note.textContent = estUneSauvegardeDesCeintures(brut) ? 'Ce fichier ne contient que des ceintures : touchez « Importer les ceintures ».' : 'Ce fichier n’est pas une sauvegarde complète de KAAH.';
          return;
        }
        confirmer(`Remplacer toutes les données de KAAH de cet appareil par celles du fichier (${brut.date ?? 'date inconnue'}) ?`, () => {
          try {
            const anciennes = Object.keys(lireToutLeStockage()).filter((cle) => cle.startsWith(PREFIXE_DES_DONNEES_KAAH));
            for (const cle of anciennes) window.localStorage.removeItem(cle);
            for (const [cle, valeur] of Object.entries(donnees)) window.localStorage.setItem(cle, valeur);
          } catch {
            elements.note.textContent = 'Le navigateur refuse d’enregistrer (stockage plein ou bloqué).';
            return;
          }
          recharger();
        });
      },
      (message) => (elements.note.textContent = message)
    );
  });
}

// Ou retrouver un fichier exporte (saab, 2026-10-31 : « Indiquer où se trouve les fichiers exporter, pour les retrouver
// facilement ») : la page ne connait pas le dossier, c'est le navigateur qui le choisit — les Telechargements, d'habitude.
const OU_TROUVER_LES_FICHIERS_EXPORTES = "sur ordinateur, le dossier Téléchargements (ou celui choisi dans les réglages du navigateur) ; sur iPhone et iPad, l'app Fichiers, dossier Téléchargements (dans iCloud Drive ou Sur mon iPhone) ; sur Android, l'app Fichiers, dossier Téléchargements (Download).";

// L'EXPORT AUTOMATIQUE (saab, 2026-10-31 : « ajouter un btn coché par défaut pour exporter automatiquement les parties
// ou autres fichiers en mémoire qui sature le navigateur pour être sûr de ne rien perdre ; mettre une alerte qd ça se
// fait et indiquer qu'on peut décocher pour ne pas exporter automatiquement ») : une partie qui ne s'enregistre plus
// (index.html, actualiserEtatSauvegarde) fait telecharger ce que contient le stockage, elle comprise : le format
// d'« Exporter tout » (relu par Importer tout), sous un autre nom, KAAH_stockage_plein_<date> (saab : la case et le
// bouton « un peu confus, on ne sait pas bien la différence »).
// La case (Reglages > Sauvegarde complete), cochee au depart, est retenue sur cet appareil.
const CLE_EXPORT_AUTOMATIQUE = 'kaah-export-automatique';
const EXPORT_AUTOMATIQUE_DECOCHE = 'non';

function exportAutomatiqueActif() {
  try {
    return window.localStorage.getItem(CLE_EXPORT_AUTOMATIQUE) !== EXPORT_AUTOMATIQUE_DECOCHE;
  } catch {
    return true;
  }
}

function definirExportAutomatique(actif) {
  try {
    if (actif) window.localStorage.removeItem(CLE_EXPORT_AUTOMATIQUE);
    else window.localStorage.setItem(CLE_EXPORT_AUTOMATIQUE, EXPORT_AUTOMATIQUE_DECOCHE);
  } catch {
    // le choix vaut tant que la page reste ouverte
  }
}

// Tout KAAH, avec la partie en cours (`donnees`) a sa place dans Mes parties (moteur/sauvegarde-complete.js,
// stockageAvecLaPartie) : elle n'a pas pu s'y ecrire. Renvoie le nom du fichier telecharge.
function exporterToutAvecLaPartieEnCours(donnees) {
  const id = obtenirIdPartieActive() || `${Date.now()}-export`;
  return exporterLeStockagePlein(stockageAvecLaPartie(lireToutLeStockage(), CLE_MES_PARTIES, id, donnees));
}

// Le contenu du stockage plein dans son fichier ; renvoie son nom.
function exporterLeStockagePlein(stockage) {
  const date = formaterDateKAAWA(new Date());
  const nom = `KAAH_stockage_plein_${date}.json`;
  telechargerTexte(JSON.stringify(sauvegardeComplete(stockage, date)), nom, 'application/json', SOUS_DOSSIERS_DES_EXPORTS.sauvegardes, true);
  return nom;
}
