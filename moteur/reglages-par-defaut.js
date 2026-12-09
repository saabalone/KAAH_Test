// Les REGLAGES PAR DEFAUT de KAAH, au format du fichier de reglages de KAAWA (extrait de moteur/reglages.js, regle des 200
// lignes ; le schema, ce qui est garde ou omis de KAAWA, y est decrit).
//
// Pas d'import ni d'export (voir moteur/plateau.js).

const REGLAGES_PAR_DEFAUT = {
  board: {
    show_ball_coords: true,
    show_shadows: true,
    bg_color: [130 / 255, 130 / 255, 130 / 255, 1],
    // HOLE_COLOR de KAAWA : le fond des 61 trous perfores — deliberement
    // different de bg_color (un vrai plateau a un creux plus sombre que sa
    // surface), voir teinterNiveauGris plus bas pour les nuances qui en
    // decoulent (paroi du trou).
    hole_color: [90 / 255, 90 / 255, 90 / 255, 1],
    // app_bg_color de KAAWA (BG_COLOR, un cuivre) : PAS repris comme defaut,
    // volontairement — KAAH a le sien depuis toujours (styles.css, #595959,
    // "rappelle le bois sombre du plateau physique"), jamais celui de
    // KAAWA. Seule la CLE est reprise, pour qu'un export KAAH reste un
    // fichier settings_N.json valide et que l'import d'un fichier KAAWA
    // recupere bien sa couleur si saab la veut.
    app_bg_color: [0x59 / 255, 0x59 / 255, 0x59 / 255, 1],
  },
  colors: {
    black: [31 / 255, 31 / 255, 31 / 255, 1],
    white: [0xe4 / 255, 0xe4 / 255, 0xe4 / 255, 1],
  },
  pzl: {
    cache_offset_tours: 4,
    save_threshold_sec: 180,
    random_permut_enabled: true,
  },
  // La base de coups choisie ("BDD moves", kaa_settings_popup_ClO_Co.py F6) :
  // un nom de fichier KAA_NEXT_MOVE_REF_*.csv, ou null ("(auto)" chez KAAWA,
  // aucun defaut dans kaa_constants). null vaut, dans KAAH, sa base integree
  // (moteur/bases-coups.js, nomBaseAUtiliser).
  nextmove: {
    bdd_file: null,
  },
  // Six couleurs SANS EQUIVALENT KAAWA (comme le volume des sons, phase
  // 21bis) : demandees par saab, absentes du vrai Settings de KAAWA — rangees
  // a part, jamais dans `board`/`colors` ci-dessus qui, elles, doivent rester
  // identiques a KAAWA (voir l'en-tete du fichier). Un fichier exporte par
  // KAAH garde cette categorie ; un KAAWA qui le relit l'ignore simplement
  // (kaa_constants_ClO_Co.py, deep_update : une cle inconnue au premier
  // niveau est ajoutee a ses reglages, jamais lue par la suite — verifie
  // dans son code source, jamais une erreur).
  kaah: {
    eject_bg_color: [0x8a / 255, 0x8a / 255, 0x8a / 255, 1], // case vide d'une piste d'ejection
    occ_bg_color: [0x82 / 255, 0x82 / 255, 0x82 / 255, 1], // cadre du compteur Occ (rendu/corde.js)
    coord_board_color: [0xcf / 255, 0xcf / 255, 0xcf / 255, 1], // bordure de coordonnees a-i/1-9
    // Coordonnee ecrite sur chaque bille : claire sur bille NOIRE (cette cle),
    // foncee sur bille BLANCHE (la suivante). Une seule couleur pour les deux
    // camps (2026-09-26) la rendait invisible sur les billes blanches (saab).
    coord_ball_color: [0xe4 / 255, 0xe4 / 255, 0xe4 / 255, 1],
    coord_white_ball_color: [0x1f / 255, 0x1f / 255, 0x1f / 255, 1],
    select_ring_color: [0xc8 / 255, 0x7f / 255, 0x32 / 255, 1], // anneau autour de la case de la bille selectionnee (rendu/selection.js)
    dest_fill_color: [0x00 / 255, 0xaa / 255, 0x3e / 255, 1], // rond translucide d'une case d'arrivee possible (rendu/coordonnees-jeu.js)
    // Rond vert translucide sur chaque bille SELECTIONNABLE (camp au trait), la
    // meme couleur/mecanique que dest_fill_color (saab : "rester dans la logique
    // du vert") — pas une couleur a part, un simple interrupteur "Sélection sur
    // bille" dans Affichage (interface/reglages.js). true par defaut : nouveaute
    // KAAH, jamais dans un vrai fichier KAAWA.
    show_selectable_balls: true,
    // Tailles (saab, 2026-09-27), en unites du dessin du plateau ; bornes dans
    // BORNES_REGLAGES_KAAH plus bas. Defauts = l'aspect d'avant, au pixel pres.
    simple_hole_scale: 1, // trou du mode simple, fraction de sa taille actuelle (le maximum)
    ball_coord_size: 5, // police des coordonnees sur les billes
    dest_coord_size: 5, // police des coordonnees des cases d'arrivee
    green_marker_scale: 0.66, // rond vert (selectionnable ET arrivee), fraction du rayon d'une bille
    loser_ball_scale: 0.8, // bille du perdant en fin de partie, fraction du rayon d'une bille (saab, 2026-09-30)
    // Pendules couchees en haut et en bas a droite, Occ sous le titre (saab,
    // 2026-10-01, rendu/pendule-horizontale.js) ; debout par defaut.
    horizontal_clocks: false,
    // L'ARRIVEE DU PLATEAU (saab, 2026-11-30 : « le plateau arrive de l'espace avec en fond la constellation d'Orion
    // [...] en 4 ou 5 s (à régler si on veut + ou -) ») : sa duree en secondes, 0 sans arrivee
    // (interface/arrivee-plateau.js) ; et le fond d'Orion derriere toute la page (rendu/orion.js), qui reste.
    arrival_sec: 4.5,
    // La case Orion (saab, 2026-12-09 : « coche Orion, qui supprime l'effet du plateau qui arrive, coché par défaut = effet ») :
    // decochee, le plateau est la tout de suite, sans toucher a sa duree.
    board_arrival: true,
    orion_background: true,
    // La machine joue l'ouverture dans la base de coups (son livre) : le choix
    // propose par defaut a chaque machine (saab, 2026-10-01, interface/choix-joueurs.js).
    ia_book: true,
    // LA MARGE DU HASARD (saab, 2026-12-02 ; moteur/hasard.js) : quand le bouton Hasard est actif, la machine peut jouer un coup
    // qui vaut jusqu'a ce pourcentage d'une bille de moins que le meilleur. Un dixieme de bille : assez pour varier, trop peu
    // pour jouer un coup qui perd une bille.
    random_margin_pct: 10,
    // Fleches de Conseils (rendu/conseils.js) : une couleur par resultat, une
    // opacite pour toutes (1 = opaque).
    hint_win_color: [0x2e / 255, 0xcc / 255, 0x55 / 255, 1],
    hint_loss_color: [0xe0 / 255, 0x40 / 255, 0x40 / 255, 1],
    hint_draw_color: [0x4a / 255, 0xa8 / 255, 0xff / 255, 1],
    hint_tie_color: [0x9a / 255, 0x9a / 255, 0x9a / 255, 1],
    // L'opacite des fleches de fond de « Tout afficher » (la fleche choisie reste opaque :
    // saab, 2026-10-22 ; styles.css, .fleche-conseil-translucide) — 0,5, la Transparence a 50 %
    // (saab, 2026-10-23).
    hint_opacity: 0.5,
    // Fleches de Menaces (rendu/menaces.js) : une couleur par sorte, une
    // opacite de base (les ejections restent un peu plus appuyees, styles.css).
    threat_friend_color: [0x2e / 255, 0xcc / 255, 0x55 / 255, 1],
    threat_enemy_color: [0xcc / 255, 0x6a / 255, 0x00 / 255, 1],
    threat_eject_color: [0xe0 / 255, 0x40 / 255, 0x40 / 255, 1],
    threat_win_eject_color: [0xe0 / 255, 0x40 / 255, 0x40 / 255, 1],
    threat_opacity: 0.6,
    // Chevron du dernier coup (rendu/fleche-dernier-coup.js).
    chevron_black_ball_color: [0xe4 / 255, 0xe4 / 255, 0xe4 / 255, 1],
    chevron_white_ball_color: [0x1f / 255, 0x1f / 255, 0x1f / 255, 1],
    chevron_eject_color: [0xe0 / 255, 0x40 / 255, 0x40 / 255, 1],
  },
};
