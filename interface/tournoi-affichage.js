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
const LIBELLES_DES_FINS = { billes: 'Score', abandon: 'Abandon', temps: 'Temps', forfait: 'Forfait', nulle: 'Nulle' };
function menuDeLaFin(resultat, billesMax) {
  const choisie = resultat?.fin ?? 'billes';
  const permises = finsPermises(resultat?.billesNoir ?? 0, resultat?.billesBlanc ?? 0, billesMax);
  const options = FINS_DE_PARTIE.map((fin) => `<option value="${fin}"${fin === choisie ? ' selected' : ''}${permises.includes(fin) ? '' : ' disabled'}>${LIBELLES_DES_FINS[fin]}</option>`);
  return `<select class="fin-tournoi" aria-label="Fin de la partie" title="Comment la partie a fini : score, abandon, temps, forfait, nulle">${options.join('')}</select>`;
}

// Une ligne par partie : la revanche (↺) inverse les couleurs (moteur/tournoi-suisse.js, joueursDeLaPartie).
function htmlDeLaPartie(rencontre, table, numeroPartie, niveaux, billesMax, niveauxParBille, jointe, avecLeQr) {
  const resultat = rencontre.resultats[numeroPartie - 1];
  const joueurs = joueursDeLaPartie(rencontre, numeroPartie);
  const billes = (camp) => (resultat ? resultat[camp === 'noir' ? 'billesNoir' : 'billesBlanc'] : '');
  const nom = (camp) =>
    `<button class="nom-tournoi${classeDuNom(resultat, camp) ? ` ${classeDuNom(resultat, camp)}` : ''}" type="button" data-camp="${camp}" title="Touchez le gagnant de cette partie ; touché de nouveau : résultat effacé">${camp === 'noir' ? '⚫' : '⚪'} ${nomAffiche(joueurs[camp], niveaux)}${marqueDuHandicap(rencontre, joueurs[camp], niveaux, niveauxParBille)}</button>`;
  // − et + (saab : « sur un tél c'est parfois compliqué le clavier ») ; le clavier reste possible. Le score s'ecrit comme
  // dans le nom des parties (saab : « Billes Noir/Blanc avec un '-' qui sont celles qu'on trouve dans la notation des
  // parties ») : les noires sorties, puis les blanches. Les noires sorties, Blanc les a ejectees : data-camp, le camp qui
  // ejecte (interface/tournoi.js, noterLaLigne).
  const champ = (camp, libelle) =>
    `<span class="nombre-avec-boutons billes-avec-pas" title="Billes sorties de ce camp à la fin de la partie (− et +, ou au clavier)"><button class="bouton-pas pas-billes" type="button" data-pas="-1" aria-label="Moins">−</button><input class="billes-tournoi" type="number" min="0" max="${billesMax}" step="1" inputmode="numeric" data-camp="${camp}" value="${billes(camp)}" aria-label="${libelle}" /><button class="bouton-pas pas-billes" type="button" data-pas="1" aria-label="Plus">+</button></span>`;
  const score = `<span class="score-tournoi"><span>-</span>${champ('blanc', 'Billes noires sorties')}<span>-</span>${champ('noir', 'Billes blanches sorties')}</span>`;
  const numero = `${numeroPartie === 1 ? table : '↺'}${jointe ? ' <span class="partie-jointe">📄</span>' : ''} <button class="jouer-la-table" type="button" title="Jouer cette partie sur cet appareil : elle démarre toute réglée (joueurs, couleurs, départ, handicap) et son résultat se note tout seul">▶</button>${avecLeQr ? '<button class="qr-de-la-table" type="button" title="QR code de la table : le joueur le photographie avec son téléphone, la partie s’y ouvre (puis la revanche par Partie suivante)">QR</button>' : ''}`;
  const classes = [numeroPartie > 1 ? 'revanche-tournoi' : '', resultat ? '' : 'partie-a-noter'].filter(Boolean).join(' ');
  return `<tr data-table="${table}" data-partie="${numeroPartie}"${classes ? ` class="${classes}"` : ''}><td>${numero}</td><td>${nom('noir')}${boutonDuBerserk(resultat, 'noir')}</td><td>${score}</td><td>${nom('blanc')}${boutonDuBerserk(resultat, 'blanc')}</td><td>${menuDeLaFin(resultat, billesMax)}<span class="toucher-le-gagnant">Touchez le gagnant</span></td></tr>`;
}

// Une ronde qui joue toutes les variantes (interface/tournoi-marathon.js) : leur nom au-dessus de leurs parties.
const htmlDuTitreDeVariante = (nom) => (nom ? `<tr class="titre-de-variante"><td colspan="5">${nom}</td></tr>` : '');

