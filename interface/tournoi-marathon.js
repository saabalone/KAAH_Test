// La variante d'une ronde (saab, 2026-12-12 : « Marathon : Les participants enchaînent plusieurs manches ou plusieurs jeux
// différents ») : en tete de la ronde, repliee ; le choix est celui de la creation (interface/tournoi-variante.js), avec
// son petit plateau et son handicap. Modifiable tant que rien n'est note (moteur/tournoi-marathon.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : varianteDeLaRonde, changerLaVarianteDeLaRonde, rondeSansResultat
// (moteur/tournoi-marathon.js), proposerLesVariantes (interface/tournoi-variante.js), departChoisi
// (interface/tournoi-inscription.js), plateauDuTournoi (moteur/tournois-liste.js), echapperTournoi
// (interface/tournoi-affichage.js), estChezUnJoueur (interface/tournoi-joueurs.js) ne servent qu'a l'affichage.

// La ronde dont le choix est deplie : il le reste quand la ronde se redessine apres un choix.
let rondeDontLaVarianteEstOuverte = null;

function htmlDeLaVarianteDeLaRonde(tournoi, numeroRonde) {
  const ronde = tournoi.rondes[numeroRonde - 1];
  const { variante, depart } = varianteDeLaRonde(tournoi, numeroRonde);
  const nom = echapperTournoi(depart?.nom || variante || NOM_MARGUERITE_BELGE);
  const origine = ronde.variante ? '' : ' <span>(celle du tournoi)</span>';
  const titre = `<span>Variante de la ronde :</span> <b>${nom}</b>${origine}`;
  if (estChezUnJoueur(tournoi) || !rondeSansResultat(ronde)) return `<p class="note-reglages" title="Plus modifiable : un résultat est déjà noté dans cette ronde">${titre}</p>`;
  return `<details class="variante-de-la-ronde"${rondeDontLaVarianteEstOuverte === numeroRonde ? ' open' : ''}><summary title="Une autre variante pour cette ronde seulement (marathon) ; modifiable tant qu’aucun résultat n’est noté">${titre}</summary>
<input type="hidden" data-info="varianteDeLaRonde" value="${echapperTournoi(ronde.variante ?? '')}" data-position="${echapperTournoi(ronde.depart?.position ?? '')}" data-nom="${echapperTournoi(ronde.depart?.nom ?? '')}" />
<p class="note-reglages">Aucune : la variante du tournoi.</p></details>`;
}

// Le choix s'ajoute une fois la ronde dessinee.
function proposerLaVarianteDeLaRonde(contenu, tournoi) {
  const champ = contenu.querySelector('[data-info="varianteDeLaRonde"]');
  if (champ) proposerLesVariantes(champ, plateauDuTournoi(tournoi));
}

function brancherLaVarianteDesRondes(contenu, lireLeTournoiAffiche, ongletActif, changer) {
  contenu.addEventListener('toggle', (evenement) => {
    if (evenement.target.matches('.variante-de-la-ronde')) rondeDontLaVarianteEstOuverte = evenement.target.open ? ongletActif() : null;
  }, true); // « toggle » ne remonte pas
  contenu.addEventListener('change', (evenement) => {
    if (!evenement.target.matches('[data-info="varianteDeLaRonde"]')) return;
    const change = changerLaVarianteDeLaRonde(lireLeTournoiAffiche(), ongletActif(), { variante: evenement.target.value, ...departChoisi(evenement.target) });
    if (change) changer(change);
  });
}
