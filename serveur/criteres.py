"""Cinq critères notés de 0 à 4 à partir de l'annonce et du CV."""

import re

import numpy as np

from serveur.annonces import contrat_de
from serveur.lieux import distance, situer

ANGLAIS_EXIGE = [
    (4, r"bilingue|bilingual|c1|fluent|courant|excellent\w* (?:command|anglais)|parfaite\w* maitrise de l anglais"),
    (3, r"b2|bon niveau|good level|professionnel|maitrise|proficien"),
]
MOTS_ANGLAIS = {"the", "and", "you", "with", "our", "will", "your", "for", "are", "team"}
BAS, HAUT = 0.28, 0.47


def couvrir(demandees, connues):
    poids = {nom: 1 + min(nombre, 3) / 2 for nom, nombre in demandees.items()}
    return sum(poids[nom] for nom in demandees if nom in connues) / sum(poids.values()) if poids else 0


def noter_missions(proximites, titre, couverture):
    meilleures = np.sort(proximites.max(axis=1))[::-1][:8].mean() if proximites.size else titre
    proche = np.clip((0.6 * meilleures + 0.4 * titre - BAS) / (HAUT - BAS), 0, 1)
    return round(float(2.6 * proche + min(1.4, 1.75 * couverture)), 1)


def noter_notions(demandees, couverture, missions):
    confiance = min(1, len(demandees) / 4)
    return round(confiance * min(4, 5.4 * couverture) + (1 - confiance) * missions, 1)


def noter_etudes(texte, etudes, contrat):
    exige = [int(annees) for annees in re.findall(r"bac ?(\d)", texte)]
    requis = min(exige) if exige else 5 if re.search(r"master|ingenieur|grande ecole", texte) else etudes
    note = 4 - 1.2 * max(0, requis - etudes)
    annees = [int(nombre) for nombre in re.findall(r"(\d{1,2}) (?:a \d+ )?(?:ans?|annees|years?)(?: \w+){0,3} (?:experience|minimum)", texte)]
    manque = 0 if contrat == "stage" or not annees else min(3, max(0, min(annees) - 1))
    return round(max(0, note - manque), 1), annees


def noter_anglais(description, anglais):
    mots = description.split()
    en_anglais = sum(mot in MOTS_ANGLAIS for mot in mots) > 0.05 * len(mots)
    autour = " ".join(description[max(0, lieu.start() - 60) : lieu.end() + 60] for lieu in re.finditer(r"\b(anglais|english)\b", description))
    requis = next((valeur for valeur, motif in ANGLAIS_EXIGE if re.search(motif, autour)), 2 if autour else 0)
    requis = max(requis, 3 if en_anglais else 0)
    return max(0, min(4, 4 - 1.3 * (requis - anglais))) if requis else 4, requis


def noter_lieu(offre, points, contrats):
    commune = situer(offre["lieu"]) if offre["lieu"] else None
    ecart = min((distance(point, commune["point"]) for point in points), default=None) if commune and commune.get("point") else None
    proche = 3 if ecart is None else 4 if ecart <= 40 else 3 if ecart <= 90 else 2 if ecart <= 350 else 1.5
    proche = 1 if offre["pays"] == "Étranger" else proche
    return (proche if contrat_de(offre) in contrats else max(0, proche - 2)), ecart
