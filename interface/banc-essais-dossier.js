// Le DOSSIER des exports du banc (saab, 2026-12-09 : « Qd on Reprend et qu'on arrête de nouveau il faut garder la date d'origine
// et donc il faut écraser le précédent » ; « Ok pour Enregistrer sous ») : au premier export, le navigateur demande le dossier une
// fois (ordinateur : Chrome, Edge) ; ensuite chaque export y ecrit ses fichiers et REMPLACE ceux du meme nom — un banc repris garde
// le sien (interface/banc-essais.js). Une seule fenetre : le navigateur n'en ouvre une qu'apres un clic, et un export ecrit deux
// fichiers. Sans cette possibilite (autres navigateurs) ou en cas d'erreur : le telechargement habituel, qui n'ecrase rien.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : telechargerTexte (interface/fichiers.js) vient d'un fichier charge avant.

let dossierDesExportsDuBanc = null; // le temps de la page

// `fichiers` : [{ texte, nom, type }]. Renvoie faux si on a ferme la fenetre sans choisir de dossier (rien n'est exporte).
async function exporterDansLeDossierDuBanc(fichiers) {
  const telecharger = () => fichiers.forEach(({ texte, nom, type }) => telechargerTexte(texte, nom, type, SOUS_DOSSIERS_DES_EXPORTS.labalone));
  if (!window.showDirectoryPicker) return telecharger() ?? true;
  try {
    dossierDesExportsDuBanc ??= await window.showDirectoryPicker({ id: 'labalone', mode: 'readwrite', startIn: 'downloads' });
    for (const { texte, nom } of fichiers) {
      const fichier = await dossierDesExportsDuBanc.getFileHandle(nom, { create: true });
      const ecriture = await fichier.createWritable();
      await ecriture.write(texte);
      await ecriture.close();
    }
  } catch (erreur) {
    if (erreur.name === 'AbortError') return false;
    console.error('Dossier des exports :', erreur);
    dossierDesExportsDuBanc = null;
    telecharger();
  }
  return true;
}
