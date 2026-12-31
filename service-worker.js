// Rend KAAH installable et utilisable hors ligne, en cache-first : on sert
// d'abord ce qu'on a en cache, le reseau n'est qu'un recours.
//
// Ce fichier vit a la racine du projet, pas dans pwa/, pour une raison
// concrete du web : un service worker ne peut controler que les pages de
// son propre dossier ou en-dessous (sa "portee"), sauf si le serveur
// envoie un en-tete special que notre petit serveur local n'envoie pas.
// A la racine, sa portee couvre tout le site sans configuration
// supplementaire.
//
// Augmenter la version (version.js) a chaque fois que le CONTENU d'un fichier cache
// change, pas seulement quand la liste des fichiers s'allonge : en
// cache-first, un fichier deja en cache n'est plus jamais redemande, donc
// un correctif dans styles.css ou interface/*.js n'atteindrait jamais les
// utilisateurs deja installes sans ce changement de nom.
//
// Le nom vient de version.js (une seule source, aussi lue par l'Aide) : c'est lui
// qu'il faut changer, pas cette ligne.
importScripts('./version.js');
const NOM_CACHE = `kaah-${NOM_VERSION_KAAH_TEST}`;

// ESSENTIELS/SECONDAIRES (saab, 2026-09-25 : sur son iPhone, rouvrir l'icone
// hors ligne affichait la page sans le plateau) : `cache.addAll` echoue EN
// BLOC si un seul des fichiers demandes echoue a se telecharger — jusqu'ici
// une seule liste d'environ 3 Mo (dont la base Next Move a elle seule 1,6 Mo,
// voir CLAUDE.md), toute entiere ou rien. Sur un reseau mobile lent ou une
// installation interrompue trop tot, l'installation entiere pouvait donc ne
// jamais aboutir, et l'appli hors ligne se retrouvait sans AUCUN cache — le
// navigateur retombe alors sur son cache HTTP ordinaire, peu fiable (d'ou la
// page sans plateau). Separees en deux : les ESSENTIELS (tout ce qu'il faut
// pour afficher et jouer) doivent reussir pour que l'installation compte ;
// les SECONDAIRES (la base Next Move de Conseils, le solveur de puzzles, les
// sons — deja concus pour se charger en arriere-plan ou echouer sans rien
// casser, voir leurs fichiers) sont mis en cache a part, sans jamais faire
// echouer l'installation si eux n'y arrivent pas.
const FICHIERS_ESSENTIELS = [
  './',
  './index.html',
  './version.js',
  './donnees/traduction-anglais.js',
  './donnees/traduction-espagnol.js',
  './donnees/messages-traduits.js',
  './donnees/aide-traduite.js',
  './interface/aide-traduction.js',
  './interface/traducteur.js',
  './interface/langue.js',
  './styles.css',
  './moteur/json-profond.js',
  './moteur/plateau.js',
  './moteur/regles.js',
  './moteur/destinations.js',
  './moteur/fleche-dernier-coup.js',
  './moteur/partie.js',
  './moteur/position-calme.js',
  './moteur/arbre.js',
  './moteur/arbre-branches.js',
  './moteur/arbre-marques.js',
  './moteur/resume-sequence.js',
  './moteur/bilan-sequence.js',
  './moteur/historique-navigation.js',
  './moteur/notation.js',
  './moteur/notation-coup.js',
  './moteur/pendules.js',
  './moteur/berserk.js',
  './moteur/sauvegarde.js',
  './moteur/sauvegarde-lecture.js',
  './moteur/nom-partie.js',
  './moteur/filtre-parties.js',
  './moteur/parties-exportees.js',
  './moteur/creation-partie.js',
  './moteur/creation-partie-abapro.js',
  './moteur/copie-sequence.js',
  './moteur/kaiga.js',
  './moteur/correspondance.js',
  './moteur/correspondance-reception.js',
  './moteur/variantes.js',
  './moteur/variantes-grand-abalone.js',
  './moteur/permutations.js',
  './moteur/permutations-popup.js',
  './moteur/next-move.js',
  './moteur/bases-coups.js',
  './moteur/ia-evaluation.js',
  './moteur/ia-evaluation-v2.js',
  './moteur/ia-evaluation-v3.js',
  './moteur/ia-evaluation-v4.js',
  './moteur/ia-sumito-vide.js',
  './moteur/ia-poussees.js',
  './moteur/ia-triangles.js',
  './moteur/ia-groupe-principal.js',
  './moteur/ia-coin.js',
  './moteur/ia-etendue.js',
  './moteur/ia-ajouts.js',
  './moteur/ia-evaluation-v5.js',
  './moteur/ia-memoire.js',
  './moteur/archive-recherches.js',
  './moteur/ia-recherche.js',
  './moteur/ia.js',
  './moteur/coups-varies.js',
  './moteur/ia-phase.js',
  './moteur/noms-ia.js',
  './moteur/historique-reglages.js',
  './moteur/historique-profil-ia.js',
  './moteur/libelles-reglages-ia.js',
  './moteur/profils-ia.js',
  './moteur/profils-kaiga.js',
  './moteur/niveaux-kaiga.js',
  './moteur/temps-des-machines.js',
  './moteur/hasard.js',
  './moteur/couleurs-profil-ia.js',
  './moteur/sequence-prevue.js',
  './moteur/essai-ia.js',
  './moteur/essai-kaiga.js',
  './moteur/ia-groupes.js',
  './moteur/sortie-bille.js',
  './moteur/bille-ia.js',
  './moteur/aire-ia.js',
  './moteur/puzzles.js',
  './moteur/puzzles-partie.js',
  './moteur/historique-joueurs.js',
  './moteur/entrainement.js',
  './moteur/tournoi-suisse.js',
  './moteur/tournoi-classement.js',
  './moteur/tournoi-suisse-appariement.js',
  './moteur/tournoi-suisse-resultats.js',
  './moteur/tournoi-format.js',
  './moteur/tournoi-toutes-rondes.js',
  './moteur/tournoi-finale.js',
  './moteur/tournoi-finale-variantes.js',
  './moteur/tournoi-elimination.js',
  './moteur/tournoi-marathon.js',
  './moteur/tournoi-pzl.js',
  './moteur/tournoi-pzl-reprise.js',
  './moteur/tournoi-tout-pzl.js',
  './moteur/tournois-prepares.js',
  './moteur/tournois-liste.js',
  './moteur/tournoi-inscription.js',
  './moteur/tournoi-retard.js',
  './moteur/tournoi-verification.js',
  './moteur/tournoi-fusion.js',
  './moteur/tournoi-envoi.js',
  './moteur/tournoi-table.js',
  './moteur/qr-code.js',
  './moteur/qr-code-matrice.js',
  './moteur/qr-tournoi.js',
  './donnees/codes-des-variantes.js',
  './moteur/entrainement-serie.js',
  './moteur/entrainement-nouveaux.js',
  './moteur/noms-des-variantes.js',
  './moteur/entrainement-noms.js',
  './moteur/entrainement-essais.js',
  './moteur/entrainement-confirmation.js',
  './moteur/entrainement-propositions.js',
  './moteur/entrainement-reprise.js',
  './moteur/entrainement-ia.js',
  './moteur/sauvegarde-complete.js',
  './moteur/ceintures-reunies.js',
  './moteur/entrainement-reglages.js',
  './moteur/entrainement-lecture.js',
  './moteur/niveaux-ceinture.js',
  './moteur/entrainement-profil.js',
  './moteur/entrainement-versions.js',
  './moteur/noms-connus.js',
  './moteur/solveur.js',
  './moteur/solveur-en-fin.js',
  './moteur/memoire-solveur.js',
  './moteur/memoire-ouvertures.js',
  './moteur/nulle.js',
  './moteur/revanche.js',
  './moteur/inversion-camps.js',
  './moteur/classement.js',
  './moteur/corbeille.js',
  './moteur/compte-volume.js',
  './moteur/ordre-groupes.js',
  './moteur/positions-my.js',
  './moteur/handicap.js',
  './moteur/tournoi-handicap.js',
  './moteur/positions-my-modifier.js',
  './moteur/positions-my-fichier.js',
  './moteur/imports-my.js',
  './moteur/occurrences.js',
  './moteur/menaces.js',
  './moteur/couleurs.js',
  './moteur/reglages.js',
  './moteur/reglages-par-defaut.js',
  './moteur/reglages-integres.js',
  './moteur/profil-affichage.js',
  './donnees/kaa-variantes.js',
  './donnees/kaa-puzzles.js',
  './donnees/kaa-puzzles-machine.js',
  './donnees/kaa-puzzles-mort-subite.js',
  './donnees/kaa-puzzles-ga.js',
  './donnees/kaa-entrainement.js',
  './donnees/kaa-puzzles-solutions.js',
  './rendu/plateau-svg.js',
  './rendu/relief-cylindres.js',
  './rendu/cadre-plateau.js',
  './rendu/relief-plateau.js',
  './rendu/couleurs-plateau.js',
  './rendu/cache-relief.js',
  './rendu/selection.js',
  './rendu/coordonnees-bord.js',
  './rendu/nom-reglages-plateau.js',
  './rendu/coordonnees-jeu.js',
  './rendu/trous-simples.js',
  './rendu/orion.js',
  './rendu/apparence-reglages.js',
  './rendu/fleche-dernier-coup.js',
  './rendu/ejections.js',
  './rendu/compteur-occurrences.js',
  './moteur/nom-raccourci.js',
  './rendu/nom-affiche.js',
  './rendu/ligne-joueur.js',
  './rendu/abandon-nulle.js',
  './rendu/boutons-fin-piste.js',
  './rendu/bouton-forfait.js',
  './rendu/evaluation.js',
  './rendu/pistes-triangle.js',
  './rendu/bouton-tourner-plateau.js',
  './rendu/bouton-inverser-camps.js',
  './moteur/parties-finies-en-trop.js',
  './interface/parties-a-garder.js',
  './rendu/ejections-apercu.js',
  './rendu/pendule.js',
  './rendu/pendule-horizontale.js',
  './rendu/bouton-berserk.js',
  './rendu/place-options-fin.js',
  './rendu/courroie.js',
  './rendu/corde.js',
  './rendu/vol-ejection.js',
  './rendu/animation.js',
  './rendu/arbre-ligne.js',
  './rendu/arbre-demi-tours.js',
  './rendu/arbre-html.js',
  './rendu/commentaires-html.js',
  './rendu/conseils.js',
  './rendu/menaces.js',
  './interface/pendules.js',
  './interface/berserk.js',
  './interface/profils-ia.js',
  './interface/profils-kaiga.js',
  './interface/noms-profils-ia.js',
  './interface/couleurs-ia.js',
  './interface/comparaison-ia-colonnes.js',
  './interface/comparaison-ia.js',
  './interface/comparaison-kaiga.js',
  './interface/noms-profils-ia-tableau.js',
  './interface/comparaison-reglages.js',
  './interface/fichiers-profils-ia.js',
  './interface/liste-profils-choix.js',
  './interface/choix-kaiga.js',
  './interface/conseil-temps-ia.js',
  './interface/temps-des-machines.js',
  './interface/reflexion-machine.js',
  './interface/niveaux-kaiga.js',
  './interface/choix-niveau-ceinture.js',
  './interface/choix-joueurs.js',
  './interface/nom-machine-couleurs.js',
  './interface/pendules-mode.js',
  './interface/type-de-partie.js',
  './interface/nouvelle-partie.js',
  './interface/message-pause-machine.js',
  './interface/ia.js',
  './interface/creation-partie.js',
  './interface/sequence.js',
  './interface/navigation-colonne.js',
  './interface/disposition.js',
  './interface/face-a-face.js',
  './moteur/place-stockage.js',
  './interface/sauvegarde.js',
  './interface/historique-joueurs.js',
  './interface/tournoi-affichage.js',
  './interface/tournoi-classement.js',
  './interface/tournoi-format.js',
  './interface/tournoi-finale.js',
  './interface/tournoi-systeme.js',
  './interface/tournoi-marathon.js',
  './interface/tournoi-pzl-reprise.js',
  './interface/tournoi-pzl.js',
  './interface/tournoi-retard.js',
  './interface/tournoi-series-pzl.js',
  './interface/tournoi-finale-variantes.js',
  './interface/tournoi-pzl-choix.js',
  './interface/tournoi-pzl-prevus.js',
  './interface/tournois-prepares.js',
  './interface/epreuve-pzl.js',
  './interface/tournoi-variantes-suivantes.js',
  './interface/tournoi-berserk.js',
  './interface/batterie.js',
  './interface/tournoi-verifications.js',
  './interface/tournoi-recapitulatif.js',
  './interface/tournoi-pendules.js',
  './interface/tournoi-handicap.js',
  './interface/tournoi-resultats.js',
  './interface/tournoi-envoi.js',
  './interface/tournoi-table.js',
  './interface/tournoi-joueurs.js',
  './interface/partage-recu.js',
  './interface/qr-lien.js',
  './moteur/connexion-directe.js',
  './moteur/secret-direct.js',
  './moteur/partie-en-direct.js',
  './interface/direct-veille.js',
  './interface/direct-mise-en-veille.js',
  './interface/direct-liaison.js',
  './interface/direct-camera.js',
  './interface/direct-relais.js',
  './interface/direct-reprise.js',
  './interface/direct-lien-ailleurs.js',
  './interface/direct-boite.js',
  './interface/direct-suite.js',
  './interface/direct-annulation.js',
  './interface/direct-inversion.js',
  './interface/direct-invitation.js',
  './interface/direct-aides.js',
  './interface/direct-chat.js',
  './interface/direct.js',
  './interface/rencontre-recue.js',
  './interface/tournoi-machines.js',
  './interface/tournois-liste.js',
  './interface/tournoi-inscription.js',
  './interface/tournoi-variante.js',
  './interface/tournoi-depart.js',
  './interface/tournoi.js',
  './interface/noms-connus.js',
  './interface/proprietaire-en-noir.js',
  './interface/profils-entrainement.js',
  './interface/entrainement-machines.js',
  './interface/entrainement-partie.js',
  './interface/apercu-test.js',
  './interface/sauvegarde-complete.js',
  './interface/import-ceintures.js',
  './interface/tableau-stockage.js',
  './interface/import-parties.js',
  './interface/import-variantes.js',
  './interface/import-puzzles.js',
  './interface/stockage-plein.js',
  './interface/objectifs-ceintures.js',
  './interface/entrainement-ceintures.js',
  './interface/entrainement-alerte-profil.js',
  './interface/entrainement-tableau.js',
  './interface/entrainement-reglages-fichiers.js',
  './interface/entrainement-reglages-annuler.js',
  './interface/entrainement-reglages-champs.js',
  './interface/entrainement-reglages.js',
  './interface/jeux-vus.js',
  './interface/clavier-ecran.js',
  './moteur/anciens-noms-puzzles.js',
  './interface/anciens-noms-puzzles.js',
  './interface/entrainement-listes.js',
  './interface/entrainement-ceintures-jeux-tableau.js',
  './interface/entrainement-ceintures-jeux-colonnes.js',
  './interface/entrainement-ceintures-jeux.js',
  './interface/entrainement-icone.js',
  './interface/entrainement-historique.js',
  './interface/entrainement-nouveaux.js',
  './interface/entrainement-boite.js',
  './interface/ceinture-jouee.js',
  './interface/entrainement.js',
  './interface/fin-entrainement.js',
  './interface/alerte-ceintures.js',
  './moteur/dossier-exports.js',
  './interface/fichiers.js',
  './interface/message-fait.js',
  './interface/dossier-exports.js',
  './interface/dossier-exports-lignes.js',
  './interface/repetition-pas.js',
  './interface/compte-titre.js',
  './interface/filtre-parties.js',
  './interface/parties-exportees.js',
  './interface/mes-parties.js',
  './interface/plateau-des-listes.js',
  './interface/variantes.js',
  './interface/next-move-lignes.js',
  './interface/next-move.js',
  './interface/conseils-des-machines.js',
  './interface/puzzles-permutations.js',
  './interface/puzzles-bandeau.js',
  './interface/puzzles-ligne.js',
  './interface/puzzles.js',
  './interface/solveur.js',
  './interface/solveur-ga.js',
  './interface/machine-puzzle-kaiga.js',
  './interface/solutions-du-solveur.js',
  './interface/verification-puzzle-kaiga.js',
  './solveur/kai-plus.js',
  './solveur/kaiga.js',
  './interface/kai-plus.js',
  './interface/kaiga.js',
  './moteur/banc-essais.js',
  './moteur/banc-kaiga.js',
  './moteur/machine-puzzle-kaiga.js',
  './moteur/banc-noms.js',
  './moteur/banc-fichiers.js',
  './moteur/banc-reprise.js',
  './moteur/banc-puzzles.js',
  './moteur/solveur-position.js',
  './moteur/solutions-distinctes.js',
  './moteur/alleger-puzzle.js',
  './interface/banc-essais-page.js',
  './interface/banc-essais-page-puzzles.js',
  './interface/banc-essais-partie.js',
  './interface/banc-essais-suivi.js',
  './interface/banc-essais-puzzles.js',
  './interface/appui-prolonge.js',
  './interface/reglages-kaiga.js',
  './interface/infobulle-tactile.js',
  './interface/taille-normale.js',
  './interface/clic-majuscule.js',
  './interface/banc-essais-champs.js',
  './interface/banc-essais-jeux.js',
  './interface/banc-essais-reglage.js',
  './interface/banc-essais-profils.js',
  './interface/banc-essais-handicap.js',
  './interface/banc-essais-dossier.js',
  './interface/banc-essais-choix.js',
  './interface/banc-essais-mes-parties.js',
  './interface/banc-essais-ceintures.js',
  './interface/banc-essais-ceintures-passage.js',
  './interface/banc-essais-ceintures-page.js',
  './interface/banc-essais-outils.js',
  './interface/banc-essais-series.js',
  './interface/banc-essais-kaiga-page.js',
  './interface/banc-essais-kaiga.js',
  './interface/banc-essais-kaiga-puzzles.js',
  './interface/banc-essais-ceintures-kaiga.js',
  './interface/banc-essais-revoir.js',
  './interface/banc-essais-reprise.js',
  './interface/banc-essais-regarder.js',
  './interface/banc-essais.js',
  './interface/verification-puzzle.js',
  './interface/positions-my.js',
  './interface/corbeille.js',
  './interface/editeur-position.js',
  './interface/formulaire-position-my.js',
  './interface/solveur-position-tableau.js',
  './interface/solveur-position-recherche.js',
  './interface/solveur-position-perd.js',
  './interface/solveur-mini.js',
  './interface/solveur-position.js',
  './interface/fermeture-dialogues.js',
  './interface/ordre-colonne.js',
  './interface/choix-icones.js',
  './interface/boutons-cites.js',
  './interface/code-correspondance.js',
  './interface/correspondance-rangement.js',
  './interface/correspondance.js',
  './interface/correspondance-en-cours.js',
  './interface/permutations.js',
  './interface/nulle.js',
  './interface/sons.js',
  './interface/reglages-sons.js',
  './interface/retour-toucher.js',
  './interface/aide-texte.js',
  './interface/aide-vus.js',
  './donnees/aide-empreintes-de-reference.js',
  './interface/aide-nouveautes.js',
  './interface/aide.js',
  './interface/panneaux-rouverts.js',
  './interface/autres-tableaux.js',
  './interface/icones-actives.js',
  './interface/raccourcis-reglages.js',
  './interface/renvois-aide.js',
  './interface/icones-des-boutons.js',
  './interface/aide-recherche.js',
  './interface/aide-glossaire.js',
  './interface/mise-a-jour.js',
  './interface/notes-perso.js',
  './interface/fermer-kaah.js',
  './donnees/demo-etapes.js',
  './interface/demo-plateau.js',
  './interface/demo-doigt.js',
  './interface/demo-simulee.js',
  './interface/demo-visite.js',
  './interface/demo.js',
  './interface/abandon-nulle.js',
  './interface/filtres-classement.js',
  './interface/fin-de-partie.js',
  './interface/position-copiable.js',
  './interface/jauge-mes-parties.js',
  './interface/reglages-profils.js',
  './interface/profil-affichage.js',
  './interface/arrivee-plateau.js',
  './interface/deplacable.js',
  './interface/bases-coups-stockage.js',
  './interface/bases-coups.js',
  './interface/reglages-champs.js',
  './interface/reglages-rubriques.js',
  './interface/historique-ia.js',
  './interface/groupes-ia.js',
  './interface/essai-ia-colonnes.js',
  './interface/essai-ia.js',
  './interface/essai-kaiga.js',
  './interface/conseil-ia.js',
  './interface/graphique-groupes-dessin.js',
  './interface/graphique-groupes-barres.js',
  './interface/graphique-groupes.js',
  './interface/panneau-bille.js',
  './interface/panneau-flottant.js',
  './interface/aire-plateau.js',
  './interface/survol-case.js',
  './interface/piege-panneau.js',
  './interface/infos-case.js',
  './interface/reglages-ia-phases.js',
  './interface/reglages-ia-poids.js',
  './interface/reglages-ia.js',
  './interface/reglages.js',
  './interface/noms-joueurs.js',
  './interface/handicap-nom.js',
  './interface/destinations-joueur.js',
  './interface/fond-image.js',
  './interface/retrait-billes.js',
  './interface/noms-fin-de-partie.js',
  './interface/commentaires.js',
  './interface/occurrences.js',
  './interface/menaces.js',
  './interface/confirmation.js',
  './interface/message-sans-blocage.js',
  './interface/validation-attendue.js',
  './interface/embranchement.js',
  './interface/sequence-prevue.js',
  './interface/hauteurs-colonne.js',
  './interface/recherche-ia-lignes.js',
  './interface/stockage-recherches.js',
  './interface/recherche-ia.js',
  './interface/export-recherches.js',
  './interface/reflexion-ia.js',
  './interface/hasard.js',
  './interface/reprise-reflexion.js',
  './interface/ouvertures-retenues.js',
  './interface/ia-reflexion.js',
  './interface/evaluations.js',
  './interface/lecture-sequence.js',
  './interface/saisie.js',
  './pwa/manifeste.webmanifest',
  './pwa/icones/icone-192.png',
  './pwa/icones/icone-512.png',
  './pwa/icones/icone-apple-180.png',
  './pwa/icones/favicon-32.png',
];

