// « Niveau ceinture » et « Hasard au choix », dans le choix d'une machine KAI++ (interface/choix-joueurs.js ; saab, 2026-12-20 :
// « ajouter une coche "niveau ceinture" et l'autre coche pour régler comme on veut », puis « KAI1 est celui de la ceinture, KAI1_1 avec un peu moins de hasard »).
// Une coche enleve l'autre ; aucune des deux : la machine d'avant, sans hasard (sauf le bouton Hasard, interface/hasard.js).
//
// Dans un choix : `niveauCeinture` (cochee au depart), `marche` (moteur/niveaux-ceinture.js), `hasard` (null : pas de hasard au
// choix).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : reglageDuNiveauDeCeinture, niveauDeCeintureDeLaMachine
// (moteur/niveaux-ceinture.js), CEINTURES (moteur/entrainement.js), FORME_ABALONE (moteur/plateau.js), avecLePlateauDeLEntrainement,
// profilEntrainementIntegre (interface/profils-entrainement.js), reglagesDuProfilEntrainement (moteur/entrainement-lecture.js), SUFFIXE_HASARD_NOM_IA (moteur/ia.js), MOTEUR_PROPOSE_IA (interface/choix-joueurs.js, a l'usage).

const HASARD_AU_CHOIX_PROPOSE = 30;
const HASARD_AU_CHOIX_MAX = 100;

// Les grades du profil integre, ceux d'Abalone : KAI++ ne joue que la. Jamais ceux d'un profil personnel : un profil d'avant la
// ligne « IA Hasard » n'en a aucun, et − et + n'avaient rien a changer (saab, 2026-12-20 : « il n'y a plus h50 mais 1 et les +- ne
// fonctionnent pas »). Le meme niveau 1_h60 partout, aussi.
const ceinturesDAbalone = () => avecLePlateauDeLEntrainement(FORME_ABALONE.nom, () => reglagesDuProfilEntrainement(profilEntrainementIntegre()).ceintures);

const niveauDeCeintureDuChoix = (choix) =>
  choix.niveauCeinture && choix.role === MOTEUR_PROPOSE_IA ? reglageDuNiveauDeCeinture(ceinturesDAbalone(), choix.niveau, choix.marche) : null;

// Le choix avec les vraies valeurs de sa ceinture : c'est lui qui fait la machine, et qui part dans le QR d'un tournoi (un autre
// telephone peut avoir d'autres reglages d'Entrainement).
function choixAvecLaCeinture(choix) {
  const ceinture = niveauDeCeintureDuChoix(choix);
  if (!ceinture) return choix;
  return { ...choix, niveauCeinture: false, elagage: ceinture.elagage, hasard: ceinture.hasard };
}

// Ce que le choix ajoute a sa machine (moteur/ia.js, lireMachine) ; sans hasard a elle, le bouton Hasard reste libre.
const hasardDeLaMachineDuChoix = ({ hasard = null }) => ({ hasard: hasard ?? undefined });

// L'inverse, pour la boite du nom : ce que joue deja `machine`.
function hasardDuChoixDeLaMachine(machine) {
  const ceinture = machine.moteur === MOTEUR_PROPOSE_IA ? niveauDeCeintureDeLaMachine(ceinturesDAbalone(), machine) : null;
  // Son elagage est celui de la ceinture, pas un elagage force : decochee, celui du profil revient.
  if (ceinture) return { niveauCeinture: true, marche: ceinture.marche, elagage: null };
  return { niveauCeinture: false, hasard: machine.hasard ?? null };
}

// Ce que joue la machine, et ce que « h50 » veut dire dans son nom (saab, 2026-12-20).
function detailDuHasard({ niveauCeinture, hasard }, ceinture) {
  const enClair = (pourcent) => (pourcent ? `h${pourcent} = Hasard ${pourcent} %` : 'sans Hasard');
  if (ceinture) return `Ceinture ${CEINTURES[ceinture.ceinture].nom.toLowerCase()} : élagage ${ceinture.elagage} ; ${enClair(ceinture.hasard)}`;
  if (niveauCeinture) return 'À partir de la Noire : la machine ne change pas, sans Hasard.';
  return hasard ? enClair(hasard) : 'Sans Hasard : toujours son meilleur coup.';
}

