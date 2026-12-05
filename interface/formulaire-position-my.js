// La boite « My » (phase 23bis) : creer une variante ou un puzzle a soi, ou copier
// celui qu'on regarde (« Modifier », qui copie toujours, comme KAAWA — decide avec
// saab). Reprend « Ajouter/Modifier Position » de KAAWA ; les noms, handicaps et
// champs de l'entree sont calcules par moteur/positions-my.js, jamais ici.
//
// Au lieu du resume que KAAWA montre dans une seconde boite avant d'enregistrer,
// le nom final et la position enregistree s'affichent EN DIRECT sous le
// formulaire : on ne valide jamais a l'aveugle, sans boite de plus.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : entreeVarianteMy,
// entreePuzzleMy, erreurDeSaisie, erreurDePuzzle, positionDeLaSaisie,
// aMoinsDeBillesQuUnJeuComplet (moteur/positions-my.js),
// TYPES_DE_VARIANTE (moteur/classement.js), formaterDateKAAWA
// (interface/sauvegarde.js), demarrerEditeurPosition (interface/editeur-position.js)
// viennent de fichiers charges avant celui-ci.

const POSITION_VIDE = '0_0';
// Les choix d'un puzzle neuf : ceux que KAAWA preselectionne (PZL, Easy, Noir, Noir).
const CHOIX_PUZZLE_PAR_DEFAUT = { typeDePuzzle: 'PZL', niveau: 'E', premierJoueur: 'noir', gagnant: 'noir' };

