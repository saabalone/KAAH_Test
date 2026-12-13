// Les PZL de la phase finale, choisis d'avance dans le formulaire du tournoi (saab, 2026-12-13 : « il faut choisir plein de PZL
// [...] préparer ») : un tour a la fois, avec le meme choix que dans le tour lui-meme (interface/tournoi-pzl-choix.js). Chaque tour
// les recoit en commencant (moteur/tournoi-pzl.js, avecLesPzlPrevus), et peut encore les changer.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : NOMS_DES_TOURS (moteur/tournoi-finale.js), htmlDuChoixDUneSerie,
// montrerUneSerie, brancherUneSerie (interface/tournoi-pzl-choix.js) viennent de fichiers charges avant.

const TOURS_A_PREVOIR = Object.keys(NOMS_DES_TOURS); // le nombre de joueurs du tour : 2, la finale
const nomDuTourPrevu = (cle) => NOMS_DES_TOURS[cle] ?? `Ronde ${cle.slice(1)}`; // R1, R2... (moteur/tournoi-pzl.js, cleDeLaRondePrevue)
const toursPrevus = (prevus) => Object.keys(prevus ?? {}).filter((cle) => prevus[cle].puzzles.length);

// Renvoie { lire() ({ tour: pzl }, ou null), poser(prevus), montrerLesRondes(nombre) : celles d'un tournoi tout en PZL, 0 sinon }.
function brancherLesPzlPrevus(zone) {
  let prevus = {};
  let tour = TOURS_A_PREVOIR[0];
  let rondes = [];
  const tours = () => [...rondes, ...TOURS_A_PREVOIR];
  const serieDuTour = () => prevus[tour] ?? (rondes.includes(tour) ? { limite: LIMITE_DES_PZL_PAR_DEFAUT, puzzles: [] } : null);
  // Les rondes en moins, ou d'un autre systeme, ne partent pas avec le tournoi.
  const gardes = () => Object.fromEntries(tours().filter((cle) => prevus[cle]?.puzzles.length).map((cle) => [cle, prevus[cle]]));

  function afficher() {
    const faits = tours().filter((cle) => gardes()[cle]);
    const options = tours().map((cle) => `<option value="${cle}"${cle === tour ? ' selected' : ''}>${nomDuTourPrevu(cle)}</option>`).join('');
    zone.innerHTML = `<label class="ligne-reglage" title="Le tour dont vous choisissez les PZL ; les autres gardent les leurs">Tour <select class="tour-des-pzl-prevus">${options}</select></label>
${htmlDuChoixDUneSerie(serieDuTour(), true, false, rondes.includes(tour))}
<p class="note-reglages">${faits.length ? `<span>Prévus :</span> ${faits.map((cle) => `<span>${nomDuTourPrevu(cle)}</span>`).join(', ')}.` : rondes.length ? 'Aucun PZL prévu : à choisir au début de chaque ronde.' : 'Aucun PZL prévu : tous les tours se jouent en parties.'}</p>`;
    montrerUneSerie(zone, serieDuTour());
  }

  brancherUneSerie(zone, serieDuTour, (pzl) => {
    const { [tour]: ancien, ...autres } = prevus;
    prevus = pzl ? { ...autres, [tour]: pzl } : autres;
    afficher();
  });
  zone.addEventListener('change', (evenement) => {
    if (!evenement.target.matches('.tour-des-pzl-prevus')) return;
    tour = evenement.target.value;
    afficher();
  });
  afficher();
  return {
    lire: () => (toursPrevus(gardes()).length ? gardes() : null),
    montrerLesRondes(nombre) {
      if (nombre === rondes.length) return;
      const commence = !rondes.length;
      rondes = Array.from({ length: nombre }, (_, index) => cleDeLaRondePrevue(index + 1));
      if (commence || !tours().includes(tour)) tour = tours()[0];
      afficher();
    },
    poser(nouveaux) {
      prevus = nouveaux ?? {};
      tour = tours().find((cle) => prevus[cle]) ?? tours()[0];
      afficher();
    },
  };
}
