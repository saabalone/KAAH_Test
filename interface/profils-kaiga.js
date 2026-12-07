// Les profils de KAIGA de l'utilisateur, ranges sur CET appareil a cote des profils integres (moteur/profils-kaiga.js),
// comme ceux de KAI++ (interface/profils-ia.js) : un stockage indisponible ne fait jamais planter, il laisse les integres.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : PROFILS_KAIGA_INTEGRES, NOM_PROFIL_KAIGA_PAR_DEFAUT, lireProfilKaiga,
// estProfilKaigaIntegre, STYLES_KAIGA, demarrerHistorique, DESCRIPTION_REGLAGES_KAIGA (moteur/profils-kaiga.js,
// moteur/historique-reglages.js), POIDS_KAIGA_PAR_DEFAUT, CLES_DES_POIDS_KAIGA (moteur/kaiga.js), nomDisponible
// (moteur/corbeille.js) viennent de fichiers charges avant celui-ci ou ne servent qu'une fois la page chargee.

const CLE_PROFILS_KAIGA = 'kaah-profils-kaiga';
// Les poids de KAIGA d'avant ses profils (v52 a v53.4, Reglages > Machine > KAIGA) : jamais effaces ; s'ils differaient de
// ceux par defaut, ils deviennent une fois un profil a soi, pour ne rien perdre.
const CLE_ANCIENS_POIDS_KAIGA = 'kaah-poids-kaiga';
const CLE_ANCIENS_POIDS_KAIGA_REPRIS = 'kaah-poids-kaiga-repris';

function lireProfilsKaigaPerso() {
  try {
    const bruts = JSON.parse(window.localStorage.getItem(CLE_PROFILS_KAIGA) ?? '[]');
    return Array.isArray(bruts) ? bruts.map(lireProfilKaiga).filter(Boolean) : [];
  } catch {
    return [];
  }
}

function ecrireProfilsKaigaPerso(profils) {
  try {
    window.localStorage.setItem(CLE_PROFILS_KAIGA, JSON.stringify(profils));
    return true;
  } catch {
    return false;
  }
}

// Les integres d'abord (toujours la), puis ceux de l'utilisateur, style apres style (Agressif, Normal, Defensif), par numero.
function listerProfilsKaiga() {
  const rang = (profil) => [STYLES_KAIGA.indexOf(profil.style), profil.numeroDePoids ?? 1];
  return [...PROFILS_KAIGA_INTEGRES, ...lireProfilsKaigaPerso()].sort((a, b) => {
    const [ra, rb] = [rang(a), rang(b)];
    return ra[0] - rb[0] || ra[1] - rb[1] || a.nom.localeCompare(b.nom, 'fr', { numeric: true });
  });
}

const trouverProfilKaiga = (nom) => listerProfilsKaiga().find((profil) => profil.nom === nom) ?? null;

// Enregistre `profil` (un profil a soi : jamais un integre) ; `ancienNom` : celui qu'il quitte, s'il a change de nom (une
// retouche qui change de style).
function enregistrerProfilKaiga(profil, ancienNom = profil.nom) {
  if (estProfilKaigaIntegre(profil.nom)) return false;
  const autres = lireProfilsKaigaPerso().filter((existant) => existant.nom !== profil.nom && existant.nom !== ancienNom);
  return ecrireProfilsKaigaPerso([...autres, profil]);
}

function supprimerProfilKaiga(nom) {
  return ecrireProfilsKaigaPerso(lireProfilsKaigaPerso().filter((profil) => profil.nom !== nom));
}

// Le profil que montre Reglages > Machine > KAIGA : le dernier choisi la, ou celui de la machine regardee dans la boite du nom.
// Retenu le temps de la page seulement : a chaque chargement, le Normal par defaut (saab, 2026-12-07 : « affiche tjs le Nor
// défaut au chargement »).
let profilKaigaMontre = null;

const lireProfilKaigaMontre = () => (profilKaigaMontre && trouverProfilKaiga(profilKaigaMontre) ? profilKaigaMontre : NOM_PROFIL_KAIGA_PAR_DEFAUT);

function retenirProfilKaigaMontre(nom) {
  profilKaigaMontre = nom;
}

// Une fois : les poids d'avant les profils, s'ils differaient de ceux par defaut, en profil a soi « Normal v3 » (ou le
// suivant), son historique « poids d'avant les profils ». `date` : formaterDateKAAWA.
function reprendreLesAnciensPoidsKaiga(date) {
  try {
    if (window.localStorage.getItem(CLE_ANCIENS_POIDS_KAIGA_REPRIS)) return null;
    window.localStorage.setItem(CLE_ANCIENS_POIDS_KAIGA_REPRIS, '1');
    const anciens = JSON.parse(window.localStorage.getItem(CLE_ANCIENS_POIDS_KAIGA) ?? 'null');
    if (!anciens || CLES_DES_POIDS_KAIGA.every((cle) => anciens[cle] === undefined || Number(anciens[cle]) === POIDS_KAIGA_PAR_DEFAUT[cle])) return null;
    const style = 'normal';
    const numeroDePoids = Math.max(1, ...listerProfilsKaiga().filter((profil) => profil.style === style).map((profil) => profil.numeroDePoids ?? 1)) + 1;
    const nom = nomDisponible(`${NOMS_STYLES_IA[style]} v${numeroDePoids}`, listerProfilsKaiga().map((profil) => profil.nom));
    const profil = demarrerHistorique(DESCRIPTION_REGLAGES_KAIGA, { nom, style, poids: poidsKaigaComplets(anciens), numeroDePoids, description: 'Vos poids de KAIGA d’avant les profils.' }, date, 'poids d’avant les profils');
    enregistrerProfilKaiga(profil);
    return profil.nom;
  } catch {
    return null;
  }
}
