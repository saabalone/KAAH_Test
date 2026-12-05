// Le tableau des TEMPS DE REFLEXION de KAI++ et KAIGA dans l'Aide (moteur/temps-des-machines.js) : la reference, et ceux des coups
// de la machine dans les parties de CET appareil, refait a chaque ouverture de son point de l'Aide (une partie jouee entre-temps y compte).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : tableauDesTemps, TEMPS_DE_REFERENCE_DES_MACHINES (moteur/temps-des-machines.js), NIVEAUX_KAIGA
// (moteur/niveaux-kaiga.js), MOTEUR_DU_GRAND_ABALONE (moteur/ia.js), listerPartiesEnregistrees (interface/sauvegarde.js), secondesLisibles (interface/conseil-temps-ia.js)
// viennent de fichiers charges avant celui-ci, ou sont appeles seulement a l'usage.

// Le niveau tel que le disent les boutons : celui de KAI++, son nombre ; celui de KAIGA, le nom de son echelle (« 3+ ») s'il y est,
// sinon ses tours.
function niveauAffiche({ moteur, niveau, elagage }) {
  if (moteur !== 'KAIGA') return String(niveau);
  const deLEchelle = NIVEAUX_KAIGA.find((un) => un.tours === niveau && un.elagage === elagage);
  return deLEchelle ? deLEchelle.nom : String(niveau);
}

// La reference (le PC de saab), puis, en couleur, les temps de vos parties sur cet appareil des qu'il y en a (saab, 2026-12-05 :
// « qd màj ça met en couleur le nouveau tps ou une nouvelle colonne »).
const SANS_TEMPS = '—';
function remplirTableauDesTempsDesMachines(table) {
  const cellule = (texte, balise, classe = '') => Object.assign(document.createElement(balise), { textContent: texte, className: classe });
  const ligne = (cellules) => {
    const tr = document.createElement('tr');
    tr.append(...cellules);
    return tr;
  };
  const lignes = tableauDesTemps(TEMPS_DE_REFERENCE_DES_MACHINES, listerPartiesEnregistrees());
  table.replaceChildren(
    ligne(['Machine', 'Niveau', 'Élagage', 'PC de référence', 'Vos parties', 'Coups'].map((texte) => cellule(texte, 'th'))),
    ...lignes.map((temps) =>
      ligne([
        cellule(temps.moteur, 'td'),
        cellule(niveauAffiche(temps), 'td'),
        cellule(temps.elagage || 'sans', 'td'),
        cellule(temps.reference === null ? SANS_TEMPS : secondesLisibles(temps.reference), 'td'),
        cellule(temps.vos ? secondesLisibles(temps.vos.mediane) : SANS_TEMPS, 'td', temps.vos ? 'temps-de-vos-parties' : ''),
        cellule(temps.vos ? temps.vos.coups : '', 'td'),
      ])
    )
  );
}

// A chaque ouverture du point de l'Aide.
function brancherLeTableauDesTempsDesMachines(point, table) {
  point.addEventListener('toggle', () => {
    if (point.open) remplirTableauDesTempsDesMachines(table);
  });
}

// Dans la boite d'une machine (interface/conseil-temps-ia.js), le temps de son niveau dans vos parties de `variante` (saab,
// 2026-12-06 : « l'afficher dans la boite en fonction de la variante », « on saura tout de suite ») ; '' sans partie a ce niveau.
// Les parties ne sont relues qu'apres DUREE_DU_CACHE_DES_TEMPS_MS : une frappe dans le temps de reflexion ne les relit pas.
const DUREE_DU_CACHE_DES_TEMPS_MS = 5000;
let cacheDesTemps = { variante: null, quand: 0, lignes: [] };
function tempsDeLaVariante(variante) {
  const maintenant = Date.now();
  if (cacheDesTemps.variante !== variante || maintenant - cacheDesTemps.quand > DUREE_DU_CACHE_DES_TEMPS_MS) {
    cacheDesTemps = { variante, quand: maintenant, lignes: tempsDesMachines(listerPartiesEnregistrees(), variante) };
  }
  return cacheDesTemps.lignes;
}

// `choix` : { role ('kai++' | 'kaiga' | ...), niveau (pour KAIGA, son rang), elagage }.
function reglageDuChoix({ role, niveau, elagage }) {
  if (role === 'kai++') return { moteur: 'KAI++', niveau, elagage: elagage ?? 0 };
  const deKaiga = role === MOTEUR_DU_GRAND_ABALONE ? NIVEAUX_KAIGA[niveau - 1] : null;
  return deKaiga ? { moteur: 'KAIGA', niveau: deKaiga.tours, elagage: deKaiga.elagage } : null;
}

function texteDeVosTempsDansLaVariante(choix, variante) {
  const reglage = variante ? reglageDuChoix(choix) : null;
  if (!reglage) return '';
  const trouve = tempsDeLaVariante(variante).find((ligne) => ligne.moteur === reglage.moteur && ligne.niveau === reglage.niveau && ligne.elagage === reglage.elagage);
  if (!trouve) return '';
  return `Dans vos parties (${variante}), sur cet appareil : d'habitude ${secondesLisibles(trouve.mediane)} par coup, ${secondesLisibles(trouve.quatreVingts)} le plus souvent au plus (${trouve.coups} coup${trouve.coups > 1 ? 's' : ''}).`;
}
