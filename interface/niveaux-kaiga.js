// Les NIVEAUX DE KAIGA a l'ecran (moteur/niveaux-kaiga.js) : les boutons du choix d'une machine, sur 2 lignes (saab, 2026-12-03 :
// « Pour voir qu'il y aura 10 niveaux on mettra dans les btn sur 2 lignes 1 (1-), etc... »), et leur tableau, dans Comparer et
// dans l'Aide (saab : « il faudra indiquer qq part que 1- est 1 El10 », « et aussi dans Comparer »).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : NIVEAUX_KAIGA, niveauKaigaDuRang, reglageDuNiveauKaiga (moteur/niveaux-kaiga.js) viennent d'un
// fichier charge avant celui-ci.

const toursDAvance = (tours) => `${tours} tour${tours > 1 ? 's' : ''} d'avance`;

// Le bouton du niveau `rang` : pour KAI++, son nombre et ses coups d'avance ; pour KAIGA, son rang, son nom dessous et son
// reglage. Au-dela de l'echelle de KAIGA, cache.
function ecrireBoutonDeNiveau(bouton, rang, pourKaiga) {
  const niveau = NIVEAUX_KAIGA[rang - 1];
  bouton.hidden = pourKaiga && !niveau;
  bouton.classList.toggle('bouton-niveau-kaiga', pourKaiga);
  if (!pourKaiga || !niveau) {
    bouton.textContent = rang;
    bouton.title = `Regarde ${rang} coup${rang > 1 ? 's' : ''} d'avance (les siens et ceux de l'adversaire), si son temps de réflexion le permet`;
    return;
  }
  bouton.replaceChildren(String(rang), Object.assign(document.createElement('small'), { textContent: `(${niveau.nom})` }));
  bouton.title = `${reglageDuNiveauKaiga(niveau)} : ${toursDAvance(niveau.tours)}`;
}

// Un niveau choisi dans un champ (LabAlone, Conseils) : « 5 (3−) ».
const nomDuRangKaiga = (rang) => `${rang} (${niveauKaigaDuRang(rang).nom})`;

// La ligne sous les boutons, sans survol : le vrai reglage du niveau choisi.
const detailDuNiveauKaiga = (niveau) =>
  `${niveau.nom} = ${reglageDuNiveauKaiga(niveau)} : ${toursDAvance(niveau.tours)}${niveau.elagage ? `, ses ${niveau.elagage} meilleurs coups à chaque position` : ', tous les coups'}`;

// Remplit `table` : une ligne par niveau.
function remplirTableauDesNiveauxKaiga(table) {
  const ligne = (textes, balise) => {
    const tr = document.createElement('tr');
    tr.append(...textes.map((texte) => Object.assign(document.createElement(balise), { textContent: texte })));
    return tr;
  };
  table.replaceChildren(
    ligne(['Bouton', 'Niveau', 'Réglage', 'Regarde'], 'th'),
    ...NIVEAUX_KAIGA.map((niveau, i) => ligne([i + 1, niveau.nom, reglageDuNiveauKaiga(niveau), toursDAvance(niveau.tours)], 'td'))
  );
}

// Un champ ou l'on tape un rang (LabAlone, Conseils) : son nom juste a cote, « (3−) », et son vrai reglage, en toutes lettres dans
// l'infobulle. Vide ou hors de l'echelle : rien. Renvoie l'etiquette a mettre apres le champ.
function creerNomDuRangKaiga(champ) {
  const etiquette = Object.assign(document.createElement('small'), { className: 'nom-rang-kaiga' });
  const ecrire = () => {
    const niveau = NIVEAUX_KAIGA[Number(champ.value) - 1];
    etiquette.textContent = niveau ? `(${niveau.nom})` : '';
    etiquette.title = niveau ? detailDuNiveauKaiga(niveau) : '';
  };
  champ.addEventListener('input', ecrire);
  ecrire();
  return etiquette;
}
