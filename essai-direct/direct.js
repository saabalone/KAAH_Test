// Page d'ESSAI (saab, 2026-12-13 : « connecter 2 tél ou pc pour jouer une même partie », « surtout dans la même pièce ») : deux
// appareils du meme Wi-Fi se parlent directement (WebRTC), sans serveur : un QR aller, un QR retour.
const $ = (id) => document.getElementById(id);
const CANAL = 'kaah-essai-direct';
const DELAI_DES_ADRESSES = 8000; // ms : le temps de trouver les adresses de l'appareil
let connexion = null;
let canal = null;
let reponseRecue = false;
let flux = null;

const noter = (texte) => ($('journal').textContent += `${new Date().toLocaleTimeString()} ${texte}\n`);
function etat(texte, classe) {
  $('etat').textContent = texte;
  $('etat').className = classe;
  noter(texte);
}

// Le strict necessaire d'une description WebRTC, pour un QR facile a lire : [ufrag, pwd, empreinte, [adresse:port...]].
function resumer(sdp) {
  const lire = (motif) => motif.exec(sdp)[1].trim();
  const adresses = [...sdp.matchAll(/a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gi)].map(([, hote, port]) => `${hote}|${port}`);
  const empreinte = btoa(String.fromCharCode(...lire(/a=fingerprint:sha-256 (.+)/i).split(':').map((octet) => parseInt(octet, 16))));
  return [lire(/a=ice-ufrag:(.+)/), lire(/a=ice-pwd:(.+)/), empreinte, [...new Set(adresses)]];
}
function reconstruire([ufrag, pwd, empreinte, adresses], type) {
  const hexa = [...atob(empreinte)].map((c) => c.charCodeAt(0).toString(16).padStart(2, '0').toUpperCase()).join(':');
  return ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
    `a=ice-ufrag:${ufrag}`, `a=ice-pwd:${pwd}`, `a=fingerprint:sha-256 ${hexa}`, `a=setup:${type === 'offer' ? 'actpass' : 'active'}`, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144',
    ...adresses.map((adresse, i) => { const [hote, port] = adresse.split('|'); return `a=candidate:${i + 1} 1 udp ${2122260223 - i} ${hote} ${port} typ host`; }), ''].join('\r\n');
}
const enCode = (objet) => btoa(JSON.stringify(objet)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const deCode = (texte) => JSON.parse(atob(texte.replaceAll('-', '+').replaceAll('_', '/')));

function dessinerLeQr(texte) {
  const matrice = matriceDuQrCode([...new TextEncoder().encode(texte)]);
  const marge = 4;
  const cote = matrice.length + 2 * marge;
  const carres = matrice.flatMap((ligne, y) => ligne.map((noir, x) => (noir ? `M${x + marge} ${y + marge}h1v1h-1z` : ''))).join('');
  $('qr').innerHTML = `<svg viewBox="0 0 ${cote} ${cote}" shape-rendering="crispEdges"><path d="${carres}"/></svg>`;
}

const adressesTrouvees = () => new Promise((fini) => {
  if (connexion.iceGatheringState === 'complete') return fini();
  connexion.addEventListener('icegatheringstatechange', () => connexion.iceGatheringState === 'complete' && fini());
  setTimeout(fini, DELAI_DES_ADRESSES);
});

function brancherLeCanal(nouveau) {
  canal = nouveau;
  canal.onopen = () => {
    etat('CONNECTÉ', 'oui');
    $('code').hidden = $('reponse').hidden = true;
    $('jeu').hidden = false;
    setInterval(() => canal.readyState === 'open' && canal.send(JSON.stringify({ ping: performance.now() })), 2000);
  };
  canal.onclose = () => etat('La connexion est coupée', 'non');
  canal.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.ping) canal.send(JSON.stringify({ pong: message.ping }));
    if (message.pong) $('delai').textContent = `${Math.round(performance.now() - message.pong)} ms`;
    if (message.coup) {
      $('recu').textContent = message.coup;
      noter(`reçu ${message.coup}`);
    }
  };
}

function nouvelleConnexion() {
  connexion = new RTCPeerConnection({ iceServers: [] }); // aucun serveur : le meme Wi-Fi seulement
  connexion.oniceconnectionstatechange = () => noter(`recherche : ${connexion.iceConnectionState}`);
  connexion.onconnectionstatechange = () => {
    noter(`connexion : ${connexion.connectionState}`);
    if (connexion.connectionState === 'failed') etat('Échec : les deux appareils ne se joignent pas', 'non');
    if (connexion.connectionState === 'disconnected') etat('Coupure… (elle peut revenir seule)', 'attente');
    if (connexion.connectionState === 'connected' && canal?.readyState === 'open') etat('CONNECTÉ', 'oui');
  };
  $('recommencer').hidden = false;
}

async function montrerMonCode(cle, consigne) {
  await adressesTrouvees();
  const resume = resumer(connexion.localDescription.sdp);
  noter(`adresses : ${resume[3].map((a) => (a.includes('.local') ? 'masquée (.local)' : a)).join(', ') || 'AUCUNE'}`);
  const lien = `${location.origin}${location.pathname}#${cle}=${enCode(resume)}`;
  if (!resume[3].length) return etat('Ce navigateur ne donne pas son adresse : essayez avec Chrome', 'non');
  $('depart').hidden = true;
  $('code').hidden = false;
  $('consigne').textContent = consigne;
  dessinerLeQr(lien);
  $('lien').value = lien;
  // navigator.clipboard n'existe qu'en https : l'ancienne copie, elle, marche aussi en http.
  $('copier').onclick = () => {
    $('lien').focus();
    $('lien').select();
    $('lien').setSelectionRange(0, lien.length);
    $('copie').textContent = document.execCommand('copy') ? 'Copié : collez-le dans un message.' : 'La copie a échoué : utilisez le cadre ci-dessous.';
  };
  $('sms').onclick = () => (location.href = `sms:?body=${encodeURIComponent(lien)}`);
}

