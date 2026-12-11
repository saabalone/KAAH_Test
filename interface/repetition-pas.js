// Garder le doigt sur − ou + (saab, 2026-12-11 : « il faut faire un clic par unité, donc ça va jusqu'à 10 mais ensuite
// si des champs sont > ça devient pénible ») : apres un court appui, le bouton se repete tout seul, de plus en plus vite,
// jusqu'au relachement. Pour tous les − et + de KAAH (.bouton-pas), sans toucher a leurs propres reactions au clic : la
// repetition « clique » pour eux. Le clic que le navigateur ajoute au relachement est alors ignore.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

const DELAI_AVANT_REPETITION = 400; // millisecondes : un toucher bref reste un seul pas
const INTERVALLE_DE_REPETITION = 120;
const INTERVALLE_RAPIDE = 40;
const PAS_AVANT_ACCELERATION = 8;

function demarrerLaRepetitionDesPas() {
  let minuterie = null;
  let repetitions = 0;
  let ignorerLeProchainClic = false;
  let point = null;

  // Le bouton sous le doigt, retrouve a chaque pas : certaines fenetres (le tournoi) redessinent leurs − et + a chaque
  // changement, l'ancien bouton n'existe alors plus.
  const boutonSousLeDoigt = () => document.elementFromPoint(point.x, point.y)?.closest('.bouton-pas');

  const arreter = () => {
    window.clearTimeout(minuterie);
    minuterie = null;
    if (repetitions > 0) ignorerLeProchainClic = true;
    repetitions = 0;
  };

  const repeter = () => {
    const bouton = boutonSousLeDoigt();
    if (!bouton || bouton.disabled) return arreter();
    bouton.click();
    repetitions += 1;
    minuterie = window.setTimeout(repeter, repetitions < PAS_AVANT_ACCELERATION ? INTERVALLE_DE_REPETITION : INTERVALLE_RAPIDE);
  };

  document.addEventListener('pointerdown', (evenement) => {
    if (!evenement.target.closest('.bouton-pas') || evenement.button !== 0) return;
    ignorerLeProchainClic = false;
    point = { x: evenement.clientX, y: evenement.clientY };
    window.clearTimeout(minuterie);
    minuterie = window.setTimeout(repeter, DELAI_AVANT_REPETITION);
  });
  for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, arreter);
  document.addEventListener('pointermove', (evenement) => {
    if (minuterie && point && Math.hypot(evenement.clientX - point.x, evenement.clientY - point.y) > 20) arreter();
  });
  // Le clic du relachement, apres une repetition : deja compte.
  document.addEventListener(
    'click',
    (evenement) => {
      if (!ignorerLeProchainClic || !evenement.isTrusted) return;
      ignorerLeProchainClic = false;
      if (evenement.target.closest('.bouton-pas')) {
        evenement.stopImmediatePropagation();
        evenement.preventDefault();
      }
    },
    true
  );
  // Un appui long ne doit pas ouvrir le menu du navigateur ni selectionner le texte.
  document.addEventListener('contextmenu', (evenement) => {
    if (evenement.target.closest('.bouton-pas')) evenement.preventDefault();
  });
}