// Voir le commentaire au-dessus de FICHIERS_ESSENTIELS : gros (Next Move,
// 1,6 Mo) ou simplement dispensables (solveur, sons), jamais au prix d'une
// installation qui echoue entierement a cause d'eux.
const FICHIERS_SECONDAIRES = [
  './donnees/kaa-next-move.js',
  './donnees/kaa-next-move-ga.js',
  './donnees/kaa-livre-niveaux.js',
  './solveur/kaa-solveur.js',
  './solveur/kaa-solveur-ga.js',
  './sons/move.wav',
  './sons/eject.wav',
  './sons/game_over.wav',
  './sons/message.wav',
  './sons/occ_change.wav',
  './sons/occ_draw.wav',
  './sons/time_alert.wav',
];

// Chaque fichier redemande AU SERVEUR (`cache: 'reload'`), jamais au cache
// HTTP ordinaire du navigateur : GitHub Pages y laisse un fichier 10 minutes,
// et une nouvelle version s'installait alors avec des fichiers de la
// precedente (saab : "si on est passe a v6 alors que j'etais a v4, je
// recharge en v5 puis en v6").
const demandeFraiche = (fichier) => new Request(fichier, { cache: 'reload' });

// Un fichier qui echoue se redemande seul (saab, 2026-12-25 : « Je l'ai parfois sur tél ») : `cache.addAll` les demandait tous
// ensemble, pres de 500, et un seul rate (une 4G qui hesite, le site qui refuse un instant) annulait tout le chargement.
const ESSAIS_PAR_FICHIER = 4;
const ATTENTE_ENTRE_ESSAIS_MS = 1000; // puis le double, puis le triple
const DELAI_PAR_FICHIER_MS = 60 * 1000; // une connexion perdue en route (du wifi a la 4G) ne repond plus jamais
const FICHIERS_EN_MEME_TEMPS = 20;

