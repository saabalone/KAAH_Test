// Chercher dans l'Aide (saab, 2026-10-08 : « un champ de recherche dans Aide, si
// on veut trouver un terme ou autre ») : chaque endroit trouve est surligne, ses
// chapitres s'ouvrent, ▲ ▼ (ou Entree, Maj+Entree) passent d'un endroit a
// l'autre, l'endroit courant en orange. Sans tenir compte des accents ni des
// majuscules (« reflexion » trouve « Réflexion »). Effacer le champ enleve les
// surlignages et referme ce que la recherche avait ouvert. Selectionner un mot
// dans le texte (double-clic, ou appui long sur telephone) le cherche aussitot
// (saab : « au lieu de copier/coller »), l'endroit selectionne devenant le courant.
//
// Le glossaire (interface/aide-glossaire.js) n'est jamais fouille : il nomme tous les mots, la recherche s'y arreterait d'abord.
// Renvoie chercherDansLeSujet(mot, sujet) : le cherche partout, en commencant par `sujet`.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

const LONGUEUR_MIN_RECHERCHE_AIDE = 2;
const DELAI_RECHERCHE_AIDE_MS = 200; // attendre la fin de la frappe
const DELAI_SELECTION_AIDE_MS = 600; // laisser le temps d'ajuster la selection
const LONGUEUR_MAX_SELECTION_AIDE = 60; // au-dela, ce n'est plus un terme

// Un caractere sans accent, en minuscule — toujours de la meme longueur que
// l'original (un emoji compte pour deux), pour que les positions du texte
// simplifie soient celles du texte affiche.
function caractereSimplifie(caractere) {
  const simple = caractere.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  if (simple.length === caractere.length) return simple;
  const minuscule = caractere.toLowerCase();
  return minuscule.length === caractere.length ? minuscule : caractere;
}

const texteSimplifie = (texte) => [...texte].map(caractereSimplifie).join('');

// Les positions de `terme` dans `texte` (tous deux simplifies), sans chevauchement.
function positionsDuTerme(texte, terme) {
  const positions = [];
  for (let position = texte.indexOf(terme); position >= 0; position = texte.indexOf(terme, position + terme.length)) positions.push(position);
  return positions;
}

