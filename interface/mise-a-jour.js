// Les mises a jour de KAAH, sur accord (saab, 2026-10-01 : « si une nouvelle
// version existe il faut demander si on veut la charger, pour eviter de
// consommer internet inutilement »). Le service worker (service-worker.js)
// installe une nouvelle version sans rien telecharger ; ce fichier la propose,
// et ne demande son chargement (quelques Mo) qu'apres « Charger ». Refuser
// garde la version actuelle, hors ligne comme avant. La question ne s'ouvre plus seule (saab,
// 2026-10-24 : « plutôt que de l'afficher à chaque fois, il faudrait mettre un btn Nouvelle version
// dans le bandeau Aide ») : index.html la garde, et le bouton l'ouvre.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : NOM_VERSION_KAAH_TEST
// (version.js) vient d'un fichier charge avant celui-ci.

const DELAI_DE_SON_ETAT_MS = 5000;
const DELAI_DE_CHARGEMENT_MS = 5 * 60 * 1000; // quelques Mo, sur une 4G lente

// Ce que repond un service worker a un message ('etat' ou 'charger', voir
// service-worker.js) ; null s'il ne repond pas a temps (un telephone peut l'avoir arrete, ou remplace) : le bouton Nouvelle
// version n'attend jamais pour toujours (saab, 2026-12-14 : « parfois l'appui ne lance rien »).
function demanderAuServiceWorker(travailleur, message, delaiMs) {
  return new Promise((resoudre) => {
    setTimeout(() => resoudre(null), delaiMs);
    const canal = new MessageChannel();
    canal.port1.onmessage = (evenement) => resoudre(evenement.data);
    travailleur.postMessage(message, [canal.port2]);
  });
}

// Vrai si `nom` (KAAH_Test_ph32_v97...) est plus recent que la version de cette page. Juste apres un chargement, le
// site ou un service worker de passage pouvait encore donner la meme version, ou l'ancienne, et KAAH la proposait
// (saab, 2026-12-16 : « la fenêtre dit un v97 existe, vous avez la v97 ») : seule une version plus recente se propose.
function estPlusRecente(nom) {
  const numero = (texte) => Number(/_v(\d+)/.exec(texte ?? '')?.[1] ?? NaN);
  const autre = numero(nom);
  const celleCi = numero(NOM_VERSION_KAAH_TEST);
  if (Number.isNaN(autre) || Number.isNaN(celleCi)) return Boolean(nom) && nom !== NOM_VERSION_KAAH_TEST;
  return autre > celleCi;
}

// Le CHARGEMENT FORCE (saab, 2026-11-30 : son telephone, ouvert depuis l'icone, restait en v47 alors que le site
// avait la v48 — « ajoute qd même le chargement forcé ») : quand le bouton Nouvelle version ne trouve rien, la
// version du SITE, lue a la source (un parametre en plus : le service worker ne l'a pas en cache, il va la chercher),
// en executant son version.js plutot qu'en recopiant ici la forme du nom. null sans internet.
async function versionDuSite() {
  try {
    const reponse = await fetch(`./version.js?site=${Date.now()}`, { cache: 'no-store' });
    if (!reponse.ok) return null;
    return new Function(`${await reponse.text()}\nreturn NOM_VERSION_KAAH_TEST;`)();
  } catch {
    return null;
  }
}

// Le service worker qui chargera : une nouvelle version qui s'installe ou attend, une fois installee ; a defaut,
// celui en place.
function travailleurPourCharger(enregistrement) {
  return new Promise((resoudre, rejeter) => {
    const nouveau = enregistrement.installing ?? enregistrement.waiting;
    if (!nouveau) return enregistrement.active ? resoudre(enregistrement.active) : rejeter(new Error('aucun service worker'));
    const pret = () => nouveau.state === 'installed' || nouveau.state === 'activated';
    if (pret()) return resoudre(nouveau);
    nouveau.addEventListener('statechange', () => {
      if (nouveau.state === 'redundant') rejeter(new Error('installation refusée'));
      else if (pret()) resoudre(nouveau);
    });
  });
}