async function telechargerUneFois(fichier) {
  const arret = new AbortController();
  const minuteur = setTimeout(() => arret.abort(), DELAI_PAR_FICHIER_MS);
  try {
    const reponse = await fetch(demandeFraiche(fichier), { signal: arret.signal });
    if (!reponse.ok) throw new Error(`${fichier} : ${reponse.status}`);
    return new Response(await reponse.blob(), { headers: { 'Content-Type': reponse.headers.get('Content-Type') ?? 'application/octet-stream' } }); // lu en entier : une coupure en route compte aussi
  } finally {
    clearTimeout(minuteur);
  }
}

async function telecharger(fichier) {
  for (let essai = 1; ; essai += 1) {
    try {
      return await telechargerUneFois(fichier);
    } catch (erreur) {
      if (essai === ESSAIS_PAR_FICHIER) throw erreur;
      await new Promise((resoudre) => setTimeout(resoudre, ATTENTE_ENTRE_ESSAIS_MS * essai));
    }
  }
}

// Rien n'est range avant que tout soit la : le chargement force remplit le cache EN SERVICE (interface/mise-a-jour.js), qui
// ne doit jamais melanger deux versions.
async function mettreEnCache(cache, fichiers) {
  const reponses = new Map();
  const aFaire = [...fichiers];
  let abandon = false; // l'un a echoue pour de bon : inutile de charger les autres
  const suivant = async () => {
    while (aFaire.length > 0 && !abandon) {
      const fichier = aFaire.shift();
      try {
        reponses.set(fichier, await telecharger(fichier));
      } catch (erreur) {
        abandon = true;
        throw erreur;
      }
    }
  };
  await Promise.all(Array.from({ length: FICHIERS_EN_MEME_TEMPS }, suivant));
  await Promise.all([...reponses].map(([fichier, reponse]) => cache.put(fichier, reponse)));
}

