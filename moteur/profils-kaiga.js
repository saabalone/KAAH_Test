// Les PROFILS DE KAIGA, la machine du Grand Abalone (saab, 2026-12-01 : « en fait il faut reprendre ce qui existe dans KAI »,
// « pourquoi faire différent de KAI ? », « mettre un nom plus court càd remplacer les poids par ex. v1 et ajouter Nor et faire
// Agr et Def »). Comme ceux de KAI++ (moteur/profils-ia.js) : des profils integres (un par style, plus Normal v2), jamais modifies ; ceux de
// l'utilisateur ont un historique, le moteur des versions commun aux profils IA et d'Entrainement (moteur/historique-reglages.js).
// Leur nom : le style et le numero de son jeu de poids, « Normal v2 » ; celui de leur machine, KAIGA3_Nor_20s_v2 (moteur/ia.js).
// Pur.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : POIDS_KAIGA_PAR_DEFAUT, CLES_DES_POIDS_KAIGA_PAR_GROUPE,
// LIBELLES_DES_POIDS_KAIGA, poidsKaigaComplets (moteur/kaiga.js), NOMS_STYLES_IA, MOTEUR_DU_GRAND_ABALONE, lireMachine
// (moteur/ia.js), le moteur des versions (moteur/historique-reglages.js) viennent de fichiers charges avant celui-ci.

// Les poids de chaque style. Le NORMAL est le meilleur (saab, 2026-12-02 : « Puisque Défensif v1 est mieux que Normal, il faut
// l'appeler Normal et décaler les autres, car je préfère mettre le meilleur en Normal » ; « Tout décaler ») : l'ancien Defensif
// (Compacite 1200, Bord 75 : 42-22 contre l'ancien Normal au banc, 3 tours). L'AGRESSIF : l'ancien Normal, moins groupe — les poids
// par defaut du C++ (POIDS_KAIGA_PAR_DEFAUT, qui restent ceux des parties d'avant les profils). Le DEFENSIF : encore plus groupe,
// regle au banc contre le nouveau Normal (3 tours, 32 parties) : Compacite 1400 et Bord 75, 20-12 (avec Bord 100 : 17-15 ; Compacite
// 1200 et Bord 100 : 13-19).
// Le premier Agressif (Sumitos 25, Bord adverse 25 : 38-26 contre l'ancien Normal) n'est plus un profil integre.
const POIDS_KAIGA_DES_STYLES = Object.freeze({
  agressif: POIDS_KAIGA_PAR_DEFAUT,
  normal: Object.freeze({ ...POIDS_KAIGA_PAR_DEFAUT, compacite: 1200, bord: 75 }),
  defensif: Object.freeze({ ...POIDS_KAIGA_PAR_DEFAUT, compacite: 1400, bord: 75 }),
});
// Le nom qu'ils avaient avant ce decalage (les parties jouees jusqu'au 2026-12-02 : KAIGA3_Def_20s_v1 etait le Normal d'aujourd'hui) ;
// le tableau des Noms le montre (interface/comparaison-kaiga.js).
const ANCIENS_NOMS_KAIGA = { agressif: 'Normal v1', normal: 'Défensif v1' };
const STYLES_KAIGA = Object.keys(POIDS_KAIGA_DES_STYLES);
const STYLE_KAIGA_PAR_DEFAUT = 'normal';
const PREMIER_JEU_DE_POIDS_KAIGA = 1;

const DESCRIPTIONS_STYLES_KAIGA = {
  agressif: 'Plus ouvert que le Normal : moins groupé (Compacité 1000) et moins loin du bord (50), il laisse plus de place à l’attaque. L’ancien Normal v1.',
  normal: 'Le meilleur au banc : se regroupe en bloc au centre (Compacité 1200, Centre 100), loin du bord (75), cherche les sumitos (15), puis éjecte. L’ancien Défensif v1.',
  defensif: 'Prudent : comme le Normal, mais encore plus groupé (Compacité 1400).',
};

const nomDuProfilKaiga = (style, numeroDePoids) => `${NOMS_STYLES_IA[style]} v${numeroDePoids}`;

