// La BOITE « En direct » (interface/direct.js) : choisir son camp, montrer son QR, scanner celui de l'autre — ou envoyer les liens —,
// et le temoin, en haut, qui dit si les deux appareils sont relies.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : svgDuQrCode, adresseDeCettePage, positionDeLaVarianteDuPlateau
// (interface/qr-lien.js), demarrerLecteurDeQr (interface/direct-camera.js), ecrireLInvitation, ecrireLaReponse, lireLaReponse
// (moteur/partie-en-direct.js), demarrerLaRepriseDuDirect (interface/direct-reprise.js), relaisDeLaPartie,
// garderLeRelais (interface/direct-relais.js), nouveauSecret (moteur/secret-direct.js) viennent de fichiers charges
// avant celui-ci.

const DELAI_DE_LA_FERMETURE_MS = 500;
const CANAL_DE_LA_REPONSE = 'kaah-direct-reponse';
const DELAI_DE_L_ACCUSE_MS = 1500;
const INVITE_A_TOUCHER = ' : touchez ici';
const MOTIF_DU_LIEN_DIRECT = /#(direct|direct-retour)=([\w\-.:~]+)/;
const lienDirect = (cle, texte) => `${adresseDeCettePage()}#${cle}=${texte}`;
const positionConnueDePartout = (nom, plateau) => positionDeLaVarianteDuPlateau(AUCUNE_RECUE)(nom, plateau);

// Le lien du direct ouvert avec la page ({ cle, texte }), oublie aussitot ; sinon null.
function lireLeLienDirect() {
  const morceaux = MOTIF_DU_LIEN_DIRECT.exec(window.location.hash);
  if (!morceaux) return null;
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
  return { cle: morceaux[1], texte: morceaux[2] };
}

