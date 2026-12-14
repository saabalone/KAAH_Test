// REPRENDRE une partie en direct coupee (saab, 2026-12-14 : « si on coupe je n'ai pas compris comment reprendre ») : chaque appareil dit
// qui fait quoi. Celui qui avait invite refait le lien (ou le QR) d'un toucher ; l'autre l'attend, et l'ouvre. Aussi, quand les deux
// ne se trouvent pas, ce que les adresses disent des reseaux.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : aucune dependance.

const CLE_DIRECT_A_DISTANCE = 'kaah-direct-a-distance'; // la derniere partie jouee a distance : une page rouverte le sait encore
const directADistance = (cle) => localStorage.getItem(CLE_DIRECT_A_DISTANCE) === cle;
function retenirLaDistance(cle, aDistance) {
  if (aDistance) localStorage.setItem(CLE_DIRECT_A_DISTANCE, cle);
  else if (directADistance(cle)) localStorage.removeItem(CLE_DIRECT_A_DISTANCE);
}

const CONSEILS_SELON_LE_RESEAU = {
  ici: {
    changeant: 'Votre réseau semble changer d’adresse à chaque liaison (certaines 4G) : essayez cet appareil en Wi-Fi.',
    'sans adresse internet': 'Votre appareil n’a pas trouvé son adresse internet : un VPN ou un réseau d’entreprise peut la cacher.',
  },
  autre: {
    changeant: 'Le réseau de l’autre joueur semble changer d’adresse à chaque liaison (certaines 4G) : qu’il essaie en Wi-Fi.',
    'sans adresse internet': 'L’appareil de l’autre joueur n’a pas trouvé son adresse internet : un VPN ou un réseau d’entreprise peut la cacher.',
  },
};
// `reseaux` : { ici, autre } (interface/direct-liaison.js).
function conseilsSurLesReseaux(reseaux) {
  const conseils = Object.entries(reseaux).map(([cote, nature]) => CONSEILS_SELON_LE_RESEAU[cote][nature]).filter(Boolean);
  return conseils.length ? conseils : ['Les deux réseaux semblent ordinaires : réessayez, KAAH affiché sur les deux appareils.'];
}

// `elements` : { texte, reprendre, autrement } ; `direct` : { cle, hote } ; `inviter(aDistance)` ; `choisir()` : les deux cadres.
function demarrerLaRepriseDuDirect(elements, direct, { nomDeLAutre, inviter, choisir }) {
  elements.reprendre.addEventListener('click', () => inviter(directADistance(direct.cle)));
  elements.autrement.addEventListener('click', choisir);

  return function preparer() {
    const aDistance = directADistance(direct.cle);
    elements.reprendre.disabled = false;
    elements.reprendre.classList.toggle('bouton-direct-vert', direct.hote);
    if (direct.hote) {
      elements.texte.textContent = aDistance ? `La partie est gardée. C’est vous qui envoyez un nouveau lien à ${nomDeLAutre()}.` : `La partie est gardée. C’est vous qui montrez un nouveau QR à ${nomDeLAutre()}.`;
      elements.reprendre.textContent = aDistance ? 'Reprendre : préparer le lien' : 'Reprendre : montrer le QR';
    } else {
      elements.texte.textContent = aDistance ? `La partie est gardée. ${nomDeLAutre()} doit vous envoyer un nouveau lien : ouvrez-le, la partie reprend.` : `La partie est gardée. ${nomDeLAutre()} doit vous montrer un nouveau QR : photographiez-le, la partie reprend.`;
      elements.reprendre.textContent = aDistance ? 'C’est moi qui envoie le lien' : 'C’est moi qui montre le QR';
    }
  };
}
