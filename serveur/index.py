"""Index des contenus : chaque phrase d'annonce devient un vecteur une seule fois, puis sert à toutes les recherches."""

import json
import sqlite3
import zlib
from collections import Counter
from contextlib import closing
from itertools import batched
from math import log

import numpy as np

from serveur.notation import vectoriser
from serveur.sens import empreinte

NATURES = ("stage", "alternance", "emploi")
LOT = 3000
FINESSE = 127
VIDE = {"fiches": [], "debuts": np.zeros(1, dtype=np.int64), "vecteurs": None, "resumes": None}


def ouvrir_fonds(racine, cle):
    return closing(sqlite3.connect(f"file:{racine / 'fonds' / f'{cle}.db'}?mode=ro&immutable=1", uri=True))


def ouvrir_annonces(racine, cle, urls):
    with ouvrir_fonds(racine, cle) as base:
        for url in urls:
            yield json.loads(zlib.decompress(base.execute("select offre from annonces where url = ?", (url,)).fetchone()[0]))


def charger(racine, cle, nature):
    chemin = racine / "index" / f"{cle}-{nature}.npz"
    if not chemin.exists():
        return VIDE
    with np.load(chemin) as lu:
        if str(lu["empreinte"]) != empreinte():
            return VIDE
        return {"fiches": json.loads(str(lu["fiches"]))} | {nom: lu[nom] for nom in ("debuts", "vecteurs", "resumes")}


def extraire(index, rangs):
    """Une partie des annonces de l'index, avec leurs phrases."""
    tailles = np.diff(index["debuts"])[rangs]
    debuts = np.cumsum([0, *tailles])
    phrases = np.arange(debuts[-1]) + np.repeat(index["debuts"][rangs] - debuts[:-1], tailles)
    return {"fiches": [index["fiches"][rang] for rang in rangs], "debuts": debuts, "vecteurs": index["vecteurs"][phrases]}


def garder(index, urls):
    rangs = [rang for rang, fiche in enumerate(index["fiches"]) if fiche["url"] in urls]
    debuts = index["debuts"]
    return [index["fiches"][rang] for rang in rangs], [index["vecteurs"][debuts[rang] : debuts[rang + 1]] for rang in rangs]


def calculer(racine, cle, nouvelles):
    """Les phrases répétées d'une annonce à l'autre, comme la présentation d'une entreprise, ne sont calculées qu'une fois."""
    for lot in batched(nouvelles.items(), LOT):
        offres = list(ouvrir_annonces(racine, cle, [url for url, _ in lot]))
        fiches = [{"url": url, "id": offre["id"], "notions": json.loads(notions)} for (url, notions), offre in zip(lot, offres, strict=True)]
        yield fiches, [np.rint(vecteurs * FINESSE).astype(np.int8) for vecteurs in vectoriser(offres)]


def resumer(vecteurs):
    """Un seul vecteur par annonce, la moyenne de ses phrases sans l'intitulé : il suffit à écarter ce qui n'a rien à voir avec un CV."""
    moyennes = np.array([lignes[min(1, len(lignes) - 1) :].mean(axis=0) for lignes in vecteurs])
    return np.rint(moyennes / np.maximum(np.linalg.norm(moyennes, axis=1, keepdims=True), 1e-9) * FINESSE).astype(np.int8)


def ranger(racine, cle, nature, fiches, vecteurs):
    chemin = racine / "index" / f"{cle}-{nature}.npz"
    if not fiches:
        return chemin.unlink(missing_ok=True)
    chemin.parent.mkdir(parents=True, exist_ok=True)
    provisoire = chemin.with_suffix(".tmp.npz")
    contenu = {"debuts": np.cumsum([0, *map(len, vecteurs)]), "vecteurs": np.concatenate(vecteurs), "resumes": resumer(vecteurs)}
    np.savez(provisoire, fiches=json.dumps(fiches, ensure_ascii=False), empreinte=empreinte(), **contenu)
    provisoire.replace(chemin)


def indexer(stockage, cle):
    total = 0
    for nature in NATURES:
        with ouvrir_fonds(stockage.racine, cle) as base:
            publiees = dict(base.execute("select url, notions from reperes where nature = ?", (nature,)))
        ancien = charger(stockage.racine, cle, nature)
        fiches, vecteurs = garder(ancien, publiees)
        connues = {fiche["url"] for fiche in fiches}
        for nouvelles, calcules in calculer(stockage.racine, cle, {url: notions for url, notions in publiees.items() if url not in connues}):
            fiches += nouvelles
            vecteurs += calcules
        if len(fiches) != len(connues) or len(connues) != len(ancien["fiches"]):
            ranger(stockage.racine, cle, nature, fiches, vecteurs)
        total += len(fiches)
    stockage.ecrire("index", cle, valeur={"indexees": total})
    return total


def mesurer_raretes(stockage):
    """Une compétence citée dans peu d'annonces en dit plus sur le métier qu'une compétence citée partout."""
    vues, total = Counter(), 0
    for chemin in (stockage.racine / "index").glob("*.npz"):
        with np.load(chemin) as lu:
            fiches = json.loads(str(lu["fiches"]))
        total += len(fiches)
        vues.update(nom for fiche in fiches for nom in fiche["notions"])
    stockage.ecrire("raretes", valeur={nom: round(log(total / nombre), 3) for nom, nombre in vues.items()})


def en_retard(stockage, cles):
    """Nombre d'annonces lues qui ne sont pas encore dans l'index."""
    return sum(abs(stockage.lire("fonds", cle, defaut={}).get("lues", 0) - stockage.lire("index", cle, defaut={}).get("indexees", 0)) for cle in cles)
