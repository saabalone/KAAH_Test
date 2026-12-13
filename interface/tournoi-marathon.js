// La variante d'une ronde (saab, 2026-12-12 : « Marathon : Les participants enchaînent plusieurs manches ou plusieurs jeux
// différents ») : en tete de la ronde, repliee ; le choix est celui de la creation (interface/tournoi-variante.js), avec
// son petit plateau et son handicap. Modifiable tant que rien n'est note (moteur/tournoi-marathon.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : plateauDeLaRonde, changerLaVarianteDeLaRonde, rondeSansResultat, aSaVariante
// (moteur/tournoi-marathon.js), proposerLesVariantes (interface/tournoi-variante.js), departChoisi
// (interface/tournoi-inscription.js), plateauxDuTournoi (moteur/tournois-liste.js), optionsDuPlateau
// (interface/tournoi-variantes-suivantes.js), echapperTournoi
// (interface/tournoi-affichage.js), estChezUnJoueur (interface/tournoi-joueurs.js) ne servent qu'a l'affichage.

// La ronde dont le choix est deplie : il le reste quand la ronde se redessine apres un choix.
let rondeDontLaVarianteEstOuverte = null;

// La variante d'une partie : « Grand Abalone · Marguerite Belge GA ».
const nomDeLaPartieDeLaRonde = (tournoi, numeroRonde, numeroPartie) =>
  echapperTournoi(`${plateauDeLaRonde(tournoi, numeroRonde, numeroPartie)} · ${departDeLaRonde(tournoi, numeroRonde, numeroPartie).nom}`);

// Pour chaque partie d'une rencontre : le nom de sa variante si elle la commence, sinon ''. Vide si la ronde n'en joue qu'une.
function nomsDesVariantesDesParties(tournoi, numeroRonde) {
  if (!joueToutesLesVariantes(tournoi, numeroRonde)) return [];
  const parVariante = partiesParVarianteDeLaRonde(tournoi, tournoi.rondes[numeroRonde - 1]);
  return Array.from({ length: partiesDeLaRonde(tournoi, tournoi.rondes[numeroRonde - 1]) }, (_, index) => (index % parVariante ? '' : nomDeLaPartieDeLaRonde(tournoi, numeroRonde, index + 1)));
}

function htmlDeLaVarianteDeLaRonde(tournoi, numeroRonde) {
  const ronde = tournoi.rondes[numeroRonde - 1];
  // En finale, le choix est sous « Ce tour » (interface/tournoi-finale-variantes.js).
  if (varianteDuTourModifiable(tournoi, numeroRonde)) return '';
  // Toutes a cette ronde : chacune est dite au-dessus de ses parties (interface/tournoi-affichage.js).
  if (joueToutesLesVariantes(tournoi, numeroRonde)) return '';
  const nom = echapperTournoi(departDeLaRonde(tournoi, numeroRonde).nom); // interface/tournoi-table.js
  // Un tournoi qui melange Abalone et Grand Abalone : le plateau de la ronde se dit.
  const plateau = plateauxDuTournoi(tournoi).includes(',') ? ` <span>${plateauDeLaRonde(tournoi, numeroRonde)}</span> ·` : '';
  const origine = aSaVariante(ronde) ? '' : ' <span>(celle du tournoi)</span>';
  const titre = `<span>Variante de la ronde :</span>${plateau} <b>${nom}</b>${origine}`;
  if (estChezUnJoueur(tournoi) || !rondeSansResultat(ronde)) return `<p class="note-reglages" title="Plus modifiable : un résultat est déjà noté dans cette ronde">${titre}</p>`;
  return `<details class="variante-de-la-ronde"${rondeDontLaVarianteEstOuverte === numeroRonde ? ' open' : ''}><summary title="Une autre variante pour cette ronde seulement (marathon) ; modifiable tant qu’aucun résultat n’est noté">${titre}</summary>
<label class="ligne-reglage">Plateau <select class="plateau-de-la-ronde" title="Le plateau de cette ronde : Abalone ou Grand Abalone">${optionsDuPlateau(plateauDeLaRonde(tournoi, numeroRonde))}</select></label>
<input type="hidden" data-info="varianteDeLaRonde" value="${echapperTournoi(ronde.variante ?? '')}" data-position="${echapperTournoi(ronde.depart?.position ?? '')}" data-nom="${echapperTournoi(ronde.depart?.nom ?? '')}" />
<p class="note-reglages">Aucune : la variante du tournoi.</p></details>`;
}

// Le choix s'ajoute une fois la ronde dessinee.
function proposerLaVarianteDeLaRonde(contenu, tournoi, numeroRonde) {
  const champ = contenu.querySelector('[data-info="varianteDeLaRonde"]');
  if (champ) proposerLesVariantes(champ, plateauDeLaRonde(tournoi, numeroRonde));
}

function brancherLaVarianteDesRondes(contenu, lireLeTournoiAffiche, ongletActif, changer) {
  contenu.addEventListener('toggle', (evenement) => {
    if (evenement.target.matches('.variante-de-la-ronde')) rondeDontLaVarianteEstOuverte = evenement.target.open ? ongletActif() : null;
  }, true); // « toggle » ne remonte pas
  contenu.addEventListener('change', (evenement) => {
    const zone = evenement.target.closest('.variante-de-la-ronde');
    if (!zone) return;
    const champ = zone.querySelector('[data-info="varianteDeLaRonde"]');
    const plateau = zone.querySelector('.plateau-de-la-ronde').value;
    // Une variante de l'autre plateau ne se garde pas.
    const choix = evenement.target === champ ? { plateau, variante: champ.value, ...departChoisi(champ) } : { plateau, variante: '' };
    const change = changerLaVarianteDeLaRonde(lireLeTournoiAffiche(), ongletActif(), choix);
    if (change) changer(change);
  });
}
