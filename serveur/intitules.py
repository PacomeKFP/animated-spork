"""Intitulé placé en haut du CV : court, dans les mots du métier, jamais recopié de l'annonce."""

import re

from serveur.consignes import INTITULES
from serveur.lecture import relever
from serveur.moteur import repondre
from serveur.schemas import Intitules
from serveur.textes import simplifier, sobre

LONGUEUR = 46
MOTS = 6
LOT = 15
NATURE = re.compile(r"^\W*(?:stage|stagiaire|alternance|alternante?)\b\W*(?:en\s|de\s)?|\W+(?:stage|alternance|intern)\W*$", re.I)
GENRE = re.compile(r"\s*[-–(]?\s*\b[FHM]\s?/\s?[FHMD](\s?/\s?[XD])?\b\)?", re.I)
LOURD = re.compile(r"\s[-–—]\s|[|/:;()«»\"\d]|\b(stage|stagiaire|alternance|alternant|h/f)\b", re.I)


def alleger(titre):
    court = NATURE.sub("", GENRE.sub("", titre)).strip(" -–:(")
    return court[:1].upper() + court[1:]


def est_copie(intitule, titre):
    return len(intitule.split()) > 4 and simplifier(intitule) in simplifier(titre)


def est_propre(intitule, titre):
    return 4 <= len(intitule) <= LONGUEUR and len(intitule.split()) <= MOTS and not LOURD.search(intitule) and not est_copie(intitule, titre)


def intituler(titre, metier):
    court = alleger(titre)
    return court if est_propre(court, titre) and len(court.split()) <= 3 else metier


def presenter(offres):
    lignes = [f"{rang}. {offre['titre']} | {', '.join(list(relever(offre['description']))[:6])}" for rang, offre in enumerate(offres, 1)]
    return "<offres>\n" + "\n".join(lignes) + "\n</offres>"


def reformuler(generer, offres, contenu):
    lots = [offres[debut : debut + LOT] for debut in range(0, len(offres), LOT)]
    for lot, reponse in zip(lots, repondre(generer, INTITULES, [presenter(lot) for lot in lots], Intitules), strict=True):
        if not reponse or len(reponse.intitules) != len(lot):
            continue
        for offre, propose in zip(lot, reponse.intitules, strict=True):
            intitule = sobre(propose).strip(" .")
            if est_propre(intitule, offre["titre"]):
                contenu["analyses"][offre["id"][:8]] |= {"titre_cv": intitule, "intitule": True}


def a_reformuler(offre, analyse):
    calcule = analyse.get("redige") is False or not est_propre(analyse["titre_cv"], offre["titre"])
    return calcule and not analyse.get("intitule")
