// L'inscription d'un tournoi (Mes parties > Tournoi) : les listes du lieu et de la variante, l'ajout des joueurs
// connus, et la liste des inscrits, a modifier ou enlever (saab, 2026-12-10 : « il faut pouvoir modifier/supprimer un
// joueur au remplissage du tournoi »). La liste tapee (la zone de texte) reste la seule source : la liste des inscrits
// se refait depuis elle a chaque changement. Moteur : moteur/tournoi-inscription.js.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : moteur/tournoi-inscription.js, lireLesTournois
// (interface/tournois-liste.js), echapperTournoi (interface/tournoi-affichage.js) et lireRegistreDesJoueurs
// (interface/historique-joueurs.js), niveauxCompletes (interface/tournoi-affichage.js) viennent de fichiers charges avant,
// ou sont appeles apres le chargement.

// Les listes des trois champs du lieu (Pays, Ville, Club ; saab : « garder en mémoire la liste de noms utilisé
// Pays/ville/lieu », « pour choisir sans écrire ») : chacune propose ce qui a suivi les champs d'avant dans « Mes
// tournois ». La liste du navigateur (un <datalist>) ne garde que ce qui commence comme ce qu'on tape.
function proposerLesLieux(champs) {
  const tournois = lireLesTournois();
  champs.forEach((champ, index) => {
    const avant = champs.slice(0, index).map((precedent) => precedent.value.trim());
    champ.list.innerHTML = choixDuLieu(tournois, avant).map((choix) => `<option value="${echapperTournoi(choix)}"></option>`).join('');
  });
}

// Saab : « Avertir si des joueurs ont le même nom qu'on ajoute son prénom ou autre pour les différencier » : des
// la saisie (interface/tournoi.js, proposerLesRondes) et en commencant.
const messageDesDoublons = (doublons) =>
  `Deux joueurs du même nom : ${doublons.join(', ')}. Ajoutez un prénom ou une initiale pour les différencier (${doublons[0]} B., ${doublons[0]} C.).`;

// Ajouter un joueur deja connu sans l'ecrire (saab : « idem pour les joueurs comme on les a déjà rentré le menu les
// propose ») : le champ propose ceux des tournois et de l'historique des joueurs (lireRegistreDesJoueurs,
// interface/historique-joueurs.js ; sans les machines des essais) ; Ajouter, ou Entree, le met dans la liste tapee
// `zone`, avec le niveau du menu `menuNiveau` ; deja dans la liste, son niveau change, et `message` le dit.
// Renvoie { proposer() }, a appeler a chaque ouverture.
function demarrerLAjoutDesJoueurs(champ, menuNiveau, bouton, zone, message) {
  let connus = [];
  // Le menu Niveau (saab : « il faut un champ avec menu pour choisir ») : vide, puis les ceintures et les Dan.
  menuNiveau.innerHTML = optionsDesNiveaux();
  const connuTape = () => connus.find((joueur) => sansAccent(joueur.nom) === sansAccent(champ.value.trim()));

  function proposer() {
    const historique = joueursDeLHistorique(Object.values(lireRegistreDesJoueurs().resumes)).filter((joueur) => !joueur.machine);
    connus = joueursConnus(lireLesTournois(), historique.map((joueur) => joueur.nom));
    champ.list.innerHTML = connus.map((joueur) => `<option value="${echapperTournoi(joueur.nom)}">${echapperTournoi(joueur.niveau)}</option>`).join('');
  }
  // Un joueur connu : son dernier niveau, a changer s'il a pris une ceinture depuis (saab : « un joueur connu pourra
  // avoir changé de ceinture, on pourra le changer »). Un niveau tape autrefois a la main entre dans le menu.
  function proposerSonNiveau() {
    menuNiveau.innerHTML = optionsDesNiveaux(connuTape()?.niveau ?? '');
  }
  function ajouter() {
    const nom = connuTape()?.nom ?? champ.value.trim();
    const avant = zone.value;
    const dejaLa = lireLesNomsDuTournoi(avant).noms.some((autre) => sansAccent(autre) === sansAccent(nom));
    zone.value = ajouterUnJoueur(avant, nom, menuNiveau.value);
    zone.dispatchEvent(new Event('input')); // le nombre de rondes conseille suit
    if (nom && dejaLa && zone.value === avant) message.textContent = `${nom} est déjà dans la liste : si c'est un autre joueur, ajoutez son prénom ou une initiale (${nom} B.).`;
    else if (dejaLa) message.textContent = `Niveau de ${nom} : ${menuNiveau.value}.`;
    champ.value = '';
    menuNiveau.value = '';
    champ.focus();
  }
  champ.addEventListener('input', proposerSonNiveau);
  bouton.addEventListener('click', ajouter);
  champ.addEventListener('keydown', (evenement) => {
    if (evenement.key !== 'Enter') return;
    evenement.preventDefault();
    ajouter();
  });
  return { proposer };
}

