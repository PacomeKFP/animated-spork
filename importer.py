"""Prépare les dossiers déjà analysés pour le serveur : `python importer.py destination`."""

import json
import re
import sys
from pathlib import Path

from serveur.coffre import nouveau_jeton
from serveur.stockage import Stockage


def lire(chemin):
    return json.loads(chemin.read_text(encoding="utf-8"))


def recherche(profil):
    mots = [
        mot.replace("-", " ")
        for motif in profil["poids"]
        for mot in re.split(r"\|", motif)
        if mot not in {"consultant", "consultante", "consultant-e", "consulting", "conseil"}
    ]
    return {"contrats": ["stage"], "mots": mots, "exclus": []}


def importer(stockage, dossier):
    parties = {nom: lire(dossier / f"{nom}.json") for nom in ("cv", "offres", "analyses", "contacts")}
    contenu = lire(dossier / "conseils.json") | parties | {"recherche": recherche(lire(dossier / "profil.json"))}
    contenu["contacts"] = contenu["contacts"] or {}
    cle = dossier.name
    fiche = {"nom": contenu["nom"], "objectif": contenu["quete"], "jeton": nouveau_jeton(), "cree": 0}
    stockage.ecrire("personnes", cle, "source", valeur={"fichier": "cv.txt", "texte": (dossier / "cv.txt").read_text(encoding="utf-8")})
    stockage.ecrire("personnes", cle, "contenu", valeur=contenu)
    stockage.ecrire("personnes", cle, "etat", valeur={"etape": "pret", "detail": "", "date": 0})
    stockage.ecrire("personnes", cle, "fiche", valeur=fiche)


def main(destination):
    stockage = Stockage(destination)
    for dossier in sorted(Path("data").iterdir()):
        importer(stockage, dossier)


if __name__ == "__main__":
    main(sys.argv[1])
