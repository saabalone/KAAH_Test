// Les NOMS des profils IA de cet appareil (saab, 2026-10-16 ; moteur/noms-ia.js) : le
// registre des Pn (jeu d'ajouts -> numero), le numero de poids dans sa famille, le nom
// montre dans les listes et son infobulle, le profil pret a jouer en machine. Extrait
// d'interface/profils-ia.js (regle des 200 lignes).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : registreAvecLesAjouts,
// nomAfficheDuProfilIA, familleDuProfilIA, numeroDePoidsSuivant (moteur/noms-ia.js),
// codeDesAjouts (moteur/ia-ajouts.js), suffixeDeVersionIA (moteur/ia.js), profilsIADansLOrdre
// (moteur/profils-ia.js), listerProfilsIA, nomDuProfilIAParDefaut (interface/profils-ia.js), choisirVersionIA,
// numeroDePoidsDeLaVersionIA (moteur/historique-profil-ia.js), suffixeDeLaVersionDuProfil (moteur/ia.js) viennent de
// fichiers charges avant celui-ci ; lireNomAuteurIA (interface/fichiers-profils-ia.js), listerPartiesEnregistrees
// (interface/sauvegarde.js) ne servent qu'une fois la page chargee.

// Le registre des Pn (moteur/noms-ia.js) : jeu d'ajouts -> numero, sur cet appareil
// (« Exporter tout » l'emporte, comme toute donnee « kaah- ») ; ceux des profils integres
// sont fixes, les memes partout (NUMEROS_FIXES_DES_AJOUTS).
const CLE_NUMEROS_DES_AJOUTS = 'kaah-numeros-des-ajouts';

function lireRegistreDesAjouts() {
  try {
    const lu = JSON.parse(window.localStorage.getItem(CLE_NUMEROS_DES_AJOUTS) ?? '{}');
    return lu && typeof lu === 'object' && !Array.isArray(lu) ? lu : {};
  } catch {
    return {};
  }
}

// Le Pn des ajouts de `poids` (null sans ajout) : le sien, ou le suivant, retenu.
function numeroDesAjoutsDe(poids) {
  const avant = lireRegistreDesAjouts();
  const { registre, numero } = registreAvecLesAjouts(avant, codeDesAjouts(poids));
  if (registre !== avant) {
    try {
      window.localStorage.setItem(CLE_NUMEROS_DES_AJOUTS, JSON.stringify(registre));
    } catch {
      // Sans stockage : le numero vaut pour cette fois.
    }
  }
  return numero;
}

const familleDe = (profil) => familleDuProfilIA(profil, numeroDesAjoutsDe(profil.poids));

// Les numeros de jeu de poids deja pris dans la famille de `profil` (un profil de base compte
// pour le premier).
function numerosDePoidsPris(profil, autres) {
  const famille = familleDe(profil);
  return autres.filter((autre) => familleDe(autre) === famille).map((autre) => autre.numeroDePoids ?? 1);
}

// Le numero du prochain jeu de poids de la famille de `profil`, d'apres `autres`.
const numeroDePoidsDansSaFamille = (profil, autres) => numeroDePoidsSuivant(numerosDePoidsPris(profil, autres));

// Mes parties, pour retrouver le _v d'une version quittee avant qu'elle le retienne (moteur/
// historique-profil-ia.js) : lues une seule fois. Ces parties-la sont toutes deja jouees, et
// seuls leur date et leurs machines servent : pas la peine de garder les coups en memoire.
let partiesDesNumerosDePoids = null;
function lirePartiesDesNumerosDePoids() {
  partiesDesNumerosDePoids ??= listerPartiesEnregistrees().map(({ donnees }) => ({ donnees: { Date: donnees?.Date, Machines: donnees?.Machines } }));
  return partiesDesNumerosDePoids;
}

// Le _v de `profil` quand il arrive a sa version courante. Une version deja numerotee reprend le
// sien : le nom revient a l'identique (saab, 2026-11-04), sauf si un autre profil l'a pris depuis.
// Sinon, le suivant, sans reprendre celui d'une autre version du profil. `avant` : ce profil tel
// qu'il etait (null s'il est nouveau).
function numeroDePoidsDeSaVersion(profil, avant, autres) {
  if (avant && profil.courante === avant.courante) return avant.numeroDePoids;
  const sien = numeroDePoidsDeLaVersionIA(profil, profil.courante, lirePartiesDesNumerosDePoids);
  if (sien && !numerosDePoidsPris(profil, autres).includes(sien)) return sien;
  const versionsNumerotees = profil.historique.filter((version) => version.numeroDePoids);
  return numeroDePoidsDansSaFamille(profil, [...autres, ...(avant ? [avant] : []), ...versionsNumerotees]);
}

// Le profil a sa version `numero`, sous le _v de cette version : aucun si rien ne le dit, plutot
// que celui d'une autre (le _h suffit alors a la reconnaitre).
function profilASaVersion(profil, numero) {
  const numeroDePoids = numero === profil.courante ? profil.numeroDePoids : numeroDePoidsDeLaVersionIA(profil, numero, lirePartiesDesNumerosDePoids) ?? undefined;
  return { ...choisirVersionIA(profil, numero), numeroDePoids };
}

// Le nom d'avant les noms de 2026-10-16 : « Normal v5el_v2 (P7) » (P : son indice).
function libelleAncienProfilIA(profil) {
  if (!profil.indice || profil.nom.endsWith(`_(P${profil.indice})`)) return profil.nom;
  return `${profil.nom} (P${profil.indice})`;
}

