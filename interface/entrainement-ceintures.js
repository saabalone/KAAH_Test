// Le TABLEAU DES CEINTURES de la boite Entrainement / Ceinture (phase 36) et, sous la
// ceinture ouverte, les jeux proposes (saab, 2026-10-10 : « dès que je clic visée ça
// m'affiche pour choisir un des Variante/PZL proposés » ; « clic sur le choix,
// affichage image, clic pour valider »). Ne fait que construire le HTML : la boite
// (interface/entrainement.js) decide de tout.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : CEINTURES (moteur/entrainement.js),
// victoiresDeLaSerie, victoiresAttendues, jeuxChoisissables (moteur/entrainement-serie.js),
// libelleDesPendules, libelleDesPendulesDuPuzzle (moteur/entrainement-reglages.js),
// entrainementAuGrandAbalone (interface/profils-entrainement.js), nomDuRangKaiga (interface/niveaux-kaiga.js),
// objectifDeLaCeinture (interface/objectifs-ceintures.js) viennent de fichiers charges avant.

const LIBELLES_DES_SENS = {
  variantes: { aller: 'Noir', revanche: 'Blanc' },
  // En PZL, la couleur depend du puzzle : l'aller attaque avec le camp gagnant, la revanche defend (moteur/entrainement.js, campDansLePuzzle).
  pzl: { aller: 'Attaque', revanche: 'Défense' },
};
// Une ceinture a un seul sens (moteur/entrainement-serie.js, sensSeul).
const SENS_SEULS = {
  variantes: { aller: 'en Noir seulement', revanche: 'en Blanc seulement' },
  pzl: { aller: 'en attaque seulement' },
};
const LES_DEUX_SENS = { variantes: 'Noir puis Blanc', pzl: 'Attaque puis Défense' };
const echapperCeinture = (texte) => String(texte).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

// La pastille d'un grade (styles.css) : la ceinture noire et ses barrettes de Dan,
// la blanche et rouge a rayures, la rouge.
function classesDeLaCeinture(ceinture) {
  return ceinture.motif ? `ceinture ceinture-${ceinture.motif} ceinture-dan-${ceinture.dan}` : 'ceinture';
}

// « Noire » puis « 1er Dan » en dessous (saab, 2026-10-10 : « mettre les Dan en 2ème
// ligne, ça fait gagner de la largeur »).
function nomDeLaCeinture(ceinture) {
  const [couleur, dan] = ceinture.nom.split(', ');
  return `<span class="${classesDeLaCeinture(ceinture)}" style="background:${ceinture.couleur}"></span> <span class="nom-ceinture">${couleur}${dan ? `<br><span class="dan-ceinture">${dan}</span>` : ''}</span>`;
}

// Ce que demande un grade : la machine et les pendules (Variantes), ou les PZL.
function descriptionDuGrade(reglages, grade, sorte, nombreDeJeux) {
  const siens = reglages.ceintures[grade];
  if (sorte === 'variantes') {
    const details = [siens.handicap ? `handicap ${siens.handicap}` : '', siens.jeuxParSerie ? `série sur ${siens.jeuxParSerie} variantes` : ''].filter(Boolean).join(', ');
    const force = entrainementAuGrandAbalone() ? `KAIGA niveau ${nomDuRangKaiga(siens.niveau)}` : `KAI++ niveau ${siens.niveau}${siens.ia.elagage ? `, élagage ${siens.ia.elagage}` : ''}`;
    const machine = `${force}${siens.ia.hasard ? `, hasard ${siens.ia.hasard} %` : ''}`;
    return `${machine}${details ? ` · ${details}` : ''}<br><span class="note-reglages">${libelleDesPendules(reglages, grade)}</span>`;
  }
  const pzl = [libelleDesPendulesDuPuzzle(reglages, grade), siens.pzlAttaqueSeule ? 'attaque seulement' : '', siens.annuler ? '' : 'sans Annuler'].filter(Boolean).join(' · ');
  return `${nombreDeJeux} PZL${pzl ? `<br><span class="note-reglages">${pzl}</span>` : ''}`;
}

