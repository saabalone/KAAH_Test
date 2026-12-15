// La MISE EN VEILLE d'une partie a distance (saab, 2026-12-15 : « on pourrait couper au bout d'un certain tps si l'autre n'est tjs
// pas là, qd il voudra il envoie un message WhatsApp ... délai réglable (5mn défaut) avec affichage du décompte ») : tant que l'autre
// est absent, KAAH redemande au relais toutes les 3 secondes s'il est revenu. Au bout du delai, il arrete : plus de reseau ni de
// batterie depenses pour rien. La partie reste gardee ; on la reprend en touchant le cadre du haut, ou en la rouvrant.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : aucune dependance.

const CLE_DE_LA_VEILLE_DU_DIRECT = 'kaah-direct-veille-minutes';
const MINUTES_AVANT_LA_VEILLE_PAR_DEFAUT = 5;
const JAMAIS_EN_VEILLE = 0;
const MILLISECONDES_PAR_MINUTE_DE_VEILLE = 60000;
// Apres une veille, toucher Reprendre « pour voir » : s'il n'est toujours pas la, KAAH se rendort vite (saab, 2026-12-15 : « on
// pourrait passer en veille forcée si on essaie et qu'il n'est pas là »).
const ESSAI_APRES_LA_VEILLE_MS = 30000;
const DELAI_DU_DECOMPTE_MS = 1000;
const SECONDES_PAR_MINUTE_DE_VEILLE = 60;

// Les minutes choisies sur cet appareil (la liste de la boite « Partie en direct ») ; 0 : jamais.
function minutesAvantLaVeille() {
  const lu = localStorage.getItem(CLE_DE_LA_VEILLE_DU_DIRECT);
  return lu === null || !Number.isInteger(Number(lu)) ? MINUTES_AVANT_LA_VEILLE_PAR_DEFAUT : Number(lu);
}

// « 4:05 » : ce qui reste avant la veille.
const texteDuDecompte = (millisecondes) => {
  const secondes = Math.ceil(millisecondes / DELAI_DU_DECOMPTE_MS);
  return `${Math.floor(secondes / SECONDES_PAR_MINUTE_DE_VEILLE)}:${String(secondes % SECONDES_PAR_MINUTE_DE_VEILLE).padStart(2, '0')}`;
};

// `liste` : le <select> du delai. `surDecompte(reste)` : a chaque seconde, les millisecondes restantes, ou null quand le decompte
// s'arrete ; `endormir()` : le delai est passe. Renvoie { absent() (l'autre n'est pas la : le decompte part, s'il ne tourne pas
// deja), present(retrouve) (plus de decompte : `retrouve`, il est revenu ; sinon la liaison est fermee autrement) }.
function demarrerLaMiseEnVeille(liste, { surDecompte, endormir }) {
  liste.value = String(minutesAvantLaVeille());
  liste.addEventListener('change', () => localStorage.setItem(CLE_DE_LA_VEILLE_DU_DIRECT, liste.value));
  let fin = null;
  let minuterie = null;
  let dejaEndormie = false; // depuis la derniere fois qu'il etait la

  function arreter() {
    clearInterval(minuterie);
    const tournait = fin !== null;
    fin = minuterie = null;
    if (tournait) surDecompte(null);
  }
  function tic() {
    const reste = fin - Date.now();
    if (reste > 0) return surDecompte(reste);
    arreter();
    dejaEndormie = true;
    endormir();
  }
  return {
    absent() {
      const minutes = minutesAvantLaVeille();
      if (fin !== null || minutes === JAMAIS_EN_VEILLE) return;
      fin = Date.now() + (dejaEndormie ? ESSAI_APRES_LA_VEILLE_MS : minutes * MILLISECONDES_PAR_MINUTE_DE_VEILLE);
      minuterie = setInterval(tic, DELAI_DU_DECOMPTE_MS);
      tic();
    },
    present(retrouve) {
      if (retrouve) dejaEndormie = false;
      arreter();
    },
  };
}
