// Le panneau SOLVEUR (saab, 2026-11-06 : « je ne sais pas lancer le solver sur une position, il manque un btn, non ? » ;
// « On ne met ce btn que dans version travail pour le moment et dans la barre d'outils » ; « met le btn au dessus du
// btn Test » ; « pour le moment le solver ne sera que sur PC » ; « il faudrait mettre dans la colonne de droite le
// tableau de recherche du solveur ») : un panneau de la colonne de droite, comme Conseils, jamais une boite qui
// recouvre le plateau. Sur la position affichee : le gain force le plus court pour le camp choisi, tour par tour, les
// solutions et leurs sequences au fil de la recherche (interface/solveur-position-recherche.js, le tableau dans
// interface/solveur-position-tableau.js), puis « Créer le PZL My », la boite My deja remplie — ce que saab faisait a
// la main avec le solveur de ULA. Ou bien Perd : les coups du camp au trait qui perdent (interface/solveur-position-
// perd.js). Ce fichier n'orchestre que le panneau.
//
// Le haut du panneau (la position, le camp qui doit gagner) suit le plateau : c'est ce que cherchera le prochain
// Chercher. Les resultats, eux, restent jusqu'a la recherche suivante, avec la position cherchee (saab, 2026-11-06 :
// « pendant que ça joue j'ai mis le solveur mais il n'affiche aucun coups » — le coup suivant de la partie les
// effacait). Un worker a soi, cree a chaque recherche avec le temps maxi choisi (interface/solveur.js) ; Arreter le
// coupe net.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : creerSolveur (interface/solveur.js),
// minutesConseilleesDuSolveur (moteur/solveur-position.js), rechercherAvecLeSolveur, lignesDuBilanDuSolveur,
// formulaireDuPuzzleDuSolveur, NOM_DU_CAMP_DU_SOLVEUR, MILLISECONDES_PAR_SECONDE_DU_SOLVEUR
// (interface/solveur-position-recherche.js),
// rechercherLesCoupsQuiPerdent, lignesDuBilanDesPertes (interface/solveur-position-perd.js), lignesDuTableauDuSolveur
// (interface/solveur-position-tableau.js), ecrirePosition (moteur/notation.js) viennent d'autres fichiers, appeles
// seulement a l'usage.

const TOURS_MAX_DU_SOLVEUR = 5; // si le champ est vide ou faux
const SECONDES_PAR_MINUTE_DU_SOLVEUR = 60;
const texteDeLaPosition = (etat) => `${ecrirePosition(etat)} — ${NOM_DU_CAMP_DU_SOLVEUR[etat.joueurAuTrait]} au trait`;

