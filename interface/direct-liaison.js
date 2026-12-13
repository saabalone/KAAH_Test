// La LIAISON d'une partie en direct (saab, 2026-12-13) : WebRTC, que le navigateur contient deja, et la camera qui lit le QR de
// l'autre. Aucun serveur : les deux appareils doivent etre sur le meme Wi-Fi (ou le partage de connexion de l'un d'eux).
// Rien des regles ni de la partie ici : des messages partent et arrivent (interface/direct.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : resumerLaConnexion, reconstruireLaConnexion (moteur/connexion-directe.js).

const DELAI_DES_ADRESSES_MS = 5000; // le temps laisse au navigateur pour trouver ses adresses
const DELAI_ENTRE_DEUX_LECTURES_MS = 250;

const liaisonDirectePossible = () => 'RTCPeerConnection' in window;

// Une seule liaison a la fois : en refaire une ferme la precedente. Elle survit a la partie (laPageDeLaPartieSuivante, plus bas) :
// entre deux parties personne n'ecoute, les messages attendent.
function demarrerLiaisonDirecte() {
  let connexion = null;
  let canal = null;
  let ecoute = null; // { surEtat('connecte' | 'coupe' | 'echec'), surMessage(objet) }
  const enAttente = [];
  const surEtat = (etat) => ecoute?.surEtat(etat);
  const surMessage = (message) => (ecoute ? ecoute.surMessage(message) : enAttente.push(message));

  function fermer() {
    // Sans ses rappels : fermer l'ancienne liaison n'est pas une coupure de la nouvelle.
    if (canal) canal.onopen = canal.onclose = canal.onmessage = null;
    if (connexion) connexion.onconnectionstatechange = connexion.ondatachannel = null;
    connexion?.close();
    connexion = canal = null;
    enAttente.length = 0;
  }

  function brancher(nouveau) {
    canal = nouveau;
    canal.onopen = () => surEtat('connecte');
    canal.onclose = () => surEtat('coupe');
    canal.onmessage = ({ data }) => {
      try {
        surMessage(JSON.parse(data));
      } catch (erreur) {
        console.error('Message direct illisible :', erreur);
      }
    };
  }

  function ouvrir() {
    fermer();
    connexion = new RTCPeerConnection({ iceServers: [] }); // aucun serveur : le reseau local seulement
    const celleCi = connexion;
    connexion.onconnectionstatechange = () => {
      if (celleCi.connectionState === 'failed') surEtat(canal?.readyState === 'open' ? 'coupe' : 'echec');
    };
  }

  const adressesTrouvees = (celleCi) =>
    new Promise((fini) => {
      if (celleCi.iceGatheringState === 'complete') return fini();
      celleCi.addEventListener('icegatheringstatechange', () => celleCi.iceGatheringState === 'complete' && fini());
      setTimeout(fini, DELAI_DES_ADRESSES_MS);
    });
  // Le resume a donner a l'autre, ou null si ce navigateur ne donne pas d'adresse.
  async function monResume(description) {
    const celleCi = connexion;
    await celleCi.setLocalDescription(description);
    await adressesTrouvees(celleCi);
    return resumerLaConnexion(celleCi.localDescription.sdp);
  }

  return {
    // La partie qui ecoute ; deja relie (une Revanche) : elle l'apprend aussitot, puis recoit ce qui attendait.
    ecouter(rappels) {
      ecoute = rappels;
      if (canal?.readyState !== 'open') return;
      surEtat('connecte');
      for (const message of enAttente.splice(0)) surMessage(message);
    },
    estOuverte: () => canal?.readyState === 'open',
    neplusEcouter() {
      ecoute = null;
    },
    fermer,
    async inviter() {
      ouvrir();
      brancher(connexion.createDataChannel('kaah'));
      return monResume(await connexion.createOffer());
    },
    async repondre(resume) {
      ouvrir();
      connexion.ondatachannel = ({ channel }) => brancher(channel);
      await connexion.setRemoteDescription({ type: 'offer', sdp: reconstruireLaConnexion(resume, 'offer') });
      return monResume(await connexion.createAnswer());
    },
    // Vrai si la reponse etait attendue (une seule fois par invitation).
    async accepter(resume) {
      if (connexion?.signalingState !== 'have-local-offer') return false;
      await connexion.setRemoteDescription({ type: 'answer', sdp: reconstruireLaConnexion(resume, 'answer') });
      return true;
    },
    envoyer(message) {
      if (canal?.readyState === 'open') canal.send(JSON.stringify(message));
    },
  };
}

// Une partie de plus SANS refaire les QR (saab, 2026-12-13 : « regarde aussi Revanche, ou autres option »). Chaque partie ouvre une
// page neuve, ce qui couperait la liaison : elle reste donc dans la premiere page, et la partie suivante s'ouvre dans un cadre qui
// la recouvre ; celle d'apres recharge ce cadre.
function pageQuiTientLaLiaison() {
  try {
    if (window.parent !== window && window.parent.liaisonDirecte) return window.parent;
  } catch {
    // KAAH dans le cadre d'un autre site
  }
  return window;
}
function liaisonDirecteDeKaah() {
  const page = pageQuiTientLaLiaison();
  page.liaisonDirecte ??= demarrerLiaisonDirecte();
  return page.liaisonDirecte;
}
// A la place du rechargement qui ouvre une partie ; la liaison n'a deja plus d'ecoute.
function laPageDeLaPartieSuivante() {
  if (pageQuiTientLaLiaison() !== window) return window.location.reload();
  for (const ouvert of document.querySelectorAll('dialog[open]')) ouvert.close(); // une boite ouverte passerait devant le cadre
  const cadre = document.createElement('iframe');
  cadre.className = 'cadre-partie-suivante';
  cadre.allow = 'camera; fullscreen; clipboard-write; web-share';
  cadre.src = window.location.pathname;
  document.body.append(cadre);
  cadre.focus();
}

// La camera, pour lire un QR sans quitter KAAH. Autorisee, elle fait aussi que le navigateur donne la vraie adresse Wi-Fi de
// l'appareil au lieu de la masquer (verifie par saab le 2026-12-13 : sans cela, PC et telephone ne se trouvent pas).
function demarrerLecteurDeQr(video) {
  let flux = null;

  async function autoriser() {
    if (flux) return true;
    try {
      flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    } catch {
      flux = null; // refusee, absente, ou page ouverte sans https
    }
    return Boolean(flux);
  }
  function arreter() {
    flux?.getTracks().forEach((piste) => piste.stop());
    flux = null;
    video.srcObject = null;
  }
  // Lit jusqu'a ce que `garder(texte)` soit vrai, ou qu'on arrete.
  async function lire(garder) {
    video.srcObject = flux;
    await video.play();
    const lecteur = new BarcodeDetector({ formats: ['qr_code'] });
    while (flux) {
      const codes = await lecteur.detect(video).catch(() => []);
      if (codes.some(({ rawValue }) => garder(rawValue))) break;
      await new Promise((suite) => setTimeout(suite, DELAI_ENTRE_DEUX_LECTURES_MS));
    }
    arreter();
  }
  return { saitLire: () => 'BarcodeDetector' in window, autoriser, lire, arreter };
}
