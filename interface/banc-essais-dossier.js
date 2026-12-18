// Les fichiers d'un banc, dans le dossier des exports (interface/dossier-exports.js), sous-dossier LabAlone. Ils REMPLACENT ceux du
// meme nom : un banc repris garde le sien (saab, 2026-12-09 : « Qd on Reprend et qu'on arrête de nouveau il faut garder la date
// d'origine et donc il faut écraser le précédent »). Jusqu'au 2026-12-18 le banc demandait un dossier a lui (saab : « si tu peux
// tout mettre dans ce dossier c'est mieux »). Dans les Telechargements, rien n'est remplace.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : enregistrerUnExport (interface/dossier-exports.js) vient d'un fichier charge
// avant.

// `fichiers` : [{ texte, nom, type }]. Renvoie faux si on a ferme la question sans choisir (rien n'est exporte).
async function exporterDansLeDossierDuBanc(fichiers) {
  for (const fichier of fichiers) {
    if (!(await enregistrerUnExport({ ...fichier, sousDossier: SOUS_DOSSIERS_DES_EXPORTS.labalone, remplacer: true }))) return false;
  }
  return true;
}
