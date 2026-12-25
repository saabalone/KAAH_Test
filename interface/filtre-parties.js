// Le panneau ▶/▼ de « Mes parties » : un champ a cocher et remplir par element
// du titre des parties (demande de saab : "selectionner plus precisement ce
// qu'on veut"). Ce fichier ne fait que construire les champs et lire leur
// etat ; la comparaison est moteur/filtre-parties.js (partieCorrespond), et
// interface/mes-parties.js n'affiche — donc ne selectionne avec « Tout » — que
// les parties qui correspondent.
//
// Construit UNE fois dans le panneau (vide dans index.html), jamais par
// innerHTML sur du texte saisi.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : FILTRE_VIDE vient de
// moteur/filtre-parties.js, charge avant celui-ci.

// Dans l'ordre du titre "Br_2608172039, Amical, Marguerite Belge,
// Player_1-Player_2, -0-0tr2 Player_2, R".
const CHAMPS_DU_FILTRE_PARTIES = [
  { champ: 'date', libelle: 'Date', exemple: '260925, <2609, >260801' },
  { champ: 'evenement', libelle: 'Événement', exemple: 'Amical, Corr' },
  { champ: 'variante', libelle: 'Variante', exemple: 'Marguerite, PZL' },
  { champ: 'joueurs', libelle: 'Joueurs', exemple: 'saab, j1, saab-ami' },
  { champ: 'score', libelle: 'Score', exemple: '5-6' },
  { champ: 'tours', libelle: 'Tours', exemple: '12, <5, >20' },
  { champ: 'vainqueur', libelle: 'Vainqueur', exemple: 'x, n, y, saab, en cours, lg, QR' },
  { champ: 'statut', libelle: 'Statut', exemple: 'N,T (N R D T M _)' },
];

const TEXTE_CRITERES_REPLIES = 'Plus de critères ▶';
const TEXTE_CRITERES_DEPLIES = 'Plus de critères ▼';