// MISES A JOUR SUR ACCORD (saab, 2026-10-01 : « une fois l'appli chargee par
// internet, tant qu'il n'y a pas une nouvelle version, ce n'est pas la peine de
// recharger, et si une nouvelle version existe il faut demander si on veut la
// charger, pour eviter de consommer internet inutilement »). A chaque
// lancement, le navigateur ne relit que ce fichier et version.js (quelques
// Ko). S'ils ont change, la nouvelle version s'installe SANS rien telecharger
// et attend : la page la propose (interface/mise-a-jour.js), et seul un
// « Charger » telecharge ses fichiers (message 'charger'). Tant qu'elle n'est
// pas chargee, l'ancienne continue de servir son cache — meme si le navigateur
// active la nouvelle apres la fermeture de KAAH : son cache vide, c'est
// l'ancien qui repond (caches.match les parcourt tous), et l'ancien n'est
// efface qu'une fois le nouveau complet.
//
// Un cache complet porte ce marqueur. Les caches d'avant ce fonctionnement
// n'en ont pas : leur premiere mise a jour se fait encore toute seule, une
// fois — c'est elle qui installe ce fichier-ci.
const MARQUEUR_CACHE_COMPLET = 'kaah-cache-complet'; // pas un fichier du site : jamais servi

async function remplirLeCache() {
  const cache = await caches.open(NOM_CACHE);
  await mettreEnCache(cache, FICHIERS_ESSENTIELS);
  // Les secondaires ne doivent jamais faire echouer l'installation : une erreur
  // ici (reseau coupe en cours de route, par exemple) est avalee, l'appli reste
  // installee et jouable hors ligne sans eux.
  await mettreEnCache(cache, FICHIERS_SECONDAIRES).catch(() => {});
  await cache.put(MARQUEUR_CACHE_COMPLET, new Response(NOM_VERSION_KAAH_TEST));
}

