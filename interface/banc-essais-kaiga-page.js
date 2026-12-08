// Le tableau de LabAlone au GRAND ABALONE (interface/banc-essais-kaiga.js) : comme celui de KAI++ (interface/banc-essais-page.js),
// les reglages complets (ceux de KAIGA, groupe apres groupe et de la couleur de leur groupe), le resume, puis chaque partie et sa
// sequence — tour apres tour : Noir puis Blanc, chacun ses 2 coups (1 seul pour Noir au premier tour d'une variante). Les coups
// tires au hasard au depart en gris.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : echapperBanc, largeurCommune, enteteBanc, resumeHtmlDuBanc,
// classeDuResultatBanc (interface/banc-essais-page.js), CLES_DES_POIDS_KAIGA_PAR_GROUPE, LIBELLES_DES_POIDS_KAIGA,
// groupeDuPoidsKaiga (moteur/kaiga.js), groupesQuiCommencent, htmlDuTitreDeGroupe, styleDuGroupe (interface/groupes-ia.js),
// SEUIL_NULLE_PAR_DEFAUT (moteur/nulle.js), rechercheKaigaDuBanc (moteur/niveaux-kaiga.js), nomDuRangKaiga
// (interface/niveaux-kaiga.js) ne servent qu'une fois la page chargee.

const LIBELLES_RECHERCHE_BANC_KAIGA = { niveau: 'Niveau', tours: "Tours d'avance", temps: 'Réflexion max (s)' };

function reglagesCompletsDuBancKaiga(reference, essais) {
  const cles = ['niveau', 'tours', 'temps', ...CLES_DES_POIDS_KAIGA_PAR_GROUPE];
  // Le niveau tel qu'on l'a choisi, « 5 (3−) », puis ce qu'il fait vraiment : ses tours, et son elagage parmi les poids.
  const valeurDe = (profil, cle) => {
    const recherche = rechercheKaigaDuBanc(profil);
    if (cle === 'niveau') return nomDuRangKaiga(profil.niveau);
    if (cle === 'tours') return recherche.tours;
    return cle === 'temps' ? profil.temps : recherche.poids[cle];
  };
  const texte = (valeur) => (valeur === undefined ? '—' : String(valeur).replace('.', ','));
  const profils = [reference, ...essais];
  const titres = [`Référence : ${reference.nom}`, ...essais.map((essai, rang) => `${rang + 1}. ${essai.nom}`)];
  const largeur = largeurCommune(titres, cles.flatMap((cle) => profils.map((profil) => texte(valeurDe(profil, cle)))));
  const debuts = groupesQuiCommencent(cles, groupeDuPoidsKaiga);
  const lignes = cles.map((cle, rang) => {
    const deLaReference = valeurDe(reference, cle);
    const cellules = essais.map((essai) => `<td class="${valeurDe(essai, cle) !== deLaReference ? 'banc-change' : ''}">${texte(valeurDe(essai, cle))}</td>`);
    const titre = debuts[rang] ? htmlDuTitreDeGroupe(debuts[rang], 2 + essais.length) : '';
    const libelle = LIBELLES_RECHERCHE_BANC_KAIGA[cle] ?? LIBELLES_DES_POIDS_KAIGA[cle][0];
    return `${titre}<tr><th${styleDuGroupe(groupeDuPoidsKaiga(cle))}>${echapperBanc(libelle)}</th><td>${texte(deLaReference)}</td>${cellules.join('')}</tr>`;
  });
  return `<table class="banc-tableau banc-reglages-complets"><tr><th>Réglage</th>${titres.map((titre, rang) => enteteBanc(titre, largeur, rang === 0 ? 'banc-reference' : '')).join('')}</tr>${lignes.join('')}</table>`;
}

// La sequence d'une partie, tour apres tour (« 1. a1b2 | c3d4 e5f6 ») ; en gris les coups au hasard du depart, en bleu un coup qui
// redonne une position deja vue (son Occ en exposant).
function sequenceHtmlDuBancKaiga(p) {
  let tour = 0;
  return p.coups
    .map((coup, i) => {
      const occ = p.occurrences?.[i] ?? 1;
      const texte = occ > 1 ? `<span class="banc-occ">${coup}<sup>${occ}</sup></span>` : i < p.coupsAuHasard ? `<span class="banc-ouverture">${coup}</span>` : coup;
      const nouveauTour = p.camps[i] === 'noir' ? p.camps[i - 1] !== 'noir' : i === 0;
      if (nouveauTour) tour++;
      const changeDeCamp = !nouveauTour && i > 0 && p.camps[i] !== p.camps[i - 1];
      return `${nouveauTour ? `<span class="banc-tour">${tour}.</span>` : changeDeCamp ? '| ' : ''}${texte}`;
    })
    .join(' ');
}

