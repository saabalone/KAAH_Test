// La REFLEXION D'UNE MACHINE dans les boites de joueur (sorti d'interface/choix-joueurs.js) :
// les paliers des boutons − et +, et la reflexion proposee pour son niveau.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : REFLEXION_SANS_LIMITE_S,
// MACHINE_PAR_DEFAUT (moteur/ia.js), TEMPS_DES_NIVEAUX_KAI_PLUS_S
// (interface/conseil-temps-ia.js) viennent de fichiers charges avant celui-ci.

// Les paliers (secondes), dans les bornes de lireMachine (moteur/ia.js), puis sans limite
// (saab, 2026-10-22 : « il manque des paliers et infini ») : le champ vide, « ∞ ».
const PALIERS_REFLEXION_S = [0.5, 1, 2, 3, 5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 300, REFLEXION_SANS_LIMITE_S];
const rangDuPalier = (secondes) => (secondes === REFLEXION_SANS_LIMITE_S ? Infinity : secondes);

// Le palier au-dessus (sens 1) ou au-dessous (-1) de `valeur`, meme hors palier.
function palierVoisin(valeur, sens) {
  const rang = rangDuPalier(valeur);
  if (sens > 0) return PALIERS_REFLEXION_S.find((palier) => rangDuPalier(palier) > rang) ?? PALIERS_REFLEXION_S.at(-1);
  return PALIERS_REFLEXION_S.findLast((palier) => rangDuPalier(palier) < rang) ?? PALIERS_REFLEXION_S[0];
}

// La reflexion proposee pour un niveau (saab, 2026-10-22 : « le faire évoluer en fonction du
// niveau pour être à peu près sûr de l'atteindre ») : sans limite pour une machine qui elague (saab,
// 2026-11-15 : « pour être sûr d'atteindre le niveau on ne mets pas de limite par défaut ») ; sans
// elagage (« Attention aux profiles sans El »), dont le niveau 8 ne finirait jamais : le premier palier qui couvre MARGE fois
// le temps qui suffit le plus souvent (la mesure du conseil de temps, sur un ordinateur — un
// telephone est plusieurs fois plus lent), jamais moins que l'ancienne reflexion par defaut,
// au plus le dernier palier avant ∞ (la machine joue des que son niveau est fini : une
// reflexion large ne la ralentit pas).
const MARGE_DE_LA_REFLEXION_PROPOSEE = 4;
// KAIGA (phase 37) : un temps selon son niveau (saab, 2026-11-30 : « Ok pour le 2 mais peut être à adapter suivant le
// niveau, par ex. au niveau 4 ou > c'est peut être trop court ») — son calme fait parfois exploser une recherche (71 s pour un
// coup de 2611302203, ses 3 tours prenant d'ordinaire 1 a 7 s) ; un 4e tour depasse souvent 90 s ; au-dela, sans limite (il ne
// les finirait pas) : Arret, dans la boite du nom, lui fait jouer le meilleur coup de la derniere profondeur finie
// (interface/ia.js, chercherAvecKaiga). Un temps se choisit toujours avec − et +.
// Par niveau de l'echelle (moteur/niveaux-kaiga.js ; `rang` : celui du bouton) : 4− cherche 10 s par coup, 4 une vingtaine, le 5
// des minutes (sur un ordinateur).
const REFLEXION_PROPOSEE_KAIGA_PAR_NIVEAU_S = { '1−': 20, 1: 20, '2−': 20, 2: 20, '3−': 20, 3: 20, '3+': 20, '4−': 60, 4: 120 };
const reflexionProposeeKaiga = (rang) => REFLEXION_PROPOSEE_KAIGA_PAR_NIVEAU_S[niveauKaigaDuRang(rang).nom] ?? REFLEXION_SANS_LIMITE_S;
const RANG_DU_TEMPS_LE_PLUS_SOUVENT = 1; // [mediane, 80 %]
function reflexionProposee(niveau, elague) {
  if (elague) return REFLEXION_SANS_LIMITE_S;
  const voulue = (TEMPS_DES_NIVEAUX_KAI_PLUS_S.sansElagage[niveau]?.[RANG_DU_TEMPS_LE_PLUS_SOUVENT] ?? 0) * MARGE_DE_LA_REFLEXION_PROPOSEE;
  const paliers = PALIERS_REFLEXION_S.filter((palier) => palier !== REFLEXION_SANS_LIMITE_S && palier >= MACHINE_PAR_DEFAUT.reflexionMax);
  return paliers.find((palier) => palier >= voulue) ?? paliers.at(-1);
}