// `billesMax(numeroPartie)` : les billes d'une victoire, le plus qu'un camp puisse ejecter ; `niveauxParBille` : le handicap selon le
// niveau (interface/tournoi-handicap.js) ; `jointes` : les places de la ronde dont la partie est jointe (saab, 2026-12-11 :
// « comment savoir qu'on a bien pris tous les export »), marquees 📄 ;
// `variantesDesParties` : leurs titres (interface/tournoi-marathon.js) ; `avecLeQr(table, partie)` : qrAMontrer.
function htmlDeLaRonde(ronde, niveaux, parties, evenement, billesMax, niveauxParBille, jointes, variantesDesParties, avecLeQr) {
  const jointe = (table, partie) => jointes.some((place) => place.table === table && place.partie === partie);
  const lignes = ronde.rencontres.flatMap((rencontre, index) => rencontre.resultats.map((_, partie) => htmlDuTitreDeVariante(variantesDesParties[partie]) + htmlDeLaPartie(rencontre, index + 1, partie + 1, niveaux, billesMax(partie + 1), niveauxParBille, jointe(index + 1, partie + 1), avecLeQr(index + 1, partie + 1))));
  const exempt = ronde.exempt ? `<p class="note-reglages">Exempt (${parties} point${parties > 1 ? 's' : ''}) : ${nomAffiche(ronde.exempt, niveaux)}</p>` : '';
  const revanche = parties > 1 ? '<p class="note-reglages">↺ : la revanche, couleurs inversées. Chaque partie gagnée vaut 1 point.</p>' : '';
  return `<p class="note-reglages a-noter-tournoi">${texteDesPartiesANoter(ronde)}</p><table class="tableau-historique tableau-tournoi ronde-tournoi"><tr><th title="Le numéro de la table ; ↺ : la partie suivante de la même rencontre">N°</th><th title="Le joueur qui a Noir (joue en premier)">Noir</th><th title="Le score : billes noires sorties - billes blanches sorties">-⚫-⚪</th><th title="Le joueur qui a Blanc">Blanc</th><th title="Comment la partie a fini : score, abandon, temps, forfait, nulle">Fin</th></tr>${lignes.join('')}</table>${exempt}${revanche}${htmlDesHandicapsDeLaRonde(ronde, niveaux, niveauxParBille)}
<p class="note-reglages">Touchez le nom du vainqueur (encore : effacé) : en Score, il prend les billes d'une victoire ; Abandon, Temps, Forfait : il faut le toucher. Vainqueur en vert, perdant en rouge, nulle en bleu.</p>
<p class="note-reglages">Billes -⚫-⚪ : les noires sorties, puis les blanches, comme dans le nom des parties (-6-2).</p>
<p class="note-reglages">▶ : jouer cette partie sur ce téléphone, tout réglé (type, joueurs, départ, handicap). QR : le joueur le photographie, la partie s'ouvre sur son téléphone.</p>
<p class="note-reglages">📄 : la partie est jointe au tournoi (importée ou jouée ici) ; sans 📄, le résultat a été tapé à la main.</p>
<p class="note-reglages">Sur chaque appareil, créez la partie avec le type ${echapperTournoi(evenement)} : les aides se cachent, comme en Ceinture.</p>`;
}

// Les billes d'une victoire sur le plateau du tournoi (moteur/plateau.js) : comptees au gagnant d'un abandon.
const billesDuPlateau = (nomDuPlateau) => (nomDuPlateau === FORME_GRAND_ABALONE.nom ? FORME_GRAND_ABALONE : FORME_ABALONE).ejectionsPourGagner;

// Le nom d'une partie notee : vainqueur en vert, perdant en rouge, nulle en bleu (saab, 2026-12-11 : « lasser le nom en
// vert pour le gagnant et en rouge perdant », « entourer en bleu les Nulle »).
const CLASSES_DES_NOMS = ['vainqueur-tournoi', 'perdant-tournoi', 'nulle-tournoi'];
function classeDuNom(resultat, camp) {
  if (!resultat) return '';
  if (resultat.fin === FIN_NULLE) return 'nulle-tournoi';
  return resultat.vainqueur === camp ? 'vainqueur-tournoi' : 'perdant-tournoi';
}

// La ligne de la ronde apres un changement : le menu Fin (`permises`, moteur/tournoi-verification.js), le vainqueur en
// vert, la marque « a noter » sans resultat.
function montrerLeResultatDeLaLigne(ligne, resultat, permises) {
  const menu = ligne.querySelector('.fin-tournoi');
  for (const option of menu.options) option.disabled = !permises.includes(option.value);
  if (resultat) menu.value = resultat.fin;
  for (const nom of ligne.querySelectorAll('.nom-tournoi')) {
    for (const classe of CLASSES_DES_NOMS) nom.classList.toggle(classe, classe === classeDuNom(resultat, nom.dataset.camp));
  }
  ligne.classList.toggle('partie-a-noter', !resultat);
  // Abandon, Temps, Forfait sans nom touche (saab : « indiquer qu'il faut toucher le gagnant si autre que score »).
  ligne.classList.toggle('gagnant-a-toucher', !resultat && !['billes', FIN_NULLE].includes(menu.value));
}

