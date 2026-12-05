// Le CONSEIL DE TEMPS d'un niveau de l'IA (saab, 2026-10-08 : « un conseil de tps
// qd on choisit les profondeurs de IA »), sous la reflexion max du choix d'une
// machine (interface/choix-joueurs.js) : combien de temps KAI++ met d'habitude a
// finir ce niveau, et si la reflexion max choisie risque de l'arreter avant.
//
// Les temps : remesures le 2026-12-05 sur le PC de saab (un seul coeur), KAI++ avec l'IA par defaut (Normal v5el_v27, le P16,
// elagage 10), puis sans elagage, sur 24 positions de 3 parties (coups 10 a 80) — [mediane, 80 %] en secondes, une position apres
// l'autre (essais/outils-banc/chrono-aide.cjs ; la mediane est aussi dans le tableau de l'Aide, moteur/temps-des-machines.js).
// Infinity : plus de 2 minutes ; sans elagage, les niveaux 8 a 10 ne finissent pas.
// Un telephone est plusieurs fois plus lent ; KAI (JavaScript) aussi.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

const TEMPS_DES_NIVEAUX_KAI_PLUS_S = {
  avecElagage: { 1: [0.02, 0.03], 2: [0.02, 0.03], 3: [0.04, 0.04], 4: [0.05, 0.06], 5: [0.16, 0.2], 6: [0.33, 0.47], 7: [1.77, 2.08], 8: [3.47, 5.92], 9: [13.07, 17.05], 10: [28.58, 55.79] },
  sansElagage: { 1: [0, 0.01], 2: [0.01, 0.01], 3: [0.03, 0.04], 4: [0.1, 0.13], 5: [1.11, 1.65], 6: [3.19, 4.59], 7: [29.63, 49.1], 8: [Infinity, Infinity], 9: [Infinity, Infinity], 10: [Infinity, Infinity] },
};
// KAI (JavaScript) : 40 a 80 fois plus lent que KAI++ (Aide, « KAI et KAI++ »).
const KAI_PLUS_LENT_QUE_KAI_PLUS = 50;
const SOUS_LE_DIXIEME_S = 0.1;
const SECONDES_PAR_MINUTE_CONSEIL = 60;
const DIX_SECONDES = 10; // au-dela, a la seconde pres

function secondesLisibles(secondes) {
  if (secondes === Infinity) return 'plus de 2 min';
  if (secondes < SOUS_LE_DIXIEME_S) return 'moins de 0,1 s';
  if (secondes >= SECONDES_PAR_MINUTE_CONSEIL) return `${Math.round(secondes / SECONDES_PAR_MINUTE_CONSEIL)} min`;
  if (secondes >= DIX_SECONDES) return `${Math.round(secondes)} s`;
  return `${(Math.round(secondes * 10) / 10).toString().replace('.', ',')} s`;
}

// { texte, tropCourt } pour { moteur ('kai' | 'kai++'), niveau, elague (le profil
// elague), reflexionMax (en s) } ; null si le niveau n'a pas de mesure.
function conseilDeTemps({ moteur, niveau, elague, reflexionMax }) {
  const table = elague ? TEMPS_DES_NIVEAUX_KAI_PLUS_S.avecElagage : TEMPS_DES_NIVEAUX_KAI_PLUS_S.sansElagage;
  const mesure = table?.[niveau];
  if (!mesure) return null;
  const facteur = moteur === 'kai' ? KAI_PLUS_LENT_QUE_KAI_PLUS : 1;
  const [habituel, souvent] = mesure.map((secondes) => secondes * facteur);
  const qui = `${moteur === 'kai' ? 'KAI' : 'KAI++'}, ${elague ? 'avec' : 'sans'} élagage`;
  const tropCourt = reflexionMax !== REFLEXION_SANS_LIMITE_S && reflexionMax < souvent;
  const suite = tropCourt
    ? ` Avec ${secondesLisibles(reflexionMax)} de réflexion max, il s'arrêtera souvent avant (il joue alors le meilleur coup de la profondeur finie)${souvent === Infinity ? ' : baissez plutôt le niveau, ou prenez un profil qui élague (« el »).' : ` : donnez-lui au moins ${secondesLisibles(souvent)}.`}`
    : '';
  return { texte: `Niveau ${niveau} (${qui}) : d'habitude ${secondesLisibles(habituel)} par coup, ${secondesLisibles(souvent)} le plus souvent au plus, sur un ordinateur (un téléphone : plusieurs fois plus).${suite}`, tropCourt };
}

// La ligne du conseil, sous `champReflexion` (la reflexion max d'une machine) :
// `lireChoix()` -> { role ('humain' | 'kai' | 'kai++'), niveau, elague }. Elle
// suit chaque frappe dans le champ ; renvoie afficher(reflexionMax), a appeler a
// chaque autre changement (niveau, moteur, profil).
function brancherConseilDeTemps(champReflexion, lireChoix) {
  const ligne = document.createElement('p');
  ligne.className = 'conseil-temps-niveau';
  // Dessous, le temps de ce niveau dans vos parties de la variante (interface/temps-des-machines.js ; saab, 2026-12-06 : « l'afficher
  // dans la boite en fonction de la variante », « on saura tout de suite ») : la boite la donne dans data-variante.
  const vosTemps = Object.assign(document.createElement('p'), { className: 'conseil-temps-niveau temps-de-vos-parties' });
  champReflexion.closest('label, .ligne-reglage, p, div').after(ligne, vosTemps);
  const afficher = (reflexionMax) => {
    const choix = lireChoix();
    const { role, niveau, elague } = choix;
    const conseil = role === 'kai' || role === 'kai++' ? conseilDeTemps({ moteur: role, niveau, elague, reflexionMax }) : null;
    ligne.hidden = !conseil;
    ligne.textContent = conseil?.texte ?? '';
    ligne.classList.toggle('conseil-trop-court', Boolean(conseil?.tropCourt));
    vosTemps.textContent = texteDeVosTempsDansLaVariante(choix, champReflexion.closest('[data-variante]')?.dataset.variante ?? null);
    vosTemps.hidden = !vosTemps.textContent;
  };
  champReflexion.addEventListener('input', () => afficher(Number(champReflexion.value)));
  return afficher;
}
