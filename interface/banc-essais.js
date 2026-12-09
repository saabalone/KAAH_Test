// La boite du BANC D'ESSAIS, « LabAlone » (le nom trouve par saab, 2026-10-08) (saab, 2026-10-08 : « une petite appli, en une
// option pour ordi, qui permet de programmer ce qu'on veut, comme tu fais, sans
// faire de code ») : les choix (interface/banc-essais-choix.js) lances sur
// plusieurs coeurs a la fois (un KAI++ par coeur, interface/kai-plus.js) ; le
// tableau se remplit au fil des parties (interface/banc-essais-page.js) et
// s'exporte en page. Ordinateur seulement (styles.css, banc-ordinateur). La
// regle des parties : moteur/banc-essais.js. L'etape 2 (saab, 2026-10-08) : les
// PUZZLES, et la RECOLTE de puzzles dans les parties (moteur/banc-puzzles.js,
// interface/banc-essais-puzzles.js), exportee ou ajoutee a My.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : partiesDuBanc,
// resumeDuBanc (moteur/banc-essais.js), nomDuFichierDuBanc (moteur/banc-noms.js),
// creerKaiPlus (interface/kai-plus.js),
// creerChoixDuBanc, nomDeMachineDuBanc (interface/banc-essais-choix.js), jouerUnePartieDuBanc
// (interface/banc-essais-partie.js), creerSuiviDuBanc (interface/banc-essais-
// suivi.js), contenuDuBanc, pageDuBanc (interface/banc-essais-page.js),
// telechargerTexte (interface/fichiers.js), brancherLaRecolteDuBanc (interface/
// banc-essais-puzzles.js), formaterDateKAAWA (interface/
// sauvegarde.js), resumeDesPuzzles,
// entreeDuPuzzleRecolte (moteur/banc-puzzles.js), jouerUnPuzzleDuBanc,
// puzzleDeLaPartie, verifierParLeSolveur (interface/banc-essais-puzzles.js),
// creerSolveur (interface/solveur.js), contenuDesPuzzles
// (interface/banc-essais-page-puzzles.js),
// brancherOutilsDuBanc (interface/banc-essais-outils.js), brancherRevueDesFichiers
// (interface/banc-essais-revoir.js), contenuDuFichierDesParties (interface/banc-essais-revoir.js),
// donneesDuBancEnHtml, nomDuFichierDesParties (moteur/banc-fichiers.js),
// brancherValidationDuProfil (interface/banc-essais-reglage.js), brancherLeRegardDesParties
// (interface/banc-essais-regarder.js), repriseDuBancEnHtml, nomDuBancExporte (moteur/banc-reprise.js), exporterDansLeDossierDuBanc
// (interface/banc-essais-dossier.js), brancherLaRepriseDuBanc
// (interface/banc-essais-reprise.js) viennent de fichiers charges avant celui-ci.


