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
  const morceaux = /^#(table|resultat|variante)=(.+)$/.exec(window.location.hash);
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
  dialogue.querySelector('.bouton-variante-qr').hidden = true;
  const svg = svgDuQrCode(lien);
  dialogue.querySelector('.contenu-qr').innerHTML = svg;
  // Deux textes separes : chacun se traduit en entier (interface/langue.js).
  const versLePublie = lienQrPossible() ? [] : [document.createElement('br'), 'Le téléphone ouvre KAAH publié (KAAH_Test).'];
  if (svg) dialogue.querySelector('.explication-qr').replaceChildren(explication, ...versLePublie);
  else dialogue.querySelector('.explication-qr').replaceChildren('Trop long pour un QR code : raccourcissez les noms des joueurs (Infos du tournoi), ou passez par Exporter les tables, ou Envoyer à l’organisateur.');
  if (!dialogue.open) dialogue.showModal();
}

// Ce que portent les QR : moteur/qr-tournoi.js. Les variantes y passent par leur code (donnees/codes-des-variantes.js).
// La position d'une variante (`nom` : court ou entier), d'apres la liste des variantes de son plateau (celle que tout
// telephone a), un depart a handicap aussi (moteur/handicap.js) ; `avecLesRecues` : aussi celles recues par leur QR a
// part (interface/rencontre-recue.js) ; null si ce telephone ne la connait pas.
const positionDeLaVarianteDuPlateau = (plateau, avecLesRecues = true) => (nomRecu) => {
  const nom = nomEntierDeLaVariante(nomRecu, CODES_DES_VARIANTES);
  const nomDeBase = nomSansLesHandicaps(nom);
  const connue = variantesDuTournoi(formeNommee(plateau ?? FORME_ABALONE.nom)).find(({ variant_name }) => variant_name === nomDeBase)?.pos;
  const position = connue ?? (avecLesRecues ? positionDeLaVarianteRecue(plateau, nomDeBase) : null);
  return position ? positionDuNomAvecLesHandicaps(position, nomDeBase, nom) : null;
};
// Le depart du tournoi (`depart` : { nom, position }) est-il une variante que tout telephone connait ?
const varianteConnueDePartout = (depart, plateau) => !depart || positionDeLaVarianteDuPlateau(plateau, false)(depart.nom) === depart.position;
// Les parties d'un QR de table, chaque machine refaite d'apres son choix (interface/tournoi-machines.js).
const partiesDuQrDeTable = (d) =>
  partiesDeLaRencontreRecue(d, positionDeLaVarianteDuPlateau(d.pl), nomDuChoixRecu).map(({ choixDesMachines, nom, ...partie }) => ({
    ...partie,
    nom: nomEntierDeLaVariante(nom, CODES_DES_VARIANTES),
    machines: choixDesMachines && { noir: choixDesMachines.noir && machineDuChoixRecu(choixDesMachines.noir), blanc: choixDesMachines.blanc && machineDuChoixRecu(choixDesMachines.blanc) },
  }));
// Le lien du QR d'une table : { lien, sansLaVariante }. Trop long avec la position d'une variante faite pour le tournoi
// (`depart`), il ne porte que son nom : le telephone doit d'abord photographier le QR de la variante (sansLaVariante).
function lienDuQrDeTable(parties, choixDesMachines, depart) {
  const courtes = parties.map((partie) => ({ ...partie, nom: nomCourtDeLaVariante(partie.nom, CODES_DES_VARIANTES) }));
  const plateau = parties[0].plateau;
  const lienAvec = (positionDeLaVariante) => lienDeKaah('table', donneesDeLaRencontre(courtes, choixDesMachines ?? {}, positionDeLaVariante, nomDuChoixRecu));
  const lien = lienAvec(positionDeLaVarianteDuPlateau(plateau, false));
  if (versionPourOctets(lien.length) || varianteConnueDePartout(depart, plateau)) return { lien, sansLaVariante: false };
  const avecLaVariante = (nom) => positionDeLaVarianteDuPlateau(plateau, false)(nom) ?? (nomSansLesHandicaps(nomEntierDeLaVariante(nom, CODES_DES_VARIANTES)) === depart.nom ? positionDuNomAvecLesHandicaps(depart.position, depart.nom, nomEntierDeLaVariante(nom, CODES_DES_VARIANTES)) : null);
  return { lien: lienAvec(avecLaVariante), sansLaVariante: true };
}
const lienDuQrDeLaVariante = (depart, plateau) => lienDeKaah('variante', donneesDeLaVariante({ ...depart, plateau }));

// Le QR d'une table (`parties` : toute la rencontre ; `tournoi` : celui de l'organisateur). Sa variante faite pour le
// tournoi a son QR a part, au bouton « QR de la variante » : a photographier d'abord quand celui de la table ne la porte
// pas (saab, 2026-12-11 : « donner ce choix du QR », « une solution de secours qui évite des complications »).
function montrerLeQrDeLaTable(dialogue, table, parties, tournoi) {
  const { depart } = varianteDeLaRonde(tournoi, parties[0].ronde); // moteur/tournoi-marathon.js
  const { lien, sansLaVariante } = lienDuQrDeTable(parties, tournoi.choixDesMachines, depart);
  const titre = `Table ${table} : ⚫ ${parties[0].joueurs.noir} – ⚪ ${parties[0].joueurs.blanc}`;
  const explication = sansLaVariante
    ? 'Le joueur photographie d’abord le QR de la variante (bouton ci-dessous), puis celui-ci : KAAH ouvre la partie de cette table, puis les suivantes.'
    : 'Le joueur photographie ce QR code avec son téléphone : KAAH ouvre la partie de cette table, puis les suivantes.';
  montrerLeQrCode(dialogue, titre, lien, explication);
  const bouton = dialogue.querySelector('.bouton-variante-qr');
  bouton.hidden = varianteConnueDePartout(depart, parties[0].plateau);
  bouton.onclick = () => {
    montrerLeQrCode(dialogue, `Variante : ${depart.nom}`, lienDuQrDeLaVariante(depart, parties[0].plateau), 'À photographier avant le QR de la table, une fois par téléphone : KAAH retient cette variante.');
  };
}
