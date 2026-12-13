// La variante et le plateau de chaque RONDE, quel que soit le systeme (suisse, toutes rondes, elimination, phase finale).
// - Plusieurs variantes (saab, 2026-12-13 : « la possibilité de choisir de jouer plusieurs variantes et aussi pouvoir
//   mélanger abalone et GA ») : celle du tournoi a la ronde 1, puis `tournoi.variantesSuivantes`, une par ronde ; a la fin
//   de la liste, elles recommencent. Toutes les tables d'une ronde jouent la meme : personne n'est avantage.
// - Ou toutes a chaque ronde (saab : « pouvoir faire 2 abalone et 2 GA par ronde càd revanche ») :
//   `tournoi.partiesParVariante` parties de la premiere, puis autant de la suivante... ; partiesParRencontre les compte
//   toutes. Une ronde au format « gagner dans chaque camp » n'en joue qu'une, a son tour.
// - Le MARATHON (saab, 2026-12-12 : « Les participants enchaînent plusieurs manches ou plusieurs jeux différents ») : une
//   ronde peut avoir la sienne, a la place. Comme son format (moteur/tournoi-format.js), elle se change tant que rien
//   n'y est note.
//
// Partout les memes champs : `plateau` (le nom de sa forme), `variante` (son nom), `depart` ({ position, nom }, avec un
// handicap).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : formeNommee, FORME_ABALONE (moteur/plateau.js), plateauDuTournoi
// (moteur/tournois-liste.js) ne servent qu'a l'appel.

const rondeSansResultat = (ronde) => !ronde.rencontres.some((rencontre) => rencontre.resultats.some(Boolean));

const aSaVariante = (ronde) => Boolean(ronde?.variante || ronde?.plateau);

// La liste du tournoi, ou celle qu'une ronde notee a jouee (figerLesRondesNotees).
const suiteDesVariantes = (tournoi, ronde) => ronde?.suite ?? [tournoi, ...(tournoi.variantesSuivantes ?? [])];
// Les parties de suite sur la meme variante quand la ronde les joue toutes ; sinon undefined : une variante par ronde.
const partiesParVarianteDeLaRonde = (tournoi, ronde) => (ronde?.format ? undefined : (ronde?.partiesParVariante ?? tournoi.partiesParVariante));
const joueToutesLesVariantes = (tournoi, numeroRonde) => {
  const ronde = tournoi.rondes[numeroRonde - 1];
  return Boolean(partiesParVarianteDeLaRonde(tournoi, ronde)) && !aSaVariante(ronde) && suiteDesVariantes(tournoi, ronde).length > 1;
};

// Celle prevue : a son tour dans la liste. `numeroPartie` (a partir de 1) : celui de la partie dans sa rencontre.
function choixPrevuPourLaRonde(tournoi, numeroRonde, numeroPartie) {
  const ronde = tournoi.rondes[numeroRonde - 1];
  const suite = suiteDesVariantes(tournoi, ronde);
  const parVariante = partiesParVarianteDeLaRonde(tournoi, ronde);
  return suite[(parVariante ? Math.floor((numeroPartie - 1) / parVariante) : numeroRonde - 1) % suite.length];
}
function choixDeLaRonde(tournoi, numeroRonde, numeroPartie = 1) {
  const ronde = tournoi.rondes[numeroRonde - 1];
  return aSaVariante(ronde) ? ronde : choixPrevuPourLaRonde(tournoi, numeroRonde, numeroPartie);
}

// { variante, depart } d'une ronde : les siens, sinon ceux prevus.
function varianteDeLaRonde(tournoi, numeroRonde, numeroPartie = 1) {
  const { variante, depart } = choixDeLaRonde(tournoi, numeroRonde, numeroPartie);
  return { variante, depart };
}

const plateauDeLaRonde = (tournoi, numeroRonde, numeroPartie = 1) => choixDeLaRonde(tournoi, numeroRonde, numeroPartie).plateau ?? plateauDuTournoi(tournoi);

