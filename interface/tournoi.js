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

// `elements` : { bouton, dialogue, inscription, nom, lieu (Pays, Ville, Club), variante, variantesSuivantes, pzlPrevus, prepares (zones), confirmer(question, oui, mot), niveauxParBille, noms, ranger, rondes, parties, plateau, conseil, message,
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
    if (onglet === ONGLET_INFOS) {
      afficherLesInfos(elements.contenu, tournoi);
      elements.contenu.insertAdjacentHTML('beforeend', htmlDuJoueurEnRetard(tournoi)); // interface/tournoi-retard.js
      montrerLesVariantesDesInfos(elements.contenu, tournoi, (liste, toutes) => {
        changer(changerLesVariantesDesInfos(tournoi, liste, toutes));
        elements.onglets.innerHTML = htmlDesOngletsDuTournoi(tournoi, onglet, ONGLET_CLASSEMENT, ONGLET_INFOS);
      }); // interface/tournoi-variantes-suivantes.js
    }
    // Un tour de finale en PZL (interface/tournoi-pzl.js) : ni variante, ni format, ni handicap.
    else if (tournoi.rondes[onglet - 1]?.pzl) elements.contenu.innerHTML = htmlDuChoixDesPzl(tournoi, onglet) + htmlDeLaRondeEnPzl(tournoi.rondes[onglet - 1], tournoi.niveaux ?? {});
    else elements.contenu.innerHTML = onglet === ONGLET_CLASSEMENT ? htmlDuClassement(tournoi) : htmlDuChoixDesPzl(tournoi, onglet) + htmlDeLaVarianteDeLaRonde(tournoi, onglet) + htmlDuFormatDeLaRonde(tournoi, onglet) + htmlDesReposEtDesPoules(tournoi, tournoi.rondes[onglet - 1]) + htmlDeLaRonde(tournoi.rondes[onglet - 1], tournoi.niveaux ?? {}, tournoi.rondes[onglet - 1].format ? 1 : partiesDeLaRonde(tournoi, tournoi.rondes[onglet - 1]), evenementDuTournoiEnCours(tournoi), (numeroPartie) => billesDeLaRonde(tournoi, onglet, numeroPartie), tournoi.niveauxParBille, (tournoi.fichiersDesParties ?? []).filter((fichier) => fichier.ronde === onglet), nomsDesVariantesDesParties(tournoi, onglet), (table, partie) => qrAMontrer(tournoi, onglet, table, partie));
    proposerLaVarianteDeLaRonde(elements.contenu, tournoi, onglet); // interface/tournoi-marathon.js
    montrerLesBerserks(elements.contenu, tournoi, onglet); // interface/tournoi-berserk.js
    montrerLeChoixDesPzl(elements.contenu, tournoi, onglet); // interface/tournoi-pzl-choix.js
    montrerLesVariantesDuTourAffiche(elements.contenu, tournoi, onglet, (change) => {
      changer(change);
      afficher();
    }, elements.confirmer); // interface/tournoi-finale-variantes.js
    montrerLaVueDesJoueurs(elements.dialogue, elements.contenu, tournoi);
  }

  // Le resultat coherent de la ligne (moteur/tournoi-verification.js) : un score final decide seul et ne laisse que la
  // fin Score ; sinon le nom touche, ou celui qui a ejecte le plus. Incomplet, rien n'est note (les champs restent).
  function noterLaLigne(ligne, campTouche) {
    const table = Number(ligne.dataset.table);
    const partie = Number(ligne.dataset.partie);
    const actuel = tournoi.rondes[onglet - 1].rencontres[table - 1].resultats[partie - 1];
    const billesPourGagner = billesDeLaRonde(tournoi, onglet, partie); // moteur/tournoi-marathon.js
    const vainqueur = campTouche ? vainqueurDuNomTouche(ligne, campTouche, actuel, billesPourGagner) : (actuel?.vainqueur ?? null);
    const billesNoir = Number(ligne.querySelector('[data-camp="noir"].billes-tournoi').value) || 0;
    const billesBlanc = Number(ligne.querySelector('[data-camp="blanc"].billes-tournoi').value) || 0;
    const menu = ligne.querySelector('.fin-tournoi');
    const lu = resultatDeLaLigne({ billesNoir, billesBlanc, billesPourGagner, fin: menu.value, vainqueur });
    const resultat = lu && actuel?.berserk ? { ...lu, berserk: actuel.berserk } : lu;
    changer(noterResultat(tournoi, onglet, table, resultat, partie));
    // Au format « gagner dans les 2 camps », une partie de plus ou de moins (interface/tournoi-format.js) : tout se redessine.
    // Toutes les variantes a cette ronde : le QR a donner change (moteur/tournoi-marathon.js, qrAMontrer).
    if (tournoi.rondes[onglet - 1].format || (joueToutesLesVariantes(tournoi, onglet) && Boolean(resultat) !== Boolean(actuel))) return afficher();
    montrerLeResultatDeLaLigne(ligne, resultat, finsPermises(billesNoir, billesBlanc, billesPourGagner));
    elements.contenu.querySelector('.a-noter-tournoi').textContent = texteDesPartiesANoter(tournoi.rondes[onglet - 1]);
    elements.onglets.innerHTML = htmlDesOngletsDuTournoi(tournoi, onglet, ONGLET_CLASSEMENT, ONGLET_INFOS);
    actualiserLesBoutons();
  }

  function proposerLesRondes() {
    const { noms, doublons } = lireLesNomsDuTournoi(elements.noms.value);
    elements.message.textContent = doublons.length ? messageDesDoublons(doublons) : '';
    const toutEnPzl = elements.systeme.value === SYSTEME_TOUT_EN_PZL; // moteur/tournoi-tout-pzl.js : autant de series qu'on veut
    if (noms.length && !toutEnPzl) elements.rondes.max = String(nombreDeRondesPossible(Math.max(2, noms.length)));
    else elements.rondes.removeAttribute('max'); // un tournoi qu'on prepare (interface/tournois-prepares.js)
    if (!rondesTapeesALaMain) elements.rondes.value = toutEnPzl ? '1' : String(nombreDeRondesConseille(Math.max(2, noms.length)));
    montrerLesRondesPrevues();
    montrerLesReglagesDuSysteme(elements, noms); // interface/tournoi-systeme.js
  }

  const montrerLesRondesPrevues = () => pzlPrevus.montrerLesRondes(elements.systeme.value === SYSTEME_TOUT_EN_PZL ? Number(elements.rondes.value) || 1 : 0);

  function montrerLesVariantesDuFormulaire(liste, toutesVoulues) {
    montrerLesVariantesSuivantes(elements.variantesSuivantes, liste, toutesVoulues, () => elements.plateau.value, (_, toutes) => {
      // Toutes a chaque ronde : chacune avec sa revanche, a changer ensuite.
      if (toutes && elements.parties.value === '1') elements.parties.value = String(PARTIES_AVEC_REVANCHE);
    });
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
      const toutEnPzl = elements.systeme.value === SYSTEME_TOUT_EN_PZL; // ses champs de variante sont caches
      const variantesSuivantes = toutEnPzl ? [] : lireLesVariantesSuivantes(elements.variantesSuivantes);
      const inscrit = { identifiant: nouvelIdentifiantDeTournoi(), numero, lieu, plateau, ...(toutEnPzl ? { variante: '', niveauxParBille: 0 } : { variante: elements.variante.value.trim(), ...departChoisi(elements.variante), niveauxParBille: Number(elements.niveauxParBille.value) || 0 }), date: nomDuTournoiParDefaut(new Date()), ...tournoiDuSysteme(elements, elements.nom.value.trim() || nomDuTournoiParDefaut(new Date()), noms, niveauxCompletes(noms, niveaux), billesDuPlateau(plateau)), ...machinesDesInscrits(noms), ...(pendulesDuFormulaire.lire() && !toutEnPzl ? { reglagesPendules: pendulesDuFormulaire.lire() } : {}), pointsDuBerserk: toutEnPzl ? 0 : Number(elements.berserk.value), ...(pzlPrevus.lire() ? { pzlPrevus: pzlPrevus.lire() } : {}), ...(pzlPrevus.lireLesVariantes() ? { variantesPrevues: pzlPrevus.lireLesVariantes() } : {}) };
      // Une rencontre au format « gagner dans chaque camp » ne joue qu'une variante (moteur/tournoi-marathon.js).
      const pret = variantesSuivantes.length ? changerLesVariantes(inscrit, variantesSuivantes, veutToutesLesVariantes(elements.variantesSuivantes) && !inscrit.rondes[0].format) : inscrit;
      // interface/tournoi-recapitulatif.js : rien ne commence sans confirmer.
      const lignes = lignesDuRecapitulatif(pret, elements.nom.value.trim(), elements.systeme.selectedOptions[0].textContent);
      demanderLaConfirmationDuTournoi(elements.recapitulatif, lignes, () => {
        retenirLeNumeroDeTournoi(numero);
        changer(avecLesToursPrevus(pret)); // moteur/tournoi-finale-variantes.js
        onglet = 1;
        afficher();
      });
    }
  }

  function rondeSuivante() {
    const suivant = aUnePhaseFinale(tournoi) ? apparierLeTourSuivantDeLaFinale(tournoi) : apparierLaRondeSuivante(tournoi);
    if (suivant) {
      // interface/tournoi-verifications.js : une liste a cocher d'abord.
      return verifierAvantLaRonde(elements.verifications, suivant, (verifie) => {
        changer(avecLesToursPrevus(verifie));
        onglet = verifie.rondes.length;
        afficher();
      });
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
  brancherLeJoueurEnRetard(elements.contenu, () => tournoi, (change) => {
    changer(change);
    afficher();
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
  // Un tour de finale en PZL : ses PZL, puis ses scores (interface/tournoi-pzl-choix.js, interface/tournoi-pzl.js).
  const changerLaRonde = (change) => {
    changer(change);
    afficher();
  };
  brancherLeChoixDesPzl(elements.contenu, () => tournoi, () => onglet, changerLaRonde, elements.confirmer);
  brancherLesScoresDesPzl(elements.contenu, elements.dialogueQr, () => tournoi, () => onglet, { changer: changerLaRonde, jouer: elements.jouerLesPzl });
  // Les pendules du tournoi (interface/tournoi-pendules.js) : a la creation, puis dans Infos.
  const pendulesDuFormulaire = brancherLesPendulesDuFormulaire(elements.pendules, elements.choisirLesPendules);
  brancherLesPendulesDesInfos(elements.contenu, elements.choisirLesPendules, () => tournoi, (corrige) => {
    changer(corrige);
    afficher();
  });
  // Les PZL de ses tours, choisis d'avance (interface/tournoi-pzl-prevus.js), et les tournois prepares (interface/tournois-prepares.js).
  const pzlPrevus = brancherLesPzlPrevus(elements.pzlPrevus, elements.confirmer, () => elements.plateau.value);
  brancherLesTournoisPrepares(elements.prepares, {
    seriesImportees: pzlPrevus.afficher,
    lire: () => ({ ...lireLesChampsPrepares(elements), rondesTapees: rondesTapeesALaMain, variantesSuivantes: lireLesVariantesSuivantes(elements.variantesSuivantes), toutes: veutToutesLesVariantes(elements.variantesSuivantes), reglagesPendules: pendulesDuFormulaire.lire(), pzlPrevus: pzlPrevus.lire(), variantesPrevues: pzlPrevus.lireLesVariantes() }),
    poser(prepare) {
      poserLesChampsPrepares(elements, prepare);
      rondesTapeesALaMain = Boolean(prepare.rondesTapees);
      proposerLesVariantes(elements.variante, elements.plateau.value);
      montrerLesVariantesDuFormulaire(prepare.variantesSuivantes ?? [], Boolean(prepare.toutes));
      pendulesDuFormulaire.poser(prepare.reglagesPendules ?? null);
      pzlPrevus.poser(prepare.pzlPrevus, prepare.variantesPrevues);
      proposerLesRondes();
    },
  }, elements.confirmer);
  // La phase finale, depuis le Classement (interface/tournoi-finale.js).
  brancherLaPhaseFinale(elements.contenu, () => tournoi, (commence) => {
    changer(avecLesToursPrevus(commence));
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
  elements.poules.addEventListener('input', () => delete elements.poules.dataset.voulues);
  for (const champ of [elements.noms, elements.systeme, elements.poules, elements.format]) champ.addEventListener('input', proposerLesRondes);
  elements.plateau.addEventListener('change', () => proposerLesVariantes(elements.variante, elements.plateau.value));
  // Plusieurs variantes (interface/tournoi-variantes-suivantes.js) : aucune de plus au depart.
  montrerLesVariantesDuFormulaire([], false);
  for (const champ of elements.lieu) champ.addEventListener('input', () => proposerLesLieux(elements.lieu));
  elements.rondes.addEventListener('input', () => {
    rondesTapeesALaMain = true;
    montrerLesRondesPrevues();
  });
  for (const champ of [elements.rondes, elements.poules, elements.parties, elements.partiesMax, elements.niveauxParBille]) {
    for (const bouton of champ.parentElement.querySelectorAll('[data-pas]')) {
      bouton.addEventListener('click', () => {
        if (champ === elements.rondes) rondesTapeesALaMain = true;
        if (Number(bouton.dataset.pas) > 0) champ.stepUp();
        else champ.stepDown();
        if (champ === elements.rondes) montrerLesRondesPrevues();
        if (champ !== elements.poules) return;
        delete champ.dataset.voulues;
        proposerLesRondes();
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
    // Le plateau affiche, mais jamais a la place d'un reglage deja fait.
    if (!tournoi && !elements.variante.value && !lireLesVariantesSuivantes(elements.variantesSuivantes).length) elements.plateau.value = formeDuPlateau().nom;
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
