// Les POIDS DE KAIGA dans Reglages > Machine (saab, 2026-11-30 : « il n'y a pas les réglages de KAIGA dans
// Réglages/Machine ? », puis « oui ») : une ligne par poids, avec − et + comme les poids de KAI++, en orange quand il
// differe de celui par defaut (moteur/kaiga.js, POIDS_KAIGA_PAR_DEFAUT) ; Défaut les remet tous. Retenus sur cet appareil
// (« Exporter tout » les emporte, comme toute donnee « kaah- ») ; KAIGA les recoit a chacune de ses recherches
// (interface/ia.js, chercherAvecKaiga).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : POIDS_KAIGA_PAR_DEFAUT, CLES_DES_POIDS_KAIGA (moteur/kaiga.js),
// brancherAppuiProlonge (interface/appui-prolonge.js) viennent de fichiers charges avant celui-ci.

const CLE_POIDS_KAIGA = 'kaah-poids-kaiga';

// [libelle, explication, pas des boutons − et +]
const LIBELLES_DES_POIDS_KAIGA = {
  ejection: ['Éjection', 'Ce que vaut une bille éjectée (la sienne en moins, celle de l’adversaire en plus)', 50],
  centre: ['Centre', 'Par pas de ses billes vers le centre (l’opposé pour l’adversaire)', 1],
  voisine: ['Billes voisines', 'Par paire de ses billes qui se touchent : un camp groupé', 1],
  bord: ['Bord', 'Par bille au bord, menacée (l’opposé pour l’adversaire)', 1],
  attaque: ['Attaque', 'Par éjection qu’il peut jouer tout de suite (l’opposé pour l’adversaire)', 1],
  lignes: ['Lignes de poussée', 'Par ligne de 3 billes qui peut pousser', 1],
  isolees: ['Billes isolées', 'Par bille sans voisine à lui (en moins)', 1],
  calme: ['Calme après une éjection (coups)', 'Quand sa recherche s’arrête juste après une éjection, combien de coups d’éjection il regarde encore : il ne croit plus gagner une bille que l’adversaire reprend aussitôt. 0 : sans', 1],
  largeurDuCalme: ['Largeur du calme', 'Combien d’éjections le calme essaie à chaque coup, les meilleures d’abord. 0 : toutes', 1],
  calmePartout: ['Calme ailleurs (coups)', 'Au bout des autres branches, combien de coups d’éjection il regarde encore : il voit les éjections que le camp au trait peut jouer tout de suite (1 : au banc, 46-18 à 3 tours contre sans calme ; plus, la recherche peut devenir très longue). 0 : sans', 1],
  compacite: ['Compacité', 'Comme KAI++ : la distance moyenne entre deux de ses billes (moins elle est grande, mieux c’est) ; récompense le regroupement', 5],
  sumito: ['Sumitos', 'Comme KAI++ : chaque bille adverse qu’il peut pousser (sans l’éjecter), dans chaque direction ; l’opposé pour l’adversaire', 1],
  fourchette: ['Fourchette', 'Comme KAI++ : ses menaces (sumitos et éjections) au-delà de la première ; l’opposé pour l’adversaire', 1],
  bordAdverse: ['Bord adverse', 'Comme KAI++ : chaque bille adverse au bord, en plus du Bord', 1],
  gainScore: ['Gain au score', 'Comme KAI++ : la k-ième bille éjectée à l’adversaire vaut k − 1 fois ce poids de plus (les dernières comptent davantage)', 5],
  perteScore: ['Perte au score', 'Comme KAI++ : la k-ième bille perdue coûte k − 1 fois ce poids de plus', 5],
  horsGroupe: ['Hors du groupe principal', 'Comme KAI++ : chaque bille qui ne touche pas son plus grand groupe, en moins ; l’opposé pour l’adversaire', 5],
  seuilOuverture: ['Ouverture (billes sorties)', 'Tant que les deux camps ont perdu moins de billes que ce nombre, en tout, il joue avec le centre et la compacité de l’ouverture (pour arriver en bloc au centre). 0 : pas d’ouverture', 1],
  centreOuverture: ['Centre à l’ouverture', 'Le Centre, pendant l’ouverture', 1],
  compaciteOuverture: ['Compacité à l’ouverture', 'La Compacité, pendant l’ouverture', 5],
  menaceAuTrait: ['Menace au trait', 'Au bout de sa recherche, si le camp au trait peut éjecter tout de suite, la position vaut ce poids de plus pour lui (ce que le Calme ailleurs apporte, sans chercher plus loin)', 50],
};

