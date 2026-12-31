// Confirmation avant une action a part entiere (Annuler le dernier coup,
// supprimer une branche de la Sequence, demarrer une nouvelle partie par-
// dessus celle en cours) — remplace window.confirm(). Le bouton de
// confirmation change de mot selon l'action (voir `demander` plus bas) :
// seules les deux premieres sont vraiment irreversibles, "Nouvelle
// partie" ne l'est pas (la partie en cours reste dans "Mes parties"),
// mais merite quand meme un geste de plus contre un clic malencontreux.
//
// CORRIGE (saab : "avec le btn Annulé de Navigation, il faut renommer
// dans le popup le btn Annuler par Refuser, car c'est confus") : une
// boite native window.confirm() affiche les mots du NAVIGATEUR ("OK" /
// "Annuler" en francais), jamais choisis par KAAH — son bouton "Annuler"
// (au sens "je renonce a cette boite") tombe alors juste a cote du bouton
// de navigation "Annuler" (au sens "annuler mon dernier coup") qui vient
// de l'ouvrir, un mot pour deux sens opposes selon lequel on regarde.
// Un <dialog> natif, comme les autres popups de KAAH, permet de choisir
// les mots exactement : "Supprimer" pour confirmer, "Refuser" pour
// decliner — jamais "Annuler" nulle part dans cette boite-ci.
//
// window.confirm() etait SYNCHRONE (bloquait jusqu'a la reponse) ; un
// <dialog> ne l'est pas — `demander` prend donc un rappel, appele
// seulement si l'utilisateur clique "Supprimer", jamais sur "Refuser" ni
// sur Echap (qui ferme le <dialog> sans rien declencher ici, exactement
// comme annuler l'ancienne boite window.confirm).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : traduire (interface/langue.js), illustrerLesBoutonsCites (interface/boutons-cites.js).

