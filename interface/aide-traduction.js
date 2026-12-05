// L'AIDE dans une autre langue (saab, 2026-12-04 : « Aide en English n'est pas traduit ») : chaque ligne, telle qu'elle est ecrite
// dans index.html, est remplacee par celle de donnees/aide-traduite.js, avant que l'Aide se prepare (icones, couleurs, numeros des
// chapitres). Une ligne absente reste en francais (tests/aide-traduite.test.js le dirait).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : AIDE_TRADUITE (donnees/aide-traduite.js) vient d'un fichier charge avant celui-ci.

// La colonne de chaque langue dans AIDE_TRADUITE ; la premiere (0) est le francais.
const COLONNE_DE_LA_LANGUE = { en: 1, es: 2 };
const TEXTES_DE_L_AIDE = 'summary, p, td, th';

// Les lignes d'un texte de l'Aide, sans ses commentaires ni les retours a la ligne du fichier.
function lignesDeLAide(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/&#xFE0E;/g, '\uFE0E')
    .split(/<br\s*\/?>/)
    .map((ligne) => ligne.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

function traduireLAide(corps, langue) {
  const colonne = COLONNE_DE_LA_LANGUE[langue];
  const traductions = new Map(AIDE_TRADUITE.map((ligne) => [ligne[0], ligne[colonne]]));
  for (const element of corps.querySelectorAll(TEXTES_DE_L_AIDE)) {
    element.innerHTML = lignesDeLAide(element.innerHTML).map((ligne) => traductions.get(ligne) ?? ligne).join('<br>');
  }
  // Le glossaire est range de A a Z : pas le meme ordre d'une langue a l'autre.
  const glossaire = corps.querySelector('.aide-glossaire');
  const mots = [...glossaire.querySelectorAll('p')];
  glossaire.append(...mots.sort((un, autre) => un.textContent.localeCompare(autre.textContent, langue)));
}
