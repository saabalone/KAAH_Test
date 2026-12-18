// Envoyer ses parties de tournoi a l'organisateur en un geste (saab, 2026-12-11 : « on doit avoir le moins de chose à
// faire, juste mettre le bluetooth ou internet et envoyer »). Le partage du telephone (Web Share) s'ouvre avec les
// fichiers deja choisis : il ne reste qu'a toucher Bluetooth, la messagerie... et l'organisateur. Une page web ne peut
// pas le faire sans un toucher, ni ouvrir le dossier des telechargements : sans partage (ordinateur), les fichiers se
// telechargent.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : partiesDeLaRencontre, paquetDesParties (moteur/tournoi-envoi.js), resumeDeLaPartie
// (moteur/historique-joueurs.js), nomDeFichierKAAWA (moteur/nom-partie.js), listerPartiesEnregistrees
// (interface/sauvegarde.js), telechargerPartie (interface/fichiers.js), tournoiSansLesParties (moteur/tournoi-suisse-resultats.js),
// evenementDuTournoiEnCours (interface/tournoi-affichage.js) viennent de fichiers charges avant ou ne servent qu'au clic.

// Android (Chrome) ne partage pas un .json : le meme fichier, nomme .json.txt, passe ; l'organisateur l'importe tel quel
// (interface/tournoi-resultats.js enleve le .txt).
const EXTENSION_PARTAGEABLE = '.txt';
const ECART_ENTRE_TELECHARGEMENTS_ENVOI_MS = 400;

// Les parties de cette rencontre gardees dans Mes parties (la revanche comprise), en fichiers.
function fichiersDeLaRencontre(resume) {
  const parties = listerPartiesEnregistrees().map(({ id, donnees }) => ({ donnees, resume: resumeDeLaPartie(id, donnees) }));
  return partiesDeLaRencontre(parties, resume.evenement, resume.noir, resume.blanc, resume.ronde).map(({ donnees }) => ({ donnees, nom: `${nomDeFichierKAAWA(donnees)}.json` }));
}

// Leurs resultats, dans l'ordre ou elles ont ete jouees (moteur/tournoi-format.js, resultatsDesResumes) ; `garder(resume)` :
// seulement celles-la.
function resultatsJouesDeLaRencontre(resume, garder = () => true) {
  const parDate = fichiersDeLaRencontre(resume).sort((une, autre) => String(une.donnees.Date).localeCompare(String(autre.donnees.Date)));
  return resultatsDesResumes(parDate.map(({ donnees }) => resumeDeLaPartie('', donnees)).filter(garder));
}

function fichiersAPartager(fichiers, extension) {
  return fichiers.map(({ donnees, nom }) => new File([JSON.stringify(donnees)], `${nom}${extension}`, { type: extension ? 'text/plain' : 'application/json' }));
}

// `surMessage(texte)` : ce qu'il faut dire au joueur quand le partage n'a pas pu s'ouvrir.
async function envoyerLesPartiesALOrganisateur(resume, surMessage) {
  const fichiers = fichiersDeLaRencontre(resume);
  if (!fichiers.length) return surMessage('Aucune partie finie à envoyer.');
  // Plusieurs parties : un seul fichier (moteur/tournoi-envoi.js, paquetDesParties).
  const envoyes = fichiers.length === 1 ? fichiers : [{ donnees: paquetDesParties(fichiers), nom: `${resume.evenement}_${resume.noir}-${resume.blanc}_parties.json` }];
  partagerDesFichiers(envoyes, resume.evenement, () => surMessage("Fichier enregistré : à envoyer à l'organisateur."), surMessage);
}

// Les tables de la ronde, pour les telephones des joueurs (saab : « l'organisateur envoie la table à chaque tél et tout
// se met en place », « mettre btn Exporter table ce serait plus clair ») : le tournoi sans ses parties, un seul fichier
// pour tous ; chacun l'importe (Importer) et touche ▶ sur sa ligne (interface/tournoi-table.js).
function envoyerLesTables(tournoi, surMessage) {
  // Ouvert chez un joueur, le tournoi est en lecture seule (interface/tournoi-joueurs.js).
  const fichier = { donnees: { ...tournoiSansLesParties(tournoi), pourLesJoueurs: true }, nom: `${evenementDuTournoiEnCours(tournoi)}_tables.json` };
  partagerDesFichiers([fichier], evenementDuTournoiEnCours(tournoi), () => surMessage("Fichier enregistré : à envoyer aux joueurs."), surMessage);
}

// Le partage du telephone, sinon le telechargement (`surTelechargement(nombre)`) ; `fichiers` : [{ donnees, nom }].
async function partagerDesFichiers(fichiers, titre, surTelechargement, surMessage) {
  const partageables = [fichiersAPartager(fichiers, ''), fichiersAPartager(fichiers, EXTENSION_PARTAGEABLE)].find((liste) => navigator.canShare?.({ files: liste }));
  if (partageables) {
    try {
      await navigator.share({ files: partageables, title: titre });
      return surMessage('');
    } catch (erreur) {
      if (erreur.name === 'AbortError') return surMessage('');
    }
  }
  for (const { donnees, nom } of fichiers) {
    if (!(await telechargerPartie(donnees, nom, SOUS_DOSSIERS_DES_EXPORTS.tournois))) return surMessage('');
    await new Promise((suite) => setTimeout(suite, ECART_ENTRE_TELECHARGEMENTS_ENVOI_MS));
  }
  surTelechargement(fichiers.length);
}
