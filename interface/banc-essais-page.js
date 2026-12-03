// Le tableau du banc d'essais (interface/banc-essais.js), affiche dans la boite
// et exporte en page : d'abord les REGLAGES COMPLETS de chaque profil (saab,
// 2026-10-08 : « au debut un petit tableau des reglages complets de chaque
// fichier, comme ca on peut facilement comparer » ; en orange ce qui differe de
// la reference, et son titre en jaune, la couleur des versions plus anciennes
// dans KAAH : la base a laquelle on compare), puis le resume, puis chaque partie et sa sequence (les coups du
// livre en orange quand la reference les joue, en vert quand l'essai les joue
// sans le livre).
//
// Les colonnes de valeurs ont toutes la meme largeur (saab, 2026-10-08 :
// « ajustees sur la plus grande valeur ou sur le plus grand mot ») : les titres
// passent sur plusieurs lignes, coupes aux espaces et apres les signes (« _ »,
// « · », « ( »...), jamais au milieu d'un nombre (0,5).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : CLES_REGLAGES_IA,
// LIBELLES_REGLAGES_IA (moteur/historique-profil-ia.js) viennent de fichiers
// charges avant celui-ci.
// Les groupes de l'evaluation (saab, 2026-10-16) : groupeDuReglage (moteur/ia-groupes.js), groupesQuiCommencent, htmlDuTitreDeGroupe, styleDuGroupe (interface/groupes-ia.js),
// qui ne servent qu'une fois la page chargee.

const echapperBanc = (texte) => String(texte).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
// Une espace insecable : « 35 / 40 » et « 6,8 s » ne se coupent pas.
const INSECABLE = ' ';
const nombreBanc = (valeur, decimales = 1) => (Number.isFinite(valeur) ? valeur.toFixed(decimales).replace('.', ',') : '—');
const REGLAGES_HORS_POIDS_BANC = ['niveau', 'temps', 'version', 'elagage'];
const LIBELLES_RECHERCHE_BANC = { niveau: 'Niveau', temps: 'Réflexion max (s)' };
const MARGE_LARGEUR_BANC = 1; // en caracteres

// Les morceaux d'un titre : un par coupure permise, apres un signe suivi d'une
// lettre ou d'un chiffre, sauf entre deux chiffres.
function morceauxDuTitre(texte) {
  const caracteres = [...String(texte)];
  const morceaux = [''];
  caracteres.forEach((caractere, rang) => {
    morceaux[morceaux.length - 1] += caractere;
    const suivant = caracteres[rang + 1] ?? '';
    const dansUnNombre = /\p{N}/u.test(caracteres[rang - 1] ?? '') && /\p{N}/u.test(suivant);
    if (/[^\p{L}\p{N}\s]/u.test(caractere) && /[\p{L}\p{N}]/u.test(suivant) && !dansUnNombre) morceaux.push('');
  });
  return morceaux;
}

const titreCoupable = (texte) => morceauxDuTitre(texte).map(echapperBanc).join('<wbr>');

// La largeur commune des colonnes : le plus long mot des titres, ou la plus
// longue valeur (coupee aux espaces ordinaires seulement).
function largeurCommune(titres, valeurs) {
  const mots = [...titres.flatMap((titre) => morceauxDuTitre(titre).flatMap((morceau) => morceau.split(' '))), ...valeurs.flatMap((valeur) => String(valeur).split(' '))];
  return `${Math.max(1, ...mots.map((mot) => [...mot].length)) + MARGE_LARGEUR_BANC}ch`;
}

const enteteBanc = (titre, largeur, classe = '') => `<th class="${classe}" style="width:${largeur}">${titreCoupable(titre)}</th>`;

