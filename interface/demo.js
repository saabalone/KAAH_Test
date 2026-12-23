// LA DEMO de l'Aide (saab, 2026-12-16) : les etapes de donnees/demo-etapes.js, sur un plateau a elle, dans sa fenetre.
// La partie en cours n'est jamais touchee. Chaque etape montre ce qu'on verrait en jouant : la bille touchee (son anneau),
// les ronds verts de tous ses coups, puis le coup choisi, joue par le vrai moteur (appliquerCoup) et anime. Une etape
// avance seulement sur Suivant (saab : chacun lit a son rythme) ; Revoir la rejoue. Un coup ATTEND le doigt (saab,
// 2026-12-17 : « au lieu de jouer automatiquement, on peut toucher la bille/case 2 ou suivant pour jouer ») : toucher
// la bille 1 (ou Suivant) montre les ronds verts, toucher le rond 2 (ou Suivant) joue le coup.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : le moteur (lirePosition, coupsDepuis, lireCoupNacre, appliquerCoup, casesDuCoupNacre,
// destinationsAffichees, destinationsEtendues), le rendu (creerElementSVG, RAYON_CASE, dessinerPlateau, poserBille, dessinerNoirEnBas, dessinerEjectionsApercu,
// mettreEnEvidenceSelection, actualiserCoordonneesDestinations, actualiserCoordonneesBilles, positionEcran) et
// THEMES_DE_LA_DEMO et creerVisite (interface/demo-visite.js) viennent de fichiers charges avant celui-ci.

const DELAI_AVANT_LA_BILLE_TOUCHEE_MS = 700;
const DELAI_APRES_LE_COUP_MS = 900; // le glissement (300 ms, styles.css .bille) et la sortie d'une bille ejectee
const AFFICHAGE_PAR_DEFAUT = { nacre: true, etendu: false };

