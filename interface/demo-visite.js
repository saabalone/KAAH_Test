// LA VISITE de la Demo (saab, 2026-12-16 : « Montrer comment changer de couleur plateau, montrer clic sur Réglage ») :
// une etape portant `cible` (donnees/demo-etapes.js) montre un VRAI bouton de KAAH, entoure d'un anneau jaune qui bat.
// Rien n'est touche a la place de l'utilisateur : la visite ouvre seulement la fenetre ou se trouve le bouton (`ouvrir`)
// et deplie sa rubrique (`deplier`), puis remet tout comme avant en la quittant — l'Aide comprise.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

const DELAI_AVANT_L_ANNEAU_MS = 350; // le temps que la page defile jusqu'au bouton

// L'arrivee du plateau (`arrivee` d'une etape ; interface/arrivee-plateau.js) : quand le doigt touche le fond, et ou.
const DELAI_AVANT_LE_PREMIER_TOUCHER_MS = 900;
const DELAI_AVANT_LE_SECOND_TOUCHER_MS = 1700;
const TAILLE_DU_FOND_ENTOURE = 70; // en pixels, autour du doigt
const DELAI_AVANT_LA_REPRISE_MS = 3500; // le temps de voir la pause, avant que le doigt la leve
const ECART_SOUS_L_ANNEAU = 16; // en pixels : la fenetre de la Demo et ses pointilles ne frolent jamais l'anneau
const DUREE_MAX_D_UN_TOUCHER_MS = 1500; // un toucher (pointerdown puis click) ; au-dela, ce `cancel` vient d'Echap

// Les fenetres qu'une etape peut ouvrir : le bouton qui les ouvre (son propre code les remplit), et la fenetre.
const FENETRES_DE_LA_VISITE = {
  reglages: { bouton: 'bouton-reglages', fenetre: 'dialogue-reglages' },
  // Fermee par la visite, la Nouvelle partie ne demarre rien (interface/nouvelle-partie.js, FERMEE_PAR_LA_VISITE).
  nouvellePartie: { bouton: 'bouton-nouvelle-partie', fenetre: 'dialogue-mode-pendules' },
  mesParties: { bouton: 'bouton-mes-parties', fenetre: 'dialogue-mes-parties' },
  puzzles: { bouton: 'bouton-puzzles', fenetre: 'dialogue-puzzles' },
  variantes: { bouton: 'bouton-variantes', fenetre: 'dialogue-variantes' },
  joueurs: { bouton: 'bouton-historique-joueurs', fenetre: 'dialogue-historique-joueurs' },
};

