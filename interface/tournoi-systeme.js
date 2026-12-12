// Le systeme d'un tournoi, choisi a sa creation (saab, 2026-12-12 : « Il existe plusieurs formats de tournoi, est ce
// qu'on pourrait en ajouter à suisse ») : suisse, toutes rondes (en une poule ou plusieurs), elimination directe. Le
// formulaire ne montre que les reglages du systeme choisi.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : commencerTournoi (moteur/tournoi-suisse-appariement.js),
// nombreDeRondesConseille, nombreDeRondesPossible (moteur/tournoi-suisse.js), commencerToutesRondes, repartirEnPoules,
// rondesDUnePoule, nombreDePoulesPossible, aDesPoules, classementsDesPoules (moteur/tournoi-toutes-rondes.js),
// commencerLElimination, nombreDeToursDeLElimination (moteur/tournoi-elimination.js), formatDuChoix
// (interface/tournoi-format.js) viennent de fichiers charges avant, ou ne servent qu'a l'appel.

const EXPLICATIONS_DES_SYSTEMES = {
  suisse: 'À chaque ronde, chacun joue un adversaire du même nombre de points, jamais deux fois le même. Nombre impair : un exempt, qui marque 1 point.',
  toutesRondes: 'Chacun joue contre tous les autres de sa poule. Toutes les rondes sont appariées dès le début et se jouent dans l’ordre voulu. Nombre impair : chacun se repose une fois, sans point.',
  elimination: 'Une rencontre perdue élimine, jusqu’à la finale. Les têtes de série suivent l’ordre de la liste ; les premières passent le premier tour sans jouer si le nombre de joueurs n’est pas 4, 8, 16…',
};
const TEXTES_DU_BOUTON_COMMENCER = { suisse: 'Apparier la ronde 1', toutesRondes: 'Apparier toutes les rondes', elimination: 'Apparier le premier tour' };

// Le nombre de rondes et de rencontres qu'aura le tournoi, sous les reglages.
function texteDuConseil(systeme, joueurs, nombreDePoules) {
  const nombre = Math.max(2, joueurs.length);
  if (systeme === 'elimination') {
    const tours = nombreDeToursDeLElimination(nombre);
    const exempts = 2 ** tours - nombre;
    const texte = `${avecNombre(tours, 'tour')}, ${avecNombre(nombre - 1, 'rencontre')}.`;
    return exempts ? `${texte} ${avecNombre(exempts, 'joueur')} sans adversaire au premier tour.` : texte;
  }
  if (systeme === 'toutesRondes') {
    const poules = repartirEnPoules(Array.from({ length: nombre }, (_, index) => index), Math.min(nombreDePoules, nombreDePoulesPossible(nombre))).map(rondesDUnePoule);
    const rencontres = poules.flat().reduce((somme, { paires }) => somme + paires.length, 0);
    return `${avecNombre(Math.max(...poules.map((rondes) => rondes.length)), 'ronde')}, ${avecNombre(rencontres, 'rencontre')}.`;
  }
  return `Conseillé : ${avecNombre(nombreDeRondesConseille(nombre), 'ronde')} pour ${avecNombre(joueurs.length, 'joueur')}.`;
}
const avecNombre = (nombre, mot) => `${nombre} ${mot}${nombre > 1 ? 's' : ''}`;

// Les reglages du systeme choisi (`elements` : interface/tournoi.js) ; ceux des autres se cachent.
function montrerLesReglagesDuSysteme(elements, joueurs) {
  const systeme = elements.systeme.value;
  const ligne = (champ) => champ.closest('.ligne-reglage');
  ligne(elements.rondes).hidden = systeme !== 'suisse';
  ligne(elements.poules).hidden = systeme !== 'toutesRondes';
  ligne(elements.berserk).hidden = systeme === 'elimination'; // pas de points
  // Un match d'elimination a toujours un gagnant : pas de nombre de parties fixe.
  ligne(elements.parties).hidden = systeme === 'elimination';
  elements.format.querySelector('option[value="0"]').hidden = systeme === 'elimination';
  if (systeme === 'elimination' && elements.format.value === '0') elements.format.value = '1';
  elements.poules.max = String(nombreDePoulesPossible(Math.max(2, joueurs.length)));
  if (Number(elements.poules.value) > Number(elements.poules.max)) elements.poules.value = elements.poules.max;
  elements.conseil.textContent = texteDuConseil(systeme, joueurs, Number(elements.poules.value) || 1);
  elements.explication.textContent = EXPLICATIONS_DES_SYSTEMES[systeme];
  elements.commencer.textContent = TEXTES_DU_BOUTON_COMMENCER[systeme];
}

// Le tournoi du formulaire, apparie ; `niveaux` : { nom: niveau }.
function tournoiDuSysteme(elements, nom, joueurs, niveaux, billesPourGagner) {
  const format = formatDuChoix(elements.format.value, elements.partiesMax.value);
  const parties = Number(elements.parties.value) || 1;
  if (elements.systeme.value === 'toutesRondes') return commencerToutesRondes(nom, joueurs, Number(elements.poules.value) || 1, niveaux, parties, billesPourGagner, format);
  if (elements.systeme.value === 'elimination') return commencerLElimination(nom, joueurs, niveaux, billesPourGagner, format ?? undefined);
  return commencerTournoi(nom, joueurs, Number(elements.rondes.value) || 1, niveaux, parties, billesPourGagner, format);
}

// Tirer au sort l'ordre de la liste : il fait les poules, les tetes de serie, et la ronde 1 du suisse. Chaque ligne
// garde son niveau.
function tirerLaListeAuSort(zone) {
  const lignes = zone.value.split('\n').filter((ligne) => ligne.trim());
  for (let dernier = lignes.length - 1; dernier > 0; dernier -= 1) {
    const choisi = Math.floor(Math.random() * (dernier + 1));
    [lignes[dernier], lignes[choisi]] = [lignes[choisi], lignes[dernier]];
  }
  zone.value = lignes.join('\n');
  zone.dispatchEvent(new Event('input'));
}

// Sous une ronde : ceux qui n'ont pas d'adversaire, et quelles tables sont a quelle poule.
function htmlDesReposEtDesPoules(tournoi, ronde) {
  const noms = (joueurs) => joueurs.map((nom) => nomAffiche(nom, tournoi.niveaux ?? {})).join(', ');
  const texte = ronde.finale ? 'Sans adversaire à ce tour, au tour suivant :' : 'Au repos :';
  const repos = ronde.repos?.length ? `<p class="note-reglages"><span>${texte}</span> ${noms(ronde.repos)}</p>` : '';
  if (ronde.finale || !aDesPoules(tournoi)) return repos;
  const tables = tournoi.poules.map((poule) => ronde.rencontres.flatMap(({ noir }, index) => (poule.includes(noir) ? [index + 1] : [])).join(', '));
  const poules = tables.map((numeros, index) => (numeros ? `<span>Poule ${LETTRES_DES_POULES[index]} : n° ${numeros}.</span>` : '')).filter(Boolean).join(' ');
  return `<p class="note-reglages">${poules}</p>${repos}`;
}
