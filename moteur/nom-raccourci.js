// Un nom trop long pour la ligne de son joueur (saab, 2026-12-13 : « nom long tu caches la fin » ; pour une machine, « c'est le début
// qui montre le niveau qui est important »). Le nom lui-meme ne change jamais, seulement ce qui s'affiche.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

const FIN_CACHEE = '…';

// Sans son dernier caractere ; un morceau vide disparait.
function sansLeDernierCaractere(morceaux) {
  const dernier = morceaux.at(-1);
  const reste = [...dernier.texte].slice(0, -1).join('');
  return reste ? [...morceaux.slice(0, -1), { ...dernier, texte: reste }] : morceaux.slice(0, -1);
}
const avecLaFinCachee = (morceaux) => [...morceaux.slice(0, -1), { ...morceaux.at(-1), texte: morceaux.at(-1).texte + FIN_CACHEE }];
const nombreDeCaracteres = (morceaux) => morceaux.reduce((somme, { texte }) => somme + [...texte].length, 0);

// Au plus `longueur` caracteres, « … » compris.
const morceauxLimites = (morceaux, longueur) => morceauxQuiTiennent(morceaux, (courts) => nombreDeCaracteres(courts) <= longueur);

// `morceaux` : [{ texte, couleur }] ; `tient(morceaux)` : vrai s'ils entrent dans la place. Il reste toujours une lettre.
function morceauxQuiTiennent(morceaux, tient) {
  if (tient(morceaux)) return morceaux;
  let courts = morceaux;
  while (nombreDeCaracteres(courts) > 1) {
    courts = sansLeDernierCaractere(courts);
    if (tient(avecLaFinCachee(courts))) break;
  }
  return avecLaFinCachee(courts);
}
