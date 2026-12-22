// Le DOSSIER DES EXPORTS (saab, 2026-12-18 : « faire un fichier spécial qd on exporte les parties au lieu de les mettre dans
// Téléchargement qui peut être la pagaille ») : un dossier a soi, choisi une fois, ou KAAH range tout seul ses fichiers par sorte
// (moteur/dossier-exports.js). Au premier export, une question ; ensuite, Reglages > Dossier des fichiers exportes.
//
// Seuls Chrome et Edge le permettent (showDirectoryPicker). Ailleurs, ou au moindre ennui (dossier efface, autorisation refusee) :
// les Telechargements, comme avant — un export n'est jamais perdu. Un fichier du meme nom n'est jamais ecrase.
//
// Le navigateur garde le dossier dans IndexedDB (localStorage ne tient que du texte) et peut redemander l'autorisation apres un
// redemarrage, seulement juste apres un clic.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : nomDeFichierPermis, nomDeFichierNumerote, DOSSIER_DE_KAAH,
// estUnDossierCommun, cheminDesExports (moteur/dossier-exports.js), telechargerParLeNavigateur (interface/fichiers.js) ne servent qu'une fois la page chargee.

const NOM_STOCKAGE_DOSSIER = 'kaah-dossier-exports';
const MAGASIN_DOSSIER = 'dossier';
const CLE_DOSSIER = 'choisi';
const CLE_SANS_DOSSIER = 'kaah-exports-telechargements'; // « Téléchargements » repondu : plus de question
const ACCES_AU_DOSSIER = { mode: 'readwrite' };

const dossierPossible = () => Boolean(window.showDirectoryPicker);
let dossierDesExports; // undefined : pas encore relu ; null : aucun
let poserLaQuestionDuDossier = async () => false; // demarrerDossierDesExports
let montrerLeDossierDesExports = () => {}; // demarrerDossierDesExports : partout ou il est ecrit
let suiteDesExports = Promise.resolve(); // un export apres l'autre : une seule question pour dix parties

function operationSurDossier(mode, action) {
  return new Promise((resoudre, rejeter) => {
    const demande = window.indexedDB.open(NOM_STOCKAGE_DOSSIER, 1);
    demande.onupgradeneeded = () => demande.result.createObjectStore(MAGASIN_DOSSIER);
    demande.onerror = () => rejeter(demande.error);
    demande.onsuccess = () => {
      try {
        const transaction = demande.result.transaction(MAGASIN_DOSSIER, mode);
        const requete = action(transaction.objectStore(MAGASIN_DOSSIER));
        transaction.oncomplete = () => resoudre(requete.result);
        transaction.onerror = transaction.onabort = () => rejeter(transaction.error);
      } catch (erreur) {
        rejeter(erreur);
      }
    };
  });
}

async function lireLeDossierDesExports() {
  if (dossierDesExports === undefined) dossierDesExports = dossierPossible() ? ((await operationSurDossier('readonly', (magasin) => magasin.get(CLE_DOSSIER)).catch(() => null)) ?? null) : null;
  return dossierDesExports;
}

// null : les Telechargements. Pas gardable (navigateur sans stockage) : il vaut tant que la page reste ouverte.
async function retenirLeDossierDesExports(dossier) {
  dossierDesExports = dossier;
  try {
    if (dossier) window.localStorage.removeItem(CLE_SANS_DOSSIER);
    else window.localStorage.setItem(CLE_SANS_DOSSIER, 'oui');
    await operationSurDossier('readwrite', (magasin) => (dossier ? magasin.put(dossier, CLE_DOSSIER) : magasin.delete(CLE_DOSSIER)));
  } catch (erreur) {
    console.error('Dossier des exports pas retenu :', erreur);
  }
  montrerLeDossierDesExports();
}

function telechargementsChoisis() {
  try {
    return window.localStorage.getItem(CLE_SANS_DOSSIER) !== null;
  } catch {
    return false;
  }
}

// La fenetre du navigateur. Renvoie faux si on l'a fermee sans choisir.
async function choisirLeDossierDesExports() {
  try {
    await retenirLeDossierDesExports(await window.showDirectoryPicker({ id: 'kaah-exports', startIn: 'documents', ...ACCES_AU_DOSSIER }));
    return true;
  } catch (erreur) {
    if (erreur.name !== 'AbortError') console.error('Dossier des exports :', erreur);
    return false;
  }
}

async function ecritureAutorisee(dossier, automatique) {
  if ((await dossier.queryPermission(ACCES_AU_DOSSIER)) === 'granted') return true;
  return !automatique && (await dossier.requestPermission(ACCES_AU_DOSSIER)) === 'granted';
}

const existeDansLeDossier = (dossier, nom) => dossier.getFileHandle(nom).then(() => true, (erreur) => {
  if (erreur.name === 'NotFoundError') return false;
  throw erreur;
});

