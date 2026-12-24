// La boite ENTRAINEMENT / CEINTURE (phase 36 ; saab, 2026-10-10 : « il faut que ce
// soit simple et intuitif : je mets mon nom, je clique sur Variante/PZL qui affiche le
// tableau des ceintures, et dès que je clique visée ça m'affiche pour choisir »).
// Deux modes, une meme boite (saab : « en mode Entraînement on choisit la ceinture
// qu'on veut ... en mode Ceinture on aura la même chose mais avec les séries à
// réussir ») : le nom, Variantes ou PZL, le tableau des reglages, l'historique, et le
// tableau des ceintures du joueur, la ceinture ouverte montrant ses jeux proposes.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : CEINTURES,
// KAA_PZL_SOLUTIONS (donnees/kaa-puzzles-solutions.js)
// typesDuJeu (moteur/entrainement.js), viserCeinture, ceinturesAConfirmer, tirerPropositions
// (moteur/entrainement-serie.js), reglesDeSerieDuGrade, nomsProposablesDuGrade,
// nombreDeJeuxProposes (moteur/entrainement-lecture.js),
// nomJoueurAutorise (moteur/nom-partie.js), estUnNomParDefaut (moteur/filtre-parties.js),
// afficherNomsConnus, retenirNomConnu, proprietaireCoche, definirProprietaire
// (interface/noms-connus.js), brancherSaisieNomJoueur (interface/noms-joueurs.js),
// demarrerReglagesEntrainement (interface/entrainement-reglages.js), htmlDeLAlerteDuProfil (interface/entrainement-alerte-profil.js),
// choisirProfilEntrainementActif, profilEntrainementIntegre (interface/profils-entrainement.js),
// reglagesDeLEntrainement (interface/profils-entrainement.js), parcoursDuJoueur,
// enregistrerParcours, propositionsDeLaCeinture, reprendreLesJeuxDuDessus, rendreLesJeuxPerdus (moteur/entrainement-reprise.js)
// (interface/entrainement-partie.js), bilanDeLaCeinture, jeuxDejaGagnes
// (interface/entrainement-historique.js), ligneDeCeinture, descriptionDuGrade,
// etatEnModeCeinture, htmlDesPropositions, etatsDesJeux, sensDuJeuChoisi,
// consigneDeLaCeinture (interface/entrainement-ceintures.js),
// colorerIconeEntrainement, montrerLaCeintureDuNom (interface/entrainement-icone.js), TITRES_DES_MODES, JOUEUR_SANS_NOM, NOM_SELON_LE_MODE,
// retenirJoueurDEntrainement, lireJoueurDEntrainement, ouvertureDeLaBoiteEntrainement, dessinerApercuDeLEntrainement,
// brancherLeTableauDesReglages, brancherLeChoixDuMode (interface/entrainement-boite.js) viennent de fichiers charges avant celui-ci.

// `elements` : { pasGagnes, lignePasGagnes (la case « Pas encore gagnés d'abord »), bouton (l'icone), choix ({ dialogue, entrainement, ceinture, fermer } :
// la boite du choix du mode), dialogue, titre, explication, champ, nomsConnus,
// options (la rubrique repliee du nom), nomDuTitre, ceinturesDuNom (l'icone de sa ceinture, dans le titre et au bout du champ), proprietaire, message, onglets (data-sorte), boutonTableau, tableauReglages ({ dialogue,
// corps, fermer }), boutonHistorique, tableau, fermer } ; `jeuxDuPlateau()` : { variantes, puzzles } du plateau de
// l'Entrainement (interface/profils-entrainement.js, plateauDeLEntrainement), ce qui existe.
// `lancer(jeu, position)` ; `historique` : demarrerHistoriqueDEntrainement ;
// `ouvrirListe` : demarrerListesEntrainement (interface/entrainement-listes.js) ;
// `ouvrirCeinturesJeux` : demarrerCeinturesJeux
// (interface/entrainement-ceintures-jeux.js) ; `confirmer`, `faireDeLaPlace` : pour le
// tableau des reglages (interface/entrainement-reglages.js). Renvoie { ouvrir(mode) }.
// `elements.plateau` : le choix Abalone / Grand Abalone (interface/plateau-des-listes.js ; saab, 2026-12-02 : « Fais le
// tableau des ceintures comme Abalone, avec toutes les variantes qu'on a déjà, je remplirai ensuite les niveaux ») : chacun a son
// profil, ses ceintures et son historique. En fermant, l'Entrainement revient au plateau de la partie affichee.
const CLE_PAS_GAGNES_D_ABORD = 'kaah-entrainement-pas-gagnes-d-abord';

