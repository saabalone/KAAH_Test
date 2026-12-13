// Les PZL d'un tour de finale, joues par un joueur sur cet appareil (moteur/tournoi-pzl.js) : recus par QR, ou lances par ▶ chez
// l'organisateur. Chaque essai est un jeu d'Entrainement (interface/entrainement-partie.js) : le solveur defend, les aides sont
// bloquees ; mais rien ne va aux ceintures ni a l'historique. L'epreuve attend d'un essai a l'autre dans le navigateur.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : moteur/tournoi-pzl.js, machineDUnPuzzle (interface/entrainement-machines.js),
// CLE_ENTRAINEMENT_EN_COURS, ecrireStockageEntrainement, lireStockageEntrainement, campOppose (interface/entrainement-partie.js),
// pendulesDeLaMachine, SECONDES_SANS_LIMITE (moteur/entrainement-reglages.js), choisirPlateauDeLEntrainement,
// reglagesDeLEntrainement (interface/profils-entrainement.js), lireNomPuzzle (moteur/puzzles.js), decrireObjectif (interface/puzzles-bandeau.js), definirPositionDepartSuivante,
// oublierPartieActive (interface/sauvegarde.js), lienDeKaah, montrerLeQrCode (interface/qr-lien.js) viennent de fichiers charges avant.

const CLE_EPREUVE_PZL = 'kaah-epreuve-pzl';
const MODE_EPREUVE = 'epreuve'; // dans le jeu d'entrainement en cours
const RAFRAICHIR_LA_PENDULE_MS = 250;
const lireLEpreuve = () => lireStockageEntrainement(CLE_EPREUVE_PZL, null);
const ecrireLEpreuve = (epreuve) => ecrireStockageEntrainement(CLE_EPREUVE_PZL, epreuve);
// Une reprise decidee par l'organisateur (moteur/tournoi-pzl-reprise.js) est une autre epreuve : elle remplace celle d'ici.
const memeSerie = ({ limite, puzzles, reprise }) => JSON.stringify([limite, puzzles, reprise?.reussis ?? 0, reprise?.temps ?? 0]);
const memeEpreuve = (une, autre) => Boolean(une) && ['evenement', 'ronde', 'joueur'].every((champ) => une[champ] === autre[champ]) && memeSerie(une) === memeSerie(autre);

const essaiInterrompu = (epreuve, maintenant) => Boolean(epreuve) && epreuve.depuis !== null && !epreuveFinie(epreuve, maintenant);

// Le PZL a jouer (le meme apres un echec), avec le temps qui reste : la pendule du joueur part de la, celle du solveur est sans
// limite.
function lancerLEssaiDuPzl(recharger) {
  const enchaine = lireLEpreuve().depuis !== null; // apres un echec : la pendule court deja
  const epreuve = commencerUnEssai(lireLEpreuve(), Date.now());
  ecrireLEpreuve(epreuve);
  const { nom, position, plateau } = epreuve.puzzles[epreuve.reussis];
  const puzzle = { nom, ...lireNomPuzzle(nom) };
  choisirPlateauDeLEntrainement(plateau);
  const camp = puzzle.campGagnant;
  const siens = pendulesDeLaMachine(Math.max(1, Math.round(resteDeLEpreuve(epreuve, Date.now())))); // ni bonus ni delai
  ecrireStockageEntrainement(CLE_ENTRAINEMENT_EN_COURS, { joueur: epreuve.joueur, mode: MODE_EPREUVE, sorte: 'pzl', ceinture: 0, sens: 'aller', nom, plateau, campDuJoueur: camp, annuler: false, permutation: 0, date: null, enchaine });
  oublierPartieActive();
  definirPositionDepartSuivante(position, nom, {
    joueurs: { [camp]: epreuve.joueur, [campOppose(camp)]: '' },
    machines: { [camp]: null, [campOppose(camp)]: machineDUnPuzzle(puzzle, true, reglagesDeLEntrainement().options) },
    plateauRetourne: camp === 'blanc',
    reglagesPendules: { mode: 'pendule', modeChoisi: 'delai', ...siens, camps: { [camp]: siens, [campOppose(camp)]: pendulesDeLaMachine(SECONDES_SANS_LIMITE) } },
    plateau,
    evenement: epreuve.evenement,
  });
  recharger();
}

