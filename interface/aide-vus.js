// Ce qu'on a deja LU dans l'Aide (saab, 2026-12-09 : « passer en violet le chiffre des rubriques et les titres des sous
// rubriques qd on les a ouverts, si toutes les sous rubriques ont été vues on passe le titre de la rubrique en violet ;
// les garder dans une même version mais remettre tout en vert sur une nouvelle version ») : un chapitre ouvert, son numero
// en violet ; un sujet ouvert, son titre ; tous les sujets d'un chapitre ouverts, le titre du chapitre. Retenu sur cet
// appareil pour la version en cours seulement (NOM_VERSION_KAAH_TEST, version.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js).

const CLE_AIDE_VUE = 'kaah-aide-vue';

function lireLAideVue() {
  try {
    const retenue = JSON.parse(window.localStorage.getItem(CLE_AIDE_VUE) ?? 'null');
    if (retenue?.version === NOM_VERSION_KAAH_TEST) return new Set(retenue.vus);
  } catch {}
  return new Set();
}

function retenirLAideVue(vus) {
  try {
    window.localStorage.setItem(CLE_AIDE_VUE, JSON.stringify({ version: NOM_VERSION_KAAH_TEST, vus: [...vus] }));
  } catch {}
}

// Chaque chapitre (`chapitres`, dans leur ordre) et chacun de ses sujets (.aide-point) a pour nom son rang : stable dans une
// version, et tout repart en vert a la suivante. Le `glossaire` (numero 0) n'a pas de sujets : ouvert, il est tout vu.
function marquerLAideVue(chapitres, glossaire) {
  const vus = lireLAideVue();
  const suivis = chapitres.map((chapitre, rang) => ({
    chapitre,
    nom: `${rang + 1}`,
    sujets: [...chapitre.querySelectorAll('.aide-point')].map((sujet, rangDuSujet) => ({ sujet, nom: `${rang + 1}.${rangDuSujet + 1}` })),
  }));
  if (glossaire) suivis.unshift({ chapitre: glossaire, nom: '0', sujets: [] });
  function colorer() {
    for (const { chapitre, nom, sujets } of suivis) {
      for (const { sujet, nom: nomDuSujet } of sujets) sujet.classList.toggle('aide-vu', vus.has(nomDuSujet));
      chapitre.classList.toggle('aide-chapitre-ouvert', vus.has(nom));
      chapitre.classList.toggle('aide-chapitre-vu', vus.has(nom) && sujets.every(({ nom: nomDuSujet }) => vus.has(nomDuSujet)));
    }
  }
  for (const { chapitre, nom, sujets } of suivis) {
    for (const { sujet, nom: nomDuSujet } of [{ sujet: chapitre, nom }, ...sujets]) {
      sujet.addEventListener('toggle', () => {
        if (!sujet.open || vus.has(nomDuSujet)) return;
        vus.add(nomDuSujet);
        retenirLAideVue(vus);
        colorer();
      });
    }
  }
  colorer();
}
