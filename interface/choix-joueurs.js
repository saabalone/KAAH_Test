// La rubrique « Joueurs » de la boite du debut de partie (phases 29 et 32,
// choix de saab : dans la boite du mode de pendule, qui s'ouvre deja a chaque
// nouvelle partie) : Noir et Blanc sont chacun Humain ou KAI++ (la machine en C++,
// saab 2026-09-30) — machine contre machine possible, pour comparer deux reglages —, et
// chaque machine a son niveau, son profil IA (Reglages, interface/profils-ia.js), son
// temps de reflexion maximum (decimales permises : 1,2 s) et son elagage.
//
// CET appareil retient le dernier choix : la boite revient comme on l'a
// laissee (on rejoue souvent contre la meme machine).
//
// Le choix d'UN camp (brancherChoixMachine) sert aussi a la boite du nom, en
// cours de partie (saab, 2026-10-01 : interface/noms-joueurs.js). Niveaux 1 a
// NIVEAU_MAX_IA : le niveau n regarde n coups d'avance (moteur/ia-recherche.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : MACHINE_PAR_DEFAUT (moteur/ia.js),
// NIVEAU_MAX_IA (moteur/ia-recherche.js), niveauKaigaDuRang, rangDuNiveauKaiga (moteur/niveaux-kaiga.js), ecrireBoutonDeNiveau,
// detailDuNiveauKaiga (interface/niveaux-kaiga.js),
// REFLEXION_SANS_LIMITE_S (moteur/ia.js), brancherConseilDeTemps (interface/conseil-temps-ia.js),
// palierVoisin, reflexionProposee (interface/reflexion-machine.js),
// machineDuProfil (moteur/profils-ia.js), listerProfilsIA, trouverProfilIA
// libelleProfilIA (interface/profils-ia.js), colorerListeProfilsIA (interface/couleurs-ia.js),
// lireReglagesActifs (interface/reglages-profils.js), remplirListeProfils,
// profilDuChoix, styleDuChoix (interface/liste-profils-choix.js)
// viennent de fichiers charges avant celui-ci ; afficherNomsConnus (interface/noms-connus.js, charge
// apres) n'est appele qu'a l'ouverture de la boite.

const CLE_DERNIERS_JOUEURS = 'kaah-derniers-joueurs';
const CAMPS_JOUEURS = ['noir', 'blanc'];

// Le choix d'un camp : { role ('humain' ou 'kai++' ; saab, 2026-10-22 : « supprime btn KAI »),
// niveau, profil (son nom, ou une ancienne version : interface/liste-profils-choix.js),
// filtreStyle (le style montre dans la liste, '' : tous), reflexionMax (null : celle
// proposee pour son niveau, interface/reflexion-machine.js), livre (le livre d'ouvertures,
// saab 2026-10-01), elagage (null : celui du profil ; saab, 2026-10-22 : « forcer l'El dans
// la boite IA Joueur ... simple de tester les profils contre AP ») }. KAI, la machine en
// JavaScript, ne se choisit plus (figee, bien plus lente) : elle joue encore les parties
// d'avant qui l'avaient.
const ROLE_HUMAIN = 'humain';
// Une machine proposee la premiere fois (saab, 2026-10-07 : « mettre KAI++3_Nor
// v1 par defaut pour les IA Joueur, puis le dernier utilise ») : KAI++, Normal ; ensuite, le
// dernier choix retenu (lireDerniersJoueurs). Le niveau 1 (saab, 2026-10-22 : « pour ceux qui ne
// règlent rien et qui ne savent pas jouer, ils ne gagneront jamais si c'est plus »).
const MOTEUR_PROPOSE_IA = 'kai++';
const NIVEAU_PROPOSE_IA = 1;
const RANG_PROPOSE_KAIGA = rangDuNiveauKaiga(3, 0); // le bouton « 7 (3+) » : pour KAIGA, `niveau` d'un choix est un rang

