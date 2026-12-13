// Un tour de la phase finale en PZL contre le solveur (saab, 2026-12-13 : « on pourrait faire des finales en PZL contre IA
// (solver), on donne 1 ou plusieurs PZL en attaque et le départage se fait au tps si besoin »). Chaque joueur du match attaque
// les memes PZL, sur son telephone et quand il veut, avec une seule pendule pour tous (saab : « pouvoir enchainer des PZL avec
// la même pendule, on passe au suivant qd le précédent est réussi », « un PZL raté n'arrête pas la pendule »).
//
// ronde.pzl = { limite (secondes pour tous les PZL), puzzles: [{ nom, position, plateau }] } ; rencontre.scores = { noir, blanc } :
// { reussis, temps } de chacun (temps : celui de la pendule au dernier PZL reussi). Les deux notes, l'unique case de la rencontre (resultats) recoit son gagnant :
// « a noter », Tour suivant et le classement marchent comme pour des parties.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : rondeSansResultat (moteur/tournoi-marathon.js), placesDuTour
// (moteur/tournoi-finale.js) ne servent qu'a l'appel.

const LIMITE_DES_PZL_PAR_DEFAUT = 600;
const MILLISECONDES_D_UNE_SECONDE = 1000;
const SECONDES_D_UNE_MINUTE = 60;
const FIN_EN_PZL = 'pzl';

const aucunScore = (ronde) => !ronde.rencontres.some(({ scores }) => scores?.noir || scores?.blanc) && !(ronde.seuls ?? []).some(({ score }) => score);
const pzlModifiables = (ronde) => Boolean(ronde?.finale || ronde?.seuls) && rondeSansResultat(ronde) && aucunScore(ronde);

const avecLaRonde = (tournoi, numeroRonde, nouvelle) => ({ ...tournoi, rondes: tournoi.rondes.map((ronde, index) => (index === numeroRonde - 1 ? nouvelle : ronde)) });

// `pzl` null : le tour revient aux parties, a son format. null : refuse (pas un tour de finale, ou deja un resultat).
function changerLesPzlDeLaRonde(tournoi, numeroRonde, pzl) {
  const { suivis, ...ronde } = tournoi.rondes[numeroRonde - 1]; // une autre serie : moteur/tournoi-pzl-reprise.js
  if (!pzlModifiables(ronde)) return null;
  // Tout en PZL (moteur/tournoi-tout-pzl.js) : une autre serie, jamais des parties.
  if (ronde.seuls) return pzl && avecLaRonde(tournoi, numeroRonde, { ...ronde, pzl });
  const { pzl: ancien, ...sansPzl } = ronde;
  const cases = pzl ? 1 : ronde.suite ? ronde.suite.length * ronde.partiesParVariante : 2 * ronde.format.parCamp; // moteur/tournoi-finale-variantes.js
  const rencontres = ronde.rencontres.map(({ scores, ...rencontre }) => ({ ...rencontre, resultats: Array(cases).fill(null) }));
  return avecLaRonde(tournoi, numeroRonde, { ...sansPzl, ...(pzl ? { pzl } : {}), rencontres });
}

// Les PZL choisis d'avance (tournoi.pzlPrevus : { nombre de places du tour: pzl }, 2 pour la finale ; R1, R2... les rondes d'un
// tournoi tout en PZL) vont au tour qui vient d'etre
// apparie (saab, 2026-12-13 : « préparer des suites de tournoi »). Rien de prevu : le tournoi tel quel.
const cleDeLaRondePrevue = (numero) => `R${numero}`;
function avecLesPzlPrevus(tournoi) {
  const ronde = tournoi.rondes.at(-1);
  const cle = ronde.seuls ? cleDeLaRondePrevue(tournoi.rondes.length) : ronde.finale && placesDuTour(ronde).length;
  const prevus = cle ? tournoi.pzlPrevus?.[cle] : null;
  return (prevus?.puzzles.length && changerLesPzlDeLaRonde(tournoi, tournoi.rondes.length, prevus)) || tournoi;
}

// Le plus de PZL reussis ; a egalite, le moins de temps ; encore a egalite, la meilleure tete de serie, qui est notee Noir
// (moteur/tournoi-finale.js). null : il manque un score.
function campGagnantDesPzl({ scores }) {
  if (!scores?.noir || !scores?.blanc) return null;
  const { noir, blanc } = scores;
  if (noir.reussis !== blanc.reussis) return noir.reussis > blanc.reussis ? 'noir' : 'blanc';
  return blanc.temps < noir.temps ? 'blanc' : 'noir';
}

const campDuJoueurDansLaRencontre = (rencontre, joueur) => ['noir', 'blanc'].find((camp) => rencontre[camp] === joueur) ?? null;

// `score` null : efface.
function noterLeScoreDesPzl(tournoi, numeroRonde, joueur, score) {
  const ronde = tournoi.rondes[numeroRonde - 1];
  if (ronde.seuls) return avecLaRonde(tournoi, numeroRonde, { ...ronde, seuls: ronde.seuls.map((seul) => (seul.joueur === joueur ? { joueur, score } : seul)) });
  const rencontres = ronde.rencontres.map((rencontre) => {
    const camp = campDuJoueurDansLaRencontre(rencontre, joueur);
    if (!camp) return rencontre;
    const { [camp]: ancien, ...autre } = rencontre.scores ?? {};
    const notee = { ...rencontre, scores: score ? { ...autre, [camp]: score } : autre };
    const vainqueur = campGagnantDesPzl(notee);
    return { ...notee, resultats: [vainqueur && { vainqueur, billesNoir: 0, billesBlanc: 0, fin: FIN_EN_PZL }] };
  });
  return avecLaRonde(tournoi, numeroRonde, { ...ronde, rencontres });
}

