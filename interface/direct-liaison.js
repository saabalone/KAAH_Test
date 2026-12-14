// La LIAISON d'une partie en direct (saab, 2026-12-13) : WebRTC, que le navigateur contient deja.
// Sur le meme Wi-Fi (ou le partage de connexion de l'un d'eux) : aucun serveur. A DISTANCE (saab, 2026-12-14) : par le relais
// (interface/direct-relais.js), avec les memes rappels.
// Rien des regles ni de la partie ici : des messages partent et arrivent (interface/direct.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : resumerLaConnexion, reconstruireLaConnexion (moteur/connexion-directe.js),
// entrerAuRelais (interface/direct-relais.js),
// demarrerLaVeille (interface/direct-veille.js).

const DELAI_DES_ADRESSES_MS = 5000; // le temps laisse au navigateur pour trouver ses adresses

const liaisonDirectePossible = () => 'RTCPeerConnection' in window;

// Vrai des que ce navigateur trouve une adresse a donner ; Opera n'en donne pas. Avant d'ouvrir la partie d'une invitation : elle
// n'y servirait a rien.
async function navigateurSaitSeRelier() {
  if (!liaisonDirectePossible()) return false;
  const essai = new RTCPeerConnection({ iceServers: [] });
  const trouvee = new Promise((fini) => {
    essai.onicecandidate = ({ candidate }) => {
      if (!candidate) fini(false);
      else if (resumerLaConnexion(`a=${candidate.candidate}`)) fini(true);
    };
    setTimeout(() => fini(false), DELAI_DES_ADRESSES_MS);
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
  let ecoute = null; // { surEtat('connecte' | 'silence' | 'retour' | 'coupe' | 'echec', ou par le relais 'attente' | 'injoignable' ; secondes de silence), surMessage(objet) }
  const enAttente = [];
  let veille = null;
  let relais = null; // a distance, a la place de la connexion
  let attendLAutre = false; // le QR est donne, l'autre n'est pas encore la
  const surEtat = (etat, secondes) => ecoute?.surEtat(etat, secondes);
  const surMessage = (message) => (ecoute ? ecoute.surMessage(message) : enAttente.push(message));

  function arreterLaVeille() {
    veille?.arreter();
    veille = null;
  }
  function envoyer(message) {
    if (relais) return relais.envoyer(message);
    if (canal?.readyState === 'open') canal.send(JSON.stringify(message));
  }
  function fermer() {
    arreterLaVeille();
    // Sans ses rappels : fermer l'ancienne liaison n'est pas une coupure de la nouvelle.
    if (canal) canal.onopen = canal.onclose = canal.onmessage = null;
    if (connexion) connexion.onconnectionstatechange = connexion.ondatachannel = null;
    connexion?.close();
    relais?.fermer();
    relais = null;
    connexion = canal = null;
    attendLAutre = false;
    enAttente.length = 0;
  }

  const estOuverte = () => (relais ? relais.estOuvert() : canal?.readyState === 'open');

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

  function ouvrir() {
    fermer();
    attendLAutre = true;
    connexion = new RTCPeerConnection({ iceServers: [] }); // aucun serveur : le reseau local seulement
    const celleCi = connexion;
    connexion.onconnectionstatechange = () => {
      if (celleCi.connectionState !== 'failed') return;
      const etaitOuverte = canal?.readyState === 'open';
      arreterLaVeille(); // elle ne reviendra plus seule
      attendLAutre = false;
      surEtat(etaitOuverte ? 'coupe' : 'echec');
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
      if (!estOuverte()) return;
      surEtat('connecte');
      for (const message of enAttente.splice(0)) surMessage(message);
    },
    estOuverte,
    // { secret, place } de la salle ou l'on est, ou null.
    relais: () => relais && !relais.estFerme() && { secret: relais.secret, place: relais.place },
    // A distance, sans lien de plus : ceux de la partie (relaisDeLaPartie). Deja dans cette salle : on y reste.
    rejoindre(garde) {
      if (relais?.secret === garde.secret && !relais.estFerme()) return;
      fermer();
      relais = entrerAuRelais(garde, { surEtat, surMessage });
    },
    // Est-ce cet appareil qui n'a plus de reseau, ou l'autre qui se tait ?
    estSansReseau: () => !navigator.onLine || Boolean(relais && !relais.estEntre()),
    attendLAutre: () => attendLAutre,
    attendUneReponse: () => connexion?.signalingState === 'have-local-offer',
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
