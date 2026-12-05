// « Chercher un Mini » et « Vers 1 solution », les 2 boutons du panneau Solveur (saab, 2026-12-04 : « fais les btn » ; moteur/
// alleger-puzzle.js) : sur la position affichee, a Abalone comme au Grand Abalone. Ce fichier pose les questions aux solveurs
// et montre les positions trouvees ; le panneau (interface/solveur-position.js) garde ses boutons et « Créer le PZL My ».
//
// Comme pour le reste du panneau, le solveur fait commencer Noir : la position lui est donnee camps inverses si Blanc est au trait
// (entreeDuPuzzleRecolte), et le PZL s'enregistre ainsi.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : formeDuPlateau (moteur/plateau.js), lirePosition, ecrirePosition,
// ecrireCoupNacreSansAmbiguite (moteur/notation.js), coupEntre, solutionsDistinctes (moteur/solutions-distinctes.js), chercherUnMini,
// chercherUneSolution (moteur/alleger-puzzle.js), toursDeLaVictoireForcee (moteur/solveur-position.js), lireReponseSolveur
// (moteur/solveur.js), entreeDuPuzzleRecolte, niveauDuPuzzle (moteur/banc-puzzles.js), coupsEcritsDuCamp (interface/banc-essais-puzzles.js),
// creerSolveur, creerSolveurGa (interface/solveur*.js), formaterDateKAAWA (interface/sauvegarde.js) ne servent qu'a l'usage.

const enGrandAbaloneIci = () => formeDuPlateau().coupsParTour > 1;
// Un PZL du Grand Abalone : Noir joue tous les coups de son premier tour.
const lirePositionDuPuzzle = (texte) => lirePosition(texte, formeDuPlateau().coupsParTour);

// Le solveur du plateau affiche. Renvoie { gagne(position, noirGagne, tours) -> promesse du verdict, solutions(position, tours, max) ->
// promesse de { solutions, toutes } (les premiers tours gagnants de Noir ; null : plus de `max`, ou pas juge a temps), arreter }.
function creerJugeDAbalone(limiteS) {
  const solveur = creerSolveur({ limiteDepart: limiteS, limiteParCoup: limiteS });
  const verdict = async (position, noirGagne, tours, coups) => lireReponseSolveur((await solveur.verifier({ position, noirGagne, toursMaximum: tours, coups })).reponse).verdict;
  async function solutions(position, tours, max) {
    const toutes = [];
    for (const [texte, etat] of coupsEcritsDuCamp(lirePosition(position), 'noir')) {
      const juge = await verdict(position, true, tours, [texte]);
      if (juge !== 'valide' && juge !== 'invalide') return null;
      if (juge === 'valide') toutes.push({ textes: [texte], coups: [coupEntre(position, ecrirePosition(etat))] });
      if (solutionsDistinctes(toutes).length > max) return null;
    }
    return { solutions: solutionsDistinctes(toutes), toutes };
  }
  return { gagne: (position, noirGagne, tours) => verdict(position, noirGagne, tours, []), solutions, arreter: solveur.arreter };
}

function creerJugeDuGrandAbalone(limiteS) {
  const solveur = creerSolveurGa();
  const verifier = (position, noirGagne, tours) => solveur.verifier({ position, noirGagne, tours, limiteSecondes: limiteS });
  // Un tour gagnant du solveur : « position apres un coup>position apres les deux ».
  function solutionLue(position, tour) {
    const positions = [position, ...tour.split('>')];
    const coups = positions.slice(1).map((apres, rang) => coupEntre(positions[rang], apres));
    const textes = coups.map((coup, rang) => ecrireCoupNacreSansAmbiguite(couleursDuPlateau(lirePosition(positions[rang]).plateau), 'noir', coup).toLowerCase());
    return { textes, coups };
  }
  async function solutions(position, tours, max) {
    const lu = await verifier(position, true, tours);
    if (lu.verdict !== 'valide' || lu.distinctes.length === 0 || lu.distinctes.length > max) return null;
    const lire = (liste) => liste.map((tour) => solutionLue(position, tour));
    return { solutions: lire(lu.distinctes), toutes: lire(lu.solutions) };
  }
  return { gagne: async (position, noirGagne, tours) => (await verifier(position, noirGagne, tours)).verdict, solutions, arreter: solveur.arreter };
}

const creerJugeDuPlateau = (limiteS) => (enGrandAbaloneIci() ? creerJugeDuGrandAbalone(limiteS) : creerJugeDAbalone(limiteS));

const texteDesSolutions = (solutions) => solutions.map(({ textes }) => textes.join(' ').toUpperCase()).join(' | ');
const texteDuChangement = ({ bille, vers }) => (vers ? `${bille} en ${vers}` : `sans ${bille}`);

