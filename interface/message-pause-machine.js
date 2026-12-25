// Le message de la PAUSE DE LA MACHINE (interface/ia.js), en Entrainement et en Ceinture (saab, 2026-12-25 : « mets un message pour
// savoir ce qu'on doit faire, on peut aussi ajouter de toucher la pendule de l'IA pour le mettre en pause ») : sous le plateau, ce
// que fait la machine et quoi toucher.
//
// Hors Entrainement et Ceinture, si la case de Pendule est cochee (saab, 2026-12-25 : « On pourrait le faire même hors ceintures si on
// veut »), et elle l'est au depart (« on coche par défaut 30s ») ; decochee, la pendule de la machine met la partie en pause. Le temps
// se regle a cote, pour les ceintures aussi. Gardes par l'appareil.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

// Au-dela, son coup attend tout seul : le joueur s'est peut-etre eloigne, et son temps ne doit pas partir sans lui (saab : « oui 30s »).
const PAUSE_DE_L_IA_PAR_DEFAUT_S = 30;
// Un peu avant le temps choisi : a la plupart des grades la machine a 30 s au plus, un coup qui les prend toutes doit attendre.
const AVANCE_DE_LA_PAUSE_S = 2;
// Avant, elle repond d'habitude : un message a chaque coup clignoterait.
const MESSAGE_DE_LA_PAUSE_APRES_S = 5;

const CLE_PAUSE_DE_L_IA = 'kaah-pause-de-l-ia';
const CLE_TEMPS_DE_LA_PAUSE = 'kaah-pause-de-l-ia-secondes';
let pauseDeLIAVoulue = true;
let tempsDeLaPauseS = PAUSE_DE_L_IA_PAR_DEFAUT_S;
try {
  pauseDeLIAVoulue = window.localStorage.getItem(CLE_PAUSE_DE_L_IA) !== 'non';
  tempsDeLaPauseS = Number(window.localStorage.getItem(CLE_TEMPS_DE_LA_PAUSE)) || PAUSE_DE_L_IA_PAR_DEFAUT_S;
} catch {
  // Stockage refuse : les valeurs de depart.
}
const pauseDeLaMachineApresS = () => tempsDeLaPauseS - AVANCE_DE_LA_PAUSE_S;

function retenirLaPause(cle, valeur) {
  try {
    window.localStorage.setItem(cle, valeur);
  } catch {
    // Stockage refuse : le choix ne vaut que jusqu'a la fermeture.
  }
}

// `caseCochee`, `champ` : la case et ses secondes (index.html, boite Pendule). Une valeur illisible ou hors bornes est ramenee dedans.
function brancherLaPauseDeLIA(caseCochee, champ) {
  caseCochee.checked = pauseDeLIAVoulue;
  champ.value = tempsDeLaPauseS;
  caseCochee.addEventListener('change', () => {
    pauseDeLIAVoulue = caseCochee.checked;
    retenirLaPause(CLE_PAUSE_DE_L_IA, pauseDeLIAVoulue ? 'oui' : 'non');
  });
  champ.addEventListener('change', () => {
    const voulu = Math.round(Number(champ.value)) || PAUSE_DE_L_IA_PAR_DEFAUT_S;
    tempsDeLaPauseS = Math.min(Number(champ.max), Math.max(Number(champ.min), voulu));
    champ.value = tempsDeLaPauseS;
    retenirLaPause(CLE_TEMPS_DE_LA_PAUSE, String(tempsDeLaPauseS));
  });
}

const MESSAGES_DE_LA_PAUSE = {
  possible: ["L'IA réfléchit.", 'Touchez sa pendule pour la mettre en pause : elle cherche, mais ne joue pas.'],
  demandee: ["L'IA est en pause : elle cherche, mais ne jouera pas sans vous.", 'Touchez sa pendule orange pour annuler la pause.'],
  solveur: ['Le solveur cherche la bonne réponse du PZL. Le temps est arrêté.', 'Attendez : toutes les 10 minutes, KAAH demande s’il faut continuer.'],
  question: ["Le solveur n'a pas encore trouvé. Il continue pendant cette question ; le temps est arrêté.", "Si vous l'arrêtez, l'IA joue à son niveau : sa réponse peut être moins bonne."],
  trouve: ["L'IA a trouvé son coup. Le temps est arrêté.", 'Touchez sa pendule verte pour jouer son coup et reprendre.'],
};

// `etape` : une cle de MESSAGES_DE_LA_PAUSE, ou null (rien a dire). Appelee 4 fois par seconde : n'ecrit que si elle change.
// `boutons` : [{ texte, titre, vert, action }...], sous le message.
function montrerLaPauseDeLaMachine(element, etape, boutons = []) {
  if (!element || (element.dataset.etape ?? null) === etape) return;
  element.hidden = etape === null;
  if (etape === null) {
    delete element.dataset.etape;
    return;
  }
  element.dataset.etape = etape;
  element.replaceChildren(
    ...MESSAGES_DE_LA_PAUSE[etape].map((texte) => Object.assign(document.createElement('div'), { textContent: texte })),
    ...boutons.map(({ texte, titre, vert, action }) => {
      const bouton = Object.assign(document.createElement('button'), { type: 'button', textContent: texte, title: titre, className: 'bouton-dialogue' });
      bouton.classList.toggle('bouton-a-faire', Boolean(vert)); // vert : sans danger
      bouton.addEventListener('click', action);
      return bouton;
    })
  );
}
