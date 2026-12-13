// Les pendules d'un tournoi (saab, 2026-12-11 : « au fait je ne vois pas le réglage des pendule? ») : choisies a la
// creation (et corrigeables dans Infos) avec la boite de pendules habituelle, les memes a chaque table, sur l'appareil
// de l'organisateur comme sur le telephone d'un joueur (moteur/tournoi-table.js, moteur/qr-tournoi.js). Sans choix :
// celles d'une partie neuve (sans limite).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : reglagesDuCamp (moteur/pendules.js), libelleDeLaPendule
// (moteur/entrainement-reglages.js), echapperTournoi (interface/tournoi-affichage.js) viennent de fichiers charges avant.

// « 15:00 +5 s », ou chaque camp le sien ; « sans limite ».
function libelleDesPendulesDuTournoi(reglages) {
  if (!reglages) return 'sans limite';
  // Le mode choisi (bonus, delai) est dans modeChoisi : la boite des pendules met `mode` a « pendule ».
  const texte = (camp) => (camp.tempsInitial ? libelleDeLaPendule({ ...camp, mode: reglages.modeChoisi ?? reglages.mode }) : 'sans limite');
  const [noir, blanc] = [texte(reglagesDuCamp(reglages, 'noir')), texte(reglagesDuCamp(reglages, 'blanc'))];
  return noir === blanc ? noir : `⚫ ${noir} · ⚪ ${blanc}`;
}

// Le bouton du formulaire de creation : `choisir(valeurs)` ouvre la boite des pendules (une Promise). Renvoie { lire, poser }.
function brancherLesPendulesDuFormulaire(bouton, choisir) {
  let reglages = null;
  const montrer = () => (bouton.textContent = libelleDesPendulesDuTournoi(reglages));
  bouton.addEventListener('click', async () => {
    reglages = await choisir(reglages);
    montrer();
  });
  montrer();
  return {
    lire: () => reglages,
    poser: (nouveaux) => {
      reglages = nouveaux;
      montrer();
    },
  };
}

const htmlDesPendulesDesInfos = (tournoi) =>
  `<label class="ligne-reglage">Pendules <button class="bouton-dialogue pendules-infos-tournoi" type="button" title="Les mêmes à chaque table ; une partie déjà commencée garde les siennes">${echapperTournoi(libelleDesPendulesDuTournoi(tournoi.reglagesPendules))}</button></label>`;

// L'onglet Infos : `changer(tournoi)` avec les nouvelles pendules.
function brancherLesPendulesDesInfos(contenu, choisir, lireLeTournoiAffiche, changer) {
  contenu.addEventListener('click', async (evenement) => {
    if (!evenement.target.closest('.pendules-infos-tournoi')) return;
    const tournoi = lireLeTournoiAffiche();
    const reglagesPendules = await choisir(tournoi.reglagesPendules ?? null);
    changer({ ...tournoi, reglagesPendules });
  });
}
