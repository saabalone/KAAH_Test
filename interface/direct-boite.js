// La BOITE « En direct » (interface/direct.js) : choisir son camp, montrer son QR, scanner celui de l'autre — ou envoyer les liens —,
// et le temoin, en haut, qui dit si les deux appareils sont relies.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : svgDuQrCode, adresseDeCettePage, positionDeLaVarianteDuPlateau
// (interface/qr-lien.js), demarrerLecteurDeQr (interface/direct-liaison.js), ecrireLInvitation, ecrireLaReponse, lireLaReponse
// (moteur/partie-en-direct.js) viennent de fichiers charges avant celui-ci.

const DELAI_DE_LA_FERMETURE_MS = 500;
const CANAL_DE_LA_REPONSE = 'kaah-direct-reponse';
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
// `estRelie()`, `estFinie()` : rien a relier quand c'est fait, ou que la partie est finie ; `deconnecter()` : previent l'autre et coupe.
function demarrerLaBoiteDuDirect(elements, direct, liaison, { descriptionDeLaPartie, estRelie, estFinie, deconnecter }) {
  const lecteur = demarrerLecteurDeQr(elements.video);

  function montrerLEtat(texte, classe = '') {
    for (const element of [elements.etat, elements.temoin]) {
      element.textContent = texte;
      element.classList.remove('direct-connecte', 'direct-coupe');
      if (classe) element.classList.add(classe);
    }
  }
  function montrer(section) {
    for (const cle of ['creation', 'invitation', 'qr', 'retour', 'depart']) elements[cle].hidden = !section.includes(cle);
    if (!elements.dialogue.open) elements.dialogue.showModal();
  }
  function montrerLeCode(cle, texte, consigne) {
    const lien = lienDirect(cle, texte);
    const svg = svgDuQrCode(lien);
    elements.image.innerHTML = svg;
    elements.consigne.textContent = svg ? consigne : 'Trop long pour un QR : envoyez le lien.';
    elements.lien.value = lien;
    elements.copier.textContent = 'Copier le lien';
  }

  function montrerLaReconnexion() {
    elements.explication.textContent = `Vous jouez ${NOM_CAMP[direct.camp]}. Les deux appareils sur le même Wi-Fi, un seul des deux touche « Montrer le QR ».`;
    elements.inviter.disabled = false;
    montrer(['invitation']);
  }

  elements.inviter.addEventListener('click', async () => {
    elements.inviter.disabled = true;
    montrerLEtat('Autorisez la caméra…');
    await lecteur.autoriser();
    const resume = await liaison.inviter();
    lecteur.arreter();
    if (!resume) {
      montrerLEtat('Ce navigateur ne sait pas se relier : essayez avec Chrome', 'direct-coupe');
      elements.inviter.disabled = false;
      return;
    }
    const invitation = { ...descriptionDeLaPartie(), campDeLInvite: couleurAdverse(direct.camp) };
    montrerLeCode('direct', ecrireLInvitation(direct.cle, resume, invitation, positionConnueDePartout), lecteur.saitLire() ? '1) L’autre joueur photographie ce QR : KAAH s’ouvre chez lui. 2) Il vous montre son QR : touchez « Scanner sa réponse ».' : '1) L’autre joueur photographie ce QR : KAAH s’ouvre chez lui. 2) Il vous envoie son lien : collez-le ci-dessous.');
    elements.scanner.hidden = !lecteur.saitLire();
    montrerLEtat('En attente de l’autre appareil');
    montrer(['qr', 'retour']);
  });
  async function recevoirLaReponse(texte) {
    const morceaux = MOTIF_DU_LIEN_DIRECT.exec(texte);
    const reponse = morceaux?.[1] === 'direct-retour' ? lireLaReponse(morceaux[2]) : null;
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
    else montrerLaReconnexion();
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
  canalDeLaReponse?.addEventListener('message', ({ data }) => direct && !estRelie() && !estFinie() && recevoirLaReponse(data));

  async function repondreALInvitation(resumeDeLAutre) {
    montrerLEtat('Préparation…');
    const resume = await liaison.repondre(resumeDeLAutre);
    if (!resume) return montrerLEtat('Ce navigateur ne sait pas se relier : essayez avec Chrome', 'direct-coupe');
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
    repondreALInvitation,
    choisirLeCamp,
    passerLaReponse: (texte) => canalDeLaReponse?.postMessage(`#direct-retour=${texte}`),
    montrerLeTemoin: (oui) => {
      elements.temoin.hidden = !oui;
    },
  };
}