// Les options d'un menu Niveau : vide, les ceintures et les Dan ; un niveau tape autrefois a la main y entre aussi.
const optionDuNiveau = (niveau, choisi = '') =>
  `<option value="${echapperTournoi(niveau)}"${niveau === choisi ? ' selected' : ''}>${echapperTournoi(niveau)}</option>`;
function optionsDesNiveaux(choisi = '') {
  const niveaux = niveauxAuChoix();
  const autres = choisi && !niveaux.includes(choisi) ? [choisi] : [];
  return `<option value="">Niveau</option>${[...niveaux, ...autres].map((niveau) => optionDuNiveau(niveau, choisi)).join('')}`;
}

// La liste des inscrits sous Ajouter un joueur : une ligne par joueur, son nom a modifier, son menu Niveau, et ✕ pour
// l'enlever. Chaque changement passe par la liste tapee `zone` (puis son evenement input : la liste se refait, les
// rondes conseillees et les doublons suivent, interface/tournoi.js).
function demarrerLaListeDesInscrits(liste, zone) {
  function afficher() {
    const { noms, niveaux } = lireLesNomsDuTournoi(zone.value);
    liste.innerHTML = noms
      .map(
        (nom, index) => `<div class="inscrit-tournoi" data-nom="${echapperTournoi(nom)}"><span class="rang-inscrit">${index + 1}</span>` +
          `<input class="nom-inscrit" type="text" maxlength="${LONGUEUR_MAX_DU_NOM_DE_JOUEUR}" autocomplete="off" value="${echapperTournoi(nom)}" aria-label="Nom" title="Le nom du joueur, 15 caractères au plus ; changé ici, il l’est partout" />` +
          `<select class="niveau-inscrit" aria-label="Niveau" title="Sa ceinture ou son Dan : sert au rangement et au handicap selon le niveau">${optionsDesNiveaux(niveaux[nom] ?? '')}</select>` +
          `<button class="bouton-dialogue bouton-danger enlever-inscrit" type="button" title="Enlève ce joueur du tournoi" aria-label="Enlever">✕</button></div>`
      )
      .join('');
  }
  function changer(texte) {
    zone.value = texte;
    zone.dispatchEvent(new Event('input'));
  }
  liste.addEventListener('change', (evenement) => {
    const ligne = evenement.target.closest('.inscrit-tournoi');
    if (!ligne) return;
    changer(changerLeJoueur(zone.value, ligne.dataset.nom, ligne.querySelector('.nom-inscrit').value, ligne.querySelector('.niveau-inscrit').value));
  });
  liste.addEventListener('click', (evenement) => {
    const enlever = evenement.target.closest('.enlever-inscrit');
    if (enlever) changer(enleverLeJoueur(zone.value, enlever.closest('.inscrit-tournoi').dataset.nom));
  });
  zone.addEventListener('input', afficher);
  return { afficher };
}

