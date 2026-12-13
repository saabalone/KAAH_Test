// Le recapitulatif avant d'apparier (saab, 2026-12-12 : « qd on clic sur Apparier, il faudrait un récapitulatif des
// réglages disant les champs non rempli ou oublié qui permettrai de confirmer, non? ») : chaque reglage du tournoi tel
// qu'il sera, les champs laisses vides en orange avec ce qui les remplace ; Commencer l'apparie, Corriger revient au
// formulaire.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : echapperTournoi (interface/tournoi-affichage.js), libelleDuBerserk
// (interface/tournoi-berserk.js), libelleDesPendulesDuTournoi (interface/tournoi-pendules.js), systemeDuTournoi
// (moteur/tournoi-classement.js), texteDuConseil (interface/tournoi-systeme.js), toursPrevus (interface/tournoi-pzl-prevus.js) viennent de fichiers charges avant.

// [{ nom, valeur, oublie }] ; `tournoi` : pret a commencer ; `nomTape` : celui du formulaire, peut-etre vide.
function lignesDuRecapitulatif(tournoi, nomTape, texteDuSysteme) {
  const systeme = systemeDuTournoi(tournoi);
  const sansNiveau = tournoi.joueurs.filter((nom) => !tournoi.niveaux?.[nom]).length;
  const ligne = (nom, valeur, oublie = false) => ({ nom, valeur, oublie });
  return [
    ligne('Nom', nomTape || 'vide : la date du jour', !nomTape),
    ligne('Lieu', tournoi.lieu || 'vide', !tournoi.lieu),
    ligne('Joueurs', String(tournoi.joueurs.length)),
    ligne('Niveaux', sansNiveau ? `${avecNombre(sansNiveau, 'joueur')} sans niveau` : 'tous donnés', sansNiveau > 0),
    ligne('Système', texteDuSysteme),
    ligne('Rondes', ['suisse', SYSTEME_TOUT_EN_PZL].includes(systeme) ? String(tournoi.rondesPrevues) : texteDuConseil(systeme, tournoi.joueurs, tournoi.poules?.length ?? 1)),
    ...(systeme === SYSTEME_TOUT_EN_PZL ? [] : lignesDesParties(tournoi, systeme, ligne)),
    ...lignesDesPzl(tournoi, systeme, ligne),
    ...lignesDesVariantesDeFinale(tournoi, ligne),
  ];
}

// Les tours en PZL ; un tournoi tout en PZL (moteur/tournoi-tout-pzl.js) dit aussi ses rondes encore vides.
function lignesDesPzl(tournoi, systeme, ligne) {
  const rondes = systeme === SYSTEME_TOUT_EN_PZL ? Array.from({ length: tournoi.rondesPrevues }, (_, index) => cleDeLaRondePrevue(index + 1)) : [];
  const cles = [...rondes, ...toursPrevus(tournoi.pzlPrevus).filter((cle) => !rondes.includes(cle))];
  return cles.map((cle) => {
    const prevus = tournoi.pzlPrevus?.[cle];
    return ligne(nomDuTourPrevu(cle), prevus ? `${prevus.puzzles.length} PZL, ${prevus.limite / SECONDES_D_UNE_MINUTE} min` : 'PZL à choisir', !prevus);
  });
}

// Les variantes choisies d'avance pour la phase finale (interface/tournoi-finale-variantes.js).
const lignesDesVariantesDeFinale = (tournoi, ligne) => Object.entries(tournoi.variantesPrevues ?? {}).map(([cle, liste]) => ligne(nomDuTourPrevu(cle), texteDesVariantesPrevues(liste), false));

// Ce qu'un tournoi tout en PZL n'a pas.
function lignesDesParties(tournoi, systeme, ligne) {
  const format = tournoi.rondes[0].format;
  const parties = format ? (format.parCamp === 1 ? 'gagner 1 fois dans chaque camp' : 'gagner 2 fois dans chaque camp') : avecNombre(tournoi.partiesParRencontre, 'partie');
  return [
    ...(tournoi.variantesSuivantes?.length
      ? lignesDesVariantesDuRecapitulatif(tournoi, ligne) // interface/tournoi-variantes-suivantes.js
      : [ligne('Plateau', tournoi.plateau), ligne('Variante', tournoi.depart?.nom || tournoi.variante || 'vide : la position de départ habituelle', !tournoi.depart?.nom && !tournoi.variante)]),
    ligne('Handicap', tournoi.niveauxParBille ? `1 bille tous les ${tournoi.niveauxParBille} niveaux` : 'aucun'),
    ligne('Rencontre', parties),
    ...(tournoi.partiesParVariante ? [ligneDesPartiesParVariante(tournoi, ligne)] : []),
    ligne('Pendules', libelleDesPendulesDuTournoi(tournoi.reglagesPendules), !tournoi.reglagesPendules),
    // Le Berserk demande une pendule, et des points.
    ...(tournoi.reglagesPendules && systeme !== 'elimination' ? [ligne('Berserk', libelleDuBerserk(tournoi.pointsDuBerserk ?? 0))] : []),
  ];
}

// `confirmer()` : appelee une seule fois, si l'organisateur confirme.
function demanderLaConfirmationDuTournoi(dialogue, lignes, confirmer) {
  const oublis = lignes.filter(({ oublie }) => oublie).length;
  dialogue.querySelector('.lignes-recapitulatif').innerHTML = lignes
    .map(({ nom, valeur, oublie }) => `<tr${oublie ? ' class="champ-oublie"' : ''}><th>${nom}</th><td>${echapperTournoi(valeur)}</td></tr>`)
    .join('');
  dialogue.querySelector('.oublis-recapitulatif').textContent = oublis ? 'En orange : pas rempli. Corrigez, ou commencez tel quel.' : 'Tout est rempli.';
  montrerLaBatterieDuTournoi(dialogue.querySelector('.batterie-recapitulatif')); // interface/batterie.js
  const bouton = dialogue.querySelector('.bouton-confirmer-recapitulatif');
  montrerLesRappels(dialogue.querySelector('.verifications-recapitulatif'), [...VERIFICATIONS_D_UNE_RONDE, VERIFICATION_DU_DEBUT]); // interface/tournoi-verifications.js
  bouton.onclick = () => {
    dialogue.close();
    confirmer();
  };
  dialogue.querySelector('.bouton-corriger-recapitulatif').onclick = () => dialogue.close();
  dialogue.showModal();
}
