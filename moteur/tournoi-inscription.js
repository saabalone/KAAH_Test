// L'INSCRIPTION DES JOUEURS d'un tournoi (saab, 2026-12-10 : « comme on les a déjà rentré le menu les propose »,
// « il faut un champ avec menu pour choisir », « il faut pouvoir modifier/supprimer un joueur au remplissage du
// tournoi »). La liste tapee reste la seule source : une ligne par joueur, « Nom : niveau » (moteur/tournoi-suisse.js,
// lireLesNomsDuTournoi) ; chaque fonction rend la liste changee. Pur : interface/tournoi-inscription.js l'affiche.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : lireLesNomsDuTournoi, SEPARATEUR_DU_NIVEAU
// (moteur/tournoi-suisse.js), CEINTURES, NOMS_DES_DANS (moteur/entrainement.js) et sansAccent
// (moteur/tournois-liste.js) viennent de fichiers charges avant celui-ci.

// Les joueurs a proposer a l'inscription (saab : « idem pour les joueurs comme on les a déjà rentré le menu les
// propose ») : ceux des tournois, puis `autresNoms` (l'historique des joueurs), chacun une fois (sans accent ni casse),
// avec le niveau de son tournoi le plus recent qui en note un. [{ nom, niveau }], dans l'ordre alphabetique.
function joueursConnus(tournois, autresNoms) {
  const joueurs = new Map();
  const duPlusAncien = [...tournois].sort((a, b) => String(a.date ?? '').localeCompare(String(b.date ?? '')) || (a.numero ?? 0) - (b.numero ?? 0));
  for (const tournoi of duPlusAncien) {
    for (const nom of tournoi.joueurs) {
      const cle = sansAccent(nom);
      if (!joueurs.has(cle)) joueurs.set(cle, { nom, niveau: '' });
      const niveau = tournoi.niveaux?.[nom];
      if (niveau) joueurs.get(cle).niveau = niveau;
    }
  }
  for (const nom of autresNoms) {
    if (nom.trim() && !joueurs.has(sansAccent(nom))) joueurs.set(sansAccent(nom), { nom: nom.trim(), niveau: '' });
  }
  return [...joueurs.values()].sort((a, b) => sansAccent(a.nom).localeCompare(sansAccent(b.nom)));
}

// La liste tapee avec ce joueur en plus, sur sa ligne (« Ana : Verte », moteur/tournoi-suisse.js). Deja la : avec un
// niveau, seul son niveau change (saab : « un joueur connu pourra avoir changé de ceinture, on pourra le changer ») ;
// sans niveau, rien ne change.
function ajouterUnJoueur(texte, nom, niveau) {
  const propre = nom.trim();
  if (!propre) return texte;
  const ligneDe = (nomEcrit) => (niveau ? `${nomEcrit} ${SEPARATEUR_DU_NIVEAU} ${niveau}` : nomEcrit);
  const lignes = texte.split('\n');
  const rang = lignes.findIndex((ligne) => {
    const { noms } = lireLesNomsDuTournoi(ligne);
    return noms.length > 0 && sansAccent(noms[0]) === sansAccent(propre);
  });
  if (rang < 0) return [texte.trimEnd(), ligneDe(propre)].filter(Boolean).join('\n');
  if (!niveau) return texte;
  lignes[rang] = ligneDe(lireLesNomsDuTournoi(lignes[rang]).noms[0]);
  return lignes.join('\n');
}

// Le menu Niveau de l'inscription (saab : « le niveau des joueurs n'est pas pratique il faut un champ avec menu pour
// choisir ») : les ceintures (moteur/entrainement.js, CEINTURES) puis les Dan, du plus bas au plus haut — tous des
// niveaux que gradeDuNiveau (moteur/tournoi-suisse.js) sait ranger.
const niveauxAuChoix = () => [...CEINTURES.filter((ceinture) => !ceinture.dan).map((ceinture) => ceinture.nom), ...NOMS_DES_DANS.map((dan) => `${dan} Dan`)];

// Le rang de la ligne de ce joueur (sans accent ni casse), ou -1.
const ligneDuJoueur = (lignes, nom) =>
  lignes.findIndex((ligne) => {
    const { noms } = lireLesNomsDuTournoi(ligne);
    return noms.length > 0 && sansAccent(noms[0]) === sansAccent(nom.trim());
  });

