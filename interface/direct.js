// La PARTIE EN DIRECT sur deux appareils (saab, 2026-12-13 : « connecter 2 tél ou pc pour jouer une même partie ») : le coup joue
// sur l'un apparait sur l'autre. Nouvelle partie > En direct… cree la partie ; la boite « En direct » relie les deux appareils, la
// premiere fois comme apres une coupure. Chacun garde ses couleurs et son sens de plateau, et ne joue que son camp.
//
// La page se recharge pour ouvrir une partie, ce qui coupe toute liaison : la partie est donc toujours ouverte AVANT de se relier.
// Les regles (coup recu legal, rattrapage) : moteur/partie-en-direct.js ; la liaison et la camera : interface/direct-liaison.js ;
// la boite et le temoin : interface/direct-boite.js ; la partie d'apres : interface/direct-suite.js ;
// annuler un coup : interface/direct-annulation.js ; la veille quand l'autre tarde : interface/direct-mise-en-veille.js ; inverser les camps : interface/direct-inversion.js ; creer la partie, ouvrir un lien recu : interface/direct-invitation.js ;
// le chat : interface/direct-chat.js ; les aides, vues de l'autre : interface/direct-aides.js.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : tout vient de fichiers charges avant celui-ci.

const VIBRATION_DE_LA_COUPURE_MS = 300;
const DELAI_AVANT_DE_L_ATTENDRE_MS = 1500; // qu'il ait fini de sortir de la salle : sinon on le croirait encore la
const DELAI_DU_DEPART_MS = 200; // le temps que le dernier message parte avant de couper

