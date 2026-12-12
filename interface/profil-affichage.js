// Le PROFIL D'AFFICHAGE, premiere ligne de Reglages (moteur/profil-affichage.js) : il retient le reglage d'Abalone, celui
// du Grand Abalone, et les fenetres ouvertes au lancement (Reglages > Affichage > A l'ouverture). « KAAH (défaut) » est
// toujours la ; « Sauver... » en cree d'autres.
//
// Le reglage de chaque plateau reste lu par interface/reglages-profils.js (lireNomProfilActif) : ce profil-ci en garde la
// copie a reprendre quand on le choisit. Tout changement du reglage d'un plateau passe par ecrireStockageProfils, qui
// appelle retenirLesReglagesDesPlateaux : la copie suit toute seule (saab : une retouche cree set_kaah_<date>, le profil
// d'affichage le retient sans autre question).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : NOM_PROFIL_AFFICHAGE_DE_DEPART, completerProfilDAffichage
// (moteur/profil-affichage.js), renommerLAncienProfilDeDepart, fermerLesNomsDesIcones (meme fichier), lireStockageProfils, definirProfilActif (interface/reglages-profils.js) viennent de
// fichiers charges avant ou apres celui-ci (appeles seulement une fois la page chargee).

const CLE_PROFILS_AFFICHAGE = 'kaah-profils-affichage';

// Le reglage de chaque plateau tel qu'il est maintenant : celui que prend un profil d'affichage neuf.
function reglagesActuelsDesPlateaux() {
  const { actif, actifGrandAbalone } = lireStockageProfils();
  return { abalone: actif, grandAbalone: actifGrandAbalone };
}

function lireLesProfilsDAffichage() {
  let brut = {};
  try {
    brut = renommerLAncienProfilDeDepart(JSON.parse(window.localStorage.getItem(CLE_PROFILS_AFFICHAGE) ?? '{}'));
  } catch {
    // Illisible : on repart du profil de depart.
  }
  // Enregistre avec la marque au prochain changement ; d'ici la, refait a chaque lecture.
  const { nomsDesIconesFermes, profils } = fermerLesNomsDesIcones(brut);
  const depart = reglagesActuelsDesPlateaux();
  if (!(NOM_PROFIL_AFFICHAGE_DE_DEPART in profils)) profils[NOM_PROFIL_AFFICHAGE_DE_DEPART] = completerProfilDAffichage(undefined, depart);
  const actif = brut.actif in profils ? brut.actif : NOM_PROFIL_AFFICHAGE_DE_DEPART;
  for (const nom of Object.keys(profils)) profils[nom] = completerProfilDAffichage(profils[nom], depart);
  return { actif, profils, nomsDesIconesFermes };
}

function ecrireLesProfilsDAffichage(stockage) {
  try {
    window.localStorage.setItem(CLE_PROFILS_AFFICHAGE, JSON.stringify(stockage));
  } catch {
    // Tant que la page reste ouverte, le choix vaut quand meme.
  }
}

function ouvertureDuProfilDAffichage() {
  const { actif, profils } = lireLesProfilsDAffichage();
  return profils[actif].ouverture;
}

// Appele par ecrireStockageProfils (interface/reglages-profils.js) a chaque changement du reglage d'un plateau.
function retenirLesReglagesDesPlateaux(abalone, grandAbalone) {
  const stockage = lireLesProfilsDAffichage();
  const profil = stockage.profils[stockage.actif];
  if (profil.abalone === abalone && profil.grandAbalone === grandAbalone) return;
  stockage.profils[stockage.actif] = { ...profil, abalone, grandAbalone };
  ecrireLesProfilsDAffichage(stockage);
}

// Choisir un profil d'affichage : son reglage pour chaque plateau devient le reglage actif.
function choisirLeProfilDAffichage(nom) {
  const stockage = lireLesProfilsDAffichage();
  if (!(nom in stockage.profils)) return;
  ecrireLesProfilsDAffichage({ ...stockage, actif: nom });
  const { abalone, grandAbalone } = stockage.profils[nom];
  definirProfilActif(abalone, false);
  definirProfilActif(grandAbalone, true);
}

// `elements` : { select, sauver, supprimer, boutonReglages, cases: { aide, nomsDesIcones, mesParties } } ;
// `recharger()` : Reglages reprend le reglage du plateau affiche (interface/reglages.js, rechargerLeProfilActif).
function brancherLeProfilDAffichage(elements, recharger) {
  function remplir() {
    const { actif, profils } = lireLesProfilsDAffichage();
    elements.select.replaceChildren(
      ...Object.keys(profils).map((nom) => {
        const deDepart = nom === NOM_PROFIL_AFFICHAGE_DE_DEPART;
        const option = Object.assign(document.createElement('option'), { value: nom, textContent: deDepart ? `${nom} (défaut)` : nom, selected: nom === actif });
        option.classList.toggle('profil-ia-par-defaut', deDepart);
        return option;
      })
    );
    elements.select.classList.toggle('profil-ia-par-defaut', actif === NOM_PROFIL_AFFICHAGE_DE_DEPART);
    for (const [cle, caseACocher] of Object.entries(elements.cases)) caseACocher.checked = profils[actif].ouverture[cle];
  }

  elements.boutonReglages.addEventListener('click', remplir);
  elements.select.addEventListener('change', () => {
    choisirLeProfilDAffichage(elements.select.value);
    recharger();
    remplir();
  });

  for (const [cle, caseACocher] of Object.entries(elements.cases)) {
    caseACocher.addEventListener('change', () => {
      const stockage = lireLesProfilsDAffichage();
      const profil = stockage.profils[stockage.actif];
      stockage.profils[stockage.actif] = { ...profil, ouverture: { ...profil.ouverture, [cle]: caseACocher.checked } };
      ecrireLesProfilsDAffichage(stockage);
    });
  }

  // Une copie du profil choisi sous un autre nom, qui devient le profil choisi.
  elements.sauver.addEventListener('click', () => {
    const stockage = lireLesProfilsDAffichage();
    const nom = window.prompt("Nom de ce profil d'affichage :", '')?.trim();
    if (!nom) return;
    stockage.profils[nom] = { ...stockage.profils[stockage.actif] };
    ecrireLesProfilsDAffichage({ ...stockage, actif: nom });
    remplir();
  });

  elements.supprimer.addEventListener('click', () => {
    const stockage = lireLesProfilsDAffichage();
    const nom = stockage.actif;
    if (nom === NOM_PROFIL_AFFICHAGE_DE_DEPART) return window.alert(`« ${nom} » est le profil d'affichage de départ : il n'est pas supprimable.`);
    if (!window.confirm(`Supprimer le profil d'affichage « ${nom} » ? Ses réglages Abalone et Grand Abalone restent ; « ${NOM_PROFIL_AFFICHAGE_DE_DEPART} » est repris.`)) return;
    delete stockage.profils[nom];
    ecrireLesProfilsDAffichage(stockage);
    choisirLeProfilDAffichage(NOM_PROFIL_AFFICHAGE_DE_DEPART);
    recharger();
    remplir();
  });

  remplir();
}
