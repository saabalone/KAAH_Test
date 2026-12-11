// Les parties a envoyer a l'organisateur depuis le telephone d'un joueur (saab, 2026-12-11 : « on doit avoir le moins de
// chose à faire, juste mettre le bluetooth ou internet et envoyer ») : celles du tournoi entre ces deux joueurs, la
// revanche comprise (couleurs inversees), deja finies.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : aucune dependance.

// `parties` : [{ resume, ... }] (`resume` : moteur/historique-joueurs.js, resumeDeLaPartie ; null si pas finie).
function partiesDeLaRencontre(parties, evenement, noir, blanc) {
  const memesJoueurs = (resume) => (resume.noir === noir && resume.blanc === blanc) || (resume.noir === blanc && resume.blanc === noir);
  return parties.filter(({ resume }) => resume && resume.evenement === evenement && memesJoueurs(resume));
}
