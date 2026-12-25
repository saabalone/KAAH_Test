// L'icone Entrainement / Ceinture (saab, 2026-10-09 et 10) : la ceinture prend la
// couleur de la plus basse du proprietaire de l'appareil (interface/noms-connus.js) —
// « la ceinture de l'icône prend la couleur du plus bas grade Variante/PZL » — et 4
// ronds disent ses ceintures : en haut a gauche Variantes, a droite PZL ; en bas,
// celles d'avant (moteur/entrainement-serie.js, precedente). Verte, sans ronds, sans
// proprietaire. En haut au milieu, A ou GA : le plateau de ces ceintures (chacun a les siennes).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : CEINTURES, ceintureDuGrade (moteur/entrainement.js),
// proprietaireDeLAppareil (interface/noms-connus.js), entrainementAuGrandAbalone (interface/profils-entrainement.js), parcoursDuJoueur
// (interface/entrainement-partie.js), creerElementSVG (rendu/plateau-svg.js) viennent de fichiers charges avant celui-ci.

const RONDS_DE_L_ICONE = [
  ['--rond-variantes', 'variantes', 'ceinture', '.rond-variantes'],
  ['--rond-pzl', 'pzl', 'ceinture', '.rond-pzl'],
  ['--rond-variantes-precedente', 'variantes', 'precedente', '.rond-variantes-precedente'],
  ['--rond-pzl-precedente', 'pzl', 'precedente', '.rond-pzl-precedente'],
];

// Un rond avec un Dan (saab, 2026-12-25) : plus grand, son numero dedans, et la moitie gauche blanche pour une blanche et rouge —
// la couleur seule ne distinguait ni les 5 noires, ni le 6e du 10e Dan.
const RAYON_DU_ROND = 3.4;
const RAYON_DU_ROND_DE_DAN = 4.2;

function ecrireLeDan(cercle, { dan, motif }) {
  cercle.setAttribute('r', dan ? RAYON_DU_ROND_DE_DAN : RAYON_DU_ROND);
  if (!dan) return;
  const [x, y] = ['cx', 'cy'].map((nom) => Number(cercle.getAttribute(nom)));
  const numero = creerElementSVG('text', { class: 'dan-du-rond', x, y });
  numero.textContent = dan;
  const r = RAYON_DU_ROND_DE_DAN;
  const moitieBlanche = motif === 'blanche-rouge' ? [creerElementSVG('path', { class: 'moitie-du-rond', d: `M${x} ${y - r} A${r} ${r} 0 0 0 ${x} ${y + r} Z` })] : [];
  cercle.after(...moitieBlanche, numero);
}

// `parcours` : { variantes, pzl }, chacun { ceinture, precedente } (indices de CEINTURES), ou null (verte, sans ronds).
function colorerLesRonds(bouton, parcours) {
  for (const ajout of bouton.querySelectorAll('.dan-du-rond, .moitie-du-rond')) ajout.remove();
  for (const [propriete, , , rond] of RONDS_DE_L_ICONE) {
    bouton.style.removeProperty(propriete);
    bouton.querySelector(rond)?.classList.remove('rond-visible');
  }
  bouton.classList.remove('ceinture-a-tirets');
  if (!parcours) {
    bouton.style.removeProperty('--couleur-ceinture');
    return;
  }
  for (const [propriete, sorte, cle, rond] of RONDS_DE_L_ICONE) {
    const ceinture = CEINTURES[parcours[sorte][cle] ?? -1];
    if (!ceinture) continue;
    bouton.style.setProperty(propriete, ceinture.couleur);
    const cercle = bouton.querySelector(rond);
    if (!cercle) continue;
    cercle.classList.add('rond-visible');
    ecrireLeDan(cercle, ceinture);
  }
  const laPlusBasse = ceintureDuGrade(Math.min(parcours.variantes.ceinture, parcours.pzl.ceinture));
  bouton.style.setProperty('--couleur-ceinture', laPlusBasse.couleur);
  bouton.classList.toggle('ceinture-a-tirets', laPlusBasse.motif === 'blanche-rouge');
}

// Les ronds en toutes lettres, pour l'infobulle (saab, 2026-12-25 : « le survole qui indique ce qu'il y a d'écrit si on ne le voit
// pas bien ») : ceux du haut, et entre parentheses ceux du bas.
function direLesRonds(parcours) {
  const nomDe = (rang) => {
    const ceinture = CEINTURES[rang];
    if (!ceinture) return 'sans ceinture'; // pas encore la blanche (moteur/entrainement-serie.js)
    return ceinture.dan ? ceinture.nom : `ceinture ${ceinture.nom.toLowerCase()}`;
  };
  const libelle = ({ ceinture, precedente }) => (CEINTURES[precedente ?? -1] ? `${nomDe(ceinture)} (avant : ${nomDe(precedente)})` : nomDe(ceinture));
  return `${libelle(parcours.variantes)} en Variantes, ${libelle(parcours.pzl)} en PZL`;
}

// `nom` : le proprietaire de l'appareil pour l'icone de la colonne ; le joueur de la boite, a cote de son nom.
function colorerIconeEntrainement(bouton, nom = proprietaireDeLAppareil()) {
  bouton.querySelector('.plateau-de-l-icone').textContent = entrainementAuGrandAbalone() ? 'GA' : 'A';
  const parcours = nom ? { variantes: parcoursDuJoueur(nom, 'variantes'), pzl: parcoursDuJoueur(nom, 'pzl') } : null;
  colorerLesRonds(bouton, parcours);
  if (!nom) return;
  bouton.title = `Entraînement / Ceinture${entrainementAuGrandAbalone() ? ' (Grand Abalone)' : ''} — ${nom} : ${direLesRonds(parcours)}`;
}

// La meme icone, avec ses ronds, a cote du nom d'un joueur (saab, 2026-12-23 : « mettre l'icone existant de la ceinture càd avec
// les ronds, se serait plus cohérent »). `place` : un <span class="icone-ceinture"> ; sans nom, rien.
function montrerLaCeintureDuNom(bouton, place, nom) {
  place.hidden = !nom;
  if (!nom) return;
  if (!place.firstChild) place.append(bouton.querySelector('.icone-ceinture svg').cloneNode(true));
  colorerIconeEntrainement(place, nom);
}

// Des exemples dans l'Aide (saab, 2026-12-25 : « il faut déjà réussir le Dan et sur tél c'est lent ») : la vraie icone, pour chaque
// paire « Variantes,PZL » de `data-exemples-de-dan` (indices de CEINTURES).
function montrerLesExemplesDeDan(place) {
  const icone = document.querySelector('#bouton-entrainement .icone-ceinture');
  const exemples = place.dataset.exemplesDeDan.split(' ').map((paire) => {
    const [variantes, pzl] = paire.split(',').map(Number);
    const exemple = icone.cloneNode(true);
    exemple.querySelector('.plateau-de-l-icone').textContent = 'A';
    const parcours = { variantes: { ceinture: variantes, precedente: variantes - 1 }, pzl: { ceinture: pzl, precedente: pzl - 1 } };
    colorerLesRonds(exemple, parcours);
    exemple.title = `Exemple : ${direLesRonds(parcours)}`;
    return exemple;
  });
  place.replaceChildren(...exemples);
}
