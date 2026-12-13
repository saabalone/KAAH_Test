// Un telephone lache pendant une serie de PZL (moteur/tournoi-pzl.js) : un autre la reprend au bon PZL, avec le temps deja pris
// (saab, 2026-12-13 : « Autre téléphone : la série repart à zéro, c'est vrai que c'est avantageux mais comment faire pour être
// juste? »). Les PZL reussis et le temps etaient dans le telephone mort : l'organisateur les tape. Le temps propose est celui
// passe depuis qu'il a montre le QR, le plus que le joueur ait pu prendre : il n'est jamais avantage.
//
// Dans la ronde : suivis = { joueur: { depart (ms : son QR montre, ou ▶), reprise: { reussis, temps (secondes deja prises) } } }.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : avecLaRonde, MILLISECONDES_D_UNE_SECONDE (moteur/tournoi-pzl.js) viennent
// d'un fichier charge avant.

const suiviDuJoueur = (ronde, joueur) => ronde.suivis?.[joueur] ?? {};
const repriseDuJoueur = (ronde, joueur) => suiviDuJoueur(ronde, joueur).reprise ?? null;
// Son QR deja montre, ou deja repris.
const peutReprendreLesPzl = (ronde, joueur) => Boolean(ronde.suivis?.[joueur]);

function avecLeSuivi(tournoi, numeroRonde, joueur, suivi) {
  const ronde = tournoi.rondes[numeroRonde - 1];
  return avecLaRonde(tournoi, numeroRonde, { ...ronde, suivis: { ...ronde.suivis, [joueur]: suivi } });
}

// Montre plusieurs fois, la premiere heure compte.
function noterLeDepartDesPzl(tournoi, numeroRonde, joueur, maintenant) {
  const suivi = suiviDuJoueur(tournoi.rondes[numeroRonde - 1], joueur);
  return suivi.depart === undefined ? avecLeSuivi(tournoi, numeroRonde, joueur, { ...suivi, depart: maintenant }) : tournoi;
}

function tempsPrisAuPlus(ronde, joueur, maintenant) {
  const { depart = maintenant, reprise } = suiviDuJoueur(ronde, joueur);
  return Math.min(ronde.pzl.limite, Math.round((reprise?.temps ?? 0) + (maintenant - depart) / MILLISECONDES_D_UNE_SECONDE));
}

// Il reste toujours un PZL a jouer (tous reussis : le score se note) ; rien de reussi ni de pris : pas de reprise. L'heure du
// prochain QR sera un nouveau depart.
function noterLaRepriseDesPzl(tournoi, numeroRonde, joueur, { reussis, temps }) {
  const { limite, puzzles } = tournoi.rondes[numeroRonde - 1].pzl;
  const reprise = { reussis: Math.max(0, Math.min(puzzles.length - 1, reussis)), temps: Math.max(0, Math.min(limite, temps)) };
  return avecLeSuivi(tournoi, numeroRonde, joueur, reprise.reussis || reprise.temps ? { reprise } : {});
}
