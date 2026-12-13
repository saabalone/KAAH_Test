// Le meme tournoi venu d'un autre appareil (saab, 2026-12-11 : « il faut exporter avec parties vers l'organisateur ») :
// il complete celui d'ici au lieu de le remplacer. Un resultat deja note ici n'est jamais change ; une ronde appariee
// autrement ici reste la notre. Rien n'est modifie sur place.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : scoresDeLaRonde, noterLeScoreDesPzl (moteur/tournoi-pzl.js) ne servent qu'a
// l'appel.

const memesJoueurs = (rencontre, autre) => rencontre.noir === autre.noir && rencontre.blanc === autre.blanc;
const memeAppariement = (ronde, autre) =>
  ronde.exempt === autre.exempt && JSON.stringify(ronde.pzl) === JSON.stringify(autre.pzl) && ronde.rencontres.length === autre.rencontres.length && ronde.rencontres.every((rencontre, index) => memesJoueurs(rencontre, autre.rencontres[index]));
const memeResultat = (resultat, autre) => JSON.stringify(resultat) === JSON.stringify(autre);
const resultatA = (tournoi, place) => tournoi.rondes[place.ronde - 1]?.rencontres[place.table - 1]?.resultats[place.partie - 1] ?? null;
const memePlace = (fichier, autre) => fichier.ronde === autre.ronde && fichier.table === autre.table && fichier.partie === autre.partie;

// { tournoi, ajoutes, differents, rondesAjoutees, rondesDifferentes } : les resultats venus remplir une place vide, ceux
// en desaccord avec ici (ici garde le sien), les rondes appariees la-bas seulement, celles appariees autrement.
function fusionnerLeTournoi(ici, ailleurs) {
  const compte = { ajoutes: 0, differents: 0, rondesAjoutees: 0, rondesDifferentes: 0 };
  const rondes = ici.rondes.map((ronde, indexRonde) => {
    const autre = ailleurs.rondes[indexRonde];
    if (!autre) return ronde;
    if (!memeAppariement(ronde, autre)) {
      compte.rondesDifferentes += 1;
      return ronde;
    }
    if (ronde.pzl) return ronde; // ses scores : plus bas
    const rencontres = ronde.rencontres.map((rencontre, indexTable) => {
      const resultats = rencontre.resultats.map((resultat, indexPartie) => {
        const venu = autre.rencontres[indexTable].resultats[indexPartie];
        if (!venu) return resultat;
        if (!resultat) {
          compte.ajoutes += 1;
          return venu;
        }
        if (!memeResultat(resultat, venu)) compte.differents += 1;
        return resultat;
      });
      return { ...rencontre, resultats };
    });
    return { ...ronde, rencontres };
  });
  // Les PZL : score par score, le gagnant d'un match suit (moteur/tournoi-pzl.js).
  let avecLesScores = { ...ici, rondes };
  rondes.forEach((ronde, index) => {
    if (!ronde.pzl || !ailleurs.rondes[index] || !memeAppariement(ronde, ailleurs.rondes[index])) return;
    const dIci = scoresDeLaRonde(ronde);
    for (const { joueur, score } of scoresDeLaRonde(ailleurs.rondes[index])) {
      const mien = dIci.find((un) => un.joueur === joueur);
      if (!score || !mien) continue;
      if (!mien.score) {
        compte.ajoutes += 1;
        avecLesScores = noterLeScoreDesPzl(avecLesScores, index + 1, joueur, score);
      } else if (!memeResultat(mien.score, score)) compte.differents += 1;
    }
  });
  const completes = [...avecLesScores.rondes];
  // La-bas, l'appariement est alle plus loin : ses rondes suivent, si les precedentes concordent.
  if (!compte.rondesDifferentes) {
    for (const autre of ailleurs.rondes.slice(ici.rondes.length)) {
      completes.push(autre);
      compte.rondesAjoutees += 1;
    }
  }
  const fusion = { ...ici, rondes: completes };
  // Les parties jointes la-bas, la ou ici n'en a pas et ou le resultat est le meme.
  const fichiersIci = ici.fichiersDesParties ?? [];
  const venus = (ailleurs.fichiersDesParties ?? []).filter(
    (fichier) => !fichiersIci.some((autre) => memePlace(fichier, autre)) && memeResultat(resultatA(fusion, fichier), resultatA(ailleurs, fichier))
  );
  if (venus.length) fusion.fichiersDesParties = [...fichiersIci, ...venus];
  return { tournoi: fusion, ...compte };
}
