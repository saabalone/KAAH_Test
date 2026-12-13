// Le classement d'un tournoi suisse et son departage (saab, 2026-12-11 : « ce qu'il faut ajouter pour le départage de
// tous les tournois c'est aussi le tps et le nb de coups qu'on coche et qu'on peut prioriser dans l'ordre qu'on veut »).
// Les points d'abord, toujours ; puis les criteres coches du tournoi (`departage`), dans leur ordre.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : bilansDesJoueurs (moteur/tournoi-suisse.js), FIN_NULLE
// (moteur/tournoi-suisse-resultats.js) viennent de fichiers charges avant, ou ne servent qu'a l'appel.

// buchholz : les points des adversaires ; billes : ejectees moins perdues (gagner en en perdant peu, perdre en en
// prenant beaucoup) ; temps : le temps joue, le moins passe devant ; coups : gagner en peu de tours, perdre en beaucoup
// (saab : « et aussi pour les perdues si il a tenu le plus longtps »).
// En toutes rondes, tous ont les memes adversaires : le Buchholz n'y dit rien ; le sonneborn (Sonneborn-Berger, celui des
// echecs) le remplace : les points des adversaires battus, la moitie de ceux des nulles — battre les mieux classes
// passe devant. A plusieurs parties par rencontre : les points pris a chacun, multiplies par les siens.
const CRITERES_PAR_SYSTEME = { suisse: ['buchholz', 'billes', 'temps', 'coups'], toutesRondes: ['sonneborn', 'billes', 'temps', 'coups'], elimination: ['billes', 'temps', 'coups'], pzl: ['temps'] };
// En elimination directe, le departage ne sert qu'a un match arrive au maximum de parties (moteur/tournoi-format.js).
const systemeDuTournoi = (tournoi) => tournoi.systeme ?? 'suisse';
const criteresPossibles = (tournoi) => CRITERES_PAR_SYSTEME[systemeDuTournoi(tournoi)];
// Les criteres coches, dans leur ordre ; par defaut les deux premiers du systeme.
const criteresDuTournoi = (tournoi) => (tournoi.departage ?? criteresPossibles(tournoi).slice(0, 2)).filter((critere) => criteresPossibles(tournoi).includes(critere));
const ECARTS_DE_DEPARTAGE = {
  buchholz: (a, b) => b.buchholz - a.buchholz,
  sonneborn: (a, b) => b.sonneborn - a.sonneborn,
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
// `joueurs` : tous, ou ceux d'une poule (moteur/tournoi-toutes-rondes.js).
function classementDuTournoi(tournoi, joueurs = tournoi.joueurs) {
  const bilans = bilansDesJoueurs(tournoi);
  const lignes = joueurs.map((nom) => {
    const bilan = bilans[nom];
    const buchholz = bilan.adversaires.reduce((somme, adversaire) => somme + bilans[adversaire].points, 0);
    const sonneborn = Object.entries(bilan.pointsContre).reduce((somme, [adversaire, points]) => somme + points * bilans[adversaire].points, 0);
    return { nom, points: bilan.points, buchholz, sonneborn, billes: bilan.billesPour - bilan.billesContre, temps: bilan.temps, coups: bilan.coups, parties: bilan.parties };
  });
  const criteres = criteresDuTournoi(tournoi);
  const comparer = (a, b) => b.points - a.points || criteres.reduce((ecart, critere) => ecart || ECARTS_DE_DEPARTAGE[critere](a, b), 0);
  lignes.sort(comparer); // stable : l'ordre d'inscription departage le reste
  lignes.forEach((ligne, index) => {
    ligne.rang = index > 0 && comparer(lignes[index - 1], ligne) === 0 ? lignes[index - 1].rang : index + 1;
  });
  return lignes;
}