const CHOIX_JOUEUR_PAR_DEFAUT = {
  role: ROLE_HUMAIN,
  moteur: MOTEUR_PROPOSE_IA, // le dernier moteur choisi, meme redevenu humain
  niveau: NIVEAU_PROPOSE_IA,
  profil: nomDuProfilIAParDefaut(), // interface/profils-ia.js
  reflexionMax: null,
  livre: MACHINE_PAR_DEFAUT.livre,
  // Cochee d'office (saab, 2026-11-15 : « ok ») : contre un humain, KAI++ sans livre rejouait toujours la meme partie
  // (moteur/coups-varies.js). A decocher pour une partie de mesure (contre AP).
  premiersCoupsVaries: true,
  elagage: null,
  // Le niveau des ceintures, ou un hasard au choix (interface/choix-niveau-ceinture.js).
  niveauCeinture: true,
  marche: 0,
  hasard: null,
};

// L'elagage d'un choix : celui de sa ceinture, ou le force, sinon celui de son profil.
const elagageDuChoix = (choix) => choixAvecLaCeinture(choix).elagage ?? profilDuChoix(choix.profil)?.elagage ?? 0;
// Sa reflexion : la choisie, sinon celle proposee pour son niveau (interface/reflexion-machine.js).
// KAIGA a la sienne (interface/reflexion-machine.js) : celle de KAI++ (sans limite, son profil elague) ne finissait jamais.
const reflexionProposeeDuChoix = (choix) => (choix.role === MOTEUR_DU_GRAND_ABALONE ? reflexionProposeeKaiga(choix.niveau) : reflexionProposee(choix.niveau, elagageDuChoix(choix) > 0));
const reflexionDuChoix = (choix) => choix.reflexionMax ?? reflexionProposeeDuChoix(choix);
// Une reflexion egale a celle proposee redevient « proposee » (null) : elle suivra le niveau.
const reflexionChoisie = (choix, secondes) => (secondes === reflexionProposeeDuChoix(choix) ? null : secondes);
// Le seul moteur d'Abalone qui se choisit encore (un choix retenu avec KAI, ou d'avant KAI++) ; KAIGA, celle du Grand
// Abalone, reste elle-meme (saab, 2026-11-30 : la boite du nom la changeait en KAI++).
const roleChoisi = (role) => (role === ROLE_HUMAIN || role === undefined ? ROLE_HUMAIN : role === MOTEUR_DU_GRAND_ABALONE ? role : MOTEUR_PROPOSE_IA);

// Le livre d'ouvertures propose par defaut : celui de Reglages (rubrique
// Machine).
function livreParDefaut() {
  return lireReglagesActifs().kaah.ia_book;
}

// Celui d'une machine qui prend le profil `nom` (saab, 2026-10-03 : le livre
// fait partie du profil IA) : seulement si le profil s'en sert et que Reglages
// le permet ; la case reste a cocher ou decocher ensuite.
function livreDuProfil(nom) {
  return livreParDefaut() && (profilDuChoix(nom)?.livre ?? true);
}

// Celui d'un choix : KAIGA n'a pas de profil de KAI++ (celui par defaut, sans livre, le lui otait) ; le sien suit Reglages
// (saab, 2026-12-07 : « mettre le livre par défaut au moins pour les niveaux hauts »).
const livreProposeDuChoix = (choix) => (choix.role === MOTEUR_DU_GRAND_ABALONE ? livreParDefaut() : livreDuProfil(choix.profil));

// Un profil retenu qui etait l'IA par defaut suit l'IA par defaut quand elle change (saab,
// 2026-10-22 : « au chargement elles ne sont pas par défaut dans les champs des boites, il faut
// aller les chercher ») ; un choix retenu avant ce reglage aussi, une fois. Un autre profil reste.
function profilQuiSuitLeDefaut(retenu) {
  if (!retenu || (retenu.profilParDefaut !== undefined && retenu.profil !== retenu.profilParDefaut)) return {};
  return { profil: nomDuProfilIAParDefaut(), filtreStyle: undefined };
}

