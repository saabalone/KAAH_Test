// Plusieurs variantes dans un tournoi (saab, 2026-12-13 : « la possibilité de choisir de jouer plusieurs variantes et
// aussi pouvoir mélanger abalone et GA ») : sous la variante de la ronde 1, une ligne par variante suivante, chacune
// avec son plateau, son petit plateau et son handicap (interface/tournoi-variante.js) ; a la creation et dans Infos.
// Elles se suivent ronde par ronde, puis recommencent ; ou chaque ronde les joue toutes, avec leurs revanches (saab :
// « pouvoir faire 2 abalone et 2 GA par ronde càd revanche ») : moteur/tournoi-marathon.js.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : proposerLesVariantes (interface/tournoi-variante.js), departChoisi
// (interface/tournoi-inscription.js), changerLesVariantes, figerLesRondesNotees (moteur/tournoi-marathon.js), plateauDuTournoi,
// plateauxDuTournoi (moteur/tournois-liste.js), FORME_ABALONE, FORME_GRAND_ABALONE (moteur/plateau.js), echapperTournoi
// (interface/tournoi-affichage.js), avecNombre (interface/tournoi-systeme.js), departDeLaRonde (interface/tournoi-table.js) viennent de fichiers charges avant, ou ne
// servent qu'a l'appel.

const PREMIER_NUMERO_DES_SUIVANTES = 2; // la variante 1 est celle du tournoi

const optionsDuPlateau = (choisi) =>
  [FORME_ABALONE, FORME_GRAND_ABALONE].map(({ nom }) => `<option value="${nom}"${nom === choisi ? ' selected' : ''}>${nom}</option>`).join('');

// Les lignes de `zone`, telles qu'elles sont remplies : [{ plateau, variante, depart }].
const lireLesVariantesSuivantes = (zone) =>
  [...zone.querySelectorAll('.variante-suivante')].map((ligne) => {
    const champ = ligne.querySelector('.champ-variante-suivante');
    return { plateau: ligne.querySelector('.plateau-variante-suivante').value, variante: champ.value, ...departChoisi(champ) };
  });

// `premier` : le numero de la premiere ligne.
function htmlDeLaVarianteSuivante({ plateau, variante, depart }, index, prefixe, premier = PREMIER_NUMERO_DES_SUIVANTES) {
  return `<div class="variante-suivante"><div class="tete-variante-suivante"><span>Variante ${index + premier}</span>
<select class="plateau-variante-suivante" aria-label="Plateau" title="Le plateau de cette variante : Abalone ou Grand Abalone">${optionsDuPlateau(plateau)}</select>
<button class="bouton-dialogue bouton-danger enlever-variante-suivante" type="button" title="Enlève cette variante de la liste" aria-label="Enlever">✕</button></div>
<input class="champ-variante-suivante" id="${prefixe}-${index}" type="hidden" value="${echapperTournoi(variante ?? '')}" data-position="${echapperTournoi(depart?.position ?? '')}" data-nom="${echapperTournoi(depart?.nom ?? '')}" /></div>`;
}

// Une par ronde, ou toutes a chaque ronde ; cache au format « gagner dans chaque camp » (styles.css, .au-format).
const veutToutesLesVariantes = (zone) => zone.querySelector('.rythme-des-variantes')?.value === 'toutes';
const NOTES_DU_RYTHME = {
  une: 'Une variante par ronde, dans cet ordre ; à la fin de la liste, elles recommencent.',
  toutes: 'À chaque ronde, la table joue toutes les variantes. « Parties par rencontre » vaut pour chacune : 2 pour l’aller et la revanche.',
};
const htmlDuRythme = (toutes) => `<label class="ligne-reglage ligne-rythme-des-variantes" title="Une par ronde : toutes les tables jouent la même. Toutes à chaque ronde : par exemple 2 parties à l’Abalone, puis 2 au Grand Abalone">Les jouer <select class="rythme-des-variantes"><option value="une">Une par ronde</option><option value="toutes"${toutes ? ' selected' : ''}>Toutes à chaque ronde</option></select></label>
<p class="note-reglages">${NOTES_DU_RYTHME[toutes ? 'toutes' : 'une']}</p>`;

