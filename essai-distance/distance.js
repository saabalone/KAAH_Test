// Page d'ESSAI (saab, 2026-12-14 : « entre 2 appareils n'importe où, il faudrait internet, mais ce serait possible? » ; « Ok 1 ») :
// WebRTC par internet. Un service public (STUN) dit a chaque appareil son adresse vue de l'exterieur ; les coups vont ensuite
// directement de l'un a l'autre. Deux liens a echanger par message. Le journal ne montre jamais une adresse entiere.
const $ = (id) => document.getElementById(id);
const CANAL = 'kaah-essai-distance';
const ANNUAIRES = ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'];
const DELAI_DES_ADRESSES = 8000; // ms
const DELAI_ENTRE_DEUX_RELANCES = 5000; // ms
let connexion = null;
let canal = null;
let reponseRecue = false;
let dernieresNouvelles = 0; // quand l'autre a donne signe de vie pour la derniere fois
let sansNouvelles = false;
const DELAI_ENTRE_DEUX_SIGNES = 2000; // ms
const SILENCE_INQUIETANT = 6000; // ms : trois signes de vie manques

// Les coupures (saab, 2026-12-14 : « Penser à alerter des coupures d'internet ») : le navigateur ne les voit qu'apres une demi-minute ;
// ici, des que l'autre se tait, et en disant de quel cote cela vient.
function surveiller() {
  dernieresNouvelles = Date.now();
  setInterval(() => {
    if (canal.readyState === 'open') canal.send(JSON.stringify({ ping: performance.now() }));
    const silence = Date.now() - dernieresNouvelles;
    if (silence < SILENCE_INQUIETANT || canal.readyState !== 'open') return;
    const secondes = Math.round(silence / 1000);
    const texte = navigator.onLine ? `Plus de nouvelles de l’autre appareil depuis ${secondes} s : internet coupé, ou téléphone en veille` : `Votre appareil n’a plus internet (${secondes} s)`;
    if (!sansNouvelles) {
      noter(texte);
      navigator.vibrate?.(300);
    }
    sansNouvelles = true;
    $('etat').textContent = texte;
    $('etat').className = 'attente';
  }, DELAI_ENTRE_DEUX_SIGNES);
}
function signeDeVie() {
  if (sansNouvelles) etat(`CONNECTÉ : c’est revenu après ${Math.round((Date.now() - dernieresNouvelles) / 1000)} s`, 'oui');
  sansNouvelles = false;
  dernieresNouvelles = Date.now();
}

const noter = (texte) => ($('journal').textContent += `${new Date().toLocaleTimeString()} ${texte}\n`);
function etat(texte, classe) {
  $('etat').textContent = texte;
  $('etat').className = classe;
  noter(texte);
}