// `elements` : { dialogue, message, confirmer, refuser }.
function demarrerConfirmation(elements) {
  let sujetDeLAide = null;
  // boutonVersLAide : interface/renvois-aide.js.
  const versLAide = boutonVersLAide(() => sujetDeLAide);
  versLAide.hidden = true;
  elements.dialogue.append(versLAide);
  let rappelEnCours = null;
  let rappelDeRefus = null;
  let boutonObligatoire = false;

  // Capture puis EFFACE `rappelEnCours` AVANT `dialogue.close()` : fermer
  // un <dialog> declenche son evenement `close` (voir plus bas, qui remet
  // aussi `rappelEnCours` a null) — le lire apres aurait pu le trouver
  // deja efface, et le rappel de confirmation ne se serait pas declenche.
  elements.confirmer.addEventListener('click', () => {
    const rappel = rappelEnCours;
    rappelEnCours = null;
    rappelDeRefus = null;
    elements.dialogue.close();
    rappel?.();
  });

  // Meme precaution que ci-dessus : capture avant `close()`.
  elements.refuser.addEventListener('click', () => {
    const rappel = rappelDeRefus;
    rappelEnCours = null;
    rappelDeRefus = null;
    elements.dialogue.close();
    rappel?.();
  });

  // Fermer par Echap n'appelle ni l'un ni l'autre rappel : on renonce a tout
  // — cette seule ligne couvre Echap ET les deux boutons (deja surs, les
  // rappels y sont deja a null a ce stade).
  // L'evenement `close` arrive en fait un instant APRES `close()` : quand un rappel ouvre aussitot une 2e question dans cette meme
  // boite, il arrive alors qu'elle est deja rouverte, et effacait le rappel de la 2e (saab, 2026-11-26 : « Je n'arrive pas à supprimer
  // les partie du navigateur plein?? » — « Supprimer définitivement » ne faisait plus rien, interface/mes-parties.js). Rouverte : on
  // garde ses rappels.
  elements.dialogue.addEventListener('close', () => {
    if (elements.dialogue.open) return;
    // Un navigateur ferme quand meme au 2e Echap : la question revient.
    if (boutonObligatoire && rappelEnCours) return elements.dialogue.showModal();
    rappelEnCours = null;
    rappelDeRefus = null;
  });

  // Une proposition de l'autre joueur (`boutonObligatoire`) : un clic a cote ou Echap ne la ferme pas — on a pu ne pas l'avoir vue,
  // et l'autre attendrait une reponse (saab, 2026-12-18 : « mieux vaut toucher le btn pour être sur »).
  elements.dialogue.addEventListener('cancel', (evenement) => {
    if (boutonObligatoire) evenement.preventDefault();
  });

  // `message` : la question posee, specifique a l'appelant (annuler un
  // coup et supprimer une branche ne sont pas tout a fait la meme
  // chose, meme si les deux passent par cette seule boite). `surConfirmation`
  // n'est jamais appele de force : seul un vrai clic sur le bouton de
  // confirmation compte. `texteConfirmer` (facultatif, "Supprimer" par
  // defaut) : le mot du bouton de confirmation change selon l'action —
  // "Nouvelle partie" n'est pas une suppression (index.html,
  // #bouton-nouvelle-partie), garder "Supprimer" partout aurait ete faux.
  // `refus` (facultatif, phase 23bis) : { texte, titre (son infobulle), surRefus, cache } — pour une vraie
  // question a deux reponses (« Mini PZL » / « Garder PZL »), ou le refus fait
  // lui aussi quelque chose. Par defaut, "Refuser" ne fait que fermer.
  // Les couleurs (saab, 2026-10-19 : « toujours mettre en vert les boutons qui demandent une
  // validation sans danger, et en rouge ce qui peut être dangereux : chargement si on n'a pas
  // de crédit, effacement de données ») : par defaut la confirmation est dangereuse (rouge)
  // et le refus, sans danger, en vert ; `confirmerVert` : la confirmation n'efface rien
  // (vert), le refus reste neutre ; `refus.danger` : le refus en rouge ; `neutre` : deux
  // choix egaux, sans couleur. `enRouge` : un morceau du message a voir (saab, 2026-10-23 :
  // « (quelques Mo) » en rouge dans la boite Installer, ce que coute le chargement).
  // `titreConfirmer` : l'infobulle du bouton de confirmation (saab, 2026-11-30 : « Mets une infobulle sur Garder pour
  // expliquer ») — un complement, le message dit deja l'essentiel (rien d'important au survol seul).
  // `enCouleur` : [[morceau, classe]...], des morceaux qui ne se traduisent pas (un nom de version) mis en couleur (saab,
  // 2026-12-10 : « mettre le nom de la nouvelle version en couleur et l'ancienne d'une autre couleur »).
  // `versLeHaut` : c'est le joueur du haut qui a touche ; en Face-a-face, la question se tourne vers lui (saab, 2026-12-12).
  // `sujetDAide` : le sujet de l'Aide ou mene le « ? » de la boite ; sans lui, pas de « ? » (saab, 2026-12-31 : « comme c'est la 1ere
  // boite qu'on découvre ça serait bien »).
  function demander(message, surConfirmation, texteConfirmer, refus = {}, { confirmerVert = false, neutre = false, enRouge = null, enCouleur = null, titreConfirmer = '', versLeHaut = false, boutonObligatoire: obligatoire = false, sujetDAide = null } = {}) {
    sujetDeLAide = sujetDAide;
    versLAide.hidden = !sujetDAide;
    boutonObligatoire = obligatoire;
    elements.dialogue.classList.toggle('dialogue-retourne', versLeHaut && document.body.classList.contains('face-a-face'));
    if (enCouleur) ecrireEnCouleur(message, enCouleur);
    else ecrireLeMessage(message, enRouge);
    elements.confirmer.textContent = texteConfirmer ?? 'Supprimer';
    elements.confirmer.title = titreConfirmer;
    elements.refuser.textContent = refus.texte ?? 'Refuser';
    elements.refuser.title = refus.titre ?? 'Ne supprime rien';
    // `refus.cache` : une seule reponse possible (saab, 2026-11-30 : le passage aux reglages par plateau, quand
    // l'ancien reglage d'Abalone etait deja Mars, ne propose que « Garder »).
    elements.refuser.hidden = Boolean(refus.cache);
    elements.confirmer.classList.toggle('confirmation-verte', confirmerVert && !neutre);
    elements.confirmer.classList.toggle('confirmation-neutre', neutre);
    elements.confirmer.classList.toggle('bouton-danger', !confirmerVert && !neutre); // rouge aussi quand le message le cite
    elements.refuser.classList.toggle('bouton-danger', Boolean(refus.danger) && !neutre);
    elements.refuser.classList.toggle('bouton-a-faire', !confirmerVert && !refus.danger && !neutre);
    illustrerLesBoutonsCites(elements.message, [elements.confirmer, elements.refuser]);
    rappelEnCours = surConfirmation;
    rappelDeRefus = refus.surRefus ?? null;
    elements.dialogue.showModal();
  }

  // Le morceau rouge est un texte a part : la traduction le prend seul (interface/langue.js,
  // un noeud de texte a la fois ; donnees/traduction-anglais.js).
  function ecrireLeMessage(message, enRouge) {
    const rang = enRouge ? message.indexOf(enRouge) : -1;
    if (rang < 0) {
      elements.message.textContent = traduire(message) ?? message;
      return;
    }
    const rouge = document.createElement('span');
    rouge.className = 'message-en-rouge';
    rouge.textContent = enRouge;
    elements.message.replaceChildren(message.slice(0, rang), rouge, message.slice(rang + enRouge.length));
  }

  // Le message traduit d'un bloc (interface/langue.js, traduire), puis ses morceaux en couleur : ils sont les memes dans
  // toutes les langues.
  function ecrireEnCouleur(message, enCouleur) {
    let morceaux = [traduire(message) ?? message];
    // Le plus long d'abord : « v68 » ne coupe pas « v68.5 ».
    for (const [texte, classe] of [...enCouleur].sort(([un], [autre]) => autre.length - un.length)) {
      morceaux = morceaux.flatMap((morceau) => {
        if (typeof morceau !== 'string' || !morceau.includes(texte)) return [morceau];
        const [avant, ...apres] = morceau.split(texte);
        const colore = Object.assign(document.createElement('span'), { className: classe, textContent: texte });
        return [avant, colore, apres.join(texte)];
      });
    }
    elements.message.replaceChildren(...morceaux);
  }

  return { demander };
}
