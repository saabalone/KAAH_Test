// KAIGA dans un worker (phase 37) : le C++ compile en WebAssembly (solveur/kaiga.js, fonction codeDeKaiga) calcule sur
// un fil a part — le plateau, les pendules et les clics ne se figent jamais. Meme mecanique que KAI++ (interface/kai-plus.js) :
// worker cree a partir d'un Blob (un Worker('...js') est refuse en double-clic, file://), a la premiere demande, puis garde ;
// l'interrompre l'arrete net, et un worker neuf prend la demande suivante.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : codeDeKaiga vient de solveur/kaiga.js, charge avant celui-ci.

const CODE_DU_WORKER_KAIGA = `
  const kaiga = (${codeDeKaiga.toString()})();
  self.onmessage = ({ data: d }) => {
    let texte;
    // Chaque profondeur finie, en cours de route : le cadre de reflexion la montre.
    kaiga.surProgres((progres) => self.postMessage({ numero: d.numero, type: 'progres', texte: progres }));
    try {
      kaiga.poids(d.poids ?? '');
      // Les termes de l'evaluation de chaque position (le Graphique des groupes), ou la recherche d'un coup.
      if (d.termes) texte = kaiga.termes(d.positions, d.joueurNoir ? 1 : 0);
      else {
        kaiga.historique(d.historique ?? '');
        texte = kaiga.chercher(d.position, d.joueurNoir ? 1 : 0, d.coupsRestants, d.profondeur, d.dureeMs, d.avantLeTour ?? '', d.margeHasard ?? 0, d.graine ?? 0);
      }
    } catch (erreur) {
      texte = 'ERREUR ' + erreur;
    }
    self.postMessage({ numero: d.numero, type: 'fin', texte });
  };
`;

// demande.poids : ses poids (moteur/kaiga.js, texteDesPoidsKaiga ; vide : ceux par defaut).
// Renvoie { chercher(demande, surProgres) -> Promise<texte>, interrompre() } ; surProgres(texte) a chaque profondeur finie (meme
// texte que la reponse). `demande` : { position, joueurNoir, coupsRestants (ses
// coups dans son demi-tour), profondeur (moteur/kaiga.js, profondeurDeKaiga), dureeMs, historique (les positions de la
// partie jusqu'ici, une par ligne : la nulle par repetition), avantLeTour (a son 2e coup du tour, la position d'avant le
// tour, qu'il ne redonne jamais ; vide sinon), margeHasard et graine (le hasard, moteur/hasard.js ; 0 : sans) }. La reponse se lit avec
// lireReponseKaiga (moteur/kaiga.js) ; « ERREUR ... » si le worker ne peut pas demarrer ou a ete interrompu.
function creerKaiga() {
  let worker = null;
  let enCours = null; // { numero, resoudre, surProgres }
  let prochainNumero = 1;

  function finir(texte) {
    const demande = enCours;
    enCours = null;
    demande?.resoudre(texte);
  }

  function obtenirWorker() {
    if (worker) return worker;
    const url = URL.createObjectURL(new Blob([CODE_DU_WORKER_KAIGA], { type: 'text/javascript' }));
    worker = new Worker(url);
    URL.revokeObjectURL(url);
    worker.onmessage = ({ data }) => {
      if (!enCours || data.numero !== enCours.numero) return;
      if (data.type === 'progres') enCours.surProgres?.(data.texte);
      else finir(data.texte);
    };
    worker.onerror = (evenement) => {
      evenement.preventDefault();
      interrompre();
    };
    return worker;
  }

  function chercher(demande, surProgres) {
    return new Promise((resoudre) => {
      enCours = { numero: prochainNumero++, resoudre, surProgres };
      try {
        obtenirWorker().postMessage({ ...demande, numero: enCours.numero });
      } catch {
        finir('ERREUR KAIGA indisponible');
      }
    });
  }

  function interrompre() {
    worker?.terminate();
    worker = null;
    finir('ERREUR interrompu');
  }

  // Les termes de l'evaluation (moteur/kaiga.js, lireTermesKaiga) de `positions` (une par ligne), pour Noir ou Blanc, avec `poids`
  // (texteDesPoidsKaiga) : le Graphique des groupes au Grand Abalone (interface/graphique-groupes.js).
  const termes = ({ positions, joueurNoir, poids }) => chercher({ termes: true, positions, joueurNoir, poids });

  return { chercher, termes, interrompre };
}
