// Le TEXTE de l'Aide mis en forme a l'affichage (extrait d'interface/aide.js, regle des 200 lignes) : les noms de couleur
// ecrits dans leur couleur. Ses lignes, elles, sont ecrites une a une dans index.html : courtes, une idee chacune (saab,
// 2026-12-03 : « je préfère des lignes courtes », « que ça paraisse moins dense sinon on n'a pas envie de lire et on s'y perd »).
//
// Pas d'import ni d'export (voir moteur/plateau.js).

// Les noms de couleur de l'Aide ecrits DANS leur couleur (saab, 2026-10-01),
// au feminin et au pluriel aussi. Sauf noir et blanc, ecrits comme le reste : ce sont surtout les deux joueurs, et le cadre qu'il
// leur fallait sur le fond sombre etait bizarre (saab, 2026-12-20).
const COULEURS_DE_L_AIDE = [
  [/^(vert(e|s|es)?|greens?|verdes?)$/i, 'mot-vert'],
  [/^(oranges?|naranjas?)$/i, 'mot-orange'],
  [/^(jaunes?|yellow|amarill[oa]s?)$/i, 'mot-jaune'],
  [/^(rouges?|red|roj[oa]s?)$/i, 'mot-rouge'],
  [/^(bleu(e|s|es)?|blue|azul(es)?)$/i, 'mot-bleu'],
  [/^(gris(e|es)?|grey|gris(es)?)$/i, 'mot-gris'],
];
const MOTS_DE_COULEUR = /(\p{L}+)/gu;

function colorerLesCouleurs(conteneur) {
  const parcours = document.createTreeWalker(conteneur, NodeFilter.SHOW_TEXT);
  const textes = [];
  while (parcours.nextNode()) textes.push(parcours.currentNode);
  for (const noeud of textes) {
    const morceaux = noeud.textContent.split(MOTS_DE_COULEUR);
    if (!morceaux.some((mot) => COULEURS_DE_L_AIDE.some(([motif]) => motif.test(mot)))) continue;
    noeud.replaceWith(
      ...morceaux.map((mot) => {
        const couleur = COULEURS_DE_L_AIDE.find(([motif]) => motif.test(mot));
        if (!couleur) return document.createTextNode(mot);
        const span = document.createElement('span');
        span.className = couleur[1];
        span.textContent = mot;
        return span;
      })
    );
  }
}
