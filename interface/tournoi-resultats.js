// Les resultats d'un tournoi lus dans les parties exportees (saab, 2026-12-10 : « et si on exporte ce tableau puis
// envoie par bluetooth le tél de l'organisateur peut le traiter non? ») : chaque joueur exporte sa partie finie
// (Exporter, le format de KAAWA), l'envoie au telephone de l'organisateur (Bluetooth, messagerie...), qui les
// choisit toutes ici. Chacune va a sa rencontre (moteur/tournoi-suisse.js, placerLeResultatDUnePartie).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : placerLeResultatDUnePartie (moteur/tournoi-suisse.js),
// placerLaPartieDuTournoi (moteur/tournoi-suisse-resultats.js), nomDeFichierKAAWA (moteur/nom-partie.js),
// evenementDuTournoiEnCours (interface/tournoi-affichage.js), resumeDeLaPartie (moteur/historique-joueurs.js), choisirFichiersTexte (interface/fichiers.js) viennent de
// fichiers charges avant.

const echapperResultat = (texte) => String(texte).replaceAll('&', '&amp;').replaceAll('<', '&lt;');

// Le resume d'un fichier de partie finie, ou null (illisible, pas finie).
function resumeDuFichierDePartie(texte) {
  try {
    return resumeDeLaPartie('', JSON.parse(texte));
  } catch {
    return null;
  }
}

// `tournoi` : celui en cours ; `surFin(tournoi, lignes)` : le tournoi complete, et une ligne de compte rendu par fichier.
function importerDesResultatsDeTournoi(tournoi, surFin) {
  choisirFichiersTexte('.json,.txt,application/json,text/plain', true, (fichiers) => {
    const { complete, lignes } = noterLesFichiersDePartie(tournoi, fichiers);
    surFin(complete, lignes);
  });
}

// Chaque partie a sa rencontre ; `fichiers` : [{ nom, texte }] (choisis, ou partages : interface/partage-recu.js).
function noterLesFichiersDePartie(tournoi, fichiers) {
  let complete = tournoi;
  // Envoye d'un telephone Android, il arrive en .json.txt (interface/tournoi-envoi.js) : le meme fichier.
  const lignes = fichiers.map(({ nom: nomRecu, texte }) => {
    const nom = nomRecu.replace(/\.txt$/, '');
    const resume = resumeDuFichierDePartie(texte);
    if (!resume) return `« ${echapperResultat(nom)} » : pas une partie finie de KAAH ou KAAWA.`;
    const joueurs = `${echapperResultat(resume.noir)} – ${echapperResultat(resume.blanc)}`;
    // Deja jointe (le meme fichier importe deux fois) : pas une seconde place.
    if ((complete.fichiersDesParties ?? []).some((joint) => joint.nom === nom)) return `${joueurs} : déjà noté.`;
    const { tournoi: suivant, rangee } = placerLeResultatDUnePartie(complete, resume);
    if (!rangee) return `${joueurs} : aucune partie libre avec ces joueurs dans ces couleurs.`;
    // La partie elle-meme est gardee dans le tournoi, et s'exporte avec lui (moteur/tournoi-suisse-resultats.js).
    complete = joindreLeFichierDeLaPartie(suivant, rangee, { nom, texte });
    return `${joueurs} : noté, ronde ${rangee.ronde}, table ${rangee.table}, partie ${rangee.partie}.`;
  });
  return { complete, lignes };
}

// Une partie du tournoi en cours jouee sur CET appareil (saab, 2026-12-11 : « est ce que une table jouée sur la machine
// de l'organisateur rempli automatiquement la ronde? ») : son fichier porte le nom de l'export de Mes parties.
const fichierDeLaPartieJouee = (donnees) => ({ nom: `${nomDeFichierKAAWA(donnees)}.json`, texte: JSON.stringify(donnees) });

// { tournoi, rangee } si elle va a une rencontre (moteur/tournoi-suisse-resultats.js, placerLaPartieDuTournoi), sinon null.
function placerLaPartieJoueeIci(tournoi, donnees) {
  if (!tournoi) return null;
  return placerLaPartieDuTournoi(tournoi, evenementDuTournoiEnCours(tournoi), resumeDeLaPartie('', donnees), fichierDeLaPartieJouee(donnees));
}

// Sa place dans le tournoi, si elle y est jointe : { ronde, table, partie }, sinon null.
function placeDeLaPartieDansLeTournoi(tournoi, donnees) {
  const nom = fichierDeLaPartieJouee(donnees).nom;
  return tournoi?.fichiersDesParties?.find((joint) => joint.nom === nom) ?? null;
}
