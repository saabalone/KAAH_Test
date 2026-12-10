// L'affichage du tournoi suisse (interface/tournoi.js) : les noms avec leur niveau, une ronde, le classement.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : moteur/tournoi-suisse.js, estUneMachine
// (moteur/historique-joueurs.js), CEINTURES (moteur/entrainement.js) viennent de fichiers charges avant ;
// parcoursDuJoueur (interface/entrainement-partie.js) et classesDeLaCeinture (interface/entrainement-ceintures.js),
// charges apres, ne servent qu'aux clics.

const echapperTournoi = (texte) => String(texte).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
// Le niveau tape (ou retrouve sur cet appareil), avec la pastille de sa ceinture s'il en nomme une.
function niveauDuJoueurAffiche(niveau) {
  if (!niveau) return '';
  const grade = gradeDuNiveau(niveau);
  const pastille = grade === null ? '' : `<span class="${classesDeLaCeinture(CEINTURES[grade])}" style="background:${CEINTURES[grade].couleur}"></span> `;
  return ` <span class="niveau-tournoi">${pastille}${echapperTournoi(niveau)}</span>`;
}
const nomAffiche = (nom, niveaux = {}) => `${estUneMachine(nom) ? '🤖 ' : ''}${echapperTournoi(nom)}${niveauDuJoueurAffiche(niveaux[nom])}`;

// La ceinture en Variantes que CET appareil connait pour ce nom (Entrainement / Ceinture) : celle des joueurs qui s'y
// sont entraines. Les autres tapent la leur apres leur nom.
function ceintureConnueIci(nom) {
  if (estUneMachine(nom)) return null;
  try {
    return CEINTURES[parcoursDuJoueur(nom, 'variantes').ceinture]?.nom ?? null;
  } catch {
    return null;
  }
}

// Les niveaux tapes, completes par les ceintures connues ici.
function niveauxCompletes(noms, niveaux) {
  const complets = { ...niveaux };
  for (const nom of noms) {
    const connue = complets[nom] ? null : ceintureConnueIci(nom);
    if (connue) complets[nom] = connue;
  }
  return complets;
}
const avecSigne = (nombre) => (nombre > 0 ? `+${nombre}` : String(nombre));

// Le numero des tournois de cet appareil (saab, 2026-12-10 : « un n° qui s'incrémente sur chaque tournoi,
// Tournoi_1_découverte ») : le dernier donne, garde a part du tournoi. Un tournoi importe garde le sien sans changer
// ce compteur : celui d'un autre organisateur n'a rien a voir (saab : « si j'importe un tournoi d'un autre organisateur »).
const CLE_NUMERO_TOURNOI = 'kaah-numero-tournoi';
function dernierNumeroDeTournoi() {
  try {
    return Number(window.localStorage.getItem(CLE_NUMERO_TOURNOI)) || 0;
  } catch {
    return 0;
  }
}
function retenirLeNumeroDeTournoi(numero) {
  try {
    if (Number.isInteger(numero) && numero > dernierNumeroDeTournoi()) window.localStorage.setItem(CLE_NUMERO_TOURNOI, String(numero));
  } catch {
    // indisponible : le prochain tournoi reprendra peut-etre ce numero
  }
}
const evenementDuTournoiEnCours = (tournoi) => evenementDuTournoi(tournoi.nom, tournoi.numero ?? null);

// Le bouton Tournoi de Creer partie et de Pendules (saab, 2026-12-10 : « le nom du tournoi il se rajoutera à événement
// sans écrire tournoi ») : sur l'appareil de l'organisateur, il tape le type du tournoi en cours (Tournoi_Decouverte).
function proposerLeTypeDuTournoi(tournoi) {
  for (const bouton of document.querySelectorAll('.bouton-type-de-partie[data-type^="Tournoi"]')) {
    bouton.dataset.type = tournoi ? evenementDuTournoiEnCours(tournoi) : EVENEMENT_TOURNOI;
  }
}

// Comment la partie a fini (moteur/tournoi-suisse.js, FINS_DE_PARTIE).
// Courts : la ligne d'une ronde doit tenir sur un telephone.
const LIBELLES_DES_FINS = { billes: 'Score', abandon: 'Abandon', temps: 'Temps', forfait: 'Forfait' };
function menuDeLaFin(resultat) {
  const choisie = resultat?.fin ?? 'billes';
  const options = FINS_DE_PARTIE.map((fin) => `<option value="${fin}"${fin === choisie ? ' selected' : ''}>${LIBELLES_DES_FINS[fin]}</option>`);
  return `<select class="fin-tournoi" aria-label="Fin de la partie">${options.join('')}</select>`;
}

