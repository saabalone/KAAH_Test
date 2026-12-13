// « Reprendre » : le telephone d'un joueur lache pendant ses PZL, un autre prend la suite (moteur/tournoi-pzl-reprise.js). Sur sa
// ligne, une fois son QR montre : les PZL deja reussis et le temps deja pris, puis son nouveau QR (ou ▶) repart de la.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : moteur/tournoi-pzl-reprise.js, lireLeTempsTape, ecrireLeTemps
// (moteur/tournoi-pzl.js), echapperTournoi (interface/tournoi-affichage.js) viennent de fichiers charges avant, ou ne servent
// qu'a l'appel.

// Le joueur dont la reprise est ouverte : { joueur, pzl (sa serie), temps (propose, fige a l'ouverture) }, ou null.
let repriseOuverte = null;

const htmlDuBoutonReprendre = (ronde, joueur) =>
  peutReprendreLesPzl(ronde, joueur)
    ? `<button class="reprendre-les-pzl" type="button" title="Son téléphone a lâché : un autre reprend la série au bon PZL, avec le temps déjà pris">Reprendre</button>`
    : '';

function htmlDeLaReprise(ronde, joueur) {
  const reprise = repriseDuJoueur(ronde, joueur);
  const faite = reprise ? `<tr class="reprise-pzl"><td colspan="4" class="note-reglages">Reprise au PZL ${reprise.reussis + 1}, reste ${ecrireLeTemps(ronde.pzl.limite - reprise.temps)} : donnez-lui son nouveau QR.</td></tr>` : '';
  if (repriseOuverte?.joueur !== joueur || repriseOuverte.pzl !== JSON.stringify(ronde.pzl)) return faite;
  return `<tr class="reprise-pzl" data-reprise="${echapperTournoi(joueur)}"><td colspan="4">
<label class="ligne-reglage" title="Ceux qu’il avait déjà réussis : il reprend au suivant">PZL déjà réussis <input class="reussis-avant-reprise" type="number" min="0" max="${ronde.pzl.puzzles.length - 1}" step="1" inputmode="numeric" value="${reprise?.reussis ?? 0}" /></label>
<label class="ligne-reglage" title="Le temps de sa pendule quand le téléphone a lâché : 4:05, ou des secondes">Temps déjà pris <input class="temps-avant-reprise" type="text" maxlength="6" autocomplete="off" value="${ecrireLeTemps(repriseOuverte.temps)}" /></label>
<p class="note-reglages">Temps proposé : celui passé depuis son QR, le plus qu’il ait pu prendre.</p>
<p class="note-reglages">Quelqu’un a vu sa pendule ? Corrigez.</p>
<button class="bouton-dialogue bouton-a-faire valider-la-reprise" type="button" title="Son QR et ▶ repartiront de là ; 0 et 0:00 : du début">Valider</button>
<button class="bouton-dialogue fermer-la-reprise" type="button" title="Ne change rien">Fermer</button></td></tr>`;
}

function brancherLesReprises(contenu, lireLeTournoiAffiche, ongletActif, changer) {
  contenu.addEventListener('click', (evenement) => {
    const ouvrir = evenement.target.closest('.reprendre-les-pzl');
    if (ouvrir) {
      const joueur = ouvrir.closest('tr').dataset.joueur;
      const ronde = lireLeTournoiAffiche().rondes[ongletActif() - 1];
      repriseOuverte = { joueur, pzl: JSON.stringify(ronde.pzl), temps: tempsPrisAuPlus(ronde, joueur, Date.now()) };
      return changer(lireLeTournoiAffiche());
    }
    if (evenement.target.closest('.fermer-la-reprise')) {
      repriseOuverte = null;
      return changer(lireLeTournoiAffiche());
    }
    if (!evenement.target.closest('.valider-la-reprise')) return;
    const zone = evenement.target.closest('.reprise-pzl');
    const temps = lireLeTempsTape(zone.querySelector('.temps-avant-reprise').value);
    if (temps === null) return zone.querySelector('.temps-avant-reprise').focus();
    repriseOuverte = null;
    changer(noterLaRepriseDesPzl(lireLeTournoiAffiche(), ongletActif(), zone.dataset.reprise, { reussis: Number(zone.querySelector('.reussis-avant-reprise').value) || 0, temps }));
  });
}
