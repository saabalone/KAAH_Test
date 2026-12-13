// Un tour de la phase finale en PZL contre le solveur (moteur/tournoi-pzl.js) : en tete du tour, l'organisateur choisit
// Parties ou PZL, les PZL (dans l'ordre ou ils se jouent) et le temps pour tous. Modifiable tant que rien n'est note.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : changerLesPzlDeLaRonde, pzlModifiables, LIMITE_DES_PZL_PAR_DEFAUT
// (moteur/tournoi-pzl.js), duPlateau (moteur/variantes.js), decrireObjectif (interface/puzzles-bandeau.js), optionsDuPlateau
// (interface/tournoi-variantes-suivantes.js), dessinerLaVarianteDuTournoi (interface/tournoi-variante.js), sansAccent,
// echapperTournoi (interface/tournoi-affichage.js), estChezUnJoueur (interface/tournoi-joueurs.js), formeNommee (moteur/plateau.js)
// viennent de fichiers charges avant, ou ne servent qu'a l'affichage.

// Les PZL de cet appareil (index.html, une fois lus) ; ceux de saab (My) ne sont pas sur les autres telephones.
let pzlDuTournoi = [];
const definirLesPzlDuTournoi = (puzzles) => (pzlDuTournoi = puzzles);
const pourLaRonde = ({ nom, texteBrut, plateau }) => ({ nom, position: texteBrut, plateau: plateau ?? FORME_ABALONE.nom });
// Celui que tout telephone a sous ce nom, ou null.
function pzlConnuDePartout(nom) {
  const trouve = pzlDuTournoi.find((puzzle) => !puzzle.my && puzzle.nom === nom);
  return trouve ? pourLaRonde(trouve) : null;
}

// Ce que l'organisateur regarde dans la liste : il le garde quand la ronde se redessine.
let plateauDeLaListeDesPzl = FORME_ABALONE.nom;
let rechercheDansLesPzl = '';
let listeDesPzlOuverte = false;

const htmlDuPzlChoisi = ({ nom }, index, modifiable) => `<div class="pzl-choisi" data-index="${index}"><span>${index + 1}.</span><svg class="apercu-variante-tournoi" data-prefixe="apercu-pzl-${index}"></svg><span class="nom-du-pzl-choisi">${echapperTournoi(nom)}</span>${modifiable ? '<button class="bouton-dialogue bouton-danger enlever-pzl" type="button" title="Enlève ce PZL de la série" aria-label="Enlever">✕</button>' : ''}</div>`;

const htmlDeLaListeDesPzl = () => `<details class="liste-des-pzl"${listeDesPzlOuverte ? ' open' : ''}><summary title="La liste des PZL : touchez-en un pour l’ajouter à la série">Ajouter un PZL</summary>
<label class="ligne-reglage">Plateau <select class="plateau-des-pzl" title="Les PZL de ce plateau : Abalone ou Grand Abalone, à mélanger si on veut">${optionsDuPlateau(plateauDeLaListeDesPzl)}</select></label>
<input class="filtre-variantes-tournoi filtre-des-pzl" type="search" autocomplete="off" placeholder="Chercher un PZL" title="Une partie du nom : Mini, PZL_M, xtr4 (en 4 tours)…" value="${echapperTournoi(rechercheDansLesPzl)}" />
<div class="lignes-variantes-tournoi lignes-des-pzl"></div></details>`;

// « Ce tour : Parties / PZL contre le solveur », puis le choix des PZL (caches chez un joueur : il les verrait avant de jouer).
// Vide hors de la phase finale.
function htmlDuChoixDesPzl(tournoi, numeroRonde) {
  const ronde = tournoi.rondes[numeroRonde - 1];
  if (!ronde.finale && !ronde.seuls) return '';
  return htmlDuChoixDUneSerie(ronde.pzl, pzlModifiables(ronde) && !estChezUnJoueur(tournoi), estChezUnJoueur(tournoi), Boolean(ronde.seuls));
}

const REGLES_D_UN_MATCH = ['Gagne celui qui en réussit le plus ; à égalité, le plus rapide ; encore à égalité, le mieux classé.', 'Les deux joueurs n’ont pas à jouer en même temps ; le second ne doit pas voir jouer le premier.'];
const REGLES_DE_TOUT_EN_PZL = ['Classement : le plus de PZL réussis, puis le moins de temps.', 'Les joueurs n’ont pas à jouer en même temps ; ceux qui attendent ne doivent pas voir jouer les autres.'];

