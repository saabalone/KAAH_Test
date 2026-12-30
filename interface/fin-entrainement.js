// La fin d'un jeu d'ENTRAINEMENT ou de CEINTURE (phase 36 ; saab, 2026-10-09 : « c'est
// pas clair, il faut expliquer ce qu'on doit faire : soit on continue l'entrainement
// sur revanche ou autre exercice de l'entrainement, soit on quitte l'entrainement ;
// donc en fin de partie, le btn Gagné Option doit avoir ces choix ») : la boite
// « Fin de partie : Options » montre le resultat et ces choix a la place de
// Revanche / Same / Change (qui lanceraient une partie hors de l'Entrainement). Elle
// s'ouvre d'elle-meme quand le resultat est note.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : CEINTURES (moteur/entrainement.js), LIBELLES_DES_SENS
// (interface/entrainement-ceintures.js),
// ceinturesAConfirmer, victoiresAttendues (moteur/entrainement-serie.js) viennent de
// fichiers charges avant celui-ci.

const LIBELLES_CONTINUER = {
  variantes: { aller: 'l’aller (Noir)', revanche: 'la revanche (Blanc)' },
  pzl: { aller: 'Noir', revanche: 'Blanc' },
};
const autreSens = (sens) => (sens === 'aller' ? 'revanche' : 'aller');

// Le jeu a jouer ensuite, ou null (au joueur de choisir) : la revanche qui reste, le
// meme jeu s'il lui faut encore des victoires, ou le meme sens apres un essai rate
// (`rejouer`). `enCours` : le jeu fini (interface/entrainement-partie.js) ;
// `parcours` : apres son resultat, `regles` : celles de sa serie (null en mode Entrainement).
function jeuSuivantDEntrainement(enCours, evenement, parcours, regles) {
  // Une ceinture a un seul sens (moteur/entrainement-serie.js, sensSeul) : lui, sinon l'aller d'abord.
  const premierSens = regles?.sensSeul ?? 'aller';
  switch (evenement) {
    case 'reste la revanche':
      return { ...enCours, sens: autreSens(enCours.sens) };
    case 'victoire':
      return { ...enCours, sens: premierSens };
    case 'essai rate':
    case 'nulle a rejouer':
    case 'rattrapage':
    case 'rate':
      return { ...enCours, rejouer: true };
    case 'reussi':
      return enCours.sens === 'aller' ? { ...enCours, sens: 'revanche' } : null;
    case 'jeu reinitialise':
      // Le meme jeu, repris a zero (son premier sens d'abord) ; une confirmation : au choix.
      return parcours.aConfirmer ? null : { ...enCours, sens: premierSens };
    default:
      return null;
  }
}

const nomDeCeinture = (indice) => CEINTURES[indice]?.nom.toLowerCase();
const pluriel = (nombre, mot) => `${nombre} ${mot}${nombre > 1 ? 's' : ''}`;

