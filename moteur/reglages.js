// Les réglages (phase 22) : couleurs des billes et du plateau, coordonnées sur
// les billes, mode simple (sans relief), et les deux réglages PZL "à usage
// unique" (moteur/reglages.js, consommerReglagesPzlUsageUnique — voir
// PLAN.md, phase 28 : le vrai déclencheur, une vérification du solveur,
// n'existe pas encore). Pur et immuable comme le reste du moteur : aucune
// fonction ici ne touche à `localStorage` ni au DOM — ça, c'est
// interface/reglages.js.
//
// Clés et valeurs par défaut IDENTIQUES à KAAWA (kaa_constants_ClO_Co.py,
// kaa_settings_popup_ClO_Co.py, `_TABS`), jamais inventées — vérifiées dans
// le vrai code :
//   - board.show_ball_coords (true), board.show_shadows (true),
//     board.bg_color (BOARD_BG_COLOR, [130, 130, 130]/255) ;
//   - colors.black (BLACK), colors.white (WHITE) — les couleurs des billes ;
//   - pzl.cache_offset_tours (4), pzl.save_threshold_sec (180),
//     pzl.random_permut_enabled (true).
//
// DÉLIBÉRÉMENT NON PORTÉES (aucun équivalent KAAH, verifié dans le vrai
// popup Settings de KAAWA) : les onglets Interface (tailles de police,
// largeur de la colonne laterale — KAAH s'adapte tout seul a l'ecran),
// Tooltip (KAAH utilise l'attribut HTML natif `title`, toujours actif, sans
// le cout d'un widget a part que ce reglage economiserait chez KAAWA), les
// couleurs d'ambiance secondaires (verte/rouge/jaune/texte/fond de popup,
// noir-blanc "UI"), les categories `ui.*`/`nav.*` (scroll Kivy, rotation
// 180 : remplacee par le face-a-face, phase 20). Un fichier KAAWA qui
// contient ces cles se lit quand meme sans erreur (test 2) : elles sont
// simplement ignorees a la lecture, jamais recopiees a l'ecriture — un
// export KAAH ne les fait donc pas revivre par erreur dans un fichier
// ensuite rouvert par KAAWA.
//
// board.show_shadows : la case a cocher "Ombres" de KAAWA ne retire QUE les
// 3 taches d'ombre portee (verifie dans kaa_board_widget_ClO_Co.py) ; le
// "mode simple" de KAAH est plus radical par necessite (interface/, pas ici) —
// retire aussi les cylindres de relief et les trous perfores, pour de vrai
// gagner en vitesse sur un telephone lent (PLAN.md, phase 22, demande de
// saab 2026-09-20 : 1 278 elements SVG dont 91 avec un filtre).
//
// Les conversions de couleur (hex <-> [r,g,b,a], degrades, nuances) vivent a
// part, dans moteur/couleurs.js — regle des 200 lignes (CLAUDE.md), ce
// fichier-ci ne s'occupe que du SCHEMA des reglages.
//
// Les valeurs par defaut (REGLAGES_PAR_DEFAUT) : moteur/reglages-par-defaut.js.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

// Bornes des reglages kaah numeriques (min, max, pas du curseur). Mesure
// faite dans le navigateur (2026-09-27) : la coordonnee la plus large ("b4")
// fait 5,9 unites en police 5, une bille 14 de diametre (rayon 7) — elle
// deborderait donc au-dela d'une police 11,8 ; 11 laisse la marge des polices
// qui different d'un appareil a l'autre ("jamais plus grande que la bille",
// saab). Rond vert : 1 = le rayon de la bille. Trou : 1 = sa taille actuelle.
// Opacite : jamais 0, une fleche invisible passerait pour un bogue.
const BORNES_REGLAGES_KAAH = {
  simple_hole_scale: { min: 0.3, max: 1, pas: 0.05 },
  ball_coord_size: { min: 2, max: 11, pas: 0.5 },
  dest_coord_size: { min: 2, max: 11, pas: 0.5 },
  green_marker_scale: { min: 0.2, max: 1, pas: 0.02 },
  // Jamais plus petite qu'un trou (RAYON_TROU_CENTRAL = 0,66 bille), toujours
  // plus petite qu'une bille (saab).
  loser_ball_scale: { min: 0.66, max: 0.95, pas: 0.01 },
  hint_opacity: { min: 0.1, max: 1, pas: 0.05 },
  threat_opacity: { min: 0.1, max: 1, pas: 0.05 },
  arrival_sec: { min: 0, max: 10, pas: 0.5 },
  random_margin_pct: { min: 1, max: 50, pas: 1 },
};

