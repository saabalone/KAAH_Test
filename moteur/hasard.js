// LE HASARD des machines en partie (saab, 2026-12-02 : « un btn Hasard pour varier légèrement si on veut les parties Abalone et
// GA », « on pourrait le faire seulement qd il y a un coup assez proche sur toute la partie ») : KAI++ et KAIGA tirent leur coup
// parmi ceux qui valent presque autant que le meilleur (solveur/kai-plus.cpp et solveur/kaiga.cpp, la marge du hasard). Seulement
// le coup qu'elles vont jouer : la recherche en dessous reste exacte. La marge se dit en pourcentage d'une bille ejectee, la
// meme mesure pour les deux machines, dont les poids n'ont pas la meme echelle.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : MOTEUR_DU_GRAND_ABALONE (moteur/ia.js), POIDS_KAIGA_PAR_DEFAUT
// (moteur/kaiga.js) viennent de fichiers charges avant celui-ci.

// Le pourcentage lui-meme est un reglage (moteur/reglages.js, random_margin_pct).
const POURCENT_ENTIER = 100;

// Ce que vaut une bille ejectee pour `machine` : le poids de l'ejection de KAIGA, le gain de KAI++.
function valeurDUneBille(machine) {
  if (machine.moteur === MOTEUR_DU_GRAND_ABALONE) return (machine.poidsKaiga ?? POIDS_KAIGA_PAR_DEFAUT).ejection;
  return machine.poids.gain;
}

// La marge du hasard de `machine`, dans l'unite de ses evaluations ; 0 sans hasard.
function margeDuHasard(machine, pourcent) {
  if (!(pourcent > 0)) return 0;
  return (valeurDUneBille(machine) * pourcent) / POURCENT_ENTIER;
}

// Deux valeurs plus proches que cela sont egales (comme ECART_D_EGALITE de solveur/kai-plus.cpp).
const ECART_D_EGALITE_HASARD = 1e-9;

// Le premier coup que la machine aurait joue sans le hasard (la premiere position de sa ligne, dans `detail` : moteur/ia.js,
// lireDetailKaiPlus — KAIGA a le meme), quand le coup tire, de valeur `evaluation`, vaut moins que lui ; null sinon (un coup aussi
// bon, son symetrique par exemple, n'est pas un coup du hasard). Seules les valeurs exactes comptent : une borne « au plus » non.
function meilleurSansLeHasard(detail, evaluation) {
  const exactes = (detail?.lignes ?? []).filter((ligne) => ligne.exacte);
  if (exactes.length === 0) return null;
  const meilleure = exactes.reduce((a, b) => (b.valeur > a.valeur ? b : a));
  return meilleure.valeur > evaluation + ECART_D_EGALITE_HASARD ? meilleure.positions[0] : null;
}

// La ligne des Commentaires d'un coup que le hasard a change (saab, 2026-12-02 : « indiquer Hasard dans le commentaire seulement
// qd il a choisi un coup différent du meilleur sans hasard ») : son pourcentage et le meilleur coup ; null pour tout autre coup.
// `reflexionIA` : celle du coup (interface/ia.js), avec `hasard` et `meilleurSansHasard` seulement quand le hasard a joue.
function ligneDuHasard(reflexionIA) {
  if (!reflexionIA?.hasard || !reflexionIA.meilleurSansHasard) return null;
  return `Hasard ${reflexionIA.hasard} % (meilleur : ${reflexionIA.meilleurSansHasard})`;
}
