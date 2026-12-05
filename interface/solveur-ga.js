// Le solveur du GRAND ABALONE dans un worker (phase 37 ; saab, 2026-12-02 : « Il faut faire tout GA comme Abalone ») : celui des
// PZL GA, comme le solveur de saab pour Abalone (interface/solveur.js). Le C++ (solveur/solveur-ga.cpp) compile en WebAssembly
// (solveur/kaa-solveur-ga.js, fonction codeDuSolveurGa) calcule sur un fil a part : rien ne se fige. Worker cree d'un Blob (un
// Worker('...js') est refuse en double-clic, file://), a la premiere demande, puis garde.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : codeDuSolveurGa vient de solveur/kaa-solveur-ga.js, charge avant celui-ci.

const CODE_DU_WORKER_SOLVEUR_GA = `
  const solveur = (${codeDuSolveurGa.toString()})();
  self.onmessage = ({ data: d }) => {
    let reponse;
    try {
      reponse = d.commande === 'jouer'
        ? solveur.jouer(d.position, d.noirGagne ? 1 : 0, d.traitAuGagnant ? 1 : 0, d.coupsRestants, d.tours, d.limiteSecondes)
        : solveur.verifier(d.position, d.noirGagne ? 1 : 0, d.tours, d.limiteSecondes);
    } catch (erreur) {
      reponse = 'ERREUR ' + erreur;
    }
    self.postMessage({ numero: d.numero, reponse });
  };
`;

// Renvoie { verifier, jouer, arreter }. verifier({ position, noirGagne, tours, limiteSecondes }) -> Promise<{ verdict ('valide' | 'invalide'
// | 'indetermine' | 'erreur'), solutions (tous les premiers tours gagnants de Noir, chacun « position>position », seulement s'il gagne), distinctes (une par solution, au nombre de billes et a
// l'ordre des 2 coups pres), nombreDeSolutions }> :
// « le gagnant ejecte ses 10 billes en `tours` tours », Noir au trait avec ses 2 coups (solveur/solveur-ga.cpp, ga_verifier ; 0 s :
// sans limite). jouer({ position, noirGagne, traitAuGagnant, coupsRestants, tours, limiteSecondes }) -> Promise<{ position (apres son
// coup, ou null) }> (ga_jouer). Les demandes passent une par une, dans l'ordre.
function creerSolveurGa() {
  let worker = null;
  let prochainNumero = 1;
  const enAttente = new Map();

  function toutAbandonner(message) {
    for (const resoudre of enAttente.values()) resoudre(`ERREUR ${message}`);
    enAttente.clear();
  }

  function obtenirWorker() {
    if (worker) return worker;
    const url = URL.createObjectURL(new Blob([CODE_DU_WORKER_SOLVEUR_GA], { type: 'text/javascript' }));
    worker = new Worker(url);
    URL.revokeObjectURL(url);
    worker.onmessage = ({ data }) => {
      enAttente.get(data.numero)?.(data.reponse);
      enAttente.delete(data.numero);
    };
    worker.onerror = (evenement) => {
      evenement.preventDefault();
      toutAbandonner('SOLVEUR_GA_INDISPONIBLE');
    };
    return worker;
  }

  function demander(commande, question) {
    return new Promise((resoudre) => {
      const numero = prochainNumero++;
      enAttente.set(numero, resoudre);
      try {
        obtenirWorker().postMessage({ numero, commande, limiteSecondes: 0, ...question });
      } catch {
        enAttente.delete(numero);
        resoudre('ERREUR SOLVEUR_GA_INDISPONIBLE');
      }
    });
  }
  const verifier = (question) => demander('verifier', question).then(lireReponseSolveurGa);
  const jouer = (question) => demander('jouer', question).then(lireCoupDuSolveurGa);

  function arreter() {
    worker?.terminate();
    worker = null;
    toutAbandonner('ARRETE');
  }

  return { verifier, jouer, arreter };
}

// « VALID <positions> <secondes> [<solutions> <solutions distinctes>] », « INVALID ... », « INDETERMINE ... » ou « ERREUR ... ».
const VERDICTS_DU_SOLVEUR_GA = { VALID: 'valide', INVALID: 'invalide', INDETERMINE: 'indetermine' };
function lireReponseSolveurGa(texte) {
  const [mot, , , solutions = '', distinctes = ''] = String(texte).trim().split(' ');
  const liste = (tours) => (tours ? tours.split('|') : []);
  return { verdict: VERDICTS_DU_SOLVEUR_GA[mot] ?? 'erreur', solutions: liste(solutions), distinctes: liste(distinctes), nombreDeSolutions: liste(distinctes).length };
}

// « GAGNE <tours> <positions> <secondes> <position apres le coup> », de meme « TIENT » et « PERD » ; « RIEN », « INDETERMINE » et
// « ERREUR ... » n'ont pas de position.
const VERDICTS_AVEC_UN_COUP_GA = ['GAGNE', 'TIENT', 'PERD'];
function lireCoupDuSolveurGa(texte) {
  const [mot, , , , position = null] = String(texte).trim().split(' ');
  return { position: VERDICTS_AVEC_UN_COUP_GA.includes(mot) ? position : null };
}
