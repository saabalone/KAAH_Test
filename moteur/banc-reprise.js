// REPRENDRE un banc d'essais depuis son fichier exporte (saab, 2026-12-08 : « Pour la pause du banc il suffit de l'exporter puis de
// l'importer qd on veut le continuer » ; « Ceintures d'abord ») : la page des resultats porte aussi, dans un bloc JSON, de quoi
// relancer la serie la ou elle en etait — ses profils, ses choix, l'etat de chaque tache apres son dernier jeu fini, et les
// parties de ces jeux. Une partie en cours au moment de l'export y est par son point de reprise (plus bas). Pur, sauf le carnet des points.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

const ID_REPRISE_LABALONE = 'reprise-labalone';
// Le format du bloc : un fichier d'un autre format ne se reprend pas.
const VERSION_DE_LA_REPRISE = 1;
// Les Ceintures, puis les Parties (KAI++, KAIGA) et les PZL (saab, meme jour : « oui ») : ces deux-la gardent aussi leurs `resultats`.
const SORTES_REPRENABLES = ['ceintures', 'parties', 'puzzles'];
const SORTES_AVEC_RESULTATS = ['parties', 'puzzles'];

// « < » s'ecrit \u003c, comme moteur/banc-fichiers.js (donneesDuBancEnHtml) : un texte ne peut pas fermer la balise.
function repriseDuBancEnHtml(reprise) {
  return `<script type="application/json" id="${ID_REPRISE_LABALONE}">${JSON.stringify({ ...reprise, version: VERSION_DE_LA_REPRISE }).replaceAll('<', '\\u003c')}</script>`;
}

// Le banc a reprendre dans la page `html`, ou null (aucun, illisible, d'une autre sorte ou incomplet).
function lireRepriseDuBanc(html) {
  const bloc = new RegExp(`<script type="application/json" id="${ID_REPRISE_LABALONE}">([\\s\\S]*?)</script>`).exec(html)?.[1];
  if (!bloc) return null;
  let reprise;
  try {
    reprise = JSON.parse(bloc);
  } catch {
    return null;
  }
  const sesResultats = SORTES_AVEC_RESULTATS.includes(reprise?.sorte) ? Array.isArray(reprise.resultats) : Array.isArray(reprise?.parties);
  const complete = reprise?.version === VERSION_DE_LA_REPRISE && SORTES_REPRENABLES.includes(reprise.sorte) && Array.isArray(reprise.essais) && reprise.essais.length > 0 && Array.isArray(reprise.taches) && sesResultats;
  return complete ? reprise : null;
}

// Les parties a garder : celles d'un jeu range dans un des `journaux` (une partie sans jeu a ete coupee par l'export).
function partiesDesJeuxJoues(parties, journaux) {
  const jouees = new Set(journaux.flat().map((jeu) => jeu.numero).filter((numero) => numero !== undefined));
  return parties.filter((partie) => jouees.has(partie.numero));
}

// Une tache des Parties ou des PZL (moteur/banc-essais.js, partiesDuBanc ; interface/banc-essais-series.js) : une partie a son numero,
// un puzzle son essai et son nom. Son resultat la porte (« { ...tache, fin, coups… } »), d'ou la meme cle.
function cleDeTacheDuBanc(tache) {
  return tache.numero !== undefined ? `partie ${tache.numero}` : `${tache.essai}|${tache.puzzle?.nom}`;
}

// Les taches deja jouees d'un banc repris : celles de ses `resultats`.
function tachesDejaFaites(resultats) {
  return new Set(resultats.map(cleDeTacheDuBanc));
}

// UNE PARTIE EN COURS a l'export se reprend ou elle en etait (saab, meme jour : « Ce n'est pas possible de la stocker pour la
// reprendre ? » — « oui ») : ses coups se rejouent (etatsDesCoupsDuBanc), et son hasard reprend a son tirage suivant.

// Le hasard du banc (moteur/banc-essais.js, hasardDuBanc) qui compte ses tirages (`.tirages`), deja avance de `dejaTires`.
function hasardQuiCompte(hasard, dejaTires = 0) {
  const compte = () => {
    compte.tirages++;
    return hasard();
  };
  compte.tirages = 0;
  while (compte.tirages < dejaTires) compte();
  return compte;
}

// Les positions d'une partie reprise : `depart`, puis celle apres chaque coup Nacre de `coups` (ecrits sans ambiguite,
// moteur/ia.js, textesDeLaSequence) ; null si un coup ne se lit pas. Au Grand Abalone : dans sa forme (avecLaForme).
function etatsDesCoupsDuBanc(depart, coups) {
  const etats = [depart];
  for (const texte of coups) {
    const etat = etats.at(-1);
    const coup = lireCoupNacre(couleursDuPlateau(etat.plateau), etat.joueurAuTrait, texte);
    if (!coup) return null;
    etats.push(appliquerCoup(etat, coup).etat);
  }
  return etats;
}

// Le carnet des parties en cours d'une serie : le point de reprise de chaque tache (sa cle : `cleDe`, cleDeTacheDuBanc ; les
// Ceintures donnent la leur toute faite), apres son dernier coup ; d'abord ceux de l'export repris (`reprise.enCours`).
// de(tache) : { depart, garder } (interface/banc-essais-partie.js, jouerUnePartieDuBanc) ; oublier(tache) une fois son resultat
// range ; liste() pour l'export.
function pointsDeReprise(reprise, cleDe = cleDeTacheDuBanc) {
  const points = new Map(reprise?.enCours ?? []);
  return {
    de: (tache) => ({ depart: points.get(cleDe(tache)) ?? null, garder: (point) => points.set(cleDe(tache), point) }),
    oublier: (tache) => points.delete(cleDe(tache)),
    liste: () => [...points],
  };
}

// Le NOM du fichier d'un banc exporte avant sa fin (saab, 2026-12-09 : « Les banc arrêté devrait avoir un suffixe 'en cours' pour
// les repérer ») ; fini, son nom tel quel.
const SUFFIXE_D_UN_BANC_EN_COURS = '_en_cours';
const nomDuBancExporte = (nom, fini) => (fini ? nom : `${nom}${SUFFIXE_D_UN_BANC_EN_COURS}`);
