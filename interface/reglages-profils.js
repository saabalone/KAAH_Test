// Stockage des reglages (phase 22, corrigee) : plusieurs PROFILS nommes,
// comme les fichiers `settings_N.json` de KAAWA et son menu "Setting ▾" (X
// vert = actif, X rouge = supprimer, KAA_aide.txt chapitre 2). Separe de
// interface/reglages.js (qui ne fait qu'ouvrir la boite et reagir aux
// boutons) pour une seule raison : la regle des 200 lignes.
//
// « KAAWA » (avant le 16/11 : « Défaut ») n'est PAS un profil enregistre : c'est REGLAGES_PAR_DEFAUT
// (moteur/reglages.js) lui-meme, toujours disponible, jamais modifie —
// l'ecart de secours qui manquait avant cette correction (saab : "je ne
// peux plus retrouver les reglages d'origine"). Un profil enregistre, lui,
// garde exactement ce qu'on a Sauve : Annuler y revient, Defaut revient au
// PROGRAMME, jamais l'un a la place de l'autre (saab, "attention, on ne
// revient pas au fichier par defaut").
//
// Les reglages INTEGRES Lune, Terre, Soleil et Mars (saab, 2026-10-23 et 2026-11-30 ; moteur/reglages-integres.js) sont
// comme Défaut : toujours la, jamais modifies ; Terre est actif sur un appareil neuf (NOM_REGLAGES_DE_DEPART), Mars au
// Grand Abalone (NOM_REGLAGES_DU_GRAND_ABALONE).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : REGLAGES_PAR_DEFAUT,
// fusionnerReglages (moteur/reglages.js), REGLAGES_INTEGRES, NOM_REGLAGES_DE_DEPART,
// reglagesIntegres (moteur/reglages-integres.js) et formaterDateKAAWA
// (interface/sauvegarde.js) viennent de fichiers charges avant celui-ci
// dans index.html.

const CLE_PROFILS_REGLAGES = 'kaah-reglages-profils';
// Les reglages d'origine de KAAWA, « KAAWA » depuis le 16/11 (saab : « Fais le 1 et 2 ») : avant, « Défaut », que l'on confondait
// avec Terre, le reglage de depart de KAAH, et avec le bouton Défaut. Un appareil reste sur l'ancien nom passe au nouveau.
const NOM_PROFIL_DEFAUT = 'KAAWA';
const ANCIEN_NOM_PROFIL_DEFAUT = 'Défaut';
const NOMS_REGLAGES_INTEGRES = [NOM_PROFIL_DEFAUT, ...Object.keys(REGLAGES_INTEGRES)];
const estReglageIntegre = (nom) => NOMS_REGLAGES_INTEGRES.includes(nom);

// CHAQUE PLATEAU SON REGLAGE ACTIF (saab, 2026-11-30 : « il faudra pouvoir choisir le profil différent pour Abalone et
// GA ») : `actif` pour Abalone, `actifGrandAbalone` pour le Grand Abalone (Mars au depart, moteur/reglages-integres.js).
// Les profils eux-memes sont communs : choisir, creer ou retoucher un reglage vaut pour le plateau de la partie affichee
// (auGrandAbalone, moteur/creation-partie.js).
// `grandAbalone` : le plateau voulu, celui de la partie affichee par defaut (Reglages montre aussi l'autre : saab, 2026-11-30 :
// « mettre 2 lignes pour le réglage des profile Abalone et GA »).
const cleDuProfilActif = (grandAbalone = auGrandAbalone()) => (grandAbalone ? 'actifGrandAbalone' : 'actif');
const reglageDeDepartDuPlateau = (grandAbalone = auGrandAbalone()) => (grandAbalone ? NOM_REGLAGES_DU_GRAND_ABALONE : NOM_REGLAGES_DE_DEPART);