function lireDerniersJoueurs() {
  try {
    const brut = JSON.parse(window.localStorage.getItem(CLE_DERNIERS_JOUEURS) ?? 'null');
    // Un choix retenu avant KAI++ disait seulement { machine: vrai|faux }.
    const role = (retenu) => roleChoisi(retenu?.role ?? (retenu?.machine ? MOTEUR_PROPOSE_IA : ROLE_HUMAIN));
    // L'elagage du profil (10), jamais un elagage force retenu d'une partie d'avant (saab, 2026-11-07 : « je viens de voir
    // que El est à 20, j'avais demandé de mettre 10 par défaut dans la boite Joueur, non ? » — un El 20 tape en octobre
    // dans Nouvelle partie revenait encore) : on peut toujours le forcer, pour cette partie.
    // La reflexion de meme (saab, 2026-11-15 : « ok » — Boulet jouait encore a 15 s au niveau 10, KAI++ n'y finissait que 8 ou 9
    // coups d'avance) : celle proposee pour le niveau, sans limite s'il elague ; un temps se choisit pour cette partie seulement.
    return Object.fromEntries(CAMPS_JOUEURS.map((camp) => [camp, { ...CHOIX_JOUEUR_PAR_DEFAUT, ...brut?.[camp], role: role(brut?.[camp]), moteur: MOTEUR_PROPOSE_IA, ...profilQuiSuitLeDefaut(brut?.[camp]), elagage: null, reflexionMax: null }]));
  } catch {
    return { noir: { ...CHOIX_JOUEUR_PAR_DEFAUT }, blanc: { ...CHOIX_JOUEUR_PAR_DEFAUT } };
  }
}

function retenirDerniersJoueurs(choix) {
  try {
    // Avec l'IA par defaut du moment (profilQuiSuitLeDefaut).
    // Sans le profil de KAIGA : la prochaine partie au Grand Abalone prend celui que montre Reglages.
    const retenus = Object.fromEntries(Object.entries(choix).map(([camp, { profilKaiga, filtreStyleKaiga, ...siens }]) => [camp, { ...siens, profilParDefaut: nomDuProfilIAParDefaut() }]));
    window.localStorage.setItem(CLE_DERNIERS_JOUEURS, JSON.stringify(retenus));
  } catch {
    // Tant pis : la boite reviendra simplement sur deux humains.
  }
}

