// La partie KAIGA de Reglages > Machine (saab, 2026-11-30 : « il n'y a pas les réglages de KAIGA dans Réglages/Machine ? » ;
// 2026-12-01 : « en fait il faut reprendre ce qui existe dans KAI ») : comme celle de KAI++ (interface/reglages-ia.js), un
// profil choisi dans la liste, Défaut, ce qu'il cherche, Nouveau, Supprimer, Exporter, Importer, son style et ses poids groupe
// apres groupe (moteur/kaiga.js, groupeDuPoidsKaiga). Une retouche reste un BROUILLON, en orange, jusqu'a Valider, qui en fait
// une nouvelle version du profil (vert : change a la derniere validation, jaune : a une plus ancienne) ; un profil integre ne
// change jamais, sa retouche en devient un nouveau (moteur/profils-kaiga.js). L'historique permet d'y revenir.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : moteur/profils-kaiga.js, moteur/historique-reglages.js,
// LIBELLES_DES_POIDS_KAIGA, CLES_DES_POIDS_KAIGA_PAR_GROUPE, groupeDuPoidsKaiga (moteur/kaiga.js), interface/profils-kaiga.js,
// brancherAppuiProlonge (interface/appui-prolonge.js), poserCouleurIA (interface/couleurs-ia.js), afficherHistorique
// (interface/historique-ia.js), marquerSiProfilParDefaut, suivreLeProfilParDefaut (interface/noms-profils-ia.js), formaterDateKAAWA (interface/sauvegarde.js), telechargerPartie, demarrerImportation
// (interface/fichiers.js), nomDisponible (moteur/corbeille.js), groupesQuiCommencent, colorerSelonLeGroupe
// (interface/groupes-ia.js) ne servent qu'une fois la page chargee.

function creerBoutonPas(sens, texte, etiquette) {
  const bouton = Object.assign(document.createElement('button'), { type: 'button', className: 'bouton-pas', textContent: texte });
  bouton.setAttribute('aria-label', etiquette);
  bouton.dataset.pas = String(sens);
  return bouton;
}

// Les poids encore a l'essai : caches hors d'une version de travail (styles.css, poids-ajout), comme les ajouts de KAI++.
// Finale et Piege n'en sont plus depuis qu'ils font Normal v2 (2026-12-07) : on doit voir ce qui le distingue de Normal v1.
const POIDS_KAIGA_DE_TRAVAIL = ['elagage'];

// Une ligne par poids, groupe apres groupe, chacun sous son titre et de sa couleur, comme KAI++. Renvoie { lignes, champs }.
function creerLesChampsDesPoidsKaiga(conteneur, retoucher) {
  const lignes = {};
  const champs = {};
  const debuts = groupesQuiCommencent(CLES_DES_POIDS_KAIGA_PAR_GROUPE, groupeDuPoidsKaiga);
  CLES_DES_POIDS_KAIGA_PAR_GROUPE.forEach((cle, rang) => {
    const groupe = groupeDuPoidsKaiga(cle);
    if (debuts[rang]) conteneur.append(Object.assign(colorerSelonLeGroupe(document.createElement('p'), groupe), { className: 'titre-groupe-ia', textContent: groupe.libelle }));
    const [libelle, explication, pas] = LIBELLES_DES_POIDS_KAIGA[cle];
    const ligne = Object.assign(document.createElement('label'), { className: 'ligne-couleur ligne-groupe-ia', title: explication });
    ligne.style.setProperty('--couleur-groupe-ia', groupe.couleur);
    if (POIDS_KAIGA_DE_TRAVAIL.includes(cle)) ligne.classList.add('poids-ajout');
    const champ = Object.assign(document.createElement('input'), { type: 'number', className: 'nombre-reglage', step: pas });
    const moins = creerBoutonPas(-1, '−', 'Moins');
    const plus = creerBoutonPas(1, '+', 'Plus');
    const nombre = Object.assign(document.createElement('span'), { className: 'nombre-avec-boutons' });
    nombre.append(moins, champ, plus);
    // Son abreviation, celle du nom de la machine (Fi, Pg...), comme KAI++ : un texte a part, que la traduction laisse tel quel.
    ligne.append(`${libelle} `, `(${CODES_DES_POIDS_KAIGA[cle]}) `, nombre);
    conteneur.append(ligne);
    lignes[cle] = ligne;
    champs[cle] = champ;
    champ.addEventListener('change', retoucher);
    for (const bouton of [moins, plus]) {
      // Un appui prolonge enchaine les pas, comme pour KAI++ (interface/appui-prolonge.js).
      brancherAppuiProlonge(bouton, () => {
        if (Number(bouton.dataset.pas) > 0) champ.stepUp();
        else champ.stepDown();
        champ.dispatchEvent(new Event('change'));
      });
    }
  });
  return { lignes, champs };
}

