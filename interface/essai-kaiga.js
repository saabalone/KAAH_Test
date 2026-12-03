// La boite « Essai sur la position du plateau » de KAIGA, dans Reglages > Machine > KAIGA (saab, 2026-12-02 : « Essai sur la
// position pour KAIGA », « Il faut faire tout GA comme Abalone ») : comme celle de KAI++ (interface/essai-ia.js), avec les poids
// AFFICHES — retouches en orange comprises, rien n'est enregistre — chaque coup de la position, classe par ce que KAIGA en pense
// juste apres, et ce qu'il change a chaque terme de son evaluation ; a cote, sa vraie recherche au niveau 2 (en tours), coup par
// coup. Toucher un coup le met en orange et le garde juste sous le premier. Recalcule a chaque retouche, et a chaque changement de
// position du plateau tant que la boite est ouverte (case « Essai sur position » de Reflexion IA, index.html).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : coupsDeLEssaiKaiga, lignesDeLEssaiKaiga (moteur/essai-kaiga.js),
// TERMES_KAIGA, LIBELLES_DES_POIDS_KAIGA, groupeDuPoidsKaiga, lireTermesKaiga, lireReponseKaiga, texteDesPoidsKaiga,
// profondeurDeKaiga, COUPS_PAR_TOUR_KAIGA (moteur/kaiga.js), ecrirePosition (moteur/notation.js), creerKaiga (interface/kaiga.js),
// texteValeurEssai, ligneDeTableau (interface/essai-ia-colonnes.js), libelleEvaluation (moteur/ia.js), numeroDeTour
// (moteur/arbre.js), NOM_CAMP (rendu/ejections.js), MILLISECONDES_PAR_SECONDE (interface/ia-reflexion.js),
// doublerBoutonsPlateau (interface/disposition.js), colorerSelonLeGroupe (interface/groupes-ia.js) viennent de fichiers
// charges avant celui-ci.

const NIVEAU_RECHERCHE_ESSAI_KAIGA = 2;
const REFLEXION_ESSAI_KAIGA_S = 20;
const VERIFICATION_POSITION_ESSAI_KAIGA_MS = 300;

