"""Tri rapide de centaines de milliers d'intitulés."""

from collections import Counter
from functools import lru_cache
from math import log
from pathlib import Path

from serveur.annonces import CONTRATS, contrat_de
from serveur.lecture import formes
from serveur.sens import comparer
from serveur.textes import contient, simplifier

SANS_FICHE = {"letudiant", "jungle"}
VIDES = set((Path(__file__).parent / "reperes" / "vides.txt").read_text(encoding="utf-8").split())
STAGES = {simplifier(mot) for mot in CONTRATS["stage"]}
ALTERNANCES = {simplifier(mot) for mot in CONTRATS["alternance"]}


def grammes(texte):
    mots = simplifier(texte).split()
    seuls = [mot for mot in mots if len(mot) > 2 and mot not in VIDES]
    paires = [f"{a} {b}" for a, b in zip(mots, mots[1:], strict=False) if len(a) > 2 and len(b) > 2 and not {a, b} & VIDES]
    return seuls + paires


def deviner_mots(notions, objectif, titres):
    presents = Counter({forme: nombre for nom, nombre in notions.items() for forme in formes(nom)}) + Counter({mot: 8 for mot in grammes(objectif)})
    simples = [f" {simplifier(titre)} " for titre in titres[:: max(1, len(titres) // 20_000)]]
    vus = {mot: sum(f" {mot} " in titre for titre in simples) for mot in presents}
    notes = {mot: min(presents[mot], 8) * log(len(simples) / vus[mot]) for mot in vus if 2 < vus[mot] < 0.06 * len(simples)}
    return sorted(notes, key=lambda mot: -notes[mot])[:14]


def nature(titre):
    mots = set(simplifier(titre).split())
    return "stage" if mots & STAGES else "alternance" if mots & ALTERNANCES else "emploi"


def filtrer(lignes, recherche, maximum):
    termes = [(set(simplifier(mot).split()), 1 + len(mot.split())) for mot in recherche["mots"] if simplifier(mot)]
    notes = []
    for ligne in lignes:
        mots = set(simplifier(ligne["titre"]).split())
        note = sum(poids for terme, poids in termes if terme <= mots)
        if note and (nature(ligne["titre"]) in recherche["contrats"] or (ligne["plateforme"] == "stagefr" and "stage" in recherche["contrats"])):
            notes.append((note, ligne))
    return [ligne for _, ligne in sorted(notes, key=lambda paire: -paire[0])[:maximum]]


def signature(offre):
    return frozenset(simplifier(f"{offre['titre']} {offre['entreprise']}").split()) - VIDES


@lru_cache(20_000)
def reduire(texte):
    return frozenset(simplifier(texte).split()) - VIDES


@lru_cache(20_000)
def meme_societe(une, autre):
    """« Safran » et « Safran, CDD et stages » désignent le même employeur."""
    une, autre = simplifier(une)[:12], simplifier(autre)[:12]
    return une.startswith(autre) or autre.startswith(une)


def partage(une, autre):
    """Part des mots communs à deux textes."""
    mots, autres = reduire(une), reduire(autre)
    return len(mots & autres) / max(len(mots), len(autres), 1)


def est_double(offre, connues):
    """Même intitulé, chez le même employeur ou avec le même texte publié sous un autre nom."""
    semblables = [autre for autre in connues if partage(offre["titre"], autre["titre"]) >= 0.7]
    return any(meme_societe(offre["entreprise"], autre["entreprise"]) or partage(offre["description"], autre["description"]) >= 0.8 for autre in semblables)


def classer(offres, recherche, vises, connues):
    vues = {signature(offre) for offre in connues}
    uniques = {signature(offre): offre for offre in offres if signature(offre) not in vues and contrat_de(offre) in recherche["contrats"]}
    gardees = [offre for offre in uniques.values() if not any(contient(offre["titre"], mot) for mot in recherche["exclus"])]
    if not gardees:
        return []
    proches = comparer([offre["titre"] for offre in gardees], vises).max(axis=1)
    return [gardees[rang] for rang in (-proches).argsort()]


def panacher(offres, maximum):
    apercus = [offre for offre in offres if offre["plateforme"] in SANS_FICHE][: maximum // 5]
    completes = [offre for offre in offres if offre["plateforme"] not in SANS_FICHE][: maximum - len(apercus) + maximum // 4]
    return completes + apercus
