// Le CLAVIER D'ECRAN d'un telephone (saab, 2026-12-04 : « Sur tél en paysage, les btn Joueur 1 / 2 sont cachés par le clavier pour
// écrire et donc on ne voit pas ce qu'on écrit ni les btn des noms ») : il recouvre le bas de la page sans la redimensionner, et une
// boite centree passe dessous. Tant qu'il est ouvert, la boite ou l'on ecrit monte dans la partie visible et s'y limite (styles.css,
// body.clavier-ouvert) ; s'il reste peu de hauteur, la boite du nom se resserre (body.clavier-etroit).
//
// Pas d'import ni d'export (voir moteur/plateau.js).

// En dessous, ce n'est pas un clavier : la barre d'adresse qui se replie.
const HAUTEUR_MINIMALE_DU_CLAVIER_PX = 120;
// Un telephone en paysage, clavier ouvert, en garde entre 100 et 200 ; en portrait, plus de 300.
const HAUTEUR_VISIBLE_ETROITE_PX = 260;
const CHAMPS_SANS_CLAVIER = ['checkbox', 'radio', 'range', 'color', 'file', 'button'];

const ouvreLeClavier = (element) => element?.tagName === 'TEXTAREA' || (element?.tagName === 'INPUT' && !CHAMPS_SANS_CLAVIER.includes(element.type));

// La plus grande hauteur vue dans chaque largeur (portrait, paysage) : certains navigateurs retrecissent la page elle-meme.
const hauteursSansClavier = {};

function ajusterAuClavier() {
  const vue = window.visualViewport;
  hauteursSansClavier[window.innerWidth] = Math.max(hauteursSansClavier[window.innerWidth] ?? 0, window.innerHeight);
  const champ = document.activeElement;
  // Une page agrandie a deux doigts montre aussi moins de hauteur : `scale` la remet a l'echelle.
  const cachee = hauteursSansClavier[window.innerWidth] - vue.height * vue.scale;
  const ouvert = ouvreLeClavier(champ) && Boolean(champ.closest('dialog')) && cachee >= HAUTEUR_MINIMALE_DU_CLAVIER_PX;
  const change = ouvert !== document.body.classList.contains('clavier-ouvert');
  document.body.classList.toggle('clavier-ouvert', ouvert);
  document.body.classList.toggle('clavier-etroit', ouvert && vue.height < HAUTEUR_VISIBLE_ETROITE_PX);
  if (!ouvert) return;
  document.body.style.setProperty('--haut-visible', `${vue.offsetTop}px`);
  document.body.style.setProperty('--hauteur-visible', `${vue.height}px`);
  if (change) champ.scrollIntoView({ block: 'nearest' });
}

if (window.visualViewport) {
  for (const evenement of ['resize', 'scroll']) window.visualViewport.addEventListener(evenement, ajusterAuClavier);
  for (const evenement of ['focusin', 'focusout']) document.addEventListener(evenement, () => setTimeout(ajusterAuClavier));
  ajusterAuClavier();
}