// Ramene chaque reglage borne dans ses bornes, et remplace un non-nombre par
// son defaut : un fichier importe (ou abime) ne doit jamais donner une
// coordonnee plus grande que la bille. Renvoie de nouveaux reglages.
function bornerReglages(reglages) {
  const kaah = { ...reglages.kaah };
  for (const [cle, { min, max }] of Object.entries(BORNES_REGLAGES_KAAH)) {
    const valeur = kaah[cle];
    kaah[cle] = Number.isFinite(valeur) ? Math.min(max, Math.max(min, valeur)) : REGLAGES_PAR_DEFAUT.kaah[cle];
  }
  return { ...reglages, kaah };
}

// Vrai seulement pour un objet simple ({...}), jamais pour un tableau, null,
// ou une primitive — un tableau (une couleur [r,g,b,a]) est une VALEUR pour
// cette fusion, jamais une categorie a fusionner recursivement.
function estObjetSimple(valeur) {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
}

// Fusionne `brut` (un objet quelconque, potentiellement du JSON etranger)
// sur REGLAGES_PAR_DEFAUT : seules les cles que REGLAGES_PAR_DEFAUT connait
// deja sont reprises, tout le reste de `brut` est ignore (voir l'en-tete du
// fichier). Ne plante jamais, quelle que soit la forme de `brut`.
function fusionnerReglages(brut) {
  function fusionnerNiveau(defaut, source) {
    const objetSource = estObjetSimple(source) ? source : {};
    const resultat = {};
    for (const cle of Object.keys(defaut)) {
      const valeurDefaut = defaut[cle];
      const valeurSource = objetSource[cle];
      resultat[cle] = estObjetSimple(valeurDefaut) ? fusionnerNiveau(valeurDefaut, valeurSource) : (valeurSource ?? valeurDefaut);
    }
    return resultat;
  }
  return fusionnerNiveau(REGLAGES_PAR_DEFAUT, brut);
}

// Lit un texte JSON (un fichier settings_N.json, produit par KAAWA ou par
// KAAH lui-meme) : jamais d'erreur, meme sur un texte illisible — les
// defauts s'appliquent alors integralement (test 2bis).
function lireReglagesJSON(texte) {
  let brut;
  try {
    brut = JSON.parse(texte);
  } catch {
    brut = {};
  }
  return fusionnerReglages(brut);
}

// L'inverse d'estObjetSimple pour une comparaison de VALEUR (nombre,
// booleen, tableau de nombres) : deux valeurs sont egales si leur JSON
// l'est — suffisant ici, aucune de ces valeurs ne contient de fonction ni
// de reference circulaire.
function memeValeur(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

// Un reglage differe-t-il de Défaut ? (phase 31, saab : sa rubrique passe en
// orange). Une couleur ([r, g, b, a], les seuls tableaux des reglages) se
// compare en hex, ce que montre le selecteur : un aller-retour par lui arrondit
// les composantes sans changer la couleur.
function reglageDifferentDuDefaut(reglages, categorie, cle) {
  const valeur = reglages[categorie]?.[cle];
  const defaut = REGLAGES_PAR_DEFAUT[categorie]?.[cle];
  if (Array.isArray(valeur) && Array.isArray(defaut)) return couleurVersHex(valeur) !== couleurVersHex(defaut);
  return !memeValeur(valeur, defaut);
}

// L'inverse de fusionnerReglages : ne garde QUE ce qui differe du defaut —
// un fichier sparse, exactement comme les vrais settings_N.json de KAAWA
// (verifie sur un exemplaire reel : 6 categories partielles seulement,
// aucune des cles restees au defaut n'y figure).
function ecrireReglagesJSON(reglages) {
  function differencesNiveau(defaut, valeurs) {
    const differences = {};
    for (const cle of Object.keys(defaut)) {
      if (estObjetSimple(defaut[cle])) {
        const sousDifferences = differencesNiveau(defaut[cle], valeurs[cle]);
        if (Object.keys(sousDifferences).length > 0) differences[cle] = sousDifferences;
      } else if (!memeValeur(valeurs[cle], defaut[cle])) {
        differences[cle] = valeurs[cle];
      }
    }
    return differences;
  }
  return JSON.stringify(differencesNiveau(REGLAGES_PAR_DEFAUT, reglages), null, 2);
}

// Les deux reglages PZL "a usage unique" (KAA_aide.txt, chapitre 12,
// "REGLAGES PZL A USAGE UNIQUE") : consommes des qu'une verification REELLE
// du solveur conclut (PLAN.md, phase 28 — pas encore construite ici, cette
// fonction n'est donc pour l'instant appelee par aucun code, seulement
// testee). `random_permut_enabled` n'est PAS concerne : c'est un choix de
// PUZZLE permanent (phase 16 amendee), pas un reglage de test ponctuel.
function consommerReglagesPzlUsageUnique(reglages) {
  return {
    ...reglages,
    pzl: {
      ...reglages.pzl,
      cache_offset_tours: REGLAGES_PAR_DEFAUT.pzl.cache_offset_tours,
      save_threshold_sec: REGLAGES_PAR_DEFAUT.pzl.save_threshold_sec,
    },
  };
}
