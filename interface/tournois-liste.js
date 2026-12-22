// Les tournois de l'appareil (saab, 2026-12-10 : « Ajouter un champ Lieu pour l'organisateur, qui servira à la
// recherche des tournoi d'un même lieu, donc faire un tableau, voir si on peu aussi trier par d'autres mot ») : le
// tournoi en cours (`kaah-tournoi`), et la liste de tous (`kaah-tournois`), ou chaque changement le range aussi.
// La boite « Mes tournois » : la recherche, le tableau trie, Ouvrir et Supprimer. Moteur : moteur/tournois-liste.js.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : estUnTournoiLisible (moteur/tournoi-suisse.js),
// moteur/tournois-liste.js, evenementDuTournoiEnCours et echapperTournoi (interface/tournoi-affichage.js) viennent de
// fichiers charges avant.

const CLE_TOURNOI = 'kaah-tournoi';
const CLE_TOURNOIS = 'kaah-tournois';

function lireDuStockageDesTournois(cle, parDefaut) {
  try {
    return JSON.parse(window.localStorage.getItem(cle) ?? 'null') ?? parDefaut;
  } catch {
    return parDefaut;
  }
}

function ecrireDansLeStockageDesTournois(cle, valeur) {
  try {
    if (valeur === null) window.localStorage.removeItem(cle);
    else window.localStorage.setItem(cle, JSON.stringify(valeur));
  } catch {
    // plein ou indisponible : le tournoi reste affiche, Exporter le sauve encore
  }
}

const lireLesTournois = () => [].concat(lireDuStockageDesTournois(CLE_TOURNOIS, [])).filter(estUnTournoiLisible);
const ecrireLesTournois = (tournois) => ecrireDansLeStockageDesTournois(CLE_TOURNOIS, tournois);

// Le tournoi en cours ; un tournoi d'avant la liste y entre a la premiere lecture.
function lireLeTournoi() {
  const tournoi = lireDuStockageDesTournois(CLE_TOURNOI, null);
  if (!estUnTournoiLisible(tournoi)) return null;
  const tournois = lireLesTournois();
  if (!tournois.some((autre) => cleDuTournoi(autre) === cleDuTournoi(tournoi))) ecrireLesTournois(rangerLeTournoi(tournois, tournoi));
  return tournoi;
}

// null : plus de tournoi en cours (il reste dans la liste).
function ecrireLeTournoi(tournoi) {
  ecrireDansLeStockageDesTournois(CLE_TOURNOI, tournoi);
  if (tournoi) ecrireLesTournois(rangerLeTournoi(lireLesTournois(), tournoi));
}

// La marque unique d'un tournoi (moteur/tournois-liste.js, cleDuTournoi) : l'instant de sa creation et un tirage.
const nouvelIdentifiantDeTournoi = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

// Le fichier du tournoi, avec les parties recuperees (Importer des resultats) s'il en a ; `suffixe` : '_sans_parties'.
function exporterLeTournoi(tournoi, suffixe = '') {
  telechargerTexte(JSON.stringify(tournoi, null, 1), `${evenementDuTournoiEnCours(tournoi)}${suffixe}.json`, 'application/json', SOUS_DOSSIERS_DES_EXPORTS.tournois);
}

// Un fichier d'un tournoi ou de plusieurs (Exporter de « Mes tournois ») : tous entrent dans la liste ; celui de meme
// cle y est remplace (le meme tournoi, plus avance). `surUn(tournoi)` s'il n'y en a qu'un, sinon `surPlusieurs()`.
function importerDesTournois(surUn, surPlusieurs) {
  // Envoye d'un telephone Android, il arrive en .json.txt (interface/tournoi-envoi.js).
  choisirFichiersTexte('.json,.txt,application/json,text/plain', false, ([fichier]) => {
    let lus = [];
    try {
      lus = tournoisDuFichier(JSON.parse(fichier.texte));
    } catch {
      // illisible : dit plus bas
    }
    if (!lus.length) {
      window.alert(`« ${fichier.nom} » n'est pas un fichier de tournoi.`);
      return;
    }
    const ranges = rangerLesTournoisImportes(lus);
    if (ranges.length === 1) surUn(ranges[0]);
    else surPlusieurs();
  });
}

const COLONNES_DES_TOURNOIS = [
  ['numero', 'N°'],
  ['nom', 'Nom'],
  ['lieu', 'Lieu'],
  ['plateau', 'Plateau'],
  ['variante', 'Variante'],
  ['date', 'Date'],
  ['joueurs', 'Joueurs'],
  ['rondes', 'Rondes'],
  ['premier', '1er'],
];

