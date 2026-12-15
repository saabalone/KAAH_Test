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
// le titre, puis les petites lignes. `nom` : l'autre joueur ; `place` : la mienne dans la salle du relais, ou undefined sans relais.
// A distance, ce que l'autre doit faire (saab : « il faudrait aussi montrer ça sur la partie ») : 'a' a envoye le lien, 'b' l'a recu.
// Des lignes courtes : l'hexagone est etroit en bas.
const gestesDuRetour = (place) => ['rouvrir cette partie', ...(place === 'a' ? ['ou toucher le lien reçu'] : [])];
// `minutes` : avant la veille (interface/direct-mise-en-veille.js), ou null.
const ligneDeLaVeille = (minutes) => (minutes ? [`Veille dans ${minutes} min`] : []);
const PAUSES_DU_DIRECT = {
  attente: (nom, _, place, minutes) => ['En attente', [nom, 'Sur son appareil :', ...gestesDuRetour(place), 'Envoyez-lui un message', ...ligneDeLaVeille(minutes)]],
  silence: (nom, sansReseau, place, minutes) => ['Coupure', [sansReseau ? 'Vous n’avez plus de réseau' : `${nom} ne répond plus`, 'Ça peut revenir tout seul', ...(place && !sansReseau ? ['Sinon, sur son appareil :', ...gestesDuRetour(place)] : []), ...ligneDeLaVeille(minutes)]],
  veille: (nom) => ['En veille', [`${nom} n’est pas revenu`, 'KAAH ne l’attend plus', 'Prévenez-le par un message', 'hors KAAH, puis touchez', 'le cadre en haut']],
  coupe: () => ['Coupure', ['La liaison est perdue', 'Touchez ici pour reprendre']],
  deconnecte: () => ['Déconnecté', ['Touchez ici pour reprendre']],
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