// Ce qu'on dit au joueur apres un jeu : `resultat` (interface/entrainement-partie.js,
// noterResultatDEntrainement), `jeu` : le jeu fini.
function messageDEntrainement({ evenement, parcours, avant, regles }, jeu) {
  const autre = LIBELLES_CONTINUER[jeu.sorte][autreSens(jeu.sens)];
  switch (evenement) {
    case 'reussi':
      return `Réussi ! (Entraînement : vos ceintures ne changent pas.)`;
    case 'rate':
      return `Raté. (Entraînement : vos ceintures ne changent pas.)`;
    case 'reste la revanche':
      // « Réussi » : une nulle peut aussi le reussir (moteur/entrainement-serie.js, nulleReussie).
      return `Réussi ! Il reste ${autre} de ce jeu, tout de suite ou plus tard.`;
    case 'victoire': {
      const victoires = parcours.enCours[jeu.nom]?.victoires ?? 0;
      return `Victoire sur ${jeu.nom} : ${victoires} sur ${regles.victoiresParJeu}. Encore ${pluriel(regles.victoiresParJeu - victoires, 'victoire')} sur ce jeu.`;
    }
    case 'jeu reussi':
      return `${jeu.nom} réussi, il reste acquis ! Série : ${parcours.valides.length} jeu(x) sur ${regles.jeuxParSerie} pour la ceinture ${nomDeCeinture(parcours.cible)}. Choisissez le suivant dans « Autre jeu ».`;
    case 'confirmation':
      return `Série complète ! Pour obtenir la ceinture ${nomDeCeinture(parcours.cible)}, confirmez : un jeu gagné${regles.revancheDeConfirmation && ceinturesAConfirmer(parcours).some((ceinture) => !regles.sensSeulDe?.(ceinture)) ? ' (aller et revanche)' : ''} sur la ceinture ${ceinturesAConfirmer(parcours).map(nomDeCeinture).join(', ')}. Choisissez dans « Autre jeu ».`;
    case 'ceinture confirmee':
      return `Ceinture ${nomDeCeinture(jeu.ceinture)} confirmée. Reste à confirmer : ${ceinturesAConfirmer(parcours).map(nomDeCeinture).join(', ')}.`;
    case 'ceinture':
      return `Bravo ! Ceinture ${nomDeCeinture(parcours.ceinture)} obtenue.${parcours.cible === null ? '' : ` Prochaine visée : ${nomDeCeinture(parcours.cible)}.`}`;
    case 'essai rate': {
      const siens = avant.aConfirmer ? parcours.enConfirmation[`${jeu.ceinture}|${jeu.nom}`] : parcours.enCours[jeu.nom];
      return `${regles.rattrapageSurNulle && siens?.nulles ? 'Nulle ou perdu' : 'Perdu'} : essai raté sur ${jeu.nom}, ${LIBELLES_DES_SENS[jeu.sorte][jeu.sens]} (${siens?.echecs ?? 1} sur ${regles.essaisAvantReinitialisation}). Ce qui est gagné reste ; au bout, ce jeu repart de zéro.`;
    }
    case 'nulle a rejouer':
      return `Nulle sans bille sortie sur ${jeu.nom}, ${LIBELLES_DES_SENS[jeu.sorte][jeu.sens]} : cette 1re ne compte pas, ni réussie ni ratée. Rejouez-le : une 2e nulle, ou une victoire, le réussit.`;
    case 'rattrapage':
      return `Essais finis sur ${jeu.nom}, mais avec une nulle : une partie de plus. Une nulle (ou une victoire) la réussit ; perdue, ce jeu repart de zéro.`;
    case 'jeu reinitialise':
      if (!regles.reinitialiserTousLesJeux) return `Perdu : ${pluriel(regles.essaisAvantReinitialisation, 'essai')} raté(s), ${avant.aConfirmer ? 'les confirmations repartent de zéro. Votre série reste acquise.' : `${jeu.nom} repart de zéro. Vos jeux réussis restent acquis.`}`;
      return `Perdu : ${pluriel(regles.essaisAvantReinitialisation, 'essai')} raté(s), ${avant.aConfirmer ? 'les confirmations repartent' : `${jeu.nom} repart`} de zéro (toute la série aussi). Remis à zéro : ${parcours.reinitialisations} sur ${regles.reinitialisationsAvantLEchec} avant l'échec de la ceinture ${nomDeCeinture(parcours.cible)}.`;
    case 'echec':
      // Saab, 2026-11-06 : « Oui, ECHEC suffit » — la ceinture acquise reste, la visee se retente.
      return `Échec sur la ceinture ${nomDeCeinture(parcours.cible)} : trop de jeux recommencés, sa série repart de zéro.${parcours.ceinture >= 0 ? ` Vous gardez la ${nomDeCeinture(parcours.ceinture)}.` : ''} Retentez-la quand vous voulez.`;
    default:
      return 'Ce jeu ne comptait pas pour la série en cours.';
  }
}

// `elements` : { dialogue, normales (les options ordinaires), section, message,
// continuer, autre, quitter } ; `actions` : { relancer(jeu), ouvrirEntrainement(),
// quitter() }. Renvoie { montrer(message, jeuSuivant) }.
function demarrerFinDEntrainement(elements, actions) {
  let suivant = null;
  elements.continuer.addEventListener('click', () => {
    elements.dialogue.close();
    if (suivant) actions.relancer(suivant);
  });
  elements.autre.addEventListener('click', () => {
    elements.dialogue.close();
    actions.ouvrirEntrainement();
  });
  elements.quitter.addEventListener('click', () => {
    elements.dialogue.close();
    actions.quitter();
  });

  function montrer(message, jeuSuivant) {
    suivant = jeuSuivant;
    elements.normales.hidden = true;
    elements.section.hidden = false;
    elements.message.textContent = message;
    elements.continuer.hidden = !jeuSuivant;
    // La suite conseillee, entouree de vert (saab, 2026-12-20 : « Entourer en vert « Continuer : ... » qd il reste la revanche et
    // « Autre jeu » qd la revanche est faite ») : styles.css, .bouton-conseille.
    elements.continuer.classList.toggle('bouton-conseille', Boolean(jeuSuivant));
    elements.autre.classList.toggle('bouton-conseille', !jeuSuivant);
    if (jeuSuivant) elements.continuer.textContent = `${jeuSuivant.rejouer ? 'Rejouer' : 'Continuer'} : ${LIBELLES_CONTINUER[jeuSuivant.sorte][jeuSuivant.sens]} de ${jeuSuivant.nom}`;
    if (!elements.dialogue.open) elements.dialogue.showModal();
  }
  return { montrer };
}
