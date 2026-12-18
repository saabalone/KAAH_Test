// « Garder n parties finies » (saab, 2026-12-07 : « supprimer automatiquement les parties (sauf celles en cours) pour ceux
// qui ne veulent rien garder » ; « Effacées pour de bon » ; « par défaut on ne vide rien, il n'y a que ceux qui ne veulent
// garder que n parties devront faire leur réglage ») : le champ, dans Mes parties, a cote d'Alerte rouge. Vide : tout garder.
// Un nombre : apres chaque sauvegarde, les parties finies les plus anciennes au-dela de n s'effacent pour de bon — ni
// Corbeille, ni fichier. Les parties en cours et celle affichee restent toujours (moteur/parties-finies-en-trop.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : partiesFiniesEnTrop (moteur/parties-finies-en-trop.js),
// listerPartiesEnregistrees, ecrirePartiesEnregistrees, obtenirIdPartieActive (interface/sauvegarde.js) viennent de
// fichiers charges avant celui-ci.

const CLE_PARTIES_FINIES_A_GARDER = 'kaah-parties-finies-a-garder';

// null : tout garder (le defaut, et toute valeur illisible).
function lirePartiesFiniesAGarder() {
  try {
    const brut = window.localStorage.getItem(CLE_PARTIES_FINIES_A_GARDER);
    const valeur = brut === null || brut.trim() === '' ? NaN : Number(brut);
    return Number.isInteger(valeur) && valeur >= 0 ? valeur : null;
  } catch {
    return null;
  }
}

function ecrirePartiesFiniesAGarder(valeur) {
  try {
    if (valeur === null) window.localStorage.removeItem(CLE_PARTIES_FINIES_A_GARDER);
    else window.localStorage.setItem(CLE_PARTIES_FINIES_A_GARDER, String(valeur));
  } catch {
    // Tant pis : rien ne s'effacera.
  }
}

// Les boutons − et + (saab, 2026-12-07 : « monter /descendre des chiffres plutôt que d'utiliser le clavier du tél ») : de palier
// en palier ; au-dessus du dernier, tout garder (null), et − depuis « tout » : le dernier palier.
const PALIERS_DE_PARTIES_A_GARDER = [0, 1, 5, 10, 20, 50, 100, 200, 500];
function palierVoisinAGarder(garder, sens) {
  const valeur = garder ?? Infinity;
  if (sens > 0) return PALIERS_DE_PARTIES_A_GARDER.find((palier) => palier > valeur) ?? null;
  return PALIERS_DE_PARTIES_A_GARDER.findLast((palier) => palier < valeur) ?? PALIERS_DE_PARTIES_A_GARDER[0];
}

const partiesFiniesAEffacer = (garder) => partiesFiniesEnTrop(listerPartiesEnregistrees(), garder, obtenirIdPartieActive());

// Efface pour de bon les parties finies en trop selon le reglage ; renvoie combien.
function effacerLesPartiesFiniesEnTrop() {
  const ids = new Set(partiesFiniesAEffacer(lirePartiesFiniesAGarder()));
  if (ids.size > 0) ecrirePartiesEnregistrees(listerPartiesEnregistrees().filter((entree) => !ids.has(entree.id)));
  return ids.size;
}

// Le champ (index.html, #champ-parties-finies-a-garder). A la validation d'un nombre qui effacerait des parties, une
// confirmation le dit d'abord (pour de bon) ; refusee, le champ reprend l'ancien reglage. `apres` : rafraichir la liste et
// les compteurs.
function demarrerReglagePartiesAGarder(champ, demanderConfirmation, apres) {
  const afficher = () => {
    const garder = lirePartiesFiniesAGarder();
    champ.value = garder === null ? '' : String(garder);
  };
  afficher();
  // `change`, pas `input` : taper « 10 » passerait par « 1 » et effacerait trop.
  champ.addEventListener('change', () => {
    const valeur = champ.value.trim() === '' ? null : Number(champ.value);
    const garder = Number.isInteger(valeur) && valeur >= 0 ? valeur : null;
    const nombre = partiesFiniesAEffacer(garder).length;
    const valider = () => {
      ecrirePartiesFiniesAGarder(garder);
      effacerLesPartiesFiniesEnTrop();
      afficher();
      apres();
    };
    if (nombre === 0) return valider();
    // Le nombre retenu se reaffiche tout de suite : la question fermee sans repondre (un clic a cote) ne laisse pas le nouveau.
    afficher();
    demanderConfirmation(`Parties finies gardées : ${garder} au plus. À effacer pour de bon (ni Corbeille, ni fichier) : ${nombre}. Les parties en cours restent.`, valider, 'Effacer');
  });
  // Comme une valeur tapee : la meme confirmation s'il faut effacer.
  for (const bouton of champ.parentElement.querySelectorAll('[data-pas]')) {
    bouton.addEventListener('click', () => {
      const garder = palierVoisinAGarder(lirePartiesFiniesAGarder(), Number(bouton.dataset.pas));
      champ.value = garder === null ? '' : String(garder);
      champ.dispatchEvent(new Event('change'));
    });
  }
}
