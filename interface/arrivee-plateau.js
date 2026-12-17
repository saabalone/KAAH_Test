// L'ARRIVEE DU PLATEAU (saab, 2026-11-30 : « ce serait bien que le plateau arrive de l'espace avec en fond la
// constellation d'Orion, et donc en 4 ou 5 s (à régler si on veut + ou -) le plateau grossira jusqu'à sa taille
// normale ») : a l'ouverture de KAAH, et a chaque changement de plateau (« il faudrait le faire aussi à chaque fois qu'on
// change de Abalone ou GA »), le plateau attend au loin, tout petit, devant Orion ; il ne part qu'au toucher d'Orion
// (« pour en profiter si on veut »), grossit en `arrival_sec` secondes (moteur/reglages.js), et un autre toucher l'amene
// tout de suite. Une nouvelle partie du meme plateau ne la rejoue pas : la page se recharge alors, mais sessionStorage
// garde le plateau deja arrive, et KAAH sait que ce rechargement est le sien (lancementParLUtilisateur, interface/aide.js).
//
// Le plateau n'est jamais reconstruit : seule sa transformation CSS change (styles.css, .plateau-au-loin et
// .plateau-arrive), comme l'exige CLAUDE.md.
//
// Tant qu'il n'est pas arrive, <body> porte .plateau-attendu : tout est cache, sauf Orion, le plateau, les icones et « Touchez Orion... »
// (saab, 2026-12-04 ; styles.css).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : formeDuPlateau (moteur/plateau.js) et lancementParLUtilisateur
// (interface/aide.js) viennent de fichiers charges avant celui-ci.

const CLE_PLATEAU_ARRIVE = 'kaah-plateau-arrive';
const MILLISECONDES_PAR_SECONDE_ARRIVEE = 1000;
const MARGE_DE_FIN_MS = 100;

// Un toucher « sur Orion » : le fond, ou la colonne du plateau — jamais un bouton, une boite ou une icone, qui gardent
// leur effet (l'Aide qui s'ouvre au lancement se ferme normalement).
const toucheOrion = (cible) =>
  cible === document.body || cible === document.documentElement || Boolean(cible?.closest?.('#colonne-principale, #fond-orion'));

// Le toucher qui fait partir (ou arriver tout de suite) le plateau ne joue rien d'autre : son clic est avale.
function avalerLeClicSuivant() {
  document.addEventListener(
    'click',
    (evenement) => {
      evenement.stopPropagation();
      evenement.preventDefault();
    },
    { capture: true, once: true }
  );
}

// L'arrivee en cours : ses reglages (preparerLArriveeDuPlateau) et ou en est le plateau — 'au loin', 'en route' ou
// 'arrive'. Au niveau du fichier, pour que la Demo la rejoue (saab, 2026-12-16 : « Montre aussi un ou 2 clic pour faire
// venir le plateau »), avec les memes fonctions que le doigt.
let arrivee = null;
let etapeDeLArrivee = 'arrive';
let voyage = 0; // le numero du trajet : la fin prevue d'un ancien trajet ne termine jamais le suivant

function finirLArrivee() {
  const { svg, message } = arrivee;
  etapeDeLArrivee = 'arrive';
  svg.classList.remove('plateau-au-loin', 'plateau-arrive');
  document.body.classList.remove('plateau-attendu');
  message?.classList.remove('attente-orion');
  document.removeEventListener('pointerdown', auToucherLeFond, true);
}

// Un toucher du fond : au loin, le plateau part en grossissant ; en route, il arrive tout de suite.
function avancerLePlateau() {
  if (!arrivee || etapeDeLArrivee === 'arrive') return;
  if (etapeDeLArrivee === 'en route') return finirLArrivee();
  const { svg, dureeSecondes, message } = arrivee;
  etapeDeLArrivee = 'en route';
  const ceVoyage = ++voyage;
  message?.classList.remove('attente-orion');
  svg.style.setProperty('--duree-arrivee', `${dureeSecondes}s`);
  svg.classList.replace('plateau-au-loin', 'plateau-arrive');
  // A la duree prevue, meme si la fin de l'animation n'est pas signalee (une page en arriere-plan) : sinon le toucher
  // suivant sur le plateau serait encore avale.
  setTimeout(() => ceVoyage === voyage && etapeDeLArrivee === 'en route' && finirLArrivee(), dureeSecondes * MILLISECONDES_PAR_SECONDE_ARRIVEE + MARGE_DE_FIN_MS);
}

function auToucherLeFond(evenement) {
  if (!toucheOrion(evenement.target)) return;
  evenement.stopPropagation();
  avalerLeClicSuivant();
  avancerLePlateau();
}

// Le plateau repart au loin, et attend un toucher. Faux sans arrivee (arrival_sec a 0) : rien a montrer.
function envoyerLePlateauAuLoin() {
  if (!arrivee) return false;
  const { svg, message } = arrivee;
  voyage += 1;
  etapeDeLArrivee = 'au loin';
  svg.classList.remove('plateau-arrive');
  svg.classList.add('plateau-au-loin');
  document.body.classList.add('plateau-attendu');
  message?.classList.add('attente-orion');
  document.addEventListener('pointerdown', auToucherLeFond, true);
  return true;
}

// Le plateau amene tout de suite, comme un second toucher : rien a faire s'il est deja la.
function amenerLePlateauSansAttendre() {
  if (arrivee && etapeDeLArrivee !== 'arrive') finirLArrivee();
}

// `svg` : le plateau ; `dureeSecondes` : arrival_sec (0 : pas d'arrivee) ; `message` : le bandeau « Touchez une pendule... »
// (index.html), qui dit d'abord seulement « Touchez le fond pour faire venir le plateau » (Orion ou une image, interface/fond-image.js) (styles.css, .attente-orion), puis
// reprend ses lignes des que le plateau part (saab, 2026-11-30).
function preparerLArriveeDuPlateau(svg, dureeSecondes, message) {
  if (!(dureeSecondes > 0)) return;
  arrivee = { svg, dureeSecondes, message };
  const plateau = formeDuPlateau().nom;
  let dejaArrive = null;
  try {
    dejaArrive = window.sessionStorage.getItem(CLE_PLATEAU_ARRIVE);
    window.sessionStorage.setItem(CLE_PLATEAU_ARRIVE, plateau);
  } catch {
    // Sans stockage : l'arrivee a chaque chargement, tant pis.
  }
  // Un rechargement de KAAH lui-meme (nouvelle partie, reglage...) sur le meme plateau ne la rejoue pas ; une ouverture
  // par l'utilisateur, si (saab, 2026-11-30 : « à l'ouverture le plateau est déjà là ») — sessionStorage survit a un
  // F5 ou a une reouverture dans le meme onglet.
  if (dejaArrive === plateau && !lancementParLUtilisateur()) return;

  envoyerLePlateauAuLoin();
}
