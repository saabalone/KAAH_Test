// Les conseils des MACHINES DES CEINTURES : ce que joueraient celles qui ont un livre (donnees/kaa-livre-niveaux.js), quand Conseils ne
// connait aucune partie pour la position (saab, 2026-12-30 : « Aucune suggestion pour cette position., pourquoi ? », puis « ajoute »).
// Seulement des coups deja cherches : rien n'est calcule ici.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : etatCourant, positionsDepuisLaRacine (moteur), formeDuPlateau, FORME_ABALONE
// (moteur/plateau.js), dansLOuverture, empreinteDeLaReflexion, conseilsDesMachines, NIVEAU_MIN_DE_LA_MEMOIRE (moteur/memoire-
// ouvertures.js), reglageDeLaPhase, phasesPourKaiPlus (moteur/ia-phase.js), ceinturesDAbalone (interface/choix-niveau-ceinture.js),
// CEINTURES (moteur/entrainement.js), machineDUnGrade (interface/entrainement-machines.js), coupDejaCherche
// (interface/ouvertures-retenues.js), a l'usage.

function conseilsDesMachinesDesCeintures(arbre) {
  if (formeDuPlateau() !== FORME_ABALONE) return []; // KAI++ ne joue que la
  const historique = positionsDepuisLaRacine(arbre, arbre.chemin);
  if (!dansLOuverture(historique)) return [];
  const etat = etatCourant(arbre);
  const demiCoups = historique.length - 1;
  const trouves = ceinturesDAbalone().flatMap((grade, rang) => {
    const { dan } = CEINTURES[rang];
    // Avec du hasard, elle ne joue pas toujours le meme coup : pas de livre. Les ceintures sans Dan en ont.
    if (!dan || grade.niveau < NIVEAU_MIN_DE_LA_MEMOIRE || grade.ia.hasard) return [];
    const machine = machineDUnGrade(grade);
    const empreinte = empreinteDeLaReflexion(machine, reglageDeLaPhase(machine, etat, demiCoups), phasesPourKaiPlus(machine, etat, demiCoups));
    const trouve = coupDejaCherche(empreinte, historique.at(-1), etat.joueurAuTrait);
    return trouve ? [{ texte: trouve.texte, dan, machine: `KAI++${grade.niveau} El${grade.ia.elagage}` }] : [];
  });
  return conseilsDesMachines(etat, trouves);
}
