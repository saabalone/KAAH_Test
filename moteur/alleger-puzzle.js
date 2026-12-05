// ALLEGER UN PZL (saab, 2026-12-04), deux recherches du panneau Solveur (interface/solveur-mini.js) :
//   - le MINI d'un PZL : ses billes inutiles enlevees une a une (« le Fight style utilise trop de billes donc on pourra tjs les enlever ») ;
//   - VERS 1 SOLUTION : une ou deux billes retirees ou deplacees d'une case, pour qu'un PZL a plusieurs solutions n'en ait plus qu'une
//     (« supprimer ou déplacer une ou des billes des autre sol pour voir si on arrive à 1 sol »).
// Pur : le solveur est passe par l'appelant. `juger(position, solutionsMax)` : promesse de { solutions (distinctes, moteur/solutions-
// distinctes.js), toutes } si la position est encore un PZL du meme nombre de tours, pas moins, avec `solutionsMax` solutions
// au plus ; sinon null. Un PZL que Blanc gagne n'a pas de premier coup gagnant : ses listes sont vides.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : DIRECTIONS, caseDansLaDirection (moteur/plateau.js), lirePosition, ecrirePosition
// (moteur/notation.js), memeSolution (moteur/solutions-distinctes.js) viennent de fichiers charges avant celui-ci.

// Les positions, parmi celles a moins de solutions, d'ou l'on essaie un second changement : une recherche de plus chacune.
const DEPARTS_DU_SECOND_CHANGEMENT = 3;
const SOLUTIONS_PROPOSEES = 12;

// La position `texte` sans la bille `bille`, ou avec elle en `vers`.
function positionAvecUneBilleChangee(texte, bille, vers = null) {
  const etat = lirePosition(texte);
  const { [bille]: changee, ...plateau } = etat.plateau;
  return ecrirePosition({ ...etat, plateau: vers ? { ...plateau, [vers]: changee } : plateau });
}

// Chaque bille retiree, puis deplacee d'une case vers une case libre : [{ camp, bille, vers (null : retiree), position }].
function changementsDUneBille(texte) {
  const { plateau } = lirePosition(texte);
  return Object.entries(plateau).flatMap(([bille, { couleur }]) => {
    const libres = DIRECTIONS.map((direction) => caseDansLaDirection(bille, direction)).filter((arrivee) => arrivee !== null && !plateau[arrivee]);
    return [null, ...libres].map((vers) => ({ camp: couleur, bille, vers, position: positionAvecUneBilleChangee(texte, bille, vers) }));
  });
}

const billesDesSolutions = (solutions) => new Set(solutions.flatMap(({ coups }) => coups.flatMap((coup) => coup.billes)));
const estUneDe = (solution, connues) => connues.some(({ coups }) => memeSolution(solution.coups, coups));

// `depart` : { position, solutions, toutes }. Les billes qui ne jouent pas la solution d'abord, jusqu'a ce qu'aucune ne s'enleve. Le Mini
// garde la solution du PZL. `rappels` : { surEssai({ bille, enlevees }), arrete() }. Renvoie { position, solutions, enlevees }.
async function chercherUnMini(depart, juger, { surEssai = () => {}, arrete = () => false } = {}) {
  let mini = { position: depart.position, solutions: depart.solutions, enlevees: [] };
  const utiles = billesDesSolutions(depart.solutions);
  const parUtilite = (a, b) => utiles.has(a) - utiles.has(b);
  for (let encore = true; encore; ) {
    encore = false;
    for (const bille of Object.keys(lirePosition(mini.position).plateau).sort(parUtilite)) {
      if (arrete()) return mini;
      surEssai({ bille, enlevees: mini.enlevees });
      const position = positionAvecUneBilleChangee(mini.position, bille);
      const juge = await juger(position, mini.solutions.length);
      if (!juge || !juge.solutions.every((solution) => estUneDe(solution, depart.toutes))) continue;
      mini = { position, solutions: juge.solutions, enlevees: [...mini.enlevees, bille] };
      encore = true;
    }
  }
  return mini;
}

// `depart` : idem. Un changement, les billes des solutions d'abord ; si aucun ne suffit, un second, depuis ceux qui otent le plus de solutions.
// `rappels` : { surEssai({ fait, total }), surTrouvee(trouvee), arrete(), assez }. Renvoie [{ changements, position, solutions, gardee }] —
// `gardee` : la solution qui reste etait deja une de celles du PZL.
async function chercherUneSolution(depart, juger, { surEssai = () => {}, surTrouvee = () => {}, arrete = () => false, assez = SOLUTIONS_PROPOSEES } = {}) {
  const trouvees = [];
  const vues = new Set([depart.position]);
  const jouees = billesDesSolutions(depart.toutes);

  async function essayer(origine, solutionsMax) {
    const reduites = [];
    const changements = changementsDUneBille(origine.position).sort((a, b) => jouees.has(b.bille) - jouees.has(a.bille));
    for (const [fait, changement] of changements.entries()) {
      if (arrete() || trouvees.length >= assez) break;
      surEssai({ fait: fait + 1, total: changements.length });
      if (vues.has(changement.position)) continue;
      vues.add(changement.position);
      const juge = await juger(changement.position, solutionsMax);
      if (!juge) continue;
      const obtenue = { changements: [...origine.changements, changement], position: changement.position, solutions: juge.solutions };
      if (juge.solutions.length > 1) {
        reduites.push(obtenue);
        continue;
      }
      trouvees.push({ ...obtenue, gardee: estUneDe(juge.solutions[0], depart.toutes) });
      surTrouvee(trouvees.at(-1));
    }
    return reduites;
  }

  const reduites = await essayer({ position: depart.position, changements: [] }, depart.solutions.length - 1);
  if (trouvees.length > 0) return trouvees;
  const meilleures = reduites.sort((a, b) => a.solutions.length - b.solutions.length).slice(0, DEPARTS_DU_SECOND_CHANGEMENT);
  for (const origine of meilleures) await essayer(origine, 1);
  return trouvees;
}