// Les v2 (saab, 2026-12-07 : « Donc on peut l'adopter » pour le Normal ; « on peut mettre Agr et Def v2, on changera si
// besoin ») : chaque v1 qui voit la fin de partie. Finale 2 : ses deux dernieres billes a sortir comptent double ; Piege 300 :
// parmi les coups proches du meilleur, il prend un tour qui sort une bille qu'aucune reponse ne sauve. Au banc, 3 tours sans
// elagage, 64 parties contre leur v1 : Normal 41-23, Agressif 53-10, Defensif 41-18. Normal v2 est le profil par defaut ;
// les v1 restent, pour comparer.
const FIN_DE_PARTIE_DES_V2_KAIGA = Object.freeze({ finale: 2, piege: 300 });
const DESCRIPTIONS_V2_KAIGA = {
  agressif: 'Agressif v1 qui voit la fin de partie : ses deux dernières billes à sortir comptent double (Finale 2), et il préfère sortir une bille qu’aucune réponse ne sauve (Piège 300).',
  normal: 'Normal v1 qui voit la fin de partie : ses deux dernières billes à sortir comptent double (Finale 2), et il préfère sortir une bille qu’aucune réponse ne sauve (Piège 300).',
  defensif: 'Défensif v1 qui voit la fin de partie : ses deux dernières billes à sortir comptent double (Finale 2), et il préfère sortir une bille qu’aucune réponse ne sauve (Piège 300).',
};
const PROFILS_KAIGA_INTEGRES = [
  ...STYLES_KAIGA.map((style) =>
    Object.freeze({
      nom: nomDuProfilKaiga(style, PREMIER_JEU_DE_POIDS_KAIGA),
      style,
      poids: POIDS_KAIGA_DES_STYLES[style],
      numeroDePoids: PREMIER_JEU_DE_POIDS_KAIGA,
      description: DESCRIPTIONS_STYLES_KAIGA[style],
      ...(ANCIENS_NOMS_KAIGA[style] ? { ancienNom: ANCIENS_NOMS_KAIGA[style] } : {}),
    })
  ),
  ...STYLES_KAIGA.map((style) =>
    Object.freeze({
      nom: nomDuProfilKaiga(style, PREMIER_JEU_DE_POIDS_KAIGA + 1),
      style,
      poids: Object.freeze({ ...POIDS_KAIGA_DES_STYLES[style], ...FIN_DE_PARTIE_DES_V2_KAIGA }),
      numeroDePoids: PREMIER_JEU_DE_POIDS_KAIGA + 1,
      description: DESCRIPTIONS_V2_KAIGA[style],
    })
  ),
];
const NOM_PROFIL_KAIGA_PAR_DEFAUT = nomDuProfilKaiga(STYLE_KAIGA_PAR_DEFAUT, PREMIER_JEU_DE_POIDS_KAIGA + 1);
const estProfilKaigaIntegre = (nom) => PROFILS_KAIGA_INTEGRES.some((profil) => profil.nom === nom);

// Ce qu'une version de ses profils retient, pour le moteur commun des versions : son style, puis ses poids groupe apres groupe.
const DESCRIPTION_REGLAGES_KAIGA = {
  cles: ['style', ...CLES_DES_POIDS_KAIGA_PAR_GROUPE],
  valeurs: (brut) => ({ style: STYLES_KAIGA.includes(brut?.style) ? brut.style : STYLE_KAIGA_PAR_DEFAUT, poids: poidsKaigaComplets(brut?.poids) }),
  valeur: (valeurs, cle) => (cle === 'style' ? valeurs.style : valeurs.poids?.[cle]),
  libelle: (cle) => (cle === 'style' ? 'Style' : LIBELLES_DES_POIDS_KAIGA[cle][0]),
  texte: (cle, valeur) => (valeur === undefined ? '—' : cle === 'style' ? NOMS_STYLES_IA[valeur] : String(valeur)),
};
const memesReglagesKaiga = (a, b) => memesReglages(DESCRIPTION_REGLAGES_KAIGA, a, b);
const couleursDesReglagesKaiga = (profil, brouillon) => couleursDesReglages(DESCRIPTION_REGLAGES_KAIGA, profil, brouillon);
const lignesHistoriqueKaiga = (profil) => lignesHistorique(DESCRIPTION_REGLAGES_KAIGA, profil);
const choisirVersionKaiga = (profil, numero) => choisirVersion(DESCRIPTION_REGLAGES_KAIGA, profil, numero);

