// Le PROFIL D'AFFICHAGE (saab, 2026-12-10 : « ajoute en 1ere ligne Profile d'affichage : saab (défaut) et donc on peut
// régler Abalone et GA comme on veux ») : le reglage choisi pour chaque plateau, et les fenetres a ouvrir au lancement.
// Le stockage et la boite : interface/profil-affichage.js.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

// KAAH et non saab (saab, 2026-12-10 : « c'est plutôt le profil commun, pas le mien perso »).
const NOM_PROFIL_AFFICHAGE_DE_DEPART = 'KAAH';

// Le nom du profil de depart en v69 : un appareil passe par v69 l'a enregistre sous ce nom.
const ANCIEN_NOM_PROFIL_AFFICHAGE_DE_DEPART = 'saab';

// Coche au depart : ce qui s'ouvrait deja au lancement, sauf le nom des icones (saab, 2026-12-12 : « Le nom des icones à
// l'ouverture est gênant [...] comme c'est indiqué dans le bandeau ça suffit »).
const OUVERTURE_DE_DEPART = { aide: true, nomsDesIcones: false, mesParties: true };

// Le profil de depart enregistre sous son ancien nom garde ses reglages sous le nouveau.
function renommerLAncienProfilDeDepart(stockage) {
  const profils = stockage.profils ?? {};
  if (!(ANCIEN_NOM_PROFIL_AFFICHAGE_DE_DEPART in profils) || NOM_PROFIL_AFFICHAGE_DE_DEPART in profils) return stockage;
  const { [ANCIEN_NOM_PROFIL_AFFICHAGE_DE_DEPART]: ancien, ...autres } = profils;
  const actif = stockage.actif === ANCIEN_NOM_PROFIL_AFFICHAGE_DE_DEPART ? NOM_PROFIL_AFFICHAGE_DE_DEPART : stockage.actif;
  return { ...stockage, actif, profils: { [NOM_PROFIL_AFFICHAGE_DE_DEPART]: ancien, ...autres } };
}

// Un appareil d'avant le 2026-12-12 a pu enregistrer l'ancien depart (nom des icones coche) : le profil de depart le
// decoche, une seule fois (`nomsDesIconesFermes`) ; recoche a la main ensuite, il le reste.
function fermerLesNomsDesIcones(stockage) {
  if (stockage.nomsDesIconesFermes) return stockage;
  const profils = { ...stockage.profils };
  const depart = profils[NOM_PROFIL_AFFICHAGE_DE_DEPART];
  if (depart?.ouverture) profils[NOM_PROFIL_AFFICHAGE_DE_DEPART] = { ...depart, ouverture: { ...depart.ouverture, nomsDesIcones: false } };
  return { ...stockage, profils, nomsDesIconesFermes: true };
}

// `brut` : un profil enregistre, peut-etre incomplet (ancien, ou vide) ; `reglagesDeDepart` : { abalone, grandAbalone }.
function completerProfilDAffichage(brut, reglagesDeDepart) {
  return {
    abalone: brut?.abalone ?? reglagesDeDepart.abalone,
    grandAbalone: brut?.grandAbalone ?? reglagesDeDepart.grandAbalone,
    ouverture: { ...OUVERTURE_DE_DEPART, ...brut?.ouverture },
  };
}

// L'Aide s'ouvre toujours apres une nouvelle version, coche ou pas (saab : « excepté l'Aide et l'IA défaut si elle est
// nouvelle qui doit s'afficher à chaque nouvelle version ») ; jamais apres un rechargement fait par KAAH lui-meme, sauf celui
// qui vient de charger la nouvelle version (`miseAJourChargee`) : lancer un jeu montre le plateau (saab, 2026-12-23 : « le
// plateau arrive mais Aide vient se remettre dessus »).
// Mes parties ne s'ouvre que pour une partie en cours (saab : « Mes parties ne s'affiche que si il y a une partie en cours »).
function fenetresAOuvrir(ouverture, { lanceParLUtilisateur, miseAJourChargee = false, nouvelleVersion, partieEnCours }) {
  return {
    aide: lanceParLUtilisateur ? nouvelleVersion || ouverture.aide : miseAJourChargee && nouvelleVersion,
    nomsDesIcones: ouverture.nomsDesIcones,
    mesParties: partieEnCours && ouverture.mesParties,
  };
}
