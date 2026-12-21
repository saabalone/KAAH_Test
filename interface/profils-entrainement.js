// Les PROFILS d'Entrainement (phase 36 ; saab, 2026-10-08 : « comme les profils
// IA avec histo ») : le profil integre « Entraînement de KAAH » (jamais modifie :
// valider une retouche cree un nouveau profil, « Entraînement de KAAH_v2 ») et
// ceux de cet appareil (`kaah-profils-entrainement`), chacun avec ses versions
// (moteur/historique-reglages.js). Le profil ACTIF est celui que l'Entrainement joue.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : NOM_PROFIL_ENTRAINEMENT_INTEGRE,
// REGLES_ENTRAINEMENT_PAR_DEFAUT, valeursProfilEntrainement,
// reglagesDuProfilEntrainement, DESCRIPTION_PROFIL_ENTRAINEMENT
// (moteur/entrainement-profil.js), KAA_ENTRAINEMENT_SAAB, KAA_ENTRAINEMENT_GA_SAAB (donnees/kaa-entrainement.js),
// lireHistorique (moteur/historique-reglages.js), compacterVersionsEntrainement,
// deployerVersionsEntrainement (moteur/entrainement-versions.js), nomDisponible
// (moteur/corbeille.js), envoyerALaCorbeille (interface/corbeille.js, a l'usage),
// nomDeLaVersionIA (moteur/historique-profil-ia.js : le nom d'une version, _v2), FORME_ABALONE, FORME_GRAND_ABALONE
// (moteur/plateau.js) viennent de fichiers charges avant celui-ci.
//
// LE GRAND ABALONE (saab, 2026-12-02 : « Fais le tableau des ceintures comme Abalone, avec toutes les variantes qu'on a
// déjà, je remplirai ensuite les niveaux ») : ses ceintures ont leurs propres profils, ranges a part (`…-ga`), et leur
// profil integre « Entraînement GA de KAAH », exporte par saab lui aussi. Tout ce fichier sert le plateau de
// l'Entrainement (choisirPlateauDeLEntrainement : celui de la boite Entrainement) ; la boite fermee, celui « au repos » : le
// plateau du jeu d'Entrainement en cours, sinon celui de la partie affichee (index.html).

const CLE_PROFILS_ENTRAINEMENT = 'kaah-profils-entrainement';
const CLE_PROFIL_ENTRAINEMENT_ACTIF = 'kaah-profil-entrainement-actif';
// Ses regles : celles que saab a exportees pour KAAH_Test (donnees/kaa-entrainement.js,
// generer-profil-entrainement.js), sinon les valeurs de depart du code.
const PROFIL_ENTRAINEMENT_INTEGRE = Object.freeze({
  nom: NOM_PROFIL_ENTRAINEMENT_INTEGRE,
  regles: KAA_ENTRAINEMENT_SAAB ? valeursProfilEntrainement(KAA_ENTRAINEMENT_SAAB).regles : REGLES_ENTRAINEMENT_PAR_DEFAUT,
});
const NOM_PROFIL_ENTRAINEMENT_GA_INTEGRE = 'Entraînement GA de KAAH';
// Sans l'elagage des machines (saab, 2026-12-03 : « comme les niveaux seront déjà fonction de Elag il faut tout décocher ») :
// au Grand Abalone, chaque niveau de KAIGA porte deja son elagage.
const PROFIL_ENTRAINEMENT_GA_INTEGRE = Object.freeze({
  nom: NOM_PROFIL_ENTRAINEMENT_GA_INTEGRE,
  regles: Object.fromEntries(
    Object.entries(KAA_ENTRAINEMENT_GA_SAAB ? valeursProfilEntrainement(KAA_ENTRAINEMENT_GA_SAAB).regles : REGLES_ENTRAINEMENT_PAR_DEFAUT).filter(([cle]) => !/^c\d+iaElagage$/.test(cle))
  ),
});
const SUFFIXE_DES_CLES_ENTRAINEMENT_GA = '-ga';

