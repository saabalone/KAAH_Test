// Le handicap de TOUT le tournoi, sous le choix de la variante (saab, 2026-12-10 : « on peut proposer les 2 », « fait aussi
// le plateau, on peut aussi écrire la case si besoin et choisir si la bille est ejectée ou pas ») : un compteur de billes
// deja sorties pour Noir et pour Blanc, et des billes enlevees, touchees sur le petit plateau agrandi ou ecrites (« e5 »).
// Les calculs sont ceux de la boite du nom d'une partie (moteur/handicap.js), pour que les joueurs refassent le meme
// depart sur leur telephone.
//
// Le depart va dans le champ cache du choix (interface/tournoi-variante.js) : `champ.dataset.position` et
// `champ.dataset.nom` (vides : la variante telle quelle).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : avecLeHandicap, sansLesBilles, handicapDuCamp, HANDICAP_MAX
// (moteur/handicap.js), lirePosition, avecLaForme (moteur/), echapperTournoi (interface/tournoi-affichage.js) viennent de
// fichiers charges avant.

// Les choix dont le petit plateau est agrandi : il le reste quand l'onglet Infos se redessine.
const choixAgrandis = new Set();
const cleDuChoix = (champ) => champ.id || champ.dataset.info;

function htmlDuDepart() {
  // Infobulles (saab, 2026-12-11 : « aussi sur les handicap »).
  const infobulle = { noir: 'Billes noires déjà sorties au départ, à chaque table de cette variante', blanc: 'Billes blanches déjà sorties au départ, à chaque table de cette variante' };
  const compteur = (camp, signe) =>
    `<span class="compteur-depart" title="${infobulle[camp]}">${signe} <span class="nombre-avec-boutons"><button class="bouton-pas" type="button" data-pas="-1" aria-label="Moins">−</button><input class="handicap-depart" type="number" min="0" max="${HANDICAP_MAX}" step="1" data-camp="${camp}" /><button class="bouton-pas" type="button" data-pas="1" aria-label="Plus">+</button></span></span>`;
  return `<div class="depart-tournoi" hidden>
<div class="ligne-depart-tournoi">Handicap ${compteur('noir', '⚫')} ${compteur('blanc', '⚪')}</div>
<div class="ligne-depart-tournoi"><input class="case-a-enlever" type="text" maxlength="4" autocomplete="off" placeholder="Case (e5)" title="Une case dont la bille est enlevée au départ : écrivez-la (e5) ou touchez-la sur le petit plateau agrandi" /><button class="bouton-dialogue enlever-la-case" type="button" title="Enlève la bille de la case écrite à gauche">Enlever</button><label class="bille-comptee" title="Cochée : la bille enlevée compte comme sortie (le joueur en a moins à perdre)"><input type="checkbox" checked /> comptée sortie</label><button class="bouton-dialogue remettre-le-depart" type="button" title="La variante telle quelle, sans handicap">Remettre</button></div>
<p class="note-reglages texte-du-depart"></p>
</div>`;
}

const positionDeLaVariante = (champ, boite) => boite.variantes.find((variante) => variante.variant_name === champ.value)?.pos ?? '';
const positionDuDepart = (champ, boite) => champ.dataset.position || positionDeLaVariante(champ, boite);

// Les cases de la variante dont la bille est enlevee au depart.
function casesEnlevees(champ, boite) {
  if (!champ.dataset.position) return [];
  return avecLaForme(boite.forme, () => {
    const depart = lirePosition(champ.dataset.position).plateau;
    return Object.keys(lirePosition(positionDeLaVariante(champ, boite)).plateau).filter((notation) => !depart[notation]);
  });
}

function montrerLeDepart(champ, boite) {
  const zone = boite.querySelector('.depart-tournoi');
  zone.hidden = !champ.value;
  boite.querySelector('svg').classList.toggle('apercu-agrandi', choixAgrandis.has(cleDuChoix(champ)));
  if (!champ.value) return;
  const position = positionDuDepart(champ, boite);
  for (const compteur of zone.querySelectorAll('.handicap-depart')) {
    compteur.value = avecLaForme(boite.forme, () => handicapDuCamp(position, compteur.dataset.camp));
  }
  const enlevees = casesEnlevees(champ, boite);
  zone.querySelector('.texte-du-depart').innerHTML = [
    champ.dataset.nom ? `Départ : ${champ.dataset.nom}` : '',
    enlevees.length ? `Billes enlevées : ${enlevees.join(', ')}` : '',
    choixAgrandis.has(cleDuChoix(champ)) ? 'Touchez une bille pour l’enlever, le fond pour réduire.' : 'Touchez le petit plateau pour l’agrandir.',
  ].filter(Boolean).map((morceau) => `<span>${echapperTournoi(morceau)}</span>`).join(' · ');
}

// `calcul(position, nom)` renvoie le nouveau { position, nom } (moteur/handicap.js) ; la variante telle quelle s'oublie.
function changerLeDepart(champ, boite, calcul) {
  const { position, nom } = avecLaForme(boite.forme, () => calcul(positionDuDepart(champ, boite), champ.dataset.nom || champ.value));
  const telleQuelle = position === positionDeLaVariante(champ, boite);
  champ.dataset.position = telleQuelle ? '' : position;
  champ.dataset.nom = telleQuelle ? '' : nom;
  montrerLaVarianteChoisie(champ, boite);
  champ.dispatchEvent(new Event('change', { bubbles: true }));
}

function enleverLaBille(champ, boite, notation) {
  const ejectees = boite.querySelector('.bille-comptee input').checked;
  changerLeDepart(champ, boite, (position, nom) => sansLesBilles(position, nom, [notation], { ejectees }));
}

function brancherLeDepart(champ, boite) {
  const zone = boite.querySelector('.depart-tournoi');
  zone.addEventListener('change', (evenement) => {
    const compteur = evenement.target.closest('.handicap-depart');
    if (compteur) changerLeDepart(champ, boite, (position, nom) => avecLeHandicap(position, nom, compteur.dataset.camp, Number(compteur.value) || 0));
  });
  zone.addEventListener('click', (evenement) => {
    const pas = evenement.target.closest('[data-pas]');
    if (pas) {
      const compteur = pas.parentElement.querySelector('input');
      if (Number(pas.dataset.pas) > 0) compteur.stepUp();
      else compteur.stepDown();
      compteur.dispatchEvent(new Event('change', { bubbles: true }));
    }
    if (evenement.target.closest('.remettre-le-depart')) changerLeDepart(champ, boite, () => ({ position: positionDeLaVariante(champ, boite), nom: champ.value }));
    if (evenement.target.closest('.enlever-la-case')) {
      const saisie = zone.querySelector('.case-a-enlever');
      const notation = saisie.value.trim().toLowerCase();
      const avant = champ.dataset.position;
      enleverLaBille(champ, boite, notation);
      if (champ.dataset.position === avant) window.alert(`${notation} : pas de bille sur cette case.`);
      else saisie.value = '';
    }
  });
  boite.querySelector('svg').addEventListener('click', (evenement) => {
    const bille = evenement.target.closest('[data-case]');
    const cle = cleDuChoix(champ);
    if (choixAgrandis.has(cle) && bille) {
      enleverLaBille(champ, boite, bille.dataset.case);
      return;
    }
    if (choixAgrandis.has(cle)) choixAgrandis.delete(cle);
    else choixAgrandis.add(cle);
    montrerLeDepart(champ, boite);
  });
}
