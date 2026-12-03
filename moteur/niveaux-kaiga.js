// Les NIVEAUX DE KAIGA (saab, 2026-12-03) : une echelle de 10, du debutant au plus fort. Un tour de plus coute trop cher pour
// faire a lui seul un niveau (le 4e tour : 300 fois le 3e) ; l'elagage, comme celui de KAI++ (ses N meilleurs coups seulement a
// chaque position), fait les marches entre deux. Chacune est mesuree au banc contre celle d'en dessous : essais/kaiga-niveaux.html.
//
// Le RANG (1 a 10) et le NOM (1−, 1, 2−...) ne servent qu'a choisir : la machine ne garde que son vrai reglage, ses tours et son
// elagage, que son nom dit (KAIGA3El20) — une partie enregistree reste juste meme si l'echelle change.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : POIDS_KAIGA_PAR_DEFAUT (moteur/kaiga.js) vient d'un fichier charge avant
// celui-ci.

// `elagage` 0 : aucun. Le 5 attend la fin de son banc ; un 4+ (El40) n'y etait pas plus fort que le 4.
const NIVEAUX_KAIGA = Object.freeze(
  [
    { nom: '1−', tours: 1, elagage: 10 },
    { nom: '1', tours: 1, elagage: 0 },
    { nom: '2−', tours: 2, elagage: 10 },
    { nom: '2', tours: 2, elagage: 0 },
    { nom: '3−', tours: 3, elagage: 15 },
    { nom: '3', tours: 3, elagage: 25 },
    { nom: '3+', tours: 3, elagage: 0 },
    { nom: '4−', tours: 4, elagage: 20 },
    { nom: '4', tours: 4, elagage: 30 },
    { nom: '5', tours: 5, elagage: 25 },
  ].map(Object.freeze)
);

// Le niveau d'un rang ; un rang hors de l'echelle (celui de KAI++, garde d'un autre choix) y revient.
const niveauKaigaDuRang = (rang) => NIVEAUX_KAIGA[Math.min(NIVEAUX_KAIGA.length, Math.max(1, rang)) - 1];

// Le rang d'un reglage ; celui d'une partie d'avant l'echelle (KAIGA 4 sans elagage) : le plus fort de ses tours.
function rangDuNiveauKaiga(tours, elagage) {
  const exact = NIVEAUX_KAIGA.findIndex((niveau) => niveau.tours === tours && niveau.elagage === elagage);
  if (exact >= 0) return exact + 1;
  return Math.max(1, NIVEAUX_KAIGA.findLastIndex((niveau) => niveau.tours <= tours) + 1);
}

const reglageDuNiveauKaiga = ({ tours, elagage }) => `KAIGA ${tours}, ${elagage ? `élagage ${elagage}` : 'sans élagage'}`;

// Les poids de la recherche de `machine` : ceux de son profil, et l'elagage de son niveau s'il en a un. Les poids du profil ne
// sont jamais changes : la boite du nom les compare au profil (une retouche y serait en orange).
function poidsDeRechercheKaiga({ poidsKaiga = POIDS_KAIGA_PAR_DEFAUT, elagage }) {
  return elagage ? { ...poidsKaiga, elagage } : poidsKaiga;
}

// La recherche d'un profil de LabAlone : son `niveau` y est un rang. Un El qu'on y fait varier (moteur/banc-essais.js,
// variantesDuBanc, le met dans `elagage`, a part des poids) passe avant celui du niveau, 0 compris : c'est lui qu'on mesure.
function rechercheKaigaDuBanc({ niveau: rang, elagage: elagageVarie, poids }) {
  const niveau = niveauKaigaDuRang(rang);
  const elagage = elagageVarie ?? (niveau.elagage || poids.elagage || 0);
  return { tours: niveau.tours, elagage, poids: { ...poids, elagage } };
}
