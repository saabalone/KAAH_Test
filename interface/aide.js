// L'aide (phase 26 puis 27) : une boite avec des rubriques repliables, ecrite
// en dur dans index.html — ce qui sert a jouer et tester KAAH, complete
// phase apres phase (KAA_aide.txt de KAAWA, adapte, pas retraduit mot pour
// mot : KAAH n'a ni menus, ni fichiers, ni plugins). Le bloc-notes NP
// (phase 27) est un fichier a part, interface/notes-perso.js.
//
// Ce fichier n'a qu'un travail : afficher, dans la boite, la VERSION de KAAH
// que fait tourner cet appareil (« KAAH_Test_ph21_v1 »), pour que chaque rapport de test dise
// laquelle. Elle vient de version.js, donc elle s'affiche aussi quand KAAH est ouvert par
// double-clic. Si l'appareil a un cache installe d'une AUTRE version (service worker pas
// encore mis a jour), on le dit : la page affichee et le cache ne sont alors pas les memes.
//
// Second travail (saab, Opera : "rien n'indique que c'est installe") : dire, sous
// la version, si KAAH marche SANS internet sur cet appareil — ou pourquoi pas.
//
// Troisieme travail (saab, 2026-11-01 : « je ne vois pas l'explication de Mn de PnMn pour mes versions de poids ») :
// les jeux d'ajouts a soi (P5M1...) n'existent que sur cet appareil — l'Aide les dit en clair a chaque ouverture.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : colorerLesCouleurs
// (interface/aide-texte.js), dessinDeLIcone (interface/choix-icones.js) viennent de fichiers charges avant
// celui-ci ; jeuxDAjoutsASoi (moteur/noms-ia.js), lireRegistreDesAjouts (interface/noms-profils-ia.js) ne servent
// qu'a l'ouverture.

// Le refus du navigateur a l'enregistrement du service worker (index.html), s'il
// y en a eu un : sa raison, affichee telle quelle.
let refusHorsLigne = null;

function retenirRefusHorsLigne(erreur) {
  refusHorsLigne = String(erreur?.message ?? erreur);
}

// Une phrase sur le mode hors ligne de CET appareil. `hors ligne` n'existe que
// par le service worker (service-worker.js) et son cache a la version affichee.
async function etatHorsLigne() {
  if (location.protocol === 'file:') return 'ouvert depuis un fichier, rien à installer (normal).';
  if (!('serviceWorker' in navigator)) return 'impossible dans ce navigateur. Utilisez Chrome.';
  const enregistrement = await navigator.serviceWorker.getRegistration();
  if (!enregistrement) {
    return refusHorsLigne
      ? `refusé par ce navigateur (${refusHorsLigne}). Utilisez Chrome.`
      : 'pas encore installé : rouvrez KAAH avec internet.';
  }
  if (enregistrement.installing) return 'installation en cours, gardez internet quelques secondes.';
  if (enregistrement.waiting) return 'prêt ✓ — une nouvelle version attend votre accord (proposée au lancement).';
  // Le cache de la version affichee, ou celui qui la sert encore pendant qu'une
  // nouvelle version attend d'etre chargee (interface/mise-a-jour.js).
  const cachePret = (await window.caches.keys()).some((nom) => nom.startsWith('kaah-'));
  if (navigator.serviceWorker.controller && cachePret) return 'prêt ✓ (KAAH marche sans internet sur cet appareil).';
  return 'installé, actif à la prochaine ouverture de KAAH.';
}

// L'Aide s'ouvre au lancement de KAAH (saab, 2026-10-01), jamais quand KAAH
// se recharge lui-meme (nouvelle partie, mode simple...) : index.html le
// signale juste avant (signalerRechargementVolontaire).
const CLE_RECHARGEMENT_VOLONTAIRE = 'kaah-rechargement-volontaire';
// Pourquoi KAAH s'est recharge. Avant la v111.9 il ecrivait 'oui' sans le dire : lu comme une mise a jour, si la version a change.
const RECHARGEMENT_ORDINAIRE = 'ordinaire';
const RECHARGEMENT_DE_MISE_A_JOUR = 'mise-a-jour';

function signalerRechargementVolontaire(raison = RECHARGEMENT_ORDINAIRE) {
  try {
    window.sessionStorage.setItem(CLE_RECHARGEMENT_VOLONTAIRE, raison);
  } catch {
    // Tant pis : l'Aide s'ouvrira aussi apres ce rechargement.
  }
}

