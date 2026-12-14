// L'INVITATION d'une partie en direct (interface/direct.js) : creer la partie, et ouvrir le lien recu de l'autre joueur.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : lireLInvitation (moteur/partie-en-direct.js), positionConnueDePartout
// (interface/direct-boite.js), garderLeRelais, relaisDeLaPartie (interface/direct-relais.js), nouvelleCleDeDirect (interface/direct-suite.js), liaisonDirectePossible, navigateurSaitSeRelier (interface/direct-liaison.js)
// et listerPartiesEnregistrees (interface/sauvegarde.js) viennent de fichiers charges avant celui-ci.

const CLE_INVITATION_RECUE = 'kaah-direct-invitation'; // sessionStorage : elle survit au rechargement qui ouvre la partie

// `direct`, `rappels` : ceux de demarrerDirect ; `boite` : interface/direct-boite.js.
function demarrerLesInvitations(direct, boite, rappels) {
  // Un lien ouvert avec la page (lireLeLienDirect) : l'invitation de l'autre joueur, ou sa reponse.
  async function ouvrirLeLien({ cle, texte }) {
    if (cle === 'direct-retour') {
      if (!(await boite.passerLaReponse(texte))) return rappels.montrerLeLienAilleurs(cle, texte);
      return window.alert('Réponse transmise : fermez cette page et revenez à celle de KAAH qui montrait le QR.');
    }
    const invitation = lireLInvitation(texte, positionConnueDePartout);
    if (!invitation) return rappels.proposerLaNouvelleVersion('Ce lien ne s’ouvre pas ici : il est abîmé, ou ce KAAH est trop ancien.\nCherchez la nouvelle version, puis retouchez le lien.');
    const existante = listerPartiesEnregistrees().filter(({ donnees }) => donnees?.Direct?.cle === invitation.cle).at(-1);
    // Le mien : celui que j'ai envoye, ou qui donne l'autre camp que le mien (sauf camps inverses depuis : on ne peut plus le dire).
    const garde = relaisDeLaPartie(invitation.cle);
    const duMien = invitation.aDistance && garde ? garde.place === 'a' && garde.secret === invitation.connexion : existante && !existante.donnees.Direct.inversions && existante.donnees.Direct.camp !== invitation.partie.campDeLInvite;
    if (duMien) return window.alert('Ce lien vient de cet appareil : il est pour l’autre joueur, à ouvrir sur SON appareil.');
    if (!existante && !invitation.partie.position) return rappels.proposerLaNouvelleVersion(`Variante « ${invitation.partie.nom} » inconnue de cet appareil.\nCherchez la nouvelle version, puis retouchez le lien.`);
    // A distance, le relais suffit : la partie ouverte y entre seule (interface/direct.js, reprendre).
    if (invitation.aDistance) garderLeRelais(invitation.cle, { secret: invitation.connexion, place: 'b' });
    else if (!(await navigateurSaitSeRelier())) return rappels.montrerLeLienAilleurs(cle, texte);
    if (direct?.cle === invitation.cle) return invitation.aDistance ? boite.rejoindre() : boite.repondreALInvitation(invitation.connexion);
    if (!invitation.aDistance) sessionStorage.setItem(CLE_INVITATION_RECUE, JSON.stringify({ cle: invitation.cle, connexion: invitation.connexion }));
    if (existante) rappels.ouvrirPartie(existante.id);
    else rappels.demarrerLaPartie(invitation.partie, { cle: invitation.cle, camp: invitation.partie.campDeLInvite, hote: false });
  }

  // Nouvelle partie > En direct… `laPartie` : celle de l'invitation, sans campDeLInvite.
  function creer(laPartie) {
    boite.choisirLeCamp((camp) => rappels.demarrerLaPartie(laPartie, { cle: nouvelleCleDeDirect(), camp, hote: true }));
  }

  // Celle pour laquelle cette page s'est ouverte, une seule fois ; sinon null.
  function prendreLInvitationRecue() {
    const recue = JSON.parse(sessionStorage.getItem(CLE_INVITATION_RECUE) ?? 'null');
    sessionStorage.removeItem(CLE_INVITATION_RECUE);
    return recue;
  }

  return { creer, ouvrirLeLien, prendreLInvitationRecue };
}