// Relance la recherche ; une nouvelle version trouvee se charge comme d'habitude (message 'charger',
// service-worker.js). Sinon, le service worker en place recharge TOUS ses fichiers depuis le site (le meme
// 'charger' : il les redemande au serveur, jamais a un cache) — l'appareil a alors les fichiers de la version du
// site. Seuls les fichiers de l'application changent : les parties, profils et reglages (stockage du navigateur)
// ne sont pas touches ; rien n'est desinscrit, KAAH reste installe meme si le chargement echoue.
async function forcerLeChargement({ signaler, echouer, recharger }) {
  signaler('Chargement forcé de la nouvelle version…');
  try {
    const enregistrement = await navigator.serviceWorker.getRegistration();
    if (!enregistrement) throw new Error('KAAH n\'est pas installé');
    await enregistrement.update().catch(() => {});
    const reponse = await demanderAuServiceWorker(await travailleurPourCharger(enregistrement), 'charger', DELAI_DE_CHARGEMENT_MS);
    if (!reponse) throw new Error('pas de réponse');
    if (reponse.erreur) return echouer(`Chargement impossible (${reponse.erreur}) : réessayez avec internet.`);
    recharger();
  } catch (erreur) {
    echouer(`Chargement impossible (${erreur?.message ?? erreur}) : réessayez avec internet.`);
  }
}

// `enregistrement` : celui de service-worker.js ; `proposer(version, tailleMo,
// charger)` (tailleMo : son poids, null s'il n'est pas connu) : demande l'accord (index.html, boite de confirmation) et appelle charger()
// s'il est donne ; `signaler(texte)` : un message pendant le chargement ; `echouer(texte)` : il a echoue ;
// `recharger()` : la page, une fois la nouvelle version prete. Renvoie { verifier, chercher } : regarder ce que l'appareil a
// deja ; aller voir sur le site (le bouton Nouvelle version), vrai si le site a repondu.
function surveillerLesMisesAJour(enregistrement, { proposer, signaler, echouer, recharger }) {
  let dejaProposee = null; // une seule proposition par version et par lancement

  async function charger() {
    signaler('Chargement de la nouvelle version…');
    // Celui d'a present : entre la question et la reponse, une version plus recente a pu prendre la place.
    const reponse = (await demanderAuServiceWorker(enregistrement.waiting ?? enregistrement.active, 'charger', DELAI_DE_CHARGEMENT_MS)) ?? { erreur: 'pas de réponse' };
    if (reponse.erreur) return echouer(`Chargement impossible (${reponse.erreur}) : la version actuelle reste en place. Touchez de nouveau Aide > Nouvelle version.`);
    recharger();
  }

  // Une version autre que celle de la page, pas encore chargee : en attente,
  // ou deja active mais sans ses fichiers (KAAH ferme entre-temps).
  async function verifier() {
    const candidat = enregistrement.waiting ?? enregistrement.active;
    if (!candidat) return;
    const etat = await demanderAuServiceWorker(candidat, 'etat', DELAI_DE_SON_ETAT_MS);
    if (!etat) return;
    const { version, complet, tailleMo = null } = etat;
    // La version de cette page, venue du site alors que la copie hors ligne est restee plus ancienne : a charger aussi, sinon
    // KAAH revient a l'ancienne au lancement suivant.
    const copieEnRetard = version === NOM_VERSION_KAAH_TEST && !complet;
    const aCharger = copieEnRetard || (estPlusRecente(version) && (enregistrement.waiting ? true : !complet));
    if (!aCharger || dejaProposee === version) return;
    dejaProposee = version;
    proposer(version, tailleMo, charger);
  }

  enregistrement.addEventListener('updatefound', () => {
    const installe = enregistrement.installing;
    installe?.addEventListener('statechange', () => {
      if (installe.state === 'installed' || installe.state === 'activated') verifier();
    });
  });
  verifier();

  async function chercher() {
    const repondu = await enregistrement.update().then(() => true, () => false);
    // Une version qui s'installe encore : la regarder une fois installee, sans l'attendre pour toujours (saab, 2026-12-17 :
    // son telephone en v98, a jour, gardait le bouton gris « Nouvelle version » au lieu de « À jour ✓ »).
    const patienter = new Promise((resoudre) => setTimeout(resoudre, DELAI_DE_SON_ETAT_MS));
    if (enregistrement.installing) await Promise.race([travailleurPourCharger(enregistrement).catch(() => {}), patienter]);
    await verifier().catch(() => {});
    return repondu;
  }
  return { verifier, chercher };
}
