// Un joueur arrive EN RETARD (saab, 2026-12-13 : « en cours de tournoi suisse un joueur peut être ajouté, non? ») : il entre avec
// 0 point et joue des la ronde suivante ; celles deja appariees ne changent pas. Au suisse et tout en PZL seulement : en toutes
// rondes et en elimination directe, toutes les rencontres dependent des inscrits du debut.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : systemeDuTournoi (moteur/tournoi-classement.js), sansAccent
// (moteur/tournois-liste.js) viennent de fichiers charges avant.

const SYSTEMES_AVEC_RETARDATAIRES = ['suisse', 'pzl'];

const accepteUnRetardataire = (tournoi) =>
  SYSTEMES_AVEC_RETARDATAIRES.includes(systemeDuTournoi(tournoi)) && !tournoi.rondes.some((ronde) => ronde.finale) && tournoi.rondes.length < tournoi.rondesPrevues;

// null : plus de ronde a venir, nom vide, ou deja celui d'un inscrit.
function ajouterUnJoueurEnRetard(tournoi, nomTape, niveau) {
  const nom = nomTape.trim();
  if (!accepteUnRetardataire(tournoi) || !nom || tournoi.joueurs.some((autre) => sansAccent(autre) === sansAccent(nom))) return null;
  return { ...tournoi, joueurs: [...tournoi.joueurs, nom], niveaux: { ...tournoi.niveaux, ...(niveau ? { [nom]: niveau } : {}) } };
}
