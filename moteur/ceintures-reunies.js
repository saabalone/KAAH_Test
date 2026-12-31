// Les ceintures de DEUX appareils (ou navigateurs) reunies (saab, 2026-12-30 : « importer mes ceintures d'un navigateur dans un autre
// navigateur ou j'avais déjà des ceintures ? », puis « oui ajoute »). Importer tout remplace ; ici, rien de ce qui est la ne se perd :
//   - un joueur connu d'un seul cote y est ;
//   - le meme joueur des deux cotes : son parcours le plus avance, a part pour les Variantes et les PZL, avec les jeux gagnes des deux ;
//   - l'historique des jeux des deux.
// Pur : interface/import-ceintures.js lit le fichier et ecrit le stockage, un plateau apres l'autre.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : parcoursNeuf, parcoursAJour (moteur/entrainement-serie.js), avecLesNomsActuels
// (moteur/entrainement-noms.js) viennent de fichiers charges avant celui-ci.

const SORTES_DE_CEINTURES = ['variantes', 'pzl'];

const estUnObjet = (valeur) => typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
const parcoursLu = (brut) => (estUnObjet(brut) && Number.isInteger(brut.ceinture) ? parcoursAJour(avecLesNomsActuels({ ...parcoursNeuf(), ...brut })) : null);
const nombreDeJeuxGagnes = ({ gagnes }) => Object.values(gagnes ?? {}).flat().length;

// La ceinture d'abord, puis les jeux gagnes. Pas la ceinture visee : on la choisit librement.
function estPlusAvance(parcours, autre) {
  if (parcours.ceinture !== autre.ceinture) return parcours.ceinture > autre.ceinture;
  return nombreDeJeuxGagnes(parcours) > nombreDeJeuxGagnes(autre);
}

function jeuxGagnesReunis(gagnes = {}, autres = {}) {
  const grades = new Set([...Object.keys(gagnes), ...Object.keys(autres)]);
  return Object.fromEntries([...grades].map((grade) => [grade, [...new Set([...(gagnes[grade] ?? []), ...(autres[grade] ?? [])])]]));
}

function historiquesReunis(ici, fichier, limite) {
  const jeux = new Map();
  for (const jeu of [...ici, ...fichier]) {
    const cle = `${jeu.date} ${jeu.sorte} ${jeu.sens}`;
    if (!jeux.has(cle)) jeux.set(cle, jeu);
  }
  return [...jeux.values()].sort((a, b) => b.date - a.date).slice(0, limite);
}

// `ici`, `fichier` : { parcours, historiques, propositions }, chacun range par joueur (interface/entrainement-partie.js et
// interface/entrainement-historique.js) ; `limite` : les jeux gardes par joueur dans l'historique. Renvoie les trois reunis, et
// `bilan` : [{ joueur, sorte, ici, fichier (les ceintures ; null : aucun parcours ici), duFichier (son parcours est pris) }].
function reunirLesCeintures(ici, fichier, limite) {
  const parcours = { ...ici.parcours };
  const propositions = { ...ici.propositions };
  const bilan = [];
  for (const [joueur, siens] of Object.entries(fichier.parcours).filter(([, brut]) => estUnObjet(brut))) {
    for (const sorte of SORTES_DE_CEINTURES) {
      const lu = parcoursLu(siens[sorte]);
      if (!lu) continue;
      const deja = parcoursLu(ici.parcours[joueur]?.[sorte]);
      const duFichier = !deja || estPlusAvance(lu, deja);
      bilan.push({ joueur, sorte, ici: deja?.ceinture ?? null, fichier: lu.ceinture, duFichier });
      parcours[joueur] = { ...parcours[joueur], [sorte]: { ...(duFichier ? lu : deja), gagnes: jeuxGagnesReunis(deja?.gagnes, lu.gagnes) } };
      // Les jeux proposes vont avec la serie en cours : ceux de l'autre parcours ne correspondraient plus.
      if (duFichier) {
        const deLaSorte = ([cle]) => cle.startsWith(`${sorte}|`);
        const gardees = Object.entries(propositions[joueur] ?? {}).filter((entree) => !deLaSorte(entree));
        propositions[joueur] = Object.fromEntries([...gardees, ...Object.entries(fichier.propositions[joueur] ?? {}).filter(deLaSorte)]);
      }
    }
  }
  const historiques = { ...ici.historiques };
  for (const [joueur, jeux] of Object.entries(fichier.historiques)) {
    if (Array.isArray(jeux)) historiques[joueur] = historiquesReunis(ici.historiques[joueur] ?? [], jeux.filter(estUnObjet), limite);
  }
  return { parcours, historiques, propositions, bilan };
}