// La version ouverte la fois d'avant, sur cet appareil : differente, c'est une nouvelle version qu'on vient de charger.
const CLE_DERNIERE_VERSION_OUVERTE = 'kaah-derniere-version-ouverte';

function versionNouvellementChargee() {
  try {
    const avant = window.localStorage.getItem(CLE_DERNIERE_VERSION_OUVERTE);
    window.localStorage.setItem(CLE_DERNIERE_VERSION_OUVERTE, NOM_VERSION_KAAH_TEST);
    return avant !== NOM_VERSION_KAAH_TEST;
  } catch {
    return false;
  }
}

// Lu une fois par chargement, puis retenu : l'Aide et l'arrivee du plateau (interface/arrivee-plateau.js) le demandent
// toutes deux, et la marque s'efface a la premiere lecture.
let raisonDuRechargementRetenue; // null : lance par l'utilisateur
function raisonDuRechargement() {
  if (raisonDuRechargementRetenue !== undefined) return raisonDuRechargementRetenue;
  try {
    raisonDuRechargementRetenue = window.sessionStorage.getItem(CLE_RECHARGEMENT_VOLONTAIRE);
    window.sessionStorage.removeItem(CLE_RECHARGEMENT_VOLONTAIRE);
  } catch {
    raisonDuRechargementRetenue = null;
  }
  return raisonDuRechargementRetenue;
}
const lancementParLUtilisateur = () => raisonDuRechargement() === null;

// Les chapitres numerotes (« 1. Jouer un coup »), et chacun, a l'ouverture,
// remonte en haut de la boite en laissant voir quelques lignes au-dessus de
// lui (saab, 2026-10-01 : le dernier s'ouvrait hors de vue, tout en bas).
const LIGNES_AU_DESSUS_DU_CHAPITRE = 2;

// Le glossaire, avant eux, n'en est pas un : son numero est 0, pour passer en violet comme eux une fois ouvert (saab,
// 2026-12-10 : « Glossaire aussi n'a rien avant »).
const NUMERO_DU_GLOSSAIRE = 0;

function numeroDeChapitre(numero) {
  return Object.assign(document.createElement('span'), { className: 'aide-numero', textContent: `${numero}. ` });
}

function preparerChapitres(corps) {
  const chapitres = [...corps.querySelectorAll(':scope > details:not(.aide-glossaire)')];
  const glossaire = corps.querySelector(':scope > details.aide-glossaire');
  glossaire?.querySelector('summary').prepend(numeroDeChapitre(NUMERO_DU_GLOSSAIRE));
  chapitres.forEach((chapitre, rang) => {
    const titre = chapitre.querySelector('summary');
    // Dans un <span> : il passe en violet une fois le chapitre ouvert (interface/aide-vus.js).
    titre.prepend(numeroDeChapitre(rang + 1));
    chapitre.addEventListener('toggle', () => {
      // Ouvert par la recherche (interface/aide-recherche.js) : c'est elle qui
      // amene l'endroit trouve sous les yeux.
      if (!chapitre.open || chapitre.dataset.ouvertParRecherche) return;
      const ligne = parseFloat(getComputedStyle(corps).lineHeight) || titre.getBoundingClientRect().height;
      const ecart = titre.getBoundingClientRect().top - corps.getBoundingClientRect().top - LIGNES_AU_DESSUS_DU_CHAPITRE * ligne;
      // Les derniers chapitres n'ont pas assez de texte sous eux pour remonter :
      // un vide en bas le leur donne.
      corps.style.paddingBottom = '';
      const reste = corps.scrollHeight - corps.clientHeight - corps.scrollTop;
      if (ecart > reste) corps.style.paddingBottom = `${ecart - reste}px`;
      corps.scrollTo({ top: corps.scrollTop + ecart, behavior: 'smooth' });
    });
  });
  marquerLAideVue(chapitres, glossaire);
}

