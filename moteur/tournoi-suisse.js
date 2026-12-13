// LE TOURNOI SUISSE (saab, 2026-12-10 : « on pourrait ajouter la création de tournoi
// suisse, on entre les noms ça affiche les rencontres, on rentre les résultats,
// etc... »). Pur : interface/tournoi.js le garde et l'affiche.
// Pas d'import ni d'export (voir moteur/plateau.js) : billesDeLaRonde (moteur/tournoi-marathon.js), CEINTURES, PREMIER_DAN,
// CEINTURE_LA_PLUS_HAUTE (moteur/entrainement.js), victoireEnBerserk (moteur/berserk.js) viennent de fichiers charges avant celui-ci.
//
// Le principe du suisse : a chaque ronde, on joue contre un adversaire du meme
// nombre de points, jamais deux fois le meme. Choix de saab (2026-12-10) :
// - un resultat = le vainqueur et les billes ejectees de chaque camp (6-3) ;
// - a egalite de points : Buchholz (les points des adversaires), puis billes
//   ejectees moins billes perdues ;
// - les machines s'inscrivent comme des joueurs (leur partie se joue dans KAAH,
//   le resultat se tape a la main).
//
// - le niveau d'un joueur, quand on le connait (saab : « par ex. sa ceinture » ;
//   « il n'y en aura qu'un qui servira de création » : l'appareil de l'organisateur
//   ne connait pas les ceintures des autres) : tape apres le nom, « Ana : Verte ».
//
// - plusieurs parties par rencontre (saab : « plusieurs matchs par tour, avec
//   revanche ») : chacun prend Noir a son tour ; chaque partie gagnee vaut un point.
//
// tournoi = { numero (donne par interface/tournoi.js), nom, rondesPrevues, partiesParRencontre, billesPourGagner, joueurs: [nom], niveaux: { nom: texte }, rondes: [ronde] } ;
// ronde = { rencontres: [{ noir, blanc, resultats: [resultat] }], exempt: nom | null } ;
// `noir` et `blanc` : les couleurs de la 1re partie, inversees a chaque revanche ;
// resultat = null | { vainqueur: 'noir' | 'blanc' | null (nulle), billesNoir, billesBlanc, fin }, dans les
// couleurs de SA partie (billesNoir : les billes que Noir a ejectees). Rien n'est
// modifie sur place : chaque fonction rend un nouveau tournoi.
// Les appariements : moteur/tournoi-suisse-appariement.js.

const POINTS_PAR_VICTOIRE = 1;
// La nulle (saab, 2026-12-11 : « il n'y a pas de choix Nulle ») : un demi-point chacun.
const FIN_NULLE = 'nulle';
const POINTS_DE_LA_NULLE = POINTS_PAR_VICTOIRE / 2;
// Le joueur sans adversaire (nombre impair) marque comme s'il avait gagne : la
// regle habituelle des tournois suisses ; il ne l'est jamais deux fois.
const POINTS_DE_L_EXEMPTION = 1;

// Un nom par ligne, suivi s'il est connu de son niveau apres deux-points. Deux joueurs
// du meme nom ne se distingueraient plus au classement : les doublons sont rendus a
// part, pour que l'interface le dise.
const SEPARATEUR_DU_NIVEAU = ':';
const nomSansAccentNiCasse = (nom) => nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function lireLesNomsDuTournoi(texte) {
  const noms = [];
  const doublons = [];
  const niveaux = {};
  for (const ligne of texte.split('\n')) {
    const rang = ligne.indexOf(SEPARATEUR_DU_NIVEAU);
    const nom = (rang < 0 ? ligne : ligne.slice(0, rang)).trim();
    const niveau = rang < 0 ? '' : ligne.slice(rang + 1).trim();
    if (!nom) continue;
    // Sans accent ni casse (saab : « Avertir si des joueurs ont le même nom ») : l'import des resultats les confondrait.
    const premier = noms.find((autre) => nomSansAccentNiCasse(autre) === nomSansAccentNiCasse(nom));
    if (premier) {
      if (!doublons.includes(premier)) doublons.push(premier);
      continue;
    }
    noms.push(nom);
    if (niveau) niveaux[nom] = niveau;
  }
  return { noms, doublons, niveaux };
}

// Le grade d'un niveau tape (moteur/entrainement.js, CEINTURES) : le nom d'une ceinture
// (« Verte »), ou un Dan (« 2e Dan », « Noire, 3e Dan ») ; null pour tout autre niveau.
const DAN_TAPE = /(\d+)\s*(er|e|ème|eme)?\s*dan/i;
function gradeDuNiveau(niveau) {
  const texte = String(niveau ?? '').trim().toLowerCase();
  const dan = DAN_TAPE.exec(texte);
  if (dan) return Math.min(CEINTURE_LA_PLUS_HAUTE, PREMIER_DAN + Number(dan[1]) - 1);
  const grade = CEINTURES.findIndex((ceinture) => !ceinture.dan && ceinture.nom.toLowerCase() === texte);
  return grade < 0 ? null : grade;
}