// L'epreuve sur le telephone d'un joueur : { evenement, ronde, joueur, limite, puzzles }, et son etat : `reussis` (le PZL a jouer
// est le suivant), `utilise` (secondes deja prises), `temps` (celles du dernier reussi), `depuis` (ms : la pendule court depuis
// cet instant sans partie finie pour la mesurer), `arretee`.
// `reprise` (moteur/tournoi-pzl-reprise.js) : commencee sur un autre telephone. L'heure du dernier reussi n'est pas connue :
// tout le temps pris compte.
function epreuveNeuve(recue) {
  const { reussis, temps } = recue.reprise ?? { reussis: 0, temps: 0 };
  return { ...recue, reussis, utilise: temps, temps: reussis ? temps : 0, depuis: null, arretee: false };
}
const utiliseJusqua = ({ utilise, depuis }, maintenant) => utilise + (depuis === null ? 0 : (maintenant - depuis) / MILLISECONDES_D_UNE_SECONDE);
const resteDeLEpreuve = (epreuve, maintenant) => Math.max(0, epreuve.limite - utiliseJusqua(epreuve, maintenant));
const epreuveFinie = (epreuve, maintenant) => epreuve.arretee || epreuve.reussis === epreuve.puzzles.length || resteDeLEpreuve(epreuve, maintenant) === 0;
const commencerUnEssai = (epreuve, maintenant) => ({ ...epreuve, utilise: utiliseJusqua(epreuve, maintenant), depuis: maintenant });
// `secondes` : celles de la pendule du joueur dans cet essai (la reflexion du solveur n'y est pas). Rate, la pendule continue
// jusqu'au prochain essai ; reussi, elle attend le PZL suivant, que le joueur n'a pas encore vu.
function finirUnEssai(epreuve, reussi, secondes, maintenant) {
  const utilise = epreuve.utilise + secondes;
  return reussi ? { ...epreuve, utilise, temps: utilise, reussis: epreuve.reussis + 1, depuis: null } : { ...epreuve, utilise, depuis: maintenant };
}
const arreterLEpreuve = (epreuve) => ({ ...epreuve, arretee: true });
const scoreDeLEpreuve = ({ reussis, temps }) => ({ reussis, temps: Math.round(temps) });

// [{ joueur, score (ou null) }], de table en table.
const scoresDeLaRonde = (ronde) => ronde.seuls ?? ronde.rencontres.flatMap((rencontre) => ['noir', 'blanc'].map((camp) => ({ joueur: rencontre[camp], score: rencontre.scores?.[camp] ?? null })));

// Un score arrive du telephone d'un joueur ; null : pas sa place, ou deja note.
function placerLeScoreRecu(tournoi, { ronde: numeroRonde, joueur, score }) {
  const ronde = tournoi.rondes[numeroRonde - 1];
  const place = ronde?.pzl && scoresDeLaRonde(ronde).find((un) => un.joueur === joueur);
  if (!place || place.score) return null;
  return noterLeScoreDesPzl(tournoi, numeroRonde, joueur, score);
}

// Le QR d'un joueur, le plus court possible (moteur/qr-tournoi.js) : un PZL que tout telephone a (`trouver(nom)` :
// { position, plateau }, ou null) n'y est que par son nom.
function donneesDeLEpreuve({ evenement, ronde, joueur, limite, puzzles, reprise }, trouver) {
  const z = puzzles.map(({ nom, position, plateau }) => {
    const connu = trouver(nom);
    return connu?.position === position && connu.plateau === plateau ? nom : { n: nom, p: position, g: plateau };
  });
  return { e: evenement, n: ronde, j: joueur, l: limite, z, ...(reprise ? { r: [reprise.reussis, reprise.temps] } : {}) };
}
// Un PZL absent de ce telephone y a `position` null.
function epreuveDuQr(d, trouver) {
  const puzzles = d.z.map((z) => {
    if (typeof z !== 'string') return { nom: z.n, position: z.p, plateau: z.g };
    const connu = trouver(z);
    return { nom: z, position: connu?.position ?? null, plateau: connu?.plateau ?? null };
  });
  return { evenement: d.e, ronde: d.n, joueur: d.j, limite: d.l, puzzles, ...(d.r ? { reprise: { reussis: d.r[0], temps: d.r[1] } } : {}) };
}

const donneesDuScore = ({ evenement, ronde, joueur }, { reussis, temps }) => ({ e: evenement, n: ronde, j: joueur, g: reussis, t: temps });
const scoreDuQr = (d) => ({ evenement: d.e, ronde: d.n, joueur: d.j, score: { reussis: d.g, temps: d.t } });

// Le temps d'un score, tape ou affiche : « 1:23 », ou des secondes.
function lireLeTempsTape(texte) {
  const morceaux = /^\s*(?:(\d+):)?(\d+)\s*$/.exec(texte);
  return morceaux ? Number(morceaux[1] ?? 0) * SECONDES_D_UNE_MINUTE + Number(morceaux[2]) : null;
}
const ecrireLeTemps = (secondes) => `${Math.floor(secondes / SECONDES_D_UNE_MINUTE)}:${String(secondes % SECONDES_D_UNE_MINUTE).padStart(2, '0')}`;
