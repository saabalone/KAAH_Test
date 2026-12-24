// Le Banc d'essais, les CEINTURES DES IA : le deroulement — quels jeux, dans quel ordre,
// jusqu'ou (les jeux eux-memes : interface/banc-essais-ceintures.js). Deux facons :
//   - le PASSAGE (saab, 2026-10-11 : « on part de Blanche et on vise la suivante, dès
//     qu'on régresse le test s'arrête et sa plus haute ceinture est attribuée à l'IA ») :
//     le parcours d'un joueur, confirmations comprises ;
//   - TOUT TESTER (« tester la ceinture inférieure aussi si elle a raté la visée ... tout
//     tester depuis le haut jusqu'au bas, et on verra bien s'il n'y a pas de résultats
//     étranges ») : la serie de chaque grade, a part, du plus haut jusqu'a la blanche.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : parcoursNeuf, viserCeinture,
// apresUnResultat, tirerPropositions (moteur/entrainement-serie.js), prochainJeuDuParcours,
// suiteDuPassage, parcoursPourTester, issueDeLaSerieTestee (moteur/entrainement-ia.js),
// SANS_CEINTURE, CEINTURE_BLANCHE, hasardDeLEssai (moteur/entrainement-serie.js), FORME_ABALONE, FORME_GRAND_ABALONE (moteur/plateau.js),
// avecLePlateauDeLEntrainement (interface/profils-entrainement.js), typesDuJeu (moteur/entrainement.js), KAA_PZL_SOLUTIONS
// (donnees/kaa-puzzles-solutions.js), reglesDeSerieDuGrade, nomsProposablesDuGrade,
// nombreDeJeuxProposes (moteur/entrainement-lecture.js), reglagesDeLEntrainement
// (interface/profils-entrainement.js), jouerLaVarianteDuPassage, jouerLePuzzleDuPassage,
// JEUX_MAX_DU_PASSAGE, marqueDuResultatDuPassage (interface/banc-essais-ceintures.js) viennent de fichiers charges avant.

const nomDuPlateauDuPassage = (candidat) => (candidat.kaiga ? FORME_GRAND_ABALONE : FORME_ABALONE).nom;

// Le jeu lui-meme : KAI++ ou, au Grand Abalone, KAIGA (interface/banc-essais-ceintures-kaiga.js). `hasard` : celui de la machine de
// KAIGA pour cet essai ; KAI++ varie ses debuts avec son livre.
// `reprise` : { depart, garder } (une partie coupee par l'export d'un banc repris).
function jouerLeJeuDuPassage(sorte, jeu, position, candidat, reglages, base, hasard, machine, controle, suivi, reprise) {
  const grade = reglages.ceintures[jeu.ceinture];
  if (sorte === 'pzl') return (candidat.kaiga ? jouerLePuzzleKaigaDuPassage : jouerLePuzzleDuPassage)(jeu, position, candidat, reglages.options, machine, controle, suivi, reprise);
  if (candidat.kaiga) return jouerLaVarianteKaigaDuPassage(jeu, position, candidat, grade, hasard, machine, controle, suivi, reprise);
  return jouerLaVarianteDuPassage(jeu, position, candidat, grade, base, machine, controle, suivi, reprise);
}

// La cle d'un jeu dans le carnet des parties en cours (moteur/banc-reprise.js, pointsDeReprise) : apres une reprise, le passage
// propose le meme jeu (memes tirages), qui retrouve ainsi sa partie.
const cleDuJeuDuPassage = (jeu) => `${jeu.ceinture}|${jeu.nom}|${jeu.sens}`;

