// Les NOUVEAUX JEUX A VALIDER (saab, 2026-10-17 : « si je rajoute des PZL, il faudra les valider dans la plus haute ceinture
// réussie ») : les jeux des ceintures deja acquises que le parcours ne connaissait pas. Connus : ceux des ceintures obtenues (au
// moment ou elles le sont), puis chaque jeu valide en gagnant.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : aucune dependance.

// `actuels` : les jeux des ceintures acquises ; aucun nouveau tant que rien n'est retenu.
function nouveauxJeuxAValider(parcours, actuels) {
  if (!Array.isArray(parcours.jeuxConnus)) return [];
  return actuels.filter((nom) => !parcours.jeuxConnus.includes(nom));
}

const avecDesJeuxConnus = (parcours, noms) => ({ ...parcours, jeuxConnus: [...new Set([...(parcours.jeuxConnus ?? []), ...noms])] });

// Les jeux d'une ceinture obtenue depuis la derniere fois deviennent connus : ils ne sont pas nouveaux, on vient de les jouer pour
// l'avoir (saab, 2026-12-15 : un testeur Rouge avait « ⚠ 43 nouveaux PZL » : tous ceux qu'il n'avait pas joues). `gradeDesJeuxConnus` :
// la ceinture jusqu'ou ils sont retenus ; absent (retenus avant ce correctif), on ne sait plus : tout redevient connu, une fois.
// `candidatsDuGrade(grade)` : les noms des jeux d'un grade. Renvoie le meme parcours si rien ne change.
function jeuxConnusAJour(parcours, candidatsDuGrade) {
  if (!(parcours.ceinture > 0)) return parcours;
  const depuis = Array.isArray(parcours.jeuxConnus) && Number.isInteger(parcours.gradeDesJeuxConnus) ? parcours.gradeDesJeuxConnus + 1 : 0;
  if (depuis > parcours.ceinture) return parcours;
  const grades = Array.from({ length: parcours.ceinture - depuis + 1 }, (_, rang) => depuis + rang);
  return { ...avecDesJeuxConnus(parcours, grades.flatMap(candidatsDuGrade)), gradeDesJeuxConnus: parcours.ceinture };
}