function partiesHtmlDuBancKaiga(essais, parties) {
  const triees = [...parties].sort((a, b) => a.numero - b.numero);
  const essaiNoir = (p) => !p.referenceNoir;
  const gagnee = (p) => (p.fin === 'noir' && essaiNoir(p)) || (p.fin === 'blanc' && !essaiNoir(p));
  const gagnant = (p) => (p.fin.startsWith('nulle') ? p.fin : gagnee(p) ? `essai (${essaiNoir(p) ? 'Noir' : 'Blanc'})` : `référence (${essaiNoir(p) ? 'Blanc' : 'Noir'})`);
  const titres = ['Ouverture', "L'essai joue", 'Gagnant', 'Score', 'Tours'];
  const largeur = largeurCommune(titres, triees.flatMap((p) => [p.ouverture, essaiNoir(p) ? 'Noir' : 'Blanc', gagnant(p), p.score, p.tours]));
  const lignes = triees.map((p) => {
    const classe = classeDuResultatBanc(p.fin, essaiNoir(p));
    const texteGagnant = classe ? `<b class="${classe}">${echapperBanc(gagnant(p))}</b>` : echapperBanc(gagnant(p));
    // Touchee, elle se regarde sur le petit plateau (interface/banc-essais-regarder.js).
    return `<tr class="${essaiNoir(p) ? 'banc-essai-noir' : 'banc-essai-blanc'}" data-partie-banc="${p.numero}"><td>${p.numero}</td><td>${p.essai + 1}. ${echapperBanc(essais[p.essai].nom)}</td><td>${p.variante ? `${echapperBanc(p.variante)}, ` : ''}${p.ouverture}</td><td>${essaiNoir(p) ? 'Noir' : 'Blanc'}</td><td>${texteGagnant}</td><td>${p.score}</td><td>${p.tours}</td><td class="banc-coups">${sequenceHtmlDuBancKaiga(p)}</td></tr>`;
  });
  return `<table class="banc-tableau"><tr><th>N°</th><th>Essai</th>${titres.map((titre) => enteteBanc(titre, largeur)).join('')}<th>Séquence</th></tr>${lignes.join('')}</table>`;
}

// Le contenu : { reference, essais, parties, resume, parametres }.
function contenuDuBancKaiga({ reference, essais, parties, resume, parametres }) {
  const { ouvertures, revanche, coupsAuHasard } = parametres;
  const variantes = parametres.variantes.map((variante) => variante.nom).join(', ');
  return `<p class="note-reglages">KAIGA, Grand Abalone (niveau, tours, élagage et réflexion de chacun dans les réglages complets), ${echapperBanc(variantes)}, ${ouvertures} ouvertures${revanche ? ' × revanche' : ''} ; chaque ouverture : ${coupsAuHasard} premiers coups au plus (en gris), tirés dans le livre du Grand Abalone, les mêmes pour l'aller et la revanche ; dès que le livre ne connaît plus la position, les machines cherchent elles-mêmes.${noteDuHasardDuBanc(parametres)}</p>
<h3>Les réglages complets (en orange : ce qui diffère de la référence)</h3>${reglagesCompletsDuBancKaiga(reference, essais)}
<h3>Résumé</h3>${resumeHtmlDuBanc(essais, resume, parametres)}
<h3>Les parties</h3><p class="note-reglages">L'essai en Blanc : la ligne en blanc ; en Noir : en gris. Dans KAAH, toucher une partie la montre sur le petit plateau (orange : regardée ; violet : déjà vue). Chaque tour : Noir, puis « | » et Blanc. En <span class="banc-occ">bleu</span> un coup qui redonne une position déjà vue, avec son Occ (${SEUIL_NULLE_PAR_DEFAUT} : nulle).</p>${partiesHtmlDuBancKaiga(essais, parties)}`;
}