// Ce qui joue les jeux d'une IA dans `sorte` : `jeux` = { variantes, puzzles, base (le
// livre d'ouvertures) }. Renvoie jouerLeSuivant(parcours) : le jeu que l'IA choisit
// (moteur/entrainement-ia.js), joue, et son resultat range dans le parcours — { etapes :
// [{ ligne ({ ceinture, nom, sens, reussi, issue, evenement, numero (sa partie) }), apres (le
// parcours) }] }, 'aucun' (plus de jeu propose), ou null (arrete).
//
// `renfort` (facultatif, interface/banc-essais.js) : { machine(), suivi(texte), finir() } — avec
// lui, l'aller et la revanche d'un meme jeu se jouent en meme temps (saab, 2026-10-23 : « il ne
// fait qu'une partie à la fois ? C'est long ») : deux etapes, rangees dans l'ordre ; la revanche
// ne compte que si elle compte encore apres l'aller (sinon elle est oubliee).
// `tiragesDeDepart` : les jeux proposes par grade d'un banc repris ([[grade, noms]], interface/banc-essais-ceintures-page.js) :
// les memes qu'avant l'export, dans le meme ordre. La fonction rendue donne les siens par `tirages()`.
// `points` : le carnet des parties en cours de ce passage ({ de(cle), oublier(cle) }, moteur/banc-reprise.js), ou null.
function joueurDesCeintures(candidat, sorte, jeux, kai, controle, suivi, renfort = null, tiragesDeDepart = [], points = null) {
  // Celles du plateau du banc, quelle que soit la partie d'Entrainement en cours.
  const reglages = avecLePlateauDeLEntrainement(nomDuPlateauDuPassage(candidat), reglagesDeLEntrainement);
  const tous = sorte === 'variantes' ? jeux.variantes : jeux.puzzles;
  const typesDe = (nom) => typesDuJeu(sorte, tous.find((jeu) => jeu.nom === nom) ?? { nom });
  const tirages = new Map(tiragesDeDepart);
  // Ce qu'un grade propose sur cet appareil (moteur/entrainement-lecture.js).
  const proposablesDe = (grade) => nomsProposablesDuGrade(reglages, grade, sorte, tous, KAA_PZL_SOLUTIONS);
  const propositions = (grade) => {
    if (!tirages.has(grade)) {
      const { imposes = [], quotas = {} } = reglages.ceintures[grade][sorte] ?? {};
      tirages.set(grade, tirerPropositions(proposablesDe(grade), { imposes, quotas, typesDe }, nombreDeJeuxProposes(reglages, grade, sorte)));
    }
    return tirages.get(grade);
  };
  // `echecSurUnJeu` : le passage d'une IA s'arrete, elle ne rejoue pas sans fin (moteur/entrainement-serie.js, reinitialiser).
  const reglesDu = (parcours) => ({ ...reglesDeSerieDuGrade(reglages, parcours.cible ?? parcours.ceinture, sorte, typesDe, proposablesDe), echecSurUnJeu: true });
  // Un jeu sur `machine`, suivi par `suiviDuJeu` : son resultat, et le numero de sa partie
  // (interface/banc-essais-ceintures-page.js) ; null : arrete.
  async function jouerUnJeu(jeu, hasard, machine, suiviDuJeu) {
    const position = tous.find((autre) => autre.nom === jeu.nom);
    const joue = await jouerLeJeuDuPassage(sorte, jeu, position, candidat, reglages, jeux.base ?? null, hasard, machine, controle, suiviDuJeu, points?.de(cleDuJeuDuPassage(jeu)) ?? {});
    // Fini avant l'autre sens (le renfort : les deux se rangent ensemble) : sa ligne le dit et son temps
    // s'arrete (saab, 2026-11-05 : « elle est en mini plateau à -4-6 tr 87 mais le temps tourne tjs »).
    if (joue) suiviDuJeu({ etape: `jeu fini, ${marqueDuResultatDuPassage(joue.reussi)} ${joue.issue} ; attend l'autre sens` });
    return joue && { ...joue, numero: suiviDuJeu.numero?.() };
  }
  // Le resultat d'un jeu range dans `parcours` : { ligne, apres }.
  function ranger(parcours, jeu, joue) {
    const { parcours: apres, evenement } = apresUnResultat(parcours, jeu.ceinture, jeu.nom, jeu.sens, joue.reussi, reglesDu(parcours));
    // Un jeu remis a zero : un autre jeu propose d'abord, comme le ferait un joueur.
    if (evenement === 'jeu reinitialise') tirages.set(jeu.ceinture, [...propositions(jeu.ceinture).filter((nom) => nom !== jeu.nom), jeu.nom]);
    return { ligne: { ...jeu, reussi: joue.reussi, issue: joue.issue, evenement, numero: joue.numero }, apres };
  }
  // La revanche de `jeu` (un aller), si elle reste a jouer et si la serie en demande une.
  function revancheAJouer(parcours, jeu, regles) {
    if (sensSeulEnCours(parcours, jeu.ceinture, regles)) return null;
    const enConfirmation = parcours.aConfirmer;
    const avecRevanche = enConfirmation ? regles.revancheDeConfirmation ?? regles.revanche : regles.revanche;
    const siens = enConfirmation ? parcours.enConfirmation?.[`${jeu.ceinture}|${jeu.nom}`] : parcours.enCours?.[jeu.nom];
    return avecRevanche && jeu.sens === 'aller' && !siens?.revanche ? { ...jeu, sens: 'revanche' } : null;
  }
  async function jouerLeSuivant(parcours) {
    const regles = reglesDu(parcours);
    const jeu = prochainJeuDuParcours(parcours, propositions, regles);
    if (!jeu) return 'aucun';
    const hasard = hasardDeLEssai(parcours, jeu.nom, reglages.serie);
    const revanche = renfort ? revancheAJouer(parcours, jeu, regles) : null;
    if (!revanche) {
      const joue = await jouerUnJeu(jeu, hasard, kai, suivi);
      if (joue) points?.oublier(cleDuJeuDuPassage(jeu));
      return joue && { etapes: [ranger(parcours, jeu, joue)] };
    }
    const [aller, retour] = await Promise.all([jouerUnJeu(jeu, hasard, kai, suivi), jouerUnJeu(revanche, hasard, renfort.machine(), renfort.suivi(`${candidat.nom} — revanche`))]);
    renfort.finir();
    if (aller === null || retour === null) return null;
    // Rangees ensemble : un sens fini avant l'arret garde son point (il se rejoue depuis son dernier coup).
    points?.oublier(cleDuJeuDuPassage(jeu));
    points?.oublier(cleDuJeuDuPassage(revanche));
    const premiere = ranger(parcours, jeu, aller);
    const seconde = ranger(premiere.apres, revanche, retour);
    return { etapes: seconde.ligne.evenement === 'refuse' ? [premiere] : [premiere, seconde] };
  }
  jouerLeSuivant.tirages = () => [...tirages];
  return jouerLeSuivant;
}

