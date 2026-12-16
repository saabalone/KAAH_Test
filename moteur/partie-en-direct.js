// Une partie EN DIRECT sur deux appareils (saab, 2026-12-13) : ce que portent les deux QR (la partie a ouvrir, et la connexion de
// moteur/connexion-directe.js), et ce qu'un appareil accepte de l'autre. Chacun tient un seul camp (saab : « il faut interdire au
// joueur de jouer l'adversaire, non? ») et rejoue chez lui les coups recus : rien n'est applique sans etre verifie ici.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : peutJouerEnCorrespondance, auDernierCoupReel (moteur/correspondance.js),
// traduireLesPendules, CLEFS_COURTES_DES_PENDULES, inverse (moteur/qr-tournoi.js), noeudCourant, noeudA (moteur/arbre.js),
// lireCoupNacre (moteur/notation-coup.js), finDeLaPartie (moteur/arbre.js) viennent de fichiers charges avant celui-ci.

const VERSION_DU_DIRECT = '1';
const VERSION_A_DISTANCE = '2'; // par le relais, depuis la v88 : les KAAH d'avant refusent ce lien, et disent de mettre a jour
const SEPARATEUR_DU_DIRECT = '~';
const CHAMPS_DE_L_INVITATION = 4;
const CHAMPS_DE_LA_REPONSE = 3;

// Les noms des joueurs et des variantes ont des accents : en octets d'abord.
const enTexteDeLien = (objet) => pourUnLien(btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(objet)))));
const depuisTexteDeLien = (texte) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(depuisUnLien(texte)), (signe) => signe.charCodeAt(0))));

// `partie` : { nom, position, plateau, joueurs, evenement, reglagesPendules, campDeLInvite } ; `cle` : la reconnait chez les deux.
// `positionDeLaVariante(nom, plateau)` : la position que tout appareil connait sous ce nom (elle ne voyage pas), ou null.
// `connexion` : celle de l'appareil (moteur/connexion-directe.js) ; `aDistance` : le secret du relais (moteur/secret-direct.js).
function ecrireLInvitation(cle, connexion, partie, positionDeLaVariante = () => null, aDistance = false) {
  const connue = positionDeLaVariante(partie.nom, partie.plateau) === partie.position;
  const court = {
    n: partie.nom,
    ...(connue ? {} : { p: partie.position }),
    b: partie.plateau,
    j: [partie.joueurs.noir, partie.joueurs.blanc],
    e: partie.evenement,
    r: traduireLesPendules(partie.reglagesPendules, CLEFS_COURTES_DES_PENDULES),
    c: partie.campDeLInvite === 'noir' ? 0 : 1,
    // Sa date de debut : la meme partie a la meme date chez les deux.
    ...(partie.date ? { d: partie.date } : {}),
  };
  return [aDistance ? VERSION_A_DISTANCE : VERSION_DU_DIRECT, cle, connexion, enTexteDeLien(court)].join(SEPARATEUR_DU_DIRECT);
}
const ecrireLaReponse = (cle, connexion) => [VERSION_DU_DIRECT, cle, connexion].join(SEPARATEUR_DU_DIRECT);

function morceauxDuDirect(texte, nombre, versions = [VERSION_DU_DIRECT]) {
  const morceaux = String(texte ?? '').split(SEPARATEUR_DU_DIRECT);
  return morceaux.length === nombre && versions.includes(morceaux[0]) && morceaux.every(Boolean) ? morceaux : null;
}

