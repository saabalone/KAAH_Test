// Les RESULTATS d'un tournoi lus dans les parties exportees par les joueurs (moteur/tournoi-suisse.js, ou sont le
// format du tournoi et le classement ; interface/tournoi-resultats.js choisit les fichiers).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : joueursDeLaPartie, noterResultat, FIN_NULLE (moteur/tournoi-suisse.js)
// viennent d'un fichier charge avant celui-ci.

// Comment une partie a fini (saab : « il peut y avoir des parties qui se terminent manque de tps, abandon etc. donc le
// noter ») : toutes les billes, abandon, temps ecoule, ou forfait (absent). Une partie exportee le dit par son statut
// (moteur/nom-partie.js : R abandon, T temps). Abandon, temps ecoule et forfait comptent au gagnant les billes d'une victoire
// (moteur/tournoi-suisse.js, billesComptees). La nulle (saab, 2026-12-11 : « il n'y a pas de choix Nulle »), par
// repetition ou d'un commun accord : sans vainqueur, un demi-point chacun (FIN_NULLE, moteur/tournoi-suisse.js).
const FINS_DE_PARTIE = ['billes', 'abandon', 'temps', 'forfait', FIN_NULLE];
const FINS_PAR_STATUT = { R: 'abandon', T: 'temps', F: 'forfait' };

// Un nom compare comme le telephone l'ecrit (moteur/nom-partie.js, nomJoueurAutorise : sans accent, « _ » pour les
// espaces) et sans la casse : « Hélène M » dans le tournoi, « Helene_M » dans la partie exportee.
const nomComparable = (nom) => String(nom).normalize('NFD').replace(/[̀-ͯ]/g, '').trim().replace(/\s+/g, '_').toLowerCase();

// Le resultat d'une partie exportee par le telephone d'un joueur (saab : « si on exporte ce tableau puis envoie par
// bluetooth le tél de l'organisateur peut le traiter ») : `resume` comme moteur/historique-joueurs.js le lit
// (ejecteesNoires : les billes noires sorties, donc ejectees par Blanc). Il va a la premiere partie encore vide, de
// la derniere ronde a la premiere, qui a les memes joueurs dans les memes couleurs ; une nulle aussi. `rangee` : ou il
// est alle, { ronde, table, partie }, ou null.
function placerLeResultatDUnePartie(tournoi, resume) {
  const nulle = resume.vainqueur === FIN_NULLE;
  if (resume.vainqueur !== 'noir' && resume.vainqueur !== 'blanc' && !nulle) return { tournoi, rangee: null };
  const memes = (a, b) => nomComparable(a) === nomComparable(b);
  for (let indexRonde = tournoi.rondes.length - 1; indexRonde >= 0; indexRonde -= 1) {
    const rencontres = tournoi.rondes[indexRonde].rencontres;
    for (let indexTable = 0; indexTable < rencontres.length; indexTable += 1) {
      const rencontre = rencontres[indexTable];
      for (let numeroPartie = 1; numeroPartie <= rencontre.resultats.length; numeroPartie += 1) {
        const { noir, blanc } = joueursDeLaPartie(rencontre, numeroPartie);
        if (rencontre.resultats[numeroPartie - 1] || !memes(noir, resume.noir) || !memes(blanc, resume.blanc)) continue;
        const fin = nulle ? FIN_NULLE : (FINS_PAR_STATUT[resume.statut] ?? 'billes');
        const resultat = { vainqueur: nulle ? null : resume.vainqueur, billesNoir: resume.ejecteesBlanches, billesBlanc: resume.ejecteesNoires, fin };
        return {
          tournoi: noterResultat(tournoi, indexRonde + 1, indexTable + 1, resultat, numeroPartie),
          rangee: { ronde: indexRonde + 1, table: indexTable + 1, partie: numeroPartie },
        };
      }
    }
  }
  return { tournoi, rangee: null };
}

// Le fichier de la partie, garde dans le tournoi a sa place (saab, 2026-12-10 : « regrouper les parties d'un tournoi
// (si on les a récupérées) pour les exporter avec le tournoi ») ; celui de la meme place est remplace.
function joindreLeFichierDeLaPartie(tournoi, place, fichier) {
  const memePlace = (autre) => autre.ronde === place.ronde && autre.table === place.table && autre.partie === place.partie;
  const autres = (tournoi.fichiersDesParties ?? []).filter((autre) => !memePlace(autre));
  return { ...tournoi, fichiersDesParties: [...autres, { ...place, nom: fichier.nom, texte: fichier.texte }] };
}

// Le tournoi a exporter sans ses parties (saab : « exporter tournoi avec/sans parties ») : un fichier leger.
function tournoiSansLesParties(tournoi) {
  const { fichiersDesParties, ...sansParties } = tournoi;
  return sansParties;
}

// Une partie du tournoi jouee sur CET appareil (saab, 2026-12-11 : « est ce que une table jouée sur la machine de
// l'organisateur rempli automatiquement la ronde? ») : finie (`resume`, moteur/historique-joueurs.js) et du type du
// tournoi (`evenement`, Tournoi_<n°>_<nom>), elle va a sa rencontre avec son fichier, comme une partie importee.
// Elle s'enregistre a chaque coup : deja jointe (meme nom de fichier), elle ne se range pas une seconde fois. null : rien.
function placerLaPartieDuTournoi(tournoi, evenement, resume, fichier) {
  if (!tournoi || !resume || resume.evenement !== evenement) return null;
  if ((tournoi.fichiersDesParties ?? []).some((joint) => joint.nom === fichier.nom)) return null;
  const { tournoi: suivant, rangee } = placerLeResultatDUnePartie(tournoi, resume);
  return rangee ? { tournoi: joindreLeFichierDeLaPartie(suivant, rangee, fichier), rangee } : null;
}

// Un resultat lu dans un QR code chez l'organisateur (interface/qr-lien.js) : sans fichier, il porte l'identifiant de
// sa partie (date, joueurs), retenu dans le tournoi ; lu une seconde fois, il ne se range pas ailleurs. null : rien.
function placerLeResultatRecu(tournoi, resume, identifiant) {
  if ((tournoi.resultatsRecus ?? []).includes(identifiant)) return null;
  const { tournoi: suivant, rangee } = placerLeResultatDUnePartie(tournoi, resume);
  return rangee ? { tournoi: { ...suivant, resultatsRecus: [...(suivant.resultatsRecus ?? []), identifiant] }, rangee } : null;
}
