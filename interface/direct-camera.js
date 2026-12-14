// La camera, pour lire un QR sans quitter KAAH. Autorisee, elle fait aussi que le navigateur donne la vraie adresse Wi-Fi de
// l'appareil au lieu de la masquer (verifie par saab le 2026-12-13 : sans cela, PC et telephone ne se trouvent pas).
//
// Pas d'import ni d'export (voir moteur/plateau.js) : aucune dependance.

const DELAI_ENTRE_DEUX_LECTURES_MS = 250;

function demarrerLecteurDeQr(video) {
  let flux = null;

  async function autoriser() {
    if (flux) return true;
    try {
      flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    } catch {
      flux = null; // refusee, absente, ou page ouverte sans https
    }
    return Boolean(flux);
  }
  function arreter() {
    flux?.getTracks().forEach((piste) => piste.stop());
    flux = null;
    video.srcObject = null;
  }
  // Lit jusqu'a ce que `garder(texte)` soit vrai, ou qu'on arrete.
  async function lire(garder) {
    video.srcObject = flux;
    await video.play();
    const lecteur = new BarcodeDetector({ formats: ['qr_code'] });
    while (flux) {
      const codes = await lecteur.detect(video).catch(() => []);
      if (codes.some(({ rawValue }) => garder(rawValue))) break;
      await new Promise((suite) => setTimeout(suite, DELAI_ENTRE_DEUX_LECTURES_MS));
    }
    arreter();
  }
  return { saitLire: () => 'BarcodeDetector' in window, autoriser, lire, arreter };
}
