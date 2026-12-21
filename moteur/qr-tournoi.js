// Ce que portent les QR du tournoi (interface/qr-lien.js), le plus court possible (saab, 2026-12-11 : « QR impossible
// avec nom de 2 IA car trop long ») : un QR tient au plus quelques centaines de caracteres (moteur/qr-code.js). Les noms
// restent entiers, car le resultat se range par eux ; mais chacun n'y est qu'une fois (j : les deux joueurs, Noir puis
// Blanc de la 1re partie ; o : 0 si cet ordre, 1 si inverse). La position de la variante, que tout telephone connait,
// n'y est pas ; une position a handicap, ou un depart inconnu, si.
// Une machine n'y a pas son nom, s'il se refait de son choix (saab, 2026-12-11 : « il n'est montré nul part [...] il
// le transforme en KAI++5_Nor_v5El10LaP16Ph2 ») : le choix, que le telephone doit avoir pour la faire jouer, sert de code.
// Lus aussi : ceux des versions 75 et 76, ou chaque partie portait ses noms.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

// Le choix d'une machine en clefs d'une lettre (saab : « on peut raccourcir aussi pour alléger ») ; son moteur aussi.
const CLEFS_COURTES_DU_CHOIX = { role: 'r', niveau: 'n', profil: 'p', reflexionMax: 't', livre: 'l', premiersCoupsVaries: 'c', elagage: 'e', profilKaiga: 'pk', hasard: 'h' };
const MOTEURS_COURTS = { 'kai++': 'k', kaiga: 'g' };
const inverse = (table) => Object.fromEntries(Object.entries(table).map(([long, court]) => [court, long]));
const traduireLesClefs = (objet, table) => Object.fromEntries(Object.entries(objet).map(([clef, valeur]) => [table[clef] ?? clef, valeur]));
function choixCourt(choix) {
  const court = traduireLesClefs(choix, CLEFS_COURTES_DU_CHOIX);
  return court.r in MOTEURS_COURTS ? { ...court, r: MOTEURS_COURTS[court.r] } : court;
}
function choixLong(court) {
  // Ceux de la version 76, deja en clefs longues.
  if ('role' in court) return court;
  const choix = traduireLesClefs(court, inverse(CLEFS_COURTES_DU_CHOIX));
  return choix.role in inverse(MOTEURS_COURTS) ? { ...choix, role: inverse(MOTEURS_COURTS)[choix.role] } : choix;
}

// Les pendules du tournoi en clefs courtes ; `camps` (chaque camp les siennes, moteur/pendules.js) aussi.
const CLEFS_COURTES_DES_PENDULES = { mode: 'm', modeChoisi: 'mc', tempsInitial: 't', bonusParCoup: 'b', bonusParEjection: 'e', delai: 'd', camps: 'c' };
function traduireLesPendules(reglages, table) {
  const traduits = traduireLesClefs(reglages, table);
  // Les camps, sous leur clef traduite (courte a l'envoi, longue a l'arrivee).
  const cleDesCamps = 'camps' in traduits ? 'camps' : CLEFS_COURTES_DES_PENDULES.camps;
  if (traduits[cleDesCamps]) traduits[cleDesCamps] = Object.fromEntries(Object.entries(traduits[cleDesCamps]).map(([camp, valeurs]) => [camp, traduireLesClefs(valeurs, table)]));
  return traduits;
}

const dansLOrdre = (o, j) => (o ? { noir: j[1], blanc: j[0] } : { noir: j[0], blanc: j[1] });

// Deux plateaux peuvent avoir une variante du meme nom.
const cleDeLaVariante = (nom, plateau) => `${plateau}|${nom}`;

// `parties` : [{ evenement, plateau, joueurs, position, nom }] ; `choixDesMachines` : { nom: choix } (interface/tournoi-machines.js) ;
// `positionDeLaVariante(nom, plateau)` : sa position, ou null si ce telephone ne la connait pas ; `nomDuChoix(choix)` : le nom de la
// machine de ce choix (interface/tournoi-machines.js).
function donneesDeLaRencontre(parties, choixDesMachines, positionDeLaVariante, nomDuChoix = () => null) {
  const j = [parties[0].joueurs.noir, parties[0].joueurs.blanc];
  // Chaque nom de variante et chaque position une fois (vs, ps) ; une partie n'en porte que le rang, quand ils changent
  // (le handicap change de camp a chaque partie).
  const vs = [];
  const ps = [];
  const rangDans = (liste, valeur) => (liste.includes(valeur) ? liste.indexOf(valeur) : liste.push(valeur) - 1);
  const positionsDesNoms = new Map();
  // Une rencontre sur plusieurs plateaux (moteur/tournoi-marathon.js) : leurs noms (pls), et le rang quand il change (b).
  const pls = [...new Set(parties.map(({ plateau }) => plateau))];
  const t = parties.map((partie, rang) => {
    const avant = parties[rang - 1] ?? { plateau: parties[0].plateau };
    const memeVariante = avant.nom === partie.nom;
    const cle = cleDeLaVariante(partie.nom, partie.plateau);
    const positionConnue = positionsDesNoms.has(cle) ? positionsDesNoms.get(cle) : positionDeLaVariante(partie.nom, partie.plateau);
    positionsDesNoms.set(cle, partie.position);
    const o = partie.joueurs.noir === j[0] ? 0 : 1;
    const plus = { ...(avant.plateau === partie.plateau ? {} : { b: pls.indexOf(partie.plateau) }), ...(memeVariante ? {} : { v: rangDans(vs, partie.nom) }), ...(positionConnue === partie.position ? {} : { p: rangDans(ps, partie.position) }) };
    return Object.keys(plus).length ? { o, ...plus } : o;
  });
  const choix = j.map((nom) => choixDesMachines?.[nom] ?? 0);
  const jEnvoye = j.map((nom, rang) => (choix[rang] && nomDuChoix(choix[rang]) === nom ? 0 : nom));
  const m = choix.map((unChoix) => (unChoix ? choixCourt(unChoix) : 0));
  // Le format de la ronde (moteur/tournoi-format.js) : c fois dans chaque camp, x parties au plus.
  const format = parties[0].format ? { f: { c: parties[0].format.parCamp, x: parties[0].format.partiesMax } } : {};
  if (parties[0].reglagesPendules) format.r = traduireLesPendules(parties[0].reglagesPendules, CLEFS_COURTES_DES_PENDULES);
  // Sa ronde (moteur/tournoi-table.js) ; les resultats la redisent.
  if (parties[0].ronde) format.n = parties[0].ronde;
  // Le QR d'une variante suivante de la rencontre : des parties y ont deja ete jouees (interface/rencontre-recue.js).
  if (parties[0].numeroPartie > 1) format.k = 1;
  return { e: parties[0].evenement, pl: parties[0].plateau, ...(pls.length > 1 ? { pls } : {}), j: jEnvoye, t, vs, ...(ps.length ? { ps } : {}), ...(m.some(Boolean) ? { m } : {}), ...format };
}

