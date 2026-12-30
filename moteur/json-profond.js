// ECRIRE EN TEXTE une partie tres longue (saab, 2026-12-30 : « j'ai tjs ce message [stockage plein] et tr s'incrémente bien,
// pourquoi? »). Dans l'arbre d'une partie, chaque coup est range dans le precedent : a 791 tours, le navigateur refusait de l'ecrire
// (« Maximum call stack size exceeded »), alors qu'il la relit sans limite. KAAH croyait le stockage plein, et vider n'y changeait rien.
//
// Toute partie, ou liste de parties, s'ecrit donc par texteJson, jamais par JSON.stringify seul.
//
// Pas d'import ni d'export (voir moteur/plateau.js).

// Le meme texte que JSON.stringify(valeur), quelle que soit la profondeur.
function texteJson(valeur) {
  try {
    return JSON.stringify(valeur);
  } catch (erreur) {
    if (!(erreur instanceof RangeError)) throw erreur;
    return texteJsonSansRecursion(valeur);
  }
}

// Plus lent que le navigateur : seulement quand lui refuse. `aEcrire` : ce qui reste, le prochain au bout — un morceau de texte deja
// pret ({ texte }) ou une valeur ({ valeur }). Des donnees simples seulement, comme celles d'une partie : ni Date, ni toJSON.
function texteJsonSansRecursion(valeur) {
  const morceaux = [];
  const aEcrire = [{ valeur }];
  while (aEcrire.length > 0) {
    const suivant = aEcrire.pop();
    if (suivant.texte !== undefined) {
      morceaux.push(suivant.texte);
    } else if (suivant.valeur === null || typeof suivant.valeur !== 'object') {
      // Dans un tableau, undefined s'ecrit null ; dans un objet, son champ est deja laisse de cote.
      morceaux.push(JSON.stringify(suivant.valeur) ?? 'null');
    } else {
      const estTableau = Array.isArray(suivant.valeur);
      const cles = estTableau ? [...suivant.valeur.keys()] : Object.keys(suivant.valeur).filter((cle) => suivant.valeur[cle] !== undefined);
      morceaux.push(estTableau ? '[' : '{');
      aEcrire.push({ texte: estTableau ? ']' : '}' });
      for (let rang = cles.length - 1; rang >= 0; rang--) {
        const cle = cles[rang];
        aEcrire.push({ valeur: suivant.valeur[cle] }, { texte: `${rang > 0 ? ',' : ''}${estTableau ? '' : `${JSON.stringify(cle)}:`}` });
      }
    }
  }
  return morceaux.join('');
}
