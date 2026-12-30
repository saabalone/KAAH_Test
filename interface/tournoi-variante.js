// Le choix de la variante d'un tournoi (saab, 2026-12-10 : « Variante : montrer le petit plateau, et la liste qui
// s'affiche n'est pas jolie trop espacée », « on ne voit que le triangle, le champ est trop petit ») : un bouton large
// qui dit la variante choisie, son petit plateau a cote ; il ouvre une liste serree, avec un champ pour chercher. La
// liste du navigateur (<datalist>) ne se regle pas : celle-ci est a nous.
//
// Le choix va dans un champ cache, `champ` (l'inscription : #variante-tournoi ; l'onglet Infos : data-info="variante"),
// qui annonce « change » comme un champ tape.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : KAA_VARIANTS_KAA (donnees/kaa-variantes.js),
// variantesEnGrandAbalone (moteur/variantes-grand-abalone.js), lirePosition, avecLaForme, depuisNotation (moteur/),
// dessinerPlateau, poserBille, dessinerNoirEnBas (rendu/plateau-svg.js), dessinerEjectionsApercu (rendu/ejections-apercu.js),
// htmlDuDepart, positionDuDepart, montrerLeDepart, brancherLeDepart (interface/tournoi-depart.js, charge apres), echapperTournoi
// (interface/tournoi-affichage.js) viennent de fichiers charges avant.

let numeroDesApercusDeVariante = 0; // des identifiants de billes uniques d'un apercu a l'autre

// Les variantes du plateau, chacune une fois : celles de KAAWA, ou celles qui se jouent au Grand Abalone.
function variantesDuTournoi(forme) {
  const toutes = forme === FORME_GRAND_ABALONE ? variantesEnGrandAbalone(KAA_VARIANTS_KAA).content : KAA_VARIANTS_KAA.content;
  const parNom = new Map(toutes.filter((variante) => variante.variant_name).map((variante) => [variante.variant_name, variante]));
  return [...parNom.values()];
}

// Le petit plateau du depart (la variante, avec son handicap : interface/tournoi-depart.js), Noir en bas comme la
// partie qui en partira, ses billes deja sorties a cote ; vide sans variante. Chaque bille dit sa case, a toucher.
function dessinerLaVarianteDuTournoi(svg, positionTexte, forme) {
  svg.innerHTML = '';
  if (!positionTexte) return;
  avecLaForme(forme, () => {
    const position = lirePosition(positionTexte);
    dessinerNoirEnBas(() => {
      dessinerPlateau(svg);
      for (const [notation, bille] of Object.entries(position.plateau)) {
        const { q, r } = depuisNotation(notation);
        poserBille(svg, { id: `${svg.dataset.prefixe}-${bille.id}`, q, r, couleur: bille.couleur }).dataset.case = notation;
      }
      dessinerEjectionsApercu(svg, position.billesEjecteesNoires, position.billesEjecteesBlanches);
    });
  });
}

function lignesDesVariantes(variantes, choisie) {
  const ligne = (nom, texte) =>
    `<button class="variante-de-la-liste${nom === choisie ? ' bouton-actif' : ''}" type="button" data-variante="${echapperTournoi(nom)}">${echapperTournoi(texte)}</button>`;
  return [ligne('', 'Aucune'), ...variantes.map((variante) => ligne(variante.variant_name, variante.variant_name))].join('');
}

// Construit (une fois) ou met a jour le choix place juste apres `champ`, pour le plateau `nomDuPlateau`.
function proposerLesVariantes(champ, nomDuPlateau) {
  const forme = nomDuPlateau === FORME_GRAND_ABALONE.nom ? FORME_GRAND_ABALONE : FORME_ABALONE;
  let boite = champ.nextElementSibling;
  if (!boite?.classList.contains('choix-variante-tournoi')) {
    boite = document.createElement('div');
    boite.className = 'choix-variante-tournoi';
    boite.innerHTML = `<div class="variante-choisie-tournoi"><button class="bouton-dialogue bouton-variante-tournoi" type="button" title="Choisir la variante"></button><svg class="apercu-variante-tournoi" data-prefixe="apercu-variante-${(numeroDesApercusDeVariante += 1)}"></svg></div>
<div class="liste-variantes-tournoi" hidden title="Tapez le début d’un nom pour trier la liste ; touchez une variante pour la choisir"><input class="filtre-variantes-tournoi" type="search" autocomplete="off" placeholder="Chercher une variante" /><div class="lignes-variantes-tournoi"></div></div>
${htmlDuDepart()}`;
    champ.after(boite);
    brancherLeChoixDeVariante(champ, boite);
  }
  boite.variantes = variantesDuTournoi(forme);
  boite.forme = forme;
  champ.value = nomActuelDeLaVariante(champ.value); // un tournoi garde d'avant (moteur/noms-des-variantes.js)
  // Une variante de l'autre plateau ne se garde pas.
  if (champ.value && !boite.variantes.some((variante) => variante.variant_name === champ.value)) oublierLaVariante(champ, '');
  montrerLaVarianteChoisie(champ, boite);
}

function montrerLaVarianteChoisie(champ, boite) {
  boite.querySelector('.bouton-variante-tournoi').textContent = champ.value || 'Aucune variante';
  dessinerLaVarianteDuTournoi(boite.querySelector('svg'), positionDuDepart(champ, boite), boite.forme);
  montrerLeDepart(champ, boite);
  const filtre = boite.querySelector('.filtre-variantes-tournoi');
  const cherche = sansAccent(filtre.value.trim());
  boite.querySelector('.lignes-variantes-tournoi').innerHTML = lignesDesVariantes(
    boite.variantes.filter((variante) => sansAccent(variante.variant_name).includes(cherche)),
    champ.value
  );
}

// Une autre variante : son handicap ne suit pas.
function oublierLaVariante(champ, nom) {
  champ.value = nom;
  champ.dataset.position = '';
  champ.dataset.nom = '';
}

function brancherLeChoixDeVariante(champ, boite) {
  const liste = boite.querySelector('.liste-variantes-tournoi');
  // Ses champs (Chercher, le handicap) ne sont pas ceux du tournoi : seul `champ` annonce un changement (onglet Infos).
  for (const type of ['change', 'input']) boite.addEventListener(type, (evenement) => evenement.stopPropagation());
  brancherLeDepart(champ, boite);
  boite.querySelector('.bouton-variante-tournoi').addEventListener('click', () => {
    liste.hidden = !liste.hidden;
    if (!liste.hidden) boite.querySelector('.bouton-actif')?.scrollIntoView({ block: 'nearest' });
  });
  boite.querySelector('.filtre-variantes-tournoi').addEventListener('input', () => montrerLaVarianteChoisie(champ, boite));
  liste.addEventListener('click', (evenement) => {
    const ligne = evenement.target.closest('[data-variante]');
    if (!ligne) return;
    oublierLaVariante(champ, ligne.dataset.variante);
    liste.hidden = true;
    montrerLaVarianteChoisie(champ, boite);
    champ.dispatchEvent(new Event('change', { bubbles: true }));
  });
}
