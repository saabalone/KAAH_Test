// La boite « Tournoi suisse » (saab, 2026-12-10 : « on entre les noms ça affiche les
// rencontres, on rentre les résultats, etc... ») : l'inscription, une page par
// ronde, le classement. Les appariements et le classement : moteur/tournoi-suisse.js.
//
// Un tournoi en cours ; tous restent dans « Mes tournois » (interface/tournois-liste.js,
// qui les garde). Exporter en fait un fichier, a reprendre sur un autre appareil (Importer).
// Un resultat se tape a la main, meme pour une machine : sa partie se joue dans
// KAAH comme d'habitude (saab).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : moteur/tournoi-suisse.js,
// interface/tournoi-affichage.js, interface/tournois-liste.js, interface/tournoi-inscription.js, telechargerTexte et
// choisirFichiersTexte (interface/fichiers.js) viennent de fichiers charges avant.

const ONGLET_CLASSEMENT = 'classement';
const ONGLET_INFOS = 'infos'; // interface/tournoi-inscription.js : tout se corrige, une fois le tournoi commence

// Les billes d'une victoire sur le plateau du tournoi (moteur/plateau.js) : comptees au gagnant d'un abandon.
const billesDuPlateau = (nomDuPlateau) => (nomDuPlateau === FORME_GRAND_ABALONE.nom ? FORME_GRAND_ABALONE : FORME_ABALONE).ejectionsPourGagner;