// Ou KAAH range ses sous-dossiers : le dossier choisi, ou le sien dans un dossier commun. C'est le dossier choisi qui est retenu :
// l'autorisation porte sur lui. Un « KAAH_export » deja cree a la main sert : sur telephone et sous Windows, deux noms qui ne
// different que par les majuscules sont le meme.
async function dossierOuRanger(choisi) {
  if (!estUnDossierCommun(choisi.name)) return choisi;
  const exact = await choisi.getDirectoryHandle(DOSSIER_DE_KAAH).catch(() => null);
  if (exact) return exact;
  for await (const element of choisi.values()) {
    if (element.kind === 'directory' && element.name.toLowerCase() === DOSSIER_DE_KAAH.toLowerCase()) return element;
  }
  return choisi.getDirectoryHandle(DOSSIER_DE_KAAH, { create: true });
}

// Le premier nom libre : jamais d'ecrasement, sauf `remplacer` (un banc de LabAlone repris).
async function ecrireDansLeDossier(dossier, { texte, nom, remplacer = false }) {
  const permis = nomDeFichierPermis(nom);
  let rang = 1;
  while (!remplacer && (await existeDansLeDossier(dossier, nomDeFichierNumerote(permis, rang)))) rang += 1;
  const fichier = await dossier.getFileHandle(nomDeFichierNumerote(permis, rang), { create: true });
  const ecriture = await fichier.createWritable();
  await ecriture.write(texte);
  await ecriture.close();
}

// `fichier` : { texte, nom, type, sousDossier, automatique, remplacer } (interface/fichiers.js). Renvoie la promesse de « exporté » : faux si la
// question a ete fermee sans choisir.
function enregistrerUnExport(fichier) {
  if (!dossierPossible()) {
    telechargerParLeNavigateur(fichier);
    return Promise.resolve(true);
  }
  suiteDesExports = suiteDesExports.then(() => rangerUnExport(fichier)).catch((erreur) => {
    console.error('Dossier des exports :', erreur);
    telechargerParLeNavigateur(fichier);
    if (dossierDesExports) annoncerCEstFait('Dossier inaccessible : le fichier est dans les Téléchargements.', '');
    return true;
  });
  return suiteDesExports;
}

async function rangerUnExport(fichier) {
  let dossier = await lireLeDossierDesExports();
  if (!dossier && !fichier.automatique && !telechargementsChoisis()) {
    if (!(await poserLaQuestionDuDossier())) return false;
    dossier = dossierDesExports;
  }
  if (!dossier) {
    telechargerParLeNavigateur(fichier);
    return true;
  }
  if (!(await ecritureAutorisee(dossier, fichier.automatique))) throw new Error('autorisation refusée');
  const rangement = await dossierOuRanger(dossier);
  await ecrireDansLeDossier(await rangement.getDirectoryHandle(fichier.sousDossier, { create: true }), fichier);
  annoncerCEstFait('✓ Exporté dans', `${rangement === dossier ? '' : `${dossier.name} / `}${rangement.name} / ${fichier.sousDossier}`, fichier.nom);
  return true;
}

// `question` : la boite du premier export ; `reglages` : { etat, nom, choisir, telechargements } ; `lignes` : les memes, dans les
// boites qui exportent (interface/dossier-exports-lignes.js).
function demarrerDossierDesExports(question, reglages, lignes) {
  const places = [reglages, ...lignes];
  montrerLeDossierDesExports = async () => {
    const dossier = await lireLeDossierDesExports();
    const etat = !dossierPossible()
      ? 'Ce navigateur ne permet pas de choisir un dossier (Chrome et Edge le permettent) : tout va dans les Téléchargements.'
      : dossier ? 'Les fichiers exportés vont dans le dossier :' : 'Les fichiers exportés vont dans les Téléchargements.';
    for (const place of places) {
      place.etat.textContent = etat;
      place.nom.textContent = dossier ? cheminDesExports(dossier.name) : '';
      place.choisir.hidden = !dossierPossible();
      place.telechargements.hidden = !dossier;
    }
  };
  for (const { choisir, telechargements } of places) {
    choisir.addEventListener('click', choisirLeDossierDesExports);
    telechargements.addEventListener('click', () => retenirLeDossierDesExports(null));
  }
  montrerLeDossierDesExports();

  // Fermee sans choisir (Echap, un clic a cote, « Ne rien exporter », ou la fenetre du navigateur refermee) : faux, rien n'est exporte
  // (saab, 2026-12-18 : « je voulais juste voir sans rien exporter »), et la question reviendra au prochain export.
  poserLaQuestionDuDossier = () => new Promise((finie) => {
    const sansChoisir = () => finie(false);
    const fermer = () => {
      question.removeEventListener('close', sansChoisir);
      question.close();
    };
    question.querySelector('.choisir-dossier').onclick = () => {
      fermer();
      choisirLeDossierDesExports().then(finie);
    };
    question.querySelector('.garder-telechargements').onclick = () => {
      fermer();
      retenirLeDossierDesExports(null).then(() => finie(true));
    };
    question.querySelector('.ne-rien-exporter').onclick = () => question.close();
    question.addEventListener('close', sansChoisir, { once: true });
    question.showModal();
  });
}
