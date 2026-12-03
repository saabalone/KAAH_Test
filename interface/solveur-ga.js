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
      reponse = solveur.verifier(d.position, d.noirGagne ? 1 : 0, d.tours, d.limiteSecondes);
    } catch (erreur) {
      reponse = 'ERREUR ' + erreur;
    }
    self.postMessage({ numero: d.numero, reponse });
  };
`;

// Renvoie { verifier, arreter }. verifier({ position, noirGagne, tours, limiteSecondes }) -> Promise<{ verdict ('valide' | 'invalide'
// | 'indetermine' | 'erreur'), solutions (les premiers tours gagnants de Noir, chacun « position|position », seulement s'il gagne) }> :
// « le gagnant ejecte ses 10 billes en `tours` tours », Noir au trait avec ses 2 coups (solveur/solveur-ga.cpp, ga_verifier ; 0 s :
// sans limite). Les demandes passent une par une, dans l'ordre.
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

  function verifier({ position, noirGagne, tours, limiteSecondes = 0 }) {
    return new Promise((resoudre) => {
      const numero = prochainNumero++;
      enAttente.set(numero, resoudre);
      try {
        obtenirWorker().postMessage({ numero, position, noirGagne, tours, limiteSecondes });
      } catch {
        enAttente.delete(numero);
        resoudre('ERREUR SOLVEUR_GA_INDISPONIBLE');
      }
    }).then(lireReponseSolveurGa);
  }

  function arreter() {
    worker?.terminate();
    worker = null;
    toutAbandonner('ARRETE');
  }

  return { verifier, arreter };
}

// « VALID <positions> <secondes> [<solutions>] », « INVALID ... », « INDETERMINE ... » ou « ERREUR ... ».
const VERDICTS_DU_SOLVEUR_GA = { VALID: 'valide', INVALID: 'invalide', INDETERMINE: 'indetermine' };
function lireReponseSolveurGa(texte) {
  const [mot, , , solutions = ''] = String(texte).trim().split(' ');
  return { verdict: VERDICTS_DU_SOLVEUR_GA[mot] ?? 'erreur', solutions: solutions ? solutions.split('|') : [] };
}
