// Les COUPURES d'une partie en direct (saab, 2026-12-14 : « Penser à alerter des coupures d'internet ») : le navigateur ne les dit
// qu'apres une demi-minute, pendant laquelle les pendules tourneraient pour rien. Chaque appareil envoie donc un signe de vie, et
// s'inquiete des que ceux de l'autre manquent (interface/direct-liaison.js ; ce qu'on en fait : interface/direct.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : aucune dependance.

const DELAI_ENTRE_DEUX_SIGNES_MS = 2000;
const SILENCE_INQUIETANT_MS = 6000; // trois signes manques
const SIGNE_DE_VIE = 'signe';
const MILLISECONDES_PAR_SECONDE_DE_VEILLE = 1000;

// Ce qu'ecrit la pause qui couvre le plateau (saab, 2026-12-14 : « il faudrait indiquer dans la Pause aussi la coupure, non? ») :
// le titre, puis les petites lignes. `nom` : l'autre joueur.
const PAUSES_DU_DIRECT = {
  silence: (nom) => ['Coupure', [navigator.onLine ? `${nom} ne répond plus` : 'Vous n’avez plus de réseau', 'Ça peut revenir tout seul']],
  coupe: () => ['Coupure', ['La liaison est perdue', 'Touchez ici pour se relier']],
  deconnecte: () => ['Déconnecté', ['Touchez ici pour se relier']],
  retour: () => ['C’est revenu', ['Touchez ici pour reprendre']],
};

// `surSilence(secondes)` : a chaque signe manque ; `surRetour()` : l'autre a reparle. Un KAAH plus ancien (v84) n'envoie pas de
// signes : on ne s'inquiete que d'un appareil qui en a deja envoye un.
function demarrerLaVeille({ envoyer, surSilence, surRetour }) {
  let dernierSigne = null;
  let enSilence = false;
  const minuterie = setInterval(() => {
    envoyer({ t: SIGNE_DE_VIE });
    const silence = dernierSigne === null ? 0 : Date.now() - dernierSigne;
    if (silence < SILENCE_INQUIETANT_MS) return;
    enSilence = true;
    surSilence(Math.round(silence / MILLISECONDES_PAR_SECONDE_DE_VEILLE));
  }, DELAI_ENTRE_DEUX_SIGNES_MS);

  return {
    // Tout message de l'autre ; vrai si ce n'etait qu'un signe de vie.
    recu(message) {
      const signe = message.t === SIGNE_DE_VIE;
      if (signe || dernierSigne !== null) dernierSigne = Date.now();
      if (enSilence) {
        enSilence = false;
        surRetour();
      }
      return signe;
    },
    arreter: () => clearInterval(minuterie),
  };
}
