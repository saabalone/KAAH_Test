// Les noms des fichiers ranges dans le DOSSIER DES EXPORTS (interface/dossier-exports.js ; saab, 2026-12-18). Pur, sans acces au
// disque ni a la page.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

// Un sous-dossier par sorte de fichier, cree a la premiere utilisation.
const SOUS_DOSSIERS_DES_EXPORTS = {
  parties: 'Parties',
  reglages: 'Réglages',
  sauvegardes: 'Sauvegardes',
  tournois: 'Tournois',
  positions: 'Variantes et puzzles',
  profilsIA: 'Profils IA',
  entrainement: 'Entraînement',
  recherches: 'Recherches',
  labalone: 'LabAlone',
};

// Un dossier commun a tout le telephone ou l'ordinateur : KAAH y cree le sien au lieu d'y semer ses sous-dossiers (saab,
// 2026-12-18 : « la partie exportée est dans Download/Parties [...] fais plutôt un dossier KAAH_Export ce sera plus explicite »).
// Compares sans accent ni majuscule.
const DOSSIER_DE_KAAH = 'KAAH_Export';
const DOSSIERS_COMMUNS = ['download', 'downloads', 'telechargement', 'telechargements', 'descargas', 'documents', 'documentos', 'desktop', 'bureau', 'escritorio'];
const sansAccentNiMajuscule = (nom) => nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const estUnDossierCommun = (nom) => DOSSIERS_COMMUNS.includes(sansAccentNiMajuscule(nom));

// Le chemin a montrer pour le dossier choisi.
const cheminDesExports = (nomChoisi) => (estUnDossierCommun(nomChoisi) ? `${nomChoisi} / ${DOSSIER_DE_KAAH}` : nomChoisi);

const CARACTERES_INTERDITS_DANS_UN_NOM = /[\\/:*?"<>|\u0000-\u001f]/g;
const NOM_DE_FICHIER_VIDE = 'fichier';

// Windows refuse ces caracteres, et un point ou une espace a la fin : le navigateur refuserait d'ecrire le fichier.
function nomDeFichierPermis(nom) {
  return String(nom).replace(CARACTERES_INTERDITS_DANS_UN_NOM, '_').replace(/[. ]+$/, '') || NOM_DE_FICHIER_VIDE;
}

// Le nom a essayer la `rang`-ieme fois : le nom lui-meme, puis « nom (2).json », comme dans les Telechargements.
function nomDeFichierNumerote(nom, rang) {
  if (rang === 1) return nom;
  const [, debut, extension] = /^(.+?)(\.[A-Za-z0-9]+)?$/s.exec(nom);
  return `${debut} (${rang})${extension ?? ''}`;
}

// Dans les Telechargements, melanges aux autres fichiers : tout ce qui vient de KAAH commence pareil (saab, 2026-12-18 : « tout ce qui
// vient de KAAH aura son préfixe »). Sauf ce que KAAWA cherche par le debut de son nom (settings_, KAA_) et LabAlone (LabAl).
const PREFIXE_DES_TELECHARGEMENTS = 'KAAH_';
const DEBUTS_SANS_PREFIXE = /^(KAA|settings_|LabAl)/;
const nomDeTelechargement = (nom) => (DEBUTS_SANS_PREFIXE.test(nom) ? nom : `${PREFIXE_DES_TELECHARGEMENTS}${nom}`);