let nomDuPlateauAuRepos = FORME_ABALONE.nom;
let nomDuPlateauDeLEntrainement = nomDuPlateauAuRepos;
const plateauDeLEntrainement = () => nomDuPlateauDeLEntrainement;
const entrainementAuGrandAbalone = () => nomDuPlateauDeLEntrainement === FORME_GRAND_ABALONE.nom;
function choisirPlateauDeLEntrainement(nom) {
  nomDuPlateauDeLEntrainement = nom;
}
function definirPlateauDeLEntrainementAuRepos(nom = FORME_ABALONE.nom) {
  nomDuPlateauAuRepos = nom;
  remettreLePlateauDeLEntrainement();
}
const remettreLePlateauDeLEntrainement = () => choisirPlateauDeLEntrainement(nomDuPlateauAuRepos);
// Le resultat de `faire()`, sur le plateau `nom` le temps de l'appel.
function avecLePlateauDeLEntrainement(nom, faire) {
  const avant = nomDuPlateauDeLEntrainement;
  choisirPlateauDeLEntrainement(nom);
  try {
    return faire();
  } finally {
    choisirPlateauDeLEntrainement(avant);
  }
}
const profilEntrainementIntegre = () => (entrainementAuGrandAbalone() ? PROFIL_ENTRAINEMENT_GA_INTEGRE : PROFIL_ENTRAINEMENT_INTEGRE);
const cleEntrainementDuPlateau = (cle) => (entrainementAuGrandAbalone() ? cle + SUFFIXE_DES_CLES_ENTRAINEMENT_GA : cle);

// Un profil relu, ou null sans nom ; un historique abime est oublie.
function lireProfilEntrainement(brut) {
  if (!brut || typeof brut.nom !== 'string' || brut.nom.trim() === '') return null;
  return { nom: brut.nom.trim(), ...valeursProfilEntrainement(brut), ...(lireHistorique(DESCRIPTION_PROFIL_ENTRAINEMENT, brut) ?? {}) };
}

// `garder(brut)` : ceux a lire ; deplier l'historique de chaque profil coute cher (saab, 2026-12-20 : le dernier coup d'un PZL de
// ceinture s'affichait 7 s apres son son, a lire tous ses profils a chaque fois qu'on cherchait le profil actif).
function lireProfilsEntrainementPerso(garder = () => true) {
  try {
    const bruts = JSON.parse(window.localStorage.getItem(cleEntrainementDuPlateau(CLE_PROFILS_ENTRAINEMENT)) ?? '[]');
    if (!Array.isArray(bruts)) return [];
    // Les versions sont rangees au plus court (moteur/entrainement-versions.js).
    return bruts.filter(garder).map((brut) => lireProfilEntrainement(Array.isArray(brut?.historique) ? { ...brut, historique: deployerVersionsEntrainement(brut.historique) } : brut)).filter(Boolean);
  } catch {
    return [];
  }
}

// Renvoie si l'ecriture a reussi : stockage plein (ou absent), rien n'est ecrit, et
// l'appelant le dit (saab, 2026-10-15 : un echec ne doit jamais perdre un profil —
// interface/entrainement-reglages-fichiers.js).
function ecrireProfilsEntrainementPerso(profils) {
  const ranges = profils.map((profil) => (profil.historique ? { ...profil, historique: compacterVersionsEntrainement(profil.historique) } : profil));
  try {
    window.localStorage.setItem(cleEntrainementDuPlateau(CLE_PROFILS_ENTRAINEMENT), JSON.stringify(ranges));
    return true;
  } catch {
    return false;
  }
}

function listerProfilsEntrainement() {
  return [profilEntrainementIntegre(), ...lireProfilsEntrainementPerso()];
}

// L'integre d'abord, comme dans la liste ; sinon seul le profil de ce nom est lu.
const trouverProfilEntrainement = (nom) =>
  nom === profilEntrainementIntegre().nom
    ? profilEntrainementIntegre()
    : lireProfilsEntrainementPerso((brut) => typeof brut?.nom === 'string' && brut.nom.trim() === nom)[0] ?? null;
const estProfilEntrainementIntegre = (nom) => nom === profilEntrainementIntegre().nom;

