// Ajouter un joueur en cours de tournoi, en bas d'Infos (moteur/tournoi-retard.js) ; hors de la zone .infos-tournoi, dont chaque champ
// corrige le tournoi (interface/tournoi.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : accepteUnRetardataire, ajouterUnJoueurEnRetard (moteur/tournoi-retard.js),
// LONGUEUR_MAX_DU_NOM_DE_JOUEUR (moteur/tournoi-inscription.js), optionsDesNiveaux (interface/tournoi-inscription.js) viennent de
// fichiers charges avant, ou ne servent qu'a l'appel.

function htmlDuJoueurEnRetard(tournoi) {
  if (!accepteUnRetardataire(tournoi)) return '';
  return `<div class="joueur-en-retard"><p class="note-reglages">Un joueur en retard ? Il entre avec 0 point, et joue dès la ronde suivante.</p>
<div class="garder-une-serie"><input class="nom-serie nom-en-retard" type="text" maxlength="${LONGUEUR_MAX_DU_NOM_DE_JOUEUR}" autocomplete="off" list="joueurs-connus-tournoi" placeholder="Ajouter un joueur" title="Le nom du joueur qui arrive, 15 caractères au plus" />
<select class="niveau-en-retard" aria-label="Niveau" title="Sa ceinture ou son Dan : sert au rangement et au handicap selon le niveau">${optionsDesNiveaux()}</select>
<button class="bouton-dialogue ajouter-en-retard" type="button" title="Inscrit ce joueur : 0 point, apparié dès la ronde suivante">Ajouter</button></div></div>`;
}

// `changer(tournoi)` : le joueur inscrit.
function brancherLeJoueurEnRetard(contenu, lireLeTournoiAffiche, changer) {
  contenu.addEventListener('click', (evenement) => {
    const zone = evenement.target.closest('.ajouter-en-retard')?.closest('.joueur-en-retard');
    if (!zone) return;
    const champ = zone.querySelector('.nom-en-retard');
    const avec = ajouterUnJoueurEnRetard(lireLeTournoiAffiche(), champ.value, zone.querySelector('.niveau-en-retard').value);
    if (avec) return changer(avec);
    if (champ.value.trim()) window.alert(`${champ.value.trim()} est déjà dans ce tournoi : ajoutez son prénom ou une initiale.`);
    champ.focus();
  });
}
