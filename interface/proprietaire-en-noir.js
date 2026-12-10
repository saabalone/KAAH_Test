// Le nom du PROPRIETAIRE de l'appareil d'office dans Nouvelle partie (saab, 2026-12-10 : « Mettre le nom du joueur (défaut)
// sur joueur Noir par défaut, si ce joueur choisi de mettre un nouveau nom pour Noir qui serait son adversaire, son nom passe
// au Blanc, ça évite de devoir mettre son nom à chaque fois ») : une case de Reglages > Affichage, cochee au depart.
// Le proprietaire : la case « Ma ceinture » d'Entrainement, sinon le premier nom connu (interface/noms-connus.js).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : proprietaireDeLAppareil (interface/noms-connus.js) vient d'un fichier
// charge avant ou apres celui-ci (appele seulement a l'ouverture de la boite).

const CLE_PROPRIETAIRE_EN_NOIR = 'kaah-proprietaire-en-noir';

function proprietaireEnNoir() {
  try {
    return window.localStorage.getItem(CLE_PROPRIETAIRE_EN_NOIR) !== 'non';
  } catch {
    return true;
  }
}

function brancherLaCaseProprietaireEnNoir(caseACocher) {
  caseACocher.checked = proprietaireEnNoir();
  caseACocher.addEventListener('change', () => {
    try {
      window.localStorage.setItem(CLE_PROPRIETAIRE_EN_NOIR, caseACocher.checked ? 'oui' : 'non');
    } catch {
      // Sans stockage, le choix ne survit pas au rechargement.
    }
  });
}

// Un nouveau nom dans un champ, que les cases des ronds verts suivent (interface/destinations-joueur.js).
function changerLeNom(champ, nom) {
  champ.value = nom;
  champ.dispatchEvent(new Event('input'));
}

// Le role d'un camp a change (saab, 2026-12-10 : « pourquoi mon nom ne changerait pas de camps contre l'IA ? c'est un nom
// d'adversaire aussi ») : KAI++ en Noir envoie le proprietaire en Blanc ; Noir redevenu Humain le reprend.
function replacerLeProprietaire(champs, humain) {
  const nom = proprietaireDeLAppareil();
  if (!nom || !proprietaireEnNoir()) return;
  const noir = champs.noir.value.trim();
  const blanc = champs.blanc.value.trim();
  if (!humain('noir') && noir === nom) changerLeNom(champs.noir, '');
  if (!humain('noir') && humain('blanc') && blanc === '') changerLeNom(champs.blanc, nom);
  if (humain('noir') && noir === '' && blanc === nom) {
    changerLeNom(champs.blanc, '');
    changerLeNom(champs.noir, nom);
  }
}

// `champs` : { noir, blanc } ; `humain(camp)` : vrai si ce camp est joue par un humain. Le proprietaire va en Noir, ou en
// Blanc si Noir est une machine.
function placerLeProprietaire(champs, humain) {
  const nom = proprietaireDeLAppareil();
  if (!nom || !proprietaireEnNoir()) return;
  const camp = humain('noir') ? 'noir' : humain('blanc') ? 'blanc' : null;
  // L'evenement `input` : les cases des ronds verts suivent le nom (interface/destinations-joueur.js).
  if (camp) changerLeNom(champs[camp], nom);
  if (champs.noir.dataset.proprietaireBranche) return;
  champs.noir.dataset.proprietaireBranche = 'oui';
  // Un autre nom en Noir : l'adversaire ; le proprietaire passe en Blanc, si Blanc n'a pas deja un nom. Son nom revenu en
  // Noir : il quitte Blanc.
  champs.noir.addEventListener('input', () => {
    const proprietaire = proprietaireDeLAppareil();
    if (!proprietaire || !proprietaireEnNoir()) return;
    const noir = champs.noir.value.trim();
    const blanc = champs.blanc.value.trim();
    const nouveauBlanc = noir && noir !== proprietaire && blanc === '' ? proprietaire : noir === proprietaire && blanc === proprietaire ? '' : null;
    if (nouveauBlanc !== null) changerLeNom(champs.blanc, nouveauBlanc);
  });
}
