// Le nom d'un joueur sur sa ligne (rendu/ligne-joueur.js) : traduit, en couleurs pour une machine, et raccourci quand la ligne
// entiere (« Gagné Options », ANNULER) sortirait de l'ecran (saab, 2026-12-13 : « nom long tu caches la fin »). Le nom entier reste
// dans groupe.dataset.nom, dans l'infobulle du cadre et dans la boite du nom.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : creerElementSVG (rendu/plateau-svg.js), morceauxQuiTiennent
// (moteur/nom-raccourci.js), traduire (interface/langue.js, seulement a l'appel) viennent d'autres fichiers.

// Le nom d'une machine en morceaux colores (interface/nom-machine-couleurs.js) :
// [{ texte, couleur }], couleur 'defaut' (marron), 'modifie', 'dernier', 'ancien'
// (moteur/couleurs-profil-ia.js) ou null ; [] pour un humain. Retenus sur le groupe :
// un nom change ensuite (afficherNomJoueur) les garde, s'il est toujours le leur.
function colorerLeNom(svg, camp, morceaux) {
  const groupe = svg.querySelector(`#nom-${camp}`);
  groupe.dataset.morceauxColores = JSON.stringify(morceaux);
  disposerLigneNom(groupe);
}

// Un nom tape a la main (pas celui des morceaux) reste sans couleur.
function morceauxDuNomAffiche(groupe) {
  const { nom, morceauxColores = '[]' } = groupe.dataset;
  const morceaux = JSON.parse(morceauxColores);
  return nom !== '' && morceaux.map(({ texte }) => texte).join('') === nom ? morceaux : [{ texte: traduire(nom) ?? nom, couleur: null }];
}

// Un <tspan> par morceau colore : meme police, donc meme largeur.
function ecrireLeNom(groupe, morceaux) {
  groupe.querySelector('.nom-texte').replaceChildren(...morceaux.map(({ texte, couleur }) => {
    if (!couleur) return texte;
    const colore = creerElementSVG('tspan', { class: `nom-style-${couleur}` });
    colore.textContent = texte;
    return colore;
  }));
}

// Raccourcit le nom de `trop` de chaque cote (il est centre).
function raccourcirLeNom(groupe, morceaux, trop) {
  const texte = groupe.querySelector('.nom-texte');
  const place = texte.getComputedTextLength() - trop * 2;
  ecrireLeNom(groupe, morceauxQuiTiennent(morceaux, (courts) => {
    ecrireLeNom(groupe, courts);
    return texte.getComputedTextLength() <= place;
  }));
}

// Le nom entier au survol, ou d'un appui long (interface/infobulle-tactile.js), seulement quand il est raccourci.
function poserLInfobulleDuNom(groupe, nom) {
  const fond = groupe.querySelector('.nom-fond');
  fond.replaceChildren();
  if (nom === null) return;
  const titre = creerElementSVG('title', {});
  titre.textContent = nom;
  fond.appendChild(titre);
}

// Ce qui depasse de la ligne entiere, du cote ou elle depasse le plus : entre le cadre de l'evaluation, a gauche, et le bord du
// plateau, a droite. `retournee` : celle du haut en face-a-face, dont la gauche est la droite de l'ecran.
function depassementDeLaLigne(groupe, { xGauche, xDroite }, retournee) {
  const svg = groupe.ownerSVGElement;
  const vue = svg.viewBox.baseVal;
  const evaluation = svg.querySelector(`.cadre-evaluation-${groupe.dataset.camp} .cadre-evaluation-fond`);
  const placeAGauche = evaluation ? -(Number(evaluation.getAttribute('x')) + Number(evaluation.getAttribute('width'))) : -vue.x;
  const placeADroite = vue.x + vue.width;
  return retournee ? Math.max(xDroite - placeAGauche, -xGauche - placeADroite) : Math.max(-xGauche - placeAGauche, xDroite - placeADroite);
}