function lireStockageProfils() {
  try {
    const brut = JSON.parse(window.localStorage.getItem(CLE_PROFILS_REGLAGES) ?? '{}');
    const actif = brut.actif === ANCIEN_NOM_PROFIL_DEFAUT ? NOM_PROFIL_DEFAUT : brut.actif;
    return { actif: actif ?? NOM_REGLAGES_DE_DEPART, actifGrandAbalone: brut.actifGrandAbalone ?? NOM_REGLAGES_DU_GRAND_ABALONE, profils: brut.profils ?? {} };
  } catch {
    return { actif: NOM_REGLAGES_DE_DEPART, actifGrandAbalone: NOM_REGLAGES_DU_GRAND_ABALONE, profils: {} };
  }
}

function ecrireStockageProfils(stockage) {
  try {
    window.localStorage.setItem(CLE_PROFILS_REGLAGES, JSON.stringify(stockage));
  } catch {
    // Tant que la page reste ouverte, le changement vaut quand meme.
  }
  // Le profil d'affichage choisi retient le reglage de chaque plateau (interface/profil-affichage.js).
  retenirLesReglagesDesPlateaux(lireNomProfilActif(false), lireNomProfilActif(true));
}

// « Défaut » d'abord (toujours en tete, comme dans KAAWA), les autres integres, puis les profils
// enregistres dans leur ordre de creation (un des leurs au nom d'un integre s'efface devant lui).
function listerNomsProfils() {
  return [...NOMS_REGLAGES_INTEGRES, ...Object.keys(lireStockageProfils().profils).filter((nom) => !estReglageIntegre(nom))];
}

function lireNomProfilActif(grandAbalone = auGrandAbalone()) {
  const stockage = lireStockageProfils();
  const actif = stockage[cleDuProfilActif(grandAbalone)];
  // Un profil peut avoir ete supprime ailleurs (autre onglet) : retombe sur
  // celui du depart plutot que de pointer vers rien.
  return estReglageIntegre(actif) || actif in stockage.profils ? actif : reglageDeDepartDuPlateau(grandAbalone);
}

// Les reglages REELLEMENT actifs en ce moment : ceux du profil actif,
// fusionnes sur les defauts (un profil enregistre avant l'ajout d'une
// nouvelle cle, ex. hole_color, retrouve quand meme sa valeur par defaut —
// meme garantie que fusionnerReglages).
function lireReglagesActifs() {
  const reglages = lireReglagesDuProfil(lireNomProfilActif());
  return { ...reglages, kaah: { ...reglages.kaah, horizontal_clocks: pendulesHorizontalesDeLAppareil(reglages.kaah.horizontal_clocks) } };
}

// Pendules et Occ a l'horizontale : un choix de l'appareil, plus du profil (saab, 2026-12-16 : le nom sur le plateau dit
// son apparence, « Terre car le plateau est bleu » ; la changer creait set_kaah_<date>). La premiere fois, celle du
// profil actif est retenue : rien ne change a l'arrivee, et changer de profil ensuite ne la change plus.
const CLE_PENDULES_HORIZONTALES = 'kaah-pendules-horizontales';
function pendulesHorizontalesDeLAppareil(celleDuProfil) {
  try {
    const choix = window.localStorage.getItem(CLE_PENDULES_HORIZONTALES);
    if (choix !== null) return choix === 'oui';
    definirPendulesHorizontales(celleDuProfil);
    return celleDuProfil;
  } catch {
    return celleDuProfil;
  }
}
function definirPendulesHorizontales(horizontales) {
  try {
    window.localStorage.setItem(CLE_PENDULES_HORIZONTALES, horizontales ? 'oui' : 'non');
  } catch {
    // Sans stockage, le choix ne tient pas apres le rechargement : rien d'autre a faire.
  }
}

function lireReglagesDuProfil(nom) {
  if (nom === NOM_PROFIL_DEFAUT) return REGLAGES_PAR_DEFAUT;
  if (estReglageIntegre(nom)) return reglagesIntegres(nom);
  const profils = lireStockageProfils().profils;
  return nom in profils ? fusionnerReglages(profils[nom]) : REGLAGES_PAR_DEFAUT;
}

