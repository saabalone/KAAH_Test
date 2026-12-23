// La visite FAIT SEMBLANT (saab, 2026-12-17 : « tu fais une simulation pas en vrai pour ne pas avoir un PZL qd on
// quitte ») : le doigt se pose (interface/demo-doigt.js) et l'ecran change comme sous un vrai toucher, mais aucun vrai
// bouton n'est touche — rien n'est retenu sur l'appareil, rien ne se charge. La prochaine vraie ouverture de la fenetre
// (interface/puzzles.js) reconstruit filtres, liste et apercu.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

// Les PZL par leur nom, pour retrouver celui d'une ligne (donnees/kaa-puzzles.js et kaa-puzzles-machine.js).
let puzzlesParNom = null;
function puzzleDuNom(nom) {
  puzzlesParNom ??= new Map([...lirePuzzles(KAA_PZL_KAA), ...lirePuzzles(KAA_PZL_MACHINE)].map((puzzle) => [puzzle.nom, puzzle]));
  return puzzlesParNom.get(nom);
}
const puzzleDeLaLigne = (ligne) => puzzleDuNom(ligne.querySelector('.ligne-liste-texte')?.textContent);

// Ce qu'une simulation change HORS d'une fenetre que la visite referme (le panneau de la Sequence) : remis comme avant
// quand la visite finit (interface/demo-visite.js). Une seule annulation par cle : revenir sur l'etape garde l'etat d'origine.
const annulationsDeLaVisite = new Map();
function retenirAvantLaSimulation(cle, annuler) {
  if (!annulationsDeLaVisite.has(cle)) annulationsDeLaVisite.set(cle, annuler);
}
function annulerLesSimulations() {
  for (const annuler of annulationsDeLaVisite.values()) annuler();
  annulationsDeLaVisite.clear();
}

