// Dire sur quel profil d'Entrainement on est (saab, 2026-12-03 : « J'avais reréglé les PZL mais comme je n'étais pas sur le
// bon profil ce n'était pas bon, il faudrait […] une alerte qui indique bien sur quel profil on est ») : valider une retouche
// du profil integre passe a une copie, qui ne suit plus « Entraînement de saab ». Rien ne change de profil tout seul.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : profilEntrainementActif, profilEntrainementIntegre,
// estProfilEntrainementIntegre (interface/profils-entrainement.js) viennent de fichiers charges avant celui-ci.

const echapperNomDeProfil = (nom) => String(nom).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

// L'alerte, vide quand le profil actif est l'integre. Son bouton : [data-profil-integre].
function htmlDeLAlerteDuProfil() {
  const actif = profilEntrainementActif().nom;
  if (estProfilEntrainementIntegre(actif)) return '';
  const integre = echapperNomDeProfil(profilEntrainementIntegre().nom);
  return `<p class="alerte-profil-entrainement"><span>⚠ Profil en cours : <b>${echapperNomDeProfil(actif)}</b>. Ce n’est pas <b class="profil-ia-par-defaut">${integre}</b>.</span> <button class="bouton-dialogue" type="button" data-profil-integre title="Joue et montre de nouveau le profil intégré ; l’autre profil reste dans la liste">Revenir à ${integre}</button></p>`;
}

// Les <option> de la liste Profil : l'integre en marron, comme l'IA par defaut.
const optionsDesProfilsEntrainement = (profils, actif) =>
  profils.map(({ nom }) => `<option value="${echapperNomDeProfil(nom)}"${estProfilEntrainementIntegre(nom) ? ' class="profil-ia-par-defaut"' : ''}${nom === actif ? ' selected' : ''}>${echapperNomDeProfil(nom)}</option>`).join('');
