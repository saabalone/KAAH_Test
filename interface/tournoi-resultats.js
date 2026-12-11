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
// Avec le temps de chaque camp (moteur/sauvegarde-lecture.js) : le departage du tournoi (moteur/tournoi-classement.js).
function resumeAvecLeTemps(donnees) {
  const resume = resumeDeLaPartie('', donnees);
  if (!resume) return null;
  const temps = tempsJoueParCamp(donnees);
  return { ...resume, tempsNoir: temps.noir, tempsBlanc: temps.blanc };
}

function resumeDuFichierDePartie(texte) {
  try {
    return resumeAvecLeTemps(JSON.parse(texte));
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
function noterLesFichiersDePartie(tournoi, fichiersRecus) {
  let complete = tournoi;
  // Un paquet (toutes les parties d'une rencontre, moteur/tournoi-envoi.js) : ses parties, une a une.
  const fichiers = fichiersRecus.flatMap((fichier) => {
    try {
      return fichiersDuPaquet(JSON.parse(fichier.texte)) ?? [fichier];
    } catch {
      return [fichier];
    }
  });
  // Envoye d'un telephone Android, il arrive en .json.txt (interface/tournoi-envoi.js) : le meme fichier.
  const lignes = fichiers.map(({ nom: nomRecu, texte }) => {
    const nom = nomRecu.replace(/\.txt$/, '');
    const resume = resumeDuFichierDePartie(texte);
    if (!resume) return `« ${echapperResultat(nom)} » : pas une partie finie de KAAH ou KAAWA.`;
    const joueurs = `${echapperResultat(resume.noir)} – ${echapperResultat(resume.blanc)}`;
    // Deja jointe (le meme fichier importe deux fois) : pas une seconde place.
    if ((complete.fichiersDesParties ?? []).some((joint) => joint.nom === nom)) return `${joueurs} : déjà noté.`;
    // Son resultat deja recu par QR (moteur/tournoi-suisse-resultats.js) : la partie s'y joint, sans le noter deux fois.
    const identifiant = `${JSON.parse(texte).Date}|${resume.noir}|${resume.blanc}`;
    const jointe = joindreLaPartieDuResultatRecu(complete, identifiant, { nom, texte });
    if (jointe) {
      complete = jointe.tournoi;
      return `${joueurs} : partie jointe au résultat reçu par QR (ronde ${jointe.rangee.ronde}, table ${jointe.rangee.table}, partie ${jointe.rangee.partie}).`;
    }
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
  return placerLaPartieDuTournoi(tournoi, evenementDuTournoiEnCours(tournoi), resumeAvecLeTemps(donnees), fichierDeLaPartieJouee(donnees));
}

// Sa place dans le tournoi, si elle y est jointe : { ronde, table, partie }, sinon null.
function placeDeLaPartieDansLeTournoi(tournoi, donnees) {
  const nom = fichierDeLaPartieJouee(donnees).nom;
  return tournoi?.fichiersDesParties?.find((joint) => joint.nom === nom) ?? null;
}
