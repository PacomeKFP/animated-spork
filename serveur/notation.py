"""Affinité d'une offre avec un CV et raisons de cette note, sans modèle d'IA."""

import re

import numpy as np

from serveur.annonces import contrat_de
from serveur.criteres import couvrir, noter_anglais, noter_etudes, noter_lieu, noter_missions, noter_notions
from serveur.lecture import relever
from serveur.sens import encoder
from serveur.textes import simplifier


def decouper(description):
    morceaux = (re.sub(r"\s+", " ", morceau).strip(" -•#") for morceau in re.split(r"\n|(?<=[.;!?])\s+", description))
    return list(dict.fromkeys(morceau[:260] for morceau in morceaux if len(morceau) > 35))[:20]


def reserves(notes, manquantes, annees, anglais, ecart):
    points = [f"À montrer ou à apprendre : {', '.join(manquantes[:3])}"] if manquantes else []
    if notes[2] < 3:
        points.append(f"{min(annees)} ans d'expérience demandés" if annees else "Niveau d'études demandé supérieur au CV")
    if notes[3] < 3:
        points.append("Anglais courant demandé" if anglais >= 4 else "Bon niveau d'anglais demandé")
    if ecart and ecart > 90:
        points.append(f"Poste à {ecart} km de la zone recherchée")
    return points[:3] or ["Aucun écart repéré par le calcul, à vérifier dans l'annonce"]


def totaliser(notes):
    return sum(note * poids for note, poids in zip(notes, (30, 25, 15, 15, 15), strict=True)) / 4


def conclure(notes, communes, manquantes):
    total = totaliser(notes)
    debut = "Très proche du CV" if total >= 75 else "Proche du CV" if total >= 55 else "Plus éloigné du CV"
    appui = f", surtout pour {' et '.join(communes[:2])}" if communes else ""
    reserve = f". À préparer : {manquantes[0]}" if manquantes else ""
    return f"{debut}{appui}{reserve}."


def noter(offre, lu, proximites, titre, contrats):
    texte = simplifier(f"{offre['titre']} {offre['description']}")
    demandees = relever(f"{offre['titre']} {offre['titre']} {offre['description']}")
    communes = sorted((nom for nom in demandees if nom in lu["notions"]), key=lambda nom: -demandees[nom])
    manquantes = sorted((nom for nom in demandees if nom not in lu["notions"] and demandees[nom] > 1), key=lambda nom: -demandees[nom])
    couverture = couvrir(demandees, lu["notions"])
    missions = noter_missions(proximites, titre, couverture)
    etudes, annees = noter_etudes(texte, lu["etudes"], contrat_de(offre))
    anglais, exige = noter_anglais(texte, lu["anglais"])
    lieu, ecart = noter_lieu(offre, lu["points"], contrats)
    notes = [missions, noter_notions(demandees, couverture, missions), etudes, round(anglais, 1), lieu]
    return {
        "notes": notes,
        "verdict": conclure(notes, communes, manquantes),
        "forces": [f"Notions communes : {', '.join(communes[:4])}" if communes else "Intitulé proche du métier recherché"],
        "vigilance": reserves(notes, manquantes, annees, exige, ecart),
        "presents": communes[:6],
        "absents": manquantes[:6],
    }


def rapprocher_titres(offres, connus, vises):
    titres = encoder([offre["titre"] for offre in offres])
    parcours = np.sort(titres @ connus.T, axis=1)[:, -5:].mean(axis=1)
    return np.maximum(parcours, 0.55 * (titres @ encoder(vises).T).max(axis=1)) if vises else parcours


def noter_toutes(offres, lu, vises, contrats, detail=True):
    """Sans détail, les phrases de l'annonce ne sont pas comparées une à une : assez pour présélectionner des centaines de textes."""
    if not offres:
        return {}
    decoupes = [decouper(offre["description"]) if detail else [] for offre in offres]
    connus = encoder(lu["passages"])
    titres = rapprocher_titres(offres, connus, vises)
    lignes = encoder([ligne for decoupe in decoupes for ligne in decoupe] or ["vide"]) @ connus.T
    debuts = np.cumsum([0, *map(len, decoupes)])
    resultats = {}
    for rang, offre in enumerate(offres):
        proximites = lignes[debuts[rang] : debuts[rang + 1]]
        resultats[offre["id"][:8]] = noter(offre, lu, proximites, float(titres[rang]), contrats)
    return resultats