// `cherche` : { etat, gagnant } ; `genre` : 'mini' | 'une-solution' ; `rappels` : { dire, ajouterUneLigne, montrerLesTrouvees(allegement), arrete }.
// Renvoie { allegement: { genre, tours, gagnant, trouvees: [{ position, solutions, libelle }] }, ou null si rien n'est a proposer }.
async function rechercherUnAllegement(cherche, { toursMax, genre }, juge, rappels) {
  if (enGrandAbaloneIci() && cherche.etat.coupsRestantsAuTrait !== formeDuPlateau().coupsParTour) {
    rappels.ajouterUneLigne('Un PZL du Grand Abalone commence avec les 2 coups du tour : revenez au début du tour.');
    return null;
  }
  const entree = entreeDuPuzzleRecolte({ etat: cherche.etat, gagnant: cherche.gagnant, tours: 1, numero: 0, date: formaterDateKAAWA(new Date()), createur: '' });
  const noirGagne = entree.winner === 'Noir';
  const { tours, verdict } = await toursDeLaVictoireForcee((essayes) => {
    rappels.dire(`Gain en ${essayes} tour${essayes > 1 ? 's' : ''} ? (solveur)…`);
    return juge.gagne(entree.pos, noirGagne, essayes);
  }, toursMax);
  if (rappels.arrete()) return null;
  if (tours === null) {
    rappels.ajouterUneLigne(verdict === 'invalide' ? `Pas de gain forcé en ${toursMax} tours ou moins : ce n'est pas un PZL.` : 'Pas jugé à temps : rien n’est prouvé.');
    return null;
  }
  rappels.dire('Ses solutions au 1er coup…');
  const sansSolution = { solutions: [], toutes: [] };
  const siennes = noirGagne ? await juge.solutions(entree.pos, tours, Infinity) : sansSolution;
  if (rappels.arrete()) return null;
  if (!siennes) {
    rappels.ajouterUneLigne('Ses solutions ne sont pas toutes jugées à temps : augmentez Temps max.');
    return null;
  }
  const depart = { position: entree.pos, ...siennes };
  const nombre = depart.solutions.length;
  rappels.ajouterUneLigne(`Gagne en ${tours} tour${tours > 1 ? 's' : ''}${noirGagne ? ` ; ${nombre} solution${nombre > 1 ? 's' : ''} : ${texteDesSolutions(depart.solutions)}` : ''}.`);

  // Encore un PZL du meme nombre de tours, pas moins ? Le plus vite refuse d'abord.
  const juger = async (position, solutionsMax) => {
    if ((await juge.gagne(position, noirGagne, tours)) !== 'valide') return null;
    if (tours > 1 && (await juge.gagne(position, noirGagne, tours - 1)) !== 'invalide') return null;
    return noirGagne ? juge.solutions(position, tours, solutionsMax) : sansSolution;
  };
  const allegement = { genre, tours, gagnant: noirGagne ? 'noir' : 'blanc', trouvees: [] };
  const { arrete } = rappels;

  if (genre === 'mini') {
    const mini = await chercherUnMini(depart, juger, {
      arrete,
      surEssai: ({ bille, enlevees }) => rappels.dire(`Sans ${bille} ? ${enlevees.length} bille${enlevees.length > 1 ? 's' : ''} enlevée${enlevees.length > 1 ? 's' : ''}…`),
    });
    if (arrete()) return null;
    if (mini.enlevees.length === 0) {
      rappels.ajouterUneLigne('Aucune bille ne s’enlève : sans elle, le PZL ne se gagne plus, ou change.');
      return null;
    }
    allegement.trouvees.push({ ...mini, libelle: `Mini, ${mini.enlevees.length} bille${mini.enlevees.length > 1 ? 's' : ''} en moins` });
    rappels.ajouterUneLigne(`Enlevées : ${mini.enlevees.join(' ')}.`);
    rappels.montrerLesTrouvees(allegement);
    return allegement;
  }

  if (nombre < 2) {
    rappels.ajouterUneLigne(noirGagne ? 'Il n’a déjà qu’une solution.' : 'Le camp au trait perd : pas de solution à son 1er coup.');
    return null;
  }
  await chercherUneSolution(depart, juger, {
    arrete,
    surEssai: ({ fait, total }) => rappels.dire(`Changement ${fait}/${total}, ${allegement.trouvees.length} trouvé${allegement.trouvees.length > 1 ? 's' : ''}…`),
    surTrouvee: (trouvee) => {
      if (arrete()) return;
      allegement.trouvees.push({ ...trouvee, libelle: `${trouvee.changements.map(texteDuChangement).join(', ')}${trouvee.gardee ? '' : ' (autre solution)'}` });
      rappels.montrerLesTrouvees(allegement);
    },
  });
  if (arrete()) return null;
  if (allegement.trouvees.length > 0) return allegement;
  rappels.ajouterUneLigne('Ni un changement, ni deux, ne mène à une seule solution.');
  return null;
}

// Une ligne par position trouvee : un clic la choisit (en orange) et la montre sur le petit plateau.
function lignesDesPositionsTrouvees(allegement, choisie, choisir) {
  return allegement.trouvees.map((trouvee) => {
    const ligne = document.createElement('div');
    ligne.className = 'ligne-liste ligne-solveur-trouvee ligne-solveur-sequence';
    ligne.classList.toggle('ligne-solveur-choisie', trouvee === choisie);
    ligne.title = 'Choisit cette position et la montre sur le petit plateau';
    ligne.textContent = `${trouvee.libelle}${trouvee.solutions.length > 0 ? ` : ${texteDesSolutions(trouvee.solutions)}` : ''}`;
    ligne.addEventListener('click', () => choisir(trouvee));
    return ligne;
  });
}

// La boite My deja remplie. Le debut de chaque solution (KAAWA) : au plateau d'Abalone seulement, son cache ne connait pas les tours a 2 coups.
function formulaireDeLaPositionTrouvee({ genre, tours, gagnant }, { position, solutions }) {
  return {
    titre: genre === 'mini' ? 'Nouveau Mini PZL (My), trouvé par le solveur' : 'Nouveau puzzle (My), trouvé par le solveur',
    modifie: true,
    nomSaisi: '',
    createur: '',
    position,
    premierJoueur: 'noir',
    gagnant,
    typeDePuzzle: genre === 'mini' ? 'Mini_PZL' : 'PZL',
    niveau: niveauDuPuzzle(tours),
    toursMaximum: String(tours),
    solutionsAuPremierCoup: solutions.length > 0 ? String(solutions.length) : '',
    debutsDeSolution: enGrandAbaloneIci() ? '' : solutions.map(({ textes }) => `1.${textes[0]}`).join(' | '),
  };
}
