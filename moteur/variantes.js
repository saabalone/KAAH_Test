// Lecture des variantes de KAAWA (Phase 13). Format verifie directement
// dans un vrai fichier (donnees/KAA_variants_kaa.json, copie telle quelle
// de KAA_variants_kaa.json — voir CLAUDE.md, "Compatibilite des
// fichiers"), pas devine :
//   { content: [ { variant_name, pos, creator, date, equilibre,
//     handi_score, handi_bille, Type: {...} }, ... ] }
// `lireVariantes` garde maintenant `equilibre`, `handi_*` et `Type` (phase 20ter,
// classement : moteur/classement.js), convertis des chaines "True"/"False" en
// booleens et en liste d'etiquettes.
//
// "Toute modification part dans _my, jamais dans _kaa" (PLAN.md) :
// contrairement a KAAWA, KAAH n'a aucun acces au systeme de fichiers
// depuis le navigateur — il ne peut de toute facon RIEN reecrire sur
// disque. Les variantes ajoutees par saab vivront dans le stockage local
// du navigateur (meme mecanisme que "Mes parties", phase 12), jamais
// dans `donnees/KAA_variants_kaa.json` (un fichier statique livre avec
// l'application, jamais modifie). `lireVariantes` ci-dessous est donc
// deliberement pure : elle ne modifie jamais l'objet qu'on lui passe.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : lirePosition, ecrirePosition et rangeesCroissantes viennent
// de moteur/notation.js ; FORME_ABALONE, formeDuPlateau, formeNommee et avecLaForme de
// moteur/plateau.js — charges avant celui-ci dans index.html.

const BILLES_MAX_PAR_CAMP = FORME_ABALONE.billesParCamp;

// Les types que KAAH corrige a la lecture, le fichier de KAAWA ne se modifiant jamais
// (saab, 2026-10-10 : « Marguerite Allemande est du même type que mBelge (elle est juste
// rapprochée du centre), donc Sous-groupes offensifs » — KAAWA ne lui en donne aucun).
const TYPES_CORRIGES_DES_VARIANTES = { 'Marguerite Allemande': ['sub_group_off'] };

// Les notations d'un seul camp dans une demi-position compressee
// ("a12b123..."), sans le chiffre d'ejections en tete — meme analyse que
// moteur.lirePosition, mais SANS fusionner les doublons : juste apres,
// erreurDePosition s'en sert pour les detecter avant qu'ils ne le soient.
function notationsDuCamp(demi) {
  const notations = [];
  for (const [, lettre, chiffres] of demi.replace(/^\d+/, '').matchAll(/([a-k])(\d+)/g)) {
    for (const rangee of rangeesCroissantes(chiffres) ?? [...chiffres]) notations.push(`${lettre}${rangee}`);
  }
  return notations;
}

// Verifie qu'une position compressee est coherente : jamais plus de
// BILLES_MAX_PAR_CAMP billes pour un meme camp, aucune case occupee deux
// fois (par le meme camp, ou par les deux a la fois). Renvoie un message
// d'erreur, ou `null` si tout va bien. Le chiffre d'ejections en tete
// (voir CLAUDE.md) n'entre pas dans ce compte : une variante a handicap
// a toujours jusqu'a 14 billes sur le plateau, le chiffre n'est qu'un
// score de depart, jamais des billes physiquement retirees du materiel.
function erreurDePosition(texte) {
  // L'ancienne ecriture « -5a3...-5a2... » aussi (moteur/notation.js, positionNormalisee).
  const moities = positionNormalisee(texte).split('_');
  if (moities.length !== 2) return `position mal formee : "${texte}"`;

  const [noires, blanches] = moities.map(notationsDuCamp);
  const billesParCamp = formeDuPlateau().billesParCamp;
  if (noires.length > billesParCamp) return `trop de billes noires (${noires.length})`;
  if (blanches.length > billesParCamp) return `trop de billes blanches (${blanches.length})`;

  const vues = new Set();
  for (const notation of [...noires, ...blanches]) {
    if (vues.has(notation)) return `case "${notation}" occupee plus d'une fois`;
    vues.add(notation);
  }
  return null;
}

// Lit un fichier de variantes deja parse en JSON (voir l'en-tete du
// fichier) et renvoie un tableau de { nom, position, texteBrut, createur }
// — `position` est deja l'etat complet (voir moteur.lirePosition), pret a
// demarrer une partie sans repasser par le texte compresse. Leve une
// erreur explicite, en nommant la variante en cause, plutot que de
// construire un tableau a moitie faux en silence.
// `estMy` : les positions creees soi-meme (phase 23bis, moteur/positions-my.js),
// rangees dans leur categorie « My ». `entree` garde l'original tel quel : c'est
// de lui que « Modifier » repart, champ par champ. Les types corriges
// (TYPES_CORRIGES_DES_VARIANTES) ne valent que pour les variantes de KAAWA : une
// position « My » garde ceux que son auteur lui a donnes.
function lireVariantes(donnees, estMy = false) {
  return (donnees.content ?? []).map((entree) => avecLaForme(formeNommee(entree.plateau), () => {
    const erreur = erreurDePosition(entree.pos);
    if (erreur) throw new Error(`Variante "${entree.variant_name}" invalide : ${erreur}`);
    return {
      // Une variante My d'avant garde son ancien nom dans son entree (moteur/noms-des-variantes.js).
      nom: estMy ? nomActuelDeLaVariante(entree.variant_name) : entree.variant_name,
      // Le plateau de la variante (phase 37) : absent pour Abalone.
      ...(entree.plateau ? { plateau: entree.plateau } : {}),
      position: lirePosition(entree.pos),
      texteBrut: entree.pos,
      createur: entree.creator ?? '',
      equilibre: entree.equilibre === 'True',
      handi: entree.handi_score === 'True' || entree.handi_bille === 'True',
      types: (!estMy && TYPES_CORRIGES_DES_VARIANTES[entree.variant_name]) || Object.entries(entree.Type ?? {}).filter(([, valeur]) => valeur === 'True').map(([cle]) => cle),
      my: estMy,
      entree,
    };
  }));
}

// Les variantes ou PZL du plateau `nomDuPlateau` (saab, 2026-11-29 : « séparer les variantes/PZL de abalone et Grand
// Abalone ») : sans champ `plateau`, une entree est d'Abalone, comme tous les fichiers de KAAWA.
function duPlateau(entrees, nomDuPlateau) {
  return entrees.filter((entree) => (entree.plateau ?? FORME_ABALONE.nom) === nomDuPlateau);
}

// Le nom de la variante dont `texte` est la position (saab, 2026-11-03 : une partie creee d'une suite de coups collee
// s'appelait Game_0a12b123c23g78h au lieu de Marguerite Belge), ou null. Les deux positions sont relues puis reecrites :
// l'ordre des cases dans le texte ne compte pas. Une position illisible, meme a moitie tapee (le champ Titre de
// Creer une partie affiche ce nom pendant la saisie) : null, jamais une erreur.
function nomDeLaVarianteDeLaPosition(variantes, texte) {
  if (erreurDePosition(texte)) return null;
  let voulue;
  try {
    voulue = ecrirePosition(lirePosition(texte));
  } catch {
    return null;
  }
  return variantes.find((variante) => ecrirePosition(variante.position) === voulue)?.nom ?? null;
}