// La case d'etat d'un grade en mode Ceinture : obtenue, confirmee, a confirmer, visee
// (ou en est la serie), ou Viser.
function etatEnModeCeinture(parcours, grade, regles, aConfirmer) {
  // Le grade acquis peut etre a reconfirmer (une pause trop longue) : avant « obtenue ».
  if (parcours.aConfirmer && parcours.confirmees.includes(grade)) return '✓ confirmée';
  if (!aConfirmer.includes(grade)) {
    if (grade <= parcours.ceinture) return '✓ obtenue';
  }
  if (aConfirmer.includes(grade)) return `<button class="bouton-dialogue bouton-visee" type="button" data-ouvrir="${grade}" title="${parcours.aFaireEnConfirmation?.[grade] ? 'Ses jeux imposés pas gagnés à la ceinture visée confirment la série : touchez pour les voir' : 'Une victoire ici confirme la série : touchez pour choisir le jeu'}">À confirmer</button>`;
  if (grade === parcours.cible) {
    if (parcours.aConfirmer) return 'série réussie : confirmez';
    return `<button class="bouton-dialogue bouton-visee" type="button" data-ouvrir="${grade}" title="La ceinture que vous visez : touchez pour choisir un jeu">🎯 visée<br>série : ${victoiresDeLaSerie(parcours, regles)}/${victoiresAttendues(regles)}</button>${parcours.serieRepartie ? `<br><span class="note-reglages">repartie de zéro : ${regles.essaisAvantReinitialisation} essais ratés sur un jeu</span>` : ''}`;
  }
  return `<button class="bouton-dialogue" type="button" data-viser="${grade}" title="Viser cette ceinture (on peut sauter des ceintures, il faudra les confirmer toutes)">Viser</button>`;
}

// `vue` : { mode ('entrainement' ou 'ceinture'), sorte ('variantes' ou 'pzl') }.

// Les jeux d'une ceinture ouverte et leur etat : 'libre', 'reussi' (il reste acquis),
// 'pris' (plus de place dans la serie, moteur/entrainement-serie.js) ; `detail` : ses
// victoires et ses essais rates. En serie, les jeux commences ou reussis restent la
// meme si un nouveau tirage ne les propose plus.
function etatsDesJeux(vue, grade, parcours, regles, proposes, imposes) {
  // Le sens dont on compte les essais rates (moteur/entrainement-serie.js, suiteDUnEssai ; saab, 2026-12-05 : « oui ecris le sens »).
  const sensRate = (siens) => (siens.sensRate ? `${LIBELLES_DES_SENS[vue.sorte][siens.sensRate]} : ` : '');
  const essais = (siens) => (siens?.echecs ? `${sensRate(siens)}raté ${siens.echecs}/${regles.essaisAvantReinitialisation}` : '');
  const libre = (nom, detail = '') => ({ nom, impose: imposes.includes(nom), etat: 'libre', detail });
  if (vue.mode === 'entrainement') return proposes.map((nom) => libre(nom));
  if (parcours.aConfirmer) {
    // Une ceinture a jeux imposes : ceux qui restent a gagner (moteur/entrainement-serie.js).
    const aFaire = parcours.aFaireEnConfirmation?.[grade];
    const confirmes = parcours.jeuxConfirmes?.[grade] ?? [];
    return (aFaire ?? proposes).map((nom) => ({ ...libre(nom, essais(parcours.enConfirmation[`${grade}|${nom}`])), impose: Boolean(aFaire) || imposes.includes(nom), etat: confirmes.includes(nom) ? 'reussi' : 'libre' }));
  }
  const noms = [...new Set([...parcours.valides, ...Object.keys(parcours.enCours), ...proposes])];
  const libres = jeuxChoisissables(parcours, noms, regles);
  return noms.map((nom) => {
    const siens = parcours.enCours[nom];
    const victoires = siens?.victoires ? `${siens.victoires}/${regles.victoiresParJeu}` : '';
    const etat = parcours.valides.includes(nom) ? 'reussi' : libres.includes(nom) ? 'libre' : 'pris';
    return { ...libre(nom, [victoires, essais(siens)].filter(Boolean).join(' · ')), etat };
  });
}