// Le choix d'UN camp, dans `element` : ses boutons [data-role], sa ligne
// .ligne-niveaux (remplie ici, un bouton par niveau), sa liste .choix-profil-ia,
// son champ .choix-reflexion-max et la zone .reglages-machine (cachee pour un
// humain). `surChangement()` : facultatif, a chaque retouche. Renvoie
// { definir(choix, profilGarde), lire() } — `profilGarde` : un profil a laisser
// dans la liste meme s'il n'existe plus (celui d'une machine deja en jeu).
function brancherChoixMachine(element, surChangement) {
  let choix = { ...CHOIX_JOUEUR_PAR_DEFAUT };
  const ligneNiveaux = element.querySelector('.ligne-niveaux');
  for (let niveau = 1; niveau <= NIVEAU_MAX_IA; niveau++) {
    const bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.className = 'bouton-filtre';
    bouton.dataset.niveau = niveau;
    ligneNiveaux.appendChild(bouton);
  }
  const detailNiveau = Object.assign(document.createElement('p'), { className: 'note-reglages reglage-ga detail-niveau-kaiga' });
  ligneNiveaux.after(detailNiveau);
  const afficherLeHasard = creerLignesDuHasard(detailNiveau, () => choix, (retouche) => changer(retouche));

  // La liste des profils, filtree par style, avec les anciennes versions
  // (interface/liste-profils-choix.js) ; un profil supprime ou cache par le
  // filtre : le premier de la liste.
  const listeStyles = element.querySelector('.choix-style-ia');
  let profilGardeEnJeu = null;
  // KAIGA, ses profils a elle (interface/choix-kaiga.js) : `profilKaiga`, `filtreStyleKaiga` dans le choix.
  const listeStylesKaiga = element.querySelector('.choix-style-kaiga');
  const listeProfilsKaiga = element.querySelector('.choix-profil-kaiga');
  let profilKaigaGarde = null; // { valeur, texte } : la machine en jeu, si son profil n'est plus dans la liste
  function remplirProfils() {
    listeStyles.value = choix.filtreStyle;
    choix.profil = remplirListeProfils(element.querySelector('.choix-profil-ia'), { voulue: choix.profil, filtreStyle: choix.filtreStyle, profilGarde: profilGardeEnJeu });
    if (!listeProfilsKaiga) return;
    listeStylesKaiga.value = choix.filtreStyleKaiga;
    choix.profilKaiga = remplirListeProfilsKaiga(listeProfilsKaiga, { voulue: choix.profilKaiga, filtreStyle: choix.filtreStyleKaiga, profilGarde: profilKaigaGarde?.valeur, texteGarde: profilKaigaGarde?.texte });
  }

  function afficher() {
    const { role, niveau } = choix;
    for (const bouton of element.querySelectorAll('[data-role]')) bouton.classList.toggle('bouton-actif', bouton.dataset.role === role);
    element.querySelector('.reglages-machine').hidden = role === ROLE_HUMAIN;
    // Le nom (saab, 2026-10-27) : pour un humain seulement ; une machine a le sien.
    const champNom = element.querySelector('.choix-nom-joueur');
    if (champNom) champNom.hidden = role !== ROLE_HUMAIN;
    // Ses noms deja donnes (interface/noms-connus.js, remplis par preparer) : pour un humain aussi.
    const nomsConnusDuCamp = element.querySelector('.noms-connus');
    if (nomsConnusDuCamp) nomsConnusDuCamp.hidden = role !== ROLE_HUMAIN || nomsConnusDuCamp.childElementCount === 0;
    for (const bouton of element.querySelectorAll('[data-niveau]')) {
      bouton.classList.toggle('bouton-actif', Number(bouton.dataset.niveau) === niveau);
      ecrireBoutonDeNiveau(bouton, Number(bouton.dataset.niveau), role === MOTEUR_DU_GRAND_ABALONE);
    }
    detailNiveau.textContent = role === MOTEUR_DU_GRAND_ABALONE ? detailDuNiveauKaiga(niveauKaigaDuRang(niveau)) : '';
    // Sans limite : le champ vide, « ∞ ». A leur valeur par defaut, en marron (saab,
    // 2026-10-22 : « (b) en marron ») : la reflexion proposee pour son niveau (elle le
    // suit), l'elagage de son profil.
    const reflexion = reflexionDuChoix(choix);
    champReflexion.value = reflexion === REFLEXION_SANS_LIMITE_S ? '' : reflexion;
    champReflexion.classList.toggle('valeur-par-defaut', choix.reflexionMax === null);
    element.querySelector('.choix-livre').checked = choix.livre;
    element.querySelector('.choix-coups-varies').checked = choix.premiersCoupsVaries;
    const champElagage = element.querySelector('.choix-elagage');
    const deLaCeinture = niveauDeCeintureDuChoix(choix);
    champElagage.value = deLaCeinture ? '' : choix.elagage ?? '';
    // Dans le champ vide : celui de la ceinture, sinon du profil.
    const duProfil = deLaCeinture?.elagage ?? profilDuChoix(choix.profil)?.elagage ?? 0;
    champElagage.placeholder = duProfil ? String(duProfil) : 'sans';
    champElagage.classList.toggle('valeur-par-defaut', Boolean(deLaCeinture) || choix.elagage === null);
    afficherLeHasard();
    // Ce que cherche le profil choisi (saab, 2026-10-03, moteur/profils-ia.js).
    element.querySelector('.description-choix-profil').textContent = profilDuChoix(choix.profil)?.description ?? '';
    const descriptionKaiga = element.querySelector('.description-choix-kaiga');
    if (descriptionKaiga) descriptionKaiga.textContent = profilKaigaDuChoix(choix.profilKaiga)?.description ?? '';
    afficherConseil(reflexion);
  }
  // − et + autour du temps de reflexion (saab, 2026-10-07 : sur telephone, le
  // champ n'a pas les petits triangles du PC) : de palier en palier.
  const champReflexion = element.querySelector('.choix-reflexion-max');
  const boutonPalier = (texte, titre, sens) => {
    const bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.className = 'bouton-palier-reflexion';
    bouton.textContent = texte;
    bouton.title = titre;
    bouton.addEventListener('click', (evenement) => {
      evenement.preventDefault();
      changer({ reflexionMax: reflexionChoisie(choix, palierVoisin(Number(champReflexion.value), sens)) });
    });
    return bouton;
  };
  champReflexion.before(boutonPalier('−', 'Moins de temps de réflexion', -1));
  champReflexion.after(boutonPalier('+', 'Plus de temps de réflexion (après 300 s : sans limite, ∞)', 1));
  champReflexion.placeholder = '∞';
  // Une frappe : marron tant que c'est la reflexion proposee (vide : ∞, Number('') = 0).
  champReflexion.addEventListener('input', () => {
    champReflexion.classList.toggle('valeur-par-defaut', Number(champReflexion.value) === reflexionProposeeDuChoix(choix));
  });
  // Le temps qu'il faut a ce niveau (interface/conseil-temps-ia.js).
  const afficherConseil = brancherConseilDeTemps(champReflexion, () => ({ ...choix, elagage: elagageDuChoix(choix), elague: elagageDuChoix(choix) > 0 }));

  const changer = (retouche) => {
    choix = { ...choix, ...retouche };
    if (choix.role !== ROLE_HUMAIN) choix.moteur = choix.role;
    afficher();
    surChangement?.();
  };
  // KAIGA choisie : son niveau propose, 3 tours (saab, 2026-11-30 : « mettre KAIGA3 par défaut car sinon c'est long vu que
  // c'est des tours ») — celui de KAI++ ne lui va pas.
  for (const bouton of element.querySelectorAll('[data-role]')) {
    bouton.addEventListener('click', () => {
      const versKaiga = bouton.dataset.role === MOTEUR_DU_GRAND_ABALONE && choix.role !== MOTEUR_DU_GRAND_ABALONE;
      changer({ role: bouton.dataset.role, ...(versKaiga ? { niveau: RANG_PROPOSE_KAIGA, reflexionMax: null, livre: livreParDefaut() } : {}) });
    });
  }
  for (const bouton of element.querySelectorAll('[data-niveau]')) {
    // La reflexion revient a celle proposee pour le niveau (saab, 2026-11-10 : « si on est niveau 10 il ne faut pas qu'il
    // reste à 2s ») ; de meme d'un profil ou d'un elagage a l'autre, plus bas.
    bouton.addEventListener('click', () => changer({ niveau: Number(bouton.dataset.niveau), marche: 0, reflexionMax: null }));
  }
  element.querySelector('.choix-profil-ia').addEventListener('change', (evenement) => {
    colorerListeProfilsIA(evenement.target);
    changer({ profil: evenement.target.value, livre: livreDuProfil(evenement.target.value), reflexionMax: null });
  });
  // Défaut (saab, 2026-11-16 : « mettre aussi un btn Défaut pour le profile IA partout où il y a la liste des IA ») : l'IA par
  // defaut (interface/profils-ia.js), tous styles affiches.
  element.querySelector('.choix-profil-ia-defaut').addEventListener('click', () => {
    choix.filtreStyle = '';
    choix.profil = nomDuProfilIAParDefaut();
    remplirProfils();
    changer({ livre: livreDuProfil(choix.profil), reflexionMax: null });
  });
  element.querySelector('.choix-livre').addEventListener('change', (evenement) => changer({ livre: evenement.target.checked }));
  element.querySelector('.choix-coups-varies').addEventListener('change', (evenement) => changer({ premiersCoupsVaries: evenement.target.checked }));
  // Un elagage tape n'est plus celui de la ceinture. Vide : celui du profil ; garde d'un profil a l'autre (pour les comparer au meme El).
  element.querySelector('.choix-elagage').addEventListener('change', (evenement) => {
    const valeur = evenement.target.value.trim();
    changer({ niveauCeinture: false, elagage: valeur === '' ? null : Math.max(0, Math.round(Number(valeur)) || 0), reflexionMax: null });
  });
  listeStyles.addEventListener('change', () => {
    const avant = choix.profil;
    choix.filtreStyle = listeStyles.value;
    // Son homologue dans le nouveau style (moteur/profils-ia.js, profilHomologue), plutot que le premier de la liste.
    choix.profil = profilHomologue(avant, choix.filtreStyle, listerProfilsIA()) ?? avant;
    remplirProfils();
    changer(choix.profil === avant ? {} : { livre: livreDuProfil(choix.profil), reflexionMax: null });
  });
  // Les profils de KAIGA : la liste, son style (son homologue dans le nouveau style, moteur/profils-kaiga.js) et Défaut.
  listeProfilsKaiga?.addEventListener('change', () => {
    poserCouleurIA(listeProfilsKaiga, couleurDuProfilKaiga(profilKaigaDuChoix(listeProfilsKaiga.value)));
    changer({ profilKaiga: listeProfilsKaiga.value });
  });
  listeStylesKaiga?.addEventListener('change', () => {
    choix.filtreStyleKaiga = listeStylesKaiga.value;
    const avant = String(choix.profilKaiga).split(SEPARATEUR_VERSION_PROFIL)[0];
    if (choix.filtreStyleKaiga !== TOUS_LES_STYLES_IA) choix.profilKaiga = profilHomologueKaiga(avant, choix.filtreStyleKaiga, listerProfilsKaiga());
    remplirProfils();
    changer({});
  });
  element.querySelector('.choix-profil-kaiga-defaut')?.addEventListener('click', () => {
    choix.filtreStyleKaiga = TOUS_LES_STYLES_IA;
    choix.profilKaiga = NOM_PROFIL_KAIGA_PAR_DEFAUT;
    remplirProfils();
    changer({});
  });

  return {
    // `kaigaGarde` : { valeur, texte }, le profil d'une KAIGA en jeu qui n'est plus dans la liste.
    definir: (nouveau, profilGarde, kaigaGarde) => {
      choix = { ...CHOIX_JOUEUR_PAR_DEFAUT, ...nouveau };
      choix.role = roleChoisi(choix.role);
      choix.filtreStyle ??= styleDuChoix(choix.profil);
      // Sans profil de KAIGA choisi : le profil par defaut, comme KAI++ (saab, 2026-12-02 : « il doit être sur Nor qui est le
      // profil par défaut »).
      choix.profilKaiga ??= NOM_PROFIL_KAIGA_PAR_DEFAUT;
      choix.filtreStyleKaiga ??= TOUS_LES_STYLES_IA;
      profilKaigaGarde = kaigaGarde ?? null;
      profilGardeEnJeu = profilGarde ?? null;
      remplirProfils();
      choix.reflexionMax = choix.reflexionMax === null ? null : reflexionChoisie(choix, choix.reflexionMax);
      afficher();
    },
    // Le choix tel qu'affiche, temps de reflexion relu dans son champ.
    lire: () => {
      choix = { ...choix, reflexionMax: reflexionChoisie(choix, Number(champReflexion.value)) };
      return { ...choix };
    },
  };
}