// `direct` : { cle, camp }, ou null ; `liaison` : interface/direct-liaison.js ; `descriptionDeLaPartie()` : celle de l'invitation ;
// `estRelie()`, `estFinie()` : rien a relier quand c'est fait, ou que la partie est finie ;
// `noterADistance(oui)` : dans le titre de la partie ; `dejaCommencee()` : on la reprend ; `deconnecter()` : previent l'autre et coupe.
function demarrerLaBoiteDuDirect(elements, direct, liaison, { noterADistance, descriptionDeLaPartie, estRelie, estFinie, dejaCommencee, deconnecter }) {
  const lecteur = demarrerLecteurDeQr(elements.video);
  let dernieresSections = []; // pour retrouver son QR ou son lien, la boite fermee

  // `suite()` : des morceaux de plus, refaits pour chacun des deux endroits (les aides de l'autre).
  function montrerLEtat(texte, classe = '', suite = () => []) {
    for (const element of [elements.etat, elements.temoin]) {
      // « touchez ici » : seulement sur le cadre du haut, qui se touche.
      element.replaceChildren(element === elements.etat ? texte.split(INVITE_A_TOUCHER)[0] : texte, ...suite());
      element.classList.remove('direct-connecte', 'direct-coupe');
      if (classe) element.classList.add(classe);
    }
  }
  function montrer(section) {
    for (const cle of ['creation', 'invitation', 'qr', 'retour', 'depart', 'reprise']) elements[cle].hidden = !section.includes(cle);
    dernieresSections = section;
    if (!elements.dialogue.open) elements.dialogue.showModal();
  }
  // A distance (le relais), pas de QR : personne n'est la pour le photographier.
  function montrerLeCode(cle, texte, consigne, aDistance = false) {
    const lien = lienDirect(cle, texte);
    const svg = aDistance ? '' : svgDuQrCode(lien);
    elements.image.innerHTML = svg;
    elements.consigne.textContent = svg || aDistance ? consigne : 'Trop long pour un QR : envoyez le lien.';
    elements.partager.hidden = !navigator.share;
    elements.lien.value = lien;
    elements.copier.textContent = 'Copier le lien';
  }

  const preparerLaReprise = demarrerLaRepriseDuDirect(elements.repriseDuDirect, direct, {
    nomDeLAutre: () => descriptionDeLaPartie().joueurs[couleurAdverse(direct.camp)],
    inviter,
    rejoindre,
    renvoyer: inviterADistance,
    estEnSalle: () => Boolean(liaison.relais()),
    choisir: montrerLesDeuxCadres,
  });
  function montrerLaReconnexion() {
    if (direct.hote && !dejaCommencee()) return montrerLesDeuxCadres();
    preparerLaReprise();
    montrer(['reprise']);
  }
  function montrerLesDeuxCadres() {
    elements.explication.textContent = `Vous jouez ${NOM_CAMP[direct.camp]}. Un seul des deux appareils choisit ci-dessous.`;
    permettreDInviter(true);
    montrer(['invitation']);
  }
  const permettreDInviter = (oui) => {
    elements.inviter.disabled = elements.inviterADistance.disabled = elements.repriseDuDirect.reprendre.disabled = !oui;
  };
  // Pendant que l'autre repond, son QR est toujours bon : en refaire un l'annulerait. Le lien, lui, ne change jamais.
  function rouvrir() {
    if (liaison.attendLAutre()) montrer(dernieresSections);
    else if (liaison.relais()?.place === 'a' && !dejaCommencee()) inviterADistance();
    else montrerLaReconnexion();
  }

  const lInvitation = () => ({ ...descriptionDeLaPartie(), campDeLInvite: couleurAdverse(direct.camp) });
  async function inviter() {
    permettreDInviter(false);
    montrerLEtat('Autorisez la caméra…');
    await lecteur.autoriser();
    const resume = await liaison.inviter();
    lecteur.arreter();
    permettreDInviter(true);
    if (!resume) return montrerLEtat('Ce navigateur ne sait pas se relier : ouvrez KAAH dans Chrome, Edge ou Safari', 'direct-coupe');
    const consigne = lecteur.saitLire() ? '1) L’autre joueur photographie ce QR : KAAH s’ouvre chez lui. 2) Il vous montre son QR : touchez « Scanner sa réponse ».' : '1) L’autre joueur photographie ce QR : KAAH s’ouvre chez lui. 2) Il vous envoie son lien : collez-le ci-dessous.';
    montrerLeCode('direct', ecrireLInvitation(direct.cle, resume, lInvitation(), positionConnueDePartout), consigne);
    elements.scanner.hidden = !lecteur.saitLire();
    elements.noteColle.textContent = 'Sans caméra : collez ici le lien de l’autre.';
    elements.colle.value = '';
    montrerLEtat('En attente de l’autre appareil');
    montrer(['qr', 'retour']);
  }
  // A distance : un seul lien, toujours le meme pour cette partie ; l'autre l'ouvre, et les deux se trouvent par le relais.
  function inviterADistance() {
    const deja = relaisDeLaPartie(direct.cle);
    // L'invite qui invite a son tour ouvre une autre salle : le lien donne toujours la place 'b'.
    const garde = deja?.place === 'a' ? deja : { secret: nouveauSecret(), place: 'a' };
    garderLeRelais(direct.cle, garde);
    noterADistance(true);
    montrerLeCode('direct', ecrireLInvitation(direct.cle, garde.secret, lInvitation(), positionConnueDePartout, true), 'Envoyez ce lien à l’autre joueur. Il l’ouvre, et la partie commence toute seule. Après une coupure, pas besoin d’un autre lien.', true);
    montrer(['qr']);
    rejoindre();
  }
  function rejoindre() {
    montrerLEtat('Connexion au relais…');
    liaison.rejoindre(relaisDeLaPartie(direct.cle));
    if (!elements.reprise.hidden) preparerLaReprise();
  }
  elements.inviter.addEventListener('click', inviter);
  elements.inviterADistance.addEventListener('click', inviterADistance);
  elements.recommencer.addEventListener('click', montrerLesDeuxCadres);
  elements.partager.addEventListener('click', () => navigator.share({ text: elements.lien.value }).catch(() => {})); // refuse : le lien reste a copier
  async function recevoirLaReponse(texte) {
    const morceaux = MOTIF_DU_LIEN_DIRECT.exec(texte);
    if (morceaux?.[1] === 'direct') return montrerLEtat('C’est votre propre lien : il faut celui que l’autre vous renvoie', 'direct-coupe');
    const reponse = morceaux ? lireLaReponse(morceaux[2]) : null;
    if (reponse?.cle !== direct?.cle || !(await liaison.accepter(reponse.connexion))) return montrerLEtat('Ce n’est pas la réponse attendue', 'direct-coupe');
    montrerLEtat('Réponse reçue, connexion…');
  }
  elements.scanner.addEventListener('click', async () => {
    if (!(await lecteur.autoriser())) return montrerLEtat('Caméra refusée : collez le lien de l’autre', 'direct-coupe');
    elements.cadreVideo.hidden = false;
    elements.cadreVideo.scrollIntoView({ block: 'center' });
    await lecteur.lire((texte) => {
      const bon = MOTIF_DU_LIEN_DIRECT.exec(texte)?.[1] === 'direct-retour';
      if (bon) recevoirLaReponse(texte);
      return bon;
    });
    elements.cadreVideo.hidden = true;
  });
  elements.connecter.addEventListener('click', () => recevoirLaReponse(elements.colle.value));
  elements.copier.addEventListener('click', () => {
    elements.lien.select();
    elements.copier.textContent = document.execCommand('copy') ? 'Copié !' : 'Copie impossible';
  });
  elements.temoin.addEventListener('click', () => {
    if (estRelie() || estFinie()) montrer(['depart']);
    else rouvrir();
  });
  elements.deconnecter.addEventListener('click', () => {
    elements.dialogue.close();
    deconnecter();
  });
  // « Fermer KAAH » (saab, 2026-12-13 : « pour le moment on est obliger d'aller le fermer ailleurs ») : le navigateur ne l'accorde pas
  // toujours a une page ; sinon, elle dit qu'on peut la fermer.
  elements.quitter.addEventListener('click', async () => {
    await deconnecter();
    window.top.close();
    setTimeout(() => {
      elements.dialogue.close();
      window.alert('Déconnecté, partie enregistrée. Ce navigateur ne laisse pas KAAH se fermer tout seul : fermez sa fenêtre ou son onglet.');
    }, DELAI_DE_LA_FERMETURE_MS);
  });
  elements.fermer.addEventListener('click', () => elements.dialogue.close());
  elements.dialogue.addEventListener('close', () => lecteur.arreter());

  // Le 2e QR photographie par l'appareil photo du telephone ouvre une autre page de KAAH : elle passe la reponse a celle qui attend.
  const canalDeLaReponse = 'BroadcastChannel' in window ? new BroadcastChannel(CANAL_DE_LA_REPONSE) : null;
  canalDeLaReponse?.addEventListener('message', ({ data }) => {
    const reponse = typeof data === 'string' ? lireLaReponse(MOTIF_DU_LIEN_DIRECT.exec(data)?.[2] ?? '') : null;
    if (!reponse || !direct || reponse.cle !== direct.cle || !liaison.attendUneReponse() || estFinie()) return;
    canalDeLaReponse.postMessage({ recue: reponse.cle });
    recevoirLaReponse(data);
  });
  // Vrai si une page de ce navigateur l'attendait : sinon, dire « transmise » serait faux.
  const passerLaReponse = (texte) =>
    new Promise((fini) => {
      if (!canalDeLaReponse) return fini(false);
      const { cle } = lireLaReponse(texte) ?? {};
      canalDeLaReponse.addEventListener('message', ({ data }) => data?.recue === cle && fini(true));
      canalDeLaReponse.postMessage(`#direct-retour=${texte}`);
      setTimeout(() => fini(false), DELAI_DE_L_ACCUSE_MS);
    });

  async function repondreALInvitation(resumeDeLAutre) {
    montrerLEtat('Préparation…');
    const resume = await liaison.repondre(resumeDeLAutre);
    if (!resume) return montrerLEtat('Ce navigateur ne sait pas se relier : ouvrez KAAH dans Chrome, Edge ou Safari', 'direct-coupe');
    montrerLeCode('direct-retour', ecrireLaReponse(direct.cle, resume), 'Montrez ce QR à l’autre joueur : il touche « Scanner sa réponse ». Gardez cette page ouverte.');
    montrerLEtat('En attente de l’autre appareil');
    montrer(['qr']);
  }

  // Nouvelle partie > En direct… : il ne reste qu'a choisir son camp.
  let surCamp = null;
  const prendreLeCamp = (camp) => {
    elements.dialogue.close();
    surCamp(camp);
  };
  elements.noir.addEventListener('click', () => prendreLeCamp('noir'));
  elements.blanc.addEventListener('click', () => prendreLeCamp('blanc'));
  elements.hasard.addEventListener('click', () => prendreLeCamp(Math.random() < 0.5 ? 'noir' : 'blanc'));
  function choisirLeCamp(rappel) {
    surCamp = rappel;
    elements.etat.textContent = '';
    montrer(['creation']);
  }

  return {
    montrerLEtat,
    montrerLaReconnexion,
    rouvrir,
    rejoindre,
    repondreALInvitation,
    choisirLeCamp,
    passerLaReponse,
    montrerLeTemoin: (oui) => {
      elements.temoin.hidden = !oui;
    },
  };
}