// Le passage d'une IA dans `sorte` : de la blanche jusqu'a sa premiere regression.
// `cibleDeDepart` (saab : « au lieu de commencer par Blanche on commence par Noire 1 dan,
// comme ça elle devra confirmer jusqu'à Blanche ») : la ceinture visee d'abord, les
// ceintures sautees etant a confirmer ; null : la suivante. `surJeu({ ceinture, journal })`
// apres chaque jeu. Renvoie { ceinture (la plus haute), raison, journal }.
// Visee d'abord, un echec avant toute ceinture REDESCEND d'un cran (saab, 2026-10-23 : « s'il
// échoue qq part il redescendra pour faire les manquantes ») en gardant ses jeux reussis — ce qui
// est reussi au-dessus vaut en dessous (moteur/entrainement-serie.js) ; la premiere ceinture
// obtenue ainsi est la sienne.
// Pour reprendre un banc exporte (moteur/banc-reprise.js) : `surJeu` recoit aussi { parcours, redescendu, tirages } — de quoi
// repartir apres ce jeu —, et `depart` (ce meme objet, ou null) fait repartir de la ; `points` : joueurDesCeintures.
async function passerLesCeintures(candidat, sorte, jeux, kai, controle, suivi, surJeuDuBanc, cibleDeDepart = null, renfort = null, depart = null, points = null) {
  const jouerLeSuivant = joueurDesCeintures(candidat, sorte, jeux, kai, controle, suivi, renfort, depart?.tirages, points);
  let parcours = depart?.parcours ?? (cibleDeDepart === null ? parcoursNeuf() : viserCeinture(parcoursNeuf(), cibleDeDepart));
  const journal = [...(depart?.journal ?? [])];
  let redescendu = depart?.redescendu ?? false;
  const surJeu = (etat) => surJeuDuBanc({ ...etat, parcours, redescendu, tirages: jouerLeSuivant.tirages() });
  while (journal.length < JEUX_MAX_DU_PASSAGE) {
    const joue = await jouerLeSuivant(parcours);
    if (joue === null) return { ceinture: parcours.ceinture, raison: 'arrêté', journal };
    if (joue === 'aucun') return { ceinture: parcours.ceinture, raison: 'plus de jeu proposé', journal };
    for (const { ligne, apres } of joue.etapes) {
      journal.push(ligne);
      const suite = suiteDuPassage(ligne.evenement, parcours, apres);
      if (suite.fini && ligne.evenement === 'echec' && cibleDeDepart !== null && parcours.ceinture === SANS_CEINTURE && parcours.cible > CEINTURE_BLANCHE) {
        parcours = viserCeinture({ ...parcoursNeuf(), gagnes: apres.gagnes }, parcours.cible - 1);
        redescendu = true;
        surJeu({ ceinture: parcours.ceinture, journal });
        break; // l'autre etape (la revanche) comptait pour la ceinture ratee
      }
      parcours = apres;
      surJeu({ ceinture: parcours.ceinture, journal });
      if (suite.fini) return { ceinture: suite.ceinture, raison: suite.raison, journal };
      if (redescendu && ligne.evenement === 'ceinture') return { ceinture: parcours.ceinture, raison: 'obtenue en redescendant', journal };
    }
  }
  return { ceinture: parcours.ceinture, raison: 'trop de jeux', journal };
}

