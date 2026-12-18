// Les tournois prepares (saab, 2026-12-13 : « préparer des suites de tournoi il n'aurai qu'à choisir ») : en tete du formulaire,
// choisir un nom remplit tous les reglages, sauf les joueurs ; dessous, garder ceux du formulaire sous un nom, et passer les
// prepares a un autre appareil.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : moteur/tournois-prepares.js, nomSansAccentNiCasse (moteur/tournoi-suisse.js),
// lireStockageEntrainement, ecrireStockageEntrainement (interface/entrainement-partie.js), telechargerTexte, choisirFichiersTexte
// (interface/fichiers.js), departChoisi (interface/tournoi-inscription.js), echapperTournoi (interface/tournoi-affichage.js) viennent
// de fichiers charges avant, ou ne servent qu'a l'appel.

const CLE_TOURNOIS_PREPARES = 'kaah-tournois-prepares';
const FICHIER_DES_TOURNOIS_PREPARES = 'Tournois_prepares.json';
const lireLesTournoisPrepares = () => lireStockageEntrainement(CLE_TOURNOIS_PREPARES, []);

// Les champs simples du formulaire (`elements` : interface/tournoi.js).
const CHAMPS_PREPARES = ['systeme', 'rondes', 'poules', 'plateau', 'niveauxParBille', 'parties', 'format', 'partiesMax', 'berserk'];
const lireLesChampsPrepares = (elements) => ({
  champs: Object.fromEntries(CHAMPS_PREPARES.map((nom) => [nom, elements[nom].value])),
  lieu: elements.lieu.map((champ) => champ.value),
  variante: elements.variante.value,
  ...departChoisi(elements.variante),
});
function poserLesChampsPrepares(elements, { champs, lieu = [], variante = '', depart }) {
  for (const nom of CHAMPS_PREPARES) if (champs[nom] !== undefined) elements[nom].value = champs[nom];
  // Le nombre de poules attend les joueurs (interface/tournoi-systeme.js).
  elements.poules.dataset.voulues = champs.poules ?? '1';
  elements.lieu.forEach((champ, index) => (champ.value = lieu[index] ?? ''));
  elements.variante.value = variante;
  elements.variante.dataset.position = depart?.position ?? '';
  elements.variante.dataset.nom = depart?.nom ?? '';
}

// `zone` : #tournois-prepares ; `formulaire` : { lire() (tous les reglages), poser(prepare), seriesImportees() } ; `confirmer(question, oui, mot)`.
function brancherLesTournoisPrepares(zone, formulaire, confirmer) {
  const chercher = (classe) => zone.querySelector(`.${classe}`);
  const choix = chercher('choix-tournoi-prepare');
  const nom = chercher('nom-tournoi-prepare');
  const message = chercher('message-tournoi-prepare');

  function afficher(choisi = '') {
    const liste = lireLesTournoisPrepares();
    choix.innerHTML = `<option value="">${liste.length ? '— Choisir —' : '— Aucun —'}</option>${liste.map((prepare) => `<option${prepare.nom === choisi ? ' selected' : ''}>${echapperTournoi(prepare.nom)}</option>`).join('')}`;
    choix.disabled = !liste.length;
    nom.value = choisi;
    chercher('enlever-tournoi-prepare').disabled = !choisi;
  }
  const ranger = (liste, choisi, texte) => {
    ecrireStockageEntrainement(CLE_TOURNOIS_PREPARES, liste);
    afficher(choisi);
    message.textContent = texte;
  };

  choix.addEventListener('change', () => {
    const prepare = lireLesTournoisPrepares().find((autre) => autre.nom === choix.value);
    afficher(choix.value);
    message.textContent = prepare ? 'Réglages repris : ajoutez les joueurs, puis appariez.' : '';
    if (prepare) formulaire.poser(prepare);
  });
  chercher('garder-tournoi-prepare').addEventListener('click', () => {
    const choisi = nom.value.trim();
    if (!choisi) return (message.textContent = 'Donnez-lui un nom.');
    const liste = lireLesTournoisPrepares();
    const garder = () => ranger(rangerUnTournoiPrepare(liste, { ...formulaire.lire(), nom: choisi }), choisi, `« ${choisi} » enregistré.`);
    if (liste.some((autre) => nomSansAccentNiCasse(autre.nom) === nomSansAccentNiCasse(choisi))) confirmer(`Remplacer le tournoi préparé « ${choisi} » par les réglages du formulaire ?`, garder, 'Remplacer');
    else garder();
  });
  chercher('enlever-tournoi-prepare').addEventListener('click', () => {
    const choisi = choix.value;
    if (choisi) confirmer(`Supprimer le tournoi préparé « ${choisi} » ? Les tournois déjà joués restent.`, () => ranger(sansLeTournoiPrepare(lireLesTournoisPrepares(), choisi), '', `« ${choisi} » supprimé.`), 'Supprimer');
  });
  chercher('exporter-tournois-prepares').addEventListener('click', () => {
    const [tournois, series, variantes] = [lireLesTournoisPrepares(), lireLesSeriesDePzl(), lireLesSeriesDeVariantes()];
    if (!tournois.length && !series.length && !variantes.length) return (message.textContent = 'Rien à exporter : enregistrez d’abord un tournoi, ou gardez une série.');
    telechargerTexte(JSON.stringify(paquetDesTournoisPrepares(tournois, series, variantes), null, 1), FICHIER_DES_TOURNOIS_PREPARES, 'application/json', SOUS_DOSSIERS_DES_EXPORTS.tournois);
  });
  chercher('importer-tournois-prepares').addEventListener('click', () =>
    choisirFichiersTexte('.json,.txt,application/json,text/plain', false, ([fichier]) => {
      let lus = [];
      let series = [];
      let variantes = [];
      try {
        const contenu = JSON.parse(fichier.texte);
        lus = tournoisPreparesDuFichier(contenu);
        series = seriesDePzlDuFichier(contenu);
        variantes = seriesDeVariantesDuFichier(contenu);
      } catch {
        // illisible : dit plus bas
      }
      if (!lus.length && !series.length && !variantes.length) return (message.textContent = 'Aucun tournoi préparé dans ce fichier.');
      const dejaDans = (liste) => (lu) => liste.some((autre) => nomSansAccentNiCasse(autre.nom) === nomSansAccentNiCasse(lu.nom));
      const dejaLa = [...lus.filter(dejaDans(lireLesTournoisPrepares())), ...series.filter(dejaDans(lireLesSeriesDePzl())), ...variantes.filter(dejaDans(lireLesSeriesDeVariantes()))];
      const importer = () => {
        garderLesSeriesDePzl(series.reduce(rangerUnTournoiPrepare, lireLesSeriesDePzl())); // interface/tournoi-series-pzl.js
        garderLesSeriesDeVariantes(variantes.reduce(rangerUnTournoiPrepare, lireLesSeriesDeVariantes())); // interface/tournoi-finale-variantes.js
        formulaire.seriesImportees();
        ranger(lus.reduce(rangerUnTournoiPrepare, lireLesTournoisPrepares()), '', `Importés : tournois préparés ${lus.length}, séries de PZL ${series.length}, séries de variantes ${variantes.length}.`);
      };
      if (dejaLa.length) confirmer(`Remplacer ceux du même nom : ${dejaLa.map((lu) => lu.nom).join(', ')} ?`, importer, 'Remplacer');
      else importer();
    })
  );
  afficher();
}
