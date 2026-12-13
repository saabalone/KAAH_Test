// Les scores d'un tour en PZL (moteur/tournoi-pzl.js) : une ligne par joueur, son QR a photographier, ▶ pour jouer ici, et ses
// PZL reussis avec le temps, remplis par le QR du resultat ou a la main.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : noterLeScoreDesPzl, placerLeScoreRecu, scoresDeLaRonde, donneesDeLEpreuve, scoreDuQr,
// lireLeTempsTape, ecrireLeTemps (moteur/tournoi-pzl.js), pzlConnuDePartout (interface/tournoi-pzl-choix.js), nomAffiche,
// evenementDuTournoiEnCours, echapperTournoi (interface/tournoi-affichage.js), lienDeKaah, montrerLeQrCode
// (interface/qr-lien.js) viennent de fichiers charges avant, ou ne servent qu'a l'appel.

// Les lignes d'une ronde : [{ joueur, score, numero (celui de la table ; '' pour son second joueur), classe (gagnant, perdant) }].
// Tout en PZL (moteur/tournoi-tout-pzl.js), chaque joueur a la sienne.
function lignesDesScores(ronde) {
  if (ronde.seuls) return ronde.seuls.map(({ joueur, score }, index) => ({ joueur, score, numero: index + 1, classe: '' }));
  const classe = (rencontre, joueur) => {
    const gagnant = rencontre[rencontre.resultats[0]?.vainqueur];
    return !gagnant ? '' : gagnant === joueur ? ' vainqueur-tournoi' : ' perdant-tournoi';
  };
  return scoresDeLaRonde(ronde).map(({ joueur, score }, index) => ({ joueur, score, numero: index % 2 ? '' : index / 2 + 1, classe: classe(ronde.rencontres[Math.floor(index / 2)], joueur) }));
}

function htmlDuJoueurEnPzl({ joueur, score, numero, classe }, niveaux, ronde) {
  const nombre = ronde.pzl.puzzles.length;
  const boutons = nombre && !score
    ? '<button class="jouer-la-table jouer-les-pzl" type="button" title="Jouer ces PZL sur cet appareil : le score se note tout seul">▶</button><button class="qr-de-la-table qr-des-pzl" type="button" title="QR code de ce joueur : il le photographie avec son téléphone, ses PZL s’y ouvrent">QR</button>' + htmlDuBoutonReprendre(ronde, joueur)
    : '';
  const bloque = nombre ? '' : ' disabled'; // pas encore de PZL : rien a noter
  return `<tr data-joueur="${echapperTournoi(joueur)}"${score ? '' : ' class="partie-a-noter"'}><td>${numero} ${boutons}</td><td><span class="nom-tournoi${classe}">${nomAffiche(joueur, niveaux)}</span></td>
<td><input class="reussis-pzl" type="number" min="0" max="${nombre}" step="1" inputmode="numeric" value="${score?.reussis ?? ''}" aria-label="PZL réussis" title="Les PZL réussis ; vide : pas encore noté"${bloque} /> / ${nombre}</td>
<td><input class="temps-pzl" type="text" maxlength="6" autocomplete="off" placeholder="m:ss" value="${score ? ecrireLeTemps(score.temps) : ''}" aria-label="Temps" title="Le temps de la pendule au dernier PZL réussi : 4:05, ou des secondes"${bloque} /></td></tr>${nombre && !score ? htmlDeLaReprise(ronde, joueur) : ''}`;
}

function htmlDeLaRondeEnPzl(ronde, niveaux) {
  const nombre = ronde.pzl.puzzles.length;
  const lignes = lignesDesScores(ronde);
  const manquants = lignes.filter(({ score }) => !score).length;
  const aFaire = !nombre ? 'Ajoutez au moins un PZL.' : manquants ? `À noter : ${avecNombre(manquants, 'joueur')}.` : '';
  const titreDuNumero = ronde.seuls ? 'Le numéro du joueur' : 'Le numéro de la table';
  return `<p class="note-reglages a-noter-tournoi">${aFaire}</p><table class="tableau-historique tableau-tournoi ronde-en-pzl"><tr><th title="${titreDuNumero}">N°</th><th>Joueur</th><th title="Combien de PZL il a réussis">Réussis</th><th title="Le temps de sa pendule au dernier PZL réussi">Temps</th></tr>${lignes.map((ligne) => htmlDuJoueurEnPzl(ligne, niveaux, ronde)).join('')}</table>
<p class="note-reglages">QR : chaque joueur photographie le sien, puis vous photographiez celui de son résultat.</p>${ronde.seuls ? '\n<p class="note-reglages">Un joueur absent : notez 0.</p>' : ''}`;
}

