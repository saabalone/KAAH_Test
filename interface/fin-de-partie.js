// « Fin de partie : Options » (phase 20bis) : ce qu'on peut faire une fois la partie
// terminee, dans une boite qui s'ouvre en touchant le cadre orange du resultat
// (« Gagne Options », « Nulle Options », voir rendu/ligne-joueur.js) — jamais en
// cours de partie ni sur une branche d'analyse (moteur/arbre.js,
// optionsDeFinDisponibles). Trois choix, comme KAAWA (`show_end_options`) :
//   - Revanche (Inverser) : meme position, les joueurs echangent leurs couleurs
//     (noms echanges, suffixe R pour les noms par defaut, plateau retourne en
//     face-a-face : moteur/revanche.js) ;
//   - Same (Meme setup) : meme position, memes noms, memes couleurs ;
//   - Change (Nouvelle variante) : ouvre le choix des variantes ; rien ne demarre
//     avant qu'on ait choisi.
// Revanche et Same demarrent une partie NEUVE : arbre vide, pendules aux valeurs de
// depart, commentaire de depart absent, nouvelle date ; le score d'un handicap
// (billes deja ejectees au depart) est conserve, puisqu'il est dans la position de
// depart. L'ancienne partie reste dans « Mes parties ». Le mecanisme est celui du
// bouton « Charger » des variantes : on pose la position de depart du PROCHAIN
// chargement (interface/sauvegarde.js), puis on recharge la page.
// Une Option se refait dans la partie qu'elle a demarree, tant que personne n'y a
// joue (saab, 2026-10-02 : « par ex. on avait clic Same ») : `optionsDisponibles`
// le dit aussi, et index.html repart alors de la partie finie.
//
// Ce fichier ne contient aucune regle du jeu : celle des noms et de l'orientation est
// dans moteur/revanche.js.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : ce fichier n'appelle que ce que
// lui donne `lecture` (index.html, qui utilise partieSuivante de moteur/revanche.js et
// definirPositionDepartSuivante de interface/sauvegarde.js).

// Une partie de Tournoi (saab, 2026-12-10 : « chaque tél montre un tableau facile à recopier ») : en tete, son
// resultat, celui que demande Mes parties > Tournoi (interface/tournoi.js), et comment elle a fini (LIBELLES_DES_FINS,
// interface/tournoi-affichage.js ; FINS_PAR_STATUT, moteur/tournoi-suisse.js : charges avant, utilises au clic).
const echapperFin = (texte) => String(texte).replaceAll('&', '&amp;').replaceAll('<', '&lt;');
// `suivante` : la partie suivante de la rencontre (interface/tournoi-table.js), ou null.
// Envoyer et le QR du resultat seulement a la derniere partie (saab, 2026-12-11 : « il ne faut envoyer les résultat que qd
// la table est fini ») : ils portent toute la rencontre.
function htmlDuResultatDeTournoi(resume, place, suivante) {
  // Le score comme dans le nom des parties : les noires sorties, puis les blanches (saab : « Billes Noir/Blanc avec un '-' »).
  const ligne = (pion, nom) => `<tr><td>${pion} ${echapperFin(nom)}</td></tr>`;
  const vainqueur = resume.vainqueur === 'nulle' ? 'Nulle' : `Vainqueur : ${resume.vainqueur === 'noir' ? '⚫' : '⚪'} ${echapperFin(resume[resume.vainqueur])}`;
  return `<p class="titre-resultat-tournoi">Pour le tournoi</p>
<table class="tableau-historique tableau-resultat-tournoi">${ligne('⚫', resume.noir)}${ligne('⚪', resume.blanc)}</table>
<p>Billes -⚫-⚪</p>
<p class="vainqueur-resultat-tournoi">-${resume.ejecteesNoires}-${resume.ejecteesBlanches}</p>
<p class="vainqueur-resultat-tournoi">${vainqueur}</p>
<p>Fin : ${LIBELLES_DES_FINS[FINS_PAR_STATUT[resume.statut] ?? 'billes']}</p>
${suivante ? `<button class="bouton-dialogue bouton-valider bouton-suivante-tournoi" type="button">Partie suivante : ⚫ ${echapperFin(suivante.joueurs.noir)} – ⚪ ${echapperFin(suivante.joueurs.blanc)}</button>` : ''}
${place ? `<p class="note-reglages note-tournoi-notee">Noté dans le tournoi : ronde ${place.ronde}, table ${place.table}, partie ${place.partie}.</p>` : suivante ? '' : `<button class="bouton-dialogue bouton-valider bouton-envoyer-tournoi" type="button">Envoyer à l'organisateur</button>
<button class="bouton-dialogue bouton-qr-resultat" type="button">QR du résultat</button>
<p class="note-reglages message-envoi-tournoi">Toutes les parties de la rencontre, dans un seul fichier ; ou il les recopie dans Mes parties > Tournoi.</p>`}`;
}

