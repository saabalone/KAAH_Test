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
