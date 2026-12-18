// Comparer et Noms pour les profils de KAIGA (saab, 2026-12-02 : « Dans Réglages/KAIGA il manque les btn Comparer, etc.., fais tout
// comme KAI++ »), comme ceux de KAI++ (interface/comparaison-ia.js, interface/noms-profils-ia-tableau.js) :
//   - Comparer : tous les profils cote a cote — la date de leur version, ce qu'ils cherchent (plie : une ligne), leur style et
//     leurs poids groupe apres groupe, de la couleur de leur groupe, chaque valeur de la couleur de ses validations ; les profils
//     coches remontent en tete ; toucher une ligne choisit ce profil dans Reglages ;
//   - Noms : le nom de chaque profil, son nom d'avant (celui des parties d'avant un renommage) et ce qu'il ajoute au nom d'une
//     machine (KAIGA3_Nor_20s_v2_h3 : _Nor, _v2, _h3).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : listerProfilsKaiga, trouverProfilKaiga (interface/profils-kaiga.js),
// couleursDesReglagesKaiga, DESCRIPTION_REGLAGES_KAIGA, NOM_PROFIL_KAIGA_PAR_DEFAUT (moteur/profils-kaiga.js), couleurLaPlusForte,
// libelleDateHistorique (moteur/historique-reglages.js), CLES_DES_POIDS_KAIGA_PAR_GROUPE, LIBELLES_DES_POIDS_KAIGA,
// CODES_DES_POIDS_KAIGA, groupeDuPoidsKaiga (moteur/kaiga.js), ABREVIATIONS_STYLES_IA, suffixeDeLaVersionDuProfil (moteur/ia.js),
// celluleComparaison, creerLesColonnesDeLaComparaison, ABREVIATIONS_STYLES_COMPARAISON_IA (interface/comparaison-ia-colonnes.js),
// colorerSelonLeGroupe, groupesQuiCommencent (interface/groupes-ia.js), poserCouleurIA (interface/couleurs-ia.js),
// telechargerTexte (interface/fichiers.js), formaterDateKAAWA (interface/sauvegarde.js) ne servent qu'une fois la page chargee.

const CLE_COCHES_COMPARAISON_KAIGA = 'kaah-comparaison-kaiga-coches';

function lireCochesComparaisonKaiga() {
  try {
    return new Set(JSON.parse(window.localStorage.getItem(CLE_COCHES_COMPARAISON_KAIGA) ?? '[]'));
  } catch {
    return new Set();
  }
}

function retenirCochesComparaisonKaiga(coches) {
  try {
    window.localStorage.setItem(CLE_COCHES_COMPARAISON_KAIGA, JSON.stringify([...coches]));
  } catch {
    // Tant pis : decoches a la prochaine ouverture.
  }
}

// La date de sa version courante (vide pour un profil integre).
const dateDuProfilKaiga = (profil) => profil.historique?.find((version) => version.numero === profil.courante)?.date ?? '';

