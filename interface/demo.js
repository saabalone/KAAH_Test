// LA DEMO de l'Aide (saab, 2026-12-16) : les etapes de donnees/demo-etapes.js, sur un plateau a elle, dans sa fenetre.
// La partie en cours n'est jamais touchee. Chaque etape montre ce qu'on verrait en jouant : la bille touchee (son anneau),
// les ronds verts de tous ses coups, puis le coup choisi, joue par le vrai moteur (appliquerCoup) et anime. Une etape
// avance seulement sur Suivant (saab : chacun lit a son rythme) ; Revoir la rejoue.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : le moteur (lirePosition, coupsDepuis, lireCoupNacre, appliquerCoup, casesDuCoupNacre,
// destinationsAffichees, destinationsEtendues), le rendu (creerElementSVG, RAYON_CASE, dessinerPlateau, poserBille, dessinerNoirEnBas, dessinerEjectionsApercu,
// mettreEnEvidenceSelection, actualiserCoordonneesDestinations, actualiserCoordonneesBilles, positionEcran) et
// THEMES_DE_LA_DEMO et creerVisite (interface/demo-visite.js) viennent de fichiers charges avant celui-ci.

const DELAI_AVANT_LA_BILLE_TOUCHEE_MS = 700;
const DELAI_AVANT_LE_ROND_TOUCHE_MS = 1800;
const DELAI_AVANT_LE_COUP_MS = 900;
const DELAI_APRES_LE_COUP_MS = 900; // le glissement (300 ms, styles.css .bille) et la sortie d'une bille ejectee
const CASES_PARCOURUES_PAR_UNE_EJECTEE = 1.5;
const AFFICHAGE_PAR_DEFAUT = { nacre: true, etendu: false };

// Le plateau de la demo est redessine a chaque etape (la position saute) : c'est un petit plateau a part, comme celui
// de l'editeur de position, jamais le plateau de la partie. Pendant un coup, les billes restent les memes <g> et
// glissent (rendu/animation.js) ; Noir toujours en bas, meme si la partie en cours est retournee.
// Les couleurs du profil du plateau en cours (Terre...), pour ressembler au vrai (saab, 2026-12-16), fond compris ;
// `nomDuProfil` : celles d'un autre profil, a montrer (saab : « Montre les différents profils plateau ») — sans le choisir.
function dessinerLaPositionDeLaDemo(svg, etat, nomDuProfil) {
  svg.replaceChildren();
  const reglages = nomDuProfil ? lireReglagesDuProfil(nomDuProfil) : lireReglagesActifs();
  svg.style.background = couleurVersHex(reglages.board.app_bg_color);
  const billes = { black: couleurVersHex(reglages.colors.black), white: couleurVersHex(reglages.colors.white) };
  svg.style.setProperty('--couleur-bille-noire', billes.black);
  svg.style.setProperty('--couleur-bille-blanche', billes.white);
  dessinerNoirEnBas(() => {
    dessinerPlateau(svg);
    dessinerReliefPlateau(svg, reglages.board.show_shadows, couleurVersHex(reglages.board.bg_color), couleurVersHex(reglages.board.hole_color), billes);
    for (const [notation, bille] of Object.entries(etat.plateau)) {
      const { q, r } = depuisNotation(notation);
      poserBille(svg, { id: `demo-${bille.id}`, q, r, couleur: bille.couleur });
    }
    dessinerEjectionsApercu(svg, etat.billesEjecteesNoires, etat.billesEjecteesBlanches);
    if (nomDuProfil) ecrireLeProfilSurLePlateau(svg, nomDuProfil); // interface/demo-simulee.js
  });
  actualiserCoordonneesBilles(svg, 'noir');
}

// Les billes du coup glissent ; une bille ejectee continue tout droit hors du plateau, puis s'efface.
function animerLeCoupDeLaDemo(svg, deplacements) {
  dessinerNoirEnBas(() => {
    for (const deplacement of deplacements) {
      const bille = svg.querySelector(`#demo-${CSS.escape(deplacement.id)}`);
      if (!bille) continue;
      const { q, r } = depuisNotation(deplacement.ejectee ? deplacement.depart : deplacement.arrivee);
      const pas = deplacement.ejectee ? CASES_PARCOURUES_PAR_UNE_EJECTEE : 0;
      const { x, y } = positionEcran(q + deplacement.direction.q * pas, r + deplacement.direction.r * pas);
      bille.style.transform = `translate(${x}px, ${y}px)`;
      if (deplacement.ejectee) bille.classList.add('bille-demo-ejectee');
    }
  });
}

