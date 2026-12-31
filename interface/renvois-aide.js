// Les RENVOIS entre l'Aide et les boutons, dans les deux sens (saab, 2026-12-31 : « Est ce qu'on pourrait renvoyer vers les btn
// indiqués dans Aide ? », puis « Et aussi faire l'inverse, càd renvoyer vers Aide »).
//
// De l'Aide : un chemin souligne « Réglages > ... » (data-rubrique-citee, data-bouton-montre : index.html) ouvre Reglages sur ce
// bouton ; le nom d'une icone (data-icone) la montre dans la colonne. Le bouton est entoure de jaune, jamais actionne : certains
// lancent une partie ou ferment KAAH.
// Vers l'Aide : le « ? » des boites, des rubriques de Reglages et des tableaux a cote du plateau ouvre l'Aide sur leur sujet, par-dessus ; la fermer y ramene.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : ouvrirLesReglagesSur (interface/raccourcis-reglages.js), ouvrirLeSujet
// (interface/aide-glossaire.js) viennent de fichiers charges avant celui-ci.

// Le sujet de l'Aide de chaque boite, et de chaque rubrique de Reglages (data-rubrique).
const SUJETS_DES_BOITES = {
  'dialogue-mes-parties': 'aide-mes-parties',
  'dialogue-choix-entrainement': 'aide-entrainement-principe',
  'dialogue-entrainement': 'aide-entrainement-boite',
  'dialogue-ceintures-jeux': 'aide-ceintures-et-jeux',
  'dialogue-historique-entrainement': 'aide-entrainement-historique',
  'dialogue-tableau-entrainement': 'aide-entrainement-tableau',
  'dialogue-historique-joueurs': 'aide-historique-des-joueurs',
  'dialogue-tournoi': 'aide-tournoi-suisse',
  'dialogue-tournois': 'aide-tournoi-suisse',
  'dialogue-direct': 'aide-direct-relier',
  'dialogue-chat': 'aide-direct-chat',
  'dialogue-corbeille': 'aide-rien-ne-s-efface-tout-de-suite',
  'dialogue-variantes': 'aide-variantes-et-puzzles',
  'dialogue-puzzles': 'aide-variantes-et-puzzles',
  'dialogue-notes-perso': 'aide-bloc-notes',
  'dialogue-fin-de-partie': 'aide-partie-terminee-options',
  'dialogue-sons': 'aide-sons',
  'dialogue-reglages': 'aide-reglages',
  'dialogue-comparaison-reglages': 'aide-reglages-comparer',
  'dialogue-banc-essais': 'aide-a-quoi-ca-sert',
  'dialogue-comparaison-ia': 'aide-comparer-les-profils-ia',
  'dialogue-correspondance': 'aide-correspondance',
  'dialogue-permutations': 'aide-les-12-permutations-d-une-position',
  'dialogue-creation-partie': 'aide-nouvelle-partie',
  'dialogue-mode-pendules': 'aide-pendule-ou-chrono',
  'dialogue-stockage-plein': 'aide-stockage-plein',
  'dialogue-nom-joueur': 'aide-nom-des-joueurs',
  'dialogue-dossier-exports': 'aide-fichiers-exportes',
  'dialogue-liste-entrainement': 'aide-jeux-par-grade',
  'dialogue-recapitulatif-tournoi': 'aide-tournoi-creer',
  'dialogue-machine-tournoi': 'aide-tournoi-creer',
  'dialogue-verifications-joueur': 'aide-tournoi-jouer',
  'dialogue-verifications-ronde': 'aide-tournoi-recevoir',
  'dialogue-qr': 'aide-tournoi-envois',
  'dialogue-lien-ailleurs': 'aide-direct-sans-scanner',
  'dialogue-position-my': 'aide-variantes-et-puzzles',
  'dialogue-import-variantes': 'aide-variantes-et-puzzles',
  'dialogue-import-parties': 'aide-importer-une-sauvegarde',
  'dialogue-comparaison-kaiga': 'aide-comparer-les-profils-ia',
  'dialogue-noms-profils-ia': 'aide-nom-d-un-profil',
  'dialogue-noms-profils-kaiga': 'aide-nom-d-un-profil',
  'dialogue-noms-fin': 'aide-nom-des-joueurs',
  'dialogue-sequence-prevue': 'aide-rejouer-une-sequence-prevue',
  'dialogue-code-correspondance': 'aide-correspondance',
};
const SUJETS_DES_RUBRIQUES = {
  plateau: 'aide-fond-du-plateau',
  selection: 'aide-mode-affichage-coup',
  'fleches-conseils': 'aide-conseils',
  'fleches-menaces': 'aide-menaces',
  affichage: 'aide-reglages-profil-d-affichage',
  colonne: 'aide-ranger-les-icones',
  'base-coups': 'aide-reglages-la-base-de-coups',
  machine: 'aide-retoucher-un-profil',
  'sauvegarde-complete': 'aide-importer-une-sauvegarde',
  'place-utilisee': 'aide-stockage-plein',
  'dossier-exports': 'aide-fichiers-exportes',
  fichier: 'aide-reglages-le-fichier-et-kaawa',
};
// La ligne ou mettre le « ? » de chaque tableau a cote du plateau. La Sequence et les Commentaires partagent un panneau : chacun
// a sa barre, une seule visible a la fois.
const SUJETS_DES_TABLEAUX = {
  '#panneau-embranchement > h2': 'aide-les-branches',
  '#panneau-graphique-groupes .entete-graphique-groupes': 'aide-le-graphique-ordinateur',
  '#sequence-barre': 'aide-sequence',
  '#commentaires-barre': 'aide-commentaires',
  '#panneau-conseils .entete-conseils': 'aide-conseils',
  '#panneau-solveur-position .entete-conseils': 'aide-solveur-sur-une-position',
  '#panneau-occurrences > h2': 'aide-occurrences',
  '#reflexion-ia > summary': 'aide-le-tableau-reflexion-ia',
  '#reflexion-ia .recherche-ia > summary': 'aide-recherche-par-1er-coup',
};
// Les questions de l'installation et des nouvelles versions (interface/confirmation.js, `sujetDAide`).
const SUJET_DE_L_INSTALLATION = 'aide-la-premiere-ouverture';
const SUJET_DE_LA_NOUVELLE_VERSION = 'aide-nouvelle-version';
// Le panneau qui flotte sur le plateau (interface/infos-case.js) : une bille, ou une aire.
const SUJET_D_UNE_BILLE = 'aide-panneau-d-une-bille';
const SUJET_D_UNE_AIRE = 'aide-evaluer-une-aire-du-plateau-ordinateur';