// Ecrase le profil ACTIF avec `reglages` — jamais un integre (Défaut, Lune,
// Terre, Soleil, immuables) : appeler ceci sur l'un d'eux cree plutot un
// nouveau profil, exactement comme KAAWA (Sauver sur Defaut equivaut a
// Sous...). Renvoie le nom reellement utilise.
function sauverProfilActif(reglages) {
  const nom = lireNomProfilActif();
  if (estReglageIntegre(nom)) return creerProfil(nomProfilParDefaut(), reglages);
  const stockage = lireStockageProfils();
  stockage.profils[nom] = reglages;
  ecrireStockageProfils(stockage);
  return nom;
}

// Le nom qu'un reglage retouche sur Défaut prend TOUT SEUL (saab, correctif
// "en direct") : `set_kaah_<date du jour>`, jamais "Mes réglages (n)" — la
// meme date tant qu'on retouche le MEME jour (creerProfil ecrase alors ce
// meme profil, exactement comme on ne change jamais la date d'un fichier
// deja enregistre) ; un jour different redonne naturellement un nom
// different, donc un NOUVEAU profil, jamais le meme fichier reetiquete. Un
// nom fixe et distinct reste toujours possible via "Sauver..." (saab :
// "si on fait Sauver..., on pourra changer ce titre").
function nomProfilParDefaut() {
  return `set_kaah_${formaterDateKAAWA(new Date())}`;
}

// Cree (ou ecrase) le profil `nom` avec `reglages`, le rend actif, et
// renvoie ce meme nom.
function creerProfil(nom, reglages) {
  const stockage = lireStockageProfils();
  stockage.profils[nom] = reglages;
  stockage[cleDuProfilActif()] = nom;
  ecrireStockageProfils(stockage);
  return nom;
}

function definirProfilActif(nom, grandAbalone = auGrandAbalone()) {
  const stockage = lireStockageProfils();
  stockage[cleDuProfilActif(grandAbalone)] = estReglageIntegre(nom) || nom in stockage.profils ? nom : reglageDeDepartDuPlateau(grandAbalone);
  ecrireStockageProfils(stockage);
}

// Lune -> Terre, une seule fois (saab, 2026-10-28 : « Tu peux même changer Lune en Terre comme ça ça se verra bien
// qu'il y a eu des modifs, et ceux qui avaient leurs réglages devront pouvoir les retrouver ») : un appareil reste
// sur Lune, l'ancien reglage de depart, passe sur Terre ; un profil a soi, Défaut ou Soleil ne bougent pas. Vrai
// s'il vient de passer : la page le dit, et propose de revenir a Lune (definirProfilActif).
const ANCIEN_REGLAGE_DE_DEPART = 'Lune';
const CLE_PASSAGE_A_TERRE = 'kaah-reglages-passage-terre';
function passerDeLAncienReglageDeDepart() {
  try {
    if (window.localStorage.getItem(CLE_PASSAGE_A_TERRE)) return false;
    window.localStorage.setItem(CLE_PASSAGE_A_TERRE, '1');
  } catch {
    return false; // sans stockage, rien a faire passer
  }
  const stockage = lireStockageProfils();
  if (stockage.actif !== ANCIEN_REGLAGE_DE_DEPART) return false;
  ecrireStockageProfils({ ...stockage, actif: NOM_REGLAGES_DE_DEPART });
  return true;
}

