// Les AIDES d'une partie en direct (saab, 2026-12-14 : « en partie libre on y a droit mais il faut que l'adversaire le voit comme qd
// on est sur le même plateau, par ex. si un joueur utilise l'IA l'adversaire le saura ») : permises en partie libre, jamais en
// Tournoi, et chacune se voit chez l'autre joueur — annoncee quand elle s'ouvre, puis ecrite dans le cadre du haut jusqu'a la fin de
// la partie. Le nom du joueur part aussi : une machine mise a sa place porte le sien.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : aucune dependance.

const AIDES_DU_DIRECT = {
  conseils: 'Conseils',
  menaces: 'Menaces',
  solveur: 'Solveur',
  machine: 'Machine',
  suggestion: 'Suggestion de la machine',
  essai: 'Essai sur la position',
};
const DELAI_ENTRE_DEUX_REGARDS_MS = 500;
// « Conseils, Menaces », un morceau par aide : chacun se traduit seul (interface/langue.js).
const nomsDesAides = (cles) =>
  cles.flatMap((cle, rang) => [...(rang ? [', '] : []), Object.assign(document.createElement('span'), { textContent: AIDES_DU_DIRECT[cle] })]);

// `aidesOuvertes()` : les cles de celles ouvertes ici ; `monNom()` ; `permises()` : partie libre, en cours ; `estRelie()` ;
// `annoncer(recu, cles)` : le dire (interface/direct-chat.js) ; `surLesAides(cles, nom)` : celles de l'autre, ou son nom, ont change.
function demarrerLesAidesEnDirect({ envoyer, estRelie, permises, aidesOuvertes, monNom, annoncer, surLesAides }) {
  const miennes = new Set();
  let siennes = [];
  let nomEnvoye = null;
  let lAutreLesVoit = false; // un KAAH plus ancien (v85) ne saurait pas le dire : elles restent alors bloquees

  const permisesIci = () => permises() && lAutreLesVoit;
  // Ce que l'autre recoit a chaque connexion, et des que cela change.
  const monEtat = () => ({ aides: [...miennes], nom: monNom() });
  function envoyerMonEtat() {
    nomEnvoye = monNom();
    envoyer({ t: 'aides', ...monEtat() });
  }
  function noter(cles) {
    const nouvelles = permisesIci() ? cles.filter((cle) => !miennes.has(cle)) : [];
    nouvelles.forEach((cle) => miennes.add(cle));
    if (nouvelles.length) annoncer(false, nouvelles);
    if (estRelie() && (nouvelles.length || monNom() !== nomEnvoye)) envoyerMonEtat();
  }
  function actualiserLesBoutons() {
    document.body.classList.toggle('direct-sans-aides', document.body.classList.contains('mode-direct') && !permisesIci());
  }

  return {
    demarrer: () => setInterval(() => noter(aidesOuvertes()), DELAI_ENTRE_DEUX_REGARDS_MS),
    // Une aide qui ne reste pas ouverte : un coup demande a la machine.
    signaler: (cle) => noter([cle]),
    actualiserLesBoutons,
    monEtat,
    recevoir({ aides, nom }) {
      if (!Array.isArray(aides)) return; // v85 et avant
      lAutreLesVoit = true;
      actualiserLesBoutons();
      const connues = aides.filter((cle) => Object.hasOwn(AIDES_DU_DIRECT, cle));
      const nouvelles = connues.filter((cle) => !siennes.includes(cle));
      siennes = [...siennes, ...nouvelles];
      surLesAides(siennes, nom); // son nom d'abord : l'annonce le porte
      if (nouvelles.length) annoncer(true, nouvelles);
    },
    siennes: () => siennes,
  };
}
