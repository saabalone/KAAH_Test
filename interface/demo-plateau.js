// LE PETIT PLATEAU de la Demo (interface/demo.js) : le dessiner, y animer un coup, y marquer ou le doigt touche, et
// savoir quelle case un vrai doigt vient de toucher.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

const CASES_PARCOURUES_PAR_UNE_EJECTEE = 1.5;
const PORTEE_D_UN_TOUCHER = 1.5; // en rayons de case : un doigt n'est pas une pointe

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
  rendreSesNomsUniques(svg);
}

// Le relief du petit plateau cree ses degrades et ses ombres sous les MEMES noms que le grand (degrade-bille-noir,
// ombre-bille-plateau...) ; le navigateur prend le premier de la page, celui de la Demo : le grand plateau dessinait ses
// billes avec, et quand la Demo cachait son plateau (une etape qui montre un vrai bouton), elles disparaissaient (saab,
// 2026-12-17 : « le plateau vide », sa capture a l'etape 6 de Couleurs du plateau). Ici, chaque nom recoit le prefixe demo-,
// et chaque renvoi (url(#...), href) suit.
const PREFIXE_DES_NOMS_DE_LA_DEMO = 'demo-';
function rendreSesNomsUniques(svg) {
  const renommes = new Map();
  for (const element of svg.querySelectorAll('[id]')) {
    if (element.id.startsWith(PREFIXE_DES_NOMS_DE_LA_DEMO)) continue;
    renommes.set(element.id, PREFIXE_DES_NOMS_DE_LA_DEMO + element.id);
    element.id = PREFIXE_DES_NOMS_DE_LA_DEMO + element.id;
  }
  if (renommes.size === 0) return;
  const renvoi = /url\(#([^)]+)\)|^#(.+)$/g;
  for (const element of svg.querySelectorAll('*')) {
    for (const attribut of [...element.attributes]) {
      const valeur = attribut.value.replace(renvoi, (tout, dansUrl, dansHref) => {
        const nom = dansUrl ?? dansHref;
        if (!renommes.has(nom)) return tout;
        return dansUrl ? `url(#${renommes.get(nom)})` : `#${renommes.get(nom)}`;
      });
      if (valeur !== attribut.value) element.setAttribute(attribut.name, valeur);
    }
  }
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

// La case sous le doigt (un evenement de toucher sur le petit plateau), ou null : la plus proche, si elle est assez pres.
function caseSousLeDoigt(svg, evenement) {
  const point = new DOMPoint(evenement.clientX, evenement.clientY).matrixTransform(svg.getScreenCTM().inverse());
  let laPlusProche = null;
  let distanceMinimale = Infinity;
  for (const caseDuPlateau of svg.querySelectorAll('.case[data-notation]')) {
    const distance = Math.hypot(Number(caseDuPlateau.getAttribute('cx')) - point.x, Number(caseDuPlateau.getAttribute('cy')) - point.y);
    if (distance < distanceMinimale) [laPlusProche, distanceMinimale] = [caseDuPlateau, distance];
  }
  return distanceMinimale <= RAYON_CASE * PORTEE_D_UN_TOUCHER ? laPlusProche.getAttribute('data-notation') : null;
}

// Un coup DEFAIT (saab, 2026-12-17 : « montrer des coups fictifs qui reviennent ») : ses billes repartent d'ou elles
// venaient. Jamais une ejection : la Demo ne defait que des coups sans bille sortie.
function defaireLeCoupDeLaDemo(svg, deplacements) {
  animerLeCoupDeLaDemo(svg, deplacements.map((deplacement) => ({ ...deplacement, depart: deplacement.arrivee, arrivee: deplacement.depart })));
}

// Une etiquette en haut a gauche du petit plateau (« << », a toucher pour revenir), encadree de jaune ; `texte` null : la retire.
const TAILLE_DE_L_ETIQUETTE_DE_LA_DEMO = 12;
function etiqueterLaDemo(svg, texte) {
  for (const ancienne of svg.querySelectorAll('.etiquette-demo')) ancienne.remove();
  if (!texte) return;
  const [gauche, haut] = svg.getAttribute('viewBox').split(' ').map(Number);
  const etiquette = creerElementSVG('text', { x: gauche + 4, y: haut + TAILLE_DE_L_ETIQUETTE_DE_LA_DEMO + 2, class: 'profil-demo etiquette-demo', 'font-size': TAILLE_DE_L_ETIQUETTE_DE_LA_DEMO });
  etiquette.textContent = texte;
  svg.appendChild(etiquette);
  const { x, y, width, height } = etiquette.getBBox();
  svg.appendChild(creerElementSVG('rect', { x: x - 2, y, width: width + 4, height, rx: 2, class: 'etiquette-demo cadre-etiquette-demo' }));
}

// Les deux pendules autour du petit plateau, DESSINEES seulement (saab, 2026-12-17 : « il faut montrer les pendules
// verticale puis horizontale ») : debout, hautes et etroites sur le cote droit ; couchees, larges et basses, en haut
// et en bas a droite (rendu/pendule-horizontale.js). Blanc en haut, Noir en bas, comme sur le vrai plateau.
const PROPORTIONS_DES_PENDULES = { debout: { largeur: 0.07, hauteur: 0.3 }, couchees: { largeur: 0.26, hauteur: 0.08 } };
const TAILLE_DES_CHIFFRES_DES_PENDULES = 0.22; // de la longueur de la pendule
function dessinerLesPendulesDeLaDemo(svg, sens) {
  const [gauche, haut, largeur, hauteur] = svg.getAttribute('viewBox').split(' ').map(Number);
  const taille = PROPORTIONS_DES_PENDULES[sens];
  const [l, h] = [largeur * taille.largeur, hauteur * taille.hauteur];
  for (const enHaut of [true, false]) {
    const x = gauche + largeur - l - 2;
    const y = enHaut ? haut + 2 : haut + hauteur - h - 2;
    svg.appendChild(creerElementSVG('rect', { x, y, width: l, height: h, rx: 2, class: 'pendule-demo' }));
    const chiffres = creerElementSVG('text', { x: x + l / 2, y: y + h / 2, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'profil-demo', 'font-size': Math.max(l, h) * TAILLE_DES_CHIFFRES_DES_PENDULES, transform: sens === 'debout' ? `rotate(-90 ${x + l / 2} ${y + h / 2})` : '' });
    chiffres.textContent = '5:00';
    svg.appendChild(chiffres);
  }
}