function lirePoidsKaiga() {
  try {
    return { ...POIDS_KAIGA_PAR_DEFAUT, ...JSON.parse(window.localStorage.getItem(CLE_POIDS_KAIGA) ?? '{}') };
  } catch {
    return { ...POIDS_KAIGA_PAR_DEFAUT };
  }
}

function ecrirePoidsKaiga(poids) {
  try {
    window.localStorage.setItem(CLE_POIDS_KAIGA, JSON.stringify(poids));
  } catch {
    // Sans stockage : ils valent jusqu'a la fermeture de la page.
  }
}

function creerBoutonPas(sens, texte, etiquette) {
  const bouton = Object.assign(document.createElement('button'), { type: 'button', className: 'bouton-pas', textContent: texte });
  bouton.setAttribute('aria-label', etiquette);
  bouton.dataset.pas = String(sens);
  return bouton;
}

// `conteneur` : #poids-kaiga ; `boutonDefaut` : #bouton-defaut-poids-kaiga.
function demarrerReglagesKaiga(conteneur, boutonDefaut) {
  if (!conteneur) return;
  const champs = {};
  for (const cle of CLES_DES_POIDS_KAIGA) {
    const [libelle, explication, pas] = LIBELLES_DES_POIDS_KAIGA[cle];
    const ligne = Object.assign(document.createElement('label'), { className: 'ligne-couleur', title: explication });
    const champ = Object.assign(document.createElement('input'), { type: 'number', className: 'nombre-reglage', step: pas });
    const moins = creerBoutonPas(-1, '−', 'Moins');
    const plus = creerBoutonPas(1, '+', 'Plus');
    const nombre = Object.assign(document.createElement('span'), { className: 'nombre-avec-boutons' });
    nombre.append(moins, champ, plus);
    ligne.append(`${libelle} `, nombre);
    conteneur.append(ligne);
    champs[cle] = { champ, ligne };
    champ.addEventListener('change', () => {
      const poids = lirePoidsKaiga();
      const valeur = Number(champ.value);
      poids[cle] = champ.value !== '' && Number.isFinite(valeur) ? valeur : POIDS_KAIGA_PAR_DEFAUT[cle];
      ecrirePoidsKaiga(poids);
      afficher();
    });
    for (const bouton of [moins, plus]) {
      // Un appui prolonge enchaine les pas, comme pour KAI++ (interface/appui-prolonge.js).
      brancherAppuiProlonge(bouton, () => {
        if (Number(bouton.dataset.pas) > 0) champ.stepUp();
        else champ.stepDown();
        champ.dispatchEvent(new Event('change'));
      });
    }
  }

  // Chaque valeur, en orange si elle differe de celle par defaut ; Défaut en orange s'il y a de quoi remettre.
  function afficher() {
    const poids = lirePoidsKaiga();
    let retouche = false;
    for (const cle of CLES_DES_POIDS_KAIGA) {
      const { champ, ligne } = champs[cle];
      champ.value = poids[cle];
      const differe = Number(poids[cle]) !== POIDS_KAIGA_PAR_DEFAUT[cle];
      ligne.classList.toggle('reglage-modifie', differe);
      retouche ||= differe;
    }
    boutonDefaut?.classList.toggle('bouton-actif', retouche);
  }

  boutonDefaut?.addEventListener('click', () => {
    ecrirePoidsKaiga({ ...POIDS_KAIGA_PAR_DEFAUT });
    afficher();
  });
  afficher();
}
