// Les RONDS VERTS de chaque joueur (saab, 2026-12-09 : « Chaque joueur pourra choisir soit Nacre, soit Etendu, soit les 2,
// mais jamais aucun ») : deux cases, dans la boite du nom et dans Nouvelle partie (« Il faudrait les mettre aussi dans la boite
// Nouvelle partie »). Retenues sur cet appareil pour le NOM du joueur, pas pour son camp (« si on inverse chacun doit garder
// son mode »). Ce que montre chaque choix : moteur/destinations.js.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : NOMS_PAR_DEFAUT (moteur/revanche.js) vient d'un fichier charge avant
// celui-ci.

const CLE_DESTINATIONS = 'kaah_ronds_verts';
const DESTINATIONS_PAR_DEFAUT = { nacre: true, etendu: false };
// Le nom du joueur d'un camp de la partie en cours ; donne par brancherLesDestinationsDuJoueur.
let nomDuJoueurDuCamp = (camp) => NOMS_PAR_DEFAUT[camp];

function destinationsRetenues() {
  try {
    return JSON.parse(localStorage.getItem(CLE_DESTINATIONS) ?? '{}');
  } catch {
    return {};
  }
}

function destinationsDuNom(nom) {
  const retenus = destinationsRetenues()[nom];
  return retenus && (retenus.nacre || retenus.etendu) ? retenus : DESTINATIONS_PAR_DEFAUT;
}

// Les ronds du joueur au trait (interface/saisie.js).
function choixDesDestinations(camp) {
  return destinationsDuNom(nomDuJoueurDuCamp(camp));
}

function retenirLesDestinations(nom, cases) {
  const tous = destinationsRetenues();
  tous[nom] = { nacre: cases.nacre.checked, etendu: cases.etendu.checked };
  localStorage.setItem(CLE_DESTINATIONS, JSON.stringify(tous));
}

function montrerLesDestinations(cases, nom) {
  const choix = destinationsDuNom(nom);
  cases.nacre.checked = choix.nacre;
  cases.etendu.checked = choix.etendu;
}

// Jamais aucun : decocher la seule cochee coche l'autre.
function brancherJamaisAucun(cases) {
  for (const [caseTouchee, autre] of [[cases.nacre, cases.etendu], [cases.etendu, cases.nacre]]) {
    caseTouchee.addEventListener('change', () => {
      if (!caseTouchee.checked && !autre.checked) autre.checked = true;
    });
  }
}

const quandLaBoiteSOuvre = (dialogue, faire) =>
  new MutationObserver(() => dialogue.open && faire()).observe(dialogue, { attributes: true, attributeFilter: ['open'] });

// La boite du nom. `elements` : { dialogue (son camp dans data-camp), nacre, etendu, valider, champNom } ; `nomDuCamp(camp)` :
// le nom du joueur de ce camp, celui que Valider vient de garder.
function brancherLesDestinationsDuJoueur(elements, nomDuCamp) {
  nomDuJoueurDuCamp = nomDuCamp;
  quandLaBoiteSOuvre(elements.dialogue, () => montrerLesDestinations(elements, nomDuCamp(elements.dialogue.dataset.camp)));
  brancherJamaisAucun(elements);
  // Apres Valider (bouton ou Entree) : le nom garde est alors celui du camp, un nom tape dans la boite compris.
  function retenir() {
    const camp = elements.dialogue.dataset.camp;
    const cases = { nacre: { checked: elements.nacre.checked }, etendu: { checked: elements.etendu.checked } };
    if (camp) setTimeout(() => retenirLesDestinations(nomDuCamp(camp), cases));
  }
  elements.valider.addEventListener('click', retenir);
  elements.champNom.addEventListener('keydown', (evenement) => evenement.key === 'Enter' && retenir());
}

// Nouvelle partie : les cases de chaque joueur (.choix-joueur, son camp dans data-camp) suivent le nom tape ; Creer les retient
// pour ce nom (vide : Joueur_1 ou Joueur_2), s'il est humain et la rubrique des joueurs visible (pas Pendule seule).
function brancherLesDestinationsDeNouvellePartie(dialogue, valider) {
  const joueurs = [...dialogue.querySelectorAll('.choix-joueur')].map((element) => ({
    champNom: element.querySelector('.choix-nom-joueur'),
    nom() {
      return this.champNom.value.trim() || NOMS_PAR_DEFAUT[element.dataset.camp];
    },
    cases: { nacre: element.querySelector('.case-ronds-nacre'), etendu: element.querySelector('.case-ronds-etendu') },
  }));
  for (const joueur of joueurs) {
    brancherJamaisAucun(joueur.cases);
    joueur.champNom.addEventListener('input', () => montrerLesDestinations(joueur.cases, joueur.nom()));
  }
  quandLaBoiteSOuvre(dialogue, () => joueurs.forEach((joueur) => montrerLesDestinations(joueur.cases, joueur.nom())));
  valider.addEventListener('click', () => {
    for (const joueur of joueurs) if (!joueur.champNom.closest('[hidden]')) retenirLesDestinations(joueur.nom(), joueur.cases);
  });
}
