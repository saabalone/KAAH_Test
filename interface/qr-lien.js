// Les QR codes du tournoi (saab, 2026-12-11 : « avec le QR chaque joueur vient chez l'organisateur qui choisi la table
// donnant le QR de cette table pour ce joueur, ce qui permet de controler directement que c'est bon ») : chacun est un
// LIEN vers KAAH, que l'appareil photo du telephone ouvre (moteur/qr-code.js). « #table=... » demarre la partie de la
// table ; « #resultat=... » note le resultat chez l'organisateur. Il faut une adresse que l'autre telephone puisse
// ouvrir : l'appli installee (https), ou la version de travail servie sur le Wi-Fi (saab, 2026-12-11 : « ce n'est pas
// possible de l'avoir dans travail? » ; node serveur-local.js donne l'adresse). Ni un fichier ouvert en double-clic,
// ni « localhost », qui sur le telephone designe le telephone lui-meme.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : matriceDuQrCode (moteur/qr-code-matrice.js) vient d'un fichier
// charge avant.

const MARGE_DU_QR = 4; // modules blancs autour, exiges par la norme

function enBase64Url(texte) {
  const octets = new TextEncoder().encode(texte);
  return btoa(String.fromCharCode(...octets)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}
function depuisBase64Url(texte) {
  const binaire = atob(texte.replaceAll('-', '+').replaceAll('_', '/'));
  return new TextDecoder().decode(Uint8Array.from(binaire, (caractere) => caractere.charCodeAt(0)));
}

const HOTES_DE_CET_APPAREIL = ['localhost', '127.0.0.1', '[::1]'];
const lienQrPossible = () => /^https?:$/.test(window.location.protocol) && !HOTES_DE_CET_APPAREIL.includes(window.location.hostname);
function pourquoiPasDeQr() {
  if (window.location.protocol === 'file:') return 'Ouvert par double-clic : le téléphone ne peut pas suivre ce lien. Lancez node serveur-local.js et ouvrez l’adresse Wi-Fi qu’il affiche.';
  return 'Adresse « localhost » : le téléphone ne peut pas la suivre. Ouvrez l’adresse Wi-Fi affichée par node serveur-local.js (http://192.168…:8000).';
}
const lienDeKaah = (cle, donnees) => `${window.location.origin}${window.location.pathname}#${cle}=${enBase64Url(JSON.stringify(donnees))}`;

// Le lien recu a l'ouverture ({ cle, donnees }), oublie aussitot (un rechargement ne le rejoue pas) ; sinon null.
function lireLeLienRecu() {
  const morceaux = /^#(table|resultat)=(.+)$/.exec(window.location.hash);
  if (!morceaux) return null;
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
  try {
    return { cle: morceaux[1], donnees: JSON.parse(depuisBase64Url(morceaux[2])) };
  } catch {
    return null;
  }
}

// Le QR code en SVG (noir sur blanc, carre), ou '' si le lien est trop long.
function svgDuQrCode(texte) {
  const matrice = matriceDuQrCode([...new TextEncoder().encode(texte)]);
  if (!matrice) return '';
  const cote = matrice.length + MARGE_DU_QR * 2;
  const carres = [];
  matrice.forEach((ligne, y) => ligne.forEach((noir, x) => noir && carres.push(`M${x + MARGE_DU_QR} ${y + MARGE_DU_QR}h1v1h-1z`)));
  return `<svg class="qr-code" viewBox="0 0 ${cote} ${cote}" shape-rendering="crispEdges"><rect width="${cote}" height="${cote}" fill="#fff"/><path d="${carres.join('')}" fill="#000"/></svg>`;
}

// La boite du QR : `titre`, puis le QR du lien, puis `explication`.
function montrerLeQrCode(dialogue, titre, lien, explication) {
  dialogue.querySelector('.titre-qr').textContent = titre;
  dialogue.querySelector('.contenu-qr').innerHTML = lienQrPossible() ? svgDuQrCode(lien) : '';
  dialogue.querySelector('.explication-qr').textContent = lienQrPossible() ? explication : pourquoiPasDeQr();
  if (!dialogue.open) dialogue.showModal();
}

// Ce que la table ou le resultat mettent dans leur lien : court, pour que le QR reste petit.
const donneesDeLaTable = (partie) => ({ e: partie.evenement, n: partie.joueurs.noir, b: partie.joueurs.blanc, p: partie.position, v: partie.nom, pl: partie.plateau });
const partieDeLaTableRecue = (d) => ({ evenement: d.e, joueurs: { noir: d.n, blanc: d.b }, position: d.p, nom: d.v, plateau: d.pl });
const donneesDuResultat = (resume, identifiant) => ({ e: resume.evenement, n: resume.noir, b: resume.blanc, w: resume.vainqueur, sn: resume.ejecteesNoires, sb: resume.ejecteesBlanches, s: resume.statut, i: identifiant });
const resultatRecu = (d) => ({ evenement: d.e, noir: d.n, blanc: d.b, vainqueur: d.w, ejecteesNoires: d.sn, ejecteesBlanches: d.sb, statut: d.s });
