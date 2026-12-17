// LA DEMO de l'Aide (saab, 2026-12-16 : « une rubrique Démo, qui montrerait en expliquant sur un plateau un peu tout ce
// qu'on peut faire »). Les thèmes 1 a 4 : les regles. Chaque etape : une position (format KAAWA), et au choix
// - `depart` : la bille touchee la premiere (son anneau, puis les ronds verts de TOUS ses coups, comme en partie) ;
// - `coup` : le coup Nacre joue ensuite, que le vrai moteur relit et anime (interface/demo.js) — jamais un dessin a part ;
// - `affichage` : les ronds verts en Nacre, en Nacre etendu, ou les deux (moteur/destinations.js) ; Nacre sans lui.
// `mot` : ce que l'etape montre, ecrit en vert devant `texte` (saab, 2026-12-16 : « Ecrire en vert ce qu'on montre ») ;
// deux textes a part, chacun traduit (donnees/traduction-anglais.js, traduction-espagnol.js).
// Noir est toujours au trait (CLAUDE.md : Noir joue toujours en premier). Chaque coup est verifie par
// tests/demo-etapes.test.js.

const THEMES_DE_LA_DEMO = [
  {
    titre: 'Jouer un coup',
    etapes: [
      { position: '0c345e5_0g567', mot: 'Deux touchers', texte: 'Noir commence. Touchez une bille (1), puis un rond vert (2).' },
      { position: '0c345e5_0g567', depart: 'e5', coup: 'e5f6', mot: 'Une bille seule', texte: 'Elle va dans les 6 directions.' },
      { position: '0c34_0g567', depart: 'c3', coup: 'c3c5', mot: 'Deux billes en ligne', texte: 'Touchez celle de derrière, puis le rond devant le groupe.' },
      { position: '0c345e5_0g567', depart: 'c3', coup: 'c3c6', mot: 'Trois billes en ligne', texte: 'Trois au plus : le groupe avance d’une case.' },
      { position: '0c345e5_0g567', depart: 'c3', coup: 'c3d6', mot: 'De côté', texte: 'Les trois billes glissent ensemble, chacune vers une case vide.' },
      { position: '0c34_0g567', depart: 'c4', coup: 'c4d3', mot: 'De côté à deux billes', texte: 'La première touchée, puis l’arrivée de l’autre.' },
    ],
  },
  {
    titre: 'Nacre et Nacre étendu',
    etapes: [
      { position: '0e34_0e5g67', depart: 'e3', affichage: { nacre: true, etendu: false }, mot: 'Nacre', texte: 'Pour pousser, le rond vert est sur la bille adverse poussée (e5).' },
      { position: '0e34_0e5g67', depart: 'e3', affichage: { nacre: false, etendu: true }, mot: 'Nacre étendu', texte: 'Le rond est là où la bille poussée arrive (e6).' },
      { position: '0e34_0e5g67', depart: 'e3', coup: 'e3e5', affichage: { nacre: true, etendu: true }, mot: 'Les deux à la fois', texte: 'Chaque joueur choisit, dans la boîte de son nom.' },
      { position: '0e78_0e9g56', depart: 'e7', coup: 'e7e9', affichage: { nacre: false, etendu: true }, mot: 'Sur une éjection', texte: 'Pas de case après : le rond étendu reste sur la bille du bord.' },
    ],
  },
  {
    titre: 'Sumito : pousser',
    etapes: [
      { position: '0e34_0e5g67', depart: 'e3', coup: 'e3e5', mot: '2 contre 1', texte: 'Sumito : plus de billes que l’adversaire, en ligne.' },
      // Le meme sumito, a 3 ou a 2 billes (saab, 2026-12-16 : « un sumito avec choix de faire 3/1 ou 2/1 »).
      { position: '0e234_0e5g67', mot: '3 ou 2 billes', texte: 'Trois billes noires derrière la blanche : on choisit de pousser à 3 ou à 2.' },
      { position: '0e234_0e5g67', depart: 'e2', coup: 'e2e5', mot: '3 contre 1', texte: 'Touchez la bille du bout (e2) : les trois poussent.' },
      { position: '0e234_0e5g67', depart: 'e3', coup: 'e3e5', mot: '2 contre 1', texte: 'Touchez la 2e (e3) : seules deux poussent, e2 reste en place.' },
      { position: '0e234_0e56g7', depart: 'e2', coup: 'e2e5', mot: '3 contre 2', texte: 'Les deux billes blanches reculent ensemble.' },
      { position: '0e234_0e567g8', depart: 'e2', mot: '3 contre 3', texte: 'Impossible. Aucun rond vert vers les billes blanches.' },
      { position: '0e346_0e5g78', depart: 'e3', mot: 'Bille bloquée', texte: 'Une bille noire derrière la blanche : pas de poussée.' },
      { position: '0e4_0e5g67', depart: 'e4', mot: '1 contre 1', texte: 'Impossible aussi. Il faut être plus nombreux.' },
    ],
  },
  {
    titre: 'Éjection et victoire',
    etapes: [
      { position: '0e78_0e9g56', depart: 'e7', coup: 'e7e9', mot: 'Éjection', texte: 'Poussée hors du plateau, la bille blanche est éjectée.' },
      { position: '0e678_0e9g56', depart: 'e6', coup: 'e6e9', mot: '3 contre 1', texte: 'La bille du bord sort aussi.' },
      { position: '0e78_5e9g56', depart: 'e7', coup: 'e7e9', mot: 'Victoire', texte: 'Blanc a déjà perdu 5 billes. La 6e éjectée : Noir gagne.' },
    ],
  },
  {
    // Une VISITE (interface/demo-visite.js) : chaque etape montre un vrai bouton de KAAH (`cible`), dans la fenetre que
    // la visite ouvre (`ouvrir`) et la rubrique qu'elle deplie (`deplier`) ; rien n'est change a la place de l'utilisateur.
    titre: 'Couleurs du plateau',
    etapes: [
      // Les profils integres, sur le petit plateau (`profil` : ses couleurs, sans le choisir), avant la visite.
      { position: '0c345e5_0g567', profil: 'KAAWA', mot: 'KAAWA', texte: 'Le gris de KAAWA, le jeu d’origine.' },
      { position: '0c345e5_0g567', profil: 'Lune', mot: 'Lune', texte: 'Un gris de lune, plus sombre.' },
      { position: '0c345e5_0g567', profil: 'Terre', mot: 'Terre', texte: 'Bleu aux trous dorés : celui du départ.' },
      { position: '0c345e5_0g567', profil: 'Soleil', mot: 'Soleil', texte: 'Jaune et orange, fond compris.' },
      { position: '0b5c5d5e5_0g8h8h9', profil: 'Mars', forme: 'Grand Abalone', mot: 'Mars', texte: 'Le brun du Grand Abalone, qui a son propre profil.' },
      { cible: '#plateau #nom-reglages-plateau', mot: 'Sur votre plateau', texte: 'Le nom du profil est écrit ici, dans le cadre : c’est le profil du plateau.' },
      { cible: '#bouton-reglages', mot: 'Réglages', texte: 'Touchez la roue dentée, dans la colonne de gauche.' },
      { ouvrir: 'reglages', cible: '#select-profil-reglages', mot: 'Profil du plateau', texte: 'Choisissez KAAWA, Lune, Terre, Soleil ou Mars : le plateau prend ses couleurs.' },
      { ouvrir: 'reglages', deplier: '#dialogue-reglages [data-rubrique="plateau"]', cible: '#couleur-fond-plateau', mot: 'Vos couleurs', texte: 'Dans Plateau, touchez une couleur et changez-la : le plateau change tout de suite.' },
      { ouvrir: 'reglages', cible: '#select-profil-reglages', mot: 'Votre profil', texte: 'Une couleur changée sur un profil de KAAH crée le vôtre, set_kaah_ et la date, gardé dans cette liste.' },
      { ouvrir: 'reglages', cible: '#bouton-fermer-reglages', mot: 'Fermer', texte: 'Rien à valider : vos couleurs sont déjà enregistrées.' },
    ],
  },
  {
    // Le Grand Abalone (saab, 2026-12-16 : « Il faudra aussi faire en GA 4/1, 3/1 etc... ») : `forme`, celle du plateau
    // dessine et du moteur le temps de la demo (moteur/plateau.js, avecLaForme) ; sans elle, Abalone.
    titre: 'Grand Abalone',
    forme: 'Grand Abalone',
    etapes: [
      { position: '0b5c5d5e5_0g8h8h9', mot: 'Grand Abalone', texte: '91 cases, 21 billes par camp. On gagne à 10 billes éjectées.' },
      { position: '0b5c5d5e5_0g8h8h9', mot: 'Deux coups par tour', texte: 'Chaque camp joue 2 coups à la suite. Au premier tour d’une variante, Noir n’en joue qu’un.' },
      { position: '0b5c5d5e5_0g8h8h9', depart: 'b5', coup: 'b5f5', mot: 'Quatre billes en ligne', texte: 'Un groupe peut avoir jusqu’à 4 billes.' },
      { position: '0b5c5d5e5_0f5g8h9', mot: '4, 3 ou 2 billes', texte: 'Quatre billes noires derrière la blanche : on choisit combien poussent.' },
      { position: '0b5c5d5e5_0f5g8h9', depart: 'b5', coup: 'b5f5', mot: '4 contre 1', texte: 'Touchez la bille du bout (b5) : les quatre poussent.' },
      { position: '0b5c5d5e5_0f5g8h9', depart: 'c5', coup: 'c5f5', mot: '3 contre 1', texte: 'Touchez la 2e (c5) : trois poussent, b5 reste en place.' },
      { position: '0b5c5d5e5_0f5g8h9', depart: 'd5', coup: 'd5f5', mot: '2 contre 1', texte: 'Touchez la 3e (d5) : deux poussent.' },
      { position: '0b5c5d5e5_0f5g5h5', depart: 'b5', coup: 'b5f5', mot: '4 contre 3', texte: 'Les trois billes blanches reculent ensemble.' },
      { position: '0b5c5d5e5_0f5g5h5i5', depart: 'b5', mot: '4 contre 4', texte: 'Impossible. Aucun rond vert vers les billes blanches.' },
      // Sur un autre axe que 4 contre 4 (saab : sinon « on dirait que les 4 ont poussé 4 »).
      { position: '0f8910_9f11', depart: 'f8', coup: 'f8f11', mot: 'Victoire', texte: 'Blanc a déjà perdu 9 billes. La 10e éjectée : Noir gagne.' },
    ],
  },
  {
    // Fermee par la visite, la Nouvelle partie ne demarre rien (interface/nouvelle-partie.js, FERMEE_PAR_LA_VISITE).
    titre: 'Nouvelle partie',
    etapes: [
      { cible: '#bouton-nouvelle-partie', mot: 'Nouvelle partie', texte: 'Touchez ce bouton, en haut de la colonne de gauche.' },
      { ouvrir: 'nouvellePartie', cible: '#boutons-position-nouvelle-partie', mot: 'La position', texte: 'Celle de la partie en cours, ou une autre : Variante, PZL, Correspondance, En direct.' },
      { ouvrir: 'nouvellePartie', cible: '#section-adversaire .ligne-choix-machine', mot: 'Les joueurs', texte: 'Humain ou machine pour chaque camp, et un nom si vous voulez.' },
      { ouvrir: 'nouvellePartie', cible: '#bouton-mode-bonus', mot: 'Les pendules', texte: 'Chrono sans limite, ou une pendule avec bonus ou délai.' },
      { ouvrir: 'nouvellePartie', cible: '#bouton-valider-mode-pendules', mot: 'Commencer', texte: 'Valider ou Fermer lance la partie. Celle en cours reste dans Mes parties.' },
    ],
  },
  {
    titre: 'Revenir en arrière',
    etapes: [
      { cible: '#bouton-sequence', mot: 'Séquence', texte: 'Touchez ce bouton : la liste des coups s’ouvre, avec la barre |<< << ▶ >> >>|.' },
      { cible: '#bouton-sequence', mot: 'Naviguer', texte: 'Touchez un coup de la liste, ou << et >> : le plateau y revient, rien n’est perdu.' },
      { cible: '.bouton-annuler-joueur[data-camp="noir"]', mot: 'Annuler', texte: 'À droite du nom de chaque joueur : il supprime son dernier coup, après confirmation.' },
      { cible: '#plateau', mot: 'Les branches', texte: 'Depuis une position passée, jouez un autre coup : une branche se crée, les anciens coups restent.' },
    ],
  },
  {
    // `arrivee` : le plateau repart au loin, puis le doigt touche le fond `touchers` fois (interface/demo-visite.js).
    titre: 'Faire venir le plateau',
    etapes: [
      { cible: '#plateau', arrivee: { touchers: 0 }, mot: 'Le plateau au loin', texte: 'À l’ouverture, le plateau attend au loin, tout petit, devant Orion.' },
      { cible: '#plateau', arrivee: { touchers: 1 }, mot: 'Un toucher', texte: 'Touchez le fond : le plateau arrive en grossissant.' },
      { cible: '#plateau', arrivee: { touchers: 2 }, mot: 'Deux touchers', texte: 'Pressé ? Touchez encore : il arrive tout de suite.' },
      { ouvrir: 'reglages', deplier: '#dialogue-reglages [data-rubrique="plateau"]', cible: '#nombre-duree-arrivee', mot: 'La durée', texte: 'Réglages, Plateau : le temps de l’arrivée. 0 : le plateau est là tout de suite.' },
    ],
  },
  {
    titre: 'Mes parties',
    etapes: [
      { cible: '#bouton-mes-parties', mot: 'Mes parties', texte: 'Vos parties s’enregistrent toutes seules. Touchez cette icône.' },
      { ouvrir: 'mesParties', cible: '#liste-parties', mot: 'La liste', texte: 'Un premier toucher montre l’aperçu, le second charge la partie.' },
      { ouvrir: 'mesParties', cible: '#bouton-filtre-selection-parties', mot: 'Chercher', texte: 'Touchez Rechercher ▶, puis tapez des mots du nom : un joueur, une variante, une date.' },
      { ouvrir: 'mesParties', cible: '#bouton-exporter-parties', mot: 'Exporter', texte: 'Cochez des parties : un fichier pour chacune, au format de KAAWA.' },
      { ouvrir: 'mesParties', cible: '#bouton-supprimer-parties', mot: 'Supprimer', texte: 'Les parties cochées vont à la Corbeille, d’où on peut les restaurer.' },
      { ouvrir: 'mesParties', cible: '#bouton-historique-joueurs', mot: 'Les joueurs', texte: 'Gagnées, nulles, perdues et records de chaque joueur, humain ou machine.' },
    ],
  },
  {
    // Montre sans rien choisir : la boite retient le dernier choix (interface/choix-joueurs.js).
    titre: 'Jouer contre la machine',
    etapes: [
      { cible: '#bouton-nouvelle-partie', mot: 'Nouvelle partie', texte: 'Tout commence ici, ou dans Variantes.' },
      { ouvrir: 'nouvellePartie', cible: '#section-adversaire .choix-joueur[data-camp="blanc"] [data-role="kai++"]', mot: 'KAI++', texte: 'Touchez KAI++ sur la ligne du camp de la machine, ici Blanc. Au Grand Abalone : KAIGA.' },
      { ouvrir: 'nouvellePartie', cible: '#section-adversaire .choix-joueur[data-camp="blanc"]', mot: 'Son niveau', texte: 'Dessous apparaissent son niveau, son profil et son temps de réflexion. Commencez au niveau 1.' },
      { ouvrir: 'nouvellePartie', cible: '#section-adversaire .choix-joueur[data-camp="noir"] [data-role="humain"]', mot: 'Vous', texte: 'Votre camp reste Humain. Noir commence.' },
      { ouvrir: 'nouvellePartie', cible: '#bouton-valider-mode-pendules', mot: 'Valider', texte: 'La partie commence : la machine joue toute seule à son tour.' },
    ],
  },
  {
    titre: 'Pendules et pause',
    etapes: [
      { cible: '#plateau .cadre-pendule-noir', mot: 'Démarrer', texte: 'Rien ne démarre tout seul : touchez une pendule (cadre vert) pour lancer la partie.' },
      // `pause` : l'hexagone vert pose sur le plateau le temps de l'etape (interface/demo-visite.js).
      { cible: '#plateau .cadre-pendule-noir', pause: true, mot: 'Pause', texte: 'Touchez-la encore : pause. Un hexagone vert cache le plateau ; touchez-le pour reprendre.' },
      { cible: '#bouton-mode-pendules', mot: 'Le mode', texte: 'Chrono, Bonus ou Délai, même en cours de partie, sans perdre le temps écoulé.' },
    ],
  },
  {
    titre: 'Puzzles',
    etapes: [
      // L'icone Puzzles est masquee en mode Simple (interface/choix-icones.js) : alors Nouvelle partie, qui a PZL….
      { cible: ['#bouton-puzzles', '#bouton-nouvelle-partie'], mot: 'Puzzles', texte: 'Gagner en un nombre de tours imposé. Touchez l’icône Puzzles, ou Nouvelle partie puis PZL….' },
      { ouvrir: 'puzzles', cible: '#filtres-puzzles', mot: 'Les filtres', texte: 'Équilibrées, Handi, Easy, Medium… : la liste ne garde que ceux-là.' },
      // `toucher` : la visite fait semblant (interface/demo-simulee.js) ; rien n'est retenu, aucun PZL ne se charge.
      { ouvrir: 'puzzles', toucher: { selecteur: '#filtres-puzzles .bouton-filtre', texte: 'Easy', simuler: 'filtrePuzzles', cle: 'PZL_E' }, mot: 'Easy', texte: 'Touchez Easy : seuls les puzzles faciles restent.' },
      { ouvrir: 'puzzles', toucher: { selecteur: '#liste-puzzles .ligne-liste', simuler: 'lignePuzzle' }, cible: '#apercu-puzzle', mot: 'Un toucher', texte: 'Touchez une ligne : le puzzle s’affiche sur le petit plateau.' },
      { ouvrir: 'puzzles', cible: '#liste-puzzles .ligne-variante-previsualisee', mot: 'Choisir', texte: 'Touchez-la encore, ou le petit plateau : le puzzle se charge.' },
      { ouvrir: 'puzzles', cible: '#case-solveur-puzzles', mot: 'Vérifier', texte: 'Cochée : à la fin, le solveur dit Bravo si chaque coup gardait la victoire forcée.' },
    ],
  },
  {
    titre: 'Conseils et Menaces',
    etapes: [
      { cible: '#bouton-conseils', mot: 'Conseils', texte: 'Les coups les plus joués ici, tirés de la base de coups. Touchez cette icône.' },
      // `fleches` : celles de Conseils ou de Menaces, sur le petit plateau seulement (interface/demo-simulee.js).
      { position: '0a12b123c23g78h789i89_0a45b456c56g45h456i56', fleches: 'conseils', mot: 'Flèches Conseils', texte: 'Une flèche par coup conseillé. Le panneau donne pour chacun les parties gagnées, nulles et perdues.' },
      { cible: '#bouton-menaces', mot: 'Menaces', texte: 'Les poussées possibles des deux camps. Touchez cette icône.' },
      { position: '0c34e78g5_0c5e9g67', fleches: 'menaces', mot: 'Flèches Menaces', texte: 'Vert : le camp au trait. Orange : l’autre camp. Rouge : une éjection.' },
    ],
  },
  {
    titre: 'Partie en direct',
    etapes: [
      { cible: '#bouton-nouvelle-partie', mot: 'Nouvelle partie', texte: 'Deux appareils, chacun son camp. Touchez Nouvelle partie.' },
      { ouvrir: 'nouvellePartie', cible: '#bouton-np-direct', mot: 'En direct…', texte: 'Choisissez la position, les noms et les pendules, puis En direct….' },
      // `fenetreSimulee` : la fenetre de la partie en direct, montree sans rien relier (interface/demo-simulee.js).
      { fenetreSimulee: { id: 'dialogue-direct', parties: ['creation-direct'] }, cible: '#creation-direct', mot: 'Votre camp', texte: 'Noir, Blanc ou au hasard : l’autre joueur aura l’autre camp.' },
      { fenetreSimulee: { id: 'dialogue-direct', parties: ['invitation-direct'] }, cible: '#bouton-direct-inviter', mot: 'Dans la même pièce', texte: 'Même Wi-Fi, sans internet : l’autre photographie votre QR, puis vous scannez le sien.' },
      { fenetreSimulee: { id: 'dialogue-direct', parties: ['invitation-direct'] }, cible: '#bouton-direct-distance', mot: 'À distance', texte: 'Avec internet : un lien à envoyer par message. Il l’ouvre, et la partie commence.' },
      { cible: '#plateau .cadre-pendule-noir', mot: 'Jouer', texte: 'Touchez une pendule : elles partent sur les deux appareils. Chacun ne joue que son camp.' },
    ],
  },
];