function reglagesCompletsDuBanc(reference, essais) {
  const valeurDe = (profil, cle) => (REGLAGES_HORS_POIDS_BANC.includes(cle) ? profil[cle] : profil.poids[cle]);
  const cles = ['niveau', 'temps', ...CLES_REGLAGES_IA.filter((cle) => REGLAGES_HORS_POIDS_BANC.includes(cle) || [reference, ...essais].some((profil) => profil.poids[cle] !== undefined))];
  const texte = (valeur) => (valeur === undefined ? '—' : String(valeur).replace('.', ','));
  const profils = [reference, ...essais];
  const titres = [`Référence : ${reference.nom}`, ...essais.map((essai, rang) => `${rang + 1}. ${essai.nom}`)];
  const largeur = largeurCommune(titres, cles.flatMap((cle) => profils.map((profil) => texte(valeurDe(profil, cle)))));
  // Groupe apres groupe, sous le nom de chacun (saab, 2026-10-16, interface/groupes-ia.js).
  const debuts = groupesQuiCommencent(cles, groupeDuReglage);
  const lignes = cles.map((cle, rang) => {
    const deLaReference = valeurDe(reference, cle);
    const cellules = essais.map((essai) => {
      const valeur = valeurDe(essai, cle);
      return `<td class="${valeur !== deLaReference ? 'banc-change' : ''}">${texte(valeur)}</td>`;
    });
    const titre = debuts[rang] ? htmlDuTitreDeGroupe(debuts[rang], 2 + essais.length) : '';
    return `${titre}<tr><th${styleDuGroupe(groupeDuReglage(cle))}>${echapperBanc(LIBELLES_RECHERCHE_BANC[cle] ?? LIBELLES_REGLAGES_IA[cle] ?? cle)}</th><td>${texte(deLaReference)}</td>${cellules.join('')}</tr>`;
  });
  return `<table class="banc-tableau banc-reglages-complets"><tr><th>Réglage</th>${titres.map((titre, rang) => enteteBanc(titre, largeur, rang === 0 ? 'banc-reference' : '')).join('')}</tr>${lignes.join('')}</table>`;
}

function resumeHtmlDuBanc(essais, resume, parametres) {
  const parEssai = parametres.ouvertures * (parametres.revanche ? 2 : 1);
  const titres = [`Gagnées (sur ${parEssai})`, 'en Noir', 'en Blanc', 'Nulles', 'Tours', "Temps de l'essai"];
  const valeurs = resume.map((r) => [`${r.gagnees}${INSECABLE}/${INSECABLE}${r.jouees}`, r.enNoir, r.enBlanc, r.nulles, Math.round(r.tours), `${nombreBanc(r.secondes)}${INSECABLE}s`]);
  const largeur = largeurCommune(titres, valeurs.flat());
  const lignes = essais.map((essai, rang) => {
    const r = resume[rang];
    // Nulles enlevees (saab, 2026-10-17 : « mettre l'essai en vert si le nb de gagnant est >
    // à la réf qd on enlève les Nulles ») : vert s'il gagne plus que la reference, orange moins.
    const decidees = r.jouees - r.nulles;
    const classe = decidees === 0 ? '' : r.gagnees * 2 > decidees ? 'banc-mieux' : r.gagnees * 2 < decidees ? 'banc-moins' : '';
    const [gagnees, ...autres] = valeurs[rang];
    return `<tr class="${classe}"><td>${rang + 1}. ${echapperBanc(essai.nom)}</td><td><b>${gagnees}</b></td>${autres.map((valeur) => `<td>${valeur}</td>`).join('')}</tr>`;
  });
  return `<table class="banc-tableau"><tr><th>Essai</th>${titres.map((titre) => enteteBanc(titre, largeur)).join('')}</tr>${lignes.join('')}</table>`;
}

// La couleur du resultat d'une partie, vu de l'essai (saab, 2026-10-27 : « comme les parties 'essai' gagnées
// sont en vert, il faudrait mettre les perdues en rouge et nulles en bleu ») : ici et dans le fichier des
// parties (interface/banc-essais-revoir.js, gagnantDeLaPartieHtml). L'issue d'un jeu des ceintures des IA
// (interface/banc-essais-ceintures-page.js ; saab, 2026-11-05 : « le fichier exporté n'a pas les couleurs ») :
// comme une partie gagnee ou perdue par l'essai. Une fin d'un autre genre : sans couleur.
const ISSUES_DES_CEINTURES_BANC = { '✓ réussi': 'banc-essai', '✗ raté': 'banc-perdue', '= nulle': 'banc-nulle' };
function classeDuResultatBanc(fin, essaiNoir) {
  if (fin === 'noir' || fin === 'blanc') return (fin === 'noir') === essaiNoir ? 'banc-essai' : 'banc-perdue';
  return ISSUES_DES_CEINTURES_BANC[fin] ?? (fin.startsWith('nulle') ? 'banc-nulle' : '');
}

