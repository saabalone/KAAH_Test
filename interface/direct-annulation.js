// ANNULER en direct (saab, 2026-12-13) : un coup ne se reprend que si l'autre joueur l'accepte, et il part des deux appareils a la
// fois. En trois messages, pour qu'un coup joue entre-temps ne separe jamais les deux parties : la demande, l'accord, puis le
// retrait, que celui qui demandait ne fait que si rien n'a bouge. Les pendules ne reviennent pas en arriere : le temps passe reste passe.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : coupsDeLaPartie, nombreDeCoupsAReprendre, retirerLesDerniersCoups
// (moteur/partie-en-direct.js) et finDeLaPartie (moteur/arbre.js) viennent de fichiers charges avant celui-ci.

// `lecture` : { envoyer(message), nomDeLAutre(), confirmer(...), recevoir(action) (ce qu'elle change ne repart pas chez l'autre),
// temps(), surRetrait(nombreDeCoupsRestants), attendreSaReponse(texte, ou null : elle est venue) dans le cadre du haut }.
function demarrerLAnnulationEnDirect(partie, camp, { envoyer, nomDeLAutre, confirmer, recevoir, temps, surRetrait, attendreSaReponse }) {
  const arbre = () => partie.obtenirArbre();
  const nombreDeCoups = () => coupsDeLaPartie(arbre()).length;
  const enCours = () => finDeLaPartie(arbre()) === null;

  function retirer(nombre, lesTemps) {
    recevoir(() => {
      partie.retirerDesCoups(nombre);
      partie.recalerLesPendules(lesTemps);
    });
    surRetrait(nombreDeCoups());
  }

  function demander() {
    envoyer({ t: 'annuler', coups: nombreDeCoups() });
    attendreSaReponse(`Annulation demandée à ${nomDeLAutre()} : attendez sa réponse`);
  }

  // `coups` : combien la partie en avait a la demande ; un nombre different, elle a continue, la demande est oubliee.
  function recevoirUnMessage({ t, coups, temps: lesTemps }) {
    if (coups !== nombreDeCoups() || !enCours()) return;
    if (t === 'annuler') {
      const nombre = nombreDeCoupsAReprendre(arbre(), couleurAdverse(camp));
      if (nombre === 0) return;
      const question = nombre === 1 ? `${nomDeLAutre()} demande d'annuler son dernier coup. Accepter ?` : `${nomDeLAutre()} demande d'annuler son dernier coup, et votre réponse avec. Accepter ?`;
      const accepter = () => (coups === nombreDeCoups() && enCours() ? envoyer({ t: 'annuler-accepte', coups }) : window.alert('Trop tard : la partie a continué.'));
      confirmer(question, accepter, 'Accepter', { texte: 'Refuser', titre: 'La partie continue', surRefus: () => envoyer({ t: 'annuler-refuse', coups }) }, { confirmerVert: true, boutonObligatoire: true });
    } else if (t === 'annuler-accepte') {
      attendreSaReponse(null);
      const lesMiens = temps();
      envoyer({ t: 'annuler-fait', coups, temps: lesMiens });
      retirer(nombreDeCoupsAReprendre(arbre(), camp), lesMiens);
    } else if (t === 'annuler-fait') {
      retirer(nombreDeCoupsAReprendre(arbre(), couleurAdverse(camp)), lesTemps);
    } else if (t === 'annuler-refuse') {
      attendreSaReponse(null);
      window.alert(`${nomDeLAutre()} refuse d'annuler le coup.`);
    }
  }

  return { demander, possible: () => enCours() && nombreDeCoupsAReprendre(arbre(), camp) > 0, recevoir: recevoirUnMessage };
}