// Les deux sens du jeu choisi (`etat` : le sien ; un jeu reussi se regarde, il ne se
// rejoue plus) : [{ sens, fait, interdit, titre, aJouer }] — `aJouer` : le seul sens qu'on peut jouer
// (saab, 2026-10-22 : « en PZL ... c'est imposé d'être Noir, pour la revanche idem » : en vert, et
// l'image du jeu le lance aussi). `sensSeul` : le seul sens de la ceinture (moteur/entrainement-serie.js ; saab,
// 2026-12-02 : « pour Blanche ne gagner qu'avec Noir par ex. ») — l'autre ne se joue pas en serie ; en confirmation, celui de la
// ceinture a confirmer (« si dans cette ceinture il n'y a qu'un camp à faire c'est donc validé »).
function sensDuJeuChoisi(vue, grade, parcours, choisi, etat, sensSeul = null) {
  const siens = vue.mode === 'entrainement' ? {} : parcours.aConfirmer ? parcours.enConfirmation[`${grade}|${choisi}`] ?? {} : parcours.enCours[choisi] ?? {};
  const sens = ['aller', 'revanche'].map((sens) => {
    // PZL : Noir d'abord (saab, 2026-10-17 : « le 1er jeu se fait toujours en Noir » — il
    // joue le premier : on cherche soi-meme le 1er bon coup, la machine ne l'a pas montre).
    const attaqueDAbord = vue.mode === 'ceinture' && vue.sorte === 'pzl' && sens === 'revanche' && !siens.aller;
    const autreSensQueLeSien = vue.mode === 'ceinture' && sensSeul !== null && sens !== sensSeul;
    const titre = etat === 'reussi' ? 'Ce jeu est réussi : il reste acquis' : autreSensQueLeSien ? `Cette ceinture se joue ${SENS_SEULS[vue.sorte][sensSeul]}` : attaqueDAbord ? 'D’abord l’attaque : la défense vient ensuite' : '';
    // Un seul sens : chaque victoire est une partie neuve, le sens deja gagne se rejoue.
    return { sens, fait: sensSeul === null && Boolean(siens[sens]), interdit: attaqueDAbord || autreSensQueLeSien || etat !== 'libre', titre };
  });
  const jouables = sens.filter((un) => !un.fait && !un.interdit);
  return sens.map((un) => ({ ...un, aJouer: jouables.length === 1 && jouables[0] === un }));
}

// Ce qu'il faut faire sous une ceinture ouverte.
function consigneDeLaCeinture(vue, grade, parcours, regles) {
  const nom = CEINTURES[grade].nom.toLowerCase();
  const revanche = LES_DEUX_SENS[vue.sorte];
  if (vue.mode === 'entrainement') return `Ceinture ${nom} : touchez un jeu pour le voir, puis lancez Noir ou Blanc${vue.sorte === 'pzl' ? ' (on attaque avec le camp qui doit gagner, sinon on défend)' : ''}.`;
  const aFaire = parcours.aFaireEnConfirmation?.[grade];
  // En confirmation : le seul sens de la ceinture a confirmer, sinon la revanche de confirmation.
  const sensConfirme = regles.sensSeulDe?.(grade) ?? null;
  const commentConfirmer = sensConfirme ? SENS_SEULS[vue.sorte][sensConfirme] : regles.revancheDeConfirmation ? revanche : '';
  if (parcours.aConfirmer && aFaire) return `Confirmation de la ceinture ${nom} : ses jeux imposés que vous n'avez pas gagnés à la ceinture visée, tous (${(parcours.jeuxConfirmes?.[grade] ?? []).length}/${aFaire.length})${commentConfirmer ? `, chacun ${commentConfirmer}` : ''}.`;
  if (parcours.aConfirmer) return `Confirmation de la ceinture ${nom} : un jeu gagné${commentConfirmer ? ` (${commentConfirmer})` : ''}.`;
  const plusieurs = regles.victoiresParJeu > 1;
  const leSens = regles.sensSeul ? SENS_SEULS[vue.sorte][regles.sensSeul] : regles.revanche ? revanche : '';
  const victoires = `${plusieurs ? `${regles.victoiresParJeu} victoires` : 'une victoire'}${leSens ? ` (${plusieurs ? 'chacune ' : ''}${leSens})` : ''}`;
  const jeux = regles.jeuxParSerie > 1 ? `${regles.jeuxParSerie} jeux à réussir, ${victoires} sur chacun` : `un jeu à réussir, ${victoires}`;
  return `Pour la ceinture ${nom} : ${jeux}. Touchez un jeu pour le voir, puis lancez-le.`;
}

