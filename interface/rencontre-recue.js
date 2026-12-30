// La rencontre recue par QR code (saab, 2026-12-11 : apres avoir scanne la revanche, « dans le tél j'ai eu le tableau
// de l'organisateur [...] et la 2me partie remplis 0-0 Abandon ») : le QR d'une table porte toutes les parties de la
// rencontre (interface/qr-lien.js). Le telephone qui l'a recu est celui d'un joueur pour ces parties : elles ne se
// notent jamais dans un tournoi d'ici (meme s'il en garde une copie), et Partie suivante les enchaine sans tournoi.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : fichiersDeLaRencontre (interface/tournoi-envoi.js) vient d'un
// fichier charge avant ou ne sert qu'a la fin d'une partie.

const CLE_RENCONTRE_RECUE = 'kaah-rencontre-recue';

function memoriserLaRencontreRecue(parties) {
  try {
    window.localStorage.setItem(CLE_RENCONTRE_RECUE, JSON.stringify(parties));
  } catch {
    // Stockage plein ou interdit : la partie se joue quand meme, sans Partie suivante.
  }
}

function lireLaRencontreRecue() {
  try {
    return JSON.parse(window.localStorage.getItem(CLE_RENCONTRE_RECUE)) ?? [];
  } catch {
    return [];
  }
}

const nomDeBaseComparable = (nom) => nomComparable(nomSansLesHandicaps(String(nom)));
const memesJoueursQue = (partie, resume) =>
  (partie.joueurs.noir === resume.noir && partie.joueurs.blanc === resume.blanc) || (partie.joueurs.noir === resume.blanc && partie.joueurs.blanc === resume.noir);

// Vrai si la partie finie `resume` (moteur/historique-joueurs.js) est une partie de la rencontre recue.
const estDeLaRencontreRecue = (resume) => lireLaRencontreRecue().some((partie) => partie.evenement === resume.evenement && memesJoueursQue(partie, resume));

// La partie de la rencontre recue qui suit celles deja finies ici, ou null (c'etait la derniere).
// Au format « gagner dans les 2 camps », la rencontre finit des qu'elle est decidee (moteur/tournoi-format.js).
function partieSuivanteDeLaRencontreRecue(resume) {
  if (!estDeLaRencontreRecue(resume)) return null;
  const parties = lireLaRencontreRecue();
  // Le QR d'une variante suivante : les parties des variantes d'avant ne comptent pas.
  const deCesVariantes = (jouee) => parties.some((partie) => partie.plateau === (jouee.plateau ?? FORME_ABALONE.nom) && nomDeBaseComparable(partie.nom) === nomDeBaseComparable(jouee.variante));
  const jouees = resultatsJouesDeLaRencontre(resume, parties[0].suiteDeRencontre ? deCesVariantes : undefined);
  if (!encoreUnePartie(jouees, parties[0].format, parties.length)) return null;
  return parties[jouees.length] ?? null;
}

// Les variantes faites pour un tournoi, recues par leur QR a part (moteur/qr-tournoi.js) : { 'plateau|nom': position }.
// Le QR d'une table peut alors ne porter que leur nom (interface/qr-lien.js).
const CLE_VARIANTES_RECUES = 'kaah-variantes-recues';
function lireLesVariantesRecues() {
  try {
    return JSON.parse(window.localStorage.getItem(CLE_VARIANTES_RECUES)) ?? {};
  } catch {
    return {};
  }
}
function retenirLaVarianteRecue({ nom, position, plateau }) {
  const cle = `${plateau}|${nomEntierDuQr(nom, plateau)}`; // interface/qr-lien.js
  const { [cle]: ancienne, ...autres } = lireLesVariantesRecues(); // recue a nouveau : elle redevient la derniere
  try {
    window.localStorage.setItem(CLE_VARIANTES_RECUES, JSON.stringify({ ...autres, [cle]: position }));
  } catch {
    // Stockage plein ou interdit : le QR de la table devra porter la position.
  }
}
// Les positions recues pour `nomDeBase`, la derniere recue d'abord : des billes enlevees changent le nom (« _1_X (13_14) _0 »),
// la variante reste celle de X (moteur/noms-des-variantes.js, nomSansLesHandicaps).
const positionsDesVariantesRecues = (plateau, nomDeBase) =>
  Object.entries(lireLesVariantesRecues()).filter(([cle]) => cle.startsWith(`${plateau}|`) && nomSansLesHandicaps(cle.slice(plateau.length + 1)) === nomDeBase).map(([, position]) => position).reverse();
