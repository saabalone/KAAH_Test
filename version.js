// La version de KAAH_Test que fait tourner cet appareil : `KAAH_Test_ph21_v1` = la DERNIERE
// PHASE TERMINEE du PLAN (ici 21), puis un numero qui repart de 1 a chaque nouvelle phase
// terminee (ph21_v1, ph21_v2 si on republie sans avoir fini la phase suivante, puis
// ph22_v1...). C'est ce que chaque testeur doit citer dans son rapport. UNE SEULE source :
// l'Aide l'affiche (interface/aide.js) et le service worker en fait le nom de son cache
// (service-worker.js), donc la changer ici a chaque publication suffit — sans cela les
// appareils deja installes garderaient l'ancienne version (cache-first). Les changements de
// chaque version sont dans VERSIONS_TEST.md.
//
// Pas d'import ni d'export (voir moteur/plateau.js).
const PHASE_KAAH_TEST = 32;
const VERSION_KAAH_TEST = 122;
// Les versions de travail entre deux publications (saab, 2026-10-02 : on ne
// publie sur KAAH_Test que quand il le dit) : .2, .3... (saab, 2026-10-22, au lieu de
// bis, ter...) — vide pour publier
// (preparer-kaah-test.js le refuse sinon). Le nom change quand meme : un
// service worker local voit la nouveaute.
const SUFFIXE_VERSION_KAAH_TEST = '';
const NOM_VERSION_KAAH_TEST = `KAAH_Test_ph${PHASE_KAAH_TEST}_v${VERSION_KAAH_TEST}${SUFFIXE_VERSION_KAAH_TEST}`;
// Ce que pese la version a charger, en Mo arrondis au-dessus (saab : « 7 Mo
// pour 6,5 ») : calcule par preparer-kaah-test.js dans la copie publiee,
// annonce par la question de mise a jour (interface/mise-a-jour.js).
const TAILLE_VERSION_KAAH_MO = 11;
