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
  const morceaux = /^#(table|resultat|variante|pzl|score)=(.+)$/.exec(window.location.hash);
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

// La boite du QR : `titre`, puis le QR du lien, puis `explication` (`tropLong` s'il ne tient pas).
const TROP_LONG_POUR_UN_QR = 'Trop long pour un QR code : raccourcissez les noms des joueurs (Infos du tournoi), ou passez par Exporter les tables, ou Envoyer à l’organisateur.';
// `consigne` : ce que l'organisateur dit au joueur en lui donnant le QR (saab, 2026-12-13 : « il faut informer au début de vite
// venir en cas de pb »).
function montrerLeQrCode(dialogue, titre, lien, explication, tropLong = TROP_LONG_POUR_UN_QR, consigne = null) {
  dialogue.querySelector('.titre-qr').textContent = titre;
  dialogue.querySelector('.bouton-variante-qr').hidden = true;
  const svg = svgDuQrCode(lien);
  dialogue.querySelector('.contenu-qr').innerHTML = svg;
  // Deux textes separes : chacun se traduit en entier (interface/langue.js).
  const versLePublie = lienQrPossible() ? [] : [document.createElement('br'), 'Le téléphone ouvre KAAH publié (KAAH_Test).'];
  if (svg) dialogue.querySelector('.explication-qr').replaceChildren(explication, ...(consigne ? [document.createElement('br'), consigne] : []), ...versLePublie);
  else dialogue.querySelector('.explication-qr').replaceChildren(tropLong);
  if (!dialogue.open) dialogue.showModal();
}

// Ce que portent les QR : moteur/qr-tournoi.js. Les variantes y passent par leur code (donnees/codes-des-variantes.js).
// Leur nom y passe au format de la v119 (moteur/noms-des-variantes.js), compte sur le plateau de la partie.
const nomCourtDuQr = (nom, plateau = FORME_ABALONE.nom) => avecLaForme(formeNommee(plateau), () => nomCourtDeLaVariante(nom, CODES_DES_VARIANTES));
const nomEntierDuQr = (nom, plateau = FORME_ABALONE.nom) => avecLaForme(formeNommee(plateau), () => nomEntierDeLaVariante(nom, CODES_DES_VARIANTES));
// La position d'une variante (`nomRecu` : son nom dans le QR), d'apres la liste des variantes de son plateau (celle que tout
// telephone a), un depart a handicap aussi (moteur/handicap.js) ; aussi celles recues par leur QR a
// part (interface/rencontre-recue.js), ou `recues(plateau, nomDeBase)` ; null si ce telephone ne la connait pas. La 1re
// variante qui redonne ce nom, celles de la liste d'abord : l'organisateur et le joueur cherchent dans le meme ordre.
const positionDeLaVarianteDuPlateau = (recues = positionsDesVariantesRecues) => (nomRecu, plateau = FORME_ABALONE.nom) => {
  const nom = nomEntierDuQr(nomRecu, plateau);
  const nomDeBase = nomSansLesHandicaps(nom);
  // Un telephone reste en v119 ne refait pas la position d'une variante qui n'a pas ses 14 billes : sans variante recue
  // (AUCUNE_RECUE, le QR qu'on ecrit), elle passe pour inconnue, et le QR la porte.
  const convient = (nomDeListe) => (recues === AUCUNE_RECUE ? nomDeListe === nomDeBase : !nomDeListe.startsWith('_') && nomSansLesHandicaps(nomDeListe) === nomDeBase);
  const connue = variantesDuTournoi(formeNommee(plateau)).find(({ variant_name }) => convient(variant_name))?.pos;
  return avecLaForme(formeNommee(plateau), () => {
    for (const position of [...(connue ? [connue] : []), ...recues(plateau, nomDeBase)]) {
      const trouvee = positionDuNomAvecLesHandicaps(position, nomDeBase, nom);
      if (trouvee) return trouvee;
    }
    return null;
  });
};
const AUCUNE_RECUE = () => [];
// Le depart du tournoi (`depart` : { nom, position }) est-il une variante que tout telephone connait ?
const varianteConnueDePartout = (depart, plateau) => !depart || positionDeLaVarianteDuPlateau(AUCUNE_RECUE)(nomCourtDuQr(depart.nom, plateau), plateau) === depart.position;
// Les parties d'un QR de table, chaque machine refaite d'apres son choix, pour le plateau de la partie
// (interface/tournoi-machines.js).
const partiesDuQrDeTable = (d) =>
  partiesDeLaRencontreRecue(d, positionDeLaVarianteDuPlateau(), nomDuChoixRecu).map(({ choixDesMachines, nom, ...partie }) => ({
    ...partie,
    nom: nomEntierDuQr(nom, partie.plateau),
    machines: choixDesMachines && { noir: choixDesMachines.noir && machineDuChoixRecu(choixPourLePlateau(choixDesMachines.noir, partie.plateau)), blanc: choixDesMachines.blanc && machineDuChoixRecu(choixPourLePlateau(choixDesMachines.blanc, partie.plateau)) },
  }));