// Pour la ronde 1 (la moitie haute contre la moitie basse) : les niveaux connus du plus
// haut au plus bas, puis les autres dans l'ordre tape. `niveau(nom)` : un nombre, ou null.
function rangerParNiveau(noms, niveau) {
  const connus = noms.filter((nom) => niveau(nom) !== null && niveau(nom) !== undefined);
  const inconnus = noms.filter((nom) => !connus.includes(nom));
  return [...connus.sort((a, b) => niveau(b) - niveau(a)), ...inconnus];
}

// Sans nom (saab, 2026-12-10 : « date 20261210 si on n'a pas rempli le nom ») : la date du jour, AAAAMMJJ.
const deuxChiffres = (nombre) => String(nombre).padStart(2, '0');
const nomDuTournoiParDefaut = (date) => `${date.getFullYear()}${deuxChiffres(date.getMonth() + 1)}${deuxChiffres(date.getDate())}`;

// Assez de rondes pour qu'un seul joueur finisse avec toutes ses victoires.
function nombreDeRondesConseille(nombreDeJoueurs) {
  return Math.max(1, Math.ceil(Math.log2(nombreDeJoueurs)));
}

// Au-dela, quelqu'un devrait revoir un adversaire.
function nombreDeRondesPossible(nombreDeJoueurs) {
  return nombreDeJoueurs % 2 ? nombreDeJoueurs : nombreDeJoueurs - 1;
}

// Pour chaque joueur : points, billes ejectees et perdues, adversaires, couleurs jouees, exempte ou non.
// Les joueurs de la partie `numeroPartie` (a partir de 1) d'une rencontre : la revanche inverse les couleurs.
function joueursDeLaPartie(rencontre, numeroPartie) {
  return numeroPartie % 2 === 1 ? { noir: rencontre.noir, blanc: rencontre.blanc } : { noir: rencontre.blanc, blanc: rencontre.noir };
}

const partiesParRencontre = (tournoi) => tournoi.partiesParRencontre ?? 1;
// Celles d'une ronde : une ronde notee garde les siennes quand la liste des variantes change (moteur/tournoi-marathon.js).
const partiesDeLaRonde = (tournoi, ronde) => ronde.rencontres[0]?.resultats.length ?? partiesParRencontre(tournoi);

// Un abandon ou un forfait (saab : « un abandon rapporte au gagnant le nb de billes nécessaires d'une vraie partie, pour
// les calculs ») : le gagnant compte les billes d'une victoire (6, ou 10 au Grand Abalone). Le temps ecoule aussi
// (saab : « et dans le cas de tps écoulé, on fait pareil? ») : c'est une defaite, comme un abandon.
const FINS_QUI_DONNENT_LES_BILLES = ['abandon', 'temps', 'forfait'];
function billesComptees(resultat, billesPourGagner) {
  if (!FINS_QUI_DONNENT_LES_BILLES.includes(resultat.fin)) return resultat;
  const cle = resultat.vainqueur === 'noir' ? 'billesNoir' : 'billesBlanc';
  return { ...resultat, [cle]: Math.max(resultat[cle], billesPourGagner) };
}

// Tout en PZL (moteur/tournoi-tout-pzl.js) : un point par PZL reussi, et son temps.
function ajouterLesSeuls(bilans, ronde) {
  for (const { joueur, score } of ronde.seuls ?? []) {
    if (!score) continue;
    bilans[joueur].points += score.reussis;
    bilans[joueur].temps += score.temps;
    bilans[joueur].parties += 1;
  }
}

