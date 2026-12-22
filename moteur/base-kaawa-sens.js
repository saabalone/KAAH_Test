// La base de KAAWA ramenee DANS LE SENS DE SA CLE (saab, 2026-12-22 : « oui change, KAAWA n'est pas important »). KAAWA range les
// victoires de Noir de la VRAIE partie ; KAAH, celles du camp ecrit en premier dans la cle (moteur/next-move.js,
// resultatsDansLeSensDeLaCle). La cle ne dit pas si la vraie partie avait echange les camps pour y arriver, mais ses coups
// s'enchainent : une position de depart (aucun coup n'y mene) a Noir au trait, et chaque coup dit si sa position d'arrivee echange
// les camps par rapport a celle d'ou il part. De proche en proche, chaque cle sait ainsi ou etait le vrai Noir. Une cle atteinte des
// deux facons garde la premiere : ses resultats y etaient deja melanges. Sert a la generation seulement (generer-bases-coups.js).
// Pur.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : lirePosition, ecrirePosition (notation.js), couleursDuPlateau, appliquerCoup
// (partie.js), lireCoupNacre, casesDuCoupNacre (notation-coup.js), positionCanonique (permutations.js), lireLigneCsv,
// resultatsDansLeSensDeLaCle (next-move.js) viennent de fichiers charges avant celui-ci.

// Les coups d'une cle vers les autres cles : [{ vers, echange }] ; et le camp qui y joue (celui de ses coups).
function liensDeLaCle(cle, coups, cles) {
  const etat = lirePosition(cle);
  const couleurs = couleursDuPlateau(etat.plateau);
  const liens = [];
  const camps = { noir: 0, blanc: 0 };
  for (const texte of coups) {
    const camp = couleurs[casesDuCoupNacre(texte)?.[0]];
    if (!camp) continue;
    camps[camp]++;
    const coup = lireCoupNacre(couleurs, camp, texte);
    if (!coup) continue;
    const arrivee = appliquerCoup({ ...etat, joueurAuTrait: camp }, coup).etat;
    if (arrivee.vainqueur) continue;
    const { positionReference, campsInverses } = positionCanonique(ecrirePosition(arrivee));
    if (cles.has(positionReference)) liens.push({ vers: positionReference, echange: campsInverses });
  }
  return { liens, campQuiJoue: camps.blanc > camps.noir ? 'blanc' : 'noir' };
}

// Le texte entier du CSV de KAAWA -> le meme, chaque ligne dans le sens de sa cle. Ordre des lignes, entete et fins de ligne gardes.
function baseKaawaDansLeSensDeLaCle(texteCsv) {
  const [entete, ...lignes] = texteCsv.split(/\r?\n/).filter((ligne) => ligne.trim() !== '');
  const lues = lignes.map((ligne) => lireLigneCsv(ligne.trim()));
  const coupsParCle = new Map();
  for (const { position, coup } of lues) coupsParCle.set(position, [...(coupsParCle.get(position) ?? []), coup]);
  const graphe = new Map([...coupsParCle].map(([cle, coups]) => [cle, liensDeLaCle(cle, coups, coupsParCle)]));
  const atteintes = new Set([...graphe.values()].flatMap(({ liens }) => liens.map(({ vers }) => vers)));

  // `noirEnSecond` : le vrai Noir est le camp ecrit en second dans la cle (la vraie partie avait echange les camps).
  const noirEnSecond = new Map();
  const parcourir = (depart) => {
    noirEnSecond.set(depart, graphe.get(depart).campQuiJoue === 'blanc'); // au depart, c'est Noir qui joue
    const aVoir = [depart];
    while (aVoir.length) {
      const cle = aVoir.pop();
      for (const { vers, echange } of graphe.get(cle).liens) {
        if (noirEnSecond.has(vers)) continue;
        noirEnSecond.set(vers, noirEnSecond.get(cle) !== echange);
        aVoir.push(vers);
      }
    }
  };
  for (const cle of graphe.keys()) if (!atteintes.has(cle)) parcourir(cle);
  for (const cle of graphe.keys()) if (!noirEnSecond.has(cle)) parcourir(cle); // des boucles sans depart

  const sortie = lues.map(({ position, coup, victoires, defaites, nulles }) => {
    const sens = resultatsDansLeSensDeLaCle({ victoires, defaites }, noirEnSecond.get(position));
    return [position, coup, sens.victoires, sens.defaites, nulles].join(',');
  });
  const finDeLigne = texteCsv.includes('\r\n') ? '\r\n' : '\n';
  return [entete.trim(), ...sortie].join(finDeLigne) + finDeLigne;
}