function partiesHtmlDuBanc(essais, parties) {
  const triees = [...parties].sort((a, b) => a.numero - b.numero);
  const essaiNoir = (p) => !p.referenceNoir;
  const gagnee = (p) => (p.fin === 'noir' && essaiNoir(p)) || (p.fin === 'blanc' && !essaiNoir(p));
  const gagnant = (p) => (p.fin.startsWith('nulle') ? p.fin : gagnee(p) ? `essai (${essaiNoir(p) ? 'Noir' : 'Blanc'})` : `référence (${essaiNoir(p) ? 'Blanc' : 'Noir'})`);
  const titres = ['Ouverture', "L'essai joue", 'Gagnant', 'Score', 'Tours'];
  const largeur = largeurCommune(titres, triees.flatMap((p) => [p.ouverture, essaiNoir(p) ? 'Noir' : 'Blanc', gagnant(p), p.score, p.tours]));
  const lignes = triees.map((p) => {
    const classe = classeDuResultatBanc(p.fin, essaiNoir(p));
    const texteGagnant = classe ? `<b class="${classe}">${echapperBanc(gagnant(p))}</b>` : echapperBanc(gagnant(p));
    const coups = p.coups
      .map((coup, i) => {
        const parLaReference = (i % 2 === 0) === p.referenceNoir;
        const livre = p.livre[i] ? `<span class="${parLaReference ? 'banc-livre-actif' : 'banc-livre'}">${coup}</span>` : coup;
        // Un coup qui redonne une position deja vue (saab, 2026-10-15) : en bleu, son Occ en exposant.
        const occ = p.occurrences?.[i] ?? 1;
        const texte = occ > 1 ? `<span class="banc-occ">${coup}<sup>${occ}</sup></span>` : livre;
        return i % 2 === 0 ? `<span class="banc-tour">${i / 2 + 1}.</span>${texte}` : texte;
      })
      .join(' ');
    // L'essai en Blanc : la ligne en blanc ; en Noir : en gris (saab, 2026-10-18). Touchee, elle
    // se regarde sur le petit plateau (interface/banc-essais-regarder.js).
    return `<tr class="${essaiNoir(p) ? 'banc-essai-noir' : 'banc-essai-blanc'}" data-partie-banc="${p.numero}"><td>${p.numero}</td><td>${p.essai + 1}. ${echapperBanc(essais[p.essai].nom)}</td><td>${p.variante ? `${echapperBanc(p.variante)}, ` : ''}${p.ouverture}</td><td>${essaiNoir(p) ? 'Noir' : 'Blanc'}</td><td>${texteGagnant}</td><td>${p.score}</td><td>${p.tours}</td><td class="banc-coups">${coups}</td></tr>`;
  });
  return `<table class="banc-tableau"><tr><th>N°</th><th>Essai</th>${titres.map((titre) => enteteBanc(titre, largeur)).join('')}<th>Séquence</th></tr>${lignes.join('')}</table>`;
}

// Le hasard des machines (moteur/hasard.js), quand il y en a : une phrase de plus dans la note.
const noteDuHasardDuBanc = ({ margeHasard }) => (margeHasard > 0 ? ` Hasard : chaque profil essayé peut jouer un coup jusqu'à ${margeHasard} % d'une bille de moins que son meilleur ; la référence, jamais (le repère).` : '');

// Le contenu : { reference, essais, parties, resume, parametres, recoltes ({
// entrees } ; null : pas de recolte ; interface/banc-essais-page-puzzles.js,
// recolteHtml) }.
function contenuDuBanc({ reference, essais, parties, resume, parametres, recoltes = null }) {
  const { ouvertures, revanche, hasard, livre } = parametres;
  const livreDeLaReference = livre
    ? `La référence se sert du livre (ses ${hasard} premiers coups au hasard parmi ceux du livre)`
    : `La référence <b>sans le livre</b> (seulement ses ${hasard} premiers coups au hasard parmi ceux du livre, pour varier les ouvertures)`;
  const variantes = parametres.variantes?.length ? parametres.variantes.map((variante) => variante.nom).join(', ') : 'Marguerite belge';
  return `<p class="note-reglages">KAI++ (niveau et réflexion de chacun dans les réglages complets), ${echapperBanc(variantes)}, ${ouvertures} ouvertures${revanche ? ' × revanche' : ''}. ${livreDeLaReference}, ${parametres.livreEssai ? "l'essai aussi (ses coups du livre)" : "l'essai jamais"}.${noteDuHasardDuBanc(parametres)}</p>
<h3>Les réglages complets (en orange : ce qui diffère de la référence)</h3>${reglagesCompletsDuBanc(reference, essais)}
<h3>Résumé</h3>${resumeHtmlDuBanc(essais, resume, parametres)}
<h3>Les parties</h3><p class="note-reglages">L'essai en Blanc : la ligne en blanc ; en Noir : en gris. Dans KAAH, toucher une partie la montre sur le petit plateau et dans le Graphique (orange : regardée ; violet : déjà vue). Un coup du livre en <span class="banc-livre-actif">orange</span> quand la référence le joue, en <span class="banc-livre">vert</span> quand l'essai le joue sans le livre ; en <span class="banc-occ">bleu</span> un coup qui redonne une position déjà vue, avec son Occ (le nombre de fois qu'elle est venue ; ${SEUIL_NULLE_PAR_DEFAUT} : nulle).</p>${partiesHtmlDuBanc(essais, parties)}${recoltes ? recolteHtml(recoltes.entrees, parametres.recolte) : ''}`;
}

