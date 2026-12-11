// Le classement d'un tournoi suisse et son departage (saab, 2026-12-11 : « ce qu'il faut ajouter pour le départage de
// tous les tournois c'est aussi le tps et le nb de coups qu'on coche et qu'on peut prioriser dans l'ordre qu'on veut »).
// Les points d'abord, toujours ; puis les criteres coches du tournoi (`departage`), dans leur ordre.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : bilansDesJoueurs (moteur/tournoi-suisse.js), FIN_NULLE
// (moteur/tournoi-suisse-resultats.js) viennent de fichiers charges avant, ou ne servent qu'a l'appel.

// buchholz : les points des adversaires ; billes : ejectees moins perdues (gagner en en perdant peu, perdre en en
// prenant beaucoup) ; temps : le temps joue, le moins passe devant ; coups : gagner en peu de tours, perdre en beaucoup
// (saab : « et aussi pour les perdues si il a tenu le plus longtps »).
const CRITERES_DE_DEPARTAGE = ['buchholz', 'billes', 'temps', 'coups'];
const DEPARTAGE_PAR_DEFAUT = ['buchholz', 'billes'];
const ECARTS_DE_DEPARTAGE = {
  buchholz: (a, b) => b.buchholz - a.buchholz,
  billes: (a, b) => b.billes - a.billes,
  temps: (a, b) => a.temps - b.temps,
  coups: (a, b) => b.coups - a.coups,
};

// Le temps et les tours d'une partie, s'ils sont connus (son fichier ou son QR ; pas un resultat note a la main).
function ajouterLeTempsEtLesCoups(bilans, resultat, noir, blanc) {
  if (resultat.tempsNoir !== undefined) {
    bilans[noir].temps += resultat.tempsNoir;
    bilans[blanc].temps += resultat.tempsBlanc;
  }
  if (resultat.tours === undefined || !resultat.vainqueur) return;
  const [gagnant, perdant] = resultat.vainqueur === 'noir' ? [noir, blanc] : [blanc, noir];
  bilans[gagnant].coups -= resultat.tours;
  bilans[perdant].coups += resultat.tours;
}

// A egalite parfaite, le meme rang (et l'ordre d'inscription).
function classementDuTournoi(tournoi) {
  const bilans = bilansDesJoueurs(tournoi);
  const lignes = tournoi.joueurs.map((nom) => {
    const bilan = bilans[nom];
    const buchholz = bilan.adversaires.reduce((somme, adversaire) => somme + bilans[adversaire].points, 0);
    return { nom, points: bilan.points, buchholz, billes: bilan.billesPour - bilan.billesContre, temps: bilan.temps, coups: bilan.coups, parties: bilan.parties };
  });
  const criteres = (tournoi.departage ?? DEPARTAGE_PAR_DEFAUT).filter((critere) => ECARTS_DE_DEPARTAGE[critere]);
  const comparer = (a, b) => b.points - a.points || criteres.reduce((ecart, critere) => ecart || ECARTS_DE_DEPARTAGE[critere](a, b), 0);
  lignes.sort(comparer); // stable : l'ordre d'inscription departage le reste
  lignes.forEach((ligne, index) => {
    ligne.rang = index > 0 && comparer(lignes[index - 1], ligne) === 0 ? lignes[index - 1].rang : index + 1;
  });
  return lignes;
}