// Ou le doigt touche (saab, 2026-12-16 : « indiquer sur quelle case on appuie ») : un anneau qui bat, avec son numero,
// 1 sur la bille, 2 sur le rond vert. `notation` null : les retire.
function montrerLeToucher(svg, notation, numero) {
  for (const marque of svg.querySelectorAll('.toucher-demo')) marque.remove();
  const caseTouchee = notation && svg.querySelector(`.case[data-notation="${notation}"]`);
  if (!caseTouchee) return;
  const [x, y] = [caseTouchee.getAttribute('cx'), caseTouchee.getAttribute('cy')];
  const marque = creerElementSVG('g', { class: 'toucher-demo' });
  marque.appendChild(creerElementSVG('circle', { cx: x, cy: y, r: RAYON_CASE, class: 'anneau-toucher-demo' }));
  const pastille = { cx: Number(x) + RAYON_CASE * 0.75, cy: Number(y) - RAYON_CASE * 0.75 };
  marque.appendChild(creerElementSVG('circle', { ...pastille, r: RAYON_CASE * 0.38, class: 'pastille-toucher-demo' }));
  const texte = creerElementSVG('text', { x: pastille.cx, y: pastille.cy, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'numero-toucher-demo' });
  texte.textContent = String(numero);
  marque.appendChild(texte);
  svg.appendChild(marque);
}

// Le rond vert que le doigt touche : la 2e case du coup Nacre ; en Nacre etendu seul, celui de la bille poussee.
function rondTouche(etape, coup, affichage) {
  if (affichage.etendu && !affichage.nacre) return destinationsEtendues(coup)[0];
  return casesDuCoupNacre(etape.coup)[1];
}

