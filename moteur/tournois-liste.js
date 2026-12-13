// LA LISTE DES TOURNOIS de l'appareil (saab, 2026-12-10 : « Ajouter un champ Lieu pour l'organisateur, qui servira à
// la recherche des tournoi d'un même lieu, donc faire un tableau, voir si on peu aussi trier par d'autres mot, par ex.
// découverte si plusieurs lieu ont découverte »). Pur : interface/tournois-liste.js la garde et l'affiche.
//
// Chaque tournoi y reste, fini ou non : commencer un nouveau tournoi n'efface plus l'ancien. Il s'y retrouve par sa
// cle (cleDuTournoi).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : estUnTournoiLisible, rondesSuisses, rondeComplete (moteur/tournoi-suisse.js),
// systemeDuTournoi (moteur/tournoi-classement.js), vainqueurDuTournoi (moteur/tournoi-finale.js)
// et FORME_ABALONE, FORME_GRAND_ABALONE (moteur/plateau.js) viennent de fichiers charges avant celui-ci.

// Sa marque unique (donnee a sa creation : deux organisateurs ont chacun leur n° 1), sinon son numero ou son nom
// pour un tournoi d'avant.
const cleDuTournoi = (tournoi) => String(tournoi.identifiant ?? tournoi.numero ?? tournoi.nom);

// Le plateau du tournoi (saab : « dans le tri il faut aussi Abalone/Ga, et variantes ») ; un tournoi d'avant ce champ
// se lit aux billes d'une victoire (FORME_ABALONE, FORME_GRAND_ABALONE : moteur/plateau.js).
const plateauDuTournoi = (tournoi) =>
  tournoi.plateau ?? (tournoi.billesPourGagner === FORME_GRAND_ABALONE.ejectionsPourGagner ? FORME_GRAND_ABALONE : FORME_ABALONE).nom;

// Tous les { plateau, variante } du tournoi apres le premier : les suivants, ceux de chaque ronde (moteur/tournoi-marathon.js).
const choixDuTournoi = (tournoi) => [...(tournoi.variantesSuivantes ?? []), ...tournoi.rondes.flatMap((ronde) => [ronde, ...(ronde.suite ?? [])])];
// Ceux de ses variantes suivantes et de ses rondes aussi (moteur/tournoi-marathon.js) : « Abalone, Grand Abalone ».
// Tout en PZL : ceux de ses PZL (moteur/tournoi-tout-pzl.js).
const plateauxDesPzl = (tournoi) => (systemeDuTournoi(tournoi) === 'pzl' ? tournoi.rondes.flatMap(({ pzl }) => (pzl?.puzzles ?? []).map(({ plateau }) => plateau)) : []);
const plateauxDuTournoi = (tournoi) => [...new Set(plateauxDesPzl(tournoi))].join(', ') || [...new Set([plateauDuTournoi(tournoi), ...choixDuTournoi(tournoi).map(({ plateau }) => plateau).filter(Boolean)])].join(', ');

// Sa variante ; sans variante notee, celles des parties jointes (chacune une fois).
function varianteDuTournoi(tournoi) {
  // Les suivantes et celles des rondes aussi (moteur/tournoi-marathon.js).
  const choisies = [...new Set([tournoi, ...choixDuTournoi(tournoi)].map(({ variante }) => variante).filter(Boolean))];
  if (choisies.length) return choisies.join(', ');
  const variantes = new Set();
  for (const fichier of tournoi.fichiersDesParties ?? []) {
    try {
      const variante = JSON.parse(fichier.texte).VariantName;
      if (variante) variantes.add(String(variante));
    } catch {
      // un fichier illisible ne dit rien
    }
  }
  return [...variantes].sort().join(', ');
}

// Les rondes appariees, sans la phase finale ; en toutes rondes, appariees des le debut : celles qui sont finies.
function rondesAvancees(tournoi) {
  if (systemeDuTournoi(tournoi) === 'elimination') return tournoi.rondes.length;
  const rondes = rondesSuisses(tournoi);
  return (systemeDuTournoi(tournoi) === 'toutesRondes' ? rondes.filter(rondeComplete) : rondes).length;
}

