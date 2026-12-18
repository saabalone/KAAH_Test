// La partie d'APRES, en direct : Revanche, Same ou une autre position, proposee a l'autre joueur et ouverte chez les deux sans refaire
// les QR (interface/direct.js ; la page de la partie suivante : interface/direct-liaison.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : prendrePositionDepartSuivante, definirPositionDepartSuivante,
// listerPartiesEnregistrees, definirIdPartieActive (interface/sauvegarde.js), estUnNomParDefaut (moteur/filtre-parties.js),
// NOMS_PAR_DEFAUT, campDeLaSuiteEnDirect (moteur/inversion-camps.js), MOTEUR_DU_GRAND_ABALONE et
// couleurAdverse (moteur/regles.js) viennent de fichiers charges avant celui-ci.

const LONGUEUR_DE_LA_CLE = 8;
// Une partie qui suit sans rien d'autre (interface/sauvegarde.js, definirPositionDepartSuivante) : celle-la se propose a l'autre.
const CHAMPS_D_UNE_SUITE_A_DEUX = ['texteBrut', 'nom', 'joueurs', 'reglagesPendules', 'evenement', 'plateau', 'plateauRetourne', 'machines', 'optionsPrecedentes', 'echangeDesCamps', 'direct'];
const nouvelleCleDeDirect = () => crypto.getRandomValues(new Uint32Array(2)).reduce((cle, nombre) => cle + nombre.toString(36), '').slice(0, LONGUEUR_DE_LA_CLE);