// `elements` : { dialogue, plateau (<svg>), titre, texte, numero, precedent, revoir, suivant, quitter, themes (boutons
// portant data-theme, le rang du theme), facons (la place des deux boutons d'une etape `facons`) }.
function demarrerDemo(elements) {
  let theme = 0;
  let rang = 0;
  let minuteries = [];
  let attente = null; // { notation, ensuite } : la case que le doigt doit toucher (sans elle : n'importe ou), et ce qui suit
  let resteDesGestes = false; // une `suite` pas finie : Suivant n'avance pas, meme pendant qu'une bille glisse
  let doigtPose = false; // le doigt touche le bouton entoure, juste avant l'etape suivante (`unToucherParEtape`)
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

  // Le doigt est attendu sur `notation` (marquee de son numero) ; `ensuite` vient quand il la touche, ou sur Suivant.
  function attendre(notation, numero, ensuite) {
    montrerLeToucher(elements.plateau, notation, numero);
    attente = { notation, ensuite };
  }
  function finirLAttente() {
    const { ensuite } = attente;
    attente = null;
    dansLaFormeDuTheme(ensuite);
  }

  // « Terminer » seulement quand il ne reste rien a toucher.
  function nommerSuivant() {
    elements.suivant.textContent = rang === THEMES_DE_LA_DEMO[theme].etapes.length - 1 && !resteDesGestes ? 'Terminer' : 'Suivant ▶';
  }

  function jouerLEtape() {
    arreterLesMinuteries();
    doigtPose = false;
    attente = null;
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
    montrerLesFacons(etape.facons, etapes);
    elements.numero.textContent = `${rang + 1} / ${etapes.length}`;
    elements.precedent.disabled = rang === 0;
    resteDesGestes = false;
    nommerSuivant();
    const enVisite = !etape.position; // une etape sans position montre de vrais boutons (interface/demo-visite.js)
    elements.revoir.disabled = !etape.depart && !etape.suite && !enVisite;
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

  // Deux facons de faire la meme chose : un bouton chacune, celle de la suite entouree de jaune ; en toucher une va a sa
  // premiere etape.
  function montrerLesFacons(facons, etapes) {
    elements.facons.hidden = !facons;
    elements.facons.replaceChildren(
      ...(facons?.boutons ?? []).map((texte, place) => {
        const bouton = document.createElement('button');
        bouton.type = 'button';
        bouton.className = 'bouton-dialogue';
        bouton.classList.toggle('facon-entouree', place + 1 === facons.entouree);
        bouton.textContent = texte;
        bouton.title = 'Voir cette façon de choisir';
        bouton.addEventListener('click', () => {
          rang = etapes.findIndex((etape) => etape.facons?.entouree === place + 1) + 1;
          jouerLEtape();
        });
        return bouton;
      })
    );
  }

  // `suite` : des coups joues l'un apres l'autre, puis `retour` d'entre eux defaits (« ◀◀ »), puis peut-etre une
  // `branche` : un autre coup a la place (saab, 2026-12-17 : « montrer des coups fictifs qui reviennent »).
  function jouerLaSuite(etape, etat) {
    const { coups, retour = 0, branche } = etape.suite;
    const jouer = (avant, texte) => appliquerCoup(avant, lireCoupNacre(couleursDuPlateau(avant.plateau), avant.joueurAuTrait, texte));
    const etats = [etat];
    const joues = coups.map((texte) => {
      const { etat: apres, deplacements } = jouer(etats.at(-1), texte);
      etats.push(apres);
      return deplacements;
    });
    const retirerLesCoordonnees = () => elements.plateau.querySelectorAll('.coordonnee-bille').forEach((texte) => texte.remove());
    const jouerUnCoup = (deplacements) => () => (retirerLesCoordonnees(), etiqueterLaDemo(elements.plateau, null), animerLeCoupDeLaDemo(elements.plateau, deplacements));
    // Chaque coup et chaque retour attend son toucher (saab, 2026-12-23) : la bille numerotee, ou « << » (tout le petit plateau).
    const gestes = joues.map((deplacements, place) => ({ notation: coups[place].slice(0, 2), numero: place + 1, faire: jouerUnCoup(deplacements) }));
    for (const deplacements of joues.slice(joues.length - retour).reverse()) gestes.push({ faire: () => defaireLeCoupDeLaDemo(elements.plateau, deplacements) });
    let fin = etats[etats.length - 1 - retour];
    if (branche) {
      const { etat: apres, deplacements } = jouer(fin, branche);
      fin = apres;
      gestes.push({ notation: branche.slice(0, 2), numero: coups.length + 1, faire: jouerUnCoup(deplacements) });
    }
    const passerAuGeste = (place) => {
      const geste = gestes[place];
      resteDesGestes = Boolean(geste);
      nommerSuivant();
      if (!geste) return dessinerLaPositionDeLaDemo(elements.plateau, fin, etape.profil);
      etiqueterLaDemo(elements.plateau, geste.notation ? null : '<<');
      attendre(geste.notation, geste.numero, () => {
        montrerLeToucher(elements.plateau, null);
        geste.faire();
        plusTard(DELAI_APRES_LE_COUP_MS, () => passerAuGeste(place + 1));
      });
    };
    resteDesGestes = true;
    nommerSuivant();
    plusTard(DELAI_AVANT_LA_BILLE_TOUCHEE_MS, () => passerAuGeste(0));
  }

  function jouerSurLePlateau(etape) {
    const etat = lirePosition(etape.position);
    dessinerLaPositionDeLaDemo(elements.plateau, etat, etape.profil);
    dessinerLesFlechesDeLaDemo(elements.plateau, etape, etat, elements.base()); // interface/demo-simulee.js
    if (etape.pendules) dessinerLesPendulesDeLaDemo(elements.plateau, etape.pendules);
    if (etape.suite) return jouerLaSuite(etape, etat);
    if (!etape.depart) return;

    const affichage = etape.affichage ?? AFFICHAGE_PAR_DEFAUT;
    const plateau = couleursDuPlateau(etat.plateau);
    const coupsDeLaBille = coupsDepuis(plateau, 'noir', etape.depart);
    const tousLesRonds = [...new Set(coupsDeLaBille.flatMap((coup) => destinationsAffichees(coup, affichage)))];
    // Sans coup : toucher la bille (ou Suivant) montre tous ses ronds verts, a regarder. Un chiffre se touche toujours (saab,
    // 2026-12-17 : « Démo/Nacre les toucher ne fonctionnent pas, il faut faire Suivant mais ce n'est pas clair »).
    if (!etape.coup) {
      plusTard(DELAI_AVANT_LA_BILLE_TOUCHEE_MS, () =>
        attendre(etape.depart, 1, () => {
          montrerLeToucher(elements.plateau, null);
          mettreEnEvidenceSelection(elements.plateau, etape.depart);
          montrerLesRondsVerts(tousLesRonds);
        })
      );
      return;
    }


    const coup = lireCoupNacre(plateau, 'noir', etape.coup);
    const { etat: apres, deplacements } = appliquerCoup(etat, coup);
    const jouerLeCoup = () => {
      mettreEnEvidenceSelection(elements.plateau, null);
      montrerLesRondsVerts([]);
      montrerLeToucher(elements.plateau, null);
      for (const texte of elements.plateau.querySelectorAll('.coordonnee-bille')) texte.remove();
      animerLeCoupDeLaDemo(elements.plateau, deplacements);
      plusTard(DELAI_APRES_LE_COUP_MS, () => dessinerLaPositionDeLaDemo(elements.plateau, apres, etape.profil));
    };
    plusTard(DELAI_AVANT_LA_BILLE_TOUCHEE_MS, () =>
      attendre(etape.depart, 1, () => {
        mettreEnEvidenceSelection(elements.plateau, etape.depart);
        montrerLesRondsVerts(tousLesRonds);
        attendre(rondTouche(etape, coup, affichage), 2, jouerLeCoup);
      })
    );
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
  function avancer() {
    if (rang === THEMES_DE_LA_DEMO[theme].etapes.length - 1) return quitterLaDemo();
    rang += 1;
    jouerLEtape();
  }
  elements.precedent.addEventListener('click', () => {
    rang = Math.max(0, rang - 1);
    jouerLEtape();
  });
  elements.revoir.addEventListener('click', jouerLEtape);
  elements.suivant.addEventListener('click', () => {
    if (attente) return finirLAttente(); // Suivant joue le toucher attendu
    if (resteDesGestes) return;
    const minuteriesDuToucher = visite.faireLeToucherAttendu();
    if (minuteriesDuToucher) return minuteries.push(...minuteriesDuToucher);
    if (doigtPose || !THEMES_DE_LA_DEMO[theme].unToucherParEtape) return avancer();
    doigtPose = true; // Suivant encore : avancer sans l'attendre
    minuteries.push(setTimeout(avancer, visite.toucherLAnneau()));
  });
  elements.quitter.addEventListener('click', quitterLaDemo);
  // Le doigt sur le petit plateau : seulement la case attendue.
  elements.plateau.addEventListener('click', (evenement) => {
    if (attente && (!attente.notation || dansLaFormeDuTheme(() => caseSousLeDoigt(elements.plateau, evenement)) === attente.notation)) finirLAttente();
  });
  // Echap. Encore ouverte : c'etait la visite qui se rouvrait devant une fenetre (interface/demo-visite.js).
  elements.dialogue.addEventListener('close', () => {
    if (!elements.dialogue.open) quitterLaDemo();
  });
}