// `elements` : { select, defaut, description, nouveau, supprimer, exporter, importer, style, poids, valider, abandonner, note,
// historique, essai (interface/essai-kaiga.js : il suit les valeurs affichees) } (index.html).
function demarrerReglagesKaiga(elements) {
  if (!elements.poids) return { remplir: () => {} };
  reprendreLesAnciensPoidsKaiga(formaterDateKAAWA(new Date()));
  let nomActuel = lireProfilKaigaMontre();
  let brouillon = null; // les valeurs retouchees pas encore validees, ou null
  const profilActuel = () => trouverProfilKaiga(nomActuel) ?? trouverProfilKaiga(NOM_PROFIL_KAIGA_PAR_DEFAUT);
  const { lignes, champs } = creerLesChampsDesPoidsKaiga(elements.poids, () => retoucher());
  const couleurDuProfil = (profil, sonBrouillon = null) => couleurLaPlusForte(Object.values(couleursDesReglagesKaiga(profil, sonBrouillon)));

  function afficherValeurs(valeurs) {
    elements.style.value = valeurs.style;
    for (const cle of CLES_DES_POIDS_KAIGA_PAR_GROUPE) champs[cle].value = valeurs.poids[cle];
    elements.essai?.actualiser(valeurs);
  }
  const lireValeurs = () => ({ style: elements.style.value, poids: Object.fromEntries(CLES_DES_POIDS_KAIGA_PAR_GROUPE.map((cle) => [cle, Number(champs[cle].value)])) });

  // Chaque reglage, puis le profil dans la liste, l'Historique et le titre de la rubrique prennent la plus forte.
  function marquerCouleurs() {
    const profil = profilActuel();
    const couleurs = couleursDesReglagesKaiga(profil, brouillon);
    for (const cle of CLES_DES_POIDS_KAIGA_PAR_GROUPE) poserCouleurIA(lignes[cle], couleurs[cle]);
    poserCouleurIA(elements.style.closest('label'), couleurs.style);
    const duProfil = couleurLaPlusForte(Object.values(couleurs));
    for (const option of elements.select.options) poserCouleurIA(option, option.value === nomActuel ? duProfil : couleurDuProfil(trouverProfilKaiga(option.value)));
    poserCouleurIA(elements.select, duProfil);
    poserCouleurIA(elements.historique.closest('details').querySelector('summary'), duProfil);
    elements.valider.disabled = elements.abandonner.disabled = brouillon === null;
    elements.valider.classList.toggle('bouton-a-faire', brouillon !== null);
    if (brouillon !== null) elements.valider.classList.remove('bouton-valide');
  }

  function remplir() {
    const profils = listerProfilsKaiga();
    // Le profil d'une machine regardee dans la boite du nom (retenirProfilKaigaMontre), sauf retouche en cours.
    if (brouillon === null) nomActuel = lireProfilKaigaMontre();
    if (!profils.some((profil) => profil.nom === nomActuel)) nomActuel = NOM_PROFIL_KAIGA_PAR_DEFAUT;
    elements.select.replaceChildren(...profils.map((profil) => Object.assign(document.createElement('option'), { value: profil.nom, textContent: profil.nom, title: profil.description })));
    // Le profil par defaut en marron et « (défaut) », comme l'IA par defaut dans Reglages > KAI++.
    for (const option of elements.select.options) marquerSiProfilParDefaut(option, option.value, NOM_PROFIL_KAIGA_PAR_DEFAUT);
    elements.select.value = nomActuel;
    suivreLeProfilParDefaut(elements.select, NOM_PROFIL_KAIGA_PAR_DEFAUT);
    const profil = profilActuel();
    afficherValeurs(brouillon ?? profil);
    marquerCouleurs();
    afficherHistorique(elements.historique, lignesHistoriqueKaiga(profil), revenirALaVersion, (ligne) => `${profil.nom}${ligne.courante ? '' : ` _h${ligne.numero}`}`);
    elements.description.value = profil.description ?? '';
    elements.description.disabled = estProfilKaigaIntegre(nomActuel);
    elements.note.textContent = estProfilKaigaIntegre(nomActuel) ? 'Profil intégré : valider une retouche crée un nouveau profil (Normal v2…).' : '';
  }

  // Un brouillon en cours n'est jamais perdu sans le dire.
  function brouillonAbandonne() {
    if (brouillon === null) return true;
    if (!window.confirm('Abandonner les retouches pas encore validées (en orange) ?')) return false;
    brouillon = null;
    return true;
  }

  function choisir(nom) {
    elements.valider.classList.remove('bouton-valide');
    nomActuel = nom;
    brouillon = null;
    retenirProfilKaigaMontre(nom);
    remplir();
  }

  function retoucher() {
    const valeurs = DESCRIPTION_REGLAGES_KAIGA.valeurs(lireValeurs());
    brouillon = memesReglagesKaiga(valeurs, profilActuel()) ? null : valeurs;
    afficherValeurs(brouillon ?? profilActuel());
    marquerCouleurs();
  }
  elements.style.addEventListener('change', retoucher);

  elements.select.addEventListener('change', () => {
    if (brouillonAbandonne()) choisir(elements.select.value);
    else elements.select.value = nomActuel;
  });
  elements.defaut.addEventListener('click', () => {
    if (brouillonAbandonne()) choisir(NOM_PROFIL_KAIGA_PAR_DEFAUT);
  });

  elements.valider.addEventListener('click', () => {
    if (brouillon === null) return;
    const profil = profilActuel();
    const valide = validerUneRetoucheKaiga(profil, brouillon, formaterDateKAAWA(new Date()), listerProfilsKaiga());
    enregistrerProfilKaiga(valide, profil.nom);
    choisir(valide.nom);
    elements.valider.classList.add('bouton-valide');
  });
  elements.abandonner.addEventListener('click', () => choisir(nomActuel));

  // La description s'enregistre tout de suite, hors de l'historique (elle ne change pas son jeu).
  elements.description.addEventListener('change', () => {
    const profil = profilActuel();
    if (!estProfilKaigaIntegre(profil.nom)) enregistrerProfilKaiga({ ...profil, description: elements.description.value.trim() });
  });

  function revenirALaVersion(numero) {
    const profil = profilActuel();
    if ((numero === profil.courante && brouillon === null) || !brouillonAbandonne()) return;
    enregistrerProfilKaiga(choisirVersionKaiga(profil, numero));
    choisir(profil.nom);
  }

  brancherFichiersProfilsKaiga(elements, { profilActuel, brouillon: () => brouillon, brouillonAbandonne, choisir });
  remplir();
  return {
    remplir,
    // La boite du nom ouvre Reglages sur le profil de sa machine (interface/noms-joueurs.js).
    choisirProfil: (nom) => {
      if (nom !== nomActuel && trouverProfilKaiga(nom) && brouillonAbandonne()) choisir(nom);
    },
  };
}

