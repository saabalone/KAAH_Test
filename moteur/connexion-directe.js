// La CONNEXION de deux appareils sans serveur (saab, 2026-12-13 : « Est ce qu'on peut connecter 2 tél ou pc pour jouer une même
// partie ? », « surtout pour jouer dans la même pièce ») : le navigateur sait les relier (WebRTC), mais chacun doit recevoir une
// fois la « description » de l'autre — un QR aller, un QR retour (interface/direct-connexion.js). Elle fait 600 caracteres ; ici,
// seulement ce qui change d'un appareil a l'autre, pour un QR facile a lire : deux identifiants, l'empreinte de la cle, et
// les adresses sur le Wi-Fi. Le reste est toujours pareil, et se remet a l'arrivee.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : aucune dependance.

// Seulement des signes qu'aucune messagerie ne coupe dans un lien : lettres, chiffres, « - », « _ », « . » (et « : » d'une adresse IPv6).
const SEPARATEUR_DE_LA_CONNEXION = '.'; // aussi devant le port d'une adresse : 192.168.1.23.57524
const SEPARATEUR_DES_ADRESSES = '_';
const ADRESSES_MAX = 3; // un telephone en a une ou deux ; plus allongerait le QR
const PRIORITE_DES_ADRESSES = 2122260223; // celle de Chrome pour une adresse du reseau local

// « + » et « / » ne passent pas tels quels dans un lien ; ils sont les seuls signes de ces identifiants.
const pourUnLien = (texte) => texte.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const depuisUnLien = (texte) => texte.replaceAll('-', '+').replaceAll('_', '/');

// `sdp` : la description du navigateur. Null s'il n'a donne aucune adresse (Opera) : l'autre ne saurait pas ou le joindre.
function resumerLaConnexion(sdp) {
  const lire = (motif) => motif.exec(sdp)?.[1].trim() ?? '';
  const adresses = [...sdp.matchAll(/a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gi)].map(([, adresse, port]) => `${adresse}${SEPARATEUR_DE_LA_CONNEXION}${port}`);
  if (!adresses.length) return null;
  const octets = lire(/a=fingerprint:sha-256 (.+)/i).split(':').map((octet) => parseInt(octet, 16));
  const empreinte = btoa(String.fromCharCode(...octets));
  return [pourUnLien(lire(/a=ice-ufrag:(.+)/)), pourUnLien(lire(/a=ice-pwd:(.+)/)), pourUnLien(empreinte), [...new Set(adresses)].slice(0, ADRESSES_MAX).join(SEPARATEUR_DES_ADRESSES)].join(SEPARATEUR_DE_LA_CONNEXION);
}

// `type` : 'offer' (celui qui invite) ou 'answer'.
function reconstruireLaConnexion(resume, type) {
  const [ufrag, motDePasse, empreinte, ...morceaux] = resume.split(SEPARATEUR_DE_LA_CONNEXION);
  const adresses = morceaux.join(SEPARATEUR_DE_LA_CONNEXION);
  const hexa = [...atob(depuisUnLien(empreinte))].map((octet) => octet.charCodeAt(0).toString(16).padStart(2, '0').toUpperCase()).join(':');
  const candidats = adresses.split(SEPARATEUR_DES_ADRESSES).map((entree, rang) => {
    const avantLePort = entree.lastIndexOf(SEPARATEUR_DE_LA_CONNEXION);
    const [adresse, port] = [entree.slice(0, avantLePort), entree.slice(avantLePort + 1)];
    return `a=candidate:${rang + 1} 1 udp ${PRIORITE_DES_ADRESSES - rang} ${adresse} ${port} typ host`;
  });
  return [
    'v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0',
    'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
    `a=ice-ufrag:${depuisUnLien(ufrag)}`, `a=ice-pwd:${depuisUnLien(motDePasse)}`, `a=fingerprint:sha-256 ${hexa}`,
    `a=setup:${type === 'offer' ? 'actpass' : 'active'}`, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144',
    ...candidats, '',
  ].join('\r\n');
}
