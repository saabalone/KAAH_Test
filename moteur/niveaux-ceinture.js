// LES NIVEAUX DE KAI++ DES CEINTURES, en partie ordinaire (saab, 2026-12-20 : « il faudrait que les niveaux soit les même qu'en
// ceinture ») : un niveau prend l'elagage et le hasard de la ceinture qui l'a — le hasard seul affaiblirait bien plus une machine
// a l'elagage du profil (10), qui garde plus de mauvais coups a tirer. Puis des MARCHES (« KAI1 est celui de la ceinture, KAI1_1
// avec un peu moins de hasard, etc. ») : chacune enleve 10 % de hasard, jusqu'a 0. A partir de la Noire, rien.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : CEINTURES (moteur/entrainement.js) vient d'un fichier charge avant celui-ci.

const PAS_DU_HASARD_DES_MARCHES = 10;

// `ceintures` : les grades des reglages de l'Entrainement (moteur/entrainement-lecture.js). Renvoie { ceinture (son rang), elagage,
// hasard, marche, marcheMax }, ou null si aucune ceinture de couleur n'a ce niveau.
function reglageDuNiveauDeCeinture(ceintures, niveau, marche = 0) {
  const ceinture = ceintures.findIndex((grade, rang) => !CEINTURES[rang].dan && grade.niveau === niveau);
  if (ceinture < 0) return null;
  const { elagage, hasard } = ceintures[ceinture].ia;
  const marcheMax = Math.ceil(hasard / PAS_DU_HASARD_DES_MARCHES);
  const sienne = Math.min(marcheMax, Math.max(0, marche));
  return { ceinture, elagage, hasard: Math.max(0, hasard - PAS_DU_HASARD_DES_MARCHES * sienne), marche: sienne, marcheMax };
}

// Le reglage de ceinture que joue deja `machine` (la boite du nom, en cours de partie), ou null.
function niveauDeCeintureDeLaMachine(ceintures, machine) {
  const plein = reglageDuNiveauDeCeinture(ceintures, machine.niveau);
  if (!plein || plein.elagage !== machine.elagage) return null;
  const marches = Array.from({ length: plein.marcheMax + 1 }, (_, marche) => reglageDuNiveauDeCeinture(ceintures, machine.niveau, marche));
  return marches.find(({ hasard }) => hasard === machine.hasard) ?? null;
}
