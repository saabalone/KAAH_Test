// Le cadre-bouton autour de chaque pendule, et le grand bouton rond qui
// masque le plateau pendant la pause — correctif demande par saab apres la
// phase 15 : "encadrer [les pendules] dans un bouton gris qui pourra
// servir de Start et Pause ... qu'en Pause on masquera entierement le
// plateau par un gros bouton rond vert avec le signe Pause ||, on pourra
// redemarrer soit sur clic pendule soit par ce gros bouton". La logique de
// pause elle-meme (quel etat, quand basculer) vit dans
// interface/pendules.js — ce fichier ne fait que dessiner, voir CLAUDE.md.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : creerElementSVG
// vient de rendu/plateau-svg.js, RAYON_PISTE de rendu/ejections.js — tous
// deux charges avant celui-ci dans index.html.
//
// PENDULES VERTICALES, quel que soit le mode (demande de saab) : le texte se
// lit de HAUT en BAS, dans les coins vides a droite de l'hexagone (la piste
// d'ejection occupe ceux de gauche, rendu/pistes-triangle.js). Le cadre est
// dessine a plat puis tourne de 90 degres autour de son centre : une seule
// geometrie, `interface/pendules.js` continue d'ecrire dans le meme <text>.

// Longueur du cadre gris (le long du texte) : assez pour "5:00" a la taille
// de police choisie sans le mesurer (un <text> SVG ne donne sa largeur
// reelle qu'une fois affiche, et il est encore vide a cet instant —
// interface/pendules.js n'y ecrit qu'ensuite). Epaisseur (perpendiculairement
// au texte) REDUITE : la place au-dessus et au-dessous des chiffres quand on
// les lit (signale par saab).
const LARGEUR_BOUTON_PENDULE = RAYON_PISTE * 11;
const HAUTEUR_BOUTON_PENDULE = RAYON_PISTE * 3;
const ROTATION_PENDULE = 90;
const JEU_PENDULE = RAYON_PISTE * 0.4;
// Le cadre est elargi, cote plateau, d'une bande ou s'ecrit le libelle de mode
// (saab : "le label Bonus ... que tu vas mettre dans la pendule").
const BANDE_LIBELLE_PENDULE = RAYON_PISTE * 1.5;
// Retrait des bandes "||" par rapport aux bouts arrondis du cadre.
const JEU_BANDE_PENDULE = RAYON_PISTE * 0.3;

// Centre de la pendule dans le coin haut-droit (`enHaut` vrai, Blanc) ou
// bas-droit (Noir) : collee au bord droit et au bord haut (ou bas) du
// plateau, cadre a la verticale.
function positionPendule(limites, enHaut) {
  const x = limites.xMax - HAUTEUR_BOUTON_PENDULE / 2 - JEU_PENDULE;
  const decalageY = LARGEUR_BOUTON_PENDULE / 2 + JEU_PENDULE;
  return { x, y: enHaut ? limites.yMin + decalageY : limites.yMax - decalageY };
}