// Le QR de la table se montre-t-il sur la ligne de cette partie ? Quand la ronde joue toutes les variantes, sur la 1re de
// chacune, seulement celle a jouer : les parties d'avant a cette table notees, pas encore toutes les siennes (saab : « pour
// éviter de donner le 2eme QR de la table 1 à la table 2 il faut les masquer tant que le résultat de la table n'est pas arrivé »).
function qrAMontrer(tournoi, numeroRonde, table, numeroPartie) {
  if (!joueToutesLesVariantes(tournoi, numeroRonde)) return numeroPartie === 1;
  const ronde = tournoi.rondes[numeroRonde - 1];
  const parVariante = partiesParVarianteDeLaRonde(tournoi, ronde);
  const avant = numeroPartie - 1;
  if (avant % parVariante) return false;
  const { resultats } = ronde.rencontres[table - 1];
  return resultats.slice(0, avant).every(Boolean) && !resultats.slice(avant, avant + parVariante).every(Boolean);
}

// Regle d'Abalone : la partie est gagnee a 6 billes ejectees, a 10 au Grand Abalone.
function billesDeLaRonde(tournoi, numeroRonde, numeroPartie = 1) {
  const { plateau } = choixDeLaRonde(tournoi, numeroRonde, numeroPartie);
  return plateau ? formeNommee(plateau).ejectionsPourGagner : (tournoi.billesPourGagner ?? FORME_ABALONE.ejectionsPourGagner);
}

const avecLeChoix = (ronde, { plateau, variante, depart }) => ({ ...ronde, ...(plateau ? { plateau } : {}), ...(variante ? { variante } : {}), ...(variante && depart ? { depart } : {}) });

// `choix` : { plateau, variante, depart } ; sans variante, sur le plateau prevu : de nouveau celle prevue. null : la ronde
// a deja un resultat.
function changerLaVarianteDeLaRonde(tournoi, numeroRonde, choix) {
  const ronde = tournoi.rondes[numeroRonde - 1];
  if (!ronde || !rondeSansResultat(ronde)) return null;
  const { plateau, variante, depart, ...sansVariante } = ronde;
  const plateauPrevu = choixPrevuPourLaRonde(tournoi, numeroRonde, 1).plateau ?? plateauDuTournoi(tournoi);
  const commePrevu = !choix.variante && (choix.plateau ?? plateauPrevu) === plateauPrevu;
  const nouvelle = commePrevu ? sansVariante : avecLeChoix(sansVariante, choix);
  return { ...tournoi, rondes: tournoi.rondes.map((autre, index) => (index === numeroRonde - 1 ? nouvelle : autre)) };
}

// Avant de changer la liste des variantes : une ronde ou un resultat est note garde celle qu'elle a jouee (un score a 10
// billes n'aurait plus de sens a l'Abalone).
function figerLesRondesNotees(tournoi) {
  const rondes = tournoi.rondes.map((ronde, index) => {
    if (rondeSansResultat(ronde) || aSaVariante(ronde) || ronde.suite) return ronde;
    if (!joueToutesLesVariantes(tournoi, index + 1)) return avecLeChoix(ronde, { ...varianteDeLaRonde(tournoi, index + 1), plateau: plateauDeLaRonde(tournoi, index + 1) });
    const suite = suiteDesVariantes(tournoi, ronde).map((choix) => avecLeChoix({}, { ...choix, plateau: choix.plateau ?? plateauDuTournoi(tournoi) }));
    return { ...ronde, suite, partiesParVariante: tournoi.partiesParVariante };
  });
  return { ...tournoi, rondes };
}

// La liste des variantes suivantes, et si chaque ronde les joue toutes : les rondes sans resultat prennent leur nombre de
// parties, les autres restent.
function changerLesVariantes(tournoi, liste, toutesAChaqueRonde) {
  const { variantesSuivantes, partiesParVariante, ...reste } = figerLesRondesNotees(tournoi);
  const parVariante = partiesParVariante ?? tournoi.partiesParRencontre ?? 1;
  const partiesParRencontre = toutesAChaqueRonde ? parVariante * (liste.length + 1) : parVariante;
  const sansResultats = (rencontre) => ({ ...rencontre, resultats: Array(partiesParRencontre).fill(null) });
  return {
    ...reste,
    ...(liste.length ? { variantesSuivantes: liste } : {}),
    ...(toutesAChaqueRonde ? { partiesParVariante: parVariante } : {}),
    partiesParRencontre,
    rondes: reste.rondes.map((ronde) => (ronde.format || ronde.suite || !rondeSansResultat(ronde) ? ronde : { ...ronde, rencontres: ronde.rencontres.map(sansResultats) })),
  };
}