// { cle, connexion, partie, aDistance }, ou null si le lien est abime ou d'une autre version ; partie.position : null si inconnue ici.
function lireLInvitation(texte, positionDeLaVariante = () => null) {
  const morceaux = morceauxDuDirect(texte, CHAMPS_DE_L_INVITATION, [VERSION_DU_DIRECT, VERSION_A_DISTANCE]);
  if (!morceaux) return null;
  try {
    const court = depuisTexteDeLien(morceaux[3]);
    const partie = {
      nom: court.n,
      position: court.p ?? positionDeLaVariante(court.n, court.b),
      plateau: court.b,
      joueurs: { noir: court.j[0], blanc: court.j[1] },
      evenement: court.e,
      reglagesPendules: traduireLesPendules(court.r, inverse(CLEFS_COURTES_DES_PENDULES)),
      campDeLInvite: court.c === 0 ? 'noir' : 'blanc',
      ...(court.d ? { date: court.d } : {}), // absente d'un lien d'avant la v95
    };
    return { cle: morceaux[1], connexion: morceaux[2], partie, aDistance: morceaux[0] === VERSION_A_DISTANCE };
  } catch {
    return null;
  }
}
function lireLaReponse(texte) {
  const morceaux = morceauxDuDirect(texte, CHAMPS_DE_LA_REPONSE);
  return morceaux && { cle: morceaux[1], connexion: morceaux[2] };
}

// Les coups de la ligne reellement jouee, du premier au dernier.
const coupsDeLaPartie = (arbre) => arbre.cheminOrigine.map((_, rang) => noeudA(arbre, arbre.cheminOrigine.slice(0, rang + 1)).coup);

// Peut-on jouer ici ? Son camp, a son tour, relie a l'autre ; une fois la partie finie, chacun l'etudie librement chez soi.
const peutJouerEnDirect = (arbre, camp, connecte) => finDeLaPartie(arbre) !== null || (connecte && peutJouerEnCorrespondance(arbre, camp));

// Le coup envoye par l'autre : { coup } (celui de moteur/regles.js), ou { erreur }. `numero` : 1 pour le 1er coup de la partie.
function lireLeCoupRecu(arbrePartie, campLocal, { numero, coup: texte }) {
  const arbre = auDernierCoupReel(arbrePartie);
  if (numero !== arbre.chemin.length + 1) return { erreur: `coup ${numero} reçu au lieu du coup ${arbre.chemin.length + 1}` };
  const { etat } = noeudCourant(arbre);
  if (etat.joueurAuTrait === campLocal) return { erreur: 'ce n’était pas son tour' };
  const coup = typeof texte === 'string' && MOTIF_COUP_EN_DIRECT.test(texte) ? lireCoupNacre(couleursDuPlateau(etat.plateau), etat.joueurAuTrait, texte) : null;
  return coup ? { coup } : { erreur: `coup ${texte} impossible` };
}
// Une case du Grand Abalone va jusqu'a k11.
const MOTIF_COUP_EN_DIRECT = /^[a-k]\d{1,2}[a-k]\d{1,2}$/;

// A la (re)connexion, chacun dit ses coups : `manquants`, ceux que l'autre a de plus ; `erreur` si les deux parties different.
function comparerLesParties(miens, siens) {
  const communs = Math.min(miens.length, siens.length);
  if (miens.slice(0, communs).some((coup, rang) => coup !== siens[rang])) return { erreur: 'les deux appareils n’ont pas joué la même partie' };
  return { manquants: siens.slice(miens.length) };
}

// Annuler en direct (saab, 2026-12-13 : « "Annuler un coup", pourquoi pas possible? ») : on reprend SON dernier coup. Si l'autre y a
// deja repondu, sa reponse part avec : elle n'a plus de sens. Combien de coups cela fait ; 0 : `camp` n'a encore rien joue.
function nombreDeCoupsAReprendre(arbre, camp) {
  const chemin = arbre.cheminOrigine;
  const joueurDuCoup = (rang) => noeudA(arbre, chemin.slice(0, rang)).etat.joueurAuTrait;
  for (let rang = chemin.length - 1; rang >= 0; rang--) if (joueurDuCoup(rang) === camp) return chemin.length - rang;
  return 0;
}
function retirerLesDerniersCoups(arbrePartie, nombre) {
  let arbre = auDernierCoupReel(arbrePartie);
  for (let retires = 0; retires < nombre; retires++) arbre = supprimerBranche(arbre, arbre.chemin);
  return arbre;
}
