// Les series de PZL PREPAREES (saab, 2026-12-13 : « comment préparer des fins de tournoi que je choisi de mettre en cours de
// tournoi ? Par ex. avoir préparé des paquets de PZL ») : gardees sous un nom, puis reprises d'un choix, dans le formulaire ou en
// tete d'un tour deja commence. Elles passent a un autre appareil avec les tournois prepares (interface/tournois-prepares.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : rangerUnTournoiPrepare, sansLeTournoiPrepare, serieDePzlAffichee
// (moteur/tournois-prepares.js), nomSansAccentNiCasse (moteur/tournoi-suisse.js), lireStockageEntrainement,
// ecrireStockageEntrainement (interface/entrainement-partie.js), echapperTournoi (interface/tournoi-affichage.js) viennent de
// fichiers charges avant, ou ne servent qu'a l'appel.

const CLE_SERIES_DE_PZL = 'kaah-series-pzl';
const lireLesSeriesDePzl = () => lireStockageEntrainement(CLE_SERIES_DE_PZL, []);
const garderLesSeriesDePzl = (series) => ecrireStockageEntrainement(CLE_SERIES_DE_PZL, series);

// Les memes choix pour les series de variantes (interface/tournoi-finale-variantes.js). `nombre(serie)` : ce qu'elle contient.
const optionsDesSeries = (series, affichee, nombre) =>
  `<option value="">${series.length ? '— Choisir —' : '— Aucune —'}</option>${series.map((serie) => `<option value="${echapperTournoi(serie.nom)}"${serie.nom === affichee?.nom ? ' selected' : ''}>${echapperTournoi(serie.nom)} (${nombre(serie)})</option>`).join('')}`;

// Donner un nom a ce qui est choisi, ou supprimer la serie affichee ; `genre` : la fin des classes (serie-pzl, serie-variantes).
const htmlDuNomDeLaSerie = (affichee, genre, titreGarder, titreSupprimer) =>
  `<div class="garder-une-serie"><input class="nom-serie nom-${genre}" type="text" maxlength="40" autocomplete="off" placeholder="Nom de la série" title="Pour retrouver cette série dans « Série préparée », même en cours de tournoi ; le même nom remplace l’ancienne" value="${echapperTournoi(affichee?.nom ?? '')}" />
<button class="bouton-dialogue garder-${genre}" type="button" title="${titreGarder}">Garder la série</button>${affichee ? `<button class="bouton-dialogue bouton-danger supprimer-${genre}" type="button" title="${titreSupprimer}">Supprimer</button>` : ''}</div>`;

// `champ` : le nom tape ; `contenu` : celui de la serie ; `pareille(ancienne)` : deja le meme, rien a confirmer.
function garderSousUnNom(champ, series, contenu, pareille, garder, confirmer) {
  const nom = champ.value.trim();
  if (!nom) return champ.focus();
  const ranger = () => garder(rangerUnTournoiPrepare(series, { nom, ...contenu }));
  const ancienne = series.find((autre) => nomSansAccentNiCasse(autre.nom) === nomSansAccentNiCasse(nom));
  if (ancienne && !pareille(ancienne)) confirmer(`Remplacer la série préparée « ${nom} » ?`, ranger, 'Remplacer');
  else ranger();
}

function htmlDuChoixDeLaSerie(pzl) {
  const series = lireLesSeriesDePzl();
  return `<label class="ligne-reglage" title="Met dans ce tour une série que vous avez gardée : ses PZL et son temps remplacent ceux du tour">Série préparée <select class="choix-serie-pzl"${series.length ? '' : ' disabled'}>${optionsDesSeries(series, serieDePzlAffichee(series, pzl), ({ puzzles }) => puzzles.length)}</select></label>`;
}

// Sous les PZL choisis.
const htmlPourGarderLaSerie = (pzl) =>
  pzl.puzzles.length ? htmlDuNomDeLaSerie(serieDePzlAffichee(lireLesSeriesDePzl(), pzl), 'serie-pzl', 'Garde ces PZL et leur temps sous ce nom, pour les mettre plus tard dans n’importe quel tour', 'Supprime cette série préparée ; les PZL de ce tour restent') : '';

// `pzl()` : la serie affichee ; `choisir(nouvelle)` : elle change, et se redessine ; `confirmer(question, oui, mot)`.
function brancherLesSeriesPreparees(contenu, pzl, choisir, confirmer) {
  const garder = (series) => {
    garderLesSeriesDePzl(series);
    choisir(pzl()); // les memes PZL : seule la liste des series est a redessiner
  };
  contenu.addEventListener('change', (evenement) => {
    if (!evenement.target.matches('.choix-serie-pzl')) return;
    const serie = lireLesSeriesDePzl().find(({ nom }) => nom === evenement.target.value);
    if (serie) choisir({ limite: serie.limite, puzzles: serie.puzzles });
  });
  contenu.addEventListener('click', (evenement) => {
    if (evenement.target.closest('.supprimer-serie-pzl')) {
      const { nom } = serieDePzlAffichee(lireLesSeriesDePzl(), pzl());
      confirmer(`Supprimer la série préparée « ${nom} » ?`, () => garder(sansLeTournoiPrepare(lireLesSeriesDePzl(), nom)), 'Supprimer');
    }
    if (!evenement.target.closest('.garder-serie-pzl')) return;
    const { limite, puzzles } = pzl();
    garderSousUnNom(contenu.querySelector('.nom-serie-pzl'), lireLesSeriesDePzl(), { limite, puzzles }, (ancienne) => Boolean(serieDePzlAffichee([ancienne], pzl())), garder, confirmer);
  });
}
