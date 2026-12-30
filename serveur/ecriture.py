"""Textes écrits par le modèle pour les offres d'une personne : les plus proches d'abord, les autres à la demande."""

from concurrent.futures import ThreadPoolExecutor

from serveur.espace import Espace
from serveur.intitules import a_reformuler, reformuler
from serveur.notes import lire_note
from serveur.redaction import rediger
from serveur.taches import terminer

REDIGEES = 10
AVANCE = 7


def en_attente(espace, nombre):
    """Offres les plus proches dont le texte reste à écrire, sans celles que la personne a écartées."""
    analyses, suivi = espace.contenu["analyses"], lire_note(espace.stockage, espace.cle, "suivi") or {}
    attente = [
        offre
        for offre in espace.contenu["offres"]
        if analyses.get(offre["id"][:8], {}).get("redige") is False and not offre.get("apercu") and suivi.get(offre["id"]) != "ecarte"
    ]
    return sorted(attente, key=lambda offre: -sum(analyses[offre["id"][:8]]["notes"][:2]))[:nombre]


def ecrire(espace, offres):
    return rediger(espace.generer, offres, espace.texte, espace.contenu, espace.principal())


def intituler(espace):
    """Un CV importé garde l'intitulé choisi par la personne tant qu'elle n'a pas demandé à l'adapter."""
    analyses = espace.contenu["analyses"]
    if not espace.principal().get("propre"):
        reformuler(espace.generer, [offre for offre in espace.contenu["offres"] if a_reformuler(offre, analyses[offre["id"][:8]])], espace.contenu)


def ecrire_premiers(espace):
    meilleures = en_attente(espace, REDIGEES)
    espace.suivre("textes", f"Adaptation aux {len(meilleures)} offres les plus proches")
    with ThreadPoolExecutor(1) as equipe:
        intitules = equipe.submit(intituler, espace)
        textes = ecrire(espace, meilleures)
        intitules.result()
    for court, texte in textes.items():
        espace.contenu["analyses"][court] |= texte


def ecrire_demandee(stockage, cle, generer, identifiant):
    """Réveiller le modèle coûte plus que d'écrire : il prépare en même temps les textes des offres les plus proches."""
    stockage.actualiser()
    textes = {}
    try:
        espace = Espace(stockage, cle, generer, 0)
        demandee = [offre for offre in espace.contenu["offres"] if offre["id"] == identifiant]
        textes = ecrire(espace, list({offre["id"]: offre for offre in demandee + en_attente(espace, AVANCE)}.values()))
    finally:
        terminer(stockage, cle, identifiant[:8], textes)
