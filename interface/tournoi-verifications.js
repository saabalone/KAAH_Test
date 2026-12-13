// Le controle avant chaque ronde (saab, 2026-12-13 : « mettre un questionnaire avant de commencer une ronde en cochant ces pb ») :
// ce qui gache une ronde une fois les pendules parties. Chaque joueur coche sur son telephone, en ouvrant sa table :
// tout, pour pouvoir commencer ; une panne se regle ensuite avec l'organisateur, KAAH ne penalise jamais tout seul (saab : « si un pb
// l'organisateur verra avec les joueurs, et donc possibilité d'appliquer ta règle ou une variante »). L'organisateur n'a rien a remplir (saab : « si
// tout semble bon qd tout le monde a vérifier, qu'il valide tout d'un coup ») : les memes points en rappel, un seul bouton. Avant
// la 1re ronde, dans « Verifiez le tournoi » (interface/tournoi-recapitulatif.js) ; avant les autres, dans sa propre boite.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : montrerLaBatterieDuTournoi (interface/batterie.js) vient d'un fichier
// charge avant.

const VERIFICATIONS_D_UNE_RONDE = [
  ['Tous les joueurs sont là', 'Un absent : notez son forfait, ou 0 en PZL'],
  ['Les téléphones sont chargés ou branchés', 'Un téléphone qui s’éteint arrête la partie'],
  ['Chacun sait qu’il doit venir aussitôt en cas de problème', 'Téléphone, pendule, mauvaise table : plus il attend, plus il perd de temps'],
];
// Une seule fois : il ne change pas d'une ronde a l'autre.
const VERIFICATION_DU_DEBUT = ['KAAH est à jour sur chaque téléphone', 'Aide > ligne Version : la même partout ; trop ancien, il ouvre mal les QR'];

const VERIFICATIONS_DU_JOUEUR = [
  ['Mon téléphone est chargé ou branché', 'Un téléphone qui s’éteint arrête la partie'],
  ['KAAH est à jour', 'La même version que l’organisateur : elle est écrite en bas de cette boîte'],
  ['Les appels et les notifications sont coupés', 'Le mode Ne pas déranger : un appel cache le plateau pendant que la pendule tourne'],
  ['En cas de problème, je viens aussitôt voir l’organisateur', 'Téléphone, pendule, mauvaise table : plus vous attendez, plus vous perdez de temps'],
  ['Si mon téléphone lâche, j’accepte la décision de l’organisateur', 'Il voit avec les deux joueurs : temps perdu compté, 1 bille de handicap, forfait, ou rien'],
];

// Les rappels de l'organisateur.
function montrerLesRappels(zone, rappels) {
  zone.innerHTML = rappels.map(([texte, bulle]) => `<li title="${bulle}">${texte}</li>`).join('');
}

// `zone` : celle des cases ; `bouton` : celui qui commence, grise tant qu'il en manque une.
function montrerLesVerifications(zone, bouton, verifications) {
  zone.innerHTML = verifications.map(([texte, bulle]) => `<label class="ligne-verification" title="${bulle}"><input type="checkbox" /> <span>${texte}</span></label>`).join('');
  const actualiser = () => {
    const complet = !zone.querySelector('input:not(:checked)');
    bouton.disabled = !complet;
    bouton.classList.toggle('bouton-a-faire', complet);
  };
  zone.onchange = actualiser;
  actualiser();
}

// Avant une ronde suivante ; `commencer(tournoi)` : le tournoi, qui retient « Ne plus demander ».
function verifierAvantLaRonde(dialogue, tournoi, commencer) {
  const machinesSeules = tournoi.joueurs.every((nom) => tournoi.choixDesMachines?.[nom]);
  if (tournoi.sansVerifications || machinesSeules) return commencer(tournoi);
  const bouton = dialogue.querySelector('.bouton-commencer-ronde');
  const jamais = dialogue.querySelector('.ne-plus-verifier');
  jamais.checked = false;
  montrerLesRappels(dialogue.querySelector('.verifications-ronde'), VERIFICATIONS_D_UNE_RONDE);
  montrerLaBatterieDuTournoi(dialogue.querySelector('.batterie-ronde'));
  bouton.onclick = () => {
    dialogue.close();
    commencer(jamais.checked ? { ...tournoi, sansVerifications: true } : tournoi);
  };
  dialogue.querySelector('.bouton-attendre-ronde').onclick = () => dialogue.close();
  dialogue.showModal();
}

// Chaque joueur, sur son telephone, quand il ouvre sa table ou ses PZL (saab : « mon idée était que chaque tél fasse son contrôle du
// questionnaire ») : avant que sa pendule parte. `texte` : ce qu'il va jouer ; `jouer()` : seulement s'il commence.
function verifierAvantDeJouer(dialogue, texte, jouer) {
  const bouton = dialogue.querySelector('.bouton-commencer-joueur');
  dialogue.querySelector('.texte-joueur').textContent = texte;
  dialogue.querySelector('.version-joueur').textContent = NOM_VERSION_KAAH_TEST;
  montrerLesVerifications(dialogue.querySelector('.verifications-joueur'), bouton, VERIFICATIONS_DU_JOUEUR);
  montrerLaBatterieDuJoueur(dialogue.querySelector('.batterie-joueur'));
  bouton.onclick = () => {
    dialogue.close();
    jouer();
  };
  dialogue.querySelector('.bouton-attendre-joueur').onclick = () => dialogue.close();
  dialogue.showModal();
}
