// Le tournoi chez un joueur (saab, 2026-12-11 : « le tableau des tables me propose tous les btn de l'organisateur et donc
// ça peut être dangereux », « Les tables ne doivent pas être remplies par les joueurs puisque la partie la rempli ») : venu
// d'« Exporter les tables » (`pourLesJoueurs`, interface/tournoi-envoi.js), il se lit seulement. Restent les ▶, le
// classement, Importer (les tables de la ronde suivante), Mes tournois et Fermer (styles.css, .tournoi-des-joueurs).

const estChezUnJoueur = (tournoi) => Boolean(tournoi?.pourLesJoueurs);

// Apres chaque affichage de la boite : rien a taper ni a toucher dans les lignes, sauf ▶.
function montrerLaVueDesJoueurs(dialogue, contenu, tournoi) {
  const chezUnJoueur = estChezUnJoueur(tournoi);
  dialogue.classList.toggle('tournoi-des-joueurs', chezUnJoueur);
  if (!chezUnJoueur) return;
  for (const champ of contenu.querySelectorAll('input, select, textarea, button:not(.jouer-la-table)')) champ.disabled = true;
}
