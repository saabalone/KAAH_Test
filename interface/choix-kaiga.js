// Le choix du PROFIL DE KAIGA pour un joueur (boite du debut de partie, boite du nom : interface/choix-joueurs.js), comme
// celui de KAI++ (interface/liste-profils-choix.js ; saab, 2026-12-01 : « il faut aussi mettre le btn style », « en fait il
// faut reprendre ce qui existe dans KAI ») : une liste filtree par style, chaque profil a soi suivi de ses anciennes versions
// (« ↳ h2 · 03/12 14:10 »), jouables telles quelles ; Défaut, le Normal v1, en marron et « (défaut) » comme l'IA par defaut.
// La valeur d'une ancienne version : le nom du profil, puis « #v » et son numero (SEPARATEUR_VERSION_PROFIL).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : SEPARATEUR_VERSION_PROFIL, TOUS_LES_STYLES_IA
// (interface/liste-profils-choix.js), profilKaigaASaVersion, couleursDesReglagesKaiga (moteur/profils-kaiga.js),
// couleurLaPlusForte, libelleDateHistorique (moteur/historique-reglages.js), listerProfilsKaiga, trouverProfilKaiga,
// NOM_PROFIL_KAIGA_PAR_DEFAUT (moteur/profils-kaiga.js), poserCouleurIA (interface/couleurs-ia.js), marquerSiProfilParDefaut,
// suivreLeProfilParDefaut (interface/noms-profils-ia.js) viennent de fichiers charges avant celui-ci.

// Le profil d'une valeur de la liste, a la version choisie ; null s'il n'existe plus.
function profilKaigaDuChoix(valeur) {
  const [nom, numero] = String(valeur).split(SEPARATEUR_VERSION_PROFIL);
  const profil = trouverProfilKaiga(nom);
  if (!profil) return null;
  return numero && Number(numero) !== profil.courante ? profilKaigaASaVersion(profil, Number(numero)) : profil;
}

// La valeur de la liste pour une machine deja en jeu : son profil, a la version qu'elle joue si ce n'est plus la courante.
function valeurDuProfilKaigaDeLaMachine(machine) {
  return machine.versionHistorique ? `${machine.profil}${SEPARATEUR_VERSION_PROFIL}${machine.versionHistorique}` : machine.profil;
}

const couleurDuProfilKaiga = (profil) => (profil ? couleurLaPlusForte(Object.values(couleursDesReglagesKaiga(profil, null))) : null);

// Remplit `select` : les profils du style `filtreStyle` (tous si vide), chacun suivi de ses anciennes versions ; `profilGarde`,
// un profil qui n'est plus dans la liste (celui d'une machine deja en jeu, ou d'avant les profils), en tete, avec `texteGarde`.
// Renvoie la valeur choisie : `voulue` si elle est dans la liste, sinon le profil par defaut (comme KAI++), sinon le premier.
function remplirListeProfilsKaiga(select, { voulue, filtreStyle, profilGarde, texteGarde }) {
  const options = [];
  if (profilGarde && !profilKaigaDuChoix(profilGarde)) options.push(Object.assign(document.createElement('option'), { value: profilGarde, textContent: texteGarde ?? profilGarde }));
  for (const profil of listerProfilsKaiga()) {
    if (filtreStyle !== TOUS_LES_STYLES_IA && profil.style !== filtreStyle) continue;
    const option = Object.assign(document.createElement('option'), { value: profil.nom, textContent: profil.nom, title: profil.description });
    poserCouleurIA(option, couleurDuProfilKaiga(profil));
    marquerSiProfilParDefaut(option, profil.nom, NOM_PROFIL_KAIGA_PAR_DEFAUT);
    options.push(option);
    const anciennes = (profil.historique ?? []).filter((version) => version.numero !== profil.courante).sort((a, b) => b.numero - a.numero);
    for (const version of anciennes) {
      const date = version.date ? ` · ${libelleDateHistorique(version.date)}` : '';
      options.push(Object.assign(document.createElement('option'), { value: `${profil.nom}${SEPARATEUR_VERSION_PROFIL}${version.numero}`, textContent: `   ↳ h${version.numero}${date}` }));
    }
  }
  select.replaceChildren(...options);
  const valeurs = options.map((option) => option.value);
  select.value = valeurs.includes(voulue) ? voulue : valeurs.includes(NOM_PROFIL_KAIGA_PAR_DEFAUT) ? NOM_PROFIL_KAIGA_PAR_DEFAUT : (valeurs[0] ?? '');
  poserCouleurIA(select, couleurDuProfilKaiga(profilKaigaDuChoix(select.value)));
  suivreLeProfilParDefaut(select, NOM_PROFIL_KAIGA_PAR_DEFAUT);
  return select.value;
}