// `elements` : { bouton, dialogue, inscription, nom, lieu (Pays, Ville, Club), variante, niveauxParBille, noms, ranger, rondes, parties, plateau, conseil, message,
// commencer, deroulement, onglets, contenu, resultats, rapport, suivante, exporter, exporterSansParties, importer, liste, nouveau,
// fermer } ;
// `ouvrirLaListe()` : la boite « Mes tournois ». Renvoie { ouvrir(tournoi), cleEnCours(), oublier() } pour elle.
function demarrerTournoi(elements, ouvrirLaListe) {
  let tournoi = lireLeTournoi();
  let onglet = tournoi ? tournoi.rondes.length : 1;
  let rondesTapeesALaMain = false;

  function changer(nouveau) {
    tournoi = nouveau;
    ecrireLeTournoi(tournoi);
    proposerLeTypeDuTournoi(tournoi);
  }
  proposerLeTypeDuTournoi(tournoi);

  function actualiserLesBoutons() {
    const enCours = Boolean(tournoi);
    for (const bouton of [elements.suivante, elements.exporter, elements.nouveau]) bouton.hidden = !enCours;
    elements.exporterSansParties.hidden = !tournoi?.fichiersDesParties?.length;
    if (!enCours) return;
    elements.suivante.hidden = tournoi.rondes.length >= tournoi.rondesPrevues;
    elements.suivante.disabled = !peutApparierLaRondeSuivante(tournoi);
    elements.suivante.classList.toggle('bouton-a-faire', !elements.suivante.disabled);
  }

  function afficher() {
    elements.rapport.innerHTML = '';
    elements.inscription.hidden = Boolean(tournoi);
    elements.deroulement.hidden = !tournoi;
    actualiserLesBoutons();
    if (!tournoi) return;
    const boutonsRondes = tournoi.rondes.map((_, index) => `<button class="bouton-filtre${onglet === index + 1 ? ' bouton-actif' : ''}" type="button" data-onglet="${index + 1}">Ronde ${index + 1}</button>`);
    const lieu = [tournoi.lieu, tournoi.depart?.nom || tournoi.variante].filter(Boolean).map((texte) => ` · ${echapperTournoi(texte)}`).join('');
    const parties = tournoi.fichiersDesParties?.length ? ` · <span>${tournoi.fichiersDesParties.length} partie${tournoi.fichiersDesParties.length > 1 ? 's' : ''}</span>` : '';
    elements.onglets.innerHTML = `<b>${echapperTournoi(evenementDuTournoiEnCours(tournoi))}</b>${lieu}${parties} ${boutonsRondes.join('')}<button class="bouton-filtre${onglet === ONGLET_CLASSEMENT ? ' bouton-actif' : ''}" type="button" data-onglet="${ONGLET_CLASSEMENT}">Classement</button><button class="bouton-filtre${onglet === ONGLET_INFOS ? ' bouton-actif' : ''}" type="button" data-onglet="${ONGLET_INFOS}">Infos</button>`;
    if (onglet === ONGLET_INFOS) afficherLesInfos(elements.contenu, tournoi);
    else elements.contenu.innerHTML = onglet === ONGLET_CLASSEMENT ? htmlDuClassement(tournoi) : htmlDeLaRonde(tournoi.rondes[onglet - 1], tournoi.niveaux ?? {}, tournoi.partiesParRencontre ?? 1, evenementDuTournoiEnCours(tournoi), tournoi.billesPourGagner ?? FORME_ABALONE.ejectionsPourGagner, tournoi.niveauxParBille);
  }

  // Le vainqueur : celui qu'on a touche ; sinon, celui qui a ejecte le plus de billes. Sans vainqueur, rien n'est note
  // (les billes tapees restent dans les champs).
  function noterLaLigne(ligne, campTouche) {
    const table = Number(ligne.dataset.table);
    const partie = Number(ligne.dataset.partie);
    const actuel = tournoi.rondes[onglet - 1].rencontres[table - 1].resultats[partie - 1];
    const billesNoir = Number(ligne.querySelector('[data-camp="noir"].billes-tournoi').value) || 0;
    const billesBlanc = Number(ligne.querySelector('[data-camp="blanc"].billes-tournoi').value) || 0;
    let vainqueur = actuel?.vainqueur ?? null;
    if (campTouche) vainqueur = vainqueur === campTouche ? null : campTouche;
    else if (!vainqueur && billesNoir !== billesBlanc) vainqueur = billesNoir > billesBlanc ? 'noir' : 'blanc';
    changer(noterResultat(tournoi, onglet, table, vainqueur ? { vainqueur, billesNoir, billesBlanc, fin: ligne.querySelector('.fin-tournoi').value } : null, partie));
    for (const nom of ligne.querySelectorAll('.nom-tournoi')) nom.classList.toggle('vainqueur-tournoi', nom.dataset.camp === vainqueur);
    actualiserLesBoutons();
  }

  function proposerLesRondes() {
    const { noms, doublons } = lireLesNomsDuTournoi(elements.noms.value);
    elements.message.textContent = doublons.length ? messageDesDoublons(doublons) : '';
    elements.rondes.max = String(nombreDeRondesPossible(Math.max(2, noms.length)));
    const rondes = nombreDeRondesConseille(Math.max(2, noms.length));
    if (!rondesTapeesALaMain) elements.rondes.value = String(rondes);
    elements.conseil.textContent = `Conseillé : ${rondes} ronde${rondes > 1 ? 's' : ''} pour ${noms.length} joueur${noms.length > 1 ? 's' : ''}.`;
  }

  function commencer() {
    const { noms, doublons, niveaux } = lireLesNomsDuTournoi(elements.noms.value);
    if (doublons.length) elements.message.textContent = messageDesDoublons(doublons);
    else if (noms.length < 2) elements.message.textContent = 'Il faut au moins 2 joueurs.';
    else {
      elements.message.textContent = '';
      const numero = dernierNumeroDeTournoi() + 1;
      retenirLeNumeroDeTournoi(numero);
      const lieu = lieuDesChamps(elements.lieu.map((champ) => champ.value));
      const plateau = elements.plateau.value;
      changer({ identifiant: nouvelIdentifiantDeTournoi(), numero, lieu, plateau, variante: elements.variante.value.trim(), ...departChoisi(elements.variante), niveauxParBille: Number(elements.niveauxParBille.value) || 0, date: nomDuTournoiParDefaut(new Date()), ...commencerTournoi(elements.nom.value.trim() || nomDuTournoiParDefaut(new Date()), noms, Number(elements.rondes.value) || 1, niveauxCompletes(noms, niveaux), Number(elements.parties.value) || 1, billesDuPlateau(plateau)) });
      onglet = 1;
      afficher();
    }
  }

  function rondeSuivante() {
    const suivant = apparierLaRondeSuivante(tournoi);
    if (suivant) {
      changer(suivant);
      onglet = suivant.rondes.length;
    } else {
      window.alert("Plus aucun appariement possible sans revoir un adversaire : le tournoi s'arrête ici.");
      changer({ ...tournoi, rondesPrevues: tournoi.rondes.length });
      onglet = ONGLET_CLASSEMENT;
    }
    afficher();
  }

  elements.onglets.addEventListener('click', (evenement) => {
    const bouton = evenement.target.closest('[data-onglet]');
    if (!bouton) return;
    onglet = Number(bouton.dataset.onglet) || bouton.dataset.onglet; // une ronde, ou Classement, ou Infos
    afficher();
  });
  elements.contenu.addEventListener('click', (evenement) => {
    const nom = evenement.target.closest('.nom-tournoi');
    if (nom) noterLaLigne(nom.closest('tr'), nom.dataset.camp);
    const pas = evenement.target.closest('.pas-billes');
    if (!pas) return;
    const champ = pas.parentElement.querySelector('.billes-tournoi');
    if (Number(pas.dataset.pas) > 0) champ.stepUp();
    else champ.stepDown();
    noterLaLigne(pas.closest('tr'));
  });
  elements.contenu.addEventListener('change', (evenement) => {
    if (evenement.target.matches('.billes-tournoi, .fin-tournoi')) noterLaLigne(evenement.target.closest('tr'));
    if (!evenement.target.closest('.infos-tournoi')) return;
    const corrige = tournoiCorrige(tournoi, evenement.target);
    if (corrige) changer(corrige);
    else window.alert(`« ${evenement.target.value.trim()} » : vide, ou déjà le nom d'un autre joueur.`);
    afficher();
  });
  elements.noms.addEventListener('input', proposerLesRondes);
  elements.plateau.addEventListener('change', () => proposerLesVariantes(elements.variante, elements.plateau.value));
  for (const champ of elements.lieu) champ.addEventListener('input', () => proposerLesLieux(elements.lieu));
  elements.rondes.addEventListener('input', () => (rondesTapeesALaMain = true));
  for (const champ of [elements.rondes, elements.parties, elements.niveauxParBille]) {
    for (const bouton of champ.parentElement.querySelectorAll('[data-pas]')) {
      bouton.addEventListener('click', () => {
        if (champ === elements.rondes) rondesTapeesALaMain = true;
        if (Number(bouton.dataset.pas) > 0) champ.stepUp();
        else champ.stepDown();
      });
    }
  }
  brancherLesHandicaps(elements.contenu, () => ({ tournoi, onglet }), (nouveau) => {
    changer(nouveau);
    afficher();
  });
  elements.ranger.addEventListener('click', () => rangerLaListeParNiveau(elements.noms));
  elements.commencer.addEventListener('click', commencer);
  elements.suivante.addEventListener('click', rondeSuivante);
  elements.exporter.addEventListener('click', () => exporterLeTournoi(tournoi));
  elements.exporterSansParties.addEventListener('click', () => exporterLeTournoi(tournoiSansLesParties(tournoi), '_sans_parties'));
  // Un seul : il s'ouvre ; plusieurs : ils vont dans « Mes tournois ». Le tournoi en cours y reste.
  elements.importer.addEventListener('click', () => importerDesTournois(ouvrir, ouvrirLaListe));
  elements.resultats.addEventListener('click', () =>
    importerDesResultatsDeTournoi(tournoi, (complete, lignes) => {
      changer(complete);
      afficher();
      elements.rapport.innerHTML = lignes.map((ligne) => `<div>${ligne}</div>`).join('');
    })
  );
  // Le tournoi en cours reste dans « Mes tournois » : rien ne s'efface.
  elements.nouveau.addEventListener('click', () => {
    changer(null);
    afficher();
  });
  elements.liste.addEventListener('click', ouvrirLaListe);

  // Un tournoi de « Mes tournois », ou d'un fichier : il devient celui en cours.
  function ouvrir(choisi) {
    changer(choisi);
    onglet = choisi.rondes.length;
    afficher();
    if (!elements.dialogue.open) elements.dialogue.showModal();
  }
  elements.bouton.addEventListener('click', () => {
    proposerLesRondes();
    if (!tournoi) elements.plateau.value = formeDuPlateau().nom;
    proposerLesVariantes(elements.variante, elements.plateau.value);
    proposerLesLieux(elements.lieu);
    afficher();
    elements.dialogue.showModal();
  });
  elements.fermer.addEventListener('click', () => elements.dialogue.close());
  return {
    ouvrir,
    cleEnCours: () => (tournoi ? cleDuTournoi(tournoi) : null),
    oublier() {
      changer(null);
      afficher();
    },
  };
}
