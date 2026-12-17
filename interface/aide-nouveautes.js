// Ce qui a CHANGE dans l'Aide (saab, 2026-12-10 : « Comme Aide s'affiche à chaque version ce serait bien d'ouvrir ce qui a
// changé dans Aide avec les rubriques et sous rubrique en orange, elles restent orange tant qu'on ne les a pas fermé ») :
// chaque rubrique (<details>) a une empreinte de son texte a elle (sans ses sous-rubriques), relevee en francais avant la
// traduction (interface/langue.js) : la langue choisie ne change rien. L'appareil retient l'empreinte de chaque rubrique
// telle qu'on l'a vue ; une rubrique dont le texte differe (ou nouvelle) est en orange, et ses parents aussi tant qu'une
// rubrique orange reste dedans. La fermer retient son texte : elle quitte l'orange. Tout reste ferme : l'orange dit quoi
// ouvrir. La toute premiere fois, l'appareil part de l'Aide qu'il a sous les yeux : rien en orange (saab, 2026-12-17 : un
// nouveau testeur voyait 81 rubriques en orange, tout ce qui avait change depuis la v68, sans rien lui apprendre).
// donnees/aide-empreintes-de-reference.js (l'Aide de la v68) ne sert plus qu'aux appareils deja installes, pour une cle
// qu'ils n'ont pas retenue (ci-dessous).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : EMPREINTES_AIDE_DE_REFERENCE (donnees/aide-empreintes-de-reference.js)
// vient d'un fichier charge avant celui-ci.

// « -lues » : la premiere cle (v68.12) avait retenu l'Aide telle quelle, sans reference ; une cle neuve fait repartir chaque
// appareil de la reference.
const CLE_AIDE_EMPREINTES = 'kaah-aide-empreintes-lues';
const ANCIENNE_CLE_AIDE_EMPREINTES = 'kaah-aide-empreintes';

// Relevees une fois, avant la traduction : chaque <details> du corps -> { cle, empreinte }.
let empreintesDeLAide = new Map();

// Une empreinte courte d'un texte (djb2) : deux textes differents n'ont presque jamais la meme.
function empreinteDuTexte(texte) {
  let empreinte = 5381;
  for (let rang = 0; rang < texte.length; rang += 1) empreinte = ((empreinte * 33) ^ texte.charCodeAt(rang)) >>> 0;
  return empreinte.toString(36);
}

// Le GLOSSAIRE est l'exception (saab, 2026-12-10 : « on le laisse fermé mais en orange avec sa ligne "saab style" aussi en
// orange qd on l'ouvre ») : chaque mot (une ligne <p>) a son empreinte ; seule la ligne changee est en orange.
const estUneLigneDuGlossaire = (element) => element.tagName === 'P';

// Le texte d'une rubrique a elle : sans ses sous-rubriques (ni les lignes du glossaire), sans commentaires ni espaces en trop.
function texteDeLaRubrique(rubrique) {
  const copie = rubrique.cloneNode(true);
  for (const sousRubrique of copie.querySelectorAll('details')) sousRubrique.remove();
  if (rubrique.classList.contains('aide-glossaire')) for (const ligne of copie.querySelectorAll('p')) ligne.remove();
  return texteNettoye(copie);
}

const texteNettoye = (element) => element.innerHTML.replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').trim();

// La cle d'une rubrique : les titres de ses parents et le sien ; d'une ligne du glossaire : « Glossaire > » et son mot. Le
// meme titre deux fois : son rang en plus.
function releverLesEmpreintesDeLAide(corps) {
  empreintesDeLAide = new Map();
  const dejaVues = new Set();
  const retenir = (element, titres, texte) => {
    let cle = titres.join(' > ');
    for (let rang = 2; dejaVues.has(cle); rang += 1) cle = `${titres.join(' > ')} #${rang}`;
    dejaVues.add(cle);
    empreintesDeLAide.set(element, { cle, empreinte: empreinteDuTexte(texte) });
  };
  for (const rubrique of corps.querySelectorAll('details')) {
    const titres = [];
    for (let parent = rubrique; parent && parent !== corps; parent = parent.parentElement.closest('details')) {
      titres.unshift(parent.querySelector(':scope > summary')?.textContent.replace(/\s+/g, ' ').trim() ?? '');
    }
    retenir(rubrique, titres, texteDeLaRubrique(rubrique));
    if (!rubrique.classList.contains('aide-glossaire')) continue;
    for (const ligne of rubrique.querySelectorAll('p')) {
      const mot = (ligne.querySelector('button') ?? ligne).textContent.replace(/\s+/g, ' ').trim();
      retenir(ligne, [...titres, mot], texteNettoye(ligne));
    }
  }
}

