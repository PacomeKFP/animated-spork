"""Communes, départements et distances."""

import json
import re
from functools import cache
from math import asin, cos, radians, sin, sqrt
from pathlib import Path

from serveur.textes import simplifier

REPERES = Path(__file__).parent / "reperes"
PARASITES = re.compile(r"\b(cedex|france|\d+(e|er|ème)|arrondissement)\b", re.I)
SURNOMS = {
    "la defense": "courbevoie",
    "paris la defense": "courbevoie",
    "sophia antipolis": "valbonne",
    "marne la vallee": "noisiel",
    "saint quentin en yvelines": "montigny le bretonneux",
    "cergy pontoise": "cergy",
    "roissy": "roissy en france",
}
REGIONS = {"ile de france", "bretagne", "normandie", "occitanie", "hauts de france", "grand est", "corse", "centre"}


@cache
def reperes():
    donnees = json.loads((REPERES / "communes.json").read_text(encoding="utf-8"))
    communes = {}
    for nom, departement, postal, latitude, longitude in donnees["communes"]:
        lieu = {"nom": nom, "departement": departement, "postal": postal, "point": (latitude, longitude)}
        communes.setdefault(simplifier(nom), []).append(lieu)
    return communes, donnees["departements"]


@cache
def nuts():
    return json.loads((REPERES / "nuts.json").read_text(encoding="utf-8"))


def departement_nuts(code):
    return nuts().get(code, "")


def chercher(nom, departement=""):
    simple = re.sub(r"\bst ", "saint ", simplifier(nom))
    candidates = reperes()[0].get(SURNOMS.get(simple, simple), [])
    return next((commune for commune in candidates if commune["departement"] == departement), candidates[0] if candidates else None)


def indice(lieu):
    code = re.search(r"\b(\d{5}|97[1-6]|2[AB]|\d{2})\b", lieu)
    if code:
        return code[1][:3] if code[1].startswith("97") else code[1][:2]
    noms = {simplifier(nom): code for code, nom in reperes()[1].items()}
    return next((noms[simplifier(partie)] for partie in reversed(re.split(r"[,()/]", lieu)) if simplifier(partie) in noms), "")


@cache
def situer(lieu):
    departement = indice(lieu)
    parties = [partie for partie in re.split(r"[,()/;|]| - ", re.sub(r"\d+", " ", PARASITES.sub("", lieu))) if simplifier(partie) not in REGIONS]
    trouvees = (chercher(partie, departement) for partie in parties if partie.strip())
    commune = next((trouvee for trouvee in trouvees if trouvee), None)
    return commune or ({"nom": "", "departement": departement, "point": centre(departement)} if departement else None)


def centre(departement):
    return next((lieu["point"] for memes in reperes()[0].values() for lieu in memes if lieu["departement"] == departement), None)


def distance(depart, arrivee):
    (lat1, lon1), (lat2, lon2) = (map(radians, point) for point in (depart, arrivee))
    corde = sin((lat2 - lat1) / 2) ** 2 + cos(lat1) * cos(lat2) * sin((lon2 - lon1) / 2) ** 2
    return round(12742 * asin(sqrt(corde)))


def nommer(lieu):
    commune = situer(lieu)
    if not commune or not commune["nom"]:
        return lieu
    return f"{commune['nom']}, {reperes()[1].get(commune['departement'], '')} ({commune['departement']})"
