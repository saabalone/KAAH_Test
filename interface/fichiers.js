// Telecharger/importer un fichier de partie au format JSON de KAAWA
// (Phase 12) — separe de interface/sauvegarde.js (le stockage local du
// navigateur) : ce fichier-ci ne touche qu'a de vrais fichiers, sur le
// disque de l'utilisateur.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : ecrireReglagesJSON
// (moteur/reglages.js), formaterDateKAAWA (interface/sauvegarde.js), SOUS_DOSSIERS_DES_EXPORTS, nomDeTelechargement
// (moteur/dossier-exports.js), enregistrerUnExport (interface/dossier-exports.js) ne servent qu'une fois la page chargee.

// Les trois facons d'exporter passent par enregistrerUnExport (interface/dossier-exports.js) : le dossier KAAH s'il est choisi, sinon
// les Telechargements. `sousDossier` : un de SOUS_DOSSIERS_DES_EXPORTS (moteur/dossier-exports.js), null : toujours les
// Telechargements ; `automatique` : personne n'a touche de bouton, donc aucune question. Renvoient la promesse de « exporté » : faux si
// on a ferme la question sans choisir.
function telechargerPartie(donnees, nomFichier, sousDossier = SOUS_DOSSIERS_DES_EXPORTS.parties) {
  return telechargerTexte(JSON.stringify(donnees), nomFichier.endsWith('.json') ? nomFichier : `${nomFichier}.json`, 'application/json', sousDossier);
}

// Format SPARSE de KAAWA (ecrireReglagesJSON, moteur/reglages.js). Nom EXACT demande par saab : `settings_kaah_<date KAAWA>`.
function telechargerReglages(reglages) {
  return telechargerTexte(ecrireReglagesJSON(reglages), `settings_kaah_${formaterDateKAAWA(new Date())}.json`, 'application/json', SOUS_DOSSIERS_DES_EXPORTS.reglages);
}

function telechargerTexte(texte, nomFichier, type, sousDossier, automatique = false) {
  return enregistrerUnExport({ texte, nom: nomFichier, type, sousDossier, automatique });
}

// Propose au navigateur de telecharger le fichier : le mecanisme standard du web (Blob + lien invisible).
function telechargerParLeNavigateur({ texte, nom, type }) {
  const url = URL.createObjectURL(new Blob([texte], { type }));
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = nomDeTelechargement(nom);
  // Attache puis detache le lien : certains navigateurs ne declenchent le
  // telechargement d'un lien QUE s'il fait partie du document au moment
  // du clic (constate avec la partie exportee par saab, qui ne se
  // rechargeait pas ensuite).
  document.body.appendChild(lien);
  lien.click();
  lien.remove();
  // Revoquer l'URL trop tot couperait le telechargement avant qu'il ait
  // fini de lire le Blob (le fichier telecharge se retrouverait vide ou
  // tronque) : un delai, meme court, laisse le temps au navigateur de le
  // demarrer pour de bon. C'est tres probablement ce qui a produit le
  // fichier illisible que saab a essaye de reimporter.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Ouvre le selecteur de fichier natif du navigateur (une balise <input>
// creee et detachee a chaque appel : certains navigateurs — dont Safari,
// la cible de reference de CLAUDE.md — n'ouvrent le vrai selecteur que si
// l'element est attache au document au moment du clic) et appelle
// `surFichierChoisi(donnees)` avec le JSON lu, ou `surErreur(message)` si
// le fichier n'est pas un JSON valide.
// Meme selecteur, pour des fichiers texte quelconques (saab, 2026-10-06 : la
// page des recherches 1er coup, seule ou avec sa partie) : `accept` comme
// l'attribut du meme nom ; `surFichiers([{ nom, texte }])`.
function choisirFichiersTexte(accept, multiple, surFichiers) {
  const entree = document.createElement('input');
  entree.type = 'file';
  entree.accept = accept;
  entree.multiple = multiple;
  entree.style.display = 'none';
  entree.addEventListener('change', () => {
    const fichiers = [...entree.files];
    entree.remove();
    if (fichiers.length === 0) return;
    Promise.all(fichiers.map((fichier) => fichier.text().then((texte) => ({ nom: fichier.name, texte })))).then(surFichiers);
  });
  document.body.appendChild(entree);
  entree.click();
}

function demarrerImportation(surFichierChoisi, surErreur) {
  const entree = document.createElement('input');
  entree.type = 'file';
  entree.accept = '.json,application/json';
  entree.style.display = 'none';
  entree.addEventListener('change', () => {
    const fichier = entree.files[0];
    entree.remove();
    if (!fichier) return;
    fichier
      .text()
      .then((texte) => surFichierChoisi(JSON.parse(texte), fichier.name))
      .catch(() => surErreur(`"${fichier.name}" n'est pas un fichier de partie lisible.`));
  });
  document.body.appendChild(entree);
  entree.click();
}
