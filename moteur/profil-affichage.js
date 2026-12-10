// Le PROFIL D'AFFICHAGE (saab, 2026-12-10 : « ajoute en 1ere ligne Profile d'affichage : saab (défaut) et donc on peut
// régler Abalone et GA comme on veux ») : le reglage choisi pour chaque plateau, et les fenetres a ouvrir au lancement.
// Le stockage et la boite : interface/profil-affichage.js.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

const NOM_PROFIL_AFFICHAGE_DE_DEPART = 'saab';

// Ce qui s'ouvrait deja au lancement avant ce profil : tout est coche au depart.
const OUVERTURE_DE_DEPART = { aide: true, nomsDesIcones: true, mesParties: true };

// `brut` : un profil enregistre, peut-etre incomplet (ancien, ou vide) ; `reglagesDeDepart` : { abalone, grandAbalone }.
function completerProfilDAffichage(brut, reglagesDeDepart) {
  return {
    abalone: brut?.abalone ?? reglagesDeDepart.abalone,
    grandAbalone: brut?.grandAbalone ?? reglagesDeDepart.grandAbalone,
    ouverture: { ...OUVERTURE_DE_DEPART, ...brut?.ouverture },
  };
}

// L'Aide s'ouvre toujours apres une nouvelle version, coche ou pas (saab : « excepté l'Aide et l'IA défaut si elle est
// nouvelle qui doit s'afficher à chaque nouvelle version ») ; jamais apres un rechargement fait par KAAH lui-meme.
// Mes parties ne s'ouvre que pour une partie en cours (saab : « Mes parties ne s'affiche que si il y a une partie en cours »).
function fenetresAOuvrir(ouverture, { lanceParLUtilisateur, nouvelleVersion, partieEnCours }) {
  return {
    aide: nouvelleVersion || (lanceParLUtilisateur && ouverture.aide),
    nomsDesIcones: ouverture.nomsDesIcones,
    mesParties: partieEnCours && ouverture.mesParties,
  };
}