// La camera autorisee, le navigateur donne la vraie adresse Wi-Fi au lieu de la masquer (xxx.local) : c'est ce que l'essai verifie.
async function ouvrirLaCamera() {
  if (flux) return true;
  try {
    flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    noter('caméra : autorisée');
  } catch (erreur) {
    noter(`caméra : non (${erreur.name})`);
  }
  return Boolean(flux);
}
function fermerLaCamera() {
  flux?.getTracks().forEach((piste) => piste.stop());
  flux = null;
  $('scanner').hidden = true;
}

const DELAI_ENTRE_DEUX_LECTURES = 250; // ms
async function scanner() {
  if (!('BarcodeDetector' in window)) return etat('Ce navigateur ne sait pas lire un QR : collez le lien plus bas', 'non');
  if (!(await ouvrirLaCamera())) return etat('La caméra n’est pas autorisée : collez le lien plus bas', 'non');
  $('scanner').hidden = false;
  $('video').srcObject = flux;
  await $('video').play();
  $('scanner').scrollIntoView({ block: 'center' });
  const lecteur = new BarcodeDetector({ formats: ['qr_code'] });
  while (flux && !reponseRecue) {
    const codes = await lecteur.detect($('video')).catch(() => []);
    const code = codes.map(({ rawValue }) => /[#?]r=([\w-]+)/.exec(rawValue)?.[1]).find(Boolean);
    if (code) await accepter(code);
    else if (codes.length > 0) $('lecture').textContent = 'Ce QR n’est pas celui de la réponse.';
    await new Promise((suite) => setTimeout(suite, DELAI_ENTRE_DEUX_LECTURES));
  }
  fermerLaCamera();
}

async function commencer() {
  $('commencer').disabled = true;
  etat('Autorisez la caméra…', 'attente');
  await ouvrirLaCamera();
  nouvelleConnexion();
  brancherLeCanal(connexion.createDataChannel('kaah'));
  await connexion.setLocalDescription(await connexion.createOffer());
  await montrerMonCode('o', '1) Envoyez ce lien à l’autre appareil (ou montrez-lui ce QR). 2) Quand il montre son QR, touchez « Scanner ». Laissez cette page ouverte.');
  fermerLaCamera();
  if (!$('code').hidden) etat('J’attends l’autre appareil', 'attente');
  $('reponse').hidden = false;
  // La photo du 2e QR ouvre un autre onglet : il passe la reponse a celui-ci.
  new BroadcastChannel(CANAL).onmessage = ({ data }) => accepter(data);
  window.addEventListener('storage', ({ key, newValue }) => key === CANAL && newValue && accepter(newValue));
}

async function accepter(code) {
  if (reponseRecue) return; // deja venue par l'autre chemin
  reponseRecue = true;
  etat('Réponse reçue, je me connecte…', 'attente');
  noter(`l'autre : ${deCode(code)[3].join(', ')}`);
  await connexion.setRemoteDescription({ type: 'answer', sdp: reconstruire(deCode(code), 'answer') });
}

async function repondre(code) {
  nouvelleConnexion();
  noter(`l'autre : ${deCode(code)[3].join(', ')}`);
  connexion.ondatachannel = ({ channel }) => brancherLeCanal(channel);
  await connexion.setRemoteDescription({ type: 'offer', sdp: reconstruire(deCode(code), 'offer') });
  await connexion.setLocalDescription(await connexion.createAnswer());
  await montrerMonCode('r', 'Sur l’autre appareil, touchez « Scanner » et visez ce QR. Laissez cette page ouverte.');
  if (!$('code').hidden) etat('J’attends l’autre appareil', 'attente');
}

function transmettre(code) {
  $('depart').hidden = true;
  new BroadcastChannel(CANAL).postMessage(code);
  try {
    localStorage.setItem(CANAL, code);
    localStorage.removeItem(CANAL);
  } catch {
    // navigation privee : l'autre chemin suffit
  }
  etat('C’est transmis : revenez à l’onglet d’avant', 'attente');
}

$('commencer').onclick = commencer;
$('lancer').onclick = scanner;
$('recommencer').onclick = () => (location.href = location.pathname);
$('valider').onclick = () => {
  const code = /[#?]r=([\w-]+)/.exec($('colle').value)?.[1];
  if (code) accepter(code);
  else etat('Ce n’est pas le lien de la réponse', 'non');
};
for (const bouton of document.querySelectorAll('[data-coup]')) bouton.onclick = () => canal.send(JSON.stringify({ coup: bouton.dataset.coup }));
document.addEventListener('visibilitychange', () => noter(document.hidden ? 'page cachée' : 'page revenue'));
window.addEventListener('unhandledrejection', ({ reason }) => etat(`Erreur : ${reason.message}`, 'non'));
// Opera ne donne pas d'adresse : sur Android, le meme lien peut s'ouvrir dans Chrome (le # s'y perdrait : le code passe en ?).
const recu = /^[#?]([or])=([\w-]+)$/.exec(location.hash || location.search);
if (/OPR\//.test(navigator.userAgent)) {
  $('opera').hidden = false;
  if (/Android/.test(navigator.userAgent)) $('chrome').href = `intent://${location.host}${location.pathname}${recu ? `?${recu[1]}=${recu[2]}` : ''}#Intent;scheme=https;package=com.android.chrome;end`;
  else $('chrome').hidden = true;
}

if (recu && $('opera').hidden) {
  history.replaceState(null, '', location.pathname);
  if (recu[1] === 'o') repondre(recu[2]);
  else transmettre(recu[2]);
}