// Chaque simulation recoit l'element « touche » et la description `toucher` de l'etape (donnees/demo-etapes.js).
const SIMULATIONS_DE_LA_VISITE = {
  // Un filtre des PZL s'allume, et la liste ne garde que sa categorie (moteur/classement.js, filtrerPuzzles) ; une
  // rubrique sans ligne disparait, les autres disent leur nouveau compte.
  filtrePuzzles(bouton, { cle }) {
    for (const autre of bouton.parentElement.children) autre.classList.toggle('bouton-actif', autre === bouton);
    let titre = null;
    let nombre = 0;
    const finirLaRubrique = () => {
      if (!titre) return;
      titre.style.display = nombre ? '' : 'none';
      titre.textContent = titre.textContent.replace(/\(\d+\)$/, `(${nombre})`);
    };
    for (const element of document.getElementById('liste-puzzles').children) {
      if (element.classList.contains('titre-type-jeux')) {
        finirLaRubrique();
        titre = element;
        nombre = 0;
        continue;
      }
      const garde = puzzleDeLaLigne(element)?.categorie === cle;
      element.style.display = garde ? '' : 'none';
      if (garde) nombre += 1;
    }
    finirLaRubrique();
  },

  // Une machine choisie pour un camp, dans Nouvelle partie (saab, 2026-12-17 : « tu ne fais pas voir les niveaux ») : son
  // bouton s'allume et ses reglages (niveau, profil, temps) apparaissent, comme interface/choix-joueurs.js (afficher) ;
  // rien n'est retenu, la prochaine vraie ouverture remet les joueurs retenus (preparer).
  choisirLaMachine(bouton) {
    const choix = bouton.closest('.choix-joueur');
    for (const autre of choix.querySelectorAll('[data-role]')) autre.classList.toggle('bouton-actif', autre === bouton);
    choix.querySelector('.reglages-machine').hidden = false;
    for (const nom of choix.querySelectorAll('.choix-nom-joueur, .noms-connus')) nom.hidden = true;
  },

  // Le plateau du Grand Abalone choisi dans Variantes (saab, 2026-12-17 : « montre Abalone puis toucher GA qui met GA
  // dans le petit plateau ») : son bouton s'allume et le petit plateau montre la variante `nom` du Grand Abalone
  // (interface/variantes.js) ; la prochaine vraie ouverture remet le plateau de la partie.
  choisirLeGrandAbalone(bouton, { nom }) {
    for (const autre of bouton.parentElement.children) autre.classList.toggle('bouton-actif', autre === bouton);
    const variante = lireVariantes(variantesEnGrandAbalone(KAA_VARIANTS_KAA)).find((uneVariante) => uneVariante.nom === nom);
    if (variante) dessinerApercuDeLaVariante(document.getElementById('apercu-variante'), variante);
  },

  // Pendule (Bonus) choisie dans Nouvelle partie : son bouton s'allume, le temps de depart et le bonus apparaissent, comme
  // interface/pendules-mode.js (choisirMode) ; la prochaine vraie ouverture remet le mode de la partie.
  choisirLaPendule(bouton) {
    for (const autre of bouton.parentElement.children) autre.classList.toggle('bouton-actif', autre === bouton);
    document.getElementById('section-temps-pendule').hidden = false;
    document.getElementById('section-bonus-pendule').hidden = false;
    document.getElementById('section-delai-pendule').hidden = true;
  },

  // Rechercher ▶ dans Mes parties : son panneau se deplie (interface/mes-parties.js), replie a chaque ouverture.
  deplierLaRecherche(bouton) {
    document.getElementById('panneau-filtre-selection-parties').hidden = false;
    bouton.textContent = 'Rechercher ▼';
  },

  // Une ceinture ou un jeu de la boite Entrainement : le vrai bouton, car il ne fait que montrer (rien n'est retenu avant ▶).
  regarder(bouton) {
    bouton.click();
  },

  // Le nom d'un jeu dans Ceintures × Variantes : son image et ses ceintures, sans le retenir parmi les jeux vus.
  imageDuJeu(nom) {
    // Revoir : un second toucher sur le meme jeu fermerait son image.
    const dejaMontre = document.getElementById('nom-image-ceintures-jeux').textContent === nom.closest('tr').dataset.nom;
    if (dejaMontre && !document.getElementById('image-ceintures-jeux').hidden) return;
    const vus = window.localStorage.getItem(CLE_JEUX_VUS);
    nom.click();
    if (vus === null) window.localStorage.removeItem(CLE_JEUX_VUS);
    else window.localStorage.setItem(CLE_JEUX_VUS, vus);
  },

  // Le drapeau ou le « = » : la vraie question verte, sur le vrai plateau, que personne n'attend (interface/abandon-nulle.js).
  demanderLaFin(bouton) {
    const svg = document.getElementById('plateau');
    amenerLePlateauSansAttendre(); // interface/arrivee-plateau.js
    retenirAvantLaSimulation('fin', () => cacherLaDemandeDeFin(svg));
    cacherLaDemandeDeFin(svg);
    montrerLaDemandeDeFin(svg, bouton);
  },
  cacherLaQuestion() {
    cacherLaDemandeDeFin(document.getElementById('plateau'));
  },

  // Le doigt seul : la pendule touchee pour de faux ne lance rien (la pause, elle, se montre : interface/demo-visite.js).
  rien() {},

  // Le panneau de la Sequence ouvert (interface/saisie.js, basculerPanneauArbre), sans rien retenir : remis comme avant a la
  // fin de la visite. Son bouton suit tout seul (synchroniserBoutonsPanneauArbre).
  ouvrirLaSequence() {
    const parties = ['arbre-panneau', 'arbre', 'sequence-barre', 'commentaires-liste', 'commentaires-barre'].map((id) => document.getElementById(id));
    const avant = parties.map((partie) => partie.hidden);
    retenirAvantLaSimulation('sequence', () => parties.forEach((partie, rang) => (partie.hidden = avant[rang])));
    parties.forEach((partie, rang) => (partie.hidden = rang >= 3));
  },

  // Une ligne de Mes parties regardee : en evidence, et sa partie sur le petit plateau (interface/mes-parties.js), sans la
  // charger ; la prochaine vraie ouverture refait la liste.
  lignePartie(ligne) {
    ligne.classList.add('ligne-partie-previsualisee');
    const entree = listerPartiesEnregistrees().find((uneEntree) => uneEntree.id === ligne.dataset.id);
    if (entree) dessinerApercuDeLaPartieEnregistree(document.getElementById('apercu-partie'), entree);
  },

  // Une ligne regardee : en evidence, et son PZL sur le petit plateau (interface/puzzles-ligne.js) — sans le compter
  // parmi les PZL vus ni pouvoir le charger.
  lignePuzzle(ligne) {
    for (const autre of document.querySelectorAll('#liste-puzzles .ligne-variante-previsualisee')) autre.classList.remove('ligne-variante-previsualisee');
    ligne.classList.add('ligne-variante-previsualisee');
    const puzzle = puzzleDeLaLigne(ligne);
    if (puzzle) dessinerApercuDuPuzzle(document.getElementById('apercu-puzzle'), puzzle);
  },
};

