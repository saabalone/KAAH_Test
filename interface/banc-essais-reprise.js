// REPRENDRE UN BANC exporte (saab, 2026-12-08 : « Pour la pause du banc il suffit de l'exporter puis de l'importer qd on veut le
// continuer » ; « Ceintures d'abord ») : « Reprendre un banc… » ouvre le fichier des resultats (LabAlCeint_….html, exporte pendant
// ou apres la serie), et relance sa serie la ou elle en etait (moteur/banc-reprise.js) : les jeux deja joues gardent leur
// resultat, une partie coupee par l'export reprend a son dernier coup (moteur/banc-reprise.js, pointsDeReprise). On peut ainsi exporter un banc, l'arreter, en lancer un
// autre, puis reprendre le premier. Puis les Parties et les PZL, de KAI++ comme de KAIGA (saab, meme jour : « oui »).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : lireRepriseDuBanc (moteur/banc-reprise.js), serieDesCeinturesDesIA
// (interface/banc-essais-ceintures-page.js), serieDePartiesDuBanc, serieDePuzzlesDuBanc (interface/banc-essais-series.js),
// serieDePartiesKaigaDuBanc (interface/banc-essais-kaiga.js), serieDePuzzlesKaigaDuBanc (interface/banc-essais-kaiga-puzzles.js),
// choisirFichiersTexte (interface/fichiers.js) viennent de fichiers charges avant
// celui-ci.

// `bouton` ; `banc` : { lancer(serie), jeux() ({ variantes, puzzles, base }), controle() (la serie qui tourne, ou null),
// base() (le livre d'ouvertures), viderLaRecolte() }, ceux des series (interface/banc-essais-series.js).
function brancherLaRepriseDuBanc(bouton, banc) {
  bouton.addEventListener('click', () => {
    if (banc.controle()) return window.alert('Une série tourne déjà : arrêtez-la (après l’avoir exportée) avant d’en reprendre une autre.');
    choisirFichiersTexte('.html,text/html', false, ([fichier]) => {
      const reprise = lireRepriseDuBanc(fichier.texte);
      if (!reprise) return window.alert('Ce fichier ne contient pas de banc à reprendre : seuls les bancs exportés depuis la v65.6 (Ceintures : v65.5) se reprennent (le fichier des résultats, pas celui des parties).');
      const serie = serieDeLaReprise(reprise, banc);
      // Son nom garde sa date d'origine (interface/banc-essais.js, Exporter).
      if (serie && reprise.date) serie.dateDOrigine = reprise.date;
      banc.lancer(serie);
    });
  });
}

// La serie d'un banc a reprendre, d'apres sa sorte et son plateau.
function serieDeLaReprise(reprise, banc) {
  const { sorte, essais, reference, parametres } = reprise;
  if (sorte === 'ceintures') return serieDesCeinturesDesIA(essais, reprise.sortes, banc.jeux(), banc.controle, reprise.cibleDeDepart, reprise.toutTester, reprise);
  const pourLesSeries = { base: banc.base, controle: banc.controle, viderLaRecolte: banc.viderLaRecolte };
  if (sorte === 'parties') return (parametres.grandAbalone ? serieDePartiesKaigaDuBanc : serieDePartiesDuBanc)(essais, reference, parametres, pourLesSeries, reprise);
  // Les PZL du banc : ceux du premier essai (chaque essai les joue tous).
  const puzzles = reprise.taches.filter((tache) => tache.essai === 0).map((tache) => tache.puzzle);
  return (parametres.grandAbalone ? serieDePuzzlesKaigaDuBanc : serieDePuzzlesDuBanc)(essais, reference, parametres, pourLesSeries, puzzles, reprise);
}
