// La LIAISON d'une partie en direct (saab, 2026-12-13) : WebRTC, que le navigateur contient deja.
// Sur le meme Wi-Fi (ou le partage de connexion de l'un d'eux) : aucun serveur. A DISTANCE (saab, 2026-12-14 : « entre 2
// appareils n'importe où, il faudrait internet, mais ce serait possible? ») : un service public dit a chaque appareil son adresse vue
// d'internet, au moment de se relier ; les coups et les messages vont ensuite de l'un a l'autre, sans passer par lui.
// Rien des regles ni de la partie ici : des messages partent et arrivent (interface/direct.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : resumerLaConnexion, reconstruireLaConnexion,
// candidatsDeLaConnexion, natureDuReseau (moteur/connexion-directe.js),
// demarrerLaVeille (interface/direct-veille.js).

const DELAI_DES_ADRESSES_MS = 5000; // le temps laisse au navigateur pour trouver ses adresses
const SERVICES_D_ADRESSE = ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302']; // l'un remplace l'autre en panne
const DELAI_DES_ADRESSES_A_DISTANCE_MS = 8000;
const DELAI_ENTRE_DEUX_RELANCES_MS = 5000;
const DELAI_POUR_SE_TROUVER_MS = 120000; // a distance, une fois les deux liens echanges : certains reseaux n'y arrivent qu'apres une minute ou plus

const liaisonDirectePossible = () => 'RTCPeerConnection' in window;

// Vrai des que ce navigateur trouve une adresse a donner ; Opera n'en donne pas. Avant d'ouvrir la partie d'une invitation : elle
// n'y servirait a rien.
async function navigateurSaitSeRelier(parInternet) {
  if (!liaisonDirectePossible()) return false;
  const essai = new RTCPeerConnection({ iceServers: parInternet ? [{ urls: SERVICES_D_ADRESSE }] : [] });
  const trouvee = new Promise((fini) => {
    essai.onicecandidate = ({ candidate }) => {
      if (!candidate) fini(false);
      else if (resumerLaConnexion(`a=${candidate.candidate}`)) fini(true);
    };
    setTimeout(() => fini(false), DELAI_DES_ADRESSES_A_DISTANCE_MS);
  });
  essai.createDataChannel('essai');
  await essai.setLocalDescription(await essai.createOffer());
  const reponse = await trouvee;
  essai.close();
  return reponse;
}

