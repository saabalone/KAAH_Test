// Les FICHIERS d'un profil d'Entrainement (extrait d'interface/entrainement-reglages.js,
// regle des 200 lignes) : l'export pour KAAH_Test, la copie de secours d'une retouche
// que le navigateur n'a pas pu enregistrer, et l'import d'un tel fichier. Saab,
// 2026-10-15 : « Valider le profil alors que j'avais rempli tous les tableaux ceinture,
// alerte "navigateur plein", clic OK et profil non validé et disparu !! » — le stockage
// du navigateur (environ 5 Mo pour tout KAAH) refuse d'ecrire quand il est plein : rien
// ne doit alors se perdre.
//
// Pas d'import ni d'export (voir moteur/plateau.js) :
// valeursProfilEntrainement (moteur/entrainement-profil.js), ajouterProfilEntrainement, profilEntrainementIntegre,
// entrainementAuGrandAbalone (interface/profils-entrainement.js), telechargerTexte, choisirFichiersTexte
// (interface/fichiers.js), formaterDateKAAWA (interface/sauvegarde.js),
// texteDeLaPlace, placeParZone (moteur/place-stockage.js), exportAutomatiqueActif (interface/sauvegarde-complete.js), profilEntrainementActif,
// estProfilEntrainementIntegre, enregistrerProfilEntrainement (interface/profils-entrainement.js), demarrerHistorique,
// validerVersion (moteur/historique-reglages.js) viennent de fichiers charges
// avant celui-ci.


// Le fichier d'un profil : { nom, depuis, date, regles } (le format de
// KAA_entrainement_saab.json, generer-profil-entrainement.js).
const texteDuProfilEntrainement = (nom, depuis, regles) => `${JSON.stringify({ nom, depuis, date: formaterDateKAAWA(new Date()), regles }, null, 2)}\n`;

// Saab, 2026-10-10 : ses prereglages vivent dans son navigateur ; ce fichier les porte
// dans KAAH_Test (generer-profil-entrainement.js, publier-kaah.js).
// Au Grand Abalone, un fichier a part (KAA_entrainement_GA_saab.json), au nom de son profil integre.
function exporterProfilPourKAAHTest(profil) {
  const fichier = entrainementAuGrandAbalone() ? 'KAA_entrainement_GA_saab.json' : 'KAA_entrainement_saab.json';
  // publier-kaah.js le cherche dans ce sous-dossier, et dans les Telechargements.
  telechargerTexte(texteDuProfilEntrainement(profilEntrainementIntegre().nom, profil.nom, valeursProfilEntrainement(profil).regles), fichier, 'application/json', SOUS_DOSSIERS_DES_EXPORTS.entrainement);
}

// La copie de secours des retouches que le navigateur n'a pas pu garder : sans question, qui pourrait la perdre.
function sauverLesRetouchesEnFichier(regles, nom) {
  const date = formaterDateKAAWA(new Date());
  telechargerTexte(texteDuProfilEntrainement(`${nom}_secours`, nom, regles), `KAA_entrainement_secours_${date}.json`, 'application/json', SOUS_DOSSIERS_DES_EXPORTS.entrainement, true);
}

function messageDuStockagePlein(copieTelechargee) {
  const rienDePerdu = `Rien n’est perdu : vos retouches restent en orange dans le tableau, et une copie vient d’être téléchargée (KAA_entrainement_secours_…json), à reprendre avec « Importer un profil ». Vous pouvez donc sortir : Fermer, puis Abandonner les retouches.

`;
  return `Le profil n’a PAS pu être enregistré : le stockage du navigateur est plein (ou indisponible).

${copieTelechargee ? rienDePerdu : ''}Ce qui occupe le stockage : ${texteDeLaPlace(placeParZone(taillesDuStockage()))}

Pour faire de la place : videz les corbeilles, supprimez des parties de Mes parties (exportées d’abord), puis recommencez.`;
}

// Enregistre (`enregistrer()` : faux ou null si le navigateur refuse). Refuse : la boite du stockage plein propose de
// faire de la place, puis reessaie toute seule (interface/stockage-plein.js, `faireDeLaPlace`) — sauf si l'export
// automatique est decoche, ou si ca n'a pas suffi : une alerte dit quoi faire. `sauver()` (facultatif) : la copie de
// secours de ce qui n'a finalement pas ete enregistre.
function enregistrerOuFaireDeLaPlace(enregistrer, faireDeLaPlace, surReussite, sauver = null) {
  const essayer = () => {
    const resultat = enregistrer();
    if (resultat) surReussite(resultat);
    return Boolean(resultat);
  };
  const abandonner = () => {
    sauver?.();
    window.alert(messageDuStockagePlein(sauver !== null));
  };
  if (essayer()) return;
  if (!exportAutomatiqueActif()) abandonner();
  else faireDeLaPlace({ reessayer: () => essayer() || abandonner(), renoncer: () => sauver?.() });
}

// Importer un profil depuis son fichier (une copie de secours, un export pour
// KAAH_Test) : il s'ajoute sous son nom d'origine (`depuis`), renomme s'il est pris.
// `surImporte(nom)` ; `faireDeLaPlace` : si le stockage est plein.
function importerUnProfilEntrainement(faireDeLaPlace, surImporte) {
  choisirFichiersTexte('.json,application/json', false, ([fichier]) => {
    let contenu;
    try {
      contenu = JSON.parse(fichier.texte);
    } catch {
      return window.alert(`${fichier.nom} n’est pas un fichier de profil (JSON illisible).`);
    }
    if (!contenu?.regles || typeof contenu.regles !== 'object') return window.alert(`${fichier.nom} n’est pas un fichier de profil d’Entraînement (pas de règles).`);
    const brut = { nom: String(contenu.depuis ?? contenu.nom ?? 'Profil importé'), regles: contenu.regles };
    enregistrerOuFaireDeLaPlace(() => ajouterProfilEntrainement(brut), faireDeLaPlace, surImporte);
  });
}

// Valide `brouillon` (les retouches en orange) dans une nouvelle version du profil actif, puis `surEnregistre(nom)`. Sinon
// (stockage plein), rien ne se perd : les retouches restent en orange, et partent dans une copie de secours (saab,
// 2026-10-15 : « profil non validé et disparu !! »).
function validerLeBrouillonDuProfil(description, brouillon, faireDeLaPlace, surEnregistre) {
  const date = formaterDateKAAWA(new Date());
  let profil = profilEntrainementActif();
  // Le profil integre ne change jamais : sa retouche validee en devient un nouveau.
  if (estProfilEntrainementIntegre(profil.nom)) profil = demarrerHistorique(description, { ...profil }, date, `depuis ${profil.nom}`);
  const ancien = profil.nom;
  const valide = validerVersion(description, profil, brouillon, date);
  enregistrerOuFaireDeLaPlace(() => enregistrerProfilEntrainement(ancien, valide), faireDeLaPlace, surEnregistre, () => sauverLesRetouchesEnFichier(brouillon.regles, ancien));
}
