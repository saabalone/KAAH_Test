// Importer des PZL My, et enlever ceux que KAAH a deja (moteur/imports-my.js dit pourquoi). Les doublons vont a la corbeille, d'un
// seul coup : on peut les y reprendre.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : nomDeLImport, trierLImport, doublonsDuJeu (moteur/imports-my.js), listerEntreesMy,
// ecrireEntreesMy, importerEntreesMy (interface/positions-my.js), envoyerPlusieursALaCorbeille (interface/corbeille.js),
// demarrerImportation (interface/fichiers.js) viennent d'autres fichiers du jeu.

const STOCKAGE_INDISPONIBLE = "Impossible d'enregistrer (stockage du navigateur indisponible).";

const CLE_MENAGE_FAIT = 'kaah-doublons-my-ranges';
// A changer quand des PZL que des joueurs ont dans My entrent dans KAAH (2026-12-05 : les 23 ramenes a 1 solution ; 2026-12-22 : les
// 86 de la mort subite Belge).
const DERNIER_MENAGE = '2026-12-22';

// Renvoie combien sont partis, ou null si le navigateur refuse : la corbeille d'abord, rien ne se perd.
function mettreLesDoublonsALaCorbeille(duJeu) {
  const my = listerEntreesMy('puzzles');
  const doublons = new Set(doublonsDuJeu(my, duJeu));
  if (doublons.size === 0) return 0;
  if (!envoyerPlusieursALaCorbeille('puzzles', [...doublons])) return null;
  return ecrireEntreesMy('puzzles', my.filter((entree) => !doublons.has(entree))) ? doublons.size : null;
}

// Saab, 2026-12-04 : « Si tu peux faire directement le ménage dans My ». Une seule fois par appareil (et par ajout de
// PZL venus de My a KAAH, DERNIER_MENAGE), au demarrage : un doublon repris
// ensuite dans la corbeille reste.
function faireLeMenageDesDoublonsUneFois(duJeu) {
  try {
    if (window.localStorage.getItem(CLE_MENAGE_FAIT) === DERNIER_MENAGE) return;
    const partis = mettreLesDoublonsALaCorbeille(duJeu);
    if (partis === null) return;
    window.localStorage.setItem(CLE_MENAGE_FAIT, DERNIER_MENAGE);
    if (partis > 0) window.alert(`Ménage dans vos puzzles My : ${partis} déjà dans KAAH, mis à la corbeille.`);
  } catch {
    // Sans stockage : rien a ranger.
  }
}

// `elements` : { importer, doublons } ; `duJeu` : les entrees des PZL de KAAH ; `demander(message, action, libelle)` ; `recharger()` :
// les PZL My ont change.
function demarrerImportDesPuzzles(elements, duJeu, demander, recharger) {
  function importer(donnees, nomDuFichier) {
    const importees = donnees.content ?? [];
    if (importees.length === 0) return window.alert('Aucun puzzle trouvé dans ce fichier.');
    const avant = listerEntreesMy('puzzles');
    const { nouveaux, my, nombreDansKaah, nombreDejaMy } = trierLImport(importees, duJeu, avant, nomDeLImport(nomDuFichier, new Date()));
    let renommees;
    try {
      renommees = ecrireEntreesMy('puzzles', my) ? importerEntreesMy('puzzles', nouveaux) : null;
    } catch (erreur) {
      ecrireEntreesMy('puzzles', avant);
      return window.alert(`Fichier illisible : ${erreur.message}`);
    }
    if (renommees === null) return window.alert(STOCKAGE_INDISPONIBLE);
    window.alert(
      [
        `Puzzles importés : ${nouveaux.length}.`,
        `Déjà dans KAAH, laissés de côté : ${nombreDansKaah}.`,
        `Déjà dans vos My : ${nombreDejaMy}.`,
        `Renommés (nom déjà pris) : ${renommees.length}.`,
      ].join('\n')
    );
    recharger();
  }
  elements.importer.addEventListener('click', () => demarrerImportation(importer, (message) => window.alert(message)));

  const nombre = doublonsDuJeu(listerEntreesMy('puzzles'), duJeu).length;
  elements.doublons.hidden = nombre === 0;
  elements.doublons.textContent = `Doublons à la corbeille (${nombre})`;
  elements.doublons.addEventListener('click', () => {
    demander(
      `Mettre à la corbeille vos ${nombre} puzzle(s) My déjà dans KAAH ? Ceux de KAAH restent.`,
      () => {
        if (mettreLesDoublonsALaCorbeille(duJeu) === null) return window.alert(STOCKAGE_INDISPONIBLE);
        recharger();
      },
      'Mettre à la corbeille'
    );
  });
}