async function estComplet(nom) {
  if (!(await caches.has(nom))) return false;
  return Boolean(await (await caches.open(nom)).match(MARQUEUR_CACHE_COMPLET));
}

async function oublierLesAutresCaches() {
  const noms = await caches.keys();
  await Promise.all(noms.filter((nom) => nom !== NOM_CACHE).map((nom) => caches.delete(nom)));
}

// Une copie peut etre dite complete et manquer de fichiers : chargee par le service worker D'AVANT, elle n'a que les fichiers de SA
// liste, pas ceux que la nouvelle version ajoute. Ceux-la venaient alors du site a chaque ouverture — puis du site d'une version
// plus recente encore : deux versions melangees, un plateau vide dont aucun bouton ne repond (saab, 2026-12-25, son Opera).
async function copieEntiere(nom) {
  const cache = await caches.open(nom);
  const page = await (await cache.match('./index.html'))?.text();
  if (!page) return false;
  const scripts = [...page.matchAll(/<script src="([^"?]+)"/g)].map(([, chemin]) => chemin);
  const presents = await Promise.all(scripts.map((chemin) => cache.match(chemin)));
  return presents.every(Boolean);
}

// Le bouton Nouvelle version peut recharger tous les fichiers du site par le service worker D'AVANT (interface/mise-a-jour.js,
// forcerLeChargement) : ceux de cette version-ci sont alors ranges sous l'ancien nom, et l'Aide annoncait « autre version en
// cache » pour rien (saab, 2026-12-19). Ce cache-la est recopie sous le bon nom ; seuls les fichiers ajoutes depuis sont demandes au site. Vrai s'il n'y a plus rien a charger.
async function adopterLeCacheMalNomme() {
  if (await estComplet(NOM_CACHE)) return true;
  for (const nom of await caches.keys()) {
    if (nom === NOM_CACHE || !nom.startsWith('kaah-') || !(await estComplet(nom))) continue;
    const ancien = await caches.open(nom);
    const texte = await (await ancien.match('./version.js'))?.text();
    if (!texte || new Function(`${texte}\nreturn NOM_VERSION_KAAH_TEST;`)() !== NOM_VERSION_KAAH_TEST) continue;
    const nouveau = await caches.open(NOM_CACHE);
    const demandes = (await ancien.keys()).filter((demande) => !demande.url.endsWith(MARQUEUR_CACHE_COMPLET));
    await Promise.all(demandes.map(async (demande) => nouveau.put(demande, await ancien.match(demande))));
    // Les fichiers que l'ancienne liste n'avait pas ; un echec laisse la copie incomplete, a charger.
    const absents = async (fichiers) => {
      const trouves = await Promise.all(fichiers.map((fichier) => nouveau.match(fichier)));
      return fichiers.filter((_, rang) => !trouves[rang]);
    };
    await mettreEnCache(nouveau, await absents(FICHIERS_ESSENTIELS));
    await mettreEnCache(nouveau, await absents(FICHIERS_SECONDAIRES)).catch(() => {});
    await nouveau.put(MARQUEUR_CACHE_COMPLET, new Response(NOM_VERSION_KAAH_TEST)); // en dernier : le cache est complet
    await oublierLesAutresCaches();
    return true;
  }
  return false;
}