// `pzl` : { limite, puzzles }, ou null pour des parties ; aussi dans le formulaire (interface/tournoi-pzl-prevus.js).
function htmlDuChoixDUneSerie(pzl, modifiable, cacherLesPzl = false, toutEnPzl = false) {
  const bloque = modifiable ? '' : ' disabled';
  // Tout en PZL (moteur/tournoi-tout-pzl.js) : rien a choisir.
  const genre = toutEnPzl ? '' : `<label class="ligne-reglage" title="Comment ce tour se joue : des parties entre les deux joueurs, ou les mêmes PZL pour chacun, en attaque, contre le solveur ; modifiable tant que rien n’est noté">Ce tour <select class="genre-du-tour"${bloque}><option value="parties">Parties</option><option value="pzl"${pzl ? ' selected' : ''}>PZL contre le solveur</option></select></label>`;
  if (!pzl) return `<div class="choix-des-pzl">${genre}${modifiable ? HTML_DES_VARIANTES_DU_TOUR : ''}</div>`; // interface/tournoi-finale-variantes.js
  return `<div class="choix-des-pzl">${genre}
<label class="ligne-reglage" title="Une seule pendule pour toute la série : un PZL raté se recommence et elle continue">Temps pour tous les PZL <input class="limite-des-pzl" type="number" min="1" max="120" step="1" inputmode="numeric" value="${pzl.limite / SECONDES_D_UNE_MINUTE}"${bloque} /> min</label>
${modifiable ? htmlDuChoixDeLaSerie(pzl) : ''}
${cacherLesPzl ? '' : pzl.puzzles.map((puzzle, index) => htmlDuPzlChoisi(puzzle, index, modifiable)).join('')}
${modifiable ? htmlDeLaListeDesPzl() + htmlPourGarderLaSerie(pzl) : ''}
<p class="note-reglages">Chaque joueur attaque les mêmes PZL, dans cet ordre ; le solveur défend.</p>
<p class="note-reglages">Raté : il recommence, la pendule continue. Réussi : il passe au suivant.</p>
${(toutEnPzl ? REGLES_DE_TOUT_EN_PZL : REGLES_D_UN_MATCH).map((regle) => `<p class="note-reglages">${regle}</p>`).join('\n')}</div>`;
}

function montrerLesLignesDesPzl(zone) {
  const lignes = zone.querySelector('.lignes-des-pzl');
  if (!lignes) return;
  const cherche = sansAccent(rechercheDansLesPzl.trim());
  const trouves = duPlateau(pzlDuTournoi, plateauDeLaListeDesPzl).filter(({ nom }) => sansAccent(nom).includes(cherche));
  lignes.innerHTML = trouves.map((puzzle) => `<button class="variante-de-la-liste" type="button" data-pzl="${echapperTournoi(puzzle.nom)}">${puzzle.my ? '(my) ' : ''}${echapperTournoi(puzzle.nom)}</button>`).join('');
}

// Les petits plateaux et la liste, une fois la ronde dessinee.
const montrerLeChoixDesPzl = (contenu, tournoi, numeroRonde) => montrerUneSerie(contenu, tournoi.rondes[numeroRonde - 1]?.pzl);
function montrerUneSerie(contenu, pzl) {
  const zone = contenu.querySelector('.choix-des-pzl');
  if (!zone || !pzl) return;
  const { puzzles } = pzl;
  zone.querySelectorAll('.pzl-choisi svg').forEach((svg, index) => dessinerLaVarianteDuTournoi(svg, puzzles[index].position, formeNommee(puzzles[index].plateau)));
  montrerLesLignesDesPzl(zone);
}

// `changer(tournoi)` : le tour change, et se redessine.
function brancherLeChoixDesPzl(contenu, lireLeTournoiAffiche, ongletActif, changer, confirmer) {
  brancherUneSerie(contenu, () => lireLeTournoiAffiche().rondes[ongletActif() - 1].pzl, (nouveau) => {
    const change = changerLesPzlDeLaRonde(lireLeTournoiAffiche(), ongletActif(), nouveau);
    if (change) changer(change);
  }, confirmer);
}

// `pzl()` : la serie affichee ; `choisir(nouvelle)` : elle change (null : des parties), et se redessine.
function brancherUneSerie(contenu, pzl, choisir, confirmer) {
  brancherLesSeriesPreparees(contenu, pzl, choisir, confirmer); // interface/tournoi-series-pzl.js
  contenu.addEventListener('toggle', (evenement) => {
    if (evenement.target.matches('.liste-des-pzl')) listeDesPzlOuverte = evenement.target.open;
  }, true); // « toggle » ne remonte pas
  contenu.addEventListener('input', (evenement) => {
    if (!evenement.target.matches('.filtre-des-pzl')) return;
    rechercheDansLesPzl = evenement.target.value;
    montrerLesLignesDesPzl(contenu);
  });
  contenu.addEventListener('change', (evenement) => {
    const champ = evenement.target;
    if (champ.matches('.genre-du-tour')) choisir(champ.value === 'pzl' ? { limite: LIMITE_DES_PZL_PAR_DEFAUT, puzzles: [] } : null);
    if (champ.matches('.limite-des-pzl')) choisir({ ...pzl(), limite: Math.max(1, Number(champ.value) || 1) * SECONDES_D_UNE_MINUTE });
    if (!champ.matches('.plateau-des-pzl')) return;
    plateauDeLaListeDesPzl = champ.value;
    montrerLesLignesDesPzl(contenu);
  });
  contenu.addEventListener('click', (evenement) => {
    const ligne = evenement.target.closest('[data-pzl]');
    if (ligne) choisir({ ...pzl(), puzzles: [...pzl().puzzles, pourLaRonde(pzlDuTournoi.find(({ nom }) => nom === ligne.dataset.pzl))] });
    const enlever = evenement.target.closest('.enlever-pzl');
    if (enlever) choisir({ ...pzl(), puzzles: pzl().puzzles.filter((_, index) => index !== Number(enlever.closest('.pzl-choisi').dataset.index)) });
  });
}
