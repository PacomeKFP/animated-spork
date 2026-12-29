"""Proximité de sens entre des textes courts, calculée sur processeur."""

from functools import cache
from pathlib import Path

import numpy as np

from serveur.lecture import notions

DOSSIER = Path("/sens")
LOT = 32
FILS = 8
LONGUEUR = 64


@cache
def outils():
    import onnxruntime
    from tokenizers import Tokenizer

    decoupeur = Tokenizer.from_file(str(DOSSIER / "tokenizer.json"))
    decoupeur.enable_truncation(LONGUEUR)
    decoupeur.enable_padding(pad_id=decoupeur.padding["pad_id"] if decoupeur.padding else 1, pad_token="<pad>")
    options = onnxruntime.SessionOptions()
    options.intra_op_num_threads = FILS
    return decoupeur, onnxruntime.InferenceSession(str(DOSSIER / "onnx/model_quint8_avx2.onnx"), options, providers=["CPUExecutionProvider"])


@cache
def moyenne():
    return calculer(list(notions())).mean(axis=0)


def calculer(textes):
    decoupeur, session = outils()
    attendues = {entree.name for entree in session.get_inputs()}
    ordre = sorted(range(len(textes)), key=lambda rang: len(textes[rang]))
    vecteurs = np.zeros((len(textes), 384), dtype=np.float32)
    for debut in range(0, len(ordre), LOT):
        rangs = ordre[debut : debut + LOT]
        lus = decoupeur.encode_batch([textes[rang] for rang in rangs])
        entrees = {"input_ids": np.array([lu.ids for lu in lus]), "attention_mask": np.array([lu.attention_mask for lu in lus])}
        entrees["token_type_ids"] = np.zeros_like(entrees["input_ids"])
        sortie = session.run(None, {nom: valeur for nom, valeur in entrees.items() if nom in attendues})[0]
        vecteurs[rangs] = sortie[:, 0] if sortie.ndim == 3 else sortie
    return vecteurs


def encoder(textes):
    vecteurs = calculer(textes) - moyenne()
    return vecteurs / np.maximum(np.linalg.norm(vecteurs, axis=1, keepdims=True), 1e-9)


def comparer(textes, references):
    return encoder(textes) @ encoder(references).T
