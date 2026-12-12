// La partie d'une table, prete a jouer sur le telephone d'un joueur (saab, 2026-12-11 : « l'organisateur envoie la table
// à chaque tél et tout se met en place ») : les joueurs dans leurs couleurs (la revanche les inverse), et le handicap de
// la table, en billes deja sorties pour le camp de celui qui l'a (moteur/tournoi-handicap.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : joueursDeLaPartie (moteur/tournoi-suisse.js), handicapDeLaRencontre
// (moteur/tournoi-handicap.js), avecLeHandicap (moteur/handicap.js) viennent de fichiers charges avant celui-ci.

// Les machines de la partie (saab, 2026-12-11 : « il faudrait pouvoir faire jouer l'IA ») : celle de chaque joueur inscrit
// comme machine (tournoi.machines, par nom), dans sa couleur ; null entre humains.
function machinesDeLaPartie(tournoi, joueurs) {
  const machines = { noir: tournoi.machines?.[joueurs.noir] ?? null, blanc: tournoi.machines?.[joueurs.blanc] ?? null };
  return machines.noir || machines.blanc ? machines : null;
}

// `depart` : { position, nom }, celui du tournoi. { position, nom, joueurs: { noir, blanc }, machines }, ou null sans cette
// table.
function partieDeLaTable(tournoi, numeroRonde, table, numeroPartie, depart) {
  const rencontre = tournoi.rondes[numeroRonde - 1]?.rencontres[table - 1];
  if (!rencontre) return null;
  const joueurs = joueursDeLaPartie(rencontre, numeroPartie);
  const handicap = handicapDeLaRencontre(rencontre, tournoi.niveaux ?? {}, tournoi.niveauxParBille);
  const machines = machinesDeLaPartie(tournoi, joueurs);
  // Le format de la ronde (moteur/tournoi-format.js) : le telephone sait quand la rencontre finit.
  const format = tournoi.rondes[numeroRonde - 1].format ? { format: tournoi.rondes[numeroRonde - 1].format } : {};
  // Les pendules du tournoi (saab, 2026-12-11 : « je ne vois pas le réglage des pendule ») : les memes a chaque table.
  if (tournoi.reglagesPendules) format.reglagesPendules = tournoi.reglagesPendules;
  const ronde = numeroRonde; // les memes joueurs peuvent se retrouver en phase finale (moteur/tournoi-envoi.js)
  if (!handicap) return { ...depart, joueurs, machines, ronde, ...format };
  const camp = joueurs.noir === handicap.joueur ? 'noir' : 'blanc';
  return { ...avecLeHandicap(depart.position, depart.nom, camp, handicap.billes), joueurs, machines, ronde, ...format };
}
