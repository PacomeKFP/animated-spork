const MESURE = 100;
/** Volume au-dessous duquel personne ne parle. */
const SEUIL = 0.015;
const PAUSE = 700;
const DEBIT = 32_000;
const DUREES = { courte: 5_000, longue: 25_000 };

type Passage = { appareil: MediaRecorder; debut: number; calme: number; parle: boolean };

function ouvrir(flux: MediaStream, recevoir: (son: Blob) => void): Passage {
  const passage: Passage = { appareil: new MediaRecorder(flux, { audioBitsPerSecond: DEBIT }), debut: Date.now(), calme: 0, parle: false };
  passage.appareil.ondataavailable = ({ data }) => passage.parle && recevoir(data);
  passage.appareil.start();
  return passage;
}

function estFini({ debut, calme }: Passage) {
  const duree = Date.now() - debut;
  return duree > DUREES.longue || (duree > DUREES.courte && calme > PAUSE);
}

function mesurer(contexte: AudioContext, flux: MediaStream) {
  const analyse = contexte.createAnalyser();
  contexte.createMediaStreamSource(flux).connect(analyse);
  const onde = new Float32Array(analyse.fftSize);
  return () => {
    analyse.getFloatTimeDomainData(onde);
    return Math.sqrt(onde.reduce((somme, valeur) => somme + valeur * valeur, 0) / onde.length);
  };
}

/** Enregistre la voix en passages séparés par les silences : le texte peut ainsi arriver pendant que la personne parle. */
export async function ecouter(recevoir: (son: Blob) => void, montrer: (volume: number) => void) {
  const flux = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
  const contexte = new AudioContext();
  const lireVolume = mesurer(contexte, flux);
  let passage = ouvrir(flux, recevoir);
  const suivre = () => {
    const volume = lireVolume();
    montrer(volume);
    passage.parle ||= volume > SEUIL;
    passage.calme = volume > SEUIL ? 0 : passage.calme + MESURE;
    if (!estFini(passage)) return;
    passage.appareil.stop();
    passage = ouvrir(flux, recevoir);
  };
  const horloge = setInterval(suivre, MESURE);
  return () => {
    clearInterval(horloge);
    passage.appareil.stop();
    for (const piste of flux.getTracks()) piste.stop();
    contexte.close();
  };
}
