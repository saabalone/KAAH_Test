// Le tableau « Place utilisée dans le navigateur » des Reglages (saab, 2026-12-18 : « Comment savoir tout ce qui est stocké dans le
// navigateur pour savoir quoi supprimer en cas de besoin? ») : un vrai nom, la taille, quoi faire, et les boutons qui menent au bon
// endroit. Il n'efface rien lui-meme : chaque bouton touche celui qui existe deja, avec sa confirmation.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : lignesDeLaPlace, genreLePlusLourd,
// bientotPlein (moteur/place-stockage.js), formaterVolume
// (moteur/compte-volume.js), taillesDuStockage (interface/sauvegarde.js), listerCorbeille (interface/corbeille.js), traduire (interface/langue.js) viennent de
// fichiers charges avant celui-ci.

const BOUTON_DE_LA_CORBEILLE = {
  parties: 'bouton-corbeille-mes-parties',
  variantes: 'bouton-corbeille-variantes',
  puzzles: 'bouton-corbeille-puzzles',
  'profils-entrainement': 'bouton-corbeille-profils-entrainement',
};

const toucher = (selecteur) => document.querySelector(selecteur).click();
const BOUTONS_DE_LA_PLACE = {
  parties: [{ texte: 'Ouvrir', titre: 'Ouvre Mes parties, pour exporter ou supprimer des parties', action: () => toucher('#bouton-mes-parties') }],
  corbeille: [{ texte: 'Ouvrir', titre: 'Ouvre la Corbeille sur ce qui pèse le plus, pour la vider', action: () => toucher(`#${BOUTON_DE_LA_CORBEILLE[genreLePlusLourd(listerCorbeille())]}`) }],
  tournois: [{ texte: 'Ouvrir', titre: 'Ouvre Mes tournois, pour exporter ou supprimer des tournois', action: () => toucher('#bouton-liste-tournois') }],
  recherches: [
    { texte: 'Exporter', titre: 'Enregistre toutes les recherches gardées dans un fichier', action: () => toucher('.bouton-exporter-recherches:not(.bouton-importer-recherches):not(.bouton-vider-recherches)') },
    { texte: 'Vider', titre: 'Efface les recherches gardées, après une confirmation', danger: true, action: () => toucher('.bouton-vider-recherches') },
  ],
};

function ligneDeLaPlace({ nom, taille, conseil, endroit }, rafraichir) {
  const ligne = document.createElement('tr');
  const quoi = document.createElement('td');
  const note = Object.assign(document.createElement('p'), { className: 'note-reglages', textContent: conseil });
  quoi.append(Object.assign(document.createElement('b'), { textContent: nom }), note);
  const boutons = document.createElement('td');
  for (const { texte, titre, danger, action } of BOUTONS_DE_LA_PLACE[endroit] ?? []) {
    const bouton = Object.assign(document.createElement('button'), { type: 'button', className: `bouton-dialogue${danger ? ' bouton-danger' : ''}`, textContent: texte, title: titre });
    bouton.addEventListener('click', () => {
      action();
      rafraichir();
    });
    boutons.append(bouton);
  }
  ligne.append(quoi, Object.assign(document.createElement('td'), { textContent: formaterVolume(taille) }), boutons);
  return ligne;
}

// `elements` : { rubrique, total, corps }.
function demarrerTableauDuStockage(elements) {
  const rafraichir = () => {
    if (!elements.rubrique.open) return;
    const lignes = lignesDeLaPlace(taillesDuStockage());
    elements.total.textContent = `Total : ${formaterVolume(lignes.reduce((somme, { taille }) => somme + taille, 0))} sur environ 5M`;
    elements.corps.replaceChildren(...lignes.map((ligne) => ligneDeLaPlace(ligne, rafraichir)));
  };
  elements.rubrique.addEventListener('toggle', rafraichir);
  // Une boite ouverte d'ici a pu liberer de la place ; les Reglages rouverts aussi relisent. `close` ne remonte pas : en capture.
  document.addEventListener('close', rafraichir, true);
  document.getElementById('bouton-reglages').addEventListener('click', rafraichir);
}

// L'alerte avant que le navigateur soit plein (saab, 2026-12-18 : « faire une alerte qui montre ce qui existe avant que le navigateur
// soit plein pour pouvoir faire le ménage ») : a l'ouverture de KAAH, jamais pendant un coup, une fois par jour au plus.
// Renvoie vrai si elle s'affiche.
const CLE_ALERTE_PLACE_DITE = 'kaah-alerte-place-dite';
const LIGNES_CITEES_DANS_L_ALERTE = 3;
function alerterDeLaPlace(confirmation) {
  const tailles = taillesDuStockage();
  const lignes = lignesDeLaPlace(tailles);
  // Les noms traduits ici : la traduction du message entier ne regarde pas dans ce qu'il cite.
  const dejaPris = lignes.slice(0, LIGNES_CITEES_DANS_L_ALERTE).map(({ nom, taille }) => `${traduire(nom) ?? nom} ${formaterVolume(taille)}`).join(', ');
  const aujourdHui = new Date().toDateString();
  if (!bientotPlein(tailles) || window.localStorage.getItem(CLE_ALERTE_PLACE_DITE) === aujourdHui) return false;
  try {
    window.localStorage.setItem(CLE_ALERTE_PLACE_DITE, aujourdHui);
  } catch {
    // Deja plein : elle reviendra a la prochaine ouverture.
  }
  confirmation.demander(
    `La place du navigateur est bientôt pleine (environ 5 Mo). Déjà pris : ${dejaPris}. Pleine, vos parties ne s'enregistreraient plus. Faire le ménage maintenant ?`,
    ouvrirLaPlaceUtilisee,
    'Faire le ménage',
    { texte: 'Plus tard', titre: 'KAAH le redira demain' },
    { confirmerVert: true, titreConfirmer: 'Montre tout ce qui est gardé, et quoi supprimer. Rien ne s’efface tout seul' }
  );
  return true;
}

function ouvrirLaPlaceUtilisee() {
  toucher('#bouton-reglages');
  const rubrique = document.querySelector('[data-rubrique="place-utilisee"]');
  rubrique.open = true;
  rubrique.scrollIntoView({ block: 'start' });
}