// Un profil relu (stockage, fichier importe), ou null sans nom : un style inconnu devient le Normal, un poids absent reprend
// celui par defaut. Son historique le suit s'il est intact (il prend alors les valeurs de sa version courante).
const DESCRIPTION_PROFIL_KAIGA_MAX = 400;
function lireProfilKaiga(brut) {
  if (!brut || typeof brut !== 'object' || typeof brut.nom !== 'string' || brut.nom.trim() === '') return null;
  const numero = Number.isInteger(brut.numeroDePoids) && brut.numeroDePoids > 0 ? brut.numeroDePoids : PREMIER_JEU_DE_POIDS_KAIGA;
  const description = typeof brut.description === 'string' ? brut.description.trim().slice(0, DESCRIPTION_PROFIL_KAIGA_MAX) : '';
  const lu = lireHistorique(DESCRIPTION_REGLAGES_KAIGA, brut);
  const base = { nom: brut.nom.trim(), numeroDePoids: numero, description };
  if (!lu) return { ...base, ...DESCRIPTION_REGLAGES_KAIGA.valeurs(brut) };
  const courante = lu.historique.find((version) => version.numero === lu.courante);
  return { ...base, ...DESCRIPTION_REGLAGES_KAIGA.valeurs(courante), historique: lu.historique, courante: lu.courante };
}

// Le numero du prochain jeu de poids d'un style : le plus grand de ses profils, plus un.
const prochainJeuDePoidsKaiga = (style, profils) => Math.max(0, ...profils.filter((profil) => profil.style === style).map((profil) => profil.numeroDePoids ?? PREMIER_JEU_DE_POIDS_KAIGA)) + 1;

// Valider une retouche (`valeurs` : { style, poids }) : un profil integre ne change jamais, sa retouche en devient un nouveau
// (« Normal v2 », son historique « depuis Normal v1 ») ; un profil a soi prend une nouvelle version de son historique, sous le
// meme nom — sauf un changement de style, qui le range dans son nouveau style (« Agressif v2 »). `profils` : tous ceux qu'on a,
// pour ne jamais reprendre un nom. Renvoie le profil valide (le meme si rien ne change) ; c'est a l'appelant de l'enregistrer.
function validerUneRetoucheKaiga(profil, valeurs, date, profils) {
  const nouvelles = DESCRIPTION_REGLAGES_KAIGA.valeurs(valeurs);
  if (memesReglagesKaiga(nouvelles, profil)) return profil;
  const base = estProfilKaigaIntegre(profil.nom)
    ? demarrerHistorique(DESCRIPTION_REGLAGES_KAIGA, { nom: profil.nom, style: profil.style, poids: profil.poids, description: '' }, date, `depuis ${profil.nom}`)
    : profil;
  const valide = validerVersion(DESCRIPTION_REGLAGES_KAIGA, base, nouvelles, date);
  const garderSonNom = !estProfilKaigaIntegre(profil.nom) && nouvelles.style === profil.style;
  if (garderSonNom) return valide;
  const numeroDePoids = prochainJeuDePoidsKaiga(nouvelles.style, profils);
  return { ...valide, nom: nomDuProfilKaiga(nouvelles.style, numeroDePoids), numeroDePoids };
}

// Une ancienne version de son historique, a jouer telle quelle : son numero suit la machine (le _h de son nom).
function profilKaigaASaVersion(profil, numero) {
  const version = profil.historique?.find((autre) => autre.numero === numero);
  return version ? { ...profil, ...DESCRIPTION_REGLAGES_KAIGA.valeurs(version), versionHistorique: numero } : profil;
}

// La machine qui joue avec `profil` (moteur/ia.js, lireMachine) : ses poids partent avec la partie ; son nom dit son style,
// son jeu de poids et sa version d'historique (KAIGA3_Nor_20s_v2_h3). `niveau` : ses tours ; `elagage` : celui de son niveau
// (moteur/niveaux-kaiga.js), a part des poids du profil.
function machineDuProfilKaiga(profil, { niveau, elagage = 0, reflexionMax, livre = true }) {
  return lireMachine({
    moteur: MOTEUR_DU_GRAND_ABALONE,
    niveau,
    elagage,
    reflexionMax,
    // Son livre d'ouvertures (le livre du Grand Abalone, donnees/kaa-next-move-ga.js), comme KAI++ : la case de la boite.
    livre,
    style: profil.style,
    profil: profil.nom,
    numeroDePoids: profil.numeroDePoids ?? PREMIER_JEU_DE_POIDS_KAIGA,
    versionProfil: profil.courante,
    versionHistorique: profil.versionHistorique,
    poidsKaiga: profil.poids,
  });
}

// Son homologue dans le style `style` (comme KAI++, moteur/profils-ia.js, profilHomologue) : le profil de ce style au meme
// numero, sinon le v1 de ce style.
function profilHomologueKaiga(nom, style, profils) {
  const depart = profils.find((profil) => profil.nom === nom);
  const memeNumero = profils.find((profil) => profil.style === style && profil.numeroDePoids === depart?.numeroDePoids);
  return (memeNumero ?? PROFILS_KAIGA_INTEGRES.find((profil) => profil.style === style)).nom;
}
