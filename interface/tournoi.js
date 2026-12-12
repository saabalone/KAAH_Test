// La boite « Tournoi » (saab, 2026-12-10 : « on entre les noms ça affiche les rencontres, on rentre les
// résultats, etc... ») : l'inscription, une page par ronde, le classement (moteur/tournoi-suisse.js). Un tournoi en
// cours ; tous restent dans « Mes tournois » (interface/tournois-liste.js). Un resultat se tape a la main, meme pour une
// machine : sa partie se joue dans KAAH comme d'habitude (saab).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : moteur/tournoi-suisse.js,
// interface/tournoi-affichage.js, interface/tournois-liste.js, interface/tournoi-inscription.js, telechargerTexte et
// choisirFichiersTexte (interface/fichiers.js) viennent de fichiers charges avant.

const ONGLET_CLASSEMENT = 'classement';
const ONGLET_INFOS = 'infos'; // interface/tournoi-inscription.js : tout se corrige, une fois le tournoi commence

// `elements` : { bouton, dialogue, inscription, nom, lieu (Pays, Ville, Club), variante, niveauxParBille, noms, ranger, rondes, parties, plateau, conseil, message,
// commencer, deroulement, onglets, contenu, resultats, rapport, suivante, exporter, exporterSansParties, importer, liste, nouveau,
// fermer } ;
// `ouvrirLaListe()` : la boite « Mes tournois ». Renvoie { ouvrir(tournoi, montrer), cleEnCours(), oublier() }.
function demarrerTournoi(elements, ouvrirLaListe) {
  let tournoi = lireLeTournoi();
  let onglet = tournoi ? rondeAOuvrir(tournoi) : 1;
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
    // La phase finale (interface/tournoi-finale.js) : Tour suivant jusqu'a la finale.
    const finale = aUnePhaseFinale(tournoi);
    elements.suivante.hidden = finale ? estLaFinale(tournoi.rondes.at(-1)) : tournoi.rondes.length >= tournoi.rondesPrevues;
    elements.suivante.disabled = finale ? !peutApparierLeTourSuivantDeLaFinale(tournoi) : !peutApparierLaRondeSuivante(tournoi);
    elements.suivante.classList.toggle('bouton-a-faire', !elements.suivante.disabled);
    elements.suivante.textContent = texteDuBoutonRondeSuivante(tournoi);
  }

  function afficher() {
    elements.rapport.innerHTML = '';
    elements.inscription.hidden = Boolean(tournoi);
    elements.deroulement.hidden = !tournoi;
    actualiserLesBoutons();
    if (!tournoi) return;
    elements.onglets.innerHTML = htmlDesOngletsDuTournoi(tournoi, onglet, ONGLET_CLASSEMENT, ONGLET_INFOS);
    if (onglet === ONGLET_INFOS && estChezUnJoueur(tournoi)) onglet = rondeAOuvrir(tournoi); // interface/tournoi-joueurs.js
    if (onglet === ONGLET_INFOS) afficherLesInfos(elements.contenu, tournoi);
    else elements.contenu.innerHTML = onglet === ONGLET_CLASSEMENT ? htmlDuClassement(tournoi) : htmlDeLaVarianteDeLaRonde(tournoi, onglet) + htmlDuFormatDeLaRonde(tournoi, onglet) + htmlDesReposEtDesPoules(tournoi, tournoi.rondes[onglet - 1]) + htmlDeLaRonde(tournoi.rondes[onglet - 1], tournoi.niveaux ?? {}, tournoi.rondes[onglet - 1].format ? 1 : (tournoi.partiesParRencontre ?? 1), evenementDuTournoiEnCours(tournoi), tournoi.billesPourGagner ?? FORME_ABALONE.ejectionsPourGagner, tournoi.niveauxParBille, (tournoi.fichiersDesParties ?? []).filter((fichier) => fichier.ronde === onglet));
    proposerLaVarianteDeLaRonde(elements.contenu, tournoi); // interface/tournoi-marathon.js
    montrerLesBerserks(elements.contenu, tournoi, onglet); // interface/tournoi-berserk.js
    montrerLaVueDesJoueurs(elements.dialogue, elements.contenu, tournoi);
  }

  // Le resultat coherent de la ligne (moteur/tournoi-verification.js) : un score final decide seul et ne laisse que la
  // fin Score ; sinon le nom touche, ou celui qui a ejecte le plus. Incomplet, rien n'est note (les champs restent).
  function noterLaLigne(ligne, campTouche) {
    const table = Number(ligne.dataset.table);
    const partie = Number(ligne.dataset.partie);
    const actuel = tournoi.rondes[onglet - 1].rencontres[table - 1].resultats[partie - 1];
    const billesPourGagner = tournoi.billesPourGagner ?? FORME_ABALONE.ejectionsPourGagner;
    const vainqueur = campTouche ? vainqueurDuNomTouche(ligne, campTouche, actuel, billesPourGagner) : (actuel?.vainqueur ?? null);
    const billesNoir = Number(ligne.querySelector('[data-camp="noir"].billes-tournoi').value) || 0;
    const billesBlanc = Number(ligne.querySelector('[data-camp="blanc"].billes-tournoi').value) || 0;
    const menu = ligne.querySelector('.fin-tournoi');
    const lu = resultatDeLaLigne({ billesNoir, billesBlanc, billesPourGagner, fin: menu.value, vainqueur });
    const resultat = lu && actuel?.berserk ? { ...lu, berserk: actuel.berserk } : lu;
    changer(noterResultat(tournoi, onglet, table, resultat, partie));
    // Au format « gagner dans les 2 camps », une partie de plus ou de moins (interface/tournoi-format.js) : tout se redessine.
    if (tournoi.rondes[onglet - 1].format) return afficher();
    montrerLeResultatDeLaLigne(ligne, resultat, finsPermises(billesNoir, billesBlanc, billesPourGagner));
    elements.contenu.querySelector('.a-noter-tournoi').textContent = texteDesPartiesANoter(tournoi.rondes[onglet - 1]);
    elements.onglets.innerHTML = htmlDesOngletsDuTournoi(tournoi, onglet, ONGLET_CLASSEMENT, ONGLET_INFOS);
    actualiserLesBoutons();
  }

  function proposerLesRondes() {
    const { noms, doublons } = lireLesNomsDuTournoi(elements.noms.value);
    elements.message.textContent = doublons.length ? messageDesDoublons(doublons) : '';
    elements.rondes.max = String(nombreDeRondesPossible(Math.max(2, noms.length)));
    if (!rondesTapeesALaMain) elements.rondes.value = String(nombreDeRondesConseille(Math.max(2, noms.length)));
    montrerLesReglagesDuSysteme(elements, noms); // interface/tournoi-systeme.js
  }

  function commencer() {
    const { noms, doublons, niveaux } = lireLesNomsDuTournoi(elements.noms.value);
    if (doublons.length) elements.message.textContent = messageDesDoublons(doublons);
    else if (noms.length < 2) elements.message.textContent = 'Il faut au moins 2 joueurs.';
    // moteur/tournoi-inscription.js : le QR code des tables porte les noms.
    else if (nomsTropLongs(noms, Object.keys(lireLesMachinesInscrites())).length) {
      elements.message.textContent = `${LONGUEUR_MAX_DU_NOM_DE_JOUEUR} caractères au plus par nom (un pseudo pour un nom plus long) : ${nomsTropLongs(noms, Object.keys(lireLesMachinesInscrites())).join(', ')}`;
    }
    else {
      elements.message.textContent = '';
      const numero = dernierNumeroDeTournoi() + 1;
      const lieu = lieuDesChamps(elements.lieu.map((champ) => champ.value));
      const plateau = elements.plateau.value;
      const pret = { identifiant: nouvelIdentifiantDeTournoi(), numero, lieu, plateau, variante: elements.variante.value.trim(), ...departChoisi(elements.variante), niveauxParBille: Number(elements.niveauxParBille.value) || 0, date: nomDuTournoiParDefaut(new Date()), ...tournoiDuSysteme(elements, elements.nom.value.trim() || nomDuTournoiParDefaut(new Date()), noms, niveauxCompletes(noms, niveaux), billesDuPlateau(plateau)), ...machinesDesInscrits(noms), ...(pendulesDuFormulaire.lire() ? { reglagesPendules: pendulesDuFormulaire.lire() } : {}), pointsDuBerserk: Number(elements.berserk.value) };
      // interface/tournoi-recapitulatif.js : rien ne commence sans confirmer.
      const lignes = lignesDuRecapitulatif(pret, elements.nom.value.trim(), elements.systeme.selectedOptions[0].textContent);
      demanderLaConfirmationDuTournoi(elements.recapitulatif, lignes, () => {
        retenirLeNumeroDeTournoi(numero);
        changer(pret);
        onglet = 1;
        afficher();
      });
    }
  }

  function rondeSuivante() {
    const suivant = aUnePhaseFinale(tournoi) ? apparierLeTourSuivantDeLaFinale(tournoi) : apparierLaRondeSuivante(tournoi);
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
  // Le format d'une ronde (interface/tournoi-format.js).
  brancherLeFormatDesRondes(elements.contenu, () => tournoi, () => onglet, (change) => {
    changer(change);
    afficher();
  });
  // Les ciseaux a cote du gagnant (interface/tournoi-berserk.js).
  brancherLesBerserks(elements.contenu, () => tournoi, () => onglet, changer);
  // La variante d'une ronde (interface/tournoi-marathon.js).
  brancherLaVarianteDesRondes(elements.contenu, () => tournoi, () => onglet, (change) => {
    changer(change);
    afficher();
  });
  // Les pendules du tournoi (interface/tournoi-pendules.js) : a la creation, puis dans Infos.
  const pendulesDuFormulaire = brancherLesPendulesDuFormulaire(elements.pendules, elements.choisirLesPendules);
  brancherLesPendulesDesInfos(elements.contenu, elements.choisirLesPendules, () => tournoi, (corrige) => {
    changer(corrige);
    afficher();
  });
  // La phase finale, depuis le Classement (interface/tournoi-finale.js).
  brancherLaPhaseFinale(elements.contenu, () => tournoi, (commence) => {
    changer(commence);
    onglet = commence.rondes.length;
    afficher();
  });
  // L'onglet Classement : son departage (interface/tournoi-classement.js).
  brancherLeDepartage(elements.contenu, (departage) => {
    changer({ ...tournoi, departage });
    afficher();
  });
  elements.contenu.addEventListener('change', (evenement) => {
    if (evenement.target.matches('.billes-tournoi, .fin-tournoi')) noterLaLigne(evenement.target.closest('tr'));
    if (!evenement.target.closest('.infos-tournoi')) return;
    const corrige = tournoiCorrige(tournoi, evenement.target);
    if (corrige) changer(corrige);
    else window.alert(`« ${evenement.target.value.trim()} » : vide, ou déjà le nom d'un autre joueur.`);
    afficher();
  });
  for (const champ of [elements.noms, elements.systeme, elements.poules]) champ.addEventListener('input', proposerLesRondes);
  elements.plateau.addEventListener('change', () => proposerLesVariantes(elements.variante, elements.plateau.value));
  for (const champ of elements.lieu) champ.addEventListener('input', () => proposerLesLieux(elements.lieu));
  elements.rondes.addEventListener('input', () => (rondesTapeesALaMain = true));
  for (const champ of [elements.rondes, elements.poules, elements.parties, elements.partiesMax, elements.niveauxParBille]) {
    for (const bouton of champ.parentElement.querySelectorAll('[data-pas]')) {
      bouton.addEventListener('click', () => {
        if (champ === elements.rondes) rondesTapeesALaMain = true;
        if (Number(bouton.dataset.pas) > 0) champ.stepUp();
        else champ.stepDown();
        if (champ === elements.poules) proposerLesRondes();
      });
    }
  }
  brancherLesHandicaps(elements.contenu, () => ({ tournoi, onglet }), (nouveau) => {
    changer(nouveau);
    afficher();
  });
  elements.ranger.addEventListener('click', () => rangerLaListeParNiveau(elements.noms));
  elements.tirer.addEventListener('click', () => tirerLaListeAuSort(elements.noms));
  elements.commencer.addEventListener('click', commencer);
  elements.suivante.addEventListener('click', rondeSuivante);
  // Ce qui manque encore est dit apres l'export (saab : « rien ne m'indique qu'il en manque »).
  const exporter = (contenu, suffixe) => {
    exporterLeTournoi(contenu, suffixe);
    elements.rapport.textContent = texteDesResultatsManquants(tournoi);
  };
  elements.exporter.addEventListener('click', () => exporter(tournoi));
  elements.exporterSansParties.addEventListener('click', () => exporter(tournoiSansLesParties(tournoi), '_sans_parties'));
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
  function ouvrir(choisi, montrer = true) {
    changer(choisi);
    onglet = rondeAOuvrir(choisi); // moteur/tournoi-toutes-rondes.js
    afficher();
    if (montrer && !elements.dialogue.open) elements.dialogue.showModal();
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
