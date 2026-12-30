"""Affinité d'une offre avec un CV et raisons de cette note, sans modèle d'IA."""

import re

import numpy as np

from serveur.annonces import contrat_de
from serveur.bareme import totaliser
from serveur.criteres import couvrir, noter_anglais, noter_etudes, noter_lieu, noter_missions, noter_notions
from serveur.lecture import relever
from serveur.sens import encoder, retenir
from serveur.textes import simplifier

PHRASES = 30
PRUDENCE = 0.75
INTITULE_SEUL = "Annonce à lire sur son site avant de postuler, seul son intitulé est connu ici"


def decouper(description):
    morceaux = (re.sub(r"\s+", " ", morceau).strip(" -•#") for morceau in re.split(r"\n|(?<=[.;!?])\s+", description))
    return list(dict.fromkeys(morceau[:260] for morceau in morceaux if len(morceau) > 35))[:PHRASES]


def reserves(notes, manquantes, annees, anglais, ecart):
    points = [f"À montrer ou à apprendre : {', '.join(manquantes[:3])}"] if manquantes else []
    if notes[2] < 3:
        points.append(f"{min(annees)} ans d'expérience demandés" if annees else "Niveau d'études demandé supérieur au CV")
    if notes[3] < 3:
        points.append("Anglais courant demandé" if anglais >= 4 else "Bon niveau d'anglais demandé")
    if ecart and ecart > 90:
        points.append(f"Poste à {ecart} km de la zone recherchée")
    return points[:3] or ["Aucun écart repéré par le calcul, à vérifier dans l'annonce"]


def conclure(notes, communes, manquantes):
    total = totaliser(notes)
    debut = "Très proche du CV" if total >= 75 else "Proche du CV" if total >= 55 else "Plus éloigné du CV"
    appui = f", surtout pour {' et '.join(communes[:2])}" if communes else ""
    reserve = f". À préparer : {manquantes[0]}" if manquantes else ""
    return f"{debut}{appui}{reserve}."


def moyenne_haute(valeurs, nombre):
    return float(np.sort(valeurs)[-nombre:].mean())


def mesurer(vecteurs, connus, voulus):
    """La première ligne est l'intitulé, les suivantes les phrases de l'annonce."""
    phrases = vecteurs[1:] if len(vecteurs) > 1 else vecteurs
    parcours, metier = (phrases @ connus.T).max(axis=1), (phrases @ voulus.T).max(axis=1)
    return moyenne_haute(voulus @ vecteurs[0], 3), moyenne_haute(parcours, 8), moyenne_haute(metier, 3)


def noter(offre, lu, mesures, contrats):
    texte = simplifier(f"{offre['titre']} {offre['description']}")
    demandees = relever(f"{offre['titre']} {offre['titre']} {offre['description']}")
    communes = sorted((nom for nom in demandees if nom in lu["notions"]), key=lambda nom: -demandees[nom])
    manquantes = sorted((nom for nom in demandees if nom not in lu["notions"] and demandees[nom] > 1), key=lambda nom: -demandees[nom])
    etudes, annees = noter_etudes(texte, lu["etudes"], contrat_de(offre))
    anglais, exige = noter_anglais(texte, lu["anglais"])
    lieu, ecart = noter_lieu(offre, lu["points"], contrats)
    couverture = couvrir(demandees, lu["notions"], lu.get("raretes", {}))
    prudence = PRUDENCE if offre.get("apercu") else 1
    proches = [round(float(prudence * note), 1) for note in (noter_missions(*mesures), noter_notions(couverture))]
    notes = [*proches, etudes, round(anglais, 1), lieu]
    return {
        "notes": notes,
        "verdict": conclure(notes, communes, manquantes),
        "forces": [f"Notions communes : {', '.join(communes[:4])}" if communes else "Intitulé proche du métier recherché"],
        "vigilance": [INTITULE_SEUL] if offre.get("apercu") else reserves(notes, manquantes, annees, exige, ecart),
        "presents": communes[:6],
        "absents": manquantes[:6],
    }


def vectoriser(offres):
    """Un tableau par annonce : son intitulé, puis ses phrases. Une phrase présente dans plusieurs annonces n'est calculée qu'une fois."""
    textes = [[offre["titre"], *decouper(offre["description"])] for offre in offres]
    rangs = {ligne: rang for rang, ligne in enumerate(dict.fromkeys(ligne for lignes in textes for ligne in lignes))}
    vecteurs = encoder(list(rangs))
    return [vecteurs[[rangs[ligne] for ligne in lignes]] for lignes in textes]


def noter_toutes(offres, lu, vises, contrats, prets):
    """`prets` garde les vecteurs par identifiant d'offre : une annonce n'est calculée qu'une fois, même si la recherche change."""
    restantes = [offre for offre in offres if offre["id"] not in prets]
    prets |= zip([offre["id"] for offre in restantes], vectoriser(restantes) if restantes else [], strict=True)
    connus, voulus = retenir(*lu["passages"]), retenir(*(vises or lu["passages"]))
    return {offre["id"][:8]: noter(offre, lu, mesurer(prets[offre["id"]], connus, voulus), contrats) for offre in offres}
