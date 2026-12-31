// « Exporter les ceintures » et « Importer les ceintures » (Reglages > Sauvegarde complete ; saab, 2026-12-30 : « importer mes ceintures d'un navigateur dans un autre
// navigateur ou j'avais déjà des ceintures ? », puis « oui ajoute ») : celles d'un fichier « Exporter les ceintures » (ou « Exporter tout ») s'ajoutent a celles d'ici
// (moteur/ceintures-reunies.js) ; ni les parties, ni les reglages, ni les profils ne changent. Le bilan est montre avant d'ecrire.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : sauvegardeDesCeintures, lireCeinturesDuFichier (moteur/sauvegarde-complete.js), reunirLesCeintures
// (moteur/ceintures-reunies.js), SANS_CEINTURE (moteur/entrainement-serie.js),
// ceintureDuGrade (moteur/entrainement.js), FORME_ABALONE, FORME_GRAND_ABALONE (moteur/plateau.js), avecLePlateauDeLEntrainement,
// cleEntrainementDuPlateau (interface/profils-entrainement.js), CLE_PARCOURS_ENTRAINEMENT, CLE_PROPOSITIONS_CEINTURE,
// lireStockageEntrainement (interface/entrainement-partie.js), CLE_HISTORIQUE_ENTRAINEMENT, JEUX_GARDES_PAR_JOUEUR
// (interface/entrainement-historique.js), retenirNomConnu (interface/noms-connus.js), demarrerImportation, telechargerTexte (interface/fichiers.js),
// lireToutLeStockage (interface/sauvegarde-complete.js), formaterDateKAAWA (moteur/sauvegarde-partie.js), SOUS_DOSSIERS_DES_EXPORTS
// (interface/dossier-exports.js), a l'usage.

const NOMS_DES_SORTES_DE_CEINTURES = { variantes: 'Variantes', pzl: 'PZL' };

const clesDesCeintures = (nomDuPlateau) =>
  avecLePlateauDeLEntrainement(nomDuPlateau, () => ({
    parcours: cleEntrainementDuPlateau(CLE_PARCOURS_ENTRAINEMENT),
    historiques: cleEntrainementDuPlateau(CLE_HISTORIQUE_ENTRAINEMENT),
    propositions: cleEntrainementDuPlateau(CLE_PROPOSITIONS_CEINTURE),
  }));

function objetDuTexte(texte) {
  try {
    return JSON.parse(texte ?? 'null') ?? {};
  } catch {
    return {};
  }
}

// Les ceintures des deux plateaux reunies : { ecrire: { cle: texte }, bilan: [... , plateau] }.
function ceinturesReuniesDuFichier(donnees) {
  const ecrire = {};
  const bilan = [];
  for (const { nom } of [FORME_ABALONE, FORME_GRAND_ABALONE]) {
    const cles = Object.entries(clesDesCeintures(nom));
    const ici = Object.fromEntries(cles.map(([quoi, cle]) => [quoi, lireStockageEntrainement(cle, {})]));
    const fichier = Object.fromEntries(cles.map(([quoi, cle]) => [quoi, objetDuTexte(donnees[cle])]));
    const reunies = reunirLesCeintures(ici, fichier, JEUX_GARDES_PAR_JOUEUR);
    for (const [quoi, cle] of cles) if (JSON.stringify(reunies[quoi]) !== JSON.stringify(ici[quoi])) ecrire[cle] = JSON.stringify(reunies[quoi]);
    bilan.push(...reunies.bilan.map((ligne) => ({ ...ligne, plateau: nom })));
  }
  return { ecrire, bilan };
}

const nomDuGradeReuni = (grade) => ceintureDuGrade(grade).nom;
const ligneDesDeuxCeintures = ({ joueur, plateau, sorte, ici, fichier, duFichier }) =>
  `– ${joueur}, ${plateau}, ${NOMS_DES_SORTES_DE_CEINTURES[sorte]} : ici ${nomDuGradeReuni(ici)}, fichier ${nomDuGradeReuni(fichier)} (${duFichier ? 'fichier pris' : 'ici gardé'})`;

// Tout ou rien : un stockage plein au milieu remet ce qui y etait.
function ecrireToutOuRien(ecrire) {
  const avant = Object.keys(ecrire).map((cle) => [cle, window.localStorage.getItem(cle)]);
  try {
    for (const [cle, texte] of Object.entries(ecrire)) window.localStorage.setItem(cle, texte);
    return true;
  } catch {
    for (const [cle] of avant) window.localStorage.removeItem(cle);
    for (const [cle, texte] of avant) if (texte !== null) window.localStorage.setItem(cle, texte);
    return false;
  }
}

function demarrerExportDesCeintures(bouton, note) {
  bouton.addEventListener('click', async () => {
    const cles = [FORME_ABALONE, FORME_GRAND_ABALONE].flatMap(({ nom }) => Object.values(clesDesCeintures(nom)));
    const date = formaterDateKAAWA(new Date());
    const fichier = sauvegardeDesCeintures(lireToutLeStockage(), cles, date);
    if (Object.keys(fichier.donnees).length === 0) {
      note.textContent = 'Aucune ceinture à exporter sur cet appareil.';
      return;
    }
    const nom = `KAAH_ceintures_${date}.json`;
    if (!(await telechargerTexte(JSON.stringify(fichier), nom, 'application/json', SOUS_DOSSIERS_DES_EXPORTS.sauvegardes))) return;
    note.textContent = `Ceintures exportées dans ${nom}. Dans l’autre navigateur ou appareil : Importer les ceintures.`;
  });
}

// `confirmer(message, action)` : la boite verte habituelle ; `recharger` : demarrerRechargement (index.html).
function demarrerImportDesCeintures(bouton, note, confirmer, recharger) {
  const importer = (brut) => {
    const donnees = lireCeinturesDuFichier(brut);
    if (!donnees) {
      note.textContent = 'Ce fichier ne contient pas de ceintures de KAAH.';
      return;
    }
    const { ecrire, bilan } = ceinturesReuniesDuFichier(donnees);
    if (bilan.length === 0) {
      note.textContent = 'Aucune ceinture dans ce fichier.';
      return;
    }
    // Un parcours commence sans ceinture encore, des deux cotes : rien a comparer (il est reuni quand meme).
    const avecUneCeinture = bilan.filter(({ ici, fichier }) => Math.max(ici ?? SANS_CEINTURE, fichier) > SANS_CEINTURE);
    confirmer(['Ajouter les ceintures du fichier à celles de cet appareil ?', ...avecUneCeinture.map(ligneDesDeuxCeintures), 'La plus avancée est gardée, et les historiques sont réunis.', 'Rien d’autre ne change.'].join('\n'), () => {
      if (!ecrireToutOuRien(ecrire)) {
        note.textContent = 'Le navigateur refuse d’enregistrer (stockage plein ou bloqué).';
        return;
      }
      for (const joueur of new Set(bilan.filter(({ ici }) => ici === null).map((ligne) => ligne.joueur))) retenirNomConnu(joueur);
      recharger();
    });
  };
  bouton.addEventListener('click', () => demarrerImportation(importer, (message) => (note.textContent = message)));
}
