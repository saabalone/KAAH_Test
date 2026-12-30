// Les RESULTATS d'un tournoi lus dans les parties exportees par les joueurs (moteur/tournoi-suisse.js, ou sont le
// format du tournoi et le classement ; interface/tournoi-resultats.js choisit les fichiers).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : joueursDeLaPartie, noterResultat, FIN_NULLE (moteur/tournoi-suisse.js)
// viennent d'un fichier charge avant celui-ci ; joueToutesLesVariantes, plateauDeLaRonde, varianteDeLaRonde
// (moteur/tournoi-marathon.js), nomSansLesHandicaps, nomActuelDeLaVariante (moteur/noms-des-variantes.js) ne servent qu'a l'appel.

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
// Le resultat d'une partie finie (`resume`, vainqueur ou nulle) tel que le tournoi le note. Ses tours et le temps de chaque
// camp, quand on les connait : le departage (moteur/tournoi-classement.js).
function resultatDuResume(resume) {
  const nulle = resume.vainqueur === FIN_NULLE;
  const fin = nulle ? FIN_NULLE : (FINS_PAR_STATUT[resume.statut] ?? 'billes');
  const tours = resume.tours !== undefined ? { tours: resume.tours } : {};
  const temps = resume.tempsNoir !== undefined ? { tempsNoir: resume.tempsNoir, tempsBlanc: resume.tempsBlanc } : {};
  const berserk = resume.berserk?.length ? { berserk: resume.berserk } : {}; // moteur/berserk.js
  return { vainqueur: nulle ? null : resume.vainqueur, billesNoir: resume.ejecteesBlanches, billesBlanc: resume.ejecteesNoires, fin, ...tours, ...temps, ...berserk };
}

// Une ronde qui joue toutes les variantes (moteur/tournoi-marathon.js) : la partie ne va qu'a une case de son plateau
// (sans plateau dit : Abalone), de preference celle de sa variante. Plus c'est grand, mieux elle convient ; null : non.
function convenanceDeLaCase(tournoi, numeroRonde, numeroPartie, resume) {
  if (!joueToutesLesVariantes(tournoi, numeroRonde)) return 0;
  if (plateauDeLaRonde(tournoi, numeroRonde, numeroPartie) !== (resume.plateau ?? FORME_ABALONE.nom)) return null;
  const { variante } = varianteDeLaRonde(tournoi, numeroRonde, numeroPartie);
  if (!variante) return 1; // la position habituelle : son nom n'est pas note
  return resume.variante && nomComparable(nomSansLesHandicaps(resume.variante)) === nomComparable(nomSansLesHandicaps(nomActuelDeLaVariante(variante))) ? 2 : 0;
}

function placerLeResultatDUnePartie(tournoi, resume) {
  const nulle = resume.vainqueur === FIN_NULLE;
  if (resume.vainqueur !== 'noir' && resume.vainqueur !== 'blanc' && !nulle) return { tournoi, rangee: null };
  const memes = (a, b) => nomComparable(a) === nomComparable(b);
  for (let indexRonde = tournoi.rondes.length - 1; indexRonde >= 0; indexRonde -= 1) {
    // Une partie de table dit sa ronde (moteur/tournoi-table.js) : elle ne va que la.
    if (resume.ronde && resume.ronde !== indexRonde + 1) continue;
    if (tournoi.rondes[indexRonde].pzl) continue; // ses scores viennent des PZL (moteur/tournoi-pzl.js)
    const rencontres = tournoi.rondes[indexRonde].rencontres;
    for (let indexTable = 0; indexTable < rencontres.length; indexTable += 1) {
      const rencontre = rencontres[indexTable];
      let choisie = null;
      for (let numeroPartie = 1; numeroPartie <= rencontre.resultats.length; numeroPartie += 1) {
        const { noir, blanc } = joueursDeLaPartie(rencontre, numeroPartie);
        if (rencontre.resultats[numeroPartie - 1] || !memes(noir, resume.noir) || !memes(blanc, resume.blanc)) continue;
        const convenance = convenanceDeLaCase(tournoi, indexRonde + 1, numeroPartie, resume);
        if (convenance !== null && convenance > (choisie?.convenance ?? -1)) choisie = { numeroPartie, convenance };
      }
      if (!choisie) continue;
      return {
        tournoi: noterResultat(tournoi, indexRonde + 1, indexTable + 1, resultatDuResume(resume), choisie.numeroPartie),
        rangee: { ronde: indexRonde + 1, table: indexTable + 1, partie: choisie.numeroPartie },
      };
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
  if (!rangee) return null;
  // Sa place aussi, pour y joindre sa partie si elle arrive ensuite par fichier (joindreLaPartieDuResultatRecu).
  const placesDesResultatsRecus = { ...(suivant.placesDesResultatsRecus ?? {}), [identifiant]: rangee };
  return { tournoi: { ...suivant, resultatsRecus: [...(suivant.resultatsRecus ?? []), identifiant], placesDesResultatsRecus }, rangee };
}

// La partie d'un resultat deja recu par QR, arrivee ensuite par fichier (saab, 2026-12-11 : « il suffit de n'envoyer que
// les résultats, si besoin il enverra les parties autrement ») : elle se joint a la place de ce resultat, sans le
// noter une seconde fois. null : aucun QR ne l'a annoncee, ou sa place a deja sa partie.
function joindreLaPartieDuResultatRecu(tournoi, identifiant, fichier) {
  const rangee = tournoi.placesDesResultatsRecus?.[identifiant];
  if (!rangee) return null;
  const memePlace = (joint) => joint.ronde === rangee.ronde && joint.table === rangee.table && joint.partie === rangee.partie;
  if ((tournoi.fichiersDesParties ?? []).some(memePlace)) return null;
  return { tournoi: joindreLeFichierDeLaPartie(tournoi, rangee, fichier), rangee };
}
