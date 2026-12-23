// LA DEMO de l'Aide (saab, 2026-12-16 : « une rubrique Démo, qui montrerait en expliquant sur un plateau un peu tout ce
// qu'on peut faire »). Les thèmes 1 a 4 : les regles. Chaque etape : une position (format KAAWA), et au choix
// - `depart` : la bille touchee la premiere (son anneau, puis les ronds verts de TOUS ses coups, comme en partie) ;
// - `coup` : le coup Nacre joue ensuite, que le vrai moteur relit et anime (interface/demo.js) — jamais un dessin a part ;
// - `affichage` : les ronds verts en Nacre, en Nacre etendu, ou les deux (moteur/destinations.js) ; Nacre sans lui.
// `facons` : deux boutons sous le texte, `entouree` celui de la suite (1 ou 2) ; en toucher un va a ses etapes (interface/demo.js).
// `preparer` : les touchers des etapes d'avant, refaits sans les montrer : l'etape est juste, meme en revenant en arriere
// (interface/demo-visite.js). `unToucherParEtape` (d'un theme) : Suivant pose le doigt sur le bouton entoure avant d'avancer.
// `mot` : ce que l'etape montre, ecrit en vert devant `texte` (saab, 2026-12-16 : « Ecrire en vert ce qu'on montre ») ;
// deux textes a part, chacun traduit (donnees/traduction-anglais.js, traduction-espagnol.js).
// Noir est toujours au trait (CLAUDE.md : Noir joue toujours en premier). Chaque coup est verifie par
// tests/demo-etapes.test.js.

// Les touchers de la demo Ceintures : le premier selecteur trouve (au Grand Abalone, les noms sont autres).
const ONGLET_VARIANTES = { selecteur: ['.onglet-entrainement[data-sorte="variantes"]'], simuler: 'regarder' };
const CEINTURE_DE_LA_DEMO = { selecteur: ['#tableau-entrainement [data-ouvrir="3"]'], simuler: 'regarder' };
const JEU_DE_LA_DEMO = { selecteur: ['#tableau-entrainement [data-jeu="Standard"]', '#tableau-entrainement [data-jeu]'], simuler: 'regarder' };
const VARIANTE_DU_TABLEAU = { selecteur: ['#corps-ceintures-jeux tr[data-nom="Pyramide"] [data-montrer-jeu]', '#corps-ceintures-jeux [data-montrer-jeu]'], simuler: 'imageDuJeu' };
const CEINTURE_SOUS_L_IMAGE = { selecteur: ['#jouer-image-ceintures-jeux [data-jouer-grade="4"]', '#jouer-image-ceintures-jeux [data-jouer-grade]'], simuler: 'regarder' };

// Ceux de la demo Abandonner et Nulle, sur le vrai plateau : le drapeau de celui qui a la main (les deux sont gris si la partie
// est finie : alors celui de Noir).
const DRAPEAU = { selecteur: ['#plateau .bouton-fin-piste[data-action="abandon"]:not(.bouton-fin-piste-inactif)', '#plateau .bouton-fin-piste[data-action="abandon"][data-camp="noir"]'], simuler: 'demanderLaFin' };
const SIGNE_EGAL = { selecteur: ['#plateau .bouton-fin-piste[data-action="nulle"][data-camp="noir"]'], simuler: 'demanderLaFin' };
const SANS_QUESTION = { selecteur: ['#plateau'], simuler: 'cacherLaQuestion' };
const QUESTION = { selecteur: '#plateau .confirmation-fin' };
const VALIDER_LA_QUESTION = { selecteur: '#plateau .confirmation-bouton[data-reponse="valider"]' };
const REFUSER_LA_QUESTION = { selecteur: '#plateau .confirmation-bouton[data-reponse="refuser"]' };