// Au chargement d'un PZL, le plateau est cache jusqu'au toucher qui fait partir la pendule (saab, 2026-12-13 : « il suffit de le
// mettre en pause, il sera masqué ») ; apres un echec elle repart seule. La page rouverte en cours d'essai : cache aussi.
function faireDebuterLEssai(partie, { enchaine, campDuJoueur }, tempsInitial) {
  const temps = partie.obtenirPendulesActuelles()[campDuJoueur === 'noir' ? 'tempsNoir' : 'tempsBlanc'];
  if (enchaine && temps === tempsInitial) partie.demarrerLaPendule();
  else partie.cacherJusquAuDepart();
}

// `elements` : { dialogue, section, autres (les sections a cacher), titre, message, temps, jouer, arreter, qr } ; `actions` : { recharger(),
// confirmer(question, oui), montrerLeQr(titre, lien, explication), finie(recu) (le score, pour le tournoi de cet appareil) }.
// Renvoie { ouvrir(epreuve), essaiFini(reussi, secondes), montrer() }.
function demarrerLEpreuvePzl(elements, actions) {
  let minuterie = null;

  function montrerLeTemps() {
    const epreuve = lireLEpreuve();
    // Boite fermee pendant que la pendule court : a la fin du temps, elle se rouvre sur le resultat.
    const reste = resteDeLEpreuve(epreuve, Date.now());
    elements.temps.textContent = ecrireLeTemps(Math.ceil(reste));
    if (epreuveFinie(epreuve, Date.now()) && !elements.jouer.hidden) montrer();
  }

  // La suite de l'epreuve : le PZL a jouer, ou le resultat. Rate, la pendule court pendant que cette boite est ouverte.
  function montrer(debut = '') {
    const epreuve = lireLEpreuve();
    if (!epreuve) return;
    clearInterval(minuterie);
    const { puzzles, reussis, joueur, depuis } = epreuve;
    const finie = epreuveFinie(epreuve, Date.now());
    const score = scoreDeLEpreuve(epreuve);
    for (const autre of elements.autres) autre.hidden = true;
    elements.section.hidden = false;
    elements.dialogue.classList.remove('fin-de-tournoi');
    elements.titre.textContent = 'PZL du tournoi';
    const suite = finie
      ? `Fini, ${joueur} : ${score.reussis} sur ${puzzles.length}${score.reussis ? ` en ${ecrireLeTemps(score.temps)}` : ''}.`
      : `${joueur}, PZL ${reussis + 1} sur ${puzzles.length}.`;
    const but = finie ? [] : [document.createElement('br'), Object.assign(document.createElement('b'), { textContent: decrireObjectif(lireNomPuzzle(puzzles[reussis].nom)) })];
    elements.message.replaceChildren(...(debut ? [debut, document.createElement('br')] : []), suite, ...but);
    elements.temps.parentElement.hidden = finie;
    elements.jouer.hidden = finie;
    elements.arreter.hidden = finie;
    elements.qr.hidden = !finie;
    elements.jouer.textContent = depuis !== null ? 'Recommencer ce PZL' : reussis ? 'PZL suivant' : 'Commencer';
    if (!finie) {
      montrerLeTemps();
      minuterie = setInterval(montrerLeTemps, RAFRAICHIR_LA_PENDULE_MS);
    } else actions.finie({ evenement: epreuve.evenement, ronde: epreuve.ronde, joueur, score });
    if (!elements.dialogue.open) elements.dialogue.showModal();
  }

  // Le meme QR photographie de nouveau, ou ▶ : l'epreuve commencee continue, jamais une seconde fois a zero.
  function ouvrir(recue) {
    if (!memeEpreuve(lireLEpreuve(), recue)) ecrireLEpreuve(epreuveNeuve(recue));
    montrer();
  }

  function essaiFini(reussi, secondes) {
    ecrireLEpreuve(finirUnEssai(lireLEpreuve(), reussi, secondes, Date.now()));
    montrer(reussi ? 'Réussi !' : 'Raté. La pendule continue.');
  }

  elements.jouer.addEventListener('click', () => lancerLEssaiDuPzl(actions.recharger));
  elements.arreter.addEventListener('click', () =>
    actions.confirmer('Arrêter là ? Votre score est gardé, mais vous ne pourrez plus jouer ces PZL.', () => {
      ecrireLEpreuve(arreterLEpreuve(lireLEpreuve()));
      montrer();
    })
  );
  elements.qr.addEventListener('click', () => {
    const epreuve = lireLEpreuve();
    actions.montrerLeQr(`Résultat de ${epreuve.joueur}`, lienDeKaah('score', donneesDuScore(epreuve, scoreDeLEpreuve(epreuve))), 'L’organisateur photographie ce QR code avec son téléphone : le résultat se note dans son tournoi.');
  });
  return { ouvrir, essaiFini, montrer };
}
