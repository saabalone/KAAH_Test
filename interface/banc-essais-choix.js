// Les CHOIX du banc d'essais (interface/banc-essais.js lance et affiche) : les
// profils a essayer, chacun avec son niveau et sa reflexion (saab, 2026-10-08 :
// « choisir des niveaux et tps de reflexion differents pour chaque fichier » ;
// au depart ceux par defaut, en bas, avec des fleches : le niveau de 1 en 1, la
// reflexion de palier en palier), la reference (de meme), les poids a faire
// varier, les parties — et leur TOTAL, recalcule a chaque changement (saab :
// « l'essai se fait tjs sur 80 parties » : c'etait 2 essais × 20 ouvertures ×
// revanche, mais rien ne le disait). Et l'etape 2 : PARTIES (avec ou sans
// recolte de puzzles, ses tours mini) ou PUZZLES (de KAAWA, My, tours mini et maxi).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : lireMachine, nomDeLaMachine (moteur/ia.js),
// CLES_REGLAGES_IA, LIBELLES_REGLAGES_IA (moteur/historique-profil-ia.js),
// CLES_OPTIONS_IA (moteur/ia-ajouts.js), CLES_CASES_IA_V3 (moteur/ia-evaluation-
// v3.js), CLE_CASES_BANC, REGLAGES_DE_RECHERCHE_BANC, variantesDuBanc,
// lireValeursDuBanc (moteur/banc-essais.js), listerProfilsIA, libelleProfilIA,
// infobulleDuProfilIA, numeroDesAjoutsDe (interface/profils-ia.js), niveauDuBanc, tempsDuBanc, niveauVoisin,
// tempsVoisin, reglageDeRecherche, NIVEAU_PAR_DEFAUT_BANC, TEMPS_PAR_DEFAUT_BANC
// (interface/banc-essais-champs.js), puzzlesDuBanc (moteur/banc-puzzles.js),
// lirePuzzlesDuBanc (interface/banc-essais-puzzles.js), creerChoixDesJeuxDuBanc
// (interface/banc-essais-jeux.js), creerReglageDeLEssai (interface/banc-essais-reglage.js),
// dessinerLesProfilsDuBanc, afficherLesOriginesDuBanc (interface/banc-essais-profils.js), nomDuProfilIAParDefaut
// (interface/profils-ia.js)
// viennent de fichiers charges avant celui-ci.

const COEURS_LAISSES_AU_RESTE = 1;
// Les tours de la recolte : TOURS_MAXI_RECOLTE_PROPOSES, TOURS_MAXI_RECOLTE_LIMITE (moteur/banc-puzzles.js).
const TOURS_MIN_RECOLTE_BANC = 3; // au-dessous, des puzzles de 1 ou 2 tours seulement
const entierEntre = (texte, min, max, defaut) => Math.min(max, Math.max(min, Math.round(Number(texte)) || defaut));

// La variante des parties tant qu'on n'en choisit pas d'autre : celle du banc d'avant.
const VARIANTE_PAR_DEFAUT_BANC = 'Marguerite Belge';

