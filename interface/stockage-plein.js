// Le STOCKAGE PLEIN (saab, 2026-10-31 : « si on a exporté tout automatiquement, les fichiers devrait être vide sinon ça
// ne sert à rien ... il faut garder la partie en cours qu'on puisse la continuer sans avoir à la recharger ... c'est
// donc juste les fichiers des parties et réflexion qui sont encombrant ») : son contenu est telecharge, et cette boite
// propose de vider ce qui encombre — les plus anciennes de Mes parties, les recherches gardees, la Corbeille
// (moteur/sauvegarde-complete.js, videDuStockagePlein) ; le reste (reglages, profils, Entrainement, historique des
// joueurs) ne bouge pas. Tout se reprend par Importer (interface/import-parties.js). Un geste (Vider), pas un vidage
// tout seul : si le navigateur a bloque ou refuse le telechargement, rien n'est perdu.
// Deux occasions : la partie en cours ne s'enregistre plus, ou un profil d'Entrainement (saab, 2026-12-05 : « je dois
// sortir pour vider la corbeille et donc les modif seront à refaire » ; « exporter automatiquement ce qui est en trop et
// avertir dans quel fichier on peut les retrouver ») — celui-la s'enregistre tout seul apres Vider.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : videDuStockagePlein (moteur/sauvegarde-complete.js),
// lireToutLeStockage, exporterLeStockagePlein, OU_TROUVER_LES_FICHIERS_EXPORTES (interface/sauvegarde-complete.js),
// CLE_MES_PARTIES, obtenirIdPartieActive, taillesDuStockage (interface/sauvegarde.js), placeParZone, texteDeLaPlace
// (moteur/place-stockage.js), CLE_ARCHIVE_RECHERCHES (interface/stockage-recherches.js), CLE_CORBEILLE,
// actualiserBoutonsCorbeille (interface/corbeille.js) viennent d'autres fichiers du jeu, appeles seulement a l'usage.

// `elements` : { dialogue, texte, vider, plusTard } ; `apresLeVidage()` : la partie en cours se reenregistre, la jauge
// suit. Renvoie { proposerPourLaPartie(fichier), proposerPourUnProfil({ reessayer, renoncer }) }.
function demarrerStockagePlein(elements, apresLeVidage) {
  let demande = null; // { reessayer, renoncer } du profil qui attend, ou null
  let dernierExport = { contenu: null, fichier: null }; // le meme contenu ne se telecharge pas deux fois

  const ceQuiPart = () => videDuStockagePlein(lireToutLeStockage(), CLE_MES_PARTIES, obtenirIdPartieActive(), [CLE_ARCHIVE_RECHERCHES, CLE_CORBEILLE]);

  elements.plusTard.addEventListener('click', () => elements.dialogue.close());
  // Pas maintenant, Echap ou un clic a cote : le profil n'est pas enregistre.
  elements.dialogue.addEventListener('close', () => {
    const enAttente = demande;
    demande = null;
    enAttente?.renoncer();
  });
  elements.vider.addEventListener('click', () => {
    const enAttente = demande;
    demande = null;
    const { ecrire, retirer } = ceQuiPart();
    try {
      // Retirer d'abord : la place se libere avant d'ecrire Mes parties (plus petit qu'avant de toute facon).
      for (const cle of retirer) window.localStorage.removeItem(cle);
      for (const [cle, texte] of Object.entries(ecrire)) window.localStorage.setItem(cle, texte);
    } catch {
      // Le stockage refuse encore : le titre de la partie, ou le profil, le redira.
    }
    actualiserBoutonsCorbeille();
    elements.dialogue.close();
    apresLeVidage();
    enAttente?.reessayer();
  });

  function ouvrir(debut, fin) {
    const { partiesRetirees, partiesGardees } = ceQuiPart();
    const texte = [
      ...debut,
      `Vider enlève d'ici :\n– toute la Corbeille ;\n– les recherches gardées ;\n– les parties les plus anciennes de Mes parties : ${partiesRetirees}.`,
      `Restent ici : les dernières parties, celle en cours et celles en ligne pas finies (${partiesGardees}), vos réglages, vos profils, l'Entraînement et l'historique des joueurs.`,
      `Ensuite, que faire du fichier téléchargé ?\n– Le garder : déplacez-le où vous voulez (autre dossier, clé USB, cloud).\n– En reprendre des parties : Importer (colonne de gauche), choisissez ce fichier, cochez celles que vous voulez, et ce que vous voulez de sa Corbeille.\n– Le supprimer : quand vous n'avez plus rien à y reprendre.`,
      `N'utilisez pas « Importer tout » pour une partie : il remplacerait toutes vos données d'ici.`,
      ...fin,
    ].join('\n\n');
    elements.texte.textContent = traduire(texte) ?? texte;
    illustrerLesBoutonsCites(elements.texte); // interface/boutons-cites.js
    elements.dialogue.showModal();
  }
  const placePrise = () => texteDeLaPlace(placeParZone(taillesDuStockage()));

  // `fichier` : deja telecharge, la partie en cours dedans (interface/sauvegarde-complete.js).
  function proposerPourLaPartie(fichier) {
    ouvrir(
      [
        `Cette partie ne s'enregistrait plus : le stockage du navigateur est plein (${placePrise()}).`,
        `KAAH vient de télécharger ce qu'il contient, cette partie comprise, dans ${fichier} — ${OU_TROUVER_LES_FICHIERS_EXPORTES}`,
      ],
      [
        `Pas maintenant : rien n'est vidé, et la partie ne s'enregistre plus tant qu'il n'y a pas de place.`,
        `Pour ne plus rien télécharger tout seul : Réglages > Sauvegarde complète, décochez « Stockage plein : télécharger tout seul ce qu'il contient ».`,
      ]
    );
  }

  function proposerPourUnProfil({ reessayer, renoncer }) {
    const contenu = JSON.stringify(lireToutLeStockage());
    if (contenu !== dernierExport.contenu) dernierExport = { contenu, fichier: exporterLeStockagePlein(lireToutLeStockage()) };
    demande = { reessayer, renoncer };
    ouvrir(
      [
        `Le profil n'a pas pu s'enregistrer : le stockage du navigateur est plein (${placePrise()}).`,
        `Touchez Vider : KAAH fait de la place, puis enregistre le profil tout seul.`,
        `KAAH a téléchargé tout ce que contient le stockage dans ${dernierExport.fichier} — ${OU_TROUVER_LES_FICHIERS_EXPORTES}`,
      ],
      [`Pas maintenant : rien n'est vidé, et le profil n'est pas enregistré. Des retouches en orange restent dans le tableau, et une copie se télécharge (KAA_entrainement_secours_…json) : « Importer un profil » la reprend.`]
    );
  }

  return { proposerPourLaPartie, proposerPourUnProfil };
}
