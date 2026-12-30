// LA REPRISE d'une longue reflexion de KAI++ (saab, 2026-12-27 : « que se passe t il si panne de batterie ? Il faudrait plutôt que si
// l'appareil se met en pause ou autre, qu'il reprenne sa réflexion qd il se rallume ») : une machine de ceinture sans limite peut
// chercher des dizaines de minutes sur un telephone, et la page fermee entre-temps repartait de zero. L'avancement
// (solveur/kai-plus.cpp, decrire_la_reprise), un par premier coup cherche, est garde dans l'appareil ; la meme question, posee par la
// partie rouverte, continue la-dessus. En veille, rien a faire : la page gelee continue d'elle-meme.
//
// Un seul avancement a la fois. Il reste apres la recherche, jusqu'a la suivante : son coup trouve attend peut-etre le clic du joueur
// (interface/ia.js, la pause), et la page rouverte le retrouve aussitot.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : VERSION_KAAH_TEST, SUFFIXE_VERSION_KAAH_TEST (version.js),
// REFLEXION_SANS_LIMITE_EN_RECHERCHE_S (moteur/ia.js) viennent de fichiers charges avant celui-ci.

const CLE_REPRISE_DE_LA_REFLEXION = 'kaah-reprise-reflexion';

// Tout ce qui change la reponse, sauf la graine : celle du depart est gardee avec l'avancement. La version de KAAH aussi : une autre
// machine ne finirait pas la meme recherche.
const questionDeLaReflexion = ({ position, joueurNoir, profondeur, poids, version, historique, elagage, margeHasard }) =>
  JSON.stringify([VERSION_KAAH_TEST, SUFFIXE_VERSION_KAAH_TEST, position, joueurNoir, profondeur, poids, version, historique, elagage, margeHasard]);

// { graine, avancement }, ou null : rien de garde pour cette question.
function lireLaRepriseDeLaReflexion(demande) {
  try {
    const garde = JSON.parse(window.localStorage.getItem(CLE_REPRISE_DE_LA_REFLEXION));
    return garde?.question === questionDeLaReflexion(demande) ? garde : null;
  } catch {
    return null;
  }
}

function garderLaRepriseDeLaReflexion(demande, avancement) {
  try {
    window.localStorage.setItem(CLE_REPRISE_DE_LA_REFLEXION, JSON.stringify({ question: questionDeLaReflexion(demande), graine: demande.graine, avancement }));
  } catch {
    // Stockage refuse ou plein : interrompue, elle repartira de zero.
  }
}

// La demande telle que KAI++ la cherche : continuee si elle a ete interrompue, et qui garde son avancement. Seulement une partie, et
// une machine sans limite : avec une limite, son temps est deja passe.
function demandeQuiReprend(demande, genre) {
  if (genre !== 'jeu' || demande.dureeMs < REFLEXION_SANS_LIMITE_EN_RECHERCHE_S * MILLISECONDES_PAR_SECONDE) return { demande };
  const garde = lireLaRepriseDeLaReflexion(demande);
  const reprise = garde ? { ...demande, graine: garde.graine, reprise: garde.avancement } : demande;
  return { demande: reprise, surReprise: (avancement) => garderLaRepriseDeLaReflexion(reprise, avancement) };
}