// `elements` : { dialogue, plateau (<svg>), titre, texte, numero, precedent, revoir, suivant, quitter, themes (boutons
// portant data-theme, le rang du theme) }.
function demarrerDemo(elements) {
  let theme = 0;
  let rang = 0;
  let minuteries = [];
  const visite = creerVisite(elements, elements.anneau, elements.doigt); // interface/demo-visite.js

  // Le plateau et le moteur dans la forme du theme (Abalone sans forme), le temps de dessiner ou de jouer : jamais
  // celle de la partie en cours, qui reste ce qu'elle etait (moteur/plateau.js, avecLaForme).
  // Une etape peut avoir la sienne (Mars, le profil du Grand Abalone, dans un theme d'Abalone).
  function dansLaFormeDuTheme(faire) {
    const { forme, etapes } = THEMES_DE_LA_DEMO[theme];
    return avecLaForme(formeNommee(etapes[rang].forme ?? forme), faire);
  }

  function plusTard(delaiMs, action) {
    minuteries.push(setTimeout(() => dansLaFormeDuTheme(action), delaiMs));
  }
  function arreterLesMinuteries() {
    for (const minuterie of minuteries) clearTimeout(minuterie);
    minuteries = [];
  }

  function montrerLesRondsVerts(notations) {
    actualiserCoordonneesDestinations(elements.plateau, notations, 'noir');
  }

  function jouerLEtape() {
    arreterLesMinuteries();
    const { titre, etapes } = THEMES_DE_LA_DEMO[theme];
    const etape = etapes[rang];
    elements.titre.textContent = titre;
    // Deux textes a part, chacun traduit (interface/langue.js) : le mot en vert, puis la phrase.
    const mot = document.createElement('span');
    mot.className = 'mot-demo';
    mot.textContent = etape.mot;
    const phrase = document.createElement('span');
    phrase.textContent = etape.texte;
    elements.texte.replaceChildren(mot, phrase);
    elements.numero.textContent = `${rang + 1} / ${etapes.length}`;
    elements.precedent.disabled = rang === 0;
    elements.suivant.textContent = rang === etapes.length - 1 ? 'Terminer' : 'Suivant ▶';
    const enVisite = !etape.position; // une etape sans position montre de vrais boutons (interface/demo-visite.js)
    elements.revoir.disabled = !etape.depart && !enVisite;
    // Une etape de visite montre un vrai bouton de KAAH, pas le petit plateau.
    // (style et non `hidden` : un <svg> n'a pas cette propriete, elle ne cachait rien)
    elements.plateau.style.display = enVisite ? 'none' : '';
    if (enVisite) {
      minuteries.push(...visite.montrer(etape));
      return;
    }
    visite.finir();
    dansLaFormeDuTheme(() => jouerSurLePlateau(etape));
  }

  function jouerSurLePlateau(etape) {
    const etat = lirePosition(etape.position);
    dessinerLaPositionDeLaDemo(elements.plateau, etat, etape.profil);
    dessinerLesFlechesDeLaDemo(elements.plateau, etape, etat, elements.base()); // interface/demo-simulee.js
    if (!etape.depart) return;

    const affichage = etape.affichage ?? AFFICHAGE_PAR_DEFAUT;
    const plateau = couleursDuPlateau(etat.plateau);
    const coupsDeLaBille = coupsDepuis(plateau, 'noir', etape.depart);
    plusTard(DELAI_AVANT_LA_BILLE_TOUCHEE_MS, () => {
      mettreEnEvidenceSelection(elements.plateau, etape.depart);
      montrerLesRondsVerts([...new Set(coupsDeLaBille.flatMap((coup) => destinationsAffichees(coup, affichage)))]);
      montrerLeToucher(elements.plateau, etape.depart, 1);
    });
    if (!etape.coup) return;

    const coup = lireCoupNacre(plateau, 'noir', etape.coup);
    plusTard(DELAI_AVANT_LA_BILLE_TOUCHEE_MS + DELAI_AVANT_LE_ROND_TOUCHE_MS, () => {
      montrerLesRondsVerts(destinationsAffichees(coup, affichage));
      montrerLeToucher(elements.plateau, rondTouche(etape, coup, affichage), 2);
    });
    const momentDuCoup = DELAI_AVANT_LA_BILLE_TOUCHEE_MS + DELAI_AVANT_LE_ROND_TOUCHE_MS + DELAI_AVANT_LE_COUP_MS;
    const { etat: apres, deplacements } = appliquerCoup(etat, coup);
    plusTard(momentDuCoup, () => {
      mettreEnEvidenceSelection(elements.plateau, null);
      montrerLesRondsVerts([]);
      montrerLeToucher(elements.plateau, null);
      for (const texte of elements.plateau.querySelectorAll('.coordonnee-bille')) texte.remove();
      animerLeCoupDeLaDemo(elements.plateau, deplacements);
    });
    plusTard(momentDuCoup + DELAI_APRES_LE_COUP_MS, () => dessinerLaPositionDeLaDemo(elements.plateau, apres, etape.profil));
  }

  // Quitter, Terminer ou Echap : tout redevient comme avant, une seule fois. Sans attendre l'evenement close : un
  // navigateur peut le donner tard, ou pas (vu dans l'apercu de Claude), et la visite le provoque en se rouvrant.
  let demoOuverte = false;
  function quitterLaDemo() {
    if (!demoOuverte) return;
    demoOuverte = false;
    elements.dialogue.close();
    arreterLesMinuteries();
    visite.quitter();
  }

  function ouvrir(rangDuTheme) {
    theme = rangDuTheme;
    rang = 0;
    demoOuverte = true;
    elements.dialogue.showModal();
    jouerLEtape();
  }

  for (const bouton of elements.themes) bouton.addEventListener('click', () => ouvrir(Number(bouton.dataset.theme)));
  elements.precedent.addEventListener('click', () => {
    rang = Math.max(0, rang - 1);
    jouerLEtape();
  });
  elements.revoir.addEventListener('click', jouerLEtape);
  elements.suivant.addEventListener('click', () => {
    if (rang === THEMES_DE_LA_DEMO[theme].etapes.length - 1) return quitterLaDemo();
    rang += 1;
    jouerLEtape();
  });
  elements.quitter.addEventListener('click', quitterLaDemo);
  // Echap. Encore ouverte : c'etait la visite qui se rouvrait devant une fenetre (interface/demo-visite.js).
  elements.dialogue.addEventListener('close', () => {
    if (!elements.dialogue.open) quitterLaDemo();
  });
}