// L'en-tete qui se replie (saab, 2026-10-10 : « au 1er clic ça se replie sur version,
// comme ça ça ne prendra pas de place pour lire les rubriques » ; 2026-10-11 : « il faut
// replier pour voir Hors ligne aussi, comme ça on sait si ça fonctionne ») : a chaque
// ouverture, toutes ses lignes (la version, le hors-ligne, ordinateur ou telephone, les
// modes) ; le premier clic dans la boite, ou qu'il soit, n'en laisse que les
// `lignesGardees` (la version et le hors-ligne) — les toucher ensuite montre les autres
// ou les replie. Renvoie deplier(), a appeler a chaque ouverture.
// `bouton` : Replier / Déplier (saab, 2026-10-28 : « Pas évident de savoir qu'on peut replier en appuyant
// seulement sur la ligne 'Version' ») ; son texte dit ce qu'il fera.
const TEXTES_DU_BOUTON_REPLIER = { replier: '▴ Replier', deplier: '▾ Déplier' };
function preparerLEnteteQuiSeReplie(dialogue, lignesGardees, bouton) {
  const entete = lignesGardees[0].parentElement;
  let premierClic = true;
  const montrerLeBouton = () => {
    bouton.textContent = entete.classList.contains('aide-entete-repliee') ? TEXTES_DU_BOUTON_REPLIER.deplier : TEXTES_DU_BOUTON_REPLIER.replier;
  };
  dialogue.addEventListener(
    'click',
    (evenement) => {
      if (evenement.target === bouton || (!premierClic && lignesGardees.includes(evenement.target))) entete.classList.toggle('aide-entete-repliee');
      else if (premierClic) entete.classList.add('aide-entete-repliee');
      premierClic = false;
      montrerLeBouton();
    },
    // Avant le chapitre touche : il se place d'apres la hauteur de l'en-tete deja replie.
    true
  );
  return function deplier() {
    premierClic = true;
    entete.classList.remove('aide-entete-repliee');
    montrerLeBouton();
  };
}

// `elements` : { bouton, dialogue, version, horsLigne, fermer, corps } —
// `fermer` est une LISTE de boutons (en haut et en bas de la boite).
// Le dessin de chaque icone nommee (saab, 2026-10-27 : « Ce serait bien de mettre les icones dans Aide plutot
// que seulement leur nom ») : devant chaque nom marque data-icone="<id du bouton de la colonne>", la copie de
// son icone (interface/choix-icones.js, dessinDeLIcone).
// Et partout ou l'Aide parle d'un bouton (saab, 2026-12-09 : « Pourquoi dans Aide tu ne mets pas les vrais btn/icone » —
// « oui tout ») : un titre ou un paragraphe marque data-icones="<id> <id>..." recoit ces icones en tete, sans toucher a son
// texte (donc a ses traductions, interface/aide-traduction.js) ; « plateau:<selecteur> » copie un bouton dessine sur le
// plateau (Tourner, Inverser les camps, Abandonner, Nulle).
function illustrerLesIcones(corps) {
  corps.querySelectorAll('[data-exemples-de-dan]').forEach(montrerLesExemplesDeDan); // interface/entrainement-icone.js
  for (const nom of corps.querySelectorAll('[data-icone]')) {
    const icone = document.getElementById(nom.dataset.icone);
    if (icone) nom.before(dessinDeLIcone(icone));
  }
  for (const element of corps.querySelectorAll('[data-icones]')) {
    const dessins = element.dataset.icones.split(' ').map(dessinDUnBouton).filter(Boolean);
    const cible = element.matches('summary') ? (element.querySelector(':scope > span') ?? element) : element;
    cible.prepend(...dessins);
  }
}

const PREFIXE_BOUTON_DU_PLATEAU = 'plateau:';
function dessinDUnBouton(nom) {
  if (nom.startsWith(PREFIXE_BOUTON_DU_PLATEAU)) return dessinDUnBoutonDuPlateau(nom.slice(PREFIXE_BOUTON_DU_PLATEAU.length));
  const icone = document.getElementById(nom);
  return icone ? dessinDeLIcone(icone) : null;
}

// Le rond du Berserk, son contour compris (styles.css, .bouton-berserk-fond).
const CONTOUR_DU_ROND = 0.5;
function cadreDUnRond(rond) {
  const [x, y, r] = ['cx', 'cy', 'r'].map((attribut) => Number(rond.getAttribute(attribut)));
  const rayon = r + CONTOUR_DU_ROND;
  return [x - rayon, y - rayon, rayon * 2, rayon * 2];
}

