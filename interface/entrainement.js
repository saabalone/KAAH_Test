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
// enregistrerParcours, propositionsDeLaCeinture, reprendreLesJeuxDuDessus (moteur/entrainement-reprise.js)
// (interface/entrainement-partie.js), bilanDeLaCeinture, jeuxDejaGagnes
// (interface/entrainement-historique.js), ligneDeCeinture, descriptionDuGrade,
// etatEnModeCeinture, htmlDesPropositions, etatsDesJeux, sensDuJeuChoisi,
// consigneDeLaCeinture (interface/entrainement-ceintures.js),
// colorerIconeEntrainement (interface/entrainement-icone.js), TITRES_DES_MODES, JOUEUR_SANS_NOM, NOM_SELON_LE_MODE,
// retenirJoueurDEntrainement, lireJoueurDEntrainement, ouvertureDeLaBoiteEntrainement, dessinerApercuDeLEntrainement,
// brancherLeTableauDesReglages, brancherLeChoixDuMode (interface/entrainement-boite.js) viennent de fichiers charges avant celui-ci.

// `elements` : { pasGagnes, lignePasGagnes (la case « Pas encore gagnés d'abord »), bouton (l'icone), choix ({ dialogue, entrainement, ceinture, fermer } :
// la boite du choix du mode), dialogue, titre, explication, champ, nomsConnus,
// proprietaire, message, onglets (data-sorte), boutonTableau, tableauReglages ({ dialogue,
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
  let aLOuverture = false;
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

  function afficherTableau(nom) {
    const reglages = reglagesDeLEntrainement();
    const parcours = parcoursDuJoueur(nom, sorte);
    const regles = reglesDeSerieDuGrade(reglages, parcours.cible ?? parcours.ceinture, sorte, typesDe, (grade) => candidatsDe(grade, reglages));
    const aConfirmer = parcours.aConfirmer ? ceinturesAConfirmer(parcours) : [];
    const nouveaux = nouveauxPzl(nom, reglages);
    const echapperSignal = (texte) => String(texte).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
    const lignes = CEINTURES.map((_, grade) => {
      const bilan = bilanDeLaCeinture(nom, mode, sorte, grade);
      const compte = mode === 'ceinture' ? (parcours.gagnes[grade]?.length ? `${parcours.gagnes[grade].length} gagné(s)` : '') : bilan.reussis + bilan.rates ? `<span class="resultat-reussi">${bilan.reussis} ✓</span> <span class="resultat-rate">${bilan.rates} ✗</span>` : '';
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
    elements.tableau.innerHTML = `<table class="tableau-historique tableau-ceintures">${lignes.join('')}</table>`;
    dessinerApercuDeLEntrainement(elements.tableau, tousLesJeux().find((autre) => autre.nom === choisi));
  }

  function afficher() {
    const [titre, explication] = TITRES_DES_MODES[mode];
    elements.titre.textContent = titre;
    elements.explication.textContent = explication;
    for (const onglet of elements.onglets) onglet.classList.toggle('actif', onglet.dataset.sorte === sorte);
    const nom = joueur();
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
    if (!elements.tableau.hidden) afficherTableau(nom ?? JOUEUR_SANS_NOM);
  }

  elements.tableau.addEventListener('click', (evenement) => {
    const cible = evenement.target.closest('[data-viser], [data-ouvrir], [data-jeu], [data-sens], [data-fermer-apercu]');
    if (!cible || (!joueur() && !sansNomPermis())) return;
    if (cible.dataset.sens) return lancerLeJeu(cible);
    if (cible.matches('[data-fermer-apercu]')) choisi = null;
    else if (cible.dataset.jeu) choisi = cible.dataset.jeu === choisi ? null : cible.dataset.jeu;
    else {
      const grade = Number(cible.dataset.viser ?? cible.dataset.ouvrir);
      if (cible.dataset.viser) viserLaCeinture(grade);
      ouverte = ouverte === grade && cible.dataset.ouvrir ? null : grade;
      choisi = null;
    }
    afficher();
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
      ouverte = choisi = null;
      afficher();
    });
  }
  elements.champ.addEventListener('input', afficher);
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
  brancherLeTableauDesReglages(elements.boutonTableau, elements.tableauReglages, tableauReglages);
  elements.boutonHistorique.addEventListener('click', () => historique.ouvrir(joueur()));
  elements.fermer.addEventListener('click', () => elements.dialogue.close());
  elements.dialogue.addEventListener('close', () => {
    remettreLePlateauDeLEntrainement();
    colorerIconeEntrainement(elements.bouton);
  });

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
    aLOuverture = true;
    afficher();
    aLOuverture = false;
    elements.dialogue.showModal();
    // Fermee, la boite ne defile pas : le jeu choisi, sinon la ceinture ouverte, sous les yeux.
    (elements.tableau.querySelector('.bouton-jeu-propose.bouton-actif') ?? elements.tableau.querySelector('.ceinture-visee, .bouton-visee'))?.scrollIntoView({ block: 'center' });
  }

  colorerIconeEntrainement(elements.bouton);
  brancherLeChoixDuMode(elements.bouton, elements.choix, ouvrir);
  return { ouvrir };
}
