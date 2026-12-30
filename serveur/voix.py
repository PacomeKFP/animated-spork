"""Dictée en français et en anglais sur processeur, avec Parakeet 0.6B : 4,7 % de mots faux en français et 5,2 % en anglais sur FLEURS."""

import io

import numpy as np

MODELE = "nemo-parakeet-tdt-0.6b-v3"
FREQUENCE = 16_000


def charger():
    import onnx_asr

    return onnx_asr.load_model(MODELE, quantization="int8")


def decoder(octets):
    """Son du navigateur, quel que soit son format, ramené à une voie de 16 000 mesures par seconde."""
    import av

    convertisseur = av.AudioResampler(format="flt", layout="mono", rate=FREQUENCE)
    with av.open(io.BytesIO(octets)) as fichier:
        trames = [morceau.to_ndarray() for trame in fichier.decode(audio=0) for morceau in convertisseur.resample(trame)]
    return np.concatenate(trames, axis=1)[0] if trames else np.zeros(0, dtype=np.float32)


def transcrire(modele, octets):
    if not octets:
        return ""
    son = decoder(octets)
    return modele.recognize(son, sample_rate=FREQUENCE).strip() if len(son) > FREQUENCE / 4 else ""
