// Les fichiers partages vers KAAH (saab, 2026-12-11 : « les fichiers bluetooth ne sont pas accessible facilement ») :
// sur Android, KAAH installe est dans la liste « Partager » (pwa/manifeste.webmanifest, share_target). Le service worker
// garde les fichiers et rouvre KAAH avec ?partage ; ici, ils sont lus puis oublies. Un tournoi (Exporter les tables, ou
// Exporter) s'importe ; une partie finie va au tournoi en cours, comme Importer des resultats.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : tournoisDuFichier (moteur/tournois-liste.js),
// rangerLesTournoisImportes, lireLeTournoi, ecrireLeTournoi (interface/tournois-liste.js), noterLesFichiersDePartie
// (interface/tournoi-resultats.js) viennent de fichiers charges avant.

const CACHE_DU_PARTAGE = 'partage-recu-kaah'; // le meme que service-worker.js

async function lireLesFichiersPartages() {
  if (!new URLSearchParams(window.location.search).has('partage') || !('caches' in window)) return [];
  // Plus de ?partage : un rechargement ne relit rien.
  window.history.replaceState(null, '', window.location.pathname);
  const cache = await caches.open(CACHE_DU_PARTAGE);
  const fichiers = [];
  for (const requete of await cache.keys()) {
    const reponse = await cache.match(requete);
    fichiers.push({ nom: decodeURIComponent(reponse.headers.get('X-Nom') ?? ''), texte: await reponse.text() });
    await cache.delete(requete);
  }
  return fichiers;
}

const tournoisDuTexte = (texte) => {
  try {
    return tournoisDuFichier(JSON.parse(texte));
  } catch {
    return [];
  }
};

// `ouvrir(tournoi, lignes)` : la boite du tournoi, avec ce qui a ete fait.
async function traiterLesFichiersPartages(ouvrir) {
  const fichiers = await lireLesFichiersPartages();
  if (!fichiers.length) return;
  const tournois = fichiers.flatMap(({ texte }) => tournoisDuTexte(texte));
  if (tournois.length) {
    const ranges = rangerLesTournoisImportes(tournois);
    ouvrir(ranges[ranges.length - 1], []);
    return;
  }
  const tournoi = lireLeTournoi();
  if (!tournoi) {
    window.alert('Parties reçues : ouvrez d’abord le tournoi (Mes parties > Tournoi), puis Importer des résultats.');
    return;
  }
  const { complete, lignes } = noterLesFichiersDePartie(tournoi, fichiers);
  ouvrir(complete, lignes);
}
