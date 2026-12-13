// LES APPARIEMENTS du tournoi suisse (moteur/tournoi-suisse.js, ou sont le format du
// tournoi et le classement) : qui joue contre qui, et avec quelle couleur.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : bilansDesJoueurs,
// peutApparierLaRondeSuivante, partiesParRencontre (moteur/tournoi-suisse.js), classementDuTournoi (moteur/tournoi-classement.js),
// nombreDeRondesPossible (moteur/tournoi-suisse.js) viennent d'un fichier charge avant.

// Ronde 1 : la moitie haute contre la moitie basse (1 contre n/2+1...), pour que
// les premiers inscrits — les plus forts, si on les a tapes dans cet ordre — ne
// se rencontrent pas tout de suite.
function apparierLaPremiereRonde(ordre) {
  const moitie = ordre.length / 2;
  return ordre.slice(0, moitie).map((haut, index) => [haut, ordre[moitie + index]]);
}

// Rondes suivantes : chacun, dans l'ordre du classement, contre le plus proche
// qu'il n'a pas encore rencontre ; si le reste ne s'apparie plus, on essaie le
// suivant (retour en arriere). null : aucun appariement sans revoir un adversaire.
function apparierSansRevoir(ordre, bilans) {
  if (!ordre.length) return [];
  const [premier, ...reste] = ordre;
  for (const adversaire of reste) {
    if (bilans[premier].adversaires.includes(adversaire)) continue;
    const suite = apparierSansRevoir(reste.filter((nom) => nom !== adversaire), bilans);
    if (suite) return [[premier, adversaire], ...suite];
  }
  return null;
}

// Nombre impair : le plus bas classe qui n'a jamais ete exempt, et dont l'absence laisse les autres s'apparier.
function apparierAvecExempt(ordre, apparier, bilans) {
  if (ordre.length % 2 === 0) return { paires: apparier(ordre), exempt: null };
  for (const exempt of [...ordre].reverse()) {
    if (bilans[exempt].exempte) continue;
    const paires = apparier(ordre.filter((nom) => nom !== exempt));
    if (paires) return { paires, exempt };
  }
  return { paires: null, exempt: null };
}

const ecartDeCouleurs = (couleurs) => couleurs.filter((couleur) => couleur === 'noir').length - couleurs.filter((couleur) => couleur === 'blanc').length;

// Noir a celui qui l'a eu le moins souvent ; sinon a celui qui sort de Blanc ;
// sinon, alterne d'une table a l'autre (le mieux classe a Noir a la table 1).
function rencontreEnCouleurs([haut, bas], table, bilans, parties) {
  const ecart = ecartDeCouleurs(bilans[haut].couleurs) - ecartDeCouleurs(bilans[bas].couleurs);
  const derniereHaut = bilans[haut].couleurs.at(-1);
  const derniereBas = bilans[bas].couleurs.at(-1);
  let hautANoir;
  if (ecart !== 0) hautANoir = ecart < 0;
  else if (derniereHaut !== derniereBas) hautANoir = derniereHaut === 'blanc';
  else hautANoir = table % 2 === 0;
  const resultats = Array(parties).fill(null);
  return hautANoir ? { noir: haut, blanc: bas, resultats } : { noir: bas, blanc: haut, resultats };
}

// `format` : celui de la ronde (moteur/tournoi-format.js), ou null : `parties` par rencontre.
function rondeApparieeDansLOrdre(ordre, bilans, apparier, parties, format = null) {
  const { paires, exempt } = apparierAvecExempt(ordre, apparier, bilans);
  if (!paires) return null;
  const nombre = format ? 2 * format.parCamp : parties;
  return { rencontres: paires.map((paire, table) => rencontreEnCouleurs(paire, table, bilans, nombre)), exempt, ...(format ? { format } : {}) };
}

// `parties` : par rencontre (1, ou 2 avec la revanche...) ; `billesPourGagner` : celles du plateau (FORME_ABALONE,
// FORME_GRAND_ABALONE de moteur/plateau.js), comptees au gagnant d'un abandon ; `format` : celui de la 1re ronde
// (moteur/tournoi-format.js), ou null.
function commencerTournoi(nom, joueurs, rondesPrevues, niveaux = {}, parties = 1, billesPourGagner = FORME_ABALONE.ejectionsPourGagner, format = null) {
  const rondesBornees = Math.min(Math.max(1, rondesPrevues), nombreDeRondesPossible(joueurs.length));
  const partiesParRencontre = Math.max(1, parties);
  const vide = { nom, rondesPrevues: rondesBornees, partiesParRencontre, billesPourGagner, joueurs: [...joueurs], niveaux: { ...niveaux }, rondes: [] };
  const ronde = rondeApparieeDansLOrdre(vide.joueurs, bilansDesJoueurs(vide), apparierLaPremiereRonde, partiesParRencontre, format);
  return { ...vide, rondes: [ronde] };
}

// null si la ronde en cours n'est pas finie, si toutes les rondes prevues sont jouees, ou si personne ne peut plus s'apparier.
function apparierLaRondeSuivante(tournoi) {
  if (!peutApparierLaRondeSuivante(tournoi)) return null;
  if (tournoi.rondes.at(-1).seuls) return avecLaSerieSuivante(tournoi); // moteur/tournoi-tout-pzl.js
  const bilans = bilansDesJoueurs(tournoi);
  const ordre = classementDuTournoi(tournoi).map((ligne) => ligne.nom);
  // La ronde suivante garde le format de la derniere ; a changer avant d'y noter (moteur/tournoi-format.js).
  const ronde = rondeApparieeDansLOrdre(ordre, bilans, (restants) => apparierSansRevoir(restants, bilans), partiesParRencontre(tournoi), tournoi.rondes.at(-1).format ?? null);
  return ronde ? { ...tournoi, rondes: [...tournoi.rondes, ronde] } : null;
}
