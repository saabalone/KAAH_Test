// Ce qui entoure la boite ENTRAINEMENT / CEINTURE sans dependre de son etat (extrait d'interface/entrainement.js, regle
// des 200 lignes) : ses textes, le dernier joueur, l'apercu du jeu touche, et les boutons qui ouvrent ou ferment ses
// autres boites (le choix du mode, le tableau des reglages). La boite elle-meme reste dans interface/entrainement.js.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : dernierJeuDEntrainement (interface/entrainement-partie.js),
// historiqueDEntrainement (interface/entrainement-historique.js), dessinerPlateau, poserBille (rendu/plateau-svg.js),
// dessinerEjectionsApercu (rendu/ejections-apercu.js), depuisNotation, avecLaForme, formeNommee, FORME_ABALONE
// (moteur/plateau.js) viennent de fichiers charges avant celui-ci, ou sont appeles seulement a l'usage.

const CLE_JOUEUR_ENTRAINEMENT = 'kaah-entrainement-joueur';
const TITRES_DES_MODES = {
  entrainement: ['Entraînement', 'Choisissez une ceinture, un jeu, et jouez : pour vous exercer, sans rien perdre ni gagner.'],
  ceinture: ['Ceinture', 'Visez une ceinture et réussissez sa série pour l’obtenir.'],
};
// Le nom : obligatoire en Ceinture, les ceintures proposees sont les siennes ; en Entrainement, il peut attendre la fin du
// jeu (saab, 2026-11-06 : « faire comme pour les parties, càd le redemander à la fin » ; index.html,
// nommerLeJoueurDEntrainement). Un jeu lance sans nom a le joueur JOUEUR_SANS_NOM.
const JOUEUR_SANS_NOM = '';
const NOM_SELON_LE_MODE = {
  entrainement: { exemple: 'Votre nom (ou à la fin du jeu)', message: 'Sans nom, il vous sera demandé à la fin du jeu (laissé vide : la date).' },
  ceinture: { exemple: 'Votre nom (obligatoire)', message: 'Donnez votre nom (pas Joueur_1) : chacun a ses ceintures.' },
};

// La boite s'ouvrira avec ce nom (le dernier joueur).
function retenirJoueurDEntrainement(nom) {
  try {
    window.localStorage.setItem(CLE_JOUEUR_ENTRAINEMENT, nom);
  } catch {
    // le nom sera simplement a retaper
  }
}

function lireJoueurDEntrainement() {
  try {
    return window.localStorage.getItem(CLE_JOUEUR_ENTRAINEMENT) ?? '';
  } catch {
    return '';
  }
}

// A l'ouverture dans `mode` : la ceinture du dernier jeu de ce mode et de ce plateau (en Entrainement : la derniere
// essayee, la blanche au depart). `nom` : le joueur, ou null. Renvoie { sorte, ouverte, choisi }.
function ouvertureDeLaBoiteEntrainement(mode, nomDuPlateau, nom, sorteActuelle) {
  const dernier = dernierJeuDEntrainement();
  const memeMode = dernier && (dernier.mode ?? 'ceinture') === mode && (dernier.plateau ?? FORME_ABALONE.nom) === nomDuPlateau;
  const sorte = memeMode ? dernier.sorte : sorteActuelle;
  const essaye = nom ? historiqueDEntrainement(nom).find((ligne) => ligne.mode === 'entrainement' && ligne.sorte === sorte) : null;
  const ouverte = memeMode ? dernier.ceinture : mode === 'entrainement' ? essaye?.ceinture ?? 0 : null;
  return { sorte, ouverte, choisi: memeMode ? dernier.nom : null };
}

// L'image du jeu touche, dans le <svg> #apercu-entrainement du tableau (meme principe que les Variantes : un <svg> a part).
function dessinerApercuDeLEntrainement(tableau, jeu) {
  const svg = tableau.querySelector('#apercu-entrainement');
  if (!svg || !jeu) return;
  avecLaForme(formeNommee(jeu.plateau), () => {
    dessinerPlateau(svg);
    for (const [notation, bille] of Object.entries(jeu.position.plateau)) poserBille(svg, { id: `apercu-entr-${bille.id}`, ...depuisNotation(notation), couleur: bille.couleur });
    dessinerEjectionsApercu(svg, jeu.position.billesEjecteesNoires, jeu.position.billesEjecteesBlanches);
  });
  svg.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

// Passer en Entrainement sans rien rechoisir (saab, 2026-12-23 : « sinon ça fait encore des clic inutiles »).
const BOUTON_PASSER_EN_ENTRAINEMENT = '<br><button class="bouton-dialogue bouton-a-faire" type="button" data-en-entrainement title="Ouvrir la même ceinture et le même jeu en mode Entraînement">Passer en Entraînement</button>';

// Ce qu'on dit quand la ceinture ou le jeu touches dans le tableau des reglages ne se jouent pas tout de suite, en Ceinture.
function messageDuChoixDuTableau({ ouverte, aViser, vientDEtreVisee, jeuAbsent }) {
  if (!ouverte) return aViser ? 'Pour jouer cette ceinture, touchez d’abord Viser sur sa ligne.' : `En Ceinture, on joue seulement la ceinture visée. Pour rejouer celle-ci : mode Entraînement.${BOUTON_PASSER_EN_ENTRAINEMENT}`;
  if (jeuAbsent) return `Ce jeu n’est pas proposé dans votre série : prenez-en un de la liste, ou jouez-le en mode Entraînement.${BOUTON_PASSER_EN_ENTRAINEMENT}`;
  return vientDEtreVisee ? 'Ceinture visée ✓ Touchez un jeu, puis lancez-le. Une série commencée ailleurs est gardée.' : '';
}

// Le bouton du tableau des reglages, et sa fermeture. Renvoie fermer(ensuite), qui ferme le tableau sans rien oublier. `boite` : { dialogue, corps, fermer } ; `tableauReglages` : ce que
// renvoie demarrerReglagesEntrainement (interface/entrainement-reglages.js).
function brancherLeTableauDesReglages(bouton, boite, tableauReglages) {
  bouton.addEventListener('click', () => {
    tableauReglages.afficher();
    boite.dialogue.showModal();
    // Le profil d'abord (saab, 2026-12-03 : « avec son focus à l'ouverture »).
    boite.corps.querySelector('[data-profil]').focus();
  });
  // Fermer (ou Echap) : jamais en laissant des retouches pas validees sans le dire.
  const fermerLeTableau = (ensuite = () => {}) =>
    tableauReglages.fermerSansRienOublier(() => {
      boite.dialogue.close();
      ensuite();
    });
  boite.fermer.addEventListener('click', () => fermerLeTableau());
  boite.dialogue.addEventListener('cancel', (evenement) => {
    evenement.preventDefault();
    fermerLeTableau();
  });
  return fermerLeTableau;
}

// L'icone ouvre d'abord le choix du mode, avec ce qui les distingue. `choix` : { dialogue, entrainement, ceinture, fermer }.
function brancherLeChoixDuMode(bouton, choix, ouvrir) {
  bouton.addEventListener('click', () => choix.dialogue.showModal());
  for (const choixDuMode of ['entrainement', 'ceinture']) {
    choix[choixDuMode].addEventListener('click', () => {
      choix.dialogue.close();
      ouvrir(choixDuMode);
    });
  }
  choix.fermer.addEventListener('click', () => choix.dialogue.close());
}
