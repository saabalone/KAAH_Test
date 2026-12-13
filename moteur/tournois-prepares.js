// Les tournois PREPARES (saab, 2026-12-13 : « ce serait bien que l'organisateur ai déjà pu préparer des suites de tournoi il
// n'aurai qu'à choisir ») : les reglages du formulaire sous un nom, sans les joueurs (interface/tournois-prepares.js). Prepares
// sur un appareil, ils passent a un autre par un fichier.
//
// Un tournoi prepare : { nom, champs: { systeme, rondes... }, ... } ; seul le formulaire lit ses autres champs.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : nomSansAccentNiCasse (moteur/tournoi-suisse.js) vient d'un fichier charge avant.

const sansLeTournoiPrepare = (liste, nom) => liste.filter((prepare) => nomSansAccentNiCasse(prepare.nom) !== nomSansAccentNiCasse(nom));
const rangerUnTournoiPrepare = (liste, prepare) => [...sansLeTournoiPrepare(liste, prepare.nom), prepare].sort((a, b) => a.nom.localeCompare(b.nom));

// Une serie de PZL preparee : { nom, limite, puzzles } (moteur/tournoi-pzl.js) ; rangee comme un tournoi, par son nom.
const paquetDesTournoisPrepares = (liste, series = [], seriesDeVariantes = []) => ({ tournoisPrepares: liste, seriesDePzl: series, seriesDeVariantes });
const seriesDePzlDuFichier = (contenu) =>
  Array.isArray(contenu?.seriesDePzl) ? contenu.seriesDePzl.filter((serie) => typeof serie?.nom === 'string' && serie.nom.trim() && serie.limite > 0 && serie.puzzles?.length) : [];
// Une serie de variantes : { nom, variantes: [{ plateau, variante, depart }] } (moteur/tournoi-finale-variantes.js).
const seriesDeVariantesDuFichier = (contenu) =>
  Array.isArray(contenu?.seriesDeVariantes) ? contenu.seriesDeVariantes.filter((serie) => typeof serie?.nom === 'string' && serie.nom.trim() && serie.variantes?.length) : [];
const serieDeVariantesAffichee = (series, liste) => series.find(({ variantes }) => JSON.stringify(variantes) === JSON.stringify(liste));
const serieDePzlAffichee = (series, { limite, puzzles }) => series.find((serie) => serie.limite === limite && JSON.stringify(serie.puzzles) === JSON.stringify(puzzles));
const tournoisPreparesDuFichier = (contenu) =>
  Array.isArray(contenu?.tournoisPrepares) ? contenu.tournoisPrepares.filter((prepare) => typeof prepare?.nom === 'string' && prepare.nom.trim() && prepare.champs) : [];
