// L'icone Entrainement / Ceinture (saab, 2026-10-09 et 10) : la ceinture prend la
// couleur de la plus basse du proprietaire de l'appareil (interface/noms-connus.js) —
// « la ceinture de l'icône prend la couleur du plus bas grade Variante/PZL » — et 4
// ronds disent ses ceintures : en haut a gauche Variantes, a droite PZL ; en bas,
// celles d'avant (moteur/entrainement-serie.js, precedente). Verte, sans ronds, sans
// proprietaire. En haut au milieu, A ou GA : le plateau de ces ceintures (chacun a les siennes).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : CEINTURES, ceintureDuGrade (moteur/entrainement.js),
// proprietaireDeLAppareil (interface/noms-connus.js), entrainementAuGrandAbalone (interface/profils-entrainement.js), parcoursDuJoueur
// (interface/entrainement-partie.js) viennent de fichiers charges avant celui-ci.

const RONDS_DE_L_ICONE = [
  ['--rond-variantes', 'variantes', 'ceinture', '.rond-variantes'],
  ['--rond-pzl', 'pzl', 'ceinture', '.rond-pzl'],
  ['--rond-variantes-precedente', 'variantes', 'precedente', '.rond-variantes-precedente'],
  ['--rond-pzl-precedente', 'pzl', 'precedente', '.rond-pzl-precedente'],
];

// `nom` : le proprietaire de l'appareil pour l'icone de la colonne ; le joueur de la boite, a cote de son nom.
function colorerIconeEntrainement(bouton, nom = proprietaireDeLAppareil()) {
  bouton.querySelector('.plateau-de-l-icone').textContent = entrainementAuGrandAbalone() ? 'GA' : 'A';
  for (const [propriete, , , rond] of RONDS_DE_L_ICONE) {
    bouton.style.removeProperty(propriete);
    bouton.querySelector(rond)?.classList.remove('rond-visible');
  }
  if (!nom) {
    bouton.style.removeProperty('--couleur-ceinture');
    return;
  }
  const parcours = { variantes: parcoursDuJoueur(nom, 'variantes'), pzl: parcoursDuJoueur(nom, 'pzl') };
  for (const [propriete, sorte, cle, rond] of RONDS_DE_L_ICONE) {
    const ceinture = CEINTURES[parcours[sorte][cle] ?? -1];
    if (!ceinture) continue;
    bouton.style.setProperty(propriete, ceinture.couleur);
    bouton.querySelector(rond)?.classList.add('rond-visible');
  }
  const libelle = (sorte) => {
    const ceinture = CEINTURES[parcours[sorte].ceinture];
    if (!ceinture) return 'sans ceinture'; // pas encore la blanche (moteur/entrainement-serie.js)
    return ceinture.dan ? ceinture.nom : `ceinture ${ceinture.nom.toLowerCase()}`;
  };
  bouton.style.setProperty('--couleur-ceinture', ceintureDuGrade(Math.min(parcours.variantes.ceinture, parcours.pzl.ceinture)).couleur);
  bouton.title = `Entraînement / Ceinture${entrainementAuGrandAbalone() ? ' (Grand Abalone)' : ''} — ${nom} : ${libelle('variantes')} en Variantes, ${libelle('pzl')} en PZL`;
}

// La meme icone, avec ses ronds, a cote du nom d'un joueur (saab, 2026-12-23 : « mettre l'icone existant de la ceinture càd avec
// les ronds, se serait plus cohérent »). `place` : un <span class="icone-ceinture"> ; sans nom, rien.
function montrerLaCeintureDuNom(bouton, place, nom) {
  place.hidden = !nom;
  if (!nom) return;
  if (!place.firstChild) place.append(bouton.querySelector('.icone-ceinture svg').cloneNode(true));
  colorerIconeEntrainement(place, nom);
}