// `elements` : ceux de la Demo (interface/demo.js) ; `anneau` : l'element de l'anneau, dans la fenetre de la Demo.
// `doigt` : ce qui remplace le doigt ou la souris (saab, 2026-12-16 : « montre qq chose qui remplace le doigt/souris »).
function creerVisite(elements, anneau, doigt) {
  let ouverte = null; // la fenetre ouverte par la visite
  let aideCachee = false;
  let pauseMontree = false; // l'hexagone vert pose par la visite (jamais celui d'une vraie pause)
  let depliees = []; // les rubriques depliees par la visite, a replier en partant

  // Une fenetre modale ouverte apres la Demo passe devant elle : la Demo se rouvre, pour rester devant.
  function remettreLaDemoDevant() {
    elements.dialogue.close();
    elements.dialogue.showModal();
  }

  function fermerLaFenetre() {
    if (ouverte) document.getElementById(FENETRES_DE_LA_VISITE[ouverte].fenetre).close(FERMEE_PAR_LA_VISITE);
    ouverte = null;
    for (const rubrique of depliees) rubrique.open = false;
    depliees = [];
  }

  const { toucherLeFond, toucherLElement, pointDuFond } = creerDoigt(doigt); // interface/demo-doigt.js
  const fenetreSimulee = creerFenetreSimulee(); // interface/demo-simulee.js

  // L'element d'une etape : un selecteur, plusieurs (le premier visible : une icone masquee en mode Simple,
  // interface/choix-icones.js, a un autre chemin), ou { selecteur, texte } (le premier dont le texte commence ainsi).
  function trouver(description) {
    const visible = (element) => element?.getClientRects().length > 0;
    if (description?.selecteur) return [...document.querySelectorAll(description.selecteur)].find((element) => visible(element) && element.textContent.trim().startsWith(description.texte ?? ''));
    return [description].flat().map((selecteur) => document.querySelector(selecteur)).find(visible);
  }

  // Le plateau repart au loin, l'anneau entoure l'endroit du fond a toucher (saab, 2026-12-17 : « Entoure le en jaune
  // clignotant qu'on le touche »), puis 1 ou 2 touchers ; rien a montrer si l'arrivee est coupee (Réglages, 0 s).
  function rejouerLArrivee(touchers) {
    if (!envoyerLePlateauAuLoin()) return [];
    const { x, y } = pointDuFond();
    entourer({ getBoundingClientRect: () => new DOMRect(x - TAILLE_DU_FOND_ENTOURE / 2, y - TAILLE_DU_FOND_ENTOURE / 2, TAILLE_DU_FOND_ENTOURE, TAILLE_DU_FOND_ENTOURE) });
    const minuteries = [];
    const delais = [DELAI_AVANT_LE_PREMIER_TOUCHER_MS, DELAI_AVANT_LE_SECOND_TOUCHER_MS].slice(0, touchers);
    // Le dernier toucher fait, l'anneau s'en va (saab, 2026-12-17 : « le carré jaune reste à clignoter »).
    delais.forEach((delai, rang) =>
      minuteries.push(setTimeout(() => {
        minuteries.push(...toucherLeFond(rang + 1));
        if (rang === delais.length - 1) anneau.hidden = true;
      }, delai))
    );
    return minuteries;
  }

  // L'hexagone vert de la pause sur le vrai plateau (saab, 2026-12-17 : « On n'a pas le plateau vert en pause »), avec
  // les fonctions de la partie (rendu/pendule.js) ; la partie, elle, ne demarre pas. Une vraie pause reste la sienne.
  function montrerLaPause() {
    const plateau = document.getElementById('plateau');
    if (plateau.querySelector('#pause-plateau')) return;
    amenerLePlateauSansAttendre(); // interface/arrivee-plateau.js
    afficherPause(plateau, 1);
    pauseMontree = true;
  }
  function cacherLaPause() {
    if (pauseMontree) masquerPause(document.getElementById('plateau'));
    pauseMontree = false;
  }

  // Les minuteries de l'etape, a arreter si l'on change d'etape.
  function montrer(etape) {
    elements.dialogue.classList.add('en-visite');
    anneau.hidden = true;
    doigt.hidden = true;
    cacherLaPause();
    if (etape.pause && !etape.toucher) montrerLaPause();
    const aide = document.getElementById('dialogue-aide');
    if (aide.open) {
      aide.close();
      aideCachee = true;
    }
    if (etape.ouvrir !== ouverte) {
      fermerLaFenetre();
      if (etape.ouvrir) {
        document.getElementById(FENETRES_DE_LA_VISITE[etape.ouvrir].bouton).click();
        ouverte = etape.ouvrir;
        remettreLaDemoDevant();
      }
    }
    // `fenetreSimulee` : une fenetre montree sans sa machinerie (interface/demo-simulee.js).
    if (etape.fenetreSimulee) {
      fenetreSimulee.montrer(etape.fenetreSimulee);
      remettreLaDemoDevant();
    } else fenetreSimulee.cacher();
    if (etape.deplier) {
      const rubrique = document.querySelector(etape.deplier);
      if (rubrique && !rubrique.open) {
        rubrique.open = true;
        depliees.push(rubrique);
      }
    }
    if (etape.arrivee) return rejouerLArrivee(etape.arrivee.touchers);
    // `toucher` : la visite fait semblant de toucher ce bouton (interface/demo-simulee.js), puis entoure la cible (ce qui a
    // change), ou le bouton.
    // Rien a toucher (Mes parties vide) : la cible seule.
    const element = etape.toucher && trouver(etape.toucher);
    if (element) {
      if (element.closest('#plateau')) amenerLePlateauSansAttendre(); // interface/arrivee-plateau.js
      element.scrollIntoView({ block: 'center' });
      return [
        setTimeout(() => {
          toucherLElement(element);
          SIMULATIONS_DE_LA_VISITE[etape.toucher.simuler](element, etape.toucher);
          if (etape.pause) montrerLaPause(); // la pendule touchee une 2e fois : la pause
        }, DELAI_AVANT_LE_PREMIER_TOUCHER_MS),
        // Puis le doigt touche l'hexagone, et la partie reprend : la fenetre de la Demo est devant, le vrai hexagone ne
        // peut pas etre touche (saab, 2026-12-17 : « le gd btn hexagonal ne fonctionnait pas »).
        ...(etape.pause
          ? [
              setTimeout(() => {
                const hexagone = document.querySelector('#plateau #pause-plateau');
                if (hexagone) toucherLElement(hexagone);
              }, DELAI_AVANT_LA_REPRISE_MS),
              setTimeout(cacherLaPause, DELAI_AVANT_LA_REPRISE_MS + DUREE_D_UN_TOUCHER_MS),
            ]
          : []),
        // Ce qui a change peut etre hors de l'ecran (le panneau de la Sequence, en bas sur telephone) : il y vient.
        setTimeout(() => {
          const cible = trouver(etape.cible) ?? element;
          cible.scrollIntoView({ block: 'nearest' });
          entourer(cible);
        }, DELAI_AVANT_LE_PREMIER_TOUCHER_MS + DUREE_D_UN_TOUCHER_MS),
      ];
    }
    const cible = trouver(etape.cible);
    if (!cible) return [];
    if (cible.closest('#plateau')) amenerLePlateauSansAttendre(); // interface/arrivee-plateau.js
    cible.scrollIntoView({ block: 'center' });
    return [setTimeout(() => entourer(cible), DELAI_AVANT_L_ANNEAU_MS)];
  }

  // L'anneau autour du bouton. La fenetre de la Demo reste en bas, et ne monte en haut que si elle le cacherait (saab,
  // 2026-12-17 : « éviter de la mettre en haut puis en bas si elle ne cache pas ce qu'elle explique »).
  function entourer(cible) {
    const cadre = cible.getBoundingClientRect();
    if (cadre.width === 0 && cadre.height === 0) return; // cache (une rubrique fermee) : pas d'anneau dans le vide
    const marge = 4;
    Object.assign(anneau.style, {
      left: `${cadre.left - marge}px`,
      top: `${cadre.top - marge}px`,
      width: `${cadre.width + 2 * marge}px`,
      height: `${cadre.height + 2 * marge}px`,
    });
    anneau.hidden = false;
    const hautDeLaFenetre = window.innerHeight - elements.dialogue.offsetHeight - ECART_SOUS_L_ANNEAU;
    elements.dialogue.classList.toggle('visite-en-haut', cadre.bottom + marge > hautDeLaFenetre);
  }

  // Une etape sans `cible`, ou la Demo quittee : tout redevient comme avant la visite.
  function finir() {
    anneau.hidden = true;
    doigt.hidden = true;
    cacherLaPause();
    elements.dialogue.classList.remove('en-visite', 'visite-en-haut');
    fermerLaFenetre();
    fenetreSimulee.cacher();
    annulerLesSimulations(); // interface/demo-simulee.js
    amenerLePlateauSansAttendre(); // une arrivee montree ne laisse jamais le plateau au loin
  }

  // La Demo quittee : l'Aide revient, la ou on l'avait laissee.
  function quitter() {
    finir();
    if (aideCachee) document.getElementById('dialogue-aide').showModal();
    aideCachee = false;
  }

  // Le point (x, y) de l'ecran est-il sur le bouton entoure ? Un peu de marge : un doigt n'est pas une pointe.
  function estDansLAnneau(x, y) {
    if (anneau.hidden) return false;
    const cadre = anneau.getBoundingClientRect();
    const marge = 8;
    return x >= cadre.left - marge && x <= cadre.right + marge && y >= cadre.top - marge && y <= cadre.bottom + marge;
  }

  // Pendant une visite, toucher le bouton entoure fait AVANCER, comme si on l'avait vraiment touche ; ailleurs, rien (saab,
  // 2026-12-17 : « si on clic sur ce qui est demandé, au lieu de Avancer, on revient sur Aide »). Un toucher hors de la
  // fenetre la fermait (interface/fermeture-dialogues.js, qui leve `cancel`) ; Echap, lui, quitte toujours.
  let dernierToucher = null;
  elements.dialogue.addEventListener('pointerdown', (evenement) => {
    // Seulement le fond (un toucher hors de la fenetre arrive sur le <dialog> lui-meme), jamais un de ses boutons.
    dernierToucher = evenement.target === elements.dialogue ? { x: evenement.clientX, y: evenement.clientY, moment: Date.now() } : null;
  });
  elements.dialogue.addEventListener('cancel', (evenement) => {
    const toucher = dernierToucher;
    dernierToucher = null;
    if (!elements.dialogue.classList.contains('en-visite') || !toucher || Date.now() - toucher.moment > DUREE_MAX_D_UN_TOUCHER_MS) return;
    evenement.preventDefault();
    if (estDansLAnneau(toucher.x, toucher.y)) elements.suivant.click();
  });

  return { montrer, finir, quitter };
}