// Une adresse : [type, adresse, port] ; type : 'host' (le reseau de la maison) ou 'srflx' (vue d'internet).
const sorteDAdresse = ([type, adresse]) => `${type === 'srflx' ? 'internet' : 'locale'} ${adresse.includes('.local') ? 'masquée' : adresse.includes(':') ? 'IPv6' : 'IPv4'}`;
function resumer(sdp) {
  const lire = (motif) => motif.exec(sdp)[1].trim();
  const adresses = [...sdp.matchAll(/a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ (host|srflx)/gi)].map(([, adresse, port, type]) => `${type}|${adresse}|${port}`);
  const empreinte = btoa(String.fromCharCode(...lire(/a=fingerprint:sha-256 (.+)/i).split(':').map((octet) => parseInt(octet, 16))));
  return [lire(/a=ice-ufrag:(.+)/), lire(/a=ice-pwd:(.+)/), empreinte, [...new Set(adresses)].map((a) => a.split('|'))];
}
const candidat = ([type, adresse, port], rang) => `candidate:${rang + 1} 1 udp ${(type === 'host' ? 2122260223 : 1686052607) - rang} ${adresse} ${port} typ ${type}${type === 'srflx' ? ' raddr 0.0.0.0 rport 0' : ''}`;
function reconstruire([ufrag, pwd, empreinte, adresses], type) {
  const hexa = [...atob(empreinte)].map((c) => c.charCodeAt(0).toString(16).padStart(2, '0').toUpperCase()).join(':');
  return ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
    `a=ice-ufrag:${ufrag}`, `a=ice-pwd:${pwd}`, `a=fingerprint:sha-256 ${hexa}`, `a=setup:${type === 'offer' ? 'actpass' : 'active'}`, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144',
    ...adresses.map((adresse, rang) => `a=${candidat(adresse, rang)}`), ''].join('\r\n');
}
const enCode = (objet) => btoa(JSON.stringify(objet)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const deCode = (texte) => JSON.parse(atob(texte.replaceAll('-', '+').replaceAll('_', '/')));

const adressesTrouvees = () => new Promise((fini) => {
  if (connexion.iceGatheringState === 'complete') return fini();
  connexion.addEventListener('icegatheringstatechange', () => connexion.iceGatheringState === 'complete' && fini());
  setTimeout(fini, DELAI_DES_ADRESSES);
});

function brancherLeCanal(nouveau) {
  canal = nouveau;
  canal.onopen = async () => {
    etat('CONNECTÉ', 'oui');
    $('code').hidden = $('reponse').hidden = true;
    $('jeu').hidden = false;
    surveiller();
    noterLeChemin();
  };
  canal.onclose = () => etat('La connexion est coupée', 'non');
  canal.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    signeDeVie();
    if (message.ping) canal.send(JSON.stringify({ pong: message.ping }));
    if (message.pong) $('delai').textContent = `${Math.round(performance.now() - message.pong)} ms`;
    if (message.coup) {
      $('recu').textContent = message.coup;
      noter(`reçu ${message.coup}`);
    }
  };
}
// Par ou passent les coups : le reseau de la maison, ou internet.
async function noterLeChemin() {
  const mesures = new Map([...(await connexion.getStats())]);
  const transport = [...mesures.values()].find(({ type }) => type === 'transport');
  const paire = mesures.get(transport?.selectedCandidatePairId);
  if (paire) noter(`chemin : ${mesures.get(paire.localCandidateId).candidateType} → ${mesures.get(paire.remoteCandidateId).candidateType}`);
}

function nouvelleConnexion() {
  connexion = new RTCPeerConnection({ iceServers: [{ urls: ANNUAIRES }] });
  connexion.oniceconnectionstatechange = () => noter(`recherche : ${connexion.iceConnectionState}`);
  connexion.onconnectionstatechange = () => {
    if (connexion.connectionState === 'failed') etat(reponseRecue ? 'Échec : les deux appareils ne se joignent pas (je réessaie)' : 'J’attends l’autre appareil', reponseRecue ? 'non' : 'attente');
  };
  $('recommencer').hidden = false;
}
// Le temps que le lien arrive par message, le navigateur abandonnerait : on lui redonne les adresses de l'autre jusqu'a la connexion.
function relancer(adresses) {
  const minuterie = setInterval(() => {
    if (connexion.connectionState === 'connected') return clearInterval(minuterie);
    adresses.forEach((adresse, rang) => connexion.addIceCandidate({ candidate: candidat(adresse, rang), sdpMid: '0' }).catch(() => {}));
  }, DELAI_ENTRE_DEUX_RELANCES);
}

async function montrerMonCode(cle, consigne) {
  etat('Je cherche mon adresse internet…', 'attente');
  await adressesTrouvees();
  const resume = resumer(connexion.localDescription.sdp);
  noter(`mes adresses : ${resume[3].map(sorteDAdresse).join(', ') || 'AUCUNE'}`);
  if (!resume[3].length) return etat('Aucune adresse trouvée : essayez avec Chrome', 'non');
  // Deux appareils du meme reseau se trouvent avant que l'annuaire ne reponde : ce n'est pas une erreur.
  if (!resume[3].some(([type]) => type === 'srflx')) noter('pas d’adresse internet : même réseau, ou annuaire injoignable');
  // La meme adresse avec deux ports : le reseau en change pour chaque interlocuteur, la liaison directe y est difficile.
  const enIPv4 = resume[3].filter(([type, adresse]) => type === 'srflx' && !adresse.includes(':'));
  if (enIPv4.length > 1) noter('réseau : difficile en IPv4 (un port par interlocuteur)');
  const lien = `${location.origin}${location.pathname}#${cle}=${enCode(resume)}`;
  $('depart').hidden = true;
  $('code').hidden = false;
  $('consigne').textContent = consigne;
  $('lien').value = lien;
  $('copier').onclick = () => {
    $('lien').select();
    $('lien').setSelectionRange(0, lien.length);
    $('copie').textContent = document.execCommand('copy') ? 'Copié : collez-le dans un message.' : 'La copie a échoué : utilisez le cadre ci-dessous.';
  };
  $('partager').hidden = !navigator.share;
  $('partager').onclick = () => navigator.share({ text: lien }).catch(() => {});
  etat('J’attends l’autre appareil', 'attente');
}