const THEMES_DE_LA_DEMO = [
  {
    titre: 'Jouer un coup',
    etapes: [
      { position: '0c345e5_0g567', mot: 'Deux touchers', texte: 'Noir commence. Touchez une bille (1), puis un rond vert (2).' },
      { position: '0c345e5_0g567', depart: 'e5', coup: 'e5f6', mot: 'Une bille seule', texte: 'Elle va dans les 6 directions.' },
      { position: '0c34_0g567', depart: 'c3', coup: 'c3c5', mot: 'Deux billes en ligne', texte: 'Touchez celle de derrière, puis le rond devant le groupe.' },
      { position: '0c3d3e3_0g567', depart: 'c3', coup: 'c3f3', mot: 'Trois billes en ligne', texte: 'Trois au plus : le groupe avance d’une case.' },
      { position: '0c345e5_0g567', depart: 'c3', coup: 'c3d6', mot: 'De côté', texte: 'Les trois billes glissent ensemble, chacune vers une case vide.' },
      { position: '0c34_0g567', depart: 'c4', coup: 'c4d3', mot: 'De côté à deux billes', texte: 'La première touchée, puis l’arrivée de l’autre.' },
    ],
  },
  {
    titre: 'Nacre et Nacre étendu',
    etapes: [
      // Une seule etape pour les deux (saab, 2026-12-17 : « tu mets des phases inutiles »).
      { position: '0e34_0e5g67', depart: 'e3', coup: 'e3e5', affichage: { nacre: true, etendu: true }, mot: 'Nacre et Nacre étendu', texte: 'Pour pousser, Nacre met le rond sur la bille poussée (e5), Nacre étendu là où elle arrive (e6). Chacun choisit, dans la boîte de son nom.' },
      { position: '0g5h5_0c34i5', depart: 'g5', coup: 'g5i5', affichage: { nacre: false, etendu: true }, mot: 'Sur une éjection', texte: 'Pas de case après : le rond étendu reste sur la bille du bord.' },
    ],
  },
  {
    titre: 'Sumito : pousser',
    etapes: [
      { position: '0e34_0e5g67', depart: 'e3', coup: 'e3e5', mot: '2 contre 1', texte: 'Sumito : plus de billes que l’adversaire, en ligne.' },
      // Le meme sumito, a 3 ou a 2 billes (saab, 2026-12-16 : « un sumito avec choix de faire 3/1 ou 2/1 »).
      { position: '0b4c4d4_0e4g67', mot: '3 ou 2 billes', texte: 'Trois billes noires derrière la blanche : on choisit de pousser à 3 ou à 2.' },
      { position: '0b4c4d4_0e4g67', depart: 'b4', coup: 'b4e4', mot: '3 contre 1', texte: 'Touchez la bille du bout (b4) : les trois poussent.' },
      { position: '0b4c4d4_0e4g67', depart: 'c4', coup: 'c4e4', mot: '2 contre 1', texte: 'Touchez la 2e (c4) : seules deux poussent, b4 reste en place.' },
      { position: '0c3d4e5_0f6g7', depart: 'c3', coup: 'c3f6', mot: '3 contre 2', texte: 'Les deux billes blanches reculent ensemble.' },
      { position: '0e234_0e567g8', depart: 'e2', mot: '3 contre 3', texte: 'Impossible. Aucun rond vert vers les billes blanches.' },
      { position: '0e346_0e5g78', depart: 'e3', mot: 'Bille bloquée', texte: 'Une bille noire derrière la blanche : pas de poussée.' },
      { position: '0e4_0e5g67', depart: 'e4', mot: '1 contre 1', texte: 'Impossible aussi. Il faut être plus nombreux.' },
    ],
  },
  {
    titre: 'Éjection et victoire',
    etapes: [
      { position: '0e78_0e9g56', depart: 'e7', coup: 'e7e9', mot: 'Éjection', texte: 'Poussée hors du plateau, la bille blanche est éjectée.' },
      { position: '0f5g5h5_0c34i5', depart: 'f5', coup: 'f5i5', mot: '3 contre 1', texte: 'La bille du bord sort aussi.' },
      { position: '0g7h8_5c34i9', depart: 'g7', coup: 'g7i9', mot: 'Victoire', texte: 'Blanc a déjà perdu 5 billes. La 6e éjectée : Noir gagne.' },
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
      { ouvrir: 'nouvellePartie', cible: '#section-nouvelle-partie > .note-reglages', mot: 'La position', texte: 'Celle de la partie en cours, écrite ici.' },
      { ouvrir: 'nouvellePartie', cible: '#boutons-position-nouvelle-partie', mot: 'Une autre', texte: 'Variante, PZL, Correspondance, En direct : une autre position, ou une autre façon de jouer.' },
      { ouvrir: 'variantes', cible: '#plateau-variantes', mot: 'Abalone ou Grand Abalone', texte: 'Dans Variante… : ces deux boutons choisissent le plateau, Abalone ou Grand Abalone.' },
      // La visite fait semblant de toucher Grand Abalone (interface/demo-simulee.js) ; rien n'est retenu.
      { ouvrir: 'variantes', toucher: { selecteur: '#plateau-variantes button', texte: 'Grand Abalone', simuler: 'choisirLeGrandAbalone', nom: 'Marguerite Belge GA' }, cible: '#apercu-variante', mot: 'Grand Abalone', texte: 'Touchez Grand Abalone : le petit plateau passe au Grand Abalone, 91 cases.' },
      { ouvrir: 'nouvellePartie', cible: '#section-adversaire .ligne-choix-machine', mot: 'Les joueurs', texte: 'Humain ou machine pour chaque camp, et un nom si vous voulez.' },
      { ouvrir: 'nouvellePartie', toucher: { selecteur: '#bouton-mode-bonus', simuler: 'choisirLaPendule' }, cible: '#section-temps-pendule', mot: 'Les pendules', texte: 'Chrono sans limite, ou une pendule : touchez Pendule (Bonus), son temps de départ et son bonus par coup apparaissent.' },
      { ouvrir: 'nouvellePartie', cible: '#bouton-valider-mode-pendules', mot: 'Commencer', texte: 'Valider ou Fermer lance la partie. Celle en cours reste dans Mes parties.' },
    ],
  },
  {
    titre: 'Revenir en arrière',
    etapes: [
      // La visite fait semblant d'ouvrir la Sequence (interface/demo-simulee.js) ; le panneau est remis comme avant a la fin.
      { toucher: { selecteur: '#bouton-sequence', simuler: 'ouvrirLaSequence' }, cible: '#arbre-panneau', mot: 'Séquence', texte: 'Touchez ce bouton : la liste des coups s’ouvre, avec la barre |<< << ▶ >> >>|.' },
      // `suite` : des coups fictifs joues, puis defaits (interface/demo.js, jouerLaSuite).
      { position: '0a12345b123456c345_0g567h456789i56789', suite: { coups: ['a1d4', 'i9f6'], retour: 2 }, mot: 'Naviguer', texte: 'Touchez 1, puis 2 : deux coups. Touchez ensuite << deux fois : ils se défont un par un, rien n’est perdu (>> les rejoue).' },
      { cible: '.bouton-annuler-joueur[data-camp="noir"]', mot: 'Annuler', texte: 'À droite du nom de chaque joueur : il supprime son dernier coup, après confirmation.' },
      { position: '0a12345b123456c345_0g567h456789i56789', suite: { coups: ['a1d4', 'i9f6'], retour: 1, branche: 'i5f5' }, mot: 'Les branches', texte: 'Touchez 1, 2, puis << : on revient après le 1er coup. Touchez 3 : Blanc en joue un autre. Une branche se crée, l’ancien coup reste dans la Séquence.' },
    ],
  },
  {
    // `arrivee` : le plateau repart au loin, puis le doigt touche le fond `touchers` fois (interface/demo-visite.js).
    titre: 'Faire venir le plateau',
    etapes: [
      { cible: '#plateau', arrivee: { touchers: 0 }, mot: 'Le plateau au loin', texte: 'À l’ouverture, le plateau attend au loin, tout petit, devant Orion.' },
      { cible: '#plateau', arrivee: { touchers: 1 }, mot: 'Un toucher', texte: 'Touchez le fond une fois : le plateau vient doucement, en grossissant.' },
      { cible: '#plateau', arrivee: { touchers: 2 }, mot: 'Deux touchers', texte: 'Pressé ? Un 2e toucher pendant qu’il vient : il est là tout de suite.' },
      { ouvrir: 'reglages', deplier: '#dialogue-reglages [data-rubrique="plateau"]', cible: '#nombre-duree-arrivee', mot: 'La durée', texte: 'Réglages, Plateau : le temps de l’arrivée. 0 : le plateau est là tout de suite.' },
    ],
  },
  {
    titre: 'Mes parties',
    etapes: [
      { cible: '#bouton-mes-parties', mot: 'Mes parties', texte: 'Vos parties s’enregistrent toutes seules. Touchez cette icône.' },
      // La visite fait semblant de toucher la premiere partie : son apercu, sans la charger (interface/demo-simulee.js).
      { ouvrir: 'mesParties', toucher: { selecteur: '#liste-parties .ligne-partie', simuler: 'lignePartie' }, cible: '#apercu-partie', mot: 'La liste', texte: 'Un premier toucher montre l’aperçu, le second charge la partie.' },
      { ouvrir: 'mesParties', toucher: { selecteur: '#bouton-filtre-selection-parties', simuler: 'deplierLaRecherche' }, cible: '#panneau-filtre-selection-parties', mot: 'Chercher', texte: 'Touchez Rechercher ▶, puis tapez des mots du nom : un joueur, une variante, une date.' },
      { ouvrir: 'mesParties', cible: '#bouton-exporter-parties', mot: 'Exporter', texte: 'Cochez des parties : un fichier pour chacune, au format de KAAWA.' },
      { ouvrir: 'mesParties', cible: '#bouton-supprimer-parties', mot: 'Supprimer', texte: 'Les parties cochées vont à la Corbeille, d’où on peut les restaurer.' },
      { ouvrir: 'mesParties', cible: '#bouton-historique-joueurs', mot: 'Les joueurs', texte: 'Gagnées, nulles, perdues et records de chaque joueur, humain ou machine.' },
      { ouvrir: 'joueurs', cible: '#contenu-historique-joueurs', mot: 'Le tableau', texte: 'Un joueur par ligne ; touchez-en un : ses parties, ses records.' },
    ],
  },
  {
    // Montre sans rien choisir : la boite retient le dernier choix (interface/choix-joueurs.js).
    titre: 'Jouer contre la machine',
    etapes: [
      { cible: '#bouton-nouvelle-partie', mot: 'Nouvelle partie', texte: 'Tout commence ici, ou dans Variantes.' },
      // `toucher` : la visite fait semblant de choisir KAI++ (interface/demo-simulee.js) ; rien n'est retenu.
      { ouvrir: 'nouvellePartie', toucher: { selecteur: '#section-adversaire .choix-joueur[data-camp="blanc"] [data-role="kai++"]', simuler: 'choisirLaMachine' }, mot: 'KAI++', texte: 'Touchez KAI++ sur la ligne du camp de la machine, ici Blanc. Au Grand Abalone : KAIGA.' },
      { ouvrir: 'nouvellePartie', cible: '#section-adversaire .choix-joueur[data-camp="blanc"] .reglages-machine', mot: 'Son niveau', texte: 'Dessous apparaissent son niveau, son profil et son temps de réflexion. Commencez au niveau 1.' },
      { ouvrir: 'nouvellePartie', cible: '#section-adversaire .choix-joueur[data-camp="noir"] [data-role="humain"]', mot: 'Vous', texte: 'Votre camp reste Humain. Noir commence.' },
      { ouvrir: 'nouvellePartie', cible: '#bouton-valider-mode-pendules', mot: 'Valider', texte: 'La partie commence : la machine joue toute seule à son tour.' },
    ],
  },
  {
    titre: 'Pendules et pause',
    etapes: [
      // Le doigt sur la pendule, pour de faux : rien ne demarre (interface/demo-simulee.js).
      { toucher: { selecteur: '#plateau .cadre-pendule-noir', simuler: 'rien' }, mot: 'Démarrer', texte: 'Rien ne démarre tout seul : touchez une pendule (cadre vert) pour lancer la partie.' },
      // `pause` : l'hexagone vert pose sur le plateau le temps de l'etape (interface/demo-visite.js).
      { toucher: { selecteur: '#plateau .cadre-pendule-noir', simuler: 'rien' }, cible: '#plateau', pause: true, mot: 'Pause', texte: 'Touchez-la encore : pause. Un hexagone vert cache le plateau ; touchez-le pour reprendre.' },
      { cible: '#bouton-mode-pendules', mot: 'Le mode', texte: 'Chrono, Bonus ou Délai, même en cours de partie, sans perdre le temps écoulé.' },
      // `pendules` : dessinees sur le petit plateau, jamais la vraie case, qui recharge la page (saab, 2026-12-17 : « il faut
      // montrer les pendules verticale puis horizontale »).
      { position: '0a12345b123456c345_0g567h456789i56789', pendules: 'debout', mot: 'Debout', texte: 'D’habitude, les pendules sont debout, sur le côté droit du plateau.' },
      { position: '0a12345b123456c345_0g567h456789i56789', pendules: 'couchees', mot: 'Couchées', texte: 'Cochez « Pendules et Occ à l’horizontale » (Nouvelle partie, ou Réglages > Affichage) : elles se couchent, en haut et en bas.' },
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
  {
    // La boite Entrainement / Ceinture (saab, 2026-12-23 : « Faire Démo Ceinture »). Rien n'est lance, aucune ceinture n'est visee.
    // Un toucher par etape, attendu (saab, 2026-12-23 : « sans rien toucher tout passe trop vite [...] Reprend la démo en faisant
    // des toucher à chaque étape ») : l'etape suivante montre ce qu'il a change. Un joueur passe par le tableau ne voit plus Viser.
    titre: 'Ceintures',
    unToucherParEtape: true,
    etapes: [
      { cible: '#bouton-entrainement', mot: 'Les ceintures', texte: 'Des grades contre la machine, comme au judo. Touchez cette icône.' },
      { ouvrir: 'choixEntrainement', cible: '#bouton-mode-ceinture', mot: 'Ceinture', texte: 'Pour gagner un grade : on réussit une série de jeux, sans Conseils ni Menaces.' },
      { ouvrir: 'choixEntrainement', cible: '#bouton-mode-entrainement', mot: 'Entraînement', texte: 'Pour s’exercer, rien à perdre. La démo continue dans ce mode : touchez-le.' },
      { ouvrir: 'entrainement', cible: '#options-entrainement > summary', mot: 'Votre nom', texte: 'Touchez cette ligne pour écrire votre nom ; touchez-la encore pour la replier.' },
      // Saab, 2026-12-23 : « indique aussi de cocher pour avoir la ceinture du nom ».
      { ouvrir: 'entrainement', deplier: '#options-entrainement', cible: '#dialogue-entrainement .case-proprietaire', mot: 'Ma ceinture', texte: 'Cochez cette case : l’icône des ceintures prend la couleur de la ceinture de ce nom.' },
      { ouvrir: 'entrainement', preparer: [], cible: '.onglet-entrainement[data-sorte="variantes"]', mot: 'Variantes ou PZL', texte: 'Des parties entières, ou des puzzles. Chacun a ses ceintures. Touchez Variantes.' },
      // Saab, 2026-12-23 : « 2 façons de choisir ceinture/jeu, btn façon 1 entouré en jaune, démo 1, puis façon 2 démo 2 ».
      { ouvrir: 'entrainement', preparer: [ONGLET_VARIANTES], facons: { boutons: ['Façon 1 : la boîte', 'Façon 2 : les tableaux'], entouree: 1 }, mot: '2 façons de choisir', texte: 'La ceinture et le jeu se choisissent dans la boîte, ou dans les tableaux. Touchez la façon 1.' },
      { ouvrir: 'entrainement', preparer: [ONGLET_VARIANTES], cible: CEINTURE_DE_LA_DEMO.selecteur, mot: 'Choisir la ceinture', texte: 'Faites défiler les ceintures, puis touchez Choisir sur la vôtre.' },
      { ouvrir: 'entrainement', preparer: [ONGLET_VARIANTES, CEINTURE_DE_LA_DEMO], cible: JEU_DE_LA_DEMO.selecteur, mot: 'Choisir le jeu', texte: 'Les jeux de cette ceinture sont dessous. Touchez-en un.' },
      { ouvrir: 'entrainement', preparer: [ONGLET_VARIANTES, CEINTURE_DE_LA_DEMO, JEU_DE_LA_DEMO], cible: '#tableau-entrainement [data-sens]:not(:disabled)', mot: 'Jouer', texte: 'Son plateau apparaît. ▶ Noir ou ▶ Blanc lance la partie (pas dans la démo).' },
      { ouvrir: 'entrainement', facons: { boutons: ['Façon 1 : la boîte', 'Façon 2 : les tableaux'], entouree: 2 }, mot: '2 façons de choisir', texte: 'Les tableaux montrent toutes les ceintures et tous les jeux. Touchez la façon 2.' },
      { ouvrir: 'entrainement', cible: '#bouton-tableau-entrainement', mot: 'Tableau des réglages', texte: 'Touchez ce bouton, en bas de la boîte.' },
      { ouvrir: 'tableauEntrainement', cible: '#corps-tableau-entrainement [data-ceintures-jeux="variantes"]', mot: 'Ceintures × Variantes', texte: 'Touchez ce bouton. Ceintures × PZL : pareil pour les puzzles.' },
      // Saab, 2026-12-23 : « un exemple de changement de jeu et ceinture par clic sur une autre variante et ceinture ».
      { ouvrir: 'ceinturesVariantes', cible: VARIANTE_DU_TABLEAU.selecteur, mot: 'La variante', texte: 'Touchez le nom d’une variante.' },
      { ouvrir: 'ceinturesVariantes', preparer: [VARIANTE_DU_TABLEAU], cible: CEINTURE_SOUS_L_IMAGE.selecteur, mot: 'Sa ceinture', texte: 'Son image s’affiche, avec les ceintures qui la proposent. Touchez-en une.' },
      { ouvrir: 'entrainement', preparer: [CEINTURE_SOUS_L_IMAGE], cible: '#tableau-entrainement [data-sens]:not(:disabled)', mot: 'Prêt à jouer', texte: 'La boîte s’ouvre sur les deux : il reste à toucher ▶ Noir ou ▶ Blanc. En mode Ceinture, elle est visée tout de suite.' },
    ],
  },
  {
    // Saab, 2026-12-23 : « Ajouter démo Abandonner/Nulle ». Pour de faux : la partie en cours n'est jamais finie.
    titre: 'Abandonner et Nulle',
    etapes: [
      { preparer: [SANS_QUESTION], toucher: DRAPEAU, cible: QUESTION, mot: 'Abandonner', texte: 'Touchez le drapeau, à gauche du compteur d’éjections. Une question verte nomme le joueur.' },
      { preparer: [DRAPEAU], toucher: { ...REFUSER_LA_QUESTION, simuler: 'cacherLaQuestion' }, cible: DRAPEAU.selecteur, mot: 'Refuser', texte: 'Touché par erreur ? Refuser : la question disparaît, la partie continue.' },
      { preparer: [DRAPEAU], cible: VALIDER_LA_QUESTION, mot: 'Valider', texte: 'La partie est finie, l’autre joueur gagne (pas dans la démo).' },
      { preparer: [SANS_QUESTION], cible: '#plateau .bouton-fin-piste-inactif[data-action="abandon"]', mot: 'Chacun son tour', texte: 'On abandonne seulement quand on a la main : l’autre drapeau est pâle.' },
      { preparer: [SANS_QUESTION], toucher: SIGNE_EGAL, cible: QUESTION, mot: 'Nulle', texte: 'Touchez =, à droite du compteur. La question s’affiche chez l’autre joueur : c’est lui qui répond.' },
      { preparer: [SIGNE_EGAL], cible: VALIDER_LA_QUESTION, mot: 'Sa réponse', texte: 'Valider : partie nulle, personne ne gagne. Refuser : la partie continue.' },
      { preparer: [SANS_QUESTION], cible: SIGNE_EGAL.selecteur, mot: 'Contre la machine', texte: 'C’est vous qui répondez à sa place. En direct, la question part sur l’autre appareil.' },
    ],
  },
];