// Ranger par niveau : le plus fort en tete (la ronde 1 oppose la moitie haute a la moitie basse) ; les niveaux connus
// sur cet appareil s'ecrivent aussi (interface/tournoi-affichage.js, niveauxCompletes).
function rangerLaListeParNiveau(zone) {
  const { noms, niveaux } = lireLesNomsDuTournoi(zone.value);
  const complets = niveauxCompletes(noms, niveaux);
  const ranges = rangerParNiveau(noms, (nom) => gradeDuNiveau(complets[nom]));
  zone.value = ranges.map((nom) => (complets[nom] ? `${nom} ${SEPARATEUR_DU_NIVEAU} ${complets[nom]}` : nom)).join('\n');
  zone.dispatchEvent(new Event('input'));
}

// L'onglet Infos d'un tournoi commence (saab : « tout doit être modifiable en cas d'erreur ») : son nom, son lieu, sa
// variante, et chaque joueur, son nom et son niveau. Un joueur ne s'enleve pas : il a deja des rencontres (Forfait).
function afficherLesInfos(contenu, tournoi) {
  const champ = (info, valeur, attributs = '') =>
    `<input class="champ-info-tournoi" data-info="${info}" type="text" maxlength="40" autocomplete="off" value="${echapperTournoi(valeur ?? '')}" ${attributs}/>`;
  const [pays = '', ville = '', club = ''] = (tournoi.lieu ?? '').split(SEPARATEUR_DU_LIEU);
  const joueurs = tournoi.joueurs.map(
    (nom) => `<div class="inscrit-tournoi" data-joueur="${echapperTournoi(nom)}"><input class="nom-inscrit" type="text" maxlength="${LONGUEUR_MAX_DU_NOM_DE_JOUEUR}" autocomplete="off" value="${echapperTournoi(nom)}" aria-label="Nom" title="Le nom du joueur, 15 caractères au plus ; changé ici, il l’est partout" />` +
      `<select class="niveau-inscrit" aria-label="Niveau" title="Sa ceinture ou son Dan : sert au rangement et au handicap selon le niveau">${optionsDesNiveaux(tournoi.niveaux?.[nom] ?? '')}</select></div>`
  );
  contenu.innerHTML = `<div class="infos-tournoi">
<label class="ligne-reglage" title="Le nom du tournoi ; vide : la date du jour">Nom ${champ('nom', tournoi.nom)}</label>
<div class="lieu-tournoi" title="Le lieu du tournoi : pays, ville, club (gardés pour les prochains)">${champ('pays', pays, 'list="pays-connus-tournoi" placeholder="Pays" ')}${champ('ville', ville, 'list="villes-connues-tournoi" placeholder="Ville" ')}${champ('club', club, 'list="clubs-connus-tournoi" placeholder="Club" ')}</div>
<div class="ligne-reglage ligne-variante-tournoi">Variante <input type="hidden" data-info="variante" value="${echapperTournoi(tournoi.variante ?? '')}" data-position="${echapperTournoi(tournoi.depart?.position ?? '')}" data-nom="${echapperTournoi(tournoi.depart?.nom ?? '')}" /></div>
<div class="variantes-suivantes" data-prefixe="infos"></div>
${tournoi.variantesSuivantes?.length ? '<p class="note-reglages">Une ronde déjà notée garde la variante qu’elle a jouée.</p>' : ''}
<label class="ligne-reglage" title="Le plus fort de chaque rencontre part avec 1 bille déjà sortie tous les N niveaux d’écart, au plus 5 ; 0 : aucun">Handicap : 1 bille tous les <span class="nombre-avec-boutons"><button class="bouton-pas pas-handicap" type="button" data-pas="-1" aria-label="Moins">−</button><input class="champ-info-tournoi" data-info="niveauxParBille" type="number" min="0" step="1" value="${tournoi.niveauxParBille ?? 0}" /><button class="bouton-pas pas-handicap" type="button" data-pas="1" aria-label="Plus">+</button></span> niveaux d'écart (0 : aucun)</label>
${htmlDesPendulesDesInfos(tournoi)}
${htmlDuBerserkDesInfos(tournoi)}
<p class="note-reglages">Un nom de tournoi changé change le type des parties : à dire aux joueurs.</p>
${joueurs.join('')}
<p class="note-reglages">Un nom changé l'est dans toutes les rondes. Les parties déjà créées sur les téléphones gardent l'ancien : corrigez-le aussi là-bas, sinon Importer des résultats ne les reconnaîtra pas.</p>
</div>`;
  const [champPays, champVille, champClub] = ['pays', 'ville', 'club'].map((info) => contenu.querySelector(`[data-info="${info}"]`));
  proposerLesLieux([champPays, champVille, champClub]);
  proposerLesVariantes(contenu.querySelector('[data-info="variante"]'), plateauDuTournoi(tournoi)); // interface/tournoi-variante.js
}

