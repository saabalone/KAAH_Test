// Les resultats d'un tournoi lus dans les parties exportees (saab, 2026-12-10 : « et si on exporte ce tableau puis
// envoie par bluetooth le tél de l'organisateur peut le traiter non? ») : chaque joueur exporte sa partie finie
// (Exporter, le format de KAAWA), l'envoie au telephone de l'organisateur (Bluetooth, messagerie...), qui les
// choisit toutes ici. Chacune va a sa rencontre (moteur/tournoi-suisse.js, placerLeResultatDUnePartie).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : placerLeResultatDUnePartie (moteur/tournoi-suisse.js),
// resumeDeLaPartie (moteur/historique-joueurs.js), choisirFichiersTexte (interface/fichiers.js) viennent de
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
  choisirFichiersTexte('.json,application/json', true, (fichiers) => {
    let complete = tournoi;
    const lignes = fichiers.map(({ nom, texte }) => {
      const resume = resumeDuFichierDePartie(texte);
      if (!resume) return `« ${echapperResultat(nom)} » : pas une partie finie de KAAH ou KAAWA.`;
      const joueurs = `${echapperResultat(resume.noir)} – ${echapperResultat(resume.blanc)}`;
      const { tournoi: suivant, rangee } = placerLeResultatDUnePartie(complete, resume);
      if (!rangee) return `${joueurs} : aucune partie libre avec ces joueurs dans ces couleurs.`;
      // La partie elle-meme est gardee dans le tournoi, et s'exporte avec lui (moteur/tournoi-suisse-resultats.js).
      complete = joindreLeFichierDeLaPartie(suivant, rangee, { nom, texte });
      return `${joueurs} : noté, ronde ${rangee.ronde}, table ${rangee.table}, partie ${rangee.partie}.`;
    });
    surFin(complete, lignes);
  });
}
