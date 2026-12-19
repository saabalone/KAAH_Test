// Le nom d'un joueur sur sa ligne (rendu/ligne-joueur.js) : traduit, en couleurs pour une machine, et raccourci quand la ligne
// entiere (« Gagné Options », ANNULER) sortirait de l'ecran (saab, 2026-12-13 : « nom long tu caches la fin »). Le nom entier reste
// dans groupe.dataset.nom, dans l'infobulle du cadre et dans la boite du nom.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : creerElementSVG (rendu/plateau-svg.js), ECART_TOUR_NOM (rendu/ligne-joueur.js), morceauxQuiTiennent
// et morceauxLimites (moteur/nom-raccourci.js), LONGUEUR_MAX_DU_NOM_DE_JOUEUR (moteur/tournoi-inscription.js), traduire (interface/langue.js, seulement a l'appel) viennent d'autres fichiers.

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

// Ce qui s'ecrit sur la ligne : le nom d'une machine y est limite comme celui d'un joueur (saab, 2026-12-19 : trop long, il
// poussait ANNULER sous la pendule couchee ; « ce n'est pas grave de tronquer la fin, on voit le niveau au début »).
function morceauxSurLaLigne(groupe, morceaux) {
  return groupe.classList.contains('nom-machine') ? morceauxLimites(morceaux, LONGUEUR_MAX_DU_NOM_DE_JOUEUR) : morceaux;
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

// Raccourcit le nom de la longueur `trop`.
function raccourcirLeNom(groupe, morceaux, trop) {
  const texte = groupe.querySelector('.nom-texte');
  const place = texte.getComputedTextLength() - trop;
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

// Ce qui depasse de la ligne entiere, de chaque cote (negatif : la place qui reste) : entre le cadre de l'evaluation, a gauche,
// et le bord du plateau, ou la pendule couchee du camp, a droite. `retournee` : celle du haut en face-a-face, dont la gauche est
// la droite de l'ecran.
function depassementsDeLaLigne(groupe, { xGauche, xDroite }, retournee) {
  const svg = groupe.ownerSVGElement;
  const vue = svg.viewBox.baseVal;
  const evaluation = svg.querySelector(`.cadre-evaluation-${groupe.dataset.camp} .cadre-evaluation-fond`);
  const placeAGauche = evaluation ? -(Number(evaluation.getAttribute('x')) + Number(evaluation.getAttribute('width'))) : -vue.x;
  const pendule = pendulesCoucheesSur(svg) ? svg.querySelector(`.cadre-pendule-${groupe.dataset.camp}`) : null;
  const placeADroite = pendule ? Number(pendule.getAttribute('x')) - ECART_TOUR_NOM : vue.x + vue.width;
  return retournee
    ? { aGauche: -xGauche - placeADroite, aDroite: xDroite - placeAGauche }
    : { aGauche: -xGauche - placeAGauche, aDroite: xDroite - placeADroite };
}

const pendulesCoucheesSur = (svg) => svg?.dataset.pendulesHorizontales === 'oui';

// Pendules debout, le nom reste centre : ce qui depasse du pire cote est enleve des deux. Couchees, la ligne glisse d'abord vers
// la place libre (saab, 2026-12-19 : la pendule cachait ANNULER) : seul manque ce qui depasse des deux cotes ensemble.
function longueurEnTrop(groupe, { aGauche, aDroite }) {
  return pendulesCoucheesSur(groupe.ownerSVGElement) ? aGauche + aDroite : Math.max(aGauche, aDroite) * 2;
}

function glissementDeLaLigne(groupe, { aGauche, aDroite }) {
  if (!pendulesCoucheesSur(groupe.ownerSVGElement)) return 0;
  return aDroite > 0 ? -aDroite : Math.max(0, aGauche);
}