// Le cadre ET le texte ecrit par interface/pendules.js, dans un <g>
// cliquable (voir interface/pendules.js, basculerPauseManuelle). Meme
// identifiant de texte (`pendule-noir`/`pendule-blanc`) que l'ancien
// <span> HTML qu'il remplace : aucun autre fichier n'a besoin de savoir
// que ce sont maintenant des <text> SVG.
function dessinerPendule(svg, camp, { x, y }) {
  const groupe = creerElementSVG('g', {
    id: `bouton-pendule-${camp}`,
    class: 'bouton-pendule',
    transform: `rotate(${ROTATION_PENDULE} ${x} ${y})`,
  });
  groupe.appendChild(
    creerElementSVG('rect', {
      x: x - LARGEUR_BOUTON_PENDULE / 2,
      y: y - HAUTEUR_BOUTON_PENDULE / 2,
      width: LARGEUR_BOUTON_PENDULE,
      // Vers +y avant la rotation de 90 degres : vers la GAUCHE a l'ecran, cote plateau.
      height: HAUTEUR_BOUTON_PENDULE + BANDE_LIBELLE_PENDULE,
      rx: RAYON_PISTE * 0.6,
      class: `cadre-pendule cadre-pendule-${camp}`,
    })
  );
  // Les deux bandes vertes "||" (pause), au-dessus et au-dessous des chiffres sur
  // toute la longueur du cadre : cadre tourne, elles deviennent deux traits
  // verticaux — le signe Pause, qui dit qu'un clic met en pause (saab). Cachees
  // sauf quand la pendule tourne (styles.css, .pendule-en-marche).
  const epaisseurBande = HAUTEUR_BOUTON_PENDULE * 0.11;
  const margeBande = HAUTEUR_BOUTON_PENDULE * 0.05;
  for (const yBande of [y - HAUTEUR_BOUTON_PENDULE / 2 + margeBande, y + HAUTEUR_BOUTON_PENDULE / 2 - margeBande - epaisseurBande]) {
    groupe.appendChild(
      creerElementSVG('rect', {
        x: x - LARGEUR_BOUTON_PENDULE / 2 + JEU_BANDE_PENDULE,
        y: yBande,
        width: LARGEUR_BOUTON_PENDULE - JEU_BANDE_PENDULE * 2,
        height: epaisseurBande,
        class: 'pendule-bande',
      })
    );
  }
  const texte = creerElementSVG('text', {
    id: `pendule-${camp}`,
    x,
    class: `pendule-camp pendule-camp-${camp}`,
    'text-anchor': 'middle',
  });
  groupe.appendChild(texte);
  svg.appendChild(groupe);
  // Chiffres centres sur leur ENCRE dans l'epaisseur du cadre : `dominant-
  // baseline: middle` centrait la boite de ligne, et les chiffres, qui
  // montent plus haut que le milieu de cette boite, sortaient decales (trop
  // a droite une fois la pendule tournee, saab). Leur hauteur ne depend pas de
  // ce qu'ils disent : mesuree une fois sur les dix chiffres.
  texte.setAttribute('y', y - centreDeLEncre(texte, '0123456789').y);
}

