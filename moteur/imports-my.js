// Les IMPORTS de PZL My (saab, 2026-12-04, apres avoir importe deux fichiers l'un apres l'autre : « je ne vois pas lesquels c'est […]
// ils sont mélangés », « classe les par import »). Un PZL importe garde le nom de son import dans `importDe`, un champ propre a KAAH que
// l'export ne recopie pas (moteur/positions-my.js, fichierPositionsMy). Et un PZL que KAAH a deja n'entre plus une seconde fois.
//
// `modifieDe` (saab, 2026-12-04 : « mettre en jaune ceux qui sont modifiés ») : le nom du PZL dont il est tire ; l'export le garde.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : nomDisponible (moteur/corbeille.js) numerote un nom deja pris, « Mini (2) ».

const NUMERO_D_UN_NOM_DEJA_PRIS = / \(\d+\)$/;

// « KAA_PZL_ga (2026-12-04 09:05) »
function nomDeLImport(nomDuFichier, date) {
  const deux = (nombre) => String(nombre).padStart(2, '0');
  const jour = `${date.getFullYear()}-${deux(date.getMonth() + 1)}-${deux(date.getDate())}`;
  return `${nomDuFichier.replace(/\.json$/i, '')} (${jour} ${deux(date.getHours())}:${deux(date.getMinutes())})`;
}

// Le nom compte aussi : la copie qu'un joueur a renommee est un choix, pas un doublon.
const cleDuPuzzle = (entree) => JSON.stringify([entree.plateau ?? '', entree.pos, String(entree.PZL_name).replace(NUMERO_D_UN_NOM_DEJA_PRIS, '')]);

// Les PZL de `my` que le jeu a deja (`duJeu` : ses entrees, au format de KAAWA).
function doublonsDuJeu(my, duJeu) {
  const connus = new Set(duJeu.map(cleDuPuzzle));
  return my.filter((entree) => connus.has(cleDuPuzzle(entree)));
}

// Un fichier importe, trie : `nouveaux` a ajouter, et `my` ou ceux deja la recoivent ce qui leur manque (le nom de l'import, `modifieDe`).
function trierLImport(importees, duJeu, my, importDe) {
  const dansKaah = new Set(doublonsDuJeu(importees, duJeu));
  const dejaMy = new Set(doublonsDuJeu(importees, my).filter((entree) => !dansKaah.has(entree)));
  const reprises = new Map([...dejaMy].map((entree) => [cleDuPuzzle(entree), entree]));
  const completee = (entree) => {
    const reprise = reprises.get(cleDuPuzzle(entree));
    if (!reprise) return entree;
    return { ...(reprise.modifieDe ? { modifieDe: reprise.modifieDe } : {}), importDe, ...entree };
  };
  return {
    nouveaux: importees.filter((entree) => !dansKaah.has(entree) && !dejaMy.has(entree)).map((entree) => ({ ...entree, importDe })),
    my: my.map(completee),
    nombreDansKaah: dansKaah.size,
    nombreDejaMy: dejaMy.size,
  };
}

// Les imports presents dans `my`, le dernier fait d'abord ; `undefined` a la fin : ceux qui n'en ont pas.
function rubriquesDesImports(my) {
  const dateDe = (importDe) => importDe.slice(importDe.lastIndexOf('('));
  const noms = [...new Set(my.map((entree) => entree.importDe).filter(Boolean))];
  return [...noms.sort((premier, second) => dateDe(second).localeCompare(dateDe(premier))), undefined];
}