// Un bouton dessine sur le plateau : sa copie dans un petit <svg> cadre sur son fond.
function dessinDUnBoutonDuPlateau(selecteur) {
  const bouton = document.querySelector(`#plateau ${selecteur}`);
  const fond = bouton?.querySelector('rect, .bouton-berserk-fond');
  if (!fond) return null;
  const cadre = (fond.matches('circle') ? cadreDUnRond(fond) : ['x', 'y', 'width', 'height'].map((attribut) => fond.getAttribute(attribut))).join(' ');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', cadre);
  svg.setAttribute('class', 'icone-bouton');
  const copie = bouton.cloneNode(true);
  copie.removeAttribute('style');
  copie.classList.remove('bouton-fin-piste-inactif', 'bouton-berserk-cache', 'bouton-berserk-actif', 'bouton-berserk-fige');
  copie.querySelector('title')?.remove();
  svg.append(copie);
  const dessin = document.createElement('span');
  dessin.className = 'dessin-icone dessin-icone-plateau';
  dessin.setAttribute('aria-hidden', 'true');
  dessin.append(svg);
  return dessin;
}

function demarrerAide(elements) {
  illustrerLesIcones(elements.corps);
  illustrerLesIcones(document.getElementById('message-demarrage-pendules'));
  illustrerLesNotesDesBoites(); // interface/boutons-cites.js
  colorerLesCouleurs(elements.corps);
  preparerChapitres(elements.corps);
  // Ce qui a change, en orange (interface/aide-nouveautes.js).
  marquerLesNouveautesDeLAide();
  // Apres un rechargement ordinaire, une nouvelle version n'est pas encore « vue » : l'Aide la dira au prochain lancement.
  const rechargementOrdinaire = raisonDuRechargement() === RECHARGEMENT_ORDINAIRE;
  const nouvelleVersion = !rechargementOrdinaire && versionNouvellementChargee();
  const deplierLEntete = preparerLEnteteQuiSeReplie(elements.dialogue, [elements.version, elements.horsLigne], elements.replier);
  function afficherHorsLigne() {
    elements.horsLigne.textContent = 'Hors ligne : vérification...';
    etatHorsLigne()
      .then((phrase) => (elements.horsLigne.textContent = `Hors ligne : ${phrase}`))
      .catch(() => (elements.horsLigne.textContent = 'Hors ligne : état inconnu.'));
  }

  function afficherVersion() {
    elements.version.textContent = 'Version : recherche...';
    const versionAffichee = NOM_VERSION_KAAH_TEST;
    elements.version.textContent = `Version : ${versionAffichee}`;
    const chercher = 'caches' in window ? window.caches.keys() : Promise.resolve([]);
    chercher
      .then((noms) => {
        const nomCache = noms.find((n) => n.startsWith('kaah-'));
        if (nomCache && nomCache !== `kaah-${NOM_VERSION_KAAH_TEST}`) {
          elements.version.textContent = `Version : ${versionAffichee} (copie hors ligne : ${nomCache.replace('kaah-', '')})`;
        }
      })
      .catch(() => {});
  }

  function afficherJeuxDAjoutsASoi() {
    const jeux = jeuxDAjoutsASoi(lireRegistreDesAjouts());
    elements.jeuxDAjoutsASoi.textContent = jeux.length > 0 ? `${jeux.map((jeu) => jeu.texte).join(' ; ')}.` : "aucun pour l'instant.";
  }

  function ouvrir() {
    afficherVersion();
    afficherHorsLigne();
    afficherJeuxDAjoutsASoi();
    if (!elements.dialogue.open) {
      deplierLEntete();
      elements.dialogue.showModal();
    }
  }

  // La verification du lancement peut renommer la copie hors ligne, l'Aide deja ouverte.
  document.addEventListener('version-verifiee', () => elements.dialogue.open && afficherVersion());
  elements.bouton.addEventListener('click', ouvrir);
  for (const bouton of elements.fermer) bouton.addEventListener('click', () => elements.dialogue.close());
  // Par-dessus les boites du demarrage (reprise de partie...), une fois la
  // page prete. Aussi apres le chargement d'une nouvelle version, meme si KAAH s'est recharge lui-meme (saab, 2026-12-09 :
  // « Au chargement d'une nouvelle version, afficher Aide car on dirait que ça affiche parfois Mes parties »).
  // Au lancement, seulement si le profil d'affichage le coche (saab, 2026-12-10 ; moteur/profil-affichage.js).
  const situation = { lanceParLUtilisateur: lancementParLUtilisateur(), miseAJourChargee: !lancementParLUtilisateur() && !rechargementOrdinaire, nouvelleVersion, partieEnCours: false };
  if (fenetresAOuvrir(ouvertureDuProfilDAffichage(), situation).aide) setTimeout(ouvrir, 0);
}