// `elements` : { dialogue, titre, editeur (voir demarrerEditeurPosition), nom,
// createur, sectionVariante, typesVariante, notesVariante, sectionPuzzle, tours,
// solutions, debuts, resume, erreur, annuler, enregistrer }. Les boutons de choix
// d'un puzzle portent data-choix / data-valeur (index.html).
// `rappels` : { confirmer(message, suite, mot, refus) (interface/confirmation.js,
// demander), enregistrer(genre, entree) }.
// Renvoie { ouvrir(genre, formulaire) } — genre 'variantes' ou 'puzzles' ;
// formulaire null pour une position neuve (plateau vide, comme KAAWA).
function demarrerFormulairePositionMy(elements, rappels) {
  let genre = 'variantes';
  let source = null;
  let modifieDe = null; // le nom du PZL que l'on copie ou que le solveur a change (moteur/imports-my.js)
  let choix = { ...CHOIX_PUZZLE_PAR_DEFAUT };
  const editeur = demarrerEditeurPosition(elements.editeur, afficherResume);
  const boutonsDeChoix = [...elements.sectionPuzzle.querySelectorAll('[data-choix]')];

  // Une case a cocher par « Type » de variante, dans l'ordre de KAAWA.
  const casesTypes = new Map();
  for (const { cle, libelle } of TYPES_DE_VARIANTE) {
    const ligne = document.createElement('label');
    ligne.className = 'ligne-case-type';
    const caseACocher = document.createElement('input');
    caseACocher.type = 'checkbox';
    caseACocher.addEventListener('change', afficherResume);
    ligne.append(caseACocher, libelle);
    elements.typesVariante.appendChild(ligne);
    casesTypes.set(cle, caseACocher);
  }

  for (const bouton of boutonsDeChoix) {
    bouton.addEventListener('click', () => {
      choix = { ...choix, [bouton.dataset.choix]: bouton.dataset.valeur };
      afficherResume();
    });
  }
  for (const champ of [elements.nom, elements.createur, elements.tours, elements.solutions, elements.debuts]) {
    champ.addEventListener('input', afficherResume);
  }

  function entreeActuelle() {
    const commun = {
      nomSaisi: elements.nom.value.trim(),
      createur: elements.createur.value,
      date: formaterDateKAAWA(new Date()),
      position: positionDeLaSaisie(editeur.saisie()),
    };
    if (genre === 'variantes') {
      const types = [...casesTypes].filter(([, caseACocher]) => caseACocher.checked).map(([cle]) => cle);
      return entreeVarianteMy({ ...commun, types, source });
    }
    const entree = entreePuzzleMy({
      ...commun,
      ...choix,
      toursMaximum: elements.tours.value.trim(),
      solutionsAuPremierCoup: elements.solutions.value.trim(),
      debutsDeSolution: elements.debuts.value.trim(),
    });
    return modifieDe ? { ...entree, modifieDe } : entree;
  }

  // Ce qui est refuse, ou null. Meme ordre que KAAWA : la position, puis les tours.
  function erreurActuelle() {
    if (!editeur.texteLisible()) return 'Position illisible (format : 0a12b123..._0a45b456...).';
    const erreurPosition = erreurDeSaisie(editeur.saisie());
    if (erreurPosition) return `Position incomplète : ${erreurPosition}.`;
    if (genre === 'puzzles') {
      const erreurTours = erreurDePuzzle({ toursMaximum: elements.tours.value.trim() });
      if (erreurTours) return `Puzzle incomplet : ${erreurTours}.`;
    }
    return null;
  }

  function afficherResume() {
    for (const bouton of boutonsDeChoix) {
      bouton.classList.toggle('bouton-actif', choix[bouton.dataset.choix] === bouton.dataset.valeur);
    }
    elements.erreur.hidden = true;
    if (!editeur.texteLisible() || erreurDeSaisie(editeur.saisie())) {
      elements.resume.textContent = 'Posez au moins une bille de chaque couleur.';
      return;
    }
    const entree = entreeActuelle();
    const nom = genre === 'variantes' ? entree.variant_name : entree.PZL_name;
    const lignes = [`Nom : ${nom}`, `Position : ${entree.pos}`];
    if (genre === 'variantes') {
      const marques = [
        entree.equilibre === 'True' && 'Équilibrée',
        entree.handi_score === 'True' && 'Handi score',
        entree.handi_bille === 'True' && 'Handi billes',
      ].filter(Boolean);
      if (marques.length > 0) lignes.push(marques.join(' · '));
    } else if (choix.premierJoueur === 'blanc') {
      lignes.push('Camps inversés à l’enregistrement : KAAWA fait toujours commencer Noir.');
    }
    elements.resume.textContent = lignes.join('\n');
  }

  function montrerErreur(message) {
    elements.erreur.textContent = message;
    elements.erreur.hidden = false;
  }

  elements.annuler.addEventListener('click', () => elements.dialogue.close());

  elements.enregistrer.addEventListener('click', () => {
    const erreur = erreurActuelle();
    if (erreur) {
      montrerErreur(erreur);
      return;
    }
    demanderSiMini(() => verifierEjections(() => rappels.enregistrer(genre, entreeActuelle())));
  });

  // Demande de saab : un PZL auquel il manque des billes est peut-etre un Mini
  // PZL — on le demande (jamais force : 3 vrais PZL de KAAWA en manquent aussi).
  function demanderSiMini(suite) {
    const position = positionDeLaSaisie(editeur.saisie());
    if (genre !== 'puzzles' || choix.typeDePuzzle !== 'PZL' || !aMoinsDeBillesQuUnJeuComplet(position)) {
      suite();
      return;
    }
    rappels.confirmer(
      `Moins de ${formeDuPlateau().billesParCamp} billes dans un camp (éjectées comprises) : est-ce un Mini PZL ?`,
      () => {
        choix = { ...choix, typeDePuzzle: 'Mini_PZL' };
        afficherResume();
        suite();
      },
      'Mini PZL',
      { texte: 'Garder PZL', surRefus: suite }
    );
  }

  // Garde-fou de KAAWA : un puzzle part presque toujours d'une fin de partie.
  function verifierEjections(suite) {
    const saisie = editeur.saisie();
    if (genre === 'puzzles' && saisie.ejectionsNoires === 0 && saisie.ejectionsBlanches === 0) {
      rappels.confirmer('Aucune bille éjectée : est-ce bien la position de départ du puzzle ?', suite, 'Oui');
    } else {
      suite();
    }
  }

  function ouvrir(nouveauGenre, formulaire) {
    genre = nouveauGenre;
    source = formulaire?.source ?? null;
    modifieDe = formulaire?.modifieDe ?? null;
    const estPuzzle = genre === 'puzzles';
    // `formulaire.titre` : un formulaire rempli ailleurs qu'a partir d'un original (le Solveur, interface/solveur-position.js).
    elements.titre.textContent =
      formulaire?.titre ??
      (formulaire ? `Modifier ${estPuzzle ? 'le puzzle' : 'la variante'} (copie dans My)` : estPuzzle ? 'Nouveau puzzle (My)' : 'Nouvelle variante (My)');
    elements.sectionVariante.hidden = estPuzzle;
    elements.sectionPuzzle.hidden = !estPuzzle;

    elements.nom.value = formulaire?.nomSaisi ?? '';
    elements.createur.value = formulaire?.createur ?? '';
    for (const [cle, caseACocher] of casesTypes) caseACocher.checked = formulaire?.types?.includes(cle) ?? false;
    choix = estPuzzle && formulaire
      ? { typeDePuzzle: formulaire.typeDePuzzle, niveau: formulaire.niveau, premierJoueur: formulaire.premierJoueur, gagnant: formulaire.gagnant }
      : { ...CHOIX_PUZZLE_PAR_DEFAUT };
    elements.tours.value = formulaire?.toursMaximum ?? '';
    elements.solutions.value = formulaire?.solutionsAuPremierCoup ?? '';
    elements.debuts.value = formulaire?.debutsDeSolution ?? '';

    editeur.definir(formulaire?.position ?? POSITION_VIDE);
    afficherResume();
    elements.dialogue.showModal();
  }

  return { ouvrir };
}
