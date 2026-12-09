// Le HANDICAP des parties du banc (saab, 2026-12-08 : « Dans le Banc/Les parties il faudrait pouvoir créer une variante handicap
// comme on vient de faire ») : deux compteurs, pour toutes les variantes cochees (« Pour toutes les variantes »), « au choix :
// Suivre l'essai / Fixé par couleur » ; puis les billes a ENLEVER (« Il faut aussi pouvoir choisir d'enlever des billes » ;
// « Cliquer sur un plateau ») : « Enlever des billes… » montre une variante cochee sur un petit plateau, on y touche les
// billes (retouchee, une bille revient), Terminer les garde, Annuler les laisse comme avant. La regle : moteur/banc-essais.js,
// varianteAvecLeHandicapDuBanc.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : HANDICAP_MAX (moteur/handicap.js), avecLaForme, formeNommee, FORME_ABALONE,
// FORME_GRAND_ABALONE (moteur/plateau.js), lirePosition (moteur/notation.js), depuisNotation (moteur/plateau.js), dessinerPlateau,
// dessinerNoirEnBas, poserBille (rendu/plateau-svg.js) ne servent qu'une fois la page chargee.

// `elements` : { dialogue, premier, second (les compteurs), suit (le choix), enlever (le bouton), ejectees (la case), billes (ce
// qui est enleve, en clair), zone, variante (le choix de la variante montree), plateau (le <svg>), terminer, annuler } ;
// `variantesCochees()` : [{ nom, position }] ; `grandAbalone()` : le plateau choisi. Renvoie { handicap() } : celui de parametres
// (moteur/banc-essais.js, partiesDuBanc), ou null.
// Les billes enlevees sont celles de CHAQUE VARIANTE (saab, 2026-12-09 : « il ne faut pas enlever sur chaque variantes car il peut
// y avoir une bille noire enlevée dans une variante qui est blanche dans une autre ») : on choisit la variante montree.
function brancherLeHandicapDuBanc(elements, variantesCochees, grandAbalone) {
  let enlevees = new Map(); // « plateau|variante » -> ses cases
  let brouillon = new Map(); // pendant le choix : Terminer le garde, Annuler l'oublie

  const forme = () => (grandAbalone() ? FORME_GRAND_ABALONE : FORME_ABALONE);
  const cle = (nom) => `${forme().nom}|${nom}`;
  const parProfil = () => elements.suit.value === 'profil';
  // Celles des variantes cochees, sur ce plateau : { nom: cases }.
  const enleveesDesCochees = () => Object.fromEntries(variantesCochees().map(({ nom }) => [nom, enlevees.get(cle(nom)) ?? []]).filter(([, cases]) => cases.length > 0));
  // « Enlevées : » est dans la page (traduit) ; la ligne se cache sans case.
  function montrerLesEnlevees() {
    const parVariante = Object.entries(enleveesDesCochees());
    elements.billes.textContent = parVariante.map(([nom, cases]) => `${nom} ${cases.join(' ')}`).join(' ; ');
    elements.billes.parentElement.hidden = parVariante.length === 0;
  }

  elements.suit.addEventListener('change', () => elements.dialogue.classList.toggle('banc-handicap-par-profil', parProfil()));

  function fermerLePlateau() {
    elements.zone.hidden = true;
    elements.plateau.innerHTML = '';
  }

  // La variante choisie, ses billes touchees dans le brouillon.
  function dessiner() {
    const variante = variantesCochees().find(({ nom }) => nom === elements.variante.value);
    elements.plateau.innerHTML = '';
    if (!variante) return;
    const touchees = brouillon.get(cle(variante.nom)) ?? [];
    // Noir en bas, sur le plateau du banc (comme l'apercu des variantes, interface/variantes.js).
    dessinerNoirEnBas(() =>
      avecLaForme(forme(), () => {
        dessinerPlateau(elements.plateau);
        for (const [notation, bille] of Object.entries(lirePosition(variante.position).plateau)) {
          const { q, r } = depuisNotation(notation);
          const element = poserBille(elements.plateau, { id: `banc-retrait-${bille.id}`, q, r, couleur: bille.couleur });
          element.classList.toggle('bille-a-retirer', touchees.includes(notation));
        }
      })
    );
  }

  elements.enlever.addEventListener('click', () => {
    const cochees = variantesCochees();
    if (cochees.length === 0) return window.alert('Cochez au moins une variante (Les parties).');
    brouillon = new Map(enlevees);
    const avant = elements.variante.value;
    elements.variante.replaceChildren(...cochees.map(({ nom }) => new Option(nom, nom)));
    if (cochees.some(({ nom }) => nom === avant)) elements.variante.value = avant;
    dessiner();
    elements.zone.hidden = false;
  });
  elements.variante.addEventListener('change', dessiner);

  elements.plateau.addEventListener('click', (evenement) => {
    const bille = evenement.target.closest('.bille[data-notation]');
    if (!bille) return;
    const notation = bille.dataset.notation;
    const siennes = new Set(brouillon.get(cle(elements.variante.value)) ?? []);
    if (siennes.has(notation)) siennes.delete(notation);
    else siennes.add(notation);
    brouillon.set(cle(elements.variante.value), [...siennes].sort());
    bille.classList.toggle('bille-a-retirer', siennes.has(notation));
  });

  elements.terminer.addEventListener('click', () => {
    enlevees = brouillon;
    fermerLePlateau();
    montrerLesEnlevees();
  });
  elements.annuler.addEventListener('click', fermerLePlateau);

  const compteur = (champ) => Math.max(0, Math.min(HANDICAP_MAX, Math.round(Number(champ.value) || 0)));

  return {
    handicap() {
      montrerLesEnlevees();
      const [premier, second] = [compteur(elements.premier), compteur(elements.second)];
      const parVariante = enleveesDesCochees();
      if (premier === 0 && second === 0 && Object.keys(parVariante).length === 0) return null;
      const enleve = { enlevees: parVariante, ejectees: elements.ejectees.checked };
      return parProfil() ? { suit: 'profil', essai: premier, reference: second, ...enleve } : { suit: 'couleur', noir: premier, blanc: second, ...enleve };
    },
  };
}