// Ce qui reste a noter (saab, 2026-12-11 : « rien ne m'indique qu'il en manque ») : en tete de la ronde, sur son onglet,
// et a l'export (moteur/tournoi-verification.js, partiesANoter).
const avecPluriel = (nombre, mot) => `${mot}${nombre > 1 ? 's' : ''}`;
function texteDesPartiesANoter(ronde) {
  const manquantes = partiesANoter(ronde);
  if (!manquantes.length) return '';
  const tables = [...new Set(manquantes.map((place) => place.table))];
  return `À noter : ${manquantes.length} ${avecPluriel(manquantes.length, 'partie')} (${avecPluriel(tables.length, 'table')} ${tables.join(', ')}).`;
}

function htmlDesOngletsDuTournoi(tournoi, onglet, ongletClassement, ongletInfos) {
  // Chaque onglet a son infobulle (saab, 2026-12-11 : « aussi sur Ronde, Classement, Infos »).
  const bouton = (valeur, texte, infobulle) =>
    `<button class="bouton-filtre${onglet === valeur ? ' bouton-actif' : ''}" type="button" data-onglet="${valeur}" title="${infobulle}">${texte}</button>`;
  const infobulleDeLaRonde = (ronde) =>
    ronde.seuls ? 'La série de PZL de la ronde, et les scores : ▶ joue ici, QR envoie les PZL au joueur' : ronde.finale ? 'Les matchs de ce tour de la phase finale : notez les gagnants ; ▶ joue ici, QR envoie la table' : 'Les tables de la ronde : touchez le gagnant de chaque partie ; ▶ joue ici, QR envoie la table';
  const rondes = tournoi.rondes.map((ronde, index) => {
    const manquantes = partiesANoter(ronde).length;
    return bouton(index + 1, `${nomDeLOngletDeLaRonde(ronde, index + 1)}${manquantes ? ` <span class="compte-a-noter">${manquantes} à noter</span>` : ''}`, infobulleDeLaRonde(ronde)); // interface/tournoi-finale.js
  });
  const lieu = [tournoi.lieu, tournoi.variantesSuivantes?.length ? avecNombre(tournoi.variantesSuivantes.length + 1, 'variante') : tournoi.depart?.nom || tournoi.variante].filter(Boolean).map((texte) => ` · ${echapperTournoi(texte)}`).join('');
  const fichiers = tournoi.fichiersDesParties?.length ?? 0;
  const parties = fichiers ? ` · <span>${fichiers} ${avecPluriel(fichiers, 'partie')}</span>` : '';
  return `<b>${echapperTournoi(evenementDuTournoiEnCours(tournoi))}</b>${lieu}${parties} ${rondes.join('')}${bouton(ongletClassement, 'Classement', 'Les points et le départage ; la phase finale une fois toutes les rondes notées')}${bouton(ongletInfos, 'Infos', 'Le nom, le lieu, les joueurs, les pendules du tournoi')}`;
}

// Le message apres Exporter : ce qui manque, ronde par ronde ; vide si tout est note.
function texteDesResultatsManquants(tournoi) {
  const parRonde = tournoi.rondes
    .map((ronde, index) => ({ numero: index + 1, manquantes: partiesANoter(ronde) }))
    .filter((ronde) => ronde.manquantes.length);
  const total = parRonde.reduce((somme, ronde) => somme + ronde.manquantes.length, 0);
  if (!total) return '';
  const detail = parRonde.map((ronde) => `ronde ${ronde.numero} : ${ronde.manquantes.length}`).join(', ');
  return `Exporté, mais il manque ${total} ${avecPluriel(total, 'résultat')} (${detail}).`;
}

// Toucher un nom (saab, 2026-12-11 : « si je remplis les score ça reste 'à noter', je ne comprends pas qui gagne ») :
// en Score, le vainqueur a ejecte les billes d'une victoire, son champ les prend (l'autre, s'il les avait, se vide) ;
// touche encore, son champ se vide. Avec une autre fin, le nom touche est le vainqueur (encore : efface).
function vainqueurDuNomTouche(ligne, campTouche, actuel, billesPourGagner) {
  const dejaVainqueur = actuel?.vainqueur === campTouche;
  const fin = ligne.querySelector('.fin-tournoi').value;
  if (fin === FIN_NULLE) return null; // une nulle n'a pas de vainqueur
  if (fin !== 'billes') return dejaVainqueur ? null : campTouche;
  const champ = (camp) => ligne.querySelector(`.billes-tournoi[data-camp="${camp}"]`);
  const autre = champ(campTouche === 'noir' ? 'blanc' : 'noir');
  if (!dejaVainqueur && Number(autre.value) >= billesPourGagner) autre.value = '';
  champ(campTouche).value = dejaVainqueur ? '' : String(billesPourGagner);
  return null;
}

// Pas de ronde suivante tant que la ronde n'est pas notee : le bouton dit combien il en manque.
function texteDuBoutonRondeSuivante(tournoi) {
  const manquantes = tournoi.rondes.length ? partiesANoter(tournoi.rondes[tournoi.rondes.length - 1]).length : 0;
  // La phase finale (interface/tournoi-finale.js) : ses tours, pas des rondes.
  const texte = aUnePhaseFinale(tournoi) ? 'Tour suivant' : 'Ronde suivante';
  return manquantes ? `${texte} (${manquantes} à noter)` : texte;
}