// Une seule liaison a la fois : en refaire une ferme la precedente. Elle survit a la partie (laPageDeLaPartieSuivante, plus bas) :
// entre deux parties personne n'ecoute, les messages attendent.
function demarrerLiaisonDirecte() {
  let connexion = null;
  let canal = null;
  let ecoute = null; // { surEtat('connecte' | 'silence' | 'retour' | 'coupe' | 'echec', secondes de silence), surMessage(objet) }
  const enAttente = [];
  let veille = null;
  let aDistance = false;
  let resumes = { ici: null, autre: null };
  let attendLAutre = false; // le QR ou le lien est donne, l'autre n'est pas encore la
  const surEtat = (etat, secondes) => ecoute?.surEtat(etat, secondes);
  const surMessage = (message) => (ecoute ? ecoute.surMessage(message) : enAttente.push(message));

  function arreterLaVeille() {
    veille?.arreter();
    veille = null;
  }
  function envoyer(message) {
    if (canal?.readyState === 'open') canal.send(JSON.stringify(message));
  }
  function fermer() {
    arreterLaVeille();
    // Sans ses rappels : fermer l'ancienne liaison n'est pas une coupure de la nouvelle.
    if (canal) canal.onopen = canal.onclose = canal.onmessage = null;
    if (connexion) connexion.onconnectionstatechange = connexion.ondatachannel = null;
    connexion?.close();
    connexion = canal = null;
    attendLAutre = false;
    enAttente.length = 0;
  }

  function brancher(nouveau) {
    canal = nouveau;
    canal.onopen = () => {
      attendLAutre = false;
      veille = demarrerLaVeille({ envoyer, surSilence: (secondes) => surEtat('silence', secondes), surRetour: () => surEtat('retour') });
      surEtat('connecte');
    };
    canal.onclose = () => {
      arreterLaVeille();
      surEtat('coupe');
    };
    canal.onmessage = ({ data }) => {
      try {
        const message = JSON.parse(data);
        if (!veille?.recu(message)) surMessage(message);
      } catch (erreur) {
        console.error('Message direct illisible :', erreur);
      }
    };
  }

  function ouvrir(parInternet) {
    fermer();
    aDistance = parInternet;
    attendLAutre = true;
    resumes = { ici: null, autre: null };
    connexion = new RTCPeerConnection({ iceServers: aDistance ? [{ urls: SERVICES_D_ADRESSE }] : [] });
    const celleCi = connexion;
    connexion.onconnectionstatechange = () => {
      if (celleCi.connectionState !== 'failed') return;
      const etaitOuverte = canal?.readyState === 'open';
      // A distance, les liens voyagent par message : le navigateur n'a pas la patience d'attendre, KAAH si (insister).
      if (!etaitOuverte && aDistance) return;
      arreterLaVeille(); // elle ne reviendra plus seule
      attendLAutre = false;
      surEtat(etaitOuverte ? 'coupe' : 'echec');
    };
  }
  // Redonne au navigateur les adresses de l'autre, tant que les deux ne se sont pas trouves.
  function insister(resume) {
    const celleCi = connexion;
    const minuterie = setInterval(() => {
      if (celleCi !== connexion || !attendLAutre) return clearInterval(minuterie);
      for (const candidate of candidatsDeLaConnexion(resume)) celleCi.addIceCandidate({ candidate, sdpMid: '0' }).catch(() => {});
    }, DELAI_ENTRE_DEUX_RELANCES_MS);
  }
  function renoncerPlusTard() {
    const celleCi = connexion;
    setTimeout(() => {
      if (celleCi !== connexion || !attendLAutre) return;
      attendLAutre = false;
      surEtat('echec');
    }, DELAI_POUR_SE_TROUVER_MS);
  }

  const adressesTrouvees = (celleCi) =>
    new Promise((fini) => {
      if (celleCi.iceGatheringState === 'complete') return fini();
      celleCi.addEventListener('icegatheringstatechange', () => celleCi.iceGatheringState === 'complete' && fini());
      setTimeout(fini, aDistance ? DELAI_DES_ADRESSES_A_DISTANCE_MS : DELAI_DES_ADRESSES_MS);
    });
  // Le resume a donner a l'autre, ou null si ce navigateur ne donne pas d'adresse.
  async function monResume(description) {
    const celleCi = connexion;
    await celleCi.setLocalDescription(description);
    await adressesTrouvees(celleCi);
    resumes.ici = resumerLaConnexion(celleCi.localDescription.sdp);
    return resumes.ici;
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
    estADistance: () => aDistance,
    attendLAutre: () => attendLAutre,
    attendUneReponse: () => connexion?.signalingState === 'have-local-offer',
    // { ici, autre } : natureDuReseau de chacun, ou null.
    reseaux: () => Object.fromEntries(Object.entries(resumes).map(([cote, resume]) => [cote, resume && natureDuReseau(resume)])),
    neplusEcouter() {
      ecoute = null;
    },
    fermer,
    async inviter(parInternet) {
      ouvrir(parInternet);
      brancher(connexion.createDataChannel('kaah'));
      return monResume(await connexion.createOffer());
    },
    async repondre(resume, parInternet) {
      ouvrir(parInternet);
      resumes.autre = resume;
      connexion.ondatachannel = ({ channel }) => brancher(channel);
      await connexion.setRemoteDescription({ type: 'offer', sdp: reconstruireLaConnexion(resume, 'offer') });
      if (aDistance) insister(resume);
      return monResume(await connexion.createAnswer());
    },
    // Vrai si la reponse etait attendue (une seule fois par invitation).
    async accepter(resume) {
      if (connexion?.signalingState !== 'have-local-offer') return false;
      resumes.autre = resume;
      await connexion.setRemoteDescription({ type: 'answer', sdp: reconstruireLaConnexion(resume, 'answer') });
      if (aDistance) {
        insister(resume);
        renoncerPlusTard();
      }
      return true;
    },
    envoyer,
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