// Renvoie { valeur() (le filtre, au format de FILTRE_VIDE), estActif(),
// reinitialiser(), replier() }. `surChangement` : appele a chaque frappe ou case cochee.
function demarrerFiltreParties(panneau, surChangement) {
  // Replies au depart (saab, 2026-12-25 : « les parties trouvées sont hors fenêtre ») : ouverts d'office, ces champs prenaient la place
  // de la liste. Le champ Rechercher, au-dessus, suffit le plus souvent.
  const criteres = document.createElement('div');
  criteres.className = 'filtre-parties-criteres';
  const deplier = document.createElement('button');
  deplier.type = 'button';
  deplier.className = 'bouton-repli-parties';
  deplier.title = 'Chercher aussi par date, événement, variante, joueurs, score, tours, vainqueur ou statut';
  deplier.addEventListener('click', () => montrerLesCriteres(criteres.hidden));
  function montrerLesCriteres(visibles) {
    criteres.hidden = !visibles;
    deplier.textContent = visibles ? TEXTE_CRITERES_DEPLIES : TEXTE_CRITERES_REPLIES;
  }
  montrerLesCriteres(false);
  const commandes = document.createElement('div');
  commandes.className = 'filtre-parties-commandes';
  commandes.appendChild(deplier);
  panneau.append(commandes, criteres);

  const cases = {};
  const saisies = {};

  const ligneBranches = document.createElement('div');
  ligneBranches.className = 'filtre-parties-branches';
  for (const [valeur, libelle] of [['toutes', 'Toutes'], ['avec', 'Avec branches (Br_)'], ['sans', 'Sans branches']]) {
    const etiquette = document.createElement('label');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'filtre-branches-parties';
    radio.value = valeur;
    radio.checked = valeur === 'toutes';
    radio.addEventListener('change', surChangement);
    etiquette.append(radio, ` ${libelle}`);
    ligneBranches.appendChild(etiquette);
  }
  criteres.appendChild(ligneBranches);

  // Saab, 2026-11-04 : ce qu'on peut supprimer sans rien perdre (moteur/parties-exportees.js).
  const ligneExports = document.createElement('div');
  ligneExports.className = 'filtre-parties-branches';
  for (const [valeur, libelle] of [['toutes', 'Toutes'], ['sans', 'Sans fichier à jour'], ['avec', 'Exportées, à jour']]) {
    const etiquette = document.createElement('label');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'filtre-exports-parties';
    radio.value = valeur;
    radio.checked = valeur === 'toutes';
    radio.addEventListener('change', surChangement);
    etiquette.append(radio, ` ${libelle}`);
    ligneExports.appendChild(etiquette);
  }
  criteres.appendChild(ligneExports);

  for (const { champ, libelle, exemple } of CHAMPS_DU_FILTRE_PARTIES) {
    const ligne = document.createElement('label');
    ligne.className = 'filtre-parties-ligne';
    const coche = document.createElement('input');
    coche.type = 'checkbox';
    const nom = document.createElement('span');
    nom.textContent = libelle;
    const saisie = document.createElement('input');
    saisie.type = 'text'; // jamais 'number' : "<5" doit pouvoir s'ecrire
    saisie.placeholder = exemple;
    // Remplir un champ le coche tout seul ; le decocher garde son texte.
    saisie.addEventListener('input', () => {
      coche.checked = saisie.value.trim() !== '';
      surChangement();
    });
    coche.addEventListener('change', surChangement);
    ligne.append(coche, nom, saisie);
    criteres.appendChild(ligne);
    cases[champ] = coche;
    saisies[champ] = saisie;
  }

  // Le mode d'emploi en une ligne (saab : "indiquer qu'on peut mettre ces signes").
  const aide = document.createElement('p');
  aide.className = 'filtre-parties-aide';
  aide.textContent =
    'Plusieurs choix : séparés par une virgule. Date et Tours : < avant, > après, rien ou = exact. ' +
    'Joueurs : « A-B » dans un sens ou l’autre, « j1 » pour Joueur 1. Score : 5-6 ou 6-5.';
  criteres.appendChild(aide);

  const effacer = document.createElement('button');
  effacer.type = 'button';
  effacer.className = 'bouton-dialogue';
  effacer.textContent = 'Effacer le filtre';
  effacer.title = 'Vide tous les champs du filtre : toutes les parties se remontrent';
  effacer.addEventListener('click', () => {
    reinitialiser();
    surChangement();
  });
  commandes.appendChild(effacer);

  function valeur() {
    const branches = panneau.querySelector('input[name="filtre-branches-parties"]:checked').value;
    const exports = panneau.querySelector('input[name="filtre-exports-parties"]:checked').value;
    const filtre = { ...FILTRE_VIDE, branches, exports };
    for (const { champ } of CHAMPS_DU_FILTRE_PARTIES) {
      filtre[champ] = { actif: cases[champ].checked, valeur: saisies[champ].value };
    }
    return filtre;
  }

  function estActif() {
    const filtre = valeur();
    return (
      filtre.branches !== 'toutes' ||
      filtre.exports !== 'toutes' ||
      CHAMPS_DU_FILTRE_PARTIES.some(({ champ }) => filtre[champ].actif && filtre[champ].valeur.trim() !== '')
    );
  }

  function reinitialiser() {
    for (const radio of panneau.querySelectorAll('input[value="toutes"]')) radio.checked = true;
    for (const { champ } of CHAMPS_DU_FILTRE_PARTIES) {
      cases[champ].checked = false;
      saisies[champ].value = '';
    }
    // Le champ Rechercher, en tete du panneau (index.html, interface/mes-parties.js), se vide avec le reste.
    for (const recherche of panneau.querySelectorAll('input[type="search"]')) recherche.value = '';
  }

  return { valeur, estActif, reinitialiser, replier: () => montrerLesCriteres(false) };
}