// `rappels` : ceux de demarrerDirect (interface/direct.js).
function demarrerLesSuitesDuDirect({ direct, liaison, montrerLEtat, montrerLEtatRelie, nomDeLAutre, finie, estRelie, arreterLesPendules, deconnecter }, rappels) {
  let propositionEnvoyee = null; // proposee a l'autre, tant qu'il n'a pas repondu
  let enchaine = false; // la page se ferme pour la partie suivante : la liaison continue

  // Revanche, Same, une autre variante (saab, 2026-12-13 : « regarde aussi Revanche, ou autres option ») : la partie qu'on allait
  // ouvrir (`suite`, interface/sauvegarde.js) est proposee a l'autre, et s'ouvre chez les deux s'il accepte. Renvoie faux si elle
  // n'est pas pour deux joueurs relies (une machine en face, l'Entrainement, une table de tournoi) : elle s'ouvre alors ici seulement.
  function proposer() {
    if (!direct || !estRelie()) return false;
    const suite = prendrePositionDepartSuivante();
    if (!suite) return false;
    const camp = suite.direct?.camp ?? campDeLaSuiteEnDirect(direct, suite);
    if (suite.machines?.[couleurAdverse(camp)] || !Object.keys(suite).every((champ) => CHAMPS_D_UNE_SUITE_A_DEUX.includes(champ))) {
      const { texteBrut, nom, ...reste } = suite;
      definirPositionDepartSuivante(texteBrut, nom, reste);
      return false;
    }
    // Cette partie reste affichee en attendant la reponse.
    const ici = listerPartiesEnregistrees().filter(({ donnees }) => donnees?.Direct?.cle === direct.cle).at(-1);
    if (ici) definirIdPartieActive(ici.id);
    const actuelle = rappels.descriptionDeLaPartie();
    const joueurs = suite.joueurs && !Object.values(suite.joueurs).every(estUnNomParDefaut) ? suite.joueurs : suite.echangeDesCamps ? suite.joueurs : actuelle.joueurs;
    const laPartie = { nom: suite.nom, position: suite.texteBrut, plateau: suite.plateau ?? FORME_ABALONE.nom, joueurs, evenement: suite.evenement ?? actuelle.evenement, reglagesPendules: suite.reglagesPendules ?? actuelle.reglagesPendules, date: formaterDateKAAWA(new Date()) };
    const cle = nouvelleCleDeDirect();
    propositionEnvoyee = { suite: laPartie, direct: { cle, camp, hote: true }, machine: suite.machines ? suite.machines[camp] : rappels.machineDe(direct.camp) };
    liaison.envoyer({ t: 'suite', cle, partie: { ...laPartie, campDeLInvite: couleurAdverse(camp) } });
    montrerLEtat(`Proposé à ${nomDeLAutre()} : ${laPartie.nom}…`, 'direct-connecte');
    // Le cadre du haut seul passait inapercu (saab, 2026-12-15 : « l'autre été encore connecté, et devait accepter ») : on le dit, et
    // on peut aussi l'ouvrir ici sans lui.
    rappels.confirmer(`Proposé à ${nomDeLAutre()} : ${laPartie.nom}. Elle s'ouvre chez vous deux quand il accepte.`, () => {}, 'Attendre sa réponse', { texte: 'L’ouvrir ici seul', titre: 'Se déconnecte de l’autre appareil, puis ouvre cette partie ici seulement', surRefus: () => ouvrirIciSeul(suite) }, { confirmerVert: true, titreConfirmer: 'Reste sur cette partie : la nouvelle s’ouvre chez les deux quand il accepte' });
    return true;
  }
  async function ouvrirIciSeul({ texteBrut, nom, ...reste }) {
    propositionEnvoyee = null;
    await deconnecter();
    definirPositionDepartSuivante(texteBrut, nom, reste);
    rappels.ouvrirLaSuiteIciSeul();
  }
  function repondreALaSuite({ cle, partie: suite }) {
    const question = `${nomDeLAutre()} propose ${finie() ? 'une partie' : 'de quitter cette partie pour une autre'} : ${suite.nom}. Vous jouerez ${NOM_CAMP[suite.campDeLInvite]}. Accepter ?`;
    const accepter = () => {
      propositionEnvoyee = null;
      // Parti entre-temps (« L’ouvrir ici seul ») : personne n'attend la partie suivante.
      if (!estRelie()) return window.alert(`${nomDeLAutre()} s’est déconnecté entre-temps : la nouvelle partie ne s’ouvre pas. Vous restez sur celle-ci.`);
      liaison.envoyer({ t: 'suite-acceptee' });
      enchainer(suite, { cle, camp: suite.campDeLInvite, hote: false }, rappels.machineDe(direct.camp));
    };
    rappels.confirmer(question, accepter, 'Accepter', { texte: 'Refuser', titre: 'Rester sur cette partie', surRefus: () => liaison.envoyer({ t: 'suite-refusee' }) }, { confirmerVert: true, boutonObligatoire: true });
  }
  // Une autre va la recouvrir, la liaison restant ouverte.
  function quitterLaPage() {
    liaison.neplusEcouter();
    enchaine = true;
    if (!finie()) arreterLesPendules(); // cette page reste chargee sous la suivante
  }
  // `machine` : celle qui joue a ma place, ou null ; elle me suit, sauf d'un jeu a l'autre (KAIGA ne joue qu'au Grand Abalone).
  function enchainer(suite, nouveauDirect, machine) {
    const { camp } = nouveauDirect;
    const joue = machine && (machine.moteur === MOTEUR_DU_GRAND_ABALONE) === (suite.plateau !== FORME_ABALONE.nom);
    const joueurs = machine && !joue ? { ...suite.joueurs, [camp]: NOMS_PAR_DEFAUT[camp] } : suite.joueurs;
    const machines = joue ? { noir: null, blanc: null, [camp]: machine } : null;
    quitterLaPage();
    rappels.demarrerLaPartie({ ...suite, joueurs, machines }, nouveauDirect, laPageDeLaPartieSuivante);
  }

  function recevoir(message) {
    if (message.t === 'suite') repondreALaSuite(message);
    else if (message.t === 'suite-acceptee' && propositionEnvoyee) enchainer(propositionEnvoyee.suite, propositionEnvoyee.direct, propositionEnvoyee.machine);
    else if (message.t === 'suite-refusee' && propositionEnvoyee) {
      propositionEnvoyee = null;
      montrerLEtatRelie();
      window.alert(`${nomDeLAutre()} ne veut pas de cette partie.`);
    }
  }

  return { proposer, recevoir, quitterLaPage, enchaine: () => enchaine };
}
