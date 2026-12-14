// LE RELAIS, vu de KAAH (relais/relais.js ; saab, 2026-12-14) : a distance, les deux appareils entrent dans la meme salle, et chacun
// y recoit les messages de l'autre, chiffres (moteur/secret-direct.js). Le lien d'invitation en donne le secret, garde ici : apres une
// coupure ou une page fermee, chacun rentre dans la salle tout seul, sans nouveau lien.
//
// Pas d'import ni d'export (voir moteur/plateau.js) : ouvrirLeSecret, chiffrer, dechiffrer, nouveauSecret (moteur/secret-direct.js)
// viennent d'un fichier charge avant celui-ci.

const ADRESSE_DU_RELAIS = 'wss://kaah-relais.kaah-jeu.workers.dev'; // donnee par Cloudflare au depot du relais (relais/LISEZMOI.md)
const CLE_RELAIS_D_ESSAI = 'kaah-relais-essai'; // l'adresse d'un relais de cet ordinateur (relais/serveur-essai.js)
const adresseDuRelais = () => localStorage.getItem(CLE_RELAIS_D_ESSAI) ?? ADRESSE_DU_RELAIS;

const DELAI_ENTRE_DEUX_PINGS_MS = 3000;
const PING_SANS_REPONSE_MS = 8000;
const SILENCE_DE_L_AUTRE_S = 9; // trois « ping » manques
const DELAI_AVANT_DE_REVENIR_MS = 3000;
const PRISE_REMPLACEE = 4001; // relais.js : la meme partie, rouverte ailleurs a la meme place
const MILLISECONDES_PAR_SECONDE_DU_RELAIS = 1000;

const CLE_DES_SECRETS = 'kaah-direct-relais';
const SECRETS_GARDES = 30; // parties ; les plus anciennes s'oublient
const lireLesSecrets = () => JSON.parse(localStorage.getItem(CLE_DES_SECRETS) ?? '[]');
// { secret, place } de la partie `cle` ('a' : celui qui a invite, 'b' : l'invite), ou null si elle n'est pas a distance.
const relaisDeLaPartie = (cle) => lireLesSecrets().find((garde) => garde.cle === cle) ?? null;
function garderLeRelais(cle, { secret, place }) {
  const autres = lireLesSecrets().filter((garde) => garde.cle !== cle);
  localStorage.setItem(CLE_DES_SECRETS, JSON.stringify([{ cle, secret, place }, ...autres].slice(0, SECRETS_GARDES)));
}
function oublierLeRelais(cle) {
  localStorage.setItem(CLE_DES_SECRETS, JSON.stringify(lireLesSecrets().filter((garde) => garde.cle !== cle)));
}

// Entre dans la salle et y reste, en y revenant apres chaque coupure, jusqu'a fermer().
// `surEtat` : 'attente' (seul dans la salle), 'injoignable' (pas encore entre), 'connecte', 'silence' avec ses secondes, 'retour',
// ou 'coupe' (la partie est rouverte ailleurs a cette place).
function entrerAuRelais({ secret, place }, { surEtat, surMessage }) {
  const secretOuvert = ouvrirLeSecret(secret);
  let prise = null;
  let ferme = false;
  let ensemble = false; // les deux sont dans la salle et se parlent
  let dejaEnsemble = false;
  let silenceDepuis = null;
  let pingDepuis = null;
  let suite = Promise.resolve(); // chiffrer prend un instant : les messages gardent leur ordre
  let reception = Promise.resolve();
  const estEntre = () => prise?.readyState === WebSocket.OPEN;

  function separer(secondes = 0) {
    if (!dejaEnsemble) return surEtat(estEntre() ? 'attente' : 'injoignable');
    if (ensemble || silenceDepuis === null) silenceDepuis = Date.now() - secondes * MILLISECONDES_PAR_SECONDE_DU_RELAIS;
    ensemble = false;
    surEtat('silence', Math.round((Date.now() - silenceDepuis) / MILLISECONDES_PAR_SECONDE_DU_RELAIS));
  }
  function reunir() {
    if (ensemble) return;
    ensemble = true;
    silenceDepuis = null;
    surEtat(dejaEnsemble ? 'retour' : 'connecte');
    dejaEnsemble = true;
  }
  // Ce que dit la salle elle-meme ; `silence` : les secondes depuis le dernier signe de l'autre.
  function ecouterLaSalle({ presents, silence = 0 }, revenu) {
    if (presents < 2 || silence >= SILENCE_DE_L_AUTRE_S) return separer(silence);
    if (revenu && ensemble) ensemble = false; // l'autre a change de prise entre-temps : refaire le point avec lui
    reunir();
  }

  async function entrer() {
    const { salle, cle } = await secretOuvert;
    if (ferme) return;
    const celleCi = new WebSocket(`${adresseDuRelais()}/salle/${salle}?place=${place}`);
    prise = celleCi;
    celleCi.onopen = () => {
      pingDepuis = null;
    };
    celleCi.onmessage = ({ data }) => {
      if (celleCi !== prise) return;
      if (data === 'pong') pingDepuis = null;
      else
        reception = reception.then(async () => {
          if (celleCi !== prise) return;
          if (data.startsWith('{')) return ecouterLaSalle(JSON.parse(data), !data.includes('silence'));
          const message = await dechiffrer(cle, data);
          if (message && celleCi === prise) surMessage(message);
        }).catch((erreur) => console.error('Message du relais :', erreur));
    };
    celleCi.onclose = ({ code }) => {
      if (celleCi !== prise || ferme) return;
      if (code === PRISE_REMPLACEE) {
        fermer();
        return surEtat('coupe');
      }
      separer();
      setTimeout(() => celleCi === prise && !ferme && entrer(), DELAI_AVANT_DE_REVENIR_MS);
    };
  }
  // Une prise coupee sans un mot (reseau perdu) ne se ferme pas d'elle-meme : le « ping » sans reponse le dit.
  let tours = 0;
  const minuterie = setInterval(() => {
    if (!estEntre()) return separer();
    if (pingDepuis && Date.now() - pingDepuis > PING_SANS_REPONSE_MS) {
      const perdue = prise;
      perdue.onclose = perdue.onmessage = null;
      perdue.close();
      separer();
      return entrer();
    }
    prise.send('ping');
    pingDepuis ??= Date.now();
    if (tours++ % 2 === 0) prise.send('etat');
  }, DELAI_ENTRE_DEUX_PINGS_MS);
  function fermer() {
    ferme = true;
    clearInterval(minuterie);
    const derniere = prise;
    suite.then(() => derniere?.close());
  }
  entrer();

  return {
    secret,
    place,
    fermer,
    estFerme: () => ferme,
    estOuvert: () => ensemble,
    estEntre,
    envoyer(message) {
      const celleCi = prise;
      suite = suite.then(async () => {
        const texte = await chiffrer((await secretOuvert).cle, message);
        if (celleCi?.readyState === WebSocket.OPEN) celleCi.send(texte);
      });
    },
  };
}