// Tout tester : la serie de chaque grade, de `gradeLePlusHaut` jusqu'a la blanche, que
// celle du dessus soit reussie ou ratee. `surJeu({ ceinture, journal, grades })` apres
// chaque jeu. Renvoie { ceinture (la plus haute reussie, SANS_CEINTURE sinon), raison,
// journal, grades ([{ grade, issue : 'réussie' | 'ratée' | 'pas de jeu' }]) }.
// `gradeLePlusBas` : pour ne tester qu'une partie des grades (plusieurs calculs a la fois).
// Pour reprendre un banc exporte, comme passerLesCeintures : `surJeu` recoit aussi { grade (en cours), parcours, gradesFinis,
// tirages }, et
// `depart` (cet objet, ou null) fait repartir de la.
async function testerLesCeintures(candidat, sorte, jeux, kai, controle, suivi, surJeuDuBanc, gradeLePlusHaut, gradeLePlusBas = 0, renfort = null, depart = null, points = null) {
  const jouerLeSuivant = joueurDesCeintures(candidat, sorte, jeux, kai, controle, suivi, renfort, depart?.tirages, points);
  const journal = [...(depart?.journal ?? [])];
  const grades = [...(depart?.gradesFinis ?? [])];
  const plusHaute = () => Math.max(SANS_CEINTURE, ...grades.filter(({ issue }) => issue === 'réussie').map(({ grade }) => grade));
  let parcours = null;
  let gradeEnCours = null;
  // `grades` montre aussi celui en cours ; une reprise ne garde que les finis.
  const surJeu = (etat) => surJeuDuBanc({ ...etat, grade: gradeEnCours, parcours, gradesFinis: [...grades], tirages: jouerLeSuivant.tirages() });
  for (let grade = depart?.grade ?? gradeLePlusHaut; grade >= gradeLePlusBas; grade--) {
    gradeEnCours = grade;
    parcours = (depart && grade === depart.grade ? depart.parcours : null) ?? parcoursPourTester(grade);
    let issue = null;
    for (let joues = 0; issue === null && joues < JEUX_MAX_DU_PASSAGE; joues++) {
      const joue = await jouerLeSuivant(parcours);
      if (joue === null) return { ceinture: plusHaute(), raison: 'arrêté', journal, grades };
      if (joue === 'aucun') issue = 'pas de jeu';
      else {
        for (const { ligne, apres } of joue.etapes) {
          journal.push(ligne);
          parcours = apres;
          issue = issueDeLaSerieTestee(ligne.evenement);
          surJeu({ ceinture: plusHaute(), journal, grades: [...grades, { grade, issue: issue ?? 'en cours' }] });
          if (issue !== null) break;
        }
      }
    }
    grades.push({ grade, issue: issue ?? 'trop de jeux' });
    // Ce grade fini : une reprise part du suivant.
    gradeEnCours = grade - 1;
    parcours = null;
    surJeu({ ceinture: plusHaute(), journal, grades });
  }
  return { ceinture: plusHaute(), raison: 'tout testé', journal, grades };
}