function bilansDesJoueurs(tournoi) {
  const bilans = {};
  for (const nom of tournoi.joueurs) bilans[nom] = { points: 0, billesPour: 0, billesContre: 0, parties: 0, temps: 0, coups: 0, adversaires: [], pointsContre: {}, couleurs: [], exempte: false };
  for (const ronde of rondesSuisses(tournoi)) {
    ajouterLesSeuls(bilans, ronde);
    const { rencontres, exempt, format } = ronde;
    const billesDeLaPartie = (numeroPartie) => billesDeLaRonde(tournoi, tournoi.rondes.indexOf(ronde) + 1, numeroPartie); // moteur/tournoi-marathon.js
    if (exempt) {
      bilans[exempt].exempte = true;
      // Au format « gagner dans les 2 camps », une rencontre vaut 1 point (moteur/tournoi-format.js).
      bilans[exempt].points += POINTS_DE_L_EXEMPTION * (format ? 1 : partiesDeLaRonde(tournoi, ronde));
    }
    for (const rencontre of rencontres) {
      bilans[rencontre.noir].adversaires.push(rencontre.blanc);
      bilans[rencontre.blanc].adversaires.push(rencontre.noir);
      const avant = { [rencontre.noir]: bilans[rencontre.noir].points, [rencontre.blanc]: bilans[rencontre.blanc].points };
      rencontre.resultats.forEach((resultat, index) => {
        const { noir, blanc } = joueursDeLaPartie(rencontre, index + 1);
        bilans[noir].couleurs.push('noir');
        bilans[blanc].couleurs.push('blanc');
        if (!resultat) return;
        const { billesNoir, billesBlanc } = billesComptees(resultat, billesDeLaPartie(index + 1));
        if (format) {
          // Les points vont a la rencontre, plus bas.
        } else if (resultat.fin === FIN_NULLE) {
          bilans[noir].points += POINTS_DE_LA_NULLE;
          bilans[blanc].points += POINTS_DE_LA_NULLE;
        } else bilans[resultat.vainqueur === 'noir' ? noir : blanc].points += POINTS_PAR_VICTOIRE + (victoireEnBerserk(resultat) ? (tournoi.pointsDuBerserk ?? 0) : 0);
        bilans[noir].billesPour += billesNoir;
        bilans[noir].billesContre += billesBlanc;
        bilans[blanc].billesPour += billesBlanc;
        bilans[blanc].billesContre += billesNoir;
        bilans[noir].parties += 1;
        bilans[blanc].parties += 1;
        ajouterLeTempsEtLesCoups(bilans, resultat, noir, blanc);
      });
      const ajouter = (nom, points) => (bilans[nom].points += points);
      if (format) pointsDuMatch(rencontre, format, tournoi.departage ?? [], billesDeLaPartie(1), ajouter, tournoi.pointsDuBerserk);
      // Les points pris a cet adversaire : le Sonneborn-Berger (moteur/tournoi-classement.js).
      bilans[rencontre.noir].pointsContre[rencontre.blanc] = bilans[rencontre.noir].points - avant[rencontre.noir];
      bilans[rencontre.blanc].pointsContre[rencontre.noir] = bilans[rencontre.blanc].points - avant[rencontre.blanc];
    }
  }
  return bilans;
}

// La phase finale (moteur/tournoi-finale.js) a ses rondes a part : le suisse ne les compte pas.
const rondesSuisses = (tournoi) => tournoi.rondes.filter((ronde) => !ronde.finale);

// `seuls` : les joueurs d'un tournoi tout en PZL (moteur/tournoi-tout-pzl.js).
const rondeComplete = (ronde) => ronde.rencontres.every((rencontre) => rencontre.resultats.every(Boolean)) && (ronde.seuls ?? []).every(({ score }) => score);

function peutApparierLaRondeSuivante(tournoi) {
  const suisses = rondesSuisses(tournoi);
  return suisses.length === tournoi.rondes.length && suisses.length < tournoi.rondesPrevues && rondeComplete(suisses.at(-1));
}

// Toutes ses rondes : en toutes rondes (moteur/tournoi-toutes-rondes.js), elles se jouent dans l'ordre qu'on veut.
const suisseFini = (tournoi) => rondesSuisses(tournoi).length === tournoi.rondesPrevues && rondesSuisses(tournoi).every(rondeComplete);

// Avec une phase finale, fini quand sa finale est decidee (moteur/tournoi-finale.js).
function tournoiFini(tournoi) {
  return tournoi.rondes.some((ronde) => ronde.finale) ? finaleDecidee(tournoi) : suisseFini(tournoi);
}

// Un fichier exporte puis relu (ou abime) : des joueurs, et des rondes qui ne citent qu'eux.
function estUnTournoiLisible(objet) {
  if (!objet || !Array.isArray(objet.joueurs) || !Array.isArray(objet.rondes) || !objet.rondes.length) return false;
  if (!Number.isInteger(objet.rondesPrevues)) return false;
  const inscrit = (nom) => objet.joueurs.includes(nom);
  return objet.rondes.every(
    (ronde) =>
      Array.isArray(ronde?.rencontres) &&
      (ronde.exempt === null || inscrit(ronde.exempt)) &&
      (ronde.seuls ?? []).every((seul) => inscrit(seul?.joueur)) &&
      ronde.rencontres.every((rencontre) => inscrit(rencontre?.noir) && inscrit(rencontre?.blanc) && Array.isArray(rencontre.resultats))
  );
}

// `numeroRonde`, `numeroTable` et `numeroPartie` comptent a partir de 1, comme a l'affichage ; `resultat` null efface.
function noterResultat(tournoi, numeroRonde, numeroTable, resultat, numeroPartie = 1) {
  // Au format « gagner dans les 2 camps », les cases suivent la decision (moteur/tournoi-format.js).
  const format = tournoi.rondes[numeroRonde - 1]?.format;
  const ajustes = (resultats) => (format ? resultatsAuFormat(resultats, format) : resultats);
  const noterLaPartie = (rencontre) => ({ ...rencontre, resultats: ajustes(rencontre.resultats.map((ancien, index) => (index === numeroPartie - 1 ? resultat : ancien))) });
  const rondes = tournoi.rondes.map((ronde, indexRonde) =>
    indexRonde !== numeroRonde - 1
      ? ronde
      : { ...ronde, rencontres: ronde.rencontres.map((rencontre, indexTable) => (indexTable === numeroTable - 1 ? noterLaPartie(rencontre) : rencontre)) }
  );
  return { ...tournoi, rondes };
}
