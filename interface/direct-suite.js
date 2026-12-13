// La partie d'APRES, en direct : Revanche, Same ou une autre position, proposee a l'autre joueur et ouverte chez les deux sans refaire
// les QR (interface/direct.js ; la page de la partie suivante : interface/direct-liaison.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : prendrePositionDepartSuivante, definirPositionDepartSuivante,
// listerPartiesEnregistrees, definirIdPartieActive (interface/sauvegarde.js), estUnNomParDefaut (moteur/filtre-parties.js) et
// couleurAdverse (moteur/regles.js) viennent de fichiers charges avant celui-ci.

const LONGUEUR_DE_LA_CLE = 8;
// Une partie qui suit sans rien d'autre (interface/sauvegarde.js, definirPositionDepartSuivante) : celle-la se propose a l'autre.
const CHAMPS_D_UNE_SUITE_A_DEUX = ['texteBrut', 'nom', 'joueurs', 'reglagesPendules', 'evenement', 'plateau', 'plateauRetourne', 'machines', 'optionsPrecedentes', 'echangeDesCamps', 'direct'];
const nouvelleCleDeDirect = () => crypto.getRandomValues(new Uint32Array(2)).reduce((cle, nombre) => cle + nombre.toString(36), '').slice(0, LONGUEUR_DE_LA_CLE);

// `rappels` : ceux de demarrerDirect (interface/direct.js).
function demarrerLesSuitesDuDirect({ direct, liaison, montrerLEtat, montrerLEtatRelie, nomDeLAutre, finie, estRelie, arreterLesPendules }, rappels) {
  let propositionEnvoyee = null; // proposee a l'autre, tant qu'il n'a pas repondu
  let enchaine = false; // la page se ferme pour la partie suivante : la liaison continue

  // Revanche, Same, une autre variante (saab, 2026-12-13 : « regarde aussi Revanche, ou autres option ») : la partie qu'on allait
  // ouvrir (`suite`, interface/sauvegarde.js) est proposee a l'autre, et s'ouvre chez les deux s'il accepte. Renvoie faux si elle
  // n'est pas pour deux joueurs relies (une machine, l'Entrainement, une table de tournoi) : elle s'ouvre alors ici seulement.
  function proposer() {
    if (!direct || !estRelie()) return false;
    const suite = prendrePositionDepartSuivante();
    if (!suite) return false;
    if (suite.machines?.noir || suite.machines?.blanc || !Object.keys(suite).every((champ) => CHAMPS_D_UNE_SUITE_A_DEUX.includes(champ))) {
      const { texteBrut, nom, ...reste } = suite;
      definirPositionDepartSuivante(texteBrut, nom, reste);
      return false;
    }
    // Cette partie reste affichee en attendant la reponse.
    const ici = listerPartiesEnregistrees().filter(({ donnees }) => donnees?.Direct?.cle === direct.cle).at(-1);
    if (ici) definirIdPartieActive(ici.id);
    const actuelle = rappels.descriptionDeLaPartie();
    const camp = suite.direct?.camp ?? (suite.echangeDesCamps ? couleurAdverse(direct.camp) : direct.camp);
    const joueurs = suite.joueurs && !Object.values(suite.joueurs).every(estUnNomParDefaut) ? suite.joueurs : suite.echangeDesCamps ? suite.joueurs : actuelle.joueurs;
    const laPartie = { nom: suite.nom, position: suite.texteBrut, plateau: suite.plateau ?? FORME_ABALONE.nom, joueurs, evenement: suite.evenement ?? actuelle.evenement, reglagesPendules: suite.reglagesPendules ?? actuelle.reglagesPendules };
    const cle = nouvelleCleDeDirect();
    propositionEnvoyee = { suite: laPartie, direct: { cle, camp, hote: true } };
    liaison.envoyer({ t: 'suite', cle, partie: { ...laPartie, campDeLInvite: couleurAdverse(camp) } });
    montrerLEtat(`Proposé à ${nomDeLAutre()} : ${laPartie.nom}…`, 'direct-connecte');
    return true;
  }
  function repondreALaSuite({ cle, partie: suite }) {
    const question = `${nomDeLAutre()} propose ${finie() ? 'une partie' : 'de quitter cette partie pour une autre'} : ${suite.nom}. Vous jouerez ${NOM_CAMP[suite.campDeLInvite]}. Accepter ?`;
    const accepter = () => {
      propositionEnvoyee = null;
      liaison.envoyer({ t: 'suite-acceptee' });
      enchainer(suite, { cle, camp: suite.campDeLInvite, hote: false });
    };
    rappels.confirmer(question, accepter, 'Accepter', { texte: 'Refuser', titre: 'Rester sur cette partie', surRefus: () => liaison.envoyer({ t: 'suite-refusee' }) }, { confirmerVert: true });
  }
  function enchainer(suite, nouveauDirect) {
    liaison.neplusEcouter();
    enchaine = true;
    if (!finie()) arreterLesPendules(); // cette page reste chargee sous la suivante
    rappels.demarrerLaPartie(suite, nouveauDirect, laPageDeLaPartieSuivante);
  }

  function recevoir(message) {
    if (message.t === 'suite') repondreALaSuite(message);
    else if (message.t === 'suite-acceptee' && propositionEnvoyee) enchainer(propositionEnvoyee.suite, propositionEnvoyee.direct);
    else if (message.t === 'suite-refusee' && propositionEnvoyee) {
      propositionEnvoyee = null;
      montrerLEtatRelie();
      window.alert(`${nomDeLAutre()} ne veut pas de cette partie.`);
    }
  }

  return { proposer, recevoir, enchaine: () => enchaine };
}