// Son nom et son niveau changes, a sa place ; un nom vide l'enleve. Absent : rien ne change.
function changerLeJoueur(texte, nom, nouveauNom, niveau) {
  const lignes = texte.split('\n');
  const rang = ligneDuJoueur(lignes, nom);
  if (rang < 0) return texte;
  if (!nouveauNom.trim()) return enleverLeJoueur(texte, nom);
  lignes[rang] = niveau ? `${nouveauNom.trim()} ${SEPARATEUR_DU_NIVEAU} ${niveau}` : nouveauNom.trim();
  return lignes.join('\n');
}

// Sa ligne s'en va ; les lignes vides aussi.
function enleverLeJoueur(texte, nom) {
  const lignes = texte.split('\n');
  const rang = ligneDuJoueur(lignes, nom);
  return lignes.filter((ligne, index) => index !== rang && ligne.trim()).join('\n');
}

// Un tournoi commence (saab : « tout doit être modifiable en cas d'erreur ») : un nom mal ecrit se corrige partout —
// joueurs, niveaux, rencontres, exempt. null si le nouveau nom est vide ou deja celui d'un autre joueur (sans accent ni
// casse : l'import des resultats les confondrait). Les parties deja creees sur les telephones gardent l'ancien nom.
function renommerLeJoueurDuTournoi(tournoi, ancien, nouveau) {
  const nom = nouveau.trim();
  const pris = tournoi.joueurs.some((autre) => autre !== ancien && sansAccent(autre) === sansAccent(nom));
  if (!nom || pris) return null;
  const changer = (joueur) => (joueur === ancien ? nom : joueur);
  const niveaux = Object.fromEntries(Object.entries(tournoi.niveaux ?? {}).map(([joueur, niveau]) => [changer(joueur), niveau]));
  const rondes = tournoi.rondes.map((ronde) => ({
    ...ronde,
    exempt: ronde.exempt ? changer(ronde.exempt) : ronde.exempt,
    ...(ronde.repos && { repos: ronde.repos.map(changer) }),
    ...(ronde.suivis && { suivis: Object.fromEntries(Object.entries(ronde.suivis).map(([joueur, suivi]) => [changer(joueur), suivi])) }),
    ...(ronde.seuls && { seuls: ronde.seuls.map((seul) => ({ ...seul, joueur: changer(seul.joueur) })) }),
    ...(ronde.tableau && { tableau: ronde.tableau.map(changer) }),
    rencontres: ronde.rencontres.map((rencontre) => ({
      ...rencontre,
      noir: changer(rencontre.noir),
      blanc: changer(rencontre.blanc),
      ...(rencontre.handicap && { handicap: { ...rencontre.handicap, joueur: changer(rencontre.handicap.joueur) } }),
    })),
  }));
  const poules = tournoi.poules ? { poules: tournoi.poules.map((poule) => poule.map(changer)) } : {};
  const qualifies = tournoi.qualifiesDeLaFinale ? { qualifiesDeLaFinale: tournoi.qualifiesDeLaFinale.map(changer) } : {};
  return { ...tournoi, joueurs: tournoi.joueurs.map(changer), niveaux, rondes, ...poules, ...qualifies };
}

// Son niveau change ; vide : il n'en a plus.
function changerLeNiveauDuJoueur(tournoi, nom, niveau) {
  const { [nom]: _ancien, ...autres } = tournoi.niveaux ?? {};
  return { ...tournoi, niveaux: niveau ? { ...autres, [nom]: niveau } : autres };
}

// Le nom d'un joueur tient en 15 caracteres (saab, 2026-12-11 : « on limite déjà les noms à 15 ça suffit, ceux qui
// veulent mettront un pseudo ») : le QR code des tables le porte (moteur/qr-tournoi.js). Une machine (`machines` : leurs
// noms) garde le sien entier : le QR ne l'envoie pas.
const LONGUEUR_MAX_DU_NOM_DE_JOUEUR = 15;
const nomsTropLongs = (noms, machines) => noms.filter((nom) => nom.length > LONGUEUR_MAX_DU_NOM_DE_JOUEUR && !machines.includes(nom));
