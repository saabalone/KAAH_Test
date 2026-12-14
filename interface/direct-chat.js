// Le CHAT d'une partie en direct (saab, 2026-12-14 : « on pourrait ajouter un chat pour communiquer, non? ») : des phrases toutes
// pretes, en un toucher, et une ligne pour ecrire. Les messages passent par la liaison des coups (interface/direct-liaison.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : pageQuiTientLaLiaison (interface/direct-liaison.js) et AIDES_DU_DIRECT
// (interface/direct-aides.js) viennent de fichiers charges avant celui-ci.

// Envoyees par leur cle : chacun les lit dans sa langue (donnees/messages-traduits.js).
const PHRASES_DU_CHAT = {
  bonjour: 'Bonjour',
  chance: 'Bonne chance',
  bravo: 'Bien joué',
  reflechis: 'Je réfléchis…',
  instant: 'Un instant',
  oui: 'Oui',
  non: 'Non',
  revanche: 'Une revanche ?',
  merci: 'Merci pour la partie',
  revoir: 'Au revoir',
};
const LONGUEUR_D_UN_MESSAGE = 200;
const DUREE_DE_L_ANNONCE_MS = 7000;
const DUREE_DU_MOT_COPIE_MS = 1200;

// `elements` : { bouton, annonce, dialogue, messages, phrases, champ, envoyer, fermer } ; `nomDeLAutre()` ; `sonner()` : le son d'un
// message recu.
function demarrerLeChatEnDirect(elements, { envoyer, nomDeLAutre, sonner }) {
  // Dans la page qui tient la liaison : une Revanche garde la conversation ; fermer KAAH l'efface.
  const page = pageQuiTientLaLiaison();
  page.messagesDuDirect ??= []; // { recu, phrase, texte }, ou { recu, aides }
  let nonLus = 0;
  let finDeLAnnonce = null;

  function ligneDuMessage({ recu, phrase, texte, aides }) {
    const ligne = document.createElement('div');
    ligne.className = recu ? 'message-direct message-recu' : 'message-direct';
    const auteur = document.createElement('b');
    auteur.textContent = recu ? nomDeLAutre() : 'Vous';
    const contenu = document.createElement('span');
    if (aides) {
      contenu.append('👁 ', ...nomsDesAides(aides));
      ligne.append(auteur, ' : ', contenu);
      return ligne;
    }
    // Ce qu'un joueur a ecrit lui-meme ne se traduit pas (interface/langue.js).
    if (!PHRASES_DU_CHAT[phrase]) contenu.className = 'message-ecrit';
    contenu.textContent = PHRASES_DU_CHAT[phrase] ?? texte;
    ligne.append(auteur, ' : ', contenu);
    return ligne;
  }
  function actualiserLeBouton() {
    elements.bouton.textContent = nonLus ? `💬 ${nonLus}` : '💬';
    elements.bouton.classList.toggle('chat-non-lu', nonLus > 0);
  }
  // Toucher un message le copie (saab, 2026-12-14 : « l'adversaire pourra copier pour traduire? ») : sur telephone, l'appui long
  // est deja pris par les infobulles.
  function copier(contenu) {
    const choix = window.getSelection();
    choix.selectAllChildren(contenu);
    const copie = document.execCommand('copy'); // marche aussi en page ouverte par double-clic
    choix.removeAllRanges();
    if (!copie || contenu.nextSibling) return;
    const mot = document.createElement('i');
    mot.textContent = 'Copié ✓';
    contenu.after(' ', mot);
    setTimeout(() => {
      while (contenu.nextSibling) contenu.nextSibling.remove();
    }, DUREE_DU_MOT_COPIE_MS);
  }
  function montrerDansLaListe(message) {
    const ligne = ligneDuMessage(message);
    ligne.title = 'Touchez pour copier ce message, par exemple pour le traduire';
    ligne.addEventListener('click', () => copier(ligne.querySelector('span')));
    elements.messages.append(ligne);
  }
  function ajouter(message) {
    page.messagesDuDirect.push(message);
    montrerDansLaListe(message);
    elements.messages.scrollTop = elements.messages.scrollHeight;
  }
  function cacherLAnnonce() {
    clearTimeout(finDeLAnnonce);
    elements.annonce.hidden = true;
  }
  function annoncer(message) {
    cacherLAnnonce();
    elements.annonce.replaceChildren(ligneDuMessage(message));
    elements.annonce.hidden = false;
    finDeLAnnonce = setTimeout(cacherLAnnonce, DUREE_DE_L_ANNONCE_MS);
  }

  function ouvrir() {
    cacherLAnnonce();
    nonLus = 0;
    actualiserLeBouton();
    elements.dialogue.showModal();
    elements.messages.scrollTop = elements.messages.scrollHeight;
  }
  function dire(phrase, texte) {
    envoyer({ t: 'chat', phrase, texte });
    ajouter({ recu: false, phrase, texte });
  }
  function envoyerLeChamp() {
    const texte = elements.champ.value.trim();
    if (!texte || elements.envoyer.disabled) return;
    dire(null, texte);
    elements.champ.value = '';
    elements.champ.focus();
  }

  for (const [cle, phrase] of Object.entries(PHRASES_DU_CHAT)) {
    const bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.className = 'bouton-dialogue';
    bouton.textContent = phrase;
    bouton.title = "L'envoie tout de suite à l'autre joueur, dans sa langue, et revient au plateau";
    bouton.addEventListener('click', () => {
      dire(cle, phrase);
      elements.dialogue.close();
    });
    elements.phrases.append(bouton);
  }
  elements.champ.maxLength = LONGUEUR_D_UN_MESSAGE;
  elements.champ.addEventListener('keydown', (evenement) => evenement.key === 'Enter' && envoyerLeChamp());
  elements.envoyer.addEventListener('click', envoyerLeChamp);
  elements.bouton.addEventListener('click', ouvrir);
  elements.annonce.addEventListener('click', ouvrir);
  elements.fermer.addEventListener('click', () => elements.dialogue.close());
  page.messagesDuDirect.forEach(montrerDansLaListe);
  actualiserLeBouton();

  return {
    // Une aide ouverte, ici ou chez l'autre : dite et gardee dans la liste, sans compter comme un message a lire.
    annoncerDesAides(recu, aides) {
      ajouter({ recu, aides });
      annoncer({ recu, aides });
    },
    recevoir({ phrase, texte }) {
      const message = { recu: true, phrase, texte: String(texte ?? '').slice(0, LONGUEUR_D_UN_MESSAGE) };
      ajouter(message);
      sonner();
      if (elements.dialogue.open) return;
      nonLus++;
      actualiserLeBouton();
      annoncer(message);
    },
    // `possible` : relie a l'autre. Sans liaison, on relit, on n'ecrit pas.
    actualiser(visible, possible) {
      elements.bouton.hidden = !visible;
      elements.bouton.classList.toggle('chat-coupe', !possible);
      for (const commande of [elements.champ, elements.envoyer, ...elements.phrases.children]) commande.disabled = !possible;
      elements.champ.placeholder = possible ? 'Écrire un message' : 'Pas relié : impossible d’écrire';
    },
  };
}
