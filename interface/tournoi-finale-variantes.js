// Les variantes d'un tour de finale (moteur/tournoi-finale-variantes.js), choisies d'avance dans le formulaire ou en tete du tour :
// une, ou plusieurs dans le meme match ; et les SERIES de variantes gardees sous un nom, comme celles de PZL
// (interface/tournoi-series-pzl.js) — saab, 2026-12-13 : « pour la finale je peux aussi préparer des paquets variantes? ».
//
// Pas d'import ni d'export (voir moteur/plateau.js) : serieDeVariantesAffichee, sansLeTournoiPrepare (moteur/tournois-prepares.js),
// changerLesVariantesDuTour, variantesDuTour, vainqueurDuMatch, rondeSansResultat, plateauDuTournoi (moteur/),
// htmlDeLaVarianteSuivante, lireLesVariantesSuivantes (interface/tournoi-variantes-suivantes.js), proposerLesVariantes
// (interface/tournoi-variante.js), optionsDesSeries, htmlDuNomDeLaSerie, garderSousUnNom (interface/tournoi-series-pzl.js),
// lireStockageEntrainement, ecrireStockageEntrainement (interface/entrainement-partie.js), departDeLaRonde
// (interface/tournoi-table.js), estChezUnJoueur (interface/tournoi-joueurs.js), echapperTournoi (interface/tournoi-affichage.js)
// viennent de fichiers charges avant, ou ne servent qu'a l'appel.

const CLE_SERIES_DE_VARIANTES = 'kaah-series-variantes';
const lireLesSeriesDeVariantes = () => lireStockageEntrainement(CLE_SERIES_DE_VARIANTES, []);
const garderLesSeriesDeVariantes = (series) => ecrireStockageEntrainement(CLE_SERIES_DE_VARIANTES, series);

// La zone se remplit une fois posee dans la page : montrerLesVariantesDuTour.
const HTML_DES_VARIANTES_DU_TOUR = '<div class="variantes-du-tour"></div>';

const varianteDuTourModifiable = (tournoi, numeroRonde) => {
  const ronde = tournoi.rondes[numeroRonde - 1];
  return Boolean(ronde?.finale) && !ronde.pzl && rondeSansResultat(ronde) && !estChezUnJoueur(tournoi);
};

const NOTES_DES_VARIANTES_DU_TOUR = {
  aucune: ['Aucune variante choisie : celle du tournoi.'],
  une: ['Une seule variante : le match se joue en « gagner dans chaque camp ».'],
  plusieurs: ['Toutes ces variantes se jouent dans le match : 2 parties chacune, une fois Noir, une fois Blanc.', 'Passe celui qui gagne le plus de parties ; à égalité, le départage du Classement, puis le mieux classé.'],
};
const notesDesVariantesDuTour = (nombre) => NOTES_DES_VARIANTES_DU_TOUR[nombre > 1 ? 'plusieurs' : nombre ? 'une' : 'aucune'].map((note) => `<p class="note-reglages">${note}</p>`).join('');