function demarrerEntrainement(elements, jeuxDuPlateau, lancer, historique, ouvrirListe, ouvrirCeinturesJeux, { confirmer, faireDeLaPlace }) {
  let mode = 'ceinture';
  let sorte = 'variantes';
  let ouverte = null; // la ceinture dont on voit les jeux
  let choisi = null; // le jeu touche, montre en image
  let touchee = null; // { grade, nom, vientDEtreVisee } : la ceinture (et le jeu) touches dans un tableau, montres jusqu'au toucher suivant
  let aLOuverture = false;
  let rendus = null; // { nom, sorte, grade, nombre } : les jeux perdus a un ancien echec, rendus a cette ouverture
  let tirages = new Map(); // mode Entrainement : les propositions, tirees a l'ouverture
  brancherSaisieNomJoueur(elements.champ);
  const plateau = creerChoixDuPlateau(elements.plateau, () => {
    choisirPlateauDeLEntrainement(plateau.nom());
    ouverte = choisi = null;
    tirages = new Map();
    afficher();
  });
  // Les types d'un jeu (moteur/entrainement.js), pour les quotas par type.
  const typesDUnJeu = (laSorte, nom) => {
    const { variantes, puzzles } = jeuxDuPlateau();
    const jeu = (laSorte === 'variantes' ? variantes : puzzles).find((autre) => autre.nom === nom);
    return jeu ? typesDuJeu(laSorte, jeu) : [];
  };
  // Le tableau des reglages : il montre tout ; seule la version de travail le change
  // (saab : « ce tableau pourra rester dans _Test mais inactif »).
  const tableauReglages = demarrerReglagesEntrainement(elements.tableauReglages.corps, () => afficher(), {
    disposition: 'tableau',
    lectureSeule: !document.body.classList.contains('version-de-travail'),
    ouvrirListe,
    ouvrirCeinturesJeux,
    typesDUnJeu,
    choisir: (choix) => fermerLeTableauDesReglages(() => montrerLeChoix(choix)),
    confirmer,
    faireDeLaPlace,
  });

  function joueur() {
    const nom = nomJoueurAutorise(elements.champ.value);
    return nom && !estUnNomParDefaut(nom) ? nom : null;
  }
  const sansNomPermis = () => mode === 'entrainement';

  const tousLesJeux = () => jeuxDuPlateau()[sorte === 'variantes' ? 'variantes' : 'puzzles'];

  const typesDe = (nom) => typesDUnJeu(sorte, nom);

  // Ce qu'un grade propose sur cet appareil (moteur/entrainement-lecture.js).
  const candidatsDe = (grade, reglages) => nomsProposablesDuGrade(reglages, grade, sorte, tousLesJeux(), KAA_PZL_SOLUTIONS);
  // Les PZL ajoutes aux ceintures deja acquises (interface/entrainement-nouveaux.js).
  const nouveauxPzl = (nom, reglages) => (sorte === 'pzl' ? nouveauxPzlAValider(nom, (grade) => candidatsDe(grade, reglages)) : []);

  function propositions(grade, reglages) {
    const regle = reglages.ceintures[grade][sorte] ?? {};
    // En Entrainement, a sa plus haute ceinture reussie : les nouveaux PZL imposes, meme
    // ceux ajoutes a une ceinture plus basse.
    const nouveaux = mode === 'entrainement' && joueur() && grade === parcoursDuJoueur(joueur(), sorte).ceinture ? nouveauxPzl(joueur(), reglages) : [];
    const candidats = [...new Set([...candidatsDe(grade, reglages), ...nouveaux])];
    const { imposes: imposesDuGrade = [], quotas = {} } = regle;
    const imposes = [...new Set([...imposesDuGrade, ...nouveaux])];
    const nombre = nombreDeJeuxProposes(reglages, grade, sorte);
    if (mode === 'ceinture') return propositionsDeLaCeinture(joueur(), sorte, grade, candidats, { imposes, quotas, typesDe }, nombre);
    const cle = `${sorte}|${grade}`;
    // Le jeu qu'on vient de jouer reste parmi les propositions (pour sa revanche).
    const garde = choisi && candidats.includes(choisi) ? [choisi] : [];
    const gagnes = elements.pasGagnes.checked && joueur() ? jeuxDejaGagnes(joueur(), sorte, parcoursDuJoueur(joueur(), sorte).gagnes) : null;
    const prioritaires = gagnes ? candidats.filter((nom) => !gagnes.has(nom)) : [];
    if (!tirages.has(cle)) tirages.set(cle, tirerPropositions(candidats, { imposes: [...imposes, ...garde], quotas, typesDe, prioritaires }, nombre));
    return tirages.get(cle);
  }

  // A l'ouverture : le jeu suivant si le dernier est fini (saab, 2026-12-20 : « mettre le focus sur le suivant au lieu de scroller
  // pour en trouver un »). En Ceinture, « fini » : reussi, dans ses deux sens s'il le faut ; sinon il reste choisi.
  function passerAuSuivant(jeux) {
    const rang = jeux.findIndex((jeu) => jeu.nom === choisi);
    const fini = mode === 'ceinture' ? jeux[rang]?.etat !== 'libre' : dernierJeuDEntrainement()?.date === 'fini';
    if (fini) choisi = [...jeux.slice(rang + 1), ...jeux.slice(0, Math.max(rang, 0))].find((jeu) => jeu.etat === 'libre')?.nom ?? null;
  }

  // Les jeux perdus a un ancien echec (moteur/entrainement-reprise.js) : rendus des que la boite les montre, et dits tant
  // qu'elle reste ouverte.
  function rendreSesJeux(nom) {
    const reglages = reglagesDeLEntrainement();
    const avant = parcoursDuJoueur(nom, sorte);
    if (avant.cible === null) return;
    const regles = reglesDeSerieDuGrade(reglages, avant.cible, sorte, typesDe, (grade) => candidatsDe(grade, reglages));
    const { parcours, rendus: nombre } = rendreLesJeuxPerdus(avant, regles, candidatsDe(avant.cible, reglages));
    if (nombre === 0) return;
    enregistrerParcours(nom, sorte, parcours);
    rendus = { nom, sorte, grade: avant.cible, nombre };
  }
  function direLesJeuxRendus(nom) {
    if (rendus?.nom !== nom || rendus.sorte !== sorte) return;
    const ligne = elements.tableau.querySelector(`tr[data-grade="${rendus.grade}"]`);
    ligne.insertAdjacentHTML('afterend', `<tr class="message-choix-entrainement"><td colspan="4">Jeux réussis rendus : ${rendus.nombre}. Un jeu raté ne fait plus perdre les autres.</td></tr>`);
  }

  function afficherTableau(nom) {
    const reglages = reglagesDeLEntrainement();
    const parcours = parcoursDuJoueur(nom, sorte);
    const regles = reglesDeSerieDuGrade(reglages, parcours.cible ?? parcours.ceinture, sorte, typesDe, (grade) => candidatsDe(grade, reglages));
    const aConfirmer = parcours.aConfirmer ? ceinturesAConfirmer(parcours) : [];
    const nouveaux = nouveauxPzl(nom, reglages);
    const echapperSignal = (texte) => String(texte).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
    const lignes = CEINTURES.map((_, grade) => {
      const bilan = bilanDeLaCeinture(nom, mode, sorte, grade);
      const compte = mode === 'ceinture' ? (parcours.gagnes[grade]?.length ? `<span title="Les jeux déjà gagnés à cette ceinture, toutes séries confondues">${parcours.gagnes[grade].length} déjà gagné(s)</span>` : '') : bilan.reussis + bilan.rates ? `<span class="resultat-reussi">${bilan.reussis} ✓</span> <span class="resultat-rate">${bilan.rates} ✗</span>` : '';
      // Sous une ceinture acquise : quand, dans quelle version, contre quelle machine (interface/entrainement-historique.js).
      const obtention = mode === 'ceinture' && grade <= parcours.ceinture ? texteDeLObtention(obtentionDeLaCeinture(nom, sorte, grade)) : '';
      const etat = mode === 'ceinture' ? etatEnModeCeinture(parcours, grade, regles, aConfirmer) + obtention : `<button class="bouton-dialogue${grade === ouverte ? ' bouton-actif' : ''}" type="button" data-ouvrir="${grade}">Choisir</button>`;
      const estOuverte = grade === ouverte && (mode === 'entrainement' || aConfirmer.includes(grade) || (grade === parcours.cible && !parcours.aConfirmer));
      const vue = { mode, sorte };
      const jeux = estOuverte ? etatsDesJeux(vue, grade, parcours, regles, propositions(grade, reglages), reglages.ceintures[grade][sorte]?.imposes ?? []) : [];
      if (estOuverte && aLOuverture) passerAuSuivant(jeux);
      const sens = choisi ? sensDuJeuChoisi(vue, grade, parcours, choisi, jeux.find((jeu) => jeu.nom === choisi)?.etat ?? 'libre', sensSeulEnCours(parcours, grade, regles)) : [];
      const html = estOuverte ? htmlDesPropositions({ sorte, grade, consigne: consigneDeLaCeinture(vue, grade, parcours, regles), jeux, choisi, sens }) : '';
      const signal = grade === parcours.ceinture ? signalDesNouveauxPzl(nouveaux, echapperSignal) : '';
      return ligneDeCeinture({ grade, description: descriptionDuGrade(reglages, grade, sorte, candidatsDe(grade, reglages).length) + signal, etat, compte, ouverte: estOuverte, propositions: html });
    });
    // La liste des jeux defile sur elle-meme (styles.css) : redessinee, elle reste ou on l'avait laissee.
    const listes = () => [...elements.tableau.querySelectorAll('[data-liste-de]')];
    const defilements = new Map(listes().map((liste) => [liste.dataset.listeDe, liste.scrollTop]));
    elements.tableau.innerHTML = `<table class="tableau-historique tableau-ceintures">${lignes.join('')}</table>`;
    for (const liste of listes()) liste.scrollTop = defilements.get(liste.dataset.listeDe) ?? 0;
    dessinerApercuDeLEntrainement(elements.tableau, tousLesJeux().find((autre) => autre.nom === choisi));
  }

  function afficher() {
    const [titre, explication] = TITRES_DES_MODES[mode];
    elements.titre.textContent = titre;
    elements.explication.textContent = explication;
    for (const onglet of elements.onglets) onglet.classList.toggle('actif', onglet.dataset.sorte === sorte);
    const nom = joueur();
    if (nom && mode === 'ceinture') rendreSesJeux(nom);
    elements.nomDuTitre.textContent = nom ?? '';
    // Sa ceinture a cote de son nom, tout de suite (saab, 2026-12-23).
    for (const place of elements.ceinturesDuNom) montrerLaCeintureDuNom(elements.bouton, place, nom);
    elements.proprietaire.checked = Boolean(nom) && nom === proprietaireCoche();
    elements.proprietaire.disabled = !nom;
    elements.lignePasGagnes.hidden = mode !== 'entrainement';
    // Le hasard n'est que dans les machines des Variantes d'Abalone (moteur/niveaux-ceinture.js).
    elements.noteHasard.hidden = sorte !== 'variantes' || plateauDeLEntrainement() !== FORME_ABALONE.nom;
    colorerIconeEntrainement(elements.bouton);
    elements.alerteProfil.innerHTML = htmlDeLAlerteDuProfil();
    elements.champ.placeholder = NOM_SELON_LE_MODE[mode].exemple;
    elements.message.textContent = NOM_SELON_LE_MODE[mode].message;
    elements.message.hidden = Boolean(nom);
    // Sans nom, l'Entrainement montre les ceintures d'un nouveau joueur.
    elements.tableau.hidden = !nom && !sansNomPermis();
    if (elements.tableau.hidden) return;
    afficherTableau(nom ?? JOUEUR_SANS_NOM);
    if (mode === 'ceinture') direLesJeuxRendus(nom);
    if (touchee) montrerLaCeintureTouchee();
  }

  elements.tableau.addEventListener('click', (evenement) => {
    if (evenement.target.closest('[data-en-entrainement]')) {
      mode = 'entrainement';
      return montrerLeChoix(touchee);
    }
    const cible = evenement.target.closest('[data-viser], [data-ouvrir], [data-jeu], [data-sens], [data-fermer-apercu]');
    if (!cible || (!joueur() && !sansNomPermis())) return;
    if (cible.dataset.sens) return lancerLeJeu(cible);
    const voulue = touchee;
    touchee = null;
    if (cible.matches('[data-fermer-apercu]')) choisi = null;
    else if (cible.dataset.jeu) choisi = cible.dataset.jeu === choisi ? null : cible.dataset.jeu;
    else {
      const grade = Number(cible.dataset.viser ?? cible.dataset.ouvrir);
      if (cible.dataset.viser) viserLaCeinture(grade);
      ouverte = ouverte === grade && cible.dataset.ouvrir ? null : grade;
      // Viser la ceinture touchee dans un tableau : le jeu touche avec elle s'ouvre aussi.
      choisi = cible.dataset.viser && voulue?.grade === grade ? voulue.nom : null;
    }
    afficherAvecLeJeu(choisi);
    // La ceinture qu'on vient d'ouvrir en haut : ses jeux sont dessous, sous les yeux.
    if (!cible.dataset.jeu && !cible.matches('[data-fermer-apercu]')) elements.tableau.querySelector('.ceinture-visee')?.scrollIntoView({ block: 'start' });
  });

  // Les jeux gagnes a la ceinture juste au-dessus comptent pour celle-ci (moteur/entrainement-reprise.js).
  function viserLaCeinture(grade) {
    const reglages = reglagesDeLEntrainement();
    const candidats = (autre) => candidatsDe(autre, reglages);
    const regles = reglesDeSerieDuGrade(reglages, grade, sorte, typesDe, candidats);
    enregistrerParcours(joueur(), sorte, reprendreLesJeuxDuDessus(viserCeinture(parcoursDuJoueur(joueur(), sorte), grade), regles, candidats(grade)));
  }

  function lancerLeJeu(bouton) {
    const position = tousLesJeux().find((jeu) => jeu.nom === bouton.dataset.nom);
    if (!position) return;
    const nom = joueur() ?? JOUEUR_SANS_NOM;
    retenirJoueurDEntrainement(nom);
    retenirNomConnu(nom);
    elements.dialogue.close();
    lancer({ joueur: nom, mode, sorte, ceinture: Number(bouton.dataset.ceinture), sens: bouton.dataset.sens }, position);
  }

  for (const onglet of elements.onglets) {
    onglet.addEventListener('click', () => {
      sorte = onglet.dataset.sorte;
      ouverte = choisi = touchee = null;
      afficher();
    });
  }
  // Le nom et les options sont en haut de ce qui defile : depliees, on les amene sous les yeux.
  elements.options.addEventListener('toggle', () => {
    if (elements.options.open) elements.tableau.parentElement.scrollTop = 0;
  });
  elements.champ.addEventListener('input', afficher);
  // Le nom fini d'ecrire (jamais lettre par lettre), la ceinture touchee dans un tableau est visee.
  const viserAvecCeNom = () => touchee && joueur() && viserLaCeintureTouchee();
  elements.champ.addEventListener('change', viserAvecCeNom);
  elements.nomsConnus.addEventListener('click', viserAvecCeNom); // un nom pris dans la liste
  elements.alerteProfil.addEventListener('click', (evenement) => {
    if (!evenement.target.closest('[data-profil-integre]')) return;
    choisirProfilEntrainementActif(profilEntrainementIntegre().nom);
    afficher();
  });
  // Retenue sur l'appareil (saab, 2026-12-15 : « oui choix en priorité ») ; les propositions se tirent de nouveau.
  elements.pasGagnes.checked = localStorage.getItem(CLE_PAS_GAGNES_D_ABORD) === 'oui';
  elements.pasGagnes.addEventListener('change', () => {
    localStorage.setItem(CLE_PAS_GAGNES_D_ABORD, elements.pasGagnes.checked ? 'oui' : 'non');
    tirages = new Map();
    afficher();
  });
  elements.proprietaire.addEventListener('change', () => {
    definirProprietaire(elements.proprietaire.checked ? joueur() : null);
    afficher();
  });
  const fermerLeTableauDesReglages = brancherLeTableauDesReglages(elements.boutonTableau, elements.tableauReglages, tableauReglages);
  elements.boutonHistorique.addEventListener('click', () => historique.ouvrir(joueur()));
  elements.fermer.addEventListener('click', () => elements.dialogue.close());
  elements.dialogue.addEventListener('close', () => {
    remettreLePlateauDeLEntrainement();
    colorerIconeEntrainement(elements.bouton);
  });

  // Une ceinture, et peut-etre un jeu, touches dans le tableau des reglages (saab, 2026-12-23) : ouverts ici, prets a jouer. En
  // Ceinture, elle devient la visee (« puis encore clic sur viser, c'est bcp de clics, non? »), avec les jeux de sa serie.
  function montrerLeChoix({ grades, sorte: nouvelleSorte = sorte, nom = null, grade = laCeintureParmi(grades, nouvelleSorte) }) {
    sorte = nouvelleSorte;
    tirages.delete(`${sorte}|${grade}`); // le jeu choisi entre dans les propositions
    ouverte = grade;
    touchee = { grade, nom };
    afficherAvecLeJeu(nom);
    if (elements.tableau.hidden) {
      // La Ceinture attend un nom : son champ, sous les yeux ; la ceinture touchee se montre des qu'il est ecrit.
      elements.options.open = true;
      return elements.champ.focus();
    }
    viserLaCeintureTouchee();
  }

  // Seule l'image du jeu a ete touchee : la ceinture visee (en Entrainement, celle qu'on voyait ouverte) si elle le propose.
  function laCeintureParmi(grades, laSorte) {
    const { cible, ceinture } = parcoursDuJoueur(joueur() ?? JOUEUR_SANS_NOM, laSorte);
    return ceintureDuJeuTouche(grades, mode === 'ceinture' ? cible : (ouverte ?? ceinture), ceinture);
  }

  function viserLaCeintureTouchee() {
    if (elements.tableau.querySelector(`[data-viser="${touchee.grade}"]`)) {
      viserLaCeinture(touchee.grade);
      touchee.vientDEtreVisee = true;
      afficherAvecLeJeu(touchee.nom);
    }
    montrerLeJeuOuLaCeinture();
  }

  // `nom` : le jeu a ouvrir ; pas dans la liste, aucun n'est choisi.
  function afficherAvecLeJeu(nom) {
    choisi = nom;
    afficher();
    if (!nom || jeuEstPropose(nom)) return;
    choisi = null;
    afficher();
  }
  const jeuEstPropose = (nom) => [...elements.tableau.querySelectorAll('[data-jeu]:not(:disabled)')].some((bouton) => bouton.dataset.jeu === nom);

  // La ceinture touchee dans un tableau, entouree, et dessous ce qu'il faut faire si elle ne se joue pas tout de suite (saab,
  // 2026-12-23 : « ça ouvre la boite mais pas sur celle choisie »).
  function montrerLaCeintureTouchee() {
    const ligne = elements.tableau.querySelector(`tr[data-grade="${touchee.grade}"]`);
    const viser = ligne.querySelector('[data-viser]');
    ligne.classList.add('ceinture-touchee');
    viser?.classList.add('bouton-a-faire');
    const message = messageDuChoixDuTableau({ ouverte: ligne.classList.contains('ceinture-visee'), aViser: viser !== null, vientDEtreVisee: touchee.vientDEtreVisee, jeuAbsent: touchee.nom !== null && !jeuEstPropose(touchee.nom) });
    if (message) ligne.insertAdjacentHTML('afterend', `<tr class="message-choix-entrainement"><td colspan="4">${message}</td></tr>`);
  }

  // Le jeu choisi sous les yeux, sinon la ceinture ouverte en haut : ses jeux se voient dessous ; sinon la prochaine a viser.
  function montrerLeJeuOuLaCeinture() {
    const jeu = elements.tableau.querySelector('.bouton-jeu-propose.bouton-actif');
    if (jeu) jeu.scrollIntoView({ block: 'center' });
    else (elements.tableau.querySelector('.ceinture-touchee') ?? elements.tableau.querySelector('.ceinture-visee, .bouton-visee') ?? elements.tableau.querySelector('[data-viser]')?.closest('tr'))?.scrollIntoView({ block: 'start' });
    // Telephone couche : l'image du jeu n'y est pas figee en bas (styles.css), elle passe avant la liste.
    elements.tableau.querySelector('.choix-jeu-entrainement')?.scrollIntoView({ block: 'nearest' });
  }

  // Ouvre la boite dans `mode` : le dernier joueur, et la ceinture du dernier jeu de ce
  // mode (en Entrainement : la derniere essayee, la blanche au depart).
  function ouvrir(nouveauMode) {
    mode = nouveauMode;
    plateau.auPlateauDeLaPartie();
    choisirPlateauDeLEntrainement(plateau.nom());
    elements.champ.value = lireJoueurDEntrainement();
    ({ sorte, ouverte, choisi } = ouvertureDeLaBoiteEntrainement(mode, plateau.nom(), joueur(), sorte));
    tirages = new Map();
    afficherNomsConnus(elements.nomsConnus, elements.champ);
    // Le nom et les options sont replies, sauf si la Ceinture attend un nom.
    elements.options.open = !joueur() && !sansNomPermis();
    touchee = rendus = null;
    aLOuverture = true;
    afficher();
    aLOuverture = false;
    elements.dialogue.showModal();
    montrerLeJeuOuLaCeinture(); // seulement maintenant : fermee, la boite ne defile pas
  }

  colorerIconeEntrainement(elements.bouton);
  brancherLeChoixDuMode(elements.bouton, elements.choix, ouvrir);
  return { ouvrir };
}
