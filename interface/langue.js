// La LANGUE de l'interface (saab, 2026-10-18 : version anglaise ; 2026-12-04 : « une version Espagnole », « complète de l'appli ») :
// chaque texte affiche que connait le traducteur (interface/traducteur.js) est remplace a l'affichage, au chargement puis a chaque
// changement de la page — le code du jeu reste en francais et ne voit rien (aucune decision ne lit un texte affiche). En francais,
// rien ne tourne. Changer de langue recharge la page.
//
// Laisses tels quels : ce que l'on ecrit (champs, commentaires), la Sequence, les coups,
// et le corps de l'Aide (il a sa propre table : interface/aide-traduction.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : TRADUCTION_ANGLAIS, TRADUCTION_ESPAGNOL, MESSAGES_TRADUITS (donnees/),
// creerTraducteur (interface/traducteur.js), traduireLAide (interface/aide-traduction.js) viennent de fichiers charges avant celui-ci.

const CLE_LANGUE = 'kaah-langue';
const LANGUE_PAR_DEFAUT = 'fr';
// `colonne` : celle de la langue dans MESSAGES_TRADUITS (0 : le francais).
const LANGUES = {
  fr: { nom: 'Français' },
  en: { nom: 'English', colonne: 1, dictionnaire: TRADUCTION_ANGLAIS, joueur: 'Player_', virguleDecimale: false },
  es: { nom: 'Español', colonne: 2, dictionnaire: TRADUCTION_ESPAGNOL, joueur: 'Jugador_', virguleDecimale: true },
};
const ATTRIBUTS_TRADUITS = ['title', 'placeholder', 'aria-label'];
const ZONES_SANS_TRADUCTION = 'textarea, input, [contenteditable], script, style, #arbre, #commentaires-liste, .aide-corps, .banc-coups, .message-ecrit';
const QUESTIONS_DU_NAVIGATEUR = ['alert', 'confirm', 'prompt'];

// Le traducteur de la langue choisie (demarrerLaLangue) ; en francais, jamais appele.
let traduire = () => null;

function langueChoisie() {
  try {
    const choisie = window.localStorage.getItem(CLE_LANGUE);
    return Object.hasOwn(LANGUES, choisie ?? '') ? choisie : LANGUE_PAR_DEFAUT;
  } catch {
    return LANGUE_PAR_DEFAUT;
  }
}

function changerDeLangue(langue) {
  try {
    window.localStorage.setItem(CLE_LANGUE, langue);
  } catch {
    return; // sans stockage, la langue ne survivrait pas au rechargement
  }
  window.location.reload();
}

// Ce que le code ecrit dans l'Aide au fil du temps se traduit comme le reste de la page.
const ECRIT_PAR_LE_CODE_DANS_L_AIDE = '.ou-trouver-les-fichiers, #aide-jeux-d-ajouts-a-soi, #tableau-niveaux-aide-kaiga, #tableau-temps-des-machines, #glossaire-aide > summary';
const horsTraduction = (element) => Boolean(element?.closest?.(ZONES_SANS_TRADUCTION)) && !element.closest(ECRIT_PAR_LE_CODE_DANS_L_AIDE);

function traduireUnTexte(noeud) {
  if (horsTraduction(noeud.parentElement)) return;
  const traduit = traduire(noeud.nodeValue);
  if (traduit !== null) noeud.nodeValue = traduit;
}

function traduireLesAttributs(element) {
  for (const attribut of ATTRIBUTS_TRADUITS) {
    const valeur = element.getAttribute(attribut);
    const traduit = valeur ? traduire(valeur) : null;
    if (traduit !== null) element.setAttribute(attribut, traduit);
  }
}

// Un element et tout ce qu'il contient.
function traduireUnElement(racine) {
  if (racine.nodeType === Node.TEXT_NODE) return traduireUnTexte(racine);
  if (racine.nodeType !== Node.ELEMENT_NODE) return;
  traduireLesAttributs(racine);
  for (const element of racine.querySelectorAll('[title], [placeholder], [aria-label]')) traduireLesAttributs(element);
  const parcours = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
  for (let noeud = parcours.nextNode(); noeud; noeud = parcours.nextNode()) traduireUnTexte(noeud);
}

// Un bouton par autre langue, la ou la page en demande (en haut de l'Aide, sur la question d'installation).
function montrerLesAutresLangues(actuelle) {
  for (const zone of document.querySelectorAll('[data-choix-langue]')) {
    for (const [langue, { nom }] of Object.entries(LANGUES)) {
      if (langue === actuelle) continue;
      const bouton = document.createElement('button');
      bouton.type = 'button';
      bouton.className = 'bouton-dialogue bouton-langue';
      bouton.textContent = nom;
      bouton.title = "Fra / Eng / Esp : l'interface en français, en anglais ou en espagnol (la page se recharge)";
      bouton.addEventListener('click', () => changerDeLangue(langue));
      zone.append(bouton);
    }
  }
}

// Dans une autre langue : la page tout de suite, puis tout ce qui change ensuite.
function demarrerLaLangue() {
  const langue = langueChoisie();
  document.documentElement.lang = langue;
  montrerLesAutresLangues(langue);
  if (langue === LANGUE_PAR_DEFAUT) return;
  const { dictionnaire, colonne } = LANGUES[langue];
  traduire = creerTraducteur(dictionnaire, MESSAGES_TRADUITS.map((ligne) => [ligne[0], ligne[colonne]]), LANGUES[langue]);
  // Les questions posees par le navigateur lui-meme ne sont pas dans la page.
  for (const question of QUESTIONS_DU_NAVIGATEUR) {
    const poser = window[question].bind(window);
    window[question] = (message = '', ...reste) => poser(traduire(String(message)) ?? message, ...reste);
  }
  traduireLAide(document.querySelector('#dialogue-aide .aide-corps'), langue);
  traduireUnElement(document.body);
  new MutationObserver((changements) => {
    for (const changement of changements) {
      if (changement.type === 'characterData') traduireUnTexte(changement.target);
      else if (changement.type === 'attributes') traduireLesAttributs(changement.target);
      else changement.addedNodes.forEach(traduireUnElement);
    }
    // Les cadres de « Tour n » et d'ANNULER se mesurent sur leur texte (rendu/ligne-joueur.js) : il vient peut-etre de changer.
    document.querySelectorAll('.nom-joueur').forEach(disposerLigneNom);
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRIBUTS_TRADUITS });
}