// La page exportee, lisible seule (ses couleurs comprises) : `html`, le contenu
// affiche (contenuDuBanc ou contenuDesPuzzles, interface/banc-essais-page-puzzles.js).
const STYLE_PAGE_BANC = `body { background: #1e1e1e; color: #e4e4e4; font: 13px sans-serif; margin: 12px; }
h1 { font-size: 18px; } h3 { font-size: 15px; margin-top: 18px; } .note-reglages { color: #c4c4c4; }
table { border-collapse: collapse; } th, td { padding: 2px 6px; border-bottom: 1px solid #3a3a3a; text-align: left; vertical-align: top; }
th { color: #9a9a9a; font-weight: normal; vertical-align: bottom; } th.banc-reference { color: #d9b62b; font-weight: bold; } .banc-change { color: #e0832a; font-weight: bold; }
.banc-mieux td:first-child { color: #3fcf7a; } .banc-moins td:first-child { color: #e0832a; } .banc-essai { color: #3fcf7a; } .banc-perdue { color: #e05a5a; } .banc-nulle { color: #4aa8ff; }
.banc-coups { font-family: monospace; font-size: 12px; max-width: 900px; } .banc-tour { color: #7a7a7a; margin-left: 4px; }
.banc-essai-noir td { color: #8c8c8c; } .banc-essai-blanc td { color: #ffffff; }
.banc-ouverture { color: #7a7a7a; } .banc-livre { color: #3fcf7a; } .banc-livre-actif { color: #e0832a; } .banc-occ { color: #5aa0ff; } .banc-occ sup { font-size: 9px; } .banc-rate { color: #e05a5a; } .banc-moins-sur { color: #d9b62b; }
.resultat-reussi { color: #3fbf5a; font-weight: bold; } .resultat-rate { color: #e04848; font-weight: bold; } .resultat-nul { color: #4aa8ff; font-weight: bold; }
.suite-reussie { color: #3fbf5a; } .suite-ratee { color: #e0832a; } .suite-reinitialisee { color: #e04848; font-weight: bold; }
.suite-ceinture, .suite-regression { font-weight: bold; padding: 0 4px; border-radius: 3px; } .suite-ceinture { background: #d9b62b; color: #1e1e1e; } .suite-regression { background: #c62828; color: #fff; }
.ceinture { display: inline-block; width: 26px; height: 10px; border-radius: 3px; border: 1px solid #777; vertical-align: middle; } .nom-ceinture { display: inline-block; vertical-align: middle; line-height: 1.1; } .dan-ceinture { font-size: 11px; color: #bbb; }
.ceinture-noire { position: relative; } .ceinture-noire::after { content: ''; position: absolute; right: 2px; top: 1px; bottom: 1px; width: calc(var(--barrettes) * 4px); background: repeating-linear-gradient(90deg, #d9b62b 0 2px, transparent 2px 4px); }
.ceinture-dan-1 { --barrettes: 1; } .ceinture-dan-2 { --barrettes: 2; } .ceinture-dan-3 { --barrettes: 3; } .ceinture-dan-4 { --barrettes: 4; } .ceinture-dan-5 { --barrettes: 5; }
.ceinture.ceinture-blanche-rouge { background: repeating-linear-gradient(90deg, #f2f2f2 0 5px, #d22f2f 5px 10px) !important; }`;

// `donnees` : le bloc des parties, pour les revoir (moteur/banc-fichiers.js), ou ''.
function pageDuBanc(html, titre, donnees = '') {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${echapperBanc(titre)}</title><style>${STYLE_PAGE_BANC}</style></head><body><h1>${echapperBanc(titre)}</h1>${html}${donnees}</body></html>`;
}
