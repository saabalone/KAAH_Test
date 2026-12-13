// Un tournoi TOUT en PZL (saab, 2026-12-13 : « on pourrait faire un tournoi tout en PZL sur ce principe de la pendule ») : pas
// d'adversaire, a chaque ronde tous attaquent la meme serie contre le solveur, une seule pendule par serie
// (moteur/tournoi-pzl.js). Le classement : le plus de PZL reussis sur toutes les rondes, puis le moins de temps.
//
// Sa ronde : { rencontres: [], exempt: null, pzl, seuls: [{ joueur, score }] } ; `score` : { reussis, temps }, ou null pas encore
// note. Une phase finale peut suivre, comme apres un suisse (moteur/tournoi-finale.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : LIMITE_DES_PZL_PAR_DEFAUT (moteur/tournoi-pzl.js), FORME_ABALONE
// (moteur/plateau.js) viennent de fichiers charges avant.

const SYSTEME_TOUT_EN_PZL = 'pzl';

const rondeToutEnPzl = (joueurs, limite) => ({ rencontres: [], exempt: null, pzl: { limite, puzzles: [] }, seuls: joueurs.map((joueur) => ({ joueur, score: null })) });

function commencerToutEnPzl(nom, joueurs, rondesPrevues, niveaux = {}) {
  return {
    nom,
    systeme: SYSTEME_TOUT_EN_PZL,
    rondesPrevues,
    partiesParRencontre: 1,
    billesPourGagner: FORME_ABALONE.ejectionsPourGagner,
    joueurs: [...joueurs],
    niveaux: { ...niveaux },
    rondes: [rondeToutEnPzl(joueurs, LIMITE_DES_PZL_PAR_DEFAUT)],
  };
}

// La serie suivante, vide, garde la duree de la derniere.
const avecLaSerieSuivante = (tournoi) => ({ ...tournoi, rondes: [...tournoi.rondes, rondeToutEnPzl(tournoi.joueurs, tournoi.rondes.at(-1).pzl.limite)] });
