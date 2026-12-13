// Les tournois PREPARES (saab, 2026-12-13 : « ce serait bien que l'organisateur ai déjà pu préparer des suites de tournoi il
// n'aurai qu'à choisir ») : les reglages du formulaire sous un nom, sans les joueurs (interface/tournois-prepares.js). Prepares
// sur un appareil, ils passent a un autre par un fichier.
//
// Un tournoi prepare : { nom, champs: { systeme, rondes... }, ... } ; seul le formulaire lit ses autres champs.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : nomSansAccentNiCasse (moteur/tournoi-suisse.js) vient d'un fichier charge avant.

const sansLeTournoiPrepare = (liste, nom) => liste.filter((prepare) => nomSansAccentNiCasse(prepare.nom) !== nomSansAccentNiCasse(nom));
const rangerUnTournoiPrepare = (liste, prepare) => [...sansLeTournoiPrepare(liste, prepare.nom), prepare].sort((a, b) => a.nom.localeCompare(b.nom));

const paquetDesTournoisPrepares = (liste) => ({ tournoisPrepares: liste });
const tournoisPreparesDuFichier = (contenu) =>
  Array.isArray(contenu?.tournoisPrepares) ? contenu.tournoisPrepares.filter((prepare) => typeof prepare?.nom === 'string' && prepare.nom.trim() && prepare.champs) : [];
