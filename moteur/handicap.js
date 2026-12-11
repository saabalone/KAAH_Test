// Le HANDICAP choisi dans la boite du nom (saab, 2026-12-08 : « ajouter des btn Handicap pour Noir et Blanc, on met un compteur
// de billes éjectées qui seront mis au départ de la partie pour les camps (0 par défaut, max 5), comme d'habitude ce handicap
// sera dans le nom de la variante de la partie, par ex. _4_Marguerite Belge _0(14_14) »). Comme les variantes a handicap de
// KAAWA : le compteur d'ejection d'un camp ne part pas de 0, la victoire se lit toujours sur ce compteur (CLAUDE.md, « Faits
// etablis »). Pur, sans DOM : la boite est interface/handicap-nom.js.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : lirePosition, ecrirePosition (moteur/notation.js), nomAvecLesHandicaps
// (moteur/positions-my.js), NOMBRE_DE_PERMUTATIONS, permuterCase (moteur/permutations.js) viennent de fichiers charges avant celui-ci
// ou ne servent qu'a l'usage.

// Au plus 5 billes deja ejectees au depart, comme les handicaps de KAAWA (3, 4 ou 5).
const HANDICAP_MAX = 5;
const CHAMP_DES_EJECTIONS = { noir: 'billesEjecteesNoires', blanc: 'billesEjecteesBlanches' };

// La decoration que KAAWA ajoute au nom (moteur/positions-my.js, nomAvecLesHandicaps) : « _N_<nom> _B », puis « (posees) ».
const NOM_AVEC_SCORE = /^_\d+_(.*) _\d+(?:\(\d+_\d+\))?$/;
const SUFFIXE_DES_BILLES = /\(\d+_\d+\)$/;

function nomSansLesHandicaps(nom) {
  const avecScore = NOM_AVEC_SCORE.exec(nom);
  return avecScore ? avecScore[1] : nom.replace(SUFFIXE_DES_BILLES, '');
}

function handicapDuCamp(position, camp) {
  return lirePosition(position)[CHAMP_DES_EJECTIONS[camp]];
}

// La position de depart et le nom de la variante quand `camp` part avec `billes` deja ejectees (ramenees entre 0 et HANDICAP_MAX).
function avecLeHandicap(position, nom, camp, billes) {
  const handicap = Math.max(0, Math.min(HANDICAP_MAX, Math.round(billes)));
  const etat = lirePosition(position);
  const nouvelle = ecrirePosition({ ...etat, [CHAMP_DES_EJECTIONS[camp]]: handicap });
  return { position: nouvelle, nom: nomAvecLesHandicaps(nomSansLesHandicaps(nom), nouvelle) };
}

// Le depart sans les billes des `cases` (saab, 2026-12-08 : « un autre btn qui permet d'enlever des billes du plateau ») : le nom
// de la variante dit alors ses billes posees, comme KAAWA (« Marguerite Belge(12_14) »). Une case vide ou inconnue : rien.
// `ejectees` : chaque camp les ajoute a son compteur, jusqu'a HANDICAP_MAX (saab, meme jour : « mettre une coche par défaut pour
// éjecter en m tps qu'on enlève »).
function sansLesBilles(position, nom, cases, { ejectees = false } = {}) {
  const etat = lirePosition(position);
  const plateau = { ...etat.plateau };
  const compteurs = { noir: etat.billesEjecteesNoires, blanc: etat.billesEjecteesBlanches };
  for (const notation of cases) {
    if (!plateau[notation]) continue;
    if (ejectees) compteurs[plateau[notation].couleur] = Math.min(HANDICAP_MAX, compteurs[plateau[notation].couleur] + 1);
    delete plateau[notation];
  }
  const nouvelle = ecrirePosition({ ...etat, plateau, [CHAMP_DES_EJECTIONS.noir]: compteurs.noir, [CHAMP_DES_EJECTIONS.blanc]: compteurs.blanc });
  if (nouvelle === position) return { position, nom };
  return { position: nouvelle, nom: nomAvecLesHandicaps(nomSansLesHandicaps(nom), nouvelle) };
}

// La symetrie de `position` qui ECHANGE LES CAMPS (saab, 2026-12-08, les billes enlevees au banc qui suivent l'essai : « Oui, par
// symétrie ») : l'indice de la rotation ou du miroir (moteur/permutations.js) qui envoie chaque bille noire sur une case blanche,
// et chaque blanche sur une noire ; null si la variante n'en a pas.
function symetrieQuiEchangeLesCamps(position) {
  const { plateau } = lirePosition(position);
  const billes = Object.entries(plateau);
  for (let index = 0; index < NOMBRE_DE_PERMUTATIONS; index++) {
    if (billes.every(([notation, bille]) => (plateau[permuterCase(notation, index)]?.couleur ?? bille.couleur) !== bille.couleur)) return index;
  }
  return null;
}

// La position d'un depart a handicap d'apres son nom (« _3_Marguerite Belge _0(14_14) ») et celle de sa variante : le QR
// d'une table n'envoie que le nom (moteur/qr-tournoi.js ; saab, 2026-12-11 : « laissera de la place pour envoyer sans pb
// Handicap »). Chaque compteur de 0 a HANDICAP_MAX est essaye ; null si aucun ne redonne ce nom.
function positionDuNomAvecLesHandicaps(position, nomDeLaVariante, nom) {
  const etat = lirePosition(position);
  for (let noir = 0; noir <= HANDICAP_MAX; noir += 1) {
    for (let blanc = 0; blanc <= HANDICAP_MAX; blanc += 1) {
      const essai = ecrirePosition({ ...etat, [CHAMP_DES_EJECTIONS.noir]: noir, [CHAMP_DES_EJECTIONS.blanc]: blanc });
      if (nomAvecLesHandicaps(nomSansLesHandicaps(nomDeLaVariante), essai) === nom) return essai;
    }
  }
  return null;
}

// Le nom d'une variante raccourci pour un QR (saab, 2026-12-11 : « _3_Marguerite Belge _0 » = « _3_MBelg _0 ») : son
// code (donnees/codes-des-variantes.js) a la place de son nom, le handicap garde. Sans code : tel quel.
function nomCourtDeLaVariante(nom, codes) {
  const nomDeBase = nomSansLesHandicaps(nom);
  return codes[nomDeBase] ? nom.replace(nomDeBase, codes[nomDeBase]) : nom;
}
function nomEntierDeLaVariante(nomCourt, codes) {
  const code = nomSansLesHandicaps(nomCourt);
  const nomDeBase = Object.keys(codes).find((nom) => codes[nom] === code);
  return nomDeBase ? nomCourt.replace(code, nomDeBase) : nomCourt;
}
