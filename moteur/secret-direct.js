// Le SECRET d'une partie en direct a distance (saab, 2026-12-14) : il voyage dans le lien d'invitation, jamais au relais
// (relais/relais.js). Les deux appareils en tirent la meme salle et la meme cle de chiffrement : le relais passe les coups et les
// messages sans pouvoir les lire.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : pourUnLien, depuisUnLien (moteur/connexion-directe.js) viennent d'un fichier
// charge avant celui-ci.

const OCTETS_DU_SECRET = 16;
const OCTETS_DU_HASARD = 12; // un par message, que demande ce chiffrement (AES-GCM)
const CHIFFREMENT = 'AES-GCM';

const octetsEnTexte = (octets) => pourUnLien(btoa(String.fromCharCode(...octets)));
const texteEnOctets = (texte) => Uint8Array.from(atob(depuisUnLien(texte)), (signe) => signe.charCodeAt(0));
const nouveauSecret = () => octetsEnTexte(crypto.getRandomValues(new Uint8Array(OCTETS_DU_SECRET)));

async function empreinteDuSecret(usage, secret) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`kaah ${usage} ${secret}`)));
}
// { salle, cle } : deux empreintes differentes, pour que le nom de la salle ne dise rien de la cle.
async function ouvrirLeSecret(secret) {
  const salle = (await empreinteDuSecret('salle', secret)).slice(0, OCTETS_DU_SECRET);
  return {
    salle: [...salle].map((octet) => octet.toString(16).padStart(2, '0')).join(''),
    cle: await crypto.subtle.importKey('raw', await empreinteDuSecret('cle', secret), CHIFFREMENT, false, ['encrypt', 'decrypt']),
  };
}

async function chiffrer(cle, objet) {
  const hasard = crypto.getRandomValues(new Uint8Array(OCTETS_DU_HASARD));
  const chiffre = new Uint8Array(await crypto.subtle.encrypt({ name: CHIFFREMENT, iv: hasard }, cle, new TextEncoder().encode(JSON.stringify(objet))));
  return octetsEnTexte([...hasard, ...chiffre]);
}
// Null : abime, ou pas chiffre avec ce secret.
async function dechiffrer(cle, texte) {
  try {
    const octets = texteEnOctets(texte);
    const clair = await crypto.subtle.decrypt({ name: CHIFFREMENT, iv: octets.slice(0, OCTETS_DU_HASARD) }, cle, octets.slice(OCTETS_DU_HASARD));
    return JSON.parse(new TextDecoder().decode(clair));
  } catch {
    return null;
  }
}
