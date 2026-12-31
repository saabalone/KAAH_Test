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
  // Avec leur contexte : seuls, ces mots nomment aussi des boutons des boites.
  ['icône Exporter', 'bouton-exporter'],
  ['Importer (colonne de gauche)', 'bouton-importer'],
];
// Le bouton en haut de l'Aide, selon son etat (index.html, TEXTES_DU_BOUTON_DE_VERSION) : cite apres « Aide > ».
const BOUTONS_DE_L_AIDE_CITES = ['Nouvelle version', 'Installer KAAH'];
const BOUTON_DE_VERSION = 'bouton-nouvelle-version';

const dansLaLangue = (texte) => traduire(texte) ?? texte;

// Toucher un nom montre son bouton (interface/renvois-aide.js, montrerLeBoutonNomme).
function nomQuiMontre(id, classes, ...contenu) {
  const nom = Object.assign(document.createElement('span'), { className: classes, title: dansLaLangue("Montre ce bouton, sans l'actionner") });
  nom.dataset.montreBouton = id;
  nom.append(...contenu);
  return nom;
}

const dessinDUnBoutonCite = (texte, classes, id) => nomQuiMontre(id, `${classes} bouton-cite`, texte);

// Ce qu'on cherche dans le texte, et ce qu'on y met. Les boutons de la boite : seulement entre guillemets, ceux de chaque langue.
function boutonsACiter(boutonsDeLaBoite) {
  const colonne = BOUTONS_DE_LA_COLONNE_CITES.map(([nom, id]) => {
    const texte = dansLaLangue(nom);
    return { cherche: texte, dessiner: () => [nomQuiMontre(id, 'nom-cite', dessinDeLIcone(document.getElementById(id)), texte)] };
  });
  const dessinDansLAide = (texte) => dessinDUnBoutonCite(texte, 'bouton-dialogue', BOUTON_DE_VERSION);
  const aide = BOUTONS_DE_L_AIDE_CITES.map((nom) => {
    const texte = dansLaLangue(nom);
    return { cherche: `> ${texte}`, dessiner: () => ['> ', dessinDansLAide(texte)] };
  });
  // Et cite seul, plus loin (« touchez de nouveau Nouvelle version » ; saab, 2026-12-31). Pas Installer KAAH : le titre de sa question.
  const nouvelleVersion = dansLaLangue('Nouvelle version');
  const seul = { cherche: nouvelleVersion, dessiner: () => [dessinDansLAide(nouvelleVersion)] };
  const boite = boutonsDeLaBoite.flatMap((bouton) => {
    const texte = dansLaLangue(bouton.textContent);
    return [`« ${texte} »`, `«${texte}»`, `"${texte}"`].map((cherche) => ({ cherche, dessiner: () => [dessinDUnBoutonCite(texte, bouton.className, bouton.id)] }));
  });
  return [...colonne, ...aide, ...boite, seul]; // en dernier : la boite a pu le nommer entre guillemets
}

const LETTRE = /\p{L}/u;
const motEntier = (texte, rang, longueur) => !LETTRE.test(texte[rang - 1] ?? '') && !LETTRE.test(texte[rang + longueur] ?? '');

// `element` : un texte deja dans la langue choisie ; ses morceaux en couleur sont laisses tels quels.
function illustrerLesBoutonsCites(element, boutonsDeLaBoite = []) {
  for (const { cherche, dessiner } of boutonsACiter(boutonsDeLaBoite)) {
    for (const noeud of [...element.childNodes].filter((enfant) => enfant.nodeType === Node.TEXT_NODE)) {
      // Chaque fois qu'il est cite, pas seulement la premiere (saab, 2026-12-31).
      const morceaux = [];
      let depuis = 0;
      for (let rang = noeud.data.indexOf(cherche); rang >= 0; rang = noeud.data.indexOf(cherche, rang + cherche.length)) {
        if (!motEntier(noeud.data, rang, cherche.length)) continue;
        morceaux.push(noeud.data.slice(depuis, rang), ...dessiner());
        depuis = rang + cherche.length;
      }
      if (morceaux.length > 0) noeud.replaceWith(...morceaux, noeud.data.slice(depuis));
    }
  }
}

function nommeUnBouton(texte) {
  const essai = Object.assign(document.createElement('p'), { textContent: dansLaLangue(texte) });
  illustrerLesBoutonsCites(essai);
  return essai.querySelector('[data-montre-bouton]') !== null;
}

// Les notes fixes des boites, marquees data-boutons-cites (index.html).
function illustrerLesNotesDesBoites() {
  for (const note of document.querySelectorAll('[data-boutons-cites]')) {
    note.textContent = dansLaLangue(note.textContent);
    illustrerLesBoutonsCites(note);
  }
}
