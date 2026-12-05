// La CONFIRMATION des ceintures sautees, ou de celle d'en dessous (extrait de moteur/entrainement-serie.js, regle des 200
// lignes ; LA REGLE de la serie et de sa confirmation y est ecrite en entier). Pur, comme lui.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : MANCHE_NEUVE, sansCle, ajouterGagne, ceintureObtenue, reinitialiser,
// suiteDUnEssai, sensGagne (moteur/entrainement-serie.js et moteur/entrainement-essais.js), CEINTURE_BLANCHE viennent d'autres
// fichiers du moteur, appeles seulement a l'usage.

// Les ceintures a confirmer encore : les sautees, ou celle d'en dessous.
function ceinturesSauteesOuDessous({ ceinture, cible }) {
  const toutes = cible === ceinture + 1 ? [ceinture] : Array.from({ length: cible - ceinture - 1 }, (_, i) => ceinture + 1 + i);
  return toutes.filter((grade) => grade !== SANS_CEINTURE); // sans ceinture : rien en dessous
}

function ceinturesAConfirmer(parcours) {
  const entier = complet(parcours);
  const toutes = entier.aConfirmerCeintures.length > 0 ? entier.aConfirmerCeintures : ceinturesSauteesOuDessous(entier);
  return toutes.filter((autre) => !entier.confirmees.includes(autre));
}

// Les jeux reussis au-dessus de `ceinture` (saab, 2026-10-23 : « ce qui est réussi au-dessus est
// validé en dessous, ça reste logique et ça allège ») : a la visee, a une ceinture confirmee en
// route, ou lors d'une tentative d'avant.
const gagnesAuDessus = (gagnes, ceinture) => Object.entries(gagnes ?? {}).filter(([autre]) => Number(autre) > ceinture).flatMap(([, noms]) => noms);

// Les jeux a gagner sur chaque ceinture a confirmer qui a des imposes (`regles.imposesDe(ceinture)`,
// moteur/entrainement-lecture.js) : ceux qu'on n'a pas encore reussis au-dessus d'elle.
function jeuxDesCeinturesAConfirmer({ cible }, aConfirmer, gagnes, regles) {
  return Object.fromEntries(
    aConfirmer
      .filter((autre) => autre < cible && (regles.imposesDe?.(autre) ?? []).length > 0)
      .map((autre) => [autre, regles.imposesDe(autre).filter((nom) => !gagnesAuDessus(gagnes, autre).includes(nom))])
  );
}

// Ce qui reste a gagner pour confirmer `ceinture` (une ceinture a jeux imposes) : ni deja confirme
// la, ni reussi au-dessus depuis ; null sans jeux imposes.
function resteAConfirmer(parcours, ceinture) {
  const entier = complet(parcours);
  const aFaire = entier.aFaireEnConfirmation[ceinture];
  if (!aFaire) return null;
  const faits = [...(entier.jeuxConfirmes[ceinture] ?? []), ...gagnesAuDessus(entier.gagnes, ceinture)];
  return aFaire.filter((nom) => !faits.includes(nom));
}

// Les jeux qu'on peut jouer pour confirmer `ceinture` : ceux qui restent a gagner sur une
// ceinture a jeux imposes, sinon ses `proposes` (un seul gagne suffit).
function jeuxDeConfirmation(parcours, ceinture, proposes) {
  return resteAConfirmer(parcours, ceinture) ?? proposes;
}

// Une ceinture a confirmer dont tout est deja gagne : confirmee d'office.
const confirmeesDOffice = (aFaire) => Object.entries(aFaire).filter(([, noms]) => noms.length === 0).map(([ceinture]) => Number(ceinture));

// Un jeu de confirmation, sur `ceinture`. Une ceinture a un seul sens (`regles.sensSeulDe`) se confirme avec lui,
// sans revanche (saab, 2026-12-02 : « si dans cette ceinture il n'y a qu'un camp à faire c'est donc validé »).
function resultatDeConfirmation(parcours, ceinture, nom, sens, gagne, regles) {
  const sensSeul = regles.sensSeulDe?.(ceinture) ?? null;
  if (sensSeul && sens !== sensSeul) return null;
  const avecRevanche = !sensSeul && (regles.revancheDeConfirmation ?? regles.revanche);
  const cle = `${ceinture}|${nom}`;
  const avant = { ...MANCHE_NEUVE, ...parcours.enConfirmation[cle] };
  // Une ceinture a jeux imposes : seulement ceux qui restent a gagner.
  const aFaire = parcours.aFaireEnConfirmation[ceinture];
  const dejaConfirmes = parcours.jeuxConfirmes[ceinture] ?? [];
  if (aFaire && !resteAConfirmer(parcours, ceinture).includes(nom)) return null;
  if (avecRevanche && avant[sens]) return null;
  const { jeu, issue } = suiteDUnEssai(avant, gagne, regles, sens);
  if (issue === 'essai rate' || issue === 'rattrapage') return { parcours: { ...parcours, enConfirmation: { ...parcours.enConfirmation, [cle]: jeu } }, evenement: issue };
  if (issue === 'reinitialiser') return reinitialiser(parcours, { confirmees: confirmeesDOffice(parcours.aFaireEnConfirmation), enConfirmation: {}, jeuxConfirmes: {} }, regles);
  const manche = sensGagne(jeu, sens);
  if (avecRevanche && !(manche.aller && manche.revanche)) return { parcours: { ...parcours, enConfirmation: { ...parcours.enConfirmation, [cle]: manche } }, evenement: 'reste la revanche' };
  const gagnes = ajouterGagne(parcours.gagnes, ceinture, nom);
  const jeuxConfirmes = aFaire ? { ...parcours.jeuxConfirmes, [ceinture]: [...dejaConfirmes, nom] } : parcours.jeuxConfirmes;
  const avecLeJeu = { ...parcours, gagnes, jeuxConfirmes, enConfirmation: sansCle(parcours.enConfirmation, cle) };
  // Confirmees maintenant : celle du jeu (sans imposes, un jeu gagne suffit ; sinon tous les siens),
  // et celles du dessous dont tout est desormais reussi au-dessus.
  const finie = (autre) => (autre === ceinture && !aFaire) || resteAConfirmer(avecLeJeu, autre)?.length === 0;
  const nouvelles = ceinturesAConfirmer(avecLeJeu).filter(finie);
  if (nouvelles.length === 0) return { parcours: avecLeJeu, evenement: 'jeu reussi' };
  const enConfirmation = Object.fromEntries(Object.entries(avecLeJeu.enConfirmation).filter(([autre]) => !nouvelles.some((confirmee) => autre.startsWith(`${confirmee}|`))));
  const suite = { ...avecLeJeu, enConfirmation, confirmees: [...parcours.confirmees, ...nouvelles] };
  if (ceinturesAConfirmer(suite).length > 0) return { parcours: suite, evenement: 'ceinture confirmee' };
  return ceintureObtenue(suite, gagnes, true);
}
