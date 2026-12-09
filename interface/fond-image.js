// Une IMAGE a la place d'Orion (saab, 2026-12-09 : « Il faudrait pouvoir remplacer Orion par une autre image si on veut,
// donc ajouter la possibilité d'importer une image ») : importee depuis Reglages > Plateau, reduite par KAAH lui-meme a
// COTE_MAX_IMAGE_FOND pixels au plus en JPEG (quelques centaines de Ko : une photo de telephone de 8 Mo passe), gardee sur
// cet appareil dans IndexedDB, comme les bases de coups (interface/bases-coups-stockage.js) : localStorage (environ 5 Mo
// pour tout KAAH, parties comprises) ne la tiendrait pas. Jamais dans le fichier de reglages, trop lourd a envoyer.
// Le plateau arrive devant elle comme devant Orion (interface/arrivee-plateau.js) ; « Orion » la retire.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

const NOM_STOCKAGE_FOND = 'kaah-fond-image';
const MAGASIN_FOND = 'fond';
const CLE_IMAGE_FOND = 'image';
// Un telephone recent fait environ 1 200 x 2 600 points reels, un ecran de PC 1 920 x 1 080.
const COTE_MAX_IMAGE_FOND = 2500;
const QUALITE_JPEG_FOND = 0.85;

let ouvertureStockageFond = null;

function ouvrirStockageFond() {
  ouvertureStockageFond ??= new Promise((resoudre, rejeter) => {
    if (!('indexedDB' in window)) {
      rejeter(new Error('ce navigateur ne sait pas garder de gros fichiers'));
      return;
    }
    const demande = window.indexedDB.open(NOM_STOCKAGE_FOND, 1);
    demande.onupgradeneeded = () => demande.result.createObjectStore(MAGASIN_FOND);
    demande.onsuccess = () => resoudre(demande.result);
    demande.onerror = () => rejeter(demande.error);
  });
  return ouvertureStockageFond;
}

async function operationSurFond(mode, action) {
  const stockage = await ouvrirStockageFond();
  return new Promise((resoudre, rejeter) => {
    const transaction = stockage.transaction(MAGASIN_FOND, mode);
    const requete = action(transaction.objectStore(MAGASIN_FOND));
    transaction.oncomplete = () => resoudre(requete.result);
    transaction.onerror = () => rejeter(transaction.error);
    transaction.onabort = () => rejeter(transaction.error);
  });
}

// L'image choisie, ramenee a COTE_MAX_IMAGE_FOND pixels sur son grand cote (jamais agrandie), en JPEG.
function reduireLImageDuFond(fichier) {
  return new Promise((resoudre, rejeter) => {
    const adresse = URL.createObjectURL(fichier);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(adresse);
      const echelle = Math.min(1, COTE_MAX_IMAGE_FOND / Math.max(image.naturalWidth, image.naturalHeight));
      const toile = document.createElement('canvas');
      toile.width = Math.round(image.naturalWidth * echelle);
      toile.height = Math.round(image.naturalHeight * echelle);
      const contexte = toile.getContext('2d');
      // Le JPEG n'a pas de transparence : celle d'un PNG devient noire, comme le ciel d'Orion.
      contexte.fillStyle = '#000';
      contexte.fillRect(0, 0, toile.width, toile.height);
      contexte.drawImage(image, 0, 0, toile.width, toile.height);
      toile.toBlob((reduite) => (reduite ? resoudre(reduite) : rejeter(new Error('image illisible'))), 'image/jpeg', QUALITE_JPEG_FOND);
    };
    image.onerror = () => {
      URL.revokeObjectURL(adresse);
      rejeter(new Error('image illisible'));
    };
    image.src = adresse;
  });
}

let adresseImageDuFond = null;

// `image` : le Blob, ou null pour revenir au dessin d'Orion (rendu/orion.js, cache par styles.css sous une image).
function montrerLImageDuFond(fond, image) {
  if (adresseImageDuFond) URL.revokeObjectURL(adresseImageDuFond);
  adresseImageDuFond = image ? URL.createObjectURL(image) : null;
  fond.style.backgroundImage = adresseImageDuFond ? `url("${adresseImageDuFond}")` : '';
  fond.classList.toggle('fond-en-image', Boolean(image));
}

// `elements` : { fond (#fond-orion), importer, orion (les deux boutons), champFichier (l'<input type="file"> cache), poids
// (ce que pese l'image gardee) }.
function brancherLeFondEnImage(elements) {
  function afficher(image) {
    montrerLImageDuFond(elements.fond, image);
    elements.orion.disabled = !image;
    elements.poids.textContent = image ? `${Math.round(image.size / 1024)} Ko` : '';
  }
  operationSurFond('readonly', (magasin) => magasin.get(CLE_IMAGE_FOND))
    .then((image) => afficher(image ?? null))
    .catch(() => afficher(null));

  elements.importer.addEventListener('click', () => elements.champFichier.click());
  elements.champFichier.addEventListener('change', async () => {
    const fichier = elements.champFichier.files[0];
    elements.champFichier.value = '';
    if (!fichier) return;
    try {
      const image = await reduireLImageDuFond(fichier);
      await operationSurFond('readwrite', (magasin) => magasin.put(image, CLE_IMAGE_FOND));
      afficher(image);
    } catch {
      window.alert('Cette image n’a pas pu être importée : choisissez une photo ou un dessin (JPEG, PNG, WebP…).');
    }
  });
  elements.orion.addEventListener('click', async () => {
    try {
      await operationSurFond('readwrite', (magasin) => magasin.delete(CLE_IMAGE_FOND));
    } catch {}
    afficher(null);
  });
}