// Le grand bouton de pause, qui masque tout le plateau : un hexagone vert, la forme meme du fond du plateau, avec "||"
// au centre. Seulement le plateau (saab, 2026-12-10 : « Le gros rond vert de pause cache les noms, il suffirait de
// seulement recouvrir que l'hexagone du plateau ») : les noms, les pendules et le reste autour restent visibles.
// Avant : un rectangle gris fonce sur tout le viewBox et un grand rond vert.
// Idempotent : appeler deux fois de suite sans masquerPause entre les deux
// ne cree pas un second cadre par-dessus le premier.
// `numeroDePause` s'ecrit sous le "||" (saab : "celui qui est parti verra si
// le compteur n'a pas change") : la meme pause qu'en partant, ou une autre
// prise entre-temps.
// `restantes` (l'Entrainement, phase 36 ; saab : « 3 pauses maxi ... indiquer en
// plus sur gros btn Pause » ; « mettre plus que 2 ») : les pauses qui restent, ou
// null sans limite. `texte` : a la place du numero (le depart d'un PZL de tournoi, interface/epreuve-pzl.js), ou plusieurs lignes
// (une coupure en direct, interface/direct.js). `but` :
// celui d'un PZL, en lignes, ecrit en grand au-dessus des barres (saab, 2026-12-13 : « indiquer clairement le but du PZL [...]
// l'afficher dans le vert de Pause »).
function afficherPause(svg, numeroDePause, restantes = null, texte = null, but = []) {
  if (svg.querySelector('#pause-plateau')) return;

  const [xMin, yMin, largeur, hauteur] = svg.getAttribute('viewBox').split(' ').map(Number);
  const groupe = creerElementSVG('g', { id: 'pause-plateau' });

  // Diametre = largeur de l'hexagone lui-meme (signale par saab : "pour
  // eviter de reflechir sur la position pendant que celui qui a mis en
  // pause s'est absente") — `largeur` n'est jamais etiree par les bandes
  // du haut et du bas (seule `hauteur` l'est, voir rendu/ejections.js,
  // agrandirViewBoxPourNoms), c'est deja la vraie largeur du plateau.
  // Le fond du plateau (rendu/cadre-plateau.js) donne sa forme ; la boite de sa copie verte, une fois posee, la place
  // des barres (le fond lui-meme peut etre cache sous le decor fige : boite vide). Sans fond, le rond d'avant.
  const formeDuPlateau = svg.querySelector('.fond-plateau')?.getAttribute('d');
  const hexagone = creerElementSVG('path', { d: formeDuPlateau ?? '', class: 'bouton-pause-rond' });
  groupe.appendChild(hexagone);
  svg.appendChild(groupe);
  const boite = formeDuPlateau ? hexagone.getBBox() : null;
  const avecLeFond = Boolean(boite?.width);
  const rayon = avecLeFond ? boite.width / 2 : largeur / 2;
  const cx = avecLeFond ? boite.x + boite.width / 2 : xMin + largeur / 2;
  const cy = avecLeFond ? boite.y + boite.height / 2 : yMin + hauteur / 2;
  if (!avecLeFond) hexagone.replaceWith(creerElementSVG('circle', { cx, cy, r: rayon, class: 'bouton-pause-rond' }));

  // Le symbole "||" : deux barres verticales, jamais du texte (une police
  // ne rendrait pas forcement le meme caractere partout). Plus petites que dans le rond d'avant : l'hexagone est moins
  // haut que large, le numero doit tenir dessous.
  const largeurBarre = rayon * 0.18;
  const hauteurBarre = rayon * (but.length ? 0.4 : 0.66); // le but prend la place
  // Les barres et le numero dessous forment un bloc centre dans l'hexagone (saab : « Pause et || ne sont pas centré »).
  const numero = restantes === null ? `Pause n° ${numeroDePause}` : `Pause n° ${numeroDePause} · ${restantes > 0 ? `plus que ${restantes}` : "plus aucune"}`;
  const petitesLignes = [texte ?? numero].flat();
  const tailleNumero = rayon * 0.1;
  const hauteurDesPetites = petitesLignes.length * tailleNumero * 1.3;
  const ecartNumero = rayon * 0.1;
  const tailleDuBut = rayon * 0.2;
  const hauteurDuBut = but.length * tailleDuBut * 1.2 + (but.length ? ecartNumero : 0);
  const hautDuBloc = cy - (hauteurDuBut + hauteurBarre + ecartNumero + hauteurDesPetites) / 2;
  const hautDesBarres = hautDuBloc + hauteurDuBut;
  const ecart = rayon * 0.13;
  for (const xGauche of [cx - ecart - largeurBarre, cx + ecart]) {
    groupe.appendChild(
      creerElementSVG('rect', {
        x: xGauche,
        y: hautDesBarres,
        width: largeurBarre,
        height: hauteurBarre,
        class: 'barre-pause',
      })
    );
  }

  const ecrire = (y, taille, contenu) => {
    const ligne = creerElementSVG('text', { x: cx, y, 'font-size': taille, 'text-anchor': 'middle', 'dominant-baseline': 'middle', class: 'numero-pause' });
    ligne.textContent = contenu;
    groupe.appendChild(ligne);
  };
  but.forEach((ligne, index) => ecrire(hautDuBloc + (index + 0.5) * tailleDuBut * 1.2, tailleDuBut, ligne));
  petitesLignes.forEach((ligne, index) => ecrire(hautDesBarres + hauteurBarre + ecartNumero + (index + 0.5) * tailleNumero * 1.3, tailleNumero, ligne));
}

function masquerPause(svg) {
  svg.querySelector('#pause-plateau')?.remove();
}