const DUREE_DE_L_ANNEAU_MS = 8000;
const CLASSE_MONTRE_DEPUIS_L_AIDE = 'montre-depuis-l-aide';

// Dans la colonne, l'anneau de la Demo (styles.css), pose par-dessus la page : la colonne coupe ce qui depasse d'une icone, et
// le tour de celle-ci ne se voyait pas (saab, 2026-12-31 : « l’icone clignote mais on ne voit pas bien »).
const MARGE_DE_L_ANNEAU_PX = 4;
function poserLAnneauSur(icone, parent) {
  const cadre = icone.getBoundingClientRect();
  const anneau = Object.assign(document.createElement('div'), { className: 'anneau-visite-demo anneau-depuis-l-aide' });
  // Jamais hors de l'ecran : la colonne en touche le bord.
  const gauche = Math.max(0, cadre.left - MARGE_DE_L_ANNEAU_PX);
  const haut = Math.max(0, cadre.top - MARGE_DE_L_ANNEAU_PX);
  Object.assign(anneau.style, {
    left: `${gauche}px`,
    top: `${haut}px`,
    width: `${cadre.right + MARGE_DE_L_ANNEAU_PX - gauche}px`,
    height: `${cadre.bottom + MARGE_DE_L_ANNEAU_PX - haut}px`,
  });
  parent.append(anneau);
  return () => anneau.remove();
}