// Une ligne par partie : la revanche (↺) inverse les couleurs (moteur/tournoi-suisse.js, joueursDeLaPartie).
function htmlDeLaPartie(rencontre, table, numeroPartie, niveaux, billesMax, niveauxParBille) {
  const resultat = rencontre.resultats[numeroPartie - 1];
  const joueurs = joueursDeLaPartie(rencontre, numeroPartie);
  const billes = (camp) => (resultat ? resultat[camp === 'noir' ? 'billesNoir' : 'billesBlanc'] : '');
  const nom = (camp) =>
    `<button class="nom-tournoi${resultat?.vainqueur === camp ? ' vainqueur-tournoi' : ''}" type="button" data-camp="${camp}">${camp === 'noir' ? '⚫' : '⚪'} ${nomAffiche(joueurs[camp], niveaux)}${marqueDuHandicap(rencontre, joueurs[camp], niveaux, niveauxParBille)}</button>`;
  // − et + (saab : « sur un tél c'est parfois compliqué le clavier ») ; le clavier reste possible. Le score s'ecrit comme
  // dans le nom des parties (saab : « Billes Noir/Blanc avec un '-' qui sont celles qu'on trouve dans la notation des
  // parties ») : les noires sorties, puis les blanches. Les noires sorties, Blanc les a ejectees : data-camp, le camp qui
  // ejecte (interface/tournoi.js, noterLaLigne).
  const champ = (camp, libelle) =>
    `<span class="nombre-avec-boutons billes-avec-pas"><button class="bouton-pas pas-billes" type="button" data-pas="-1" aria-label="Moins">−</button><input class="billes-tournoi" type="number" min="0" max="${billesMax}" step="1" inputmode="numeric" data-camp="${camp}" value="${billes(camp)}" aria-label="${libelle}" /><button class="bouton-pas pas-billes" type="button" data-pas="1" aria-label="Plus">+</button></span>`;
  const score = `<span class="score-tournoi"><span>-</span>${champ('blanc', 'Billes noires sorties')}<span>-</span>${champ('noir', 'Billes blanches sorties')}</span>`;
  const numero = numeroPartie === 1 ? String(table) : '↺';
  return `<tr data-table="${table}" data-partie="${numeroPartie}"${numeroPartie > 1 ? ' class="revanche-tournoi"' : ''}><td>${numero}</td><td>${nom('noir')}</td><td>${score}</td><td>${nom('blanc')}</td><td>${menuDeLaFin(resultat)}</td></tr>`;
}

// `billesMax` : les billes d'une victoire, le plus qu'un camp puisse ejecter ; `niveauxParBille` : le handicap selon le
// niveau (interface/tournoi-handicap.js).
function htmlDeLaRonde(ronde, niveaux, parties, evenement, billesMax, niveauxParBille) {
  const lignes = ronde.rencontres.flatMap((rencontre, index) => rencontre.resultats.map((_, partie) => htmlDeLaPartie(rencontre, index + 1, partie + 1, niveaux, billesMax, niveauxParBille)));
  const exempt = ronde.exempt ? `<p class="note-reglages">Exempt (${parties} point${parties > 1 ? 's' : ''}) : ${nomAffiche(ronde.exempt, niveaux)}</p>` : '';
  const revanche = parties > 1 ? '<p class="note-reglages">↺ : la revanche, couleurs inversées. Chaque partie gagnée vaut 1 point.</p>' : '';
  return `<table class="tableau-historique tableau-tournoi ronde-tournoi"><tr><th>N°</th><th>Noir</th><th>-⚫-⚪</th><th>Blanc</th><th>Fin</th></tr>${lignes.join('')}</table>${exempt}${revanche}${htmlDesHandicapsDeLaRonde(ronde, niveaux, niveauxParBille)}
<p class="note-reglages">Touchez le nom du vainqueur (encore : effacé). Billes -⚫-⚪ : les noires sorties, puis les blanches, comme dans le nom des parties (-6-2).</p>
<p class="note-reglages">Sur chaque appareil, créez la partie avec le type ${echapperTournoi(evenement)} : les aides se cachent, comme en Ceinture.</p>`;
}

function htmlDuClassement(tournoi) {
  const lignes = classementDuTournoi(tournoi).map(
    (ligne) =>
      `<tr><td>${ligne.rang}</td><td>${nomAffiche(ligne.nom, tournoi.niveaux ?? {})}</td><td><b>${ligne.points}</b></td><td>${ligne.buchholz}</td><td>${avecSigne(ligne.billes)}</td><td>${ligne.parties}</td></tr>`
  );
  const fin = tournoiFini(tournoi) ? '<p class="note-reglages">Tournoi fini.</p>' : '';
  return `${fin}<table class="tableau-historique tableau-tournoi classement-tournoi"><tr><th>Rang</th><th>Joueur</th><th>Points</th><th>Buchholz</th><th>Billes</th><th>Parties</th></tr>${lignes.join('')}</table>
<p class="note-reglages">Buchholz : la somme des points de tous les adversaires rencontrés.</p>
<p class="note-reglages">À égalité de points, celui qui a affronté les plus forts passe devant.</p>
<p class="note-reglages">Encore égaux : billes éjectées moins billes perdues (colonne Billes).</p>`;
}