// L'epreuve d'un joueur : { evenement, ronde, joueur, limite, puzzles, reprise (s'il change de telephone) }.
function epreuveDuJoueur(tournoi, numeroRonde, joueur) {
  const reprise = repriseDuJoueur(tournoi.rondes[numeroRonde - 1], joueur);
  return { evenement: evenementDuTournoiEnCours(tournoi), ronde: numeroRonde, joueur, ...tournoi.rondes[numeroRonde - 1].pzl, ...(reprise ? { reprise } : {}) };
}

// `actions` : { changer(tournoi), jouer(epreuve) }.
function brancherLesScoresDesPzl(contenu, dialogueQr, lireLeTournoiAffiche, ongletActif, actions) {
  contenu.addEventListener('change', (evenement) => {
    if (!evenement.target.matches('.reussis-pzl, .temps-pzl')) return;
    const ligne = evenement.target.closest('tr');
    const reussis = ligne.querySelector('.reussis-pzl');
    const temps = lireLeTempsTape(ligne.querySelector('.temps-pzl').value);
    const noter = (score) => actions.changer(noterLeScoreDesPzl(lireLeTournoiAffiche(), ongletActif(), ligne.dataset.joueur, score));
    // Le nombre efface : plus de score. Le temps tape d'abord : la ligne attend le nombre.
    if (reussis.value === '') return evenement.target === reussis ? noter(null) : undefined;
    const nombre = Math.max(0, Math.min(Number(reussis.max), Number(reussis.value)));
    // Aucun reussi : pas de temps. Sinon, sans temps, la ligne attend.
    if (nombre === 0) noter({ reussis: 0, temps: 0 });
    else if (temps !== null) noter({ reussis: nombre, temps });
  });
  brancherLesReprises(contenu, lireLeTournoiAffiche, ongletActif, actions.changer);
  contenu.addEventListener('click', (evenement) => {
    const bouton = evenement.target.closest('.qr-des-pzl, .jouer-les-pzl');
    if (!bouton) return;
    const epreuve = epreuveDuJoueur(lireLeTournoiAffiche(), ongletActif(), bouton.closest('tr').dataset.joueur);
    // L'heure du depart, si son telephone lache (interface/tournoi-pzl-reprise.js).
    actions.changer(noterLeDepartDesPzl(lireLeTournoiAffiche(), ongletActif(), epreuve.joueur, Date.now()));
    if (bouton.matches('.jouer-les-pzl')) return actions.jouer(epreuve);
    const lien = lienDeKaah('pzl', donneesDeLEpreuve(epreuve, pzlConnuDePartout));
    montrerLeQrCode(dialogueQr, `PZL de ${epreuve.joueur}`, lien, 'Ce joueur photographie ce QR code avec son téléphone : ses PZL s’y ouvrent, et sa pendule part au premier.', 'Trop long pour un QR code : enlevez un PZL de la série, ou faites jouer sur cet appareil avec ▶.', 'Dites-lui de commencer tout de suite, et de venir aussitôt si son téléphone a un problème : le temps compte depuis ce QR.');
  });
}

// Le score d'un telephone, lu par l'organisateur : { tournoi (complete, ou null), texte }.
function noterLeScoreDesPzlRecu(tournoi, recu) {
  const { joueur, score } = recu;
  const complete = placerLeScoreRecu(tournoi, recu);
  return { tournoi: complete, texte: complete ? `${joueur} : ${score.reussis} PZL en ${ecrireLeTemps(score.temps)}, noté.` : `${joueur} : déjà noté, ou pas dans un tour en PZL.` };
}