function profilEntrainementActif() {
  try {
    return trouverProfilEntrainement(window.localStorage.getItem(cleEntrainementDuPlateau(CLE_PROFIL_ENTRAINEMENT_ACTIF))) ?? profilEntrainementIntegre();
  } catch {
    return profilEntrainementIntegre();
  }
}

function choisirProfilEntrainementActif(nom) {
  try {
    window.localStorage.setItem(cleEntrainementDuPlateau(CLE_PROFIL_ENTRAINEMENT_ACTIF), nom);
  } catch {
    // le choix ne survivra pas au rechargement
  }
}

// Ce que le jeu lit du profil actif (moteur/entrainement-profil.js).
function reglagesDeLEntrainement() {
  return reglagesDuProfilEntrainement(profilEntrainementActif());
}

// Range `profil` sous le nom de sa version courante (« _v3 »), a la place de
// `ancienNom` ; un nom deja pris recoit « (2) ». Renvoie le nom, ou null si le
// navigateur a refuse de l'ecrire (rien n'a change).
function enregistrerProfilEntrainement(ancienNom, profil) {
  const autres = lireProfilsEntrainementPerso().filter((existant) => existant.nom !== ancienNom);
  const pris = [profilEntrainementIntegre().nom, ...autres.map((existant) => existant.nom)];
  const voulu = nomDeLaVersionIA(profil.nom, profil.courante ?? 1);
  let nom = voulu;
  for (let rang = 2; pris.includes(nom); rang++) nom = `${voulu} (${rang})`;
  return ecrireProfilsEntrainementPerso([...autres, { ...profil, nom }]) ? nom : null;
}

// Un profil de plus (importe d'un fichier), sous son nom, ou « nom (2) » s'il est pris.
// Renvoie le nom, ou null (stockage plein).
function ajouterProfilEntrainement(brut) {
  const profil = lireProfilEntrainement(brut);
  if (!profil) return null;
  const nom = nomDisponible(profil.nom, listerProfilsEntrainement().map((existant) => existant.nom));
  return ecrireProfilsEntrainementPerso([...lireProfilsEntrainementPerso(), { ...profil, nom }]) ? nom : null;
}

// Supprimer un profil l'envoie a la corbeille (saab, 2026-10-14 : « ajouter une corbeille
// pour supprimer les profils » ; interface/corbeille.js), avec toutes ses versions.
const GENRE_CORBEILLE_PROFILS_ENTRAINEMENT = 'profils-entrainement';
function supprimerProfilEntrainement(nom) {
  const profils = lireProfilsEntrainementPerso();
  const supprime = profils.find((profil) => profil.nom === nom);
  // La corbeille d'abord : si elle ne peut pas le garder, il reste ou il est.
  if (supprime && !envoyerALaCorbeille(GENRE_CORBEILLE_PROFILS_ENTRAINEMENT, { ...supprime, plateau: plateauDeLEntrainement(), historique: supprime.historique ? compacterVersionsEntrainement(supprime.historique) : undefined })) return false;
  return ecrireProfilsEntrainementPerso(profils.filter((profil) => profil.nom !== nom));
}

// Un profil qui revient de la corbeille : sous son nom, ou « nom (2) » s'il est repris — parmi ceux de son plateau
// (sans plateau : Abalone, d'avant le Grand Abalone).
function restaurerProfilEntrainement(brut) {
  return avecLePlateauDeLEntrainement(brut?.plateau ?? FORME_ABALONE.nom, () => restaurerProfilEntrainementDuPlateau(brut));
}
function restaurerProfilEntrainementDuPlateau(brut) {
  const profil = lireProfilEntrainement(Array.isArray(brut?.historique) ? { ...brut, historique: deployerVersionsEntrainement(brut.historique) } : brut);
  if (!profil) return false;
  const pris = listerProfilsEntrainement().map((existant) => existant.nom);
  return ecrireProfilsEntrainementPerso([...lireProfilsEntrainementPerso(), { ...profil, nom: nomDisponible(profil.nom, pris) }]);
}