// Le libelle du mode de pendule (phase 22bis, PLAN.md) : "Bonus | Coup+2
// Éject+0", "Délai | Coup+5s" ou "Chrono" (moteur/pendules.js,
// libellePendule). CORRIGE DEUX FOIS (saab) : une premiere version
// l'affichait dans une bande a part, qui agrandissait le viewBox et
// retrecissait donc le plateau a l'ecran — supprimee (voir CLAUDE.md, "tout
// ce qu'on rajoute doit trouver sa place sans rien toucher ni deplacer de
// ce qui existait"). La version suivante le recollait dans le vide entre le
// plateau et la pendule, mais encore trop loin de celle-ci ("il y a plein
// d'espace entre, ils doivent etre au raz des pendules") : DECALAGE_LIBELLE_
// PENDULE ne vaut plus que l'epaisseur de la pendule (HAUTEUR_BOUTON_
// PENDULE / 2) plus une marge minime, jamais un multiple genereux de cette
// epaisseur. Puis DANS la pendule (saab, 2026-09-25), sur la bande
// BANDE_LIBELLE_PENDULE du cadre, ecrit en gris comme les chiffres : c'est le
// cadre noir ou blanc qui dit le camp, et le texte reste lisible quelles que
// soient les couleurs des billes (en bleu sur le gris, on ne le voyait pas).
// Dans le groupe de la pendule : il tourne avec elle, et le toucher la touche.
const DECALAGE_LIBELLE_PENDULE = HAUTEUR_BOUTON_PENDULE / 2 + BANDE_LIBELLE_PENDULE / 2;

// Le temps CUMULE du camp dans la partie (phase 30, saab) : un petit cadre
// vertical colle sous la bande du libelle (cote plateau), aux couleurs de la
// pendule mais independant d'elle (pas dans son groupe : le toucher ne met pas
// en pause). Court : il commence au bout exterieur de la pendule — en haut pour
// celle du haut, en bas pour celle du bas — pour ne pas avancer sur le plateau.
// Elargi (saab, 2026-09-30), police plus grande, mais toujours plus petite que
// celle de la pendule (styles.css, .texte-cumul-pendule).
const LONGUEUR_CUMUL_PENDULE = RAYON_PISTE * 6.5;
const EPAISSEUR_CUMUL_PENDULE = RAYON_PISTE * 2.1;

function dessinerCumulPendule(svg, camp, { x, y }, enHaut) {
  // Avant la rotation de 90 degres, +x descend a l'ecran : le bout exterieur
  // est le debut du cadre en haut, sa fin en bas.
  const debut = enHaut ? x - LARGEUR_BOUTON_PENDULE / 2 : x + LARGEUR_BOUTON_PENDULE / 2 - LONGUEUR_CUMUL_PENDULE;
  const yCadre = y + HAUTEUR_BOUTON_PENDULE / 2 + BANDE_LIBELLE_PENDULE;
  const groupe = creerElementSVG('g', {
    id: `cumul-pendule-${camp}`,
    class: 'cumul-pendule',
    transform: `rotate(${ROTATION_PENDULE} ${x} ${y})`,
  });
  groupe.appendChild(
    creerElementSVG('rect', {
      x: debut,
      y: yCadre,
      width: LONGUEUR_CUMUL_PENDULE,
      height: EPAISSEUR_CUMUL_PENDULE,
      rx: RAYON_PISTE * 0.4,
      class: `cadre-pendule cadre-pendule-${camp}`,
    })
  );
  groupe.appendChild(
    creerElementSVG('text', {
      id: `texte-cumul-pendule-${camp}`,
      class: 'texte-cumul-pendule',
      x: debut + LONGUEUR_CUMUL_PENDULE / 2,
      y: yCadre + EPAISSEUR_CUMUL_PENDULE / 2,
      'text-anchor': 'middle',
      'dominant-baseline': 'middle',
    })
  );
  svg.appendChild(groupe);
}

function dessinerLibellePendule(svg, camp, { x, y }) {
  svg.querySelector(`#bouton-pendule-${camp}`).appendChild(
    creerElementSVG('text', {
      id: `libelle-pendule-${camp}`,
      class: `libelle-pendule libelle-pendule-${camp}`,
      x,
      y: y + DECALAGE_LIBELLE_PENDULE,
      'text-anchor': 'middle',
      'dominant-baseline': 'middle',
    })
  );
}
