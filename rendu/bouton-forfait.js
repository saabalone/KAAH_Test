// Forfait (saab, 2026-12-11 : « Il faut aussi proposer Forfait dans une partie de tournoi », « avec confirmation »,
// « à la place de champ Evaluation qui ne servent pas en tournoi ») : le meme cadre que l'evaluation de chaque camp
// (rendu/evaluation.js), cachee en tournoi. Visible seulement en tournoi et avant le 1er coup (styles.css,
// body.mode-tournoi.partie-sans-coup). Le bouton du joueur absent : il perd (interface/abandon-nulle.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : creerElementSVG (rendu/plateau-svg.js), RAYON_PISTE
// (rendu/ejections.js) viennent de fichiers charges avant.

// `cadre` : { x, y, largeur, hauteur }, celui de l'evaluation du camp.
function dessinerBoutonForfait(svg, camp, cadre, enHaut) {
  const groupe = creerElementSVG('g', { class: `bouton-forfait-joueur${enHaut ? ' bouton-forfait-en-haut' : ''}`, role: 'button' });
  groupe.dataset.camp = camp;
  const centre = { x: cadre.x + cadre.largeur / 2, y: cadre.y + cadre.hauteur / 2 };
  const texte = creerElementSVG('text', { class: 'bouton-forfait-joueur-texte', x: centre.x, y: centre.y, 'text-anchor': 'middle', 'dominant-baseline': 'middle' });
  texte.textContent = 'FORFAIT';
  // En face-a-face, celui du haut se lit depuis le haut (styles.css), comme l'evaluation.
  texte.style.transformOrigin = `${centre.x}px ${centre.y}px`;
  groupe.append(creerElementSVG('rect', { class: 'bouton-forfait-joueur-fond', x: cadre.x, y: cadre.y, width: cadre.largeur, height: cadre.hauteur, rx: RAYON_PISTE * 0.4 }), texte);
  svg.appendChild(groupe);
}