// Les fleches de Conseils ou de Menaces (saab, 2026-12-17 : la visite fait semblant) : dessinees sur le petit plateau
// de la Demo, avec les fonctions de la partie (rendu/conseils.js, rendu/menaces.js) — le vrai plateau n'en a aucune.
// `base` : la base de coups des Conseils, celle d'Abalone (index.html) ; une base pas encore chargee : aucune fleche.
function dessinerLesFlechesDeLaDemo(svg, etape, etat, base) {
  if (etape.fleches === 'menaces') dessinerFlechesMenaces(svg, menacesDeLaPosition(etat));
  if (etape.fleches === 'conseils') {
    const conseils = conseilsDuCampAuTrait(base, etape.position, etat.joueurAuTrait);
    dessinerFlechesConseils(svg, flechesDesConseils(conseils, null));
  }
}

// Une fenetre de KAAH montree sans sa machinerie (saab, 2026-12-17 : la partie en direct, sans rien relier) : ouverte
// telle quelle, seules ses `parties` nommees visibles. Refermee, chaque partie reprend l'etat qu'elle avait avant.
function creerFenetreSimulee() {
  let fenetre = null;
  let etatsAvant = []; // [partie, cachee avant la visite]
  function montrer({ id, parties }) {
    if (fenetre?.id !== id) cacher();
    if (!fenetre) {
      fenetre = document.getElementById(id);
      etatsAvant = [...fenetre.querySelectorAll(':scope > div[id]')].map((partie) => [partie, partie.hidden]);
      fenetre.showModal();
    }
    for (const [partie] of etatsAvant) partie.hidden = !parties.includes(partie.id);
  }
  function cacher() {
    if (!fenetre) return;
    for (const [partie, cachee] of etatsAvant) partie.hidden = cachee;
    fenetre.close();
    fenetre = null;
  }
  return { montrer, cacher };
}

// Le nom du profil sur le petit plateau, LA OU LE VRAI PLATEAU L'ECRIT (rendu/nom-reglages-plateau.js : dans le cadre, en haut a
// droite), et une fleche « Profil du plateau » qui le montre (saab, 2026-12-17 : « il faut montrer où est écrit Terre sur le
// plateau et donc que ça correspond au profil du plateau »). A appeler dans le sens du dessin (dessinerNoirEnBas).
const TAILLE_DE_LA_LEGENDE_DU_PROFIL = 7;
const ECART_DE_LA_FLECHE_DU_PROFIL = 6; // la pointe s'arrete avant le nom, pour ne pas le cacher
const POINTE_DE_LA_FLECHE_DU_PROFIL = 3;
function ecrireLeProfilSurLePlateau(svg, nomDuProfil) {
  afficherNomDesReglages(svg, nomDuProfil);
  const [, cibleX, cibleY] = /rotate\(\S+ (\S+) ([^)]+)\)/.exec(svg.querySelector('.nom-reglages-plateau').getAttribute('transform')).map(Number);
  const [gauche, haut] = svg.getAttribute('viewBox').split(' ').map(Number);
  const legende = creerElementSVG('text', { x: gauche + 3, y: haut + TAILLE_DE_LA_LEGENDE_DU_PROFIL + 2, class: 'profil-demo', 'font-size': TAILLE_DE_LA_LEGENDE_DU_PROFIL });
  legende.textContent = 'Profil du plateau';
  svg.appendChild(legende);
  const boite = legende.getBBox();
  const depart = { x: boite.x + boite.width + 2, y: boite.y + boite.height / 2 };
  const longueur = Math.hypot(cibleX - depart.x, cibleY - depart.y);
  const sens = { x: (cibleX - depart.x) / longueur, y: (cibleY - depart.y) / longueur };
  const pointe = { x: cibleX - sens.x * ECART_DE_LA_FLECHE_DU_PROFIL, y: cibleY - sens.y * ECART_DE_LA_FLECHE_DU_PROFIL };
  const cote = (signe) => `${pointe.x - (sens.x + signe * sens.y) * POINTE_DE_LA_FLECHE_DU_PROFIL} ${pointe.y - (sens.y - signe * sens.x) * POINTE_DE_LA_FLECHE_DU_PROFIL}`;
  svg.appendChild(creerElementSVG('path', { class: 'fleche-profil-demo', d: `M ${depart.x} ${depart.y} L ${pointe.x} ${pointe.y} M ${cote(1)} L ${pointe.x} ${pointe.y} L ${cote(-1)}` }));
}