// Le nom d'un profil dans les listes (moteur/noms-ia.js) : « Normal v5ElP2_v3 » ; celui
// d'un autre auteur, son nom devant (saab_Normal v5ElP2).
function libelleProfilIA(profil) {
  // Un profil perso a un indice (interface/profils-ia.js) : son jeu de poids en _v ; ceux de KAAH en _k.
  const nom = `${nomAfficheDuProfilIA(profil, numeroDesAjoutsDe(profil.poids), profil.numeroDePoids ?? 1, Boolean(profil.indice))}${profil.issueDuBanc ?? ''}`;
  return profil.auteur && profil.auteur !== lireNomAuteurIA() ? `${profil.auteur}_${nom}` : nom;
}

// Son nom et sa version, comme le nom de sa machine (moteur/ia.js, suffixeDeLaVersionDuProfil) : sous « Normal v5ElP5M12_v2_h2 »,
// « ↳ h1 » se comprend (saab, 2026-11-05 : « je vois profil IA avec ph1 mais pas de ph2 »).
const libelleAvecSaVersion = (profil) =>
  `${libelleProfilIA(profil)}${suffixeDeLaVersionDuProfil({ versionHistorique: profil.versionHistorique, versionProfil: profil.courante })}`;

// Le profil d'une machine en jeu, sur cet appareil (moteur/historique-profil-ia.js).
const retrouverProfilDeLaMachine = (machine) => profilDeLaMachine(machine, listerProfilsIA());

// Son infobulle, partout ou il se montre (saab : « montrer tous les suffixes cachés par
// Pn ») : ses ajouts en clair, son ancien nom, puis tous ses reglages en une colonne
// (saab, 2026-10-18 ; moteur/historique-profil-ia.js, lignesDesReglagesIA). Une ancienne version
// (versionHistorique) : son nom avec son _h, et jamais les notes de la version courante.
function infobulleDuProfilIA(profil) {
  const ancien = profil.versionHistorique ? '' : `${profil.ancienNom && profil.ancienNom !== libelleProfilIA(profil) ? ` — ancien nom : ${profil.ancienNom}` : ''}${profil.nom === nomDuProfilIAParDefaut() ? ' — IA par défaut' : ''}`;
  return `${libelleAvecSaVersion(profil)} = ${profil.style === 'agressif' ? 'Agr' : profil.style === 'defensif' ? 'Def' : 'Nor'} ${suffixeDeVersionIA(profil)}${ancien}\n\n${lignesDesReglagesIA(profil).join('\n')}`;
}

// L'IA par defaut en couleur, partout ou un profil se montre (saab, 2026-10-18 : « mettre en
// orange l'IA par défaut, partout » ; en marron depuis le 2026-10-22, l'orange disant deja
// « retouche » ; styles.css, .profil-ia-par-defaut) : `nom`, le nom
// du profil de l'element (une valeur de liste « nom#v3 » : son profil) ; `nomParDefaut` : celui de KAIGA pour ses listes
// (saab, 2026-12-02 : « il doit être sur Nor qui est le profil par défaut et le mettre en marron comme dans KAI »).
// Sur telephone, une liste deroulante n'a pas de couleurs (saab, 2026-10-22 : « sur tél le choix
// n'a pas de couleur donc impossible de savoir laquelle c'est ») : l'option le dit aussi en mots.
const MARQUE_DU_PROFIL_PAR_DEFAUT = ' (défaut)';
function marquerSiProfilParDefaut(element, nom, nomParDefaut = nomDuProfilIAParDefaut()) {
  const parDefaut = String(nom).split('#v')[0] === nomParDefaut;
  element.classList.toggle('profil-ia-par-defaut', parDefaut);
  if (element.tagName !== 'OPTION') return;
  const texte = element.textContent.replace(MARQUE_DU_PROFIL_PAR_DEFAUT, '');
  element.textContent = parDefaut ? `${texte}${MARQUE_DU_PROFIL_PAR_DEFAUT}` : texte;
}

// Une liste de profils : fermee, elle est marron quand l'IA par defaut y est choisie.
function suivreLeProfilParDefaut(select, nomParDefaut = null) {
  const leDefaut = () => nomParDefaut ?? nomDuProfilIAParDefaut();
  marquerSiProfilParDefaut(select, select.value, leDefaut());
  if (select.dataset.suitLeProfilParDefaut) return;
  select.dataset.suitLeProfilParDefaut = 'oui';
  select.addEventListener('change', () => marquerSiProfilParDefaut(select, select.value, leDefaut()));
}

// Le profil a jouer en machine : avec son Pn (et, pour une ancienne version, son numero
// dans l'historique : _h).
const profilPourUneMachine = (profil, versionHistorique) => ({ ...profil, numeroDesAjouts: numeroDesAjoutsDe(profil.poids), ...(versionHistorique ? { versionHistorique } : {}) });

// Les profils dans l'ordre de Profils IA compares (saab, 2026-10-17 : « mettre partout le
// même ordre des profils IA que celui de Profils IA comparés ») : Agr, Nor, Def, la
// version, l'elagage, puis leurs Pn et _v (moteur/profils-ia.js, profilsIADansLOrdre) —
// chacun avec son Pn.
const listerProfilsIADansLOrdre = () => profilsIADansLOrdre(listerProfilsIA().map((profil) => ({ ...profil, numeroDesAjouts: numeroDesAjoutsDe(profil.poids) })));