// `elements` : { boite (<details>), position (<p>), recherche (<p>), coups (<table>), navigation (les doubles des boutons du
// plateau) } ; `obtenirEtat()` : { etat, coupsJoues, avantLeTour } (la position d'avant le tour a son 2e coup, sinon ''), ou null.
// Renvoie { actualiser(valeurs) } — `valeurs` : { style, poids } (le brouillon ou le profil).
function demarrerEssaiKaiga(elements, obtenirEtat) {
  let valeursMontrees = null;
  let etatMontre = null;
  let coupChoisi = null; // le texte du coup touche (en orange)
  let demande = 0; // numero de la demande qui compte encore
  let kaiga = null; // son worker, cree a la premiere demande
  const actualiserNavigation = doublerBoutonsPlateau(elements.navigation);

  function afficherLignes(lignes, joue) {
    const entete = ligneDeTableau(['#', 'Coup', `Niv. ${NIVEAU_RECHERCHE_ESSAI_KAIGA}`, 'Après', ...TERMES_KAIGA.map((terme) => LIBELLES_DES_POIDS_KAIGA[terme]?.[0] ?? terme)], 'th');
    TERMES_KAIGA.forEach((terme, rang) => colorerSelonLeGroupe(entete.children[rang + 4], groupeDuPoidsKaiga(terme)));
    const rangees = lignes.map((ligne, rang) => {
      const recherche = ligne.recherche === null ? '' : `${ligne.exacte ? '' : '≤ '}${texteValeurEssai(ligne.recherche)}`;
      const tr = ligneDeTableau([String(rang + 1), ligne.texte, recherche, texteValeurEssai(ligne.valeur), ...TERMES_KAIGA.map((terme) => texteValeurEssai(ligne.ecarts[terme]))]);
      tr.dataset.coup = ligne.texte;
      tr.classList.toggle('essai-coup-choisi', rang === 0);
      tr.classList.toggle('essai-coup-touche', ligne.texte === coupChoisi && rang > 0);
      tr.classList.toggle('essai-coup-niveau-3', ligne.texte === joue);
      tr.title = 'Toucher pour suivre ce coup (en orange)';
      tr.addEventListener('click', () => {
        coupChoisi = coupChoisi === ligne.texte ? null : ligne.texte;
        afficherLignes(lignes, joue);
      });
      return tr;
    });
    // Sous le premier : le coup de la recherche, puis le coup touche.
    const remonter = (texte) => {
      const index = rangees.findIndex((tr, rang) => rang > 0 && tr.dataset.coup === texte);
      return index > 0 ? rangees.splice(index, 1) : [];
    };
    rangees.splice(1, 0, ...remonter(joue), ...remonter(coupChoisi));
    elements.coups.replaceChildren(entete, ...rangees);
  }

  // Les termes de chaque coup (tout de suite), puis la recherche (qui complete la colonne Niv.) ; abandonnees des qu'une autre
  // demande commence (retouche, autre position).
  async function calculer({ poids }, { etat, avantLeTour }) {
    const numero = ++demande;
    kaiga?.interrompre(); // une recherche d'avant ne sert plus
    kaiga ??= creerKaiga();
    const coups = coupsDeLEssaiKaiga(etat);
    const joueurNoir = etat.joueurAuTrait === 'noir';
    const textePoids = texteDesPoidsKaiga(poids);
    const termes = lireTermesKaiga(await kaiga.termes({ positions: [ecrirePosition(etat), ...coups.map((coup) => coup.position)].join('\n'), joueurNoir, poids: textePoids }));
    if (numero !== demande) return;
    afficherLignes(lignesDeLEssaiKaiga(coups, termes, null), null);
    elements.recherche.textContent = `Niveau ${NIVEAU_RECHERCHE_ESSAI_KAIGA} : cherche…`;
    const debut = performance.now();
    const coupsRestants = etat.coupsRestantsAuTrait ?? COUPS_PAR_TOUR_KAIGA;
    const texte = await kaiga.chercher({ position: ecrirePosition(etat), joueurNoir, coupsRestants, profondeur: profondeurDeKaiga(NIVEAU_RECHERCHE_ESSAI_KAIGA, coupsRestants), dureeMs: REFLEXION_ESSAI_KAIGA_S * MILLISECONDES_PAR_SECONDE, historique: '', avantLeTour, poids: textePoids });
    if (numero !== demande) return;
    const lu = lireReponseKaiga(etat, texte);
    if (!lu) return (elements.recherche.textContent = `Niveau ${NIVEAU_RECHERCHE_ESSAI_KAIGA} : pas de réponse.`);
    const duree = ((performance.now() - debut) / MILLISECONDES_PAR_SECONDE).toFixed(1);
    elements.recherche.textContent = `Niveau ${NIVEAU_RECHERCHE_ESSAI_KAIGA} (${lu.profondeur} tours, ${duree} s) : ${lu.texte}, ${libelleEvaluation(lu.evaluation)}`;
    afficherLignes(lignesDeLEssaiKaiga(coups, termes, lu.detail), lu.texte);
  }

  function afficher() {
    const position = obtenirEtat();
    if (position?.etat !== etatMontre) coupChoisi = null;
    etatMontre = position?.etat ?? null;
    if (!position || position.etat.vainqueur) {
      demande++;
      elements.position.textContent = 'Pas de coup à essayer sur la position du plateau.';
      elements.recherche.textContent = '';
      elements.coups.replaceChildren();
      return;
    }
    elements.position.textContent = `${NOM_CAMP[position.etat.joueurAuTrait]} joue (tour ${numeroDeTour(position.coupsJoues + 1)}). En vert, le meilleur juste après le coup (« Après ») ; les termes : ce que le coup change. Encadré : le coup de sa recherche au niveau ${NIVEAU_RECHERCHE_ESSAI_KAIGA} ; « Niv. ${NIVEAU_RECHERCHE_ESSAI_KAIGA} » : ce qu'elle donne à chaque coup (≤ : il vaut au plus cela).`;
    calculer(valeursMontrees, position);
  }

  function actualiser(valeurs) {
    valeursMontrees = valeurs;
    if (elements.boite.open) afficher();
  }

  elements.boite.addEventListener('toggle', () => {
    if (elements.boite.open && valeursMontrees) afficher();
    else if (!elements.boite.open) {
      demande++;
      kaiga?.interrompre();
    }
  });

  // La position du plateau a change (navigation, coup joue) : l'essai suit, tant qu'on le voit.
  setInterval(() => {
    if (!valeursMontrees || !elements.boite.open || elements.boite.closest('dialog')?.open === false) return;
    actualiserNavigation();
    if (obtenirEtat()?.etat !== etatMontre) afficher();
  }, VERIFICATION_POSITION_ESSAI_KAIGA_MS);

  return { actualiser };
}