// `elements` : les champs de la boite (index.html, #dialogue-banc-essais) ;
// `obtenirBase()` : le livre d'ouvertures charge (la base de coups) ; `obtenirJeux()` :
// { variantes, puzzles } (les ceintures des IA) ; `ouvrirUnePartie(partie)` : revoir une
// partie d'un fichier exporte (interface/banc-essais-revoir.js) ; `montrerUnePartie(position,
// coups, titre, options)` : une partie de la serie sur le petit plateau et dans le Graphique ;
// `montrerLaReflexion(texte)` : ce que fait la machine de la partie suivie ; `demanderConfirmation(message,
// surConfirmation, texteConfirmer)` : la boite de confirmation de KAAH (interface/confirmation.js, demander).
function demarrerBancEssais(elements, obtenirBase, obtenirJeux, ouvrirUnePartie, montrerUnePartie, montrerLaReflexion, demanderConfirmation) {
  const choix = creerChoixDuBanc(elements, obtenirJeux);
  // La retouche de l essai validee toute seule en fin de serie (interface/banc-essais-reglage.js).
  const validerLaRetouche = brancherValidationDuProfil(elements.validationAuto, choix.reglage);
  let enCours = null; // { arret, pause, reprendre, machines }
  let dernier = null; // le tableau du dernier banc (html), pour l'exporter
  let nomDuDernier = null; // nomDuDernier(date) : le nom de son fichier (sans « .html »)
  let donneesDuDernier = null; // donneesDuDernier() : ses parties, pour les revoir
  let repriseDuDernier = null; // repriseDuDernier() : de quoi le reprendre (moteur/banc-reprise.js) ; pas Mes parties
  // La date de son nom, celle du premier export (saab, 2026-12-09 : « Qd on Reprend et qu'on arrête de nouveau il faut garder la
  // date d'origine ») : un banc repris garde celle de son fichier.
  let dateDuDernier = null;
  let exporte = false; // le dernier banc a ete exporte
  let exporteEnCours = false; // la serie qui tourne a deja ete exportee une fois
  let recolte = { entrees: [], date: '', ajoutee: false }; // les puzzles recoltes
  let serieAffichee = null; // la serie du tableau, pour en regarder une partie
  let suiviActif = null; // les parties en cours (interface/banc-essais-suivi.js)
  const regard = brancherLeRegardDesParties(elements, {
    finie: (numero) => revue.partieARegarder(numero) ?? serieAffichee?.partieARegarder?.(numero),
    enCours: (machine) => suiviActif?.enCours(machine),
  }, montrerUnePartie, montrerLaReflexion);

  const viderLaRecolte = () => (recolte = { entrees: [], date: formaterDateKAAWA(new Date()), ajoutee: false });

  function afficher(html, fait, total, unite) {
    // Exporter se peut des le premier resultat, meme pendant la serie (saab, 2026-10-23 : « comme ce
    // n'est pas terminé, je ne peux pas exporter ») ; un resultat de plus est a exporter de nouveau.
    if (enCours && html !== dernier) exporte = false;
    dernier = html;
    elements.exporter.disabled = false;
    couleursDExporter(Boolean(enCours));
    elements.progres.textContent = `${fait} / ${total} ${unite}${enCours?.arret ? ' (arrêté)' : enCours?.pause ? ' (en pause)' : fait === total ? ' — fini' : ''}`;
    // Un tableau de resultats, reconstruit a chaque partie (jamais le plateau).
    elements.resultats.innerHTML = html;
    regard.marquer();
    rendreCachable();
    elements.dialogue.classList.toggle('banc-a-recolte', recolte.entrees.length > 0);
    elements.ajouterRecolte.disabled = recolte.ajoutee;
  }

  // Les couleurs des boutons (saab, 2026-10-08) : Lancer en vert quand il attend
  // qu'on le touche ; en orange ce qui est actif (la serie qui tourne, la pause,
  // l'arret demande). Une serie finie (2026-10-14 : « quand le test est fini passer
  // Exporter en vert et griser Lancer ; garder Exporter en orange quand il a été
  // exporté, sinon on ne sait pas si on l'a fait ») : Exporter vert et Lancer gris
  // tant qu'elle n'est pas exportee, puis Exporter orange et Lancer de nouveau vert.
  function boutonsPendant(lance) {
    couleursDExporter(lance);
    elements.lancer.classList.toggle('bouton-actif', lance);
    elements.pause.disabled = !lance;
    elements.pause.textContent = 'Pause';
    elements.pause.classList.remove('bouton-actif');
    elements.arreter.disabled = !lance;
    elements.arreter.classList.remove('bouton-actif');
    elements.exporter.disabled = dernier === null;
    rendreCachable();
  }

  // Pendant la serie, Exporter repasse au vert des qu'un resultat s'ajoute apres un export (saab,
  // 2026-11-05 : « si des parties s'ajoutent il faudrait qu'il passe en vert pour indiquer qu'on avait
  // pas exporté toutes les parties ») ; jamais exportee, elle attend sa fin pour le vert, comme avant.
  function couleursDExporter(lance) {
    const resteAExporter = dernier !== null && !exporte && (!lance || exporteEnCours);
    elements.lancer.classList.toggle('bouton-attend', !lance && !resteAExporter);
    elements.lancer.classList.toggle('bouton-grise', !lance && resteAExporter);
    elements.exporter.classList.toggle('bouton-a-faire', resteAExporter);
    elements.exporter.classList.toggle('deja-exporte', dernier !== null && exporte);
  }

  // Cacher les resultats se peut des qu'il y a quelque chose a cacher : le tableau d'une
  // serie (meme en cours : saab, 2026-10-15, il cachait Regler l'essai) ou un fichier revu.
  const rendreCachable = () => (elements.cacherResultats.disabled = elements.resultats.innerHTML === '');

  // Cacher les resultats (saab, 2026-10-08 : « si on veut faire une nouvelle
  // recherche, la fenetre du haut est trop petite ») : les choix reprennent toute
  // la hauteur ; le tableau reste (Exporter) et revient au prochain Lancer.
  function cacherLesResultats(cacher) {
    elements.dialogue.classList.toggle('banc-resultats-caches', cacher);
    elements.cacherResultats.textContent = cacher ? 'Montrer les résultats' : 'Cacher les résultats';
  }

  // La serie choisie dans la boite (des profils contre la reference), ou null.
  function serieDesChoix() {
    const essais = choix.essais();
    if (essais.length === 0) return window.alert('Cochez au moins un profil à essayer.') ?? null;
    const parametres = choix.parametres();
    if (parametres.mode === 'ceintures') return outils.serieDesCeintures(essais);
    if (parametres.mode === 'parties' && parametres.variantes.length === 0) return window.alert('Cochez au moins une variante (Les parties).') ?? null;
    const banc = { base: obtenirBase, controle: () => enCours, viderLaRecolte };
    // Au Grand Abalone (interface/banc-essais-kaiga.js) : des parties de KAIGA, seulement.
    if (parametres.grandAbalone) return parametres.mode === 'puzzles' ? serieDePuzzlesKaigaDuBanc(essais, choix.reference(), parametres, banc, choix.puzzles()) : serieDePartiesKaigaDuBanc(essais, choix.reference(), parametres, banc);
    return parametres.mode === 'puzzles' ? serieDePuzzlesDuBanc(essais, choix.reference(), parametres, banc, choix.puzzles()) : serieDePartiesDuBanc(essais, choix.reference(), parametres, banc);
  }

  // `serieDonnee`, `machines` : une serie deja prete et son nombre de machines (Mes parties).
  async function lancer(serieDonnee = null, machines = null) {
    if (enCours) return; // deja lancee : le bouton orange le dit
    // Lancer est gris : les resultats affiches ne sont pas exportes, une serie les remplace.
    if (dernier !== null && !exporte && !window.confirm('Les résultats affichés ne sont pas exportés : une nouvelle série les remplacera.\n\nOK : lancer quand même.\nAnnuler : revenir (Exporter est en vert).')) return;
    const serie = serieDonnee ?? serieDesChoix();
    if (!serie) return;
    const { taches, jouer, rendu, fait, unite, libelle } = serie;
    [nomDuDernier, donneesDuDernier, repriseDuDernier, exporte, exporteEnCours] = [serie.nomDuFichier ?? null, serie.donnees ?? null, serie.reprise ?? null, false, false];
    dateDuDernier = serie.dateDOrigine ?? null;
    serieAffichee = serie;
    regard.oublierTout();
    // Une serie longue (les ceintures des IA) redessine son tableau apres chaque jeu.
    serie.surProgres = () => afficher(rendu(), fait(), taches.length, unite);
    const nombre = machines ?? Math.max(1, Number(elements.paralleles.value) || 1);
    const creerMachine = () => (serie.creerMachine ?? creerKaiPlus)();
    enCours = { arret: false, pause: false, reprendre: null, machines: Array.from({ length: nombre }, creerMachine) };
    boutonsPendant(true);
    cacherLesResultats(false);
    afficher(rendu(), fait(), taches.length, unite); // un banc repris a deja ses resultats
    const suivi = creerSuiviDuBanc(elements.enCours, () => enCours?.pause, () => regard.marquer());
    suiviActif = suivi;
    let prochaine = 0;
    // Le renfort d'une machine (saab, 2026-10-23 : les ceintures jouent l'aller et la revanche d'un
    // meme jeu en meme temps) : une machine de plus, arretee avec les autres, et sa ligne de suivi.
    const RANG_DES_RENFORTS = 100;
    const renfortDe = (rang) => {
      let kaiDuRenfort = null;
      const ligne = rang + RANG_DES_RENFORTS;
      return {
        machine: () => (kaiDuRenfort ??= enCours.machines[enCours.machines.push(creerMachine()) - 1]),
        suivi: (texte) => {
          suivi.commencer(ligne, texte);
          return suivi.suivi(ligne);
        },
        finir: () => suivi.finir(ligne),
      };
    };
    const machine = async (kai, rang) => {
      const renfort = renfortDe(rang);
      while (prochaine < taches.length && !enCours.arret) {
        const tache = taches[prochaine++];
        if (serie.dejaFaite?.(tache)) continue; // jouee avant l'export du banc repris
        suivi.commencer(rang, libelle(tache, prochaine), serie.partieARegarder && tache.numero !== undefined ? { numero: tache.numero, position: tache.position ?? POSITION_DEPART_BANC, essaiNoir: !tache.referenceNoir, nomDuProfil: serie.nomDeLEssai?.(tache), nomAdverse: serie.nomDeLAdversaire?.(tache), ...(serie.forme ? { forme: serie.forme } : {}) } : {});
        await jouer(tache, kai, suivi.suivi(rang), renfort);
        suivi.finir(rang);
        afficher(rendu(), fait(), taches.length, unite);
      }
    };
    await Promise.all(enCours.machines.map(machine));
    const arretee = enCours.arret;
    suivi.arreter();
    suiviActif = null;
    for (const kai of enCours.machines) kai.interrompre();
    afficher(rendu(), fait(), taches.length, unite);
    enCours = null;
    boutonsPendant(false);
    validerLaRetouche(serie, arretee);
  }

  elements.cacherResultats.addEventListener('click', () => cacherLesResultats(!elements.dialogue.classList.contains('banc-resultats-caches')));
  elements.lancer.addEventListener('click', () => lancer());
  // Revoir les parties d'un fichier exporte (interface/banc-essais-revoir.js).
  const revue = brancherRevueDesFichiers(elements, () => Boolean(enCours), ouvrirUnePartie, () => {
    regard.oublierTout();
    cacherLesResultats(false);
    rendreCachable();
  });
  // Les outils de la version de travail (interface/banc-essais-outils.js).
  const outils = brancherOutilsDuBanc(elements, {
    lancer,
    jeux: obtenirJeux,
    controle: () => enCours,
    viderLaRecolte,
  });
  elements.pause.addEventListener('click', () => {
    if (!enCours) return;
    enCours.pause = !enCours.pause;
    elements.pause.textContent = enCours.pause ? 'Reprendre' : 'Pause';
    elements.pause.classList.toggle('bouton-actif', enCours.pause);
    if (!enCours.pause) enCours.reprendre?.();
  });
  // Arreter se confirme (saab, 2026-11-06 : « Le btn Arrêter n'a pas d'alerte, si on se trompe on perd tout ») : la
  // confirmation en rouge, le refus en vert.
  const arreter = () => {
    if (!enCours) return;
    enCours.arret = true;
    elements.arreter.classList.add('bouton-actif');
    enCours.reprendre?.();
    for (const kai of enCours.machines) kai.interrompre();
  };
  elements.arreter.addEventListener('click', () => {
    if (!enCours) return;
    demanderConfirmation('Arrêter la série ? Pour la reprendre plus tard, exportez-la d’abord (Reprendre un banc… repart du fichier, les parties en cours comprises). Les résultats déjà affichés restent, à exporter.', arreter, 'Arrêter');
  });
  // Le fichier porte un nom qui dit l'essai (moteur/banc-noms.js) ; Exporter reste orange.
  elements.exporter.addEventListener('click', () => {
    if (!dernier) return;
    exporte = true;
    exporteEnCours ||= Boolean(enCours);
    couleursDExporter(Boolean(enCours));
    // Apres l'affichage de l'orange : la page se fabrique d'un bloc et figerait l'ecran avant.
    requestAnimationFrame(() =>
      setTimeout(() => {
        dateDuDernier ??= formaterDateKAAWA(new Date());
        // Pas fini : « _en_cours » (moteur/banc-reprise.js, nomDuBancExporte).
        const fini = !serieAffichee || serieAffichee.fait() >= serieAffichee.taches.length;
        const nom = nomDuBancExporte(nomDuDernier?.(dateDuDernier) ?? `LabAl_${dateDuDernier}`, fini);
        // Et de quoi le reprendre plus tard, ou il en est (saab, 2026-12-08 : « il suffit de l'exporter puis de l'importer ») :
        // « Reprendre un banc… » (interface/banc-essais-reprise.js).
        const reprise = repriseDuDernier ? repriseDuBancEnHtml({ ...repriseDuDernier(), date: dateDuDernier }) : '';
        const fichiers = [{ texte: pageDuBanc(dernier, `LabAlone, banc d'essais du ${new Date().toLocaleString('fr-FR')} — ${nom}`, reprise), nom: `${nom}.html`, type: 'text/html' }];
        // Ses parties dans un fichier a part, pour les revoir (moteur/banc-fichiers.js, nomDuFichierDesParties).
        const donnees = donneesDuDernier?.() ?? null;
        if (donnees?.parties.length) fichiers.push({ texte: pageDuBanc(contenuDuFichierDesParties(donnees), `LabAlone, les parties — ${nom}`, donneesDuBancEnHtml(donnees)), nom: `${nomDuFichierDesParties(nom)}.html`, type: 'text/html' });
        // Dans le dossier choisi au premier export, en remplacant ceux du meme nom (interface/banc-essais-dossier.js) ; la fenetre
        // fermee sans dossier : rien n'est exporte, Exporter reprend sa couleur.
        exporterDansLeDossierDuBanc(fichiers).then((fait) => {
          if (fait) return;
          exporte = false;
          couleursDExporter(Boolean(enCours));
        });
      })
    );
  });
  // Reprendre un banc exporte (interface/banc-essais-reprise.js).
  brancherLaRepriseDuBanc(elements.reprendre, { lancer, jeux: obtenirJeux, controle: () => enCours, base: obtenirBase, viderLaRecolte });
  // La recolte : exportee ou ajoutee a My (interface/banc-essais-puzzles.js).
  brancherLaRecolteDuBanc(elements, () => recolte);
  const ouvrir = () => {
    choix.remplir();
    // Par-dessus tout, comme les autres boites (show() la laissait sous le panneau de droite).
    // Fermee, elle laisse les parties continuer : on la rouvre pour voir ou elles en sont.
    if (!elements.dialogue.open) elements.dialogue.showModal();
    // Sans resultats a montrer : le fichier qu'on revoyait (avant de charger une partie).
    if (dernier === null && revue.afficher()) {
      rendreCachable();
      regard.marquer();
    }
  };
  for (const bouton of elements.boutons) bouton.addEventListener('click', ouvrir);
  boutonsPendant(false);
  elements.fermer.addEventListener('click', () => elements.dialogue.close());
}
