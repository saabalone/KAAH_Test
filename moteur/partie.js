// Etat de la partie et application d'un coup.
// Reproduit le comportement de KAAWA (execute_move, kaa_engine_ClO_Co.py) :
// deplacer le groupe, deplacer ou ejecter les billes adverses poussees,
// alterner le joueur au trait, verifier la victoire.
//
// Le moteur est immuable : appliquerCoup ne modifie jamais `etat`, il en
// renvoie un nouveau — voir CLAUDE.md.
// `coup` doit venir de regles.coupsDepuis : ce fichier fait confiance a sa
// legalite, il se contente de l'executer. Il ne revalide rien.
//
// Pas d'import ni d'export (voir plateau.js) : caseDansLaDirection vient de
// plateau.js, couleurAdverse de regles.js (une seule fois : tests/noms-globaux.test.js),
// charges avant celui-ci dans index.html.

// Regle d'Abalone : le premier camp qui fait sortir 6 billes adverses du
// plateau gagne la partie. Les machines et l'affichage d'Abalone lisent cette
// constante ; appliquerCoup lit la forme du plateau en cours (10 au Grand
// Abalone).
const EJECTIONS_POUR_GAGNER = FORME_ABALONE.ejectionsPourGagner;

// regles.js ne s'interesse qu'aux couleurs : les identifiants de billes ne
// changent rien a la legalite d'un coup. Cette projection donne le plateau
// au format qu'il attend ({ case: 'noir' | 'blanc' }).
function couleursDuPlateau(plateau) {
  const couleurs = {};
  for (const [notation, bille] of Object.entries(plateau)) {
    couleurs[notation] = bille.couleur;
  }
  return couleurs;
}

// Ce que l'interface a besoin de savoir sur une bille qui bouge, sans
// jamais avoir a comparer deux plateaux pour le deviner — voir CLAUDE.md,
// "l'interface ne devine jamais ce qui a bouge". La direction est incluse
// meme pour un simple deplacement : une bille ejectee (arrivee null) en a
// besoin pour que l'animation sache de quel cote la faire sortir.
function deplacement(bille, depart, arrivee, direction) {
  return { id: bille.id, couleur: bille.couleur, depart, arrivee, direction, ejectee: arrivee === null };
}

// Le trait apres un coup. Abalone : il passe a chaque coup, et l'etat ne
// garde rien de plus qu'avant la phase 37. Grand Abalone (saab, 2026-11-29 :
// « le coup est validé qd on a joué les 2 coups ») : le camp au trait garde la
// main tant qu'il lui reste un coup a jouer dans son tour.
function traitApres(etat) {
  const forme = formeDuPlateau();
  if (forme.coupsParTour === 1) return { joueurAuTrait: couleurAdverse(etat.joueurAuTrait) };
  if (etat.coupsRestantsAuTrait > 1) {
    return { joueurAuTrait: etat.joueurAuTrait, coupsRestantsAuTrait: etat.coupsRestantsAuTrait - 1 };
  }
  return { joueurAuTrait: couleurAdverse(etat.joueurAuTrait), coupsRestantsAuTrait: forme.coupsParTour };
}

function appliquerCoup(etat, coup) {
  const plateau = { ...etat.plateau };
  const deplacements = [];

  // On vide d'abord toutes les cases de depart (le groupe et les
  // eventuelles billes adverses poussees), avant de les repeupler : une
  // bille poussee ne doit jamais se retrouver ecrasee par le groupe qui la
  // pousse dans sa propre case de depart.
  for (const notation of [...coup.billes, ...coup.billesPoussees]) {
    delete plateau[notation];
  }

  for (const depart of coup.billes) {
    const bille = etat.plateau[depart];
    const arrivee = caseDansLaDirection(depart, coup.direction);
    plateau[arrivee] = bille;
    deplacements.push(deplacement(bille, depart, arrivee, coup.direction));
  }

  let billesEjecteesNoires = etat.billesEjecteesNoires;
  let billesEjecteesBlanches = etat.billesEjecteesBlanches;

  for (const depart of coup.billesPoussees) {
    const bille = etat.plateau[depart];
    const arrivee = caseDansLaDirection(depart, coup.direction);
    if (arrivee === null) {
      if (bille.couleur === 'noir') billesEjecteesNoires += 1;
      else billesEjecteesBlanches += 1;
    } else {
      plateau[arrivee] = bille;
    }
    deplacements.push(deplacement(bille, depart, arrivee, coup.direction));
  }

  // Regle d'Abalone : le camp qui a fait sortir 6 billes adverses (10 au
  // Grand Abalone, meme au milieu de son tour) gagne immediatement, meme si
  // son propre compteur d'ejectees subies est aussi eleve (une seule victoire
  // par coup, on regarde d'abord les blanches ejectees : c'est arbitraire mais
  // sans consequence, les deux compteurs ne peuvent pas l'atteindre au meme coup).
  const ejectionsPourGagner = formeDuPlateau().ejectionsPourGagner;
  let vainqueur = null;
  if (billesEjecteesNoires >= ejectionsPourGagner) vainqueur = 'blanc';
  else if (billesEjecteesBlanches >= ejectionsPourGagner) vainqueur = 'noir';

  return {
    etat: {
      plateau,
      ...traitApres(etat),
      billesEjecteesNoires,
      billesEjecteesBlanches,
      vainqueur,
    },
    deplacements,
  };
}