// Le tournoi corrige par le champ `champ` de l'onglet Infos ; null si le nouveau nom d'un joueur est refuse (vide, ou
// deja celui d'un autre : moteur/tournoi-inscription.js).
function tournoiCorrige(tournoi, champ) {
  const infos = champ.closest('.infos-tournoi');
  const lieu = () => lieuDesChamps(['pays', 'ville', 'club'].map((info) => infos.querySelector(`[data-info="${info}"]`).value));
  if (champ.dataset.info === 'nom') return { ...tournoi, nom: champ.value.trim() || tournoi.nom };
  if (champ.dataset.info === 'variante') return { ...tournoi, variante: champ.value.trim(), depart: departChoisi(champ).depart };
  if (champ.dataset.info === 'niveauxParBille') return { ...tournoi, niveauxParBille: Math.max(0, Number(champ.value) || 0) };
  if (champ.dataset.info === 'pointsDuBerserk') return { ...tournoi, pointsDuBerserk: Number(champ.value) };
  if (champ.dataset.info) return { ...tournoi, lieu: lieu() };
  const joueur = champ.closest('[data-joueur]').dataset.joueur;
  if (champ.matches('.niveau-inscrit')) return changerLeNiveauDuJoueur(tournoi, joueur, champ.value);
  return renommerLeJoueurDuTournoi(tournoi, joueur, champ.value);
}

// Le depart choisi sous la variante (interface/tournoi-depart.js) : { depart: { position, nom } }, ou rien sans handicap.
function departChoisi(champ) {
  return champ.dataset.position ? { depart: { position: champ.dataset.position, nom: champ.dataset.nom } } : {};
}

// Saab, 2026-12-10 : « il faudrait pouvoir faire défiler la page car avec le clavier du tél ça risque d'être juste pour
// voir les champs à remplir ». Le clavier d'un telephone couvre le bas de l'ecran sans retrecir la page : la zone qui
// defile recoit sa hauteur en marge du bas (--hauteur-clavier, styles.css), et le champ touche remonte au tiers haut de
// ce qui reste visible.
const DELAI_DU_CLAVIER = 350; // le temps que le clavier s'ouvre (millisecondes)
const ZONES_QUI_DEFILENT = '#inscription-tournoi, #deroulement-tournoi';
function garderLeChampVisible(dialogue) {
  const vue = window.visualViewport;
  if (!vue) return;
  const ajuster = () => dialogue.style.setProperty('--hauteur-clavier', `${Math.max(0, window.innerHeight - vue.height - vue.offsetTop)}px`);
  vue.addEventListener('resize', ajuster);
  dialogue.addEventListener('focusin', (evenement) => {
    const champ = evenement.target;
    if (!champ.matches('input:not([type="checkbox"]):not([type="hidden"]), textarea')) return;
    window.setTimeout(() => {
      ajuster();
      const zone = champ.closest(ZONES_QUI_DEFILENT);
      if (zone) zone.scrollTop += champ.getBoundingClientRect().top - (vue.offsetTop + vue.height / 3);
    }, DELAI_DU_CLAVIER);
  });
}