function soulignerDansLaBoite(element) {
  element.classList.add(CLASSE_MONTRE_DEPUIS_L_AIDE);
  return () => element.classList.remove(CLASSE_MONTRE_DEPUIS_L_AIDE);
}

// Jusqu'au toucher suivant, ou 8 secondes.
let eteindreLAnneau = () => {};
// `boite` : celle d'ou l'on montre une icone de la colonne ; l'anneau y est pose, sinon elle passerait devant.
function entourerLeBoutonCite(element, boite = null) {
  eteindreLAnneau();
  element.scrollIntoView({ block: 'center', inline: 'nearest' });
  const eteindre = element.closest('dialog') ? soulignerDansLaBoite(element) : poserLAnneauSur(element, boite ?? document.body);
  eteindreLAnneau = eteindre;
  for (const evenement of ['pointerdown', 'resize', 'wheel']) window.addEventListener(evenement, eteindre, { once: true, capture: true });
  setTimeout(eteindre, DUREE_DE_L_ANNEAU_MS);
}

// Le lien de l'Aide qui a mene dans les Reglages, tant qu'ils restent ouverts : leur « ? » y ramene, plutot qu'au sujet general de
// la rubrique (saab, 2026-12-31 : « pourquoi pas d'où je venais ? »).
let lienSuivi = null;

function lienDOuLOnVient(bouton) {
  if (!lienSuivi || !bouton.closest('#dialogue-reglages')) return null;
  const rubrique = bouton.closest('[data-rubrique]')?.dataset.rubrique;
  return !rubrique || rubrique === lienSuivi.dataset.rubriqueCitee ? lienSuivi : null; // une autre rubrique garde son sujet
}

function montrerDansLesReglages(rubrique, idDuBouton) {
  const reglages = document.getElementById('dialogue-reglages');
  // Ouverts sous l'Aide (elle vient de leur « ? ») : la fermer suffit a les revoir.
  if (reglages.open) document.getElementById('dialogue-aide').close();
  else ouvrirLesReglagesSur([rubrique]);
  if (!reglages.open) return montrerDansLaColonne('bouton-reglages'); // grises : une ceinture, un tournoi
  const details = reglages.querySelector(`details[data-rubrique="${rubrique}"]`);
  details.open = true;
  const bouton = document.getElementById(idDuBouton ?? '');
  entourerLeBoutonCite(bouton ? (bouton.closest('label') ?? bouton) : details.querySelector('summary'));
}

function montrerDansLaColonne(id) {
  const bouton = document.getElementById(id);
  if (!bouton) return;
  // Une icone que ce joueur a cachee : la ou l'on choisit celles de la colonne.
  if (bouton.getClientRects().length === 0) {
    if (id !== 'bouton-reglages') montrerDansLesReglages('colonne');
    return;
  }
  document.getElementById('dialogue-aide').close();
  entourerLeBoutonCite(bouton);
}

// Un bouton nomme dans une question ou une note (interface/boutons-cites.js, data-montre-bouton ; saab, 2026-12-31 : « On pourrait
// aussi les rendre actifs, ainsi que "i" de Aide ») : montre, jamais actionne, et la boite reste ouverte.
function montrerLeBoutonNomme(nom) {
  const boite = nom.closest('dialog');
  const id = nom.dataset.montreBouton;
  const bouton = document.getElementById(id);
  if (id === 'bouton-aide') {
    const versLAide = boite?.querySelector(':scope > .bouton-vers-l-aide:not([hidden])');
    return versLAide ? versLAide.click() : ouvrirLAideSur(null);
  }
  if (bouton?.closest('dialog')?.id === 'dialogue-aide') ouvrirLAideSur(null);
  // Une icone cachee par ce joueur, ou une question tournee vers le joueur du haut (Face-à-face) : rien a entourer.
  if (!bouton || bouton.getClientRects().length === 0 || (boite && getComputedStyle(boite).transform !== 'none')) return;
  entourerLeBoutonCite(bouton, boite);
}

