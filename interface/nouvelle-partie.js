// La boite de la NOUVELLE PARTIE (saab, 2026-10-27 : « Il y a 2 boites du même nom Mode pendule, sur btn
// Nouvelle partie et Pendule. Il faut renommer celle de Nouvelle partie, et ajouter la variante active, ainsi
// que le choix Variante/Pzl, et Correspondance (comme ça on a tout en un) ; si on valide seulement on reste
// sur les mêmes réglages ») : la boite du mode de pendule (interface/pendules-mode.js), sous son nom, avec la
// position qu'on va jouer — et, depuis le bouton Nouvelle partie, Variante…, PZL… et Correspondance… pour
// en choisir une autre ; les noms tapes des joueurs (interface/choix-joueurs.js, noms) et le type de la partie
// (interface/type-de-partie.js) partent avec elle.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

const TITRE_DE_LA_BOITE_DES_PENDULES = 'Mode de pendule';
const TITRE_DE_LA_NOUVELLE_PARTIE = 'Nouvelle partie';
// La Demo montre cette boite puis la referme par dialog.close(FERMEE_PAR_LA_VISITE) (interface/demo-visite.js) : rien ne
// demarre, comme pour une autre position (`ailleurs` vaut alors 'visite').
const FERMEE_PAR_LA_VISITE = 'visite';

// `elements` : { dialogue, titre, section, variante, boutonsPosition, variantes, puzzles, correspondance, direct } ;
// `choixModePendules` : la boite (interface/pendules-mode.js) ; `choixDesJoueurs` : sa rubrique Joueurs ;
// `typeDePartie` : sa ligne Type. Renvoie { ouvrir(reglages, { variante, choixDeLaPosition, evenement }) } : une
// Promise de { ...reglages, machines, noms, evenement, ailleurs } — `ailleurs` : 'variantes', 'puzzles' ou
// 'correspondance' si l'on est parti en choisir une autre position (rien ne demarre alors ; le type tape revient
// avec elle), 'direct' pour jouer CETTE partie sur deux appareils (interface/direct.js), 'visite' si la Demo l'a
// refermee (rien ne demarre), null sinon.
function demarrerNouvellePartie(elements, choixModePendules, choixDesJoueurs, typeDePartie) {
  let ailleurs = null;
  for (const [cle, bouton] of [['variantes', elements.variantes], ['puzzles', elements.puzzles], ['correspondance', elements.correspondance], ['direct', elements.direct]]) {
    bouton.addEventListener('click', () => {
      ailleurs = cle;
      elements.dialogue.close();
    });
  }

  // `grandAbalone` : une position du Grand Abalone (phase 37) — Humain ou KAIGA, sa machine (interface/choix-joueurs.js).
  async function ouvrir(reglages, { variante, choixDeLaPosition = false, evenement = EVENEMENT_AMICAL, grandAbalone = false }) {
    ailleurs = null;
    elements.dialogue.returnValue = '';
    elements.titre.textContent = TITRE_DE_LA_NOUVELLE_PARTIE;
    elements.variante.textContent = variante;
    elements.boutonsPosition.hidden = !choixDeLaPosition;
    elements.section.hidden = false;
    typeDePartie.proposerPourUneNouvellePartie(evenement);
    const choisis = await choixModePendules.ouvrir(reglages, { avecAdversaire: true, grandAbalone });
    if (elements.dialogue.returnValue === FERMEE_PAR_LA_VISITE) ailleurs = FERMEE_PAR_LA_VISITE;
    elements.titre.textContent = TITRE_DE_LA_BOITE_DES_PENDULES;
    elements.section.hidden = true;
    const choisi = typeDePartie.lire();
    if (ailleurs && ailleurs !== 'direct' && ailleurs !== FERMEE_PAR_LA_VISITE) typeDePartie.garderPourLaPositionChoisie(choisi);
    return { ...choisis, noms: choixDesJoueurs.noms(), evenement: choisi, ailleurs };
  }

  return { ouvrir };
}