// La machine d'un choix (moteur/profils-ia.js) — tout le profil part avec la
// partie, meme s'il est modifie ou supprime ensuite —, ou null pour un humain.
function machineDuChoix(demande) {
  const choix = choixAvecLaCeinture(demande);
  if (choix.role === ROLE_HUMAIN) return null;
  // KAIGA joue son profil (moteur/profils-kaiga.js) : ses poids partent avec la partie, son nom les dit (KAIGA3_Nor_20s_v1).
  if (choix.role === MOTEUR_DU_GRAND_ABALONE) {
    const profilKaiga = profilKaigaDuChoix(choix.profilKaiga) ?? trouverProfilKaiga(NOM_PROFIL_KAIGA_PAR_DEFAUT);
    const { tours, elagage } = niveauKaigaDuRang(choix.niveau);
    return machineDuProfilKaiga(profilKaiga, { niveau: tours, elagage, reflexionMax: reflexionDuChoix(choix), livre: choix.livre });
  }
  const profil = profilDuChoix(choix.profil) ?? trouverProfilIA(nomDuProfilIAParDefaut());
  const machine = { ...machineDuProfil(profil, { niveau: choix.niveau, reflexionMax: reflexionDuChoix(choix), moteur: choix.role, livre: choix.livre, premiersCoupsVaries: choix.premiersCoupsVaries }), ...hasardDeLaMachineDuChoix(choix) };
  return choix.elagage === null || choix.elagage === undefined ? machine : avecLElagageForce(machine, choix.elagage);
}