// `elements` : les champs de la boite (index.html, #dialogue-banc-essais) ;
// `obtenirJeux()` : { variantes, puzzles } (les variantes des parties).
function creerChoixDuBanc(elements, obtenirJeux) {
  const coches = new Set();
  // Le plateau des parties (saab, 2026-12-01 : « Dans LabaAlone il faut ajouter GA ») : au Grand Abalone, les profils de KAIGA
  // (interface/banc-essais-kaiga.js), ses variantes et ses poids ; pas de livre (styles.css, .banc-ga).
  let grandAbalone = false;
  let referenceVoulue = null; // en changeant de plateau : la reference qu'on y avait
  const profilsDuPlateau = () => (grandAbalone ? listerProfilsKaiga() : listerProfilsIA());
  const recherches = new Map(); // nom du profil -> { niveau, temps } (textes tapes)
  const rechercheDeLaReference = {}; // { niveau, temps } (textes tapes)

  // Les deux reglages d'un profil (`tapes` : ce qu'on y a mis), chacun avec − et +.
  const reglagesDuProfil = (tapes, retenir, nom) => {
    const { niveau, temps } = parDefaut();
    const champNiveau = reglageDeRecherche(niveauDuBanc(tapes.niveau ?? '', niveau), niveauVoisin, retenir('niveau'), `Niveau de ${nom}${grandAbalone ? ' (1 à 10, comme les boutons du choix des joueurs)' : ''}`);
    // Au Grand Abalone, un rang de l'echelle de KAIGA : son nom a cote (saab, 2026-12-03 : « Oui mets dans LabAl et Réfléchir »).
    if (grandAbalone) champNiveau.append(creerNomDuRangKaiga(champNiveau.querySelector('input')));
    return [
      champNiveau,
      reglageDeRecherche(tempsDuBanc(tapes.temps ?? '', temps), tempsVoisin, retenir('temps'), `Réflexion max de ${nom}, en secondes (0 : sans limite, le niveau est toujours atteint)`),
    ];
  };

  const parDefaut = () => ({
    niveau: niveauDuBanc(elements.niveau.value, NIVEAU_PAR_DEFAUT_BANC),
    temps: tempsDuBanc(elements.temps.value, TEMPS_PAR_DEFAUT_BANC),
  });

  const profilDuBanc = (profil, tapes = {}) => (grandAbalone ? profilKaigaDuBanc(profil, niveauDuBanc(tapes.niveau ?? '', parDefaut().niveau), tempsDuBanc(String(tapes.temps ?? '').replace(',', '.'), parDefaut().temps)) : profilDeKaiDuBanc(profil, tapes));
  const profilDeKaiDuBanc = (profil, tapes = {}) => ({
    nom: libelleProfilIA(profil),
    profil: profil.nom, // son nom d'origine (Valider le profil, interface/banc-essais-reglage.js)
    style: profil.style,
    numeroDePoids: profil.numeroDePoids, // le _v de son nom (moteur/noms-ia.js)
    versionProfil: profil.courante, // le _h d'un profil retouche (moteur/ia.js, suffixeDeLaVersionDuProfil)
    version: profil.version,
    elagage: profil.elagage ?? 0,
    niveau: niveauDuBanc(tapes.niveau ?? '', parDefaut().niveau),
    temps: tempsDuBanc(String(tapes.temps ?? '').replace(',', '.'), parDefaut().temps),
    poids: lireMachine({ version: profil.version, style: profil.style, elagage: profil.elagage, poids: profil.poids }).poids,
    // Les copies de ses phases (les ajouts Ct et Ph, moteur/ia-phase.js), s'il en a.
    ...Object.fromEntries(CLES_DES_COPIES_DES_PHASES.filter((cle) => lireMachine(profil)[cle]).map((cle) => [cle, lireMachine(profil)[cle]])),
  });

  const variations = () =>
    [[elements.cle1, elements.valeurs1], [elements.cle2, elements.valeurs2]]
      .filter(([cle, valeurs]) => cle.value && lireValeursDuBanc(valeurs.value).length > 0)
      .map(([cle, valeurs]) => ({ cle: cle.value, valeurs: lireValeursDuBanc(valeurs.value) }));

  const mode = () => elements.modes.find((bouton) => bouton.checked)?.value ?? 'parties';
  // Regler l'essai (interface/banc-essais-reglage.js) : le premier profil coche.
  const reglage = creerReglageDeLEssai(elements.reglageEssai, () => afficherTotal());
  const premierCoche = () => profilsDuPlateau().find((profil) => coches.has(profil.nom));
  function afficherLeReglage() {
    if (!elements.reglageEssaiRepli.open || grandAbalone) return;
    const essai = premierCoche();
    reglage.afficher(profilDuBanc(listerProfilsIA().find((existant) => existant.nom === elements.reference.value), rechercheDeLaReference), essai ? profilDuBanc(essai, recherches.get(essai.nom)) : null);
  }
  // Les variantes des parties et les PZL des puzzles (interface/banc-essais-jeux.js).
  const choixVariantes = creerChoixDesJeuxDuBanc(elements.choixVariantes, 'Variantes', (nom) => nom === (grandAbalone ? VARIANTE_PAR_DEFAUT_BANC_KAIGA : VARIANTE_PAR_DEFAUT_BANC), () => afficherTotal());
  const choixPuzzles = creerChoixDesJeuxDuBanc(elements.choixPuzzles, 'PZL', () => true, () => afficherTotal());
  let nomsDesPuzzles = '';
  // Les variantes du plateau choisi (moteur/variantes-grand-abalone.js : celles du Grand Abalone ont leur champ plateau).
  const variantesDuPlateau = () => obtenirJeux().variantes.filter((variante) => (variante.plateau === FORME_GRAND_ABALONE.nom) === grandAbalone);
  const variantesChoisies = () => {
    const choisies = choixVariantes.choisis();
    return variantesDuPlateau().filter((variante) => choisies.includes(variante.nom)).map((variante) => ({ nom: variante.nom, position: variante.texteBrut }));
  };
  // Le handicap et les billes enlevees des parties (interface/banc-essais-handicap.js).
  const handicapDesParties = brancherLeHandicapDuBanc(elements.handicap, variantesChoisies, () => grandAbalone);

  const parametres = () => ({
    grandAbalone,
    coupsAuHasard: entierEntre(elements.hasardGrandAbalone.value, 0, COUPS_AU_HASARD_MAX_BANC_KAIGA, COUPS_AU_HASARD_PAR_DEFAUT_BANC_KAIGA),
    mode: mode(),
    ouvertures: Math.max(1, Number(elements.ouvertures.value) || 1),
    revanche: elements.revanche.checked,
    livre: elements.livre.checked,
    livreEssai: elements.livreEssai.checked,
    hasard: Math.max(0, Number(elements.hasard.value) || 0),
    // Le hasard des machines (moteur/hasard.js), en % d'une bille : 0, sans.
    margeHasard: entierEntre(elements.margeHasard.value, 0, BORNES_REGLAGES_KAAH.random_margin_pct.max, 0),
    recolte: {
      active: elements.recolte.checked,
      toursMini: entierEntre(elements.recolteToursMin.value, 1, TOURS_MAXI_RECOLTE_LIMITE, 2),
      toursMaxi: entierEntre(elements.recolteToursMax.value, TOURS_MIN_RECOLTE_BANC, TOURS_MAXI_RECOLTE_LIMITE, TOURS_MAXI_RECOLTE_PROPOSES),
    },
    variantes: variantesChoisies(),
    handicap: handicapDesParties.handicap(),
    toursMin: entierEntre(elements.puzzlesToursMin.value, 1, 99, 1),
    toursMax: entierEntre(elements.puzzlesToursMax.value, 1, 99, 99),
    defenseComplete: elements.defenseComplete.checked,
    solveur: elements.solveur.checked,
  });

  // Les puzzles a jouer en mode Puzzles : ceux de KAAWA et/ou les miens, entre les tours
  // mini et maxi (`filtre`) ; puis ceux qu'on a coches.
  const puzzlesDuFiltre = () => {
    const { toursMin, toursMax } = parametres();
    // Ceux du plateau choisi (moteur/variantes.js, duPlateau) : au Grand Abalone, les PZL recoltes par KAIGA.
    const duPlateauChoisi = duPlateau(lirePuzzlesDuBanc({ kaawa: elements.puzzlesKaawa.checked, my: elements.puzzlesMy.checked }), grandAbalone ? FORME_GRAND_ABALONE.nom : FORME_ABALONE.nom);
    return puzzlesDuBanc(duPlateauChoisi, { toursMin, toursMax });
  };
  const puzzles = () => {
    const choisis = choixPuzzles.choisis();
    return puzzlesDuFiltre().filter((puzzle) => choisis.includes(puzzle.nom));
  };

  // La valeur d'origine du parametre choisi dans « Faire varier », pour chaque
  // profil coche (saab, 2026-10-08 : « mets aussi la valeur d'origine qd on
  // choisit un parametre d'un fichier »).
  const afficherOrigines = () =>
    afficherLesOriginesDuBanc(elements, profilsDuPlateau().filter((profil) => coches.has(profil.nom)).map((profil) => profilDuBanc(profil, recherches.get(profil.nom))));

  function afficherTotal() {
    afficherOrigines();
    const { ouvertures, revanche } = parametres();
    const essais = coches.size * variations().reduce((nombre, { valeurs }) => nombre * valeurs.length, 1);
    const pluriel = (nombre, mot) => `${nombre} ${mot}${nombre > 1 ? 's' : ''}`;
    elements.dialogue.classList.toggle('banc-ga', grandAbalone);
    elements.detailNiveauKaiga.textContent = detailDuNiveauKaiga(niveauKaigaDuRang(parDefaut().niveau));
    for (const bouton of elements.plateaux) bouton.classList.toggle('bouton-actif', (bouton.dataset.plateauBanc === 'ga') === grandAbalone);
    elements.dialogue.classList.toggle('banc-en-puzzles', mode() === 'puzzles');
    elements.dialogue.classList.toggle('banc-en-ceintures', mode() === 'ceintures');
    if (mode() === 'ceintures') return void (elements.total.textContent = `${pluriel(coches.size, 'profil')} : le passage des ceintures (Ceintures des IA)`);
    if (mode() === 'puzzles') {
      // La liste suit le filtre (sans boucler : seulement quand ses noms changent).
      const noms = puzzlesDuFiltre().map((puzzle) => puzzle.nom);
      if (noms.join('|') !== nomsDesPuzzles) {
        nomsDesPuzzles = noms.join('|');
        return choixPuzzles.remplir(noms);
      }
      const nombre = puzzles().length;
      elements.total.textContent = `${pluriel(essais, 'essai')} × ${pluriel(nombre, 'puzzle')} = ${pluriel(essais * nombre, 'puzzle')} à jouer`;
      return;
    }
    const variantes = Math.max(1, choixVariantes.choisis().length);
    elements.total.textContent = `${pluriel(essais, 'essai')} × ${pluriel(variantes, 'variante')} × ${pluriel(ouvertures, 'ouverture')}${revanche ? ' × 2 (revanche)' : ''} = ${pluriel(essais * variantes * ouvertures * (revanche ? 2 : 1), 'partie')}`;
  }

  const remplirProfils = () =>
    dessinerLesProfilsDuBanc(elements, coches, recherches, reglagesDuProfil, grandAbalone, () => {
      afficherLeReglage();
      afficherTotal();
    });

  function remplir() {
    // Les choix de « Faire varier » (interface/banc-essais-champs.js).
    remplirLesChoixDesVariations([elements.cle1, elements.cle2], grandAbalone);
    const voulue = referenceVoulue;
    referenceVoulue = null;
    if (grandAbalone) remplirLaReferenceKaigaDuBanc(elements.reference, voulue);
    else {
      // Au chargement, l'IA par defaut (saab, 2026-12-08 : « le profil Référence doit être sur defaut au chargement »).
      const actuelle = voulue ?? (elements.reference.value || nomDuProfilIAParDefaut());
      elements.reference.replaceChildren(
        ...listerProfilsIADansLOrdre().map((profil) => {
          const option = new Option(libelleProfilIA(profil), profil.nom);
          option.title = infobulleDuProfilIA(profil);
          marquerSiProfilParDefaut(option, profil.nom);
          return option;
        })
      );
      elements.reference.value = listerProfilsIA().some((profil) => profil.nom === actuelle) ? actuelle : listerProfilsIA()[0]?.nom;
      suivreLeProfilParDefaut(elements.reference);
      colorerListeProfilsIA(elements.reference); // leurs couleurs, comme dans Reglages
    }
    if (!elements.paralleles.value) elements.paralleles.value = Math.max(1, (navigator.hardwareConcurrency || 2) - COEURS_LAISSES_AU_RESTE);
    const retenir = (cle) => (valeur) => (rechercheDeLaReference[cle] = valeur);
    elements.rechercheReference.replaceChildren(...reglagesDuProfil(rechercheDeLaReference, retenir, 'la référence'));
    remplirProfils();
    if (choixVariantes.choisis().length === 0 && obtenirJeux) choixVariantes.remplir(variantesDuPlateau().map((variante) => variante.nom));
    afficherTotal();
  }

  elements.style.addEventListener('change', remplirProfils);
  elements.reglageEssaiRepli.addEventListener('toggle', afficherLeReglage);
  elements.reference.addEventListener('change', afficherLeReglage);
  // Le total suit chaque changement ; les valeurs par defaut, les champs vides.
  elements.dialogue.addEventListener('input', afficherTotal);
  elements.dialogue.addEventListener('change', afficherTotal);
  for (const champ of [elements.niveau, elements.temps]) champ.addEventListener('input', () => remplir());
  // Abalone ou Grand Abalone : d'autres profils (leurs coches et leurs reglages repartent de zero), d'autres variantes (la
  // Marguerite Belge du plateau cochee), le niveau propose (au Grand Abalone, celui de la Nouvelle partie).
  const referencesDesPlateaux = new Map(); // grandAbalone -> nom de la reference
  for (const bouton of elements.plateaux) {
    bouton.addEventListener('click', () => {
      const versGrandAbalone = bouton.dataset.plateauBanc === 'ga';
      if (versGrandAbalone === grandAbalone) return;
      // La reference de chaque plateau se retrouve en y revenant.
      referencesDesPlateaux.set(grandAbalone, elements.reference.value);
      grandAbalone = versGrandAbalone;
      referenceVoulue = referencesDesPlateaux.get(grandAbalone) ?? null;
      coches.clear();
      recherches.clear();
      for (const cle of Object.keys(rechercheDeLaReference)) delete rechercheDeLaReference[cle];
      elements.niveau.value = grandAbalone ? NIVEAU_PROPOSE_BANC_KAIGA : NIVEAU_PAR_DEFAUT_BANC;
      choixVariantes.remplir(variantesDuPlateau().map((variante) => variante.nom));
      remplir();
    });
  }

  return {
    remplir,
    parametres,
    puzzles,
    // Les essais : chaque profil coche, avec son niveau et sa reflexion, et ses variantes.
    essais: () => variantesDuBanc(profilsDuPlateau().filter((profil) => coches.has(profil.nom)).map((profil) => (grandAbalone ? profilDuBanc(profil, recherches.get(profil.nom)) : reglage.retoucher(profilDuBanc(profil, recherches.get(profil.nom))))), variations()),
    reglage,
    // La reference, avec son niveau et sa reflexion ; « sans livre » dans son nom si besoin.
    reference: () => {
      const profil = profilDuBanc(profilsDuPlateau().find((existant) => existant.nom === elements.reference.value), rechercheDeLaReference);
      return grandAbalone || elements.livre.checked ? profil : { ...profil, nom: `${profil.nom} sans livre` };
    },
  };
}