// Une version deja installee selon ce fonctionnement (un cache complet) ? Une copie a qui il manque des fichiers ne compte pas : la
// nouvelle version se charge alors sans demander, c'est une reparation.
async function installeeSurAccord() {
  for (const nom of await caches.keys()) if (nom.startsWith('kaah-') && (await estComplet(nom)) && (await copieEntiere(nom))) return true;
  return false;
}

self.addEventListener('install', (evenement) => {
  evenement.waitUntil(
    (async () => {
      // Une mise a jour attend l'accord (voir plus haut) ; une premiere
      // installation se charge tout de suite.
      if (await installeeSurAccord()) return;
      await remplirLeCache();
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (evenement) => {
  evenement.waitUntil(
    (async () => {
      if (await adopterLeCacheMalNomme().catch(() => false)) await oublierLesAutresCaches();
      await self.clients.claim();
    })()
  );
});

// La page demande l'etat de cette version ('etat' -> { version, complet, tailleMo }), ou
// son chargement ('charger' -> { pret } ou { erreur }), par un MessageChannel.
self.addEventListener('message', (evenement) => {
  const reponse = evenement.ports[0];
  if (!reponse) return;
  if (evenement.data === 'etat') {
    evenement.waitUntil(adopterLeCacheMalNomme().catch(() => false).then((complet) => reponse.postMessage({ version: NOM_VERSION_KAAH_TEST, complet, tailleMo: TAILLE_VERSION_KAAH_MO })));
  } else if (evenement.data === 'charger') {
    evenement.waitUntil(
      (async () => {
        try {
          await remplirLeCache();
          await oublierLesAutresCaches();
          // Prendre la main AVANT de repondre : la page recharge aussitot.
          await self.skipWaiting();
          reponse.postMessage({ pret: true });
        } catch (erreur) {
          reponse.postMessage({ erreur: String(erreur?.message ?? erreur) });
        }
      })()
    );
  }
});

// Safari (iPhone) demande ses sons par PLAGES d'octets (en-tete Range) et
// n'accepte, en retour, qu'une reponse 206 : lui renvoyer le fichier entier avec
// un 200 le fait renoncer a jouer. On decoupe donc la reponse du cache a la
// demande (interface/sons.js).
function reponsePartielle(reponseEnCache, requete) {
  const plage = /bytes=(\d*)-(\d*)/.exec(requete.headers.get('range'));
  return reponseEnCache.arrayBuffer().then((octets) => {
    const total = octets.byteLength;
    const debut = plage[1] === '' ? Math.max(0, total - Number(plage[2])) : Number(plage[1]);
    const fin = plage[1] !== '' && plage[2] !== '' ? Math.min(Number(plage[2]), total - 1) : total - 1;
    return new Response(octets.slice(debut, fin + 1), {
      status: 206,
      statusText: 'Partial Content',
      headers: {
        'Content-Type': reponseEnCache.headers.get('Content-Type') ?? 'application/octet-stream',
        'Content-Range': `bytes ${debut}-${fin}/${total}`,
        'Content-Length': String(fin - debut + 1),
      },
    });
  });
}

// KAAH dans « Partager » d'Android (saab, 2026-12-11 : « les fichiers bluetooth ne sont pas accessible facilement ») :
// pwa/manifeste.webmanifest, share_target. Les fichiers recus sont gardes ici, puis la page les lit
// (interface/partage-recu.js) ; ce cache-la n'est pas une version (son nom ne commence pas par kaah-).
const CACHE_DU_PARTAGE = 'partage-recu-kaah';
async function recevoirLePartage(requete) {
  const formulaire = await requete.formData();
  const cache = await caches.open(CACHE_DU_PARTAGE);
  const fichiers = formulaire.getAll('fichiers').filter((fichier) => typeof fichier !== 'string');
  await Promise.all(fichiers.map((fichier, rang) => cache.put(`./partage-recu/${Date.now()}-${rang}`, new Response(fichier, { headers: { 'X-Nom': encodeURIComponent(fichier.name) } }))));
  // Adresse complete (et non « ./ ») : preparer-kaah-test.js prend chaque « ./... » de ce fichier pour un fichier a mettre en cache.
  return Response.redirect(new URL('index.html?partage', self.registration.scope).href, 303);
}

self.addEventListener('fetch', (evenement) => {
  if (evenement.request.method === 'POST' && new URL(evenement.request.url).pathname.endsWith('/partage-recu')) {
    evenement.respondWith(recevoirLePartage(evenement.request));
    return;
  }
  evenement.respondWith(
    caches.match(evenement.request).then((reponseEnCache) => {
      if (!reponseEnCache) return fetch(evenement.request);
      return evenement.request.headers.has('range') ? reponsePartielle(reponseEnCache, evenement.request) : reponseEnCache;
    })
  );
});