// Les parties d'un QR de table, chacune avec choixDesMachines ({ noir, blanc }, ou null entre humains).
function partiesDeLaRencontreRecue(d, positionDeLaVariante, nomDuChoix = () => null) {
  const ancien = !d.j;
  const choix = ancien ? null : (d.m ?? []).map((court) => court && choixLong(court));
  const j = d.j?.map((nom, rang) => nom || nomDuChoix(choix[rang]));
  const machineDe = (nom) => (ancien ? d.m?.[nom] : choix[j.indexOf(nom)]) || null;
  // Les rangs dans vs et ps ; ceux de la version 76 portaient le nom et la position memes.
  const lire = (liste, valeur) => (typeof valeur === 'number' ? liste[valeur] : valeur);
  const positionsDesNoms = new Map();
  let nom = null;
  let plateau = d.pl;
  return (d.t ?? [d]).map((brut) => {
    const entree = typeof brut === 'number' ? { o: brut } : brut;
    const joueurs = ancien ? { noir: entree.n, blanc: entree.b } : dansLOrdre(entree.o, j);
    if (entree.v !== undefined) nom = lire(d.vs, entree.v);
    if (entree.b !== undefined && d.pls) plateau = d.pls[entree.b];
    const cle = cleDeLaVariante(nom, plateau);
    const connue = positionsDesNoms.has(cle) ? positionsDesNoms.get(cle) : positionDeLaVariante(nom, plateau);
    const position = entree.p !== undefined ? lire(d.ps, entree.p) : connue;
    positionsDesNoms.set(cle, position);
    const choix = { noir: machineDe(joueurs.noir), blanc: machineDe(joueurs.blanc) };
    const format = d.f ? { format: { parCamp: d.f.c, partiesMax: d.f.x } } : {};
    if (d.t && d.n) format.ronde = d.n;
    if (d.k) format.suiteDeRencontre = true;
    if (d.r) format.reglagesPendules = traduireLesPendules(d.r, inverse(CLEFS_COURTES_DES_PENDULES));
    return { evenement: d.e, plateau, joueurs, position, nom, ...format, choixDesMachines: choix.noir || choix.blanc ? choix : null };
  });
}

// `resultats` : [{ resume, date }], toutes les parties finies de la rencontre ; la date (celle du fichier, Date) et les
// joueurs font l'identifiant d'une partie (un QR lu deux fois ne la range pas deux fois).
function donneesDesResultats(resultats) {
  const premier = resultats[0].resume;
  const j = [premier.noir, premier.blanc];
  return {
    e: premier.evenement,
    j,
    ...(premier.ronde ? { n: premier.ronde } : {}),
    // Tours et temps de chaque camp (tn, tb) : le departage (moteur/tournoi-classement.js).
    r: resultats.map(({ resume, date }) => ({ o: resume.noir === j[0] ? 0 : 1, w: resume.vainqueur, sn: resume.ejecteesNoires, sb: resume.ejecteesBlanches, s: resume.statut, d: date, c: resume.tours, tn: resume.tempsNoir, tb: resume.tempsBlanc, bk: resume.berserk, pl: resume.plateau })),
  };
}

// [{ resume, identifiant }].
const resultatsRecus = (d) =>
  (d.r ?? [d]).map((r) => {
    const { noir, blanc } = d.j ? dansLOrdre(r.o, d.j) : { noir: r.n, blanc: r.b };
    return {
      resume: { evenement: d.e, noir, blanc, vainqueur: r.w, ejecteesNoires: r.sn, ejecteesBlanches: r.sb, statut: r.s, tours: r.c, tempsNoir: r.tn, tempsBlanc: r.tb, ...(r.bk ? { berserk: r.bk } : {}), ...(r.pl ? { plateau: r.pl } : {}), ...(d.r && d.n ? { ronde: d.n } : {}) },
      identifiant: d.j ? `${r.d}|${noir}|${blanc}` : r.i,
    };
  });

// Une variante faite pour le tournoi, dans un QR a part, photographie avant celui des tables (saab, 2026-12-11 : « on
// pourrait l'envoyer en un QR à part à tous avant d'envoyer les tables », « une solution de secours qui évite des
// complications ») : le QR d'une table n'a plus a porter sa position. `variante` : { nom, position, plateau }.
const donneesDeLaVariante = ({ nom, position, plateau }) => ({ n: nom, p: position, pl: plateau });
const varianteDuQr = (d) => ({ nom: d.n, position: d.p, plateau: d.pl });
