// Le FICHIER My : l'importer (phase 26, la fusion avec les entrees deja la) et l'exporter, octet pour octet comme KAAWA
// (extrait de moteur/positions-my.js, regle des 200 lignes). Pur.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : nomDisponible (moteur/corbeille.js) vient d'un fichier charge avant.

// Fusionne un fichier My importe (KAA_variants_my.json / KAA_PZL_my.json,
// meme format que fichierPositionsMy ecrit) avec les entrees deja
// enregistrees. `champNom` : 'variant_name' ou 'PZL_name'. Renvoie les
// entrees fusionnees (les existantes d'abord, jamais touchees) et la liste
// des renommages faits, pour que l'appelant (interface/positions-my.js)
// puisse les annoncer. Ecart assume avec KAAWA (kaa_menus_ClO_Co.py,
// _merge_json), qui ignore silencieusement un nom deja pris et PERD
// l'entree importee : nomDisponible (moteur/corbeille.js) lui trouve un nom
// libre a la place, decide avec saab (phase 26) — aucune importation ne doit
// faire disparaitre une entree sans le dire.
function fusionnerEntreesMy(existantes, importees, champNom) {
  const nomsPris = existantes.map((entree) => entree[champNom]);
  const renommees = [];
  const ajoutees = importees.map((entree) => {
    const nom = nomDisponible(entree[champNom], nomsPris);
    nomsPris.push(nom);
    if (nom === entree[champNom]) return entree;
    renommees.push({ ancien: entree[champNom], nouveau: nom });
    return { ...entree, [champNom]: nom };
  });
  return { fusionnees: [...existantes, ...ajoutees], renommees };
}

// --- Export -------------------------------------------------------------------------

// JSON a la maniere de json.dumps de Python (separateurs ", " et ": ", caracteres
// accentues laisses tels quels) : le fichier exporte est alors celui de KAAWA,
// octet pour octet — une entree par ligne, comme json_dump_compact_list.
function enJsonCommePython(valeur) {
  if (valeur === null || typeof valeur !== 'object') return JSON.stringify(valeur);
  const champs = Object.entries(valeur).map(([cle, contenu]) => `${JSON.stringify(cle)}: ${enJsonCommePython(contenu)}`);
  return `{${champs.join(', ')}}`;
}

function fichierPositionsMy(entrees) {
  // `importDe` ne sert qu'au rangement de la liste, sur cet appareil (moteur/imports-my.js).
  const lignes = entrees.map(({ importDe, ...entree }) => `  ${enJsonCommePython(entree)}`);
  const corps = lignes.length > 0 ? `${lignes.join(',\n')}\n` : '';
  return `{"content": [\n${corps}]}\n`;
}