// Le lien du QR d'une table : { lien, sansLaVariante }. Trop long avec la position d'une variante faite pour le tournoi
// (`departsInconnus` : [{ nom, position, plateau }]), il ne porte que son nom : le telephone doit d'abord photographier le
// QR de la variante (sansLaVariante).
function lienDuQrDeTable(parties, choixDesMachines, departsInconnus) {
  const courtes = parties.map((partie) => ({ ...partie, nom: nomCourtDuQr(partie.nom, partie.plateau) }));
  const lienAvec = (positionDeLaVariante) => lienDeKaah('table', donneesDeLaRencontre(courtes, choixDesMachines ?? {}, positionDeLaVariante, nomDuChoixRecu));
  const lien = lienAvec(positionDeLaVarianteDuPlateau(AUCUNE_RECUE));
  if (versionPourOctets(lien.length) || !departsInconnus.length) return { lien, sansLaVariante: false };
  const avecLaVariante = positionDeLaVarianteDuPlateau((plateau, nomDeBase) =>
    departsInconnus.filter((inconnu) => inconnu.plateau === plateau && nomSansLesHandicaps(inconnu.nom) === nomDeBase).map(({ position }) => position));
  return { lien: lienAvec(avecLaVariante), sansLaVariante: true };
}
const lienDuQrDeLaVariante = (depart) => lienDeKaah('variante', donneesDeLaVariante({ ...depart, nom: nomCourtDuQr(depart.nom, depart.plateau) }));
// Les variantes faites pour le tournoi que ces parties jouent, chacune une fois : [{ nom, position, plateau }].
function departsInconnusDesParties(tournoi, parties) {
  const departs = parties.map(({ ronde, plateau, numeroPartie }) => ({ ...varianteDeLaRonde(tournoi, ronde, numeroPartie).depart, plateau })); // moteur/tournoi-marathon.js
  const inconnus = departs.filter((depart) => depart.nom && !varianteConnueDePartout(depart, depart.plateau));
  return inconnus.filter((depart, index) => inconnus.findIndex((autre) => autre.nom === depart.nom && autre.plateau === depart.plateau) === index);
}

// Le QR d'une table (`parties` : toute la rencontre ; `tournoi` : celui de l'organisateur). Sa variante faite pour le
// tournoi a son QR a part, au bouton « QR de la variante » : a photographier d'abord quand celui de la table ne la porte
// pas (saab, 2026-12-11 : « donner ce choix du QR », « une solution de secours qui évite des complications »).
// Trop long avec toutes les variantes de la rencontre, il ne porte que la premiere (saab, 2026-12-13 : « 2 QR pour une ronde
// double, càd qd la ronde abalone est fini on donne le QR pour GA ») : chacune des suivantes a son bouton QR dans la ronde.
function montrerLeQrDeLaTable(dialogue, table, toutes, tournoi) {
  const parVariante = partiesParVarianteDeLaRonde(tournoi, tournoi.rondes[toutes[0].ronde - 1]);
  const enUnSeul = !parVariante || toutes.length <= parVariante || versionPourOctets(lienDuQrDeTable(toutes, tournoi.choixDesMachines, departsInconnusDesParties(tournoi, toutes)).lien.length) !== null;
  const parties = enUnSeul ? toutes : toutes.slice(0, parVariante);
  const inconnus = departsInconnusDesParties(tournoi, parties);
  const { lien, sansLaVariante } = lienDuQrDeTable(parties, tournoi.choixDesMachines, inconnus);
  const titre = `Table ${table} : ⚫ ${parties[0].joueurs.noir} – ⚪ ${parties[0].joueurs.blanc}`;
  const explication = !enUnSeul
    ? 'Trop long pour un seul QR : celui-ci donne la première variante. Une fois ses parties notées, le QR de la variante suivante apparaît sur sa ligne.'
    : sansLaVariante
    ? 'Le joueur photographie d’abord le QR de la variante (bouton ci-dessous), puis celui-ci : KAAH ouvre la partie de cette table, puis les suivantes.'
    : 'Le joueur photographie ce QR code avec son téléphone : KAAH ouvre la partie de cette table, puis les suivantes.';
  montrerLeQrCode(dialogue, titre, lien, explication, undefined, 'Dites-lui de venir aussitôt si son téléphone a un problème.');
  const bouton = dialogue.querySelector('.bouton-variante-qr');
  // Plusieurs variantes inconnues : le bouton passe de l'une a la suivante.
  const proposerLaVariante = (rang) => {
    bouton.hidden = rang >= inconnus.length;
    bouton.onclick = () => {
      montrerLeQrCode(dialogue, `Variante : ${inconnus[rang].nom}`, lienDuQrDeLaVariante(inconnus[rang]), 'À photographier avant le QR de la table, une fois par téléphone : KAAH retient cette variante.');
      proposerLaVariante(rang + 1);
    };
  };
  proposerLaVariante(0);
}