// Les empreintes relevees, { cle: empreinte } : ce que donnees/aide-empreintes-de-reference.js garde d'une version publiee.
function empreintesEnObjet() {
  return Object.fromEntries([...empreintesDeLAide.values()].map(({ cle, empreinte }) => [cle, empreinte]));
}

function lireLesEmpreintesVues() {
  try {
    window.localStorage.removeItem(ANCIENNE_CLE_AIDE_EMPREINTES);
    return JSON.parse(window.localStorage.getItem(CLE_AIDE_EMPREINTES) ?? 'null');
  } catch {
    return null;
  }
}

function retenirLesEmpreintesVues(vues) {
  try {
    window.localStorage.setItem(CLE_AIDE_EMPREINTES, JSON.stringify(vues));
  } catch {}
}

// Colore ce qui a change. Rien ne s'ouvre tout seul (saab, 2026-12-10 : « on peut tout laisser fermer et le orange indique
// ce qu'on doit ouvrir »).
function marquerLesNouveautesDeLAide() {
  let vues = lireLesEmpreintesVues();
  if (!vues) {
    vues = empreintesEnObjet();
    retenirLesEmpreintesVues(vues);
  }
  // Une cle que l'appareil n'a pas retenue se compare a la reference (saab, 2026-12-10 : passe par v68.13, qui ne retenait pas
  // les lignes du glossaire, il les voyait toutes en orange) ; absente des deux : nouvelle.
  const changee = (element) => {
    const { cle, empreinte } = empreintesDeLAide.get(element);
    return (vues[cle] ?? EMPREINTES_AIDE_DE_REFERENCE[cle]) !== empreinte;
  };
  const elements = [...empreintesDeLAide.keys()];
  const rubriques = elements.filter((element) => !estUneLigneDuGlossaire(element));
  function colorer() {
    for (const element of elements) element.classList.remove('aide-nouveau', 'aide-nouveau-ligne');
    for (const element of elements.filter(changee)) {
      if (estUneLigneDuGlossaire(element)) element.classList.add('aide-nouveau-ligne');
      for (let parent = element.closest('details'); parent; parent = parent.parentElement.closest('details')) {
        if (empreintesDeLAide.has(parent)) parent.classList.add('aide-nouveau');
      }
    }
  }
  // Fermer une rubrique retient son texte, et celui de ses lignes (le glossaire).
  function retenirLaRubrique(rubrique) {
    const lues = elements.filter((element) => (element === rubrique || (estUneLigneDuGlossaire(element) && element.closest('details') === rubrique)) && changee(element));
    if (lues.length === 0) return;
    for (const element of lues) {
      const { cle, empreinte } = empreintesDeLAide.get(element);
      vues[cle] = empreinte;
    }
    retenirLesEmpreintesVues(vues);
    colorer();
  }
  for (const rubrique of rubriques) {
    rubrique.addEventListener('toggle', () => {
      if (!rubrique.open) retenirLaRubrique(rubrique);
    });
  }
  // Le glossaire reste ouvert quand on touche un de ses mots, et fermer l'Aide ne le ferme pas : ses lignes restaient orange
  // (saab, 2026-12-10 : « KAAH et KAAWA reste en orange une fois vu »). Fermer l'Aide, glossaire ouvert, vaut le fermer.
  // L'attribut open de la boite, et non l'evenement 'close', qui ne se declenche pas toujours (interface/corbeille.js).
  const glossaire = rubriques.find((rubrique) => rubrique.classList.contains('aide-glossaire'));
  const boite = glossaire?.closest('dialog');
  if (boite) {
    new MutationObserver(() => {
      if (!boite.open && glossaire.open) retenirLaRubrique(glossaire);
    }).observe(boite, { attributes: true, attributeFilter: ['open'] });
  }
  colorer();
}
