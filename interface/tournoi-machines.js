// Inscrire une machine au tournoi (saab, 2026-12-11 : « il faudrait pouvoir faire jouer l'IA » ; elle joue « Partout »,
// inscrite par un bouton « Ajouter une machine ») : le choix habituel de la machine (interface/choix-joueurs.js), copie de
// la boite du nom. Elle s'inscrit sous son nom (KAI++3_Nor_...). Ses reglages complets vont au tournoi (tournoi.machines,
// moteur/tournoi-table.js) ; le choix qui les donne (tournoi.choixDesMachines) part dans le QR de sa table, trop petit
// pour les reglages : le telephone du joueur refait la machine (saab : « normalement tous les tél auront KAAH donc les
// IA »). Avant « Apparier la ronde 1 », les machines inscrites attendent ici.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : brancherChoixMachine, machineDuChoix, CHOIX_JOUEUR_PAR_DEFAUT,
// MOTEUR_PROPOSE_IA (interface/choix-joueurs.js), nomDeLaMachine (moteur/ia.js), lireLesNomsDuTournoi, ajouterUnJoueur
// (moteur/tournoi-inscription.js) viennent de fichiers charges avant ou ne servent qu'au clic.

const CLE_MACHINES_INSCRITES = 'kaah-machines-inscrites';
// La boite du choix de la machine, copiee au chargement, avant que quoi que ce soit n'y pose ses boutons (niveaux, − et +).
const MODELE_DU_CHOIX_DE_MACHINE = document.getElementById('choix-ia-nom-joueur').cloneNode(true);

function lireLesMachinesInscrites() {
  try {
    return JSON.parse(window.localStorage.getItem(CLE_MACHINES_INSCRITES)) ?? {};
  } catch {
    return {};
  }
}

function retenirLesMachinesInscrites(inscrites) {
  try {
    window.localStorage.setItem(CLE_MACHINES_INSCRITES, JSON.stringify(inscrites));
  } catch {
    // Stockage plein ou interdit : la machine reste dans la liste, sans ses reglages (elle sera un nom).
  }
}

// Celles dont le nom est encore dans la liste `noms` : { machines, choixDesMachines } pour le tournoi qui commence.
function machinesDesInscrits(noms) {
  const inscrites = lireLesMachinesInscrites();
  const gardees = noms.filter((nom) => inscrites[nom]);
  if (!gardees.length) return {};
  return {
    machines: Object.fromEntries(gardees.map((nom) => [nom, inscrites[nom].machine])),
    choixDesMachines: Object.fromEntries(gardees.map((nom) => [nom, inscrites[nom].choix])),
  };
}

// Ce qu'il faut du choix pour refaire la machine sur un autre telephone (machineDuChoix).
const CLES_DU_CHOIX_TRANSMIS = ['role', 'niveau', 'profil', 'reflexionMax', 'livre', 'premiersCoupsVaries', 'elagage', 'profilKaiga'];
// Sans ce qui vaut deja par defaut, ni le profil de l'autre moteur : le QR reste petit.
const choixTransmis = (choix) =>
  Object.fromEntries(
    CLES_DU_CHOIX_TRANSMIS.filter((cle) => choix[cle] !== undefined && choix[cle] !== null && choix[cle] !== CHOIX_JOUEUR_PAR_DEFAUT[cle])
      .filter((cle) => cle !== (choix.role === MOTEUR_DU_GRAND_ABALONE ? 'profil' : 'profilKaiga'))
      .map((cle) => [cle, choix[cle]])
  );
// La machine d'un choix recu (interface/qr-lien.js), complete par les valeurs par defaut.
const machineDuChoixRecu = (choix) => machineDuChoix({ ...CHOIX_JOUEUR_PAR_DEFAUT, ...choix });
// Son nom : le QR ne le porte pas quand ce choix le redonne (moteur/qr-tournoi.js).
const nomDuChoixRecu = (choix) => nomDeLaMachine(machineDuChoixRecu(choix));

// `bouton` : Ajouter une machine ; `dialogue` : sa boite ; `zone` : la liste tapee des joueurs ; `message` : celui de
// l'inscription ; `plateauChoisi()` : le nom du plateau du tournoi (KAIGA au Grand Abalone, KAI++ sinon).
function demarrerLAjoutDesMachines(bouton, dialogue, zone, message, plateauChoisi) {
  const copie = MODELE_DU_CHOIX_DE_MACHINE.cloneNode(true);
  copie.removeAttribute('id');
  copie.hidden = false;
  copie.querySelectorAll('[id], [data-role="humain"]').forEach((element) => element.remove());
  dialogue.querySelector('.place-choix-machine').append(copie);
  const choixMachine = brancherChoixMachine(copie);
  const messageDeLaBoite = dialogue.querySelector('.message-machine-tournoi');
  bouton.addEventListener('click', () => {
    const grandAbalone = plateauChoisi() !== FORME_ABALONE.nom;
    copie.classList.toggle('choix-ga', grandAbalone);
    choixMachine.definir({ role: grandAbalone ? MOTEUR_DU_GRAND_ABALONE : MOTEUR_PROPOSE_IA });
    messageDeLaBoite.textContent = '';
    dialogue.showModal();
  });
  dialogue.querySelector('.bouton-inscrire-machine').addEventListener('click', () => {
    const choix = choixMachine.lire();
    const machine = machineDuChoix(choix);
    const nom = nomDeLaMachine(machine);
    if (lireLesNomsDuTournoi(zone.value).noms.includes(nom)) {
      messageDeLaBoite.textContent = `${nom} est déjà inscrite : changez son niveau, son temps ou son profil.`;
      return;
    }
    retenirLesMachinesInscrites({ ...lireLesMachinesInscrites(), [nom]: { machine, choix: choixTransmis(choix) } });
    zone.value = ajouterUnJoueur(zone.value, nom, '');
    zone.dispatchEvent(new Event('input')); // la liste des inscrits et le conseil des rondes suivent
    message.textContent = `${nom} inscrite.`;
    dialogue.close();
  });
  dialogue.querySelector('.bouton-annuler-machine').addEventListener('click', () => dialogue.close());
}
