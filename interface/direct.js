// La PARTIE EN DIRECT sur deux appareils (saab, 2026-12-13 : « connecter 2 tél ou pc pour jouer une même partie ») : le coup joue
// sur l'un apparait sur l'autre. Nouvelle partie > En direct… cree la partie ; la boite « En direct » relie les deux appareils, la
// premiere fois comme apres une coupure. Chacun garde ses couleurs et son sens de plateau, et ne joue que son camp.
//
// La page se recharge pour ouvrir une partie, ce qui coupe toute liaison : la partie est donc toujours ouverte AVANT de se relier.
// Les regles (coup recu legal, rattrapage) : moteur/partie-en-direct.js ; la liaison et la camera : interface/direct-liaison.js ;
// la boite et le temoin : interface/direct-boite.js ; la partie d'apres : interface/direct-suite.js ;
// annuler un coup : interface/direct-annulation.js.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : tout vient de fichiers charges avant celui-ci.

const CLE_INVITATION_RECUE = 'kaah-direct-invitation'; // sessionStorage : elle survit au rechargement qui ouvre la partie
const DELAI_DU_DEPART_MS = 200; // le temps que le dernier message parte avant de couper

// `partie` : celle affichee (interface/saisie.js) ; `direct` : { cle, camp, hote }, ou null si elle n'est pas en direct.
// `rappels` : { descriptionDeLaPartie() → partie de ecrireLInvitation, ouvrirPartie(id), demarrerLaPartie(partie, direct),
// confirmer(...) de interface/confirmation.js }.
function demarrerDirect(elements, partie, direct, rappels) {
  let connecte = false;
  let coupsPartages = 0;
  let enReception = false;
  let finPartagee = false;

  const arbre = () => partie.obtenirArbre();
  const finie = () => finDeLaPartie(arbre()) !== null;
  const temps = () => {
    const { tempsNoir, tempsBlanc } = partie.obtenirPendulesActuelles();
    return { tempsNoir, tempsBlanc };
  };
  const laFin = () => {
    const chemin = finDeLaPartie(arbre());
    return chemin && { statut: noeudA(arbre(), chemin).statutFin, perdant: partie.obtenirPerteAuTemps()?.camp ?? null };
  };
  const liaison = liaisonDirecteDeKaah();
  const { envoyer } = liaison;
  const boite = demarrerLaBoiteDuDirect(elements, direct, liaison, { descriptionDeLaPartie: rappels.descriptionDeLaPartie, estRelie: () => connecte, estFinie: finie, deconnecter });
  const { montrerLEtat, montrerLaReconnexion, repondreALInvitation } = boite;
  const nomDeLAutre = () => rappels.descriptionDeLaPartie().joueurs[couleurAdverse(direct.camp)];

  const montrerLEtatRelie = () => montrerLEtat(finie() ? 'Partie finie' : `En direct avec ${nomDeLAutre()} — vous : ${NOM_CAMP[direct.camp]}`, 'direct-connecte');
  const suites = demarrerLesSuitesDuDirect({ direct, liaison, montrerLEtat, montrerLEtatRelie, nomDeLAutre, finie, estRelie: () => connecte, arreterLesPendules: () => partie.mettreEnPause(true) }, rappels);

  // Les aides et les reglages de la partie, caches tant qu'elle se joue (styles.css, .mode-direct).
  function actualiser() {
    document.body.classList.toggle('mode-direct', !finie());
    boite.montrerLeTemoin(connecte || !finie());
  }
  function surEtat(etat) {
    if (etat === 'connecte') return envoyer({ t: 'etat', cle: direct.cle, coups: coupsDeLaPartie(arbre()), fin: laFin(), temps: temps() });
    const etait = connecte;
    connecte = false;
    actualiserLePlateau();
    actualiser();
    if (finie()) return montrerLEtat('Partie finie');
    partie.mettreEnPause(true);
    montrerLEtat(etat === 'deconnecte' ? 'Déconnecté : touchez ici pour se relier' : etait || etat === 'coupe' ? 'Coupé : touchez ici pour se relier' : 'Les deux appareils ne se trouvent pas', 'direct-coupe');
    if (etat === 'echec') montrerLaReconnexion();
  }
  async function deconnecter() {
    envoyer({ t: 'depart' });
    await new Promise((parti) => setTimeout(parti, DELAI_DU_DEPART_MS));
    liaison.fermer();
    surEtat('deconnecte');
  }
  // Les ronds verts, les boutons de fin et Annuler suivent la connexion.
  function actualiserLePlateau() {
    partie.definirPositionSansSuite(() => !peutJouerEnDirect(arbre(), direct.camp, connecte));
    partie.definirAnnulationDemandee({ camp: direct.camp, possible: () => connecte && annulation.possible(), demander: annulation.demander });
  }

  function desaccord(erreur) {
    montrerLEtat(`Désaccord : ${erreur}`, 'direct-coupe');
    connecte = false;
    actualiserLePlateau();
  }
  function recevoir(action) {
    enReception = true;
    action();
    enReception = false;
  }

  const annulation = direct && demarrerLAnnulationEnDirect(partie, direct.camp, {
    envoyer,
    nomDeLAutre,
    confirmer: rappels.confirmer,
    recevoir,
    temps,
    surRetrait: (restants) => {
      coupsPartages = restants;
    },
  });

  function accorderLesParties({ cle, coups, fin, temps: tempsDeLAutre }) {
    if (cle !== direct.cle) return desaccord('l’autre appareil joue une autre partie');
    const miens = coupsDeLaPartie(arbre());
    const { manquants, erreur } = comparerLesParties(miens, coups);
    if (erreur) return desaccord(erreur);
    recevoir(() => {
      for (const texte of manquants) {
        const { coup } = lireLeCoupRecu(arbre(), null, { numero: coupsDeLaPartie(arbre()).length + 1, coup: texte });
        if (!coup) return;
        partie.jouerCoupRecu(coup, tempsDeLAutre);
      }
      // A egalite de coups, les temps de celui qui a invite font foi ; sinon, ceux de l'appareil en avance.
      if (coups.length > miens.length || (coups.length === miens.length && !direct.hote)) partie.recalerLesPendules(tempsDeLAutre);
      if (fin && !finie()) partie.terminerLaPartie(fin.statut, fin.perdant);
    });
    coupsPartages = Math.max(miens.length, coups.length);
    finPartagee = Boolean(fin);
    connecte = true;
    // Les deux repartent ensemble : le premier qui touche une pendule la lance chez l'autre aussi.
    partie.mettreEnPause(true);
    actualiserLePlateau();
    actualiser();
    montrerLEtatRelie();
    // Aussi l'Aide et Mes parties, que KAAH ouvre au demarrage selon le profil : on est la pour jouer.
    for (const ouvert of document.querySelectorAll('dialog[open]')) ouvert.close();
  }

  function surMessage(message) {
    if (message.t === 'etat') return accorderLesParties(message);
    if (!connecte) return;
    if (message.t === 'coup') {
      if (finie()) return;
      const { coup, erreur } = lireLeCoupRecu(arbre(), direct.camp, message);
      if (erreur) return desaccord(erreur);
      recevoir(() => {
        partie.mettreEnPause(false); // il a joue : sa pendule tournait
        partie.jouerCoupRecu(coup, message.temps);
      });
      coupsPartages = message.numero;
    } else if (message.t === 'fin' && !finie()) {
      finPartagee = true;
      recevoir(() => partie.terminerLaPartie(message.statut, message.perdant));
      montrerLEtat('Partie finie', 'direct-connecte');
    } else if (message.t === 'pause' && !finie()) {
      partie.mettreEnPause(message.enPause);
      partie.recalerLesPendules(message.temps);
    } else if (message.t === 'nulle' && !finie()) {
      rappels.confirmer(`${nomDeLAutre()} propose la nulle. L'accepter ?`, () => finie() || partie.terminerLaPartie('D'), 'Accepter', { texte: 'Refuser', titre: 'La partie continue', surRefus: () => envoyer({ t: 'nulle-refusee' }) }, { confirmerVert: true });
    } else if (message.t === 'nulle-refusee') {
      window.alert(`${nomDeLAutre()} refuse la nulle.`);
    } else if (message.t === 'depart') {
      liaison.fermer();
      surEtat('deconnecte');
      window.alert(`${nomDeLAutre()} s'est déconnecté.`);
    } else if (message.t.startsWith('annuler')) {
      annulation.recevoir(message);
    } else {
      suites.recevoir(message);
    }
  }

  // Apres chaque coup et chaque fin (index.html) : ce qui vient d'ici part chez l'autre.
  function surChangement() {
    if (!direct) return;
    actualiser();
    if (!connecte || enReception) return;
    const coups = coupsDeLaPartie(arbre());
    // Une partie finie s'etudie chacun chez soi : sa suite ne part pas.
    if (!finPartagee) while (coupsPartages < coups.length) envoyer({ t: 'coup', numero: coupsPartages + 1, coup: coups[coupsPartages++], temps: temps() });
    const fin = laFin();
    if (!fin || finPartagee) return;
    finPartagee = true;
    if (fin.statut !== 'N') envoyer({ t: 'fin', ...fin }); // les 6 ejections se voient deja chez l'autre
    montrerLEtat('Partie finie', 'direct-connecte');
  }

  // Un lien ouvert avec la page (lireLeLienDirect) : l'invitation de l'autre joueur, ou sa reponse.
  function ouvrirLeLien({ cle, texte }) {
    if (cle === 'direct-retour') {
      boite.passerLaReponse(texte);
      return window.alert('Réponse transmise : fermez cette page et revenez à celle de KAAH qui montrait le QR.');
    }
    const invitation = lireLInvitation(texte, positionConnueDePartout);
    if (!invitation) return window.alert('Ce lien de partie en direct est abîmé, ou d’une autre version de KAAH : mettez les deux appareils à jour.');
    const existante = listerPartiesEnregistrees().filter(({ donnees }) => donnees?.Direct?.cle === invitation.cle).at(-1);
    if (existante && existante.donnees.Direct.camp !== invitation.partie.campDeLInvite) return window.alert('Ce lien vient de cet appareil : il est pour l’autre joueur, à ouvrir sur SON appareil.');
    if (!existante && !invitation.partie.position) return window.alert(`Variante « ${invitation.partie.nom} » inconnue de cet appareil : mettez KAAH à jour.`);
    if (direct?.cle === invitation.cle) return repondreALInvitation(invitation.connexion);
    sessionStorage.setItem(CLE_INVITATION_RECUE, JSON.stringify({ cle: invitation.cle, connexion: invitation.connexion }));
    if (existante) rappels.ouvrirPartie(existante.id);
    else rappels.demarrerLaPartie(invitation.partie, { cle: invitation.cle, camp: invitation.partie.campDeLInvite, hote: false });
  }

  // Nouvelle partie > En direct… `laPartie` : celle de l'invitation, sans campDeLInvite.
  function creer(laPartie) {
    if (!liaisonDirectePossible()) return window.alert('Ce navigateur ne sait pas relier deux appareils : essayez avec Chrome.');
    boite.choisirLeCamp((camp) => rappels.demarrerLaPartie(laPartie, { cle: nouvelleCleDeDirect(), camp, hote: true }));
  }

  function reprendre() {
    actualiser();
    if (finie()) return;
    // Dans le cadre d'une partie suivante : le quitter autrement (Mes parties, une autre partie) coupe la liaison.
    window.addEventListener('pagehide', () => suites.enchaine() || liaison.fermer());
    partie.interdireLesSuppressions();
    partie.definirDefaiteAuTempsAdmise((camp) => connecte && camp === direct.camp);
    partie.definirMachinesSansBerserk(() => true); // le Berserk changerait les pendules d'un seul appareil
    partie.definirSurPause((enPause) => suites.enchaine() || envoyer({ t: 'pause', enPause, temps: temps() }));
    partie.definirClicSurPendule(() => {
      if (connecte || finie()) return false;
      montrerLaReconnexion();
      return true;
    });
    partie.definirFinPermise((camp) => camp === direct.camp || finie());
    partie.definirFinDemandee((statut, terminer) => {
      if (statut !== 'D' || finie()) return terminer(statut);
      envoyer({ t: 'nulle' });
      window.alert(`Nulle proposée à ${nomDeLAutre()} : elle ne compte que s'il l'accepte.`);
    });
    // Les ronds de l'adversaire en gris, comme ceux d'une machine (saab, 2026-12-13) : ses billes ne se jouent pas d'ici.
    partie.definirTraitDeLaMachine(() => !finie() && etatCourant(arbre()).joueurAuTrait !== direct.camp);
    actualiserLePlateau();
    montrerLEtat('Pas relié : touchez ici', 'direct-coupe');
    liaison.ecouter({ surEtat, surMessage });
    // Une partie qui suit (Revanche...) : deja relies, l'autre appareil finit seulement d'ouvrir la sienne (saab, 2026-12-13 : « la
    // fenêtre "Montrer le QR" s'affiche inutilement »).
    if (liaison.estOuverte()) return connecte || montrerLEtat('En attente de l’autre appareil');
    const recue = JSON.parse(sessionStorage.getItem(CLE_INVITATION_RECUE) ?? 'null');
    sessionStorage.removeItem(CLE_INVITATION_RECUE);
    if (recue?.cle === direct.cle) repondreALInvitation(recue.connexion);
    else if (direct.hote) montrerLaReconnexion();
  }

  return { creer, surChangement, proposerLaSuite: suites.proposer, ouvrirLeLien, reprendre: () => direct && reprendre() };
}