// `zone` : celle du tour ; `liste` : ses variantes ; `plateauDuDebut` : celui de la premiere qu'on ajoute ; `choisir(liste)` : elles
// changent, et le tour se redessine ; `confirmer(question, oui, mot)`.
function montrerLesVariantesDuTour(zone, liste, plateauDuDebut, choisir, confirmer) {
  if (!zone) return;
  const series = lireLesSeriesDeVariantes();
  const affichee = serieDeVariantesAffichee(series, liste);
  const prefixe = `variante-du-tour-${zone.closest('[id]').id}`;
  zone.innerHTML = `<label class="ligne-reglage" title="Met dans ce tour une série que vous avez gardée : ses variantes remplacent celles du tour">Série préparée <select class="choix-serie-variantes"${series.length ? '' : ' disabled'}>${optionsDesSeries(series, affichee, ({ variantes }) => variantes.length)}</select></label>
${liste.map((choix, index) => htmlDeLaVarianteSuivante(choix, index, prefixe, 1)).join('')}
<button class="bouton-dialogue ajouter-variante-du-tour" type="button" title="Une variante pour ce tour, à l’Abalone ou au Grand Abalone ; plusieurs : toutes dans le même match">Ajouter une variante</button>
${notesDesVariantesDuTour(liste.length)}
${liste.length ? htmlDuNomDeLaSerie(affichee, 'serie-variantes', 'Garde ces variantes sous ce nom, pour les mettre plus tard dans n’importe quel tour de finale', 'Supprime cette série préparée ; les variantes de ce tour restent') : ''}`;
  zone.querySelectorAll('.variante-suivante').forEach((ligne, index) => proposerLesVariantes(ligne.querySelector('.champ-variante-suivante'), liste[index].plateau));

  const garder = (nouvelles) => {
    garderLesSeriesDeVariantes(nouvelles);
    choisir(liste); // les memes variantes : seule la liste des series est a redessiner
  };
  zone.onclick = (evenement) => {
    const touche = (classe) => evenement.target.closest(classe);
    if (touche('.ajouter-variante-du-tour')) choisir([...liste, { plateau: liste.at(-1)?.plateau ?? plateauDuDebut, variante: '' }]);
    if (touche('.enlever-variante-suivante')) {
      const rang = [...zone.querySelectorAll('.enlever-variante-suivante')].indexOf(touche('.enlever-variante-suivante'));
      choisir(liste.filter((_, index) => index !== rang));
    }
    if (touche('.supprimer-serie-variantes')) confirmer(`Supprimer la série préparée « ${affichee.nom} » ?`, () => garder(sansLeTournoiPrepare(series, affichee.nom)), 'Supprimer');
    if (touche('.garder-serie-variantes')) garderSousUnNom(zone.querySelector('.nom-serie-variantes'), series, { variantes: liste }, (ancienne) => Boolean(serieDeVariantesAffichee([ancienne], liste)), garder, confirmer);
  };
  zone.onchange = (evenement) => {
    evenement.stopPropagation(); // pas un champ du tournoi (interface/tournoi.js)
    const champ = evenement.target;
    if (champ.matches('.nom-serie-variantes')) return;
    if (champ.matches('.choix-serie-variantes')) {
      const serie = series.find(({ nom }) => nom === champ.value);
      if (serie) choisir(serie.variantes);
      return;
    }
    // Une variante de l'autre plateau ne se garde pas, ni son handicap.
    const rangDuPlateau = [...zone.querySelectorAll('.plateau-variante-suivante')].indexOf(champ);
    choisir(lireLesVariantesSuivantes(zone).map((choix, index) => (index === rangDuPlateau ? { plateau: choix.plateau, variante: '' } : choix)));
  };
}

// En tete d'un tour deja apparie, replie : sur telephone, les tables seraient trop bas. `changer(tournoi)`.
let tourDontLesVariantesSontOuvertes = null; // le reste quand le tour se redessine
function montrerLesVariantesDuTourAffiche(contenu, tournoi, numeroRonde, changer, confirmer) {
  if (!varianteDuTourModifiable(tournoi, numeroRonde)) return;
  const liste = variantesDuTour(tournoi.rondes[numeroRonde - 1]);
  const zone = contenu.querySelector('.variantes-du-tour');
  const pli = document.createElement('details');
  pli.className = 'variante-de-la-ronde';
  pli.open = tourDontLesVariantesSontOuvertes === numeroRonde;
  pli.innerHTML = `<summary title="Une ou plusieurs variantes pour ce tour ; modifiable tant qu’aucun résultat n’est noté"><span>${liste.length > 1 ? 'Variantes du tour :' : 'Variante du tour :'}</span> <b>${echapperTournoi(liste.length ? texteDesVariantesPrevues(liste) : departDeLaRonde(tournoi, numeroRonde).nom)}</b>${liste.length ? '' : ' <span>(celle du tournoi)</span>'}</summary>`;
  pli.addEventListener('toggle', () => (tourDontLesVariantesSontOuvertes = pli.open ? numeroRonde : null));
  zone.replaceWith(pli);
  pli.append(zone);
  montrerLesVariantesDuTour(zone, liste, plateauDuTournoi(tournoi), (liste) => changer(changerLesVariantesDuTour(tournoi, numeroRonde, liste)), confirmer);
}

// A la place du format (interface/tournoi-format.js) quand le match joue plusieurs variantes : la regle, et les qualifies.
function htmlDuMatchEnVariantes(tournoi, numeroRonde) {
  const ronde = tournoi.rondes[numeroRonde - 1];
  const qualifies = ronde.rencontres.map((rencontre, index) => [vainqueurDuMatch(tournoi, ronde, rencontre), index + 1]).filter(([nom]) => nom);
  const regle = varianteDuTourModifiable(tournoi, numeroRonde) ? '' : notesDesVariantesDuTour(ronde.suite.length); // sinon deja dite sous le choix
  return `${regle}${qualifies.length ? `<p class="note-reglages">${qualifies.map(([nom, table]) => `Table ${table} : ${echapperTournoi(nom)} se qualifie.<br>`).join('')}</p>` : ''}`;
}

// Pour le recapitulatif : « Abalone · Marguerite Belge, Grand Abalone · ... ».
const texteDesVariantesPrevues = (liste) => liste.map(({ plateau, variante, depart }) => `${plateau} · ${depart?.nom || variante || NOM_MARGUERITE_BELGE}`).join(', ');