// `elements` : { dialogue, revanche, same, change, nouveauPzl, fermer, resultatTournoi }. `lecture` :
// { resultatDeTournoi(), placeDansLeTournoi() (ou elle est notee, interface/tournoi-resultats.js), partieSuivanteDuTournoi(resume)
// et jouerLaPartieSuivante(partie) (interface/tournoi-table.js), optionsDisponibles(), suivante(choix) (pose la position de depart du prochain
// chargement, sans recharger), recharger(), ouvrirVariantes(), ouvrirPuzzles() }.
// Nouveau PZL (saab, 2026-10-28 : « En fin de PZL, la boite affiche 'Nouvelle variante' mais
// il faudrait aussi nouveau PZL ») : comme Change, mais la boite des puzzles.
function demarrerFinDePartie(svg, elements, lecture) {
  let suivante = null;
  // En tournoi, seulement ce qui suit : Envoyer, la partie suivante (styles.css, .fin-de-tournoi).
  function ouvrir(enHaut = false) {
    // Retournee vers le joueur du haut s'il est celui qui a touche, en face-a-face : il la lit depuis son cote.
    elements.dialogue.classList.toggle('dialogue-retourne', enHaut && document.body.classList.contains('face-a-face'));
    const resume = lecture.resultatDeTournoi();
    suivante = resume && lecture.partieSuivanteDuTournoi(resume);
    elements.dialogue.classList.toggle('fin-de-tournoi', Boolean(resume));
    elements.resultatTournoi.hidden = !resume;
    elements.resultatTournoi.innerHTML = resume ? htmlDuResultatDeTournoi(resume, lecture.placeDansLeTournoi(), suivante) : '';
    if (!elements.dialogue.open) elements.dialogue.showModal();
  }
  svg.addEventListener('click', (evenement) => {
    const cadre = evenement.target.closest('.nom-tour-cadre');
    if (!cadre || !lecture.optionsDisponibles()) return;
    ouvrir(cadre.closest('.nom-joueur').classList.contains('nom-joueur-en-haut'));
  });
  elements.resultatTournoi.addEventListener('click', (evenement) => {
    if (evenement.target.closest('.bouton-qr-resultat')) lecture.montrerLeQrDuResultat();
    if (!evenement.target.closest('.bouton-suivante-tournoi') || !suivante) return;
    elements.dialogue.close();
    lecture.jouerLaPartieSuivante(suivante);
  });
  // Envoyer a l'organisateur (interface/tournoi-envoi.js) : le partage du telephone, les fichiers deja choisis.
  elements.resultatTournoi.addEventListener('click', (evenement) => {
    if (!evenement.target.closest('.bouton-envoyer-tournoi')) return;
    const message = elements.resultatTournoi.querySelector('.message-envoi-tournoi');
    envoyerLesPartiesALOrganisateur(lecture.resultatDeTournoi(), (texte) => {
      if (texte) message.textContent = texte;
    });
  });

  function partieNeuve(choix) {
    elements.dialogue.close();
    lecture.suivante(choix);
    lecture.recharger();
  }

  elements.revanche.addEventListener('click', () => partieNeuve('revanche'));
  elements.same.addEventListener('click', () => partieNeuve('same'));
  elements.change.addEventListener('click', () => {
    elements.dialogue.close();
    lecture.ouvrirVariantes();
  });
  elements.nouveauPzl.addEventListener('click', () => {
    elements.dialogue.close();
    lecture.ouvrirPuzzles();
  });
  elements.fermer.addEventListener('click', () => elements.dialogue.close());
  return { ouvrir };
}