// `elements` : { dialogue, recherche, contenu, exporter, avecParties, importer, fermer } ; `tournoiSuisse` : { ouvrir(tournoi), cleEnCours(), oublier() }
// (interface/tournoi.js) ; `demanderConfirmation(message, action, libelle)` : interface/confirmation.js.
function demarrerListeDesTournois(elements, tournoiSuisse, demanderConfirmation) {
  let colonne = 'numero';
  let sens = -1; // le plus recent d'abord
  let affiches = []; // les tournois du tableau, dans son ordre : ceux qu'Exporter emporte

  function afficher() {
    const tournois = tournoisCorrespondants(lireLesTournois(), elements.recherche.value);
    const lignes = trierLesLignes(tournois.map(ligneDuTournoi), colonne, sens);
    affiches = lignes.map((ligne) => tournois.find((tournoi) => cleDuTournoi(tournoi) === ligne.cle));
    elements.exporter.disabled = !affiches.length;
    ecrireLeNomDuBouton(elements.exporter, `Exporter (${affiches.length})`); // interface/icones-des-boutons.js
    const entetes = COLONNES_DES_TOURNOIS.map(([cle, titre]) => `<th class="tri-tournois" data-colonne="${cle}">${titre}${cle === colonne ? `<span> ${sens > 0 ? '▲' : '▼'}</span>` : ''}</th>`);
    const enCours = tournoiSuisse.cleEnCours();
    const corps = lignes.map((ligne) => {
      const cellules = COLONNES_DES_TOURNOIS.map(([cle]) => `<td>${echapperTournoi(ligne[cle] ?? '')}</td>`).join('');
      return `<tr class="${ligne.cle === enCours ? 'tournoi-en-cours' : ''}">${cellules}<td><button class="bouton-dialogue" type="button" data-ouvrir="${echapperTournoi(ligne.cle)}">Ouvrir</button> <button class="bouton-dialogue bouton-danger" type="button" data-supprimer="${echapperTournoi(ligne.cle)}">Supprimer</button></td></tr>`;
    });
    elements.contenu.innerHTML = lignes.length
      ? `<table class="tableau-historique tableau-tournois"><tr>${entetes.join('')}<th></th></tr>${corps.join('')}</table>`
      : '<p class="note-reglages">Aucun tournoi ne correspond.</p>';
  }

  const tournoiDeCle = (cle) => lireLesTournois().find((tournoi) => cleDuTournoi(tournoi) === cle);

  function supprimer(cle) {
    const tournoi = tournoiDeCle(cle);
    if (!tournoi) return;
    demanderConfirmation(`Supprimer ${evenementDuTournoiEnCours(tournoi)} de la liste ? Il est effacé pour de bon : exportez-le d'abord pour le garder.`, () => {
      ecrireLesTournois(lireLesTournois().filter((autre) => cleDuTournoi(autre) !== cle));
      if (tournoiSuisse.cleEnCours() === cle) tournoiSuisse.oublier();
      afficher();
    }, 'Supprimer');
  }

  elements.contenu.addEventListener('click', (evenement) => {
    const tri = evenement.target.closest('[data-colonne]');
    if (tri) {
      sens = tri.dataset.colonne === colonne ? -sens : 1;
      colonne = tri.dataset.colonne;
      afficher();
      return;
    }
    const ouvrir = evenement.target.closest('[data-ouvrir]');
    if (ouvrir && tournoiDeCle(ouvrir.dataset.ouvrir)) {
      elements.dialogue.close();
      tournoiSuisse.ouvrir(tournoiDeCle(ouvrir.dataset.ouvrir));
      return;
    }
    const effacer = evenement.target.closest('[data-supprimer]');
    if (effacer) supprimer(effacer.dataset.supprimer);
  });
  elements.recherche.addEventListener('input', afficher);
  // Saab : « exporter plusieurs tournoi d'un coup, selon le tri choisi » : ceux du tableau, dans son ordre.
  elements.exporter.addEventListener('click', () => {
    const tournois = elements.avecParties.checked ? affiches : affiches.map(tournoiSansLesParties);
    telechargerTexte(JSON.stringify(tournois, null, 1), `Tournois_${nomDuTournoiParDefaut(new Date())}_${tournois.length}.json`, 'application/json', SOUS_DOSSIERS_DES_EXPORTS.tournois);
  });
  elements.importer.addEventListener('click', () => importerDesTournois(afficher, afficher));
  elements.fermer.addEventListener('click', () => elements.dialogue.close());

  return {
    ouvrir() {
      afficher();
      elements.dialogue.showModal();
    },
  };
}

// Les tournois lus dans la liste : un tournoi deja ici est complete, pas remplace (moteur/tournoi-fusion.js) : ce qui y
// est note reste. Ce qui a ete ajoute est dit. Renvoie les tournois ranges.
function rangerLesTournoisImportes(lus) {
  const ici = lireLesTournois();
  const bilans = [];
  const ranges = lus.map((lu) => {
    const meme = ici.find((autre) => cleDuTournoi(autre) === cleDuTournoi(lu));
    if (!meme) return lu;
    const fusion = fusionnerLeTournoi(meme, lu);
    bilans.push(bilanDeLaFusion(evenementDuTournoiEnCours(meme), fusion));
    return fusion.tournoi;
  });
  ecrireLesTournois(ranges.reduce(rangerLeTournoi, ici));
  if (bilans.length) window.alert(bilans.join('\n'));
  return ranges;
}

// Ce que l'import a ajoute a un tournoi deja ici, en une ligne.
function bilanDeLaFusion(nom, { ajoutes, differents, rondesAjoutees, rondesDifferentes }) {
  const morceaux = [`${ajoutes} résultat${ajoutes > 1 ? 's' : ''} ajouté${ajoutes > 1 ? 's' : ''}`];
  if (rondesAjoutees) morceaux.push(`${rondesAjoutees} ronde${rondesAjoutees > 1 ? 's' : ''} ajoutée${rondesAjoutees > 1 ? 's' : ''}`);
  if (differents) morceaux.push(`${differents} différent${differents > 1 ? 's' : ''} : les vôtres sont gardés`);
  if (rondesDifferentes) morceaux.push(`${rondesDifferentes} ronde${rondesDifferentes > 1 ? 's' : ''} appariée${rondesDifferentes > 1 ? 's' : ''} autrement : la vôtre est gardée`);
  return `${nom} déjà ici, complété : ${morceaux.join(' ; ')}.`;
}
