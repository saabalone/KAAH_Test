// Le TRADUCTEUR (saab, 2026-12-04 : une version espagnole) : une fonction pure, un texte francais affiche -> le meme dans une autre
// langue, ou null s'il n'est pas connu. Elle cherche le texte tel quel (le dictionnaire de la langue), puis les messages a valeurs
// (donnees/messages-traduits.js, qui dit comment ils s'ecrivent). interface/langue.js l'applique a la page.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

// Les noms par defaut des joueurs s'affichent dans la langue ; le nom enregistre reste Joueur_1 (les fichiers de KAAWA).
const NOM_PAR_DEFAUT_DU_JOUEUR = /\bJoueur_(?=\d)/g;
const MARQUES_DU_MESSAGE = /\{(\d+)(\*?)\}|\[(\p{L}+)\]/gu;
const VALEURS_DE_LA_TRADUCTION = /\{(\d+)(?:\|([^|}]*)\|([^}]*))?\}/g;

const LIBELLE_ET_VALEUR = /^(.+?) : (.+)$/;

// Une seule sorte d'apostrophe et d'espace : le code ecrit les deux.
const texteRegulier = (texte) => texte.replaceAll('’', "'").replace(/\s+/g, ' ').trim();
const pourUneRegle = (texte) => texte.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Un message francais a valeurs : son debut fixe (pour l'ecarter sans essayer la regle), sa regle, et l'ordre de ses valeurs.
function modeleDuMessage(francais) {
  const texte = texteRegulier(francais);
  const valeurs = [];
  let regle = '';
  let fin = 0;
  for (const marque of texte.matchAll(MARQUES_DU_MESSAGE)) {
    const [entiere, numero, peutEtreVide, lettres] = marque;
    regle += pourUneRegle(texte.slice(fin, marque.index));
    fin = marque.index + entiere.length;
    if (lettres) regle += `(?:${lettres})?`;
    else {
      valeurs.push(numero);
      regle += peutEtreVide ? '(.*?)' : '(.+?)';
    }
  }
  return { debut: texte.split(/[{[]/)[0], regle: new RegExp(`^${regle}${pourUneRegle(texte.slice(fin))}$`), valeurs };
}

// `dictionnaire` : { francais: traduit } ; `messages` : [[francais, traduit]] ; `langue` : { joueur: 'Player_', virguleDecimale }.
function creerTraducteur(dictionnaire, messages, langue) {
  const fixes = new Map();
  const modeles = [];
  for (const [francais, traduit] of messages) {
    if (/[{[]/.test(francais)) modeles.push({ ...modeleDuMessage(francais), traduit: traduit.trim() });
    else fixes.set(texteRegulier(francais), traduit.trim());
  }
  for (const [francais, traduit] of Object.entries(dictionnaire)) fixes.set(texteRegulier(francais), traduit.trim());
  const enMinuscules = new Map([...fixes].map(([francais, traduit]) => [francais.toLowerCase(), traduit.toLowerCase()]));

  // Une valeur dans un message : un texte connu (« Noir », « jaune »), une liste de textes connus, un nombre ; sinon telle quelle.
  function valeurTraduite(valeur) {
    const connue = (texte) => chercher(texteRegulier(texte)) ?? enMinuscules.get(texteRegulier(texte)) ?? null;
    const morceaux = valeur.split(', ');
    const traduite = connue(valeur) ?? (morceaux.length > 1 && morceaux.every((morceau) => connue(morceau) !== null) ? morceaux.map(connue).join(', ') : null);
    if (traduite !== null) return /^\s/.test(valeur) ? ` ${traduite}` : traduite;
    return langue.virguleDecimale ? valeur : valeur.replace(/^(\d+),(\d+)(?=\D|$)/, '$1.$2');
  }

  function chercher(texte) {
    const fixe = fixes.get(texte);
    if (fixe !== undefined) return fixe;
    for (const { debut, regle, valeurs, traduit } of modeles) {
      const trouve = texte.startsWith(debut) ? regle.exec(texte) : null;
      if (!trouve) continue;
      const parNumero = Object.fromEntries(valeurs.map((numero, rang) => [numero, trouve[rang + 1]]));
      const resultat = traduit.replace(VALEURS_DE_LA_TRADUCTION, (marque, numero, un, plusieurs) => {
        if (un === undefined) return valeurTraduite(parNumero[numero]);
        return parNumero[numero] === '1' ? un : plusieurs;
      });
      // La traduction commence par une valeur (« Ceinture jaune » -> « yellow belt ») : la majuscule du debut reste.
      return /^\p{Lu}/u.test(texte) ? resultat.replace(/^\p{Ll}/u, (lettre) => lettre.toUpperCase()) : resultat;
    }
    return null;
  }

  // Le detail d'un profil (une infobulle) : chaque ligne a part, « libelle : valeur » quand le libelle est connu.
  function chercherParLigne(texte) {
    const lignes = texte.split('\n').map((ligne) => {
      const connue = chercher(texteRegulier(ligne));
      const libelle = LIBELLE_ET_VALEUR.exec(ligne);
      const traduit = connue === null && libelle ? chercher(texteRegulier(libelle[1])) : null;
      return connue ?? (traduit === null ? ligne : `${traduit}: ${valeurTraduite(libelle[2])}`);
    });
    return lignes.join('\n');
  }

  // Les espaces du bord restent, sauf devant « : », que le francais seul ecarte du mot.
  return function traduire(texte) {
    const coeur = texte.trim();
    if (!coeur) return null;
    const traduit = (chercher(texteRegulier(coeur)) ?? (coeur.includes('\n') ? chercherParLigne(coeur) : coeur)).replace(NOM_PAR_DEFAUT_DU_JOUEUR, langue.joueur);
    if (traduit === coeur) return null;
    const [avant, apres] = [texte.slice(0, texte.indexOf(coeur)), texte.slice(texte.indexOf(coeur) + coeur.length)];
    return (/^[:;]/.test(traduit) ? '' : avant) + traduit + apres;
  };
}