// Nouveau (une copie du profil affiche, retouche comprise, au numero suivant de son style), Supprimer, Exporter, Importer.
function brancherFichiersProfilsKaiga(elements, { profilActuel, brouillon, brouillonAbandonne, choisir }) {
  elements.nouveau.addEventListener('click', () => {
    const valeurs = brouillon() ?? profilActuel();
    if (!brouillonAbandonne()) return;
    const profils = listerProfilsKaiga();
    const numeroDePoids = prochainJeuDePoidsKaiga(valeurs.style, profils);
    const nom = nomDisponible(nomDuProfilKaiga(valeurs.style, numeroDePoids), profils.map((profil) => profil.nom));
    const copie = { nom, style: valeurs.style, poids: valeurs.poids, numeroDePoids, description: '' };
    enregistrerProfilKaiga(demarrerHistorique(DESCRIPTION_REGLAGES_KAIGA, copie, formaterDateKAAWA(new Date()), `copie de ${profilActuel().nom}`));
    choisir(nom);
  });

  elements.supprimer.addEventListener('click', () => {
    const { nom } = profilActuel();
    if (estProfilKaigaIntegre(nom)) return window.alert('Les profils intégrés de KAIGA (Agressif v1, Normal v1, Défensif v1) ne sont pas supprimables.');
    if (!window.confirm(`Supprimer le profil KAIGA « ${nom} » ?`)) return;
    supprimerProfilKaiga(nom);
    choisir(NOM_PROFIL_KAIGA_PAR_DEFAUT);
  });

  // Le profil valide, historique compris (jamais le brouillon).
  elements.exporter.addEventListener('click', () => telechargerPartie({ ...profilActuel(), machine: MOTEUR_DU_GRAND_ABALONE }, `KAIGA_${profilActuel().nom}`, SOUS_DOSSIERS_DES_EXPORTS.profilsIA));

  // Un fichier de profil KAIGA (ses poids ont l'Éjection) ; un nom deja pris est numerote, jamais ecrase.
  elements.importer.addEventListener('click', () => {
    if (!brouillonAbandonne()) return;
    const refuser = () => window.alert("Ce fichier n'est pas un profil KAIGA lisible.");
    demarrerImportation((donnees) => {
      const profil = donnees?.poids && 'ejection' in donnees.poids ? lireProfilKaiga(donnees) : null;
      if (!profil) return refuser();
      // Un nom deja pris (le Normal v2 d'un autre appareil) : le numero suivant de son style, jamais deux machines au meme nom.
      const profils = listerProfilsKaiga();
      if (profils.some((existant) => existant.nom === profil.nom)) {
        profil.numeroDePoids = prochainJeuDePoidsKaiga(profil.style, profils);
        profil.nom = nomDisponible(nomDuProfilKaiga(profil.style, profil.numeroDePoids), profils.map((existant) => existant.nom));
      }
      enregistrerProfilKaiga(profil);
      choisir(profil.nom);
    }, refuser);
  });
}
