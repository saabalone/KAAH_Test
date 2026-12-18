// INVERSER LES CAMPS en direct (saab, 2026-12-15 : « oui ajoute le btn ») : propose a l'autre joueur, fait sur les deux appareils s'il
// accepte. En trois messages, comme Annuler (interface/direct-annulation.js) : un coup joue entre-temps l'oublie. Chaque appareil
// rouvre alors sa partie, la liaison restant ouverte (laPageDeLaPartieSuivante, interface/direct-liaison.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : aucune dependance.

// `inversions` : combien cette partie en a deja eu. `lecture` : { envoyer(message), nomDeLAutre(), confirmer(...), estRelie(),
// nombreDeCoups(), enCours(), inverserIci(), attendreSaReponse(texte ou null) }.
function demarrerLInversionEnDirect(inversions, { envoyer, nomDeLAutre, confirmer, estRelie, nombreDeCoups, enCours, inverserIci, attendreSaReponse }) {
  let lAutreSaitInverser = false; // un KAAH plus ancien (v89) ne repondrait jamais

  function demander() {
    if (!estRelie()) return window.alert('Il faut être relié à l’autre joueur pour inverser les camps.');
    if (!lAutreSaitInverser) return window.alert(`${nomDeLAutre()} doit d’abord mettre KAAH à jour pour pouvoir inverser les camps.`);
    envoyer({ t: 'inverser', coups: nombreDeCoups() });
    attendreSaReponse(`Inversion des camps proposée à ${nomDeLAutre()} : attendez sa réponse`);
  }

  function recevoir({ t, coups }) {
    if (t === 'inverser-refuse') {
      attendreSaReponse(null);
      return window.alert(`${nomDeLAutre()} refuse d’inverser les camps.`);
    }
    const inchangee = () => coups === nombreDeCoups() && enCours();
    if (!inchangee()) return;
    if (t === 'inverser') {
      const accepter = () => (inchangee() ? envoyer({ t: 'inverser-accepte', coups }) : window.alert('Trop tard : la partie a continué.'));
      confirmer(`${nomDeLAutre()} propose d’inverser les camps : chacun prend les billes de l’autre, avec son nom et son temps. Accepter ?`, accepter, 'Accepter', { texte: 'Refuser', titre: 'La partie continue', surRefus: () => envoyer({ t: 'inverser-refuse', coups }) }, { confirmerVert: true, boutonObligatoire: true });
    } else if (t === 'inverser-accepte') {
      envoyer({ t: 'inverser-fait', coups });
      inverserIci();
    } else if (t === 'inverser-fait') {
      inverserIci();
    }
  }

  // A la (re)connexion, `siennes` : celles de l'autre. Vrai si les deux n'en sont pas au meme point (une coupure au mauvais moment) :
  // celui qui en a le moins rattrape l'autre, puis revient se presenter.
  function rattraper(siennes, envoyerMonEtat) {
    if (!Number.isInteger(siennes)) return false;
    lAutreSaitInverser = true;
    if (siennes > inversions) inverserIci();
    else if (siennes < inversions) envoyerMonEtat();
    return siennes !== inversions;
  }

  return { demander, recevoir, rattraper };
}