// `elements` : { champ, compte, precedent, suivant, corps }.
function demarrerRechercheAide(elements) {
  let trouves = []; // les <mark>, dans l'ordre du texte
  let courant = -1;
  let ouvertsParLaRecherche = [];
  let minuterie = null;
  // Grisees tant que rien n'est trouve (saab, 2026-10-28 : il les prenait pour les fleches qui replient le
  // bandeau de la version, juste au-dessus — c'est la ligne Version qui le replie).
  elements.precedent.disabled = elements.suivant.disabled = true;

  function effacer() {
    for (const mark of trouves) {
      const parent = mark.parentNode;
      mark.replaceWith(document.createTextNode(mark.textContent));
      parent.normalize();
    }
    for (const details of ouvertsParLaRecherche) details.open = false;
    trouves = [];
    ouvertsParLaRecherche = [];
    courant = -1;
  }

  // Les noeuds de texte du corps (pas ceux des <style>/<script>).
  function noeudsDeTexte() {
    const parcours = document.createTreeWalker(elements.corps, NodeFilter.SHOW_TEXT, {
      acceptNode: (noeud) => (noeud.parentElement.closest('.aide-glossaire') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    const noeuds = [];
    while (parcours.nextNode()) noeuds.push(parcours.currentNode);
    return noeuds;
  }

  // Entoure chaque occurrence de `terme` (deja simplifie) dans `noeud` d'un <mark>.
  function surligner(noeud, terme) {
    const positions = positionsDuTerme(texteSimplifie(noeud.textContent), terme);
    // De la fin vers le debut : couper le texte ne decale pas les positions restantes.
    const marks = [];
    for (const position of positions.reverse()) {
      const morceau = noeud.splitText(position);
      morceau.splitText(terme.length);
      const mark = document.createElement('mark');
      mark.className = 'aide-trouve';
      morceau.replaceWith(mark);
      mark.append(morceau);
      marks.unshift(mark);
    }
    return marks;
  }

  function ouvrirAutourDe(element) {
    for (let details = element.closest('details'); details; details = details.parentElement?.closest('details')) {
      if (!details.open) {
        // Marque lue par interface/aide.js : ce chapitre ne remonte pas en haut
        // de la boite (l'evenement toggle arrive juste apres).
        details.dataset.ouvertParRecherche = '1';
        details.open = true;
        ouvertsParLaRecherche.push(details);
      }
    }
  }

  // Apres les evenements toggle des chapitres qu'on vient d'ouvrir et leur mise
  // en page : enlever leur marque, puis amener l'endroit trouve au milieu.
  const amenerSousLesYeux = (mark) =>
    setTimeout(() => {
      for (const details of elements.corps.querySelectorAll('details[data-ouvert-par-recherche]')) delete details.dataset.ouvertParRecherche;
      mark.scrollIntoView({ block: 'center' });
    });

  function aller(rang) {
    if (trouves.length === 0) return;
    trouves[courant]?.classList.remove('aide-trouve-courant');
    courant = (rang + trouves.length) % trouves.length;
    const mark = trouves[courant];
    mark.classList.add('aide-trouve-courant');
    ouvrirAutourDe(mark);
    amenerSousLesYeux(mark);
    elements.compte.textContent = `${courant + 1} / ${trouves.length}`;
  }

  // Le rang, parmi les endroits ou `terme` sera trouve, de celui ou commence la
  // selection `plage` : les occurrences des noeuds de texte qui la precedent.
  function rangDeLaSelection(plage, terme) {
    let rang = 0;
    for (const noeud of noeudsDeTexte()) {
      const avant = noeud === plage.startContainer || plage.startContainer.compareDocumentPosition(noeud) & Node.DOCUMENT_POSITION_PRECEDING;
      if (!avant) break;
      const limite = noeud === plage.startContainer ? plage.startOffset : Infinity;
      rang += positionsDuTerme(texteSimplifie(noeud.textContent), terme).filter((position) => position < limite).length;
    }
    return rang;
  }

  function chercherLaSelection() {
    const selection = document.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) return;
    const plage = selection.getRangeAt(0);
    if (!elements.corps.contains(plage.commonAncestorContainer)) return;
    const texte = selection.toString().replace(/\s+/g, ' ').trim();
    if (texte.length < LONGUEUR_MIN_RECHERCHE_AIDE || texte.length > LONGUEUR_MAX_SELECTION_AIDE) return;
    const rang = rangDeLaSelection(plage, texteSimplifie(texte)); // avant de toucher au texte
    selection.removeAllRanges(); // sinon elle relancerait la meme recherche
    elements.champ.value = texte;
    chercher(rang);
  }

  // Seul l'endroit regarde s'ouvre (aller) : tous a la fois, l'Aide redevenait dense. `sujet` : commencer par lui.
  function chercher(rangVoulu = 0, sujet = null) {
    effacer();
    const terme = texteSimplifie(elements.champ.value.trim());
    const assez = terme.length >= LONGUEUR_MIN_RECHERCHE_AIDE;
    if (assez) trouves = noeudsDeTexte().flatMap((noeud) => surligner(noeud, terme));
    elements.compte.textContent = !assez ? '' : trouves.length === 0 ? 'rien trouvé' : `${trouves.length} trouvé${trouves.length > 1 ? 's' : ''}`;
    elements.precedent.disabled = elements.suivant.disabled = trouves.length === 0;
    elements.champ.classList.toggle('aide-mot-cherche', trouves.length > 0); // en jaune, comme l'endroit trouve
    const rang = sujet ? Math.max(0, trouves.findIndex((mark) => sujet.contains(mark))) : Math.min(rangVoulu, trouves.length - 1);
    aller(rang);
  }

  elements.champ.addEventListener('input', () => {
    clearTimeout(minuterie);
    minuterie = setTimeout(() => chercher(), DELAI_RECHERCHE_AIDE_MS);
  });
  let minuterieSelection = null;
  document.addEventListener('selectionchange', () => {
    clearTimeout(minuterieSelection);
    minuterieSelection = setTimeout(chercherLaSelection, DELAI_SELECTION_AIDE_MS);
  });
  elements.champ.addEventListener('keydown', (evenement) => {
    if (evenement.key !== 'Enter') return;
    evenement.preventDefault();
    aller(courant + (evenement.shiftKey ? -1 : 1));
  });
  elements.precedent.addEventListener('click', () => aller(courant - 1));
  elements.suivant.addEventListener('click', () => aller(courant + 1));
  elements.precedent.disabled = elements.suivant.disabled = true;

  return function chercherDansLeSujet(mot, sujet) {
    elements.champ.value = mot;
    chercher(0, sujet);
  };
}
