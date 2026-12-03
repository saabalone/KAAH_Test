// La REFLEXION DE L'IA dans Conseils (saab, 2026-10-16 : « pour Conseil : même si dans
// livre, se servir de réflexion de IA (avec choix IA, niveau, et El) ») : un profil (son
// élagage compris, ses anciennes versions aussi), un niveau et une reflexion max ;
// « Réfléchir » demande a KAI++ ce qu'il jouerait ici, SANS le livre d'ouvertures. Sa
// reponse et sa sequence arrivent dans Reflexion IA comme une suggestion (interface/ia.js),
// sa recherche par premier coup dans le tableau du dessous ; toucher une sequence la
// montre sur le petit plateau, et dans les 4 groupes (interface/graphique-groupes.js).
//
// Au Grand Abalone (saab, 2026-12-02 : « Il faut faire tout GA comme Abalone ») : les profils de KAIGA et ses 10
// niveaux (moteur/niveaux-kaiga.js ; saab, 2026-12-03 : « Oui mets dans LabAl et Réfléchir ») ; il n'a pas de livre.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : machineDuProfil (moteur/profils-ia.js),
// remplirListeProfils, profilDuChoix, TOUS_LES_STYLES_IA (interface/liste-profils-choix.js), trouverProfilIA, nomDuProfilIAParDefaut
// (interface/profils-ia.js), formeDuPlateau, FORME_GRAND_ABALONE (moteur/plateau.js), machineDuProfilKaiga,
// NOM_PROFIL_KAIGA_PAR_DEFAUT (moteur/profils-kaiga.js), NIVEAUX_KAIGA, niveauKaigaDuRang, rangDuNiveauKaiga
// (moteur/niveaux-kaiga.js), creerNomDuRangKaiga (interface/niveaux-kaiga.js), trouverProfilKaiga (interface/profils-kaiga.js), remplirListeProfilsKaiga,
// profilKaigaDuChoix (interface/choix-kaiga.js) viennent de fichiers charges avant celui-ci.

const NIVEAU_CONSEIL_IA_PAR_DEFAUT = 6;
const REFLEXION_CONSEIL_IA_PAR_DEFAUT_S = 30;
const PROFIL_CONSEIL_IA_PAR_DEFAUT = nomDuProfilIAParDefaut(); // interface/profils-ia.js
const TOUS_LES_STYLES_CONSEIL_IA = '';
// Au Grand Abalone : KAIGA 2, vite pret (2 tours, sans elagage) ; son rang dans l'echelle.
const RANG_CONSEIL_KAIGA_PAR_DEFAUT = rangDuNiveauKaiga(2, 0);

// `elements` : { profil (select), defaut (bouton : l'IA par defaut), niveau, reflexion, reflechir } ; `suggerer(machine)` :
// interface/ia.js (la machine reflechit sur la position du plateau).
function demarrerConseilIA(elements, suggerer) {
  if (formeDuPlateau().nom === FORME_GRAND_ABALONE.nom) return demarrerConseilKaiga(elements, suggerer);
  const remplir = () => remplirListeProfils(elements.profil, { voulue: elements.profil.value || PROFIL_CONSEIL_IA_PAR_DEFAUT, filtreStyle: TOUS_LES_STYLES_CONSEIL_IA });
  elements.niveau.value ||= String(NIVEAU_CONSEIL_IA_PAR_DEFAUT);
  elements.reflexion.value ||= String(REFLEXION_CONSEIL_IA_PAR_DEFAUT_S);
  remplir();
  // Les profils changent (Reglages) : la liste se refait a chaque fois qu'on la touche.
  elements.profil.addEventListener('pointerdown', remplir);
  elements.defaut.addEventListener('click', () => remplirListeProfils(elements.profil, { voulue: nomDuProfilIAParDefaut(), filtreStyle: TOUS_LES_STYLES_CONSEIL_IA }));
  elements.reflechir.addEventListener('click', () => {
    const profil = profilDuChoix(elements.profil.value) ?? trouverProfilIA(nomDuProfilIAParDefaut());
    const niveau = Math.max(1, Math.round(Number(elements.niveau.value)) || NIVEAU_CONSEIL_IA_PAR_DEFAUT);
    const reflexionMax = Math.max(1, Number(elements.reflexion.value) || REFLEXION_CONSEIL_IA_PAR_DEFAUT_S);
    suggerer(machineDuProfil(profil, { niveau, reflexionMax, moteur: 'kai++', livre: false }));
  });
}

// Le meme, au Grand Abalone : KAIGA et ses profils.
function demarrerConseilKaiga(elements, suggerer) {
  const remplir = (voulue = elements.profil.value || NOM_PROFIL_KAIGA_PAR_DEFAUT) => remplirListeProfilsKaiga(elements.profil, { voulue, filtreStyle: TOUS_LES_STYLES_IA });
  elements.niveau.max = NIVEAUX_KAIGA.length;
  elements.niveau.value ||= String(RANG_CONSEIL_KAIGA_PAR_DEFAUT);
  elements.niveau.title = 'Son niveau, 1 à 10 : le numéro du bouton dans le choix des joueurs ; entre parenthèses, son nom';
  elements.niveau.after(creerNomDuRangKaiga(elements.niveau));
  elements.reflexion.value ||= String(REFLEXION_CONSEIL_IA_PAR_DEFAUT_S);
  elements.reflechir.title = 'KAIGA réfléchit sur cette position : sa réponse et sa séquence dans Réflexion IA (toucher une séquence la montre sur un petit plateau)';
  remplir();
  elements.profil.addEventListener('pointerdown', () => remplir());
  elements.defaut.addEventListener('click', () => remplir(NOM_PROFIL_KAIGA_PAR_DEFAUT));
  elements.reflechir.addEventListener('click', () => {
    const profil = profilKaigaDuChoix(elements.profil.value) ?? trouverProfilKaiga(NOM_PROFIL_KAIGA_PAR_DEFAUT);
    const { tours, elagage } = niveauKaigaDuRang(Math.round(Number(elements.niveau.value)) || RANG_CONSEIL_KAIGA_PAR_DEFAUT);
    const reflexionMax = Math.max(1, Number(elements.reflexion.value) || REFLEXION_CONSEIL_IA_PAR_DEFAUT_S);
    suggerer(machineDuProfilKaiga(profil, { niveau: tours, elagage, reflexionMax }));
  });
}
