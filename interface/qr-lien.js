// Les QR codes du tournoi (saab, 2026-12-11 : « avec le QR chaque joueur vient chez l'organisateur qui choisi la table
// donnant le QR de cette table pour ce joueur, ce qui permet de controler directement que c'est bon ») : chacun est un
// LIEN vers KAAH, que l'appareil photo du telephone ouvre (moteur/qr-code.js). « #table=... » demarre la partie de la
// table ; « #resultat=... » note le resultat chez l'organisateur. Le lien prend l'adresse de cette page si l'autre
// telephone peut l'ouvrir (appli installee en https, ou version de travail servie sur le Wi-Fi). Sinon (fichier
// ouvert en double-clic, ou « localhost », qui sur le telephone designe le telephone lui-meme), il prend l'adresse de
// KAAH publie (saab, 2026-12-11 : « ce n'est pas possible de l'avoir dans travail? ») : le lien porte toute la
// table, n'importe quel KAAH qui sait lire « #table= » l'ouvre.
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
const ADRESSE_DE_KAAH_PUBLIE = 'https://saabalone.github.io/KAAH_Test/index.html';
const adresseDeCettePage = () => (lienQrPossible() ? `${window.location.origin}${window.location.pathname}` : ADRESSE_DE_KAAH_PUBLIE);
const lienDeKaah = (cle, donnees) => `${adresseDeCettePage()}#${cle}=${enBase64Url(JSON.stringify(donnees))}`;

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
  const svg = svgDuQrCode(lien);
  dialogue.querySelector('.contenu-qr').innerHTML = svg;
  // Deux textes separes : chacun se traduit en entier (interface/langue.js).
  const versLePublie = lienQrPossible() ? [] : [document.createElement('br'), 'Le téléphone ouvre KAAH publié (KAAH_Test).'];
  if (svg) dialogue.querySelector('.explication-qr').replaceChildren(explication, ...versLePublie);
  else dialogue.querySelector('.explication-qr').replaceChildren('Trop long pour un QR code (noms, handicap, parties) : passez par Exporter les tables, ou Envoyer à l’organisateur.');
  if (!dialogue.open) dialogue.showModal();
}

// Ce que la table ou le resultat mettent dans leur lien : court, pour que le QR reste petit.
// Une table = toute sa rencontre (saab, 2026-12-11 : « il ne faut envoyer les résultat que qd la table est fini ») :
// le QR de la table porte toutes ses parties, celui du resultat toutes les parties finies. Ce qui est commun une fois.
// La v74 n'en mettait qu'une ({ e, n, b, ... } sans t ni r) : encore lue.
// Une machine de la rencontre (interface/tournoi-machines.js) : son choix seulement (m, par nom), refait a l'arrivee.
function donneesDeLaRencontre(parties, choixDesMachines = {}) {
  const noms = [parties[0].joueurs.noir, parties[0].joueurs.blanc].filter((nom) => choixDesMachines[nom]);
  const machines = noms.length ? { m: Object.fromEntries(noms.map((nom) => [nom, choixDesMachines[nom]])) } : {};
  // La position et la variante d'une partie seulement si elles changent (le handicap) : sinon celles d'avant.
  const t = parties.map((partie, rang) => {
    const avant = parties[rang - 1];
    return { n: partie.joueurs.noir, b: partie.joueurs.blanc, ...(avant?.position === partie.position ? {} : { p: partie.position }), ...(avant?.nom === partie.nom ? {} : { v: partie.nom }) };
  });
  return { e: parties[0].evenement, pl: parties[0].plateau, t, ...machines };
}
function partiesDeLaRencontreRecue(d) {
  const machineDe = (nom) => (d.m?.[nom] ? machineDuChoixRecu(d.m[nom]) : null);
  let position = null;
  let nom = null;
  return (d.t ?? [d]).map((t) => {
    position = t.p ?? position;
    nom = t.v ?? nom;
    const machines = { noir: machineDe(t.n), blanc: machineDe(t.b) };
    return { evenement: d.e, plateau: d.pl, joueurs: { noir: t.n, blanc: t.b }, position, nom, machines: machines.noir || machines.blanc ? machines : null };
  });
}
// `resultats` : [{ resume, identifiant }].
const donneesDesResultats = (resultats) => ({
  e: resultats[0].resume.evenement,
  r: resultats.map(({ resume, identifiant }) => ({ n: resume.noir, b: resume.blanc, w: resume.vainqueur, sn: resume.ejecteesNoires, sb: resume.ejecteesBlanches, s: resume.statut, i: identifiant })),
});
const resultatsRecus = (d) => (d.r ?? [d]).map((r) => ({ resume: { evenement: d.e, noir: r.n, blanc: r.b, vainqueur: r.w, ejecteesNoires: r.sn, ejecteesBlanches: r.sb, statut: r.s }, identifiant: r.i }));