// Terre a Abalone et Mars au Grand Abalone, une seule fois, a l'arrivee des reglages par plateau (saab, 2026-11-30 :
// « Il faut aussi qu'au chargement de la version ils soient actifs, ceux qui veulent revenir à leur profil le feront »).
// Renvoie le reglage d'Abalone qu'on quitte (la page le dit, et propose d'y revenir : remettreLeReglageDAbalone), ou
// null s'il n'y avait rien a changer.
const CLE_PASSAGE_AUX_REGLAGES_DES_PLATEAUX = 'kaah-reglages-passage-plateaux';
function passerAuxReglagesDesPlateaux() {
  try {
    if (window.localStorage.getItem(CLE_PASSAGE_AUX_REGLAGES_DES_PLATEAUX)) return null;
    window.localStorage.setItem(CLE_PASSAGE_AUX_REGLAGES_DES_PLATEAUX, '1');
  } catch {
    return null; // sans stockage, rien a faire passer
  }
  const stockage = lireStockageProfils();
  const ancien = stockage.actif;
  ecrireStockageProfils({ ...stockage, actif: NOM_REGLAGES_DE_DEPART, actifGrandAbalone: NOM_REGLAGES_DU_GRAND_ABALONE });
  return ancien !== NOM_REGLAGES_DE_DEPART ? ancien : null;
}

// Une seule fois (saab, 2026-12-16 : « le set_kaah_<date> est tjs là et en plus le GA est bleu ») : un plateau reste sous un
// set_kaah_<date> cree seulement en couchant les pendules (avant la v95) revient a son integre — Abalone a celui qu'il copie,
// le Grand Abalone a Mars. Le profil reste dans la liste (Reglages le supprime). L'orientation est retenue d'abord pour
// l'appareil (lireReglagesActifs) : elle ne change pas.
const CLE_PASSAGE_PENDULES_DE_L_APPAREIL = 'kaah-reglages-passage-pendules-appareil';
function remettreLesPlateauxSurLeursIntegres() {
  try {
    if (window.localStorage.getItem(CLE_PASSAGE_PENDULES_DE_L_APPAREIL)) return;
    window.localStorage.setItem(CLE_PASSAGE_PENDULES_DE_L_APPAREIL, '1');
  } catch {
    return; // sans stockage, rien a remettre
  }
  lireReglagesActifs();
  const stockage = lireStockageProfils();
  const copie = (nom) => (nom in stockage.profils ? integreDontCeProfilEstLaCopie(stockage.profils[nom]) : null);
  const abalone = copie(stockage.actif);
  const grandAbalone = copie(stockage.actifGrandAbalone) && NOM_REGLAGES_DU_GRAND_ABALONE;
  if (abalone || grandAbalone) ecrireStockageProfils({ ...stockage, actif: abalone ?? stockage.actif, actifGrandAbalone: grandAbalone || stockage.actifGrandAbalone });
}

// Le reglage d'Abalone, quel que soit le plateau affiche (le retour propose apres passerAuxReglagesDesPlateaux).
function remettreLeReglageDAbalone(nom) {
  const stockage = lireStockageProfils();
  if (estReglageIntegre(nom) || nom in stockage.profils) ecrireStockageProfils({ ...stockage, actif: nom });
}

// Remet le profil `nom` a `reglages` sans changer le profil actif (Sauver... sous un autre nom :
// interface/reglages.js).
function remettreProfil(nom, reglages) {
  if (estReglageIntegre(nom)) return;
  const stockage = lireStockageProfils();
  stockage.profils[nom] = reglages;
  ecrireStockageProfils(stockage);
}

// Jamais un integre (rien a supprimer, voir l'en-tete). Si c'etait le profil
// actif d'un plateau, celui-ci retombe sur son reglage de depart.
function supprimerProfil(nom) {
  if (estReglageIntegre(nom)) return;
  const stockage = lireStockageProfils();
  delete stockage.profils[nom];
  if (stockage.actif === nom) stockage.actif = NOM_REGLAGES_DE_DEPART;
  if (stockage.actifGrandAbalone === nom) stockage.actifGrandAbalone = NOM_REGLAGES_DU_GRAND_ABALONE;
  ecrireStockageProfils(stockage);
}
