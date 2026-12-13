// La batterie avant un tournoi (saab, 2026-12-13 : « ce qui serait bien c'est d'alerter si la batterie ne semble pas suffisante
// pour le tournoi, sinon penser à le vérifier avant, non? ») : un telephone qui s'eteint arrete sa partie. Chrome la dit
// (Android, ordinateur), jamais Safari ni Firefox : la, seulement le rappel du recapitulatif. La duree qui reste n'est pas
// fiable sur telephone : le niveau seul decide.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

const BATTERIE_POUR_ORGANISER = 0.5; // tout le tournoi
const BATTERIE_POUR_JOUER = 0.3; // une rencontre
const ATTENTE_DE_LA_BATTERIE = 1000; // ms : une reponse qui ne vient pas ne retient jamais la partie

// Son niveau en pour cent s'il est sous `seuil` sans etre en charge ; null : elle suffit, ou le navigateur ne la dit pas.
async function batterieTropFaible(seuil) {
  if (!navigator.getBattery) return null;
  try {
    const batterie = await Promise.race([navigator.getBattery(), new Promise((resoudre) => setTimeout(resoudre, ATTENTE_DE_LA_BATTERIE, null))]);
    return batterie && !batterie.charging && batterie.level < seuil ? Math.round(batterie.level * 100) : null;
  } catch {
    return null;
  }
}

// Le joueur, dans sa liste a cocher (interface/tournoi-verifications.js) : rien quand elle suffit.
async function montrerLaBatterieDuJoueur(zone) {
  zone.textContent = '';
  const niveau = await batterieTropFaible(BATTERIE_POUR_JOUER);
  if (niveau !== null) zone.textContent = `Batterie à ${niveau} % : branchez ce téléphone avant de jouer : s’il s’éteint, la partie s’arrête.`;
}

// L'organisateur, dans le recapitulatif : `zone` dit toujours d'y penser, en orange quand la sienne est basse.
async function montrerLaBatterieDuTournoi(zone) {
  zone.classList.remove('champ-oublie');
  zone.textContent = 'Vérifiez la batterie de chaque téléphone.';
  const niveau = await batterieTropFaible(BATTERIE_POUR_ORGANISER);
  if (niveau === null) return;
  zone.classList.add('champ-oublie');
  zone.textContent = `Batterie de cet appareil : ${niveau} %, branchez-le. Vérifiez aussi celle de chaque téléphone.`;
}