// Les deux lignes, sous les niveaux (`apres`). `lire()` : le choix ; `changer(retouche)`. Renvoie afficher().
function creerLignesDuHasard(apres, lire, changer) {
  const element = (balise, proprietes, ...enfants) => {
    const cree = Object.assign(document.createElement(balise), proprietes);
    cree.append(...enfants);
    return cree;
  };
  const caseCeinture = element('input', { type: 'checkbox', className: 'choix-niveau-ceinture' });
  const marcheDe = (texte, title, pas) => {
    const bouton = element('button', { type: 'button', className: 'bouton-pas', textContent: texte, title });
    bouton.addEventListener('click', () => changer({ marche: niveauDeCeintureDuChoix(lire()).marche + pas }));
    return bouton;
  };
  const moins = marcheDe('−', 'Plus faible : 10 % de Hasard en plus, au plus celui de la ceinture', -1);
  const plus = marcheDe('+', 'Plus fort : 10 % de Hasard en moins, jusqu’à 0', 1);
  const nomDuNiveau = element('b', { className: 'reglage-en-cours' });
  const marches = element('span', { className: 'nombre-avec-boutons marches-ceinture' }, moins, nomDuNiveau, plus);
  const libelleCeinture = element('label', { title: 'Cochée : la machine joue comme celle de la ceinture de ce niveau (son élagage et son Hasard). Décochée : sans hasard, avec l’élagage de son profil' }, caseCeinture, ' Niveau ceinture');
  const detail = element('p', { className: 'note-reglages reglage-kai detail-niveau-ceinture' });

  const caseHasard = element('input', { type: 'checkbox', className: 'choix-hasard' });
  const champHasard = element('input', { type: 'number', className: 'nombre-reglage choix-hasard-pourcent', min: 0, max: HASARD_AU_CHOIX_MAX, step: 5, title: 'En % d’une bille : plus il est grand, plus la machine est faible. 0 : jamais, même avec le bouton Hasard' });
  const libelleHasard = element('label', { title: 'Cochée : votre Hasard à la place de celui de la ceinture ; la machine garde l’élagage de son profil' }, caseHasard, ' Hasard au choix (%)');
  apres.after(element('div', { className: 'ligne-choix-machine reglage-kai' }, libelleCeinture, marches), detail, element('div', { className: 'ligne-choix-machine reglage-kai' }, libelleHasard, champHasard));

  // Saab, 2026-12-30 : « Avertir que les niveaux [...] de ceinture est plus faible que KAI avec ceinture et hasard décoché » (deux
  // parties perdues contre AbaPro au niveau 6_h10). Jamais a partir du niveau 7 : la case n'y change rien.
  const alerte = element('p', { className: 'note-reglages reglage-kai alerte-niveau-ceinture', textContent: '⚠ Plus faible que le même niveau avec ces deux cases décochées : décochez-les pour sa vraie force.' });
  caseHasard.closest('div').after(alerte);

  let dernierHasard = HASARD_AU_CHOIX_PROPOSE;
  const poserLeHasard = (hasard) => changer({ niveauCeinture: false, hasard });
  caseCeinture.addEventListener('change', () => changer({ niveauCeinture: caseCeinture.checked, marche: 0, hasard: null, reflexionMax: null }));
  caseHasard.addEventListener('change', () => poserLeHasard(caseHasard.checked ? dernierHasard : null));
  champHasard.addEventListener('change', () => {
    dernierHasard = Math.min(HASARD_AU_CHOIX_MAX, Math.max(0, Math.round(Number(champHasard.value)) || 0));
    poserLeHasard(dernierHasard);
  });

  return function afficher() {
    const choix = lire();
    const ceinture = niveauDeCeintureDuChoix(choix);
    caseCeinture.checked = choix.niveauCeinture;
    marches.hidden = !ceinture;
    if (ceinture) {
      nomDuNiveau.textContent = `${choix.niveau}${ceinture.hasard ? `${SUFFIXE_HASARD_NOM_IA}${ceinture.hasard}` : ''}`;
      moins.disabled = ceinture.marche === 0;
      plus.disabled = ceinture.marche === ceinture.marcheMax;
    }
    detail.textContent = detailDuHasard(choix, ceinture);
    if (choix.hasard !== null) dernierHasard = choix.hasard;
    caseHasard.checked = !choix.niveauCeinture && choix.hasard !== null;
    champHasard.value = dernierHasard;
    alerte.hidden = !ceinture && !(caseHasard.checked && choix.hasard > 0);
    // Le reglage qui joue, encadre en orange (saab, 2026-12-20 : « encadrer 1_h50 si coché, ou encadrer 30 si Hasard choix coché »).
    champHasard.classList.toggle('reglage-en-cours', caseHasard.checked);
  };
}
