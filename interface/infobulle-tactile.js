// Les INFOBULLES AU DOIGT (saab, 2026-10-16 : « oui, faire qu'un appui long sur un élément
// affiche son infobulle ») : un téléphone n'a pas de survol, il ne montre jamais le
// `title` d'un element. Un appui tenu sur un element qui en a un l'affiche dans une
// bulle, sans declencher l'element (le clic qui suit est mange) ; la bulle part au
// prochain toucher, ou toute seule apres quelques secondes. Pour toute la page d'un coup.
//
// Jamais sur le plateau ni les petits plateaux (<svg> : on y joue) ni sur un bouton dont
// l'appui prolonge fait deja autre chose (interface/appui-prolonge.js, les pas − / +) — sauf
// les boutons dessines sur le plateau (role="button" : Abandonner, Nulle, Tourner le plateau),
// dont le texte est dans leur <title> (saab, 2026-12-07 : « Sur tél il n'y a pas le survole des
// btn, donc ce serait possible qu'un appui long affiche la fonction? »).
//
// Pas d'import ni d'export (voir moteur/plateau.js).

// 400 ms, plus 550 (saab, 2026-12-07 : « un peu lent à venir ») : comme l'appui long d'Android.
const DUREE_APPUI_INFOBULLE_MS = 400;
const DUREE_AFFICHAGE_INFOBULLE_MS = 5000;
const DEPLACEMENT_MAX_APPUI_PX = 10; // au-dela, le doigt fait defiler : pas d'infobulle
const MARGE_INFOBULLE_PX = 8;

// Le texte a montrer pour un appui sur `cible`, ou '' : le `title` d'un element hors du plateau,
// ou le <title> d'un bouton dessine sur le plateau.
function texteDInfobulle(cible) {
  const element = cible.closest?.('[title]');
  if (element && !element.closest('svg') && !element.closest('[data-appui-prolonge]')) return element.title.trim();
  const boutonDuPlateau = cible.closest?.('svg [role="button"]');
  return boutonDuPlateau?.querySelector(':scope > title')?.textContent.trim() ?? '';
}

function demarrerInfobullesTactiles() {
  const bulle = document.createElement('div');
  bulle.className = 'infobulle-tactile';
  bulle.hidden = true;
  // En « popover » : sinon une boite ouverte (l'Aide) passe devant la bulle, invisible dessous. Un vieux navigateur l'ignore.
  bulle.popover = 'manual';
  document.body.append(bulle);
  let attente = null;
  let disparition = null;
  let depart = null;
  let mangerLeClic = false;

  const cacher = () => {
    bulle.hidden = true;
    if (bulle.classList.contains('montree')) bulle.hidePopover?.();
    bulle.classList.remove('montree');
    clearTimeout(disparition);
  };

  function montrer(texte, x, y) {
    bulle.textContent = texte;
    bulle.hidden = false;
    bulle.classList.add('montree');
    bulle.showPopover?.();
    const { width, height } = bulle.getBoundingClientRect();
    // Au-dessus du doigt (il cacherait la bulle), dans l'ecran.
    bulle.style.left = `${Math.max(MARGE_INFOBULLE_PX, Math.min(x - width / 2, window.innerWidth - width - MARGE_INFOBULLE_PX))}px`;
    bulle.style.top = `${Math.max(MARGE_INFOBULLE_PX, y - height - 3 * MARGE_INFOBULLE_PX)}px`;
    clearTimeout(disparition);
    disparition = setTimeout(cacher, DUREE_AFFICHAGE_INFOBULLE_MS);
  }

  document.addEventListener(
    'pointerdown',
    (evenement) => {
      cacher();
      clearTimeout(attente);
      mangerLeClic = false;
      if (evenement.pointerType === 'mouse') return;
      const texte = texteDInfobulle(evenement.target);
      if (!texte) return;
      depart = { x: evenement.clientX, y: evenement.clientY };
      attente = setTimeout(() => {
        mangerLeClic = true;
        montrer(texte, depart.x, depart.y);
      }, DUREE_APPUI_INFOBULLE_MS);
    },
    true
  );
  document.addEventListener(
    'pointermove',
    (evenement) => {
      if (depart && Math.hypot(evenement.clientX - depart.x, evenement.clientY - depart.y) > DEPLACEMENT_MAX_APPUI_PX) clearTimeout(attente);
    },
    true
  );
  for (const fin of ['pointerup', 'pointercancel']) document.addEventListener(fin, () => clearTimeout(attente), true);
  // Le clic qui suit un appui long ne declenche rien : on ne voulait que lire.
  document.addEventListener(
    'click',
    (evenement) => {
      if (!mangerLeClic) return;
      mangerLeClic = false;
      evenement.preventDefault();
      evenement.stopPropagation();
    },
    true
  );
  // Ni le menu du navigateur sur un appui long.
  document.addEventListener('contextmenu', (evenement) => {
    if (mangerLeClic) evenement.preventDefault();
  });
}
