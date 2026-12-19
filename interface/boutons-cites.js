// Les boutons NOMMES dans un texte de KAAH (saab, 2026-12-19 : « mets « Plus tard » comme son btn, et ajoute l'icone de Aide ;
// vérifie que d'autres btn nommés ont bien leur icone ») : devant un bouton de la colonne, son icone ; un bouton de la boite
// elle-meme, ou celui de la version en haut de l'Aide, est dessine comme un bouton. L'Aide, elle, marque ses noms dans son
// texte (data-icone, interface/aide.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : dessinDeLIcone (interface/choix-icones.js), traduire (interface/langue.js).

const BOUTONS_DE_LA_COLONNE_CITES = [
  ['Mes parties', 'bouton-mes-parties'],
  ['Nouvelle partie', 'bouton-nouvelle-partie'],
  ['Réglages', 'bouton-reglages'],
  ['Conseils', 'bouton-conseils'],
  ['Menaces', 'bouton-menaces'],
  ['Face-à-face', 'bouton-face-a-face'],
  ['Aide', 'bouton-aide'],
];
// Le bouton en haut de l'Aide, selon son etat (index.html, TEXTES_DU_BOUTON_DE_VERSION) : cite apres « Aide > ».
const BOUTONS_DE_L_AIDE_CITES = ['Nouvelle version', 'Installer KAAH'];

const dansLaLangue = (texte) => traduire(texte) ?? texte;

function dessinDUnBoutonCite(texte, classes) {
  return Object.assign(document.createElement('span'), { className: `${classes} bouton-cite`, textContent: texte });
}

// Ce qu'on cherche dans le texte, et ce qu'on y met. Les boutons de la boite : seulement entre guillemets, ceux de chaque langue.
function boutonsACiter(boutonsDeLaBoite) {
  const colonne = BOUTONS_DE_LA_COLONNE_CITES.map(([nom, id]) => {
    const texte = dansLaLangue(nom);
    return { cherche: texte, dessiner: () => [dessinDeLIcone(document.getElementById(id)), texte] };
  });
  const aide = BOUTONS_DE_L_AIDE_CITES.map((nom) => {
    const texte = dansLaLangue(nom);
    return { cherche: `> ${texte}`, dessiner: () => ['> ', dessinDUnBoutonCite(texte, 'bouton-dialogue')] };
  });
  const boite = boutonsDeLaBoite.flatMap((bouton) => {
    const texte = dansLaLangue(bouton.textContent);
    return [`« ${texte} »`, `«${texte}»`, `"${texte}"`].map((cherche) => ({ cherche, dessiner: () => [dessinDUnBoutonCite(texte, bouton.className)] }));
  });
  return [...colonne, ...aide, ...boite];
}

const LETTRE = /\p{L}/u;
const motEntier = (texte, rang, longueur) => !LETTRE.test(texte[rang - 1] ?? '') && !LETTRE.test(texte[rang + longueur] ?? '');

// `element` : un texte deja dans la langue choisie ; ses morceaux en couleur sont laisses tels quels.
function illustrerLesBoutonsCites(element, boutonsDeLaBoite = []) {
  for (const { cherche, dessiner } of boutonsACiter(boutonsDeLaBoite)) {
    for (const noeud of [...element.childNodes].filter((enfant) => enfant.nodeType === Node.TEXT_NODE)) {
      const rang = noeud.data.indexOf(cherche);
      if (rang < 0 || !motEntier(noeud.data, rang, cherche.length)) continue;
      noeud.replaceWith(noeud.data.slice(0, rang), ...dessiner(), noeud.data.slice(rang + cherche.length));
    }
  }
}

// Les notes fixes des boites, marquees data-boutons-cites (index.html).
function illustrerLesNotesDesBoites() {
  for (const note of document.querySelectorAll('[data-boutons-cites]')) {
    note.textContent = dansLaLangue(note.textContent);
    illustrerLesBoutonsCites(note);
  }
}