// Un elagage tape dans la boite remplace celui du profil, quel qu'il soit : celui du profil du
// milieu et ceux de fin aussi (les ajouts Ct et Ph, moteur/ia-phase.js).
const avecLElagageForce = (machine, elagage) => ({ ...machine, elagage, ...Object.fromEntries(CLES_DES_COPIES_DES_PHASES.filter((cle) => machine[cle]).map((cle) => [cle, { ...machine[cle], elagage }])) });

// `section` : la rubrique (#section-adversaire), un bloc `.choix-joueur` par
// camp (data-camp). Renvoie { preparer(visible), lire() } : preparer affiche (ou
// cache) la rubrique, pre-remplie avec le dernier choix ; lire rend les
// machines { noir, blanc } (moteur/ia.js), ou null entre humains — et retient
// ce choix.
function demarrerChoixJoueurs(section) {
  // Le nom du proprietaire suit le role des camps (interface/proprietaire-en-noir.js).
  const champsDesNoms = () => Object.fromEntries(CAMPS_JOUEURS.map((camp) => [camp, section.querySelector(`.choix-joueur[data-camp="${camp}"] .choix-nom-joueur`)]));
  const humain = (camp) => blocs[camp].lire().role === ROLE_HUMAIN;
  const blocs = Object.fromEntries(
    CAMPS_JOUEURS.map((camp) => [camp, brancherChoixMachine(section.querySelector(`.choix-joueur[data-camp="${camp}"]`), () => replacerLeProprietaire(champsDesNoms(), humain))])
  );

  // `grandAbalone` (phase 37) : Humain ou KAIGA, sa machine (styles.css, .choix-ga : KAI++ cache, et du reglage de KAIGA
  // seulement le niveau et le temps) ; en Abalone, KAIGA est cachee. Un role qui n'existe pas sur ce plateau redevient
  // Humain ; le choix du Grand Abalone n'est jamais retenu pour la partie suivante (celle d'Abalone garde le sien).
  let grandAbalone = false;
  const roleDuPlateau = (role) => (grandAbalone ? (role === MOTEUR_DU_GRAND_ABALONE ? role : ROLE_HUMAIN) : role === MOTEUR_DU_GRAND_ABALONE ? ROLE_HUMAIN : role);
  // `variante` : son nom, pour le temps de la machine dans vos parties de cette variante (interface/conseil-temps-ia.js).
  function preparer(visible, auGrandAbalone = false, variante = null) {
    grandAbalone = auGrandAbalone;
    section.dataset.variante = variante ?? '';
    section.classList.toggle('choix-ga', grandAbalone);
    section.hidden = !visible;
    for (const champ of section.querySelectorAll('.choix-nom-joueur')) champ.value = '';
    // La liste des noms deja donnes sous chaque nom (saab, 2026-10-31 : « Dans Nouvelle Partie il faut aussi la liste
    // déroulante des noms des joueurs »), comme dans la boite du nom ; avant `definir`, qui la cache pour une machine.
    if (visible) {
      for (const camp of CAMPS_JOUEURS) {
        const bloc = section.querySelector(`.choix-joueur[data-camp="${camp}"]`);
        afficherNomsConnus(bloc.querySelector('.noms-connus'), bloc.querySelector('.choix-nom-joueur'));
      }
    }
    const choix = lireDerniersJoueurs();
    for (const camp of CAMPS_JOUEURS) {
      const role = roleDuPlateau(choix[camp].role);
      blocs[camp].definir({ ...choix[camp], role, livre: livreProposeDuChoix({ ...choix[camp], role }) });
    }
    // Le nom du proprietaire d'office en Noir (interface/proprietaire-en-noir.js).
    if (visible) placerLeProprietaire(champsDesNoms(), humain);
  }

  function lire() {
    const choix = Object.fromEntries(CAMPS_JOUEURS.map((camp) => [camp, blocs[camp].lire()]));
    const machines = { noir: machineDuChoix(choix.noir), blanc: machineDuChoix(choix.blanc) };
    // Le temps de reflexion choisi ramene dans ses bornes (lireMachine) ; celui propose le reste.
    for (const camp of CAMPS_JOUEURS) if (machines[camp] && choix[camp].reflexionMax !== null) choix[camp].reflexionMax = machines[camp].reflexionMax;
    if (!grandAbalone) retenirDerniersJoueurs(choix);
    return machines.noir || machines.blanc ? machines : null;
  }

  // Les noms tapes ({ noir, blanc } ; '' : aucun) : ceux des humains, corriges comme dans la boite du nom.
  const noms = () => Object.fromEntries(CAMPS_JOUEURS.map((camp) => [camp, nomJoueurAutorise(section.querySelector(`.choix-joueur[data-camp="${camp}"] .choix-nom-joueur`)?.value ?? '')]));

  return { preparer, lire, noms };
}