// `partie` : celle affichee (interface/saisie.js) ; `direct` : { cle, camp, hote }, ou null si elle n'est pas en direct.
// `rappels` : { descriptionDeLaPartie() → partie de ecrireLInvitation, ouvrirPartie(id), demarrerLaPartie(partie, direct),
// confirmer(...) de interface/confirmation.js, sonnerLeMessage(), aidesPermises() (pas en Tournoi), enregistrer(),
// aidesOuvertes(), machineDe(camp) et machineEnMarche(camp), nommer(camp, nom), definirNomsPermis(predicat),
// inverserLesCamps(ouvrir) (la partie enregistree inversee, puis rouverte), ouvrirLaSuiteIciSeul() (la partie suivante, deja notee, ici seulement), montrerLeLienAilleurs(cle, texte) de interface/direct-lien-ailleurs.js, proposerLaNouvelleVersion(message) }.
function demarrerDirect(elements, partie, direct, rappels) {
  let connecte = false;
  let coupsPartages = 0;
  let enReception = false;
  let coupure = null; // 'silence', 'coupe', 'attente'... tant que l'autre n'est pas revenu
  let finPartagee = false;
  let demandeEnAttente = null; // « Annulation demandée à… », dans le cadre du haut jusqu'a sa reponse ou au coup suivant
  let dejaRelies = false; // au moins une fois, depuis que cette page est ouverte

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
  const boite = demarrerLaBoiteDuDirect(elements, direct, liaison, { noterADistance, descriptionDeLaPartie: rappels.descriptionDeLaPartie, estRelie: () => connecte, estFinie: finie, dejaCommencee: () => dejaRelies || coupsDeLaPartie(arbre()).length > 0, deconnecter });
  const { montrerLaReconnexion, repondreALInvitation } = boite;
  // Le cadre du haut, et derriere lui le decompte avant la veille (interface/direct-mise-en-veille.js).
  let dernierEtat = null;
  let decompte = null;
  function montrerLEtat(texte, classe = '', suite = () => []) {
    dernierEtat = [texte, classe, suite];
    boite.montrerLEtat(texte, classe, () => [...suite(), ...(decompte ? [` · veille dans ${decompte}`] : [])]);
  }
  let minutesAffichees = null;
  const veille = demarrerLaMiseEnVeille(elements.veille, {
    surDecompte(reste) {
      decompte = reste === null ? null : texteDuDecompte(reste);
      if (dernierEtat) montrerLEtat(...dernierEtat);
      // La pause du plateau, une fois par minute : elle se redessine en entier.
      const minutes = reste === null ? null : Math.ceil(reste / MILLISECONDES_PAR_MINUTE_DE_VEILLE);
      if (minutes !== minutesAffichees && (coupure === 'attente' || coupure === 'silence')) expliquerLaPause(coupure, minutes);
      minutesAffichees = minutes;
    },
    endormir() {
      liaison.fermer();
      connecte = false;
      actualiserLePlateau();
      if (finie()) return montrerLEtat('Partie finie');
      coupure = 'veille';
      partie.mettreEnPause(true);
      expliquerLaPause('veille');
      montrerLEtat(`En veille : prévenez ${nomDeLAutre()} par un message hors KAAH, puis touchez ici pour reprendre`, 'direct-coupe');
    },
  });
  const nomDeLAutre = () => rappels.descriptionDeLaPartie().joueurs[couleurAdverse(direct.camp)];

  const invitations = demarrerLesInvitations(direct, boite, rappels);
  const chat = demarrerLeChatEnDirect(elements.chat, { envoyer, nomDeLAutre, sonner: rappels.sonnerLeMessage });

  const aides = demarrerLesAidesEnDirect({
    envoyer,
    estRelie: () => connecte,
    permises: () => rappels.aidesPermises() && !finie(),
    aidesOuvertes: rappels.aidesOuvertes,
    monNom: () => rappels.descriptionDeLaPartie().joueurs[direct.camp],
    annoncer: chat.annoncerDesAides,
    surLesAides: (_, nom) => {
      if (typeof nom === 'string' && nom !== nomDeLAutre()) rappels.nommer(couleurAdverse(direct.camp), nom);
      if (connecte) montrerLEtatRelie();
    },
  });

  function montrerLEtatRelie() {
    if (finie()) return montrerLEtat('Partie finie', 'direct-connecte');
    if (demandeEnAttente) return montrerLEtat(demandeEnAttente, 'direct-connecte');
    const siennes = aides.siennes();
    if (!siennes.length) return montrerLEtat(`En direct avec ${nomDeLAutre()} — vous : ${NOM_CAMP[direct.camp]}`, 'direct-connecte');
    montrerLEtat(`En direct avec ${nomDeLAutre()}`, 'direct-connecte', () => [' · 👁 ', ...nomsDesAides(siennes)]);
  }
  function attendreSaReponse(texte) {
    if (demandeEnAttente === texte) return;
    demandeEnAttente = texte;
    if (connecte) montrerLEtatRelie();
  }
  const suites = demarrerLesSuitesDuDirect({ direct, liaison, montrerLEtat, montrerLEtatRelie, nomDeLAutre, finie, estRelie: () => connecte, arreterLesPendules: () => partie.mettreEnPause(true), deconnecter }, rappels);

  // Les reglages de la partie, caches tant qu'elle se joue (styles.css, .mode-direct) ; les aides : .direct-sans-aides.
  function actualiser() {
    document.body.classList.toggle('mode-direct', !finie());
    aides.actualiserLesBoutons();
    boite.montrerLeTemoin(connecte || !finie());
    chat.actualiser(connecte || !finie(), connecte);
  }
  // `demande` : l'autre doit renvoyer le sien (apres une coupure qu'il n'a peut-etre pas vue).
  const envoyerMonEtat = (demande = false) => envoyer({ t: 'etat', cle: direct.cle, coups: coupsDeLaPartie(arbre()), fin: laFin(), temps: temps(), demande, inversions: direct.inversions ?? 0, ...aides.monEtat() });
  function surEtat(etat, secondes) {
    // A distance seulement : sans relais, rien ne se depense a attendre.
    if (['attente', 'silence', 'injoignable'].includes(etat) && liaison.relais()) veille.absent();
    else veille.present(etat === 'connecte' || etat === 'retour');
    if (etat === 'connecte') return envoyerMonEtat();
    if (etat === 'retour') return envoyerMonEtat(true);
    // A distance, avant la premiere rencontre : rien n'est coupe.
    if (etat === 'attente') {
      if (connecte || finie()) return;
      montrerLEtat(`En attente de ${nomDeLAutre()}`);
      if (coupure === 'attente' || arbre().cheminOrigine.length === 0) return;
      coupure = 'attente'; // une partie deja commencee : le plateau dit comment la reprendre
      partie.mettreEnPause(true);
      return expliquerLaPause('attente');
    }
    if (etat === 'injoignable') return connecte || finie() || montrerLEtat(navigator.onLine ? 'Relais injoignable : KAAH réessaie' : 'Pas d’internet : KAAH réessaie', 'direct-coupe');
    const etait = connecte;
    // La suite d'un silence deja annonce : seulement les secondes.
    if (coupure === 'silence' && etat === 'silence') return finie() || montrerLEtat(texteDuSilence(secondes), 'direct-coupe');
    coupure = etat === 'echec' ? null : etat; // un echec : ils n'ont jamais ete relies
    connecte = false;
    demandeEnAttente = null;
    actualiserLePlateau();
    actualiser();
    if (finie()) return montrerLEtat('Partie finie');
    partie.mettreEnPause(true);
    expliquerLaPause(etat);
    if (etat === 'silence') {
      navigator.vibrate?.(VIBRATION_DE_LA_COUPURE_MS);
      return montrerLEtat(texteDuSilence(secondes), 'direct-coupe');
    }
    montrerLEtat(etat === 'deconnecte' ? 'Déconnecté : touchez ici pour reprendre' : etait || etat === 'coupe' ? 'Coupé : touchez ici pour reprendre' : 'Les deux appareils ne se trouvent pas', 'direct-coupe');
    if (etat === 'echec' || etat === 'coupe') montrerLaReconnexion();
  }
  const expliquerLaPause = (etat, minutesAvantLaVeille = minutesAffichees) => PAUSES_DU_DIRECT[etat] && partie.expliquerLaPause(...PAUSES_DU_DIRECT[etat](nomDeLAutre(), liaison.estSansReseau(), liaison.relais()?.place, minutesAvantLaVeille));
  const texteDuSilence = (secondes) => (liaison.estSansReseau() ? `Votre appareil n’a plus de réseau (${secondes} s)` : `Plus de nouvelles de ${nomDeLAutre()} depuis ${secondes} s`);
  // Dans le fichier de la partie : son titre dit comment la reprendre (moteur/nom-partie.js).
  function noterADistance(oui) {
    if (Boolean(direct.aDistance) === oui) return;
    direct.aDistance = oui;
    rappels.enregistrer();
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
    actualiser();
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
    attendreSaReponse,
    surRetrait: (restants) => {
      coupsPartages = restants;
    },
  });

  const inversion = direct && demarrerLInversionEnDirect(direct.inversions ?? 0, {
    envoyer,
    nomDeLAutre,
    confirmer: rappels.confirmer,
    estRelie: () => connecte,
    nombreDeCoups: () => coupsDeLaPartie(arbre()).length,
    enCours: () => !finie(),
    inverserIci: () => {
      suites.quitterLaPage();
      rappels.inverserLesCamps(laPageDeLaPartieSuivante);
    },
    attendreSaReponse,
  });

  function accorderLesParties({ cle, coups, fin, temps: tempsDeLAutre, inversions, ...reste }) {
    if (cle !== direct.cle) return desaccord('l’autre appareil joue une autre partie');
    if (inversion.rattraper(inversions, envoyerMonEtat)) return;
    aides.recevoir(reste);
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
    dejaRelies = true;
    demandeEnAttente = null; // sa boite se ferme en se retrouvant : a redemander
    if (!liaison.relais()) oublierLeRelais(direct.cle); // relies par QR : la partie continue dans la meme piece
    noterADistance(Boolean(liaison.relais()));
    // Les deux repartent ensemble : le premier qui touche une pendule la lance chez l'autre aussi.
    partie.mettreEnPause(true);
    actualiserLePlateau();
    actualiser();
    if (coupure) expliquerLaPause('retour');
    coupure = null;
    montrerLEtatRelie();
    // Aussi l'Aide et Mes parties, que KAAH ouvre au demarrage selon le profil : on est la pour jouer.
    for (const ouvert of document.querySelectorAll('dialog[open]')) ouvert.close();
  }

  function surMessage(message) {
    if (message.t === 'etat') {
      if (message.demande) envoyerMonEtat();
      return accorderLesParties(message);
    }
    if (message.t === 'chat') return chat.recevoir(message);
    if (!connecte) return;
    if (message.t === 'aides') return aides.recevoir(message);
    if (message.t === 'coup') {
      if (finie()) return;
      const { coup, erreur } = lireLeCoupRecu(arbre(), direct.camp, message);
      if (erreur) return desaccord(erreur);
      recevoir(() => {
        partie.mettreEnPause(false); // il a joue : sa pendule tournait
        partie.jouerCoupRecu(coup, message.temps);
      });
      coupsPartages = message.numero;
      attendreSaReponse(null); // il a joue plutot que de repondre
    } else if (message.t === 'fin' && !finie()) {
      finPartagee = true;
      recevoir(() => partie.terminerLaPartie(message.statut, message.perdant));
      montrerLEtat('Partie finie', 'direct-connecte');
    } else if (message.t === 'pause' && !finie()) {
      partie.mettreEnPause(message.enPause);
      partie.recalerLesPendules(message.temps);
    } else if (message.t === 'nulle' && !finie()) {
      rappels.confirmer(`${nomDeLAutre()} propose la nulle. L'accepter ?`, () => finie() || partie.terminerLaPartie('D'), 'Accepter', { texte: 'Refuser', titre: 'La partie continue', surRefus: () => envoyer({ t: 'nulle-refusee' }) }, { confirmerVert: true, boutonObligatoire: true });
    } else if (message.t === 'nulle-refusee') {
      attendreSaReponse(null);
      window.alert(`${nomDeLAutre()} refuse la nulle.`);
    } else if (message.t === 'depart') {
      liaison.fermer();
      surEtat('deconnecte');
      window.alert(`${nomDeLAutre()} s'est déconnecté.`);
      if (finie()) return;
      // A distance, on reste dans la salle : il suffit que l'autre y revienne.
      if (relaisDeLaPartie(direct.cle)) setTimeout(boite.rejoindre, DELAI_AVANT_DE_L_ATTENDRE_MS);
      montrerLaReconnexion();
    } else if (message.t.startsWith('annuler')) {
      annulation.recevoir(message);
    } else if (message.t.startsWith('inverser')) {
      inversion.recevoir(message);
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
    if (!finPartagee && coupsPartages < coups.length) attendreSaReponse(null);
    if (!finPartagee) while (coupsPartages < coups.length) envoyer({ t: 'coup', numero: coupsPartages + 1, coup: coups[coupsPartages++], temps: temps() });
    const fin = laFin();
    if (!fin || finPartagee) return;
    finPartagee = true;
    if (fin.statut !== 'N') envoyer({ t: 'fin', ...fin }); // les 6 ejections se voient deja chez l'autre
    montrerLEtat('Partie finie', 'direct-connecte');
  }

  function reprendre() {
    actualiser();
    if (finie()) return;
    // Dans le cadre d'une partie suivante : le quitter autrement (Mes parties, une autre partie) coupe la liaison.
    window.addEventListener('pagehide', () => suites.enchaine() || liaison.fermer());
    partie.interdireLesSuppressions();
    partie.definirDefaiteAuTempsAdmise((camp) => connecte && camp === direct.camp);
    partie.definirTempsInsuspendable(); // la boite du nom arreterait les pendules d'un seul appareil
    partie.definirPauseSansRideau(() => false);
    rappels.definirNomsPermis((camp) => camp === direct.camp || finie());
    aides.demarrer();
    partie.definirSurPause((enPause) => suites.enchaine() || envoyer({ t: 'pause', enPause, temps: temps() }));
    partie.definirClicSurPendule(() => {
      if (connecte || finie()) return false;
      // Pendant un silence, refaire les QR couperait une liaison qui peut encore revenir.
      if (coupure !== 'silence') boite.rouvrir();
      return true;
    });
    partie.definirFinPermise((camp) => camp === direct.camp || finie());
    partie.definirFinDemandee((statut, terminer) => {
      if (statut !== 'D' || finie()) return terminer(statut);
      envoyer({ t: 'nulle' });
      attendreSaReponse(`Nulle proposée à ${nomDeLAutre()} : attendez sa réponse`);
    });
    // Les ronds de l'adversaire en gris, comme ceux d'une machine (saab, 2026-12-13) : ses billes ne se jouent pas d'ici.
    const peutToucher = (camp) => camp === direct.camp && !rappels.machineEnMarche(camp);
    partie.definirTraitDeLaMachine(() => !finie() && !peutToucher(etatCourant(arbre()).joueurAuTrait));
    actualiserLePlateau();
    montrerLEtat('Pas relié : touchez ici', 'direct-coupe');
    if (liaison.relais()) garderLeRelais(direct.cle, liaison.relais()); // une Revanche reste dans la salle de la premiere partie
    noterADistance(Boolean(relaisDeLaPartie(direct.cle)));
    liaison.ecouter({ surEtat, surMessage });
    // Une partie qui suit (Revanche...) : deja relies, l'autre appareil finit seulement d'ouvrir la sienne (saab, 2026-12-13 : « la
    // fenêtre "Montrer le QR" s'affiche inutilement »).
    if (liaison.estOuverte()) return connecte || montrerLEtat('En attente de l’autre appareil');
    const recue = invitations.prendreLInvitationRecue();
    if (recue?.cle === direct.cle) repondreALInvitation(recue.connexion);
    else if (relaisDeLaPartie(direct.cle)) boite.rejoindre();
    else if (direct.hote) montrerLaReconnexion();
  }

  return { creer: invitations.creer, surChangement, demanderLInversion: () => inversion.demander(), proposerLaSuite: suites.proposer, signalerUneAide: aides.signaler, ouvrirLeLien: invitations.ouvrirLeLien, reprendre: () => direct && reprendre() };
}