// Dessine la liste dans `zone` ; `toutes` : chaque ronde les joue toutes ; `plateauDuDebut()` : celui de la ronde 1, propose a la premiere ligne ajoutee ;
// `surChangement(liste, toutes)` : apres chaque changement.
function montrerLesVariantesSuivantes(zone, liste, toutes, plateauDuDebut, surChangement) {
  const prefixe = `variante-suivante-${zone.id || zone.dataset.prefixe}`;
  zone.innerHTML = `${liste.map((choix, index) => htmlDeLaVarianteSuivante(choix, index, prefixe)).join('')}
<button class="bouton-dialogue ajouter-variante-suivante" type="button" title="Une autre variante, sur le même plateau ou sur l’autre : un tournoi peut mélanger Abalone et Grand Abalone">Ajouter une variante</button>
${liste.length ? htmlDuRythme(toutes) : ''}`;
  zone.querySelectorAll('.variante-suivante').forEach((ligne, index) => proposerLesVariantes(ligne.querySelector('.champ-variante-suivante'), liste[index].plateau));
  const changer = (nouvelle) => {
    const toutesVoulues = veutToutesLesVariantes(zone);
    montrerLesVariantesSuivantes(zone, nouvelle, toutesVoulues, plateauDuDebut, surChangement);
    surChangement(nouvelle, nouvelle.length > 0 && toutesVoulues);
  };
  zone.onclick = (evenement) => {
    const actuelle = lireLesVariantesSuivantes(zone);
    if (evenement.target.closest('.ajouter-variante-suivante')) changer([...actuelle, { plateau: actuelle.at(-1)?.plateau ?? plateauDuDebut(), variante: '' }]);
    const enlever = evenement.target.closest('.enlever-variante-suivante');
    if (!enlever) return;
    const rang = [...zone.querySelectorAll('.enlever-variante-suivante')].indexOf(enlever);
    changer(actuelle.filter((_, index) => index !== rang));
  };
  zone.onchange = (evenement) => {
    evenement.stopPropagation(); // pas un champ des Infos (interface/tournoi.js)
    const actuelle = lireLesVariantesSuivantes(zone);
    if (evenement.target.matches('.rythme-des-variantes')) return changer(actuelle);
    if (!evenement.target.matches('.plateau-variante-suivante')) return surChangement(actuelle, veutToutesLesVariantes(zone));
    // Une variante de l'autre plateau ne se garde pas, ni son handicap.
    const rang = [...zone.querySelectorAll('.plateau-variante-suivante')].indexOf(evenement.target);
    changer(actuelle.map((choix, index) => (index === rang ? { plateau: choix.plateau, variante: '' } : choix)));
  };
}

// Dans Infos, sous la variante du tournoi : une ronde deja notee garde la sienne.
function montrerLesVariantesDesInfos(contenu, tournoi, changer) {
  const zone = contenu.querySelector('.variantes-suivantes');
  if (zone) montrerLesVariantesSuivantes(zone, tournoi.variantesSuivantes ?? [], Boolean(tournoi.partiesParVariante), () => plateauDuTournoi(tournoi), (liste, toutes) => changer(liste, toutes));
}

// Passe a « toutes a chaque ronde » dans Infos, un tournoi a une partie par rencontre en prend deux par variante, la
// revanche ; revenu a une par ronde, il retrouve la sienne.
const PARTIES_AVEC_REVANCHE = 2;
function changerLesVariantesDesInfos(tournoi, liste, toutes) {
  if (toutes && !tournoi.partiesParVariante && tournoi.partiesParRencontre === 1) {
    return changerLesVariantes({ ...tournoi, partiesParRencontre: PARTIES_AVEC_REVANCHE, revancheAjoutee: true }, liste, true);
  }
  if (toutes || !tournoi.revancheAjoutee) return changerLesVariantes(tournoi, liste, toutes);
  const { revancheAjoutee, partiesParVariante, ...fige } = figerLesRondesNotees(tournoi);
  return changerLesVariantes({ ...fige, partiesParRencontre: 1 }, liste, false);
}

// Le recapitulatif (interface/tournoi-recapitulatif.js) : une ligne par variante, avec son plateau ; en orange celles
// laissees vides, et celles que le nombre de rondes ne laisse pas jouer.
function lignesDesVariantesDuRecapitulatif(tournoi, ligne) {
  const suite = [tournoi, ...(tournoi.variantesSuivantes ?? [])];
  const toutes = Boolean(tournoi.partiesParVariante);
  const enTrop = toutes ? 0 : suite.length - tournoi.rondesPrevues;
  const nom = (index) => (toutes ? departDeLaRonde(tournoi, 1, index * tournoi.partiesParVariante + 1) : departDeLaRonde(tournoi, index + 1)).nom;
  return [
    ...suite.map((choix, index) => ligne(`${toutes ? 'Variante' : 'Ronde'} ${index + 1}`, `${choix.plateau} · ${nom(index)}`, !choix.variante || (!toutes && index >= tournoi.rondesPrevues))),
    ...(enTrop > 0 ? [ligne('Variantes', `${avecNombre(enTrop, 'variante')} en trop pour ${avecNombre(tournoi.rondesPrevues, 'ronde')}`, true)] : []),
    ...(enTrop < 0 ? [ligne('Ensuite', 'les variantes recommencent')] : []),
    ...(tournoi.machines && plateauxDuTournoi(tournoi).includes(',') ? [ligne('Machines', 'KAI++ à l’Abalone, KAIGA au Grand Abalone, du même niveau')] : []),
  ];
}

// Toutes a chaque ronde : les parties de chacune ; en orange, un nombre impair (pas autant de Noir que de Blanc).
const ligneDesPartiesParVariante = ({ partiesParVariante }, ligne) =>
  ligne('À chaque ronde', `${avecNombre(partiesParVariante, 'partie')} par variante${partiesParVariante % 2 ? ', sans revanche complète' : ''}`, partiesParVariante % 2 === 1);