// `ligne` : { grade, description, etat, compte, ouverte, propositions (HTML ou '') }.
function ligneDeCeinture({ grade, description, etat, compte, ouverte, propositions }) {
  const rangee = `<tr data-grade="${grade}" class="${ouverte ? 'ceinture-visee' : ''}"><td class="cellule-nom-ceinture">${nomDeLaCeinture(CEINTURES[grade])}</td><td>${description}</td><td>${compte}</td><td>${etat}</td></tr>`;
  return ouverte ? `${rangee}<tr class="ligne-propositions"><td colspan="4">${propositions}</td></tr>` : rangee;
}

// Les jeux proposes sous une ceinture : `jeux` = [{ nom, impose, etat ('libre',
// 'reussi', 'pris'), detail }] ; `choisi` : le jeu touche (son image et ses deux
// sens, `sens` = [{ sens, fait, interdit, titre }]) ; `consigne` : ce qu'il faut faire.
// Au-dessus : ce qu'on apprend a cette ceinture.
function htmlDesPropositions({ sorte, grade, consigne, jeux, choisi, sens }) {
  const objectif = objectifDeLaCeinture(grade, sorte);
  if (jeux.length === 0) return `${objectif}<p class="note-reglages">${consigne}</p><p class="note-reglages">Aucun jeu proposé dans ce grade (Tableau des réglages : ses listes).</p>`;
  const boutons = jeux.map(({ nom, impose, etat, detail }) => {
    const titre = etat === 'reussi' ? 'Réussi : il reste acquis' : etat === 'pris' ? 'Plus de place dans la série : finissez les jeux commencés ou imposés' : 'Voir ce jeu';
    return `<button class="bouton-dialogue bouton-jeu-propose${nom === choisi ? ' bouton-actif' : ''}${etat !== 'libre' ? ' jeu-fait' : ''}" type="button" data-jeu="${echapperCeinture(nom)}" title="${titre}" ${etat === 'pris' ? 'disabled' : ''}>${impose ? '📌 ' : ''}${etat === 'reussi' ? '✓ ' : ''}${echapperCeinture(nom)}${detail ? ` <span class="note-reglages">${detail}</span>` : ''}</button>`;
  });
  // Le seul sens jouable : son bouton en vert, et l'image du jeu le lance aussi (encadree de vert).
  const seul = sens.find((un) => un.aJouer);
  const image = seul
    ? `<svg id="apercu-entrainement" class="apercu-entrainement apercu-cliquable" data-ceinture="${grade}" data-sens="${seul.sens}" data-nom="${echapperCeinture(choisi)}"><title>Toucher : jouer en ${LIBELLES_DES_SENS[sorte][seul.sens]}</title></svg>`
    : '<svg id="apercu-entrainement" class="apercu-entrainement"></svg>';
  // Le nom du jeu regarde, et sa croix : elle ne ferme que le petit plateau, jamais la boite (saab, 2026-12-05 : « si on clic sur
  // fermer pensant fermer le petit plateau ça ferme la boite »).
  // La pastille de la ceinture : sur telephone, sa ligne defile avec les jeux (styles.css).
  const ceinture = CEINTURES[grade];
  const entete = `<div class="entete-jeu-entrainement"><span class="${classesDeLaCeinture(ceinture)}" style="background:${ceinture.couleur}" title="${ceinture.nom}"></span><span class="nom-jeu-entrainement">${echapperCeinture(choisi)}</span><button class="bouton-dialogue bouton-fermer-apercu" type="button" data-fermer-apercu title="Fermer ce petit plateau (la boîte reste ouverte)">✕</button></div>`;
  const lancement = choisi
    ? `<div class="choix-jeu-entrainement">${image}<div class="sens-jeu-entrainement">${entete}${sens
        .map((un) => `<button class="bouton-dialogue${un.fait ? ' jeu-fait' : ''}${un.aJouer ? ' bouton-a-faire' : ''}" type="button" data-ceinture="${grade}" data-sens="${un.sens}" data-nom="${echapperCeinture(choisi)}" ${un.fait || un.interdit ? 'disabled' : ''} ${un.titre ? `title="${un.titre}"` : ''}>${un.fait ? '✓ ' : '▶ '}${LIBELLES_DES_SENS[sorte][un.sens]}</button>`)
        .join('')}</div></div>`
    : '';
  return `${objectif}<p class="consigne-entrainement">${consigne}</p><div class="jeux-proposes" data-liste-de="${sorte}|${grade}">${boutons.join('')}</div>${lancement}`;
}
