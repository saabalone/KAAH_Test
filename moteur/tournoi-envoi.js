// Les parties a envoyer a l'organisateur depuis le telephone d'un joueur (saab, 2026-12-11 : « on doit avoir le moins de
// chose à faire, juste mettre le bluetooth ou internet et envoyer ») : celles du tournoi entre ces deux joueurs, la
// revanche comprise (couleurs inversees), deja finies.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : aucune dependance.

// `parties` : [{ resume, ... }] (`resume` : moteur/historique-joueurs.js, resumeDeLaPartie ; null si pas finie).
// `ronde` : celle de la rencontre, si la partie la dit (deux joueurs du suisse peuvent se retrouver en phase finale :
// leurs parties d'alors ne comptent pas dans celle-ci).
function partiesDeLaRencontre(parties, evenement, noir, blanc, ronde) {
  const memeRonde = (resume) => ronde === undefined || resume.ronde === ronde;
  const memesJoueurs = (resume) => (resume.noir === noir && resume.blanc === blanc) || (resume.noir === blanc && resume.blanc === noir);
  return parties.filter(({ resume }) => resume && resume.evenement === evenement && memesJoueurs(resume) && memeRonde(resume));
}

// Toutes les parties de la rencontre dans un seul fichier (saab, 2026-12-11 : « Regrouper les fichiers des parties en
// un seul pour envoyer les résultats ») : l'organisateur n'en recoit qu'un. Chacune y garde son nom de fichier, qui dit
// si elle est deja notee (interface/tournoi-resultats.js). Une partie seule part telle quelle, lisible par KAAWA.
const CLE_DU_PAQUET_DE_PARTIES = 'PartiesDuTournoi';
// `fichiers` : [{ nom, donnees }].
const paquetDesParties = (fichiers) => ({ [CLE_DU_PAQUET_DE_PARTIES]: fichiers.map(({ nom, donnees }) => ({ nom, partie: donnees })) });
// Les parties d'un paquet lu (`objet` : son JSON), en [{ nom, texte }] comme des fichiers separes ; null si ce n'en est pas un.
function fichiersDuPaquet(objet) {
  const parties = objet?.[CLE_DU_PAQUET_DE_PARTIES];
  if (!Array.isArray(parties)) return null;
  return parties.map(({ nom, partie }) => ({ nom, texte: JSON.stringify(partie) }));
}