async function commencer() {
  $('commencer').disabled = true;
  nouvelleConnexion();
  brancherLeCanal(connexion.createDataChannel('kaah'));
  await connexion.setLocalDescription(await connexion.createOffer());
  await montrerMonCode('o', '1) Envoyez ce lien à l’autre appareil. Laissez cette page ouverte.');
  $('reponse').hidden = $('code').hidden;
  // Le lien de la reponse, ouvert au lieu d'etre colle, s'ouvre dans un autre onglet : il passe la reponse a celui-ci.
  new BroadcastChannel(CANAL).onmessage = ({ data }) => accepter(data);
}
async function accepter(code) {
  if (reponseRecue) return;
  reponseRecue = true;
  const resume = deCode(code);
  etat('Réponse reçue, je me connecte…', 'attente');
  noter(`l'autre : ${resume[3].map(sorteDAdresse).join(', ')}`);
  await connexion.setRemoteDescription({ type: 'answer', sdp: reconstruire(resume, 'answer') });
  relancer(resume[3]);
}
async function repondre(code) {
  const resume = deCode(code);
  nouvelleConnexion();
  noter(`l'autre : ${resume[3].map(sorteDAdresse).join(', ')}`);
  connexion.ondatachannel = ({ channel }) => brancherLeCanal(channel);
  await connexion.setRemoteDescription({ type: 'offer', sdp: reconstruire(resume, 'offer') });
  await connexion.setLocalDescription(await connexion.createAnswer());
  relancer(resume[3]);
  await montrerMonCode('r', 'Renvoyez ce lien à l’autre appareil, qui le colle. Laissez cette page ouverte.');
}
function transmettre(code) {
  $('depart').hidden = true;
  new BroadcastChannel(CANAL).postMessage(code);
  etat('C’est transmis : revenez à l’onglet d’avant', 'attente');
}

$('commencer').onclick = commencer;
$('recommencer').onclick = () => (location.href = location.pathname);
$('valider').onclick = () => {
  const code = /#r=([\w-]+)/.exec($('colle').value)?.[1];
  if (code) accepter(code);
  else etat('Ce n’est pas le lien de la réponse', 'non');
};
$('copier-journal').onclick = () => {
  const cadre = document.createElement('textarea');
  cadre.value = $('journal').textContent;
  document.body.append(cadre);
  cadre.select();
  $('copier-journal').textContent = document.execCommand('copy') ? 'Journal copié' : 'Copie impossible';
  cadre.remove();
};
for (const bouton of document.querySelectorAll('[data-coup]')) bouton.onclick = () => canal.send(JSON.stringify({ coup: bouton.dataset.coup }));
window.addEventListener('offline', () => noter('votre appareil n’a plus internet'));
window.addEventListener('online', () => noter('votre appareil a retrouvé internet'));
document.addEventListener('visibilitychange', () => noter(document.hidden ? 'page cachée' : 'page revenue'));
window.addEventListener('unhandledrejection', ({ reason }) => etat(`Erreur : ${reason.message}`, 'non'));
const recu = /^#([or])=([\w-]+)$/.exec(location.hash);
if (recu) {
  history.replaceState(null, '', location.pathname);
  $('depart').hidden = true;
  if (recu[1] === 'o') repondre(recu[2]);
  else transmettre(recu[2]);
}