// Une ligne du tableau : ce qu'on cherche et ce qu'on trie.
function ligneDuTournoi(tournoi) {
  return {
    cle: cleDuTournoi(tournoi),
    numero: tournoi.numero ?? null,
    nom: tournoi.nom,
    lieu: tournoi.lieu ?? '',
    plateau: plateauxDuTournoi(tournoi),
    variante: varianteDuTournoi(tournoi),
    date: tournoi.date ?? '',
    joueurs: tournoi.joueurs.length,
    rondes: `${rondesAvancees(tournoi)}/${tournoi.rondesPrevues}`,
    premier: vainqueurDuTournoi(tournoi) ?? '', // moteur/tournoi-finale.js : celui de la finale s'il y en a une
  };
}

// Sans accent ni casse : « découverte » se trouve en tapant « decouverte ».
const sansAccent = (texte) => String(texte).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Chaque mot tape doit etre quelque part : numero, nom, lieu, plateau, variante, date ou un joueur. Rien de tape : tous.
function tournoisCorrespondants(tournois, recherche) {
  const mots = sansAccent(recherche).split(/\s+/).filter(Boolean);
  return tournois.filter((tournoi) => {
    const texte = sansAccent([tournoi.numero ?? '', tournoi.nom, tournoi.lieu ?? '', plateauxDuTournoi(tournoi), varianteDuTournoi(tournoi), tournoi.date ?? '', ...tournoi.joueurs].join(' '));
    return mots.every((mot) => texte.includes(mot));
  });
}

// `sens` : 1 croissant, -1 decroissant. Les nombres comme des nombres, les textes sans accent ni casse.
function trierLesLignes(lignes, colonne, sens) {
  const valeur = (ligne) => ligne[colonne] ?? '';
  const comparer = (a, b) =>
    typeof valeur(a) === 'number' && typeof valeur(b) === 'number' ? valeur(a) - valeur(b) : sansAccent(valeur(a)).localeCompare(sansAccent(valeur(b)));
  return [...lignes].sort((a, b) => sens * comparer(a, b));
}

// La liste avec ce tournoi a jour : a la place de celui de meme cle, sinon au bout.
function rangerLeTournoi(tournois, tournoi) {
  const cle = cleDuTournoi(tournoi);
  return tournois.some((autre) => cleDuTournoi(autre) === cle) ? tournois.map((autre) => (cleDuTournoi(autre) === cle ? tournoi : autre)) : [...tournois, tournoi];
}

// Les tournois d'un fichier : une liste (Exporter de « Mes tournois », saab : « exporter plusieurs tournoi d'un coup »),
// ou un seul (Exporter du tournoi). Ce qui n'est pas un tournoi est laisse.
const tournoisDuFichier = (contenu) => [].concat(contenu ?? []).filter(estUnTournoiLisible);

// Le lieu en plusieurs noms (saab : « pour le lieu, pouvoir mettre plusieurs noms, par ex. Pays/ville/lieu ») : du
// plus large au plus precis, si bien que le tri par lieu range par pays, puis par ville.
const SEPARATEUR_DU_LIEU = '/';
const lieuNettoye = (texte) =>
  String(texte)
    .split(SEPARATEUR_DU_LIEU)
    .map((morceau) => morceau.trim().replace(/\s+/g, ' '))
    .filter(Boolean)
    .join(SEPARATEUR_DU_LIEU);

// Les choix d'un champ du lieu (saab : « garder en mémoire la liste de noms utilisé Pays/ville/lieu », « pour choisir
// sans écrire », en « 3 champs ») : ce qui a suivi, dans les tournois, les morceaux `avant` (aucun : les pays ; le pays :
// ses villes ; le pays et la ville : ses clubs). Sans accent ni casse ; la premiere ecriture rencontree est gardee.
function choixDuLieu(tournois, avant) {
  const debut = avant.map(sansAccent);
  const choix = new Map();
  for (const tournoi of tournois) {
    const morceaux = lieuNettoye(tournoi.lieu ?? '').split(SEPARATEUR_DU_LIEU);
    const suivant = morceaux[avant.length];
    if (!suivant || debut.some((morceau, index) => sansAccent(morceaux[index]) !== morceau)) continue;
    if (!choix.has(sansAccent(suivant))) choix.set(sansAccent(suivant), suivant);
  }
  return [...choix.values()].sort((a, b) => sansAccent(a).localeCompare(sansAccent(b)));
}

// Le lieu tape dans les trois champs (Pays, Ville, Club) : comme on l'ecrirait en un seul, France/Lyon/Club du Parc.
const lieuDesChamps = (champs) => lieuNettoye(champs.join(SEPARATEUR_DU_LIEU));
