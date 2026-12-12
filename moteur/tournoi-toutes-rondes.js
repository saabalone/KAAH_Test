// Le tournoi TOUTES RONDES (saab, 2026-12-12 : « Toutes rondes (round-robin) / poules : Chaque participant affronte tous
// les autres de sa poule ou du tournoi ») : toutes les rondes sont appariees des le debut, et se jouent dans l'ordre
// qu'on veut. Le reste (resultats, formats, classement, phase finale) est celui du suisse (moteur/tournoi-suisse.js).
//
// En plus du tournoi suisse : `systeme` ('toutesRondes'), `poules` ([[nom]], une seule au besoin), et dans chaque ronde
// `repos` ([nom]) : ceux d'une poule impaire qui n'ont pas d'adversaire. Chacun s'y repose une fois : aucun point.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : rondeComplete (moteur/tournoi-suisse.js), classementDuTournoi,
// criteresDuTournoi, ECARTS_DE_DEPARTAGE (moteur/tournoi-classement.js) viennent de fichiers charges avant.

const JOUEURS_MIN_PAR_POULE = 3;
const nombreDePoulesPossible = (nombreDeJoueurs) => Math.max(1, Math.floor(nombreDeJoueurs / JOUEURS_MIN_PAR_POULE));

// En serpentin (1 2 / 4 3 / 5 6 / 8 7) : les plus forts, en tete de la liste, se repartissent entre les poules.
function repartirEnPoules(joueurs, nombre) {
  const poules = Array.from({ length: nombre }, () => []);
  joueurs.forEach((nom, index) => {
    const tour = Math.floor(index / nombre);
    const place = index % nombre;
    poules[tour % 2 === 0 ? place : nombre - 1 - place].push(nom);
  });
  return poules;
}

// Les tables de Berger, celles des tournois d'echecs : a la ronde r, se rencontrent ceux dont la somme des numeros vaut
// r + 1 (au nombre de rondes pres) ; celui qui tomberait sur lui-meme joue le dernier inscrit. Numeros de parites
// differentes : Noir au plus petit ; de meme parite : au plus grand ; contre le dernier : a la moitie haute. Les couleurs
// s'equilibrent ainsi a une partie pres. Nombre impair : le dernier est absent, son adversaire se repose.
// [{ paires: [[noir, blanc]], repos }].
function rondesDUnePoule(joueurs) {
  const places = joueurs.length % 2 ? [...joueurs, null] : joueurs;
  const dernier = places.length;
  const nombreDeRondes = dernier - 1;
  return Array.from({ length: nombreDeRondes }, (_, index) => {
    const paires = [];
    let repos = null;
    for (let numero = 1; numero < dernier; numero += 1) {
      const adversaire = ((((index + 2 - numero) % nombreDeRondes) + nombreDeRondes) % nombreDeRondes) || nombreDeRondes;
      if (adversaire === numero) {
        if (places[dernier - 1] === null) repos = places[numero - 1];
        else paires.unshift(numero <= dernier / 2 ? [places[numero - 1], places[dernier - 1]] : [places[dernier - 1], places[numero - 1]]);
      } else if (numero < adversaire) {
        paires.push((numero + adversaire) % 2 ? [places[numero - 1], places[adversaire - 1]] : [places[adversaire - 1], places[numero - 1]]);
      }
    }
    return { paires, repos };
  });
}

// `nombreDePoules` borne a ce que le nombre de joueurs permet ; les autres valeurs : celles de commencerTournoi.
function commencerToutesRondes(nom, joueurs, nombreDePoules = 1, niveaux = {}, parties = 1, billesPourGagner = FORME_ABALONE.ejectionsPourGagner, format = null) {
  const poules = repartirEnPoules(joueurs, Math.min(Math.max(1, nombreDePoules), nombreDePoulesPossible(joueurs.length)));
  const partiesParRencontre = Math.max(1, parties);
  const cases = format ? 2 * format.parCamp : partiesParRencontre;
  const rondesDesPoules = poules.map(rondesDUnePoule);
  const rondesPrevues = Math.max(...rondesDesPoules.map((rondes) => rondes.length));
  const rondes = Array.from({ length: rondesPrevues }, (_, index) => {
    // Une poule plus petite a fini avant les autres.
    const deCetteRonde = rondesDesPoules.map((rondesDeLaPoule) => rondesDeLaPoule[index]).filter(Boolean);
    const rencontres = deCetteRonde.flatMap(({ paires }) => paires.map(([noir, blanc]) => ({ noir, blanc, resultats: Array(cases).fill(null) })));
    return { rencontres, exempt: null, repos: deCetteRonde.map(({ repos }) => repos).filter(Boolean), ...(format ? { format } : {}) };
  });
  return { nom, systeme: 'toutesRondes', poules, rondesPrevues, partiesParRencontre, billesPourGagner, joueurs: [...joueurs], niveaux: { ...niveaux }, rondes };
}

const LETTRES_DES_POULES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const aDesPoules = (tournoi) => (tournoi.poules?.length ?? 0) > 1;

// [{ nom: 'A', lignes }] : chaque poule a son classement.
const classementsDesPoules = (tournoi) =>
  tournoi.poules.map((joueurs, index) => ({ nom: LETTRES_DES_POULES[index], lignes: classementDuTournoi(tournoi, joueurs) }));

// L'ordre des qualifies pour la phase finale : les premiers de chaque poule, puis les deuxiemes... A rang egal, les points
// rapportes aux adversaires (une poule peut avoir un joueur de plus), puis le departage.
function ordreDesQualifies(tournoi) {
  if (!aDesPoules(tournoi)) return classementDuTournoi(tournoi).map(({ nom }) => nom);
  const lignes = classementsDesPoules(tournoi).flatMap(({ lignes: deLaPoule }) =>
    deLaPoule.map((ligne, index) => ({ ...ligne, place: index, moyenne: ligne.points / (deLaPoule.length - 1) }))
  );
  const departager = (a, b) => criteresDuTournoi(tournoi).reduce((ecart, critere) => ecart || ECARTS_DE_DEPARTAGE[critere](a, b), 0);
  return lignes.sort((a, b) => a.place - b.place || b.moyenne - a.moyenne || departager(a, b)).map(({ nom }) => nom);
}

const memePoule = (tournoi, nom, autre) => aDesPoules(tournoi) && tournoi.poules.some((poule) => poule.includes(nom) && poule.includes(autre));

// La ronde a montrer en ouvrant le tournoi : la premiere ou il reste a noter, sinon la derniere.
function rondeAOuvrir(tournoi) {
  const incomplete = tournoi.rondes.findIndex((ronde) => !rondeComplete(ronde));
  return incomplete < 0 ? tournoi.rondes.length : incomplete + 1;
}