// `sujet` null : l'Aide la ou on l'avait laissee. `lien` : l'endroit precis de ce sujet ou revenir, s'il y en a un.
function ouvrirLAideSur(sujet, lien) {
  const aide = document.getElementById('dialogue-aide');
  // Deja ouverte dessous : la rouvrir la ramene devant.
  if (aide.open) aide.close();
  document.getElementById('bouton-aide').click();
  if (!aide.open || !sujet) return;
  for (const surligne of aide.querySelectorAll('.aide-arrivee')) surligne.classList.remove('aide-arrivee');
  ouvrirLeSujet(sujet);
  if (!lien) return;
  lien.classList.add('aide-arrivee');
  setTimeout(() => lien.scrollIntoView({ block: 'center' })); // apres le defilement d'ouvrirLeSujet
}

// `quelSujet()` : au moment du toucher, car un meme panneau peut changer de sujet.
function boutonVersLAide(quelSujet) {
  const bouton = Object.assign(document.createElement('button'), { type: 'button', className: 'bouton-vers-l-aide', textContent: '?', title: "Ouvre l'Aide sur ce sujet ; la fermer ramène ici" });
  bouton.addEventListener('click', (evenement) => {
    evenement.preventDefault(); // dans un titre qui se deplie : il ne bouge pas
    const lien = lienDOuLOnVient(bouton);
    ouvrirLAideSur(lien?.closest('details') ?? document.getElementById(quelSujet()), lien);
  });
  return bouton;
}

function demarrerRenvoisDeLAide(corps) {
  document.addEventListener('click', (evenement) => {
    const nom = evenement.target.closest('[data-montre-bouton]');
    if (nom) montrerLeBoutonNomme(nom);
  });
  corps.addEventListener('click', (evenement) => {
    const chemin = evenement.target.closest('[data-rubrique-citee]');
    if (chemin) {
      montrerDansLesReglages(chemin.dataset.rubriqueCitee, chemin.dataset.boutonMontre);
      lienSuivi = chemin;
      return;
    }
    const icone = evenement.target.closest('[data-icone]');
    if (icone && !icone.closest('summary')) montrerDansLaColonne(icone.dataset.icone); // un titre s'ouvre, comme les autres
  });
  // A leur ouverture plutot qu'a leur fermeture : l'evenement `close` arrive parfois en retard, apres le lien suivant.
  document.getElementById('bouton-reglages').addEventListener('click', () => (lienSuivi = null));
  for (const chemin of corps.querySelectorAll('[data-rubrique-citee]')) chemin.title = 'Ouvre Réglages et montre ce bouton ; fermer Réglages ramène ici';
  for (const icone of corps.querySelectorAll(':not(summary) > [data-icone]')) if (!icone.closest('summary, [data-rubrique-citee]')) icone.title = "Ferme l'Aide et montre cette icône";
  // En dernier dans la boite : le premier bouton d'une boite prend le curseur quand elle s'ouvre.
  for (const [boite, sujet] of Object.entries(SUJETS_DES_BOITES)) document.getElementById(boite).append(boutonVersLAide(() => sujet));
  for (const [rubrique, sujet] of Object.entries(SUJETS_DES_RUBRIQUES)) document.querySelector(`#dialogue-reglages details[data-rubrique="${rubrique}"] > summary`).after(boutonVersLAide(() => sujet));
  for (const [ligne, sujet] of Object.entries(SUJETS_DES_TABLEAUX)) {
    const endroit = document.querySelector(ligne);
    endroit.insertBefore(boutonVersLAide(() => sujet), endroit.querySelector(':scope > [id^="bouton-fermer"]')); // sans Fermer : au bout
  }
}