// `elements` : { bouton (l'icone), panneau, position, boutonsGagnant (data-gagnant), perd, toursMax, minutes, toutes (la case
// « Chercher toutes les solutions »), etat, resultat, liste, chercher, arreter, mini, uneSolution, creerPzl, fermer }. `rappels` : {
// etatActuel(), creerPuzzleMy(formulaire) (la boite My, deja remplie), montrerSequence(etat, coups, titre) (le petit
// plateau, interface/sequence-prevue.js) }. Renvoie { actualiser } — a appeler apres chaque coup ou navigation.
function demarrerSolveurPosition(elements, rappels) {
  let etat = null; // la position du prochain Chercher : celle du plateau
  let gagnant = 'noir';
  let perd = false; // Perd (interface/solveur-position-perd.js) : les coups du camp au trait qui perdent
  let solveur = null;
  let enCours = false;
  let cherche = null; // { etat, gagnant } de la derniere recherche
  let recherche = null; // son resultat (interface/solveur-position-recherche.js), quand un gain est prouve
  let allegement = null; // ou les positions de « Chercher un Mini » et « Vers 1 solution » (interface/solveur-mini.js)
  let choisie = null; // celle qu'on regarde : « Créer le PZL My » la prend

  const entier = (champ, defaut) => {
    const valeur = Number(champ.value);
    return Number.isInteger(valeur) && champ.value !== '' ? Math.max(Number(champ.min), Math.min(Number(champ.max), valeur)) : defaut;
  };
  const dire = (texte) => (elements.etat.textContent = texte);
  const montrerLaSequence = ({ coup, coups }) => rappels.montrerSequence(cherche.etat, coups, `Solveur : ${coup.toUpperCase()}, ${recherche.nomDuGagnant} doit gagner`);
  function afficherTableau() {
    if (allegement) elements.liste.replaceChildren(...lignesDesPositionsTrouvees(allegement, choisie, choisirLaPosition));
    else elements.liste.replaceChildren(...(recherche?.lignes ? lignesDuTableauDuSolveur(recherche, montrerLaSequence) : []));
  }
  function choisirLaPosition(trouvee) {
    choisie = trouvee;
    afficherTableau();
    afficherChoix();
    rappels.montrerSequence(lirePositionDuPuzzle(trouvee.position), trouvee.solutions[0]?.textes ?? [], `Solveur : ${trouvee.libelle}`);
  }

  function afficherChoix() {
    for (const bouton of elements.boutonsGagnant) bouton.classList.toggle('bouton-actif', !perd && bouton.dataset.gagnant === gagnant);
    elements.perd.classList.toggle('bouton-actif', perd);
    elements.chercher.hidden = enCours;
    elements.arreter.hidden = !enCours;
    elements.creerPzl.disabled = enCours || (allegement ? !choisie : !recherche?.fini || recherche.perd || !recherche.lignes.some(({ verdict }) => verdict === 'valide'));
    // Chercher et Perd : le solveur d'Abalone seulement.
    for (const bouton of [elements.chercher, elements.perd]) bouton.disabled = enGrandAbaloneIci();
    for (const bouton of [elements.mini, elements.uneSolution]) bouton.disabled = enCours || perd;
    for (const champ of [elements.toursMax, elements.minutes, elements.toutes]) champ.disabled = enCours;
    elements.position.textContent = etat ? texteDeLaPosition(etat) : '';
  }

  const ajouterUneLigne = (texte) => {
    const ligne = document.createElement('p');
    ligne.className = 'ligne-resultat-solveur';
    ligne.textContent = texte;
    elements.resultat.append(ligne);
  };

  for (const bouton of elements.boutonsGagnant) {
    bouton.addEventListener('click', () => {
      gagnant = bouton.dataset.gagnant;
      perd = false;
      afficherChoix();
    });
  }
  // Le temps max suit les tours maxi (moteur/solveur-position.js, minutesConseilleesDuSolveur), puis se change a la main.
  elements.toursMax.addEventListener('input', () => (elements.minutes.value = minutesConseilleesDuSolveur(entier(elements.toursMax, TOURS_MAX_DU_SOLVEUR))));
  elements.perd.addEventListener('click', () => {
    perd = true;
    afficherChoix();
  });

  // `genre` : null (le gain et ses solutions, ou les coups qui perdent), 'mini' ou 'une-solution' (interface/solveur-mini.js).
  async function chercher(genre = null) {
    // La position et le camp de CETTE recherche : le plateau peut bouger pendant qu'elle tourne.
    cherche = { etat, gagnant, perd };
    recherche = null;
    allegement = null;
    choisie = null;
    afficherTableau();
    elements.resultat.replaceChildren();
    const quoi = perd ? 'ses coups qui perdent' : `${NOM_DU_CAMP_DU_SOLVEUR[cherche.gagnant]} doit gagner`;
    ajouterUneLigne(`Cherché : ${texteDeLaPosition(cherche.etat)}, ${quoi}.`);
    if (cherche.etat.vainqueur) return ajouterUneLigne('La partie est déjà finie sur cette position.');
    const toursMax = entier(elements.toursMax, TOURS_MAX_DU_SOLVEUR);
    const limiteS = entier(elements.minutes, minutesConseilleesDuSolveur(toursMax)) * SECONDES_PAR_MINUTE_DU_SOLVEUR;
    solveur?.arreter();
    const celuiCi = genre ? creerJugeDuPlateau(limiteS) : creerSolveur({ limiteDepart: limiteS, limiteParCoup: limiteS });
    solveur = celuiCi;
    const arrete = () => solveur !== celuiCi;
    enCours = true;
    afficherChoix();
    const debut = performance.now();
    const fini = () => finir(`Fini en ${Math.round((performance.now() - debut) / MILLISECONDES_PAR_SECONDE_DU_SOLVEUR)} s.`);
    const rappelsDeLaRecherche = {
      dire: (texte) => !arrete() && dire(texte),
      ajouterUneLigne: (texte) => !arrete() && ajouterUneLigne(texte),
      montrerLeTableau: (laRecherche) => {
        if (arrete()) return;
        recherche = laRecherche;
        afficherTableau();
      },
      arrete,
    };
    if (genre) {
      await rechercherUnAllegement(cherche, { toursMax, genre }, celuiCi, {
        ...rappelsDeLaRecherche,
        montrerLesTrouvees: (trouve) => {
          if (arrete()) return;
          allegement = trouve;
          afficherTableau();
        },
      });
      if (arrete()) return;
      fini();
      if (allegement && !choisie) choisirLaPosition(allegement.trouvees[0]);
      return;
    }
    if (cherche.perd) {
      const lesPertes = await rechercherLesCoupsQuiPerdent(cherche, { toursMax }, celuiCi, rappelsDeLaRecherche);
      if (arrete()) return;
      for (const ligne of lignesDuBilanDesPertes(lesPertes)) ajouterUneLigne(ligne);
      return fini();
    }
    const resultat = await rechercherAvecLeSolveur(cherche, { toursMax, toutes: elements.toutes.checked }, celuiCi, rappelsDeLaRecherche);
    if (arrete()) return;
    const { victoire } = resultat;
    if (victoire.tours === null) {
      const pourquoi = {
        invalide: `Pas de gain forcé pour ${NOM_DU_CAMP_DU_SOLVEUR[cherche.gagnant]} en ${toursMax} tours ou moins : le tableau ne se remplit que sur un gain forcé.`,
        indetermine: `Pas jugé à temps à ${victoire.essayes} tours (limite ${limiteS / SECONDES_PAR_MINUTE_DU_SOLVEUR} min par recherche) : rien n'est prouvé.`,
      }[victoire.verdict] ?? 'Le solveur n’a pas pu juger cette position.';
      ajouterUneLigne(pourquoi);
    } else for (const ligne of lignesDuBilanDuSolveur(recherche, cherche.etat)) ajouterUneLigne(ligne);
    fini();
  }

  function finir(texte) {
    enCours = false;
    dire(texte);
    afficherChoix();
  }

  elements.chercher.addEventListener('click', () => chercher());
  elements.mini.addEventListener('click', () => chercher('mini'));
  elements.uneSolution.addEventListener('click', () => chercher('une-solution'));
  elements.arreter.addEventListener('click', () => {
    solveur?.arreter();
    solveur = null;
    finir('Arrêté.');
  });

  // La boite My deja remplie (interface/solveur-position-recherche.js, formulaireDuPuzzleDuSolveur).
  elements.creerPzl.addEventListener('click', () => {
    rappels.creerPuzzleMy(allegement ? formulaireDeLaPositionTrouvee(allegement, choisie) : formulaireDuPuzzleDuSolveur(recherche, cherche));
  });

  function montrer(ouvert) {
    elements.panneau.hidden = !ouvert;
    elements.bouton.classList.toggle('bouton-actif', ouvert);
    if (ouvert) actualiser();
  }
  elements.bouton.addEventListener('click', () => montrer(elements.panneau.hidden));
  elements.fermer.addEventListener('click', () => montrer(false));

  // La position du plateau a change : le haut du panneau la reprend (le camp au trait doit gagner, au depart) ; les
  // resultats de la derniere recherche restent.
  function actualiser() {
    if (elements.panneau.hidden) return;
    const actuel = rappels.etatActuel();
    if (!etat || ecrirePosition(actuel) !== ecrirePosition(etat) || actuel.joueurAuTrait !== etat.joueurAuTrait) {
      etat = actuel;
      gagnant = etat.joueurAuTrait;
    }
    afficherChoix();
  }

  return { actualiser };
}