// `elements` : { bouton, dialogue, tableau, fermer } ; `choisir(nom)` : le profil touche, dans Reglages.
function demarrerComparaisonKaiga(elements, choisir) {
  const { tableau } = elements;
  const { titreDeColonne, appliquerLargeurs, ajusterLargeurDuTableau, figerLesColonnesDuProfil } = creerLesColonnesDeLaComparaison(tableau);
  const cellule = celluleComparaison;
  const cles = DESCRIPTION_REGLAGES_KAIGA.cles; // le style, puis les poids groupe apres groupe

  function remplir() {
    const coches = lireCochesComparaisonKaiga();
    const tous = listerProfilsKaiga();
    const profils = [...tous.filter((profil) => coches.has(profil.nom)), ...tous.filter((profil) => !coches.has(profil.nom))];
    tableau.classList.add('descriptions-pliees');
    const titreDescription = titreDeColonne('description', "▸ Ce qu'il cherche", 'comparaison-titre-pliable');
    titreDescription.title = 'Toucher pour déplier ou replier les descriptions';
    titreDescription.addEventListener('click', () => {
      const pliees = tableau.classList.toggle('descriptions-pliees');
      titreDescription.firstChild.textContent = `${pliees ? '▸' : '▾'} Ce qu'il cherche`;
      ajusterLargeurDuTableau();
    });
    // La ligne des groupes, au-dessus : le nom de chacun sur sa premiere colonne.
    const debuts = groupesQuiCommencent(cles, groupeDuPoidsKaiga);
    const groupes = document.createElement('tr');
    groupes.className = 'comparaison-groupes';
    groupes.append(cellule('th', '', 'comparaison-coche'), cellule('th', '', 'comparaison-profil'), cellule('th', ''), cellule('th', ''), ...cles.map((cle, rang) => colorerSelonLeGroupe(cellule('th', debuts[rang]?.libelle ?? ''), debuts[rang])));
    const titres = cles.map((cle) => {
      const titre = colorerSelonLeGroupe(titreDeColonne(cle, cle === 'style' ? 'Style' : CODES_DES_POIDS_KAIGA[cle]), groupeDuPoidsKaiga(cle));
      titre.title = cle === 'style' ? 'Style' : `${LIBELLES_DES_POIDS_KAIGA[cle][0]} (${groupeDuPoidsKaiga(cle).libelle})`;
      return titre;
    });
    const titreCoche = cellule('th', '✓', 'comparaison-coche');
    titreCoche.title = 'Cochez les profils à comparer : ils remontent en tête';
    const entete = document.createElement('tr');
    entete.append(titreCoche, titreDeColonne('profil', 'Profil KAIGA', 'comparaison-profil'), titreDeColonne('date', 'Date'), titreDescription, ...titres);
    const lignes = profils.map((profil) => {
      const couleurs = couleursDesReglagesKaiga(profil, null);
      const coche = Object.assign(document.createElement('input'), { type: 'checkbox', checked: coches.has(profil.nom), title: 'Comparer ce profil : il remonte en tête' });
      coche.addEventListener('click', (evenement) => evenement.stopPropagation());
      coche.addEventListener('change', () => {
        if (coche.checked) coches.add(profil.nom);
        else coches.delete(profil.nom);
        retenirCochesComparaisonKaiga(coches);
        remplir();
      });
      const caseCoche = cellule('td', '', 'comparaison-coche');
      caseCoche.append(coche);
      const nom = cellule('td', profil.nom, 'comparaison-profil');
      nom.title = `${profil.description}\n\nToucher : le choisir dans Réglages`;
      if (profil.nom === NOM_PROFIL_KAIGA_PAR_DEFAUT) nom.classList.add('profil-ia-par-defaut');
      poserCouleurIA(nom, couleurLaPlusForte(Object.values(couleurs)));
      const description = cellule('td', profil.description, 'comparaison-description');
      description.title = profil.description;
      const tr = document.createElement('tr');
      tr.append(
        caseCoche,
        nom,
        cellule('td', libelleDateHistorique(dateDuProfilKaiga(profil))),
        description,
        ...cles.map((cle) => {
          const td = cellule('td', cle === 'style' ? ABREVIATIONS_STYLES_COMPARAISON_IA[profil.style] : String(profil.poids[cle]).replace('.', ','));
          poserCouleurIA(td, couleurs[cle]);
          return td;
        })
      );
      if (coche.checked) tr.classList.add('profil-coche-comparaison');
      tr.title = 'Toucher pour choisir ce profil dans Réglages';
      tr.addEventListener('click', () => {
        elements.dialogue.close();
        choisir(profil.nom);
      });
      return tr;
    });
    tableau.replaceChildren(groupes, entete, ...lignes);
    appliquerLargeurs();
    figerLesColonnesDuProfil();
  }

  elements.bouton.addEventListener('click', () => {
    elements.dialogue.showModal();
    remplir(); // ouverte d'abord : les largeurs a figer se mesurent
  });
  elements.fermer.addEventListener('click', () => elements.dialogue.close());
}

const echapperNomKaiga = (texte) => String(texte).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

// Une ligne par profil : { nom, ancien, dansLeNom, description, parDefaut }.
const lignesDesNomsKaiga = () =>
  listerProfilsKaiga().map((profil) => ({
    nom: profil.nom,
    ancien: profil.ancienNom ?? '',
    dansLeNom: `_${ABREVIATIONS_STYLES_IA[profil.style]}_v${profil.numeroDePoids ?? 1}${suffixeDeLaVersionDuProfil({ versionProfil: profil.courante })}`,
    description: profil.description,
    parDefaut: profil.nom === NOM_PROFIL_KAIGA_PAR_DEFAUT,
  }));

const tableauDesNomsKaiga = () =>
  `<tr><th>Nom actuel</th><th>Ancien nom</th><th>Dans le nom d'une machine</th></tr>${lignesDesNomsKaiga()
    .map(({ nom, ancien, dansLeNom, description, parDefaut }) => `<tr title="${echapperNomKaiga(description)}"><td class="nom-actuel-ia${parDefaut ? ' profil-ia-par-defaut' : ''}">${echapperNomKaiga(nom)}</td><td>${ancien ? echapperNomKaiga(ancien) : '—'}</td><td class="note-reglages">${echapperNomKaiga(dansLeNom)}</td></tr>`)
    .join('')}`;

// `elements` : { bouton, dialogue, tableau, exporter, fermer }.
function demarrerTableauDesNomsKaiga(elements) {
  elements.bouton.addEventListener('click', () => {
    elements.tableau.innerHTML = tableauDesNomsKaiga();
    elements.dialogue.showModal();
  });
  elements.exporter.addEventListener('click', () => {
    const page = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Noms des profils KAIGA</title></head><body><h1>Noms des profils KAIGA</h1><table>${tableauDesNomsKaiga()}</table></body></html>`;
    telechargerTexte(page, `Noms_profils_KAIGA_${formaterDateKAAWA(new Date())}.html`, 'text/html', SOUS_DOSSIERS_DES_EXPORTS.profilsIA);
  });
  elements.fermer.addEventListener('click', () => elements.dialogue.close());
}
